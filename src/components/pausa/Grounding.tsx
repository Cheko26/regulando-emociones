import * as Haptics from '../../logic/haptics';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, withAlpha } from '../../theme/colors';

interface Step {
  count: number;
  sense: string;
  hint: string;
}

const STEPS: readonly Step[] = [
  { count: 5, sense: 'que VES', hint: 'Recorre el lugar con la mirada. Toca una vez por cada cosa.' },
  { count: 4, sense: 'que puedes TOCAR', hint: 'Tu ropa, la silla, el piso, tu cabello…' },
  { count: 3, sense: 'que ESCUCHAS', hint: 'Ruidos lejanos, cercanos, tu propia respiración.' },
  { count: 2, sense: 'que HUELES', hint: 'Si no hueles nada, recuerda dos olores que te gusten.' },
  { count: 1, sense: 'que SABOREAS', hint: 'O un sabor que te guste. Solo nótalo.' },
];

/** 5-4-3-2-1 sin escribir: cada cosa que notes es un toque. */
export function Grounding({ onComplete }: { onComplete: (seconds: number) => void }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [taps, setTaps] = useState(0);
  const [advancing, setAdvancing] = useState(false);
  const startedAt = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const step = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;

  const onTap = () => {
    if (advancing) return;
    if (startedAt.current === null) startedAt.current = Date.now();
    const next = taps + 1;
    setTaps(next);

    if (next < step.count) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    }

    setAdvancing(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    timer.current = setTimeout(() => {
      if (isLast) {
        const seconds = Math.max(1, Math.round((Date.now() - (startedAt.current ?? Date.now())) / 1000));
        onComplete(seconds);
        return;
      }
      setStepIdx((i) => i + 1);
      setTaps(0);
      setAdvancing(false);
    }, 700);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <View
            key={s.count}
            style={[styles.stepPill, i < stepIdx && styles.stepDone, i === stepIdx && styles.stepActive]}
          >
            <Text style={[styles.stepPillText, i <= stepIdx && { color: colors.text }]}>{s.count}</Text>
          </View>
        ))}
      </View>

      <View style={styles.textBlock}>
        <Text style={styles.big}>
          {step.count} {step.count === 1 ? 'cosa' : 'cosas'} {step.sense}
        </Text>
        <Text style={styles.hint}>{step.hint}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Toca por cada cosa ${step.sense}. Llevas ${taps} de ${step.count}`}
        onPress={onTap}
        style={({ pressed }) => [styles.pad, pressed && styles.padPressed]}
      >
        <View style={styles.dots}>
          {Array.from({ length: step.count }, (_, i) => (
            <View key={i} style={[styles.dot, i < taps && styles.dotOn]} />
          ))}
        </View>
        <Text style={styles.padText}>{advancing ? (isLast ? 'Aquí estás. Bien hecho.' : '¡Listo!') : 'Toca aquí'}</Text>
        <Text style={styles.padSub}>
          {taps} de {step.count}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: spacing.md },
  stepsRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  stepPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepActive: { borderColor: colors.anchor, backgroundColor: withAlpha(colors.anchor, 0.18) },
  stepDone: { borderColor: colors.anchor, backgroundColor: colors.anchor },
  stepPillText: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 16 },

  textBlock: { alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm },
  big: { color: colors.text, fontSize: 26, fontFamily: fonts.extrabold, textAlign: 'center' },
  hint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 15, textAlign: 'center', lineHeight: 21 },

  pad: {
    flex: 1,
    minHeight: 240,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: withAlpha(colors.anchor, 0.5),
    backgroundColor: withAlpha(colors.anchor, 0.08),
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  padPressed: { backgroundColor: withAlpha(colors.anchor, 0.18) },
  dots: { flexDirection: 'row', gap: spacing.md },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.anchor },
  dotOn: { backgroundColor: colors.anchor },
  padText: { color: colors.text, fontSize: 22, fontFamily: fonts.bold },
  padSub: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14 },
});
