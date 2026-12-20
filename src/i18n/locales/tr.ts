import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortTr(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'İçtima öncesi';
  if (zone === 'moonset-before-sunset') return 'Ay güneşten önce batar';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Sağlandı (≥8° / ≥5°)' : 'Sağlanmadı';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Kolay görülür';
      case 'B':
        return 'B · Çok açık hava';
      case 'C':
        return 'C · Dürbün gerekebilir';
      case 'D':
        return 'D · Sadece optik';
      case 'E':
        return 'E · Görülmez';
      default:
        return 'F · Danjon sınırı';
    }
  }
  switch (zone) {
    case 'A':
      return 'Çıplak göz';
    case 'B':
      return 'Belki çıplak göz';
    case 'C':
    case 'D':
      return 'Optik yardım';
    default:
      return 'Görülmez';
  }
}

export const tr: TranslationDict = {
  meta: {
    id: 'tr',
    nativeName: 'Türkçe',
    englishName: 'Turkish',
    shortCode: 'TR',
    dir: 'ltr',
  },
  nav: {
    globe: 'Küre',
    horizon: 'Ufuk',
    openPanel: 'Konum ve analizi göster',
    hidePanel: 'Yan paneli gizle',
    flightDirectTitle: 'Uçuş rotası: Kontrollü iniş',
    flightOrbitTitle: 'Uçuş rotası: Güneş ufku yörüngesi',
    basemapTitle: 'Harita stilini değiştir',
    basemapSatellite: 'Uydu',
    basemapDark: 'Koyu',
    opacityTitle: 'Görünürlük bölgeleri opaklığı',
    opacityLabel: 'Bölge opaklığı',
    redLightTitle: 'Kırmızı ışık gece görüş modu',
    settingsTitle: 'Kriter, hilal türü ve dil',
    criterionLabel: 'Görünürlük kriteri',
    crescentTypeLabel: 'Hilal türü',
    eveningCrescent: 'Akşam hilali (Yeni ay)',
    morningCrescent: 'Sabah hilali (Eski ay)',
    languageLabel: 'Dil',
  },
  search: {
    placeholder: 'Konum ara …',
    gpsTitle: 'Mevcut GPS konumunu kullan',
    gpsNotSupported: 'Bu tarayıcı konum servislerini desteklemiyor.',
    gpsFailed: 'Konum belirlenemedi.',
    noResults: 'Konum bulunamadı.',
    searchFailed: 'Konum araması başarısız.',
    selectedLocation: 'Seçili konum',
    defaultLocation: 'Konum',
  },
  presets: {
    mecca: 'Mekke',
    cologne: 'Köln',
    istanbul: 'İstanbul',
    capetown: 'Cape Town',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Hicri ay',
    hijriYearLabel: 'Hicri yıl',
    gregorianDateLabel: 'Miladi tarih',
    eveningsGroupLabel: 'Gözlem akşamları',
    eveningLabel: (idx) => `Akşam ${idx + 1}`,
  },
  hijriMonths: [
    'Muharrem',
    'Safer',
    'Rebiülevvel',
    'Rebiülahir',
    'Cemaziyelevvel',
    'Cemaziyelahir',
    'Recep',
    'Şaban',
    'Ramazan',
    'Şevval',
    'Zilkade',
    'Zilhicce',
  ],
  compass: ['K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD', 'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'],
  planets: {
    Venus: 'Venüs',
    Mercury: 'Merkür',
    Jupiter: 'Jüpiter',
    Saturn: 'Satürn',
    Mars: 'Mars',
  },
  inspector: {
    sunsetShort: 'GB',
    sunriseShort: 'GD',
    peakLabel: 'Zirve',
    moonsetShort: 'AB',
    moonriseShort: 'AD',
    altitudeShort: 'Yükseklik',
    fieldGuideSummary: 'Saha rehberi ve ekipman',
    weatherLoading: 'Hava durumu yükleniyor …',
    weatherErrorPrefix: 'Hava',
    weatherLowCloud: 'Alçak',
    weatherTotalCloud: 'Toplam',
    weatherVisibility: 'Görüş',
    weatherLive: 'Canlı',
    weatherEra5: 'ERA5',
    weatherClimatology: 'İklim',
    weatherQualityClear: 'Açık',
    weatherQualityFair: 'İyi',
    weatherQualityMixed: 'Bulutlu',
    weatherQualityDense: 'Yoğun',
    expertTitle: 'Uzman efemeris verileri',
    conjGeo: 'İçtima (yer m.)',
    conjTopo: 'İçtima (yüzey)',
    lagTime: 'Mekis süresi',
    moonAge: 'Ay yaşı',
    elongation: 'Açısal uzaklık',
    crescentWidth: "Hilal kalınlığı W'",
    illumination: 'Aydınlanma',
    elevation: 'Rakım',
    expandSheet: 'Detayları aç',
    collapseSheet: 'Detayları kapat',
  },
  weatherSummary: {
    clear: 'Batı ufku çok açık, hilal gözlemi için mükemmel koşullar',
    mostlyClear: 'Çoğunlukla açık, hafif ince bulut veya pus olabilir',
    partlyCloudy: 'Parçalı bulutlu — ufukta bulut açıklıklarını bekleyin',
    heavyClouds: 'Ufukta yoğun bulut veya pus — zorlu gözlem koşulları',
    overcast: 'Ufuk tamamen kapalı — gözlem neredeyse imkânsız',
    era5Prefix: 'Tarihsel analiz (ERA5)',
    climatology: (years, avgCloudPct) =>
      `İklim ortalaması (bu tarih için ${years} yıl): ort. %${avgCloudPct} bulutluluk`,
  },
  legend: {
    ariaLabel: 'Görünürlük açıklaması',
    nakedEye: 'Çıplak göz',
    maybeNakedEye: 'Belki',
    opticalAid: 'Dürbün',
    notVisible: 'Görülmez',
    moonBeforeSun: 'GB öncesi',
    beforeConj: 'İçtima ön.',
    met: 'Sağlandı',
    notMet: 'Sağlanmadı',
    bestTime: 'En İyi Zaman',
    sunset: 'Gün batımı',
    sunrise: 'Gün doğumu',
    computingContours: 'Konturlar hesaplanıyor …',
  },
  globe: {
    webglUnavailableTitle: '3B Küre kullanılamıyor',
    webglUnavailableHint: 'WebGL olmadan tüm hesaplamalar için yukarıdan Ufuk görünümüne geçin.',
  },
  horizon: {
    noSunsetTitle: 'Bu tarih ve enlemde gün batımı yok',
    noSunsetBody: 'Ufuk görünümü için 60° G ile 60° K arasında bir enlem seçin.',
    backToGlobe: '3B Küreye dön',
    gridTitle: '5° ızgarayı aç/kapat',
    binocularsTitle: '10×50 dürbün halkasını aç/kapat',
    criteriaTitle: 'Canlı kriter karşılaştırmasını aç/kapat',
    recenterTitle: 'Güneş ve Ay’a yeniden ortala',
    playTitle: 'Oynat',
    pauseTitle: 'Duraklat',
    minus15Title: 'Gün batımından 15 dk önce',
    sunsetTitle: 'Gün batımı',
    bestTimeTitle: 'En İyi Zaman (ideal gözlem anı)',
    sunsetLabel: 'Gün batımı',
    sunriseLabel: 'Gün doğumu',
    minBeforeEvent: (mins, isEvening) => `${isEvening ? 'GB' : 'GD'} öncesi ${mins} dk`,
    minAfterEvent: (mins, isEvening) => `${isEvening ? 'GB' : 'GD'} sonrası +${mins} dk`,
    moonLabel: 'Ay',
    sunLabel: 'Güneş',
    heightShort: 'Y',
    binocularsLabel: '10×50 Dürbün (5°)',
    offscreenMoonRight: (compass, az) => `Ay ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Ay ${compass} (${az}°)`,
    canvasAria:
      'Güneş, hilal, yörünge ve gezegenlerle etkileşimli 360° ufuk — etrafa bakmak için sürükleyin, ortalamak için çift tıklayın',
    scrubberAria: 'Gün batımına göre dakika cinsinden ufuk zamanı',
    suMarker: 'GB',
  },
  instantHud: {
    preConjHeadline: 'İçtima öncesi · Hilal henüz doğmadı',
    preConjShort: 'İçtima öncesi',
    belowHorizonHeadline: 'Ay ufkun altında',
    belowHorizonShort: 'Ufuk altında',
    daylightHeadline: (sunAlt) => `Güneş hâlâ yukarıda (+${sunAlt}°)`,
    daylightShort: 'Gündüz göğü',
    danjonHeadline: (arcl) => `Danjon sınırı (ARCL ${arcl}° < 6,4°)`,
    danjonShort: 'Danjon sınırı',
    sunsetBrightHeadline: 'Gün batımı · Gökyüzü çok parlak',
    twilightHeadline: (sunAlt) => `Alacakaranlık · Güneş ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'Odeh (2006)',
      yallop: 'Yallop (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'Diyanet / İstanbul',
    },
    shortNames: {
      odeh: 'Odeh',
      yallop: 'Yallop',
      saao: 'SAAO',
      diyanet: 'Diyanet',
    },
    zoneShort: zoneShortTr,
  },
  guide: {
    beforeConjVerdict: 'Astronomik içtima henüz gerçekleşmedi — hilal mevcut değil.',
    beforeConjEquip: 'Bir sonraki akşama geçin.',
    beforeConjSteps: [
      'Yerel gün batımında içtima henüz gerçekleşmemiştir.',
      'İlk gerçekçi gözlem akşamı için yukarıdan bir sonraki günü seçin.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'Ay Güneş’ten önce batıyor — gözlem mümkün değil.'
        : 'Ay Güneş’ten sonra doğuyor — gözlem mümkün değil.',
    moonBeforeSunEquip: 'Ertesi güne geçin.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Gün batımında Ay zaten ufkun altındadır.'
        : 'Gün doğumundan önce Ay henüz doğmamıştır.',
    handLessThanOneFinger: 'yaklaşık 1 parmak genişliği',
    handOneToTwoFingers: 'yaklaşık 1–2 parmak genişliği',
    handTwoToThreeFingers: 'yaklaşık 2–3 parmak genişliği',
    handHalfFist: 'yaklaşık yarım yumruk',
    handAlmostFist: 'neredeyse 1 yumruk',
    handOneFist: 'yaklaşık 1 yumruk genişliği',
    handOneHalfFists: 'yaklaşık 1,5 yumruk genişliği',
    handSpan: 'yaklaşık 1 karış',
    handManyFists: (count) => `yaklaşık ${count} yumruk genişliği`,
    almostVertical: 'neredeyse tam gün batımı noktasının üzerinde',
    rightOfSunset: (handRule, deg) => `gün batımının ${handRule} (${deg}°) sağında`,
    leftOfSunset: (handRule, deg) => `gün batımının ${handRule} (${deg}°) solunda`,
    handRuleFull: (altRule, sideRule) =>
      `Kolunuzu ufka doğru uzatın: ufkun ${altRule} üzerinde ve ${sideRule}.`,
    planetDirect: 'tam',
    planetLeftOf: 'solunda',
    planetRightOf: 'sağında',
    planetSameHeight: 'aynı yükseklikte',
    planetBelow: 'altında',
    planetAbove: 'üzerinde',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Görsel rehber: Hilal, ${planetName} gezegeninin yaklaşık ${sepDeg}° ${vert} / ${horiz} (kadir ${mag}).`,
    verdictAstroWeak: 'Astronomik olarak çok zayıf — hilal alacakaranlıkta kaybolur.',
    verdictCloudy: (shortZone) =>
      `Astronomik olarak ${shortZone}, ancak hava verileri ufukta yoğun bulut gösteriyor.`,
    verdictHigh: 'Yüksek gözlem şansı — batı ufkunda elverişli koşullar.',
    verdictMedium: 'Orta şans — açık ufuk ve alacakaranlıkta sabır gerekir.',
    verdictLow: 'Düşük şans — yalnızca çok berrak havada veya dürbünle olası.',
    equipA: 'Açık ufukta çıplak göz yeterlidir (dürbün erken bulmaya yardımcı olur).',
    equipB: 'Çıplak gözle zorlu — 8×42 veya 10×50 dürbün şiddetle önerilir.',
    equipCD: 'Yalnızca 10×50 dürbün veya üçayak üzerinde küçük teleskopla anlamlıdır.',
    equipNone: 'Teleskopla bile parlak alacakaranlıktan ayırt etmek çok zordur.',
    step1: (timeBefore, compass) =>
      `Gün batımından 15 dakika önce (${timeBefore}) ${compass} yönüne açık görüşlü yüksek bir nokta seçin.`,
    step2:
      'Güneşin battığı noktayı uzaktaki bir ağaç, bina veya tepeyle işaretleyin ki batımdan sonra yönü kaybetmeyin.',
    step3: (windowStart, altRule) =>
      `${windowStart} itibarıyla ufkun ${altRule} üzerini sabırla tarayın — ince hilal çoğunlukla gökyüzü karardıkça belirir.`,
  },
};
