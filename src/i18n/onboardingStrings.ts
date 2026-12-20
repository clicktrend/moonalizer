import { LocaleId } from './types';

export interface TourStepCopy {
  title: string;
  body: string;
  optional?: boolean;
}

export interface OnboardingStrings {
  restartTitle: string;
  closeLabel: string;
  backLabel: string;
  nextLabel: string;
  finishLabel: string;
  optionalTag: string;
  coreDoneCta: string;
  moreTipsCta: string;
  transitionHint: string;
  steps: [
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
  ];
}

export const ONBOARDING_STRINGS: Record<LocaleId, OnboardingStrings> = {
  de: {
    restartTitle: 'Einführung (Tour) starten',
    closeLabel: 'Einführung schließen',
    backLabel: 'Zurück',
    nextLabel: 'Weiter',
    finishLabel: 'Fertig',
    optionalTag: 'Optional',
    coreDoneCta: 'Loslegen',
    moreTipsCta: 'Profi-Tipps (5–7)',
    transitionHint: 'Fliegt zur Horizontansicht …',
    steps: [
      {
        title: '1. Standort wählen',
        body: 'Gib eine Stadt ein, nutze GPS, wähle eine Schnellwahl — oder klicke direkt auf einen beliebigen Punkt auf dem 3D-Globus.',
      },
      {
        title: '2. Monat & Datum wählen',
        body: 'Wähle den islamischen Monat (Hijri), ein festes Datum oder springe direkt zwischen den drei Sichtungsabenden und „Jetzt“.',
      },
      {
        title: '3. Horizontansicht öffnen',
        body: 'Klicke auf „Horizont“, um an deinen Standort zu landen und Sonne, Mondsichel und echte Dämmerung am 3D-Horizont zu sehen.',
      },
      {
        title: '4. Zeitregler: Sichtung & Live',
        body: 'Schiebe den Regler von -2h vor Sonnenuntergang bis in die Nacht (ideal für Aufbau & CCD-Kalibrierung) oder wechsle auf „Jetzt“ für den Live-Himmel.',
      },
      {
        title: '5. Sichtungskriterium ändern',
        body: 'Vergleiche verschiedene astronomische Modelle wie Odeh (2006), Yallop (1997), SAAO oder Diyanet/Istanbul direkt auf Karte und Horizont.',
        optional: true,
      },
      {
        title: '6. Filter: Wolken, Live-Cams & Overlays',
        body: 'Schalte Live-Kameras im 50-km-Umkreis, Open-Meteo-Wolken, 5°-Gradnetz, 10×50-Fernglas und das Kriterien-HUD nach Bedarf ein oder aus.',
        optional: true,
      },
      {
        title: '7. Zurück zum Globus',
        body: 'Mit einem Klick auf „Globus“ fliegst du jederzeit wieder zurück zur weltweiten 3D-Sichtbarkeitskarte.',
        optional: true,
      },
    ],
  },
  en: {
    restartTitle: 'Start guided tour',
    closeLabel: 'Close tour',
    backLabel: 'Back',
    nextLabel: 'Next',
    finishLabel: 'Done',
    optionalTag: 'Optional',
    coreDoneCta: 'Start exploring',
    moreTipsCta: 'Pro tips (5–7)',
    transitionHint: 'Flying to Horizon view…',
    steps: [
      {
        title: '1. Pick a Location',
        body: 'Search any city, use GPS, tap a quick preset — or click directly anywhere on the 3D globe.',
      },
      {
        title: '2. Choose Month & Date',
        body: 'Select the Hijri month, any calendar date, or jump directly between the three sighting evenings and “Now”.',
      },
      {
        title: '3. Open Horizon View',
        body: 'Click “Horizon” to descend to your site and inspect the real 3D twilight horizon, Sun, and lunar crescent.',
      },
      {
        title: '4. Time Scrubber: Sighting & Live',
        body: 'Scrub from -2h before sunset into the night (great for setup & solar alignment), or switch to “Now” for the live 24h sky.',
      },
      {
        title: '5. Switch Sighting Criterion',
        body: 'Compare Odeh (2006), Yallop (1997), SAAO, and Diyanet/Istanbul across both the global map and horizon HUD.',
        optional: true,
      },
      {
        title: '6. Filters: Clouds, Live Cams & Overlays',
        body: 'Toggle nearby live cameras (within 50 km), Open-Meteo horizon clouds, 5° grid, 10×50 binoculars reticle, and criteria HUD.',
        optional: true,
      },
      {
        title: '7. Back to Globe View',
        body: 'Click “Globe” anytime to fly smoothly back out to the global 3D crescent visibility map.',
        optional: true,
      },
    ],
  },
  ar: {
    restartTitle: 'بدء الجولة التعريفية',
    closeLabel: 'إغلاق الجولة',
    backLabel: 'السابق',
    nextLabel: 'التالي',
    finishLabel: 'تم',
    optionalTag: 'اختياري',
    coreDoneCta: 'ابدأ الآن',
    moreTipsCta: 'نصائح إضافية (5–7)',
    transitionHint: 'جارٍ الانتقال إلى عرض الأفق …',
    steps: [
      {
        title: '1. اختر الموقع',
        body: 'ابحث عن أي مدينة أو استخدم GPS أو انقر مباشرة على أي نقطة على الكرة الأرضية ثلاثية الأبعاد.',
      },
      {
        title: '2. اختر الشهر والتاريخ',
        body: 'حدد الشهر الهجري أو التاريخ أو تنقل مباشرة بين ليالي التحري الثلاث وخيار «الآن».',
      },
      {
        title: '3. افتح عرض الأفق',
        body: 'انقر على «الأفق» للهبوط إلى موقعك ومشاهدة الشمس والهلال والشفق الحقيقي فوق الأفق.',
      },
      {
        title: '4. شريط الوقت: التحري والمباشر',
        body: 'حرّك المؤشر من ساعتين قبل الغروب حتى الليل (للإعداد والمعايرة) أو انتقل إلى «الآن» للسماء المباشرة.',
      },
      {
        title: '5. تغيير معيار الرؤية',
        body: 'بدّل بين معايير عودة (2006) ويالوب (1997) وSAAO وديانت/إسطنبول للمقارنة الفورية.',
        optional: true,
      },
      {
        title: '6. الفلاتر: السحب والكاميرات الحية',
        body: 'فعّل الكاميرات الحية القريبة (50 كم)، وسحب Open-Meteo، والشبكة الدرجية، ودائرة المنظار 10×50.',
        optional: true,
      },
      {
        title: '7. العودة إلى الكرة الأرضية',
        body: 'انقر على «الكرة» في أي وقت للعودة إلى خريطة الرؤية العالمية ثلاثية الأبعاد.',
        optional: true,
      },
    ],
  },
  tr: {
    restartTitle: 'Rehber turu başlat',
    closeLabel: 'Turu kapat',
    backLabel: 'Geri',
    nextLabel: 'İleri',
    finishLabel: 'Bitti',
    optionalTag: 'İsteğe bağlı',
    coreDoneCta: 'Başla',
    moreTipsCta: 'İpuçları (5–7)',
    transitionHint: 'Ufuk görünümüne geçiliyor …',
    steps: [
      {
        title: '1. Konum Seç',
        body: 'Bir şehir ara, GPS kullan, hızlı şehirlerden seç veya doğrudan 3B küre üzerinde bir noktaya tıkla.',
      },
      {
        title: '2. Ay ve Tarih Seç',
        body: 'Hicri ayı, takvim tarihini seç ya da üç hilal akşamı ile “Şimdi” arasında tek tıkla geçiş yap.',
      },
      {
        title: '3. Ufuk Görünümünü Aç',
        body: 'Konumuna inip Güneş’i, hilali ve gerçek akşam alacakaranlığını görmek için “Ufuk”a tıkla.',
      },
      {
        title: '4. Zaman Kaydırıcısı: Gözlem & Canlı',
        body: 'Kurulum ve kalibrasyon için gün batımından 2 saat öncesinden geceye kaydır veya canlı gökyüzü için “Şimdi”yi seç.',
      },
      {
        title: '5. Kriteri Değiştir',
        body: 'Odeh (2006), Yallop (1997), SAAO ve Diyanet/İstanbul kriterlerini harita ve ufukta karşılaştır.',
        optional: true,
      },
      {
        title: '6. Filtreler: Bulutlar ve Canlı Kameralar',
        body: '50 km içindeki canlı kameraları, Open-Meteo bulutlarını, 5° ızgarayı, 10×50 dürbün halkasını aç/kapat.',
        optional: true,
      },
      {
        title: '7. Küre Görünümüne Dön',
        body: 'Dünya genelindeki 3B görünürlük haritasına dönmek için istediğin zaman “Küre”ye tıkla.',
        optional: true,
      },
    ],
  },
  id: {
    restartTitle: 'Mulai panduan singkat',
    closeLabel: 'Tutup panduan',
    backLabel: 'Kembali',
    nextLabel: 'Lanjut',
    finishLabel: 'Selesai',
    optionalTag: 'Opsional',
    coreDoneCta: 'Mulai pakai',
    moreTipsCta: 'Tips lanjutan (5–7)',
    transitionHint: 'Menuju tampilan Ufuk …',
    steps: [
      {
        title: '1. Pilih Lokasi',
        body: 'Cari kota, pakai GPS, pilih kota cepat, atau klik langsung titik mana saja di globe 3D.',
      },
      {
        title: '2. Pilih Bulan & Tanggal',
        body: 'Pilih bulan Hijriah, tanggal kalender, atau pindah langsung antar tiga malam rukyat dan “Sekarang”.',
      },
      {
        title: '3. Buka Tampilan Ufuk',
        body: 'Klik “Ufuk” untuk turun ke lokasi dan melihat posisi Matahari, hilal, serta senja 3D secara nyata.',
      },
      {
        title: '4. Penggeser Waktu: Rukyat & Langsung',
        body: 'Geser dari -2 jam sebelum magrib hingga malam (untuk kalibrasi alat) atau pilih “Sekarang” untuk langit langsung.',
      },
      {
        title: '5. Ubah Kriteria Rukyat',
        body: 'Bandingkan kriteria Odeh (2006), Yallop (1997), SAAO, dan Diyanet/Istanbul di peta dan ufuk.',
        optional: true,
      },
      {
        title: '6. Filter: Awan & Kamera Langsung',
        body: 'Aktifkan kamera langsung (radius 50 km), awan Open-Meteo, grid 5°, lingkaran binokular 10×50, dan panel kriteria.',
        optional: true,
      },
      {
        title: '7. Kembali ke Globe',
        body: 'Klik “Globe” kapan saja untuk kembali ke peta visibilitas hilal 3D seluruh dunia.',
        optional: true,
      },
    ],
  },
  ms: {
    restartTitle: 'Mulakan panduan ringkas',
    closeLabel: 'Tutup panduan',
    backLabel: 'Undur',
    nextLabel: 'Seterusnya',
    finishLabel: 'Selesai',
    optionalTag: 'Pilihan',
    coreDoneCta: 'Mula guna',
    moreTipsCta: 'Tip lanjut (5–7)',
    transitionHint: 'Menuju paparan Ufuk …',
    steps: [
      {
        title: '1. Pilih Lokasi',
        body: 'Cari bandar, guna GPS, pilih bandar pantas atau klik terus pada glob 3D.',
      },
      {
        title: '2. Pilih Bulan & Tarikh',
        body: 'Pilih bulan Hijrah, tarikh atau tukar terus antara tiga petang cerapan dan “Sekarang”.',
      },
      {
        title: '3. Buka Paparan Ufuk',
        body: 'Klik “Ufuk” untuk turun ke lokasi anda dan melihat Matahari, anak bulan serta senja 3D sebenar.',
      },
      {
        title: '4. Peluncur Masa: Cerapan & Langsung',
        body: 'Luncur dari -2 jam sebelum maghrib hingga malam untuk penentukuran alat atau pilih “Sekarang” untuk langit langsung.',
      },
      {
        title: '5. Tukar Kriteria Cerapan',
        body: 'Bandingkan kriteria Odeh (2006), Yallop (1997), SAAO dan Diyanet/Istanbul dengan satu klik.',
        optional: true,
      },
      {
        title: '6. Penapis: Awan & Kamera Langsung',
        body: 'Hidupkan kamera langsung berhampiran (50 km), awan Open-Meteo, grid 5° dan bulatan binokular 10×50.',
        optional: true,
      },
      {
        title: '7. Kembali ke Glob',
        body: 'Klik “Glob” pada bila-bila masa untuk kembali ke peta keterlihatan hilal 3D sedunia.',
        optional: true,
      },
    ],
  },
  ur: {
    restartTitle: 'رہنمائی شروع کریں',
    closeLabel: 'رہنمائی بند کریں',
    backLabel: 'پیچھے',
    nextLabel: 'آگے',
    finishLabel: 'مکمل',
    optionalTag: 'اختیاری',
    coreDoneCta: 'شروع کریں',
    moreTipsCta: 'مزید نکات (5–7)',
    transitionHint: 'افق کے منظر پر جا رہے ہیں …',
    steps: [
      {
        title: '1. مقام منتخب کریں',
        body: 'شہر تلاش کریں، GPS استعمال کریں یا 3D گلوب پر براہِ راست کسی بھی جگہ کلک کریں۔',
      },
      {
        title: '2. مہینہ اور تاریخ چنیں',
        body: 'ہجری مہینہ، تاریخ منتخب کریں یا رویت کی تین شاموں اور «ابھی» کے درمیان منتخب کریں۔',
      },
      {
        title: '3. افق کا منظر کھولیں',
        body: 'اپنے مقام پر اترنے اور سورج، ہلال اور اصل شفق دیکھنے کے لیے «افق» پر کلک کریں۔',
      },
      {
        title: '4. ٹائم سلائیڈر: رویت اور لائیو',
        body: 'غروب سے 2 گھنٹے پہلے سے رات تک سلائیڈر گھمائیں یا براہِ راست آسمان کے لیے «ابھی» منتخب کریں۔',
      },
      {
        title: '5. معیار تبدیل کریں',
        body: 'عودہ (2006)، یالوپ (1997)، SAAO اور دیانت/استنبول معیاروں کا موازنہ کریں۔',
        optional: true,
      },
      {
        title: '6. فلٹرز: بادل اور لائیو کیمرے',
        body: 'قریبی لائیو کیمرے (50 کلومیٹر)، Open-Meteo بادل، 5° گرڈ اور 10×50 دوربین دائرہ آن/آف کریں۔',
        optional: true,
      },
      {
        title: '7. گلوب پر واپس جائیں',
        body: 'عالمی 3D نقشے پر واپس جانے کے لیے کسی بھی وقت «گلوب» پر کلک کریں۔',
        optional: true,
      },
    ],
  },
  fa: {
    restartTitle: 'شروع راهنمای سریع',
    closeLabel: 'بستن راهنما',
    backLabel: 'قبلی',
    nextLabel: 'بعدی',
    finishLabel: 'پایان',
    optionalTag: 'اختیاری',
    coreDoneCta: 'شروع کنید',
    moreTipsCta: 'نکات بیشتر (۵–۷)',
    transitionHint: 'انتقال به نمای افق …',
    steps: [
      {
        title: '۱. انتخاب مکان',
        body: 'شهر را جستجو کنید، از GPS استفاده کنید یا مستقیماً روی هر نقطه از کره سه‌بعدی کلیک کنید.',
      },
      {
        title: '۲. انتخاب ماه و تاریخ',
        body: 'ماه قمری و تاریخ را انتخاب کنید یا بین سه شب استهلال و حالت «اکنون» جابه‌جا شوید.',
      },
      {
        title: '۳. باز کردن نمای افق',
        body: 'روی «افق» کلیک کنید تا به مکان خود فرود بیایید و خورشید، هلال ماه و شفق واقعی را ببینید.',
      },
      {
        title: '۴. نوار زمان: استهلال و زنده',
        body: 'زمان را از ۲ ساعت پیش از غروب تا شب تنظیم کنید (مناسب کالیبراسیون) یا «اکنون» را برای آسمان زنده بزنید.',
      },
      {
        title: '۵. تغییر معیار رؤیت',
        body: 'معیارهای عوده (۲۰۰۶)، یالوپ (۱۹۹۷)، SAAO و دیانت/استانبول را مقایسه کنید.',
        optional: true,
      },
      {
        title: '۶. فیلترها: ابرها و دوربین زنده',
        body: 'دوربین‌های زنده اطراف (۵۰ کیلومتر)، ابرهای Open-Meteo، شبکه ۵ درجه و دایره دوربین ۱۰×۵۰ را فعال کنید.',
        optional: true,
      },
      {
        title: '۷. بازگشت به کره',
        body: 'هر زمان خواستید با یک کلیک روی «کره» به نقشه جهانی سه‌بعدی بازگردید.',
        optional: true,
      },
    ],
  },
  fr: {
    restartTitle: 'Lancer la visite guidée',
    closeLabel: 'Fermer la visite',
    backLabel: 'Retour',
    nextLabel: 'Suivant',
    finishLabel: 'Terminer',
    optionalTag: 'Optionnel',
    coreDoneCta: 'Commencer',
    moreTipsCta: 'Astuces (5–7)',
    transitionHint: 'Descente vers l’horizon …',
    steps: [
      {
        title: '1. Choisir un lieu',
        body: 'Recherchez une ville, utilisez le GPS, choisissez un raccourci ou cliquez directement sur le globe 3D.',
      },
      {
        title: '2. Choisir le mois et la date',
        body: 'Sélectionnez le mois hégirien, une date précise ou basculez entre les trois soirs d’observation et « Maintenant ».',
      },
      {
        title: '3. Ouvrir la vue Horizon',
        body: 'Cliquez sur « Horizon » pour descendre sur site et observer le Soleil, le croissant et le crépuscule 3D.',
      },
      {
        title: '4. Curseur temps : Observation & Direct',
        body: 'Faites glisser de -2h avant le coucher du Soleil jusqu’à la nuit, ou passez en mode « Maintenant » pour le ciel en direct.',
      },
      {
        title: '5. Changer de critère',
        body: 'Comparez Odeh (2006), Yallop (1997), SAAO et Diyanet/Istanbul sur la carte et l’horizon.',
        optional: true,
      },
      {
        title: '6. Filtres : Nuages et caméras en direct',
        body: 'Activez les webcams à proximité (50 km), les nuages Open-Meteo, la grille 5° et le cercle jumelles 10×50.',
        optional: true,
      },
      {
        title: '7. Retour au globe',
        body: 'Cliquez sur « Globe » à tout moment pour revenir à la carte mondiale 3D.',
        optional: true,
      },
    ],
  },
  bn: {
    restartTitle: 'গাইডেড ট্যুর শুরু করুন',
    closeLabel: 'ট্যুর বন্ধ করুন',
    backLabel: 'পেছনে',
    nextLabel: 'পরবর্তী',
    finishLabel: 'শেষ',
    optionalTag: 'ঐচ্ছিক',
    coreDoneCta: 'শুরু করুন',
    moreTipsCta: 'আরও টিপস (৫–৭)',
    transitionHint: 'দিগন্ত দৃশ্যে যাচ্ছে …',
    steps: [
      {
        title: '১. অবস্থান নির্বাচন করুন',
        body: 'শহর খুঁজুন, GPS ব্যবহার করুন বা সরাসরি 3D গ্লোবের যেকোনো স্থানে ক্লিক করুন।',
      },
      {
        title: '২. মাস ও তারিখ বাছাই করুন',
        body: 'হিজরি মাস, তারিখ বাছাই করুন অথবা তিন সন্ধ্যা ও “এখন” এর মধ্যে সরাসরি পরিবর্তন করুন।',
      },
      {
        title: '৩. দিগন্ত দৃশ্য খুলুন',
        body: 'আপনার অবস্থানে নেমে সূর্য, নতুন চাঁদ ও বাস্তব গোধূলি দেখতে “দিগন্ত” ক্লিক করুন।',
      },
      {
        title: '৪. সময় স্লাইডার: পর্যবেক্ষণ ও লাইভ',
        body: 'সূর্যাস্তের ২ ঘণ্টা আগে থেকে রাত পর্যন্ত স্লাইড করুন অথবা লাইভ আকাশের জন্য “এখন” বেছে নিন।',
      },
      {
        title: '৫. মানদণ্ড পরিবর্তন করুন',
        body: 'ওদেহ (২০০৬), ইয়ালপ (১৯৯৭), SAAO এবং দিয়ানেত/ইস্তানবুল মানদণ্ড তুলনা করুন।',
        optional: true,
      },
      {
        title: '৬. ফিল্টার: মেঘ ও লাইভ ক্যামেরা',
        body: '৫০ কিমির মধ্যে লাইভ ক্যামেরা, Open-Meteo মেঘ, ৫° গ্রিড ও ১০×৫০ বাইনোকুলার বৃত্ত চালু/বন্ধ করুন।',
        optional: true,
      },
      {
        title: '৭. গ্লোবে ফিরে যান',
        body: 'বিশ্বব্যাপী 3D মানচিত্রে ফিরে যেতে যেকোনো সময় “গ্লোব” ক্লিক করুন।',
        optional: true,
      },
    ],
  },
  bs: {
    restartTitle: 'Pokreni brzi vodič',
    closeLabel: 'Zatvori vodič',
    backLabel: 'Nazad',
    nextLabel: 'Dalje',
    finishLabel: 'Završi',
    optionalTag: 'Opcionalno',
    coreDoneCta: 'Kreni',
    moreTipsCta: 'Dodatni savjeti (5–7)',
    transitionHint: 'Prelazak na horizont …',
    steps: [
      {
        title: '1. Odaberi lokaciju',
        body: 'Pretraži grad, koristi GPS, odaberi brzu lokaciju ili klikni direktno na 3D globus.',
      },
      {
        title: '2. Odaberi mjesec i datum',
        body: 'Izaberi hidžretski mjesec, datum ili jednim klikom prelazi između tri večeri posmatranja i “Sada”.',
      },
      {
        title: '3. Otvori pogled horizonta',
        body: 'Klikni “Horizont” da se spustiš na lokaciju i vidiš Sunce, mlađak i stvarni sumrak na 3D horizontu.',
      },
      {
        title: '4. Vremenski klizač: Posmatranje i Uživo',
        body: 'Klizi od -2h prije zalaska Sunca do noći (za postavljanje opreme) ili odaberi “Sada” za nebo uživo.',
      },
      {
        title: '5. Promijeni kriterij',
        body: 'Usporedi Odeh (2006), Yallop (1997), SAAO i Diyanet/Istanbul na mapi i horizontu.',
        optional: true,
      },
      {
        title: '6. Filteri: Oblaci i kamere uživo',
        body: 'Uključi/isključi kamere uživo u krugu 50 km, Open-Meteo oblake, 5° mrežu i 10×50 dvogled krug.',
        optional: true,
      },
      {
        title: '7. Nazad na globus',
        body: 'Klikni “Globus” bilo kada da se vratiš na globalnu 3D kartu vidljivosti.',
        optional: true,
      },
    ],
  },
  es: {
    restartTitle: 'Iniciar visita guiada',
    closeLabel: 'Cerrar guía',
    backLabel: 'Atrás',
    nextLabel: 'Siguiente',
    finishLabel: 'Listo',
    optionalTag: 'Opcional',
    coreDoneCta: 'Empezar',
    moreTipsCta: 'Consejos (5–7)',
    transitionHint: 'Volando al horizonte …',
    steps: [
      {
        title: '1. Elige una ubicación',
        body: 'Busca una ciudad, usa el GPS, toca un acceso rápido o haz clic directamente en el globo 3D.',
      },
      {
        title: '2. Selecciona mes y fecha',
        body: 'Elige el mes islámico (Hégira), una fecha exacta o cambia entre las tres tardes de avistamiento y “Ahora”.',
      },
      {
        title: '3. Abre la vista Horizonte',
        body: 'Haz clic en “Horizonte” para descender al lugar y ver el Sol, el creciente lunar y el crepúsculo en 3D.',
      },
      {
        title: '4. Control de tiempo: Avistamiento y Vivo',
        body: 'Desliza desde -2h antes del ocaso hasta la noche (ideal para calibración) o cambia a “Ahora” para el cielo en vivo.',
      },
      {
        title: '5. Cambiar criterio',
        body: 'Compara Odeh (2006), Yallop (1997), SAAO y Diyanet/Estambul tanto en el globo como en el horizonte.',
        optional: true,
      },
      {
        title: '6. Filtros: Nubes y cámaras en vivo',
        body: 'Activa o desactiva cámaras cercanas (50 km), nubes Open-Meteo, cuadrícula 5°, binoculares 10×50 y HUD de criterios.',
        optional: true,
      },
      {
        title: '7. Volver al globo',
        body: 'Haz clic en “Globo” en cualquier momento para regresar al mapa 3D mundial.',
        optional: true,
      },
    ],
  },
};
