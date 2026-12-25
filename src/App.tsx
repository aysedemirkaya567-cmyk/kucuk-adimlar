import { useEffect, useState } from 'react';
import { useStore } from './store';
import { go, useRoute } from './router';
import { Dialog, Notice } from './components/ui';
import { TeacherPage } from './pages/teacher/TeacherPage';
import { ParentPage } from './pages/parent/ParentPage';
import { ChildMode } from './pages/child/ChildMode';
import { AboutAdhd, Home, Resources, Roadmap, TeacherGuide } from './pages/InfoPages';
import { ParentGuide } from './pages/ParentGuide';
import { VoicePage } from './pages/VoicePage';
import { setTtsFallback } from './voicePlayer';
import { TEXT } from './data/content';

const NAV = [
  ['', 'Ana sayfa'],
  ['dehb-nedir', 'DEHB nedir?'],
  ['ogretmen-rehberi', 'Öğretmen rehberi'],
  ['veli-rehberi', 'Veli rehberi'],
  ['kaynaklar', 'Kaynaklar'],
  ['yol-haritasi', 'Yol haritası'],
] as const;

function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore();
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  const s = state.settings;
  return (
    <Dialog title="Ayarlar" onClose={onClose}>
      <div className="stack">
        <label className="check"><input type="checkbox" checked={s.reduceMotion} onChange={(e) => actions.setSettings({ reduceMotion: e.target.checked })} /> Hareketleri azalt (animasyonları kapat)</label>
        <label className="check"><input type="checkbox" checked={s.largeText} onChange={(e) => actions.setSettings({ largeText: e.target.checked })} /> Büyük yazı</label>
        <label className="check">
          <input type="checkbox" checked={s.autoTranscribe} onChange={(e) => actions.setSettings({ autoTranscribe: e.target.checked })} />
          <span>Sesli notları otomatik yazıya dök <span className="small muted">(Chrome/Edge’de ses, tanıma için tarayıcı sağlayıcısına gönderilebilir)</span></span>
        </label>
        <a className="btn secondary" href="#/sesim" onClick={onClose} style={{ alignSelf: 'flex-start' }}>🎙️ Sesim: yönergeleri kendi sesinizle kaydedin</a>
        <div className="field">
          <label htmlFor="pin">Yetişkin PIN’ini değiştir (4 rakam)</label>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input id="pin" type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
            <button className="btn" disabled={pin.length !== 4} onClick={() => { actions.setSettings({ pin }); setPin(''); setMsg('PIN güncellendi.'); }}>Kaydet</button>
          </div>
          <span className="small muted" aria-live="polite">{msg || 'Prototip: PIN bu tarayıcıda düz metin saklanır, gerçek güvenlik sağlamaz.'}</span>
        </div>
        <hr style={{ border: 0, borderTop: '1px solid var(--line)' }} />
        <div className="stack">
          <strong>Örnek veriler</strong>
          <p className="small muted" style={{ margin: 0 }}>Tüm notlar, markalar ve ayarlar bu tarayıcıda (localStorage) tutulur.</p>
          <div><button className="btn danger" onClick={() => { if (confirm('Tüm veriler örnek verilere sıfırlansın mı?')) { actions.resetDemo(); onClose(); } }}>Örnek verilere sıfırla</button></div>
        </div>
      </div>
    </Dialog>
  );
}

export default function App() {
  const route = useRoute();
  const { state, storageWarning } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [section, tab] = route;

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', state.settings.reduceMotion);
    document.documentElement.classList.toggle('large-text', state.settings.largeText);
  }, [state.settings.reduceMotion, state.settings.largeText]);
  useEffect(() => setMenuOpen(false), [section]);
  useEffect(() => { setTtsFallback(state.settings.ttsFallback ?? false); }, [state.settings.ttsFallback]);

  const openChildMode = () => {
    try { sessionStorage.setItem('ka-return', section === 'veli' ? '/veli' : section === 'ogretmen' ? '/ogretmen' : `/${section ?? ''}`); } catch { /* depolama yok */ }
    go('/cocuk');
  };

  // Çocuk Modu: site menüsü olmadan, tam ekran
  if (section === 'cocuk') return <ChildMode />;

  const role = section === 'ogretmen' ? 'ogretmen' : section === 'veli' ? 'veli' : null;

  let page;
  switch (section) {
    case 'ogretmen': page = <TeacherPage tab={tab} />; break;
    case 'veli': page = <ParentPage tab={tab} />; break;
    case 'dehb-nedir': page = <AboutAdhd />; break;
    case 'ogretmen-rehberi': page = <TeacherGuide />; break;
    case 'veli-rehberi': page = <ParentGuide />; break;
    case 'sesim': page = <VoicePage />; break;
    case 'kaynaklar': page = <Resources />; break;
    case 'yol-haritasi': page = <Roadmap />; break;
    default: page = <Home onChildMode={openChildMode} />;
  }

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>İçeriğe geç</a>
      <header className="site-header">
        <div className="container header-row">
          <a className="brand" href="#/">
            <span className="brand-mark" aria-hidden>👣</span>
            <span>Küçük Adımlar<small>DEHB Destek & Gözlem</small></span>
          </a>
          <button className="btn ghost small menu-btn" aria-expanded={menuOpen} aria-controls="main-nav" onClick={() => setMenuOpen((o) => !o)}>☰ Menü</button>
          <span className="header-spacer" />
          <div className="role-switch" role="group" aria-label="Rol seçimi">
            <button aria-pressed={role === 'ogretmen'} onClick={() => go('/ogretmen')}>🏫 Öğretmen</button>
            <button aria-pressed={role === 'veli'} onClick={() => go('/veli')}>🏠 Veli</button>
            <button aria-pressed={false} onClick={openChildMode}>🧸 Çocuk 🔒</button>
          </div>
          <button className="btn ghost icon-btn" aria-label="Ayarlar" onClick={() => setSettingsOpen(true)}>⚙️</button>
        </div>
        <div className="container">
          <nav id="main-nav" className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Ana menü">
            {NAV.map(([p, l]) => (
              <a key={p} href={`#/${p}`} aria-current={(section ?? '') === p ? 'page' : undefined}>{l}</a>
            ))}
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {storageWarning && <div className="container" style={{ marginBottom: 16 }}><Notice kind="warn">{storageWarning}</Notice></div>}
        {page}
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <p><strong>Küçük Adımlar</strong> — prototip. {TEXT.notDiagnostic}</p>
            <p className="small" style={{ margin: 0 }}>{TEXT.dsm}</p>
          </div>
          <div>
            <p className="small">🔒 Tüm veriler yalnızca bu tarayıcıda saklanır; sunucuya gönderilmez. {TEXT.kvkk}</p>
          </div>
        </div>
      </footer>
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
