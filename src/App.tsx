import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type * as Cesium from 'cesium';
import {
  AtmosphericConditions,
  CrescentType,
  CriterionId,
  GridComputationRequest,
  GridComputationResult,
  ObserverLocation,
  WeatherForecast,
} from './core/types';
import { analyzeLocation, CRITERIA } from './core/criteria';
import { getHijriMonthConjunction, gregorianToHijri } from './core/hijri';
import { fetchWeatherForSighting } from './core/weather';
import { buildLaypersonGuide } from './core/guide';
import { BasemapStyle, FlightMode, GlobeView } from './components/GlobeView';
import { HorizonSkyView } from './components/HorizonSkyView';
import { TopBar, ViewMode } from './components/TopBar';
import { SightingInspector } from './components/SightingInspector';
import { LegendBar } from './components/LegendBar';

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const nowHijri = gregorianToHijri(new Date());
  const hijriInfo = getHijriMonthConjunction(nowHijri.year, nowHijri.month);

  const dateStr = params.get('date') || hijriInfo.candidateDates[0];
  const criterionParam = params.get('criterion') as CriterionId | null;
  const criterion: CriterionId =
    criterionParam && ['odeh', 'yallop', 'saao', 'diyanet'].includes(criterionParam)
      ? criterionParam
      : 'odeh';
  const viewParam = params.get('view') === 'horizon' ? 'horizon' : 'globe';

  const latParam = Number(params.get('lat'));
  const lonParam = Number(params.get('lon'));
  const nameParam = params.get('name');
  const hasCoords = Number.isFinite(latParam) && Number.isFinite(lonParam) && params.has('lat');

  const location: ObserverLocation = hasCoords
    ? { lat: latParam, lon: lonParam, name: nameParam || undefined }
    : { lat: 21.4225, lon: 39.8262, elevationMeters: 277, name: 'Mekka' };

  return {
    hijriYear: nowHijri.year,
    hijriMonth: nowHijri.month,
    dateStr,
    criterion,
    viewMode: viewParam as ViewMode,
    location,
  };
}

export function App() {
  const initial = useMemo(() => readInitialUrlState(), []);

  const [viewMode, setViewMode] = useState<ViewMode>(initial.viewMode);
  const [horizonVisible, setHorizonVisible] = useState(initial.viewMode === 'horizon');
  const [hijriYear, setHijriYear] = useState(initial.hijriYear);
  const [hijriMonth, setHijriMonth] = useState(initial.hijriMonth);
  const [dateStr, setDateStr] = useState(initial.dateStr);
  const [criterion, setCriterion] = useState<CriterionId>(initial.criterion);
  const [crescentType, setCrescentType] = useState<CrescentType>('evening');
  const [location, setLocation] = useState<ObserverLocation>(initial.location);
  const [flyToTrigger, setFlyToTrigger] = useState(0);

  const [basemap, setBasemap] = useState<BasemapStyle>('satellite');
  const [flightMode, setFlightMode] = useState<FlightMode>('direct');
  const [overlayOpacity, setOverlayOpacity] = useState(0.75);
  const [redLightMode, setRedLightMode] = useState(false);
  const [cesiumViewer, setCesiumViewer] = useState<Cesium.Viewer | null>(null);
  const [horizonScrubTime, setHorizonScrubTime] = useState<Date | null>(null);

  // Global grid computed off main thread via Web Worker
  const [grid, setGrid] = useState<GridComputationResult | null>(null);
  const [gridLoading, setGridLoading] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  // Open-Meteo Weather state (Live Forecast / ERA5 Historical / Climatology)
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const hijriInfo = useMemo(
    () => getHijriMonthConjunction(hijriYear, hijriMonth),
    [hijriYear, hijriMonth],
  );

  // Sync key state into URL query parameters
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('date', dateStr);
    params.set('criterion', criterion);
    params.set('view', viewMode);
    params.set('lat', location.lat.toFixed(4));
    params.set('lon', location.lon.toFixed(4));
    if (location.name) params.set('name', location.name);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [dateStr, criterion, viewMode, location]);

  // Spawn Web Worker and recompute global visibility grid on parameter changes
  useEffect(() => {
    const worker = new Worker(
      new URL('./workers/visibility.worker.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;
    setGridLoading(true);

    worker.onmessage = (event: MessageEvent<GridComputationResult>) => {
      setGrid(event.data);
      setGridLoading(false);
    };
    worker.onerror = (err) => {
      console.error('Visibility worker error:', err);
      setGridLoading(false);
    };

    const req: GridComputationRequest = {
      dateStr,
      criterion,
      crescentType,
      latStep: 3,
      lonStep: 3,
    };
    worker.postMessage(req);

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [dateStr, criterion, crescentType]);

  // Local atmospheric parameters from weather (feeds straight into Bennett refraction!)
  const atmosphere = useMemo<AtmosphericConditions | undefined>(() => {
    if (!weather) return undefined;
    return {
      temperatureC: weather.temperatureC ?? undefined,
      pressureHpa: weather.pressureHpa ?? undefined,
    };
  }, [weather]);

  const effectiveLocation = useMemo<ObserverLocation>(
    () => ({
      ...location,
      elevationMeters:
        location.elevationMeters ?? weather?.elevationMeters ?? 0,
    }),
    [location, weather?.elevationMeters],
  );

  // Full single-location analysis (all 4 criteria + nearby planets + trajectory)
  const analysis = useMemo(
    () =>
      analyzeLocation(
        dateStr,
        effectiveLocation,
        criterion,
        crescentType,
        atmosphere,
      ),
    [dateStr, effectiveLocation, criterion, crescentType, atmosphere],
  );

  // Fetch Open-Meteo weather for the exact local sunset/best-time hour
  const targetWeatherMs = analysis.ephemeris.bestTime?.getTime() ??
    analysis.ephemeris.sunsetOrSunrise?.getTime() ??
    null;

  useEffect(() => {
    if (targetWeatherMs === null) {
      setWeather(null);
      setWeatherError(null);
      setWeatherLoading(false);
      return;
    }

    const controller = new AbortController();
    setWeatherLoading(true);
    setWeatherError(null);

    fetchWeatherForSighting(
      { lat: location.lat, lon: location.lon },
      new Date(targetWeatherMs),
      controller.signal,
    )
      .then((data) => {
        setWeather(data);
        setWeatherLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setWeather(null);
        setWeatherError(
          err instanceof Error ? err.message : 'Wetterdaten nicht verfügbar.',
        );
        setWeatherLoading(false);
      });

    return () => controller.abort();
  }, [location.lat, location.lon, targetWeatherMs]);

  const guide = useMemo(
    () => buildLaypersonGuide(analysis, weather),
    [analysis, weather],
  );

  const handleHijriChange = (year: number, month: number) => {
    setHijriYear(year);
    setHijriMonth(month);
    const info = getHijriMonthConjunction(year, month);
    setDateStr(info.candidateDates[0]);
  };

  const handleSelectLocation = (loc: ObserverLocation, flyTo = false) => {
    setLocation(loc);
    if (flyTo) {
      setFlyToTrigger((n) => n + 1);
    }
  };

  const globeMoment = useMemo(() => {
    const info = CRITERIA[criterion];
    if (info.evaluationMoment === 'sun-event') {
      return {
        time: analysis.ephemeris.sunsetOrSunrise ?? analysis.ephemeris.bestTime ?? null,
        labelDe: crescentType === 'evening' ? 'Sonnenuntergang' : 'Sonnenaufgang',
      };
    }
    return {
      time: analysis.ephemeris.bestTime ?? analysis.ephemeris.sunsetOrSunrise ?? null,
      labelDe: analysis.ephemeris.bestTime
        ? 'Best Time'
        : crescentType === 'evening'
          ? 'Sonnenuntergang'
          : 'Sonnenaufgang',
    };
  }, [
    criterion,
    crescentType,
    analysis.ephemeris.bestTime,
    analysis.ephemeris.sunsetOrSunrise,
  ]);

  const handleViewModeChange = (next: ViewMode) => {
    if (next === 'globe') {
      // Fade out Horizon HUD immediately so the Cesium orbital pull-back is visible
      setHorizonVisible(false);
      setHorizonScrubTime(null);
    }
    setViewMode(next);
  };

  const handleViewerReady = useCallback((viewer: Cesium.Viewer | null) => {
    setCesiumViewer(viewer);
  }, []);

  // Shared center azimuth between Sun and Moon at sunset so Cesium & Horizon HUD align identically
  const horizonCenterAzDeg = useMemo(() => {
    const geom = analysis.ephemeris.atSunEvent ?? analysis.ephemeris.atBestTime;
    if (!geom) return crescentType === 'evening' ? 270 : 90;
    return (geom.sun.azimuth + geom.dazSigned * 0.45 + 360) % 360;
  }, [analysis.ephemeris.atSunEvent, analysis.ephemeris.atBestTime, crescentType]);

  // In Horizon mode, Cesium's real Sun follows the live time scrubber (starting at exact sunset!)
  const activeGlobeTime =
    viewMode === 'horizon'
      ? (horizonScrubTime ?? analysis.ephemeris.sunsetOrSunrise ?? globeMoment.time)
      : globeMoment.time;

  return (
    <div className="app-shell" data-theme={redLightMode ? 'redlight' : 'observatory'}>
      <TopBar
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        hijriYear={hijriYear}
        hijriMonth={hijriMonth}
        hijriInfo={hijriInfo}
        onHijriChange={handleHijriChange}
        dateStr={dateStr}
        onDateChange={setDateStr}
        criterion={criterion}
        onCriterionChange={setCriterion}
        crescentType={crescentType}
        onCrescentTypeChange={setCrescentType}
        redLightMode={redLightMode}
        onToggleRedLight={() => setRedLightMode((v) => !v)}
        onSelectLocation={handleSelectLocation}
      />

      <main className="workspace">
        <section className="viewport-pane" aria-label="Observatorium-Ansicht">
          <div className="globe-layer">
            <GlobeView
              grid={grid}
              gridLoading={gridLoading}
              selectedLocation={effectiveLocation}
              onSelectLocation={(loc) => handleSelectLocation(loc, false)}
              basemap={basemap}
              onBasemapChange={setBasemap}
              overlayOpacity={overlayOpacity}
              onOverlayOpacityChange={setOverlayOpacity}
              flyToTrigger={flyToTrigger}
              globeTime={activeGlobeTime}
              redLightMode={redLightMode}
              cameraMode={viewMode}
              flightMode={flightMode}
              onFlightModeChange={setFlightMode}
              horizonCenterAzDeg={horizonCenterAzDeg}
              horizonCovered={horizonVisible}
              onDiveReady={() => setHorizonVisible(true)}
              onViewerReady={handleViewerReady}
            />
            {!horizonVisible && (
              <LegendBar
                criterion={criterion}
                grid={grid}
                globeTime={globeMoment.time}
                globeTimeLabelDe={globeMoment.labelDe}
              />
            )}
          </div>

          <div
            className={`horizon-overlay ${horizonVisible ? 'is-visible' : ''}`}
            aria-hidden={!horizonVisible}
          >
            <HorizonSkyView
              analysis={analysis}
              location={effectiveLocation}
              atmosphere={atmosphere}
              redLightMode={redLightMode}
              isVisible={horizonVisible}
              cesiumViewer={cesiumViewer}
              horizonCenterAzDeg={horizonCenterAzDeg}
              onScrubTimeChange={setHorizonScrubTime}
              onBackToGlobe={() => handleViewModeChange('globe')}
            />
          </div>
        </section>

        <SightingInspector
          location={effectiveLocation}
          analysis={analysis}
          guide={guide}
          weather={weather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          activeCriterion={criterion}
          viewMode={viewMode}
          onCriterionChange={setCriterion}
          onToggleView={() =>
            handleViewModeChange(viewMode === 'globe' ? 'horizon' : 'globe')
          }
          onSelectPreset={(preset) => handleSelectLocation(preset, true)}
        />
      </main>
    </div>
  );
}
