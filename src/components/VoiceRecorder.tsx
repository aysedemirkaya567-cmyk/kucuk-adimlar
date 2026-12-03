import { useEffect, useRef, useState } from 'react';
import type { AudioNote } from '../types';
import { useStore } from '../store';

const MAX_SEC = 60;
const SIM_TRANSCRIPTS = [
  'Serbest oyun sırasında yaklaşık beş dakika blok oyununa katıldı, sonra masadan kalktı.',
  'Kahvaltıda sırasını bekledi, önceden hatırlatma yaptım.',
  'Bahçeden içeri geçişte zorlandı, geri sayımla birlikte sıraya girdi.',
];

// Tarayıcı Konuşma Tanıma API'si (Chrome/Edge: webkitSpeechRecognition)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecognition = any;
const getRecognitionCtor = (): AnyRecognition =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(b);
  });

export const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Kaydedilmiş sesli notu oynatır; simülasyonda transkripti Türkçe sentezle seslendirir. */
export function AudioPlayer({ audio }: { audio: AudioNote }) {
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const timer = useRef<number>();
  const el = useRef<HTMLAudioElement>(null);

  useEffect(() => () => { window.clearInterval(timer.current); window.speechSynthesis?.cancel(); }, []);

  const playSim = () => {
    if (playing) {
      window.speechSynthesis?.cancel();
      window.clearInterval(timer.current);
      setPlaying(false);
      return;
    }
    setPlaying(true);
    setPos(0);
    if ('speechSynthesis' in window && audio.transcript) {
      const u = new SpeechSynthesisUtterance(audio.transcript);
      u.lang = 'tr-TR';
      u.rate = 0.95;
      u.onend = () => { setPlaying(false); setPos(audio.durationSec); window.clearInterval(timer.current); };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }
    const start = Date.now();
    timer.current = window.setInterval(() => {
      const p = (Date.now() - start) / 1000;
      setPos(Math.min(p, audio.durationSec));
      if (p >= audio.durationSec + 0.5 && !window.speechSynthesis?.speaking) {
        setPlaying(false);
        window.clearInterval(timer.current);
      }
    }, 200);
  };

  if (audio.dataUrl) {
    return <audio ref={el} controls src={audio.dataUrl} style={{ width: '100%', height: 40 }} aria-label="Sesli notu oynat" />;
  }
  return (
    <div className="row" style={{ flexWrap: 'nowrap' }}>
      <button className="btn secondary small" onClick={playSim} aria-label={playing ? 'Durdur' : 'Sesli notu oynat (simülasyon)'}>
        {playing ? '⏸' : '▶'}
      </button>
      <div className="progress" style={{ flex: 1 }}><div style={{ width: `${(pos / Math.max(1, audio.durationSec)) * 100}%` }} /></div>
      <span className="small muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtSec(audio.durationSec)}</span>
      <span className="tag" title="Mikrofon kullanılamadığı için simüle edilmiş kayıt">simülasyon</span>
    </div>
  );
}

export function VoiceRecorder({ value, onChange }: { value?: AudioNote; onChange: (a?: AudioNote) => void }) {
  const { state } = useStore();
  const [phase, setPhase] = useState<'idle' | 'recording'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(24).fill(4));
  const [interim, setInterim] = useState('');
  const [simReason, setSimReason] = useState<string | null>(null);

  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const recog = useRef<AnyRecognition>(null);
  const finalText = useRef('');
  const tick = useRef<number>();
  const simTick = useRef<number>();
  const raf = useRef<number>();
  const ctx = useRef<AudioContext | null>(null);
  const simulated = useRef(false);
  const startedAt = useRef(0);

  const cleanup = () => {
    window.clearInterval(tick.current);
    window.clearInterval(simTick.current);
    if (raf.current) cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    try { recog.current?.stop(); } catch { /* */ }
  };
  useEffect(() => cleanup, []);

  const startRecognition = () => {
    const Ctor = getRecognitionCtor();
    if (!state.settings.autoTranscribe || !Ctor) return;
    try {
      const r = new Ctor();
      r.lang = 'tr-TR';
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e: AnyRecognition) => {
        let inter = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const txt = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText.current += (finalText.current ? ' ' : '') + txt.trim();
          else inter += txt;
        }
        setInterim(inter);
      };
      r.onerror = () => {};
      r.start();
      recog.current = r;
    } catch {
      recog.current = null;
    }
  };

  const start = async () => {
    finalText.current = '';
    setInterim('');
    setElapsed(0);
    chunks.current = [];
    simulated.current = false;
    setSimReason(null);

    const canRecord = typeof window.MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
    if (canRecord) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.current = s;
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m));
        const mr = new MediaRecorder(s, { mimeType: mime, audioBitsPerSecond: 32000 });
        mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        mr.start(250);
        rec.current = mr;
        // Basit ses seviyesi göstergesi
        try {
          const ac = new AudioContext();
          const an = ac.createAnalyser();
          an.fftSize = 64;
          ac.createMediaStreamSource(s).connect(an);
          ctx.current = ac;
          const data = new Uint8Array(an.frequencyBinCount);
          const loop = () => {
            an.getByteFrequencyData(data);
            setLevels(Array.from({ length: 24 }, (_, i) => 4 + (data[i % data.length] / 255) * 24));
            raf.current = requestAnimationFrame(loop);
          };
          loop();
        } catch { /* görselleştirme opsiyonel */ }
      } catch {
        simulated.current = true;
        setSimReason('Mikrofon izni verilmedi veya mikrofon bulunamadı; kayıt simüle ediliyor.');
      }
    } else {
      simulated.current = true;
      setSimReason('Bu tarayıcı ses kaydını desteklemiyor; kayıt simüle ediliyor.');
    }

    if (simulated.current) {
      simTick.current = window.setInterval(() => setLevels(Array.from({ length: 24 }, () => 4 + Math.random() * 20)), 140);
    }
    startRecognition();
    startedAt.current = Date.now();
    tick.current = window.setInterval(() => {
      const sec = (Date.now() - startedAt.current) / 1000;
      setElapsed(sec);
      if (sec >= MAX_SEC) stopRef.current();
    }, 200);
    setPhase('recording');
  };

  const stop = async () => {
    const dur = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    window.clearInterval(tick.current);
    window.clearInterval(simTick.current);
    const mr = rec.current;
    let dataUrl: string | undefined;
    if (mr && mr.state !== 'inactive') {
      await new Promise<void>((res) => {
        mr.onstop = () => res();
        mr.stop();
      });
      const blob = new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' });
      try { dataUrl = await blobToDataUrl(blob); } catch { /* */ }
    }
    // tanıma sonucunun gelmesi için kısa bekleme
    await new Promise((r) => setTimeout(r, 350));
    cleanup();
    rec.current = null;
    setLevels(Array(24).fill(4));
    setPhase('idle');
    let transcript = (finalText.current + (interim ? ' ' + interim : '')).trim();
    if (!transcript && simulated.current) transcript = SIM_TRANSCRIPTS[Math.floor(Math.random() * SIM_TRANSCRIPTS.length)];
    setInterim('');
    onChange({ dataUrl, durationSec: dur, transcript, simulated: !dataUrl });
  };

  const stopRef = useRef(stop);
  stopRef.current = stop;
  const hasRecognition = !!getRecognitionCtor();

  if (phase === 'recording') {
    return (
      <div className="audio-box stack" aria-live="polite">
        <div className="row between">
          <span className="row"><span className="rec-dot" aria-hidden /> <strong>Kaydediliyor</strong> <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtSec(elapsed)} / {fmtSec(MAX_SEC)}</span></span>
          <button className="btn small" onClick={stop}>■ Durdur</button>
        </div>
        <div className="wave" aria-hidden>{levels.map((h, i) => <i key={i} style={{ height: h }} />)}</div>
        {simReason && <p className="small" style={{ margin: 0 }}>{simReason}</p>}
        {(interim || finalText.current) && <p className="small muted" style={{ margin: 0 }}>“{finalText.current} {interim}”</p>}
      </div>
    );
  }

  if (value) {
    return (
      <div className="audio-box stack">
        <AudioPlayer audio={value} />
        <div className="field">
          <label htmlFor="transcript">Yazıya dökülmüş hâli (düzenleyebilirsiniz)</label>
          <textarea id="transcript" value={value.transcript} placeholder={hasRecognition ? 'Otomatik yazıya dökme sonuç vermedi; buraya yazabilirsiniz.' : 'Bu tarayıcı otomatik yazıya dökmeyi desteklemiyor; notu buraya yazabilirsiniz.'}
            onChange={(e) => onChange({ ...value, transcript: e.target.value })} style={{ minHeight: 70 }} />
        </div>
        <div className="row">
          <button className="btn secondary small" onClick={start}>🎙 Yeniden kaydet</button>
          <button className="btn ghost small" onClick={() => onChange(undefined)}>Sesli notu kaldır</button>
        </div>
      </div>
    );
  }

  return (
    <div className="row">
      <button className="btn secondary" onClick={start}>🎙 Sesli not kaydet</button>
      <span className="small muted">
        En fazla 1 dk. {state.settings.autoTranscribe && hasRecognition ? 'Otomatik yazıya dökülür.' : 'Yazıya dökmeyi elle yapabilirsiniz.'}
      </span>
    </div>
  );
}
