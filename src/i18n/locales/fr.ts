import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortFr(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Avant conjonction';
  if (zone === 'moonset-before-sunset') return 'Lune couchée avant Soleil';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Validé (≥8° / ≥5°)' : 'Non validé';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Facilement visible';
      case 'B':
        return 'B · Ciel parfait';
      case 'C':
        return 'C · Jumelles possibles';
      case 'D':
        return 'D · Optique seule';
      case 'E':
        return 'E · Non visible';
      default:
        return 'F · Limite de Danjon';
    }
  }
  switch (zone) {
    case 'A':
      return 'Œil nu';
    case 'B':
      return 'Peut-être œil nu';
    case 'C':
    case 'D':
      return 'Aide optique';
    default:
      return 'Non visible';
  }
}

export const fr: TranslationDict = {
  meta: {
    id: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    shortCode: 'FR',
    dir: 'ltr',
  },
  nav: {
    globe: 'Globe',
    horizon: 'Horizon',
    openPanel: 'Afficher le lieu et l’analyse',
    hidePanel: 'Masquer le panneau',
    flightDirectTitle: 'Trajectoire : atterrissage contrôlé',
    flightOrbitTitle: 'Trajectoire : orbite sur l’horizon solaire',
    basemapTitle: 'Changer le fond de carte',
    basemapSatellite: 'Satellite',
    basemapDark: 'Sombre',
    opacityTitle: 'Opacité des zones de visibilité',
    opacityLabel: 'Opacité des zones',
    redLightTitle: 'Mode lumière rouge (vision nocturne)',
    settingsTitle: 'Critère, type de croissant et langue',
    criterionLabel: 'Critère de visibilité',
    crescentTypeLabel: 'Type de croissant',
    eveningCrescent: 'Croissant du soir (Nouvelle lune)',
    morningCrescent: 'Croissant du matin (Fin de mois)',
    languageLabel: 'Langue',
  },
  search: {
    placeholder: 'Rechercher un lieu …',
    gpsTitle: 'Utiliser la position GPS actuelle',
    gpsNotSupported: 'La géolocalisation n’est pas prise en charge par ce navigateur.',
    gpsFailed: 'Impossible de déterminer votre position.',
    noResults: 'Aucun lieu trouvé.',
    searchFailed: 'Échec de la recherche de lieu.',
    selectedLocation: 'Lieu sélectionné',
    defaultLocation: 'Lieu',
  },
  presets: {
    mecca: 'La Mecque',
    cologne: 'Cologne',
    istanbul: 'Istanbul',
    capetown: 'Le Cap',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Mois hégirien',
    hijriYearLabel: 'Année hégirienne',
    gregorianDateLabel: 'Date grégorienne',
    eveningsGroupLabel: 'Soirées d’observation',
    eveningLabel: (idx) => `Soir ${idx + 1}`,
  },
  hijriMonths: [
    'Mouharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Joumada al-Oula',
    'Joumada al-Thania',
    'Rajab',
    'Chaabane',
    'Ramadan',
    'Chawwal',
    'Dhou al-Qi’da',
    'Dhou al-Hijja',
  ],
  compass: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
  planets: {
    Venus: 'Vénus',
    Mercury: 'Mercure',
    Jupiter: 'Jupiter',
    Saturn: 'Saturne',
    Mars: 'Mars',
  },
  inspector: {
    sunsetShort: 'CS',
    sunriseShort: 'LS',
    peakLabel: 'Pic',
    moonsetShort: 'CL',
    moonriseShort: 'LL',
    altitudeShort: 'Hauteur',
    fieldGuideSummary: 'Guide terrain et équipement',
    weatherLoading: 'Chargement météo …',
    weatherErrorPrefix: 'Météo',
    weatherLowCloud: 'Basse',
    weatherTotalCloud: 'Totale',
    weatherVisibility: 'Visib.',
    weatherLive: 'Direct',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Climat',
    weatherQualityClear: 'Clair',
    weatherQualityFair: 'Bon',
    weatherQualityMixed: 'Nuageux',
    weatherQualityDense: 'Dense',
    expertTitle: 'Éphémérides expertes',
    conjGeo: 'Conj. (géo.)',
    conjTopo: 'Conj. (topo.)',
    lagTime: 'Décalage',
    moonAge: 'Âge lunaire',
    elongation: 'Élongation (ARCL)',
    crescentWidth: "Largeur W'",
    illumination: 'Illumination',
    elevation: 'Altitude',
    expandSheet: 'Déplier les détails',
    collapseSheet: 'Replier les détails',
  },
  weatherSummary: {
    clear: 'Horizon ouest très dégagé, excellentes conditions d’observation',
    mostlyClear: 'Majoritairement dégagé, voile nuageux ou brume légère possible',
    partlyCloudy: 'Partiellement nuageux — guettez les éclaircies près de l’horizon',
    heavyClouds: 'Horizon très nuageux ou brumeux — conditions difficiles',
    overcast: 'Couverture nuageuse compacte à l’horizon — observation presque impossible',
    era5Prefix: 'Réanalyse historique (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Climatologie (moyenne sur ${years} ans à cette date) : ${avgCloudPct} % de nuages`,
  },
  legend: {
    ariaLabel: 'Légende de visibilité',
    nakedEye: 'Œil nu',
    maybeNakedEye: 'Peut-être',
    opticalAid: 'Jumelles',
    notVisible: 'Invisible',
    moonBeforeSun: 'Avant CS',
    beforeConj: 'Pré-conj.',
    met: 'Validé',
    notMet: 'Non validé',
    bestTime: 'Meilleur moment',
    sunset: 'Coucher du soleil',
    sunrise: 'Lever du soleil',
    computingContours: 'Calcul des contours …',
  },
  globe: {
    webglUnavailableTitle: 'Globe 3D indisponible',
    webglUnavailableHint: 'Passez en vue Horizon ci-dessus pour utiliser tous les calculs sans WebGL.',
  },
  horizon: {
    noSunsetTitle: 'Aucun coucher de soleil pour cette date et cette latitude',
    noSunsetBody: 'Choisissez une latitude tempérée (entre 60° S et 60° N) pour la vue Horizon.',
    backToGlobe: 'Retour au Globe 3D',
    gridTitle: 'Afficher/masquer la grille 5°',
    binocularsTitle: 'Afficher/masquer le champ jumelles 10×50',
    criteriaTitle: 'Afficher/masquer la comparaison des critères en direct',
    recenterTitle: 'Recentrer sur le Soleil et la Lune',
    playTitle: 'Lecture',
    pauseTitle: 'Pause',
    minus15Title: '15 minutes avant le coucher du soleil',
    sunsetTitle: 'Coucher du soleil',
    bestTimeTitle: 'Meilleur moment d’observation',
    sunsetLabel: 'Coucher du soleil',
    sunriseLabel: 'Lever du soleil',
    minBeforeEvent: (mins, isEvening) => `${mins} min avant ${isEvening ? 'CS' : 'LS'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} min après ${isEvening ? 'CS' : 'LS'}`,
    moonLabel: 'Lune',
    sunLabel: 'Soleil',
    heightShort: 'H',
    binocularsLabel: 'Jumelles 10×50 (5°)',
    offscreenMoonRight: (compass, az) => `Lune ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Lune ${compass} (${az}°)`,
    canvasAria:
      'Horizon interactif 360° avec Soleil, croissant lunaire, trajectoire et planètes — glissez pour regarder autour, double-cliquez pour recentrer',
    scrubberAria: 'Heure à l’horizon en minutes par rapport au coucher du soleil',
    suMarker: 'CS',
  },
  instantHud: {
    preConjHeadline: 'Avant conjonction · Pas de nouvelle lune',
    preConjShort: 'Avant conj.',
    belowHorizonHeadline: 'Lune sous l’horizon',
    belowHorizonShort: 'Sous l’horizon',
    daylightHeadline: (sunAlt) => `Soleil encore haut (+${sunAlt}°)`,
    daylightShort: 'Ciel diurne',
    danjonHeadline: (arcl) => `Limite de Danjon (ARCL ${arcl}° < 6,4°)`,
    danjonShort: 'Limite Danjon',
    sunsetBrightHeadline: 'Coucher · Ciel très lumineux',
    twilightHeadline: (sunAlt) => `Crépuscule · Soleil ${sunAlt}°`,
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
    zoneShort: zoneShortFr,
  },
  guide: {
    beforeConjVerdict: 'Avant la nouvelle lune astronomique — aucun croissant présent.',
    beforeConjEquip: 'Passer au soir suivant.',
    beforeConjSteps: [
      'Au coucher du soleil local, la conjonction n’a pas encore eu lieu.',
      'Sélectionnez la date suivante ci-dessus pour vérifier le premier soir réaliste.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'La Lune se couche avant le Soleil — observation impossible.'
        : 'La Lune se lève après le Soleil — observation impossible.',
    moonBeforeSunEquip: 'Passer au jour suivant.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Au coucher du soleil, la Lune est déjà sous l’horizon.'
        : 'Avant le lever du soleil, la Lune n’est pas encore levée.',
    handLessThanOneFinger: 'environ 1 largeur de doigt',
    handOneToTwoFingers: 'environ 1 à 2 doigts',
    handTwoToThreeFingers: 'environ 2 à 3 doigts',
    handHalfFist: 'environ un demi-poing',
    handAlmostFist: 'près d’un poing',
    handOneFist: 'environ 1 poing',
    handOneHalfFists: 'environ 1,5 poing',
    handSpan: 'environ un empan',
    handManyFists: (count) => `environ ${count} poings`,
    almostVertical: 'presque à la verticale du point de coucher du soleil',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) à droite du coucher`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) à gauche du coucher`,
    handRuleFull: (altRule, sideRule) =>
      `Tendez le bras vers l’horizon : ${altRule} au-dessus de l’horizon et ${sideRule}.`,
    planetDirect: 'directement',
    planetLeftOf: 'à gauche de',
    planetRightOf: 'à droite de',
    planetSameHeight: 'à la même hauteur que',
    planetBelow: 'sous',
    planetAbove: 'au-dessus de',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Repère visuel : le croissant se trouve à environ ${sepDeg}° ${vert} / ${horiz} ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Trop faible astronomiquement — le croissant se perd dans le crépuscule.',
    verdictCloudy: (shortZone) =>
      `Astronomiquement ${shortZone}, mais la météo indique un horizon très nuageux.`,
    verdictHigh: 'Forte chance d’observation — bonnes conditions à l’horizon ouest.',
    verdictMedium: 'Chance modérée — horizon dégagé et patience au crépuscule nécessaires.',
    verdictLow: 'Faible chance — réaliste uniquement par air très pur ou aux jumelles.',
    equipA: 'L’œil nu suffit avec un horizon dégagé (des jumelles aident à le repérer plus tôt).',
    equipB: 'Difficile à l’œil nu — jumelles 8×42 ou 10×50 fortement recommandées.',
    equipCD: 'Utile uniquement aux jumelles 10×50 ou petit télescope sur trépied.',
    equipNone: 'Difficile à distinguer du crépuscule lumineux même au télescope.',
    step1: (timeBefore, compass) =>
      `Installez-vous 15 minutes avant le coucher (${timeBefore}) en hauteur avec vue dégagée vers ${compass}.`,
    step2:
      'Repérez le point exact du coucher du soleil avec un arbre, bâtiment ou relief pour garder votre cap.',
    step3: (windowStart, altRule) =>
      `Dès ${windowStart}, balayez calmement ${altRule} au-dessus de l’horizon — le fin croissant apparaît souvent quand le ciel s’assombrit.`,
  },
};
