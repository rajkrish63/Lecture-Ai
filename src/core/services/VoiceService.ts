import { PermissionsAndroid, Platform } from 'react-native';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import * as FS from '@dr.pogodin/react-native-fs';
import { VoiceSegment, RecordingStatus } from '../types/voice';

export class VoiceService {
  private status: RecordingStatus = 'idle';
  private segmentCallbacks: ((segment: VoiceSegment) => void)[] = [];
  private audioRecorderPlayer = AudioRecorderPlayer;
  private currentPath: string | null = null;

  getStatus(): RecordingStatus {
     return this.status;
  }

  /**
   * Starts listening for voice activity triggers flawlessly anchors.
   */
  async startListening(): Promise<void> {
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
         await this.audioRecorderPlayer.startRecorder(this.currentPath, {
             AudioSamplingRate: 16000,
             AudioChannels: 1,
             // No need for AudioEncodingBitRate for simple ASR
         });
         this.audioRecorderPlayer.addRecordBackListener((e) => {
             // We can monitor progress here if needed
             return;
         });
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
         const result = await this.audioRecorderPlayer.stopRecorder();
         this.audioRecorderPlayer.removeRecordBackListener();
         this.status = 'idle';
         
         const path = this.currentPath || result;
         console.log('VoiceService: Recording stopped, path:', path);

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
              const grants = await PermissionsAndroid.requestMultiple([
                  PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                  PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
              ]);

              if (
                  grants['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.GRANTED
              ) {
                  return true;
              }
              return false;
          } catch (err) {
              console.warn(err);
              return false;
          }
      }
      return true;
  }
}
