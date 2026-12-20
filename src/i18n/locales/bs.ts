import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortBs(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Prije konjunkcije';
  if (zone === 'moonset-before-sunset') return 'Zalazi prije Sunca';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Ispunjeno (≥8° / ≥5°)' : 'Nije ispunjeno';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Lako vidljiv';
      case 'B':
        return 'B · Idealno nebo';
      case 'C':
        return 'C · Možda dvogled';
      case 'D':
        return 'D · Samo optika';
      case 'E':
        return 'E · Nevidljiv';
      default:
        return 'F · Danjon granica';
    }
  }
  switch (zone) {
    case 'A':
      return 'Golim okom';
    case 'B':
      return 'Možda golim okom';
    case 'C':
    case 'D':
      return 'Optičko pomagalo';
    default:
      return 'Nevidljiv';
  }
}

export const bs: TranslationDict = {
  meta: {
    id: 'bs',
    nativeName: 'Bosanski',
    englishName: 'Bosnian',
    shortCode: 'BS',
    dir: 'ltr',
  },
  nav: {
    globe: 'Globus',
    horizon: 'Horizont',
    openPanel: 'Prikaži lokaciju i analizu',
    hidePanel: 'Sakrij bočnu traku',
    flightDirectTitle: 'Putanja leta: kontrolisano slijetanje',
    flightOrbitTitle: 'Putanja leta: orbita preko sunčevog horizonta',
    basemapTitle: 'Promijeni stil karte',
    basemapSatellite: 'Satelit',
    basemapDark: 'Tamna',
    opacityTitle: 'Prozirnost zona vidljivosti',
    opacityLabel: 'Prozirnost zona',
    redLightTitle: 'Crveno svjetlo (noćni vid)',
    settingsTitle: 'Kriterij, tip mlađaka i jezik',
    criterionLabel: 'Kriterij vidljivosti',
    crescentTypeLabel: 'Tip mlađaka',
    eveningCrescent: 'Večernji mlađak (Novi mjesec)',
    morningCrescent: 'Jutarnji srp (Stari mjesec)',
    languageLabel: 'Jezik',
  },
  search: {
    placeholder: 'Pretraži lokaciju …',
    gpsTitle: 'Koristi trenutnu GPS lokaciju',
    gpsNotSupported: 'Ovaj preglednik ne podržava geolokaciju.',
    gpsFailed: 'Nije moguće odrediti lokaciju.',
    noResults: 'Lokacija nije pronađena.',
    searchFailed: 'Pretraga lokacije nije uspjela.',
    selectedLocation: 'Odabrana lokacija',
    defaultLocation: 'Lokacija',
  },
  presets: {
    mecca: 'Meka',
    cologne: 'Köln',
    istanbul: 'Istanbul',
    capetown: 'Cape Town',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Hidžretski mjesec',
    hijriYearLabel: 'Hidžretska godina',
    gregorianDateLabel: 'Gregorijanski datum',
    eveningsGroupLabel: 'Večeri posmatranja',
    eveningLabel: (idx) => `Večer ${idx + 1}`,
  },
  hijriMonths: [
    'Muharrem',
    'Safer',
    'Rebiul-evvel',
    'Rebiul-ahir',
    'Džumadel-ula',
    'Džumadel-uhra',
    'Redžeb',
    'Šaban',
    'Ramazan',
    'Ševval',
    'Zul-kade',
    'Zul-hidždže',
  ],
  compass: ['S', 'SSI', 'SI', 'ISI', 'I', 'IJI', 'JI', 'JJI', 'J', 'JJZ', 'JZ', 'ZJZ', 'Z', 'ZSZ', 'SZ', 'SSZ'],
  planets: {
    Venus: 'Venera',
    Mercury: 'Merkur',
    Jupiter: 'Jupiter',
    Saturn: 'Saturn',
    Mars: 'Mars',
  },
  inspector: {
    sunsetShort: 'ZS',
    sunriseShort: 'IS',
    peakLabel: 'Vrh',
    moonsetShort: 'ZM',
    moonriseShort: 'IM',
    altitudeShort: 'Visina',
    fieldGuideSummary: 'Terenski vodič i oprema',
    weatherLoading: 'Učitavanje vremenskih podataka …',
    weatherErrorPrefix: 'Vrijeme',
    weatherLowCloud: 'Niski',
    weatherTotalCloud: 'Ukupno',
    weatherVisibility: 'Vidlj.',
    weatherLive: 'Uživo',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Klima',
    weatherQualityClear: 'Vedro',
    weatherQualityFair: 'Dobro',
    weatherQualityMixed: 'Oblačno',
    weatherQualityDense: 'Gusto',
    expertTitle: 'Stručne efemeride',
    conjGeo: 'Konj. (geo.)',
    conjTopo: 'Konj. (topo.)',
    lagTime: 'Zadržavanje',
    moonAge: 'Starost Mjeseca',
    elongation: 'Elongacija (ARCL)',
    crescentWidth: "Širina srpa W'",
    illumination: 'Osvijetljenost',
    elevation: 'Nadmorska visina',
    expandSheet: 'Proširi detalje',
    collapseSheet: 'Sakrij detalje',
  },
  weatherSummary: {
    clear: 'Vrlo vedar zapadni horizont, odlični uslovi za posmatranje',
    mostlyClear: 'Pretežno vedro, mogući tanki oblaci ili blaga sumaglica',
    partlyCloudy: 'Djelimično oblačno — pratite otvore među oblacima na horizontu',
    heavyClouds: 'Jaka oblačnost ili sumaglica na horizontu — otežani uslovi',
    overcast: 'Potpuna oblačnost na horizontu — posmatranje gotovo nemoguće',
    era5Prefix: 'Historijska reanaliza (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Klimatologija (${years}-godišnji prosjek za ovaj datum): prosj. ${avgCloudPct} % oblaka`,
  },
  legend: {
    ariaLabel: 'Legenda vidljivosti',
    nakedEye: 'Oko',
    maybeNakedEye: 'Možda',
    opticalAid: 'Dvogled',
    notVisible: 'Nevidljiv',
    moonBeforeSun: 'Prije ZS',
    beforeConj: 'Prije konj.',
    met: 'Ispunjeno',
    notMet: 'Nije',
    bestTime: 'Najbolje vrijeme',
    sunset: 'Zalazak sunca',
    sunrise: 'Izlazak sunca',
    computingContours: 'Računanje kontura …',
  },
  globe: {
    webglUnavailableTitle: '3D Globus nije dostupan',
    webglUnavailableHint: 'Pređite na prikaz Horizonta iznad za sve proračune bez WebGL-a.',
  },
  horizon: {
    noSunsetTitle: 'Nema zalaska sunca za ovaj datum i geografsku širinu',
    noSunsetBody: 'Odaberite lokaciju između 60° J i 60° S za prikaz Horizonta.',
    backToGlobe: 'Nazad na 3D Globus',
    gridTitle: 'Uključi/isključi mrežu 5°',
    binocularsTitle: 'Uključi/isključi krug dvogleda 10×50',
    criteriaTitle: 'Uključi/isključi poređenje kriterija uživo',
    recenterTitle: 'Centriraj ponovo na Sunce i Mjesec',
    playTitle: 'Pokreni',
    pauseTitle: 'Pauza',
    minus15Title: '15 minuta prije zalaska sunca',
    sunsetTitle: 'Zalazak sunca',
    bestTimeTitle: 'Najbolje vrijeme posmatranja',
    sunsetLabel: 'Zalazak sunca',
    sunriseLabel: 'Izlazak sunca',
    minBeforeEvent: (mins, isEvening) => `${mins} min prije ${isEvening ? 'ZS' : 'IS'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} min nakon ${isEvening ? 'ZS' : 'IS'}`,
    moonLabel: 'Mjesec',
    sunLabel: 'Sunce',
    heightShort: 'V',
    binocularsLabel: 'Dvogled 10×50 (5°)',
    offscreenMoonRight: (compass, az) => `Mjesec ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Mjesec ${compass} (${az}°)`,
    canvasAria:
      'Interaktivni 360° horizont sa Suncem, mlađakom, putanjom i planetama — povucite za razgledanje, dvoklik za centriranje',
    scrubberAria: 'Vrijeme na horizontu u minutama u odnosu na zalazak sunca',
    suMarker: 'ZS',
  },
  instantHud: {
    preConjHeadline: 'Prije konjunkcije · Nema mlađaka',
    preConjShort: 'Prije konj.',
    belowHorizonHeadline: 'Mjesec ispod horizonta',
    belowHorizonShort: 'Ispod horizonta',
    daylightHeadline: (sunAlt) => `Sunce je još iznad (+${sunAlt}°)`,
    daylightShort: 'Dnevno nebo',
    danjonHeadline: (arcl) => `Danjon granica (ARCL ${arcl}° < 6,4°)`,
    danjonShort: 'Danjon granica',
    sunsetBrightHeadline: 'Zalazak · Nebo vrlo svijetlo',
    twilightHeadline: (sunAlt) => `Sumrak · Sunce ${sunAlt}°`,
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
    zoneShort: zoneShortBs,
  },
  guide: {
    beforeConjVerdict: 'Još prije astronomskog mladog Mjeseca — mlađak ne postoji.',
    beforeConjEquip: 'Pređite na sljedeću večer.',
    beforeConjSteps: [
      'Do lokalnog zalaska sunca konjunkcija se još nije dogodila.',
      'Odaberite sljedeći datum iznad za prvu realnu večer posmatranja.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'Mjesec zalazi prije Sunca — posmatranje nije moguće.'
        : 'Mjesec izlazi nakon Sunca — posmatranje nije moguće.',
    moonBeforeSunEquip: 'Pređite na naredni dan.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Pri zalasku sunca Mjesec je već ispod horizonta.'
        : 'Prije izlaska sunca Mjesec još nije izašao.',
    handLessThanOneFinger: 'oko 1 širine prsta',
    handOneToTwoFingers: 'oko 1–2 prsta',
    handTwoToThreeFingers: 'oko 2–3 prsta',
    handHalfFist: 'oko pola šake',
    handAlmostFist: 'gotovo 1 šaka',
    handOneFist: 'oko 1 širine šake',
    handOneHalfFists: 'oko 1,5 šake',
    handSpan: 'oko jednog pedlja',
    handManyFists: (count) => `oko ${count} šaka`,
    almostVertical: 'gotovo okomito iznad mjesta zalaska sunca',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) desno od zalaska`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) lijevo od zalaska`,
    handRuleFull: (altRule, sideRule) =>
      `Ispružite ruku prema horizontu: ${altRule} iznad horizonta i ${sideRule}.`,
    planetDirect: 'direktno',
    planetLeftOf: 'lijevo od',
    planetRightOf: 'desno od',
    planetSameHeight: 'na istoj visini kao',
    planetBelow: 'ispod',
    planetAbove: 'iznad',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Vizuelni orijentir: mlađak se nalazi oko ${sepDeg}° ${vert} / ${horiz} planete ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Astronomski preslab — mlađak nestaje u sjaju sumraka.',
    verdictCloudy: (shortZone) =>
      `Astronomski ${shortZone}, ali vremenski podaci pokazuju gustu oblačnost na horizontu.`,
    verdictHigh: 'Visoka šansa posmatranja — dobri uslovi na zapadnom horizontu.',
    verdictMedium: 'Umjerena šansa — potreban otvoren horizont i strpljenje u sumraku.',
    verdictLow: 'Slaba šansa — realno samo uz vrlo bistar zrak ili dvogled.',
    equipA: 'Golo oko je dovoljno uz čist horizont (dvogled pomaže ranijem uočavanju).',
    equipB: 'Zahtjevno golim okom — dvogled 8×42 ili 10×50 se snažno preporučuje.',
    equipCD: 'Praktično samo uz dvogled 10×50 ili mali teleskop na stativu.',
    equipNone: 'Teško odvojivo od svijetlog sumraka čak i teleskopom.',
    step1: (timeBefore, compass) =>
      `Dođite 15 minuta prije zalaska (${timeBefore}) na uzvišenje s otvorenim pogledom prema ${compass}.`,
    step2: 'Zapamtite tačku zalaska sunca pomoću drveta, zgrade ili brda kako biste zadržali smjer.',
    step3: (windowStart, altRule) =>
      `Od ${windowStart} strpljivo pretražujte ${altRule} iznad horizonta — tanki srp se često pojavi tek kad nebo potamni.`,
  },
};
