import type { ExpoConfig, ConfigContext } from 'expo/config';
import pkg from './package.json';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Portal do Cliente',
  slug: 'app-portal-cliente',
  version: pkg.version,
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'palmastecportal',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.palmastec.portalcliente',
    infoPlist: {
      NSFaceIDUsageDescription:
        'Use o Face ID para desbloquear o Portal do Cliente PalmasTec com segurança.',
    },
  },
  android: {
    package: 'com.palmastec.portalcliente',
    versionCode: pkg.androidVersionCode ?? 1,
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/images/android-icon-foreground.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-local-authentication',
      {
        faceIDPermission:
          'Permita o uso do Face ID para desbloquear o Portal do Cliente com segurança.',
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#eff6ff',
        image: './assets/images/splash-icon.png',
        imageWidth: 160,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
