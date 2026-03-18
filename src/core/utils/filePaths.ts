import { Platform } from 'react-native';
import * as FS from '@dr.pogodin/react-native-fs';

export const getBaseDir = () => {
  return Platform.OS === 'ios' ? FS.MainBundlePath : FS.DocumentDirectoryPath;
};

export const getEmbeddingsDir = () => `${getBaseDir()}/embeddings`;
export const getAudioDir = () => `${getBaseDir()}/audio`;
export const getDocsDir = () => `${getBaseDir()}/documents`;
