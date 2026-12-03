import { useState } from 'react';
import { useStore } from '../../store';
import { SCHEDULE_ICONS, uid } from '../../data/mock';
import { Notice } from '../../components/ui';
import type { ScheduleItem } from '../../types';

export function NowNext({ items, large = false }: { items: ScheduleItem[]; large?: boolean }) {
  const idx = items.findIndex((i) => !i.done);
  const now = items[idx];
  const next = idx >= 0 ? items[idx + 1] : undefined;
  if (!now) return <p className="center" style={{ fontSize: large ? '2rem' : '1.2rem', fontWeight: 700 }}>🎉 Günün tüm etkinlikleri tamamlandı!</p>;
  return (
    <div className="now-next" style={large ? { fontSize: '1.4rem' } : undefined}>
      <div className="panel now">
        <div className="label">Şimdi</div>
        <div className="ico" aria-hidden>{now.icon}</div>
        <div style={{ fontWeight: 800, fontSize: '1.3em' }}>{now.title}</div>
        {now.time && <div className="muted">{now.time}</div>}
      </div>
      <div className="arrow" aria-hidden>➜</div>
      <div className="panel">
        <div className="label">Sonra</div>
        <div className="ico" aria-hidden>{next?.icon ?? '🏁'}</div>
        <div style={{ fontWeight: 800, fontSize: '1.3em' }}>{next?.title ?? 'Gün biter'}</div>
        {next?.time && <div className="muted">{next.time}</div>}
      </div>
    </div>
  );
}

export function Schedule() {
  const { state, actions } = useStore();
  const items = state.schedule;
  const [editing, setEditing] = useState(false);
  const [show, setShow] = useState(false);
  const nowIdx = items.findIndex((i) => !i.done);

  const set = (next: ScheduleItem[]) => actions.setSchedule(next);
  const completeCurrent = () => nowIdx >= 0 && set(items.map((it, i) => (i === nowIdx ? { ...it, done: true } : it)));
  const undo = () => {
    const lastDone = nowIdx === -1 ? items.length - 1 : nowIdx - 1;
    if (lastDone >= 0) set(items.map((it, i) => (i === lastDone ? { ...it, done: false } : it)));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    set(n);
  };

  return (
    <div className="stack">
      <div className="card stack">
        <div className="row between">
          <h2 style={{ margin: 0 }}>Günün görsel programı</h2>
          <div className="row">
            <button className="btn secondary small" onClick={() => setShow(true)}>📺 Çocuklara göster</button>
            <button className="btn secondary small" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>{editing ? 'Düzenlemeyi bitir' : '✎ Düzenle'}</button>
          </div>
        </div>
        <NowNext items={items} />
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn" onClick={completeCurrent} disabled={nowIdx === -1}>✓ Bitti, sıradakine geç</button>
          <button className="btn ghost" onClick={undo}>↶ Geri al</button>
          <button className="btn ghost" onClick={() => set(items.map((i) => ({ ...i, done: false })))}>Günü baştan başlat</button>
        </div>
      </div>

      <div className="card">
        <h3>Günün akışı</h3>
        <ol className="sched" aria-label="Günlük akış" style={{ listStyle: 'none', margin: 0 }}>
          {items.map((it, i) => (
            <li key={it.id} className={`sched-item ${it.done ? 'done' : ''} ${i === nowIdx ? 'now' : ''}`} aria-current={i === nowIdx ? 'step' : undefined}>
              <div className="ico" aria-hidden>{it.icon}</div>
              <div className="ttl">{it.title}</div>
              {editing ? (
                <div className="stack" style={{ marginTop: 6 }}>
                  <input type="text" aria-label={`${it.title} saati`} value={it.time ?? ''} placeholder="saat" style={{ padding: '4px 6px', textAlign: 'center' }}
                    onChange={(e) => set(items.map((x) => (x.id === it.id ? { ...x, time: e.target.value } : x)))} />
                  <div className="row" style={{ justifyContent: 'center', gap: 4 }}>
                    <button className="btn ghost small" aria-label="Sola taşı" onClick={() => move(i, -1)}>◀</button>
                    <button className="btn ghost small" aria-label="Sil" onClick={() => set(items.filter((x) => x.id !== it.id))}>🗑</button>
                    <button className="btn ghost small" aria-label="Sağa taşı" onClick={() => move(i, 1)}>▶</button>
                  </div>
                </div>
              ) : (
                it.time && <div className="small muted">{it.time}</div>
              )}
            </li>
          ))}
        </ol>
        {editing && (
          <div className="stack" style={{ marginTop: 12 }}>
            <h4 style={{ margin: 0 }}>Etkinlik ekle</h4>
            <div className="row">
              {SCHEDULE_ICONS.map((s) => (
                <button key={s.title} className="chip" onClick={() => set([...items, { id: uid(), icon: s.icon, title: s.title, done: false }])}>
                  <span aria-hidden>{s.icon}</span> {s.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <Notice kind="calm" title="Yapılandırılmış akış ilkeleri">
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>Programı her gün aynı yerde, çocuk göz hizasında gösterin.</li>
          <li>"Önce … sonra …" diliyle anlatın; tek seferde en fazla iki adımı vurgulayın.</li>
          <li>Plan değişecekse çocuklara <strong>önceden</strong> haber verin ve kartı birlikte değiştirin.</li>
        </ul>
      </Notice>

      {show && (
        <div className="overlay" style={{ background: 'var(--bg)' }} role="dialog" aria-modal="true" aria-label="Çocuklara gösterim">
          <div style={{ width: 'min(900px, 100%)' }} className="stack">
            <NowNext items={items} large />
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn big" onClick={completeCurrent} disabled={nowIdx === -1}>✓ Bitti</button>
              <button className="btn secondary big" onClick={() => setShow(false)}>Kapat</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
