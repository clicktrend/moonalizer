import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortBn(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'অমাবস্যার আগে';
  if (zone === 'moonset-before-sunset') return 'চাঁদ আগেই অস্ত';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'পূর্ণ (≥8° / ≥5°)' : 'অপূর্ণ';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · সহজে দৃশ্যমান';
      case 'B':
        return 'B · অতি পরিষ্কার আকাশে';
      case 'C':
        return 'C · দূরবীন লাগতে পারে';
      case 'D':
        return 'D · শুধু দূরবীনে';
      case 'E':
        return 'E · অদৃশ্য';
      default:
        return 'F · ড্যানজন সীমা';
    }
  }
  switch (zone) {
    case 'A':
      return 'খালি চোখে';
    case 'B':
      return 'সম্ভবত খালি চোখে';
    case 'C':
    case 'D':
      return 'দূরবীন/টেলিস্কোপ';
    default:
      return 'অদৃশ্য';
  }
}

export const bn: TranslationDict = {
  meta: {
    id: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    shortCode: 'BN',
    dir: 'ltr',
  },
  nav: {
    globe: 'গ্লোব',
    horizon: 'দিগন্ত',
    openPanel: 'অবস্থান ও বিশ্লেষণ দেখান',
    hidePanel: 'সাইডবার লুকান',
    flightDirectTitle: 'ফ্লাইট পথ: নিয়ন্ত্রিত অবতরণ',
    flightOrbitTitle: 'ফ্লাইট পথ: সূর্য-দিগন্ত কক্ষপথ',
    basemapTitle: 'মানচিত্রের ধরন বদলান',
    basemapSatellite: 'স্যাটেলাইট',
    basemapDark: 'ডার্ক',
    opacityTitle: 'দৃশ্যমানতা অঞ্চলের স্বচ্ছতা',
    opacityLabel: 'অঞ্চলের স্বচ্ছতা',
    redLightTitle: 'লাল আলো নাইট-ভিশন মোড',
    settingsTitle: 'মানদণ্ড, চাঁদের ধরন ও ভাষা',
    criterionLabel: 'চাঁদ দেখার মানদণ্ড',
    crescentTypeLabel: 'নতুন চাঁদের ধরন',
    eveningCrescent: 'সন্ধ্যার চাঁদ (নতুন মাস)',
    morningCrescent: 'ভোরের চাঁদ (মাসের শেষ)',
    languageLabel: 'ভাষা',
  },
  search: {
    placeholder: 'শহর বা স্থান খুঁজুন …',
    gpsTitle: 'বর্তমান GPS অবস্থান ব্যবহার করুন',
    gpsNotSupported: 'এই ব্রাউজারে লোকেশন সাপোর্ট নেই।',
    gpsFailed: 'বর্তমান অবস্থান নির্ণয় করা যায়নি।',
    noResults: 'কোনো স্থান পাওয়া যায়নি।',
    searchFailed: 'স্থান অনুসন্ধান ব্যর্থ হয়েছে।',
    selectedLocation: 'নির্বাচিত স্থান',
    defaultLocation: 'অবস্থান',
  },
  presets: {
    mecca: 'মক্কা',
    cologne: 'কোলন',
    istanbul: 'ইস্তাম্বুল',
    capetown: 'কেপ টাউন',
    lima: 'লিমা',
  },
  date: {
    hijriMonthLabel: 'হিজরি মাস',
    hijriYearLabel: 'হিজরি সন',
    gregorianDateLabel: 'খ্রিস্টীয় তারিখ',
    eveningsGroupLabel: 'পর্যবেক্ষণের সন্ধ্যা',
    eveningLabel: (idx) => `সন্ধ্যা ${idx + 1}`,
  },
  hijriMonths: [
    'মুহররম',
    'সফর',
    'রবিউল আউয়াল',
    'রবিউস সানি',
    'জমাদিউল আউয়াল',
    'জমাদিউস সানি',
    'রজব',
    'শাবান',
    'রমজান',
    'শাওয়াল',
    'জিলকদ',
    'জিলহজ',
  ],
  compass: ['উ', 'উউপূ', 'উপূ', 'পূউপূ', 'পূ', 'পূদপূ', 'দপূ', 'দদপূ', 'দ', 'দদপ', 'দপ', 'পদপ', 'প', 'পউপ', 'উপ', 'উউপ'],
  planets: {
    Venus: 'শুক্র',
    Mercury: 'বুধ',
    Jupiter: 'বৃহস্পতি',
    Saturn: 'শনি',
    Mars: 'মঙ্গল',
  },
  inspector: {
    sunsetShort: 'সূর্যাস্ত',
    sunriseShort: 'সূর্যোদয়',
    peakLabel: 'সেরা সময়',
    moonsetShort: 'চন্দ্রাস্ত',
    moonriseShort: 'চন্দ্রোদয়',
    altitudeShort: 'উচ্চতা',
    fieldGuideSummary: 'মাঠ পর্যায়ের নির্দেশিকা ও সরঞ্জাম',
    weatherLoading: 'আবহাওয়ার তথ্য লোড হচ্ছে …',
    weatherErrorPrefix: 'আবহাওয়া',
    weatherLowCloud: 'নিম্ন মেঘ',
    weatherTotalCloud: 'মোট মেঘ',
    weatherVisibility: 'দৃশ্যমানতা',
    weatherLive: 'লাইভ',
    weatherEra5: 'ERA5',
    weatherClimatology: 'জলবায়ু',
    weatherQualityClear: 'পরিষ্কার',
    weatherQualityFair: 'ভালো',
    weatherQualityMixed: 'মেঘলা',
    weatherQualityDense: 'ঘন',
    expertTitle: 'বিশেষজ্ঞ জ্যোতির্বিজ্ঞান তথ্য',
    conjGeo: 'সংযোগ (ভূকেন্দ্রিক)',
    conjTopo: 'সংযোগ (স্থানীয়)',
    lagTime: 'ব্যবধান সময়',
    moonAge: 'চাঁদের বয়স',
    elongation: 'কৌণিক দূরত্ব',
    crescentWidth: "চাঁদের প্রস্থ W'",
    illumination: 'আলোকিত অংশ',
    elevation: 'উচ্চতা (সমুদ্রপৃষ্ঠ)',
    expandSheet: 'বিস্তারিত খুলুন',
    collapseSheet: 'বিস্তারিত বন্ধ করুন',
  },
  weatherSummary: {
    clear: 'পশ্চিম দিগন্ত অত্যন্ত পরিষ্কার, চাঁদ দেখার চমৎকার পরিবেশ',
    mostlyClear: 'প্রায় পরিষ্কার আকাশ, হালকা মেঘ বা কুয়াশা থাকতে পারে',
    partlyCloudy: 'আংশিক মেঘলা — দিগন্তে মেঘের ফাঁকের অপেক্ষা করুন',
    heavyClouds: 'দিগন্তে ঘন মেঘ বা ধোঁয়াশা — পর্যবেক্ষণ কঠিন',
    overcast: 'দিগন্ত সম্পূর্ণ মেঘে ঢাকা — দেখা প্রায় অসম্ভব',
    era5Prefix: 'ঐতিহাসিক বিশ্লেষণ (ERA5)',
    climatology: (years, avgCloudPct) =>
      `জলবায়ু গড় (এই তারিখের ${years} বছর): গড় মেঘ ${avgCloudPct}%`,
  },
  legend: {
    ariaLabel: 'দৃশ্যমানতা নির্দেশিকা',
    nakedEye: 'খালি চোখ',
    maybeNakedEye: 'সম্ভাব্য',
    opticalAid: 'দূরবীন',
    notVisible: 'অদৃশ্য',
    moonBeforeSun: 'সূর্যাস্তের আগে',
    beforeConj: 'সংযোগের আগে',
    met: 'পূর্ণ',
    notMet: 'অপূর্ণ',
    bestTime: 'সেরা সময়',
    sunset: 'সূর্যাস্ত',
    sunrise: 'সূর্যোদয়',
    computingContours: 'মানচিত্র গণনা হচ্ছে …',
  },
  globe: {
    webglUnavailableTitle: 'থ্রিডি গ্লোব উপলব্ধ নয়',
    webglUnavailableHint: 'WebGL ছাড়াই সব হিসাব দেখতে উপরে দিগন্ত ভিউ বেছে নিন।',
  },
  horizon: {
    noSunsetTitle: 'এই তারিখ ও অক্ষাংশে সূর্যাস্ত নেই',
    noSunsetBody: 'দিগন্ত ভিউ ব্যবহার করতে ৬০° দক্ষিণ থেকে ৬০° উত্তর অক্ষাংশের মধ্যে স্থান বেছে নিন।',
    backToGlobe: 'থ্রিডি গ্লোবে ফিরুন',
    gridTitle: '৫° গ্রিড দেখান/লুকান',
    binocularsTitle: '১০×৫০ দূরবীন বৃত্ত দেখান/লুকান',
    criteriaTitle: 'লাইভ মানদণ্ড তুলনা দেখান/লুকান',
    recenterTitle: 'সূর্য ও চাঁদে পুনরায় কেন্দ্র করুন',
    playTitle: 'চালান',
    pauseTitle: 'থামান',
    minus15Title: 'সূর্যাস্তের ১৫ মিনিট আগে',
    sunsetTitle: 'সূর্যাস্ত',
    bestTimeTitle: 'সেরা সময় (উপযুক্ত মুহূর্ত)',
    sunsetLabel: 'সূর্যাস্ত',
    sunriseLabel: 'সূর্যোদয়',
    minBeforeEvent: (mins, isEvening) => `${isEvening ? 'সূর্যাস্তের' : 'সূর্যোদয়ের'} ${mins} মি আগে`,
    minAfterEvent: (mins, isEvening) => `${isEvening ? 'সূর্যাস্তের' : 'সূর্যোদয়ের'} +${mins} মি পরে`,
    moonLabel: 'চাঁদ',
    sunLabel: 'সূর্য',
    heightShort: 'উচ্চতা',
    binocularsLabel: 'দূরবীন ১০×৫০ (৫°)',
    offscreenMoonRight: (compass, az) => `চাঁদ ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← চাঁদ ${compass} (${az}°)`,
    canvasAria:
      'সূর্য, নতুন চাঁদ, কক্ষপথ ও গ্রহসহ ৩৬০° ইন্টারেক্টিভ দিগন্ত — চারপাশে দেখতে টানুন, কেন্দ্রে ফিরতে ডাবল-ক্লিক করুন',
    scrubberAria: 'সূর্যাস্তের সাপেক্ষে মিনিটে দিগন্তের সময়',
    suMarker: 'সূর্যাস্ত',
  },
  instantHud: {
    preConjHeadline: 'সংযোগের আগে · নতুন চাঁদ এখনো জন্মায়নি',
    preConjShort: 'সংযোগের আগে',
    belowHorizonHeadline: 'চাঁদ দিগন্তের নিচে',
    belowHorizonShort: 'দিগন্তের নিচে',
    daylightHeadline: (sunAlt) => `সূর্য এখনো উপরে (+${sunAlt}°)`,
    daylightShort: 'দিনের আকাশ',
    danjonHeadline: (arcl) => `ড্যানজন সীমা (ARCL ${arcl}° < 6.4°)`,
    danjonShort: 'ড্যানজন সীমা',
    sunsetBrightHeadline: 'সূর্যাস্ত · আকাশ খুব উজ্জ্বল',
    twilightHeadline: (sunAlt) => `গোধূলি · সূর্য ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'ওদেহ (2006)',
      yallop: 'ইয়ালপ (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'দিয়ানেত / ইস্তাম্বুল',
    },
    shortNames: {
      odeh: 'ওদেহ',
      yallop: 'ইয়ালপ',
      saao: 'SAAO',
      diyanet: 'দিয়ানেত',
    },
    zoneShort: zoneShortBn,
  },
  guide: {
    beforeConjVerdict: 'জ্যোতির্বিজ্ঞান সংযোগের আগে — এখনো নতুন চাঁদ তৈরি হয়নি।',
    beforeConjEquip: 'পরবর্তী সন্ধ্যায় যান।',
    beforeConjSteps: [
      'স্থানীয় সূর্যাস্তের সময় সংযোগ এখনো ঘটেনি।',
      'প্রথম বাস্তবসম্মত চাঁদ দেখার সন্ধ্যা পরীক্ষা করতে উপরে পরের তারিখ বেছে নিন।',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'সূর্যের আগেই চাঁদ অস্ত যায় — দেখা সম্ভব নয়।'
        : 'সূর্যের পরে চাঁদ উদিত হয় — দেখা সম্ভব নয়।',
    moonBeforeSunEquip: 'পরের দিনে যান।',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'সূর্যাস্তের সময় চাঁদ ইতিমধ্যেই দিগন্তের নিচে থাকে।'
        : 'সূর্যোদয়ের আগে চাঁদ এখনো ওঠেনি।',
    handLessThanOneFinger: 'প্রায় ১ আঙুল চওড়া',
    handOneToTwoFingers: 'প্রায় ১–২ আঙুল',
    handTwoToThreeFingers: 'প্রায় ২–৩ আঙুল',
    handHalfFist: 'প্রায় আধা মুষ্টি',
    handAlmostFist: 'প্রায় এক মুষ্টি',
    handOneFist: 'প্রায় ১ মুষ্টি',
    handOneHalfFists: 'প্রায় ১.৫ মুষ্টি',
    handSpan: 'প্রায় এক বিঘত',
    handManyFists: (count) => `প্রায় ${count} মুষ্টি`,
    almostVertical: 'প্রায় সোজা সূর্যাস্তের বিন্দুর উপরে',
    rightOfSunset: (handRule, deg) => `সূর্যাস্তের ডানে ${handRule} (${deg}°)`,
    leftOfSunset: (handRule, deg) => `সূর্যাস্তের বামে ${handRule} (${deg}°)`,
    handRuleFull: (altRule, sideRule) =>
      `দিগন্তের দিকে হাত সোজা করুন: দিগন্তের ${altRule} উপরে এবং ${sideRule}।`,
    planetDirect: 'সরাসরি',
    planetLeftOf: 'বামে',
    planetRightOf: 'ডানে',
    planetSameHeight: 'একই উচ্চতায়',
    planetBelow: 'নিচে',
    planetAbove: 'উপরে',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `দৃষ্টি সহায়ক: চাঁদটি ${planetName} গ্রহ থেকে প্রায় ${sepDeg}° ${vert} / ${horiz} অবস্থিত (ম্যাগ ${mag})।`,
    verdictAstroWeak: 'জ্যোতির্বিজ্ঞানের হিসাবে অত্যন্ত ক্ষীণ — গোধূলির আলোয় হারিয়ে যায়।',
    verdictCloudy: (shortZone) =>
      `জ্যোতির্বিজ্ঞানে ${shortZone}, তবে আবহাওয়া অনুযায়ী দিগন্তে ঘন মেঘ রয়েছে।`,
    verdictHigh: 'চাঁদ দেখার উচ্চ সম্ভাবনা — পশ্চিম দিগন্তে অনুকূল পরিবেশ।',
    verdictMedium: 'মাঝারি সম্ভাবনা — খোলা দিগন্ত ও গোধূলিতে ধৈর্য প্রয়োজন।',
    verdictLow: 'কম সম্ভাবনা — কেবল অতি পরিষ্কার আকাশে বা দূরবীনে সম্ভব।',
    equipA: 'পরিষ্কার দিগন্তে খালি চোখই যথেষ্ট (দূরবীন দ্রুত খুঁজতে সাহায্য করে)।',
    equipB: 'খালি চোখে কঠিন — ৮×৪২ বা ১০×৫০ দূরবীন অত্যন্ত সুপারিশকৃত।',
    equipCD: 'কেবল ১০×৫০ দূরবীন বা ট্রাইপডে ছোট টেলিস্কোপ দিয়েই কার্যকর।',
    equipNone: 'টেলিস্কোপেও উজ্জ্বল গোধূলি থেকে আলাদা করা অত্যন্ত কঠিন।',
    step1: (timeBefore, compass) =>
      `সূর্যাস্তের ১৫ মিনিট আগে (${timeBefore}) ${compass} দিকে খোলা দৃশ্যসহ উঁচু স্থানে অবস্থান নিন।`,
    step2: 'সূর্য অস্ত যাওয়ার বিন্দুটি কোনো গাছ, ভবন বা পাহাড় দিয়ে চিহ্নিত করে রাখুন।',
    step3: (windowStart, altRule) =>
      `${windowStart} থেকে ধৈর্য ধরে দিগন্তের ${altRule} উপরে খুঁজুন — আকাশ গাঢ় হলে চিকন চাঁদ ফুটে ওঠে।`,
  },
};
