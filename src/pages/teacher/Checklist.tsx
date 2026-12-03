import { useStore } from '../../store';
import { emptyChecklist } from '../../data/mock';
import { CHECKLIST_ITEMS, GROUP_LABELS, type ChecklistGroup } from '../../data/content';
import type { Duration, Frequency, Setting } from '../../types';
import { DsmNotice, NotDiagnosticNotice, Notice } from '../../components/ui';

const FREQ: { v: Frequency; l: string }[] = [
  { v: 'yok', l: 'Gözlenmedi' },
  { v: 'bazen', l: 'Bazen' },
  { v: 'sik', l: 'Sık' },
];

function Seg({ value, setting, onChange, label }: { value: Frequency; setting: Setting; onChange: (f: Frequency) => void; label: string }) {
  return (
    <div className={`seg ${setting}`} role="group" aria-label={label}>
      {FREQ.map((f) => (
        <button key={f.v} aria-pressed={value === f.v} onClick={() => onChange(f.v)}>{f.l}</button>
      ))}
    </div>
  );
}

export function Checklist() {
  const { state, actions } = useStore();
  const child = state.children.find((c) => c.id === state.selectedChildId)!;
  const cl = state.checklists[child.id] ?? emptyChecklist();

  const setFreq = (id: string, setting: Setting, f: Frequency) =>
    actions.updateChecklist(child.id, (c) => ({ ...c, entries: { ...c.entries, [id]: { ...c.entries[id], [setting]: f } } }));
  const setDuration = (d: Duration) => actions.updateChecklist(child.id, (c) => ({ ...c, duration: d }));
  const setStrengths = (v: string) => actions.updateChecklist(child.id, (c) => ({ ...c, strengths: v }));
  const strengths = cl.strengths ?? '';

  const both = CHECKLIST_ITEMS.filter((i) => cl.entries[i.id]?.okul === 'sik' && cl.entries[i.id]?.ev === 'sik');
  const onlyOne = CHECKLIST_ITEMS.filter((i) => {
    const e = cl.entries[i.id];
    return e && (e.okul === 'sik') !== (e.ev === 'sik');
  });
  const persistentBoth = cl.duration === 'alti-ay-ve-uzeri' && both.length > 0;

  return (
    <div className="stack">
      <NotDiagnosticNotice />
      <DsmNotice />

      <div className="card stack">
        <div className="row between">
          <h2 style={{ margin: 0 }}>Gözlem kontrol listesi — {child.avatar} {child.name}</h2>
          {cl.updatedAt && <span className="small muted">Son güncelleme: {new Date(cl.updatedAt).toLocaleDateString('tr-TR')}</span>}
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Her madde için davranışı okulda ve evde ne sıklıkla gözlediğinizi işaretleyin. Ev sütununu veli görüşmesinde <strong>veliyle birlikte</strong> doldurun.
          Sonuç olarak puan veya etiket üretilmez; yalnızca iki ortamın karşılaştırması gösterilir.
        </p>

        {(Object.keys(GROUP_LABELS) as ChecklistGroup[]).map((g) => (
          <div key={g}>
            <h3 style={{ marginTop: 16 }}>{GROUP_LABELS[g]}</h3>
            <table className="cl-table">
              <colgroup><col style={{ width: '44%' }} /><col style={{ width: '22%' }} /><col style={{ width: '22%' }} /><col style={{ width: '12%' }} /></colgroup>
              <thead>
                <tr><th>Davranış</th><th>🏫 Okul</th><th>🏠 Ev</th><th></th></tr>
              </thead>
              <tbody>
                {CHECKLIST_ITEMS.filter((i) => i.group === g).map((i) => {
                  const e = cl.entries[i.id] ?? { okul: 'yok', ev: 'yok' };
                  return (
                    <tr key={i.id}>
                      <td>{i.text}</td>
                      <td data-label="Okul"><Seg value={e.okul} setting="okul" label={`${i.text} — okul`} onChange={(f) => setFreq(i.id, 'okul', f)} /></td>
                      <td data-label="Ev"><Seg value={e.ev} setting="ev" label={`${i.text} — ev`} onChange={(f) => setFreq(i.id, 'ev', f)} /></td>
                      <td>{e.okul === 'sik' && e.ev === 'sik' && <span className="both-mark">iki ortamda da</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}

        <div className="field" style={{ marginTop: 12 }}>
          <span style={{ fontWeight: 600 }}>Bu davranışları ne zamandır gözlemliyorsunuz?</span>
          <div className="row" role="group" aria-label="Süre">
            {([['alti-aydan-az', '6 aydan kısa'], ['alti-ay-ve-uzeri', '6 ay ve daha uzun'], ['emin-degilim', 'Emin değilim']] as const).map(([v, l]) => (
              <button key={v} className="chip" aria-pressed={cl.duration === v} onClick={() => setDuration(v)}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <section className="card stack" aria-labelledby="strengths">
        <h2 id="strengths" style={{ margin: 0 }}>🌱 Güçlü yönler ve ilgi alanları</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Zorlandığı alanların yanında neleri iyi yaptığını ve nelerden hoşlandığını da yazın. Rehberlik servisine giden bilginin dengeli olmasını sağlar;
          destek planında da ilgi alanlarından yararlanılır.
        </p>
        <div className="row">
          {['Yaratıcı oyunlar kurar', 'Arkadaşlarına yardım eder', 'Müzik / ritim etkinliklerini sever', 'Hareketli oyunlarda çok istekli', 'Hayvanlara / doğaya ilgili', 'Yapı-inşa oyunlarında uzun süre kalır'].map((q) => (
            <button key={q} className="chip" onClick={() => setStrengths(strengths ? `${strengths.replace(/[.\s]*$/, '')}; ${q.toLocaleLowerCase('tr-TR')}.` : `${q}.`)}>+ {q}</button>
          ))}
        </div>
        <textarea aria-label="Güçlü yönler ve ilgi alanları" value={strengths} onChange={(e) => setStrengths(e.target.value)}
          placeholder="ör. Blok oyunlarında yaratıcı; hayvanlara çok ilgili; arkadaşlarına yardım etmeyi seviyor." style={{ minHeight: 80 }} />
      </section>

      <div className="card stack">
        <h2 style={{ margin: 0 }}>Okul – ev karşılaştırması</h2>
        <div className="grid grid-2">
          <div>
            <h3 className="small" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Her iki ortamda “sık” gözlenenler</h3>
            {both.length ? <ul>{both.map((i) => <li key={i.id}>{i.text}</li>)}</ul> : <p className="muted">Yok.</p>}
          </div>
          <div>
            <h3 className="small" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Yalnızca bir ortamda “sık” gözlenenler</h3>
            {onlyOne.length ? (
              <ul>{onlyOne.map((i) => <li key={i.id}>{i.text} <span className={`tag ${cl.entries[i.id].okul === 'sik' ? 'okul' : 'ev'}`}>{cl.entries[i.id].okul === 'sik' ? 'okul' : 'ev'}</span></li>)}</ul>
            ) : <p className="muted">Yok.</p>}
            <p className="small muted">Yalnızca bir ortamda görülen davranışlar çoğu zaman ortamın kendisiyle (kurallar, uyaran, yorgunluk) ilgilidir.</p>
          </div>
        </div>
      </div>

      <section className="card stack" style={{ borderColor: 'var(--sage)', background: 'var(--sage-50)' }} aria-labelledby="referral">
        <h2 id="referral" style={{ margin: 0 }}>🧭 Öneri: Birlikte değerlendirme</h2>
        {persistentBoth ? (
          <p>
            Bazı davranışlar <strong>6 aydan uzun süredir</strong> ve <strong>hem okulda hem evde</strong> gözleniyor. Bu, bir tanı anlamına gelmez.
            Gözlem notlarınızı ve bu karşılaştırmayı <strong>okul rehberlik servisi</strong> ile paylaşmanız; rehber öğretmenin uygun görmesi hâlinde
            ailenin <strong>çocuk ve ergen ruh sağlığı polikliniğine</strong> yönlendirilmesi önerilir.
          </p>
        ) : (
          <p>
            Şu an için en iyi adım gözlemlere <strong>devam etmek</strong>tir. Davranışlar 6 aydan uzun sürer ve iki ortamda da sürerse, notlarınızı
            <strong> okul rehberlik servisi</strong> ile paylaşın. Herhangi bir endişenizde rehberlik servisine her zaman danışabilirsiniz.
          </p>
        )}
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>Kesin tanıyı yalnızca çocuk ve ergen ruh sağlığı uzmanı koyar.</li>
          <li>Velilerle konuşurken etiket kullanmayın; gözlenen davranışları ve güçlü yönleri anlatın.</li>
          {strengths.trim() && <li>Paylaşırken güçlü yönlerle başlayın: <em>{strengths.trim()}</em></li>}
          <li>İşitme, görme, uyku ve aile içi değişiklikler gibi diğer nedenler uzmanca değerlendirilmelidir.</li>
        </ul>
        <div><a className="btn secondary" href="#/kaynaklar">Yönlendirme kaynaklarını gör</a></div>
      </section>

      <Notice kind="info" icon="🔒">
        <p>Bu liste sağlıkla ilgili hassas veri içerir (KVKK). Yalnızca rehberlik süreci için, veli bilgisi ve rızasıyla paylaşın.</p>
      </Notice>
    </div>
  );
}
