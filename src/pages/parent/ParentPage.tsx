import { useState } from 'react';
import { isToday, roundTokens, useStore } from '../../store';
import { COMMUNICATION_TIPS, HOME_TRY, lowerFirst } from '../../data/content';
import type { Observation, Routine, RoutineStep } from '../../types';
import { ROUTINE_ICONS, ROUTINE_STEP_ICONS, uid } from '../../data/mock';
import { Notice, NotDiagnosticNotice, Tabs, fmtDay, fmtTime } from '../../components/ui';
import { TokenBoard } from '../../components/TokenBoard';
import { NowNext } from '../teacher/Schedule';

const TABS = [
  { id: 'ozet', label: 'Günlük Özet', icon: '☀️', badge: 'V1' as const },
  { id: 'marka', label: 'Evde Marka', icon: '🫙', badge: 'V1' as const },
  { id: 'rutinler', label: 'Rutin Kartları', icon: '🧩' },
  { id: 'ipuclari', label: 'İletişim İpuçları', icon: '💬' },
];

/** Gerçek fotoğraf yerine örnek çizimler (KVKK: çocuk yüzü içermeyen ürün/etkinlik görselleri) */
const SAMPLE_ART = [
  {
    title: 'Yaprak baskısı çalışması',
    svg: (
      <svg viewBox="0 0 200 130" role="img" aria-label="Kâğıt üzerinde renkli yaprak baskıları çizimi">
        <rect width="200" height="130" rx="10" fill="#f6efe1" />
        <rect x="20" y="14" width="160" height="102" rx="4" fill="#fff" stroke="#e3dccb" />
        {[[60, 50, '#7a9e7e', -20], [110, 70, '#c4895c', 15], [145, 45, '#d9b65a', 35], [80, 90, '#9bb7c9', -40]].map(([x, y, c, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <ellipse rx="18" ry="10" fill={c as string} opacity="0.85" />
            <line x1="-18" x2="18" stroke="#fff" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    title: 'Blok kule — 7 kat!',
    svg: (
      <svg viewBox="0 0 200 130" role="img" aria-label="Üst üste dizilmiş renkli bloklardan kule çizimi">
        <rect width="200" height="130" rx="10" fill="#e9f0e7" />
        <rect x="0" y="112" width="200" height="18" fill="#d6e4d4" />
        {['#c4895c', '#7a9e7e', '#d9b65a', '#9bb7c9', '#c4895c', '#7a9e7e', '#d9b65a'].map((c, i) => (
          <rect key={i} x={80 + (i % 2) * 4} y={98 - i * 13} width="40" height="13" rx="2" fill={c} stroke="#fff" />
        ))}
      </svg>
    ),
  },
  {
    title: 'Bahçede tohum ekme',
    svg: (
      <svg viewBox="0 0 200 130" role="img" aria-label="Saksıda filizlenen tohum çizimi">
        <rect width="200" height="130" rx="10" fill="#eef3f7" />
        <circle cx="165" cy="28" r="14" fill="#f1d27a" />
        <path d="M70 80 h60 l-8 40 h-44 z" fill="#c4895c" />
        <rect x="66" y="74" width="68" height="10" rx="3" fill="#a96f45" />
        <path d="M100 74 c0 -20 0 -30 0 -36" stroke="#5e8a66" strokeWidth="4" fill="none" />
        <ellipse cx="88" cy="44" rx="12" ry="6" fill="#7a9e7e" transform="rotate(-25 88 44)" />
        <ellipse cx="112" cy="40" rx="12" ry="6" fill="#7a9e7e" transform="rotate(25 112 40)" />
      </svg>
    ),
  },
];

/** Öğretmen notunu veliye olumlu çerçeveyle gösterir: önce işe yarayan destek, ayrıntı katlanır. */
function ParentNote({ o }: { o: Observation }) {
  const a = o.abc;
  if (!a) return <p style={{ margin: 0 }}>{o.text}</p>;
  if (o.tags.includes('olumlu') || !a.yardim) {
    return (
      <p style={{ margin: 0 }}>
        {a.once && <span className="muted">{a.once}: </span>}{a.davranis}
        {a.yardim && <span className="muted"> (Yardımcı olan: {lowerFirst(a.yardim)})</span>}
      </p>
    );
  }
  return (
    <>
      <p style={{ margin: 0 }}>{a.once ? `${a.once} ${lowerFirst(a.yardim)}` : a.yardim} yardımcı oldu. 🌱</p>
      <details className="small" style={{ marginTop: 4 }}>
        <summary style={{ cursor: 'pointer', color: 'var(--ink-2)' }}>Ayrıntı</summary>
        <p style={{ margin: '4px 0 0' }}>{a.davranis}</p>
      </details>
    </>
  );
}

function Summary() {
  const { state, actions } = useStore();
  const child = state.children.find((c) => c.id === state.parentChildId)!;
  const goal = state.goals.find((g) => g.childId === child.id);
  const todayTokens = roundTokens(state.tokens, goal).filter((t) => isToday(t.at));
  const shared = state.observations.filter((o) => o.childId === child.id && o.shareWithParent && o.author !== 'Veli').sort((a, b) => b.at.localeCompare(a.at));
  const todayShared = shared.filter((o) => isToday(o.at));
  const unit = state.settings.rewardStyle === 'bilye' ? 'bilye' : state.settings.rewardStyle === 'yildiz' ? 'yıldız' : 'çıkartma';
  const [homeNote, setHomeNote] = useState('');
  const [sent, setSent] = useState(false);

  const okulN = todayTokens.filter((t) => t.setting === 'okul').length;
  const evN = todayTokens.filter((t) => t.setting === 'ev').length;
  const where = okulN && evN ? `okulda ${okulN}, evde ${evN}` : okulN ? `okulda ${okulN}` : `evde ${evN}`;
  let sentence = `Bugün yeni bir gün; ${child.name} ile küçük adımlar da çok değerli.`;
  if (goal && todayTokens.length > 0) {
    sentence = goal.praiseParent
      ? `Bugün ${child.name}, ${goal.praiseParent} ${where} ${unit} kazandı. 🌟`
      : `Bugün ${child.name}, “${lowerFirst(goal.title)}” hedefinde ${where} ${unit} kazandı. 🌟`;
  } else if (todayShared.length) sentence = `Bugün okulda ${child.name} ile güzel bir an yaşandı. 🌿`;

  // Okulda işe yarayan destekler → evde deneme önerileri (son 14 gün)
  const since = Date.now() - 14 * 864e5;
  const tries: { from: string; icon: string; tip: string }[] = [];
  shared.filter((o) => o.abc?.yardim && new Date(o.at).getTime() > since).forEach((o) => {
    const y = o.abc!.yardim;
    const m = HOME_TRY.find((h) => y.toLocaleLowerCase('tr-TR').includes(h.key));
    const tip = m?.tip ?? 'Okulda işe yaradı; evde benzer bir durumda siz de deneyebilirsiniz.';
    if (!tries.some((t) => t.tip === tip) && tries.length < 3) tries.push({ from: y, icon: m?.icon ?? '💡', tip });
  });

  const recentHome = state.observations.filter((o) => o.childId === child.id && o.author === 'Veli').slice(0, 3);

  return (
    <div className="stack">
      <section className="card" style={{ background: 'var(--sage-50)', borderColor: 'var(--sage-100)' }} aria-labelledby="sum">
        <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
          <span style={{ fontSize: '3rem' }} aria-hidden>{child.avatar}</span>
          <div>
            <p id="sum" className="small muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
              {new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })} · Günün özeti
            </p>
            <p className="summary-sentence" aria-live="polite" style={{ margin: 0 }}>{sentence}</p>
          </div>
        </div>
      </section>

      <div className="grid split">
        <section className="card stack" aria-labelledby="t-notes">
          <h2 id="t-notes" style={{ margin: 0 }}>Öğretmenden notlar</h2>
          {shared.length === 0 && <p className="muted">Henüz paylaşılan not yok.</p>}
          {shared.slice(0, 3).map((o) => (
            <article key={o.id} className="obs">
              <div className="obs-meta"><strong>{fmtDay(o.at)} {fmtTime(o.at)}</strong><span className="tag okul">Okul</span></div>
              <ParentNote o={o} />
            </article>
          ))}

          {tries.length > 0 && (
            <section className="notice calm" aria-labelledby="home-try" style={{ display: 'block' }}>
              <h3 id="home-try" style={{ margin: '0 0 8px' }}>🏡 Evde de deneyebilirsiniz</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
                {tries.map((t) => (
                  <li key={t.tip} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <span style={{ fontSize: '1.4rem' }} aria-hidden>{t.icon}</span>
                    <span><strong>{t.tip}</strong><br /><span className="small muted">Okulda işe yaradı: {lowerFirst(t.from)}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <h3 style={{ marginTop: 12 }}>Evden öğretmene kısa not</h3>
          <div className="row">
            {['Dün gece iyi uyudu.', 'Sabah rutini kartlarla kolay geçti.', 'Bu sabah biraz huzursuzdu.'].map((q) => (
              <button key={q} className="chip" onClick={() => setHomeNote(q)}>+ {q}</button>
            ))}
          </div>
          <textarea aria-label="Öğretmene not" value={homeNote} onChange={(e) => setHomeNote(e.target.value)} placeholder="ör. Akşam oyuncaklarını kendisi topladı." style={{ minHeight: 70 }} />
          <div className="row">
            <button className="btn home" disabled={!homeNote.trim()} onClick={() => {
              actions.addObservation({ childId: child.id, setting: 'ev', author: 'Veli', text: homeNote.trim(), tags: [], shareWithParent: true });
              setHomeNote(''); setSent(true); setTimeout(() => setSent(false), 2500);
            }}>Öğretmene gönder</button>
            <span aria-live="polite" className="small" style={{ fontWeight: 600, color: 'var(--home-700)' }}>{sent ? '✓ Gönderildi — öğretmenin gözlem günlüğünde “Ev” olarak görünür' : ''}</span>
          </div>
          {recentHome.length > 0 && (
            <div className="stack">
              {recentHome.map((o) => (
                <article key={o.id} className="obs ev">
                  <div className="obs-meta"><strong>{fmtDay(o.at)} {fmtTime(o.at)}</strong><span className="tag ev">Evden</span></div>
                  <p style={{ margin: 0 }}>{o.text}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="stack">
          <section className="card stack" aria-labelledby="photos">
            <h2 id="photos" style={{ margin: 0 }}>Günün etkinliklerinden</h2>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
              {SAMPLE_ART.map((a) => (
                <figure key={a.title} style={{ margin: 0 }}>
                  {a.svg}
                  <figcaption className="small" style={{ fontWeight: 600 }}>{a.title}</figcaption>
                </figure>
              ))}
            </div>
            <Notice kind="info" icon="🔒">
              <p>Prototipte gerçek fotoğraf yüklenmez, örnek çizimler gösterilir. Gerçek kullanımda: veli açık rızası şarttır; çocuğun yüzü yerine <strong>etkinlik ürününün</strong> fotoğrafı tercih edilir, fotoğraflar yalnızca ilgili veliyle paylaşılır.</p>
            </Notice>
          </section>
          {goal && (
            <section className="card">
              <h3>Ortak hedef</h3>
              <p style={{ margin: 0 }}><span aria-hidden>{goal.icon}</span> {goal.title} — kavanozda <strong>{roundTokens(state.tokens, goal).length} / {goal.target}</strong></p>
              <a href="#/veli/marka" className="btn secondary small" style={{ marginTop: 10 }}>Evde {unit} ver →</a>
            </section>
          )}
          <section className="card">
            <h3>Okulda şu an</h3>
            <NowNext items={state.schedule} />
          </section>
        </div>
      </div>
    </div>
  );
}

function Routines() {
  const { state, actions } = useStore();
  const [active, setActive] = useState(state.routines[0]?.id);
  const [editing, setEditing] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customIcon, setCustomIcon] = useState('⭐');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newIcon, setNewIcon] = useState(ROUTINE_ICONS[3]);
  const r = state.routines.find((x) => x.id === active) ?? state.routines[0];

  const saveRoutine = (patch: Partial<Routine>) => actions.setRoutines(state.routines.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
  const setSteps = (steps: RoutineStep[]) => saveRoutine({ steps });
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (!r || j < 0 || j >= r.steps.length) return;
    const n = [...r.steps];
    [n[i], n[j]] = [n[j], n[i]];
    setSteps(n);
  };
  const addStep = (icon: string, title: string) => setSteps([...r.steps, { id: uid(), icon, title, done: false }]);
  const createRoutine = () => {
    const id = uid();
    actions.setRoutines([...state.routines, { id, title: newTitle.trim(), icon: newIcon, steps: [] }]);
    setActive(id); setCreating(false); setNewTitle(''); setEditing(true);
  };
  const deleteRoutine = () => {
    if (!confirm(`“${r.title}” rutini silinsin mi?`)) return;
    const rest = state.routines.filter((x) => x.id !== r.id);
    actions.setRoutines(rest);
    setActive(rest[0]?.id); setEditing(false);
  };

  const nextIdx = r ? r.steps.findIndex((s) => !s.done) : -1;
  const doneCount = r ? r.steps.filter((s) => s.done).length : 0;

  return (
    <div className="stack">
      <div className="row" role="group" aria-label="Rutin seçin">
        {state.routines.map((x) => (
          <button key={x.id} className="chip" aria-pressed={x.id === r?.id} onClick={() => setActive(x.id)} style={{ fontSize: '1rem', padding: '8px 16px' }}>
            <span aria-hidden>{x.icon}</span> {x.title}
          </button>
        ))}
        <button className="chip" onClick={() => setCreating((c) => !c)} style={{ fontSize: '1rem', padding: '8px 16px' }}>+ Yeni rutin</button>
      </div>

      {creating && (
        <div className="card stack">
          <h3 style={{ margin: 0 }}>Yeni rutin</h3>
          <div className="field">
            <label htmlFor="new-routine">Rutin adı</label>
            <input id="new-routine" type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="ör. Parktan eve dönüş" />
          </div>
          <div className="row" role="group" aria-label="Rutin simgesi">
            {ROUTINE_ICONS.map((ic) => <button key={ic} className="chip" aria-pressed={ic === newIcon} onClick={() => setNewIcon(ic)} style={{ fontSize: '1.2rem' }}>{ic}</button>)}
          </div>
          <div className="row">
            <button className="btn home" disabled={!newTitle.trim()} onClick={createRoutine}>Oluştur ve adım ekle</button>
            <button className="btn ghost" onClick={() => setCreating(false)}>Vazgeç</button>
          </div>
        </div>
      )}

      {!r ? (
        <p className="muted">Henüz rutin yok. “+ Yeni rutin” ile başlayın.</p>
      ) : (
        <div className="card stack">
          <div className="row between">
            {editing ? (
              <input type="text" aria-label="Rutin adı" value={r.title} onChange={(e) => saveRoutine({ title: e.target.value })} style={{ maxWidth: 360, fontWeight: 700, fontSize: '1.1rem' }} />
            ) : (
              <h2 style={{ margin: 0 }}>{r.icon} {r.title}</h2>
            )}
            <div className="row">
              {!editing && <button className="btn ghost small" onClick={() => setSteps(r.steps.map((s) => ({ ...s, done: false })))}>Baştan başla</button>}
              <button className="btn secondary small" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>{editing ? 'Düzenlemeyi bitir' : '✎ Düzenle'}</button>
            </div>
          </div>
          {!editing && r.steps.length > 0 && (
            <div className="progress" aria-label={`${doneCount} / ${r.steps.length} adım`}><div style={{ width: `${(doneCount / r.steps.length) * 100}%`, background: 'var(--home)' }} /></div>
          )}
          {r.steps.length === 0 && <p className="muted" style={{ margin: 0 }}>Bu rutinde henüz adım yok. Aşağıdan adım ekleyin.</p>}
          <ol className="steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {r.steps.map((s, i) => (
              <li key={s.id}>
                {editing ? (
                  <div className="step-card" style={{ cursor: 'default' }}>
                    <span className="n">{i + 1}</span>
                    <span className="ico" aria-hidden>{s.icon}</span>
                    <input type="text" aria-label={`${i + 1}. adım adı`} value={s.title} style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 700 }}
                      onChange={(e) => setSteps(r.steps.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
                    <div className="row step-edit-btns" style={{ justifyContent: 'center', gap: 2, flexWrap: 'nowrap' }}>
                      <button className="btn ghost small" aria-label="Öne al" onClick={() => move(i, -1)}>◀</button>
                      <button className="btn ghost small" aria-label="Sil" onClick={() => setSteps(r.steps.filter((x) => x.id !== s.id))}>🗑</button>
                      <button className="btn ghost small" aria-label="Sona al" onClick={() => move(i, 1)}>▶</button>
                    </div>
                  </div>
                ) : (
                  <button className={`step-card ${s.done ? 'done' : ''} ${i === nextIdx ? 'next' : ''}`} style={{ width: '100%' }} aria-pressed={s.done}
                    onClick={() => setSteps(r.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}>
                    <span className="n">{i + 1}</span>
                    {s.done && <span className="check-badge" aria-hidden>✓</span>}
                    <span className="ico" aria-hidden>{s.icon}</span>
                    <strong>{s.title}</strong>
                    {s.done ? <span className="small" style={{ color: 'var(--sage-800)', fontWeight: 700 }}>bitti</span>
                      : i === nextIdx && <span className="small" style={{ color: 'var(--home-700)', fontWeight: 700 }}>sıradaki</span>}
                  </button>
                )}
              </li>
            ))}
          </ol>
          {!editing && r.steps.length > 0 && nextIdx === -1 && <p className="center" style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--sage-800)' }}>🎉 Aferin! Rutin tamamlandı.</p>}

          {editing && (
            <div className="stack" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
              <h4 style={{ margin: 0 }}>Adım ekle</h4>
              <div className="row">
                {ROUTINE_STEP_ICONS.map((x) => (
                  <button key={x.title} className="chip" onClick={() => addStep(x.icon, x.title)}><span aria-hidden>{x.icon}</span> {x.title}</button>
                ))}
              </div>
              <div className="row" style={{ alignItems: 'flex-end' }}>
                <div className="field" style={{ flex: '0 0 90px' }}>
                  <label htmlFor="custom-icon">Simge</label>
                  <input id="custom-icon" type="text" value={customIcon} maxLength={4} onChange={(e) => setCustomIcon(e.target.value)} style={{ textAlign: 'center', fontSize: '1.2rem' }} />
                </div>
                <div className="field" style={{ flex: 1, minWidth: 180 }}>
                  <label htmlFor="custom-step">Kendi adımınız</label>
                  <input id="custom-step" type="text" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="ör. Kediyi besle" />
                </div>
                <button className="btn home" disabled={!customTitle.trim()} onClick={() => { addStep(customIcon.trim() || '⭐', customTitle.trim()); setCustomTitle(''); }}>Ekle</button>
              </div>
              <p className="small muted" style={{ margin: 0 }}>4-7 yaş için 4-6 adım önerilir; çok uzun rutinler takibi zorlaştırır.</p>
              <div><button className="btn danger small" onClick={deleteRoutine}>Bu rutini sil</button></div>
            </div>
          )}
        </div>
      )}
      <Notice kind="calm" title="Rutin kartlarını kullanma">
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>Kartları çocukla birlikte, her gün aynı sırayla kullanın.</li>
          <li>Her adım bitince kartı çocuğun kendisinin işaretlemesine izin verin.</li>
          <li>Ekrandan göstermek yerine kartların çıktısını alıp göz hizasına asmak, ekran süresini azaltır.</li>
        </ul>
        <button className="btn secondary small" onClick={() => window.print()} style={{ marginTop: 8 }}>🖨 Yazdır</button>
      </Notice>
    </div>
  );
}

function Tips() {
  return (
    <div className="stack">
      <Notice kind="calm">
        <p>Tutum önerileri, zor anlar için adımlar ve evde yapabileceğiniz 15 etkinlik için <a href="#/veli-rehberi"><strong>Veli rehberi</strong></a> sayfasına göz atın.</p>
      </Notice>
      <div className="grid grid-2">
        {COMMUNICATION_TIPS.map((t) => (
          <article key={t.title} className="card tip">
            <h3 style={{ margin: 0 }}><span aria-hidden>{t.icon}</span> {t.title}</h3>
            <p style={{ margin: 0 }}>{t.body}</p>
            <div className="ex">
              <div className="avoid"><span className="small">Bunu değil:</span><br />{t.example.avoid}</div>
              <div className="prefer"><span className="small">Bunu deneyin:</span><br />{t.example.prefer}</div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ParentPage({ tab = 'ozet' }: { tab?: string }) {
  const { state } = useStore();
  const child = state.children.find((c) => c.id === state.parentChildId)!;
  const active = TABS.some((t) => t.id === tab) ? tab : 'ozet';
  return (
    <div className="container">
      <div className="page-head">
        <div>
          <p className="small muted" style={{ fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>🏠 Veli Modülü</p>
          <h1 style={{ margin: 0 }}>{child.avatar} {child.name} · Aile alanı</h1>
        </div>
      </div>
      <Tabs base="veli" items={TABS} active={active} />
      {active === 'ozet' && <Summary />}
      {active === 'marka' && (
        <div className="stack">
          <TokenBoard childId={child.id} setting="ev" canEditGoal={false} />
          <NotDiagnosticNotice compact />
        </div>
      )}
      {active === 'rutinler' && <Routines />}
      {active === 'ipuclari' && <Tips />}
    </div>
  );
}
