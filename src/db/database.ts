import * as SQLite from 'expo-sqlite';

import {
  AppSettings,
  DB_NAME,
  DEFAULT_KIT_ITEMS,
  DEFAULT_SETTINGS,
  KIT_SEEDED_KEY,
  PauseLogRow,
  PauseOutcome,
  PauseTool,
  PhraseKey,
  SettingKey,
  CheckinRow,
  KitItemRow,
  NoteRow,
  settingsFromMap,
} from './shared';

export * from './shared';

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
  return settingsFromMap(map);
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
