// Haptics — native on iOS via Capacitor, graceful fallback to web vibration
// on PWA/Safari. iOS Safari deliberately doesn't implement `navigator.vibrate`,
// so on the web this is a no-op; that's why we have the native branch.
//
// Kept to ≤ 20ms per call so it feels like a tap, not a buzz.

import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type HapticKind = 'tap' | 'success' | 'warning' | 'impact';

const WEB_PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 8,
  success: [8, 40, 14],
  warning: [12, 30, 12],
  impact: 18,
};

type NavigatorWithVibrate = Navigator & { vibrate?: (pattern: number | number[]) => boolean };

export function haptic(kind: HapticKind = 'tap'): void {
  // Native path — real Taptic Engine on iOS, pattern vibration on Android.
  if (Capacitor.isNativePlatform()) {
    try {
      switch (kind) {
        case 'success':
          void Haptics.notification({ type: NotificationType.Success });
          return;
        case 'warning':
          void Haptics.notification({ type: NotificationType.Warning });
          return;
        case 'impact':
          void Haptics.impact({ style: ImpactStyle.Medium });
          return;
        case 'tap':
        default:
          void Haptics.impact({ style: ImpactStyle.Light });
          return;
      }
    } catch {
      // Fall through to the web path if the native plugin somehow misbehaves.
    }
  }

  // Web path — works on Android Chrome, silent on iOS Safari.
  if (typeof navigator === 'undefined') return;
  const nav = navigator as NavigatorWithVibrate;
  if (typeof nav.vibrate !== 'function') return;
  try {
    nav.vibrate(WEB_PATTERNS[kind]);
  } catch {
    // Some browsers throw on rapid successive calls; silently ignore.
  }
}
