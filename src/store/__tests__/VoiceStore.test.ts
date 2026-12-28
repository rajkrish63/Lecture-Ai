import {PermissionsAndroid} from 'react-native';

import {VoiceStore} from '../VoiceStore';

const mockCalls: string[] = [];
const mockRealtime = jest.fn(async (_options: any) => ({
  stop: async () => void mockCalls.push('stop'),
}));
const mockInit = jest.fn(async () => ({
  transcribeRealtime: mockRealtime,
  transcribe: (path: string) => {
    mockCalls.push(`transcribe ${path}`);
    return {promise: Promise.resolve({result: 'hello world'})};
  },
  release: async () => {},
}));
jest.mock('whisper.rn', () => ({initWhisper: () => mockInit()}), {
  virtual: true,
});
jest.mock('@dr.pogodin/react-native-fs', () => ({
  DocumentDirectoryPath: '/documents',
  exists: async () => true,
  unlink: async () => {},
}));
jest.mock('../ModelStore', () => ({
  modelStore: {
    models: [{modelType: 'audio', isDownloaded: true}],
    getModelFullPath: async () => '/whisper.bin',
  },
}));

it('records a WAV file, then transcribes that file', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'debug').mockImplementation(() => {});
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  const store = new VoiceStore();

  for (let i = 0; i < 2; i++) {
    mockCalls.length = 0;
    store.clearPreview();
    await store.startRecording();
    expect(store.isRecording).toBe(true);
    const path = mockRealtime.mock.lastCall![0].audioOutputPath;
    expect(path).toMatch(/\.wav$/);

    await store.stopRecording();
    await new Promise<void>(resolve => setImmediate(() => resolve()));
    expect(mockCalls).toEqual(['stop', `transcribe ${path}`]);
    expect(store.transcriptPreview).toBe('hello world');
    expect(store.isTranscribing).toBe(false);
  }
  // The model is reused, not loaded again for every recording
  expect(mockInit).toHaveBeenCalledTimes(1);
});
