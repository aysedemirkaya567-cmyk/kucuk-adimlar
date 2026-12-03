export type ChecklistGroup = 'dikkatsizlik' | 'hiperaktivite' | 'atilganlik';

/**
 * MEB "DEHB Olan Çocukların Eğitiminde Öğretmen El Kitabı"nda yer alan
 * (DSM-IV temelli) belirti alanlarının okul öncesi gözlem diline uyarlanmış hâli.
 * Tanı ölçütü olarak KULLANILMAZ.
 */
export const CHECKLIST_ITEMS: { id: string; group: ChecklistGroup; text: string }[] = [
  { id: 'd1', group: 'dikkatsizlik', text: 'Etkinliklerde ayrıntıları gözden kaçırıyor, dikkatsizce hata yapıyor.' },
  { id: 'd2', group: 'dikkatsizlik', text: 'Oyunda ya da etkinlikte dikkatini sürdürmekte zorlanıyor.' },
  { id: 'd3', group: 'dikkatsizlik', text: 'Kendisiyle doğrudan konuşulduğunda dinlemiyor gibi görünüyor.' },
  { id: 'd4', group: 'dikkatsizlik', text: 'Yönergeyi sonuna kadar izlemekte, etkinliği bitirmekte zorlanıyor.' },
  { id: 'd5', group: 'dikkatsizlik', text: 'Etkinliklerini ve eşyalarını düzenlemekte zorlanıyor.' },
  { id: 'd6', group: 'dikkatsizlik', text: 'Uzun süre odak gerektiren etkinliklerden (yapboz, masa etkinliği) kaçınıyor.' },
  { id: 'd7', group: 'dikkatsizlik', text: 'Oyuncak, boya kalemi gibi eşyalarını sık kaybediyor.' },
  { id: 'd8', group: 'dikkatsizlik', text: 'Çevredeki ses ve hareketlerle dikkati kolayca dağılıyor.' },
  { id: 'd9', group: 'dikkatsizlik', text: 'Günlük rutinlerde (el yıkama, çantayı alma) sık unutkanlık gösteriyor.' },
  { id: 'h1', group: 'hiperaktivite', text: 'Oturduğu yerde sürekli kıpırdanıyor, elleri ayakları hareket ediyor.' },
  { id: 'h2', group: 'hiperaktivite', text: 'Oturması beklenen zamanlarda (çember saati, yemek) yerinden kalkıyor.' },
  { id: 'h3', group: 'hiperaktivite', text: 'Uygun olmayan ortamlarda koşuyor, tırmanıyor.' },
  { id: 'h4', group: 'hiperaktivite', text: 'Sessiz ve sakin oyun oynamakta zorlanıyor.' },
  { id: 'h5', group: 'hiperaktivite', text: '"Motor takılmış gibi" sürekli hareket hâlinde görünüyor.' },
  { id: 'h6', group: 'hiperaktivite', text: 'Yaşıtlarına göre belirgin biçimde çok konuşuyor.' },
  { id: 'a1', group: 'atilganlik', text: 'Soru bitmeden cevabı söylüyor.' },
  { id: 'a2', group: 'atilganlik', text: 'Sırasını beklemekte zorlanıyor.' },
  { id: 'a3', group: 'atilganlik', text: 'Başkalarının oyununa ya da konuşmasına araya giriyor.' },
];

export const GROUP_LABELS: Record<ChecklistGroup, string> = {
  dikkatsizlik: 'Dikkat',
  hiperaktivite: 'Hareketlilik',
  atilganlik: 'Dürtüsellik (atılganlık)',
};

export const OBS_TAGS = ['olumlu', 'sıra bekleme', 'dikkat süresi', 'geçiş', 'arkadaş ilişkisi', 'rutin', 'hareket ihtiyacı'];

export const ABC_BEFORE = [
  'Serbest oyundan geçişte',
  'Sıra beklerken',
  'Çember saatinde',
  'Yönerge verildiğinde',
  'Masa etkinliğinde',
  'Kalabalık/gürültülü ortamda',
];

export const ABC_HELPED = [
  'Önceden hatırlatma',
  'Geri sayım sayacı',
  'Göz teması + kısa yönerge',
  'Hareket molası',
  'Övgü / marka',
  'Sakinleşme köşesi',
];

/** Okulda işe yarayan desteğin evde nasıl uygulanacağı (anahtar kelimeyle eşleşir) */
export const HOME_TRY: { key: string; icon: string; tip: string }[] = [
  { key: 'hatırlat', icon: '⏳', tip: 'Değişiklikten birkaç dakika önce “Önce …, sonra …” diye haber verin.' },
  { key: 'geri sayım', icon: '⏲️', tip: 'Banyo, yemek, yatma gibi geçişlerden önce mutfak saati veya kum saati kullanın.' },
  { key: 'göz teması', icon: '👀', tip: 'Yanına gidip hizasına eğilin, göz teması kurun, tek ve kısa bir yönerge verin.' },
  { key: 'hareket', icon: '🤸', tip: 'Masa başı etkinlikler arasında 2-3 dakikalık zıplama veya dans molası verin.' },
  { key: 'övgü', icon: '🌟', tip: 'İstenen davranışı hemen fark edip adıyla övün; kavanoza bilye ekleyin.' },
  { key: 'marka', icon: '🫙', tip: 'İstenen davranışı hemen fark edip adıyla övün; kavanoza bilye ekleyin.' },
  { key: 'sakinleş', icon: '🧸', tip: 'Evde yastıklı, sessiz bir köşe hazırlayın; ceza yeri değil, dinlenme yeri olsun.' },
];

export const lowerFirst = (t: string) => (t ? t.charAt(0).toLocaleLowerCase('tr-TR') + t.slice(1) : t);

/** Yapılandırılmış notu tek satırlık metne çevirir (veli özeti, eski görünümler için) */
export function abcToText(a: { once: string; davranis: string; yardim: string }) {
  const parts = [a.once && `${a.once}:`, a.davranis, a.yardim && `(Yardımcı olan: ${a.yardim.charAt(0).toLowerCase() + a.yardim.slice(1)})`].filter(Boolean);
  return parts.join(' ');
}

export const QUICK_NOTES = [
  'Bugün sıra beklerken zorlandı.',
  '5 dakika oyuna katıldı.',
  'Geçişte geri sayımla toplanmaya katıldı.',
  'Yönergeyi dinleyip etkinliğe başladı.',
  'Çember saatinde yerinden kalktı.',
  'Arkadaşına yardım etti.',
];

export const COMMUNICATION_TIPS = [
  {
    icon: '✅',
    title: '"Hayır" yerine "evet" cümlesi',
    body: 'Yasaklanan davranışı değil, beklenen davranışı söyleyin.',
    example: { avoid: '"Koşma!"', prefer: '"Yanımda yürüyelim."' },
  },
  {
    icon: '👀',
    title: 'Önce göz teması',
    body: 'Konuşmadan önce çocuğun hizasına eğilin, göz teması kurun, sonra kısa cümleyle söyleyin.',
    example: { avoid: 'Başka odadan seslenmek', prefer: 'Yanına gidip eğilerek konuşmak' },
  },
  {
    icon: '🤲',
    title: 'Dokunarak dikkat çekme',
    body: 'Omzuna nazikçe dokunmak dikkati sesi yükseltmekten daha iyi toplar.',
    example: { avoid: 'Sesini yükseltmek', prefer: 'Omza hafif dokunup adını söylemek' },
  },
  {
    icon: '1️⃣',
    title: 'Tek seferde tek yönerge',
    body: 'Uzun yönergeleri adımlara bölün; bir adım bitince sıradakini söyleyin.',
    example: { avoid: '"Ayakkabını giy, çantanı al, montunu kapat."', prefer: '"Ayakkabını giy." (bitince) "Şimdi çanta."' },
  },
  {
    icon: '⏳',
    title: 'Önceden haber verin',
    body: 'Değişikliklerden birkaç dakika önce haber verin; "Önce… Sonra…" kalıbını kullanın.',
    example: { avoid: '"Hadi hemen kalk!"', prefer: '"5 dakika sonra banyo, önce bu oyunu bitir."' },
  },
  {
    icon: '🌟',
    title: 'Davranışı hemen ve açıkça övün',
    body: 'Övgüyü gecikmeden ve neyi beğendiğinizi söyleyerek verin.',
    example: { avoid: '"Aferin."', prefer: '"Sıranı beklediğin için teşekkürler, aferin!"' },
  },
  {
    icon: '🧘',
    title: 'Sakin kalın, kısa konuşun',
    body: 'Zor anlarda uzun açıklamalar yerine sakin ses tonu ve kısa cümleler daha etkilidir.',
    example: { avoid: 'Uzun nasihat', prefer: '"Birlikte nefes alalım."' },
  },
  {
    icon: '📺',
    title: 'Ekranı sınırlayın',
    body: 'Fazla ekran ve TV uyaranı dikkat toplamayı zorlaştırabilir; kısa ve eşlikli kullanım önerilir.',
    example: { avoid: 'Arka planda sürekli açık TV', prefer: 'Kısa, birlikte izlenen içerik' },
  },
];

export const TEXT = {
  notDiagnostic:
    'Bu site bir tanı ya da tarama aracı değildir. Hiçbir skor, puan veya "DEHB var/yok" sonucu üretmez. Tanıyı yalnızca çocuk ve ergen ruh sağlığı uzmanı koyabilir.',
  developmental:
    '4-7 yaş arasında yüksek hareketlilik, kısa dikkat süresi ve sabırsızlık çoğu zaman gelişimin olağan bir parçasıdır. Belirtilerin en az 6 ay sürmesi ve hem okulda hem evde gözlenmesi önemlidir.',
  dsm:
    'Gözlem maddeleri MEB öğretmen el kitabındaki DSM-IV temelli ölçütlerden uyarlanmıştır. Güncel ölçütler (DSM-5-TR) için bir uzman tarafından kontrol edilmelidir.',
  kvkk:
    '6698 sayılı KVKK kapsamında çocuğa ait ses kaydı, fotoğraf ve sağlıkla ilgili gözlemler hassas veridir. Bu veriler yalnızca velinin açık rızasıyla, amaçla sınırlı ve en az düzeyde işlenmelidir.',
};
