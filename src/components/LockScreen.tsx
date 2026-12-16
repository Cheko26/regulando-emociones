import * as Haptics from '../logic/haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authenticateBiometric, verifyPin } from '../logic/security';
import { colors, fonts, radius, spacing, withAlpha } from '../theme/colors';

const KEYS: ReadonlyArray<ReadonlyArray<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['bio', '0', 'del'],
];

export function LockScreen({
  bioEnabled,
  onUnlock,
  onBypass,
}: {
  bioEnabled: boolean;
  onUnlock: () => void;
  onBypass: () => void;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;
  const triedBio = useRef(false);

  const tryBiometric = useCallback(async () => {
    const ok = await authenticateBiometric();
    if (ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onUnlock();
    }
  }, [onUnlock]);

  useEffect(() => {
    if (bioEnabled && !triedBio.current) {
      triedBio.current = true;
      void tryBiometric();
    }
  }, [bioEnabled, tryBiometric]);

  const runShake = () => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const pressKey = async (key: string) => {
    if (checking) return;
    if (key === 'bio') {
      void tryBiometric();
      return;
    }
    if (key === 'del') {
      void Haptics.selectionAsync();
      setPin((p) => p.slice(0, -1));
      return;
    }
    void Haptics.selectionAsync();
    const next = (pin + key).slice(0, 4);
    setPin(next);
    setError(null);
    if (next.length === 4) {
      setChecking(true);
      const ok = await verifyPin(next);
      setChecking(false);
      if (ok) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setPin('');
        onUnlock();
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError('Ese no es el PIN. Intenta de nuevo con calma.');
        setPin('');
        runShake();
      }
    }
  };

  const translateX = shake.interpolate({ inputRange: [-1, 1], outputRange: [-10, 10] });

  return (
    <SafeAreaView style={styles.safe} accessibilityViewIsModal>
      <View style={styles.top}>
        <Text style={styles.title}>Tu espacio privado</Text>
        <Text style={styles.subtitle}>Escribe tu PIN de 4 dígitos</Text>

        <Animated.View style={[styles.dots, { transform: [{ translateX }] }]}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
          ))}
        </Animated.View>
        <Text style={styles.error}>{error ?? ' '}</Text>
      </View>

      <View style={styles.pad}>
        {KEYS.map((row, r) => (
          <View key={r} style={styles.padRow}>
            {row.map((key) => {
              if (key === 'bio' && !bioEnabled) return <View key={key} style={styles.key} />;
              const label = key === 'bio' ? 'Huella / rostro' : key === 'del' ? '⌫' : key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={key === 'del' ? 'Borrar' : label}
                  onPress={() => void pressKey(key)}
                  style={({ pressed }) => [styles.key, styles.keyVisible, pressed && styles.keyPressed]}
                >
                  <Text style={[styles.keyText, key === 'bio' && styles.keyTextSmall]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre la pausa de calma sin pedir PIN"
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          onBypass();
        }}
        style={({ pressed }) => [styles.bypass, pressed && styles.keyPressed]}
      >
        <Text style={styles.bypassText}>⚡ Necesito bajar revoluciones ahora (Sin PIN)</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    justifyContent: 'space-between',
  },
  top: { alignItems: 'center', marginTop: spacing.xl * 1.5, gap: spacing.sm },
  title: { color: colors.text, fontSize: 26, fontFamily: fonts.extrabold },
  subtitle: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 15 },
  dots: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.border },
  dotFilled: { backgroundColor: colors.calm, borderColor: colors.calm },
  error: { fontFamily: fonts.regular, color: colors.release, fontSize: 14, marginTop: spacing.sm, textAlign: 'center' },

  pad: { gap: spacing.md, alignSelf: 'center', width: '100%', maxWidth: 340 },
  padRow: { flexDirection: 'row', justifyContent: 'space-between' },
  key: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  keyVisible: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  keyPressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  keyText: { color: colors.text, fontSize: 28, fontFamily: fonts.semibold },
  keyTextSmall: { fontSize: 12, textAlign: 'center', color: colors.anchor },

  bypass: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.release,
    backgroundColor: withAlpha(colors.release, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  bypassText: { color: colors.release, fontSize: 16, fontFamily: fonts.extrabold, textAlign: 'center' },
});
