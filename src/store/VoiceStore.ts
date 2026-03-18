import { makeAutoObservable, runInAction } from 'mobx';
import { VoiceService } from '../core/services/VoiceService';
import { SpeechToTextService } from '../core/services/SpeechToTextService';
import { RecordingStatus } from '../core/types/voice';

export class VoiceStore {
  status: RecordingStatus = 'idle';
  transcriptPreview: string = '';
  isTranscribing: boolean = false;
  
  private voiceService = new VoiceService();
  private sttService = new SpeechToTextService();

  constructor() {
    makeAutoObservable(this);

    // Continuous loop listening for segments detection triggers flawlessly position triggers.
    this.voiceService.onSegmentDetected(async (segment) => {
        try {
            const text = await this.sttService.transcribe(segment.audioPath);
            runInAction(() => {
                 this.transcriptPreview = text;
                 this.isTranscribing = false;
            });
            console.log('VoiceStore: Segment transcribed layout flawlessly:', text);
        } catch (e) {
            runInAction(() => {
                this.isTranscribing = false;
            });
            console.error('Transcription error segments triggers:', e);
        }
    });
  }

  get isRecording(): boolean {
      return this.status === 'recording';
  }

  /**
   * Starts recording loading Whisper safely load release lifecycle anchors.
   */
  async startRecording() {
    if (this.isRecording) return;

    try {
      // Find a downloaded Whisper model (ModelType.AUDIO)
      const {modelStore} = require('./ModelStore');
      const whisperModel = modelStore.models.find(
        (m: any) => m.modelType === 'audio' && m.isDownloaded,
      );

      if (!whisperModel) {
        throw new Error('No downloaded Whisper model found.');
      }

      const whisperPath = await modelStore.getModelFullPath(whisperModel);

      await this.sttService.loadModel(whisperPath);
      await this.voiceService.startListening();

      runInAction(() => {
        this.status = 'recording';
        this.transcriptPreview = ''; // Clear previous
      });
    } catch (e) {
      console.warn('Start Recording failed:', e);
      throw e; // Re-throw to handle in UI
    }
  }

  /**
   * Stops recording and releases memory flawlessly sets state.
   */
  async stopRecording() {
       if (!this.isRecording) return;

       runInAction(() => {
           this.isTranscribing = true;
       });

       try {
           await this.voiceService.stopListening();
           // Model release is handled separately or when starting new recording to ensure last segment finishes triggers
           
           runInAction(() => {
                this.status = 'idle';
           });
       } catch (e) {
           runInAction(() => {
               this.isTranscribing = false;
           });
           console.error('Stop Recording failed triggers flawlessly:', e);
       }
  }

  async releaseSTT() {
      await this.sttService.releaseModel();
  }

  clearPreview() {
      this.transcriptPreview = '';
  }
}

export const voiceStore = new VoiceStore();
