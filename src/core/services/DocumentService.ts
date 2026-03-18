import * as FS from '@dr.pogodin/react-native-fs';
import { chunkText } from '../utils/chunking';
import { Document, DocumentChunk } from '../types/document';
import mammoth from 'mammoth';
import { BaseExtractor } from 'react-native-pdf-extractor';
import { NativeModules } from 'react-native';
import { logger } from './Logger';

// Polyfill TextDecoder/TextEncoder for Hermes (Android JS engine)
// mammoth.js requires TextDecoder internally. Hermes doesn't ship it natively.
if (typeof (globalThis as any).TextDecoder === 'undefined') {
  // Minimal UTF-8 TextDecoder polyfill sufficient for mammoth's DOCX parsing
  (globalThis as any).TextDecoder = class TextDecoder {
    private encoding: string;
    constructor(encoding = 'utf-8') { this.encoding = encoding; }
    decode(bytes: Uint8Array | ArrayBuffer): string {
      const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      let result = '';
      let i = 0;
      while (i < data.length) {
        const b = data[i++];
        if (b <= 0x7F) {
          result += String.fromCharCode(b);
        } else if (b <= 0xDF) {
          result += String.fromCharCode(((b & 0x1F) << 6) | (data[i++] & 0x3F));
        } else if (b <= 0xEF) {
          const b2 = data[i++], b3 = data[i++];
          result += String.fromCharCode(((b & 0x0F) << 12) | ((b2 & 0x3F) << 6) | (b3 & 0x3F));
        } else {
          // 4-byte sequence → surrogate pair
          const b2 = data[i++], b3 = data[i++], b4 = data[i++];
          const cp = (((b & 0x07) << 18) | ((b2 & 0x3F) << 12) | ((b3 & 0x3F) << 6) | (b4 & 0x3F)) - 0x10000;
          result += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
        }
      }
      return result;
    }
  };
}
if (typeof (globalThis as any).TextEncoder === 'undefined') {
  (globalThis as any).TextEncoder = class TextEncoder {
    encode(str: string): Uint8Array {
      const bytes: number[] = [];
      for (let i = 0; i < str.length; i++) {
        let cp = str.charCodeAt(i);
        if (cp >= 0xD800 && cp <= 0xDBFF) {
          cp = 0x10000 + ((cp - 0xD800) << 10) + (str.charCodeAt(++i) - 0xDC00);
        }
        if (cp < 0x80) { bytes.push(cp); }
        else if (cp < 0x800) { bytes.push(0xC0 | (cp >> 6), 0x80 | (cp & 0x3F)); }
        else if (cp < 0x10000) { bytes.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F)); }
        else { bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F)); }
      }
      return new Uint8Array(bytes);
    }
  };
}

const TAG = 'DOCUMENT_SERVICE';


/**
 * Decodes a Base64 string to a Uint8Array without relying on broken atob implementations.
 * Uses a lookup table approach that correctly handles all 256 byte values.
 */
const base64ToUint8Array = (base64: string): Uint8Array => {
  const lookup = new Uint8Array(256);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  // Strip whitespace and padding
  const b64 = base64.replace(/[\s]/g, '');
  const len = b64.length;
  const bufLen = Math.floor(len * 3 / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  const bytes = new Uint8Array(bufLen);

  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const b0 = lookup[b64.charCodeAt(i)];
    const b1 = lookup[b64.charCodeAt(i + 1)];
    const b2 = lookup[b64.charCodeAt(i + 2)];
    const b3 = lookup[b64.charCodeAt(i + 3)];
    bytes[p++] = (b0 << 2) | (b1 >> 4);
    if (p < bufLen) { bytes[p++] = ((b1 & 15) << 4) | (b2 >> 2); }
    if (p < bufLen) { bytes[p++] = ((b2 & 3) << 6) | b3; }
  }
  return bytes;
};

export type ParserStatus =
  | 'success'
  | 'unsupported_type'
  | 'empty_document'
  | 'parse_error';

export interface ProcessedDocument {
  metadata: Document & {
    totalChunks: number;
    estCharCount: number;
    status: ParserStatus;
    ocrUsed?: boolean; // NEW: Indicates if OCR fallback was triggered
  };
  rawText: string;
  normalizedText: string;
  chunks: DocumentChunk[];
}

/**
 * Principal Engineer Optimization: Use lazy getter to prevent import-time crashes flawless triggers.
 */
const getPdfModule = () => {
  // Check common possible names for the native module
  return NativeModules?.PdfExtractor || NativeModules?.PdfExtractorModule || NativeModules?.RNCPdfExtractor;
};

/**
 * Normalizes input path to a format acceptable by the native PDF extractor.
 * Android native code often expects either a raw path or a content:// URI.
 */
const normalizePdfUri = (inputPath: string): string => {
  // If it's already a content URI, leave it alone
  if (inputPath.startsWith('content://')) {
    return inputPath;
  }
  
  // If it has file://, we might need to peel it or keep it depending on the attempt
  return inputPath;
};

export class DocumentService {
  async processDocument(filePath: string, fileName: string, originalUri?: string): Promise<ProcessedDocument> {
    const timer = logger.startTimer(TAG, `Processing: ${fileName}`);
    const fileType = this.getFileType(fileName);
    let rawText = '';
    let status: ParserStatus = 'success';
    let isOcrFallbackUsed = false;

    try {
      logger.debug(TAG, `Starting processDocument`, { filePath, fileName, fileType });

      // content:// URIs shouldn't be checked with FS.exists as it might fail for some providers
      if (!filePath.startsWith('content://')) {
        const fileExists = await FS.exists(filePath);
        if (!fileExists) {
          throw new Error(`File not found at path: ${filePath}`);
        }
      }

      if (fileType === 'pdf') {
        logger.info(TAG, `Extracting text from PDF: ${fileName}`);

        const pdfModule = getPdfModule();
        logger.debug(TAG, `Native PDF module present: ${!!pdfModule}`);

        if (!pdfModule) {
          logger.error(TAG, 'PDF Extraction module is missing from NativeModules.');
          throw new Error('PDF support not initialized on device.');
        }

        const normalizedUri = normalizePdfUri(filePath);
        logger.debug(TAG, `PDF URI resolved for extraction`, {
          originalPath: filePath,
          normalizedUri,
        });

        const pdfTimer = logger.startTimer(TAG, `Native PDF Extraction: ${fileName}`);
        try {
          // We'll try these variations of the URI to satisfy different native layer expectations
          const rawPath = filePath.startsWith('file://') ? filePath.substring(7) : filePath;
          const uriWithFile = `file://${rawPath}`;
          
          // Order of attempts:
          // 1. Original URI (especially if content://) - best for native permissions
          // 2. Raw absolute path - some libs like this
          // 3. file:// prefixed path - standard for many Uris
          const attempts: string[] = [];
          if (originalUri) attempts.push(originalUri);
          attempts.push(rawPath);
          attempts.push(uriWithFile);
          attempts.push(filePath);
          
          let lastError: any = null;
          let success = false;

          for (const attemptUri of attempts) {
            try {
              if (!attemptUri) continue;
              logger.debug(TAG, `Attempting PDF extraction with URI: ${attemptUri}`);
              
              // BaseExtractor.setUri returns void/promise
              await BaseExtractor.setUri(attemptUri);
              
              // We wait a tiny bit for the native layer to initialize the URI if needed
              await new Promise(resolve => setTimeout(() => resolve(null), 100));
              
              const textArray = await BaseExtractor.getText();
              
              if (textArray) {
                logger.debug(TAG, `Native layer returned data for: ${attemptUri}. Type: ${typeof textArray}`);
                
                let extracted = '';
                if (Array.isArray(textArray)) {
                  extracted = textArray.map(item => {
                    if (typeof item === 'string') return item;
                    if (typeof item === 'object' && item !== null) return (item as any).text || JSON.stringify(item);
                    return String(item);
                  }).join('\n');
                } else {
                  extracted = String(textArray);
                }
                
                if (extracted && extracted.trim().length > 0) {
                  rawText = extracted;
                  success = true;
                  logger.info(TAG, `Successfully extracted ${rawText.length} chars from PDF using URI: ${attemptUri}`);
                  break;
                }
              }
            } catch (err: any) {
              lastError = err;
              const msg = err?.message || String(err);
              logger.warn(TAG, `Attempt failed for URI ${attemptUri}: ${msg}`);
            }
          }

          if (!success) {
            logger.info(TAG, `Standard extraction failed for ${fileName}. Attempting Page-to-Image OCR fallback.`);
            try {
                // Lazy imports to support dynamically loaded native modules
                const PdfPageModule = await import('react-native-pdf-page-image');
                const PdfPageImage = PdfPageModule.default || PdfPageModule;
                
                const { default: TextRecognition } = await import('@react-native-ml-kit/text-recognition');

                // 1. Generate Images with explicit scale 1.0 to speed up render & extraction time
                const pages = await (PdfPageImage as any).generateAllPages(filePath, 1.0);
                logger.info(TAG, `OCR Fallback: Extracted ${pages.length} pages as images.`);

                // Cap OCR processing to prevent hanging on 100+ page books locally
                const MAX_OCR_PAGES = 15; 
                const processPages = pages.slice(0, MAX_OCR_PAGES);
                
                if (pages.length > MAX_OCR_PAGES) {
                    logger.warn(TAG, `PDF is too large (${pages.length} pages). Truncating OCR to first ${MAX_OCR_PAGES} pages for speed.`);
                }

                let scannedText = '';
                for (let i = 0; i < processPages.length; i++) {
                    const pageObj = processPages[i];
                    const imgPath = pageObj.uri; // Access .uri from PageImage type
                    
                    if (!imgPath) continue;

                    logger.debug(TAG, `OCR Scanning page ${i+1}/${pages.length}`);
                    const result = await (TextRecognition as any).recognize(imgPath);
                    if (result?.text) {
                        scannedText += result.text + '\n';
                    }
                    // Optional: cleanup temp image
                    await FS.unlink(imgPath).catch(() => {});
                }

                if (scannedText.trim().length > 0) {
                    rawText = scannedText;
                    success = true;
                    isOcrFallbackUsed = true;
                    logger.info(TAG, `OCR extraction success. length: ${rawText.length} chars.`);
                }
            } catch (ocrErr: any) {
                logger.error(TAG, `OCR fallback failed for ${fileName}`, ocrErr);
            }
          }

          if (!success) {
            throw lastError || new Error('All extraction attempts returned empty text. The PDF might be image-only (scanned) or contain no selectable text layer.');
          }

          if (!rawText || rawText.trim().length === 0) {
            logger.warn(TAG, `Native extractor returned empty text for: ${fileName}. Result was: ${rawText}`);
          } else {
            logger.debug(TAG, `PDF content extracted successfully. First 100 chars: ${rawText.substring(0, 100)}`);
          }
        } catch (error: any) {
          logger.error(TAG, `Native PDF extraction failed after all attempts`, error);
          const message = typeof error === 'string' ? error : error?.message || 'Unknown native error';
          throw new Error(`Failed to extract text from PDF: ${message}`);
        } finally {
          pdfTimer();
        }
      } else if (fileType === 'docx') {
        logger.info(TAG, `Extracting text from DOCX: ${fileName}`);
        const base64 = await FS.readFile(filePath, 'base64');
        const uint8Array = base64ToUint8Array(base64);
        const result = await mammoth.extractRawText({ arrayBuffer: uint8Array.buffer as ArrayBuffer });
        rawText = result.value;
      } else if (fileType === 'txt' || fileType === 'md') {
        logger.info(TAG, `Reading text file: ${fileName}`);
        rawText = await FS.readFile(filePath, 'utf8');
      } else {
        status = 'unsupported_type';
        throw new Error(`Format '${fileType}' is not supported yet.`);
      }

      const normalizedText = this.normalizeText(rawText);

      if (!normalizedText) {
        status = 'empty_document';
        throw new Error('Extracted text is empty or contains only whitespace.');
      }

      logger.debug(TAG, `Document parsed successfully. Char count: ${normalizedText.length}`);
      logger.info(TAG, `Raw text preview (first 1000 chars): ${normalizedText.substring(0, 1000)}`);

      const chunkOptions = { size: 1500, overlap: 150 };
      const chunkTexts = chunkText(normalizedText, chunkOptions);

      const docId = `doc_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const chunks: DocumentChunk[] = chunkTexts.map((text, index) => ({
        id: `${docId}_chunk_${index}`,
        docId,
        text,
        chunkIndex: index,
      }));

      const stat = await FS.stat(filePath);

      const metadata: ProcessedDocument['metadata'] = {
        id: docId,
        name: fileName,
        type: fileType,
        size: stat.size,
        uri: filePath,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        totalChunks: chunks.length,
        estCharCount: normalizedText.length,
        status,
        ocrUsed: isOcrFallbackUsed,
      };

      logger.info(TAG, `Document successfully indexed: ${fileName}`, {
        chunks: chunks.length,
        size: stat.size,
      });

      return {
        metadata,
        rawText,
        normalizedText,
        chunks,
      };
    } catch (error: any) {
      logger.error(TAG, `Processing failed for ${fileName}`, error);

      const errorStatus: ParserStatus =
        status !== 'success' ? status : 'parse_error';

      const message = typeof error === 'string' ? error : error?.message || 'Unknown processing error';

      throw {
        message: message,
        code: 'PROCESS_ERROR',
        status: errorStatus,
      };
    } finally {
      timer();
    }
  }

  private getFileType(fileName: string): string {
    return fileName.split('.').pop()?.toLowerCase() || '';
  }

  private normalizeText(text: string): string {
    return text
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}
