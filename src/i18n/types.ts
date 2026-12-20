import { CriterionId, VisibilityZone } from '../core/types';

export type LocaleId =
  | 'de'
  | 'en'
  | 'ar'
  | 'tr'
  | 'id'
  | 'ms'
  | 'ur'
  | 'fa'
  | 'fr'
  | 'bn'
  | 'bs'
  | 'es';

export interface LocaleMeta {
  id: LocaleId;
  nativeName: string;
  englishName: string;
  shortCode: string;
  dir: 'ltr' | 'rtl';
}

export type PresetCityKey = 'mecca' | 'cologne' | 'istanbul' | 'capetown' | 'lima';

export interface TranslationDict {
  meta: LocaleMeta;
  nav: {
    globe: string;
    horizon: string;
    openPanel: string;
    hidePanel: string;
    flightDirectTitle: string;
    flightOrbitTitle: string;
    basemapTitle: string;
    basemapSatellite: string;
    basemapDark: string;
    opacityTitle: string;
    opacityLabel: string;
    redLightTitle: string;
    settingsTitle: string;
    criterionLabel: string;
    crescentTypeLabel: string;
    eveningCrescent: string;
    morningCrescent: string;
    languageLabel: string;
  };
  search: {
    placeholder: string;
    gpsTitle: string;
    gpsNotSupported: string;
    gpsFailed: string;
    noResults: string;
    searchFailed: string;
    selectedLocation: string;
    defaultLocation: string;
  };
  presets: Record<PresetCityKey, string>;
  date: {
    hijriMonthLabel: string;
    hijriYearLabel: string;
    gregorianDateLabel: string;
    eveningsGroupLabel: string;
    eveningLabel: (idx: number) => string;
  };
  hijriMonths: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  compass: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  planets: Record<'Venus' | 'Mercury' | 'Jupiter' | 'Saturn' | 'Mars', string>;
  inspector: {
    sunsetShort: string;
    sunriseShort: string;
    peakLabel: string;
    moonsetShort: string;
    moonriseShort: string;
    altitudeShort: string;
    fieldGuideSummary: string;
    weatherLoading: string;
    weatherErrorPrefix: string;
    weatherLowCloud: string;
    weatherTotalCloud: string;
    weatherVisibility: string;
    weatherLive: string;
    weatherEra5: string;
    weatherClimatology: string;
    weatherQualityClear: string;
    weatherQualityFair: string;
    weatherQualityMixed: string;
    weatherQualityDense: string;
    expertTitle: string;
    conjGeo: string;
    conjTopo: string;
    lagTime: string;
    moonAge: string;
    elongation: string;
    crescentWidth: string;
    illumination: string;
    elevation: string;
    expandSheet: string;
    collapseSheet: string;
  };
  weatherSummary: {
    clear: string;
    mostlyClear: string;
    partlyCloudy: string;
    heavyClouds: string;
    overcast: string;
    era5Prefix: string;
    climatology: (years: number, avgCloudPct: number) => string;
  };
  legend: {
    ariaLabel: string;
    nakedEye: string;
    maybeNakedEye: string;
    opticalAid: string;
    notVisible: string;
    moonBeforeSun: string;
    beforeConj: string;
    met: string;
    notMet: string;
    bestTime: string;
    sunset: string;
    sunrise: string;
    computingContours: string;
  };
  globe: {
    webglUnavailableTitle: string;
    webglUnavailableHint: string;
  };
  horizon: {
    noSunsetTitle: string;
    noSunsetBody: string;
    backToGlobe: string;
    gridTitle: string;
    binocularsTitle: string;
    criteriaTitle: string;
    recenterTitle: string;
    playTitle: string;
    pauseTitle: string;
    minus15Title: string;
    sunsetTitle: string;
    bestTimeTitle: string;
    sunsetLabel: string;
    sunriseLabel: string;
    minBeforeEvent: (mins: number, isEvening: boolean) => string;
    minAfterEvent: (mins: number, isEvening: boolean) => string;
    moonLabel: string;
    sunLabel: string;
    heightShort: string;
    binocularsLabel: string;
    offscreenMoonRight: (compass: string, azDeg: number) => string;
    offscreenMoonLeft: (compass: string, azDeg: number) => string;
    canvasAria: string;
    scrubberAria: string;
    suMarker: string;
  };
  instantHud: {
    preConjHeadline: string;
    preConjShort: string;
    belowHorizonHeadline: string;
    belowHorizonShort: string;
    daylightHeadline: (sunAlt: string) => string;
    daylightShort: string;
    danjonHeadline: (arcl: string) => string;
    danjonShort: string;
    sunsetBrightHeadline: string;
    twilightHeadline: (sunAlt: string) => string;
  };
  criteria: {
    names: Record<CriterionId, string>;
    shortNames: Record<CriterionId, string>;
    zoneShort: (criterion: CriterionId, zone: VisibilityZone) => string;
  };
  guide: {
    beforeConjVerdict: string;
    beforeConjEquip: string;
    beforeConjSteps: readonly [string, string];
    moonBeforeSunVerdict: (isEvening: boolean) => string;
    moonBeforeSunEquip: string;
    moonBeforeSunStep: (isEvening: boolean) => string;
    handLessThanOneFinger: string;
    handOneToTwoFingers: string;
    handTwoToThreeFingers: string;
    handHalfFist: string;
    handAlmostFist: string;
    handOneFist: string;
    handOneHalfFists: string;
    handSpan: string;
    handManyFists: (count: number) => string;
    almostVertical: string;
    rightOfSunset: (handRule: string, deg: string) => string;
    leftOfSunset: (handRule: string, deg: string) => string;
    handRuleFull: (altRule: string, sideRule: string) => string;
    planetDirect: string;
    planetLeftOf: string;
    planetRightOf: string;
    planetSameHeight: string;
    planetBelow: string;
    planetAbove: string;
    planetAnchor: (sepDeg: string, vert: string, horiz: string, planetName: string, mag: string) => string;
    verdictAstroWeak: string;
    verdictCloudy: (shortZone: string) => string;
    verdictHigh: string;
    verdictMedium: string;
    verdictLow: string;
    equipA: string;
    equipB: string;
    equipCD: string;
    equipNone: string;
    step1: (timeBefore: string, compass: string) => string;
    step2: string;
    step3: (windowStart: string, altRule: string) => string;
  };
}
