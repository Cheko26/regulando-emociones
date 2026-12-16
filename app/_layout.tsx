import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, AppStateStatus, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DiscreetScreen } from '../src/components/DiscreetScreen';
import { LockScreen } from '../src/components/LockScreen';
import { AppShellContext, AppShellValue } from '../src/context/AppShell';
import { getDb, getSettings } from '../src/db/database';
import { hasPin } from '../src/logic/security';
import { colors, fonts, spacing } from '../src/theme/colors';

/** Tiempo en segundo plano tras el cual se vuelve a pedir PIN. */
const RELOCK_AFTER_MS = 30_000;

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();

  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);
  const [discreet, setDiscreet] = useState(false);
  const backgroundedAt = useRef<number | null>(null);
  // Si la fuente falla, la app sigue con la del sistema en lugar de quedarse cargando.
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  /** Lee los ajustes actuales y bloquea solo si hay PIN activo y guardado. */
  const evaluateLock = useCallback(async () => {
    const settings = await getSettings();
    const pinReady = settings.pinEnabled && (await hasPin());
    setBioEnabled(pinReady && settings.bioEnabled);
    setLocked(pinReady);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getDb();
        await evaluateLock();
        if (active) setReady(true);
      } catch (error: unknown) {
        if (active) setInitError(error instanceof Error ? error.message : String(error));
      }
    })();
    return () => {
      active = false;
    };
  }, [evaluateLock]);

  // Re-bloqueo al volver de segundo plano (no al mostrar el diálogo de biometría,
  // que solo pasa la app a "inactive").
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'background') {
        backgroundedAt.current = Date.now();
        return;
      }
      if (next === 'active' && backgroundedAt.current !== null) {
        const away = Date.now() - backgroundedAt.current;
        backgroundedAt.current = null;
        if (away >= RELOCK_AFTER_MS) {
          evaluateLock().catch(() => undefined);
        }
      }
    });
    return () => sub.remove();
  }, [evaluateLock]);

  const unlock = useCallback(() => setLocked(false), []);

  const bypassToPause = useCallback(() => {
    router.push('/pausa');
  }, [router]);

  const exitDiscreet = useCallback(() => {
    setDiscreet(false);
    evaluateLock().catch(() => undefined);
  }, [evaluateLock]);

  const shell = useMemo<AppShellValue>(() => ({ enterDiscreet: () => setDiscreet(true) }), []);

  if (initError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>No se pudo abrir el almacenamiento local</Text>
        <Text style={styles.errorText}>{initError}</Text>
      </View>
    );
  }

  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.calm} />
      </View>
    );
  }

  // El bypass sin PIN solo abre /pausa; al salir de ahí, el bloqueo vuelve.
  const showLock = locked && pathname !== '/pausa';

  return (
    <SafeAreaProvider>
      <AppShellContext.Provider value={shell}>
        <StatusBar style="dark" />
        <View style={styles.root}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="pausa" options={{ gestureEnabled: false }} />
            <Stack.Screen name="kit" />
            <Stack.Screen name="diario" />
            <Stack.Screen name="ajustes" />
          </Stack>

          {showLock ? (
            <View style={StyleSheet.absoluteFill}>
              <LockScreen bioEnabled={bioEnabled} onUnlock={unlock} onBypass={bypassToPause} />
            </View>
          ) : null}

          {discreet ? (
            <View style={StyleSheet.absoluteFill}>
              <DiscreetScreen onExit={exitDiscreet} />
            </View>
          ) : null}
        </View>
      </AppShellContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  errorTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.bold, textAlign: 'center' },
  errorText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14, textAlign: 'center' },
});
