import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortUr(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'اجتماع سے قبل';
  if (zone === 'moonset-before-sunset') return 'چاند پہلے غروب';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'پورا (≥8° / ≥5°)' : 'پورا نہیں';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · باآسانی نظر آئے';
      case 'B':
        return 'B · صاف مطلع پر';
      case 'C':
        return 'C · دوربین درکار ممکن';
      case 'D':
        return 'D · صرف دوربین سے';
      case 'E':
        return 'E · نظر نہیں آئے گا';
      default:
        return 'F · ڈانجون حد';
    }
  }
  switch (zone) {
    case 'A':
      return 'عام آنکھ سے';
    case 'B':
      return 'ممکنہ عام آنکھ';
    case 'C':
    case 'D':
      return 'دوربین/ٹیلی سکوپ';
    default:
      return 'نظر نہیں آئے گا';
  }
}

export const ur: TranslationDict = {
  meta: {
    id: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    shortCode: 'UR',
    dir: 'rtl',
  },
  nav: {
    globe: 'گلوب',
    horizon: 'افق',
    openPanel: 'مقام اور تجزیہ دکھائیں',
    hidePanel: 'سائیڈ بار چھپائیں',
    flightDirectTitle: 'پرواز کا راستہ: براہ راست لینڈنگ',
    flightOrbitTitle: 'پرواز کا راستہ: سورج کے افق کا چکر',
    basemapTitle: 'نقشے کا انداز بدلیں',
    basemapSatellite: 'سیٹلائٹ',
    basemapDark: 'تاریک',
    opacityTitle: 'رویت زونز کی شفافیت',
    opacityLabel: 'زون شفافیت',
    redLightTitle: 'سرخ روشنی نائٹ ویژن موڈ',
    settingsTitle: 'معیار، ہلال کی قسم اور زبان',
    criterionLabel: 'رویت ہلال کا معیار',
    crescentTypeLabel: 'ہلال کی قسم',
    eveningCrescent: 'شام کا ہلال (نیا چاند)',
    morningCrescent: 'صبح کا ہلال (آخری تاریخ)',
    languageLabel: 'زبان',
  },
  search: {
    placeholder: 'شہر یا مقام تلاش کریں …',
    gpsTitle: 'موجودہ GPS مقام استعمال کریں',
    gpsNotSupported: 'یہ براؤزر لوکیشن سروس کو سپورٹ نہیں کرتا۔',
    gpsFailed: 'موجودہ مقام معلوم نہیں ہو سکا۔',
    noResults: 'کوئی مقام نہیں ملا۔',
    searchFailed: 'مقام کی تلاش ناکام رہی۔',
    selectedLocation: 'منتخب مقام',
    defaultLocation: 'مقام',
  },
  presets: {
    mecca: 'مکہ مکرمہ',
    cologne: 'کولون',
    istanbul: 'استنبول',
    capetown: 'کیپ ٹاؤن',
    lima: 'لیما',
  },
  date: {
    hijriMonthLabel: 'ہجری مہینہ',
    hijriYearLabel: 'ہجری سال',
    gregorianDateLabel: 'عیسوی تاریخ',
    eveningsGroupLabel: 'رویت کی شامیں',
    eveningLabel: (idx) => `شام ${idx + 1}`,
  },
  hijriMonths: [
    'محرم',
    'صفر',
    'ربیع الاول',
    'ربیع الثانی',
    'جمادی الاول',
    'جمادی الثانی',
    'رجب',
    'شعبان',
    'رمضان',
    'شوال',
    'ذوالقعدہ',
    'ذوالحجہ',
  ],
  compass: [
    'شمال',
    'ش ش م',
    'شمال مشرق',
    'م ش م',
    'مشرق',
    'م ج م',
    'جنوب مشرق',
    'ج ج م',
    'جنوب',
    'ج ج غ',
    'جنوب مغرب',
    'غ ج غ',
    'مغرب',
    'غ ش غ',
    'شمال مغرب',
    'ش ش غ',
  ],
  planets: {
    Venus: 'زہرہ',
    Mercury: 'عطارد',
    Jupiter: 'مشتری',
    Saturn: 'زحل',
    Mars: 'مریخ',
  },
  inspector: {
    sunsetShort: 'غروب',
    sunriseShort: 'طلوع',
    peakLabel: 'بہترین وقت',
    moonsetShort: 'غروبِ قمر',
    moonriseShort: 'طلوعِ قمر',
    altitudeShort: 'بلندی',
    fieldGuideSummary: 'میدانی رہنمائی اور آلات',
    weatherLoading: 'موسمی ڈیٹا لوڈ ہو رہا ہے …',
    weatherErrorPrefix: 'موسم',
    weatherLowCloud: 'نچلے بادل',
    weatherTotalCloud: 'کل بادل',
    weatherVisibility: 'حدِ نگاہ',
    weatherLive: 'لائیو',
    weatherEra5: 'ERA5',
    weatherClimatology: 'موسمیات',
    weatherQualityClear: 'صاف',
    weatherQualityFair: 'اچھا',
    weatherQualityMixed: 'ابرآلود',
    weatherQualityDense: 'گھنا',
    expertTitle: 'ماہر فلکیاتی اعداد و شمار',
    conjGeo: 'مرکزی اجتماع',
    conjTopo: 'سطحی اجتماع',
    lagTime: 'مدتِ مکث',
    moonAge: 'چاند کی عمر',
    elongation: 'بُعد (ARCL)',
    crescentWidth: "ہلال کی موٹائی W'",
    illumination: 'روشنی کا تناسب',
    elevation: 'سطح سمندر سے بلندی',
    expandSheet: 'تفصیلات کھولیں',
    collapseSheet: 'تفصیلات بند کریں',
  },
  weatherSummary: {
    clear: 'مغربی افق نہایت صاف ہے، رویت کے لیے بہترین حالات',
    mostlyClear: 'زیادہ تر مطلع صاف، ہلکے بادل یا معمولی دھند ممکن',
    partlyCloudy: 'جزوی ابرآلود — افق پر بادلوں کے درمیان خلا کا انتظار کریں',
    heavyClouds: 'افق پر گھنے بادل یا دھند — رویت مشکل',
    overcast: 'افق مکمل طور پر بادلوں سے ڈھکا ہوا — رویت تقریباً ناممکن',
    era5Prefix: 'تاریخی تجزیہ (ERA5)',
    climatology: (years, avgCloudPct) =>
      `موسمیاتی اوسط (اس تاریخ کے ${years} سال): اوسطاً ${avgCloudPct}% بادل`,
  },
  legend: {
    ariaLabel: 'رویت کی علامات',
    nakedEye: 'آنکھ',
    maybeNakedEye: 'ممکن',
    opticalAid: 'دوربین',
    notVisible: 'غیر مرئی',
    moonBeforeSun: 'غروب سے قبل',
    beforeConj: 'قبل اجتماع',
    met: 'پورا',
    notMet: 'نہیں',
    bestTime: 'بہترین وقت',
    sunset: 'غروبِ آفتاب',
    sunrise: 'طلوعِ آفتاب',
    computingContours: 'نقشہ تیار ہو رہا ہے …',
  },
  globe: {
    webglUnavailableTitle: 'تھری ڈی گلوب دستیاب نہیں',
    webglUnavailableHint: 'بغیر WebGL تمام حسابات کے لیے اوپر سے افق کا منظر منتخب کریں۔',
  },
  horizon: {
    noSunsetTitle: 'اس تاریخ اور عرض بلد پر غروبِ آفتاب نہیں',
    noSunsetBody: 'افق کا منظر دیکھنے کے لیے 60° جنوب سے 60° شمال کے درمیان مقام چنیں۔',
    backToGlobe: 'تھری ڈی گلوب پر واپس جائیں',
    gridTitle: '5° گرڈ دکھائیں/چھپائیں',
    binocularsTitle: '10×50 دوربین دائرہ دکھائیں/چھپائیں',
    criteriaTitle: 'لائیو معیارات کا موازنہ دکھائیں/چھپائیں',
    recenterTitle: 'سورج اور چاند پر دوبارہ مرکز کریں',
    playTitle: 'چلائیں',
    pauseTitle: 'روکیں',
    minus15Title: 'غروبِ آفتاب سے 15 منٹ پہلے',
    sunsetTitle: 'غروبِ آفتاب',
    bestTimeTitle: 'بہترین وقت (رویت کا موزوں لمحہ)',
    sunsetLabel: 'غروبِ آفتاب',
    sunriseLabel: 'طلوعِ آفتاب',
    minBeforeEvent: (mins, isEvening) => `${isEvening ? 'غروب' : 'طلوع'} سے ${mins} منٹ قبل`,
    minAfterEvent: (mins, isEvening) => `${isEvening ? 'غروب' : 'طلوع'} کے ${mins} منٹ بعد`,
    moonLabel: 'چاند',
    sunLabel: 'سورج',
    heightShort: 'بلندی',
    binocularsLabel: 'دوربین 10×50 (°5)',
    offscreenMoonRight: (compass, az) => `چاند ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← چاند ${compass} (${az}°)`,
    canvasAria:
      'سورج، ہلال، مدار اور سیاروں کے ساتھ 360° انٹرایکٹو افق — چاروں طرف دیکھنے کے لیے گھسیٹیں، مرکز کے لیے ڈبل کلک کریں',
    scrubberAria: 'غروبِ آفتاب کے لحاظ سے افق کا وقت منٹوں میں',
    suMarker: 'غروب',
  },
  instantHud: {
    preConjHeadline: 'اجتماع سے قبل · نیا چاند ابھی نہیں بنا',
    preConjShort: 'قبل اجتماع',
    belowHorizonHeadline: 'چاند افق سے نیچے ہے',
    belowHorizonShort: 'افق سے نیچے',
    daylightHeadline: (sunAlt) => `سورج ابھی اوپر ہے (+${sunAlt}°)`,
    daylightShort: 'دن کا آسمان',
    danjonHeadline: (arcl) => `ڈانجون حد (ARCL ${arcl}° < 6.4°)`,
    danjonShort: 'ڈانجون حد',
    sunsetBrightHeadline: 'غروبِ آفتاب · آسمان بہت روشن',
    twilightHeadline: (sunAlt) => `شفق · سورج ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'عودہ (2006)',
      yallop: 'یالوپ (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'دیانت / استنبول',
    },
    shortNames: {
      odeh: 'عودہ',
      yallop: 'یالوپ',
      saao: 'SAAO',
      diyanet: 'دیانت',
    },
    zoneShort: zoneShortUr,
  },
  guide: {
    beforeConjVerdict: 'فلکیاتی اجتماع ابھی نہیں ہوا — ہلال موجود نہیں۔',
    beforeConjEquip: 'اگلی شام منتخب کریں۔',
    beforeConjSteps: [
      'مقامی غروبِ آفتاب تک اجتماع واقع نہیں ہوا۔',
      'پہلی ممکنہ رویت کی شام دیکھنے کے لیے اوپر اگلی تاریخ منتخب کریں۔',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'چاند سورج سے پہلے غروب ہو جاتا ہے — رویت ناممکن ہے۔'
        : 'چاند سورج کے بعد طلوع ہوتا ہے — رویت ناممکن ہے۔',
    moonBeforeSunEquip: 'اگلے دن پر جائیں۔',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'غروبِ آفتاب کے وقت چاند پہلے ہی افق سے نیچے ہوتا ہے۔'
        : 'طلوعِ آفتاب سے پہلے چاند ابھی طلوع نہیں ہوا۔',
    handLessThanOneFinger: 'تقریباً 1 انگلی کی چوڑائی',
    handOneToTwoFingers: 'تقریباً 1–2 انگلیاں',
    handTwoToThreeFingers: 'تقریباً 2–3 انگلیاں',
    handHalfFist: 'تقریباً آدھی مٹھی',
    handAlmostFist: 'قریب ایک مٹھی',
    handOneFist: 'تقریباً 1 مٹھی',
    handOneHalfFists: 'تقریباً ڈیڑھ مٹھی',
    handSpan: 'تقریباً ایک بالشت',
    handManyFists: (count) => `تقریباً ${count} مٹھیاں`,
    almostVertical: 'تقریباً سیدھا غروبِ آفتاب کے مقام کے اوپر',
    rightOfSunset: (handRule, deg) => `غروب کے دائیں جانب ${handRule} (${deg}°)`,
    leftOfSunset: (handRule, deg) => `غروب کے بائیں جانب ${handRule} (${deg}°)`,
    handRuleFull: (altRule, sideRule) =>
      `بازو افق کی طرف پھیلائیں: افق سے ${altRule} اوپر اور ${sideRule}۔`,
    planetDirect: 'براہ راست',
    planetLeftOf: 'بائیں جانب',
    planetRightOf: 'دائیں جانب',
    planetSameHeight: 'ہم بلندی پر',
    planetBelow: 'نیچے',
    planetAbove: 'اوپر',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `بصری نشان: ہلال سیارہ ${planetName} سے تقریباً ${sepDeg}° ${vert} / ${horiz} واقع ہے (قدر ${mag})۔`,
    verdictAstroWeak: 'فلکیاتی طور پر بہت مدھم — ہلال شفق کی روشنی میں چھپ جاتا ہے۔',
    verdictCloudy: (shortZone) =>
      `فلکیاتی طور پر ${shortZone}، لیکن موسمی ڈیٹا کے مطابق افق پر گھنے بادل ہیں۔`,
    verdictHigh: 'رویت کا قوی امکان — مغربی افق پر سازگار حالات۔',
    verdictMedium: 'درمیانہ امکان — کھلا افق اور شفق میں صبر ضروری ہے۔',
    verdictLow: 'کم امکان — صرف نہایت صاف مطلع یا دوربین سے ممکن۔',
    equipA: 'صاف افق پر عام آنکھ کافی ہے (دوربین جلد تلاش میں مددگار ہے)۔',
    equipB: 'عام آنکھ سے مشکل — 8×42 یا 10×50 دوربین کی سخت سفارش ہے۔',
    equipCD: 'صرف 10×50 دوربین یا اسٹینڈ والی چھوٹی ٹیلی سکوپ سے موزوں۔',
    equipNone: 'ٹیلی سکوپ سے بھی روشن شفق میں الگ کرنا بہت دشوار ہے۔',
    step1: (timeBefore, compass) =>
      `غروب سے 15 منٹ پہلے (${timeBefore}) کسی بلند جگہ پہنچیں جہاں ${compass} کی طرف افق کھلا ہو۔`,
    step2: 'سورج غروب ہونے کے مقام کو کسی درخت، عمارت یا پہاڑی سے یاد رکھیں تاکہ سمت درست رہے۔',
    step3: (windowStart, altRule) =>
      `${windowStart} سے افق کے ${altRule} اوپر سکون سے تلاش کریں — باریک ہلال اکثر آسمان تاریک ہونے پر نمایاں ہوتا ہے۔`,
  },
};
