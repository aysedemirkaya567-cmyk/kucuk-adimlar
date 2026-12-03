import { useState } from 'react';
import { DsmNotice, NotDiagnosticNotice, Notice } from '../components/ui';
import { TEXT } from '../data/content';

export function Home({ onChildMode }: { onChildMode: () => void }) {
  return (
    <div className="container stack" style={{ gap: 28 }}>
      <section className="hero">
        <div className="stack">
          <p className="small" style={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--sage-800)', margin: 0 }}>Okul öncesi · 4-7 yaş</p>
          <h1>Küçük adımlarla, okul ve ev birlikte.</h1>
          <p style={{ fontSize: '1.1rem' }} className="muted">
            Dikkat ve hareketlilik konusunda desteğe ihtiyaç duyan çocukların öğretmenleri ve aileleri için sakin, sade gözlem ve destek araçları.
            MEB’in <em>DEHB Olan Çocukların Eğitiminde Öğretmen El Kitabı</em> ilkelerine dayanır.
          </p>
          <div className="row">
            <a className="btn big" href="#/ogretmen/gunluk">🏫 Öğretmen olarak başla</a>
            <a className="btn secondary big" href="#/veli/ozet">🏠 Veli olarak başla</a>
          </div>
        </div>
        <div className="hero-art" aria-hidden>
          <svg viewBox="0 0 320 220" width="100%">
            <rect x="0" y="170" width="320" height="50" rx="12" fill="#d6e4d4" />
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i} transform={`translate(${30 + i * 60} ${150 - i * 22})`}>
                <rect width="52" height={20 + i * 22} y={0} rx="8" fill={i % 2 ? '#c4895c' : '#7a9e7e'} opacity={0.55 + i * 0.1} />
              </g>
            ))}
            <text x="268" y="40" fontSize="34">🌟</text>
            <text x="30" y="138" fontSize="26">👣</text>
          </svg>
        </div>
      </section>

      <NotDiagnosticNotice />

      <section aria-labelledby="how" className="card stack">
        <h2 id="how" style={{ margin: 0 }}>Nasıl çalışır?</h2>
        <p className="muted" style={{ margin: 0 }}>Üç küçük adım; okul ve ev aynı dili konuşsun diye.</p>
        <ol className="how-steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {[
            { ico: '👀', t: 'Gözle', d: 'Öğretmen gün içinde kısa notlar alır: öncesinde ne oldu, çocuk ne yaptı, ne yardımcı oldu. İsterse sesli not bırakır.', href: '#/ogretmen/gunluk', link: 'Gözlem günlüğü' },
            { ico: '🫙', t: 'Pekiştir', d: 'Okulda ve evde aynı tek hedef, aynı kavanoz. İstenen davranışın hemen ardından görsel bir marka ve davranışı adlandıran bir övgü.', href: '#/ogretmen/marka', link: 'Marka sistemi' },
            { ico: '🤝', t: 'Paylaş', d: 'Veli, günün olumlu tek cümlelik özetini görür; okulda işe yarayanı “Evde de deneyebilirsiniz” kartıyla evde dener.', href: '#/veli/ozet', link: 'Veli özeti' },
          ].map((s, i) => (
            <li key={s.t} className="how-step">
              <div className="how-head"><span className="num" aria-hidden>{i + 1}</span><span className="how-ico" aria-hidden>{s.ico}</span><h3 style={{ margin: 0 }}>{s.t}</h3></div>
              <p className="muted" style={{ margin: 0 }}>{s.d}</p>
              <a href={s.href} className="small" style={{ fontWeight: 600 }}>→ {s.link}</a>
            </li>
          ))}
        </ol>
        <p className="small muted" style={{ margin: 0 }}>Notlar birikince okul ve ev gözlemleri yan yana konur; endişe sürerse <a href="#/kaynaklar">rehberlik servisine giden yol</a> bellidir. Site tanı koymaz, puan ya da etiket üretmez.</p>
      </section>

      <section aria-labelledby="roles">
        <h2 id="roles">Kimin için?</h2>
        <div className="grid grid-3">
          <a className="card role-card" href="#/ogretmen/gunluk">
            <span className="big-ico" aria-hidden>🏫</span>
            <h3 style={{ margin: 0 }}>Öğretmen Modülü</h3>
            <p className="muted" style={{ margin: 0 }}>Hızlı gözlem notu ve sesli not, okul-ev ortak marka sistemi, görsel günlük program, geçiş sayacı.</p>
            <span className="badge v1" style={{ alignSelf: 'flex-start' }}>Ana kullanıcı · V1</span>
          </a>
          <a className="card role-card" href="#/veli/ozet">
            <span className="big-ico" aria-hidden>🏠</span>
            <h3 style={{ margin: 0 }}>Veli Modülü</h3>
            <p className="muted" style={{ margin: 0 }}>Tek cümlelik olumlu günlük özet, evde aynı marka sistemi, rutin kartları, olumlu iletişim ipuçları.</p>
            <span className="badge v1" style={{ alignSelf: 'flex-start' }}>İkinci ana kullanıcı · V1</span>
          </a>
          <button className="card role-card" onClick={onChildMode} style={{ textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
            <span className="big-ico" aria-hidden>🧸</span>
            <h3 style={{ margin: 0 }}>Çocuk Modu 🔒</h3>
            <p className="muted" style={{ margin: 0 }}>Yetişkin eşliğinde 3-5 dakikalık sakin etkinlikler ve balon nefesi. PIN ile açılır ve kapanır.</p>
            <span className="badge v2" style={{ alignSelf: 'flex-start' }}>Eşlikli · V2</span>
          </button>
        </div>
      </section>

      <section className="grid grid-4" aria-label="Bilgi sayfaları">
        <a className="card role-card" href="#/dehb-nedir"><h3 style={{ margin: 0 }}>📖 DEHB nedir?</h3><p className="muted" style={{ margin: 0 }}>Aileler için sade bilgi, sık yanılgılar.</p></a>
        <a className="card role-card" href="#/ogretmen-rehberi"><h3 style={{ margin: 0 }}>🍎 Öğretmen rehberi</h3><p className="muted" style={{ margin: 0 }}>Sınıf düzeni ve günlük stratejiler.</p></a>
        <a className="card role-card" href="#/veli-rehberi"><h3 style={{ margin: 0 }}>🏡 Veli rehberi</h3><p className="muted" style={{ margin: 0 }}>Evde tutum önerileri ve ekransız etkinlikler.</p></a>
        <a className="card role-card" href="#/kaynaklar"><h3 style={{ margin: 0 }}>🧭 Kaynaklar ve yönlendirme</h3><p className="muted" style={{ margin: 0 }}>Kime, nasıl başvurulur?</p></a>
      </section>
    </div>
  );
}

export function AboutAdhd() {
  return (
    <div className="container stack" style={{ maxWidth: 820 }}>
      <h1>DEHB nedir? <span className="muted" style={{ fontWeight: 500, fontSize: '1rem' }}>Aileler için</span></h1>
      <NotDiagnosticNotice compact />
      <div className="card">
        <p>
          Dikkat Eksikliği ve Hiperaktivite Bozukluğu (DEHB); <strong>dikkat</strong>, <strong>hareketlilik</strong> ve <strong>dürtü kontrolü</strong> alanlarında
          yaşıtlarına göre belirgin ve süreklilik gösteren güçlüklerle tanımlanan nörogelişimsel bir durumdur. Tembellik, şımarıklık ya da “kötü yetiştirme” sonucu değildir.
        </p>
      </div>
      <div className="grid grid-3">
        <div className="card"><h3>🎯 Dikkat</h3><p className="muted" style={{ margin: 0 }}>Oyunda ya da etkinlikte dikkatini sürdürmekte, yönergeyi sonuna kadar izlemekte zorlanma; kolay dağılma.</p></div>
        <div className="card"><h3>🏃 Hareketlilik</h3><p className="muted" style={{ margin: 0 }}>Oturması beklenen zamanlarda kalkma, sürekli kıpırdanma, sakin oyunda zorlanma.</p></div>
        <div className="card"><h3>⚡ Dürtüsellik</h3><p className="muted" style={{ margin: 0 }}>Sıra beklemekte zorlanma, söz kesme, düşünmeden harekete geçme.</p></div>
      </div>
      <div className="card stack">
        <h2>Bu yaşta neden dikkatli olmalıyız?</h2>
        <p>{TEXT.developmental}</p>
        <ul>
          <li><strong>Süre:</strong> Davranışlar en az <strong>6 ay</strong> boyunca sürmelidir. Taşınma, kardeş doğumu, hastalık gibi dönemlerde geçici değişiklikler olağandır.</li>
          <li><strong>Ortam:</strong> Belirtiler <strong>birden fazla ortamda</strong> (okulda ve evde) gözlenmelidir. Yalnızca bir ortamda görülen davranışlar çoğunlukla ortamla ilgilidir.</li>
          <li><strong>Etki:</strong> Davranışlar çocuğun öğrenmesini, oyununu veya arkadaşlıklarını belirgin biçimde zorlaştırıyor olmalıdır.</li>
          <li><strong>Diğer nedenler:</strong> İşitme/görme sorunları, uyku düzensizliği, kaygı ve dil gelişimi farklılıkları benzer görünümler oluşturabilir.</li>
        </ul>
      </div>
      <div className="card stack">
        <h2>Sık yanılgılar</h2>
        <div className="grid grid-2">
          {[
            ['“Çok hareketli, kesin DEHB.”', 'Hareketlilik bu yaşta olağandır. Değerlendirmeyi yalnızca uzman yapar.'],
            ['“Ekranda saatlerce odaklanıyor, dikkat sorunu olamaz.”', 'Hızlı değişen ekran uyaranları dikkati farklı çalıştırır; günlük yaşamdaki dikkatin göstergesi değildir.'],
            ['“Büyüyünce geçer, bir şey yapmaya gerek yok.”', 'Erken ve tutarlı destek (rutin, olumlu pekiştirme, okul-ev iş birliği) her çocuğa yarar sağlar.'],
            ['“Ceza verirsem düzelir.”', 'Olumlu davranışı hemen fark edip pekiştirmek, cezadan çok daha etkilidir.'],
          ].map(([m, t]) => (
            <div key={m} className="notice calm"><div><p style={{ fontWeight: 700, marginBottom: 4 }}>{m}</p><p>{t}</p></div></div>
          ))}
        </div>
      </div>
      <div className="card stack">
        <h2>Evde neler yapabilirsiniz?</h2>
        <ul>
          <li>Günlük rutinleri resimli kartlarla, her gün aynı sırayla uygulayın.</li>
          <li>Yönergeleri kısa ve tek tek verin; önce göz teması kurun.</li>
          <li>İstenen davranışı hemen ve açıkça övün; okulla aynı hedefi ve marka sistemini kullanın.</li>
          <li>Ekran süresini sınırlayın; hareketli oyunlara ve açık havaya zaman ayırın.</li>
          <li>Düzenli uyku ve beslenmeye dikkat edin.</li>
        </ul>
        <div className="row"><a className="btn" href="#/veli-rehberi">Veli rehberi ve evde etkinlikler</a><a className="btn secondary" href="#/veli/ipuclari">Olumlu iletişim kartları</a><a className="btn secondary" href="#/kaynaklar">Nereye başvurabilirim?</a></div>
      </div>
      <DsmNotice />
    </div>
  );
}

export function TeacherGuide() {
  const sections = [
    { icon: '🪑', title: 'Sınıf düzeni', items: ['Çocuğu öğretmene yakın, kapı/pencere gibi uyaranlardan uzak oturtun.', 'Duvarlardaki görsel kalabalığı azaltın; çalışma alanını sade tutun.', 'Sakinleşme köşesi oluşturun (ceza alanı değil, dinlenme alanı).'] },
    { icon: '🗓️', title: 'Yapılandırılmış gün', items: ['Görsel günlük programı her gün aynı yerde gösterin.', '“Önce … sonra …” dilini kullanın.', 'Değişiklikleri önceden haber verin.'] },
    { icon: '⏳', title: 'Geçişler', items: ['Geçişten 5 dakika önce sözlü ve görsel haber verin.', 'Görsel geri sayım sayacı kullanın.', 'Geçişte çocuğa küçük bir görev verin (ör. kapıyı tutmak).'] },
    { icon: '👂', title: 'Yönerge verme', items: ['Önce göz teması ve isimle seslenme.', 'Tek seferde tek, kısa yönerge.', 'Gerekirse çocuğa yönergeyi tekrar ettirin.'] },
    { icon: '🫙', title: 'Olumlu pekiştirme', items: ['Tek, basit, gözlenebilir hedef seçin.', 'Marka/fişi davranıştan hemen sonra verin; bu yaşta görsel simge kullanın.', 'Kazanılan markayı geri almayın; ceza olarak kullanmayın.'] },
    { icon: '🏃', title: 'Hareket ihtiyacı', items: ['Kısa etkinlikler arasında hareket molaları planlayın.', 'Çocuğa hareket içeren görevler verin (malzeme dağıtma).', 'Masa etkinliklerini kısa tutun ve bölün.'] },
    { icon: '🤝', title: 'Aile ile iş birliği', items: ['Velilere önce güçlü yönleri ve olumlu gözlemleri aktarın.', 'Etiket değil, davranış anlatın.', 'Okul ve evde aynı hedefi ve aynı dili kullanın.'] },
    { icon: '📝', title: 'Gözlem', items: ['Kısa, tarafsız, tarihli notlar alın.', 'Ne zaman, nerede, ne öncesinde ve ne yardımcı oldu — sorularını yanıtlayın.', 'Endişeniz sürerse rehberlik servisine danışın.'] },
  ];
  return (
    <div className="container stack">
      <h1>Öğretmenler için rehber</h1>
      <p className="muted" style={{ maxWidth: 760 }}>MEB öğretmen el kitabı ve okul öncesi eğitim ilkelerinden derlenen, sınıfta hemen uygulanabilir öneriler.</p>
      <NotDiagnosticNotice compact />
      <div className="grid grid-2">
        {sections.map((s) => (
          <div key={s.title} className="card">
            <h3><span aria-hidden>{s.icon}</span> {s.title}</h3>
            <ul style={{ margin: 0, paddingLeft: 18 }}>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}
      </div>
      <DsmNotice />
    </div>
  );
}

const PREP_ITEMS: { t: string; d: string; href?: string; link?: string }[] = [
  { t: 'Gözlem notları', d: 'Son birkaç haftanın kısa, tarihli notları: ne zaman, nerede, öncesinde ne oldu, ne yardımcı oldu.', href: '#/ogretmen/gunluk', link: 'Gözlem günlüğü' },
  { t: 'Okul ve ev karşılaştırması', d: 'Davranışlar iki ortamda da görülüyor mu, ne kadar süredir? (En az 6 ay ve birden fazla ortam ölçütü)', href: '#/ogretmen/kontrol', link: 'Gözlem listesi' },
  { t: 'Güçlü yönler ve ilgi alanları', d: 'Çocuğun neyi sevdiği, nerede başarılı olduğu. Görüşme yalnızca güçlüklerden oluşmasın.' },
  { t: 'Neyin işe yaradığı', d: 'Denediğiniz yöntemler: rutin kartları, marka sistemi, kısa yönerge… Hangisi yardımcı oldu, hangisi olmadı?', href: '#/veli/ozet', link: 'Veli özeti' },
  { t: 'Uyku ve sağlık bilgisi', d: 'Uyku düzeni, son işitme ve görme kontrolü, sürekli kullanılan ilaçlar, geçirilen önemli hastalıklar.' },
  { t: 'Gelişim öyküsü', d: 'Konuşma, yürüme gibi gelişim adımları; taşınma, kardeş doğumu gibi son dönemdeki önemli değişiklikler.' },
  { t: 'Sorularınız', d: 'Görüşmede sormak istediklerinizi önceden yazın; heyecanla unutulabilir.' },
];

function MeetingPrep() {
  const [done, setDone] = useState<string[]>([]);
  const [questions, setQuestions] = useState('');
  const toggle = (t: string) => setDone((d) => (d.includes(t) ? d.filter((x) => x !== t) : [...d, t]));
  const print = () => {
    document.body.classList.add('print-prep');
    window.print();
    document.body.classList.remove('print-prep');
  };
  return (
    <section className="card stack print-target" aria-labelledby="prep">
      <div className="row between">
        <h2 id="prep" style={{ margin: 0 }}>🎒 Rehberlik servisine giderken yanınıza alın</h2>
        <button className="btn secondary small no-print" onClick={print}>🖨 Yazdır</button>
      </div>
      <p className="muted" style={{ margin: 0 }}>Görüşmeye hazırlıklı gitmek, kısa sürede doğru bilgiyi aktarmayı kolaylaştırır. Hazırladıklarınızı işaretleyin.</p>
      <ul className="prep-list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {PREP_ITEMS.map((it) => (
          <li key={it.t}>
            <label className="check" style={{ alignItems: 'flex-start' }}>
              <input type="checkbox" checked={done.includes(it.t)} onChange={() => toggle(it.t)} style={{ marginTop: 4 }} />
              <span>
                <strong>{it.t}</strong>
                <span className="muted" style={{ display: 'block' }}>{it.d}</span>
                {it.href && <a href={it.href} className="small no-print" style={{ fontWeight: 600 }}>→ {it.link}</a>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="field">
        <label htmlFor="prep-q">Sorularım <span className="small muted">(bu cihazda saklanmaz)</span></label>
        <textarea id="prep-q" rows={3} value={questions} onChange={(e) => setQuestions(e.target.value)} placeholder="Ör. Okulda hangi düzenlemeler yapılabilir? Evde neye dikkat etmeliyiz?" />
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        {done.length}/{PREP_ITEMS.length} hazır. 🔒 Notları başkalarıyla paylaşmadan önce velinin onayını alın; görüşmede göstermek için yanınızda bulundurmanız yeterlidir.
      </p>
    </section>
  );
}

export function Resources() {
  return (
    <div className="container stack" style={{ maxWidth: 860 }}>
      <h1>Kaynaklar ve yönlendirme</h1>
      <NotDiagnosticNotice compact />
      <div className="card stack">
        <h2>Endişeniz varsa izlenecek yol</h2>
        {[
          ['Gözlemleyin ve not alın', 'En az birkaç hafta boyunca okulda ve evde kısa, tarihli notlar tutun. Bu sitedeki gözlem günlüğü bu amaçla tasarlandı.'],
          ['Öğretmen ve aile görüşsün', 'Okul ve ev gözlemlerini karşılaştırın. Davranışlar iki ortamda da görülüyor mu?'],
          ['Okul rehberlik servisine başvurun', 'Okulunuzdaki rehber öğretmen / psikolojik danışman ilk başvuru noktasıdır. Okulunuzda yoksa ilçenizdeki Rehberlik ve Araştırma Merkezi (RAM) ile iletişime geçebilirsiniz.'],
          ['Uzman değerlendirmesi', 'Gerekli görülürse aile, çocuğu Çocuk ve Ergen Ruh Sağlığı ve Hastalıkları polikliniğine götürür. Randevu MHRS (Alo 182 / mhrs.gov.tr) üzerinden alınabilir. Kesin tanıyı yalnızca uzman hekim koyar.'],
          ['Eğitsel destek', 'Tanı konulsun ya da konulmasın; okul ve ev, rutin, olumlu pekiştirme ve iş birliği ile çocuğu desteklemeye devam eder.'],
        ].map(([t, d], i) => (
          <div key={t} className="roadmap-step">
            <span className="num">{i + 1}</span>
            <div><h3 style={{ margin: '4px 0' }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>
          </div>
        ))}
      </div>
      <MeetingPrep />
      <div className="grid grid-2">
        <div className="card">
          <h3>📚 Temel kaynaklar</h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>MEB — <em>Dikkat Eksikliği ve Hiperaktivite Bozukluğu Olan Çocukların Eğitiminde Öğretmen El Kitabı</em></li>
            <li>MEB Okul Öncesi Eğitim Programı</li>
            <li>Rehberlik ve Araştırma Merkezleri (il/ilçe MEM)</li>
          </ul>
        </div>
        <div className="card">
          <h3>🔒 KVKK ve çocuk verisi</h3>
          <p className="muted">{TEXT.kvkk}</p>
          <p className="small muted" style={{ margin: 0 }}>Ayrıntılı bilgi: Kişisel Verileri Koruma Kurumu (kvkk.gov.tr).</p>
        </div>
      </div>
      <Notice kind="warn" title="Acil durumlar">
        <p>Çocuğun kendisine veya başkalarına zarar verme riski gibi acil durumlarda <strong>112</strong>’yi arayın.</p>
      </Notice>
      <DsmNotice />
    </div>
  );
}

export function Roadmap() {
  const v1 = [
    ['Öğretmen gözlem günlüğü', 'Hızlı metin notu ve sesli not (yazıya dökme ile).', '#/ogretmen/gunluk'],
    ['Fiş / marka sistemi', 'Okul ve evde tek ortak hedef, anında görsel pekiştirme.', '#/ogretmen/marka'],
    ['Veli günlük özeti', 'Tek olumlu cümle, öğretmen notları, etkinlik görselleri.', '#/veli/ozet'],
    ['Resimli günlük program', '“Önce / Sonra” görünümü ve sıralı akış.', '#/ogretmen/program'],
  ];
  const v2 = [
    ['Çocuk Modu ve etkinlikler', 'Eşlikli, 3-5 dakikalık etkinlikler ve nefes animasyonu.', '#/cocuk'],
    ['Belirti gözlem kontrol listesi', 'Okul-ev karşılaştırması ve yönlendirme kartı (uzman kontrolü sonrası).', '#/ogretmen/kontrol'],
  ];
  const later = [
    'Cihazlar arası güvenli senkron (sunucu, kimlik doğrulama, şifreleme, KVKK aydınlatma metni ve VERBİS süreçleri)',
    'Gerçek fotoğraf paylaşımı (açık rıza, yüz bulanıklaştırma, yalnızca ilgili veliyle)',
    'Kontrol listesinin DSM-5-TR’ye göre uzman tarafından güncellenmesi',
    'Rehberlik servisi için veli onaylı PDF gözlem raporu',
    'Mobil uygulama (PWA / çevrimdışı kullanım)',
  ];
  return (
    <div className="container stack" style={{ maxWidth: 860 }}>
      <h1>Sürüm yol haritası</h1>
      <p className="muted">Bu prototipte tüm ekranlar gezilebilir. Önerilen ilk sürüm (V1) aşağıdaki dört özelliğe odaklanır.</p>
      <div className="card stack" style={{ borderColor: 'var(--sage)' }}>
        <h2><span className="badge v1">V1</span> Önerilen ilk sürüm</h2>
        {v1.map(([t, d, h], i) => (
          <div key={t} className="roadmap-step">
            <span className="num">{i + 1}</span>
            <div><h3 style={{ margin: '4px 0' }}><a href={h}>{t}</a></h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>
          </div>
        ))}
      </div>
      <div className="card stack">
        <h2><span className="badge v2">V2</span> İkinci sürüm</h2>
        {v2.map(([t, d, h], i) => (
          <div key={t} className="roadmap-step v2">
            <span className="num">{i + 5}</span>
            <div><h3 style={{ margin: '4px 0' }}><a href={h}>{t}</a></h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>
          </div>
        ))}
      </div>
      <div className="card">
        <h2>Sonraki adımlar</h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>{later.map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
    </div>
  );
}
