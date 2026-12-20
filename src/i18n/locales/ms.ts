import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortMs(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Sebelum ijtimak';
  if (zone === 'moonset-before-sunset') return 'Bulan terbenam dulu';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Dipenuhi (≥8° / ≥5°)' : 'Tidak dipenuhi';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Mudah dilihat';
      case 'B':
        return 'B · Langit sempurna';
      case 'C':
        return 'C · Mungkin perlu alat';
      case 'D':
        return 'D · Alat optik sahaja';
      case 'E':
        return 'E · Tidak kelihatan';
      default:
        return 'F · Had Danjon';
    }
  }
  switch (zone) {
    case 'A':
      return 'Mata kasar';
    case 'B':
      return 'Mungkin mata kasar';
    case 'C':
    case 'D':
      return 'Bantuan optik';
    default:
      return 'Tidak kelihatan';
  }
}

export const ms: TranslationDict = {
  meta: {
    id: 'ms',
    nativeName: 'Bahasa Melayu',
    englishName: 'Malay',
    shortCode: 'MS',
    dir: 'ltr',
  },
  nav: {
    globe: 'Glob',
    horizon: 'Ufuk',
    openPanel: 'Papar lokasi & analisis',
    hidePanel: 'Sembunyikan panel',
    flightDirectTitle: 'Laluan kamera: Pendaratan terkawal',
    flightOrbitTitle: 'Laluan kamera: Orbit ufuk matahari',
    basemapTitle: 'Tukar gaya peta',
    basemapSatellite: 'Satelit',
    basemapDark: 'Gelap',
    opacityTitle: 'Kelegapan zon keterlihatan',
    opacityLabel: 'Kelegapan zon',
    redLightTitle: 'Mod cahaya merah (penglihatan malam)',
    settingsTitle: 'Kriteria, jenis anak bulan & bahasa',
    criterionLabel: 'Kriteria cerapan hilal',
    crescentTypeLabel: 'Jenis anak bulan',
    eveningCrescent: 'Anak bulan petang (Awal bulan)',
    morningCrescent: 'Anak bulan subuh (Akhir bulan)',
    languageLabel: 'Bahasa',
  },
  search: {
    placeholder: 'Cari lokasi …',
    gpsTitle: 'Guna lokasi GPS semasa',
    gpsNotSupported: 'Geolokasi tidak disokong oleh pelayar ini.',
    gpsFailed: 'Gagal menentukan lokasi semasa.',
    noResults: 'Lokasi tidak ditemui.',
    searchFailed: 'Carian lokasi gagal.',
    selectedLocation: 'Lokasi dipilih',
    defaultLocation: 'Lokasi',
  },
  presets: {
    mecca: 'Makkah',
    cologne: 'Cologne',
    istanbul: 'Istanbul',
    capetown: 'Cape Town',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Bulan Hijrah',
    hijriYearLabel: 'Tahun Hijrah',
    gregorianDateLabel: 'Tarikh Masihi',
    eveningsGroupLabel: 'Petang cerapan',
    eveningLabel: (idx) => `Petang ${idx + 1}`,
  },
  hijriMonths: [
    'Muharam',
    'Safar',
    'Rabiulawal',
    'Rabiulakhir',
    'Jamadilawal',
    'Jamadilakhir',
    'Rejab',
    'Syaaban',
    'Ramadan',
    'Syawal',
    'Zulkaedah',
    'Zulhijjah',
  ],
  compass: ['U', 'UUL', 'TL', 'TTL', 'T', 'TTG', 'TG', 'STG', 'S', 'SBD', 'BD', 'BBD', 'B', 'BBL', 'BL', 'UBL'],
  planets: {
    Venus: 'Zuhrah',
    Mercury: 'Utarid',
    Jupiter: 'Musytari',
    Saturn: 'Zuhal',
    Mars: 'Marikh',
  },
  inspector: {
    sunsetShort: 'Maghrib',
    sunriseShort: 'Syuruk',
    peakLabel: 'Puncak',
    moonsetShort: 'B. Terbenam',
    moonriseShort: 'B. Terbit',
    altitudeShort: 'Altitud',
    fieldGuideSummary: 'Panduan cerapan & peralatan',
    weatherLoading: 'Memuatkan data cuaca …',
    weatherErrorPrefix: 'Cuaca',
    weatherLowCloud: 'Rendah',
    weatherTotalCloud: 'Jumlah',
    weatherVisibility: 'Jarak lihat',
    weatherLive: 'Langsung',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Iklim',
    weatherQualityClear: 'Cerah',
    weatherQualityFair: 'Baik',
    weatherQualityMixed: 'Berawan',
    weatherQualityDense: 'Tebal',
    expertTitle: 'Data efemeris pakar',
    conjGeo: 'Ijtimak (geo.)',
    conjTopo: 'Ijtimak (topo.)',
    lagTime: 'Tempoh mukuth',
    moonAge: 'Umur bulan',
    elongation: 'Elongasi (ARCL)',
    crescentWidth: "Lebar hilal W'",
    illumination: 'Pencahayaan',
    elevation: 'Ketinggian',
    expandSheet: 'Buka butiran',
    collapseSheet: 'Tutup butiran',
  },
  weatherSummary: {
    clear: 'Ufuk barat sangat cerah, keadaan cerapan amat baik',
    mostlyClear: 'Kebanyakannya cerah, awan nipis atau jerebu ringan mungkin ada',
    partlyCloudy: 'Berawan sebahagian — perhatikan celahan awan di ufuk',
    heavyClouds: 'Berawan tebal atau berjerebu di ufuk — keadaan sukar',
    overcast: 'Awan menutupi penuh ufuk — cerapan hampir mustahil',
    era5Prefix: 'Analisis sejarah (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Klimatologi (purata ${years} tahun tarikh ini): purata awan ${avgCloudPct}%`,
  },
  legend: {
    ariaLabel: 'Petunjuk keterlihatan',
    nakedEye: 'Mata',
    maybeNakedEye: 'Mungkin',
    opticalAid: 'Optik',
    notVisible: 'Tak kelihatan',
    moonBeforeSun: 'Sblm terbenam',
    beforeConj: 'Pra-ijtimak',
    met: 'Dipenuhi',
    notMet: 'Tidak',
    bestTime: 'Masa Terbaik',
    sunset: 'Matahari terbenam',
    sunrise: 'Matahari terbit',
    computingContours: 'Mengira kontur …',
  },
  globe: {
    webglUnavailableTitle: 'Glob 3D tidak tersedia',
    webglUnavailableHint: 'Tukar ke paparan Ufuk di atas untuk semua pengiraan tanpa WebGL.',
  },
  horizon: {
    noSunsetTitle: 'Tiada matahari terbenam bagi tarikh & latitud ini',
    noSunsetBody: 'Pilih lokasi antara latitud 60° S hingga 60° U untuk paparan Ufuk.',
    backToGlobe: 'Kembali ke Glob 3D',
    gridTitle: 'Togol grid 5°',
    binocularsTitle: 'Togol bulatan binokular 10×50',
    criteriaTitle: 'Togol perbandingan kriteria langsung',
    recenterTitle: 'Pusatkan semula ke Matahari & Bulan',
    playTitle: 'Main',
    pauseTitle: 'Jeda',
    minus15Title: '15 minit sebelum matahari terbenam',
    sunsetTitle: 'Matahari terbenam',
    bestTimeTitle: 'Masa Terbaik (detik cerapan optimum)',
    sunsetLabel: 'Matahari terbenam',
    sunriseLabel: 'Matahari terbit',
    minBeforeEvent: (mins, isEvening) => `${mins} min sebelum ${isEvening ? 'terbenam' : 'terbit'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} min selepas ${isEvening ? 'terbenam' : 'terbit'}`,
    moonLabel: 'Bulan',
    sunLabel: 'Matahari',
    heightShort: 'Alt',
    binocularsLabel: 'Binokular 10×50 (5°)',
    offscreenMoonRight: (compass, az) => `Bulan ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Bulan ${compass} (${az}°)`,
    canvasAria:
      'Ufuk interaktif 360° dengan Matahari, anak bulan, trajektori dan planet — seret untuk meninjau, klik dua kali untuk memusatkan',
    scrubberAria: 'Masa ufuk dalam minit relatif kepada matahari terbenam',
    suMarker: 'MT',
  },
  instantHud: {
    preConjHeadline: 'Sebelum ijtimak · Belum ada anak bulan',
    preConjShort: 'Pra-ijtimak',
    belowHorizonHeadline: 'Bulan di bawah ufuk',
    belowHorizonShort: 'Di bawah ufuk',
    daylightHeadline: (sunAlt) => `Matahari masih di atas (+${sunAlt}°)`,
    daylightShort: 'Langit siang',
    danjonHeadline: (arcl) => `Had Danjon (ARCL ${arcl}° < 6.4°)`,
    danjonShort: 'Had Danjon',
    sunsetBrightHeadline: 'Matahari terbenam · Langit amat cerah',
    twilightHeadline: (sunAlt) => `Senja · Matahari ${sunAlt}°`,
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
    zoneShort: zoneShortMs,
  },
  guide: {
    beforeConjVerdict: 'Masih sebelum ijtimak astronomi — anak bulan belum wujud.',
    beforeConjEquip: 'Tukar ke petang berikutnya.',
    beforeConjSteps: [
      'Ketika matahari terbenam tempatan, ijtimak belum berlaku.',
      'Pilih tarikh seterusnya di atas untuk menyemak petang cerapan realistik pertama.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'Bulan terbenam sebelum Matahari — cerapan mustahil.'
        : 'Bulan terbit selepas Matahari — cerapan mustahil.',
    moonBeforeSunEquip: 'Tukar ke hari berikutnya.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Ketika matahari terbenam, Bulan sudah berada di bawah ufuk.'
        : 'Sebelum matahari terbit, Bulan belum muncul.',
    handLessThanOneFinger: 'kira-kira 1 lebar jari',
    handOneToTwoFingers: 'kira-kira 1–2 lebar jari',
    handTwoToThreeFingers: 'kira-kira 2–3 lebar jari',
    handHalfFist: 'kira-kira separuh genggaman',
    handAlmostFist: 'hampir 1 genggaman',
    handOneFist: 'kira-kira 1 genggaman',
    handOneHalfFists: 'kira-kira 1.5 genggaman',
    handSpan: 'kira-kira 1 jengkal',
    handManyFists: (count) => `kira-kira ${count} genggaman`,
    almostVertical: 'hampir tegak di atas titik matahari terbenam',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) di kanan matahari terbenam`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) di kiri matahari terbenam`,
    handRuleFull: (altRule, sideRule) =>
      `Luruskan lengan ke ufuk: ${altRule} di atas ufuk dan ${sideRule}.`,
    planetDirect: 'tepat',
    planetLeftOf: 'di kiri',
    planetRightOf: 'di kanan',
    planetSameHeight: 'sama tinggi dengan',
    planetBelow: 'di bawah',
    planetAbove: 'di atas',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Panduan visual: Anak bulan berada kira-kira ${sepDeg}° ${vert} / ${horiz} ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Terlalu malap secara astronomi — anak bulan hilang dalam cahaya senja.',
    verdictCloudy: (shortZone) =>
      `Secara astronomi ${shortZone}, tetapi data cuaca menunjukkan awan tebal di ufuk.`,
    verdictHigh: 'Peluang cerapan tinggi — keadaan baik di ufuk barat.',
    verdictMedium: 'Peluang sederhana — perlukan ufuk lapang dan kesabaran semasa senja.',
    verdictLow: 'Peluang rendah — hanya realistik dalam udara amat jernih atau dengan binokular.',
    equipA: 'Mata kasar memadai dengan ufuk lapang (binokular membantu mengesan lebih awal).',
    equipB: 'Mencabar dengan mata kasar — binokular 8×42 atau 10×50 amat digalakkan.',
    equipCD: 'Hanya sesuai dengan binokular 10×50 atau teleskop kecil bertripod.',
    equipNone: 'Sukar dipisahkan daripada cahaya senja walaupun dengan teleskop.',
    step1: (timeBefore, compass) =>
      `Tiba 15 minit sebelum terbenam (${timeBefore}) di tempat tinggi dengan pandangan bebas ke arah ${compass}.`,
    step2:
      'Tandakan titik matahari terbenam berpandukan pokok, bangunan atau bukit supaya arah kekal tepat selepas terbenam.',
    step3: (windowStart, altRule) =>
      `Bermula ${windowStart}, imbas perlahan ${altRule} di atas ufuk — anak bulan halus kerap hanya muncul apabila langit semakin gelap.`,
  },
};
