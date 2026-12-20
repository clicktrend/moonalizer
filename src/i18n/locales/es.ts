import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortEs(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Antes de conjunción';
  if (zone === 'moonset-before-sunset') return 'Luna se oculta antes';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Cumplido (≥8° / ≥5°)' : 'No cumplido';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Fácilmente visible';
      case 'B':
        return 'B · Cielo perfecto';
      case 'C':
        return 'C · Puede requerir óptica';
      case 'D':
        return 'D · Solo con óptica';
      case 'E':
        return 'E · No visible';
      default:
        return 'F · Límite de Danjon';
    }
  }
  switch (zone) {
    case 'A':
      return 'A simple vista';
    case 'B':
      return 'Posible a simple vista';
    case 'C':
    case 'D':
      return 'Ayuda óptica';
    default:
      return 'No visible';
  }
}

export const es: TranslationDict = {
  meta: {
    id: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    shortCode: 'ES',
    dir: 'ltr',
  },
  nav: {
    globe: 'Globo',
    horizon: 'Horizonte',
    openPanel: 'Mostrar ubicación y análisis',
    hidePanel: 'Ocultar panel lateral',
    flightDirectTitle: 'Trayectoria: descenso controlado',
    flightOrbitTitle: 'Trayectoria: órbita sobre el horizonte solar',
    basemapTitle: 'Cambiar estilo de mapa',
    basemapSatellite: 'Satélite',
    basemapDark: 'Oscuro',
    opacityTitle: 'Opacidad de zonas de visibilidad',
    opacityLabel: 'Opacidad de zonas',
    redLightTitle: 'Modo luz roja (visión nocturna)',
    settingsTitle: 'Criterio, tipo de creciente e idioma',
    criterionLabel: 'Criterio de visibilidad',
    crescentTypeLabel: 'Tipo de creciente',
    eveningCrescent: 'Creciente vespertina (Luna nueva)',
    morningCrescent: 'Menguante matutina (Fin de mes)',
    languageLabel: 'Idioma',
  },
  search: {
    placeholder: 'Buscar ubicación …',
    gpsTitle: 'Usar ubicación GPS actual',
    gpsNotSupported: 'Este navegador no admite geolocalización.',
    gpsFailed: 'No se pudo determinar la ubicación.',
    noResults: 'No se encontró ninguna ubicación.',
    searchFailed: 'Error en la búsqueda de ubicación.',
    selectedLocation: 'Ubicación seleccionada',
    defaultLocation: 'Ubicación',
  },
  presets: {
    mecca: 'La Meca',
    cologne: 'Colonia',
    istanbul: 'Estambul',
    capetown: 'Ciudad del Cabo',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Mes islámico',
    hijriYearLabel: 'Año islámico',
    gregorianDateLabel: 'Fecha gregoriana',
    eveningsGroupLabel: 'Tardes de observación',
    eveningLabel: (idx) => `Tarde ${idx + 1}`,
  },
  hijriMonths: [
    'Muharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Yumada al-Ula',
    'Yumada al-Thaniya',
    'Rayab',
    'Shaban',
    'Ramadán',
    'Shawwal',
    'Dhu al-Qada',
    'Dhu al-Hiyya',
  ],
  compass: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
  planets: {
    Venus: 'Venus',
    Mercury: 'Mercurio',
    Jupiter: 'Júpiter',
    Saturn: 'Saturno',
    Mars: 'Marte',
  },
  inspector: {
    sunsetShort: 'PS',
    sunriseShort: 'SS',
    peakLabel: 'Pico',
    moonsetShort: 'PL',
    moonriseShort: 'SL',
    altitudeShort: 'Altura',
    fieldGuideSummary: 'Guía de campo y equipo',
    weatherLoading: 'Cargando datos meteorológicos …',
    weatherErrorPrefix: 'Clima',
    weatherLowCloud: 'Bajas',
    weatherTotalCloud: 'Total',
    weatherVisibility: 'Visib.',
    weatherLive: 'En vivo',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Clima',
    weatherQualityClear: 'Despejado',
    weatherQualityFair: 'Bueno',
    weatherQualityMixed: 'Nublado',
    weatherQualityDense: 'Denso',
    expertTitle: 'Efemérides avanzadas',
    conjGeo: 'Conj. (geo.)',
    conjTopo: 'Conj. (topo.)',
    lagTime: 'Intervalo',
    moonAge: 'Edad lunar',
    elongation: 'Elongación (ARCL)',
    crescentWidth: "Ancho W'",
    illumination: 'Iluminación',
    elevation: 'Elevación',
    expandSheet: 'Expandir detalles',
    collapseSheet: 'Contraer detalles',
  },
  weatherSummary: {
    clear: 'Horizonte oeste muy despejado, excelentes condiciones de observación',
    mostlyClear: 'Mayormente despejado, posibles nubes altas o ligera bruma',
    partlyCloudy: 'Parcialmente nublado — busca claros cerca del horizonte',
    heavyClouds: 'Horizonte muy nublado o brumoso — condiciones difíciles',
    overcast: 'Nubosidad cerrada en el horizonte — avistamiento casi imposible',
    era5Prefix: 'Reanálisis histórico (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Climatología (promedio de ${years} años para esta fecha): ${avgCloudPct} % de nubes`,
  },
  legend: {
    ariaLabel: 'Leyenda de visibilidad',
    nakedEye: 'Vista',
    maybeNakedEye: 'Posible',
    opticalAid: 'Óptica',
    notVisible: 'Invisible',
    moonBeforeSun: 'Antes PS',
    beforeConj: 'Pre-conj.',
    met: 'Cumplido',
    notMet: 'No cumplido',
    bestTime: 'Mejor hora',
    sunset: 'Puesta de sol',
    sunrise: 'Salida de sol',
    computingContours: 'Calculando contornos …',
  },
  globe: {
    webglUnavailableTitle: 'Globo 3D no disponible',
    webglUnavailableHint: 'Cambia a la vista Horizonte arriba para usar todos los cálculos sin WebGL.',
  },
  horizon: {
    noSunsetTitle: 'No hay puesta de sol para esta fecha y latitud',
    noSunsetBody: 'Elige una latitud templada (entre 60° S y 60° N) para usar la vista Horizonte.',
    backToGlobe: 'Volver al Globo 3D',
    gridTitle: 'Mostrar/ocultar cuadrícula de 5°',
    binocularsTitle: 'Mostrar/ocultar círculo de binoculares 10×50',
    criteriaTitle: 'Mostrar/ocultar comparación de criterios en vivo',
    recenterTitle: 'Recentrar en el Sol y la Luna',
    playTitle: 'Reproducir',
    pauseTitle: 'Pausar',
    minus15Title: '15 minutos antes del atardecer',
    sunsetTitle: 'Puesta de sol',
    bestTimeTitle: 'Mejor hora (momento óptimo)',
    sunsetLabel: 'Puesta de sol',
    sunriseLabel: 'Salida de sol',
    minBeforeEvent: (mins, isEvening) => `${mins} min antes de ${isEvening ? 'PS' : 'SS'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} min después de ${isEvening ? 'PS' : 'SS'}`,
    moonLabel: 'Luna',
    sunLabel: 'Sol',
    heightShort: 'Alt',
    binocularsLabel: 'Binoculares 10×50 (5°)',
    offscreenMoonRight: (compass, az) => `Luna ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Luna ${compass} (${az}°)`,
    canvasAria:
      'Horizonte interactivo 360° con Sol, creciente lunar, trayectoria y planetas — arrastra para mirar alrededor, doble clic para recentrar',
    scrubberAria: 'Hora en el horizonte en minutos respecto a la puesta de sol',
    suMarker: 'PS',
  },
  instantHud: {
    preConjHeadline: 'Antes de conjunción · Sin luna nueva',
    preConjShort: 'Pre-conjunción',
    belowHorizonHeadline: 'Luna bajo el horizonte',
    belowHorizonShort: 'Bajo horizonte',
    daylightHeadline: (sunAlt) => `Sol aún arriba (+${sunAlt}°)`,
    daylightShort: 'Cielo diurno',
    danjonHeadline: (arcl) => `Límite de Danjon (ARCL ${arcl}° < 6,4°)`,
    danjonShort: 'Límite Danjon',
    sunsetBrightHeadline: 'Atardecer · Cielo muy brillante',
    twilightHeadline: (sunAlt) => `Crepúsculo · Sol ${sunAlt}°`,
  },
  criteria: {
    names: {
      odeh: 'Odeh (2006)',
      yallop: 'Yallop (1997)',
      saao: 'SAAO (1993)',
      diyanet: 'Diyanet / Estambul',
    },
    shortNames: {
      odeh: 'Odeh',
      yallop: 'Yallop',
      saao: 'SAAO',
      diyanet: 'Diyanet',
    },
    zoneShort: zoneShortEs,
  },
  guide: {
    beforeConjVerdict: 'Aún antes de la luna nueva astronómica — no existe creciente lunar.',
    beforeConjEquip: 'Cambia a la tarde siguiente.',
    beforeConjSteps: [
      'Al atardecer local todavía no ha ocurrido la conjunción.',
      'Selecciona la fecha siguiente arriba para revisar la primera tarde realista.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'La Luna se oculta antes que el Sol — observación imposible.'
        : 'La Luna sale después del Sol — observación imposible.',
    moonBeforeSunEquip: 'Cambia al día siguiente.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Al atardecer la Luna ya está debajo del horizonte.'
        : 'Antes del amanecer la Luna aún no ha salido.',
    handLessThanOneFinger: 'apenas 1 dedo de ancho',
    handOneToTwoFingers: 'unos 1–2 dedos',
    handTwoToThreeFingers: 'unos 2–3 dedos',
    handHalfFist: 'aprox. medio puño',
    handAlmostFist: 'casi un puño',
    handOneFist: 'aprox. 1 puño',
    handOneHalfFists: 'aprox. 1,5 puños',
    handSpan: 'aprox. un palmo',
    handManyFists: (count) => `aprox. ${count} puños`,
    almostVertical: 'casi en vertical sobre el punto del atardecer',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) a la derecha del atardecer`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) a la izquierda del atardecer`,
    handRuleFull: (altRule, sideRule) =>
      `Extiende el brazo hacia el horizonte: ${altRule} sobre el horizonte y ${sideRule}.`,
    planetDirect: 'directamente',
    planetLeftOf: 'a la izquierda de',
    planetRightOf: 'a la derecha de',
    planetSameHeight: 'a la misma altura que',
    planetBelow: 'debajo de',
    planetAbove: 'encima de',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Referencia visual: la creciente está a unos ${sepDeg}° ${vert} / ${horiz} ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Demasiado débil astronómicamente — la creciente se pierde en el crepúsculo.',
    verdictCloudy: (shortZone) =>
      `Astronómicamente ${shortZone}, pero la meteorología indica mucha nubosidad en el horizonte.`,
    verdictHigh: 'Alta probabilidad de avistamiento — buenas condiciones en el horizonte oeste.',
    verdictMedium: 'Probabilidad media — se requiere horizonte despejado y paciencia en el crepúsculo.',
    verdictLow: 'Baja probabilidad — solo viable con aire muy limpio o con binoculares.',
    equipA: 'Basta a simple vista con horizonte despejado (los binoculares ayudan a localizarla antes).',
    equipB: 'Exigente a simple vista — se recomiendan mucho binoculares 8×42 o 10×50.',
    equipCD: 'Práctico solo con binoculares 10×50 o pequeño telescopio en trípode.',
    equipNone: 'Difícil de separar del brillo crepuscular incluso con telescopio.',
    step1: (timeBefore, compass) =>
      `Llega 15 minutos antes del atardecer (${timeBefore}) a un lugar elevado con vista libre hacia ${compass}.`,
    step2:
      'Marca el punto exacto de la puesta de sol con un árbol, edificio o colina para mantener la orientación.',
    step3: (windowStart, altRule) =>
      `Desde las ${windowStart}, explora con calma ${altRule} sobre el horizonte — la fina creciente suele aparecer al oscurecer el cielo.`,
  },
};
