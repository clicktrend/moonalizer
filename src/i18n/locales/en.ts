import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortEn(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Before conjunction';
  if (zone === 'moonset-before-sunset') return 'Moon sets before Sun';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Met (≥8° / ≥5°)' : 'Not met';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Easily visible';
      case 'B':
        return 'B · Perfect sky';
      case 'C':
        return 'C · May need optics';
      case 'D':
        return 'D · Optical aid only';
      case 'E':
        return 'E · Not visible';
      default:
        return 'F · Danjon limit';
    }
  }
  switch (zone) {
    case 'A':
      return 'Naked eye';
    case 'B':
      return 'Maybe naked eye';
    case 'C':
    case 'D':
      return 'Optical aid';
    default:
      return 'Not visible';
  }
}

export const en: TranslationDict = {
  meta: {
    id: 'en',
    nativeName: 'English',
    englishName: 'English',
    shortCode: 'EN',
    dir: 'ltr',
  },
  nav: {
    globe: 'Globe',
    horizon: 'Horizon',
    openPanel: 'Show location & analysis',
    hidePanel: 'Hide sidebar',
    flightDirectTitle: 'Flight path: Controlled landing',
    flightOrbitTitle: 'Flight path: Solar-limb orbit',
    basemapTitle: 'Switch map style',
    basemapSatellite: 'Satellite',
    basemapDark: 'Dark',
    opacityTitle: 'Visibility zone opacity',
    opacityLabel: 'Zone opacity',
    redLightTitle: 'Red-light night vision mode',
    settingsTitle: 'Criterion, crescent type & language',
    criterionLabel: 'Visibility criterion',
    crescentTypeLabel: 'Crescent type',
    eveningCrescent: 'Evening crescent (New moon)',
    morningCrescent: 'Morning crescent (Old moon)',
    languageLabel: 'Language',
  },
  search: {
    placeholder: 'Search location …',
    gpsTitle: 'Use current GPS location',
    gpsNotSupported: 'Geolocation is not supported by this browser.',
    gpsFailed: 'Could not determine location.',
    noResults: 'No location found.',
    searchFailed: 'Location search failed.',
    selectedLocation: 'Selected location',
    defaultLocation: 'Location',
  },
  presets: {
    mecca: 'Mecca',
    cologne: 'Cologne',
    istanbul: 'Istanbul',
    capetown: 'Cape Town',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Hijri month',
    hijriYearLabel: 'Hijri year',
    gregorianDateLabel: 'Gregorian date',
    eveningsGroupLabel: 'Sighting evenings',
    eveningLabel: (idx) => `Evening ${idx + 1}`,
  },
  hijriMonths: [
    'Muharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Jumada al-Ula',
    'Jumada al-Thaniyah',
    'Rajab',
    'Shaban',
    'Ramadan',
    'Shawwal',
    'Dhu al-Qadah',
    'Dhu al-Hijjah',
  ],
  compass: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
  planets: {
    Venus: 'Venus',
    Mercury: 'Mercury',
    Jupiter: 'Jupiter',
    Saturn: 'Saturn',
    Mars: 'Mars',
  },
  inspector: {
    sunsetShort: 'SS',
    sunriseShort: 'SR',
    peakLabel: 'Peak',
    moonsetShort: 'MS',
    moonriseShort: 'MR',
    altitudeShort: 'Alt',
    fieldGuideSummary: 'Field guide & equipment',
    weatherLoading: 'Loading weather data …',
    weatherErrorPrefix: 'Weather',
    weatherLowCloud: 'Low',
    weatherTotalCloud: 'Total',
    weatherVisibility: 'Vis',
    weatherLive: 'Live',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Climo',
    weatherQualityClear: 'Clear',
    weatherQualityFair: 'Good',
    weatherQualityMixed: 'Cloudy',
    weatherQualityDense: 'Dense',
    expertTitle: 'Expert ephemeris',
    conjGeo: 'Conj. (geo.)',
    conjTopo: 'Conj. (topo.)',
    lagTime: 'Lag time',
    moonAge: 'Moon age',
    elongation: 'ARCL (Elong.)',
    crescentWidth: "Width W'",
    illumination: 'Illumination',
    elevation: 'Elevation',
    expandSheet: 'Expand details',
    collapseSheet: 'Collapse details',
  },
  weatherSummary: {
    clear: 'Very clear western horizon, excellent sighting conditions',
    mostlyClear: 'Mostly clear, light high clouds or slight haze possible',
    partlyCloudy: 'Partly cloudy — watch for cloud gaps near the horizon',
    heavyClouds: 'Heavily clouded or hazy horizon — challenging conditions',
    overcast: 'Solid cloud deck on the horizon — sighting very unlikely',
    era5Prefix: 'Historical reanalysis (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Climatology (${years}-year average for this date): avg ${avgCloudPct}% cloud cover`,
  },
  legend: {
    ariaLabel: 'Visibility legend',
    nakedEye: 'Eye',
    maybeNakedEye: 'Maybe',
    opticalAid: 'Optics',
    notVisible: 'Not visible',
    moonBeforeSun: 'Before SS',
    beforeConj: 'Pre-conj.',
    met: 'Met',
    notMet: 'Not met',
    bestTime: 'Best Time',
    sunset: 'Sunset',
    sunrise: 'Sunrise',
    computingContours: 'Computing contours …',
  },
  globe: {
    webglUnavailableTitle: '3D Globe unavailable',
    webglUnavailableHint: 'Switch to Horizon view above to use all astronomy tools without WebGL.',
  },
  horizon: {
    noSunsetTitle: 'No sunset for this date and latitude',
    noSunsetBody: 'Choose a mid-latitude location (between 60° S and 60° N) to use Horizon view.',
    backToGlobe: 'Back to 3D Globe',
    gridTitle: 'Toggle 5° sky grid',
    binocularsTitle: 'Toggle 10×50 binoculars reticle',
    criteriaTitle: 'Toggle live criteria comparison',
    recenterTitle: 'Recenter on Sun & Moon',
    playTitle: 'Play',
    pauseTitle: 'Pause',
    minus15Title: '15 minutes before sunset',
    sunsetTitle: 'Sunset',
    bestTimeTitle: 'Best Time (optimal sighting moment)',
    sunsetLabel: 'Sunset',
    sunriseLabel: 'Sunrise',
    minBeforeEvent: (mins, isEvening) => `${mins} min before ${isEvening ? 'SS' : 'SR'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} min after ${isEvening ? 'SS' : 'SR'}`,
    moonLabel: 'Moon',
    sunLabel: 'Sun',
    heightShort: 'Alt',
    binocularsLabel: '10×50 Binoculars (5°)',
    offscreenMoonRight: (compass, az) => `Moon ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Moon ${compass} (${az}°)`,
    canvasAria:
      'Interactive 360° horizon sky with Sun, crescent Moon, trajectory, and planets — drag to look around, double-click to recenter',
    scrubberAria: 'Horizon time in minutes relative to sunset',
    suMarker: 'SS',
  },
  instantHud: {
    preConjHeadline: 'Before conjunction · No new moon',
    preConjShort: 'Pre-conjunction',
    belowHorizonHeadline: 'Moon below horizon',
    belowHorizonShort: 'Below horizon',
    daylightHeadline: (sunAlt) => `Sun still up (+${sunAlt}°)`,
    daylightShort: 'Daylight sky',
    danjonHeadline: (arcl) => `Danjon limit (ARCL ${arcl}° < 6.4°)`,
    danjonShort: 'Danjon limit',
    sunsetBrightHeadline: 'Sunset · Sky very bright',
    twilightHeadline: (sunAlt) => `Twilight · Sun ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'Odeh (2006)',
      yallop: 'Yallop (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'Diyanet / Istanbul',
    },
    shortNames: {
      odeh: 'Odeh',
      yallop: 'Yallop',
      saao: 'SAAO',
      diyanet: 'Diyanet',
    },
    zoneShort: zoneShortEn,
  },
  guide: {
    beforeConjVerdict: 'Still before astronomical new moon — no lunar crescent exists yet.',
    beforeConjEquip: 'Switch to the next evening.',
    beforeConjSteps: [
      'Conjunction has not yet occurred by local sunset.',
      'Select the next date above to inspect the first realistic sighting evening.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'The Moon sets before the Sun — sighting is impossible.'
        : 'The Moon rises after the Sun — sighting is impossible.',
    moonBeforeSunEquip: 'Switch to the following day.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'At sunset the Moon is already below the horizon.'
        : 'Before sunrise the Moon has not yet risen.',
    handLessThanOneFinger: 'barely 1 finger width',
    handOneToTwoFingers: 'about 1–2 finger widths',
    handTwoToThreeFingers: 'about 2–3 finger widths',
    handHalfFist: 'about half a fist width',
    handAlmostFist: 'almost one fist width',
    handOneFist: 'about 1 fist width',
    handOneHalfFists: 'about 1.5 fist widths',
    handSpan: 'about one hand span',
    handManyFists: (count) => `about ${count} fist widths`,
    almostVertical: 'almost straight above the sunset point',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) right of sunset`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) left of sunset`,
    handRuleFull: (altRule, sideRule) =>
      `Hold an outstretched arm at the horizon: ${altRule} above the horizon and ${sideRule}.`,
    planetDirect: 'directly',
    planetLeftOf: 'left of',
    planetRightOf: 'right of',
    planetSameHeight: 'at the same altitude as',
    planetBelow: 'below',
    planetAbove: 'above',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Visual anchor: The crescent sits about ${sepDeg}° ${vert} / ${horiz} ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Astronomically too faint — crescent vanishes in twilight glare.',
    verdictCloudy: (shortZone) =>
      `Astronomically ${shortZone}, but weather data indicates heavy horizon cloud cover.`,
    verdictHigh: 'High sighting chance — good conditions on the western horizon.',
    verdictMedium: 'Moderate chance — unobstructed horizon and patience in twilight needed.',
    verdictLow: 'Low chance — realistic only in very crisp air or with binoculars.',
    equipA: 'Naked eye suffices with a clear horizon (binoculars help spot it earlier).',
    equipB: 'Challenging naked eye — 8×42 or 10×50 binoculars strongly recommended.',
    equipCD: 'Practical only with binoculars (10×50) or a small tripod-mounted telescope.',
    equipNone: 'Hard to separate from bright twilight even with a telescope.',
    step1: (timeBefore, compass) =>
      `Arrive 15 minutes before sunset (${timeBefore}) at an elevated spot with an unobstructed view toward ${compass}.`,
    step2:
      'Mark the exact sunset point on the horizon using a distant tree, building, or ridge to keep your bearings after sunset.',
    step3: (windowStart, altRule) =>
      `Starting at ${windowStart}, scan steadily ${altRule} above the horizon — the thin crescent often emerges only as the sky darkens.`,
  },
};
