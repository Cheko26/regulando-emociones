import type { AgeGroup, PauseTool, ReactionStyle } from '../db/database';
import { colors } from '../theme/colors';

/**
 * Recomendaciones calibradas por intensidad, emoción, etapa de edad y estilo de reacción.
 *
 * Importante: el sexo/género NO entra en esta función a propósito. Las sugerencias
 * dependen de lo que la persona siente y de cómo suele reaccionar, nunca de estereotipos.
 */

export type Emotion = 'enojo' | 'frustracion' | 'tristeza' | 'ansiedad' | 'miedo' | 'verguenza' | 'agobio';

export const EMOTIONS: ReadonlyArray<{ id: Emotion; label: string }> = [
  { id: 'enojo', label: 'Enojo' },
  { id: 'frustracion', label: 'Frustración' },
  { id: 'tristeza', label: 'Tristeza' },
  { id: 'ansiedad', label: 'Ansiedad' },
  { id: 'miedo', label: 'Miedo' },
  { id: 'verguenza', label: 'Vergüenza' },
  { id: 'agobio', label: 'Agobio' },
];

export type IntensityLevel = 'baja' | 'media' | 'alta';

export interface RecommendationAction {
  label: string;
  route: '/pausa' | '/kit' | '/diario';
  params?: { quick?: '1'; tab?: PauseTool };
}

export interface Recommendation {
  level: IntensityLevel;
  headline: string;
  validation: string;
  steps: string[];
  primary: RecommendationAction;
  secondary?: RecommendationAction;
  suggestTimeout: boolean;
  suggestReconnect: boolean;
  accent: string;
}

export interface RecommendationInput {
  intensity: number;
  emotion: Emotion;
  ageGroup: AgeGroup;
  reactionStyle: ReactionStyle;
  trigger?: string | null;
}

/* ───────────────────────── Tablas de calibración ───────────────────────── */

/** Familias según la energía que trae la emoción al cuerpo. */
type Family = 'activacion' | 'alerta' | 'baja_energia';

const FAMILY: Record<Emotion, Family> = {
  enojo: 'activacion',
  frustracion: 'activacion',
  ansiedad: 'alerta',
  miedo: 'alerta',
  agobio: 'alerta',
  tristeza: 'baja_energia',
  verguenza: 'baja_energia',
};

const VALIDATION: Record<Emotion, { std: string; simple: string }> = {
  enojo: {
    std: 'El enojo avisa que algo te importa o te pareció injusto. Sentirlo está bien; lo que hagas con él es lo que puedes elegir.',
    simple: 'Enojarse es normal. Lo importante es lo que haces después.',
  },
  frustracion: {
    std: 'La frustración aparece cuando algo no sale como esperabas. No significa que no puedas: significa que te esforzaste.',
    simple: 'Cuando algo no sale, frustra. Eso no quiere decir que no puedas.',
  },
  tristeza: {
    std: 'La tristeza pide ir más lento. No tienes que arreglarla ya; solo acompañarla un momento.',
    simple: 'Estar triste está bien. No tienes que dejar de sentirlo rápido.',
  },
  ansiedad: {
    std: 'La ansiedad es tu cuerpo tratando de protegerte de algo que todavía no pasa. Traerlo al presente ayuda.',
    simple: 'Tu cuerpo está en alerta. Vamos a traerlo al aquí y ahora.',
  },
  miedo: {
    std: 'El miedo quiere cuidarte. Primero ayudemos al cuerpo a sentir que en este momento estás a salvo.',
    simple: 'El miedo quiere cuidarte. Primero hagamos que tu cuerpo se sienta seguro.',
  },
  verguenza: {
    std: 'La vergüenza hace sentir que todos te miran. Un error o un momento difícil no dice quién eres.',
    simple: 'Equivocarse le pasa a todo el mundo. No dice quién eres.',
  },
  agobio: {
    std: 'Cuando todo se junta, la mente se satura. No tienes que resolver todo hoy: solo el siguiente paso.',
    simple: 'Es mucho a la vez. Vamos solo con un paso.',
  },
};

const HEADLINE: Record<IntensityLevel, string> = {
  baja: 'Lo estás notando a tiempo',
  media: 'Vamos a bajarle un poco',
  alta: 'Primero el cuerpo, después las palabras',
};

const LEVEL_STEP: Record<IntensityLevel, { std: string; simple: string }> = {
  baja: {
    std: 'Ponle nombre a lo que sientes: nombrarlo ya le baja el volumen.',
    simple: 'Di en voz baja cómo se llama lo que sientes.',
  },
  media: {
    std: 'Dale al cuerpo uno o dos minutos antes de decidir qué hacer o qué contestar.',
    simple: 'Dale un minuto a tu cuerpo antes de hacer algo.',
  },
  alta: {
    std: 'Respira 30 segundos antes de cualquier otra cosa. Las conversaciones importantes pueden esperar.',
    simple: 'Primero respira. Hablar puede esperar.',
  },
};

const STYLE_STEP: Record<ReactionStyle, { std: string; simple: string }> = {
  explota: {
    std: 'Antes de responder, aléjate unos pasos o cambia de lugar. No es huir: es evitar decir algo de lo que después te arrepientas.',
    simple: 'Antes de hablar, aléjate unos pasos.',
  },
  llora: {
    std: 'Llorar también es una forma de soltar. No tienes que detenerlo a la fuerza; haz que la exhalación dure más que la inhalación.',
    simple: 'Está bien llorar. Saca el aire despacito.',
  },
  cierra: {
    std: 'Está bien necesitar espacio. Si te alejas, avisa con una frase corta para que nadie piense que lo ignoras.',
    simple: 'Si necesitas estar sin hablar, avísale a alguien con una frase corta.',
  },
  bloquea: {
    std: 'Si tu mente se queda en blanco, no tienes que pensar nada: solo toca la pantalla en el 5-4-3-2-1 y siente tus pies en el piso.',
    simple: 'Si te quedas en blanco, solo toca la pantalla y siente tus pies.',
  },
};

const AGE_SUPPORT_STEP: Record<AgeGroup, string> = {
  '8-10': 'Si puedes, busca a un adulto que te cuide y dile: "necesito ayuda para calmarme".',
  '11-13': 'Si quieres, manda un mensaje de Tiempo Fuera a tu adulto de confianza para que sepa que vuelves en un rato.',
  '14-17': 'Tú decides cuándo hablar. Un mensaje corto de Tiempo Fuera ayuda a que nadie lo tome como algo personal.',
  '18+': 'Date permiso de pausar antes de responder; puedes retomar la conversación cuando tengas más calma.',
};

const AGE_RECONNECT_STEP: Record<AgeGroup, string> = {
  '8-10': 'Cuando estés mejor, puedes contarle a un adulto qué pasó.',
  '11-13': 'Si algo quedó pendiente con alguien, un mensaje de Reconexión puede abrir la plática.',
  '14-17': 'Si algo quedó pendiente con alguien, un mensaje de Reconexión puede ser un buen primer paso.',
  '18+': 'Si algo quedó pendiente con alguien, puedes retomarlo con un mensaje de Reconexión cuando te sientas lista o listo para hablar.',
};

const SAFETY_STEP =
  'Si en algún momento no te sientes a salvo o piensas en hacerte daño, busca ya a un adulto de confianza o llama al número de emergencias de tu país.';

const ACT: Record<'quick' | 'square' | 'anchor' | 'canvas' | 'kit' | 'diary', RecommendationAction> = {
  quick: { label: 'Respirar 30 s (3-3-3)', route: '/pausa', params: { quick: '1', tab: 'respirar' } },
  square: { label: 'Respiración cuadrada', route: '/pausa', params: { tab: 'respirar' } },
  anchor: { label: 'Anclaje 5-4-3-2-1', route: '/pausa', params: { tab: 'anclaje' } },
  canvas: { label: 'Lienzo de descarga', route: '/pausa', params: { tab: 'lienzo' } },
  kit: { label: 'Abrir mi kit de calma', route: '/kit' },
  diary: { label: 'Escribirlo en el diario', route: '/diario' },
};

/* ───────────────────────── Lógica ───────────────────────── */

export function intensityLevel(intensity: number): IntensityLevel {
  if (intensity <= 3) return 'baja';
  if (intensity <= 6) return 'media';
  return 'alta';
}

function pickActions(
  level: IntensityLevel,
  family: Family,
  style: ReactionStyle,
): [RecommendationAction, RecommendationAction] {
  if (level === 'baja') {
    return family === 'activacion' ? [ACT.kit, ACT.diary] : [ACT.diary, ACT.kit];
  }

  if (level === 'alta') {
    if (style === 'bloquea') return [ACT.anchor, ACT.quick];
    if (style === 'explota' || family === 'activacion') return [ACT.quick, ACT.canvas];
    if (family === 'alerta') return [ACT.quick, ACT.anchor];
    return [ACT.quick, ACT.kit];
  }

  // Intensidad media
  if (style === 'explota') return [ACT.square, ACT.canvas];
  if (style === 'bloquea') return [ACT.anchor, ACT.square];
  if (style === 'llora') return [ACT.square, ACT.diary];
  if (family === 'activacion') return [ACT.square, ACT.canvas];
  if (family === 'alerta') return [ACT.anchor, ACT.square];
  return [ACT.square, ACT.diary];
}

function shorten(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export function buildRecommendation(input: RecommendationInput): Recommendation {
  const intensity = Math.min(10, Math.max(1, Math.round(input.intensity)));
  const level = intensityLevel(intensity);
  const family = FAMILY[input.emotion];
  const style = input.reactionStyle;
  const simple = input.ageGroup === '8-10';
  const pick = (t: { std: string; simple: string }): string => (simple ? t.simple : t.std);

  const [primary, secondary] = pickActions(level, family, style);

  const steps: string[] = [pick(LEVEL_STEP[level])];

  // El estilo de reacción importa sobre todo cuando la intensidad sube.
  if (level !== 'baja' || style === 'cierra') {
    steps.push(pick(STYLE_STEP[style]));
  }

  if (level === 'baja') {
    steps.push(AGE_RECONNECT_STEP[input.ageGroup]);
  } else {
    steps.push(AGE_SUPPORT_STEP[input.ageGroup]);
  }

  const trigger = input.trigger?.trim();
  if (trigger && level !== 'alta' && !simple) {
    steps.push(`Cuando tengas más calma, puedes escribir en el diario qué pasó con "${shorten(trigger, 40)}".`);
  }

  const maxSteps = simple ? 3 : 4;
  const finalSteps = steps.slice(0, maxSteps);
  if (intensity >= 9) finalSteps.push(SAFETY_STEP);

  const suggestTimeout = level === 'alta' || (level === 'media' && (style === 'explota' || style === 'cierra'));
  const suggestReconnect = level === 'baja' || (style === 'cierra' && level === 'media');

  return {
    level,
    headline: HEADLINE[level],
    validation: pick(VALIDATION[input.emotion]),
    steps: finalSteps,
    primary,
    secondary,
    suggestTimeout,
    suggestReconnect,
    accent: level === 'baja' ? colors.calm : level === 'media' ? colors.anchor : colors.release,
  };
}
