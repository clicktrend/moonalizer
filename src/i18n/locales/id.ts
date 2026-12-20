import { CriterionId, VisibilityZone } from '../../core/types';
import { TranslationDict } from '../types';

function zoneShortId(criterion: CriterionId, zone: VisibilityZone): string {
  if (zone === 'before-conjunction') return 'Sebelum ijtimak';
  if (zone === 'moonset-before-sunset') return 'Bulan terbenam dulu';
  if (criterion === 'diyanet') {
    return zone === 'A' ? 'Terpenuhi (≥8° / ≥5°)' : 'Belum terpenuhi';
  }
  if (criterion === 'yallop') {
    switch (zone) {
      case 'A':
        return 'A · Mudah terlihat';
      case 'B':
        return 'B · Langit sangat cerah';
      case 'C':
        return 'C · Mungkin perlu alat';
      case 'D':
        return 'D · Hanya alat optik';
      case 'E':
        return 'E · Tidak terlihat';
      default:
        return 'F · Batas Danjon';
    }
  }
  switch (zone) {
    case 'A':
      return 'Mata telanjang';
    case 'B':
      return 'Mungkin mata telanjang';
    case 'C':
    case 'D':
      return 'Alat optik';
    default:
      return 'Tidak terlihat';
  }
}

export const id: TranslationDict = {
  meta: {
    id: 'id',
    nativeName: 'Bahasa Indonesia',
    englishName: 'Indonesian',
    shortCode: 'ID',
    dir: 'ltr',
  },
  nav: {
    globe: 'Bola Dunia',
    horizon: 'Ufuk',
    openPanel: 'Tampilkan lokasi & analisis',
    hidePanel: 'Sembunyikan panel',
    flightDirectTitle: 'Jalur kamera: Pendaratan terkendali',
    flightOrbitTitle: 'Jalur kamera: Orbit ufuk matahari',
    basemapTitle: 'Ganti gaya peta',
    basemapSatellite: 'Satelit',
    basemapDark: 'Gelap',
    opacityTitle: 'Opasitas zona visibilitas',
    opacityLabel: 'Opasitas zona',
    redLightTitle: 'Mode cahaya merah (penglihatan malam)',
    settingsTitle: 'Kriteria, jenis hilal & bahasa',
    criterionLabel: 'Kriteria rukyatul hilal',
    crescentTypeLabel: 'Jenis hilal',
    eveningCrescent: 'Hilal sore (Awal bulan)',
    morningCrescent: 'Hilal fajar (Akhir bulan)',
    languageLabel: 'Bahasa',
  },
  search: {
    placeholder: 'Cari kota atau lokasi …',
    gpsTitle: 'Gunakan lokasi GPS saat ini',
    gpsNotSupported: 'Geolokasi tidak didukung oleh peramban ini.',
    gpsFailed: 'Gagal menentukan lokasi saat ini.',
    noResults: 'Lokasi tidak ditemukan.',
    searchFailed: 'Pencarian lokasi gagal.',
    selectedLocation: 'Lokasi terpilih',
    defaultLocation: 'Lokasi',
  },
  presets: {
    mecca: 'Mekkah',
    cologne: 'Köln',
    istanbul: 'Istanbul',
    capetown: 'Cape Town',
    lima: 'Lima',
  },
  date: {
    hijriMonthLabel: 'Bulan Hijriah',
    hijriYearLabel: 'Tahun Hijriah',
    gregorianDateLabel: 'Tanggal Masehi',
    eveningsGroupLabel: 'Malam pengamatan',
    eveningLabel: (idx) => `Malam ${idx + 1}`,
  },
  hijriMonths: [
    'Muharram',
    'Safar',
    'Rabiulawal',
    'Rabiulakhir',
    'Jumadilawal',
    'Jumadilakhir',
    'Rajab',
    'Syakban',
    'Ramadan',
    'Syawal',
    'Zulkaidah',
    'Zulhijah',
  ],
  compass: ['U', 'UUL', 'TL', 'TTL', 'T', 'TTG', 'TG', 'STG', 'S', 'SBD', 'BD', 'BBD', 'B', 'BBL', 'BL', 'UBL'],
  planets: {
    Venus: 'Venus',
    Mercury: 'Merkurius',
    Jupiter: 'Jupiter',
    Saturn: 'Saturnus',
    Mars: 'Mars',
  },
  inspector: {
    sunsetShort: 'Magrib',
    sunriseShort: 'Terbit',
    peakLabel: 'Puncak',
    moonsetShort: 'B. Terbenam',
    moonriseShort: 'B. Terbit',
    altitudeShort: 'Tinggi',
    fieldGuideSummary: 'Panduan lapangan & peralatan',
    weatherLoading: 'Memuat data cuaca …',
    weatherErrorPrefix: 'Cuaca',
    weatherLowCloud: 'Rendah',
    weatherTotalCloud: 'Total',
    weatherVisibility: 'Jarak pandang',
    weatherLive: 'Langsung',
    weatherEra5: 'ERA5',
    weatherClimatology: 'Iklim',
    weatherQualityClear: 'Cerah',
    weatherQualityFair: 'Baik',
    weatherQualityMixed: 'Berawan',
    weatherQualityDense: 'Tebal',
    expertTitle: 'Data efemeris ahli',
    conjGeo: 'Ijtimak (geo.)',
    conjTopo: 'Ijtimak (topo.)',
    lagTime: 'Lama bulan',
    moonAge: 'Umur hilal',
    elongation: 'Elongasi (ARCL)',
    crescentWidth: "Lebar hilal W'",
    illumination: 'Iluminasi',
    elevation: 'Elevasi',
    expandSheet: 'Buka detail',
    collapseSheet: 'Tutup detail',
  },
  weatherSummary: {
    clear: 'Ufuk barat sangat cerah, kondisi pengamatan sangat baik',
    mostlyClear: 'Sebagian besar cerah, awan tipis atau kabut ringan mungkin ada',
    partlyCloudy: 'Berawan sebagian — nantikan celah awan di dekat ufuk',
    heavyClouds: 'Berawan tebal atau berkabut di ufuk — kondisi sulit',
    overcast: 'Tertutup awan penuh di ufuk — rukyat hampir mustahil',
    era5Prefix: 'Reanalisis historis (ERA5)',
    climatology: (years, avgCloudPct) =>
      `Klimatologi (rata-rata ${years} tahun tanggal ini): tutupan awan ${avgCloudPct}%`,
  },
  legend: {
    ariaLabel: 'Legenda visibilitas',
    nakedEye: 'Mata',
    maybeNakedEye: 'Mungkin',
    opticalAid: 'Optik',
    notVisible: 'Tak terlihat',
    moonBeforeSun: 'Sblm terbenam',
    beforeConj: 'Pra-ijtimak',
    met: 'Terpenuhi',
    notMet: 'Belum',
    bestTime: 'Waktu Terbaik',
    sunset: 'Matahari terbenam',
    sunrise: 'Matahari terbit',
    computingContours: 'Menghitung kontur …',
  },
  globe: {
    webglUnavailableTitle: 'Bola Dunia 3D tidak tersedia',
    webglUnavailableHint: 'Beralih ke tampilan Ufuk di atas untuk menggunakan semua perhitungan tanpa WebGL.',
  },
  horizon: {
    noSunsetTitle: 'Tidak ada matahari terbenam pada tanggal & lintang ini',
    noSunsetBody: 'Pilih lokasi lintang menengah (60° LS hingga 60° LU) untuk tampilan Ufuk.',
    backToGlobe: 'Kembali ke Bola Dunia 3D',
    gridTitle: 'Tampilkan/sembunyikan kisi 5°',
    binocularsTitle: 'Tampilkan/sembunyikan lingkaran binokuler 10×50',
    criteriaTitle: 'Tampilkan/sembunyikan perbandingan kriteria langsung',
    recenterTitle: 'Pusatkan kembali ke Matahari & Bulan',
    playTitle: 'Putar',
    pauseTitle: 'Jeda',
    minus15Title: '15 menit sebelum matahari terbenam',
    sunsetTitle: 'Matahari terbenam',
    bestTimeTitle: 'Waktu Terbaik (momen rukyat optimal)',
    sunsetLabel: 'Matahari terbenam',
    sunriseLabel: 'Matahari terbit',
    minBeforeEvent: (mins, isEvening) => `${mins} mnt sebelum ${isEvening ? 'terbenam' : 'terbit'}`,
    minAfterEvent: (mins, isEvening) => `+${mins} mnt setelah ${isEvening ? 'terbenam' : 'terbit'}`,
    moonLabel: 'Bulan',
    sunLabel: 'Matahari',
    heightShort: 'T',
    binocularsLabel: 'Binokuler 10×50 (5°)',
    offscreenMoonRight: (compass, az) => `Bulan ${compass} (${az}°) →`,
    offscreenMoonLeft: (compass, az) => `← Bulan ${compass} (${az}°)`,
    canvasAria:
      'Ufuk interaktif 360° dengan Matahari, hilal, lintasan, dan planet — seret untuk melihat sekitar, klik ganda untuk memusatkan',
    scrubberAria: 'Waktu ufuk dalam menit relatif terhadap matahari terbenam',
    suMarker: 'MT',
  },
  instantHud: {
    preConjHeadline: 'Sebelum ijtimak · Belum ada bulan baru',
    preConjShort: 'Pra-ijtimak',
    belowHorizonHeadline: 'Bulan di bawah ufuk',
    belowHorizonShort: 'Di bawah ufuk',
    daylightHeadline: (sunAlt) => `Matahari masih di atas (+${sunAlt}°)`,
    daylightShort: 'Langit siang',
    danjonHeadline: (arcl) => `Batas Danjon (ARCL ${arcl}° < 6,4°)`,
    danjonShort: 'Batas Danjon',
    sunsetBrightHeadline: 'Matahari terbenam · Langit sangat terang',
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
    zoneShort: zoneShortId,
  },
  guide: {
    beforeConjVerdict: 'Masih sebelum ijtimak astronomis — hilal belum terbentuk.',
    beforeConjEquip: 'Pindah ke malam berikutnya.',
    beforeConjSteps: [
      'Saat matahari terbenam setempat, ijtimak belum terjadi.',
      'Pilih tanggal berikutnya di atas untuk memeriksa malam rukyat pertama yang realistis.',
    ],
    moonBeforeSunVerdict: (isEvening) =>
      isEvening
        ? 'Bulan terbenam sebelum Matahari — pengamatan tidak mungkin.'
        : 'Bulan terbit setelah Matahari — pengamatan tidak mungkin.',
    moonBeforeSunEquip: 'Pindah ke hari berikutnya.',
    moonBeforeSunStep: (isEvening) =>
      isEvening
        ? 'Saat matahari terbenam, Bulan sudah berada di bawah ufuk.'
        : 'Sebelum matahari terbit, Bulan belum muncul.',
    handLessThanOneFinger: 'sekitar 1 lebar jari',
    handOneToTwoFingers: 'sekitar 1–2 lebar jari',
    handTwoToThreeFingers: 'sekitar 2–3 lebar jari',
    handHalfFist: 'sekitar setengah kepalan tangan',
    handAlmostFist: 'hampir 1 kepalan tangan',
    handOneFist: 'sekitar 1 kepalan tangan',
    handOneHalfFists: 'sekitar 1,5 kepalan tangan',
    handSpan: 'sekitar 1 jengkal tangan',
    handManyFists: (count) => `sekitar ${count} kepalan tangan`,
    almostVertical: 'hampir tegak lurus di atas titik terbenam matahari',
    rightOfSunset: (handRule, deg) => `${handRule} (${deg}°) di kanan titik terbenam`,
    leftOfSunset: (handRule, deg) => `${handRule} (${deg}°) di kiri titik terbenam`,
    handRuleFull: (altRule, sideRule) =>
      `Rentangkan lengan ke arah ufuk: ${altRule} di atas ufuk dan ${sideRule}.`,
    planetDirect: 'tepat',
    planetLeftOf: 'di kiri',
    planetRightOf: 'di kanan',
    planetSameHeight: 'sejajar tinggi dengan',
    planetBelow: 'di bawah',
    planetAbove: 'di atas',
    planetAnchor: (sepDeg, vert, horiz, planetName, mag) =>
      `Patokan visual: Hilal berada sekitar ${sepDeg}° ${vert} / ${horiz} ${planetName} (mag ${mag}).`,
    verdictAstroWeak: 'Terlalu redup secara astronomis — hilal tenggelam dalam cahaya senja.',
    verdictCloudy: (shortZone) =>
      `Secara astronomis ${shortZone}, namun data cuaca menunjukkan awan tebal di ufuk.`,
    verdictHigh: 'Peluang rukyat tinggi — kondisi baik di ufuk barat.',
    verdictMedium: 'Peluang sedang — perlu ufuk terbuka dan kesabaran saat senja.',
    verdictLow: 'Peluang rendah — hanya realistis di udara sangat jernih atau dengan binokuler.',
    equipA: 'Mata telanjang sudah cukup dengan ufuk cerah (binokuler membantu menemukan lebih cepat).',
    equipB: 'Menantang bagi mata telanjang — binokuler 8×42 atau 10×50 sangat disarankan.',
    equipCD: 'Hanya efektif dengan binokuler 10×50 atau teleskop kecil bertripod.',
    equipNone: 'Sulit dipisahkan dari cahaya senja bahkan dengan teleskop.',
    step1: (timeBefore, compass) =>
      `Datang 15 menit sebelum terbenam (${timeBefore}) di tempat tinggi dengan pandangan bebas ke arah ${compass}.`,
    step2:
      'Tandai titik terbenam matahari memakai pohon, bangunan, atau bukit agar arah tidak bergeser setelah terbenam.',
    step3: (windowStart, altRule) =>
      `Mulai ${windowStart}, pindai perlahan ${altRule} di atas ufuk — hilal tipis sering baru tampak saat langit menggelap.`,
  },
};
