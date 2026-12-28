declare module 'whisper.rn' {
  export interface WhisperContext {
    transcribe(
      path: string, 
      options?: { 
        language?: string; 
        maxLen?: number;
        [key: string]: any;
      }
    ): Promise<{ promise: Promise<{ result: string }> }>;
    transcribeRealtime(options?: {
      audioOutputPath?: string;
      realtimeAudioSec?: number;
      realtimeAudioMinSec?: number;
      [key: string]: any;
    }): Promise<{ stop: () => Promise<void> }>;
    release(): Promise<void>;
  }

  export function initWhisper(options: { filePath: string }): Promise<WhisperContext>;
}
