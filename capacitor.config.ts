import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.shefskitchen.android',
  appName: "Shef's Kitchen",
  webDir: 'dist',
  server: {
    // Live-URL mode: Android app loads the production Vercel web app directly,
    // so every web deploy updates the Android app automatically with zero APK rebuilds.
    url: 'https://shefskitchen.vercel.app',
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: [
      'shefskitchen.vercel.app',
      'yesschef.vercel.app',
      '*.vercel.app',
    ],
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_knife',
      iconColor: '#E61E2A',
    },
    StatusBar: {
      overlaysWebView: false,
    },
  },
  android: {
    backgroundColor: '#FFFFFF',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
