import * as Haptics from '../logic/haptics';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Camuflaje instantáneo: parece una nota de estudio común.
 * Para volver: mantener presionado el título (~1 s).
 */
const LINES: readonly string[] = [
  'Fracciones equivalentes: multiplicar arriba y abajo por el mismo número.',
  'Área del rectángulo = base × altura',
  'Área del triángulo = (base × altura) ÷ 2',
  'Perímetro = suma de todos los lados',
  'Porcentaje: 25% de 80 → 80 × 0.25 = 20',
  'Números primos hasta 30: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29',
  'Jerarquía: paréntesis → potencias → × ÷ → + −',
  'Pendiente: ejercicios 12 a 18, página 94',
  'Repasar tabla del 7 y del 8',
];

export function DiscreetScreen({ onExit }: { onExit: () => void }) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <Pressable
        delayLongPress={1000}
        onLongPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onExit();
        }}
        accessibilityRole="header"
      >
        <Text style={styles.title}>Repaso de Matemáticas</Text>
      </Pressable>
      <Text style={styles.meta}>Tarea · Unidad 4</Text>
      <ScrollView contentContainerStyle={styles.list}>
        {LINES.map((line) => (
          <View key={line} style={styles.row}>
            <View style={styles.bullet} />
            <Text style={styles.line}>{line}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FAFAF7', paddingHorizontal: 20 },
  title: { fontSize: 28, fontWeight: '700', color: '#1F2937', marginTop: 24 },
  meta: { fontSize: 14, color: '#6B7280', marginTop: 4, marginBottom: 16 },
  list: { gap: 14, paddingBottom: 40 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#9CA3AF', marginTop: 9 },
  line: { flex: 1, fontSize: 17, lineHeight: 24, color: '#374151' },
});
