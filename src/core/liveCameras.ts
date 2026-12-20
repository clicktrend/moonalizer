import { ObserverLocation } from './types';
import { LocaleId } from '../i18n/types';

export type LiveFeedKind = 'youtube-live' | 'image-refresh' | 'windy-webcam';
export type LiveStationRegion = 'mena' | 'europe' | 'africa' | 'asia-pacific' | 'americas';
export type LiveStationCategory = 'all' | 'tv' | 'observatory' | 'windy';

export interface LiveCameraStation {
  id: string;
  lat: number;
  lon: number;
  elevationMeters: number;
  countryCode: string;
  region: LiveStationRegion;
  feedKind: LiveFeedKind;
  isAllSky?: boolean;
  /** Distance in km from the currently inspected location (populated for nearby Windy cams) */
  distanceKm?: number;
  /** Verified active YouTube live video ID for /embed/<id> */
  youtubeVideoId?: string;
  /** Stable YouTube channel ID (used as external fallback link) */
  youtubeChannelId?: string;
  /** Verified direct HTTPS live JPEG/GIF snapshot URL */
  imageUrl?: string;
  /** Official embeddable iframe player URL (e.g. Windy live or day timelapse player) */
  embedPlayerUrl?: string;
  /** Whether embedPlayerUrl is a live stream rather than a day timelapse */
  hasLivePlayer?: boolean;
  /** Last frame update timestamp ISO from API */
  lastUpdatedIso?: string;
  refreshIntervalSec?: number;
  /** Fixed camera viewing azimuth in degrees (0=N, 90=E, 180=S, 270=W) when known */
  facingAzimuthDeg?: number;
  provider: string;
  sourceUrl: string;
  names: Partial<Record<LocaleId, string>> & { en: string; de: string };
  subtitles: Partial<Record<LocaleId, string>> & { en: string; de: string };
}

/**
 * 15 HTTP-verified free 24/7 Live TV & Astronomical Observatory Camera stations
 * ordered roughly East -> West along the daily sunset crescent wave.
 */
export const LIVE_CAMERA_STATIONS: readonly LiveCameraStation[] = [
  {
    id: 'siding-spring',
    lat: -31.277,
    lon: 149.0661,
    elevationMeters: 1165,
    countryCode: 'AU',
    region: 'asia-pacific',
    feedKind: 'image-refresh',
    imageUrl: 'https://go.itelescope.net/Images/obs/obs_sso_2.jpg',
    refreshIntervalSec: 120,
    facingAzimuthDeg: 270,
    provider: 'Siding Spring / iTelescope',
    sourceUrl: 'https://www.mso.anu.edu.au/sso/',
    names: {
      de: 'Siding Spring · Australien',
      en: 'Siding Spring · Australia',
      ar: 'مرصد سايدينغ سبرينغ · أستراليا',
      tr: 'Siding Spring · Avustralya',
      id: 'Siding Spring · Australia',
      ms: 'Siding Spring · Australia',
      ur: 'سائیڈنگ اسپرنگ · آسٹریلیا',
      fa: 'رصدخانه سایدینگ اسپرینگ',
      fr: 'Siding Spring · Australie',
      bn: 'সাইডিং স্প্রিং · অস্ট্রেলিয়া',
      bs: 'Siding Spring · Australija',
      es: 'Siding Spring · Australia',
    },
    subtitles: {
      de: 'NSW · 1.165 m · Ost-Start der Dämmerung',
      en: 'NSW · 1,165 m · Eastern twilight start',
      ar: 'أستراليا · 1165 م · بداية موجة الغروب',
      tr: 'Avustralya · 1.165 m · Gözlemevi',
      id: 'Australia · 1.165 m · Observatorium',
      ms: 'Australia · 1,165 m · Balai Cerap',
      ur: 'آسٹریلیا · 1165 میٹر · رصدگاہ',
      fa: 'استرالیا · ۱۱۶۵ متر · رصدخانه',
      fr: 'Australie · 1 165 m · Observatoire',
      bn: 'অস্ট্রেলিয়া · ১,১৬৫ মি · মানমন্দির',
      bs: 'Australija · 1.165 m · Opservatorij',
      es: 'Australia · 1.165 m · Observatorio',
    },
  },
  {
    id: 'makkah-tv',
    lat: 21.4225,
    lon: 39.8262,
    elevationMeters: 290,
    countryCode: 'SA',
    region: 'mena',
    feedKind: 'youtube-live',
    youtubeVideoId: 'IsJTAdC3-Jw',
    youtubeChannelId: 'UCos52azQNBgW63_9uDJoPDA',
    provider: 'Saudi Qur’an TV',
    sourceUrl: 'https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA/live',
    names: {
      de: 'Mekka Live',
      en: 'Mecca Live',
      ar: 'بث مكة المكرمة',
      tr: 'Mekke Canlı',
      id: 'Mekkah Live',
      ms: 'Makkah Langsung',
      ur: 'مکہ مکرمہ لائیو',
      fa: 'پخش زنده مکه',
      fr: 'La Mecque Live',
      bn: 'মক্কা লাইভ',
      bs: 'Meka Uživo',
      es: 'La Meca Live',
    },
    subtitles: {
      de: 'Masjid al-Haram · 24/7 Live TV',
      en: 'Masjid al-Haram · 24/7 Live TV',
      ar: 'المسجد الحرام · بث مباشر 24/7',
      tr: 'Mescid-i Haram · 7/24 Canlı TV',
      id: 'Masjidil Haram · TV Langsung 24/7',
      ms: 'Masjidil Haram · TV Langsung 24/7',
      ur: 'مسجد الحرام · 24/7 لائیو ٹی وی',
      fa: 'مسجدالحرام · پخش زنده ۲۴ ساعته',
      fr: 'Masjid al-Haram · TV Direct 24/7',
      bn: 'মসজিদুল হারাম · ২৪/৭ লাইভ টিভি',
      bs: 'Mesdžidul-Haram · 24/7 Uživo',
      es: 'Masjid al-Haram · TV en vivo 24/7',
    },
  },
  {
    id: 'madinah-tv',
    lat: 24.4672,
    lon: 39.6111,
    elevationMeters: 608,
    countryCode: 'SA',
    region: 'mena',
    feedKind: 'youtube-live',
    youtubeVideoId: 'lsOqkXH9reI',
    youtubeChannelId: 'UCROKYPep-UuODNwyipe6JMw',
    provider: 'Saudi Sunnah TV',
    sourceUrl: 'https://www.youtube.com/channel/UCROKYPep-UuODNwyipe6JMw/live',
    names: {
      de: 'Medina Live',
      en: 'Madinah Live',
      ar: 'بث المدينة المنورة',
      tr: 'Medine Canlı',
      id: 'Madinah Live',
      ms: 'Madinah Langsung',
      ur: 'مدینہ منورہ لائیو',
      fa: 'پخش زنده مدینه',
      fr: 'Médine Live',
      bn: 'মদিনা লাইভ',
      bs: 'Medina Uživo',
      es: 'Medina Live',
    },
    subtitles: {
      de: 'Masjid an-Nabawi · 24/7 Live TV',
      en: 'Masjid an-Nabawi · 24/7 Live TV',
      ar: 'المسجد النبوي · بث مباشر 24/7',
      tr: 'Mescid-i Nebevî · 7/24 Canlı TV',
      id: 'Masjid Nabawi · TV Langsung 24/7',
      ms: 'Masjid Nabawi · TV Langsung 24/7',
      ur: 'مسجد نبوی · 24/7 لائیو ٹی وی',
      fa: 'مسجدالنبی · پخش زنده ۲۴ ساعته',
      fr: 'Masjid an-Nabawi · TV Direct 24/7',
      bn: 'মসজিদে নববী · ২৪/৭ লাইভ টিভি',
      bs: 'Poslanikova džamija · 24/7 Uživo',
      es: 'Masjid an-Nabawi · TV en vivo 24/7',
    },
  },
  {
    id: 'skinakas-crete',
    lat: 35.212,
    lon: 24.898,
    elevationMeters: 1750,
    countryCode: 'GR',
    region: 'europe',
    feedKind: 'image-refresh',
    imageUrl: 'https://www.ia.forth.gr/sites/default/files/pictures/cloudcam/cloudcam2.jpg',
    refreshIntervalSec: 120,
    facingAzimuthDeg: 315,
    provider: 'FORTH Skinakas',
    sourceUrl: 'https://skinakas.physics.uoc.gr/',
    names: {
      de: 'Skinakas · Kreta',
      en: 'Skinakas · Crete',
      ar: 'مرصد سكيناكاس · كريت',
      tr: 'Skinakas · Girit',
      id: 'Skinakas · Kreta',
      ms: 'Skinakas · Crete',
      ur: 'اسکیناکاس · کریٹ',
      fa: 'رصدخانه اسکیناکاس · کرت',
      fr: 'Skinakas · Crète',
      bn: 'স্কিনাকাস · ক্রিট',
      bs: 'Skinakas · Kreta',
      es: 'Skinakas · Creta',
    },
    subtitles: {
      de: 'Griechenland · 1.750 m · Mittelmeer',
      en: 'Greece · 1,750 m · Mediterranean Sky',
      ar: 'اليونان · 1750 م · أفق المتوسط',
      tr: 'Yunanistan · 1.750 m · Akdeniz Ufku',
      id: 'Yunani · 1.750 m · Mediterania',
      ms: 'Greece · 1,750 m · Mediterranean',
      ur: 'یونان · 1750 میٹر · بحیرہ روم',
      fa: 'یونان · ۱۷۵۰ متر · افق مدیترانه',
      fr: 'Grèce · 1 750 m · Méditerranée',
      bn: 'গ্রিস · ১,৭৫০ মি · ভূমধ্যসাগর',
      bs: 'Grčka · 1.750 m · Mediteran',
      es: 'Grecia · 1.750 m · Mediterráneo',
    },
  },
  {
    id: 'calar-alto',
    lat: 37.2236,
    lon: -2.5463,
    elevationMeters: 2168,
    countryCode: 'ES',
    region: 'europe',
    feedKind: 'image-refresh',
    imageUrl: 'https://web.iap-kborn.de/apa-files/op/cameras/CAHA-NW/latest.jpg',
    refreshIntervalSec: 120,
    facingAzimuthDeg: 315,
    provider: 'Calar Alto (CAHA)',
    sourceUrl: 'https://www.caha.es/',
    names: {
      de: 'Calar Alto · Andalusien',
      en: 'Calar Alto · Andalusia',
      ar: 'مرصد كالار ألتو · الأندلس',
      tr: 'Calar Alto · Endülüs',
      id: 'Calar Alto · Andalusia',
      ms: 'Calar Alto · Andalusia',
      ur: 'کالار آلٹو · اندلس',
      fa: 'رصدخانه کالار آلتو · اسپانیا',
      fr: 'Calar Alto · Andalousie',
      bn: 'কালার আলতো · স্পেন',
      bs: 'Calar Alto · Andaluzija',
      es: 'Calar Alto · Andalucía',
    },
    subtitles: {
      de: 'Spanien · 2.168 m · Sierra de los Filabres',
      en: 'Spain · 2,168 m · Sierra de los Filabres',
      ar: 'إسبانيا · 2168 م · أفق جبلي صافٍ',
      tr: 'İspanya · 2.168 m · Gözlemevi',
      id: 'Spanyol · 2.168 m · Observatorium',
      ms: 'Sepanyol · 2,168 m · Balai Cerap',
      ur: 'اسپین · 2168 میٹر · پہاڑی رصدگاہ',
      fa: 'اسپانیا · ۲۱۶۸ متر · رصدخانه کوهستانی',
      fr: 'Espagne · 2 168 m · Observatoire',
      bn: 'স্পেন · ২,১৬৮ মি · মানমন্দির',
      bs: 'Španija · 2.168 m · Opservatorij',
      es: 'España · 2.168 m · Sierra de los Filabres',
    },
  },
  {
    id: 'teide-ot',
    lat: 28.309,
    lon: -16.4994,
    elevationMeters: 2390,
    countryCode: 'ES',
    region: 'europe',
    feedKind: 'image-refresh',
    isAllSky: true,
    imageUrl: 'https://izana.aemet.es/wp-content/rtime/camaras/sona_dia.jpg',
    refreshIntervalSec: 60,
    provider: 'AEMET / IAC Teide',
    sourceUrl: 'https://www.iac.es/en/observatorios-de-canarias/teide-observatory',
    names: {
      de: 'Teide Observatorium',
      en: 'Teide Observatory',
      ar: 'مرصد تيد (تينيريفي)',
      tr: 'Teide Gözlemevi',
      id: 'Observatorium Teide',
      ms: 'Balai Cerap Teide',
      ur: 'ٹیڈے رصدگاہ',
      fa: 'رصدخانه تیده',
      fr: 'Observatoire du Teide',
      bn: 'তেইদে মানমন্দির',
      bs: 'Opservatorij Teide',
      es: 'Observatorio del Teide',
    },
    subtitles: {
      de: 'Teneriffa · 2.390 m · AllSky-Live',
      en: 'Tenerife · 2,390 m · AllSky Live',
      ar: 'تينيريفي · 2390 م · كاميرا السماء الكاملة',
      tr: 'Tenerife · 2.390 m · AllSky Canlı',
      id: 'Tenerife · 2.390 m · Kamera AllSky',
      ms: 'Tenerife · 2,390 m · Kamera AllSky',
      ur: 'ٹینریف · 2390 میٹر · آل اسکائی کیمرہ',
      fa: 'تنریف · ۲۳۹۰ متر · دوربین تمام‌آسمان',
      fr: 'Tenerife · 2 390 m · Caméra AllSky',
      bn: 'টেনেরিফ · ২,৩৯০ মি · অল-স্কাই ক্যামেরা',
      bs: 'Tenerife · 2.390 m · AllSky uživo',
      es: 'Tenerife · 2.390 m · Cámara AllSky',
    },
  },
  {
    id: 'lapalma-gtc',
    lat: 28.7566,
    lon: -17.892,
    elevationMeters: 2267,
    countryCode: 'ES',
    region: 'europe',
    feedKind: 'image-refresh',
    imageUrl: 'https://www.gtc.iac.es/multimedia/netcam/camaraExt3.jpg',
    refreshIntervalSec: 60,
    facingAzimuthDeg: 270,
    provider: 'Gran Telescopio Canarias',
    sourceUrl: 'https://www.gtc.iac.es/multimedia/webcams.php',
    names: {
      de: 'La Palma · GTC Horizont',
      en: 'La Palma · GTC Horizon',
      ar: 'لا بالما · مرصد روكي',
      tr: 'La Palma · GTC Ufuk',
      id: 'La Palma · GTC Ufuk',
      ms: 'La Palma · GTC Ufuk',
      ur: 'لا پالما رصدگاہ (GTC)',
      fa: 'لا پالما · رصدخانه GTC',
      fr: 'La Palma · GTC Horizon',
      bn: 'লা পালমা মানমন্দির',
      bs: 'La Palma · GTC Horizont',
      es: 'La Palma · GTC Horizonte',
    },
    subtitles: {
      de: 'Kanaren · 2.267 m · Atlantik-Westblick',
      en: 'Canary Islands · 2,267 m · Atlantic West',
      ar: 'جزر الكناري · 2267 م · أفق الأطلسي',
      tr: 'Kanarya Adaları · 2.267 m · Atlantik',
      id: 'Kepulauan Canary · 2.267 m · Atlantik',
      ms: 'Kepulauan Canary · 2,267 m · Atlantik',
      ur: 'کینری جزائر · 2267 میٹر · کھلا افق',
      fa: 'جزایر قناری · ۲۲۶۷ متر · افق اطلس',
      fr: 'Canaries · 2 267 m · Horizon Atlantique',
      bn: 'ক্যানারি দ্বীপ · ২,২৬৭ মি · আটলান্টিক',
      bs: 'Kanari · 2.267 m · Atlantski horizont',
      es: 'Canarias · 2.267 m · Horizonte Atlántico',
    },
  },
  {
    id: 'lapalma-allsky',
    lat: 28.765,
    lon: -17.881,
    elevationMeters: 2396,
    countryCode: 'ES',
    region: 'europe',
    feedKind: 'image-refresh',
    isAllSky: true,
    imageUrl: 'https://www.gtc.iac.es/multimedia/netcam/camaraAllSky.jpg',
    refreshIntervalSec: 60,
    provider: 'GTC AllSky',
    sourceUrl: 'https://www.gtc.iac.es/multimedia/webcams.php',
    names: {
      de: 'La Palma · GTC AllSky',
      en: 'La Palma · GTC AllSky',
      ar: 'لا بالما · السماء الكاملة',
      tr: 'La Palma · GTC AllSky',
      id: 'La Palma · GTC AllSky',
      ms: 'La Palma · GTC AllSky',
      ur: 'لا پالما · آل اسکائی',
      fa: 'لا پالما · تمام‌آسمان',
      fr: 'La Palma · GTC AllSky',
      bn: 'লা পালমা · অল-স্কাই',
      bs: 'La Palma · GTC AllSky',
      es: 'La Palma · GTC AllSky',
    },
    subtitles: {
      de: 'Kanaren · 2.396 m · 360°-Nachthimmel',
      en: 'Canary Islands · 2,396 m · 360° Sky',
      ar: 'جزر الكناري · 2396 م · سماء 360°',
      tr: 'Kanarya Adaları · 2.396 m · 360° Gökyüzü',
      id: 'Kanaria · 2.396 m · Langit 360°',
      ms: 'Canary · 2,396 m · Langit 360°',
      ur: 'کینری جزائر · 2396 میٹر · 360° آسمان',
      fa: 'قناری · ۲۳۹۶ متر · آسمان ۳۶۰ درجه',
      fr: 'Canaries · 2 396 m · Ciel 360°',
      bn: 'ক্যানারি · ২,৩৯৬ মি · ৩৬০° আকাশ',
      bs: 'Kanari · 2.396 m · 360° nebo',
      es: 'Canarias · 2.396 m · Cielo 360°',
    },
  },
  {
    id: 'alma-chile',
    lat: -23.0234,
    lon: -67.7538,
    elevationMeters: 5058,
    countryCode: 'CL',
    region: 'americas',
    feedKind: 'image-refresh',
    imageUrl: 'https://public.nrao.edu/wp-content/uploads/nrao/almawebcam/latest/pano_PV_960x.jpg',
    refreshIntervalSec: 120,
    facingAzimuthDeg: 270,
    provider: 'ALMA / NRAO',
    sourceUrl: 'https://public.nrao.edu/alma-webcam/',
    names: {
      de: 'ALMA · Chajnantor',
      en: 'ALMA · Chajnantor',
      ar: 'مرصد ألما · تشيلي',
      tr: 'ALMA · Şili (5.058 m)',
      id: 'ALMA · Chili (5.058 m)',
      ms: 'ALMA · Chile (5,058 m)',
      ur: 'الما رصدگاہ · چلی',
      fa: 'رصدخانه آلما · شیلی',
      fr: 'ALMA · Chajnantor',
      bn: 'আলমা · চিলি',
      bs: 'ALMA · Čile (5.058 m)',
      es: 'ALMA · Chajnantor',
    },
    subtitles: {
      de: 'Chile · 5.058 m · Höchster Observatoriumsblick',
      en: 'Chile · 5,058 m · Highest Observatory Sky',
      ar: 'تشيلي · 5058 م · أعلى مرصد فلكي',
      tr: 'Şili · 5.058 m · En Yüksek Gözlemevi',
      id: 'Chili · 5.058 m · Observatorium Tertinggi',
      ms: 'Chile · 5,058 m · Balai Cerap Tertinggi',
      ur: 'چلی · 5058 میٹر · بلند ترین رصدگاہ',
      fa: 'شیلی · ۵۰۵۸ متر · مرتفع‌ترین رصدخانه',
      fr: 'Chili · 5 058 m · Plus haut observatoire',
      bn: 'চিলি · ৫,০৫৮ মি · সর্বোচ্চ মানমন্দির',
      bs: 'Čile · 5.058 m · Najviši opservatorij',
      es: 'Chile · 5.058 m · Observatorio más alto',
    },
  },
  {
    id: 'paranal-eso',
    lat: -24.6275,
    lon: -70.4044,
    elevationMeters: 2635,
    countryCode: 'CL',
    region: 'americas',
    feedKind: 'image-refresh',
    imageUrl: 'https://www.eso.org/public/archives/static/pano/latest/POI/460x/preset_99.jpg',
    refreshIntervalSec: 120,
    facingAzimuthDeg: 270,
    provider: 'ESO Paranal (VLT)',
    sourceUrl: 'https://www.eso.org/public/outreach/webcams/',
    names: {
      de: 'ESO Paranal · Atacama',
      en: 'ESO Paranal · Atacama',
      ar: 'مرصد بارانال · أتاكاما',
      tr: 'ESO Paranal · Atacama',
      id: 'ESO Paranal · Atacama',
      ms: 'ESO Paranal · Atacama',
      ur: 'ای ایس او پارانال · چلی',
      fa: 'رصدخانه پارانال · شیلی',
      fr: 'ESO Paranal · Atacama',
      bn: 'ইএসও পারানাল · চিলি',
      bs: 'ESO Paranal · Atacama',
      es: 'ESO Paranal · Atacama',
    },
    subtitles: {
      de: 'Chile · 2.635 m · Trockenster Himmel',
      en: 'Chile · 2,635 m · Ultra-Dry Sky',
      ar: 'تشيلي · 2635 م · أصفى سماء عالمياً',
      tr: 'Şili · 2.635 m · Ultra Berrak Gökyüzü',
      id: 'Chili · 2.635 m · Langit Sangat Kering',
      ms: 'Chile · 2,635 m · Langit Amat Kering',
      ur: 'چلی · 2635 میٹر · انتہائی صاف مطلع',
      fa: 'شیلی · ۲۶۳۵ متر · شفاف‌ترین آسمان',
      fr: 'Chili · 2 635 m · Ciel ultra-sec',
      bn: 'চিলি · ২,৬৩৫ মি · অতি পরিষ্কার আকাশ',
      bs: 'Čile · 2.635 m · Izuzetno bistro nebo',
      es: 'Chile · 2.635 m · Cielo ultraseco',
    },
  },
  {
    id: 'lasilla-eso',
    lat: -29.2563,
    lon: -70.738,
    elevationMeters: 2400,
    countryCode: 'CL',
    region: 'americas',
    feedKind: 'image-refresh',
    isAllSky: true,
    imageUrl: 'https://www.ls.eso.org/lasilla/dimm/lasc/gifs/last.gif',
    refreshIntervalSec: 120,
    provider: 'ESO La Silla',
    sourceUrl: 'https://www.eso.org/public/outreach/webcams/',
    names: {
      de: 'ESO La Silla · AllSky',
      en: 'ESO La Silla · AllSky',
      ar: 'مرصد لا سيلا · أتاكاما',
      tr: 'ESO La Silla · AllSky',
      id: 'ESO La Silla · AllSky',
      ms: 'ESO La Silla · AllSky',
      ur: 'لا سیلا رصدگاہ · چلی',
      fa: 'رصدخانه لا سیلا · شیلی',
      fr: 'ESO La Silla · AllSky',
      bn: 'লা সিলা · চিলি',
      bs: 'ESO La Silla · AllSky',
      es: 'ESO La Silla · AllSky',
    },
    subtitles: {
      de: 'Chile · 2.400 m · AllSky-Live',
      en: 'Chile · 2,400 m · AllSky Live',
      ar: 'تشيلي · 2400 م · كاميرا السماء الكاملة',
      tr: 'Şili · 2.400 m · AllSky Canlı',
      id: 'Chili · 2.400 m · Kamera AllSky',
      ms: 'Chile · 2,400 m · Kamera AllSky',
      ur: 'چلی · 2400 میٹر · آل اسکائی',
      fa: 'شیلی · ۲۴۰۰ متر · تمام‌آسمان',
      fr: 'Chili · 2 400 m · Caméra AllSky',
      bn: 'চিলি · ২,৪০০ মি · অল-স্কাই',
      bs: 'Čile · 2.400 m · AllSky uživo',
      es: 'Chile · 2.400 m · Cámara AllSky',
    },
  },
  {
    id: 'kitt-peak',
    lat: 31.9583,
    lon: -111.5967,
    elevationMeters: 2096,
    countryCode: 'US',
    region: 'americas',
    feedKind: 'image-refresh',
    isAllSky: true,
    imageUrl: 'https://kpasca-db.tuc.noirlab.edu/lastpix.jpg',
    refreshIntervalSec: 90,
    provider: 'NOIRLab Kitt Peak',
    sourceUrl: 'https://noirlab.edu/public/programs/kitt-peak-national-observatory/',
    names: {
      de: 'Kitt Peak · Arizona',
      en: 'Kitt Peak · Arizona',
      ar: 'مرصد كيت بيك · أريزونا',
      tr: 'Kitt Peak · Arizona',
      id: 'Kitt Peak · Arizona',
      ms: 'Kitt Peak · Arizona',
      ur: 'کٹ پیک · ایریزونا',
      fa: 'رصدخانه کیت پیک · آریزونا',
      fr: 'Kitt Peak · Arizona',
      bn: 'কিট পিক · অ্যারিজোনা',
      bs: 'Kitt Peak · Arizona',
      es: 'Kitt Peak · Arizona',
    },
    subtitles: {
      de: 'USA · 2.096 m · Sonora-Wüste AllSky',
      en: 'USA · 2,096 m · Sonoran Desert AllSky',
      ar: 'أمريكا · 2096 م · صحراء سونورا',
      tr: 'ABD · 2.096 m · AllSky Canlı',
      id: 'AS · 2.096 m · Gurun Sonora AllSky',
      ms: 'AS · 2,096 m · Gurun Sonora AllSky',
      ur: 'امریکہ · 2096 میٹر · صحرائی آل اسکائی',
      fa: 'آمریکا · ۲۰۹۶ متر · تمام‌آسمان بیابانی',
      fr: 'USA · 2 096 m · Désert de Sonora AllSky',
      bn: 'যুক্তরাষ্ট্র · ২,০৯৬ মি · অল-স্কাই',
      bs: 'SAD · 2.096 m · Sonora AllSky',
      es: 'EE. UU. · 2.096 m · Desierto de Sonora',
    },
  },
  {
    id: 'lick-obs',
    lat: 37.3414,
    lon: -121.6429,
    elevationMeters: 1283,
    countryCode: 'US',
    region: 'americas',
    feedKind: 'image-refresh',
    imageUrl: 'https://mthamilton.ucolick.org/hamcam/Cam1.ts.JPG',
    refreshIntervalSec: 60,
    facingAzimuthDeg: 270,
    provider: 'UC Lick Observatory',
    sourceUrl: 'https://mthamilton.ucolick.org/hamcam/',
    names: {
      de: 'Lick Observatory · Kalifornien',
      en: 'Lick Observatory · California',
      ar: 'مرصد ليك · كاليفورنيا',
      tr: 'Lick Gözlemevi · Kaliforniya',
      id: 'Lick Observatory · California',
      ms: 'Lick Observatory · California',
      ur: 'لِک رصدگاہ · کیلیفورنیا',
      fa: 'رصدخانه لیک · کالیفرنیا',
      fr: 'Observatoire Lick · Californie',
      bn: 'লিক মানমন্দির · ক্যালিফোর্নিয়া',
      bs: 'Lick Opservatorij · Kalifornija',
      es: 'Observatorio Lick · California',
    },
    subtitles: {
      de: 'USA · 1.283 m · Pazifik-Westblick',
      en: 'USA · 1,283 m · Pacific West Horizon',
      ar: 'أمريكا · 1283 م · أفق غربي مفتوح',
      tr: 'ABD · 1.283 m · Batı Ufku',
      id: 'AS · 1.283 m · Ufuk Barat Pasifik',
      ms: 'AS · 1,283 m · Ufuk Barat Pasifik',
      ur: 'امریکہ · 1283 میٹر · مغربی افق',
      fa: 'آمریکا · ۱۲۸۳ متر · افق غرب اقیانوس',
      fr: 'USA · 1 283 m · Horizon Ouest',
      bn: 'যুক্তরাষ্ট্র · ১,২৮৩ মি · পশ্চিম দিগন্ত',
      bs: 'SAD · 1.283 m · Zapadni horizont',
      es: 'EE. UU. · 1.283 m · Horizonte Oeste',
    },
  },
  {
    id: 'tokyo-starcam',
    lat: 35.6785,
    lon: 139.7171,
    elevationMeters: 42,
    countryCode: 'JP',
    region: 'asia-pacific',
    feedKind: 'youtube-live',
    youtubeVideoId: 'KSZGb4nnjFQ',
    youtubeChannelId: 'UCISUh4FSrwEIvmN6g71wM6g',
    provider: 'Asahi Astro LIVE',
    sourceUrl: 'https://www.youtube.com/watch?v=KSZGb4nnjFQ',
    names: {
      de: 'Tokio · Nachthimmel Live',
      en: 'Tokyo · Night Sky Live',
      ar: 'طوكيو · بث مباشر للسماء',
      tr: 'Tokyo · Gece Gökyüzü Canlı',
      id: 'Tokyo · Langit Malam Live',
      ms: 'Tokyo · Langit Malam Langsung',
      ur: 'ٹوکیو · لائیو آسمان',
      fa: 'توکیو · آسمان شب زنده',
      fr: 'Tokyo · Ciel nocturne Live',
      bn: 'টোকিও · লাইভ আকাশ',
      bs: 'Tokio · Noćno nebo uživo',
      es: 'Tokio · Cielo nocturno Live',
    },
    subtitles: {
      de: 'Japan · 24/7 Live-Himmel',
      en: 'Japan · 24/7 Live Sky',
      ar: 'اليابان · بث مباشر للسماء 24/7',
      tr: 'Japonya · 7/24 Canlı Gökyüzü',
      id: 'Jepang · Langit Live 24/7',
      ms: 'Jepun · Langit Langsung 24/7',
      ur: 'جاپان · 24/7 لائیو آسمان',
      fa: 'ژاپن · آسمان زنده ۲۴ ساعته',
      fr: 'Japon · Ciel en direct 24/7',
      bn: 'জাপান · ২৪/৭ লাইভ আকাশ',
      bs: 'Japan · Nebo uživo 24/7',
      es: 'Japón · Cielo en vivo 24/7',
    },
  },
];

export interface LiveStationFilter {
  category: LiveStationCategory;
  region: 'all' | LiveStationRegion;
  query: string;
}

export function filterLiveStations(
  stations: readonly LiveCameraStation[],
  filter: LiveStationFilter,
  locale: LocaleId,
): LiveCameraStation[] {
  const q = filter.query.trim().toLowerCase();
  return stations.filter((s) => {
    if (filter.region !== 'all' && s.region !== filter.region) return false;
    if (filter.category === 'tv' && s.feedKind !== 'youtube-live') return false;
    if (filter.category === 'observatory' && s.feedKind !== 'image-refresh') return false;
    if (filter.category === 'windy' && s.feedKind !== 'windy-webcam') return false;
    if (q) {
      const hay = `${getStationName(s, locale)} ${getStationSubtitle(s, locale)} ${s.names.en} ${s.provider} ${s.countryCode}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getStationName(station: LiveCameraStation, locale: LocaleId): string {
  return station.names[locale] ?? station.names.en;
}

export function getStationSubtitle(station: LiveCameraStation, locale: LocaleId): string {
  return station.subtitles[locale] ?? station.subtitles.en;
}

export function getStationById(id: string | null | undefined): LiveCameraStation | null {
  if (!id) return null;
  return LIVE_CAMERA_STATIONS.find((s) => s.id === id) ?? null;
}

export function distanceKmBetween(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Matches the closest station within ~0.04° (~4.5 km), or falls back to the nearest nearby Windy cam within 35 km.
 */
export function findStationAtLocation(
  loc: ObserverLocation,
  stations: readonly LiveCameraStation[] = LIVE_CAMERA_STATIONS,
): LiveCameraStation | null {
  let best: LiveCameraStation | null = null;
  let bestKm = 4.5;
  for (const s of stations) {
    const km = distanceKmBetween(loc.lat, loc.lon, s.lat, s.lon);
    if (km < bestKm) {
      bestKm = km;
      best = s;
    }
  }
  return best;
}

export function getStationEmbedUrl(station: LiveCameraStation): string | null {
  if (station.feedKind === 'youtube-live' && station.youtubeVideoId) {
    return `https://www.youtube-nocookie.com/embed/${station.youtubeVideoId}?autoplay=1&mute=1&rel=0&modestbranding=1`;
  }
  if (station.feedKind === 'windy-webcam' && station.embedPlayerUrl) {
    return station.embedPlayerUrl;
  }
  return null;
}
