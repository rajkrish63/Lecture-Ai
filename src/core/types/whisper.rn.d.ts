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
    release(): Promise<void>;
  }

  export function initWhisper(options: { filePath: string }): Promise<WhisperContext>;
}
