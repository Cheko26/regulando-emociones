import * as Haptics from '../src/logic/haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Header, Screen, SectionLabel } from '../src/components/ui';
import { askConfirm } from '../src/logic/dialogs';
import {
  addKitItem,
  deleteKitItem,
  getKitItems,
  KitItemRow,
  setKitItemDone,
  uncheckAllKitItems,
} from '../src/db/database';
import { colors, fonts, radius, spacing, withAlpha } from '../src/theme/colors';

export default function KitScreen() {
  const router = useRouter();
  const [items, setItems] = useState<KitItemRow[]>([]);
  const [text, setText] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await getKitItems());
    } catch {
      setItems([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const add = async () => {
    const label = text.trim();
    if (!label) return;
    await addKitItem(label);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setText('');
    await load();
  };

  const toggle = async (item: KitItemRow) => {
    const done = item.done !== 1;
    void Haptics.impactAsync(done ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, done: done ? 1 : 0 } : i)));
    await setKitItemDone(item.id, done);
  };

  const remove = (item: KitItemRow) => {
    askConfirm({
      title: 'Quitar del kit',
      message: `¿Quitar "${item.label}"?`,
      confirmLabel: 'Quitar',
      destructive: true,
      onConfirm: async () => {
        await deleteKitItem(item.id);
        void Haptics.selectionAsync();
        await load();
      },
    });
  };

  const resetAll = async () => {
    await uncheckAllKitItems();
    void Haptics.selectionAsync();
    await load();
  };

  const doneCount = items.filter((i) => i.done === 1).length;

  return (
    <Screen>
      <Header
        title="Mi kit de calma"
        subtitle="Acciones físicas que a ti te ayudan. Márcalas cuando las hagas."
        accent={colors.calm}
        onBack={() => router.back()}
      />

      <Card accent={colors.calm}>
        <View style={styles.summary}>
          <SectionLabel color={colors.calm}>
            {doneCount} de {items.length} hechas
          </SectionLabel>
          {doneCount > 0 ? (
            <Pressable onPress={() => void resetAll()} hitSlop={8} accessibilityRole="button">
              <Text style={styles.reset}>Desmarcar todas</Text>
            </Pressable>
          ) : null}
        </View>

        {items.length === 0 ? (
          <Text style={styles.empty}>Tu kit está vacío. Agrega algo que te ayude a bajar revoluciones.</Text>
        ) : null}

        {items.map((item) => {
          const done = item.done === 1;
          return (
            <View key={item.id} style={[styles.item, done && styles.itemDone]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                onPress={() => void toggle(item)}
                style={styles.itemMain}
              >
                <View style={[styles.check, done && styles.checkOn]}>
                  {done ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <Text style={[styles.itemText, done && styles.itemTextDone]}>{item.label}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Eliminar ${item.label}`}
                onPress={() => remove(item)}
                hitSlop={10}
                style={styles.delete}
              >
                <Text style={styles.deleteText}>✕</Text>
              </Pressable>
            </View>
          );
        })}
      </Card>

      <Card>
        <SectionLabel>Agregar una acción</SectionLabel>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Ej. Escuchar mi canción tranquila"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={() => void add()}
        />
        <Button label="Agregar al kit" color={colors.calm} disabled={!text.trim()} onPress={() => void add()} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reset: { color: colors.textMuted, fontSize: 13, fontFamily: fonts.semibold },
  empty: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 14, lineHeight: 20 },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  itemDone: { borderColor: withAlpha(colors.calm, 0.5), backgroundColor: withAlpha(colors.calm, 0.08) },
  itemMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4, padding: spacing.md - 2 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.calm, borderColor: colors.calm },
  checkMark: { color: colors.onAccent, fontFamily: fonts.extrabold, fontSize: 15 },
  itemText: { fontFamily: fonts.regular, flex: 1, color: colors.text, fontSize: 15, lineHeight: 21 },
  itemTextDone: { color: colors.textMuted },
  delete: { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  deleteText: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 16 },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.sunken,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
});
