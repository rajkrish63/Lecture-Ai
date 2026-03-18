import * as FS from '@dr.pogodin/react-native-fs';
import { logger } from '../services/Logger';

const TAG = 'FILE_RESOLVER';

/**
 * Resolves a local URI (which could be a content:// URI on Android) 
 * to a clean, absolute filesystem path in a writable directory.
 * 
 * Principal Engineer Design: This ensures standard extraction tools 
 * (like mammoth or custom native extractors) can always find the file.
 */
export async function resolveLocalUri(uri: string, fileName: string): Promise<string> {
    const timer = logger.startTimer(TAG, `Resolving URI: ${fileName}`);
    
    try {
        logger.debug(TAG, `Resolving URI: ${uri}`);

        // 1. If it's already a clean file path or file:// URI, normalize it
        if (uri.startsWith('file://')) {
            const cleanPath = uri.replace('file://', '');
            if (await FS.exists(cleanPath)) {
                logger.debug(TAG, `Using existing file path: ${cleanPath}`);
                return cleanPath;
            }
        }
        
        // 2. If it's an absolute path without prefix
        if (uri.startsWith('/') && await FS.exists(uri)) {
            logger.debug(TAG, `Using absolute path: ${uri}`);
            return uri;
        }

        // 3. Handle content:// URIs (Android local picker)
        if (uri.startsWith('content://')) {
            logger.info(TAG, `Detected content URI. Copying to app cache...`);
            
            // Sanitize filename to prevent directory traversal or invalid paths
            const safeLabel = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
            // Try external cache first as native modules (like PDF extractors) often have better access to it
            const baseDir = FS.ExternalCachesDirectoryPath || FS.CachesDirectoryPath;
            const destDir = `${baseDir}/imports`;
            const destPath = `${destDir}/${Date.now()}_${safeLabel}`;
            
            try {
                // Ensure destination directory exists
                const dirExists = await FS.exists(destDir);
                if (!dirExists) {
                    logger.debug(TAG, `Creating imports directory: ${destDir}`);
                    await FS.mkdir(destDir);
                }
                
                // Native copy from content resolver to internal cache
                await FS.copyFile(uri, destPath);
                
                // Verify copy success
                if (!(await FS.exists(destPath))) {
                    throw new Error('Copy operation finished but destination file is missing.');
                }
                
                logger.debug(TAG, `Source (content://) resolved to cache: ${destPath}`);
                return destPath;
            } catch (error: any) {
                logger.error(TAG, `Failed to copy content URI: ${uri}`, error);
                const message = typeof error === 'string' ? error : error?.message || 'Unknown error';
                throw new Error(`Failed to import file: ${message}`);
            }
        }

        throw new Error(`Unsupported URI format or file not found: ${uri}`);
    } catch (error: any) {
        logger.error(TAG, `Failed to resolve URI: ${uri}`, error);
        throw error;
    } finally {
        timer();
    }
}
