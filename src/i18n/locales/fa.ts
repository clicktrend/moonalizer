import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortFa(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'پیش از مقارنه';
  if (zone === 'moonset-before-sunset') return 'غروب ماه پیش از خورشید';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'محقق (≥8° / ≥5°)' : 'نامحقق';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · رؤیت آسان';
      case 'B':
        return 'B · هوای بسیار صاف';
      case 'C':
        return 'C · احتمال نیاز به ابزار';
      case 'D':
        return 'D · فقط با ابزار اپتیکی';
      case 'E':
        return 'E · غیرقابل رؤیت';
      default:
        return 'F · حد دانژون';
    }
  }
  switch (zone) {
    case 'A':
      return 'چشم غیرمسلح';
    case 'B':
      return 'احتمال با چشم';
    case 'C':
    case 'D':
      return 'ابزار اپتیکی';
    default:
      return 'غیرقابل رؤیت';
  }
}

export const fa: TranslationDict = {
  meta: {
    id: 'fa',
    nativeName: 'فارسی',
    englishName: 'Persian',
    shortCode: 'FA',
    dir: 'rtl',
  },
  nav: {
    globe: 'کره زمین',
    horizon: 'افق',
    openPanel: 'نمایش مکان و تحلیل',
    hidePanel: 'پنهان کردن پنل کناری',
    flightDirectTitle: 'مسیر فرود: فرود کنترل‌شده',
    flightOrbitTitle: 'مسیر فرود: چرخش روی افق خورشید',
    basemapTitle: 'تغییر سبک نقشه',
    basemapSatellite: 'ماهواره‌ای',
    basemapDark: 'تیره',
    opacityTitle: 'شفافیت مناطق رؤیت‌پذیری',
    opacityLabel: 'شفافیت مناطق',
    redLightTitle: 'حالت نور قرمز (دید در شب)',
    settingsTitle: 'معیار، نوع هلال و زبان',
    criterionLabel: 'معیار رؤیت هلال',
    crescentTypeLabel: 'نوع هلال',
    eveningCrescent: 'هلال شامگاهی (ماه نو)',
    morningCrescent: 'هلال صبحگاهی (آخر ماه)',
    languageLabel: 'زبان',
  },
  search: {
    placeholder: 'جستجوی شهر یا مکان …',
    gpsTitle: 'استفاده از موقعیت فعلی GPS',
    gpsNotSupported: 'مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.',
    gpsFailed: 'تعیین موقعیت فعلی ناموفق بود.',
    noResults: 'مکانی یافت نشد.',
    searchFailed: 'جستجوی مکان ناموفق بود.',
    selectedLocation: 'مکان انتخاب‌شده',
    defaultLocation: 'مکان',
  },
  presets: {
    mecca: 'مکه',
    cologne: 'کلن',
    istanbul: 'استانبول',
    capetown: 'کیپ‌تاون',
    lima: 'لیما',
  },
  date: {
    hijriMonthLabel: 'ماه قمری',
    hijriYearLabel: 'سال قمری',
    gregorianDateLabel: 'تاریخ میلادی',
    eveningsGroupLabel: 'شامگاه‌های استهلال',
    eveningLabel: (idx) => `شامگاه ${idx + 1}`,
  },
  hijriMonths: [
    'محرم',
    'صفر',
    'ربیع‌الاول',
    'ربیع‌الثانی',
    'جمادی‌الاول',
    'جمادی‌الثانی',
    'رجب',
    'شعبان',
    'رمضان',
    'شوال',
    'ذیقعده',
    'ذیحجه',
  ],
  compass: [
    'ش',
    'ش ش ق',
    'ش ق',
    'ق ش ق',
    'ق',
    'ق ج ق',
    'ج ق',
    'ج ج ق',
    'ج',
    'ج ج غ',
    'ج غ',
    'غ ج غ',
    'غ',
    'غ ش غ',
    'ش غ',
    'ش ش غ',
  ],
  planets: {
    Venus: 'زهره',
    Mercury: 'عطارد',
    Jupiter: 'مشتری',
    Saturn: 'زحل',
    Mars: 'مریخ',
  },
  inspector: {
    sunsetShort: 'غروب',
    sunriseShort: 'طلوع',
    peakLabel: 'اوج',
    moonsetShort: 'غروب ماه',
    moonriseShort: 'طلوع ماه',
    altitudeShort: 'ارتفاع',
    fieldGuideSummary: 'راهنمای رصدی و تجهیزات',
    weatherLoading: 'در حال بارگذاری آب‌وهوا …',
    weatherErrorPrefix: 'آب‌وهوا',
    weatherLowCloud: 'ابر پایین',
    weatherTotalCloud: 'کل ابر',
    weatherVisibility: 'دید افقی',
    weatherLive: 'زنده',
    weatherEra5: 'ERA5',
    weatherClimatology: 'اقلیمی',
    weatherQualityClear: 'صاف',
    weatherQualityFair: 'خوب',
    weatherQualityMixed: 'ابری',
    weatherQualityDense: 'غلیظ',
    expertTitle: 'داده‌های نجومی دقیق',
    conjGeo: 'مقارنه زمین‌مرکزی',
    conjTopo: 'مقارنه مکان‌مرکزی',
    lagTime: 'مدت مکث',
    moonAge: 'سن هلال',
    elongation: 'جدایی زاویه‌ای',
    crescentWidth: "ضخامت هلال W'",
    illumination: 'درصد روشنایی',
    elevation: 'ارتفاع از دریا',
    expandSheet: 'باز کردن جزئیات',
    collapseSheet: 'بستن جزئیات',
  },
  weatherSummary: {
    clear: 'افق غربی بسیار صاف، شرایط عالی برای استهلال',
    mostlyClear: 'عمدتاً صاف، احتمال ابرهای رقیق یا غبار ملایم',
    partlyCloudy: 'نیمه‌ابری — در انتظار شکاف ابرها در نزدیکی افق',
    heavyClouds: 'ابرهای متراکم یا غبار در افق — شرایط رصدی دشوار',
    overcast: 'پوشش کامل ابر در افق — رؤیت تقریباً غیرممکن',
    era5Prefix: 'بازتحلیل تاریخی (ERA5)',
    climatology: (years, avgCloudPct) =>
      `اقلیم‌شناسی (میانگین ${years} ساله این تاریخ): پوشش ابر ${avgCloudPct}%`,
  },
  legend: {
    ariaLabel: 'راهنمای مناطق رؤیت‌پذیری',
    nakedEye: 'چشم',
    maybeNakedEye: 'احتمالی',
    opticalAid: 'ابزار',
    notVisible: 'غیرمرئی',
    moonBeforeSun: 'پیش از غروب',
    beforeConj: 'پیش از مقارنه',
    met: 'محقق',
    notMet: 'نامحقق',
    bestTime: 'بهترین زمان',
    sunset: 'غروب آفتاب',
    sunrise: 'طلوع آفتاب',
    computingContours: 'در حال محاسبه خطوط …',
  },
  globe: {
    webglUnavailableTitle: 'کره سه‌بعدی در دسترس نیست',
    webglUnavailableHint: 'برای استفاده از تمامی محاسبات بدون WebGL به نمای افق در بالا بروید.',
  },
  horizon: {
    noSunsetTitle: 'برای این تاریخ و عرض جغرافیایی غروب خورشید وجود ندارد',
    noSunsetBody: 'برای نمای افق، مکانی میان عرض جغرافیایی 60° جنوب تا 60° شمال انتخاب کنید.',
    backToGlobe: 'بازگشت به کره سه‌بعدی',
    gridTitle: 'نمایش/مخفی کردن شبکه 5°',
    binocularsTitle: 'نمایش/مخفی کردن دایره دوربین 10×50',
    criteriaTitle: 'نمایش/مخفی کردن مقایسه زنده معیارها',
    recenterTitle: 'بازگشت به مرکز خورشید و ماه',
    playTitle: 'پخش',
    pauseTitle: 'توقف',
    minus15Title: '15 دقیقه پیش از غروب',
    sunsetTitle: 'غروب آفتاب',
    bestTimeTitle: 'بهترین زمان (لحظه ایده‌آل رؤیت)',
    sunsetLabel: 'غروب آفتاب',
    sunriseLabel: 'طلوع آفتاب',
    minBeforeEvent: (mins, isEvening) => `${mins} دقیقه پیش از ${isEvening ? 'غروب' : 'طلوع'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} دقیقه پس از ${isEvening ? 'غروب' : 'طلوع'}`,
    moonLabel: 'ماه',
    sunLabel: 'خورشید',
    heightShort: 'ارتفاع',
    binocularsLabel: 'دوربین 10×50 (°5)',
    offscreenMoonRight: (compass, az) => `ماه ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← ماه ${compass} (${az}°)`,
    canvasAria:
      'افق تعاملی 360° با خورشید، هلال، مسیر حرکت و سیارات — برای چرخیدن بکشید و برای مرکز دوبار کلیک کنید',
    scrubberAria: 'زمان افق بر حسب دقیقه نسبت به غروب آفتاب',
    suMarker: 'غروب',
  },
  instantHud: {
    preConjHeadline: 'پیش از مقارنه · ماه نو متولد نشده است',
    preConjShort: 'پیش از مقارنه',
    belowHorizonHeadline: 'ماه زیر افق است',
    belowHorizonShort: 'زیر افق',
    daylightHeadline: (sunAlt) => `خورشید هنوز بالاست (+${sunAlt}°)`,
    daylightShort: 'آسمان روز',
    danjonHeadline: (arcl) => `حد دانژون (ARCL ${arcl}° < 6.4°)`,
    danjonShort: 'حد دانژون',
    sunsetBrightHeadline: 'غروب آفتاب · درخشش شدید آسمان',
    twilightHeadline: (sunAlt) => `شفق · ارتفاع خورشید ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'عوده (2006)',
      yallop: 'یالوپ (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'دیانت / استانبول',
    },
    shortNames: {
      odeh: 'عوده',
      yallop: 'یالوپ',
      saao: 'SAAO',
      diyanet: 'دیانت',
    },
    zoneShort: zoneShortFa,
  },
  guide: {
    beforeConjVerdict: 'پیش از مقارنه نجومی — هنوز هلالی شکل نگرفته است.',
    beforeConjEquip: 'به شامگاه بعدی بروید.',
    beforeConjSteps: [
      'در زمان غروب محلی هنوز مقارنه رخ نداده است.',
      'تاریخ بعدی را از بالا انتخاب کنید تا اولین شامگاه واقعی استهلال را ببینید.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'ماه پیش از خورشید غروب می‌کند — رؤیت ممکن نیست.'
        : 'ماه پس از خورشید طلوع می‌کند — رؤیت ممکن نیست.',
    moonBeforeSunEquip: 'به روز بعدی بروید.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'در لحظه غروب خورشید، ماه زیر افق قرار دارد.'
        : 'پیش از طلوع خورشید، ماه هنوز طلوع نکرده است.',
    handLessThanOneFinger: 'حدود 1 انگشت',
    handOneToTwoFingers: 'حدود 1 تا 2 انگشت',
    handTwoToThreeFingers: 'حدود 2 تا 3 انگشت',
    handHalfFist: 'حدود نصف مشت',
    handAlmostFist: 'نزدیک به یک مشت',
    handOneFist: 'حدود 1 مشت',
    handOneHalfFists: 'حدود 1.5 مشت',
    handSpan: 'حدود یک وجب',
    handManyFists: (count) => `حدود ${count} مشت`,
    almostVertical: 'تقریباً عمود بر محل غروب خورشید',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) سمت راست غروب`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) سمت چپ غروب`,
    handRuleFull: (altRule, sideRule) =>
      `دست را کشیده رو به افق بگیرید: ${altRule} بالای افق و ${sideRule}.`,
    planetDirect: 'دقیقاً',
    planetLeftOf: 'سمت چپ',
    planetRightOf: 'سمت راست',
    planetSameHeight: 'هم‌ارتفاع با',
    planetBelow: 'پایین‌تر از',
    planetAbove: 'بالاتر از',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `راهنمای بصری: هلال حدود ${sepDeg}° ${vert} / ${horiz} سیاره ${planetName} (قدر ${mag}) قرار دارد.`,
    verdictAstroWeak: 'از نظر نجومی بسیار کم‌نور — هلال در روشنایی شفق محو می‌شود.',
    verdictCloudy: (shortZone) =>
      `از نظر نجومی ${shortZone}، اما داده‌های آب‌وهوایی ابر متراکم در افق نشان می‌دهند.`,
    verdictHigh: 'شانس رؤیت بالا — شرایط مناسب در افق غربی.',
    verdictMedium: 'شانس متوسط — نیاز به افق باز و صبر در زمان شفق.',
    verdictLow: 'شانس کم — تنها در هوای بسیار شفاف یا با دوربین دوچشمی ممکن است.',
    equipA: 'در افق صاف چشم غیرمسلح کافی است (دوربین دوچشمی به یافتن زودتر کمک می‌کند).',
    equipB: 'با چشم غیرمسلح دشوار — دوربین دوچشمی 8×42 یا 10×50 اکیداً توصیه می‌شود.',
    equipCD: 'تنها با دوربین 10×50 یا تلسکوپ کوچک روی سه‌پایه کاربردی است.',
    equipNone: 'حتی با تلسکوپ نیز تفکیک آن از نور شفق بسیار سخت است.',
    step1: (timeBefore, compass) =>
      `15 دقیقه پیش از غروب (${timeBefore}) در نقطه‌ای مرتفع با دید باز به سمت ${compass} مستقر شوید.`,
    step2: 'نقطه غروب خورشید را با یک درخت، ساختمان یا تپه نشانه‌گذاری کنید تا جهت را از دست ندهید.',
    step3: (windowStart, altRule) =>
      `از ساعت ${windowStart} با حوصله ${altRule} بالای افق را جستجو کنید — هلال باریک اغلب با تاریک‌تر شدن آسمان ظاهر می‌شود.`,
  },
};
