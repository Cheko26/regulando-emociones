import * as Haptics from '../src/logic/haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { showNotice } from '../src/logic/dialogs';
import { Breathing } from '../src/components/pausa/Breathing';
import { Grounding } from '../src/components/pausa/Grounding';
import { PostPauseCheck } from '../src/components/pausa/PostPauseCheck';
import { ReleaseCanvas } from '../src/components/pausa/ReleaseCanvas';
import { Button, Screen } from '../src/components/ui';
import { getSettings, isPauseTool, logPause, PauseOutcome, PauseTool } from '../src/db/database';
import { openWhatsApp } from '../src/logic/whatsapp';
import { colors, fonts, radius, spacing, withAlpha } from '../src/theme/colors';

const TABS: ReadonlyArray<{ id: PauseTool; label: string; color: string }> = [
  { id: 'respirar', label: 'Respirar', color: colors.calm },
  { id: 'anclaje', label: '5-4-3-2-1', color: colors.anchor },
  { id: 'lienzo', label: 'Lienzo', color: colors.release },
];

const RESPONSES: Record<PauseOutcome, { title: string; body: string; color: string }> = {
  bajo_un_poco: {
    title: 'Eso es lo que hace una pausa',
    body: 'Bajar un poco ya es avanzar. Tu cuerpo aprendió algo hoy.',
    color: colors.calm,
  },
  sigue_igual: {
    title: 'Está bien',
    body: 'A veces el cuerpo tarda más. Puedes probar otra herramienta o simplemente quedarte aquí un rato.',
    color: colors.anchor,
  },
  aun_no: {
    title: 'No pasa nada',
    body: 'Hay momentos muy intensos. Pedir espacio o ayuda también es cuidarte.',
    color: colors.release,
  },
};

type Stage = 'active' | 'check' | 'done';

export default function PausaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ quick?: string; tab?: string }>();
  const quick = params.quick === '1';

  const [tab, setTab] = useState<PauseTool>(isPauseTool(params.tab) ? params.tab : 'respirar');
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>('active');
  const [finished, setFinished] = useState<{ tool: PauseTool; seconds: number } | null>(null);
  const [outcome, setOutcome] = useState<PauseOutcome | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [phone, setPhone] = useState('');
  const [timeoutPhrase, setTimeoutPhrase] = useState('');

  useEffect(() => {
    getSettings()
      .then((s) => {
        setPhone(s.dadPhone);
        setTimeoutPhrase(s.timeoutPhrases[0] ?? '');
      })
      .catch(() => undefined);
  }, []);

  /** Salida rápida sin culpa: sin confirmaciones, sin registro. */
  const exit = useCallback(() => {
    void Haptics.selectionAsync();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  const complete = useCallback(
    (tool: PauseTool) => (seconds: number) => {
      setFinished({ tool, seconds });
      setStage('check');
    },
    [],
  );

  const onBreathingComplete = useCallback((s: number) => complete('respirar')(s), [complete]);
  const onGroundingComplete = useCallback((s: number) => complete('anclaje')(s), [complete]);
  const onCanvasComplete = useCallback((s: number) => complete('lienzo')(s), [complete]);

  const selectOutcome = async (o: PauseOutcome) => {
    void Haptics.notificationAsync(
      o === 'bajo_un_poco' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    );
    setOutcome(o);
    setStage('done');
    if (!finished) return;
    try {
      setTotal(await logPause(finished.tool, finished.seconds, o));
    } catch {
      setTotal(null);
    }
  };

  const tryAnother = () => {
    const current = finished?.tool ?? tab;
    const idx = TABS.findIndex((t) => t.id === current);
    const next = TABS[(idx + 1) % TABS.length].id;
    setTab(next);
    setRound((r) => r + 1);
    setFinished(null);
    setOutcome(null);
    setStage('active');
  };

  const sendTimeout = async () => {
    if (!phone || !timeoutPhrase) {
      showNotice('Falta el contacto', 'Agrega en Ajustes el WhatsApp de tu adulto de confianza.');
      return;
    }
    try {
      await openWhatsApp(phone, timeoutPhrase);
    } catch {
      showNotice('No se pudo abrir WhatsApp', 'Revisa que WhatsApp esté instalado e inténtalo de nuevo.');
    }
  };

  const switchTab = (id: PauseTool) => {
    if (id === tab) return;
    void Haptics.selectionAsync();
    setTab(id);
    setRound((r) => r + 1);
  };

  const activeColor = TABS.find((t) => t.id === tab)?.color ?? colors.calm;

  return (
    <Screen scroll={false}>
      <View style={styles.topBar}>
        <Pressable
          onPress={exit}
          accessibilityRole="button"
          accessibilityLabel="Salir de la pausa"
          hitSlop={12}
          style={({ pressed }) => [styles.exitBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.exitText}>✕ Salir</Text>
        </Pressable>
        <Text style={styles.topNote}>Puedes salir cuando quieras.</Text>
      </View>

      {stage === 'active' ? (
        <>
          <View style={styles.tabs}>
            {TABS.map((t) => {
              const selected = t.id === tab;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => switchTab(t.id)}
                  style={[styles.tab, selected && { backgroundColor: withAlpha(t.color, 0.18), borderColor: t.color }]}
                >
                  <Text style={[styles.tabText, selected && { color: t.color }]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.content, { borderTopColor: withAlpha(activeColor, 0.25) }]}>
            {tab === 'respirar' ? (
              <Breathing
                key={`respirar-${round}`}
                autoStartQuick={quick && round === 0}
                onComplete={onBreathingComplete}
              />
            ) : null}
            {tab === 'anclaje' ? <Grounding key={`anclaje-${round}`} onComplete={onGroundingComplete} /> : null}
            {tab === 'lienzo' ? <ReleaseCanvas key={`lienzo-${round}`} onComplete={onCanvasComplete} /> : null}
          </View>
        </>
      ) : null}

      {stage === 'check' ? <PostPauseCheck onSelect={(o) => void selectOutcome(o)} /> : null}

      {stage === 'done' && outcome ? (
        <View style={styles.done}>
          <Text style={[styles.doneTitle, { color: RESPONSES[outcome].color }]}>{RESPONSES[outcome].title}</Text>
          <Text style={styles.doneBody}>{RESPONSES[outcome].body}</Text>
          {total !== null ? (
            <Text style={styles.doneCount}>
              Llevas {total} {total === 1 ? 'pausa lograda' : 'pausas logradas'}.
            </Text>
          ) : null}

          <View style={styles.doneActions}>
            {outcome === 'bajo_un_poco' ? (
              <>
                <Button label="Volver al inicio" color={colors.calm} onPress={exit} />
                <Button
                  label="Escribir lo que pasó"
                  variant="outline"
                  color={colors.journal}
                  onPress={() => router.replace('/diario')}
                />
              </>
            ) : null}
            {outcome === 'sigue_igual' ? (
              <>
                <Button label="Probar otra herramienta" color={colors.anchor} onPress={tryAnother} />
                <Button
                  label="Abrir mi kit de calma"
                  variant="outline"
                  color={colors.calm}
                  onPress={() => router.replace('/kit')}
                />
                <Button label="Volver al inicio" variant="ghost" color={colors.textMuted} onPress={exit} />
              </>
            ) : null}
            {outcome === 'aun_no' ? (
              <>
                <Button label="Avisar con un Tiempo Fuera" color={colors.release} onPress={() => void sendTimeout()} />
                <Button label="Otra pausa" variant="outline" color={colors.calm} onPress={tryAnother} />
                <Button label="Volver al inicio" variant="ghost" color={colors.textMuted} onPress={exit} />
              </>
            ) : null}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  exitBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  exitText: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  topNote: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 13 },

  tabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tab: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  tabText: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 15 },
  content: { flex: 1, borderTopWidth: 1, paddingTop: spacing.md },

  done: { flex: 1, justifyContent: 'center', gap: spacing.sm },
  doneTitle: { fontSize: 26, fontFamily: fonts.extrabold, textAlign: 'center' },
  doneBody: { fontFamily: fonts.regular, color: colors.text, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  doneCount: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: spacing.xs },
  doneActions: { gap: spacing.sm + 2, marginTop: spacing.lg },
});
