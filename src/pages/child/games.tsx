import { useCallback, useEffect, useRef, useState } from 'react';
import { canSay, hasVoice, say, stopVoice, useVoices } from '../../voicePlayer';

/* ---------------- Ortak yardımcılar ---------------- */
const PRAISES = ['Aferin!', 'Harikasın!', 'Çok güzel!', 'Bravo!', 'Süpersin!'];
let lastPraise = -1;
/** Rastgele övgü (aynısı üst üste gelmez); id, kayıtlı sesin adıdır. */
export function pickPraise() {
  let i = Math.floor(Math.random() * PRAISES.length);
  if (i === lastPraise) i = (i + 1) % PRAISES.length;
  lastPraise = i;
  return { id: `ovgu-${i + 1}`, text: PRAISES[i] };
}

/* Yumuşak ses efektleri (Web Audio; dosya yok). Düşük ses, kısa, sinüs dalgası. */
let sfxOn = true;
export const setSfx = (on: boolean) => { sfxOn = on; };
let actx: AudioContext | null = null;
function tones(notes: number[], step: number, len: number, vol: number, delay = 0) {
  if (!sfxOn) return;
  try {
    actx = actx ?? new AudioContext();
    if (actx.state === 'suspended') void actx.resume();
    const t0 = actx.currentTime + delay;
    notes.forEach((f, i) => {
      const o = actx!.createOscillator();
      const g = actx!.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const s = t0 + i * step;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(vol, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + len);
      o.connect(g).connect(actx!.destination);
      o.start(s);
      o.stop(s + len + 0.05);
    });
  } catch { /* ses desteklenmiyor */ }
}
/** Doğru cevap: iki notalı yumuşak "ding-dong" (Do → Mi) */
export const playCorrect = () => tones([523.25, 659.25], 0.12, 0.35, 0.1);
/** Etkinlik bitti: dört notalı kısa, sakin bir arpej */
export const playComplete = (delay = 0.35) => tones([523.25, 659.25, 783.99, 1046.5], 0.13, 0.5, 0.08, delay);

/** Doğru cevapta: çan sesinin hemen ardından yetişkinin sesiyle övgü */
function cheer(ids: string[], voice: boolean, delay = 320) {
  if (voice) say(ids, { delay });
}

function Instruction({ text, line, voice }: { text: string; line: string | string[]; voice: boolean }) {
  useVoices();
  const key = Array.isArray(line) ? line.join('+') : line;
  useEffect(() => { if (voice) say(line); }, [key, voice]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="row" style={{ justifyContent: 'center', flexWrap: 'nowrap' }}>
      <p className="kid-hint" style={{ margin: 0, fontWeight: 700, color: 'var(--ink)' }}>{text}</p>
      {voice && canSay(line) && (
        <button className="kid-btn" style={{ width: 52, height: 52, fontSize: '1.4rem', flex: 'none' }} onClick={() => say(line)} aria-label="Yönergeyi dinle">🔊</button>
      )}
    </div>
  );
}

function Done({ text, line, voice, onAgain, onBack, backLabel = 'Başka etkinlik' }: { text: string; line: string; voice: boolean; onAgain: () => void; onBack: () => void; backLabel?: string }) {
  const played = useRef(false);
  useEffect(() => { if (!played.current) { played.current = true; playComplete(); if (voice) say(line, { delay: 750 }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="stack center">
      <div style={{ fontSize: '4rem' }} aria-hidden>🌟</div>
      <p className="kid-praise">{text}</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn big" onClick={onAgain}>Bir daha</button>
        <button className="btn secondary big" onClick={onBack}>{backLabel}</button>
      </div>
    </div>
  );
}

export type Level = 'kolay' | 'orta';
export interface GameProps { voice: boolean; onBack: () => void; level?: Level; backLabel?: string }

/* ---------------- 1) Şekil bulma ---------------- */
type ShapeKind = 'daire' | 'kare' | 'üçgen' | 'yıldız';
const SHAPES: ShapeKind[] = ['daire', 'kare', 'üçgen', 'yıldız'];
const COLORS = [
  { name: 'kırmızı', hex: '#d0605e' },
  { name: 'mavi', hex: '#5b84c9' },
  { name: 'sarı', hex: '#e2b53e' },
  { name: 'yeşil', hex: '#5e9e6a' },
];
const SHAPE_LINE: Record<ShapeKind, string> = { daire: 'sekil-daire', kare: 'sekil-kare', 'üçgen': 'sekil-ucgen', 'yıldız': 'sekil-yildiz' };
const COLOR_LINE: Record<string, string> = { 'kırmızı': 'renk-kirmizi', mavi: 'renk-mavi', 'sarı': 'renk-sari', 'yeşil': 'renk-yesil' };
const SHAPE_SLUG: Record<ShapeKind, string> = { daire: 'daire', kare: 'kare', 'üçgen': 'ucgen', 'yıldız': 'yildiz' };
/** Orta seviye tam cümle kaydı: “Mavi kareyi bul.” */
const comboLine = (o: Opt) => `bul-${COLOR_LINE[o.color.name].slice(5)}-${SHAPE_SLUG[o.kind]}`;
const ACC: Record<ShapeKind, string> = { daire: 'daireyi', kare: 'kareyi', 'üçgen': 'üçgeni', 'yıldız': 'yıldızı' };

function Shape({ kind, color, size = 76 }: { kind: ShapeKind; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {kind === 'daire' && <circle cx="50" cy="50" r="40" fill={color} />}
      {kind === 'kare' && <rect x="12" y="12" width="76" height="76" rx="8" fill={color} />}
      {kind === 'üçgen' && <path d="M50 10 L92 88 H8 Z" fill={color} strokeLinejoin="round" />}
      {kind === 'yıldız' && <path d="M50 6 L61 38 H95 L67 58 L78 92 L50 72 L22 92 L33 58 L5 38 H39 Z" fill={color} />}
    </svg>
  );
}

type Opt = { kind: ShapeKind; color: (typeof COLORS)[number] };
function makeRound(level: Level = 'orta'): { target: Opt; options: Opt[] } {
  if (level === 'kolay') {
    // Kolay: 4 farklı şekil, renk sorulmaz
    const cols = [...COLORS].sort(() => Math.random() - 0.5);
    const options = [...SHAPES].sort(() => Math.random() - 0.5).map((k, i) => ({ kind: k, color: cols[i] }));
    return { target: options[Math.floor(Math.random() * options.length)], options };
  }
  const all: Opt[] = SHAPES.flatMap((k) => COLORS.map((c) => ({ kind: k, color: c })));
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  // Yetişkinin tam cümle olarak kaydettiği yönergeler varsa hedefi onlardan seç (doğal tonlama)
  const recorded = shuffled.filter((o) => hasVoice(comboLine(o)));
  const target = recorded.length >= 4 ? recorded[0] : shuffled[0];
  const options = [target, ...shuffled.slice(1).filter((o) => !(o.kind === target.kind && o.color.name === target.color.name)).slice(0, 5)].sort(() => Math.random() - 0.5);
  return { target, options };
}

export function ShapeFind({ voice, onBack, level = 'orta' }: GameProps) {
  const ROUNDS = level === 'kolay' ? 4 : 5;
  const easy = level === 'kolay';
  const [round, setRound] = useState(() => makeRound(level));
  const [count, setCount] = useState(0);
  const [msg, setMsg] = useState('');
  const [wrong, setWrong] = useState<number | null>(null);
  const [lock, setLock] = useState(false);

  const cap = (t: string) => t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1);
  const instr = easy ? `${cap(ACC[round.target.kind])} bul.` : `${cap(round.target.color.name)} ${ACC[round.target.kind]} bul.`;
  const combo = comboLine(round.target);
  const instrLine = easy ? [SHAPE_LINE[round.target.kind]] : hasVoice(combo) ? [combo] : [COLOR_LINE[round.target.color.name], SHAPE_LINE[round.target.kind]];

  const pick = (o: Opt, i: number) => {
    if (lock) return;
    if (o === round.target) {
      playCorrect();
      const p = pickPraise();
      setMsg(p.text);
      cheer([p.id], voice);
      setLock(true);
      setTimeout(() => {
        setCount((c) => c + 1);
        setRound(makeRound(level));
        setMsg('');
        setLock(false);
      }, 1300);
    } else {
      setWrong(i);
      setMsg(easy ? `Bu bir ${o.kind}. Bir daha bak!` : `Bu ${o.color.name} ${o.kind}. Bir daha bak!`);
      setTimeout(() => setWrong(null), 450);
    }
  };

  if (count >= ROUNDS) return <Done text="Hepsini buldun, harikasın!" line="sekil-bitti" voice={voice} onAgain={() => { setCount(0); setRound(makeRound(level)); }} onBack={onBack} />;

  return (
    <div className="stack center">
      <Instruction text={instr} line={instrLine} voice={voice} />
      <div className="row" style={{ justifyContent: 'center' }} aria-hidden>
        <span className="muted">Bunu ara:</span> <Shape kind={round.target.kind} color={round.target.color.hex} size={48} />
      </div>
      <div className="shape-grid" style={easy ? { gridTemplateColumns: 'repeat(2, 120px)' } : undefined}>
        {round.options.map((o, i) => (
          <button key={`${o.kind}-${o.color.name}`} className={`kid-btn ${wrong === i ? 'wiggle' : ''}`} onClick={() => pick(o, i)} aria-label={`${o.color.name} ${o.kind}`}>
            <Shape kind={o.kind} color={o.color.hex} />
          </button>
        ))}
      </div>
      <p className="kid-praise" aria-live="polite">{msg}</p>
      <div className="row" style={{ justifyContent: 'center', gap: 6 }} aria-label={`${count} / ${ROUNDS}`}>
        {Array.from({ length: ROUNDS }).map((_, i) => <span key={i} style={{ fontSize: '1.4rem', opacity: i < count ? 1 : 0.25 }} aria-hidden>⭐</span>)}
      </div>
    </div>
  );
}

/* ---------------- 2) Eşleştirme (hafıza) ---------------- */
const PAIRS = [['🐶', '🐱', '🐰'], ['🍎', '🍌', '🍇'], ['🚗', '🚂', '⛵']];
const deal = (level: Level = 'orta') => {
  const set = PAIRS[Math.floor(Math.random() * PAIRS.length)].slice(0, level === 'kolay' ? 2 : 3);
  return [...set, ...set].map((e, i) => ({ id: i, e, open: false, matched: false })).sort(() => Math.random() - 0.5);
};

export function Matching({ voice, onBack, level = 'orta' }: GameProps) {
  const [cards, setCards] = useState(() => deal(level));
  const [msg, setMsg] = useState('');
  // Önce tüm resimler açık gösterilir; çocuk hazır olunca kartlar kapanır.
  const [preview, setPreview] = useState(true);
  const [peek, setPeek] = useState(false);
  const busy = useRef(false);
  const done = cards.every((c) => c.matched);

  const showAgain = () => {
    if (busy.current) return;
    setPeek(true);
    setTimeout(() => setPeek(false), 2500);
  };

  const flip = (id: number) => {
    if (busy.current || preview || peek) return;
    const c = cards.find((x) => x.id === id)!;
    if (c.open || c.matched) return;
    const opened = cards.filter((x) => x.open && !x.matched);
    const next = cards.map((x) => (x.id === id ? { ...x, open: true } : x));
    setCards(next);
    if (opened.length === 1) {
      const a = opened[0];
      if (a.e === c.e) {
        playCorrect();
        const p = pickPraise();
        setMsg(p.text);
        cheer([p.id], voice);
        setCards(next.map((x) => (x.e === c.e ? { ...x, matched: true } : x)));
      } else {
        busy.current = true;
        setMsg('Bir daha dene!');
        if (voice) say('eslestir-dene', { delay: 250 });
        setTimeout(() => {
          setCards((cs) => cs.map((x) => (x.matched ? x : { ...x, open: false })));
          busy.current = false;
          setMsg('');
        }, 1100);
      }
    }
  };

  if (done) return <Done text="Hepsini eşleştirdin!" line="eslestir-bitti" voice={voice} onAgain={() => { setCards(deal(level)); setMsg(''); setPreview(true); }} onBack={onBack} />;
  const show = preview || peek;
  return (
    <div className="stack center">
      {preview
        ? <Instruction key="onizleme" text="Resimlere iyi bak. Hazır olunca düğmeye bas." line="eslestir-bak" voice={voice} />
        : <Instruction key="oyun" text="Aynı resimleri bul." line="eslestir-bul" voice={voice} />}
      <div className="memory" style={level === 'kolay' ? { gridTemplateColumns: 'repeat(2, 120px)' } : undefined}>
        {cards.map((c) => (
          <button key={c.id} className={`kid-btn ${c.open || c.matched || show ? '' : 'back'} ${c.matched ? 'matched' : ''}`} onClick={() => flip(c.id)}
            aria-label={c.open || c.matched || show ? c.e : 'Kapalı kart'}>
            {c.open || c.matched || show ? c.e : ''}
          </button>
        ))}
      </div>
      {preview ? (
        <button className="btn big" onClick={() => setPreview(false)}>🙈 Hazırım, kartları kapat</button>
      ) : (
        <>
          <p className="kid-praise" aria-live="polite">{msg}</p>
          <button className="kid-btn" style={{ padding: '10px 18px', fontWeight: 700 }} onClick={showAgain} disabled={peek}>👀 Bir daha göster</button>
        </>
      )}
    </div>
  );
}

/* ---------------- 3) Labirent ---------------- */
const MAZES: Record<Level, string[]> = {
  kolay: ['S.#..', '#...#', '..#.E'],
  orta: ['S.#....', '#.#.##.', '....#..', '.##...#', '..###.E'],
};

export function Maze({ voice, onBack, level = 'orta' }: GameProps) {
  const MAZE = MAZES[level];
  const W = MAZE[0].length;
  const H = MAZE.length;
  const isOpen = (r: number, c: number) => r >= 0 && r < H && c >= 0 && c < W && MAZE[r][c] !== '#';
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [trail, setTrail] = useState<Set<string>>(new Set(['0,0']));
  const [msg, setMsg] = useState('');
  const [bump, setBump] = useState(false);
  const dragging = useRef(false);
  const lastWall = useRef(0);
  const grid = useRef<HTMLDivElement>(null);
  const won = MAZE[pos[0]][pos[1]] === 'E';
  useEffect(() => { if (won) playComplete(0); }, [won]);

  const tryMove = useCallback((r: number, c: number) => {
    setPos((p) => {
      if (MAZE[p[0]][p[1]] === 'E') return p;
      const adj = Math.abs(p[0] - r) + Math.abs(p[1] - c) === 1;
      if (!adj) return p;
      if (!isOpen(r, c)) {
        setBump(true);
        setMsg('Orada duvar var, başka yol dene.');
        if (voice && Date.now() - lastWall.current > 3000) { lastWall.current = Date.now(); say('labirent-duvar'); }
        setTimeout(() => setBump(false), 400);
        return p;
      }
      setMsg('');
      setTrail((t) => new Set(t).add(`${r},${c}`));
      if (MAZE[r][c] === 'E') {
        const pr = pickPraise();
        setMsg(`${pr.text} Tavşan havuca ulaştı!`);
        cheer([pr.id, 'labirent-bitti'], voice, 450);
      }
      return [r, c];
    });
  }, [voice, MAZE]); // eslint-disable-line react-hooks/exhaustive-deps

  const cellFromPoint = (x: number, y: number): [number, number] | null => {
    const el = grid.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const c = Math.floor(((x - rect.left) / rect.width) * W);
    const r = Math.floor(((y - rect.top) / rect.height) * H);
    if (r < 0 || r >= H || c < 0 || c >= W) return null;
    return [r, c];
  };

  const reset = () => { setPos([0, 0]); setTrail(new Set(['0,0'])); setMsg(''); };

  return (
    <div className="stack center">
      <Instruction text="Tavşanı havuca götür. Parmağınla yolu çiz." line="labirent-yonerge" voice={voice} />
      <div style={{ display: 'grid', placeItems: 'center' }}>
        <div
          ref={grid}
          className={`maze ${bump ? 'shake' : ''}`}
          style={{ gridTemplateColumns: `repeat(${W}, auto)` }}
          role="application"
          aria-label="Labirent. Ok tuşlarıyla da oynayabilirsin."
          tabIndex={0}
          onKeyDown={(e) => {
            const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
            if (d[e.key]) { e.preventDefault(); tryMove(pos[0] + d[e.key][0], pos[1] + d[e.key][1]); }
          }}
          onPointerDown={(e) => {
            const cell = cellFromPoint(e.clientX, e.clientY);
            if (!cell) return;
            if (cell[0] === pos[0] && cell[1] === pos[1]) dragging.current = true;
            else tryMove(cell[0], cell[1]);
            (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            const cell = cellFromPoint(e.clientX, e.clientY);
            if (cell && (cell[0] !== pos[0] || cell[1] !== pos[1])) tryMove(cell[0], cell[1]);
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerLeave={() => (dragging.current = false)}
        >
          {MAZE.flatMap((row, r) =>
            row.split('').map((ch, c) => {
              const here = pos[0] === r && pos[1] === c;
              const cls = ch === '#' ? 'wall' : trail.has(`${r},${c}`) ? 'trail' : 'open';
              return (
                <div key={`${r}-${c}`} className={`cell ${cls}`}>
                  {here ? (won ? '🐰' : '🐰') : ch === 'E' ? '🥕' : ''}
                </div>
              );
            }),
          )}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'center' }} aria-label="Yön düğmeleri">
        <button className="kid-btn" style={{ width: 56, height: 56, fontSize: '1.4rem' }} onClick={() => tryMove(pos[0], pos[1] - 1)} aria-label="Sola">⬅️</button>
        <button className="kid-btn" style={{ width: 56, height: 56, fontSize: '1.4rem' }} onClick={() => tryMove(pos[0] - 1, pos[1])} aria-label="Yukarı">⬆️</button>
        <button className="kid-btn" style={{ width: 56, height: 56, fontSize: '1.4rem' }} onClick={() => tryMove(pos[0] + 1, pos[1])} aria-label="Aşağı">⬇️</button>
        <button className="kid-btn" style={{ width: 56, height: 56, fontSize: '1.4rem' }} onClick={() => tryMove(pos[0], pos[1] + 1)} aria-label="Sağa">➡️</button>
      </div>
      <p className="kid-praise" aria-live="polite" style={{ fontSize: won ? '2rem' : '1.3rem' }}>{msg}</p>
      {won && (
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn big" onClick={reset}>Bir daha</button>
          <button className="btn secondary big" onClick={onBack}>Başka etkinlik</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 4) Boyama ---------------- */
const PAINT = ['#d0605e', '#e2b53e', '#5e9e6a', '#5b84c9', '#9b7bc4', '#c4895c', '#fffdf8'];
const REGIONS = ['gok', 'gunes', 'cati', 'duvar', 'kapi', 'pencere', 'agac', 'govde', 'cimen'] as const;
type Region = (typeof REGIONS)[number];

export function Coloring({ voice, onBack }: GameProps) {
  const [color, setColor] = useState(PAINT[0]);
  const [fills, setFills] = useState<Partial<Record<Region, string>>>({});
  const [msg, setMsg] = useState('');
  const f = (r: Region, d = '#ffffff') => fills[r] ?? d;
  const paint = (r: Region) => () => setFills((x) => ({ ...x, [r]: color }));
  const common = { stroke: '#1d2a44', strokeWidth: 2.5, style: { cursor: 'pointer' } } as const;
  const filled = Object.keys(fills).length;

  return (
    <div className="stack center">
      <Instruction text="Bir renk seç, sonra resme dokun." line="boya-yonerge" voice={voice} />
      <div className="palette" role="group" aria-label="Renkler">
        {PAINT.map((c) => <button key={c} style={{ background: c }} aria-pressed={c === color} aria-label={`Renk ${c}`} onClick={() => setColor(c)} />)}
      </div>
      <svg viewBox="0 0 320 240" style={{ width: 'min(520px, 92vw)', background: '#fff', borderRadius: 20 }} role="img" aria-label="Boyama resmi: ev, ağaç ve güneş">
        <rect x="0" y="0" width="320" height="190" fill={f('gok')} onClick={paint('gok')} {...common} strokeWidth={0} />
        <circle cx="270" cy="45" r="24" fill={f('gunes')} onClick={paint('gunes')} {...common} />
        <rect x="0" y="190" width="320" height="50" fill={f('cimen')} onClick={paint('cimen')} {...common} />
        <path d="M60 110 L130 55 L200 110 Z" fill={f('cati')} onClick={paint('cati')} {...common} strokeLinejoin="round" />
        <rect x="75" y="110" width="110" height="80" fill={f('duvar')} onClick={paint('duvar')} {...common} />
        <rect x="115" y="140" width="30" height="50" fill={f('kapi')} onClick={paint('kapi')} {...common} />
        <rect x="150" y="122" width="26" height="22" fill={f('pencere')} onClick={paint('pencere')} {...common} />
        <rect x="243" y="140" width="16" height="50" fill={f('govde')} onClick={paint('govde')} {...common} />
        <circle cx="251" cy="120" r="32" fill={f('agac')} onClick={paint('agac')} {...common} />
      </svg>
      <p className="kid-praise" aria-live="polite">{msg}</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn big" disabled={filled < 2} onClick={() => { playComplete(0); const p = pickPraise(); setMsg(`Ne güzel renkler! ${p.text}`); cheer(['boya-bitti', p.id], voice, 450); }}>Bitti!</button>
        <button className="btn secondary big" onClick={() => { setFills({}); setMsg(''); }}>Temizle</button>
        <button className="btn ghost big" onClick={onBack}>Başka etkinlik</button>
      </div>
    </div>
  );
}

/* ---------------- 5) Fark bulma ---------------- */
/* Farklar büyük ve bariz: çatının rengi, hayvan, ağaçtaki elmalar */
type DiffId = 'cati' | 'hayvan' | 'elma';
const DIFFS: Record<Level, DiffId[]> = { kolay: ['cati', 'hayvan'], orta: ['cati', 'hayvan', 'elma'] };
const DIFF_LINE: Record<DiffId, string> = { cati: 'fark-ipucu-cati', hayvan: 'fark-ipucu-hayvan', elma: 'fark-ipucu-agac' };
const DIFF_ZONE: Record<DiffId, { cx: number; cy: number; r: number; hint: string }> = {
  cati: { cx: 52, cy: 58, r: 28, hint: 'İpucu: evin çatısına bak.' },
  hayvan: { cx: 106, cy: 128, r: 20, hint: 'İpucu: çimenlerdeki hayvana bak.' },
  elma: { cx: 150, cy: 66, r: 28, hint: 'İpucu: ağaca bak.' },
};

function Scene({ variant, diffs, found, onHit, onMiss }: { variant: 'a' | 'b'; diffs: DiffId[]; found: DiffId[]; onHit?: (id: DiffId) => void; onMiss?: () => void }) {
  const b = variant === 'b';
  const has = (d: DiffId) => b && diffs.includes(d);
  return (
    <svg viewBox="0 0 200 160" style={{ width: '100%', display: 'block', background: '#e4eef6', borderRadius: 16, cursor: b ? 'pointer' : 'default', border: '3px solid #fff', boxShadow: '0 2px 0 #ddd6c6' }}
      role="img" aria-label={b ? 'İkinci resim — farkları burada bul' : 'Birinci resim'} onClick={b ? onMiss : undefined}>
      <rect y="118" width="200" height="42" fill="#bcd6b3" />
      <circle cx="176" cy="24" r="14" fill="#f1d27a" />
      {/* Ev */}
      <rect x="22" y="70" width="60" height="50" rx="2" fill="#f6ead2" stroke="#c9b48e" strokeWidth="1.5" />
      <polygon points="14,74 52,38 90,74" fill={has('cati') ? '#4f7fc9' : '#d0605e'} />
      <rect x="45" y="94" width="15" height="26" rx="2" fill="#8a6a4a" />
      <rect x="28" y="80" width="12" height="11" fill="#cfe3f2" stroke="#c9b48e" />
      {/* Ağaç */}
      <rect x="145" y="78" width="10" height="42" fill="#8a6a4a" />
      <circle cx="150" cy="64" r="25" fill="#7a9e7e" />
      {has('elma') && (
        <g fill="#d0605e">
          <circle cx="139" cy="58" r="6" /><circle cx="160" cy="55" r="6" /><circle cx="151" cy="74" r="6" />
        </g>
      )}
      {/* Hayvan */}
      <text x="106" y="138" fontSize="30" textAnchor="middle" dominantBaseline="middle" aria-hidden>{has('hayvan') ? '🐱' : '🐶'}</text>
      {b && diffs.map((d) => (
        <circle key={d} cx={DIFF_ZONE[d].cx} cy={DIFF_ZONE[d].cy} r={DIFF_ZONE[d].r} fill="transparent"
          onClick={(e) => { e.stopPropagation(); onHit?.(d); }} />
      ))}
      {found.map((d) => <circle key={d} cx={DIFF_ZONE[d].cx} cy={DIFF_ZONE[d].cy} r={DIFF_ZONE[d].r} fill="none" stroke="#c4895c" strokeWidth="4" pointerEvents="none" />)}
    </svg>
  );
}

export function SpotDiff({ voice, onBack, level = 'orta' }: GameProps) {
  const diffs = DIFFS[level];
  const [found, setFound] = useState<DiffId[]>([]);
  const [misses, setMisses] = useState(0);
  const [msg, setMsg] = useState('');
  const hit = (id: DiffId) => {
    if (found.includes(id)) return;
    playCorrect();
    const p = pickPraise();
    setMsg(p.text);
    cheer([p.id], voice);
    setMisses(0);
    setFound((f) => [...f, id]);
  };
  const miss = () => {
    const m = misses + 1;
    setMisses(m);
    const next = diffs.find((d) => !found.includes(d));
    const t = m >= 2 && next ? DIFF_ZONE[next].hint : 'Bir daha bak!';
    setMsg(t);
    if (voice) say(m >= 2 && next ? DIFF_LINE[next] : 'fark-bak');
  };
  if (found.length === diffs.length) return <Done text={diffs.length === 2 ? 'İki farkı da buldun!' : 'Üç farkı da buldun!'} line={`fark-bitti-${diffs.length}`} voice={voice} onAgain={() => { setFound([]); setMisses(0); setMsg(''); }} onBack={onBack} />;
  return (
    <div className="stack center">
      <Instruction text={`İki resim arasında ${diffs.length} fark var. İkinci resimde farka dokun.`} line={`fark-yonerge-${diffs.length}`} voice={voice} />
      <div className="diff-pair">
        <Scene variant="a" diffs={diffs} found={found} />
        <Scene variant="b" diffs={diffs} found={found} onHit={hit} onMiss={miss} />
      </div>
      <p className="kid-praise" aria-live="polite">{msg}</p>
      <div className="row" style={{ justifyContent: 'center', gap: 6 }}>
        {diffs.map((d, i) => <span key={d} style={{ fontSize: '1.6rem', opacity: i < found.length ? 1 : 0.25 }} aria-hidden>🔍</span>)}
      </div>
    </div>
  );
}

/* ---------------- 6) Balon nefesi ---------------- */
export function Breathing({ voice, onBack, backLabel = 'Başka etkinlik' }: GameProps) {
  const CYCLES = 5;
  const [phase, setPhase] = useState<'hazir' | 'al' | 'ver' | 'bitti'>('hazir');
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (phase === 'hazir' || phase === 'bitti') return;
    if (voice) say(phase === 'al' ? 'nefes-al' : 'nefes-ver');
    const t = setTimeout(() => {
      if (phase === 'al') setPhase('ver');
      else {
        const n = cycle + 1;
        setCycle(n);
        setPhase(n >= CYCLES ? 'bitti' : 'al');
      }
    }, 4500);
    return () => clearTimeout(t);
  }, [phase, cycle, voice]);

  useEffect(() => {
    if (!voice) return;
    if (phase === 'bitti') say('nefes-bitti');
    if (phase === 'hazir' && cycle === 0) say('nefes-giris', { delay: 300 });
  }, [phase, voice]); // eslint-disable-line react-hooks/exhaustive-deps

  const scale = 0.45 + (Math.min(cycle + (phase === 'ver' ? 1 : 0), CYCLES) / CYCLES) * 0.55;
  const label = { hazir: 'Ayıcık balon şişirmek istiyor. Ona yardım eder misin?', al: 'Burnundan yavaşça nefes al… 🌸 çiçeği kokla', ver: 'Ağzından yavaşça üfle… 🎈 balon büyüyor', bitti: 'Balon kocaman oldu! Şimdi çok sakinsin. Aferin!' }[phase];

  return (
    <div className="stack center">
      <p className="kid-hint" style={{ fontWeight: 700, color: 'var(--ink)' }} aria-live="polite">{label}</p>
      <div className="balloon-stage">
        <svg viewBox="0 0 200 300" width="220" height="320" aria-hidden>
          <g className="balloon" style={{ transform: `scale(${scale})` }}>
            <ellipse cx="100" cy="110" rx="70" ry="85" fill="#c4895c" opacity="0.9" />
            <ellipse cx="75" cy="80" rx="14" ry="22" fill="#fff" opacity="0.35" />
            <path d="M92 195 L108 195 L100 205 Z" fill="#a96f45" />
          </g>
          <path d="M100 205 C 95 230, 105 250, 100 268" stroke="#8a6a4a" strokeWidth="2" fill="none" />
          <text x="100" y="296" fontSize="40" textAnchor="middle">🧸</text>
        </svg>
      </div>
      <div className="row" style={{ justifyContent: 'center', gap: 8 }} aria-label={`${cycle} / ${CYCLES} nefes`}>
        {Array.from({ length: CYCLES }).map((_, i) => (
          <span key={i} style={{ width: 16, height: 16, borderRadius: '50%', background: i < cycle ? 'var(--home)' : 'var(--line)', display: 'inline-block' }} />
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        {phase === 'hazir' && <button className="btn big" onClick={() => setPhase('al')}>Başlayalım</button>}
        {(phase === 'al' || phase === 'ver') && <button className="btn secondary big" onClick={() => { setPhase('hazir'); setCycle(0); stopVoice(); }}>Dur</button>}
        {phase === 'bitti' && <button className="btn big" onClick={() => { setPhase('hazir'); setCycle(0); }}>Bir daha</button>}
        <button className="btn ghost big" onClick={onBack}>{backLabel}</button>
      </div>
    </div>
  );
}
