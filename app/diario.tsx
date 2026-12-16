import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Alert, Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Header, Screen, SectionLabel } from '../src/components/ui';
import { addNote, deleteAllNotes, deleteNote, getNotes, NoteRow } from '../src/db/database';
import { formatDateTime } from '../src/logic/format';
import { colors, radius, spacing } from '../src/theme/colors';

export default function DiarioScreen() {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [vanishing, setVanishing] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;

  const load = useCallback(async () => {
    try {
      setNotes(await getNotes());
    } catch {
      setNotes([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const save = async () => {
    if (!body.trim()) return;
    await addNote(body);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setBody('');
    setMessage('Guardado solo en este teléfono.');
    await load();
  };

  /** Modo Humo: lo escrito se desvanece y no se guarda en ningún lado. */
  const smoke = () => {
    if (!body.trim() || vanishing) return;
    setVanishing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 650, useNativeDriver: true }),
      Animated.timing(lift, { toValue: -30, duration: 650, useNativeDriver: true }),
    ]).start(() => {
      setBody('');
      fade.setValue(1);
      lift.setValue(0);
      setVanishing(false);
      setMessage('Se fue con el humo. No se guardó nada.');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    });
  };

  const removeOne = (note: NoteRow) => {
    Alert.alert('Borrar nota', 'Esta nota se borrará para siempre.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(note.id);
          void Haptics.selectionAsync();
          await load();
        },
      },
    ]);
  };

  const removeAll = () => {
    Alert.alert('Borrar todo el historial', 'Todas tus notas se borrarán para siempre.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar todo',
        style: 'destructive',
        onPress: async () => {
          await deleteAllNotes();
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await load();
        },
      },
    ]);
  };

  const hasText = body.trim().length > 0;

  return (
    <Screen>
      <Header
        title="Diario privado"
        subtitle="Solo vive en este teléfono. Escribe sin filtro."
        accent={colors.journal}
        onBack={() => router.back()}
      />

      <Card accent={colors.journal}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: lift }] }}>
          <TextInput
            value={body}
            onChangeText={(t) => {
              setBody(t);
              if (message) setMessage(null);
            }}
            placeholder="¿Qué pasó? ¿Qué sentiste? ¿Qué necesitas?"
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            editable={!vanishing}
            style={styles.input}
          />
        </Animated.View>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Button label="Guardar en privado" color={colors.journal} disabled={!hasText || vanishing} onPress={() => void save()} />
        <Button
          label="💨 Modo Humo (Borrar)"
          variant="outline"
          color={colors.textMuted}
          disabled={!hasText || vanishing}
          onPress={smoke}
          accessibilityHint="Borra lo escrito sin guardarlo"
        />
      </Card>

      <View style={styles.historyHeader}>
        <SectionLabel>Historial</SectionLabel>
        {notes.length > 0 ? (
          <Pressable onPress={removeAll} hitSlop={8} accessibilityRole="button">
            <Text style={styles.clearAll}>Borrar todo</Text>
          </Pressable>
        ) : null}
      </View>

      {notes.length === 0 ? <Text style={styles.empty}>Aún no hay notas guardadas.</Text> : null}

      {notes.map((note) => (
        <Card key={note.id}>
          <View style={styles.noteHeader}>
            <Text style={styles.noteDate}>{formatDateTime(note.created_at)}</Text>
            <Pressable
              onPress={() => removeOne(note)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Borrar esta nota"
            >
              <Text style={styles.noteDelete}>Borrar</Text>
            </Pressable>
          </View>
          <Text style={styles.noteBody}>{note.body}</Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 160,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    color: colors.text,
    padding: spacing.md,
    fontSize: 16,
    lineHeight: 23,
  },
  message: { color: colors.journal, fontSize: 14 },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  clearAll: { color: colors.release, fontSize: 13, fontWeight: '700' },
  empty: { color: colors.textMuted, fontSize: 14 },
  noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  noteDate: { color: colors.journal, fontSize: 13, fontWeight: '700' },
  noteDelete: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  noteBody: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
