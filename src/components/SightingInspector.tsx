import { FormEvent, useMemo, useState } from 'react';
import {
  CriterionId,
  LaypersonGuide,
  ObserverLocation,
  SightingAnalysis,
  WeatherForecast,
} from '../core/types';
import { CRITERIA } from '../core/criteria';
import { formatLocalTime } from '../core/guide';
import { HijriMonthInfo } from '../core/hijri';
import {
  formatShortDayMonth,
  getPresetLocations,
  localizeWeatherQuality,
  localizeWeatherSummary,
  matchPresetKey,
  useI18n,
} from '../i18n';
import { LIVE_STRINGS } from '../i18n/liveStrings';
import {
  CloudIcon,
  CompassIcon,
  EyeIcon,
  GpsIcon,
  HazeIcon,
  HorizonIcon,
  MoonMarkIcon,
  SearchIcon,
  SidebarIcon,
} from './Icons';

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
  sheetOpen: boolean;
  onToggleSheet: () => void;
  onCriterionChange: (c: CriterionId) => void;
  onToggleView: () => void;
  onSelectLocation: (loc: ObserverLocation, flyTo?: boolean) => void;
  liveClockMode: boolean;
  onEnableLiveNow: () => void;
}

interface NominatimHit {
  display_name: string;
  lat: string;
  lon: string;
}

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
  sheetOpen,
  onToggleSheet,
  onCriterionChange,
  onToggleView,
  onSelectLocation,
  liveClockMode,
  onEnableLiveNow,
}: SightingInspectorProps) {
  const { locale, t } = useI18n();
  const liveT = LIVE_STRINGS[locale];
  const [showExpert, setShowExpert] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<NominatimHit[]>([]);
  const [locating, setLocating] = useState(false);

  const presetLocations = useMemo(() => getPresetLocations(t), [t]);
  const activePresetKey = matchPresetKey(location);

  const { ephemeris, evaluation, allCriteria } = analysis;
  const geom = ephemeris.atBestTime ?? ephemeris.atSunEvent;
  const elevationDisplay = weather?.elevationMeters ?? location.elevationMeters ?? 0;

  const compactCoords = `${Math.abs(location.lat).toFixed(1)}° ${location.lat >= 0 ? 'N' : 'S'} · ${Math.round(elevationDisplay)} m`;

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchError(null);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': `${locale},en` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: NominatimHit[] = await res.json();
      setResults(data);
      if (data.length === 0) {
        setSearchError(t.search.noResults);
      }
    } catch {
      setSearchError(t.search.searchFailed);
    } finally {
      setSearching(false);
    }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setSearchError(t.search.gpsNotSupported);
      return;
    }
    setLocating(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setQuery('');
        onSelectLocation(
          {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
            elevationMeters: pos.coords.altitude ? Math.round(pos.coords.altitude) : 0,
            name: t.search.selectedLocation,
          },
          true,
        );
      },
      () => {
        setLocating(false);
        setSearchError(t.search.gpsFailed);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  // Compute twilight timeline visual marker positions
  const isEvening = ephemeris.crescentType === 'evening';
  const sunStr = ephemeris.sunsetOrSunrise
    ? formatLocalTime(ephemeris.sunsetOrSunrise, location.lon).slice(0, 5)
    : null;
  const peakStr = ephemeris.bestTime
    ? formatLocalTime(ephemeris.bestTime, location.lon).slice(0, 5)
    : null;
  const moonStr = ephemeris.moonsetOrMoonrise
    ? formatLocalTime(ephemeris.moonsetOrMoonrise, location.lon).slice(0, 5)
    : null;
  const hasTimeline =
    Boolean(sunStr && peakStr && moonStr && ephemeris.lagMinutes && ephemeris.lagMinutes > 0);

  const weatherShortLabel =
    weather?.source === 'open-meteo-forecast'
      ? t.inspector.weatherLive
      : weather?.source === 'open-meteo-archive'
        ? t.inspector.weatherEra5
        : t.inspector.weatherClimatology;

  const weatherQuality = weather ? localizeWeatherQuality(t, weather.skyTransparencyScore) : '—';
  const weatherSummaryText = weather ? localizeWeatherSummary(t, weather) : null;

  const spectrumPos = Math.max(4, Math.min(96, guide.combinedProbabilityPct));
  const hiddenOnMobile = viewMode === 'horizon';

  return (
    <aside
      className={`inspector-sheet glass-panel ${sheetOpen ? 'is-open' : 'is-collapsed'} ${mobileExpanded ? 'is-mobile-expanded' : ''} ${hiddenOnMobile ? 'is-hidden-mobile' : ''}`}
      aria-label={t.nav.openPanel}
    >
      {/* Mobile Grab Handle to expand/collapse Bottom Sheet */}
      <button
        type="button"
        className="sheet-grabber-btn"
        onClick={() => setMobileExpanded((v) => !v)}
        aria-label={mobileExpanded ? t.inspector.collapseSheet : t.inspector.expandSheet}
        aria-expanded={mobileExpanded}
      >
        <span className="sheet-grabber-bar" />
      </button>

      {/* Fixed Header: Brand + Unified Location & Date Primary Inputs */}
      <div className="sheet-fixed-top">
        <div className="sheet-brand-row">
          <div className="brand-lockup">
            <MoonMarkIcon size={18} className="brand-mark" />
            <span className="brand-name">Moonalizer</span>
          </div>

          <div className="sheet-brand-actions">
            <select
              data-tour="criterion"
              aria-label={t.nav.criterionLabel}
              className="criterion-mini-select"
              value={activeCriterion}
              onChange={(e) => onCriterionChange(e.target.value as CriterionId)}
            >
              {(Object.keys(CRITERIA) as CriterionId[]).map((id) => (
                <option key={id} value={id}>
                  {t.criteria.names[id]}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="icon-mini-btn desktop-only"
              onClick={onToggleSheet}
              title={t.nav.hidePanel}
              aria-label={t.nav.hidePanel}
            >
              <SidebarIcon size={15} />
            </button>
          </div>
        </div>

        {/* Apple-Maps Integrated Search Bar + GPS Icon */}
        <div className="search-wrap" data-tour="location">
          <form className="apple-search-bar" onSubmit={handleSearch}>
            <SearchIcon size={15} className="search-glyph" />
            <input
              type="search"
              className="apple-search-input"
              placeholder={location.name ?? t.search.placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t.search.placeholder}
            />
            {!query && <span className="search-coords mono-num">{compactCoords}</span>}
            {searching && <span className="search-coords">…</span>}
            <button
              type="button"
              className="gps-icon-btn"
              onClick={handleLocate}
              disabled={locating}
              title={t.search.gpsTitle}
              aria-label={t.search.gpsTitle}
            >
              <GpsIcon size={13} />
            </button>
          </form>

          {searchError && (
            <div className="search-dropdown glass-panel search-error" role="alert">
              {searchError}
            </div>
          )}

          {results.length > 0 && (
            <ul className="search-dropdown glass-panel" role="listbox">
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
                      setQuery('');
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

        {/* Borderless Soft City Pills */}
        <div className="city-pills" role="group" aria-label={t.search.selectedLocation}>
          {presetLocations.map((p) => (
            <button
              key={p.presetKey}
              type="button"
              className={`city-pill ${activePresetKey === p.presetKey ? 'is-active' : ''}`}
              onClick={() => {
                setQuery('');
                onSelectLocation(p, true);
              }}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Unified Date & 3-Evening Segmented Control (always visible!) */}
        <div className="date-stack" data-tour="date">
          <div className="date-top-row">
            <select
              aria-label={t.date.hijriMonthLabel}
              className="soft-field soft-field-grow"
              value={hijriMonth}
              onChange={(e) => onHijriChange(hijriYear, Number(e.target.value))}
            >
              {t.hijriMonths.map((name, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>

            <input
              aria-label={t.date.hijriYearLabel}
              type="number"
              className="soft-field soft-year mono-num"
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
              aria-label={t.date.gregorianDateLabel}
              type="date"
              className="soft-field soft-date-input mono-num"
              value={dateStr}
              min="1940-01-01"
              max="2099-12-31"
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
            />
          </div>

          <div className="evening-well evening-well-with-now" role="group" aria-label={t.date.eveningsGroupLabel}>
            {hijriInfo.candidateDates.map((d, idx) => (
              <button
                key={d}
                type="button"
                className={`evening-seg-btn mono-num ${dateStr === d && !liveClockMode ? 'is-active' : ''}`}
                onClick={() => onDateChange(d)}
                title={`${t.date.eveningLabel(idx)}: ${d}`}
              >
                {formatShortDayMonth(d, locale)}
              </button>
            ))}
            <button
              type="button"
              className={`evening-seg-btn evening-now-btn ${liveClockMode ? 'is-active' : ''}`}
              onClick={onEnableLiveNow}
              title={liveT.nowTitle}
            >
              <span className="live-dot" aria-hidden="true" />
              <span>{liveT.nowButton}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Insights Body */}
      <div className="sheet-scroll-body">
        {/* Apple Weather Probability Card + Spectrum + Twilight Timeline */}
        <div className="soft-card prob-card">
          <div className="prob-top">
            <div className="prob-left">
              <span className="prob-num mono-num">{guide.combinedProbabilityPct} %</span>
              <span className="zone-pill" data-zone={evaluation.zone}>
                {t.criteria.zoneShort(evaluation.criterion, evaluation.zone)}
              </span>
            </div>
            {viewMode === 'globe' && (
              <button type="button" className="btn-primary pill-cta" onClick={onToggleView}>
                <HorizonIcon size={14} />
                <span>{t.nav.horizon}</span>
              </button>
            )}
          </div>

          <p className="prob-verdict">{guide.verdictDe}</p>

          <div className="spectrum-bar" aria-hidden="true">
            <span className="spectrum-dot" style={{ left: `${spectrumPos}%` }} />
          </div>

          {hasTimeline && (
            <div className="twilight-timeline">
              <div className="tl-labels mono-num">
                <span>
                  {isEvening ? t.inspector.sunsetShort : t.inspector.sunriseShort} {sunStr}
                </span>
                <strong>
                  {t.inspector.peakLabel} {peakStr}
                </strong>
                <span>
                  {isEvening ? t.inspector.moonsetShort : t.inspector.moonriseShort} {moonStr}
                </span>
              </div>
              <div className="tl-track" aria-hidden="true">
                <div className="tl-window" />
                <div className="tl-peak" />
              </div>
            </div>
          )}
        </div>

        {/* Compact Icon-Driven Direction & Hand Rule */}
        {guide.directionDe && (
          <div className="guide-compact">
            <div className="guide-row-icon">
              <span className="guide-badge-icon">
                <CompassIcon size={15} />
              </span>
              <div className="guide-copy">
                <strong className="mono-num">{guide.directionDe}</strong>
                <span>{guide.handRuleDe}</span>
              </div>
            </div>

            {guide.planetAnchorDe && <p className="guide-note">{guide.planetAnchorDe}</p>}

            <details className="field-steps">
              <summary>{t.inspector.fieldGuideSummary}</summary>
              <p className="guide-equip">{guide.equipmentTipDe}</p>
              <ol className="steps-list">
                {guide.stepsDe.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </details>
          </div>
        )}

        {/* Apple Weather 3-Tile Bento */}
        <div className="weather-block">
          {weatherLoading ? (
            <div className="weather-skeleton" aria-busy="true" aria-label={t.inspector.weatherLoading}>
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
            </div>
          ) : weatherError ? (
            <p className="state-note">
              {t.inspector.weatherErrorPrefix}: {weatherError}
            </p>
          ) : (
            <>
              <div className="weather-bento">
                <div className="bento-tile">
                  <span className="bento-head">
                    <CloudIcon size={12} />
                    {t.inspector.weatherLowCloud}
                  </span>
                  <span className="bento-val mono-num">
                    {weather?.cloudCoverLowPct !== null && weather?.cloudCoverLowPct !== undefined
                      ? `${weather.cloudCoverLowPct} %`
                      : '—'}
                  </span>
                </div>
                <div className="bento-tile">
                  <span className="bento-head">
                    {weather?.visibilityMeters !== null && weather?.visibilityMeters !== undefined ? (
                      <>
                        <EyeIcon size={12} />
                        {t.inspector.weatherVisibility}
                      </>
                    ) : (
                      <>
                        <CloudIcon size={12} />
                        {t.inspector.weatherTotalCloud}
                      </>
                    )}
                  </span>
                  <span className="bento-val mono-num">
                    {weather?.visibilityMeters !== null && weather?.visibilityMeters !== undefined
                      ? `${(weather.visibilityMeters / 1000).toFixed(0)} km`
                      : weather?.cloudCoverTotalPct !== null &&
                          weather?.cloudCoverTotalPct !== undefined
                        ? `${weather.cloudCoverTotalPct} %`
                        : '—'}
                  </span>
                </div>
                <div className="bento-tile">
                  <span className="bento-head">
                    <HazeIcon size={12} />
                    {weatherShortLabel}
                  </span>
                  <span className="bento-val">{weatherQuality}</span>
                </div>
              </div>
              {weatherSummaryText && <p className="weather-caption">{weatherSummaryText}</p>}
            </>
          )}
        </div>

        {/* Clean Multi-Criterion Comparison Card (strictly single-line rows) */}
        <div className="soft-card crit-card">
          {(Object.keys(CRITERIA) as CriterionId[]).map((id) => {
            const ev = allCriteria[id];
            const isSelected = id === activeCriterion;
            const zoneLabel = t.criteria.zoneShort(id, ev.zone);
            return (
              <button
                key={id}
                type="button"
                className={`crit-item ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onCriterionChange(id)}
                title={`${t.criteria.names[id]} · ${zoneLabel}`}
              >
                <span className="crit-left">
                  <span
                    className="crit-swatch"
                    style={{
                      backgroundColor:
                        ev.zone === 'invisible' ||
                        ev.zone === 'E' ||
                        ev.zone === 'F' ||
                        (ev.criterion !== 'yallop' && ev.zone === 'D')
                          ? 'var(--color-ink-subtle)'
                          : ev.colorHex,
                    }}
                  />
                  <span className="crit-name">{t.criteria.names[id]}</span>
                </span>
                <span className="crit-right">
                  <span className="crit-status">{zoneLabel}</span>
                  <span className="crit-score mono-num">
                    {ev.score !== null ? ev.score.toFixed(2) : '—'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Collapsible Expert Astronomical Data */}
        <div className="expert-block">
          <button
            type="button"
            className="expert-toggle"
            aria-expanded={showExpert}
            onClick={() => setShowExpert((v) => !v)}
          >
            <span>{t.inspector.expertTitle}</span>
            <span className="mono-num">{showExpert ? '−' : '+'}</span>
          </button>

          {showExpert && (
            <dl className="expert-grid mono-num">
              <div>
                <dt>{t.inspector.conjGeo}</dt>
                <dd>{ephemeris.geocentricConjunction.toISOString().replace('T', ' ').slice(0, 19)} UTC</dd>
              </div>
              <div>
                <dt>{t.inspector.conjTopo}</dt>
                <dd>{ephemeris.topocentricConjunction.toISOString().replace('T', ' ').slice(0, 19)} UTC</dd>
              </div>
              <div>
                <dt>{t.inspector.lagTime}</dt>
                <dd>{ephemeris.lagMinutes !== null ? `${ephemeris.lagMinutes.toFixed(1)} min` : '—'}</dd>
              </div>
              <div>
                <dt>{t.inspector.moonAge}</dt>
                <dd>{ephemeris.moonAgeHours !== null ? `${ephemeris.moonAgeHours.toFixed(1)} h` : '—'}</dd>
              </div>
              {geom && (
                <>
                  <div>
                    <dt>ARCV</dt>
                    <dd>{geom.arcv.toFixed(2)}°</dd>
                  </div>
                  <div>
                    <dt>DAZ</dt>
                    <dd>
                      {geom.dazSigned >= 0 ? '+' : ''}
                      {geom.dazSigned.toFixed(2)}°
                    </dd>
                  </div>
                  <div>
                    <dt>{t.inspector.elongation}</dt>
                    <dd>{geom.arcl.toFixed(2)}°</dd>
                  </div>
                  <div>
                    <dt>{t.inspector.crescentWidth}</dt>
                    <dd>{geom.crescentWidthArcmin.toFixed(3)}&apos;</dd>
                  </div>
                  <div>
                    <dt>{t.inspector.illumination}</dt>
                    <dd>{(geom.illuminationFraction * 100).toFixed(2)} %</dd>
                  </div>
                  <div>
                    <dt>{t.inspector.elevation}</dt>
                    <dd>{Math.round(elevationDisplay)} m</dd>
                  </div>
                </>
              )}
            </dl>
          )}
        </div>
      </div>
    </aside>
  );
}
