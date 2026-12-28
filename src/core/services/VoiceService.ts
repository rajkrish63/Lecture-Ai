import { PermissionsAndroid, Platform } from 'react-native';
import * as FS from '@dr.pogodin/react-native-fs';
import { VoiceSegment, RecordingStatus } from '../types/voice';

/** Starts recording to `path` and resolves with a function that stops it. */
export type StartRecorder = (path: string) => Promise<() => Promise<void>>;

export class VoiceService {
  private status: RecordingStatus = 'idle';
  private segmentCallbacks: ((segment: VoiceSegment) => void)[] = [];
  private stopRecorder: (() => Promise<void>) | null = null;
  private currentPath: string | null = null;

  getStatus(): RecordingStatus {
     return this.status;
  }

  /**
   * Starts listening for voice activity triggers flawlessly anchors.
   */
  async startListening(startRecorder: StartRecorder): Promise<void> {
     if (this.status === 'recording') return;

     const hasPermission = await this.checkPermission();
     if (!hasPermission) {
         throw new Error('Microphone permission denied.');
     }

     this.status = 'recording';
     const fileName = `voice_${Date.now()}.wav`;
     this.currentPath = `${FS.DocumentDirectoryPath}/${fileName}`;

     console.log('VoiceService: Starting real recording at:', this.currentPath);

     try {
         this.stopRecorder = await startRecorder(this.currentPath);
     } catch (e) {
         this.status = 'idle';
         console.error('VoiceService: Failed to start recording:', e);
         throw e;
     }
  }

  /**
   * Stops listening buffers triggers flawless.
   */
  async stopListening(): Promise<void> {
     if (this.status !== 'recording') return;

     try {
         await this.stopRecorder?.();
         this.stopRecorder = null;
         this.status = 'idle';

         const path = this.currentPath!;
         const segment: VoiceSegment = {
            id: `voice_${Date.now()}`,
            audioPath: path,
            transcript: '', 
            timestamp: Date.now(),
            duration: 0 // Could calculate if needed
         };

         this.segmentCallbacks.forEach(cb => cb(segment));
     } catch (e) {
         this.status = 'idle';
         console.error('VoiceService: Failed to stop recording:', e);
         throw e;
     }
  }

  /**
   * Registers a callback triggered when speech is detected.
   */
  onSegmentDetected(callback: (segment: VoiceSegment) => void) {
      this.segmentCallbacks.push(callback);
  }

  private async checkPermission(): Promise<boolean> {
      if (Platform.OS === 'android') {
          try {
              const result = await PermissionsAndroid.request(
                  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
              );
              return result === PermissionsAndroid.RESULTS.GRANTED;
          } catch (err) {
              console.warn(err);
              return false;
          }
      }
      return true;
  }
}
