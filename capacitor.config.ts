import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.CAP_SERVER_URL?.trim();
const liveOrigin = serverUrl?.replace(/\/+$/, "");
const liveHostname = liveOrigin ? new URL(liveOrigin).hostname : undefined;

const config: CapacitorConfig = {
  appId: 'com.pnwc.equipment',
  appName: 'PNWC',
  webDir: 'out',
  plugins: {
    // The app hides the splash as soon as it mounts (NativeShell); this is
    // the fallback if the server page never loads.
    SplashScreen: {
      launchShowDuration: 3000,
      launchAutoHide: true,
      backgroundColor: '#ffffff',
      showSpinner: false
    },
    StatusBar: {
      backgroundColor: '#143e34',
      style: 'DARK'
    }
  },
  ...(liveOrigin
    ? {
        server: {
          url: `${liveOrigin}/login`,
          cleartext: liveOrigin.startsWith('http://'),
          allowNavigation: liveHostname ? [liveHostname] : []
        }
      }
    : {})
};

export default config;
