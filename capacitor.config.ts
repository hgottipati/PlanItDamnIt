import type { CapacitorConfig } from '@capacitor/cli';

// Reverse-DNS bundle id. If you own a different domain for the app, swap the
// first two segments before doing the first App Store submission — you can't
// change the bundle id on an existing App Store listing.
const config: CapacitorConfig = {
  appId: 'com.planitdamnit.app',
  appName: 'PlanItDamnIt',
  webDir: 'dist',

  // We ship the bundled dist/ into the app. Every web update therefore requires
  // an App Store review. To switch to "hosted mode" (web updates ship instantly
  // without a new App Store release), set server.url to your deployed URL.
  // Trade-off: hosted mode requires network on first launch and loses offline
  // warm-start. Keep bundled for launch; revisit later.
  // server: {
  //   url: 'https://planitdamnit.pages.dev',
  //   cleartext: false,
  // },

  ios: {
    // Match the theme_color in the PWA manifest so the status bar area looks
    // intentional even before JS has had a chance to style it.
    backgroundColor: '#FFF9F0',
    // Matches the deepest-safe scroll physics on iOS. Standard for apps.
    contentInset: 'automatic',
    // Limit the web view to WKWebView (the only option on modern iOS, but set
    // explicitly so future Capacitor defaults can't surprise us).
    scheme: 'PlanItDamnIt',
  },

  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#FFF9F0',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      // We style it at runtime in src/main.tsx so it can respond to dark mode
      // later. These are just the initial values used before JS runs.
      style: 'LIGHT',
      backgroundColor: '#FFF9F0',
      overlaysWebView: false,
    },
    Keyboard: {
      // 'body' resizes the <body> element in sync with the keyboard, which is
      // instant and CSS-driven. 'native' (what we had before) animates the
      // whole WebView and produced a visible ~0.5s delay where the input
      // sat under the keyboard, then snapped up — it felt broken. 'body' is
      // the Capacitor-recommended default for scrollable apps.
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
