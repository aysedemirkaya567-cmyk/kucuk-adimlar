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

/* ---- Web Audio ile kesintisiz çalma ----
 * Parçalar önceden çözülür, baştaki/sondaki sessizlik kırpılır ve art arda zamanlanır.
 * Böylece "Mavi" + "kareyi bul." araya boşluk girmeden tek cümle gibi çalar. */
let actx: AudioContext | null = null;
let active: AudioBufferSourceNode[] = [];
type Clip = { buf: AudioBuffer; off: number; dur: number };
const clipCache = new Map<string, Promise<Clip | null>>();

/** Ortak ses motoru (ses efektleri de bunu kullanır). */
export function ctx() {
  try {
    if (!actx) {
      // iPhone: sessiz anahtarı açıkken de çalsın (medya oynatımı gibi davran)
      try { (navigator as unknown as { audioSession?: { type: string } }).audioSession!.type = 'playback'; } catch { /* desteklenmiyor */ }
      actx = new AudioContext();
    }
    if (actx.state !== 'running') void actx.resume().catch(() => { /* */ });
    return actx;
  } catch { return null; }
}

/* Telefonlar sesi ancak bir dokunuşla açar: ilk dokunuşta ses motorunu uyandır. */
if (typeof window !== 'undefined') {
  const unlock = () => {
    const c = ctx();
    if (!c) return;
    try {
      const b = c.createBuffer(1, 1, 22050);
      const s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0);
    } catch { /* */ }
    if (c.state === 'running') {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchend', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

/** Sesin gerçekten başladığı ve bittiği yeri bulur (10 ms'lik pencerelerle). */
function trimRange(buf: AudioBuffer): { off: number; dur: number } {
  const d = buf.getChannelData(0);
  const win = Math.max(1, Math.round(buf.sampleRate * 0.01));
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  const th = Math.max(0.01, peak * 0.06);
  const loud = (w: number) => {
    let m = 0;
    for (let i = w * win, e = Math.min(d.length, i + win); i < e; i++) m = Math.max(m, Math.abs(d[i]));
    return m >= th;
  };
  const n = Math.ceil(d.length / win);
  let a = 0, b = n - 1;
  while (a < n && !loud(a)) a++;
  while (b > a && !loud(b)) b--;
  if (a >= n) return { off: 0, dur: buf.duration };
  const off = Math.max(0, (a * win) / buf.sampleRate - 0.02);
  const endT = Math.min(buf.duration, ((b + 1) * win) / buf.sampleRate + 0.07);
  return { off, dur: endT - off };
}

function loadClip(src: string): Promise<Clip | null> {
  let p = clipCache.get(src);
  if (!p) {
    p = (async () => {
      const c = ctx();
      if (!c) return null;
      const data = await (await fetch(src)).arrayBuffer();
      const buf = await c.decodeAudioData(data);
      return { buf, ...trimRange(buf) };
    })().catch(() => null);
    clipCache.set(src, p);
  }
  return p;
}

/** Çocuk Modu açılınca tüm sesleri önceden hazırlar; ilk çalmada gecikme olmaz. */
export function preloadVoices() {
  for (const l of VOICE_LINES) {
    const s = srcOf(l.id);
    if (s) void loadClip(s);
  }
}

export function stopVoice() {
  seq++;
  try { current?.pause(); } catch { /* */ }
  current = null;
  for (const n of active) { try { n.stop(); } catch { /* */ } }
  active = [];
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
  const fallbackChain = () => {
    let i = 0;
    const next = () => {
      if (my !== seq || i >= srcs.length) return;
      const a = new Audio(srcs[i++]!);
      current = a;
      a.onended = next;
      void a.play().catch(() => { /* oynatılamadı */ });
    };
    next();
  };
  const run = async () => {
    if (my !== seq) return;
    if (!srcs.every(Boolean)) {
      if (ttsFallback) tts(opts.text ?? list.map(lineText).join(' '));
      return;
    }
    const c = ctx();
    const clips = c ? await Promise.all(srcs.map((s) => loadClip(s!))) : [];
    if (my !== seq) return;
    // Ses motoru çalışmıyorsa (telefon henüz izin vermediyse) klasik yöntemle çal
    if (!c || c.state !== 'running' || clips.some((x) => !x)) { fallbackChain(); return; }
    let t = c.currentTime + 0.03;
    clips.forEach((clip, i) => {
      const { buf, off, dur } = clip!;
      const src = c.createBufferSource();
      const g = c.createGain();
      src.buffer = buf;
      // kısa yumuşak giriş/çıkış: kırpılan yerde "tık" sesi olmasın
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.008);
      g.gain.setValueAtTime(1, t + dur - 0.02);
      g.gain.linearRampToValueAtTime(0, t + dur);
      src.connect(g).connect(c.destination);
      src.start(t, off, dur);
      active.push(src);
      // Renk + şekil tek cümledir: araya boşluk koyma. Ayrı cümleler arasında kısa, doğal bir nefes payı.
      const joined = list[i].startsWith('renk-');
      t += dur + (joined ? -0.02 : 0.25);
    });
  };
  if (opts.delay) setTimeout(() => void run(), opts.delay);
  else void run();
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
