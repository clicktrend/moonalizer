import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortAr(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'قبل الاقتران';
  if (zone === 'moonset-before-sunset') return 'يغرب قبل الشمس';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'متحقق (≥8° / ≥5°)' : 'غير متحقق';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · رؤية سهلة';
      case 'B':
        return 'B · بصفاء تام';
      case 'C':
        return 'C · قد يحتاج منظاراً';
      case 'D':
        return 'D · بالمنظار فقط';
      case 'E':
        return 'E · غير مرئي';
      default:
        return 'F · حد دانجون';
    }
  }
  switch (zone) {
    case 'A':
      return 'بالعين المجردة';
    case 'B':
      return 'محتمل بالعين';
    case 'C':
    case 'D':
      return 'بالتلسكوب/المنظار';
    default:
      return 'غير مرئي';
  }
}

export const ar: TranslationDict = {
  meta: {
    id: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    shortCode: 'AR',
    dir: 'rtl',
  },
  nav: {
    globe: 'الكرة الأرضية',
    horizon: 'الأفق',
    openPanel: 'إظهار الموقع والتحليل',
    hidePanel: 'إخفاء الشريط الجانبي',
    flightDirectTitle: 'مسار الهبوط: نزول مباشر',
    flightOrbitTitle: 'مسار الهبوط: دوران حول أفق الشمس',
    basemapTitle: 'تغيير نمط الخريطة',
    basemapSatellite: 'قمر صناعي',
    basemapDark: 'داكن',
    opacityTitle: 'شفافية مناطق الرؤية',
    opacityLabel: 'شفافية المناطق',
    redLightTitle: 'وضع الضوء الأحمر (للرصد الليلي)',
    settingsTitle: 'المعيار ونوع الهلال واللغة',
    criterionLabel: 'معيار رؤية الهلال',
    crescentTypeLabel: 'نوع الهلال',
    eveningCrescent: 'هلال المساء (بداية الشهر)',
    morningCrescent: 'هلال الفجر (نهاية الشهر)',
    languageLabel: 'اللغة',
  },
  search: {
    placeholder: 'ابحث عن مدينة …',
    gpsTitle: 'استخدام موقعي الحالي (GPS)',
    gpsNotSupported: 'المتصفح لا يدعم تحديد الموقع الجغرافي.',
    gpsFailed: 'تعذّر تحديد الموقع الحالي.',
    noResults: 'لم يتم العثور على الموقع.',
    searchFailed: 'فشل البحث عن الموقع.',
    selectedLocation: 'الموقع المختار',
    defaultLocation: 'الموقع',
  },
  presets: {
    mecca: 'مكة المكرمة',
    cologne: 'كولونيا',
    istanbul: 'إسطنبول',
    capetown: 'كيب تاون',
    lima: 'ليما',
  },
  date: {
    hijriMonthLabel: 'الشهر الهجري',
    hijriYearLabel: 'السنة الهجرية',
    gregorianDateLabel: 'التاريخ الميلادي',
    eveningsGroupLabel: 'أيام التحري',
    eveningLabel: (idx) => `مساء ${idx + 1}`,
  },
  hijriMonths: [
    'محرم',
    'صفر',
    'ربيع الأول',
    'ربيع الثاني',
    'جمادى الأولى',
    'جمادى الآخرة',
    'رجب',
    'شعبان',
    'رمضان',
    'شوال',
    'ذو القعدة',
    'ذو الحجة',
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
    Venus: 'الزهرة',
    Mercury: 'عطارد',
    Jupiter: 'المشتري',
    Saturn: 'زحل',
    Mars: 'المريخ',
  },
  inspector: {
    sunsetShort: 'غروب',
    sunriseShort: 'شروق',
    peakLabel: 'الذروة',
    moonsetShort: 'مغيب القمر',
    moonriseShort: 'طلوع القمر',
    altitudeShort: 'الارتفاع',
    fieldGuideSummary: 'دليل التحري الميداني والأدوات',
    weatherLoading: 'جارٍ تحميل بيانات الطقس …',
    weatherErrorPrefix: 'الطقس',
    weatherLowCloud: 'سحب منخفضة',
    weatherTotalCloud: 'إجمالي السحب',
    weatherVisibility: 'مدى الرؤية',
    weatherLive: 'مباشر',
    weatherEra5: 'ERA5',
    weatherClimatology: 'مناخي',
    weatherQualityClear: 'صافٍ',
    weatherQualityFair: 'جيد',
    weatherQualityMixed: 'غائم جزئياً',
    weatherQualityDense: 'كثيف',
    expertTitle: 'البيانات الفلكية الدقيقة',
    conjGeo: 'الاقتران المركزي',
    conjTopo: 'الاقتران السطحي',
    lagTime: 'المكث',
    moonAge: 'عمر الهلال',
    elongation: 'الاستطالة (ARCL)',
    crescentWidth: "سمك الهلال W'",
    illumination: 'نسبة الإضاءة',
    elevation: 'الارتفاع عن البحر',
    expandSheet: 'توسيع التفاصيل',
    collapseSheet: 'طي التفاصيل',
  },
  weatherSummary: {
    clear: 'أفق غربي شديد الصفاء، ظروف ممتازة لتحري الهلال',
    mostlyClear: 'أجواء صافية غالباً مع احتمال سحب خفيفة أو غبار طفيف',
    partlyCloudy: 'غائم جزئياً — يُنصح بترقب الفجوات السحابية قرب الأفق',
    heavyClouds: 'سحب كثيفة أو ضبابية عند الأفق — ظروف رصد صعبة',
    overcast: 'غطاء سحابي مغلق عند الأفق — الرؤية شبه مستحيلة',
    era5Prefix: 'تحليل تاريخي (ERA5)',
    climatology: (years, avgCloudPct) =>
      `المعدل المناخي (${years} سنوات لهذا التاريخ): متوسط السحب ${avgCloudPct}%`,
  },
  legend: {
    ariaLabel: 'دليل مناطق الرؤية',
    nakedEye: 'بالعين',
    maybeNakedEye: 'محتمل',
    opticalAid: 'منظار',
    notVisible: 'غير مرئي',
    moonBeforeSun: 'قبل الغروب',
    beforeConj: 'قبل الاقتران',
    met: 'متحقق',
    notMet: 'غير متحقق',
    bestTime: 'أفضل وقت',
    sunset: 'غروب الشمس',
    sunrise: 'شروق الشمس',
    computingContours: 'جارٍ حساب خريطة الرؤية …',
  },
  globe: {
    webglUnavailableTitle: 'الكرة الأرضية ثلاثية الأبعاد غير متاحة',
    webglUnavailableHint: 'انتقل إلى عرض الأفق بالأعلى لاستخدام كافة الحسابات الفلكية بدون WebGL.',
  },
  horizon: {
    noSunsetTitle: 'لا يوجد غروب شمس لهذا التاريخ وخط العرض',
    noSunsetBody: 'اختر موقعاً بين خطي عرض 60° جنوباً و60° شمالاً لاستخدام عرض الأفق.',
    backToGlobe: 'العودة إلى الكرة الأرضية',
    gridTitle: 'إظهار/إخفاء شبكة 5°',
    binocularsTitle: 'إظهار/إخفاء دائرة المنظار 10×50',
    criteriaTitle: 'إظهار/إخفاء مقارنة المعايير المباشرة',
    recenterTitle: 'إعادة التمركز على الشمس والقمر',
    playTitle: 'تشغيل',
    pauseTitle: 'إيقاف مؤقت',
    minus15Title: '15 دقيقة قبل الغروب',
    sunsetTitle: 'وقت غروب الشمس',
    bestTimeTitle: 'أفضل وقت للرؤية',
    sunsetLabel: 'غروب الشمس',
    sunriseLabel: 'شروق الشمس',
    minBeforeEvent: (mins, isEvening) => `قبل ${isEvening ? 'الغروب' : 'الشروق'} بـ ${mins} د`,
    minAfterEvent: (mins, isEvening) => `بعد ${isEvening ? 'الغروب' : 'الشروق'} بـ ${mins} د`,
    moonLabel: 'القمر',
    sunLabel: 'الشمس',
    heightShort: 'ارتفاع',
    binocularsLabel: 'منظار 10×50 (°5)',
    offscreenMoonRight: (compass, az) => `القمر ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← القمر ${compass} (${az}°)`,
    canvasAria:
      'أفق تفاعلي بزاوية 360° يعرض الشمس والهلال والمسار والكواكب — اسحب للاستكشاف وانقر مرتين لإعادة التمركز',
    scrubberAria: 'الوقت عند الأفق بالدقائق نسبة إلى الغروب',
    suMarker: 'غروب',
  },
  instantHud: {
    preConjHeadline: 'قبل الاقتران · لم يولد الهلال بعد',
    preConjShort: 'قبل الاقتران',
    belowHorizonHeadline: 'القمر تحت الأفق',
    belowHorizonShort: 'تحت الأفق',
    daylightHeadline: (sunAlt) => `الشمس لا تزال فوق الأفق (+${sunAlt}°)`,
    daylightShort: 'سماء نهارية',
    danjonHeadline: (arcl) => `حد دانجون (الاستطالة ${arcl}° < 6.4°)`,
    danjonShort: 'حد دانجون',
    sunsetBrightHeadline: 'لحظة الغروب · وهج شمس قوي',
    twilightHeadline: (sunAlt) => `الشفق · ارتفاع الشمس ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'عودة (2006)',
      yallop: 'يالوب (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'ديانت / إسطنبول',
    },
    shortNames: {
      odeh: 'عودة',
      yallop: 'يالوب',
      saao: 'SAAO',
      diyanet: 'ديانت',
    },
    zoneShort: zoneShortAr,
  },
  guide: {
    beforeConjVerdict: 'الاقتران الفلكي لم يحدث بعد — لا يوجد هلال في السماء.',
    beforeConjEquip: 'انتقل إلى المساء التالي.',
    beforeConjSteps: [
      'عند غروب الشمس المحلي لم يحدث الاقتران بعد.',
      'اختر التاريخ التالي بالأعلى لفحص أول مساء ممكن للتحري.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'يغرب القمر قبل غروب الشمس — الرؤية مستحيلة.'
        : 'يطلع القمر بعد شروق الشمس — الرؤية مستحيلة.',
    moonBeforeSunEquip: 'انتقل إلى اليوم التالي.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'عند غروب الشمس يكون القمر قد غرب بالفعل تحت الأفق.'
        : 'قبل شروق الشمس لم يطلع القمر بعد.',
    handLessThanOneFinger: 'أقل من عرض إصبع واحد',
    handOneToTwoFingers: 'نحو إصبع إلى إصبعين',
    handTwoToThreeFingers: 'نحو إصبعين إلى 3 أصابع',
    handHalfFist: 'نحو نصف قبضة يد',
    handAlmostFist: 'قرابة قبضة يد',
    handOneFist: 'نحو قبضة يد واحدة',
    handOneHalfFists: 'نحو قبضة ونصف',
    handSpan: 'نحو شبر يد ممدودة',
    handManyFists: (count) => `نحو ${count} قبضات يد`,
    almostVertical: 'عمودياً تقريباً فوق نقطة غروب الشمس',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) يمين نقطة الغروب`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) يسار نقطة الغروب`,
    handRuleFull: (altRule, sideRule) =>
      `مدّ ذراعك نحو الأفق: يقع الهلال على ارتفاع ${altRule} فوق الأفق و${sideRule}.`,
    planetDirect: 'مباشرة',
    planetLeftOf: 'يسار',
    planetRightOf: 'يمين',
    planetSameHeight: 'على نفس ارتفاع',
    planetBelow: 'أسفل',
    planetAbove: 'أعلى',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `دليل بصري: يقع الهلال على بُعد ${sepDeg}° ${vert} / ${horiz} كوكب ${planetName} (القدر ${mag}).`,
    verdictAstroWeak: 'ضعيف فلكياً — يغيب الهلال في وهج الشفق.',
    verdictCloudy: (shortZone) =>
      `فلكياً (${shortZone})، لكن بيانات الطقس تشير إلى سحب كثيفة عند الأفق.`,
    verdictHigh: 'فرصة رؤية عالية — ظروف ممتازة على الأفق الغربي.',
    verdictMedium: 'فرصة متوسطة — يتطلب أفقاً مفتوحاً وصبراً خلال الشفق.',
    verdictLow: 'فرصة ضعيفة — ممكنة فقط في جو بالغ الصفاء أو باستخدام منظار.',
    equipA: 'تكفي العين المجردة مع أفق صافٍ (والمنظار يساعد على رصده مبكراً).',
    equipB: 'صعب بالعين المجردة — يُنصح بشدة بمنظار 8×42 أو 10×50.',
    equipCD: 'يُفضل استخدام منظار 10×50 أو تلسكوب صغير على حامل ثابت.',
    equipNone: 'يصعب تمييزه عن وهج الشفق حتى باستخدام التلسكوب.',
    step1: (timeBefore, compass) =>
      `تواجد قبل الغروب بـ 15 دقيقة (${timeBefore}) في مكان مرتفع بأفق مفتوح باتجاه ${compass}.`,
    step2:
      'حدّد نقطة غروب الشمس بدقة نسبةً إلى شجرة أو مبنى أو مرتفع للحفاظ على الاتجاه بعد الغروب.',
    step3: (windowStart, altRule) =>
      `بدءاً من ${windowStart} امسح الأفق بهدوء على ارتفاع ${altRule} — غالباً ما يظهر الهلال الدقيق مع ازدياد عتمة السماء.`,
  },
};
