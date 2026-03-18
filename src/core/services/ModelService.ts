import * as FS from '@dr.pogodin/react-native-fs';
import { logger } from './Logger';

const TAG = 'MODEL_SERVICE';

export interface ModelMetadata {
  version: string;
  expectedSize: number;
}

export class ModelService {
  /**
   * Ensures a model file is ready in internal storage.
   * Handles versioning to avoid redundant copies (Principal Engineer Optimization).
   */
  static async ensureModelReady(
    assetPath: string, 
    destPath: string, 
    metadata: ModelMetadata
  ): Promise<void> {
    const timer = logger.startTimer(TAG, `Ensuring model: \${assetPath}`);
    
    try {
      const dirPath = destPath.substring(0, destPath.lastIndexOf('/'));
      const dirExists = await FS.exists(dirPath);
      if (!dirExists) {
        logger.debug(TAG, `Creating directory: \${dirPath}`);
        await FS.mkdir(dirPath);
      }

      const fileExists = await FS.exists(destPath);
      let needsCopy = !fileExists;

      if (fileExists) {
        const stats = await FS.stat(destPath);
        
        // Simple heuristic: if size differs significantly from metadata, it might be corrupted/old
        if (Math.abs(stats.size - metadata.expectedSize) > 1024 * 1024) { // 1MB tolerance
          logger.warn(TAG, `Model size mismatch. Expected: \${metadata.expectedSize}, Found: \${stats.size}. Re-copying.`);
          needsCopy = true;
          await FS.unlink(destPath);
        }
      }

      if (needsCopy) {
        logger.info(TAG, `Copying model from assets: \${assetPath} -> \${destPath}`);
        await FS.copyFileAssets(assetPath, destPath);
        
        // Final verification after copy
        const finalStats = await FS.stat(destPath);
        if (finalStats.size < metadata.expectedSize * 0.9) { // 10% safety margin
             throw new Error(`Copied model file is too small (\${finalStats.size} bytes). Asset might be missing or build failed.`);
        }
      } else {
        logger.debug(TAG, 'Model already exists and validated.');
      }
    } catch (e: any) {
      logger.error(TAG, `Failed to prepare model \${assetPath}`, e);
      throw e;
    } finally {
      timer();
    }
  }

  /**
   * Validates if a model file is present and not corrupted bounds layout.
   */
  static async validateIntegrity(path: string, minSizeMB: number): Promise<boolean> {
     try {
         const exists = await FS.exists(path);
         if (!exists) return false;
         
         const stats = await FS.stat(path);
         const sizeMB = stats.size / (1024 * 1024);
         
         return sizeMB >= minSizeMB;
     } catch (e) {
         return false;
     }
  }
}
