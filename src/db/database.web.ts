/**
 * Versión web del almacenamiento (Metro la elige en lugar de database.ts al compilar para web).
 * Misma API que la versión SQLite, pero guarda todo en localStorage del navegador:
 * sin servidores, sin red, y los datos nunca salen del dispositivo.
 */
import {
  AppSettings,
  CheckinRow,
  DB_NAME,
  DEFAULT_KIT_ITEMS,
  DEFAULT_SETTINGS,
  KitItemRow,
  NoteRow,
  PauseLogRow,
  PauseOutcome,
  PauseTool,
  PhraseKey,
  SettingKey,
  settingsFromMap,
} from './shared';

export * from './shared';

const STORAGE_KEY = DB_NAME;
const SCHEMA_VERSION = 1;

interface WebStore {
  version: number;
  seq: { checkins: number; pause_logs: number; kit_items: number; notes: number };
  settings: Record<string, string>;
  checkins: CheckinRow[];
  pause_logs: PauseLogRow[];
  kit_items: KitItemRow[];
  notes: NoteRow[];
}

type Table = keyof WebStore['seq'];

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function storage(): StorageLike {
  const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
  if (!ls) throw new Error('Este navegador no permite guardar datos locales.');
  return ls;
}

/** Fecha local en el mismo formato que SQLite: "AAAA-MM-DD HH:MM:SS". */
function nowLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function emptyStore(): WebStore {
  return {
    version: SCHEMA_VERSION,
    seq: { checkins: 0, pause_logs: 0, kit_items: 0, notes: 0 },
    settings: {},
    checkins: [],
    pause_logs: [],
    kit_items: [],
    notes: [],
  };
}

let cache: WebStore | null = null;

function load(): WebStore {
  if (cache) return cache;
  const raw = storage().getItem(STORAGE_KEY);
  let store = emptyStore();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<WebStore>;
      store = { ...store, ...parsed, seq: { ...store.seq, ...(parsed.seq ?? {}) } };
    } catch {
      // Datos dañados: se empieza de cero en lugar de bloquear la app.
    }
  }
  cache = store;
  return store;
}

function save(store: WebStore): void {
  cache = store;
  storage().setItem(STORAGE_KEY, JSON.stringify(store));
}

function nextId(store: WebStore, table: Table): number {
  store.seq[table] += 1;
  return store.seq[table];
}

let initPromise: Promise<WebStore> | null = null;

export function getDb(): Promise<WebStore> {
  if (!initPromise) {
    initPromise = Promise.resolve()
      .then(init)
      .catch((error: unknown) => {
        initPromise = null;
        throw error;
      });
  }
  return initPromise;
}

function init(): WebStore {
  const store = load();
  let changed = false;

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    if (store.settings[key] === undefined) {
      store.settings[key] = value;
      changed = true;
    }
  }

  if (store.settings.kit_seeded !== '1') {
    for (const label of DEFAULT_KIT_ITEMS) {
      store.kit_items.push({ id: nextId(store, 'kit_items'), label, done: 0, created_at: nowLocal() });
    }
    store.settings.kit_seeded = '1';
    changed = true;
  }

  if (changed) save(store);

  // Pide al navegador que no borre estos datos por falta de espacio (si lo permite).
  const nav = (globalThis as { navigator?: { storage?: { persist?: () => Promise<boolean> } } }).navigator;
  nav?.storage?.persist?.().catch(() => undefined);

  return store;
}

/* ───────────────────────── Ajustes ───────────────────────── */

export async function getSetting(key: SettingKey): Promise<string> {
  const store = await getDb();
  return store.settings[key] ?? DEFAULT_SETTINGS[key];
}

export async function setSetting(key: SettingKey, value: string): Promise<void> {
  const store = await getDb();
  store.settings[key] = value;
  save(store);
}

export async function getSettings(): Promise<AppSettings> {
  const store = await getDb();
  return settingsFromMap(new Map(Object.entries(store.settings)));
}

export async function setPhrases(key: PhraseKey, phrases: string[]): Promise<void> {
  const clean = phrases.map((p) => p.trim()).filter(Boolean);
  await setSetting(key, JSON.stringify(clean));
}

/* ───────────────────────── Check-ins ───────────────────────── */

export async function addCheckin(intensity: number, emotion: string, trigger: string | null): Promise<void> {
  const store = await getDb();
  store.checkins.push({
    id: nextId(store, 'checkins'),
    intensity: Math.min(10, Math.max(1, Math.round(intensity))),
    emotion,
    trigger_text: trigger && trigger.trim().length > 0 ? trigger.trim() : null,
    created_at: nowLocal(),
  });
  save(store);
}

export async function getRecentCheckins(limit = 20): Promise<CheckinRow[]> {
  const store = await getDb();
  return [...store.checkins].reverse().slice(0, limit);
}

/* ───────────────────────── Pausas ───────────────────────── */

export async function logPause(tool: PauseTool, durationSec: number, outcome: PauseOutcome): Promise<number> {
  const store = await getDb();
  store.pause_logs.push({
    id: nextId(store, 'pause_logs'),
    tool,
    duration_sec: Math.max(0, Math.round(durationSec)),
    outcome,
    created_at: nowLocal(),
  });
  const current = Number.parseInt(store.settings.pauses_count ?? '0', 10);
  const next = (Number.isFinite(current) && current > 0 ? current : 0) + 1;
  store.settings.pauses_count = String(next);
  save(store);
  return next;
}

export async function getPausesCount(): Promise<number> {
  const value = Number.parseInt(await getSetting('pauses_count'), 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export async function getRecentPauses(limit = 20): Promise<PauseLogRow[]> {
  const store = await getDb();
  return [...store.pause_logs].reverse().slice(0, limit);
}

/* ───────────────────────── Kit de calma ───────────────────────── */

export async function getKitItems(): Promise<KitItemRow[]> {
  const store = await getDb();
  return store.kit_items.map((i) => ({ ...i }));
}

export async function addKitItem(label: string): Promise<void> {
  const clean = label.trim();
  if (!clean) return;
  const store = await getDb();
  store.kit_items.push({ id: nextId(store, 'kit_items'), label: clean, done: 0, created_at: nowLocal() });
  save(store);
}

export async function setKitItemDone(id: number, done: boolean): Promise<void> {
  const store = await getDb();
  store.kit_items = store.kit_items.map((i) => (i.id === id ? { ...i, done: done ? 1 : 0 } : i));
  save(store);
}

export async function uncheckAllKitItems(): Promise<void> {
  const store = await getDb();
  store.kit_items = store.kit_items.map((i) => ({ ...i, done: 0 }));
  save(store);
}

export async function deleteKitItem(id: number): Promise<void> {
  const store = await getDb();
  store.kit_items = store.kit_items.filter((i) => i.id !== id);
  save(store);
}

/* ───────────────────────── Diario ───────────────────────── */

export async function getNotes(): Promise<NoteRow[]> {
  const store = await getDb();
  return [...store.notes].reverse();
}

export async function addNote(body: string): Promise<void> {
  const clean = body.trim();
  if (!clean) return;
  const store = await getDb();
  store.notes.push({ id: nextId(store, 'notes'), body: clean, created_at: nowLocal() });
  save(store);
}

export async function deleteNote(id: number): Promise<void> {
  const store = await getDb();
  store.notes = store.notes.filter((n) => n.id !== id);
  save(store);
}

export async function deleteAllNotes(): Promise<void> {
  const store = await getDb();
  store.notes = [];
  save(store);
}
