import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store';
import { Notice } from '../../components/ui';

const PRESETS = [1, 2, 5, 10];

/** Nazik tek ton (varsayılan kapalı — uyaran hassasiyeti) */
function softChime() {
  try {
    const ac = new AudioContext();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = 523;
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.4);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + 1.5);
    setTimeout(() => ac.close(), 1700);
  } catch { /* ses desteklenmiyor */ }
}

export function Transition() {
  const { state, actions } = useStore();
  const nowIdx = state.schedule.findIndex((i) => !i.done);
  const nextItem = state.schedule[nowIdx];
  const upcoming = state.schedule[state.schedule.findIndex((i) => !i.done) + 1];
  const [minutes, setMinutes] = useState(5);
  const [nextLabel, setNextLabel] = useState(upcoming ? `${upcoming.icon} ${upcoming.title}` : '🧹 Toplanma');
  const [left, setLeft] = useState(minutes * 60);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState(false);
  const [big, setBig] = useState(false);
  const [hideDigits, setHideDigits] = useState(false);
  const [advanced, setAdvanced] = useState('');
  const [message, setMessage] = useState('');
  const endAt = useRef(0);
  const warned = useRef<{ half?: boolean; one?: boolean }>({});

  useEffect(() => { if (!running) setLeft(minutes * 60); }, [minutes]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setLeft(l);
      const total = minutes * 60;
      if (!warned.current.half && total >= 120 && l <= total / 2) {
        warned.current.half = true;
        setMessage(`Yarısı geçti. Birazdan ${nextLabel.replace(/^\S+\s/, '').toLowerCase()} zamanı.`);
      }
      if (!warned.current.one && total > 60 && l <= 60) {
        warned.current.one = true;
        setMessage('1 dakika kaldı — oyunu bitirmeye hazırlanalım.');
        if (sound) softChime();
      }
      if (l === 0) {
        setRunning(false);
        setMessage(`Zaman geldi: ${nextLabel}`);
        if (sound) softChime();
      }
    }, 250);
    return () => clearInterval(t);
  }, [running, minutes, nextLabel, sound]);

  const start = () => {
    setAdvanced('');
    endAt.current = Date.now() + left * 1000;
    if (left === minutes * 60) {
      warned.current = {};
      setMessage(`${minutes} dakika sonra ${nextLabel.replace(/^\S+\s/, '').toLowerCase()} zamanı.`);
    }
    setRunning(true);
  };
  const reset = () => { setRunning(false); setLeft(minutes * 60); setMessage(''); setAdvanced(''); warned.current = {}; };

  // P4: Süre dolunca programda sıradaki etkinliğe geç
  const finished = !running && left === 0;
  const advanceSchedule = () => {
    if (nowIdx < 0) return;
    const items = state.schedule.map((it, i) => (i === nowIdx ? { ...it, done: true } : it));
    actions.setSchedule(items);
    const now = items.find((i) => !i.done);
    const after = items[items.findIndex((i) => !i.done) + 1];
    setAdvanced(now ? `Programda şimdi: ${now.icon} ${now.title}` : 'Programdaki tüm etkinlikler tamamlandı.');
    if (after) setNextLabel(`${after.icon} ${after.title}`);
  };
  const advanceBtn = finished && nowIdx >= 0 && !advanced && (
    <button className="btn" onClick={advanceSchedule}>
      ✓ Programda sıradakine geç <span className="small" style={{ opacity: 0.85 }}>({nextItem.title} bitti)</span>
    </button>
  );

  const total = minutes * 60;
  const frac = total ? left / total : 0;
  const R = 90;
  // Azalan "pasta" dilimi: kalan süre adaçayı yeşili alan
  const angle = frac * 2 * Math.PI;
  const x = 100 + R * Math.sin(angle);
  const y = 100 - R * Math.cos(angle);
  const large = angle > Math.PI ? 1 : 0;
  const path = frac >= 0.999 ? '' : `M100 100 L100 ${100 - R} A${R} ${R} 0 ${large} 1 ${x} ${y} Z`;
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');

  const dial = (
    <div className="countdown" aria-live="off">
      <svg viewBox="0 0 200 200" role="img" aria-label={`Kalan süre ${mm} dakika ${ss} saniye`}>
        <circle cx="100" cy="100" r={R + 6} fill="#fffdf8" stroke="#ddd6c6" strokeWidth="2" />
        {frac >= 0.999 ? <circle cx="100" cy="100" r={R} fill="#7a9e7e" /> : left > 0 && <path d={path} fill="#7a9e7e" />}
        <circle cx="100" cy="100" r="6" fill="#1d2a44" />
      </svg>
      {hideDigits ? <span className="sr-only">{mm}:{ss}</span> : <div className="cd-text">{mm}:{ss}</div>}
      <div className="row" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
        <span className="muted">Sonra:</span> {nextLabel}
      </div>
    </div>
  );

  return (
    <div className="grid split">
      <div className="card stack">
        <h2 style={{ margin: 0 }}>Geçişlere hazırlık sayacı</h2>
        {dial}
        <p className="center" aria-live="polite" style={{ minHeight: 26, fontWeight: 600, color: 'var(--sage-800)' }}>{message}</p>
        {(advanceBtn || advanced) && (
          <div className="row" style={{ justifyContent: 'center' }} aria-live="polite">
            {advanceBtn || <span className="small" style={{ fontWeight: 600 }}>✓ {advanced}</span>}
          </div>
        )}
        <div className="row" style={{ justifyContent: 'center' }}>
          {running ? <button className="btn" onClick={() => setRunning(false)}>⏸ Duraklat</button> : <button className="btn" onClick={start} disabled={left === 0}>▶ Başlat</button>}
          <button className="btn secondary" onClick={reset}>Sıfırla</button>
          <button className="btn secondary" onClick={() => setBig(true)}>📺 Büyük ekran</button>
        </div>
      </div>
      <div className="stack">
        <div className="card stack">
          <div className="field">
            <span style={{ fontWeight: 600 }}>Süre</span>
            <div className="row" role="group" aria-label="Süre">
              {PRESETS.map((p) => (
                <button key={p} className="chip" aria-pressed={minutes === p} disabled={running} onClick={() => setMinutes(p)}>{p} dk</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="next-act">Sıradaki etkinlik</label>
            <select id="next-act" value={nextLabel} onChange={(e) => setNextLabel(e.target.value)}>
              {[...new Set(['🧹 Toplanma', ...state.schedule.map((s) => `${s.icon} ${s.title}`)])].map((l) => <option key={l}>{l}</option>)}
            </select>
            {nextItem && <span className="small muted">Programda şu an: {nextItem.icon} {nextItem.title}</span>}
          </div>
          <label className="check">
            <input type="checkbox" checked={hideDigits} onChange={(e) => setHideDigits(e.target.checked)} />
            <span>Rakamları gizle <span className="small muted">(çocuk yalnızca küçülen daireyi görür; sayı bazı çocuklarda gerginlik yaratabilir)</span></span>
          </label>
          <label className="check">
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
            1 dakika kala ve sonunda yumuşak ton çal <span className="small muted">(varsayılan kapalı)</span>
          </label>
        </div>
        <Notice kind="calm" title="Geçiş ipuçları">
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Geçişten 5 dakika önce sözlü ve görsel haber verin.</li>
            <li>1 dakika kala çocuğun yanına gidip göz teması kurun.</li>
            <li>Geçişi başarıyla yapan çocuğu hemen övün; hedefi buysa markasını verin.</li>
          </ul>
        </Notice>
      </div>
      {big && (
        <div className="overlay" style={{ background: 'var(--bg)' }} role="dialog" aria-modal="true" aria-label="Büyük ekran sayaç">
          <div className="stack center" style={{ fontSize: '1.3rem' }}>
            {dial}
            <p aria-live="polite" style={{ fontWeight: 700, color: 'var(--sage-800)' }}>{message}</p>
            {advanceBtn && <div className="row" style={{ justifyContent: 'center' }}>{advanceBtn}</div>}
            <div className="row" style={{ justifyContent: 'center' }}>
              {running ? <button className="btn big" onClick={() => setRunning(false)}>⏸</button> : <button className="btn big" onClick={start} disabled={left === 0}>▶</button>}
              <button className="btn secondary big" onClick={() => setBig(false)}>Kapat</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
