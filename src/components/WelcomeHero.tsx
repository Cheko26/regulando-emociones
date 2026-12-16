import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors, fonts, radius, softShadow, spacing, withAlpha } from '../theme/colors';

function greeting(date: Date): string {
  const h = date.getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

/** Bienvenida cálida del inicio: saludo, mensaje de seguridad y acceso al Modo Discreto. */
export function WelcomeHero({ onDiscreet }: { onDiscreet: () => void }) {
  return (
    <View style={styles.card}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <RadialGradient id="peach" cx="88%" cy="8%" r="70%">
            <Stop offset="0" stopColor={colors.glowPeach} stopOpacity="0.95" />
            <Stop offset="1" stopColor={colors.glowPeach} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="sage" cx="0%" cy="100%" r="75%">
            <Stop offset="0" stopColor={colors.glowSage} stopOpacity="0.9" />
            <Stop offset="1" stopColor={colors.glowSage} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="88%" cy="8%" r="70%" fill="url(#peach)" />
        <Circle cx="0%" cy="100%" r="75%" fill="url(#sage)" />
      </Svg>

      <View style={styles.topRow}>
        <View style={styles.badge}>
          <View style={styles.badgeRing}>
            <View style={styles.badgeBar} />
            <View style={styles.badgeBar} />
          </View>
          <Text style={styles.badgeText}>Regulando Emociones</Text>
        </View>
        <Pressable
          onPress={onDiscreet}
          accessibilityRole="button"
          accessibilityLabel="Modo Discreto"
          accessibilityHint="Cubre la pantalla con una nota de estudio"
          hitSlop={8}
          style={({ pressed }) => [styles.discreetBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.discreetText}>Modo Discreto</Text>
        </Pressable>
      </View>

      <Text style={styles.hello}>{greeting(new Date())}.</Text>
      <Text style={styles.title}>Aquí estás a salvo.</Text>
      <Text style={styles.body}>Lo que sientes tiene un lugar. Respira, no hay prisa.</Text>

      <View style={styles.privacy}>
        <Text style={styles.privacyText}>🔒 Todo se queda en este dispositivo</Text>
      </View>
    </View>
  );
}

const RING = 26;

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg + 4,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    paddingTop: spacing.md + 2,
    gap: spacing.xs,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: withAlpha(colors.border, 0.7),
    ...softShadow,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badgeRing: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 2.5,
    borderColor: colors.calm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  badgeBar: { width: 3, height: 9, borderRadius: 2, backgroundColor: colors.release },
  badgeText: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  discreetBtn: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(colors.surface, 0.85),
    borderWidth: 1,
    borderColor: colors.border,
  },
  discreetText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  hello: { fontFamily: fonts.semibold, fontSize: 16, color: colors.textMuted },
  title: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.text, marginTop: spacing.xs },
  privacy: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(colors.calm, 0.1),
  },
  privacyText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.calm },
});
