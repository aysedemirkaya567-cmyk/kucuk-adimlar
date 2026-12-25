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

/* ---- Çalma ----
 * Tek, ortak bir <audio> oynatıcısı kullanılır. iPhone Safari'de en güvenilir yol budur:
 * ilk dokunuşta bir kez "açılır", sonra yönergeleri kendiliğinden çalabilir ve sessiz anahtarından etkilenmez.
 * Birden çok parça (ör. "Mavi" + "kareyi bul.") önceden tek bir ses dosyasında boşluksuz birleştirilir. */
let player: HTMLAudioElement | null = null;
let unlocked = false;
const getPlayer = () => {
  if (!player) { player = new Audio(); player.preload = 'auto'; }
  return player;
};

/** Ses efektleri için ortak ses motoru. Kod çözme için de kullanılır. */
let actx: AudioContext | null = null;
export function ctx() {
  try {
    actx ??= new AudioContext();
    if (actx.state !== 'running') void actx.resume().catch(() => { /* */ });
    return actx;
  } catch { return null; }
}

function wavUrl(samples: Float32Array, rate: number) {
  const n = samples.length;
  const b = new ArrayBuffer(44 + n * 2);
  const v = new DataView(b);
  const w = (o: number, str: string) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}

/* Telefonlar sesi ancak bir dokunuşla açar: ilk dokunuşta oynatıcıyı sessizce bir kez çalıştır. */
if (typeof window !== 'undefined') {
  const events = ['touchend', 'click', 'keydown'] as const;
  const unlock = () => {
    ctx();
    if (unlocked) return;
    const p = getPlayer();
    if (!p.src || p.paused) {
      p.src = wavUrl(new Float32Array(2205), 22050);
      void p.play().then(() => {
        unlocked = true;
        events.forEach((e) => window.removeEventListener(e, unlock, true));
      }).catch(() => { /* bir sonraki dokunuşta yeniden dene */ });
    } else unlocked = true;
  };
  events.forEach((e) => window.addEventListener(e, unlock, true));
}

type Clip = { buf: AudioBuffer; off: number; dur: number };
const clipCache = new Map<string, Promise<Clip | null>>();
const joinCache = new Map<string, string>();

/** Sesin gerçekten başladığı ve bittiği yeri bulur (10 ms'lik pencerelerle). */
function trimRange(buf: AudioBuffer): { off: number; dur: number } {
  const d = buf.getChannelData(0);
  const win = Math.max(1, Math.round(buf.sampleRate * 0.01));
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  const th = Math.max(0.01, peak * 0.06);
  const loud = (wi: number) => {
    let m = 0;
    for (let i = wi * win, e = Math.min(d.length, i + win); i < e; i++) m = Math.max(m, Math.abs(d[i]));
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
      const buf = await new Promise<AudioBuffer>((res, rej) => { void c.decodeAudioData(data, res, rej)?.catch?.(rej); });
      return { buf, ...trimRange(buf) };
    })().catch(() => null);
    clipCache.set(src, p);
  }
  return p;
}

/** Parçaları tek ses dosyasında birleştirir: renk + şekil boşluksuz, ayrı cümleler arasında kısa nefes payı. */
function joinClips(ids: string[], clips: Clip[]) {
  const rate = clips[0].buf.sampleRate;
  const parts: Float32Array[] = [];
  clips.forEach((c, i) => {
    const d = c.buf.getChannelData(0);
    const r = c.buf.sampleRate;
    const from = Math.floor(c.off * r), len = Math.floor(c.dur * r);
    const seg = new Float32Array(Math.round((len * rate) / r));
    for (let j = 0; j < seg.length; j++) seg[j] = d[Math.min(d.length - 1, from + Math.floor((j * r) / rate))] ?? 0;
    const fi = Math.round(rate * 0.008), fo = Math.round(rate * 0.015);
    for (let j = 0; j < fi && j < seg.length; j++) seg[j] *= j / fi;
    for (let j = 0; j < fo && j < seg.length; j++) seg[seg.length - 1 - j] *= j / fo;
    parts.push(seg);
    if (i < clips.length - 1 && !ids[i].startsWith('renk-')) parts.push(new Float32Array(Math.round(rate * 0.25)));
  });
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { all.set(p, o); o += p.length; }
  return wavUrl(all, rate);
}

/** Çocuk Modu açılınca birleştirmede kullanılan sesleri önceden hazırlar. */
export function preloadVoices() {
  for (const l of VOICE_LINES) {
    if (!l.id.startsWith('renk-') && !l.id.startsWith('sekil-') && !l.id.startsWith('ovgu-') && l.id !== 'labirent-bitti' && l.id !== 'boya-bitti') continue;
    const s = srcOf(l.id);
    if (s) void loadClip(s);
  }
}

function playSrc(src: string, my: number, onEnd?: () => void) {
  if (my !== seq) return;
  const p = getPlayer();
  p.onended = onEnd ?? null;
  p.src = src;
  current = p;
  void p.play().catch(() => { /* oynatılamadı */ });
}

export function stopVoice() {
  seq++;
  try { current?.pause(); } catch { /* */ }
  if (current) current.onended = null;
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
  const chain = (i: number) => { if (i < srcs.length) playSrc(srcs[i]!, my, () => chain(i + 1)); };
  const run = async () => {
    if (my !== seq) return;
    if (!srcs.every(Boolean)) {
      if (ttsFallback) tts(opts.text ?? list.map(lineText).join(' '));
      return;
    }
    if (srcs.length === 1) { playSrc(srcs[0]!, my); return; }
    const key = srcs.join('|');
    let url = joinCache.get(key);
    if (!url) {
      const clips = await Promise.all(srcs.map((x) => loadClip(x!)));
      if (my !== seq) return;
      if (clips.some((x) => !x)) { chain(0); return; }
      url = joinClips(list, clips as Clip[]);
      joinCache.set(key, url);
    }
    playSrc(url, my);
  };
  if (opts.delay) setTimeout(() => void run(), opts.delay);
  else void run();
}

/** Bir ses dosyasını doğrudan çalar (yönetim sayfasında önizleme için). */
export function playId(id: string) {
  const s = srcOf(id);
  if (!s) return;
  stopVoice();
  playSrc(s, seq);
}

export const canSay = (ids: string | string[]) => (Array.isArray(ids) ? ids : [ids]).every(hasVoice) || ttsFallback;
