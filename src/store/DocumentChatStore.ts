import { makeAutoObservable, runInAction } from 'mobx';
import { Document } from '../core/types/document';
import { MessageType } from '../utils/types';
import { user, assistant } from '../utils/chat';
import { DocumentService } from '../core/services/DocumentService';
import { DocumentQAService } from '../core/services/DocumentQAService';
import { EmbeddingService } from '../core/services/EmbeddingService';
import { VectorStoreService } from '../core/services/VectorStoreService';
import { ContextCompressionService } from '../core/services/ContextCompressionService';
import { resolveLocalUri } from '../core/utils/fileResolver';
import { logger } from '../core/services/Logger';

const TAG = 'DOCUMENT_CHAT_STORE';

export class DocumentChatStore {
  documents: Document[] = [];
  activeDocumentId: string | null = null;
  messages: MessageType.Any[] = [];
  isGenerating = false;
  isIndexing = false;
  indexingStatus = '';
  errorMessage: string | null = null;
  lastUsedOcr = false; // NEW: Track if last imported doc used OCR

  public documentService = new DocumentService();
  public embeddingService = new EmbeddingService();
  public vectorStore = new VectorStoreService();
  public compressionService = new ContextCompressionService(this.embeddingService);
  public qaService = new DocumentQAService(this.embeddingService, this.vectorStore, this.compressionService);

  constructor() {
    try {
      makeAutoObservable(this);
      logger.info(TAG, 'DocumentChatStore initialized.');
    } catch (error: any) {
      console.error('Failed to initialize DocumentChatStore', error);
    }
  }

  get activeDocument(): Document | undefined {
    return this.documents.find(d => d.id === this.activeDocumentId);
  }

  /**
   * Imports a document file and indexes it locally.
   */
  async importDocument(filePath: string, fileName: string, embeddingModelPath: string): Promise<void> {
      runInAction(() => {
          this.isIndexing = true;
          this.indexingStatus = 'Resolving file...';
          this.errorMessage = null;
      });

      try {
          // Verify services are present
          if (!this.documentService || !this.embeddingService || !this.vectorStore) {
             throw new Error('Required AI services are not initialized.');
          }

          const resolvedPath = await resolveLocalUri(filePath, fileName);
          
          runInAction(() => {
            this.indexingStatus = 'Parsing document contents...';
          });

          const processed = await this.documentService.processDocument(resolvedPath, fileName, filePath);
          
          if (processed.metadata.status === 'success') {
                runInAction(() => {
                    this.indexingStatus = 'Generating embeddings...';
                });

                // 1. Generate embeddings for chunks
                await this.embeddingService.loadModel(embeddingModelPath);
                
                try {
                    const chunksToEmbed = processed.chunks.map(c => ({ id: c.id, text: c.text }));
                    const embeddings = await this.embeddingService.embedBatch(chunksToEmbed);
                    
                    runInAction(() => {
                        this.indexingStatus = 'Saving to vector store...';
                    });

                    // 2. Save to vector store
                    const successVectors = embeddings
                        .filter(e => e.status === 'success' || e.status === 'stub_mode')
                        .map(e => e.vector);

                    if (successVectors.length === 0) {
                        throw new Error('No valid embeddings were generated.');
                    }

                    await this.vectorStore.saveBatch(successVectors, processed.chunks);
                    
                    runInAction(() => {
                        this.documents.push(processed.metadata);
                        this.activeDocumentId = processed.metadata.id;
                        this.lastUsedOcr = processed.metadata.ocrUsed || false;
                        this.isIndexing = false;
                        this.indexingStatus = '';
                    });
                } finally {
                    await this.embeddingService.releaseModel();
                }
           } else {
              throw new Error(`Parsing failed with status: ${processed.metadata.status}`);
           }
      } catch (error: any) {
          logger.error(TAG, 'Import failed', error);
          const message = typeof error === 'string' ? error : error?.message || 'Import failed.';
          runInAction(() => {
              this.isIndexing = false;
              this.errorMessage = message;
              this.indexingStatus = '';
          });
      }
  }

  /**
   * Asks a question to the active document.
   */
  async askQuestion(question: string, embeddingModelPath: string): Promise<void> {
      if (!this.activeDocumentId) {
          console.warn('No active document selected for QA.');
          return;
      }

      const timestamp = Date.now();
      const userMsg: MessageType.Text = {
         id: `msg_user_${timestamp}`,
         type: 'text',
         text: question,
         createdAt: timestamp,
         author: user
      };

      runInAction(() => {
          this.messages = [userMsg, ...this.messages];
          this.isGenerating = true;
          this.errorMessage = null;
      });

      try {
          const response = await this.qaService.answerQuestion(question, embeddingModelPath, undefined, this.activeDocumentId || undefined);
          
          const assistantTimestamp = Date.now();
          const assistantMsg: MessageType.Text = {
             id: `msg_assistant_${assistantTimestamp}`,
             type: 'text',
             text: response.answer,
             createdAt: assistantTimestamp,
             author: assistant,
             metadata: {
                 // Add supporting chunks for UI context previews triggers
                 sourceChunks: response.sourceChunks
             }
          };

          runInAction(() => {
              this.messages = [assistantMsg, ...this.messages];
          });
      } catch (error: any) {
          logger.error(TAG, 'Document QA Failed', error);
          const message = typeof error === 'string' ? error : error?.message || 'QA Generation failed';
          const errorTimestamp = Date.now();
          const errorMsg: MessageType.Text = {
             id: `msg_error_${errorTimestamp}`,
             type: 'text',
             text: `Error: ${message}`,
             createdAt: errorTimestamp,
             author: assistant
          };
          runInAction(() => {
              this.messages = [errorMsg, ...this.messages];
          });
      } finally {
          runInAction(() => {
              this.isGenerating = false;
          });
      }
  }

  /**
   * Retrieves relevant context from the active document without executing LLM completion.
   * Useful for mixing context into existing chat flows.
   */
  async getRelevantContext(question: string, embeddingModelPath: string): Promise<string> {
      logger.info(TAG, `getRelevantContext called. activeDocumentId: ${this.activeDocumentId}`);
      if (!this.activeDocumentId) return '';

      try {
          logger.info(TAG, `Loading embedding model: ${embeddingModelPath}`);
          await this.embeddingService.loadModel(embeddingModelPath);
          const embedResult = await this.embeddingService.embedText({
              id: `query_${Date.now()}`,
              text: question,
          });
          logger.info(TAG, `embedResult status: ${embedResult.status}`);

          if (embedResult.status !== 'stub_mode' && embedResult.status !== 'success') {
              throw new Error('Embedding generation failed');
          }

          logger.info(TAG, `Running hybrid search for docId: ${this.activeDocumentId}...`);
          const retrievalResult = await this.qaService.retrieveContext(
              question,
              embeddingModelPath,
              this.activeDocumentId || undefined,
          );
          let resultsCount = retrievalResult?.sourceChunks?.length || 0;
          let context = retrievalResult?.context || '';
          logger.info(TAG, `retrievalResult count: ${resultsCount}`);

          if (resultsCount === 0 && this.activeDocumentId) {
              logger.warn(TAG, `No hybrid results found for docId: ${this.activeDocumentId}. Falling back to initial chunks for overview.`);
              
              const fallbackChunks = await this.vectorStore.getChunksByDocId(this.activeDocumentId, 5);
              if (fallbackChunks.length > 0) {
                  context = fallbackChunks.map(c => c.text).join(' ');
                  logger.info(TAG, `Fallback success. Loaded ${fallbackChunks.length} chunks directly from storage.`);
                  return context;
              }
              return '';
          }

          if (!context && resultsCount === 0) {
              return '';
          }

          logger.info(TAG, `Final context length: ${context.length}`);
          return context;
      } catch (error) {
          logger.error(TAG, 'getRelevantContext FAILED', error);
          try { await this.embeddingService.releaseModel(); } catch (_) {}
          return '';
      }
  }

  setActiveDocument(docId: string) {
      this.activeDocumentId = docId;
      // Clear messages when switching docs or keep them? 
      this.messages = [];
  }

  clearActiveDocument() {
      this.activeDocumentId = null;
  }

  clearMessages() {
      this.messages = [];
  }

  /**
   * Clears all indexed documents, metadata, and local vector store (Module 23).
   */
  async clearAllDocuments(): Promise<void> {
      try {
          await this.vectorStore.clearStore();
          runInAction(() => {
              this.documents = [];
              this.activeDocumentId = null;
              this.messages = [];
              console.log('DocumentChatStore: All documents and indices cleared.');
          });
      } catch (error: any) {
          console.error('DocumentChatStore: Failed to clear documents:', error);
          throw error;
      }
  }
}

export const documentChatStore = new DocumentChatStore();
