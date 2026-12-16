import { Linking } from 'react-native';

/** Deja solo dígitos: wa.me exige el número con código de país y sin "+". */
export function sanitizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function isValidPhone(phone: string): boolean {
  const digits = sanitizePhone(phone);
  return digits.length >= 8 && digits.length <= 15;
}

/**
 * Abre WhatsApp con el mensaje ya escrito. La persona decide si lo envía.
 * Lanza un error si no hay número o si el sistema no puede abrir el enlace.
 */
export async function openWhatsApp(phone: string, message: string): Promise<void> {
  const digits = sanitizePhone(phone);
  if (!digits) throw new Error('Sin número de contacto');
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  await Linking.openURL(url);
}
