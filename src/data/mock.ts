import type { AppState, Checklist, Frequency } from '../types';
import { CHECKLIST_ITEMS } from './content';

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Bugünden geriye doğru saat/gün ile ISO tarih üretir — örnek veriler hep "taze" görünsün. */
const ago = (days: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const GOAL_PRESETS = [
  { title: 'Sırasını beklemek', icon: '🧍', praise: 'Sıranı beklediğin için', praiseParent: 'sırasını beklediği için' },
  { title: '5 dakika oturarak etkinliğe katılmak', icon: '🪑', praise: 'Oturup etkinliğe katıldığın için', praiseParent: 'oturup etkinliğe katıldığı için' },
  { title: 'Oyuncakları toplamak', icon: '🧸', praise: 'Oyuncakları topladığın için', praiseParent: 'oyuncakları topladığı için' },
  { title: 'Arkadaşının sözünü bitirmesini beklemek', icon: '🤫', praise: 'Arkadaşının sözünü bitirmesini beklediğin için', praiseParent: 'arkadaşının sözünü bitirmesini beklediği için' },
  { title: 'Yönergeyi dinleyip başlamak', icon: '👂', praise: 'Dinleyip hemen başladığın için', praiseParent: 'dinleyip hemen başladığı için' },
];

export const SCHEDULE_ICONS = [
  { icon: '👋', title: 'Karşılama' },
  { icon: '🧩', title: 'Serbest oyun' },
  { icon: '⭕', title: 'Çember saati' },
  { icon: '🍎', title: 'Kahvaltı' },
  { icon: '✏️', title: 'Masa çalışması' },
  { icon: '🎨', title: 'Sanat etkinliği' },
  { icon: '🎵', title: 'Müzik' },
  { icon: '🌳', title: 'Bahçe' },
  { icon: '🧼', title: 'El yıkama' },
  { icon: '🍲', title: 'Öğle yemeği' },
  { icon: '😴', title: 'Dinlenme' },
  { icon: '📖', title: 'Hikâye' },
  { icon: '🧹', title: 'Toplanma' },
  { icon: '🎒', title: 'Eve gidiş' },
];

export const ROUTINE_STEP_ICONS = [
  { icon: '🚽', title: 'Tuvalet' }, { icon: '🧼', title: 'El yıkama' }, { icon: '👕', title: 'Giyinme' },
  { icon: '🥣', title: 'Kahvaltı' }, { icon: '🍽️', title: 'Yemek' }, { icon: '🪥', title: 'Diş fırçalama' },
  { icon: '👟', title: 'Ayakkabılar' }, { icon: '🧥', title: 'Mont' }, { icon: '🎒', title: 'Çanta' },
  { icon: '💧', title: 'Su matarası' }, { icon: '🍪', title: 'Beslenme kutusu' }, { icon: '🧸', title: 'Oyuncakları topla' },
  { icon: '🛁', title: 'Banyo' }, { icon: '👚', title: 'Pijama' }, { icon: '📖', title: 'Hikâye' },
  { icon: '💡', title: 'Işıklar kısılır' }, { icon: '🚗', title: 'Arabaya binme' }, { icon: '🙌', title: 'Sarılma' },
];
export const ROUTINE_ICONS = ['🌅', '🎒', '🌙', '🏞️', '🍽️', '🛁', '🚗', '⭐'];

export function emptyChecklist(): Checklist {
  const entries: Checklist['entries'] = {};
  CHECKLIST_ITEMS.forEach((i) => (entries[i.id] = { okul: 'yok', ev: 'yok' }));
  return { entries, duration: 'emin-degilim', strengths: '' };
}

function sampleChecklist(): Checklist {
  const c = emptyChecklist();
  const set = (id: string, okul: Frequency, ev: Frequency) => (c.entries[id] = { okul, ev });
  set('d2', 'sik', 'bazen');
  set('d8', 'sik', 'sik');
  set('h2', 'sik', 'bazen');
  set('h1', 'bazen', 'sik');
  set('a2', 'sik', 'sik');
  set('a3', 'bazen', 'yok');
  c.duration = 'emin-degilim';
  c.strengths = 'Blok oyunlarında yaratıcı; hayvanlara çok ilgili. Arkadaşlarına yardım etmeyi seviyor, müzik etkinliklerinde uzun süre katılıyor.';
  c.updatedAt = ago(3, 15);
  return c;
}

export function createInitialState(): AppState {
  const children = [
    { id: 'c1', name: 'Deniz', age: 5, avatar: '🦊', consent: { audio: true, date: ago(20, 10) } },
    { id: 'c2', name: 'Ela', age: 4, avatar: '🐰', consent: { audio: false } },
    { id: 'c3', name: 'Kerem', age: 6, avatar: '🐻', consent: { audio: true, date: ago(35, 9) } },
    { id: 'c4', name: 'Zeynep', age: 5, avatar: '🐢', consent: { audio: false } },
    { id: 'c5', name: 'Aras', age: 6, avatar: '🦉', consent: { audio: false } },
  ];

  const goals = [
    { id: 'g1', childId: 'c1', title: 'Sırasını beklemek', icon: '🧍', target: 10, reward: 'Akşam birlikte en sevdiği kitabı okumak', praise: 'Sıranı beklediğin için', praiseParent: 'sırasını beklediği için', round: 1 },
    { id: 'g2', childId: 'c2', title: 'Oyuncakları toplamak', icon: '🧸', target: 8, reward: 'Bahçede ip atlama', praise: 'Oyuncakları topladığın için', praiseParent: 'oyuncakları topladığı için', round: 1 },
    { id: 'g3', childId: 'c3', title: '5 dakika oturarak etkinliğe katılmak', icon: '🪑', target: 10, reward: 'Sınıf bitkisini sulama görevi', praise: 'Oturup etkinliğe katıldığın için', praiseParent: 'oturup etkinliğe katıldığı için', round: 1 },
  ];

  const tokens = [
    { id: uid(), childId: 'c1', goalId: 'g1', round: 1, setting: 'okul' as const, at: ago(2, 10, 15) },
    { id: uid(), childId: 'c1', goalId: 'g1', round: 1, setting: 'ev' as const, at: ago(2, 19, 0) },
    { id: uid(), childId: 'c1', goalId: 'g1', round: 1, setting: 'okul' as const, at: ago(1, 9, 40) },
    { id: uid(), childId: 'c1', goalId: 'g1', round: 1, setting: 'okul' as const, at: ago(0, 9, 20) },
    { id: uid(), childId: 'c1', goalId: 'g1', round: 1, setting: 'okul' as const, at: ago(0, 11, 5) },
    { id: uid(), childId: 'c2', goalId: 'g2', round: 1, setting: 'okul' as const, at: ago(0, 10, 0) },
    { id: uid(), childId: 'c3', goalId: 'g3', round: 1, setting: 'okul' as const, at: ago(1, 13, 0) },
  ];

  const observations = [
    { id: uid(), childId: 'c1', at: ago(0, 11, 10), setting: 'okul' as const, author: 'Öğretmen', text: 'Kahvaltı sırasında sırasını bekledi; önceden "Önce Ela, sonra sen" dediğimde sakin kaldı.',
      abc: { once: 'Kahvaltıda sıra beklerken', davranis: 'Sırasını bekledi, sakin kaldı.', yardim: 'Önceden "Önce Ela, sonra sen" diye hatırlatma' }, tags: ['sıra bekleme', 'olumlu'], shareWithParent: true },
    { id: uid(), childId: 'c1', at: ago(0, 9, 45), setting: 'okul' as const, author: 'Öğretmen', text: 'Çember saatinde yaklaşık 5 dakika oyuna katıldı, sonra kalkıp pencereye gitti.',
      abc: { once: 'Çember saatinde', davranis: 'Yaklaşık 5 dakika oyuna katıldı, sonra kalkıp pencereye gitti.', yardim: '' }, tags: ['dikkat süresi', 'hareket ihtiyacı'], shareWithParent: false,
      audio: { durationSec: 9, transcript: 'Çember saatinde yaklaşık beş dakika oyuna katıldı, sonra kalkıp pencereye gitti.', simulated: true } },
    { id: uid(), childId: 'c1', at: ago(1, 14, 0), setting: 'okul' as const, author: 'Öğretmen', text: 'Serbest oyundan toplanmaya geçişte zorlandı; geri sayım sayacını gösterince toplanmaya katıldı.',
      abc: { once: 'Serbest oyundan toplanmaya geçişte', davranis: 'Oyunu bırakmakta zorlandı, sonra toplanmaya katıldı.', yardim: 'Geri sayım sayacı' }, tags: ['geçiş'], shareWithParent: true },
    { id: uid(), childId: 'c1', at: ago(1, 20, 30), setting: 'ev' as const, author: 'Veli', text: 'Yatma rutini kartlarıyla dişlerini kendisi fırçaladı.', tags: ['rutin', 'olumlu'], shareWithParent: true },
    { id: uid(), childId: 'c2', at: ago(0, 10, 5), setting: 'okul' as const, author: 'Öğretmen', text: 'Bugün oyuncakları toplarken arkadaşına yardım etti.', tags: ['olumlu'], shareWithParent: true },
    { id: uid(), childId: 'c3', at: ago(1, 13, 5), setting: 'okul' as const, author: 'Öğretmen', text: 'Masa etkinliğinde ilk kez etkinliği sonuna kadar götürdü.', tags: ['dikkat süresi', 'olumlu'], shareWithParent: true },
  ];

  const schedule = [
    { id: uid(), icon: '👋', title: 'Karşılama', time: '08:30', done: true },
    { id: uid(), icon: '🧩', title: 'Serbest oyun', time: '08:45', done: true },
    { id: uid(), icon: '🍎', title: 'Kahvaltı', time: '09:30', done: false },
    { id: uid(), icon: '⭕', title: 'Çember saati', time: '10:00', done: false },
    { id: uid(), icon: '✏️', title: 'Masa çalışması', time: '10:30', done: false },
    { id: uid(), icon: '🌳', title: 'Bahçe', time: '11:15', done: false },
    { id: uid(), icon: '🎒', title: 'Eve gidiş', time: '12:00', done: false },
  ];

  const step = (icon: string, title: string) => ({ id: uid(), icon, title, done: false });
  const routines = [
    { id: 'r1', title: 'Sabah hazırlanma', icon: '🌅', steps: [step('🚽', 'Tuvalet'), step('🧼', 'El-yüz yıkama'), step('👕', 'Giyinme'), step('🥣', 'Kahvaltı'), step('🪥', 'Diş fırçalama'), step('👟', 'Ayakkabılar')] },
    { id: 'r2', title: 'Çanta hazırlama', icon: '🎒', steps: [step('💧', 'Su matarası'), step('🍪', 'Beslenme kutusu'), step('🧦', 'Yedek kıyafet'), step('📒', 'Etkinlik dosyası')] },
    { id: 'r3', title: 'Yatma saati', icon: '🌙', steps: [step('🧸', 'Oyuncakları topla'), step('🛁', 'Banyo'), step('👚', 'Pijama'), step('🪥', 'Diş fırçalama'), step('📖', 'Hikâye'), step('💡', 'Işıklar kısılır')] },
  ];

  return {
    version: 5,
    children,
    parentChildId: 'c1',
    selectedChildId: 'c1',
    observations,
    goals,
    tokens,
    schedule,
    routines,
    checklists: { c1: sampleChecklist() },
    settings: { pin: '1234', rewardStyle: 'bilye', reduceMotion: false, largeText: false, autoTranscribe: true },
  };
}
