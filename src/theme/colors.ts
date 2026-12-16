import { Platform, ViewStyle } from 'react-native';

/**
 * Paleta cálida y serena: crema, arena, salvia y terracota.
 * Pensada para transmitir refugio y seguridad, sin estética infantil.
 * Los acentos sólidos tienen contraste ≥ 4.5:1 con el texto claro de los botones.
 */
export const colors = {
  /** Fondo general: crema cálido. */
  background: '#FAF5EE',
  /** Tarjetas: blanco cálido. */
  surface: '#FFFDF9',
  /** Campos de texto y zonas hundidas: arena. */
  sunken: '#F4ECE2',
  border: '#E8DCCD',
  text: '#3B2F28',
  textMuted: '#7A6A5E',
  /** Texto sobre botones sólidos. */
  onAccent: '#FFFDF9',

  /** Calma (salvia): respiración, logros, confirmaciones. */
  calm: '#3F7A5C',
  /** Anclaje (azul sereno): 5-4-3-2-1, Reconexión. */
  anchor: '#3B7183',
  /** Descarga / alerta suave (terracota): lienzo, Tiempo Fuera, intensidad alta. */
  release: '#B4532F',
  /** Diario (ciruela suave). */
  journal: '#7D5E94',
  /** Intensidad media (miel). */
  honey: '#9A6A16',

  /** Tonos decorativos (fondos suaves, nunca para texto). */
  glowPeach: '#F6D9BF',
  glowSage: '#D6E6DA',

  overlay: 'rgba(59, 47, 40, 0.35)',
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 26,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** Nunito: redondeada y cercana. Se carga en app/_layout.tsx. */
export const fonts = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

/** Sombra cálida y difusa para tarjetas. */
export const softShadow: ViewStyle =
  Platform.OS === 'android'
    ? { elevation: 2 }
    : {
        shadowColor: '#8A6A4F',
        shadowOpacity: 0.12,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 6 },
      };

/** Color del termómetro emocional según la intensidad (1-10). */
export function intensityColor(value: number): string {
  if (value <= 3) return colors.calm;
  if (value <= 6) return colors.honey;
  return colors.release;
}

/** Añade transparencia a un color hex de 6 dígitos (alpha 0-1). */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}
