import * as FS from '@dr.pogodin/react-native-fs';

// The iOS app bundle is read-only, so app data must live in the documents directory.
export const getBaseDir = () => FS.DocumentDirectoryPath;

export const getEmbeddingsDir = () => `${getBaseDir()}/embeddings`;
export const getAudioDir = () => `${getBaseDir()}/audio`;
export const getDocsDir = () => `${getBaseDir()}/documents`;
