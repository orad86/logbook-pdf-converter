import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aerologic.logbookpdfconverter',
  appName: 'Logbook PDF Converter',
  webDir: 'out',
  ios: {
    contentInset: 'always',
    // Matches --paper in src/app/theme/tokens.css. This is what shows
    // during rotation and rubber-band scroll, so a mismatch here reads as
    // a flash of the wrong app.
    backgroundColor: '#f5f1e7',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#f5f1e7',
      showSpinner: false,
    },
  },
};

export default config;
