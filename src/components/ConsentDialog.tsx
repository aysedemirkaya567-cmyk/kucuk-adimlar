import { useState } from 'react';
import type { Child } from '../types';
import { useStore } from '../store';
import { Dialog, Notice } from './ui';
import { TEXT } from '../data/content';

export function ConsentDialog({ child, onClose }: { child: Child; onClose: () => void }) {
  const { actions, state } = useStore();
  const [checks, setChecks] = useState([false, false, false, false]);
  const all = checks.every(Boolean);
  const toggle = (i: number) => setChecks((c) => c.map((v, j) => (j === i ? !v : v)));
  const items = [
    'Veli; sesli notun amacı (yalnızca gözlem kaydı), saklama yeri ve süresi hakkında bilgilendirildi.',
    'Veliden yazılı açık rıza alındı ve okul dosyasında saklanıyor.',
    'Sesli notlarda çocuğun sesi değil, öğretmenin kendi gözlemi kaydedilecek.',
    'Velinin rızasını dilediği zaman geri çekebileceği kendisine söylendi.',
  ];
  return (
    <Dialog title={`Açık rıza — ${child.name}`} onClose={onClose}>
      <div className="stack">
        <Notice kind="info" icon="🔒" title="KVKK bilgilendirmesi">
          <p>{TEXT.kvkk}</p>
          <p>Bu prototipte kayıtlar <strong>yalnızca bu tarayıcıda</strong> saklanır, hiçbir sunucuya gönderilmez.</p>
          {state.settings.autoTranscribe && (
            <p><strong>Not:</strong> Otomatik yazıya dökme açıkken Chrome/Edge, sesi tanıma için tarayıcı sağlayıcısının sunucusuna gönderebilir. İstemiyorsanız Ayarlar’dan kapatın.</p>
          )}
        </Notice>
        {items.map((t, i) => (
          <label key={i} className="check">
            <input type="checkbox" checked={checks[i]} onChange={() => toggle(i)} /> {t}
          </label>
        ))}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onClose}>Vazgeç</button>
          <button className="btn" disabled={!all} onClick={() => { actions.setConsent(child.id, true); onClose(); }}>Rızayı kaydet</button>
        </div>
      </div>
    </Dialog>
  );
}
