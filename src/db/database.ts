import * as SQLite from 'expo-sqlite';

export const DB_NAME = 'pausa_local.db';

/* ───────────────────────── Tipos de dominio ───────────────────────── */

export type AgeGroup = '8-10' | '11-13' | '14-17' | '18+';
export type GenderOpt = 'femenino' | 'masculino' | 'otro' | 'no_especificar';
export type ReactionStyle = 'explota' | 'llora' | 'cierra' | 'bloquea';
export type PauseTool = 'respirar' | 'anclaje' | 'lienzo';
export type PauseOutcome = 'bajo_un_poco' | 'sigue_igual' | 'aun_no';

export const AGE_GROUPS: readonly AgeGroup[] = ['8-10', '11-13', '14-17', '18+'];
export const GENDER_OPTS: readonly GenderOpt[] = ['femenino', 'masculino', 'otro', 'no_especificar'];
export const REACTION_STYLES: readonly ReactionStyle[] = ['explota', 'llora', 'cierra', 'bloquea'];
export const PAUSE_TOOLS: readonly PauseTool[] = ['respirar', 'anclaje', 'lienzo'];
export const PAUSE_OUTCOMES: readonly PauseOutcome[] = ['bajo_un_poco', 'sigue_igual', 'aun_no'];

function oneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

export const isAgeGroup = (v: unknown): v is AgeGroup => oneOf(AGE_GROUPS, v);
export const isGenderOpt = (v: unknown): v is GenderOpt => oneOf(GENDER_OPTS, v);
export const isReactionStyle = (v: unknown): v is ReactionStyle => oneOf(REACTION_STYLES, v);
export const isPauseTool = (v: unknown): v is PauseTool => oneOf(PAUSE_TOOLS, v);
export const isPauseOutcome = (v: unknown): v is PauseOutcome => oneOf(PAUSE_OUTCOMES, v);

/* ───────────────────────── Filas ───────────────────────── */

export interface CheckinRow {
  id: number;
  intensity: number;
  emotion: string;
  trigger_text: string | null;
  created_at: string;
}

export interface PauseLogRow {
  id: number;
  tool: PauseTool;
  duration_sec: number;
  outcome: PauseOutcome;
  created_at: string;
}

export interface KitItemRow {
  id: number;
  label: string;
  done: number;
  created_at: string;
}

export interface NoteRow {
  id: number;
  body: string;
  created_at: string;
}

/* ───────────────────────── Ajustes ───────────────────────── */

export type SettingKey =
  | 'pauses_count'
  | 'dad_phone'
  | 'pin_enabled'
  | 'bio_enabled'
  | 'age_group'
  | 'gender_opt'
  | 'reaction_style'
  | 'timeout_phrases'
  | 'reconnect_phrases';

export type PhraseKey = 'timeout_phrases' | 'reconnect_phrases';

export const DEFAULT_TIMEOUT_PHRASES: readonly string[] = [
  'Necesito un tiempo fuera. No es contra ti: solo necesito calmarme. Te busco en un rato.',
  'Ahora mismo me cuesta hablar. Dame 15 minutos a solas y después platicamos, ¿sí?',
  'Estoy bajando revoluciones para no decir algo que no quiero. Vuelvo pronto.',
];

export const DEFAULT_RECONNECT_PHRASES: readonly string[] = [
  'Ya me siento con más calma. ¿Podemos hablar un ratito?',
  'Perdón por cómo reaccioné hace rato. ¿Me das un abrazo?',
  'Ya bajé revoluciones. Me gustaría contarte qué pasó.',
];

/** 5 acciones físicas sembradas la primera vez que se abre la app. */
export const DEFAULT_KIT_ITEMS: readonly string[] = [
  'Lavarme la cara con agua fría',
  'Apretar una almohada 10 segundos y soltar',
  'Dar 20 saltos o caminar un par de minutos',
  'Tomar un vaso de agua despacio',
  'Estirar brazos, hombros y cuello lentamente',
];

const DEFAULT_SETTINGS: Record<SettingKey, string> = {
  pauses_count: '0',
  dad_phone: '',
  pin_enabled: '0',
  bio_enabled: '0',
  age_group: '11-13',
  gender_opt: 'no_especificar',
  reaction_style: 'explota',
  timeout_phrases: JSON.stringify(DEFAULT_TIMEOUT_PHRASES),
  reconnect_phrases: JSON.stringify(DEFAULT_RECONNECT_PHRASES),
};

/** Marca interna para no volver a sembrar el kit si el usuario lo vacía. */
const KIT_SEEDED_KEY = 'kit_seeded';

export interface AppSettings {
  pausesCount: number;
  dadPhone: string;
  pinEnabled: boolean;
  bioEnabled: boolean;
  ageGroup: AgeGroup;
  genderOpt: GenderOpt;
  reactionStyle: ReactionStyle;
  timeoutPhrases: string[];
  reconnectPhrases: string[];
}

/* ───────────────────────── Conexión e inicialización ───────────────────────── */

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = initDb().catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

async function initDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      intensity INTEGER NOT NULL CHECK (intensity BETWEEN 1 AND 10),
      emotion TEXT NOT NULL,
      trigger_text TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS pause_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tool TEXT NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      outcome TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS kit_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db.runAsync('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', key, value);
  }

  const seeded = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    KIT_SEEDED_KEY,
  );
  if (!seeded) {
    await db.withTransactionAsync(async () => {
      for (const label of DEFAULT_KIT_ITEMS) {
        await db.runAsync('INSERT INTO kit_items (label) VALUES (?)', label);
      }
      await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', KIT_SEEDED_KEY, '1');
    });
  }

  return db;
}

/* ───────────────────────── Ajustes ───────────────────────── */

export function parsePhrases(raw: string | null | undefined, fallback: readonly string[]): string[] {
  if (!raw) return [...fallback];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const clean = parsed.filter((p): p is string => typeof p === 'string' && p.trim().length > 0);
      return clean.length > 0 ? clean : [...fallback];
    }
  } catch {
    const lines = raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length > 0) return lines;
  }
  return [...fallback];
}

export async function getSetting(key: SettingKey): Promise<string> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? DEFAULT_SETTINGS[key];
}

export async function setSetting(key: SettingKey, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const get = (k: SettingKey): string => map.get(k) ?? DEFAULT_SETTINGS[k];

  const age = get('age_group');
  const gender = get('gender_opt');
  const style = get('reaction_style');
  const count = Number.parseInt(get('pauses_count'), 10);

  return {
    pausesCount: Number.isFinite(count) && count > 0 ? count : 0,
    dadPhone: get('dad_phone'),
    pinEnabled: get('pin_enabled') === '1',
    bioEnabled: get('bio_enabled') === '1',
    ageGroup: isAgeGroup(age) ? age : '11-13',
    genderOpt: isGenderOpt(gender) ? gender : 'no_especificar',
    reactionStyle: isReactionStyle(style) ? style : 'explota',
    timeoutPhrases: parsePhrases(get('timeout_phrases'), DEFAULT_TIMEOUT_PHRASES),
    reconnectPhrases: parsePhrases(get('reconnect_phrases'), DEFAULT_RECONNECT_PHRASES),
  };
}

export async function setPhrases(key: PhraseKey, phrases: string[]): Promise<void> {
  const clean = phrases.map((p) => p.trim()).filter(Boolean);
  await setSetting(key, JSON.stringify(clean));
}

/* ───────────────────────── Check-ins ───────────────────────── */

export async function addCheckin(intensity: number, emotion: string, trigger: string | null): Promise<void> {
  const db = await getDb();
  const safeIntensity = Math.min(10, Math.max(1, Math.round(intensity)));
  const cleanTrigger = trigger && trigger.trim().length > 0 ? trigger.trim() : null;
  await db.runAsync(
    'INSERT INTO checkins (intensity, emotion, trigger_text) VALUES (?, ?, ?)',
    safeIntensity,
    emotion,
    cleanTrigger,
  );
}

export async function getRecentCheckins(limit = 20): Promise<CheckinRow[]> {
  const db = await getDb();
  return db.getAllAsync<CheckinRow>('SELECT * FROM checkins ORDER BY id DESC LIMIT ?', limit);
}

/* ───────────────────────── Pausas ───────────────────────── */

/** Registra una pausa terminada y devuelve el nuevo total de pausas logradas. */
export async function logPause(tool: PauseTool, durationSec: number, outcome: PauseOutcome): Promise<number> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO pause_logs (tool, duration_sec, outcome) VALUES (?, ?, ?)',
      tool,
      Math.max(0, Math.round(durationSec)),
      outcome,
    );
    await db.runAsync(
      "UPDATE settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'pauses_count'",
    );
  });
  return getPausesCount();
}

export async function getPausesCount(): Promise<number> {
  const value = Number.parseInt(await getSetting('pauses_count'), 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export async function getRecentPauses(limit = 20): Promise<PauseLogRow[]> {
  const db = await getDb();
  return db.getAllAsync<PauseLogRow>('SELECT * FROM pause_logs ORDER BY id DESC LIMIT ?', limit);
}

/* ───────────────────────── Kit de calma ───────────────────────── */

export async function getKitItems(): Promise<KitItemRow[]> {
  const db = await getDb();
  return db.getAllAsync<KitItemRow>('SELECT * FROM kit_items ORDER BY id ASC');
}

export async function addKitItem(label: string): Promise<void> {
  const clean = label.trim();
  if (!clean) return;
  const db = await getDb();
  await db.runAsync('INSERT INTO kit_items (label) VALUES (?)', clean);
}

export async function setKitItemDone(id: number, done: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE kit_items SET done = ? WHERE id = ?', done ? 1 : 0, id);
}

export async function uncheckAllKitItems(): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE kit_items SET done = 0');
}

export async function deleteKitItem(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM kit_items WHERE id = ?', id);
}

/* ───────────────────────── Diario ───────────────────────── */

export async function getNotes(): Promise<NoteRow[]> {
  const db = await getDb();
  return db.getAllAsync<NoteRow>('SELECT * FROM notes ORDER BY id DESC');
}

export async function addNote(body: string): Promise<void> {
  const clean = body.trim();
  if (!clean) return;
  const db = await getDb();
  await db.runAsync('INSERT INTO notes (body) VALUES (?)', clean);
}

export async function deleteNote(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM notes WHERE id = ?', id);
}

export async function deleteAllNotes(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM notes');
}
