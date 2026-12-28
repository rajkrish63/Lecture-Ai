module.exports = function (api) {
  const isTest = api.env('test'); // do NOT call api.cache(true) together with api.env

  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      !isTest && ['module:react-native-dotenv', {moduleName: '@env'}],
      ['@babel/plugin-proposal-decorators', {legacy: true}],
      '@babel/plugin-transform-export-namespace-from',
      // Jest cannot run native import() calls
      isTest && '@babel/plugin-transform-dynamic-import',
      'react-native-worklets/plugin', // must stay last
    ].filter(Boolean),
  };
};
