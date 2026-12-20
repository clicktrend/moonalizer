import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortDe(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Vor Konjunktion';
  if (zone === 'moonset-before-sunset') return 'Mond vor Sonne weg';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Erfüllt (≥8° / ≥5°)' : 'Nicht erfüllt';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Leicht sichtbar';
      case 'B':
        return 'B · Optimale Luft';
      case 'C':
        return 'C · Evtl. Fernglas';
      case 'D':
        return 'D · Nur Optik';
      case 'E':
        return 'E · Nicht sichtbar';
      default:
        return 'F · Danjon-Limit';
    }
  }
  switch (zone) {
    case 'A':
      return 'Bloßes Auge';
    case 'B':
      return 'Evtl. bloßes Auge';
    case 'C':
    case 'D':
      return 'Optische Hilfe';
    default:
      return 'Nicht sichtbar';
  }
}

export const de: TranslationDict = {
  meta: {
    id: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    shortCode: 'DE',
    dir: 'ltr',
  },
  nav: {
    globe: 'Globus',
    horizon: 'Horizont',
    openPanel: 'Standort & Analyse einblenden',
    hidePanel: 'Seitenleiste ausblenden',
    flightDirectTitle: 'Flugkurs: Kontrollierte Landung',
    flightOrbitTitle: 'Flugkurs: Orbit über Sonnen-Horizont',
    basemapTitle: 'Kartenstil wechseln',
    basemapSatellite: 'Satellit',
    basemapDark: 'Dunkel',
    opacityTitle: 'Deckkraft der Sichtbarkeitszonen',
    opacityLabel: 'Zonen-Deckkraft',
    redLightTitle: 'Rotlicht-Modus (Nachtsicht)',
    settingsTitle: 'Kriterium, Sicheltyp & Sprache',
    criterionLabel: 'Sichtbarkeits-Kriterium',
    crescentTypeLabel: 'Sicheltyp',
    eveningCrescent: 'Abendsichel (Neumond)',
    morningCrescent: 'Morgensichel (Altmond)',
    languageLabel: 'Sprache',
  },
  search: {
    placeholder: 'Ort suchen …',
    gpsTitle: 'Aktuellen GPS-Standort verwenden',
    gpsNotSupported: 'Geolocation wird von diesem Browser nicht unterstützt.',
    gpsFailed: 'Standort konnte nicht ermittelt werden.',
    noResults: 'Kein Ort gefunden.',
    searchFailed: 'Ortssuche fehlgeschlagen.',
    selectedLocation: 'Gewählter Standort',
    defaultLocation: 'Standort',
  },
  presets: {
    mecca: 'Mekka',
    cologne: 'Köln',
    istanbul: 'Istanbul',
    capetown: 'Kapstadt',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Hijri-Monat',
    hijriYearLabel: 'Hijri-Jahr',
    gregorianDateLabel: 'Gregorianisches Datum',
    eveningsGroupLabel: 'Sichtungsabende',
    eveningLabel: (idx) => `Abend ${idx + 1}`,
  },
  hijriMonths: [
    'Muharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Dschumada al-Ula',
    'Dschumada al-Thaniya',
    'Radschab',
    'Schaban',
    'Ramadan',
    'Schawwal',
    'Dhu l-Qada',
    'Dhu l-Hiddscha',
  ],
  compass: ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
  planets: {
    Venus: 'Venus',
    Mercury: 'Merkur',
    Jupiter: 'Jupiter',
    Saturn: 'Saturn',
    Mars: 'Mars',
  },
  inspector: {
    sunsetShort: 'SU',
    sunriseShort: 'SA',
    peakLabel: 'Peak',
    moonsetShort: 'MU',
    moonriseShort: 'MA',
    altitudeShort: 'Höhe',
    fieldGuideSummary: 'Feld-Anleitung & Ausrüstung',
    weatherLoading: 'Lade Wetterdaten …',
    weatherErrorPrefix: 'Wetter',
    weatherLowCloud: 'Tief',
    weatherTotalCloud: 'Gesamt',
    weatherVisibility: 'Sicht',
    weatherLive: 'Live',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Klima',
    weatherQualityClear: 'Klar',
    weatherQualityFair: 'Gut',
    weatherQualityMixed: 'Wolkig',
    weatherQualityDense: 'Dicht',
    expertTitle: 'Experten-Ephemeriden',
    conjGeo: 'Konj. (geo.)',
    conjTopo: 'Konj. (topo.)',
    lagTime: 'Lag-Zeit',
    moonAge: 'Mondalter',
    elongation: 'ARCL (Elong.)',
    crescentWidth: "Breite W'",
    illumination: 'Beleuchtung',
    elevation: 'Höhe ü. NN',
    expandSheet: 'Details aufklappen',
    collapseSheet: 'Details einklappen',
  },
  weatherSummary: {
    clear: 'Sehr klarer Westhorizont, hervorragende Sichtbedingungen',
    mostlyClear: 'Überwiegend klar, leichte Schleierwolken oder Dunst möglich',
    partlyCloudy: 'Wechselhaft bewölkt — auf Wolkenlücken am Horizont hoffen',
    heavyClouds: 'Stark bewölkt oder diesig am Horizont — schwierige Bedingungen',
    overcast: 'Geschlossene Wolkendecke am Horizont — Sichtung kaum möglich',
    era5Prefix: 'Historische Reanalyse (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Klimatologie (${years}-Jahres-Schnitt für dieses Datum): Ø ${avgCloudPct} % Bewölkung`,
  },
  legend: {
    ariaLabel: 'Sichtbarkeits-Legende',
    nakedEye: 'Auge',
    maybeNakedEye: 'Evtl.',
    opticalAid: 'Fernglas',
    notVisible: 'Nicht sichtbar',
    moonBeforeSun: 'Vor SU',
    beforeConj: 'Vor Konj.',
    met: 'Erfüllt',
    notMet: 'Nicht erfüllt',
    bestTime: 'Best Time',
    sunset: 'Sonnenuntergang',
    sunrise: 'Sonnenaufgang',
    computingContours: 'Berechne Konturen …',
  },
  globe: {
    webglUnavailableTitle: '3D-Globus nicht verfügbar',
    webglUnavailableHint:
      'Wechsle oben auf die Horizont-Ansicht, um alle Berechnungen ohne WebGL zu nutzen.',
  },
  horizon: {
    noSunsetTitle: 'Kein Sonnenuntergang für dieses Datum und diesen Breitengrad',
    noSunsetBody: 'Wähle eine gemäßigte Breite (zwischen 60° S und 60° N), um die Horizont-Ansicht zu nutzen.',
    backToGlobe: 'Zurück zum 3D-Globus',
    gridTitle: '5°-Gitter ein-/ausblenden',
    binocularsTitle: '10×50 Fernglas-Kreis ein-/ausblenden',
    criteriaTitle: 'Live-Kriterien-Vergleich ein-/ausblenden',
    recenterTitle: 'Zurück auf Sonne & Mond zentrieren',
    playTitle: 'Abspielen',
    pauseTitle: 'Pause',
    minus15Title: '15 Minuten vor Sonnenuntergang',
    sunsetTitle: 'Sonnenuntergang',
    bestTimeTitle: 'Best Time (optimale Sichtungszeit)',
    sunsetLabel: 'Sonnenuntergang',
    sunriseLabel: 'Sonnenaufgang',
    minBeforeEvent: (mins, isEvening) => `${mins} min vor ${isEvening ? 'SU' : 'SA'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} min nach ${isEvening ? 'SU' : 'SA'}`,
    moonLabel: 'Mond',
    sunLabel: 'Sonne',
    heightShort: 'H',
    binocularsLabel: '10×50 Fernglas (5°)',
    offscreenMoonRight: (compass, az) => `Mond ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Mond ${compass} (${az}°)`,
    canvasAria:
      'Interaktiver 360°-Horizont mit Sonne, Mondsichel, Bahnkurve und Planeten — Ziehen zum Umschauen, Doppelklick zum Zentrieren',
    scrubberAria: 'Zeitpunkt am Horizont in Minuten relativ zum Sonnenuntergang',
    suMarker: 'SU',
  },
  instantHud: {
    preConjHeadline: 'Vor Konjunktion · Kein Neumond',
    preConjShort: 'Vor Konjunktion',
    belowHorizonHeadline: 'Mond unter dem Horizont',
    belowHorizonShort: 'Unter Horizont',
    daylightHeadline: (sunAlt) => `Sonne noch oben (+${sunAlt}°)`,
    daylightShort: 'Taghimmel',
    danjonHeadline: (arcl) => `Danjon-Limit (ARCL ${arcl}° < 6,4°)`,
    danjonShort: 'Danjon-Limit',
    sunsetBrightHeadline: 'Sonnenuntergang · Himmel sehr hell',
    twilightHeadline: (sunAlt) => `Dämmerung · Sonne ${sunAlt}°`,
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
    zoneShort: zoneShortDe,
  },
  guide: {
    beforeConjVerdict: 'Noch vor dem astronomischen Neumond — keine Mondsichel vorhanden.',
    beforeConjEquip: 'Auf den nächsten Abend wechseln.',
    beforeConjSteps: [
      'Zum lokalen Sonnenuntergang hat die Konjunktion noch nicht stattgefunden.',
      'Wähle oben das nächste Datum, um den ersten realistischen Sichtungsabend zu prüfen.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'Der Mond geht bereits vor der Sonne unter — keine Sichtung möglich.'
        : 'Der Mond geht erst nach der Sonne auf — keine Sichtung möglich.',
    moonBeforeSunEquip: 'Auf den Folgetag wechseln.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Zum Sonnenuntergang steht der Mond bereits unter dem Horizont.'
        : 'Vor Sonnenaufgang ist der Mond noch nicht aufgegangen.',
    handLessThanOneFinger: 'knapp 1 Fingerbreite',
    handOneToTwoFingers: 'ca. 1–2 Fingerbreiten',
    handTwoToThreeFingers: 'ca. 2–3 Fingerbreiten',
    handHalfFist: 'etwa eine halbe Faustbreite',
    handAlmostFist: 'knapp eine Faustbreite',
    handOneFist: 'ca. 1 Faustbreite',
    handOneHalfFists: 'ca. 1,5 Faustbreiten',
    handSpan: 'etwa eine Handspanne',
    handManyFists: (count) => `ca. ${count} Faustbreiten`,
    almostVertical: 'fast senkrecht über dem Sonnenuntergangspunkt',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) rechts vom Sonnenuntergang`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) links vom Sonnenuntergang`,
    handRuleFull: (altRule, sideRule) =>
      `Ausgestreckten Arm an den Horizont halten: ${altRule} über dem Horizont und ${sideRule}.`,
    planetDirect: 'direkt',
    planetLeftOf: 'links von',
    planetRightOf: 'rechts von',
    planetSameHeight: 'auf gleicher Höhe wie',
    planetBelow: 'unterhalb von',
    planetAbove: 'oberhalb von',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Orientierungshilfe: Die Sichel steht ca. ${sepDeg}° ${vert} / ${horiz} ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Astronomisch zu schwach — Sichel geht im Dämmerungslicht unter.',
    verdictCloudy: (shortZone) =>
      `Astronomisch ${shortZone}, aber der Horizont ist laut Wetterdaten stark bewölkt.`,
    verdictHigh: 'Hohe Sichtungs-Chance — gute Bedingungen am Westhorizont.',
    verdictMedium: 'Mittlere Chance — freier Horizont und Geduld in der Dämmerung nötig.',
    verdictLow: 'Geringe Chance — nur bei sehr klarer Luft oder mit Fernglas realistisch.',
    equipA: 'Bloßes Auge genügt bei freiem Horizont (Fernglas hilft zum frühen Auffinden).',
    equipB: 'Mit bloßem Auge anspruchsvoll — 8×42 oder 10×50 Fernglas sehr empfohlen.',
    equipCD: 'Nur mit Fernglas (10×50) oder kleinem Teleskop auf Stativ sinnvoll.',
    equipNone: 'Auch mit Teleskop kaum trennbar vom hellen Dämmerungshimmel.',
    step1: (timeBefore, compass) =>
      `15 Minuten vor Sonnenuntergang (${timeBefore}) erhöhten Platz mit freiem Blick nach ${compass} wählen.`,
    step2:
      'Sonnenuntergangspunkt am Horizont an einem Baum, Gebäude oder Hügel merken, um nach Sonnenuntergang die Richtung zu halten.',
    step3: (windowStart, altRule) =>
      `Ab ${windowStart} systematisch ${altRule} über dem Horizont absuchen — die Sichel taucht oft erst auf, wenn der Himmel abdunkelt.`,
  },
};
