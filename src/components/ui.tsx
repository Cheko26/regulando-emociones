import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, softShadow, spacing, withAlpha } from '../theme/colors';

/* ───────────────────────── Screen ───────────────────────── */

export function Screen({
  children,
  scroll = true,
}: {
  children: React.ReactNode;
  scroll?: boolean;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, styles.padded]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ───────────────────────── Header ───────────────────────── */

export function Header({
  title,
  subtitle,
  accent = colors.text,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  accent?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Volver">
          <Text style={styles.back}>‹ Volver</Text>
        </Pressable>
      ) : null}
      <View style={styles.headerRow}>
        <View style={styles.fill}>
          <Text style={[styles.title, { color: accent }]}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    </View>
  );
}

/* ───────────────────────── Card ───────────────────────── */

export function Card({
  children,
  accent,
  style,
}: {
  children: React.ReactNode;
  accent?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, accent ? { borderColor: withAlpha(accent, 0.28), backgroundColor: colors.surface } : null, style]}>
      {accent ? <View style={[styles.cardAccent, { backgroundColor: accent }]} /> : null}
      {children}
    </View>
  );
}

export function SectionLabel({ children, color = colors.textMuted }: { children: React.ReactNode; color?: string }) {
  return <Text style={[styles.sectionLabel, { color }]}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <Text style={styles.muted}>{children}</Text>
    </View>
  );
}

/* ───────────────────────── Button ───────────────────────── */

type ButtonVariant = 'solid' | 'outline' | 'ghost';

export function Button({
  label,
  onPress,
  onLongPress,
  color = colors.calm,
  variant = 'solid',
  size = 'md',
  disabled = false,
  style,
  accessibilityHint,
}: {
  label: string;
  onPress?: () => void;
  onLongPress?: () => void;
  color?: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}) {
  const textColor = variant === 'solid' ? colors.onAccent : color;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        size === 'sm' && styles.btnSm,
        size === 'lg' && styles.btnLg,
        variant === 'solid' && { backgroundColor: color },
        variant === 'solid' && !disabled && softShadow,
        variant === 'outline' && { borderWidth: 1.5, borderColor: withAlpha(color, 0.55), backgroundColor: withAlpha(color, 0.07) },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text
        style={[
          styles.btnText,
          size === 'sm' && styles.btnTextSm,
          size === 'lg' && styles.btnTextLg,
          { color: textColor },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/* ───────────────────────── Chip ───────────────────────── */

export function Chip({
  label,
  selected,
  onPress,
  color = colors.anchor,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && { borderColor: color, backgroundColor: withAlpha(color, 0.14) },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.chipText, selected && { color: colors.text, fontFamily: fonts.bold }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

/* ───────────────────────── Estilos ───────────────────────── */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  padded: { padding: spacing.md },
  scrollContent: { padding: spacing.lg - 4, paddingBottom: spacing.xl * 2, gap: spacing.md + 2, width: '100%', maxWidth: 560, alignSelf: 'center' },

  header: { gap: spacing.sm, marginBottom: spacing.xs },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  back: { color: colors.textMuted, fontSize: 16, fontFamily: fonts.semibold },
  title: { fontSize: 28, lineHeight: 34, fontFamily: fonts.extrabold },
  subtitle: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 15, marginTop: 2, lineHeight: 21 },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: withAlpha(colors.border, 0.7),
    padding: spacing.md + 4,
    gap: spacing.sm + 4,
    ...softShadow,
  },
  cardAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    borderTopLeftRadius: radius.lg,
    borderBottomLeftRadius: radius.lg,
  },
  sectionLabel: { fontSize: 13, fontFamily: fonts.bold, letterSpacing: 0.8, textTransform: 'uppercase' },
  muted: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14, lineHeight: 20 },

  btn: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSm: { minHeight: 40, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  btnLg: { minHeight: 64, borderRadius: radius.pill },
  btnText: { fontSize: 16, fontFamily: fonts.bold, textAlign: 'center' },
  btnTextSm: { fontSize: 14 },
  btnTextLg: { fontSize: 19 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },

  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { color: colors.textMuted, fontSize: 14, fontFamily: fonts.semibold },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
