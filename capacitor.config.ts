import type { CapacitorConfig } from '@capacitor/cli';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const serverUrl = process.env.CAP_SERVER_URL?.trim();
const liveOrigin = serverUrl?.replace(/\/+$/, "");
const liveHostname = liveOrigin ? new URL(liveOrigin).hostname : undefined;
const startUrl = liveOrigin ? `${liveOrigin}/login` : undefined;

writeOfflinePage();

const config: CapacitorConfig = {
  appId: 'com.pnwc.equipment',
  appName: 'PNWC',
  webDir: 'native-shell',
  plugins: {
    // The logo splash stays until the site calls SplashScreen.hide() as its
    // animated splash takes over (AnimatedSplash.jsx). MainActivity hides it
    // for the offline page, which can't, and after a timeout as a backstop.
    SplashScreen: {
      launchShowDuration: 10000,
      launchAutoHide: false,
      backgroundColor: '#ffffff',
      showSpinner: false
    },
    StatusBar: {
      backgroundColor: '#ffffff',
      style: 'LIGHT'
    }
  },
  ...(liveOrigin
    ? {
        server: {
          url: startUrl,
          // Shown instead of Android's raw error page when the site can't load.
          errorPath: 'offline.html',
          cleartext: liveOrigin.startsWith('http://'),
          allowNavigation: liveHostname ? [liveHostname] : []
        }
      }
    : {})
};

export default config;

/**
 * Builds native-shell/offline.html (git-ignored) from
 * scripts/native/offline.template.html on every `cap sync` / `cap copy`:
 * fills in the live address and inlines the logo, because Capacitor serves
 * only that one file locally when server.url is set.
 */
function writeOfflinePage() {
  const root = process.cwd();
  const image = (name: string) =>
    `data:image/png;base64,${readFileSync(join(root, 'scripts', 'native', 'img', `${name}.png`)).toString('base64')}`;
  const html = readFileSync(join(root, 'scripts', 'native', 'offline.template.html'), 'utf8')
    .replace('{{SERVER_URL}}', JSON.stringify(startUrl ?? null))
    .replace('{{LOGO_HANDS}}', image('logo-hands'))
    .replace('{{LOGO_HEART}}', image('logo-heart'))
    .replace('{{LOGO_NAME}}', image('logo-name'));
  writeFileSync(join(root, 'native-shell', 'offline.html'), html);
}
