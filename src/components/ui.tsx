import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../store';
import { TEXT } from '../data/content';

export function Notice({ kind = 'info', icon, title, children }: { kind?: 'info' | 'warn' | 'calm'; icon?: string; title?: string; children: ReactNode }) {
  const defaultIcon = kind === 'warn' ? '⚠️' : kind === 'calm' ? '🌿' : 'ℹ️';
  return (
    <div className={`notice ${kind}`} role="note">
      <span className="n-icon" aria-hidden>{icon ?? defaultIcon}</span>
      <div>
        {title && <p style={{ fontWeight: 700, marginBottom: 4 }}>{title}</p>}
        {children}
      </div>
    </div>
  );
}

export const NotDiagnosticNotice = ({ compact = false }: { compact?: boolean }) => (
  <Notice kind="warn" title="Tanı aracı değildir">
    <p>{TEXT.notDiagnostic}</p>
    {!compact && <p>{TEXT.developmental}</p>}
  </Notice>
);

export const DsmNotice = () => (
  <Notice kind="info" icon="📚" title="Uzman kontrolü notu">
    <p>{TEXT.dsm}</p>
  </Notice>
);

export function Dialog({ title, onClose, children, labelledBy = 'dlg-title' }: { title: string; onClose: () => void; children: ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('button, input, textarea, select, a[href]');
    first?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <h2 id={labelledBy}>{title}</h2>
          <button className="btn ghost icon-btn" onClick={onClose} aria-label="Kapat">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** 4 haneli PIN kilidi (simülasyon — gerçek güvenlik sağlamaz) */
export function PinDialog({ title, hint, onSuccess, onClose }: { title: string; hint?: string; onSuccess: () => void; onClose: () => void }) {
  const { state } = useStore();
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (value.length === 4) {
      if (value === state.settings.pin) {
        onSuccess();
      } else {
        setError(true);
        const t = setTimeout(() => { setValue(''); setError(false); }, 500);
        return () => clearTimeout(t);
      }
    }
  }, [value, state.settings.pin, onSuccess]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setValue((v) => (v.length < 4 ? v + e.key : v));
      if (e.key === 'Backspace') setValue((v) => v.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const press = (d: string) => setValue((v) => (v.length < 4 ? v + d : v));

  return (
    <Dialog title={title} onClose={onClose}>
      {hint && <p className="muted">{hint}</p>}
      <div className={`pin-dots ${error ? 'shake' : ''}`} aria-live="polite" aria-label={`${value.length} hane girildi`}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={i < value.length ? 'on' : ''} />)}
      </div>
      <p className="center small" style={{ minHeight: 22, color: error ? '#8a2a2a' : 'var(--ink-2)' }}>
        {error ? 'PIN eşleşmedi, tekrar deneyin.' : 'Yetişkin PIN’i (prototip varsayılanı: 1234)'}
      </p>
      <div className="pin-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)}>{d}</button>
        ))}
        <button onClick={() => setValue('')} aria-label="Temizle" style={{ fontSize: '1rem' }}>Sil</button>
        <button onClick={() => press('0')}>0</button>
        <button onClick={() => setValue((v) => v.slice(0, -1))} aria-label="Son haneyi sil">⌫</button>
      </div>
    </Dialog>
  );
}

export function ChildPicker() {
  const { state, actions } = useStore();
  return (
    <div className="child-picker" role="group" aria-label="Çocuk seçin">
      {state.children.map((c) => (
        <button key={c.id} className="child-pill" aria-pressed={c.id === state.selectedChildId} onClick={() => actions.selectChild(c.id)}>
          <span className="av" aria-hidden>{c.avatar}</span>
          {c.name} <span className="muted small">({c.age})</span>
        </button>
      ))}
    </div>
  );
}

export function Tabs({ base, items, active }: { base: string; items: { id: string; label: string; icon: string; badge?: 'V1' | 'V2' }[]; active: string }) {
  return (
    <nav className="tabs" aria-label="Bölümler">
      {items.map((t) => (
        <a key={t.id} href={`#/${base}/${t.id}`} aria-current={t.id === active ? 'page' : undefined}>
          <span aria-hidden>{t.icon}</span> {t.label}
          {t.badge && <span className={`badge ${t.badge.toLowerCase()}`}>{t.badge}</span>}
        </a>
      ))}
    </nav>
  );
}

export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
export const fmtDay = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Bugün';
  if (d.toDateString() === y.toDateString()) return 'Dün';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
};
