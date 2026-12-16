import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, withAlpha } from '../theme/colors';
import { Button } from './ui';

/** Evento no estándar de Chrome/Edge/Android que permite mostrar el diálogo de instalación. */
interface BeforeInstallPromptEvent {
  preventDefault: () => void;
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface BrowserWindow {
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener: (type: string, listener: (event: unknown) => void) => void;
  matchMedia?: (query: string) => { matches: boolean };
  navigator: { userAgent: string; standalone?: boolean; maxTouchPoints?: number; platform?: string };
}

function browserWindow(): BrowserWindow | null {
  return (globalThis as { window?: BrowserWindow }).window ?? null;
}

function isInstalled(w: BrowserWindow): boolean {
  return Boolean(w.matchMedia?.('(display-mode: standalone)').matches || w.navigator.standalone);
}

function isIos(w: BrowserWindow): boolean {
  const ua = w.navigator.userAgent;
  // iPadOS se presenta como Mac, pero con pantalla táctil.
  return /iphone|ipad|ipod/i.test(ua) || (w.navigator.platform === 'MacIntel' && (w.navigator.maxTouchPoints ?? 0) > 1);
}

/** Tarjeta "Instalar" para la versión web. En iOS/Android nativo no muestra nada. */
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<'hidden' | 'button' | 'ios'>('hidden');

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const w = browserWindow();
    if (!w || isInstalled(w)) return undefined;

    if (isIos(w)) {
      setMode('ios');
      return undefined;
    }

    const onPrompt = (event: unknown) => {
      const e = event as BeforeInstallPromptEvent;
      e.preventDefault();
      setDeferred(e);
      setMode('button');
    };
    const onInstalled = () => {
      setDeferred(null);
      setMode('hidden');
    };

    w.addEventListener('beforeinstallprompt', onPrompt);
    w.addEventListener('appinstalled', onInstalled);
    return () => {
      w.removeEventListener('beforeinstallprompt', onPrompt);
      w.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (mode === 'hidden') return null;

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === 'accepted') setMode('hidden');
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Instala la app en este dispositivo</Text>
      {mode === 'ios' ? (
        <Text style={styles.body}>
          En Safari toca el botón Compartir (el cuadro con flecha hacia arriba) y elige “Agregar a pantalla de
          inicio”. Se abrirá como una app y funcionará sin internet.
        </Text>
      ) : (
        <>
          <Text style={styles.body}>Se abre como una app, sin barra del navegador, y funciona sin internet.</Text>
          <Button label="Instalar" color={colors.calm} onPress={() => void install()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: withAlpha(colors.calm, 0.5),
    backgroundColor: withAlpha(colors.calm, 0.08),
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: { color: colors.text, fontSize: 16, fontFamily: fonts.extrabold },
  body: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14, lineHeight: 20 },
});
