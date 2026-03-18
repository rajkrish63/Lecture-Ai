import {getApp} from '@react-native-firebase/app';
import {
  initializeAppCheck as fbInitializeAppCheck,
} from '@react-native-firebase/app-check';

import {APPCHECK_DEBUG_TOKEN_ANDROID, APPCHECK_DEBUG_TOKEN_IOS} from '@env';

// Track initialization status
let isAppCheckInitialized = false;
let appCheckInstance: any;

export const initializeAppCheck = async () => {
  if (isAppCheckInitialized) {
    return;
  }

  try {
    // Ensure Firebase app is initialized first
    let app;
    try {
      app = getApp();
    } catch (e) {
      console.warn('Firebase app is not initialized or missing native module - skipping App Check');
      return;
    }

    if (!app) {
      // Gracefully handle missing app instead of throwing
      return;
    }

    // Skip App Check initialization if debug tokens are not configured in dev mode
    if (
      __DEV__ &&
      (!APPCHECK_DEBUG_TOKEN_ANDROID || !APPCHECK_DEBUG_TOKEN_IOS)
    ) {
      console.warn(
        'Firebase App Check debug tokens not configured - skipping initialization in dev mode',
      );
      return;
    }

    // We omit AppCheck provider configuration if we are decoupling Firebase
    // or if the native module is missing. 
    // This allows the app to start without crashing.
    
    /* 
    const rnfbProvider = new (require('@react-native-firebase/app-check').ReactNativeFirebaseAppCheckProvider)();
    rnfbProvider.configure({
      android: { ... }
    });
    */

    isAppCheckInitialized = true;
    console.info('Firebase App Check skipped - using decoupled mode');
  } catch (error) {
    console.error('Failed to initialize Firebase App Check:', error);
    throw error;
  }
};

// Get a fresh App Check token
export const getAppCheckToken = async () => {
  try {
    const {token} = await appCheckInstance.getToken();
    return token;
  } catch (error) {
    console.error('Failed to get App Check token:', error);
    throw error;
  }
};
