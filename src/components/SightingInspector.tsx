import { FormEvent, useState } from 'react';
import {
  CriterionId,
  LaypersonGuide,
  ObserverLocation,
  SightingAnalysis,
  WeatherForecast,
} from '../core/types';
import { CRITERIA } from '../core/criteria';
import { formatLocalTime } from '../core/guide';
import { HIJRI_MONTHS, HijriMonthInfo } from '../core/hijri';

interface SightingInspectorProps {
  location: ObserverLocation;
  hijriYear: number;
  hijriMonth: number;
  hijriInfo: HijriMonthInfo;
  dateStr: string;
  onHijriChange: (year: number, month: number) => void;
  onDateChange: (dateStr: string) => void;
  analysis: SightingAnalysis;
  guide: LaypersonGuide;
  weather: WeatherForecast | null;
  weatherLoading: boolean;
  weatherError: string | null;
  activeCriterion: CriterionId;
  viewMode: 'globe' | 'horizon';
  onCriterionChange: (c: CriterionId) => void;
  onToggleView: () => void;
  onSelectLocation: (loc: ObserverLocation, flyTo?: boolean) => void;
}

interface NominatimHit {
  display_name: string;
  lat: string;
  lon: string;
}

const PRESET_LOCATIONS: ObserverLocation[] = [
  { name: 'Mekka', lat: 21.4225, lon: 39.8262, elevationMeters: 277 },
  { name: 'Köln', lat: 50.9375, lon: 6.9603, elevationMeters: 53 },
  { name: 'Istanbul', lat: 41.0082, lon: 28.9784, elevationMeters: 40 },
  { name: 'Kapstadt', lat: -33.9249, lon: 18.4241, elevationMeters: 25 },
  { name: 'Lima', lat: -12.0464, lon: -77.0428, elevationMeters: 154 },
];

export function SightingInspector({
  location,
  hijriYear,
  hijriMonth,
  hijriInfo,
  dateStr,
  onHijriChange,
  onDateChange,
  analysis,
  guide,
  weather,
  weatherLoading,
  weatherError,
  activeCriterion,
  viewMode,
  onCriterionChange,
  onToggleView,
  onSelectLocation,
}: SightingInspectorProps) {
  const [showExpert, setShowExpert] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<NominatimHit[]>([]);
  const [locating, setLocating] = useState(false);

  const { ephemeris, evaluation, allCriteria } = analysis;
  const geom = ephemeris.atBestTime ?? ephemeris.atSunEvent;

  const coordStr = `${Math.abs(location.lat).toFixed(3)}° ${location.lat >= 0 ? 'N' : 'S'}, ${Math.abs(location.lon).toFixed(3)}° ${location.lon >= 0 ? 'O' : 'W'}`;
  const elevationDisplay = weather?.elevationMeters ?? location.elevationMeters ?? 0;

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchError(null);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'de,en' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: NominatimHit[] = await res.json();
      setResults(data);
      if (data.length === 0) {
        setSearchError('Kein Ort gefunden.');
      }
    } catch {
      setSearchError('Ortssuche derzeit nicht erreichbar.');
    } finally {
      setSearching(false);
    }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setSearchError('Browser unterstützt keine Standortabfrage.');
      return;
    }
    setLocating(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onSelectLocation(
          {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
            elevationMeters: pos.coords.altitude ? Math.round(pos.coords.altitude) : 0,
            name: 'Mein Standort',
          },
          true,
        );
      },
      () => {
        setLocating(false);
        setSearchError('Standortfreigabe abgelehnt (auf iOS nur über HTTPS verfügbar).');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <aside className="inspector" aria-label="Standort, Datum und Analyse">
      {/* Primary Input Section: Location + Date unified and always visible */}
      <div className="inspector-section inspector-head">
        <div className="inspector-title-row">
          <div>
            <h2 className="inspector-place">{location.name ?? 'Gewählter Standort'}</h2>
            <p className="inspector-coords mono-num">
              {coordStr} · {Math.round(elevationDisplay)} m ü. NN
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={onToggleView}>
            {viewMode === 'globe' ? 'Horizont ansehen' : '3D-Globus'}
          </button>
        </div>

        <div className="primary-inputs">
          <div className="input-group">
            <span className="input-group-label">Ort</span>
            <div className="search-wrap">
              <form className="search-form" onSubmit={handleSearch}>
                <input
                  type="search"
                  className="ctrl-input search-input"
                  placeholder="Stadt suchen (z. B. Köln, Mekka) …"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Ort suchen"
                />
                <button type="submit" className="btn-secondary" disabled={searching}>
                  {searching ? '…' : 'Suchen'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleLocate}
                  disabled={locating}
                  title="Aktuellen GPS-Standort verwenden"
                >
                  {locating ? '…' : 'GPS'}
                </button>
              </form>

              {searchError && (
                <div className="search-dropdown search-error" role="alert">
                  {searchError}
                </div>
              )}

              {results.length > 0 && (
                <ul className="search-dropdown" role="listbox">
                  {results.map((hit) => (
                    <li key={`${hit.lat}-${hit.lon}`}>
                      <button
                        type="button"
                        className="search-hit"
                        onClick={() => {
                          const shortName = hit.display_name.split(',')[0];
                          onSelectLocation(
                            {
                              lat: Number(Number(hit.lat).toFixed(4)),
                              lon: Number(Number(hit.lon).toFixed(4)),
                              name: shortName,
                            },
                            true,
                          );
                          setQuery(shortName);
                          setResults([]);
                        }}
                      >
                        {hit.display_name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="preset-row" aria-label="Schnellwahl-Standorte">
              {PRESET_LOCATIONS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className={`preset-btn ${location.name === p.name ? 'is-active' : ''}`}
                  onClick={() => onSelectLocation(p, true)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="input-group">
            <span className="input-group-label">Datum &amp; Hijri-Monat</span>
            <div className="date-controls-row">
              <select
                aria-label="Hijri-Monat"
                className="ctrl-select date-hijri-month"
                value={hijriMonth}
                onChange={(e) => onHijriChange(hijriYear, Number(e.target.value))}
              >
                {HIJRI_MONTHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <input
                aria-label="Hijri-Jahr"
                type="number"
                className="ctrl-input ctrl-year mono-num"
                min={1360}
                max={1500}
                value={hijriYear}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val >= 1360 && val <= 1500) {
                    onHijriChange(val, hijriMonth);
                  }
                }}
              />

              <input
                aria-label="Gregorianisches Datum"
                type="date"
                className="ctrl-input date-gregorian mono-num"
                value={dateStr}
                min="1940-01-01"
                max="2099-12-31"
                onChange={(e) => {
                  if (e.target.value) onDateChange(e.target.value);
                }}
              />
            </div>

            <div className="candidate-days-row" role="group" aria-label="Sichtungsabende rund um Konjunktion">
              {hijriInfo.candidateDates.map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  className={`day-btn mono-num ${dateStr === d ? 'is-active' : ''}`}
                  onClick={() => onDateChange(d)}
                  title={`Sichtungsabend ${idx + 1}: ${d}`}
                >
                  Abend {idx + 1} · {d.slice(8, 10)}.{d.slice(5, 7)}.
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Verdict + Combined Probability */}
      <div className="inspector-section">
        <div className="verdict-header">
          <div className="prob-block">
            <span className="prob-value mono-num">{guide.combinedProbabilityPct} %</span>
            <span className="prob-caption">
              {weather ? 'Gesamt-Chance (Astronomie × Wetter)' : 'Astronomische Chance'}
            </span>
          </div>
          <div className="zone-pill" data-zone={evaluation.zone}>
            {evaluation.shortLabelDe}
          </div>
        </div>

        <p className="verdict-text">{guide.verdictDe}</p>

        {guide.timeWindowDe && (
          <dl className="guide-grid">
            <div className="guide-row">
              <dt>Zeitfenster</dt>
              <dd className="mono-num">{guide.timeWindowDe}</dd>
            </div>
            {guide.directionDe && (
              <div className="guide-row">
                <dt>Blickrichtung</dt>
                <dd className="mono-num">{guide.directionDe}</dd>
              </div>
            )}
            {guide.handRuleDe && (
              <div className="guide-row">
                <dt>Faust-Regel</dt>
                <dd>{guide.handRuleDe}</dd>
              </div>
            )}
            {guide.planetAnchorDe && (
              <div className="guide-row">
                <dt>Himmels-Anker</dt>
                <dd>{guide.planetAnchorDe}</dd>
              </div>
            )}
            <div className="guide-row">
              <dt>Ausrüstung</dt>
              <dd>{guide.equipmentTipDe}</dd>
            </div>
          </dl>
        )}

        <details className="field-steps">
          <summary>Schritt-für-Schritt-Anleitung für draußen</summary>
          <ol className="steps-list">
            {guide.stepsDe.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </details>
      </div>

      {/* Weather & Horizon Transparency (Open-Meteo Live / Archive / Climatology) */}
      <div className="inspector-section">
        <div className="section-head">
          <h3>Wetter &amp; Horizont-Transparenz</h3>
          {weather && (
            <span className="source-tag">
              {weather.source === 'open-meteo-forecast'
                ? 'Live-Vorhersage'
                : weather.source === 'open-meteo-archive'
                  ? 'ERA5-Historie'
                  : `Klimatologie (${weather.climatologySampleYears ?? 8} J.)`}
            </span>
          )}
        </div>

        {weatherLoading && (
          <div className="weather-skeleton" aria-busy="true">
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
          </div>
        )}

        {!weatherLoading && weatherError && (
          <p className="state-note">{weatherError}</p>
        )}

        {!weatherLoading && !weatherError && !weather && (
          <p className="state-note">Kein Sonnenuntergang für Wetterabfrage verfügbar.</p>
        )}

        {!weatherLoading && weather && (
          <>
            <p className="weather-summary">{weather.summaryDe}</p>
            <div className="metrics-strip">
              <div className="metric-cell">
                <span className="metric-label">Tiefe Wolken</span>
                <span className="metric-val mono-num">
                  {weather.cloudCoverLowPct !== null ? `${weather.cloudCoverLowPct} %` : '—'}
                </span>
              </div>
              <div className="metric-cell">
                <span className="metric-label">Gesamt-Wolken</span>
                <span className="metric-val mono-num">
                  {weather.cloudCoverTotalPct !== null ? `${weather.cloudCoverTotalPct} %` : '—'}
                </span>
              </div>
              <div className="metric-cell">
                <span className="metric-label">Sichtweite</span>
                <span className="metric-val mono-num">
                  {weather.visibilityMeters !== null
                    ? `${(weather.visibilityMeters / 1000).toFixed(0)} km`
                    : '—'}
                </span>
              </div>
              <div className="metric-cell">
                <span className="metric-label">Dunst (AOD)</span>
                <span className="metric-val mono-num">
                  {weather.aerosolOpticalDepth !== null
                    ? weather.aerosolOpticalDepth.toFixed(2)
                    : '—'}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Multi-Criterion Comparison Table (ICOP / Accurate Times standard) */}
      <div className="inspector-section">
        <div className="section-head">
          <h3>Kriterien-Vergleich</h3>
        </div>
        <table className="criteria-table">
          <thead>
            <tr>
              <th>Kriterium</th>
              <th>Einschätzung</th>
              <th className="num-col">Wert</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(CRITERIA) as CriterionId[]).map((id) => {
              const ev = allCriteria[id];
              const isSelected = id === activeCriterion;
              return (
                <tr
                  key={id}
                  className={isSelected ? 'is-selected' : ''}
                  onClick={() => onCriterionChange(id)}
                >
                  <td>{CRITERIA[id].name}</td>
                  <td>{ev.shortLabelDe}</td>
                  <td className="num-col mono-num">
                    {ev.score !== null ? ev.score.toFixed(2) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Collapsible Expert Astronomical Data */}
      <div className="inspector-section">
        <button
          type="button"
          className="expert-toggle"
          aria-expanded={showExpert}
          onClick={() => setShowExpert((v) => !v)}
        >
          <span>Experten-Ephemeriden</span>
          <span className="mono-num">{showExpert ? '−' : '+'}</span>
        </button>

        {showExpert && (
          <dl className="expert-grid mono-num">
            <div>
              <dt>Konjunktion (geo.)</dt>
              <dd>{ephemeris.geocentricConjunction.toISOString().replace('T', ' ').slice(0, 19)} UTC</dd>
            </div>
            <div>
              <dt>Konjunktion (topo.)</dt>
              <dd>{ephemeris.topocentricConjunction.toISOString().replace('T', ' ').slice(0, 19)} UTC</dd>
            </div>
            <div>
              <dt>{ephemeris.crescentType === 'evening' ? 'Sonnenuntergang' : 'Sonnenaufgang'}</dt>
              <dd>
                {ephemeris.sunsetOrSunrise
                  ? formatLocalTime(ephemeris.sunsetOrSunrise, location.lon)
                  : '—'}
              </dd>
            </div>
            <div>
              <dt>{ephemeris.crescentType === 'evening' ? 'Monduntergang' : 'Mondaufgang'}</dt>
              <dd>
                {ephemeris.moonsetOrMoonrise
                  ? formatLocalTime(ephemeris.moonsetOrMoonrise, location.lon)
                  : '—'}
              </dd>
            </div>
            <div>
              <dt>Lag-Zeit</dt>
              <dd>{ephemeris.lagMinutes !== null ? `${ephemeris.lagMinutes.toFixed(1)} min` : '—'}</dd>
            </div>
            <div>
              <dt>Mondalter</dt>
              <dd>{ephemeris.moonAgeHours !== null ? `${ephemeris.moonAgeHours.toFixed(1)} h` : '—'}</dd>
            </div>
            {geom && (
              <>
                <div>
                  <dt>ARCV (Höhendifferenz)</dt>
                  <dd>{geom.arcv.toFixed(2)}°</dd>
                </div>
                <div>
                  <dt>DAZ (Azimutdiff.)</dt>
                  <dd>{geom.dazSigned >= 0 ? '+' : ''}{geom.dazSigned.toFixed(2)}°</dd>
                </div>
                <div>
                  <dt>ARCL (Elongation)</dt>
                  <dd>{geom.arcl.toFixed(2)}°</dd>
                </div>
                <div>
                  <dt>Sichelbreite W&apos;</dt>
                  <dd>{geom.crescentWidthArcmin.toFixed(3)}&apos;</dd>
                </div>
                <div>
                  <dt>Halbmesser SD&apos;</dt>
                  <dd>{geom.semiDiameterArcmin.toFixed(2)}&apos;</dd>
                </div>
                <div>
                  <dt>Beleuchtung</dt>
                  <dd>{(geom.illuminationFraction * 100).toFixed(2)} %</dd>
                </div>
                <div>
                  <dt>Refraktion (T / p)</dt>
                  <dd>
                    {weather?.temperatureC !== null && weather?.temperatureC !== undefined
                      ? `${weather.temperatureC.toFixed(0)} °C`
                      : '10 °C'}{' '}
                    /{' '}
                    {weather?.pressureHpa !== null && weather?.pressureHpa !== undefined
                      ? `${Math.round(weather.pressureHpa)} hPa`
                      : '1010 hPa'}
                  </dd>
                </div>
              </>
            )}
          </dl>
        )}
      </div>
    </aside>
  );
}
