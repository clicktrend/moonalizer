import * as Astronomy from 'astronomy-engine';

export interface HijriMonthInfo {
  year: number;
  month: number; // 1..12
  name: string;
  conjunctionUtc: Date;
  candidateDates: string[]; // YYYY-MM-DD (typically day of conjunction, +1, +2)
}

export const HIJRI_MONTHS: readonly string[] = [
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
] as const;

export function formatUtcDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addUtcDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return formatUtcDate(d);
}

/**
 * Converts a Gregorian date to an approximate Hijri year/month/day using Intl umalqura calendar.
 */
export function gregorianToHijri(date: Date): { year: number; month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    }).formatToParts(date);

    const year = Number(parts.find((p) => p.type === 'year')?.value ?? 1448);
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      return { year, month, day };
    }
  } catch {
    // Fallback below if ICU islamic-umalqura is unavailable
  }
  // Tabular Islamic calendar fallback
  const jd = Math.floor(date.getTime() / 86400000) + 2440587.5;
  const l = Math.floor(jd - 1948439.5) + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l3) / 709);
  const day = l3 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

/**
 * Approximate Gregorian Date for the 1st of a given Hijri month (within ±2 days),
 * used as an anchor to locate the exact astronomical new moon conjunction.
 */
function approxGregorianStartOfHijriMonth(hijriYear: number, hijriMonth: number): Date {
  // Mean lunar synodic month = 29.530588853 days; 1 Muharram 1 AH ≈ JD 1948439.5 (622-07-16)
  const totalMonths = (hijriYear - 1) * 12 + (hijriMonth - 1);
  const approxJd = 1948439.5 + totalMonths * 29.530588853;
  const unixMs = (approxJd - 2440587.5) * 86400000;
  return new Date(unixMs);
}

/**
 * Finds the exact geocentric New Moon conjunction that begins a given Hijri month (1..12)
 * and returns the 3 key observation evenings around that conjunction.
 */
export function getHijriMonthConjunction(hijriYear: number, hijriMonth: number): HijriMonthInfo {
  const approxStart = approxGregorianStartOfHijriMonth(hijriYear, hijriMonth);
  // Search starting 10 days before approximate month start to reliably capture the conjunction
  const searchStart = new Date(approxStart.getTime() - 10 * 86400000);
  const conj = Astronomy.SearchMoonPhase(0, searchStart, 35);
  if (!conj) {
    throw new Error(`Could not find conjunction for Hijri ${hijriYear}-${hijriMonth}`);
  }

  const conjDate = conj.date;
  const conjDateStr = formatUtcDate(conjDate);
  const candidateDates = [
    conjDateStr,
    addUtcDays(conjDateStr, 1),
    addUtcDays(conjDateStr, 2),
  ];

  return {
    year: hijriYear,
    month: hijriMonth,
    name: HIJRI_MONTHS[(hijriMonth - 1) % 12] ?? `Monat ${hijriMonth}`,
    conjunctionUtc: conjDate,
    candidateDates,
  };
}

/**
 * Finds the nearest New Moon conjunction relevant to a given Gregorian observation date.
 */
export function findNearestConjunction(dateStr: string): Date {
  const target = new Date(`${dateStr}T12:00:00Z`);
  // Search backwards up to 15 days and forwards up to 15 days; pick closest
  const prev = Astronomy.SearchMoonPhase(0, new Date(target.getTime() - 29 * 86400000), 35);
  const next = prev
    ? Astronomy.SearchMoonPhase(0, new Date(prev.date.getTime() + 10 * 86400000), 35)
    : Astronomy.SearchMoonPhase(0, target, 35);

  if (prev && next) {
    const dPrev = Math.abs(target.getTime() - prev.date.getTime());
    const dNext = Math.abs(next.date.getTime() - target.getTime());
    return dPrev <= dNext ? prev.date : next.date;
  }
  return (prev ?? next)!.date;
}
