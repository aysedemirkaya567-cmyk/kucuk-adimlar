import { useMemo, useState } from 'react';
import { useStore } from '../../store';
import type { AudioNote, Setting } from '../../types';
import { ABC_BEFORE, ABC_HELPED, OBS_TAGS, QUICK_NOTES, abcToText } from '../../data/content';
import { VoiceRecorder, AudioPlayer } from '../../components/VoiceRecorder';
import { ConsentDialog } from '../../components/ConsentDialog';
import { Notice, fmtDay, fmtTime } from '../../components/ui';

export function Journal() {
  const { state, actions } = useStore();
  const child = state.children.find((c) => c.id === state.selectedChildId)!;

  const [mode, setMode] = useState<'yapili' | 'serbest'>('yapili');
  const [text, setText] = useState('');
  const [once, setOnce] = useState('');
  const [davranis, setDavranis] = useState('');
  const [yardim, setYardim] = useState('');
  const [setting, setSetting] = useState<Setting>('okul');
  const [tags, setTags] = useState<string[]>([]);
  const [audio, setAudio] = useState<AudioNote | undefined>();
  const [share, setShare] = useState(false);
  const [filter, setFilter] = useState<'hepsi' | Setting>('hepsi');
  const [consentOpen, setConsentOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const list = useMemo(
    () => state.observations.filter((o) => o.childId === child.id && (filter === 'hepsi' || o.setting === filter)).sort((a, b) => b.at.localeCompare(a.at)),
    [state.observations, child.id, filter],
  );
  const groups = useMemo(() => {
    const m = new Map<string, typeof list>();
    list.forEach((o) => {
      const k = fmtDay(o.at);
      m.set(k, [...(m.get(k) ?? []), o]);
    });
    return [...m.entries()];
  }, [list]);

  const append = (set: (fn: (t: string) => string) => void, q: string) => set((t) => (t ? `${t} ${q}` : q));
  const mainText = mode === 'yapili' ? davranis : text;
  const canSave = !!(mainText.trim() || audio);
  const save = () => {
    const abc = mode === 'yapili'
      ? { once: once.trim(), davranis: davranis.trim() || audio?.transcript?.trim() || '(Sesli not)', yardim: yardim.trim() }
      : undefined;
    actions.addObservation({
      childId: child.id,
      setting,
      author: 'Öğretmen',
      text: abc ? abcToText(abc) : text.trim() || audio?.transcript || '(Sesli not)',
      abc,
      tags,
      audio,
      shareWithParent: share,
    });
    setText(''); setOnce(''); setDavranis(''); setYardim(''); setTags([]); setAudio(undefined); setShare(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="grid split">
      <section className="card stack" aria-labelledby="new-obs">
        <h2 id="new-obs">Hızlı gözlem notu — {child.avatar} {child.name}</h2>
        <p className="small muted" style={{ marginTop: -6 }}>Puan yok; kısa, tarafsız ve davranışı anlatan cümleler. Üç adım: öncesinde ne oldu, ne yaptı, ne yardımcı oldu.</p>

        <div className="row" role="group" aria-label="Ortam">
          <button className="chip" aria-pressed={setting === 'okul'} onClick={() => setSetting('okul')}>🏫 Okul</button>
          <button className="chip" aria-pressed={setting === 'ev'} onClick={() => setSetting('ev')}>🏠 Ev (veliden aktarılan)</button>
        </div>

        <div className="row" role="group" aria-label="Not biçimi">
          <span className="small muted">Not biçimi:</span>
          <button className="chip" aria-pressed={mode === 'yapili'} onClick={() => setMode('yapili')}>3 adımlı</button>
          <button className="chip" aria-pressed={mode === 'serbest'} onClick={() => setMode('serbest')}>Serbest not</button>
        </div>

        {mode === 'yapili' ? (
          <div className="stack abc-steps">
            <div className="field">
              <label htmlFor="abc-once"><span className="abc-num">1</span> Öncesinde ne oldu? <span className="muted small">(ortam, etkinlik)</span></label>
              <div className="row">
                {ABC_BEFORE.map((q) => <button key={q} className="chip" onClick={() => setOnce(q)}>{q}</button>)}
              </div>
              <input id="abc-once" type="text" value={once} onChange={(e) => setOnce(e.target.value)} placeholder="ör. Serbest oyundan toplanmaya geçişte" />
            </div>
            <div className="field">
              <label htmlFor="abc-davranis"><span className="abc-num">2</span> Ne yaptı? <span className="muted small">(gözlenen davranış — zorunlu)</span></label>
              <div className="row">
                {QUICK_NOTES.map((q) => <button key={q} className="chip" onClick={() => append(setDavranis, q)}>+ {q}</button>)}
              </div>
              <textarea id="abc-davranis" value={davranis} onChange={(e) => setDavranis(e.target.value)} placeholder="ör. Oyunu bırakmakta zorlandı, sonra toplanmaya katıldı." style={{ minHeight: 70 }} />
            </div>
            <div className="field">
              <label htmlFor="abc-yardim"><span className="abc-num">3</span> Ne yardımcı oldu? <span className="muted small">(işe yarayan destek)</span></label>
              <div className="row">
                {ABC_HELPED.map((q) => <button key={q} className="chip" onClick={() => setYardim(q)}>{q}</button>)}
              </div>
              <input id="abc-yardim" type="text" value={yardim} onChange={(e) => setYardim(e.target.value)} placeholder="ör. Geri sayım sayacı" />
            </div>
          </div>
        ) : (
          <>
            <div className="field">
              <span style={{ fontWeight: 600, fontSize: '0.93rem' }}>Hazır cümleler</span>
              <div className="row">
                {QUICK_NOTES.map((q) => (
                  <button key={q} className="chip" onClick={() => append(setText, q)}>+ {q}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="obs-text">Not</label>
              <textarea id="obs-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="ör. Bugün sıra beklerken zorlandı; önceden hatırlatınca bekledi." />
            </div>
          </>
        )}

        <div className="field">
          <span style={{ fontWeight: 600, fontSize: '0.93rem' }}>Etiketler</span>
          <div className="row">
            {OBS_TAGS.map((t) => (
              <button key={t} className="chip" aria-pressed={tags.includes(t)} onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}>{t}</button>
            ))}
          </div>
        </div>

        <div className="field">
          <span style={{ fontWeight: 600, fontSize: '0.93rem' }}>Sesli not</span>
          {child.consent.audio ? (
            <>
              <VoiceRecorder value={audio} onChange={setAudio} />
              <p className="small muted" style={{ margin: 0 }}>
                🔒 Veli açık rızası kayıtlı ({child.consent.date ? new Date(child.consent.date).toLocaleDateString('tr-TR') : '—'}). Çocuğun değil, kendi gözleminizi kaydedin.
              </p>
            </>
          ) : (
            <Notice kind="warn" icon="🔒" title="Açık rıza kaydı yok">
              <p>{child.name} için velinin açık rızası kaydedilmediğinden sesli not alınamaz. Yazılı not ekleyebilirsiniz.</p>
              <button className="btn secondary small" onClick={() => setConsentOpen(true)}>Rıza bilgisini kaydet</button>
            </Notice>
          )}
        </div>

        <label className="check">
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
          Veli günlük özetinde paylaş <span className="muted small">(olumlu ve kısa notlar önerilir)</span>
        </label>

        <div className="row">
          <button className="btn" disabled={!canSave} onClick={save}>Notu kaydet</button>
          <span aria-live="polite" className="small" style={{ color: 'var(--sage-800)', fontWeight: 600 }}>{saved ? '✓ Kaydedildi' : ''}</span>
        </div>
      </section>

      <section className="stack" aria-labelledby="obs-list">
        <div className="row between">
          <h2 id="obs-list" style={{ margin: 0 }}>Gözlem günlüğü</h2>
          <div className="row" role="group" aria-label="Filtre">
            {(['hepsi', 'okul', 'ev'] as const).map((f) => (
              <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === 'hepsi' ? 'Tümü' : f === 'okul' ? 'Okul' : 'Ev'}
              </button>
            ))}
          </div>
        </div>
        {groups.length === 0 && <p className="muted">Henüz not yok.</p>}
        {groups.map(([day, items]) => (
          <div key={day} className="stack">
            <h3 className="small muted" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', margin: '8px 0 0' }}>{day}</h3>
            {items.map((o) => (
              <article key={o.id} className={`obs ${o.setting}`}>
                <div className="obs-meta">
                  <strong>{fmtTime(o.at)}</strong>
                  <span className={`tag ${o.setting}`}>{o.setting === 'okul' ? 'Okul' : 'Ev'}</span>
                  <span>{o.author}</span>
                  {o.tags.map((t) => <span key={t} className="tag">#{t}</span>)}
                  {o.shareWithParent && <span className="tag" title="Veli özetinde görünür">👪 paylaşıldı</span>}
                </div>
                {o.abc ? (
                  <dl className="abc-view">
                    {o.abc.once && <><dt>Öncesinde</dt><dd>{o.abc.once}</dd></>}
                    <dt>Ne yaptı</dt><dd>{o.abc.davranis}</dd>
                    {o.abc.yardim && <><dt>Yardımcı olan</dt><dd>{o.abc.yardim}</dd></>}
                  </dl>
                ) : (
                  <p style={{ margin: 0 }}>{o.text}</p>
                )}
                {o.audio && (
                  <div className="audio-box">
                    <AudioPlayer audio={o.audio} />
                    {o.audio.transcript && <p className="small muted" style={{ margin: '6px 0 0' }}>📝 {o.audio.transcript}</p>}
                  </div>
                )}
                <div className="row" style={{ marginTop: 6 }}>
                  <button className="btn ghost small" onClick={() => actions.updateObservation(o.id, { shareWithParent: !o.shareWithParent })}>
                    {o.shareWithParent ? 'Paylaşımı kaldır' : 'Veliyle paylaş'}
                  </button>
                  <button className="btn ghost small" onClick={() => confirm('Bu not silinsin mi?') && actions.deleteObservation(o.id)}>Sil</button>
                </div>
              </article>
            ))}
          </div>
        ))}
      </section>
      {consentOpen && <ConsentDialog child={child} onClose={() => setConsentOpen(false)} />}
    </div>
  );
}
