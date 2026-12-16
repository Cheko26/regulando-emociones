import * as Haptics from '../../logic/haptics';
import React, { useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts, radius, spacing } from '../../theme/colors';
import { Button } from '../ui';

const PALETTE: ReadonlyArray<{ color: string; name: string }> = [
  { color: colors.release, name: 'Ámbar' },
  { color: colors.anchor, name: 'Azul' },
  { color: colors.calm, name: 'Verde' },
  { color: colors.journal, name: 'Violeta' },
];

const STROKE_WIDTH = 8;
const HAPTIC_EVERY_MS = 90;
const MIN_POINT_DISTANCE = 2;

interface Stroke {
  id: number;
  d: string;
  color: string;
}

/** Lienzo libre para descargar: rayar, garabatear y después destruirlo. */
export function ReleaseCanvas({ onComplete }: { onComplete: (seconds: number) => void }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [current, setCurrent] = useState<Stroke | null>(null);
  const [color, setColor] = useState<string>(PALETTE[0].color);
  const [releases, setReleases] = useState(0);
  const [destroying, setDestroying] = useState(false);

  const colorRef = useRef<string>(PALETTE[0].color);
  const currentRef = useRef<Stroke | null>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const lastHaptic = useRef(0);
  const nextId = useRef(1);
  const startedAt = useRef<number | null>(null);
  const destroyingRef = useRef(false);

  const fade = useRef(new Animated.Value(1)).current;
  const shrink = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;

  const commitStroke = () => {
    const stroke = currentRef.current;
    currentRef.current = null;
    lastPoint.current = null;
    setCurrent(null);
    if (stroke) setStrokes((prev) => [...prev, stroke]);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !destroyingRef.current,
      onMoveShouldSetPanResponder: () => !destroyingRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        if (destroyingRef.current) return;
        const { locationX: x, locationY: y } = evt.nativeEvent;
        if (startedAt.current === null) startedAt.current = Date.now();
        const stroke: Stroke = {
          id: nextId.current++,
          d: `M${x.toFixed(1)},${y.toFixed(1)} l0.1,0`,
          color: colorRef.current,
        };
        currentRef.current = stroke;
        lastPoint.current = { x, y };
        setCurrent(stroke);
        void Haptics.selectionAsync();
      },
      onPanResponderMove: (evt) => {
        const stroke = currentRef.current;
        if (!stroke) return;
        const { locationX: x, locationY: y } = evt.nativeEvent;
        const last = lastPoint.current;
        if (last && Math.hypot(x - last.x, y - last.y) < MIN_POINT_DISTANCE) return;
        lastPoint.current = { x, y };
        const updated: Stroke = { ...stroke, d: `${stroke.d} L${x.toFixed(1)},${y.toFixed(1)}` };
        currentRef.current = updated;
        setCurrent(updated);

        const now = Date.now();
        if (now - lastHaptic.current > HAPTIC_EVERY_MS) {
          lastHaptic.current = now;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      },
      onPanResponderRelease: commitStroke,
      onPanResponderTerminate: commitStroke,
    }),
  ).current;

  const pickColor = (c: string) => {
    colorRef.current = c;
    setColor(c);
    void Haptics.selectionAsync();
  };

  const hasDrawing = strokes.length > 0 || current !== null;

  const destroy = () => {
    if (destroyingRef.current || !hasDrawing) return;
    destroyingRef.current = true;
    setDestroying(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 750, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(shrink, { toValue: 0.4, duration: 750, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(spin, { toValue: 1, duration: 750, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => {
      currentRef.current = null;
      setCurrent(null);
      setStrokes([]);
      fade.setValue(1);
      shrink.setValue(1);
      spin.setValue(0);
      destroyingRef.current = false;
      setDestroying(false);
      setReleases((r) => r + 1);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    });
  };

  const finish = () => {
    const seconds = startedAt.current
      ? Math.max(1, Math.round((Date.now() - startedAt.current) / 1000))
      : 1;
    onComplete(seconds);
  };

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-12deg'] });

  return (
    <View style={styles.wrap}>
      <View style={styles.paletteRow}>
        {PALETTE.map((p) => (
          <Pressable
            key={p.color}
            accessibilityRole="button"
            accessibilityLabel={`Color ${p.name}`}
            accessibilityState={{ selected: color === p.color }}
            onPress={() => pickColor(p.color)}
            style={[styles.swatch, { backgroundColor: p.color }, color === p.color && styles.swatchSelected]}
          />
        ))}
        <Text style={styles.paletteHint}>
          {releases > 0 ? `Soltado ${releases} ${releases === 1 ? 'vez' : 'veces'}` : 'Raya con fuerza'}
        </Text>
      </View>

      <View style={styles.canvas} {...pan.panHandlers}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ scale: shrink }, { rotate }] }]}
          pointerEvents="none"
        >
          <Svg width="100%" height="100%" pointerEvents="none">
            {strokes.map((s) => (
              <Path
                key={s.id}
                d={s.d}
                stroke={s.color}
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {current ? (
              <Path
                d={current.d}
                stroke={current.color}
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ) : null}
          </Svg>
        </Animated.View>
        {!hasDrawing && !destroying ? (
          <View style={styles.emptyHint} pointerEvents="none">
            <Text style={styles.emptyText}>
              {releases > 0 ? 'Se fue. Puedes volver a rayar o terminar.' : 'Dibuja, raya, garabatea.\nAquí todo se vale.'}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Button
          label="Destruir y soltar"
          color={colors.release}
          onPress={destroy}
          disabled={!hasDrawing || destroying}
          style={styles.flex}
        />
        <Button label="Terminé" variant="outline" color={colors.calm} onPress={finish} style={styles.flex} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: spacing.md },
  flex: { flex: 1 },
  paletteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: 'transparent' },
  swatchSelected: { borderColor: colors.text },
  paletteHint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 13, marginLeft: 'auto' },
  canvas: {
    flex: 1,
    minHeight: 260,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  emptyHint: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 16, textAlign: 'center', lineHeight: 23 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
