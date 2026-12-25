import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { uid } from '../data/mock';
import type { PraiseClip } from '../types';

const MAX_CLIPS = 5;
const MAX_SEC = 4;
const MAX_FILE_SEC = 6;
const MAX_FILE_KB = 500;
const SUGGESTIONS = ['Aferin!', 'Harikasın!', 'Çok güzel buldun!', 'Bravo, başardın!', 'Seninle gurur duyuyorum!'];

const toDataUrl = (blob: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

const durationOf = (src: string) =>
  new Promise<number>((res) => {
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => res(a.duration);
    a.onerror = () => res(NaN);
    a.src = src;
  });

let player: HTMLAudioElement | null = null;
function play(src: string) {
  try {
    player?.pause();
    player = new Audio(src);
    void player.play().catch(() => { /* oynatılamadı */ });
  } catch { /* */ }
}

/** Yetişkin, doğru cevapta çalınacak kısa övgüleri kendi sesiyle kaydeder ya da ses dosyası seçer. */
export function PraiseRecorder() {
  const { state, actions } = useStore();
  const clips = state.settings.praiseClips ?? [];
  const on = state.settings.customPraise ?? false;
  const full = clips.length >= MAX_CLIPS;

  const [label, setLabel] = useState(SUGGESTIONS[0]);
  const [recording, setRecording] = useState(false);
  const [left, setLeft] = useState(MAX_SEC);
  const [draft, setDraft] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number>();
  const fileRef = useRef<HTMLInputElement>(null);

  const cleanup = () => {
    window.clearInterval(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => () => { cleanup(); if (rec.current?.state === 'recording') rec.current.stop(); }, []);

  const save = (data: string) => {
    if (full) return;
    const clip: PraiseClip = { id: uid(), label: label.trim() || 'Övgü', data, createdAt: new Date().toISOString() };
    actions.setSettings({ praiseClips: [...clips, clip], customPraise: true });
    setDraft(null);
    const next = SUGGESTIONS.find((s) => s !== label && !clips.some((c) => c.label === s));
    if (next) setLabel(next);
  };

  const start = async () => {
    setErr('');
    setDraft(null);
    if (typeof window.MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErr('Bu tarayıcı ses kaydını desteklemiyor. Bunun yerine telefonunuzda kaydettiğiniz bir ses dosyasını seçebilirsiniz.');
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m));
      const mr = new MediaRecorder(s, { mimeType: mime, audioBitsPerSecond: 32000 });
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        cleanup();
        setRecording(false);
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        if (blob.size < 500) { setErr('Ses alınamadı, bir daha deneyin.'); return; }
        const url = await toDataUrl(blob);
        setDraft(url);
        play(url);
      };
      rec.current = mr;
      mr.start();
      setRecording(true);
      const t0 = Date.now();
      setLeft(MAX_SEC);
      timer.current = window.setInterval(() => {
        const l = MAX_SEC - (Date.now() - t0) / 1000;
        setLeft(Math.max(0, l));
        if (l <= 0 && mr.state === 'recording') mr.stop();
      }, 100);
    } catch {
      cleanup();
      setErr('Mikrofona erişilemedi. Tarayıcının mikrofon iznini kontrol edin ya da bir ses dosyası seçin.');
    }
  };
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop(); };

  const pickFile = async (f: File | undefined) => {
    setErr('');
    if (!f) return;
    if (!f.type.startsWith('audio/')) { setErr('Lütfen bir ses dosyası seçin.'); return; }
    if (f.size > MAX_FILE_KB * 1024) { setErr(`Dosya çok büyük (en fazla ${MAX_FILE_KB} KB). Kısa bir kayıt seçin.`); return; }
    const url = await toDataUrl(f);
    const d = await durationOf(url);
    if (Number.isFinite(d) && d > MAX_FILE_SEC + 0.3) { setErr(`Kayıt ${Math.round(d)} saniye. Övgü en fazla ${MAX_FILE_SEC} saniye olmalı.`); return; }
    setDraft(url);
    play(url);
  };

  const remove = (id: string) => {
    const next = clips.filter((c) => c.id !== id);
    actions.setSettings({ praiseClips: next, customPraise: next.length ? on : false });
  };

  return (
    <details className="praise-rec">
      <summary>
        <span>🎙️ Kendi sesinizle övgü</span>
        <span className="small muted">{clips.length ? `${clips.length} kayıt · ${on ? 'açık' : 'kapalı'}` : 'henüz kayıt yok'}</span>
      </summary>
      <div className="stack" style={{ marginTop: 12 }}>
        <p className="small muted" style={{ margin: 0 }}>
          Doğru cevapta çan sesinin ardından çocuk sizin sesinizi duyar. Kısa ve davranışı öven cümleler seçin (en fazla {MAX_SEC} saniye).
          Birden fazla kayıt varsa karışık sırayla çalınır.
        </p>

        {clips.length > 0 && (
          <>
            <label className="check">
              <input type="checkbox" checked={on} onChange={(e) => actions.setSettings({ customPraise: e.target.checked })} />
              Doğru cevapta kendi sesimi çal
            </label>
            <ul className="clip-list" aria-label="Kayıtlı övgüler">
              {clips.map((c) => (
                <li key={c.id}>
                  <button className="btn ghost small" onClick={() => play(c.data)} aria-label={`${c.label} kaydını dinle`}>▶</button>
                  <span style={{ flex: 1, fontWeight: 600 }}>{c.label}</span>
                  <button className="btn ghost small" onClick={() => remove(c.id)} aria-label={`${c.label} kaydını sil`}>🗑</button>
                </li>
              ))}
            </ul>
          </>
        )}

        {full ? (
          <p className="small muted" style={{ margin: 0 }}>En fazla {MAX_CLIPS} kayıt eklenebilir. Yeni kayıt için birini silin.</p>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="praise-label">Ne söyleyeceksiniz?</label>
              <input id="praise-label" type="text" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />
              <div className="row" style={{ gap: 6 }}>
                {SUGGESTIONS.map((s) => <button key={s} className="chip" aria-pressed={label === s} onClick={() => setLabel(s)}>{s}</button>)}
              </div>
            </div>
            {recording ? (
              <div className="row">
                <button className="btn" onClick={stop}>⏹ Durdur</button>
                <div className="progress" style={{ flex: 1 }} aria-label="Kayıt süresi"><div style={{ width: `${(1 - left / MAX_SEC) * 100}%` }} /></div>
                <span className="small" aria-live="polite">{Math.ceil(left)} sn</span>
              </div>
            ) : draft ? (
              <div className="row">
                <button className="btn secondary" onClick={() => play(draft)}>▶ Dinle</button>
                <button className="btn" onClick={() => save(draft)}>✓ Kaydet</button>
                <button className="btn ghost" onClick={() => setDraft(null)}>↺ Vazgeç</button>
              </div>
            ) : (
              <div className="row">
                <button className="btn" onClick={start}>🔴 Sesimi kaydet</button>
                <button className="btn secondary" onClick={() => fileRef.current?.click()}>📁 Ses dosyası seç</button>
                <input ref={fileRef} type="file" accept="audio/*" hidden onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = ''; }} />
              </div>
            )}
          </div>
        )}
        {err && <p className="small" role="alert" style={{ margin: 0, color: 'var(--warn-700, #8a5a12)' }}>{err}</p>}
        <p className="small muted" style={{ margin: 0 }}>🔒 Ses kayıtları yalnızca bu tarayıcıda saklanır, hiçbir yere gönderilmez. İstediğiniz zaman 🗑 ile silebilirsiniz.</p>
      </div>
    </details>
  );
}
