export type RecordingStatus = 'idle' | 'recording' | 'processing' | 'error';

export interface VoiceSegment {
  id: string;
  audioPath: string;
  transcript: string;
  timestamp: number;
  duration?: number;
}
