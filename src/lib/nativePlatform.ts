// Native-platform bootstrap — runs once at app startup. All logic here is
// additive: on the web nothing happens. On Capacitor native we wire up the
// status bar, dismiss the splash screen, and undo any PWA service-worker
// registration that the web-side injected code might have set up (the SW is
// meaningful in a browser but counterproductive inside a WebView, where we
// already bundle dist/ locally and any cached copy can stale-lock an update).

import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

let booted = false;

export async function initNativePlatform(): Promise<void> {
  if (booted) return;
  booted = true;

  if (!Capacitor.isNativePlatform()) {
    return;
  }

  // Tag the root so we can scope native-only CSS (e.g. overscroll bounce,
  // kill tap highlight) without needing to detect Capacitor from CSS.
  document.documentElement.classList.add('capacitor-native');
  document.documentElement.classList.add(`capacitor-${Capacitor.getPlatform()}`);

  // Status bar — dark icons on our warm-off-white background. Revisit when we
  // add real dark mode support.
  try {
    await StatusBar.setStyle({ style: Style.Light });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#FFF9F0' });
    }
  } catch {
    // Missing plugin / older OS — not fatal.
  }

  // Keyboard polish — with resize: 'body' the viewport collapses under the
  // keyboard, but a focused input deep in a scrollable dialog can still end
  // up hidden. Scrolling it into view on keyboardDidShow makes typing
  // comfortable without any extra code at the call sites.
  try {
    Keyboard.addListener('keyboardDidShow', () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return;
      const tag = el.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el.isContentEditable;
      if (!isEditable) return;
      // requestAnimationFrame so the viewport has resized before we measure.
      requestAnimationFrame(() => {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });
  } catch {
    // Plugin missing / older OS — not fatal.
  }

  // Defuse the PWA service worker inside the WebView. On first launch of a new
  // app version a lingering SW from a previous install could otherwise serve
  // stale HTML and defeat the whole bundled-dist model.
  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    } catch {
      // ignore
    }
  }

  // Dismiss the splash ourselves so React has mounted and first paint looks
  // real. launchAutoHide is also on in capacitor.config as a safety net.
  try {
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // ignore
  }
}

export const isNative = (): boolean => Capacitor.isNativePlatform();
export const nativePlatform = (): string => Capacitor.getPlatform();
