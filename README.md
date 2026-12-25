# Küçük Adımlar — DEHB Destek & Gözlem (Web Prototipi)

Okul öncesi (4-7 yaş) çocukların öğretmenleri ve aileleri için, MEB *DEHB Olan Çocukların Eğitiminde Öğretmen El Kitabı* ilkelerine dayanan, tıklanabilir web prototipi.

> **Tanı aracı değildir.** Skor, puan veya "DEHB var/yok" sonucu üretmez. Kesin tanıyı yalnızca çocuk ve ergen ruh sağlığı uzmanı koyar.

## Çalıştırma

Gereksinim: Node.js 18+

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # üretim derlemesi → dist/
npm run preview    # derlemeyi yerelde önizle
```

Varsayılan yetişkin PIN'i: **1234** (⚙️ Ayarlar'dan değiştirilebilir).

## Yapı

```
src/
  App.tsx                 Üst menü, rol seçici, sayfa yönlendirme, ayarlar
  store.tsx               Durum yönetimi + localStorage (okul-ev senkron simülasyonu)
  router.ts               Bağımlılıksız hash router
  types.ts                Veri modeli
  data/mock.ts            Örnek veriler (5 çocuklu sınıf, hedefler, notlar…)
  data/content.ts         Gözlem maddeleri, iletişim ipuçları, uyarı metinleri
  components/             Ortak bileşenler (PIN, rıza, marka kavanozu, ses kaydı)
  pages/teacher/          Gözlem günlüğü, görsel program, geçiş sayacı, gözlem listesi
  pages/parent/           Günlük özet, evde marka, rutin kartları, ipuçları
  pages/child/            Çocuk Modu ve mini etkinlikler
  pages/InfoPages.tsx     Ana sayfa, DEHB nedir, öğretmen rehberi, kaynaklar, yol haritası
```

## Sürüm önceliği

**V1:** Öğretmen gözlem günlüğü (not + ses) · Okul-ev ortak marka sistemi · Veli günlük özeti · Resimli günlük program
**V2:** Çocuk Modu etkinlikleri · Belirti gözlem kontrol listesi (DSM-5-TR'ye göre uzman kontrolü sonrası)

## Notlar

- Veriler yalnızca tarayıcıda (localStorage) tutulur. Aynı tarayıcıda iki sekmede Öğretmen ve Veli açılırsa marka/notlar anında senkronlanır.
- Ses kaydı MediaRecorder ile yapılır; mikrofon yoksa/izin verilmezse simüle edilir. Otomatik yazıya dökme Chrome/Edge'de Web Speech API (tr-TR) ile çalışır — bu tarayıcılar sesi tanıma için sağlayıcı sunucusuna gönderebilir (Ayarlar'dan kapatılabilir).
- Mikrofon yalnızca `localhost` veya HTTPS üzerinde çalışır.

## 🎙️ Kendi sesinizle yönergeler

Çocuk Modu bilgisayar sesi kullanmaz; yönergeleri ve övgüleri yetişkinin kendi sesiyle çalar.

- Kaydedilecek 37 cümle ve kayıt önerileri: [SES-KAYIT-METNI.md](SES-KAYIT-METNI.md)
- **Tarayıcıda tek tek:** ⚙️ Ayarlar → 🎙️ Sesim (kayıtlar yalnızca o tarayıcıda saklanır).
- **Siteyle birlikte, herkes için:** kayıtlar `public/ses/<id>.mp3` olarak eklenir:

```bash
python3 scripts/sesleri-ekle.py tek uzun-kayit.m4a      # tek uzun kayıt, sessizliklerden bölünür
python3 scripts/sesleri-ekle.py klasor kayitlar/        # 1.m4a, 2.m4a ... ayrı dosyalar
```
