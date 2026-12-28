module.exports = {
  preset: 'react-native',
  setupFiles: [
    '<rootDir>/node_modules/react-native-gesture-handler/jestSetup.js',
    '<rootDir>/jest/setup.js',
  ],
  // These packages ship untranspiled ES modules
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|@react-navigation|@gorhom|@dr\\.pogodin|@nozbe|@flyerhq|@native-html|llama\\.rn|whisper\\.rn|uuid|marked|chat-formatter|http-status-codes|trim-newlines|react-syntax-highlighter)(/|-|$))',
  ],
  moduleNameMapper: {
    '\\.svg$': '<rootDir>/jest/svgMock.js',
    '^@env$': '<rootDir>/jest/env.js',
    // react-hooks needs react-dom; the React Native library has the same renderHook
    '^@testing-library/react-hooks$': '@testing-library/react-native',
  },
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/jest/'],
};
