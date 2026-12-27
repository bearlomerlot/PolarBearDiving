import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.polarbeardiving.app',
  appName: 'PolarBearDiving',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#031325',
  },
  ios: {
    contentInset: 'always',
    backgroundColor: '#031325',
    preferredContentMode: 'mobile',
  },
};

export default config;
