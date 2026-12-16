import * as Haptics from '../src/logic/haptics';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Header, Screen, SectionLabel } from '../src/components/ui';
import { askConfirm, showNotice } from '../src/logic/dialogs';
import {
  AgeGroup,
  AppSettings,
  DEFAULT_RECONNECT_PHRASES,
  DEFAULT_TIMEOUT_PHRASES,
  GenderOpt,
  getSettings,
  PhraseKey,
  ReactionStyle,
  setPhrases,
  setSetting,
} from '../src/db/database';
import {
  authenticateBiometric,
  biometricAvailable,
  clearPin,
  isValidPin,
  savePin,
} from '../src/logic/security';
import { isValidPhone, sanitizePhone } from '../src/logic/whatsapp';
import { colors, fonts, radius, spacing } from '../src/theme/colors';

const AGE_OPTIONS: ReadonlyArray<{ id: AgeGroup; label: string }> = [
  { id: '8-10', label: '8–10 años' },
  { id: '11-13', label: '11–13 años' },
  { id: '14-17', label: '14–17 años' },
  { id: '18+', label: '18+' },
];

const GENDER_OPTIONS: ReadonlyArray<{ id: GenderOpt; label: string }> = [
  { id: 'femenino', label: 'Femenino' },
  { id: 'masculino', label: 'Masculino' },
  { id: 'otro', label: 'Otro / no binario' },
  { id: 'no_especificar', label: 'Prefiero no decir' },
];

const REACTION_OPTIONS: ReadonlyArray<{ id: ReactionStyle; label: string; desc: string }> = [
  { id: 'explota', label: 'Exploto', desc: 'Grito, golpeo cosas o digo algo sin pensar.' },
  { id: 'llora', label: 'Lloro', desc: 'Me salen las lágrimas y me cuesta parar.' },
  { id: 'cierra', label: 'Me cierro', desc: 'Me aíslo y no quiero hablar con nadie.' },
  { id: 'bloquea', label: 'Me bloqueo', desc: 'Me quedo en blanco o me congelo.' },
];

export default function AjustesScreen() {
  const router = useRouter();
  const [settings, setSettingsState] = useState<AppSettings | null>(null);
  const [phone, setPhone] = useState('');
  const [editingPin, setEditingPin] = useState(false);
  const [pinA, setPinA] = useState('');
  const [pinB, setPinB] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [timeoutText, setTimeoutText] = useState('');
  const [reconnectText, setReconnectText] = useState('');
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    const s = await getSettings();
    setSettingsState(s);
    setPhone(s.dadPhone);
    setTimeoutText(s.timeoutPhrases.join('\n'));
    setReconnectText(s.reconnectPhrases.join('\n'));
    setBioAvailable(await biometricAvailable());
  }, []);

  useEffect(() => {
    void load();
    return () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, [load]);

  const notify = (msg: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setFlash(msg);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2400);
  };

  const patch = (partial: Partial<AppSettings>) => {
    setSettingsState((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  /* ── Contacto ── */
  const savePhone = async () => {
    const digits = sanitizePhone(phone);
    if (digits && !isValidPhone(digits)) {
      showNotice(
        'Número incompleto',
        'Escribe el número con código de país y sin "+". Ejemplo: 5215512345678 (México) o 34612345678 (España).',
      );
      return;
    }
    await setSetting('dad_phone', digits);
    setPhone(digits);
    patch({ dadPhone: digits });
    notify(digits ? 'Contacto guardado' : 'Contacto eliminado');
  };

  /* ── PIN ── */
  const confirmPin = async () => {
    if (!isValidPin(pinA)) {
      showNotice('PIN inválido', 'El PIN debe tener exactamente 4 dígitos.');
      return;
    }
    if (pinA !== pinB) {
      showNotice('No coinciden', 'Los dos PIN deben ser iguales.');
      return;
    }
    await savePin(pinA);
    await setSetting('pin_enabled', '1');
    setPinA('');
    setPinB('');
    setEditingPin(false);
    patch({ pinEnabled: true });
    notify('PIN guardado');
  };

  const disablePin = () => {
    askConfirm({
      title: 'Quitar PIN',
      message: 'La app se abrirá sin pedir PIN.',
      confirmLabel: 'Quitar',
      destructive: true,
      onConfirm: async () => {
        await clearPin();
        await setSetting('pin_enabled', '0');
        await setSetting('bio_enabled', '0');
        patch({ pinEnabled: false, bioEnabled: false });
        notify('PIN desactivado');
      },
    });
  };

  const toggleBio = async (value: boolean) => {
    if (value) {
      const ok = await authenticateBiometric('Confirma para activar la biometría');
      if (!ok) return;
    }
    await setSetting('bio_enabled', value ? '1' : '0');
    patch({ bioEnabled: value });
    notify(value ? 'Biometría activada' : 'Biometría desactivada');
  };

  /* ── Perfil ── */
  const chooseAge = async (a: AgeGroup) => {
    void Haptics.selectionAsync();
    patch({ ageGroup: a });
    await setSetting('age_group', a);
  };

  const chooseGender = async (g: GenderOpt) => {
    void Haptics.selectionAsync();
    patch({ genderOpt: g });
    await setSetting('gender_opt', g);
  };

  const chooseReaction = async (r: ReactionStyle) => {
    void Haptics.selectionAsync();
    patch({ reactionStyle: r });
    await setSetting('reaction_style', r);
  };

  /* ── Frases ── */
  const savePhraseList = async (key: PhraseKey, text: string) => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      showNotice('Sin frases', 'Escribe al menos una frase (una por línea).');
      return;
    }
    await setPhrases(key, lines);
    if (key === 'timeout_phrases') patch({ timeoutPhrases: lines });
    else patch({ reconnectPhrases: lines });
    notify('Frases guardadas');
  };

  if (!settings) {
    return (
      <Screen>
        <Header title="Ajustes" onBack={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header
        title="Ajustes"
        subtitle="Todo se guarda solo en este teléfono. Sin cuentas ni internet."
        onBack={() => router.back()}
      />

      {flash ? (
        <View style={styles.flash}>
          <Text style={styles.flashText}>✓ {flash}</Text>
        </View>
      ) : null}

      {/* Contacto */}
      <Card accent={colors.anchor}>
        <SectionLabel color={colors.anchor}>WhatsApp de contacto</SectionLabel>
        <Text style={styles.help}>
          Tu adulto de confianza. Con código de país y sin "+", solo números (ej. 5215512345678).
        </Text>
        <TextInput
          value={phone}
          onChangeText={(t) => setPhone(sanitizePhone(t))}
          placeholder="5215512345678"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          maxLength={15}
          style={styles.input}
        />
        <Button label="Guardar contacto" color={colors.anchor} onPress={() => void savePhone()} />
      </Card>

      {/* Seguridad */}
      <Card>
        <SectionLabel>Privacidad</SectionLabel>
        <Text style={styles.help}>
          {settings.pinEnabled
            ? 'PIN activo. Aunque esté activo, siempre podrás entrar directo a una pausa sin PIN.'
            : 'Protege tu diario y tus registros con un PIN de 4 dígitos.'}
        </Text>

        {editingPin ? (
          <View style={styles.pinBox}>
            <TextInput
              value={pinA}
              onChangeText={(t) => setPinA(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="Nuevo PIN (4 dígitos)"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              style={styles.input}
            />
            <TextInput
              value={pinB}
              onChangeText={(t) => setPinB(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="Repite el PIN"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              style={styles.input}
            />
            <View style={styles.row}>
              <Button
                label="Cancelar"
                variant="ghost"
                color={colors.textMuted}
                onPress={() => {
                  setEditingPin(false);
                  setPinA('');
                  setPinB('');
                }}
                style={styles.flex}
              />
              <Button label="Guardar PIN" color={colors.calm} onPress={() => void confirmPin()} style={styles.flex} />
            </View>
          </View>
        ) : (
          <View style={styles.row}>
            <Button
              label={settings.pinEnabled ? 'Cambiar PIN' : 'Activar PIN'}
              variant="outline"
              color={colors.calm}
              onPress={() => setEditingPin(true)}
              style={styles.flex}
            />
            {settings.pinEnabled ? (
              <Button label="Quitar PIN" variant="ghost" color={colors.release} onPress={disablePin} style={styles.flex} />
            ) : null}
          </View>
        )}

        {settings.pinEnabled && bioAvailable ? (
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.switchLabel}>Desbloquear con huella o rostro</Text>
              <Text style={styles.help}>El PIN sigue funcionando como respaldo.</Text>
            </View>
            <Switch
              value={settings.bioEnabled}
              onValueChange={(v) => void toggleBio(v)}
              trackColor={{ false: colors.border, true: colors.calm }}
              thumbColor={colors.text}
            />
          </View>
        ) : null}
      </Card>

      {/* Perfil */}
      <Card>
        <SectionLabel>Etapa de edad</SectionLabel>
        <Text style={styles.help}>Ajusta el tono y la cantidad de pasos de las recomendaciones.</Text>
        <ChipRow>
          {AGE_OPTIONS.map((o) => (
            <Chip key={o.id} label={o.label} selected={settings.ageGroup === o.id} onPress={() => void chooseAge(o.id)} />
          ))}
        </ChipRow>
      </Card>

      <Card>
        <SectionLabel>Sexo / género (opcional)</SectionLabel>
        <Text style={styles.help}>No cambia las recomendaciones: aquí nadie recibe consejos por estereotipos.</Text>
        <ChipRow>
          {GENDER_OPTIONS.map((o) => (
            <Chip
              key={o.id}
              label={o.label}
              color={colors.journal}
              selected={settings.genderOpt === o.id}
              onPress={() => void chooseGender(o.id)}
            />
          ))}
        </ChipRow>
      </Card>

      <Card>
        <SectionLabel>Cuando me desbordo, normalmente…</SectionLabel>
        <View style={styles.reactionList}>
          {REACTION_OPTIONS.map((o) => {
            const selected = settings.reactionStyle === o.id;
            return (
              <View key={o.id} style={styles.reactionItem}>
                <Chip label={o.label} color={colors.release} selected={selected} onPress={() => void chooseReaction(o.id)} />
                <Text style={[styles.reactionDesc, selected && { color: colors.text }]}>{o.desc}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      {/* Frases */}
      <Card accent={colors.release}>
        <SectionLabel color={colors.release}>Frases de Tiempo Fuera</SectionLabel>
        <Text style={styles.help}>Una frase por línea.</Text>
        <TextInput
          value={timeoutText}
          onChangeText={setTimeoutText}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.multiline]}
          placeholderTextColor={colors.textMuted}
        />
        <View style={styles.row}>
          <Button
            label="Restaurar"
            variant="ghost"
            color={colors.textMuted}
            onPress={() => setTimeoutText(DEFAULT_TIMEOUT_PHRASES.join('\n'))}
            style={styles.flex}
          />
          <Button
            label="Guardar"
            color={colors.release}
            onPress={() => void savePhraseList('timeout_phrases', timeoutText)}
            style={styles.flex}
          />
        </View>
      </Card>

      <Card accent={colors.anchor}>
        <SectionLabel color={colors.anchor}>Frases de Reconexión</SectionLabel>
        <Text style={styles.help}>Una frase por línea.</Text>
        <TextInput
          value={reconnectText}
          onChangeText={setReconnectText}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.multiline]}
          placeholderTextColor={colors.textMuted}
        />
        <View style={styles.row}>
          <Button
            label="Restaurar"
            variant="ghost"
            color={colors.textMuted}
            onPress={() => setReconnectText(DEFAULT_RECONNECT_PHRASES.join('\n'))}
            style={styles.flex}
          />
          <Button
            label="Guardar"
            color={colors.anchor}
            onPress={() => void savePhraseList('reconnect_phrases', reconnectText)}
            style={styles.flex}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  help: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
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
  multiline: { minHeight: 130, lineHeight: 21 },
  pinBox: { gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
  switchLabel: { color: colors.text, fontSize: 15, fontFamily: fonts.semibold },
  reactionList: { gap: spacing.sm + 2 },
  reactionItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  reactionDesc: { fontFamily: fonts.regular, flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  flash: {
    backgroundColor: colors.surface,
    borderColor: colors.calm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
  },
  flashText: { color: colors.calm, fontFamily: fonts.bold, textAlign: 'center' },
});
