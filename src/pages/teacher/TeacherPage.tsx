import { useState } from 'react';
import { useStore } from '../../store';
import { Breathing } from '../child/games';
import { stopVoice } from '../../voicePlayer';
import { ChildPicker, NotDiagnosticNotice, Tabs } from '../../components/ui';
import { TokenBoard } from '../../components/TokenBoard';
import { Journal } from './Journal';
import { Schedule } from './Schedule';
import { Transition } from './Transition';
import { Checklist } from './Checklist';

const TABS = [
  { id: 'gunluk', label: 'Gözlem Günlüğü', icon: '📝', badge: 'V1' as const },
  { id: 'marka', label: 'Marka Sistemi', icon: '🫙', badge: 'V1' as const },
  { id: 'program', label: 'Görsel Program', icon: '🗓️', badge: 'V1' as const },
  { id: 'gecis', label: 'Geçiş Sayacı', icon: '⏳' },
  { id: 'kontrol', label: 'Gözlem Listesi', icon: '📋', badge: 'V2' as const },
];

export function TeacherPage({ tab = 'gunluk' }: { tab?: string }) {
  const { state } = useStore();
  const active = TABS.some((t) => t.id === tab) ? tab : 'gunluk';
  const showPicker = active === 'gunluk' || active === 'marka' || active === 'kontrol';
  const [breath, setBreath] = useState(false);
  const [breathVoice, setBreathVoice] = useState(true);
  return (
    <div className="container">
      <div className="page-head">
        <div>
          <p className="small muted" style={{ fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>🏫 Öğretmen Modülü · Papatya Sınıfı</p>
          <h1 style={{ margin: 0 }}>Merhaba, Öğretmenim</h1>
        </div>
        <div className="stack" style={{ alignItems: 'flex-end', display: 'flex', flexDirection: 'column' }}>
          <button className="btn secondary small" onClick={() => setBreath(true)}>🎈 Sınıfça nefes</button>
          {showPicker && <ChildPicker />}
        </div>
      </div>
      {breath && (
        <div className="overlay" style={{ background: 'linear-gradient(180deg, #eef4ec 0%, #faf6ee 100%)', overflow: 'auto' }} role="dialog" aria-modal="true" aria-label="Sınıfça nefes egzersizi">
          <div className="stack center" style={{ width: 'min(760px, 100%)' }}>
            <p className="kid-title" style={{ margin: 0 }}>🎈 Hep birlikte balon şişirelim</p>
            <label className="check" style={{ justifyContent: 'center' }}>
              <input type="checkbox" checked={breathVoice} onChange={(e) => setBreathVoice(e.target.checked)} /> Yönergeleri sizin sesinizle çal
            </label>
            <Breathing voice={breathVoice} onBack={() => { stopVoice(); setBreath(false); }} backLabel="Kapat" />
            <p className="small muted">Geçişlerden önce ya da hareketli bir etkinliğin ardından sınıfça 1-2 dakika kullanılabilir. PIN gerekmez; grup etkinliğidir.</p>
          </div>
        </div>
      )}
      <Tabs base="ogretmen" items={TABS} active={active} />
      {active === 'gunluk' && <Journal />}
      {active === 'marka' && (
        <div className="stack">
          <TokenBoard childId={state.selectedChildId} setting="okul" canEditGoal />
          <NotDiagnosticNotice compact />
        </div>
      )}
      {active === 'program' && <Schedule />}
      {active === 'gecis' && <Transition />}
      {active === 'kontrol' && <Checklist />}
    </div>
  );
}
