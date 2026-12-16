import * as ExpoHaptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Hápticos que funcionan en todas las plataformas.
 * - iOS/Android nativo: expo-haptics.
 * - Web: navigator.vibrate (Android/Chrome lo soporta; iPhone lo ignora sin error).
 * Nunca lanza: la vibración es un extra, no debe romper una pausa.
 */

export const ImpactFeedbackStyle = ExpoHaptics.ImpactFeedbackStyle;
export const NotificationFeedbackType = ExpoHaptics.NotificationFeedbackType;

type VibratePattern = number | number[];

function webVibrate(pattern: VibratePattern): void {
  const nav = (globalThis as { navigator?: { vibrate?: (p: VibratePattern) => boolean } }).navigator;
  if (nav && typeof nav.vibrate === 'function') {
    try {
      nav.vibrate(pattern);
    } catch {
      // Sin soporte: se ignora.
    }
  }
}

const isWeb = Platform.OS === 'web';

export async function impactAsync(
  style: ExpoHaptics.ImpactFeedbackStyle = ExpoHaptics.ImpactFeedbackStyle.Medium,
): Promise<void> {
  if (isWeb) {
    const ms =
      style === ExpoHaptics.ImpactFeedbackStyle.Heavy ? 35 : style === ExpoHaptics.ImpactFeedbackStyle.Light ? 10 : 20;
    webVibrate(ms);
    return;
  }
  try {
    await ExpoHaptics.impactAsync(style);
  } catch {
    // Dispositivo sin motor háptico.
  }
}

export async function notificationAsync(
  type: ExpoHaptics.NotificationFeedbackType = ExpoHaptics.NotificationFeedbackType.Success,
): Promise<void> {
  if (isWeb) {
    const pattern =
      type === ExpoHaptics.NotificationFeedbackType.Error
        ? [40, 60, 40, 60, 40]
        : type === ExpoHaptics.NotificationFeedbackType.Warning
          ? [30, 80, 30]
          : [20, 60, 20];
    webVibrate(pattern);
    return;
  }
  try {
    await ExpoHaptics.notificationAsync(type);
  } catch {
    // Dispositivo sin motor háptico.
  }
}

export async function selectionAsync(): Promise<void> {
  if (isWeb) {
    webVibrate(6);
    return;
  }
  try {
    await ExpoHaptics.selectionAsync();
  } catch {
    // Dispositivo sin motor háptico.
  }
}
