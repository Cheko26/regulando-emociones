import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

export const PIN_STORE_KEY = 'pausa_pin';

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function savePin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('El PIN debe tener exactamente 4 dígitos.');
  await SecureStore.setItemAsync(PIN_STORE_KEY, pin);
}

export async function hasPin(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(PIN_STORE_KEY);
  return stored !== null && isValidPin(stored);
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(PIN_STORE_KEY);
  return stored !== null && stored === pin;
}

export async function clearPin(): Promise<void> {
  await SecureStore.deleteItemAsync(PIN_STORE_KEY);
}

export async function biometricAvailable(): Promise<boolean> {
  try {
    const [hardware, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hardware && enrolled;
  } catch {
    return false;
  }
}

export async function authenticateBiometric(promptMessage = 'Abrir Regulando Emociones'): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Usar PIN',
      disableDeviceFallback: true,
    });
    return result.success;
  } catch {
    return false;
  }
}
