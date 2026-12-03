import { useEffect, useState } from 'react';
import { isToday, roundTokens, useStore } from '../store';
import type { Child, Goal, RewardStyle, Setting, TokenEvent } from '../types';
import { GOAL_PRESETS } from '../data/mock';
import { Dialog, Notice } from './ui';

const PRAISES = ['Aferin!', 'Harikasın!', 'Çok güzel!', 'Bravo!', 'Süpersin!'];
const STICKERS = ['🌼', '🐞', '🦋', '🍀', '🌈', '🐳', '🍓', '🌻', '🐥', '🍄', '🐝', '🌙', '🦔', '🐌', '🌷'];
const COLORS: Record<Setting, string> = { okul: '#5e8a66', ev: '#c4895c' };

function Jar({ tokens, target, lastId }: { tokens: TokenEvent[]; target: number; lastId?: string }) {
  const perRow = 5;
  const r = 15;
  return (
    <svg className="jar" viewBox="0 0 220 260" role="img" aria-label={`Kavanozda ${tokens.length} / ${target} bilye`}>
      <rect x="62" y="6" width="96" height="22" rx="6" fill="#c9b79a" />
      <path d="M70 28 h80 v14 c40 6 50 22 50 50 v136 c0 18 -12 26 -30 26 h-120 c-18 0 -30 -8 -30 -26 v-136 c0 -28 10 -44 50 -50 z" fill="#eef4f1" stroke="#9fb7a3" strokeWidth="3" />
      {Array.from({ length: target }).map((_, i) => {
        const row = Math.floor(i / perRow);
        const col = i % perRow;
        const cx = 50 + col * 30 + (row % 2) * 6;
        const cy = 226 - row * 30;
        const t = tokens[i];
        return t ? (
          <g key={t.id} className={t.id === lastId ? 'drop' : undefined}>
            <circle cx={cx} cy={cy} r={r} fill={COLORS[t.setting]} />
            <circle cx={cx - 5} cy={cy - 5} r={4} fill="#fff" opacity="0.55" />
          </g>
        ) : (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#c7d5c9" strokeDasharray="3 4" />
        );
      })}
      <path d="M40 80 c-6 30 -6 100 0 140" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.7" fill="none" />
    </svg>
  );
}

function Slots({ tokens, target, style, lastId }: { tokens: TokenEvent[]; target: number; style: RewardStyle; lastId?: string }) {
  return (
    <div className="token-grid" role="img" aria-label={`${tokens.length} / ${target} ${style === 'yildiz' ? 'yıldız' : 'çıkartma'}`}>
      {Array.from({ length: target }).map((_, i) => {
        const t = tokens[i];
        return (
          <div key={i} className={`token-slot ${t ? `filled ${t.setting}` : ''} ${t?.id === lastId ? 'pop' : ''}`}>
            {t ? (style === 'yildiz' ? '⭐' : STICKERS[i % STICKERS.length]) : ''}
          </div>
        );
      })}
    </div>
  );
}

function GoalEditor({ child, goal, onClose }: { child: Child; goal?: Goal; onClose: () => void }) {
  const { actions } = useStore();
  const [title, setTitle] = useState(goal?.title ?? GOAL_PRESETS[0].title);
  const [icon, setIcon] = useState(goal?.icon ?? GOAL_PRESETS[0].icon);
  const [target, setTarget] = useState(Math.min(goal?.target ?? 8, 10));
  const [praise, setPraise] = useState(goal?.praise ?? GOAL_PRESETS[0].praise);
  const [praiseParent, setPraiseParent] = useState(goal?.praiseParent ?? GOAL_PRESETS[0].praiseParent);
  const [reward, setReward] = useState(goal?.reward ?? '');
  return (
    <Dialog title={`${child.name} için hedef davranış`} onClose={onClose}>
      <div className="stack">
        <Notice kind="calm">
          <p>4-7 yaşta <strong>tek ve basit</strong> bir hedef önerilir. Hedef olumlu ve gözlenebilir biçimde yazılmalı ("Koşma" değil, "Sınıfta yürümek").</p>
        </Notice>
        <div className="field">
          <span style={{ fontWeight: 600 }}>Hazır hedefler</span>
          <div className="row">
            {GOAL_PRESETS.map((p) => (
              <button key={p.title} className="chip" aria-pressed={title === p.title} onClick={() => { setTitle(p.title); setIcon(p.icon); setPraise(p.praise); setPraiseParent(p.praiseParent); }}>
                <span aria-hidden>{p.icon}</span> {p.title}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="goal-title">Hedef davranış</label>
          <input id="goal-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="goal-target">Kavanoz kaç bilyede dolsun? ({target})</label>
          <input id="goal-target" type="range" min={5} max={10} value={target} onChange={(e) => setTarget(+e.target.value)} />
          <span className="small muted">Küçük çocuklar için kısa sürede dolan kavanoz motivasyonu korur (5-10 bilye).</span>
        </div>
        <div className="field">
          <label htmlFor="goal-praise">Övgü cümlesi — davranışı adlandırın</label>
          <input id="goal-praise" type="text" placeholder="ör. Sıranı beklediğin için" value={praise} onChange={(e) => setPraise(e.target.value)} />
          <span className="small muted">Bilye verilirken şöyle görünür: “Aferin {child.name}! {praise.trim() || 'Sıranı beklediğin için'} bir bilye.”</span>
        </div>
        <div className="field">
          <label htmlFor="goal-praise-parent">Veli özetinde nasıl görünsün?</label>
          <input id="goal-praise-parent" type="text" placeholder="ör. sırasını beklediği için" value={praiseParent} onChange={(e) => setPraiseParent(e.target.value)} />
          <span className="small muted">Örnek: “Bugün {child.name}, {praiseParent.trim() || 'sırasını beklediği için'} okulda 2 bilye kazandı.”</span>
        </div>
        <div className="field">
          <label htmlFor="goal-reward">Kavanoz dolunca kararlaştırılan küçük ödül</label>
          <input id="goal-reward" type="text" placeholder="ör. Parkta 10 dakika fazladan oyun" value={reward} onChange={(e) => setReward(e.target.value)} />
          <span className="small muted">Ekran süresi yerine birlikte yapılan etkinlikler önerilir.</span>
        </div>
        {goal && goal.title !== title && <Notice kind="info"><p>Hedef değiştiği için yeni ve boş bir kavanoz başlayacak.</p></Notice>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onClose}>Vazgeç</button>
          <button className="btn" disabled={!title.trim()} onClick={() => { actions.setGoal(child.id, { title: title.trim(), icon, target, reward: reward.trim(), praise: praise.trim(), praiseParent: praiseParent.trim() }); onClose(); }}>Kaydet</button>
        </div>
      </div>
    </Dialog>
  );
}

export function TokenBoard({ childId, setting, canEditGoal }: { childId: string; setting: Setting; canEditGoal: boolean }) {
  const { state, actions } = useStore();
  const child = state.children.find((c) => c.id === childId)!;
  const goal = state.goals.find((g) => g.childId === childId);
  const tokens = roundTokens(state.tokens, goal);
  const style = state.settings.rewardStyle;
  const [last, setLast] = useState<TokenEvent | null>(null);
  const [praise, setPraise] = useState('');
  const [editing, setEditing] = useState(false);

  // "Yanlışlıkla eklendi" geri alma penceresi: 10 sn
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), 10000);
    return () => clearTimeout(t);
  }, [last]);
  useEffect(() => { setLast(null); setPraise(''); }, [childId]);

  if (!goal) {
    return (
      <div className="card center stack">
        <div style={{ fontSize: '2.5rem' }} aria-hidden>🫙</div>
        <h3>{child.name} için henüz hedef yok</h3>
        {canEditGoal ? (
          <>
            <p className="muted">Tek ve basit bir hedef davranış seçerek başlayın.</p>
            <div><button className="btn" onClick={() => setEditing(true)}>Hedef seç</button></div>
          </>
        ) : (
          <p className="muted">Hedef, öğretmenle birlikte belirlenir. Öğretmen hedef seçtiğinde burada görünecek.</p>
        )}
        {editing && <GoalEditor child={child} onClose={() => setEditing(false)} />}
      </div>
    );
  }

  const full = tokens.length >= goal.target;
  const todayOkul = tokens.filter((t) => isToday(t.at) && t.setting === 'okul').length;
  const todayEv = tokens.filter((t) => isToday(t.at) && t.setting === 'ev').length;
  const unit = style === 'bilye' ? 'bilye' : style === 'yildiz' ? 'yıldız' : 'çıkartma';

  const give = () => {
    const t = actions.addToken(goal, setting);
    setLast(t);
    const word = PRAISES[Math.floor(Math.random() * PRAISES.length)].replace('!', '');
    if (tokens.length + 1 >= goal.target) setPraise(`Kavanozun doldu, ${child.name}! 🎉`);
    else if (goal.praise) setPraise(`${word} ${child.name}! ${goal.praise} bir ${unit}.`);
    else setPraise(`${word} ${child.name}! Bir ${unit} kazandın.`);
  };

  return (
    <div className="grid grid-2">
      <div className="card stack">
        <div className="row between">
          <div className="row">
            <span style={{ fontSize: '2rem' }} aria-hidden>{goal.icon}</span>
            <div>
              <div className="small muted">Ortak hedef (okul + ev)</div>
              <h3 style={{ margin: 0 }}>{goal.title}</h3>
            </div>
          </div>
          {canEditGoal && <button className="btn secondary small" onClick={() => setEditing(true)}>Hedefi düzenle</button>}
        </div>

        <div className="jar-wrap">
          {style === 'bilye' ? <Jar tokens={tokens} target={goal.target} lastId={last?.id} /> : <Slots tokens={tokens} target={goal.target} style={style} lastId={last?.id} />}
        </div>
        <div className="legend" aria-hidden>
          <span><i style={{ background: COLORS.okul }} />Okulda</span>
          <span><i style={{ background: COLORS.ev }} />Evde</span>
        </div>
        <p className="center" style={{ fontWeight: 700, margin: 0 }}>{tokens.length} / {goal.target} {unit}</p>
        <div className="praise" aria-live="polite">{praise}</div>

        {full ? (
          <div className="stack center">
            <Notice kind="calm" icon="🎉" title="Kavanoz doldu!">
              <p>Kararlaştırılan ödül: <strong>{goal.reward || 'Birlikte küçük bir kutlama'}</strong>. Ödülü gecikmeden verin.</p>
            </Notice>
            <div><button className="btn" onClick={() => { actions.newRound(goal.id); setPraise(''); }}>Yeni kavanoza başla</button></div>
          </div>
        ) : (
          <button className={`btn big ${setting === 'ev' ? 'home' : ''}`} onClick={give}>
            {style === 'bilye' ? <span className="btn-marble" aria-hidden /> : <span aria-hidden>{style === 'yildiz' ? '⭐' : '🌼'}</span>}
            {setting === 'okul' ? 'Okulda' : 'Evde'} {unit} ver
          </button>
        )}
        {last && (
          <button className="btn ghost small" onClick={() => { actions.undoToken(last.id); setLast(null); setPraise(''); }}>
            ↶ Yanlışlıkla eklendi — geri al
          </button>
        )}
      </div>

      <div className="stack">
        <div className="card">
          <h3>Bugün</h3>
          <div className="row">
            <span className="tag okul">Okulda: {todayOkul} {unit}</span>
            <span className="tag ev">Evde: {todayEv} {unit}</span>
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>
            Okul ve ev aynı kavanozu doldurur. {setting === 'okul' ? 'Veli görünümü' : 'Öğretmen görünümü'} bu kavanozu anında görür.
          </p>
        </div>
        <div className="card">
          <h3>Ödül simgesi</h3>
          <div className="row" role="group" aria-label="Ödül simgesi">
            {([['bilye', '🫙 Bilye kavanozu'], ['yildiz', '⭐ Yıldız'], ['cikartma', '🌼 Çıkartma']] as const).map(([v, l]) => (
              <button key={v} className="chip" aria-pressed={style === v} onClick={() => actions.setSettings({ rewardStyle: v })}>{l}</button>
            ))}
          </div>
        </div>
        <Notice kind="calm" title="Marka sistemi ilkeleri">
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li><strong>Anında</strong> verin: davranıştan hemen sonra, açıklayarak ("Sıranı beklediğin için").</li>
            <li>Kazanılan marka <strong>geri alınmaz</strong>, ceza olarak kullanılmaz.</li>
            <li>Bu yaşta puan değil, <strong>görsel simge</strong> (bilye, yıldız, çıkartma) kullanılır.</li>
            <li>Okulda ve evde <strong>aynı hedef</strong>, aynı dil.</li>
          </ul>
        </Notice>
      </div>
      {editing && <GoalEditor child={child} goal={goal} onClose={() => setEditing(false)} />}
    </div>
  );
}
