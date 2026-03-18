/**
 * Utility functions for model format validation and identification.
 */

/**
 * Checks if the provided filename corresponds to a supported model format.
 * Currently, only GGUF format is supported by the llama.rn runtime.
 * 
 * @param filename - The name or path of the model file
 * @returns boolean - true if the format is supported, false otherwise
 */
export const isSupportedModelFormat = (filename: string): boolean => {
  if (!filename) return false;
  return filename.toLowerCase().endsWith('.gguf');
};

/**
 * Standard error message for unsupported model formats.
 */
export const SUPPORTED_MODEL_FORMAT_MESSAGE = 'Unsupported model format. Please use a supported GGUF model (.gguf).';
