import * as Haptics from '../src/logic/haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Header, Screen, SectionLabel } from '../src/components/ui';
import { askConfirm, showNotice } from '../src/logic/dialogs';
import { InstallPrompt } from '../src/components/InstallPrompt';
import { useAppShell } from '../src/context/AppShell';
import { addCheckin, AppSettings, getSettings } from '../src/db/database';
import {
  buildRecommendation,
  Emotion,
  EMOTIONS,
  Recommendation,
  RecommendationAction,
} from '../src/logic/recommendations';
import { openWhatsApp } from '../src/logic/whatsapp';
import { colors, intensityColor, radius, spacing, withAlpha } from '../src/theme/colors';

type Bridge = 'timeout' | 'reconnect';

export default function HomeScreen() {
  const router = useRouter();
  const { enterDiscreet } = useAppShell();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [intensity, setIntensity] = useState<number | null>(null);
  const [emotion, setEmotion] = useState<Emotion | null>(null);
  const [trigger, setTrigger] = useState('');
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [bridge, setBridge] = useState<Bridge | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getSettings()
        .then((s) => {
          if (active) setSettings(s);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const goTo = (action: RecommendationAction) => {
    void Haptics.selectionAsync();
    router.push({ pathname: action.route, params: action.params ?? {} });
  };

  const discreet = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    enterDiscreet();
  };

  const showRecommendation = async () => {
    if (intensity === null || emotion === null || !settings) return;
    try {
      await addCheckin(intensity, emotion, trigger);
    } catch {
      // Si falla el guardado, la recomendación igual se muestra.
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setRec(
      buildRecommendation({
        intensity,
        emotion,
        ageGroup: settings.ageGroup,
        reactionStyle: settings.reactionStyle,
        trigger,
      }),
    );
  };

  const resetCheckin = () => {
    setRec(null);
    setIntensity(null);
    setEmotion(null);
    setTrigger('');
  };

  const sendPhrase = async (text: string) => {
    if (!settings?.dadPhone) {
      askConfirm({
        title: 'Falta el contacto',
        message: 'Agrega en Ajustes el WhatsApp de tu adulto de confianza.',
        confirmLabel: 'Ir a Ajustes',
        cancelLabel: 'Ahora no',
        onConfirm: () => router.push('/ajustes'),
      });
      return;
    }
    try {
      void Haptics.selectionAsync();
      await openWhatsApp(settings.dadPhone, text);
      setBridge(null);
    } catch {
      showNotice('No se pudo abrir WhatsApp', 'Revisa que WhatsApp esté instalado e inténtalo de nuevo.');
    }
  };

  const toggleBridge = (b: Bridge) => {
    void Haptics.selectionAsync();
    setBridge((cur) => (cur === b ? null : b));
  };

  const pauses = settings?.pausesCount ?? 0;
  const phrases = bridge === 'timeout' ? settings?.timeoutPhrases ?? [] : settings?.reconnectPhrases ?? [];
  const bridgeColor = bridge === 'timeout' ? colors.release : colors.anchor;

  return (
    <Screen>
      <Header
        title="Regulando Emociones"
        subtitle="Un lugar para pausar antes de reaccionar."
        right={
          <Pressable
            onPress={discreet}
            accessibilityRole="button"
            accessibilityLabel="Modo Discreto"
            accessibilityHint="Cubre la pantalla con una nota de estudio"
            hitSlop={8}
            style={({ pressed }) => [styles.discreetBtn, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.discreetText}>Modo Discreto</Text>
          </Pressable>
        }
      />

      <InstallPrompt />

      {/* Contador */}
      <Card accent={colors.calm} style={styles.counterCard}>
        <Text style={styles.counterNumber}>{pauses}</Text>
        <View style={styles.flex}>
          <Text style={styles.counterLabel}>{pauses === 1 ? 'pausa lograda' : 'pausas logradas'}</Text>
          <Text style={styles.counterSub}>Cada pausa cuenta, aunque no haya salido perfecta.</Text>
        </View>
      </Card>

      {/* Hero */}
      <Button
        label="Tomar una pausa"
        size="lg"
        color={colors.calm}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push('/pausa');
        }}
      />
      <Button
        label="⚡ Atajo: respirar 30 segundos"
        variant="outline"
        color={colors.calm}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push({ pathname: '/pausa', params: { quick: '1' } });
        }}
      />

      {/* Termómetro */}
      <Card>
        <SectionLabel>Termómetro</SectionLabel>
        <Text style={styles.question}>¿Qué tan fuerte lo sientes ahora?</Text>
        <View style={styles.thermo}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
            const c = intensityColor(n);
            const selected = intensity === n;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`Intensidad ${n} de 10`}
                accessibilityState={{ selected }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setIntensity(n);
                  setRec(null);
                }}
                style={[
                  styles.thermoCell,
                  { borderColor: withAlpha(c, 0.55) },
                  selected && { backgroundColor: c, borderColor: c },
                ]}
              >
                <Text style={[styles.thermoText, selected && { color: colors.background }]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.thermoLegend}>
          <Text style={styles.legendText}>Con calma</Text>
          <Text style={styles.legendText}>Al límite</Text>
        </View>

        <Text style={styles.question}>¿Qué emoción se parece más?</Text>
        <ChipRow>
          {EMOTIONS.map((e) => (
            <Chip
              key={e.id}
              label={e.label}
              selected={emotion === e.id}
              color={colors.anchor}
              onPress={() => {
                void Haptics.selectionAsync();
                setEmotion(e.id);
                setRec(null);
              }}
            />
          ))}
        </ChipRow>

        <TextInput
          value={trigger}
          onChangeText={setTrigger}
          placeholder="¿Qué lo detonó? (opcional)"
          placeholderTextColor={colors.textMuted}
          maxLength={140}
          style={styles.input}
          returnKeyType="done"
        />

        {rec ? null : (
          <Button
            label="Ver qué me puede ayudar"
            color={colors.anchor}
            disabled={intensity === null || emotion === null}
            onPress={() => void showRecommendation()}
          />
        )}

        {rec ? (
          <View style={[styles.rec, { borderColor: withAlpha(rec.accent, 0.5) }]}>
            <Text style={[styles.recHeadline, { color: rec.accent }]}>{rec.headline}</Text>
            <Text style={styles.recValidation}>{rec.validation}</Text>
            <View style={styles.recSteps}>
              {rec.steps.map((s, i) => (
                <View key={i} style={styles.recStep}>
                  <Text style={[styles.recBullet, { color: rec.accent }]}>{i + 1}</Text>
                  <Text style={styles.recStepText}>{s}</Text>
                </View>
              ))}
            </View>
            <Button label={rec.primary.label} color={rec.accent} onPress={() => goTo(rec.primary)} />
            {rec.secondary ? (
              <Button
                label={rec.secondary.label}
                variant="outline"
                color={rec.accent}
                onPress={() => rec.secondary && goTo(rec.secondary)}
              />
            ) : null}
            {rec.suggestTimeout ? (
              <Button
                label="Avisar con un Tiempo Fuera"
                variant="outline"
                color={colors.release}
                onPress={() => setBridge('timeout')}
              />
            ) : null}
            {rec.suggestReconnect ? (
              <Button
                label="Mandar un mensaje de Reconexión"
                variant="outline"
                color={colors.anchor}
                onPress={() => setBridge('reconnect')}
              />
            ) : null}
            <Button label="Nuevo registro" variant="ghost" color={colors.textMuted} size="sm" onPress={resetCheckin} />
          </View>
        ) : null}
      </Card>

      {/* Puente WhatsApp */}
      <Card>
        <SectionLabel>Puente con tu adulto de confianza</SectionLabel>
        <Text style={styles.muted}>
          Elige una frase y se abre WhatsApp con el mensaje listo. Tú decides si lo envías.
        </Text>
        <View style={styles.row}>
          <Button
            label="Tiempo Fuera"
            variant={bridge === 'timeout' ? 'solid' : 'outline'}
            color={colors.release}
            onPress={() => toggleBridge('timeout')}
            style={styles.flex}
          />
          <Button
            label="Reconexión"
            variant={bridge === 'reconnect' ? 'solid' : 'outline'}
            color={colors.anchor}
            onPress={() => toggleBridge('reconnect')}
            style={styles.flex}
          />
        </View>
        {bridge ? (
          <View style={styles.phrases}>
            {phrases.map((p, i) => (
              <Pressable
                key={`${i}-${p}`}
                accessibilityRole="button"
                accessibilityHint="Abre WhatsApp con esta frase"
                onPress={() => void sendPhrase(p)}
                style={({ pressed }) => [
                  styles.phrase,
                  { borderColor: withAlpha(bridgeColor, 0.5) },
                  pressed && { backgroundColor: withAlpha(bridgeColor, 0.15) },
                ]}
              >
                <Text style={styles.phraseText}>{p}</Text>
              </Pressable>
            ))}
            {!settings?.dadPhone ? (
              <Text style={styles.warn}>Aún no hay número guardado. Agrégalo en Ajustes.</Text>
            ) : null}
          </View>
        ) : null}
      </Card>

      {/* Accesos */}
      <View style={styles.row}>
        <Button label="Mi kit de calma" variant="outline" color={colors.calm} onPress={() => router.push('/kit')} style={styles.flex} />
        <Button label="Diario privado" variant="outline" color={colors.journal} onPress={() => router.push('/diario')} style={styles.flex} />
      </View>
      <Button label="Ajustes" variant="ghost" color={colors.textMuted} onPress={() => router.push('/ajustes')} />

      <Text style={styles.footnote}>
        Modo Discreto: para volver, mantén presionado el título de la nota.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  muted: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },

  discreetBtn: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  discreetText: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },

  counterCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  counterNumber: { color: colors.calm, fontSize: 44, fontWeight: '800', minWidth: 56, textAlign: 'center' },
  counterLabel: { color: colors.text, fontSize: 18, fontWeight: '700' },
  counterSub: { color: colors.textMuted, fontSize: 13, marginTop: 2, lineHeight: 18 },

  question: { color: colors.text, fontSize: 17, fontWeight: '700' },
  thermo: { flexDirection: 'row', gap: 4 },
  thermoCell: {
    flex: 1,
    height: 46,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  thermoText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  thermoLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  legendText: { color: colors.textMuted, fontSize: 12 },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: 15,
  },

  rec: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  recHeadline: { fontSize: 20, fontWeight: '800' },
  recValidation: { color: colors.text, fontSize: 15, lineHeight: 22 },
  recSteps: { gap: spacing.sm },
  recStep: { flexDirection: 'row', gap: spacing.sm },
  recBullet: { fontWeight: '800', fontSize: 15, width: 18 },
  recStepText: { flex: 1, color: colors.textMuted, fontSize: 14, lineHeight: 20 },

  phrases: { gap: spacing.sm },
  phrase: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md - 2,
    backgroundColor: colors.background,
  },
  phraseText: { color: colors.text, fontSize: 15, lineHeight: 21 },
  warn: { color: colors.release, fontSize: 13 },

  footnote: { color: colors.border, fontSize: 12, textAlign: 'center', marginTop: spacing.sm },
});
