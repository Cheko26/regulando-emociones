import * as Haptics from '../../logic/haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, withAlpha } from '../../theme/colors';
import { Button } from '../ui';

type BreathMode = 'rapido' | 'cuadrada';
type PhaseKind = 'in' | 'hold' | 'out' | 'rest';

interface Phase {
  kind: PhaseKind;
  label: string;
  hint: string;
  seconds: number;
}

interface ModeConfig {
  title: string;
  pattern: string;
  description: string;
  totalSeconds: number;
  phases: Phase[];
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 1;

const MODES: Record<BreathMode, ModeConfig> = {
  rapido: {
    title: 'Rápido 30 s',
    pattern: '3-3-3',
    description: 'Para cuando no hay tiempo.',
    totalSeconds: 30,
    phases: [
      { kind: 'in', label: 'Inhala', hint: 'por la nariz', seconds: 3 },
      { kind: 'hold', label: 'Sostén', hint: 'sin apretar', seconds: 3 },
      { kind: 'out', label: 'Exhala', hint: 'lento, por la boca', seconds: 3 },
    ],
  },
  cuadrada: {
    title: 'Cuadrada',
    pattern: '4-4-4-4',
    description: '4 vueltas, poco más de un minuto.',
    totalSeconds: 64,
    phases: [
      { kind: 'in', label: 'Inhala', hint: 'por la nariz', seconds: 4 },
      { kind: 'hold', label: 'Sostén', hint: 'con suavidad', seconds: 4 },
      { kind: 'out', label: 'Exhala', hint: 'lento, por la boca', seconds: 4 },
      { kind: 'rest', label: 'Espera', hint: 'con los pulmones vacíos', seconds: 4 },
    ],
  },
};

type Status = 'idle' | 'running' | 'paused' | 'done';

interface Tick {
  phaseIdx: number;
  phaseLeft: number;
  elapsed: number;
  /** Aumenta en cada cambio de fase: dispara hápticos y animación. */
  step: number;
}

function initialTick(mode: BreathMode): Tick {
  return { phaseIdx: 0, phaseLeft: MODES[mode].phases[0].seconds, elapsed: 0, step: 0 };
}

function phaseHaptic(kind: PhaseKind): void {
  if (kind === 'in') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  else if (kind === 'out') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else void Haptics.selectionAsync();
}

export function Breathing({
  autoStartQuick,
  onComplete,
}: {
  autoStartQuick: boolean;
  onComplete: (seconds: number) => void;
}) {
  const startMode: BreathMode = autoStartQuick ? 'rapido' : 'cuadrada';
  const [mode, setMode] = useState<BreathMode>(startMode);
  const [status, setStatus] = useState<Status>('idle');
  const [tick, setTick] = useState<Tick>(() => initialTick(startMode));
  const scale = useRef(new Animated.Value(MIN_SCALE)).current;
  const completedRef = useRef(false);

  const cfg = MODES[mode];
  const phase = cfg.phases[tick.phaseIdx];

  const start = useCallback(
    (m: BreathMode) => {
      completedRef.current = false;
      scale.stopAnimation();
      scale.setValue(MIN_SCALE);
      setMode(m);
      setTick(initialTick(m));
      setStatus('running');
      phaseHaptic('in');
    },
    [scale],
  );

  // Atajo de 30 s: arranca solo.
  useEffect(() => {
    if (autoStartQuick) start('rapido');
  }, [autoStartQuick, start]);

  // Reloj de 1 s.
  useEffect(() => {
    if (status !== 'running') return undefined;
    const phases = MODES[mode].phases;
    const id = setInterval(() => {
      setTick((prev) => {
        const elapsed = prev.elapsed + 1;
        if (prev.phaseLeft > 1) return { ...prev, phaseLeft: prev.phaseLeft - 1, elapsed };
        const phaseIdx = (prev.phaseIdx + 1) % phases.length;
        return { phaseIdx, phaseLeft: phases[phaseIdx].seconds, elapsed, step: prev.step + 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [status, mode]);

  // Animación del círculo: se recalcula en cada fase y al reanudar.
  useEffect(() => {
    if (status !== 'running') {
      scale.stopAnimation();
      return;
    }
    const current = MODES[mode].phases[tick.phaseIdx];
    const target = current.kind === 'in' || current.kind === 'hold' ? MAX_SCALE : MIN_SCALE;
    Animated.timing(scale, {
      toValue: target,
      duration: Math.max(1, tick.phaseLeft) * 1000,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }).start();
    // tick.step cambia junto con phaseIdx/phaseLeft; no se reanima cada segundo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, tick.step, mode, scale]);

  // Háptico en cada cambio de fase.
  useEffect(() => {
    if (status !== 'running' || tick.step === 0) return;
    phaseHaptic(MODES[mode].phases[tick.phaseIdx].kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick.step]);

  // Fin.
  useEffect(() => {
    if (status === 'running' && tick.elapsed >= cfg.totalSeconds && !completedRef.current) {
      completedRef.current = true;
      setStatus('done');
      scale.stopAnimation();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onComplete(tick.elapsed);
    }
  }, [status, tick.elapsed, cfg.totalSeconds, onComplete, scale]);

  const pause = () => {
    void Haptics.selectionAsync();
    setStatus('paused');
  };

  const resume = () => {
    void Haptics.selectionAsync();
    setStatus('running');
  };

  const finishHere = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStatus('done');
    scale.stopAnimation();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete(Math.max(1, tick.elapsed));
  };

  const progress = Math.min(1, tick.elapsed / cfg.totalSeconds);
  const showModePicker = status === 'idle';

  return (
    <View style={styles.wrap}>
      {showModePicker ? (
        <View style={styles.modes}>
          {(Object.keys(MODES) as BreathMode[]).map((m) => {
            const selected = m === mode;
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setMode(m);
                  setTick(initialTick(m));
                }}
                style={[styles.mode, selected && styles.modeSelected]}
              >
                <Text style={[styles.modeTitle, selected && { color: colors.calm }]}>{MODES[m].title}</Text>
                <Text style={styles.modePattern}>{MODES[m].pattern}</Text>
                <Text style={styles.modeDesc}>{MODES[m].description}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.circleArea}>
        <Animated.View style={[styles.circle, { transform: [{ scale }] }]} />
        <View style={styles.circleText} pointerEvents="none">
          {status === 'idle' ? (
            <>
              <Text style={[styles.phaseLabel, styles.idleLabel]}>Cuando quieras</Text>
              <Text style={styles.phaseHint}>{cfg.pattern}</Text>
            </>
          ) : status === 'done' ? (
            <Text style={styles.phaseLabel}>Listo</Text>
          ) : (
            <>
              <Text style={styles.phaseLabel}>{status === 'paused' ? 'En pausa' : phase.label}</Text>
              <Text style={styles.phaseCount}>{tick.phaseLeft}</Text>
              <Text style={styles.phaseHint}>{status === 'paused' ? 'sigue cuando quieras' : phase.hint}</Text>
            </>
          )}
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={styles.controls}>
        {status === 'idle' ? (
          <Button label="Empezar" size="lg" color={colors.calm} onPress={() => start(mode)} />
        ) : null}
        {status === 'running' ? (
          <Button label="Pausar" variant="outline" color={colors.calm} onPress={pause} />
        ) : null}
        {status === 'paused' ? (
          <>
            <Button label="Reanudar" color={colors.calm} onPress={resume} />
            <Button label="Terminar aquí (también cuenta)" variant="ghost" color={colors.textMuted} onPress={finishHere} />
          </>
        ) : null}
      </View>
    </View>
  );
}

const CIRCLE = 240;

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: spacing.md },
  modes: { flexDirection: 'row', gap: spacing.sm },
  mode: {
    flex: 1,
    padding: spacing.md - 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 2,
  },
  modeSelected: { borderColor: colors.calm, backgroundColor: withAlpha(colors.calm, 0.1) },
  modeTitle: { color: colors.text, fontSize: 16, fontFamily: fonts.bold },
  modePattern: { color: colors.textMuted, fontSize: 14, fontFamily: fonts.semibold },
  modeDesc: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 12 },

  circleArea: { flex: 1, minHeight: CIRCLE + 20, alignItems: 'center', justifyContent: 'center' },
  circle: {
    position: 'absolute',
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: withAlpha(colors.calm, 0.22),
    borderWidth: 2,
    borderColor: colors.calm,
  },
  circleText: { alignItems: 'center' },
  phaseLabel: { color: colors.text, fontSize: 26, fontFamily: fonts.extrabold },
  idleLabel: { fontSize: 19 },
  phaseCount: { color: colors.calm, fontSize: 44, fontFamily: fonts.extrabold, marginVertical: 2 },
  phaseHint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14 },

  progressTrack: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.calm },
  controls: { gap: spacing.sm },
});
