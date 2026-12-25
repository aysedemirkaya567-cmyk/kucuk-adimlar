import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { Notice } from '../components/ui';
import { VOICE_GROUPS, VOICE_LINES } from '../data/voice';
import { deleteLocalVoice, playId, saveLocalVoice, setTtsFallback, stopVoice, useVoices, voiceCount, voiceSource } from '../voicePlayer';

const MAX_REC = 6; // saniye
const MAX_FILE_SEC = 8;
const MAX_FILE_KB = 1024;

const durationOf = (blob: Blob) =>
  new Promise<number>((res) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => { res(a.duration); URL.revokeObjectURL(url); };
    a.onerror = () => { res(NaN); URL.revokeObjectURL(url); };
    a.src = url;
  });

export const scriptText = () =>
  VOICE_GROUPS.map((g) => {
    const lines = VOICE_LINES.filter((l) => l.group === g.id).map((l) => `${VOICE_LINES.indexOf(l) + 1}. ${l.text}`);
    return `${g.title}\n${lines.join('\n')}`;
  }).join('\n\n');

/** Sitenin çocuğa söylediği her cümleyi yetişkinin kendi sesiyle kaydettiği sayfa. */
export function VoicePage() {
  const { state, actions } = useStore();
  useVoices();
  const total = VOICE_LINES.length;
  const done = voiceCount();
  const tts = state.settings.ttsFallback ?? false;

  const [recId, setRecId] = useState<string | null>(null);
  const [left, setLeft] = useState(MAX_REC);
  const [err, setErr] = useState<{ id: string; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number>();
  const fileFor = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTtsFallback(tts); }, [tts]);
  const cleanup = () => {
    window.clearInterval(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => () => { cleanup(); if (rec.current?.state === 'recording') rec.current.stop(); stopVoice(); }, []);

  const start = async (id: string) => {
    setErr(null);
    stopVoice();
    if (typeof window.MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErr({ id, text: 'Bu tarayıcı ses kaydını desteklemiyor. “Dosya seç” ile telefonunuzda kaydettiğiniz sesi ekleyebilirsiniz.' });
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m));
      const mr = new MediaRecorder(s, { mimeType: mime, audioBitsPerSecond: 48000 });
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        cleanup();
        setRecId(null);
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        if (blob.size < 800) { setErr({ id, text: 'Ses alınamadı, bir daha deneyin.' }); return; }
        try { await saveLocalVoice(id, blob); playId(id); } catch { setErr({ id, text: 'Kayıt saklanamadı (tarayıcı depolaması kapalı olabilir).' }); }
      };
      rec.current = mr;
      mr.start();
      setRecId(id);
      const t0 = Date.now();
      setLeft(MAX_REC);
      timer.current = window.setInterval(() => {
        const l = MAX_REC - (Date.now() - t0) / 1000;
        setLeft(Math.max(0, l));
        if (l <= 0 && mr.state === 'recording') mr.stop();
      }, 100);
    } catch {
      cleanup();
      setErr({ id, text: 'Mikrofona erişilemedi. Tarayıcının mikrofon iznini kontrol edin ya da “Dosya seç” ile bir ses dosyası ekleyin.' });
    }
  };
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop(); };

  const chooseFile = (id: string) => { fileFor.current = id; setErr(null); fileRef.current?.click(); };
  const onFile = async (f: File | undefined) => {
    const id = fileFor.current;
    if (!f || !id) return;
    if (!f.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|webm|aac)$/i.test(f.name)) { setErr({ id, text: 'Lütfen bir ses dosyası seçin.' }); return; }
    if (f.size > MAX_FILE_KB * 1024) { setErr({ id, text: 'Dosya çok büyük (en fazla 1 MB). Kısa bir kayıt seçin.' }); return; }
    const d = await durationOf(f);
    if (Number.isFinite(d) && d > MAX_FILE_SEC + 0.3) { setErr({ id, text: `Kayıt ${Math.round(d)} saniye; bir cümle için en fazla ${MAX_FILE_SEC} saniye olmalı.` }); return; }
    try { await saveLocalVoice(id, f); playId(id); } catch { setErr({ id, text: 'Kayıt saklanamadı (tarayıcı depolaması kapalı olabilir).' }); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(scriptText()); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* izin yok */ }
  };

  return (
    <div className="container stack" style={{ maxWidth: 900 }}>
      <h1 style={{ marginBottom: 0 }}>🎙️ Sesim</h1>
      <p className="muted" style={{ margin: 0, maxWidth: 760 }}>
        Çocuk Modu’ndaki yönergeler ve övgüler sizin sesinizle çalınır; bilgisayar sesi kullanılmaz. Çocuklar tanıdık bir sesi daha kolay dinler.
        Her cümleyi aşağıdan tek tek kaydedebilir ya da telefonunuzda kaydettiğiniz bir dosyayı seçebilirsiniz.
      </p>

      <div className="card stack">
        <div className="row between">
          <strong>{done === total ? '🎉 Tüm cümlelerin sesi hazır!' : `${done} / ${total} cümlenin sesi hazır`}</strong>
          <button className="btn secondary small" onClick={copy}>{copied ? '✓ Kopyalandı' : '📋 Kayıt metnini kopyala'}</button>
        </div>
        <div className="progress" aria-hidden><div style={{ width: `${(done / total) * 100}%` }} /></div>
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Sessiz bir odada, telefonu ağzınızdan bir karış uzakta tutun.</li>
          <li>Sıcak, sakin ve yavaş konuşun; çocukla yüz yüze konuşur gibi.</li>
          <li>Cümleyi söyledikten sonra bir saniye bekleyip kaydı durdurun. Kayıt {MAX_REC} saniyede kendiliğinden durur.</li>
        </ul>
        <label className="check">
          <input type="checkbox" checked={tts} onChange={(e) => actions.setSettings({ ttsFallback: e.target.checked })} />
          <span>Sesi kaydedilmemiş cümleleri bilgisayar sesiyle oku <span className="small muted">(varsayılan kapalı: kayıt yoksa cümle yalnızca yazı olarak görünür)</span></span>
        </label>
      </div>

      <input ref={fileRef} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.aac" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />

      {VOICE_GROUPS.map((g) => (
        <section key={g.id} className="card stack" aria-labelledby={`vg-${g.id}`}>
          <h2 id={`vg-${g.id}`} style={{ margin: 0, fontSize: '1.15rem' }}><span aria-hidden>{g.icon}</span> {g.title}</h2>
          <ol className="voice-lines">
            {VOICE_LINES.filter((l) => l.group === g.id).map((l) => {
              const src = voiceSource(l.id);
              const n = VOICE_LINES.indexOf(l) + 1;
              const isRec = recId === l.id;
              return (
                <li key={l.id} className={src ? 'has' : ''}>
                  <span className="vl-num" aria-hidden>{n}</span>
                  <div className="vl-text">
                    <strong>{l.text}</strong>
                    {l.note && <span className="small muted">{l.note}</span>}
                    <span className="small vl-status">{src === 'yerel' ? '✓ Bu tarayıcıda kayıtlı' : src === 'site' ? '✓ Siteyle birlikte geliyor' : '— Henüz ses yok'}</span>
                    {err?.id === l.id && <span className="small" role="alert" style={{ color: 'var(--warn-700)' }}>{err.text}</span>}
                  </div>
                  <div className="vl-actions">
                    {isRec ? (
                      <>
                        <button className="btn small" onClick={stop}>⏹ Durdur</button>
                        <span className="small" aria-live="polite" style={{ minWidth: 40 }}>{Math.ceil(left)} sn</span>
                      </>
                    ) : (
                      <>
                        <button className="btn ghost small" disabled={!src} onClick={() => playId(l.id)} aria-label={`${n}. cümleyi dinle`}>▶</button>
                        <button className="btn small" disabled={!!recId} onClick={() => start(l.id)} aria-label={`${n}. cümleyi kaydet`}>🔴 {src ? 'Yeniden' : 'Kaydet'}</button>
                        <button className="btn secondary small" disabled={!!recId} onClick={() => chooseFile(l.id)} aria-label={`${n}. cümle için dosya seç`}>📁 Dosya</button>
                        {src === 'yerel' && <button className="btn ghost small" onClick={() => deleteLocalVoice(l.id)} aria-label={`${n}. cümlenin kaydını sil`}>🗑</button>}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <Notice kind="calm" title="Gizlilik">
        <p>Bu sayfada yaptığınız kayıtlar yalnızca bu tarayıcıda saklanır, hiçbir yere gönderilmez; başka cihazlarda çalmaz. 🗑 ile istediğiniz zaman silebilirsiniz. Siteyle birlikte gelen sesler ise siteyi açan herkese çalınır.</p>
      </Notice>
      <div className="row"><a className="btn" href="#/cocuk">🧸 Çocuk Modu’na dön</a></div>
    </div>
  );
}
