import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type * as Cesium from 'cesium';
import * as Astronomy from 'astronomy-engine';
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
import { computeCelestialGeometry } from './core/ephemeris';
import { getHijriMonthConjunction, gregorianToHijri } from './core/hijri';
import { fetchWeatherForSighting } from './core/weather';
import {
  buildLocalizedGuide,
  localizeLocationName,
  useI18n,
} from './i18n';
import {
  distanceKmBetween,
  getStationName,
  LIVE_CAMERA_STATIONS,
  LiveCameraStation,
} from './core/liveCameras';
import { fetchNearbyWindyWebcams } from './core/windyWebcams';
import { BasemapStyle, FlightMode, GlobeView } from './components/GlobeView';
import { HorizonSkyView } from './components/HorizonSkyView';
import { TopBar, ViewMode } from './components/TopBar';
import { SightingInspector } from './components/SightingInspector';
import { LegendBar } from './components/LegendBar';
import { LiveFeedPip } from './components/LiveFeedPip';
import { OnboardingTour } from './components/OnboardingTour';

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
  const liveParam = params.get('live') === '1';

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
    livePipOpen: liveParam,
    location,
  };
}

export function App() {
  const { locale, t } = useI18n();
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
  const [showGlobeClouds, setShowGlobeClouds] = useState(false);
  const [cloudOpacity, setCloudOpacity] = useState(0.55);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [nearbyWindyStations, setNearbyWindyStations] = useState<LiveCameraStation[]>([]);
  const [livePipOpen, setLivePipOpen] = useState(false);
  const [activeFeedIdx, setActiveFeedIdx] = useState(0);
  const [liveClockMode, setLiveClockMode] = useState(initial.livePipOpen);
  const [liveClockNow, setLiveClockNow] = useState<Date>(() => new Date());
  const [cesiumViewer, setCesiumViewer] = useState<Cesium.Viewer | null>(null);
  const [horizonScrubTime, setHorizonScrubTime] = useState<Date | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  // Auto-launch guided onboarding once for first-time visitors (dismissible anytime with X)
  useEffect(() => {
    try {
      const done = window.localStorage.getItem('moonalizer_onboarding_v1');
      if (done === 'done') return;
    } catch {
      // Ignore storage errors
    }
    const timer = window.setTimeout(() => {
      setTourStep(0);
      setTourOpen(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  const handleCloseTour = useCallback(() => {
    setTourOpen(false);
    try {
      window.localStorage.setItem('moonalizer_onboarding_v1', 'done');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleStartTour = useCallback(() => {
    setSheetOpen(true);
    setTourStep(0);
    setTourOpen(true);
  }, []);

  // Keep 3D globe real-time terminator fresh when liveClockMode is active
  useEffect(() => {
    if (!liveClockMode) return;
    setLiveClockNow(new Date());
    const id = window.setInterval(() => setLiveClockNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, [liveClockMode]);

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
    params.set('lang', locale);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [dateStr, criterion, viewMode, location, locale]);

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

  // Fetch nearby Windy webcams ONLY in Horizon mode within 50 km (uses /api/webcams in prod, .env.local in dev)
  const NEARBY_CAMERA_RADIUS_KM = 50;
  useEffect(() => {
    if (viewMode !== 'horizon') {
      setNearbyWindyStations([]);
      return;
    }
    const controller = new AbortController();
    fetchNearbyWindyWebcams(
      location.lat,
      location.lon,
      NEARBY_CAMERA_RADIUS_KM,
      25,
      controller.signal,
    )
      .then((list) => {
        setNearbyWindyStations(list);
        setActiveFeedIdx(0);
      })
      .catch(() => {
        // Ignore aborted or offline fetches
      });
    return () => controller.abort();
  }, [viewMode, location.lat, location.lon]);

  // Nearby live feeds for the current Horizon observation site (<= 50 km): curated first, then distance-sorted Windy cams
  const horizonLiveFeeds = useMemo<LiveCameraStation[]>(() => {
    const curatedNearby = LIVE_CAMERA_STATIONS.map((s) => ({
      station: s,
      km: distanceKmBetween(location.lat, location.lon, s.lat, s.lon),
    }))
      .filter((x) => x.km <= NEARBY_CAMERA_RADIUS_KM)
      .sort((a, b) => a.km - b.km)
      .map((x) => x.station);

    return [...curatedNearby, ...nearbyWindyStations];
  }, [location.lat, location.lon, nearbyWindyStations]);

  const effectiveLocation = useMemo<ObserverLocation>(
    () => ({
      ...location,
      name: localizeLocationName(location, t),
      elevationMeters:
        location.elevationMeters ?? weather?.elevationMeters ?? 0,
    }),
    [location, weather?.elevationMeters, t],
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

  // Fetch Open-Meteo weather for the live/scrubbed hour in Live mode, or local best-time hour in Sighting mode
  const targetWeatherMs = useMemo(() => {
    if (liveClockMode) {
      const liveDate = horizonScrubTime ?? liveClockNow;
      return Math.round(liveDate.getTime() / 3600000) * 3600000;
    }
    return (
      analysis.ephemeris.bestTime?.getTime() ??
      analysis.ephemeris.sunsetOrSunrise?.getTime() ??
      null
    );
  }, [
    liveClockMode,
    horizonScrubTime,
    liveClockNow,
    analysis.ephemeris.bestTime,
    analysis.ephemeris.sunsetOrSunrise,
  ]);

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

  // Live Moon geometry when "Jetzt" / 24h Live mode is active so Inspector matches real-time sky
  const liveGuideGeom = useMemo(() => {
    if (!liveClockMode) return null;
    const activeTime = horizonScrubTime ?? liveClockNow;
    const observer = new Astronomy.Observer(
      effectiveLocation.lat,
      effectiveLocation.lon,
      effectiveLocation.elevationMeters ?? 0,
    );
    return computeCelestialGeometry(activeTime, observer, atmosphere);
  }, [liveClockMode, horizonScrubTime, liveClockNow, effectiveLocation, atmosphere]);

  const guide = useMemo(
    () => buildLocalizedGuide(analysis, weather, t, liveGuideGeom),
    [analysis, weather, t, liveGuideGeom],
  );

  const handleHijriChange = (year: number, month: number) => {
    setLiveClockMode(false);
    setHijriYear(year);
    setHijriMonth(month);
    const info = getHijriMonthConjunction(year, month);
    setDateStr(info.candidateDates[0]);
  };

  const handleDateChange = (nextDate: string, preserveLiveMode = false) => {
    if (!preserveLiveMode) {
      setLiveClockMode(false);
    }
    // Keep the selected Hijri sighting month intact when switching between its 3 candidate evenings
    // (Evening 1 is always the 29th of the preceding month, e.g. 09.12.2026 for Rajab 1448!)
    if (!hijriInfo.candidateDates.includes(nextDate)) {
      const h = gregorianToHijri(new Date(`${nextDate}T12:00:00Z`));
      setHijriYear(h.year);
      setHijriMonth(h.month);
    }
    setDateStr(nextDate);
  };

  const handleEnableLiveNow = useCallback(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const h = gregorianToHijri(now);
    setHijriYear(h.year);
    setHijriMonth(h.month);
    setDateStr(todayStr);
    setLiveClockNow(now);
    setLiveClockMode(true);
  }, []);

  const handleSelectLocation = (loc: ObserverLocation, flyTo = false) => {
    setLocation(loc);
    setActiveFeedIdx(0);
    if (flyTo) {
      setFlyToTrigger((n) => n + 1);
    }
  };

  const globeMoment = useMemo(() => {
    if (liveClockMode) {
      return {
        time: liveClockNow,
        label: 'LIVE',
      };
    }
    const info = CRITERIA[criterion];
    if (info.evaluationMoment === 'sun-event') {
      return {
        time: analysis.ephemeris.sunsetOrSunrise ?? analysis.ephemeris.bestTime ?? null,
        label: crescentType === 'evening' ? t.legend.sunset : t.legend.sunrise,
      };
    }
    return {
      time: analysis.ephemeris.bestTime ?? analysis.ephemeris.sunsetOrSunrise ?? null,
      label: analysis.ephemeris.bestTime
        ? t.legend.bestTime
        : crescentType === 'evening'
          ? t.legend.sunset
          : t.legend.sunrise,
    };
  }, [
    liveClockMode,
    liveClockNow,
    criterion,
    crescentType,
    analysis.ephemeris.bestTime,
    analysis.ephemeris.sunsetOrSunrise,
    t,
  ]);

  // Keep Live Panel off by default; close automatically if leaving Horizon or no feeds exist
  useEffect(() => {
    if (viewMode !== 'horizon' || horizonLiveFeeds.length === 0) {
      setLivePipOpen(false);
    }
  }, [viewMode, horizonLiveFeeds.length]);

  const handleJumpToCamera = useCallback(
    (station: LiveCameraStation) => {
      setLocation({
        lat: station.lat,
        lon: station.lon,
        elevationMeters: station.elevationMeters || undefined,
        name: getStationName(station, locale),
      });
      setActiveFeedIdx(0);
      setLivePipOpen(true);
    },
    [locale],
  );

  const activeHorizonStation =
    horizonLiveFeeds[Math.min(activeFeedIdx, Math.max(0, horizonLiveFeeds.length - 1))] ?? null;

  const handleViewModeChange = (next: ViewMode) => {
    if (next === 'globe') {
      // Fade out Horizon HUD & PiP immediately so the Cesium orbital pull-back is clean
      setHorizonVisible(false);
      setLivePipOpen(false);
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

  // In Horizon mode, Cesium's real Sun follows the live time scrubber (starting at Now in Live mode, or Sunset in sighting mode)
  const activeGlobeTime =
    viewMode === 'horizon'
      ? (horizonScrubTime ?? (liveClockMode ? liveClockNow : analysis.ephemeris.sunsetOrSunrise) ?? globeMoment.time)
      : globeMoment.time;

  return (
    <div className="app-shell" data-theme="observatory">
      <main
        className={`stage-root ${!sheetOpen ? 'is-sheet-collapsed' : ''}`}
        aria-label="Moonalizer 3D-Observatorium"
      >
        <GlobeView
          grid={grid}
          gridLoading={gridLoading}
          selectedLocation={effectiveLocation}
          onSelectLocation={(loc) => handleSelectLocation(loc, false)}
          basemap={basemap}
          overlayOpacity={overlayOpacity}
          showGlobeClouds={showGlobeClouds}
          cloudOpacity={cloudOpacity}
          flyToTrigger={flyToTrigger}
          globeTime={activeGlobeTime}
          cameraMode={viewMode}
          flightMode={flightMode}
          horizonCenterAzDeg={horizonCenterAzDeg}
          horizonCovered={horizonVisible}
          onDiveReady={() => setHorizonVisible(true)}
          onViewerReady={handleViewerReady}
        />

        <div
          className={`horizon-overlay ${horizonVisible ? 'is-visible' : ''}`}
          aria-hidden={!horizonVisible}
        >
          <HorizonSkyView
            analysis={analysis}
            location={effectiveLocation}
            atmosphere={atmosphere}
            weather={weather}
            isVisible={horizonVisible}
            cesiumViewer={cesiumViewer}
            horizonCenterAzDeg={horizonCenterAzDeg}
            onScrubTimeChange={setHorizonScrubTime}
            onBackToGlobe={() => handleViewModeChange('globe')}
            nearbyFeedCount={horizonLiveFeeds.length}
            livePipOpen={livePipOpen}
            onToggleLivePip={() => setLivePipOpen((prev) => !prev)}
            liveClockMode={liveClockMode}
            cameraFacingAzDeg={activeHorizonStation?.facingAzimuthDeg}
            onEnableLiveNow={handleEnableLiveNow}
            onExitLiveClock={() => setLiveClockMode(false)}
            hijriYear={hijriYear}
            hijriMonth={hijriMonth}
            hijriInfo={hijriInfo}
            dateStr={dateStr}
            onHijriChange={handleHijriChange}
            onDateChange={handleDateChange}
          />
        </div>

        <TopBar
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          criterion={criterion}
          onCriterionChange={setCriterion}
          crescentType={crescentType}
          onCrescentTypeChange={setCrescentType}
          flightMode={flightMode}
          onFlightModeChange={setFlightMode}
          basemap={basemap}
          onBasemapChange={setBasemap}
          overlayOpacity={overlayOpacity}
          onOverlayOpacityChange={setOverlayOpacity}
          showGlobeClouds={showGlobeClouds}
          onToggleGlobeClouds={() => setShowGlobeClouds((v) => !v)}
          cloudOpacity={cloudOpacity}
          onCloudOpacityChange={setCloudOpacity}
          sheetOpen={sheetOpen}
          onToggleSheet={() => setSheetOpen((v) => !v)}
          onStartTour={handleStartTour}
        />

        {horizonVisible && livePipOpen && horizonLiveFeeds.length > 0 && (
          <LiveFeedPip
            stations={horizonLiveFeeds}
            activeIndex={activeFeedIdx}
            currentLocation={effectiveLocation}
            onSelectIndex={setActiveFeedIdx}
            onJumpToStation={handleJumpToCamera}
            dateStr={dateStr}
            isLiveClockSynced={liveClockMode}
            onSyncNow={handleEnableLiveNow}
            onClose={() => setLivePipOpen(false)}
          />
        )}

        {!horizonVisible && (
          <LegendBar
            criterion={criterion}
            grid={grid}
            globeTime={globeMoment.time}
            globeTimeLabel={globeMoment.label}
          />
        )}

        <SightingInspector
          location={effectiveLocation}
          hijriYear={hijriYear}
          hijriMonth={hijriMonth}
          hijriInfo={hijriInfo}
          dateStr={dateStr}
          onHijriChange={handleHijriChange}
          onDateChange={handleDateChange}
          analysis={analysis}
          guide={guide}
          weather={weather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          activeCriterion={criterion}
          viewMode={viewMode}
          sheetOpen={sheetOpen}
          onToggleSheet={() => setSheetOpen((v) => !v)}
          onCriterionChange={setCriterion}
          onToggleView={() =>
            handleViewModeChange(viewMode === 'globe' ? 'horizon' : 'globe')
          }
          onSelectLocation={handleSelectLocation}
          liveClockMode={liveClockMode}
          onEnableLiveNow={handleEnableLiveNow}
        />

        <OnboardingTour
          isOpen={tourOpen}
          stepIndex={tourStep}
          onStepChange={setTourStep}
          onClose={handleCloseTour}
          viewMode={viewMode}
          horizonVisible={horizonVisible}
          onRequestViewMode={handleViewModeChange}
          onEnsureSheetOpen={() => setSheetOpen(true)}
        />
      </main>
    </div>
  );
}
