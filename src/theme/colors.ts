/**
 * Paleta oscura calmante. Sin neón, sin estética infantil.
 * Cada acento tiene un significado fijo en toda la app.
 */
export const colors = {
  background: '#0F172A',
  surface: '#1E293B',
  border: '#334155',
  text: '#F8FAFC',
  textMuted: '#94A3B8',

  /** Calma: respiración, logros, confirmaciones. */
  calm: '#10B981',
  /** Anclaje: 5-4-3-2-1, Reconexión, información. */
  anchor: '#38BDF8',
  /** Descarga / alerta suave: lienzo, Tiempo Fuera, intensidad alta. */
  release: '#F59E0B',
  /** Diario: notas privadas. */
  journal: '#818CF8',

  overlay: 'rgba(15, 23, 42, 0.96)',
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** Color del termómetro emocional según la intensidad (1-10). */
export function intensityColor(value: number): string {
  if (value <= 3) return colors.calm;
  if (value <= 6) return colors.anchor;
  return colors.release;
}

/** Añade transparencia a un color hex de 6 dígitos (alpha 0-1). */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}
