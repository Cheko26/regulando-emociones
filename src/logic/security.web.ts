/**
 * Versión web del PIN (Metro la elige en lugar de security.ts al compilar para web).
 * El navegador no tiene un almacén seguro como el Keychain/Keystore, así que no se guarda
 * el PIN: solo un hash SHA-256 con sal aleatoria en localStorage. La biometría no existe en web.
 */

export const PIN_STORE_KEY = 'pausa_pin';

interface StoredPin {
  salt: string;
  hash: string;
}

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

interface CryptoLike {
  getRandomValues: (array: Uint8Array) => Uint8Array;
  subtle: { digest: (algorithm: string, data: Uint8Array) => Promise<ArrayBuffer> };
}

function storage(): StorageLike {
  const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
  if (!ls) throw new Error('Este navegador no permite guardar datos locales.');
  return ls;
}

function webCrypto(): CryptoLike {
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  if (!c?.subtle) throw new Error('Este navegador no permite cifrar el PIN (se necesita HTTPS).');
  return c;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await webCrypto().subtle.digest('SHA-256', data);
  return toHex(new Uint8Array(digest));
}

function readStored(): StoredPin | null {
  const raw = storage().getItem(PIN_STORE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredPin>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return { salt: parsed.salt, hash: parsed.hash };
    }
  } catch {
    // Valor dañado: se trata como si no hubiera PIN.
  }
  return null;
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function savePin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('El PIN debe tener exactamente 4 dígitos.');
  const salt = toHex(webCrypto().getRandomValues(new Uint8Array(16)));
  const hash = await hashPin(pin, salt);
  storage().setItem(PIN_STORE_KEY, JSON.stringify({ salt, hash }));
}

export async function hasPin(): Promise<boolean> {
  return readStored() !== null;
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = readStored();
  if (!stored || !isValidPin(pin)) return false;
  return (await hashPin(pin, stored.salt)) === stored.hash;
}

export async function clearPin(): Promise<void> {
  storage().removeItem(PIN_STORE_KEY);
}

export async function biometricAvailable(): Promise<boolean> {
  return false;
}

export async function authenticateBiometric(_promptMessage?: string): Promise<boolean> {
  return false;
}
