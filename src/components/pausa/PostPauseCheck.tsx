import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PauseOutcome } from '../../db/database';
import { colors, fonts, radius, spacing, withAlpha } from '../../theme/colors';

const OPTIONS: ReadonlyArray<{ id: PauseOutcome; label: string; color: string }> = [
  { id: 'bajo_un_poco', label: 'Bajó un poco', color: colors.calm },
  { id: 'sigue_igual', label: 'Sigue igual', color: colors.anchor },
  { id: 'aun_no', label: 'Aún no', color: colors.release },
];

/** Registro post-pausa de un solo toque. */
export function PostPauseCheck({ onSelect }: { onSelect: (outcome: PauseOutcome) => void }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>¿Cómo está tu intensidad ahora?</Text>
      <Text style={styles.subtitle}>Un toque y listo. No hay respuesta incorrecta.</Text>
      <View style={styles.options}>
        {OPTIONS.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            onPress={() => onSelect(o.id)}
            style={({ pressed }) => [
              styles.option,
              { borderColor: o.color, backgroundColor: withAlpha(o.color, pressed ? 0.28 : 0.12) },
            ]}
          >
            <Text style={[styles.optionText, { color: o.color }]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', gap: spacing.sm },
  title: { color: colors.text, fontSize: 24, fontFamily: fonts.extrabold, textAlign: 'center' },
  subtitle: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 15, textAlign: 'center', marginBottom: spacing.md },
  options: { gap: spacing.sm + 4 },
  option: {
    minHeight: 68,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { fontSize: 20, fontFamily: fonts.extrabold },
});
