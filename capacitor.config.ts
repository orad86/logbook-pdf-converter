import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aerologic.logbookpdfconverter',
  appName: 'Logbook PDF Converter',
  webDir: 'out',
  ios: {
    contentInset: 'always',
    backgroundColor: '#0f172a',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#0f172a',
      showSpinner: false,
    },
  },
};

export default config;
