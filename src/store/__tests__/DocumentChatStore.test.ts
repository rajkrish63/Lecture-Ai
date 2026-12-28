import {Platform} from 'react-native';

import {logger} from '../../core/services/Logger';
import {chunkText} from '../../core/utils/chunking';
import {getEmbeddingsDir} from '../../core/utils/filePaths';
import {DocumentChatStore} from '../DocumentChatStore';

const mockFiles = new Map<string, string>();
jest.mock('@dr.pogodin/react-native-fs', () => ({
  DocumentDirectoryPath: '/documents',
  MainBundlePath: '/App.app',
  exists: async (path: string) => mockFiles.has(path) || path === '/model.gguf',
  mkdir: async (path: string) => void mockFiles.set(path, ''),
  readFile: async (path: string) => mockFiles.get(path),
  writeFile: async (path: string, data: string) =>
    void mockFiles.set(path, data),
  unlink: async (path: string) => void mockFiles.delete(path),
  stat: async (path: string) => ({size: mockFiles.get(path)?.length ?? 0}),
}));

// Bag-of-words vectors: texts that share words get similar embeddings
const mockEmbed = (text: string) => {
  const vector = new Array(512).fill(0);
  for (const word of text.toLowerCase().split(/\W+/).filter(Boolean)) {
    let hash = 0;
    for (const char of word) {
      hash = (hash * 31 + char.charCodeAt(0)) % 512;
    }
    vector[hash] += 1;
  }
  return vector;
};
jest.mock('llama.rn', () => ({
  initLlama: async () => ({
    embedding: async (text: string) => ({embedding: mockEmbed(text)}),
    release: async () => {},
  }),
}));
jest.mock('react-native-pdf-extractor', () => ({BaseExtractor: {}}));
jest.mock('../ModelStore', () => ({modelStore: {}}));
jest.mock('../UIStore', () => ({uiStore: {lowMemoryMode: false}}));
jest.mock('../../utils/chat', () => ({user: {}, assistant: {}}));

const MODEL = '/model.gguf';
const filler = (topic: string, count = 30) =>
  Array.from(
    {length: count},
    (_, i) => `${topic} statement number ${i} covers background material. `,
  ).join('');

const importText = async (
  store: DocumentChatStore,
  name: string,
  text: string,
) => {
  mockFiles.set(`/${name}`, text);
  await store.importDocument(`/${name}`, name, MODEL);
  expect(store.errorMessage).toBeNull();
  return store.activeDocumentId!;
};

describe('DocumentChatStore', () => {
  beforeEach(() => {
    mockFiles.clear();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'debug').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('finds a fact inside a long document', async () => {
    const store = new DocumentChatStore();
    const text = `${filler('Biology', 150)}The enzyme zanthorin melts at 451 kelvin. ${filler('Chemistry', 150)}`;
    await importText(store, 'a.txt', text);

    const question = 'At what kelvin does zanthorin melt?';
    expect(await store.getRelevantContext(question, MODEL)).toContain('451');
  });

  it('restores documents and the attached document after a restart', async () => {
    const id = await importText(
      new DocumentChatStore(),
      'a.txt',
      filler('Alpha'),
    );

    const restarted = new DocumentChatStore();
    await restarted.ready;
    expect(restarted.documents.map(d => d.name)).toEqual(['a.txt']);
    expect(restarted.activeDocumentId).toBe(id);
    expect(await restarted.getRelevantContext('Alpha?', MODEL)).toContain(
      'Alpha',
    );
  });

  it('removes only the requested document', async () => {
    const store = new DocumentChatStore();
    const a = await importText(store, 'a.txt', filler('Alpha'));
    const b = await importText(store, 'b.txt', filler('Beta'));

    await store.removeDocument(b);
    expect(store.documents.map(d => d.id)).toEqual([a]);
    expect(store.activeDocumentId).toBeNull();
    expect(await store.vectorStore.getChunksByDocId(b)).toHaveLength(0);
    expect(await store.vectorStore.getChunksByDocId(a)).not.toHaveLength(0);
  });

  it('dismissing an error keeps the documents', async () => {
    const store = new DocumentChatStore();
    await importText(store, 'a.txt', filler('Alpha'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockFiles.set('/empty.txt', ' ');
    await store.importDocument('/empty.txt', 'empty.txt', MODEL);
    expect(store.errorMessage).toMatch(/empty/);

    store.clearError();
    expect(store.errorMessage).toBeNull();
    expect(store.documents).toHaveLength(1);
  });

  it('stores the index in a writable folder on iOS', () => {
    const os = Platform.OS;
    (Platform as any).OS = 'ios';
    expect(getEmbeddingsDir()).toBe('/documents/embeddings');
    (Platform as any).OS = os;
  });

  it('does not emit a chunk that only repeats the overlap', () => {
    const options = {size: 1500, overlap: 150};
    expect(chunkText('x'.repeat(1500), options)).toHaveLength(1);
    expect(chunkText('x'.repeat(1501), options)).toHaveLength(2);
  });

  it('logs the actual tag and message', () => {
    logger.info('TAG', 'hello');
    expect(console.log).toHaveBeenCalledWith(
      expect.stringMatching(/\[INFO\] \[TAG\] hello$/),
    );
  });
});
