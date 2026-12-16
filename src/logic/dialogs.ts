import { Alert, Platform } from 'react-native';

/**
 * Diálogos multiplataforma. En web, `Alert.alert` de react-native-web no muestra nada,
 * así que ahí se usan `window.alert` / `window.confirm`.
 */

interface BrowserDialogs {
  alert: (message: string) => void;
  confirm: (message: string) => boolean;
}

function browser(): BrowserDialogs | null {
  const w = (globalThis as { window?: Partial<BrowserDialogs> }).window;
  if (w && typeof w.alert === 'function' && typeof w.confirm === 'function') {
    return { alert: w.alert.bind(w), confirm: w.confirm.bind(w) };
  }
  return null;
}

/** Aviso con un solo botón. */
export function showNotice(title: string, message: string): void {
  if (Platform.OS === 'web') {
    browser()?.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

/** Pregunta de confirmación: ejecuta `onConfirm` solo si la persona acepta. */
export function askConfirm({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
}: ConfirmOptions): void {
  const run = () => {
    void Promise.resolve(onConfirm()).catch(() => undefined);
  };

  if (Platform.OS === 'web') {
    if (browser()?.confirm(`${title}\n\n${message}`)) run();
    return;
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: run },
  ]);
}
