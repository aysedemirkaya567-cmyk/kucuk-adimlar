import { useState } from 'react';
import { DsmNotice, NotDiagnosticNotice, Notice } from '../components/ui';

/* ---------------- Veli rehberi: tutum ilkeleri + evde etkinlikler ---------------- */

const PRINCIPLES: { icon: string; title: string; items: string[]; say?: string }[] = [
  {
    icon: '💛', title: 'Önce bağ kurun',
    items: ['Her gün 10-15 dakika “özel oyun zamanı” ayırın. Oyunu çocuk seçer, siz eşlik edersiniz.', 'Bu sürede soru sormayın, yönerge vermeyin, düzeltmeyin; yaptığını anlatın ve övün.', 'Ekranları kapatın; yalnızca ona odaklanın.'],
    say: '“Kuleyi çok yükseğe yaptın. Kırmızı bloğu en üste koydun.”',
  },
  {
    icon: '🌟', title: 'Davranışı adlandırarak övün',
    items: ['İstediğiniz davranışı gördüğünüz anda övün; beklemeyin.', '“Aferin” yerine neyi beğendiğinizi söyleyin.', 'Küçük adımları da fark edin: başlamak, denemek, yarıda bırakmamak.'],
    say: '“Oyuncaklarını sepete koyduğun için teşekkür ederim.”',
  },
  {
    icon: '👂', title: 'Kısa ve net yönerge verin',
    items: ['Önce yanına gidin, adıyla seslenin, göz teması kurun.', 'Tek seferde tek adım söyleyin; gerekirse çocuğa tekrar ettirin.', 'Yapmamasını değil, yapmasını istediğinizi söyleyin. Rica sorusu yerine sakin bir cümle kurun.'],
    say: '“Koşma!” yerine: “Yürüyerek gel.”',
  },
  {
    icon: '🗓️', title: 'Önceden hazırlayın',
    items: ['Günlük rutinleri her gün aynı sırayla, resimli kartlarla uygulayın.', 'Geçişlerden 5 dakika önce haber verin: “5 dakika sonra banyo.”', '“Önce … sonra …” dilini kullanın.'],
    say: '“Önce dişlerini fırçala, sonra birlikte kitap okuyalım.”',
  },
  {
    icon: '🙈', title: 'Küçük şeyleri görmezden gelin',
    items: ['Zarar vermeyen küçük olumsuzluklara (sızlanma, kıpırdanma) tepki vermeyin.', 'Olumlu davranış başlar başlamaz dikkatinizi ona verin ve övün.', 'Dikkatiniz çocuk için en güçlü ödüldür; onu olumlu davranışa harcayın.'],
  },
  {
    icon: '⚖️', title: 'Az kural, tutarlı sonuç',
    items: ['Evde 3-4 basit, olumlu kural belirleyin ve resimle asın.', 'Sonuçları önceden ve sakin bir sesle söyleyin; her seferinde aynı şekilde uygulayın.', 'Bağırma, aşağılama ve fiziksel ceza kullanmayın. Kazanılmış markayı geri almayın.'],
    say: '“Top evin içinde atılmaz. Bahçede oynayabiliriz.”',
  },
  {
    icon: '🏠', title: 'Ortamı kolaylaştırın',
    items: ['Masa etkinlikleri için sade, sessiz bir köşe hazırlayın.', 'Ortada az oyuncak bırakın; diğerlerini kutulara kaldırın.', 'Ekran süresini sınırlayın; uyku ve yemek saatlerini düzenli tutun.'],
  },
  {
    icon: '🌱', title: 'Etiket değil, güçlü yön',
    items: ['“Yaramaz”, “hiperaktif”, “sorunlu” gibi etiketleri çocuğun yanında kullanmayın.', 'Merakını, enerjisini, yaratıcılığını görün ve ona söyleyin.', 'Başkalarına çocuğun yanında olumsuz anlatmayın.'],
  },
  {
    icon: '🤝', title: 'Okulla aynı dili konuşun',
    items: ['Öğretmenle aynı hedefi ve aynı marka sistemini kullanın.', 'Evde işe yarayanı öğretmene, okulda işe yarayanı eve taşıyın.', 'Kısa ve olumlu notlarla iletişimde kalın.'],
  },
];

const HARD_MOMENTS = [
  ['Güvenliği sağlayın', 'Çocuğu ve çevresindekileri koruyun; tehlikeli nesneleri uzaklaştırın.'],
  ['Önce siz sakinleşin', 'Derin bir nefes alın. Sesiniz alçak, cümleleriniz kısa olsun. Tartışmaya girmeyin.'],
  ['Duyguyu adlandırın', '“Çok kızdın, çünkü oyun bitti.” Duyguyu kabul etmek, davranışı onaylamak değildir.'],
  ['Sakinleşme alanı önerin', 'Yumuşak bir köşe, balon nefesi ya da sarılma. Bu bir ceza değil, dinlenme molasıdır.'],
  ['Sakinleşince kısa konuşun', 'Ne olduğunu ve bir dahaki sefere ne yapabileceğini bir iki cümleyle konuşun.'],
  ['Yeniden başlayın', 'Olayı uzatmayın, kin tutmayın. Olumlu bir etkinliğe geçin ve ilk olumlu davranışı övün.'],
];

type Area = 'dikkat' | 'durtu' | 'hareket' | 'sakin' | 'rutin';
const AREAS: { id: Area; label: string; icon: string }[] = [
  { id: 'dikkat', label: 'Dikkat ve dinleme', icon: '🎯' },
  { id: 'durtu', label: 'Sıra bekleme ve durabilme', icon: '⏳' },
  { id: 'hareket', label: 'Hareket', icon: '🏃' },
  { id: 'sakin', label: 'Sakinleşme', icon: '🌿' },
  { id: 'rutin', label: 'Rutin ve sorumluluk', icon: '🧺' },
];

const ACTIVITIES: { icon: string; title: string; areas: Area[]; time: string; need: string; how: string[]; tip: string }[] = [
  {
    icon: '🗿', title: 'Heykel oyunu', areas: ['durtu', 'hareket'], time: '5-10 dk', need: 'Müzik',
    how: ['Müzik çalarken birlikte dans edin.', 'Müzik durunca herkes heykel gibi donar.', 'Birkaç saniye sonra müziği yeniden açın.'],
    tip: 'Kolaylaştırmak için önce kısa duraklamalar yapın; zorlaştırmak için “tek ayak üstünde heykel” deyin.',
  },
  {
    icon: '🚦', title: 'Kırmızı ışık, yeşil ışık', areas: ['durtu', 'hareket'], time: '5-10 dk', need: 'Geniş bir alan, isterseniz renkli kâğıt',
    how: ['“Yeşil” deyince çocuk size doğru yürür.', '“Kırmızı” deyince durur.', '“Sarı” deyince ağır çekimde yürür.'],
    tip: 'Renkli kâğıt göstermek sözlü yönergeyi görselle destekler.',
  },
  {
    icon: '🪞', title: 'Ayna oyunu', areas: ['dikkat', 'durtu'], time: '3-5 dk', need: 'Malzeme gerekmez',
    how: ['Karşı karşıya oturun.', 'Siz yavaş hareketler yapın; çocuk aynadaki gibi taklit etsin.', 'Sonra rolleri değiştirin.'],
    tip: 'Yavaş hareketler, beden kontrolünü ve dikkati birlikte çalıştırır.',
  },
  {
    icon: '🧺', title: '“Ne değişti?” tepsisi', areas: ['dikkat'], time: '5 dk', need: 'Tepsi, 3-5 küçük eşya, bir örtü',
    how: ['Tepsideki eşyalara birlikte bakın ve adlarını söyleyin.', 'Örtüyü kapatın, bir eşyayı alın.', 'Örtüyü açın: “Ne eksik?”'],
    tip: '4 yaş için 3 eşyayla başlayın; başarılı oldukça bir eşya ekleyin.',
  },
  {
    icon: '👑', title: 'Lider ne derse', areas: ['dikkat', 'durtu'], time: '5 dk', need: 'Malzeme gerekmez',
    how: ['“Lider diyor ki: zıpla!” denince çocuk zıplar.', '“Lider diyor ki” demeden verilen yönergede hareket etmez.', 'Sonra lider o olsun.'],
    tip: 'Dinleyip durmayı ister. Takılırsa gülerek devam edin; elemek yok.',
  },
  {
    icon: '🔗', title: 'Yönerge zinciri', areas: ['dikkat', 'rutin'], time: '5 dk', need: 'Evdeki eşyalar',
    how: ['Tek adımlı yönergeyle başlayın: “Topu getir.”', 'Başarılı olunca iki adım: “Topu getir, sepete koy.”', 'Hazırsa üç adım deneyin.'],
    tip: 'Yönergeyi verdikten sonra çocuğa tekrar ettirin. Hedef zorlamak değil, başarmak.',
  },
  {
    icon: '📿', title: 'Boncuk ya da makarna dizme', areas: ['dikkat', 'sakin'], time: '5-10 dk', need: 'Kalın ip, iri boncuk ya da delikli makarna',
    how: ['Siz bir örüntü başlatın: kırmızı, mavi, kırmızı…', 'Çocuk örüntüyü sürdürsün.', 'Biten kolyeyi birlikte sergileyin.'],
    tip: 'Küçük parçalarla yalnızca yetişkin yanındayken oynayın.',
  },
  {
    icon: '🧗', title: 'Evde engel parkuru', areas: ['hareket', 'dikkat'], time: '10 dk', need: 'Yastık, sandalye, ip, battaniye',
    how: ['Yastıklardan atla, sandalyenin altından geç, ipin üstünde yürü gibi 3-4 istasyon kurun.', 'Sırayı resimle ya da sözle anlatın.', 'Çocuk sırayı takip ederek parkuru tamamlasın.'],
    tip: 'Masa başı bir işten önce hareket ihtiyacını karşılamak için iyi bir moladır.',
  },
  {
    icon: '🎲', title: 'Sıralı masa oyunu', areas: ['durtu'], time: '10 dk', need: 'Basit zar ya da kart oyunu, “sıra kimde” kartı',
    how: ['Sırası gelen kişi önündeki “sıra bende” kartını tutar.', 'Oynadıktan sonra kartı bir sonrakine verir.', 'Sırasını beklediğinde hemen övün.'],
    tip: 'Kısa oyunlar seçin. Kazanıp kaybetmek yerine birlikte oynamayı öne çıkarın.',
  },
  {
    icon: '🥁', title: 'Ritim taklidi', areas: ['dikkat'], time: '3-5 dk', need: 'Eller ya da tencere ve kaşık',
    how: ['Kısa bir ritim çalın: tık tık tıııık.', 'Çocuk aynısını tekrarlasın.', 'Sonra o çalsın, siz tekrarlayın.'],
    tip: '2-3 vuruşla başlayın; dinleme ve sıra bekleme birlikte çalışır.',
  },
  {
    icon: '🎈', title: 'Balon nefesi ve tüy üfleme', areas: ['sakin'], time: '2-3 dk', need: 'Tüy, pamuk ya da peçete parçası',
    how: ['Burnundan yavaşça nefes al, karnını balon gibi şişir.', 'Ağzından yavaşça üfle; tüyü masada ilerlet.', '4-5 kez tekrarlayın.'],
    tip: 'Sakin bir anda alıştırma yapın ki zor anlarda hatırlansın.',
  },
  {
    icon: '📦', title: 'Sakinleşme kutusu', areas: ['sakin'], time: 'Bir kez hazırlanır', need: 'Kutu, yumuşak top, sevdiği küçük bir kitap, duygu kartları',
    how: ['Kutuyu çocukla birlikte hazırlayın ve süsleyin.', 'İçine sakinleştiren şeyler koyun.', 'Sakin bir köşeye yerleştirin; zorlandığında birlikte açın.'],
    tip: 'Kutu ceza alanında değil, rahat bir köşede durmalıdır.',
  },
  {
    icon: '🍓', title: 'Birlikte meyve salatası', areas: ['rutin', 'durtu'], time: '15 dk', need: 'Meyveler, plastik bıçak, kâse',
    how: ['Adımları resimli kartla gösterin: yıka, kes, karıştır.', 'Her adımı sırayla birlikte yapın.', 'Hazırladığı salatayı ailece yiyin ve emeğini övün.'],
    tip: 'Bıçak kullanımında yalnızca yumuşak meyve ve plastik bıçak; yetişkin her zaman yanında.',
  },
  {
    icon: '🧦', title: 'Küçük ev görevleri', areas: ['rutin'], time: '5 dk', need: 'Çoraplar, peçeteler, oyuncak sepeti',
    how: ['Yaşına uygun tek bir görev seçin: çorap eşleştirme, masaya peçete koyma, oyuncakları sepete toplama.', 'Görevi her gün aynı saatte verin.', 'Bitirince davranışı adlandırarak övün.'],
    tip: 'Okulla ortak hedefe uygunsa marka sistemine bağlayabilirsiniz.',
  },
  {
    icon: '📖', title: '“Sonra ne olacak?” kitap okuma', areas: ['dikkat', 'sakin'], time: '10 dk', need: 'Resimli kısa bir kitap',
    how: ['Her sayfada resme birlikte bakın.', 'Ara ara sorun: “Sence sonra ne olacak?”', 'Kitap bitince en sevdiği sayfayı seçsin.'],
    tip: 'Uyku öncesi rutinine eklemek akşamları sakinleştirir.',
  },
];

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: document.documentElement.classList.contains('reduce-motion') ? 'auto' : 'smooth', block: 'start' });
}

export function ParentGuide() {
  const [area, setArea] = useState<Area | 'tumu'>('tumu');
  const list = area === 'tumu' ? ACTIVITIES : ACTIVITIES.filter((a) => a.areas.includes(area));
  const areaOf = (id: Area) => AREAS.find((a) => a.id === id)!;

  return (
    <div className="container stack">
      <h1 style={{ marginBottom: 0 }}>Veliler için rehber</h1>
      <p className="muted" style={{ maxWidth: 760, margin: 0 }}>
        Dikkat ve hareketlilik konusunda desteğe ihtiyaç duyan çocuğunuzla günlük yaşamı kolaylaştıracak tutumlar ve evde birlikte yapabileceğiniz kısa, ekransız etkinlikler.
        Her çocuk farklıdır; işe yarayanı deneyerek bulursunuz.
      </p>
      <NotDiagnosticNotice compact />

      <nav className="row" aria-label="Sayfa bölümleri">
        <button className="chip" onClick={() => scrollToId('vr-tutum')}>💛 Nasıl davranmalıyım?</button>
        <button className="chip" onClick={() => scrollToId('vr-zor')}>🌧️ Zor anlarda</button>
        <button className="chip" onClick={() => scrollToId('vr-etkinlik')}>🧩 Evde etkinlikler</button>
        <button className="chip" onClick={() => scrollToId('vr-siz')}>☕ Kendinize iyi bakın</button>
      </nav>

      <section id="vr-tutum" className="stack" aria-labelledby="vr-tutum-h">
        <h2 id="vr-tutum-h" style={{ margin: '8px 0 0' }}>💛 Nasıl davranmalıyım?</h2>
        <div className="grid grid-3">
          {PRINCIPLES.map((p) => (
            <article key={p.title} className="card guide-card">
              <h3 style={{ margin: 0 }}><span aria-hidden>{p.icon}</span> {p.title}</h3>
              <ul style={{ margin: 0, paddingLeft: 18 }}>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
              {p.say && <p className="guide-say"><span className="small">Örnek:</span> {p.say}</p>}
            </article>
          ))}
        </div>
        <p className="small muted" style={{ margin: 0 }}>Daha fazla örnek cümle için Veli Modülü’ndeki <a href="#/veli/ipuclari">İletişim İpuçları</a> kartlarına bakabilirsiniz.</p>
      </section>

      <section id="vr-zor" className="card stack" aria-labelledby="vr-zor-h">
        <h2 id="vr-zor-h" style={{ margin: 0 }}>🌧️ Zor anlarda: öfke ve ağlama nöbetleri</h2>
        <p className="muted" style={{ margin: 0 }}>Bu yaşta güçlü duygular olağandır. Amaç o anı cezalandırmak değil, çocuğun yeniden sakinleşmesine yardım etmektir.</p>
        <ol className="hard-steps">
          {HARD_MOMENTS.map(([t, d], i) => (
            <li key={t} className="roadmap-step">
              <span className="num" aria-hidden>{i + 1}</span>
              <div><h3 style={{ margin: '4px 0' }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section id="vr-etkinlik" className="stack" aria-labelledby="vr-etkinlik-h">
        <h2 id="vr-etkinlik-h" style={{ margin: '8px 0 0' }}>🧩 Evde yapabileceğiniz etkinlikler</h2>
        <p className="muted" style={{ margin: 0, maxWidth: 760 }}>
          Kısa tutun (5-10 dakika), çocuk hâlâ keyif alırken ve başarıyla bitirin. Yarış ve eleme yerine birlikte oynayın; çabayı övün.
        </p>
        <div className="row" role="group" aria-label="Alana göre filtrele">
          <button className="chip" aria-pressed={area === 'tumu'} onClick={() => setArea('tumu')}>Tümü ({ACTIVITIES.length})</button>
          {AREAS.map((a) => (
            <button key={a.id} className="chip" aria-pressed={area === a.id} onClick={() => setArea(a.id)}>
              <span aria-hidden>{a.icon}</span> {a.label}
            </button>
          ))}
        </div>
        <div className="grid grid-3" aria-live="polite">
          {list.map((a) => (
            <article key={a.title} className="card guide-card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <h3 style={{ margin: 0 }}><span aria-hidden>{a.icon}</span> {a.title}</h3>
                <span className="act-time">{a.time}</span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {a.areas.map((id) => <span key={id} className="act-tag"><span aria-hidden>{areaOf(id).icon}</span> {areaOf(id).label}</span>)}
              </div>
              <p className="small" style={{ margin: 0 }}><strong>Gerekenler:</strong> {a.need}</p>
              <ol style={{ margin: 0, paddingLeft: 20 }}>{a.how.map((h) => <li key={h}>{h}</li>)}</ol>
              <p className="guide-say small"><span aria-hidden>💡</span> {a.tip}</p>
            </article>
          ))}
        </div>
        <Notice kind="calm">
          <p>Etkinlikte istediğiniz davranışı (sırasını beklemek, durmak, bitirmek) gördüğünüz anda adlandırarak övün. Okulla ortak bir hedefiniz varsa evdeki <a href="#/veli/marka">marka kavanozunu</a> kullanabilirsiniz.</p>
        </Notice>
      </section>

      <section id="vr-siz" className="card stack" aria-labelledby="vr-siz-h">
        <h2 id="vr-siz-h" style={{ margin: 0 }}>☕ Kendinize de iyi bakın</h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>Yorulmanız çok doğaldır. Kısa molalar verin; gerekirse başka bir yetişkinden yardım isteyin.</li>
          <li>Evdeki yetişkinler aynı kuralları ve aynı dili kullansın; çocuk için tutarlılık güven demektir.</li>
          <li>Kötü geçen bir gün, yeni bir başlangıca engel değildir. Yarın yeniden deneyin.</li>
          <li>Kaygılarınızı öğretmenle ve okul rehberlik servisiyle paylaşın; yalnız değilsiniz.</li>
        </ul>
        <div className="row">
          <a className="btn" href="#/kaynaklar">Nereye başvurabilirim?</a>
          <a className="btn secondary" href="#/dehb-nedir">DEHB nedir?</a>
        </div>
      </section>

      <DsmNotice />
    </div>
  );
}
