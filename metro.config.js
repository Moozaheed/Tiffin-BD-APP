const { getDefaultConfig } = require('@expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Native-only modules → web mocks when bundling for web
const WEB_MOCKS = {
  'react-native-keychain': path.resolve(__dirname, 'src/lib/mocks/keychain.mock.ts'),
  '@react-native-firebase/messaging': path.resolve(__dirname, 'src/lib/mocks/firebase-messaging.mock.ts'),
  'react-native-sound': path.resolve(__dirname, 'src/lib/mocks/sound.mock.ts'),
  'react-native-sunmi-inner-printer': path.resolve(__dirname, 'src/lib/mocks/sunmi-printer.mock.ts'),
  'react-native-config': path.resolve(__dirname, 'src/lib/mocks/react-native-config.mock.ts'),
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && WEB_MOCKS[moduleName]) {
    return { filePath: WEB_MOCKS[moduleName], type: 'sourceFile' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
