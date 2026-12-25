/**
 * Sitenin çocuğa sesli söylediği tüm cümleler.
 * Sıra önemlidir: kayıt metni bu sırayla okunur, tek uzun kayıt bu sırayla parçalanır.
 * Ses dosyaları public/ses/<id>.mp3 olarak eklenir (bkz. voiceManifest.ts).
 */
export interface VoiceLine { id: string; text: string; group: string; note?: string }

export const VOICE_GROUPS = [
  { id: 'genel', title: 'Karşılama ve bitiş', icon: '👋' },
  { id: 'ovgu', title: 'Doğru cevapta övgüler', icon: '🌟' },
  { id: 'sekil', title: 'Şekil bul', icon: '🔺' },
  { id: 'eslestir', title: 'Eşleştir', icon: '🃏' },
  { id: 'labirent', title: 'Labirent', icon: '🐰' },
  { id: 'boya', title: 'Boyama', icon: '🎨' },
  { id: 'fark', title: 'Farkı bul', icon: '🔍' },
  { id: 'nefes', title: 'Balon nefesi', icon: '🎈' },
] as const;

export const VOICE_LINES: VoiceLine[] = [
  { id: 'menu', group: 'genel', text: 'Merhaba! Ne yapmak istersin?' },
  { id: 'bitis', group: 'genel', text: 'Harika çalıştın! Şimdi ekranı kapatma zamanı.' },

  { id: 'ovgu-1', group: 'ovgu', text: 'Aferin!' },
  { id: 'ovgu-2', group: 'ovgu', text: 'Harikasın!' },
  { id: 'ovgu-3', group: 'ovgu', text: 'Çok güzel!' },
  { id: 'ovgu-4', group: 'ovgu', text: 'Bravo!' },
  { id: 'ovgu-5', group: 'ovgu', text: 'Süpersin!' },

  { id: 'renk-kirmizi', group: 'sekil', text: 'Kırmızı', note: 'Yedek: tam cümle kaydı (ör. “Kırmızı üçgeni bul.”) yoksa bu kelime ile şekil cümlesi boşluksuz birleştirilir.' },
  { id: 'renk-mavi', group: 'sekil', text: 'Mavi', note: 'Tek kelime.' },
  { id: 'renk-sari', group: 'sekil', text: 'Sarı', note: 'Tek kelime.' },
  { id: 'renk-yesil', group: 'sekil', text: 'Yeşil', note: 'Tek kelime.' },
  { id: 'sekil-daire', group: 'sekil', text: 'Daireyi bul.' },
  { id: 'sekil-kare', group: 'sekil', text: 'Kareyi bul.' },
  { id: 'sekil-ucgen', group: 'sekil', text: 'Üçgeni bul.' },
  { id: 'sekil-yildiz', group: 'sekil', text: 'Yıldızı bul.' },
  { id: 'sekil-bitti', group: 'sekil', text: 'Hepsini buldun, harikasın!' },

  { id: 'eslestir-bak', group: 'eslestir', text: 'Resimlere iyi bak. Hazır olunca düğmeye bas.' },
  { id: 'eslestir-bul', group: 'eslestir', text: 'Aynı resimleri bul.' },
  { id: 'eslestir-dene', group: 'eslestir', text: 'Bir daha dene!' },
  { id: 'eslestir-bitti', group: 'eslestir', text: 'Hepsini eşleştirdin!' },

  { id: 'labirent-yonerge', group: 'labirent', text: 'Tavşanı havuca götür. Parmağınla yolu çiz.' },
  { id: 'labirent-duvar', group: 'labirent', text: 'Orada duvar var, başka yol dene.' },
  { id: 'labirent-bitti', group: 'labirent', text: 'Tavşan havuca ulaştı!' },

  { id: 'boya-yonerge', group: 'boya', text: 'Bir renk seç, sonra resme dokun.' },
  { id: 'boya-bitti', group: 'boya', text: 'Ne güzel renkler!' },

  { id: 'fark-yonerge-2', group: 'fark', text: 'İki resim arasında iki fark var. İkinci resimde farka dokun.' },
  { id: 'fark-yonerge-3', group: 'fark', text: 'İki resim arasında üç fark var. İkinci resimde farka dokun.' },
  { id: 'fark-bak', group: 'fark', text: 'Bir daha bak!' },
  { id: 'fark-ipucu-cati', group: 'fark', text: 'İpucu: evin çatısına bak.' },
  { id: 'fark-ipucu-hayvan', group: 'fark', text: 'İpucu: çimenlerdeki hayvana bak.' },
  { id: 'fark-ipucu-agac', group: 'fark', text: 'İpucu: ağaca bak.' },
  { id: 'fark-bitti-2', group: 'fark', text: 'İki farkı da buldun!' },
  { id: 'fark-bitti-3', group: 'fark', text: 'Üç farkı da buldun!' },

  { id: 'nefes-giris', group: 'nefes', text: 'Ayıcık balon şişirmek istiyor. Ona yardım eder misin?' },
  { id: 'nefes-al', group: 'nefes', text: 'Burnundan yavaşça nefes al. Çiçeği kokla.' },
  { id: 'nefes-ver', group: 'nefes', text: 'Ağzından yavaşça üfle. Balonu şişir.' },
  { id: 'nefes-bitti', group: 'nefes', text: 'Balon kocaman oldu! Şimdi çok sakinsin. Aferin!' },

  // Orta seviye şekil yönergeleri: tam cümle olarak kaydedilir (doğal tonlama için)
  { id: 'bul-kirmizi-daire', group: 'sekil', text: 'Kırmızı daireyi bul.', note: 'Orta seviye: renk ve şekli tek cümle hâlinde, araya durak koymadan söyleyin.' },
  { id: 'bul-kirmizi-kare', group: 'sekil', text: 'Kırmızı kareyi bul.'},
  { id: 'bul-kirmizi-ucgen', group: 'sekil', text: 'Kırmızı üçgeni bul.'},
  { id: 'bul-kirmizi-yildiz', group: 'sekil', text: 'Kırmızı yıldızı bul.'},
  { id: 'bul-mavi-daire', group: 'sekil', text: 'Mavi daireyi bul.'},
  { id: 'bul-mavi-kare', group: 'sekil', text: 'Mavi kareyi bul.'},
  { id: 'bul-mavi-ucgen', group: 'sekil', text: 'Mavi üçgeni bul.'},
  { id: 'bul-mavi-yildiz', group: 'sekil', text: 'Mavi yıldızı bul.'},
  { id: 'bul-sari-daire', group: 'sekil', text: 'Sarı daireyi bul.'},
  { id: 'bul-sari-kare', group: 'sekil', text: 'Sarı kareyi bul.'},
  { id: 'bul-sari-ucgen', group: 'sekil', text: 'Sarı üçgeni bul.'},
  { id: 'bul-sari-yildiz', group: 'sekil', text: 'Sarı yıldızı bul.'},
  { id: 'bul-yesil-daire', group: 'sekil', text: 'Yeşil daireyi bul.'},
  { id: 'bul-yesil-kare', group: 'sekil', text: 'Yeşil kareyi bul.'},
  { id: 'bul-yesil-ucgen', group: 'sekil', text: 'Yeşil üçgeni bul.'},
  { id: 'bul-yesil-yildiz', group: 'sekil', text: 'Yeşil yıldızı bul.'},
];

export const lineText = (id: string) => VOICE_LINES.find((l) => l.id === id)?.text ?? '';
export const lineNo = (id: string) => VOICE_LINES.findIndex((l) => l.id === id) + 1;
