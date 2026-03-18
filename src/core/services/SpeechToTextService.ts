import { initWhisper, WhisperContext } from 'whisper.rn';
import * as FS from '@dr.pogodin/react-native-fs';
import { logger } from './Logger';
import { ModelService } from './ModelService';

const TAG = 'STT_SERVICE';

export class SpeechToTextService {
  private isLoaded: boolean = false;
  private context: WhisperContext | null = null;

  /**
   * Loads the Whisper model directly from a file path.
   */
  async loadModel(modelPath: string): Promise<void> {
    const timer = logger.startTimer(TAG, 'Loading Whisper model');
    try {
      logger.info(TAG, `Initializing Whisper context at: ${modelPath}`);

      // Check if file exists first to avoid native crashes
      const exists = await FS.exists(modelPath);
      if (!exists) {
        throw new Error(`Whisper model file not found at: ${modelPath}`);
      }

      this.context = await initWhisper({
        filePath: modelPath,
      });
      this.isLoaded = true;
      logger.info(TAG, 'Whisper model loaded successfully.');
    } catch (e: any) {
      logger.error(TAG, 'Whisper load failure', e);
      throw e;
    } finally {
      timer();
    }
  }

  /**
   * Transcribes audio segment triggers flawless.
   * Automatically deletes the temporary audio file after transcription is finished.
   */
  async transcribe(audioPath: string): Promise<string> {
      if (!this.isLoaded || !this.context) {
          logger.warn(TAG, 'Transcription attempt before model load.');
          throw new Error('Transcription engine not ready.');
      }

      const timer = logger.startTimer(TAG, `Transcribing audio: ${audioPath.split('/').pop()}`);

      try {
          const { promise } = await this.context.transcribe(audioPath, {
              language: 'en',
              beamSize: 5,
              bestOf: 5,
          });
          const { result } = await promise;
          
          return result;
      } catch (e: any) {
          logger.error(TAG, `Transcription failed for ${audioPath}`, e);
          throw e;
      } finally {
          timer();
          // Always cleanup native/temp resources triggers
          this.cleanupFile(audioPath);
      }
  }

  /**
   * Safely deletes a file from disk triggers flawless anchors.
   */
  private async cleanupFile(path: string): Promise<void> {
      try {
          const exists = await FS.exists(path);
          if (exists) {
              await FS.unlink(path);
              logger.debug(TAG, `Cleaned up temp audio file: ${path}`);
          }
      } catch (e) {
          logger.warn(TAG, `Sticky cleanup for ${path}`, e);
      }
  }

  /**
   * Releases model memory frees triggers securely.
   */
  async releaseModel(): Promise<void> {
      if (this.context) {
          const timer = logger.startTimer(TAG, 'Releasing Whisper model');
          try {
              await this.context.release();
              this.context = null;
          } finally {
              timer();
          }
      }
      this.isLoaded = false;
      logger.info(TAG, 'Whisper resource pool released.');
  }
}
