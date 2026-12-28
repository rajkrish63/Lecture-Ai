/* eslint-env jest */
// Native modules do not exist in Jest, so replace the ones loaded at import time.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@dr.pogodin/react-native-fs', () => ({
  DocumentDirectoryPath: '/documents',
  CachesDirectoryPath: '/caches',
  exists: jest.fn().mockResolvedValue(false),
  mkdir: jest.fn().mockResolvedValue(undefined),
  readFile: jest.fn().mockResolvedValue(''),
  writeFile: jest.fn().mockResolvedValue(undefined),
  unlink: jest.fn().mockResolvedValue(undefined),
  stat: jest.fn().mockResolvedValue({size: 0}),
}));

jest.mock('react-native-device-info', () =>
  require('react-native-device-info/jest/react-native-device-info-mock'),
);

jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest'),
);

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
    signOut: jest.fn(),
  },
  statusCodes: {},
}));

jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  types: {},
  errorCodes: {},
  isErrorWithCode: jest.fn(() => false),
}));

// Same database API, but in memory instead of native SQLite
jest.mock('@nozbe/watermelondb/adapters/sqlite', () => {
  const LokiJSAdapter = require('@nozbe/watermelondb/adapters/lokijs').default;
  return {
    __esModule: true,
    default: class extends LokiJSAdapter {
      constructor({schema, migrations}) {
        super({
          schema,
          migrations,
          useWebWorker: false,
          useIncrementalIndexedDB: false,
        });
      }
    },
  };
});

// This app's own native modules (src/specs)
jest.mock('../src/specs/NativeHardwareInfo', () => ({
  __esModule: true,
  default: {
    getCPUInfo: jest.fn().mockResolvedValue({cores: 4}),
    getGPUInfo: jest.fn().mockResolvedValue({renderer: '', vendor: ''}),
    getChipset: jest.fn().mockResolvedValue('test'),
    getAvailableMemory: jest.fn().mockResolvedValue(4 * 1024 ** 3),
  },
}));

jest.mock('../src/specs/NativeKeepAwake', () => ({
  __esModule: true,
  default: {activate: jest.fn(), deactivate: jest.fn()},
}));

jest.mock('../src/specs/NativeDownloadModule', () => ({
  __esModule: true,
  default: {
    addListener: jest.fn(),
    removeListeners: jest.fn(),
    startDownload: jest.fn().mockResolvedValue({downloadId: 'test'}),
    cancelDownload: jest.fn().mockResolvedValue(true),
    getActiveDownloads: jest.fn().mockResolvedValue([]),
    reattachDownloadObserver: jest.fn().mockResolvedValue(true),
  },
}));

jest.mock('@react-native-firebase/app', () => ({getApp: jest.fn()}));
jest.mock('@react-native-firebase/app-check', () => ({
  initializeAppCheck: jest.fn(),
  getToken: jest.fn().mockResolvedValue({token: 'test'}),
  ReactNativeFirebaseAppCheckProvider: class {
    configure() {}
  },
}));

jest.mock('react-native-vision-camera', () => ({
  Camera: 'Camera',
  useCameraDevice: jest.fn(),
  useCameraPermission: () => ({
    hasPermission: false,
    requestPermission: jest.fn(),
  }),
}));

jest.mock('llama.rn', () => ({
  initLlama: jest.fn(),
  loadLlamaModelInfo: jest.fn(),
  LlamaContext: class {},
}));

// virtual: whisper.rn's package exports have no entry Jest can resolve
jest.mock('whisper.rn', () => ({initWhisper: jest.fn()}), {virtual: true});

jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: {trigger: jest.fn()},
  trigger: jest.fn(),
}));

jest.mock('@react-native-clipboard/clipboard', () => ({
  __esModule: true,
  default: {setString: jest.fn(), getString: jest.fn()},
}));

// Jest loads the web build of mobx-react-lite, which only needs this function
jest.mock('react-dom', () => ({unstable_batchedUpdates: fn => fn()}), {
  virtual: true,
});

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: {open: jest.fn()},
}));
