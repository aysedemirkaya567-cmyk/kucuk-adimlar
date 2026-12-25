import { useEffect, useState } from 'react';
import { VOICE_LINES, lineText } from './data/voice';
import { BUNDLED_VOICES } from './data/voiceManifest';

/*
 * Yetişkinin sesiyle konuşan oynatıcı.
 * Öncelik: bu tarayıcıda kaydedilen ses → siteyle gelen ses dosyası → (isteğe bağlı) bilgisayar sesi → sessiz.
 * Bilgisayar sesi varsayılan olarak kapalıdır.
 */

const DB = 'kucuk-adimlar-ses';
const STORE = 'clips';
const local = new Map<string, string>(); // id → object URL
const bundled = new Set(BUNDLED_VOICES);
let ttsFallback = false;
let listeners: (() => void)[] = [];
let current: HTMLAudioElement | null = null;
let seq = 0;

const notify = () => listeners.forEach((l) => l());
export const setTtsFallback = (on: boolean) => { ttsFallback = on; };

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

let loaded: Promise<void> | null = null;
/** Bu tarayıcıdaki kayıtları bir kez yükler. */
export function loadLocalVoices() {
  loaded ??= (async () => {
    try {
      const keys = (await tx('readonly', (s) => s.getAllKeys())) as string[];
      for (const k of keys) {
        const blob = (await tx('readonly', (s) => s.get(k))) as Blob | undefined;
        if (blob) local.set(k, URL.createObjectURL(blob));
      }
    } catch { /* IndexedDB yok: yalnızca siteyle gelen sesler */ }
    notify();
  })();
  return loaded;
}

export async function saveLocalVoice(id: string, blob: Blob) {
  await tx('readwrite', (s) => s.put(blob, id));
  const old = local.get(id);
  if (old) URL.revokeObjectURL(old);
  local.set(id, URL.createObjectURL(blob));
  notify();
}

export async function deleteLocalVoice(id: string) {
  try { await tx('readwrite', (s) => s.delete(id)); } catch { /* */ }
  const old = local.get(id);
  if (old) URL.revokeObjectURL(old);
  local.delete(id);
  notify();
}

export type VoiceSource = 'yerel' | 'site' | null;
export const voiceSource = (id: string): VoiceSource => (local.has(id) ? 'yerel' : bundled.has(id) ? 'site' : null);
const srcOf = (id: string) => local.get(id) ?? (bundled.has(id) ? `./ses/${id}.mp3` : null);
export const hasVoice = (id: string) => srcOf(id) !== null;
export const voiceCount = () => VOICE_LINES.filter((l) => hasVoice(l.id)).length;

/** Kayıtlar değişince bileşeni yeniden çizer. */
export function useVoices() {
  const [, setN] = useState(0);
  useEffect(() => {
    const l = () => setN((n) => n + 1);
    listeners.push(l);
    void loadLocalVoices();
    return () => { listeners = listeners.filter((x) => x !== l); };
  }, []);
}

export function stopVoice() {
  seq++;
  try { current?.pause(); } catch { /* */ }
  current = null;
  try { window.speechSynthesis?.cancel(); } catch { /* */ }
}

function tts(text: string) {
  try {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR';
    u.rate = 0.9;
    u.pitch = 1.1;
    window.speechSynthesis.speak(u);
  } catch { /* */ }
}

/** Bir ya da birkaç cümleyi art arda söyler. Ses yoksa (ve bilgisayar sesi kapalıysa) sessiz kalır. */
export function say(ids: string | string[], opts: { delay?: number; text?: string } = {}) {
  const list = Array.isArray(ids) ? ids : [ids];
  stopVoice();
  const my = seq;
  const srcs = list.map(srcOf);
  const run = () => {
    if (my !== seq) return;
    if (srcs.every(Boolean)) {
      let i = 0;
      const next = () => {
        if (my !== seq || i >= srcs.length) return;
        const a = new Audio(srcs[i++]!);
        current = a;
        a.onended = next;
        void a.play().catch(() => { /* oynatılamadı */ });
      };
      next();
    } else if (ttsFallback) {
      tts(opts.text ?? list.map(lineText).join(' '));
    }
  };
  if (opts.delay) setTimeout(run, opts.delay);
  else run();
}

/** Bir ses dosyasını doğrudan çalar (yönetim sayfasında önizleme için). */
export function playId(id: string) {
  const s = srcOf(id);
  if (!s) return;
  stopVoice();
  const a = new Audio(s);
  current = a;
  void a.play().catch(() => { /* */ });
}

export const canSay = (ids: string | string[]) => (Array.isArray(ids) ? ids : [ids]).every(hasVoice) || ttsFallback;
