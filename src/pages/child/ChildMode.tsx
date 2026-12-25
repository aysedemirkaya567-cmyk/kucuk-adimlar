import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../../store';
import { go } from '../../router';
import { Notice, PinDialog } from '../../components/ui';
import { VOICE_LINES } from '../../data/voice';
import { preloadVoices, say, stopVoice, useVoices, voiceCount } from '../../voicePlayer';
import { Breathing, Coloring, Maze, Matching, ShapeFind, SpotDiff, setSfx, type GameProps, type Level } from './games';

const ACTIVITIES: { id: string; title: string; icon: string; C: (p: GameProps) => JSX.Element }[] = [
  { id: 'sekil', title: 'Şekil bul', icon: '🔺', C: ShapeFind },
  { id: 'eslestir', title: 'Eşleştir', icon: '🃏', C: Matching },
  { id: 'labirent', title: 'Labirent', icon: '🐰', C: Maze },
  { id: 'boya', title: 'Boyama', icon: '🎨', C: Coloring },
  { id: 'fark', title: 'Farkı bul', icon: '🔍', C: SpotDiff },
  { id: 'nefes', title: 'Balon nefesi', icon: '🎈', C: Breathing },
];

type Phase = 'locked' | 'setup' | 'menu' | 'play' | 'end';

export function ChildMode() {
  const { state } = useStore();
  const [phase, setPhase] = useState<Phase>('locked');
  const [childId, setChildId] = useState(state.selectedChildId);
  const [minutes, setMinutes] = useState(4);
  const [companion, setCompanion] = useState(false);
  const [voice, setVoice] = useState(true);
  const [sfx, setSfxState] = useState(true);
  useEffect(() => { setSfx(sfx); }, [sfx]);
  useVoices();
  const recorded = voiceCount();
  const [activity, setActivity] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string[]>(['nefes', 'sekil']);
  const [level, setLevel] = useState<Level>(() => ((state.children.find((c) => c.id === state.selectedChildId)?.age ?? 5) <= 4 ? 'kolay' : 'orta'));
  const MAX_ACT = 3;
  const toggleAct = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < MAX_ACT ? [...c, id] : c));
  const [elapsed, setElapsed] = useState(0);
  const [exitOpen, setExitOpen] = useState(false);
  const startedAt = useRef(0);

  const child = state.children.find((c) => c.id === childId)!;
  const returnTo = (() => { try { return sessionStorage.getItem('ka-return') || '/ogretmen'; } catch { return '/ogretmen'; } })();

  useEffect(() => {
    if (phase !== 'menu' && phase !== 'play') return;
    const t = setInterval(() => {
      const s = (Date.now() - startedAt.current) / 1000;
      setElapsed(s);
      if (s >= minutes * 60) {
        setPhase('end');
        stopVoice();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [phase, minutes]);

  useEffect(() => {
    if (!voice) return;
    if (phase === 'end') say('bitis');
    if (phase === 'menu') { preloadVoices(); say('menu', { delay: 200 }); }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const unlock = useCallback(() => setPhase('setup'), []);
  const exit = useCallback(() => { stopVoice(); go(returnTo); }, [returnTo]);

  if (phase === 'locked') {
    return (
      <div className="kid">
        <div className="kid-main">
          <div className="card stack center" style={{ maxWidth: 480 }}>
            <div style={{ fontSize: '3rem' }} aria-hidden>🔒</div>
            <h1>Çocuk Modu kilitli</h1>
            <p className="muted">Çocuk Modu yalnızca bir yetişkin <strong>eşliğinde</strong> ve kısa süreli kullanılır. Başlatmak için yetişkin PIN’i gerekir.</p>
          </div>
        </div>
        <PinDialog title="Çocuk Modu’na giriş" hint="Bir yetişkin PIN’i girmelidir." onSuccess={unlock} onClose={exit} />
      </div>
    );
  }

  if (phase === 'setup') {
    return (
      <div className="kid">
        <div className="kid-main">
          <div className="card stack" style={{ maxWidth: 560, width: '100%' }}>
            <h1 style={{ margin: 0 }}>Oturumu hazırlayın</h1>
            <p className="muted" style={{ margin: 0 }}>Bu bölüm yetişkin içindir.</p>
            <div className="field">
              <span style={{ fontWeight: 600 }}>Kim oynayacak?</span>
              <div className="child-picker">
                {state.children.map((c) => (
                  <button key={c.id} className="child-pill" aria-pressed={c.id === childId} onClick={() => { setChildId(c.id); setLevel(c.age <= 4 ? 'kolay' : 'orta'); }}>
                    <span className="av" aria-hidden>{c.avatar}</span>{c.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span style={{ fontWeight: 600 }}>Oturum süresi (önerilen 3-5 dakika)</span>
              <div className="row" role="group" aria-label="Oturum süresi">
                {[3, 4, 5].map((m) => <button key={m} className="chip" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} dakika</button>)}
              </div>
              <span className="small muted">Süre çocuğa sayı olarak gösterilmez; yalnızca sakin bir çizgi ilerler. Süre bitince oturum nazikçe kapanır.</span>
            </div>
            <div className="field">
              <span style={{ fontWeight: 600 }}>Bugünkü etkinlikler (1-3 seçin)</span>
              <div className="row" role="group" aria-label="Etkinlik seçimi">
                {ACTIVITIES.map((a) => {
                  const on = chosen.includes(a.id);
                  return (
                    <button key={a.id} className="chip" aria-pressed={on} disabled={!on && chosen.length >= MAX_ACT} onClick={() => toggleAct(a.id)}>
                      <span aria-hidden>{a.icon}</span> {a.title}
                    </button>
                  );
                })}
              </div>
              <span className="small muted">Az seçenek, karar vermeyi ve dikkati kolaylaştırır. Çocuk menüde yalnızca seçtiklerinizi görür.</span>
            </div>
            <div className="field">
              <span style={{ fontWeight: 600 }}>Seviye</span>
              <div className="row" role="group" aria-label="Seviye">
                <button className="chip" aria-pressed={level === 'kolay'} onClick={() => setLevel('kolay')}>🌱 Kolay</button>
                <button className="chip" aria-pressed={level === 'orta'} onClick={() => setLevel('orta')}>🌿 Orta</button>
              </div>
              <span className="small muted">
                Kolay: şekil bulmada yalnızca şekil sorulur (4 seçenek), eşleştirmede 2 çift, labirent daha kısa, fark bulmada 2 fark (ortada 3). 4 yaş için kolay önerilir.
              </span>
            </div>
            <div className="voice-row">
              <label className="check"><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Yönergeleri ve övgüleri sizin sesinizle çal</label>
              <a className="btn secondary small" href="#/sesim">🎙️ Sesim ({recorded}/{VOICE_LINES.length})</a>
            </div>
            {recorded < VOICE_LINES.length && (
              <span className="small muted" style={{ marginTop: -8 }}>
                {recorded === 0 ? 'Henüz ses kaydı yok; yönergeler yalnızca yazı olarak görünür.' : 'Sesi kaydedilmemiş cümleler yalnızca yazı olarak görünür.'} Kayıt eklemek için “Sesim” sayfasını açın.
              </span>
            )}
            <label className="check">
              <input type="checkbox" checked={sfx} onChange={(e) => setSfxState(e.target.checked)} />
              <span>Doğru cevapta yumuşak ses efekti <span className="small muted">(kısa ve kısık bir “ding”; sese hassas çocuklarda kapatılabilir)</span></span>
            </label>
            <label className="check"><input type="checkbox" checked={companion} onChange={(e) => setCompanion(e.target.checked)} /> Oturum boyunca çocuğun yanındayım.</label>
            <Notice kind="calm">
              <p>Puan, süre baskısı, ceza veya sıralama yoktur. Yanlış denemede çocuk nazikçe yeniden denemeye yönlendirilir. Fazla ekran uyaranı dikkati zorlaştırabileceğinden günde tek kısa oturum önerilir.</p>
            </Notice>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn secondary" onClick={exit}>Vazgeç</button>
              <button className="btn" disabled={!companion || chosen.length === 0} onClick={() => { startedAt.current = Date.now(); setElapsed(0); setPhase('menu'); }}>Başlat</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const Active = ACTIVITIES.find((a) => a.id === activity);
  const frac = Math.min(1, elapsed / (minutes * 60));

  return (
    <div className="kid">
      <header className="kid-bar">
        <div className="row">
          {phase === 'play' && (
            <button className="kid-btn" style={{ padding: '10px 16px', fontWeight: 700 }} onClick={() => { stopVoice(); setPhase('menu'); setActivity(null); }}>
              ⬅ Etkinlikler
            </button>
          )}
          <span style={{ fontSize: '1.6rem' }} aria-hidden>{child.avatar}</span>
          <strong style={{ fontSize: '1.1rem' }}>{child.name}</strong>
        </div>
        {phase !== 'end' && (
          <div className="session-bar" title="Oturum süresi" aria-label="Oturum ilerlemesi">
            <div className="progress"><div style={{ width: `${frac * 100}%` }} /></div>
          </div>
        )}
        <button className="btn secondary small" onClick={() => setExitOpen(true)}>🔒 Yetişkin çıkışı</button>
      </header>

      <main className="kid-main" id="main">
        {phase === 'menu' && (
          <div className="stack center">
            <p className="kid-title">Merhaba {child.name}! Ne yapmak istersin?</p>
            <div className="kid-tiles" style={chosen.length < 3 ? { gridTemplateColumns: `repeat(${chosen.length}, minmax(0, 180px))` } : undefined}>
              {ACTIVITIES.filter((a) => chosen.includes(a.id)).map((a) => (
                <button key={a.id} className="kid-tile" onClick={() => { setActivity(a.id); setPhase('play'); }}>
                  <span className="ico" aria-hidden>{a.icon}</span>
                  {a.title}
                </button>
              ))}
            </div>
          </div>
        )}
        {phase === 'play' && Active && <Active.C key={activity} voice={voice} level={level} onBack={() => { setPhase('menu'); setActivity(null); }} />}
        {phase === 'end' && (
          <div className="stack center" style={{ maxWidth: 560 }}>
            <div style={{ fontSize: '4rem' }} aria-hidden>🌙</div>
            <p className="kid-praise">Harika çalıştın, {child.name}!</p>
            <p className="kid-hint">Şimdi ekranı kapatma zamanı. Birlikte bir bardak su içelim ya da biraz hareket edelim. 👋</p>
            <Notice kind="calm" title="Yetişkin için">
              <p>Oturumu bitirip ekranı kilitleyin. Çocuğa çalıştığı için sözlü olarak teşekkür edin; istenirse öğretmen/veli marka sistemindeki hedefle ilişkilendirilebilir.</p>
            </Notice>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn big" onClick={() => setExitOpen(true)}>Bitir ve kilitle</button>
            </div>
          </div>
        )}
      </main>
      {exitOpen && <PinDialog title="Çocuk Modu’ndan çıkış" hint="Çıkmak için yetişkin PIN’i gerekir." onSuccess={exit} onClose={() => setExitOpen(false)} />}
    </div>
  );
}
