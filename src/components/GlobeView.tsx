import { useEffect, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { GridComputationResult, ObserverLocation } from '../core/types';
import { renderGridToContourCanvas } from '../core/grid';
import { getSubsolarPoint } from '../core/ephemeris';

export type BasemapStyle = 'satellite' | 'dark';
export type FlightMode = 'direct' | 'orbit';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Computes a unit `up` vector strictly orthogonal to `direction`, closest to `desiredUp`.
 */
function orthonormalUp(
  direction: Cesium.Cartesian3,
  desiredUp: Cesium.Cartesian3,
): Cesium.Cartesian3 {
  const dir = Cesium.Cartesian3.normalize(direction, new Cesium.Cartesian3());
  const dot = Cesium.Cartesian3.dot(desiredUp, dir);
  const proj = Cesium.Cartesian3.multiplyByScalar(dir, dot, new Cesium.Cartesian3());
  const perp = Cesium.Cartesian3.subtract(desiredUp, proj, new Cesium.Cartesian3());
  if (Cesium.Cartesian3.magnitudeSquared(perp) < 1e-6) {
    const fallback = Cesium.Cartesian3.cross(dir, Cesium.Cartesian3.UNIT_X, new Cesium.Cartesian3());
    return Cesium.Cartesian3.normalize(fallback, fallback);
  }
  return Cesium.Cartesian3.normalize(perp, perp);
}

/**
 * Computes the orbital limb vantage point where the selected city lies directly on Earth's silhouette
 * with the real Sun glowing right behind it on the horizon.
 */
function computeLimbPose(
  lat: number,
  lon: number,
  sunTime: Date,
  alignHorizonFlat: boolean,
): { destination: Cesium.Cartesian3; direction: Cesium.Cartesian3; up: Cesium.Cartesian3 } {
  const cityPos = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
  const cityUp = Cesium.Cartesian3.normalize(cityPos, new Cesium.Cartesian3());

  const sub = getSubsolarPoint(sunTime);
  const sunVec = Cesium.Cartesian3.normalize(
    Cesium.Cartesian3.fromDegrees(sub.lon, sub.lat, 0),
    new Cesium.Cartesian3(),
  );

  // Horizontal tangent vector at the city pointing strictly toward the Sun's azimuth
  // (guarantees the camera never dips below Earth's surface even after sunset at Best Time)
  const sunDotUp = Cesium.Cartesian3.dot(sunVec, cityUp);
  const sunProj = Cesium.Cartesian3.multiplyByScalar(cityUp, sunDotUp, new Cesium.Cartesian3());
  const sunTangent = Cesium.Cartesian3.subtract(sunVec, sunProj, new Cesium.Cartesian3());
  if (Cesium.Cartesian3.magnitudeSquared(sunTangent) < 1e-6) {
    // Edge case: Sun directly at zenith/nadir -> fall back to West tangent
    const west = Cesium.Cartesian3.cross(cityUp, Cesium.Cartesian3.UNIT_Z, new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(west, sunTangent);
  } else {
    Cesium.Cartesian3.normalize(sunTangent, sunTangent);
  }

  // Stand 22,500 km behind the city opposite the Sun, lifted slightly so the Sun peeks over the limb
  const backOffset = Cesium.Cartesian3.multiplyByScalar(
    sunTangent,
    -22500000,
    new Cesium.Cartesian3(),
  );
  const liftOffset = Cesium.Cartesian3.multiplyByScalar(
    cityUp,
    420000,
    new Cesium.Cartesian3(),
  );
  const destination = Cesium.Cartesian3.add(
    Cesium.Cartesian3.add(cityPos, backOffset, new Cesium.Cartesian3()),
    liftOffset,
    new Cesium.Cartesian3(),
  );

  // Aim at Earth's center so the whole planet frames nicely with city + Sun right on the edge
  const direction = Cesium.Cartesian3.normalize(
    Cesium.Cartesian3.negate(destination, new Cesium.Cartesian3()),
    new Cesium.Cartesian3(),
  );

  // Frame 3: Earth North-up (city + Sun on upper-left/right limb);
  // Frame 4: City Zenith-up (city + Sun rolled to 12 o'clock, Earth's horizon flat!)
  const desiredUp = alignHorizonFlat ? cityUp : Cesium.Cartesian3.UNIT_Z;
  const up = orthonormalUp(direction, desiredUp);

  return { destination, direction, up };
}

function flyToStep(
  viewer: Cesium.Viewer,
  options: Parameters<Cesium.Camera['flyTo']>[0],
): Promise<boolean> {
  return new Promise((resolve) => {
    if (viewer.isDestroyed()) {
      resolve(false);
      return;
    }
    viewer.camera.flyTo({
      ...options,
      complete: () => resolve(true),
      cancel: () => resolve(false),
    });
  });
}

/**
 * Renders a translucent day/twilight/night terminator mask + crisp sunset line
 * so the night side stays clearly readable without turning pitch black.
 */
function renderTerminatorCanvas(time: Date, width = 360, height = 180): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { lat: subLat, lon: subLon } = getSubsolarPoint(time);
  const sinSubLat = Math.sin(subLat * DEG2RAD);
  const cosSubLat = Math.cos(subLat * DEG2RAD);

  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let y = 0; y < height; y++) {
    const lat = 90 - ((y + 0.5) / height) * 180;
    const sinLat = Math.sin(lat * DEG2RAD);
    const cosLat = Math.cos(lat * DEG2RAD);

    for (let x = 0; x < width; x++) {
      const lon = -180 + ((x + 0.5) / width) * 360;
      const cosDLon = Math.cos((lon - subLon) * DEG2RAD);
      const sinAlt = Math.max(-1, Math.min(1, sinLat * sinSubLat + cosLat * cosSubLat * cosDLon));
      const altDeg = Math.asin(sinAlt) * RAD2DEG;
      const idx = (y * width + x) * 4;

      if (altDeg > 0.6) {
        // Full daylight: completely transparent
        data[idx + 3] = 0;
      } else if (altDeg >= -0.9) {
        // Crisp golden twilight/sunset boundary line
        const peak = 1 - Math.abs(altDeg + 0.15) / 0.75;
        data[idx] = 242;
        data[idx + 1] = 183;
        data[idx + 2] = 73;
        data[idx + 3] = Math.round(165 * Math.max(0.25, peak));
      } else if (altDeg >= -12) {
        // Civil & nautical twilight ramp (readable deep observatory navy)
        const t = (-0.9 - altDeg) / 11.1;
        data[idx] = 5;
        data[idx + 1] = 10;
        data[idx + 2] = 24;
        data[idx + 3] = Math.round(52 + t * 88);
      } else {
        // Astronomical night: translucent dark veil (continents & zones stay legible!)
        data[idx] = 4;
        data[idx + 1] = 8;
        data[idx + 2] = 20;
        data[idx + 3] = 140;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

interface GlobeViewProps {
  grid: GridComputationResult | null;
  gridLoading: boolean;
  selectedLocation: ObserverLocation;
  onSelectLocation: (loc: ObserverLocation) => void;
  basemap: BasemapStyle;
  onBasemapChange: (style: BasemapStyle) => void;
  overlayOpacity: number;
  onOverlayOpacityChange: (alpha: number) => void;
  flyToTrigger: number;
  globeTime: Date | null;
  redLightMode: boolean;
  cameraMode: 'globe' | 'horizon';
  flightMode: FlightMode;
  onFlightModeChange: (mode: FlightMode) => void;
  horizonCenterAzDeg: number;
  horizonCovered: boolean;
  onDiveReady: () => void;
  onViewerReady: (viewer: Cesium.Viewer | null) => void;
}

const BASEMAP_URLS: Record<BasemapStyle, { url: string; credit: string }> = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    credit: 'Esri World Imagery',
  },
  dark: {
    url: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
    credit: 'CARTO Dark Matter · OpenStreetMap',
  },
};

export function GlobeView({
  grid,
  gridLoading,
  selectedLocation,
  onSelectLocation,
  basemap,
  onBasemapChange,
  overlayOpacity,
  onOverlayOpacityChange,
  flyToTrigger,
  globeTime,
  redLightMode,
  cameraMode,
  flightMode,
  onFlightModeChange,
  horizonCenterAzDeg,
  horizonCovered,
  onDiveReady,
  onViewerReady,
}: GlobeViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const basemapLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const overlayLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const terminatorLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const pinEntityRef = useRef<Cesium.Entity | null>(null);
  const prevCameraModeRef = useRef<'globe' | 'horizon'>(cameraMode);
  const horizonCoveredRef = useRef(horizonCovered);
  horizonCoveredRef.current = horizonCovered;
  const flightTokenRef = useRef(0);
  const latestRef = useRef({
    selectedLocation,
    horizonCenterAzDeg,
    overlayOpacity,
    globeTime,
    grid,
    flightMode,
  });
  latestRef.current = {
    selectedLocation,
    horizonCenterAzDeg,
    overlayOpacity,
    globeTime,
    grid,
    flightMode,
  };
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;
  const onDiveReadyRef = useRef(onDiveReady);
  onDiveReadyRef.current = onDiveReady;
  const onViewerReadyRef = useRef(onViewerReady);
  onViewerReadyRef.current = onViewerReady;

  const [webglError, setWebglError] = useState<string | null>(null);

  // Initialize CesiumJS Viewer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN as string | undefined;
    if (ionToken) {
      Cesium.Ion.defaultAccessToken = ionToken;
    }

    let viewer: Cesium.Viewer;
    try {
      viewer = new Cesium.Viewer(container, {
        animation: false,
        timeline: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        selectionIndicator: false,
        creditContainer: document.createElement('div'),
        baseLayer: false,
        requestRenderMode: false,
      });
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'WebGL konnte nicht initialisiert werden.',
      );
      return;
    }

    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#060911');
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#0b1322');
    // Use our own translucent solar terminator layer instead of Cesium's pitch-black lighting
    viewer.scene.globe.enableLighting = false;
    viewer.scene.globe.showGroundAtmosphere = true;
    viewer.clock.shouldAnimate = false;
    if (viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.show = true;
    }

    // Optional Cesium World Terrain if user configured a free Ion token
    if (ionToken) {
      Cesium.createWorldTerrainAsync()
        .then((terrain) => {
          if (!viewer.isDestroyed()) {
            viewer.terrainProvider = terrain;
          }
        })
        .catch(() => {
          // Silently fall back to ellipsoid
        });
    }

    // Initial camera: orbit view, or ground horizon if opened directly via ?view=horizon
    viewer.scene.screenSpaceCameraController.enableInputs = cameraMode !== 'horizon';
    if (cameraMode === 'horizon') {
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          selectedLocation.lon,
          selectedLocation.lat,
          Math.max(450, (selectedLocation.elevationMeters ?? 0) + 400),
        ),
        orientation: {
          heading: Cesium.Math.toRadians(horizonCenterAzDeg),
          pitch: Cesium.Math.toRadians(5),
          roll: 0,
        },
      });
    } else {
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(15, 22, 17500000),
      });
    }

    // Click anywhere on the globe to inspect location (only in globe mode so horizon panning doesn't relocate)
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
      if (prevCameraModeRef.current === 'horizon') return;
      const cartesian = viewer.camera.pickEllipsoid(
        movement.position,
        viewer.scene.globe.ellipsoid,
      );
      if (!cartesian) return;
      const carto = Cesium.Cartographic.fromCartesian(cartesian);
      const lat = Number(Cesium.Math.toDegrees(carto.latitude).toFixed(4));
      const lon = Number(Cesium.Math.toDegrees(carto.longitude).toFixed(4));
      onSelectRef.current({ lat, lon });
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    viewerRef.current = viewer;
    onViewerReadyRef.current(viewer);

    return () => {
      handler.destroy();
      onViewerReadyRef.current(null);
      if (!viewer.isDestroyed()) {
        viewer.destroy();
      }
      viewerRef.current = null;
      basemapLayerRef.current = null;
      overlayLayerRef.current = null;
      terminatorLayerRef.current = null;
      pinEntityRef.current = null;
    };
  }, []);

  // Swap basemap tiles cleanly
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const layers = viewer.imageryLayers;
    if (basemapLayerRef.current) {
      layers.remove(basemapLayerRef.current, true);
      basemapLayerRef.current = null;
    }

    const cfg = BASEMAP_URLS[basemap];
    const provider = new Cesium.UrlTemplateImageryProvider({
      url: cfg.url,
      credit: cfg.credit,
      maximumLevel: 18,
    });
    const layer = layers.addImageryProvider(provider, 0);
    layer.brightness = basemap === 'satellite' ? 0.78 : 0.92;
    layer.contrast = 1.08;
    layer.saturation = basemap === 'satellite' ? 0.85 : 0.9;
    basemapLayerRef.current = layer;
  }, [basemap]);

  // Update visibility contour overlay on the globe when grid changes
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || !grid) return;

    const canvas = renderGridToContourCanvas(grid, 1440, 480);
    const dataUrl = canvas.toDataURL('image/png');

    const layers = viewer.imageryLayers;
    if (overlayLayerRef.current) {
      layers.remove(overlayLayerRef.current, true);
      overlayLayerRef.current = null;
    }

    const provider = new Cesium.SingleTileImageryProvider({
      url: dataUrl,
      tileWidth: 1440,
      tileHeight: 480,
      rectangle: Cesium.Rectangle.fromDegrees(
        grid.lonMin,
        grid.latMin,
        grid.lonMax,
        grid.latMax,
      ),
    });

    // Place visibility contours right above basemap (index 1), beneath the terminator line
    const insertIdx = Math.min(1, layers.length);
    const layer = layers.addImageryProvider(provider, insertIdx);
    layer.alpha = overlayOpacity;
    overlayLayerRef.current = layer;
  }, [grid]);

  // Update translucent solar terminator & dusk line for the selected city's evaluation moment
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const targetDate = globeTime ?? (grid ? new Date(`${grid.dateStr}T17:30:00Z`) : null);
    if (!targetDate) return;

    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(targetDate.toISOString());

    const layers = viewer.imageryLayers;
    if (terminatorLayerRef.current) {
      layers.remove(terminatorLayerRef.current, true);
      terminatorLayerRef.current = null;
    }

    const termCanvas = renderTerminatorCanvas(targetDate, 360, 180);
    const termProvider = new Cesium.SingleTileImageryProvider({
      url: termCanvas.toDataURL('image/png'),
      tileWidth: 360,
      tileHeight: 180,
      rectangle: Cesium.Rectangle.MAX_VALUE,
    });
    const termLayer = layers.addImageryProvider(termProvider);
    termLayer.alpha = cameraMode === 'horizon' ? 0 : 1;
    terminatorLayerRef.current = termLayer;
  }, [globeTime, grid?.dateStr, cameraMode]);

  // Update overlay & terminator visibility + Cesium moon sprite visibility per mode
  useEffect(() => {
    const viewer = viewerRef.current;
    if (overlayLayerRef.current) {
      overlayLayerRef.current.alpha = cameraMode === 'horizon' ? 0 : overlayOpacity;
    }
    if (terminatorLayerRef.current) {
      terminatorLayerRef.current.alpha = cameraMode === 'horizon' ? 0 : 1;
    }
    if (viewer && !viewer.isDestroyed()) {
      // Disable all globe drag/zoom/tilt inputs in Horizon mode so the observer's exact position stays locked
      viewer.scene.screenSpaceCameraController.enableInputs = cameraMode !== 'horizon';
      // Hide Cesium's low-res moon sprite in Horizon mode since our HUD renders the crisp bright-limb crescent
      if (viewer.scene.moon) {
        viewer.scene.moon.show = cameraMode !== 'horizon';
      }
      viewer.useDefaultRenderLoop = true;
    }
  }, [overlayOpacity, cameraMode]);

  // Reposition camera cleanly when user switches city while already in Horizon mode
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || cameraMode !== 'horizon' || !horizonCovered) return;
    const groundHeight = Math.max(450, (selectedLocation.elevationMeters ?? 0) + 400);
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(
        selectedLocation.lon,
        selectedLocation.lat,
        groundHeight,
      ),
      orientation: {
        heading: Cesium.Math.toRadians(horizonCenterAzDeg),
        pitch: Cesium.Math.toRadians(5),
        roll: 0,
      },
    });
  }, [
    cameraMode,
    horizonCovered,
    selectedLocation.lat,
    selectedLocation.lon,
    selectedLocation.elevationMeters,
    horizonCenterAzDeg,
  ]);

  // Choreographed 4-stage transition:
  // Globe -> Horizon: (1) Pull back -> (2) Orbit to Sun-limb -> (3) Roll horizon to 12 o'clock -> (4) Dive & cross-fade
  // Horizon -> Globe: (1) Pull back to 12 o'clock limb -> (2) Roll & orbit back over city (North-up)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const prevMode = prevCameraModeRef.current;
    prevCameraModeRef.current = cameraMode;
    if (prevMode === cameraMode) return;

    const token = ++flightTokenRef.current;
    const isActive = () => flightTokenRef.current === token && !viewer.isDestroyed();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    viewer.useDefaultRenderLoop = true;
    viewer.camera.cancelFlight();

    const {
      selectedLocation: loc,
      horizonCenterAzDeg: azDeg,
      overlayOpacity: opacity,
      globeTime: gTime,
      grid: currentGrid,
      flightMode: activeFlightMode,
    } = latestRef.current;

    const groundHeight = Math.max(450, (loc.elevationMeters ?? 0) + 400);
    const sunTime =
      gTime ?? (currentGrid ? new Date(`${currentGrid.dateStr}T17:30:00Z`) : new Date());

    if (cameraMode === 'horizon') {
      if (reducedMotion) {
        if (overlayLayerRef.current) overlayLayerRef.current.alpha = 0;
        if (terminatorLayerRef.current) terminatorLayerRef.current.alpha = 0;
        viewer.camera.setView({
          destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, groundHeight),
          orientation: {
            heading: Cesium.Math.toRadians(azDeg),
            pitch: Cesium.Math.toRadians(5),
            roll: 0,
          },
        });
        onDiveReadyRef.current();
        return;
      }

      (async () => {
        if (activeFlightMode === 'direct') {
          // Controlled helicopter landing:
          // Stage 1: Decelerate from orbit down to ~18 km over the city so satellite landmarks sharpen
          if (overlayLayerRef.current) overlayLayerRef.current.alpha = 0;
          if (terminatorLayerRef.current) terminatorLayerRef.current.alpha = 0;

          const approachHeight = Math.max(18000, (loc.elevationMeters ?? 0) + 18000);
          const okApproach = await flyToStep(viewer, {
            destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, approachHeight),
            orientation: {
              heading: Cesium.Math.toRadians(azDeg),
              pitch: Cesium.Math.toRadians(-72),
              roll: 0,
            },
            duration: 2.0,
            easingFunction: Cesium.EasingFunction.CUBIC_OUT,
          });
          if (!okApproach || !isActive()) return;

          // Stage 2: Gentle helicopter descent (18 km -> 1.5 km) while pitching up to survey city & western landmarks
          const hoverHeight = Math.max(1500, (loc.elevationMeters ?? 0) + 1200);
          const okHover = await flyToStep(viewer, {
            destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, hoverHeight),
            orientation: {
              heading: Cesium.Math.toRadians(azDeg),
              pitch: Cesium.Math.toRadians(-14),
              roll: 0,
            },
            duration: 2.2,
            easingFunction: Cesium.EasingFunction.SINUSOIDAL_IN_OUT,
          });
          if (!okHover || !isActive()) return;

          // Stage 3: Settle gently onto the horizon (+5° pitch -> coastline bottom third, sky & Sun upper two-thirds)
          const okSettle = await flyToStep(viewer, {
            destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, groundHeight),
            orientation: {
              heading: Cesium.Math.toRadians(azDeg),
              pitch: Cesium.Math.toRadians(5),
              roll: 0,
            },
            duration: 1.35,
            easingFunction: Cesium.EasingFunction.CUBIC_OUT,
          });
          if (okSettle && isActive()) {
            onDiveReadyRef.current();
          }
          return;
        }

        // Orbit course: (1) Pull back -> (2) Orbit to Sun-limb -> (3) Roll to 12 o'clock -> (4) Controlled descent
        const camHeight = viewer.camera.positionCartographic?.height ?? 0;
        if (camHeight < 13500000) {
          const ok1 = await flyToStep(viewer, {
            destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, 16500000),
            orientation: {
              heading: 0,
              pitch: -Cesium.Math.PI_OVER_TWO,
              roll: 0,
            },
            duration: 0.65,
            easingFunction: Cesium.EasingFunction.SINUSOIDAL_IN_OUT,
          });
          if (!ok1 || !isActive()) return;
        }

        const limbNorthUp = computeLimbPose(loc.lat, loc.lon, sunTime, false);
        const ok2 = await flyToStep(viewer, {
          destination: limbNorthUp.destination,
          orientation: {
            direction: limbNorthUp.direction,
            up: limbNorthUp.up,
          },
          duration: 1.3,
          easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
        });
        if (!ok2 || !isActive()) return;

        const limbHorizonFlat = computeLimbPose(loc.lat, loc.lon, sunTime, true);
        const ok3 = await flyToStep(viewer, {
          destination: limbHorizonFlat.destination,
          orientation: {
            direction: limbHorizonFlat.direction,
            up: limbHorizonFlat.up,
          },
          duration: 1.1,
          easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
        });
        if (!ok3 || !isActive()) return;

        if (overlayLayerRef.current) overlayLayerRef.current.alpha = 0;
        if (terminatorLayerRef.current) terminatorLayerRef.current.alpha = 0;

        const ok4 = await flyToStep(viewer, {
          destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, groundHeight),
          orientation: {
            heading: Cesium.Math.toRadians(azDeg),
            pitch: Cesium.Math.toRadians(5),
            roll: 0,
          },
          duration: 1.9,
          easingFunction: Cesium.EasingFunction.CUBIC_OUT,
        });
        if (ok4 && isActive()) {
          onDiveReadyRef.current();
        }
      })();

      return;
    }

    // Returning from Horizon -> Globe:
    if (reducedMotion) {
      if (overlayLayerRef.current) overlayLayerRef.current.alpha = opacity;
      if (terminatorLayerRef.current) terminatorLayerRef.current.alpha = 1;
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, 10500000),
        orientation: {
          heading: 0,
          pitch: -Cesium.Math.PI_OVER_TWO,
          roll: 0,
        },
      });
      return;
    }

    (async () => {
      if (activeFlightMode === 'direct') {
        const liftHeight = Math.max(25000, (loc.elevationMeters ?? 0) + 25000);
        const okLift = await flyToStep(viewer, {
          destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, liftHeight),
          orientation: {
            heading: Cesium.Math.toRadians(azDeg),
            pitch: Cesium.Math.toRadians(-68),
            roll: 0,
          },
          duration: 1.15,
          easingFunction: Cesium.EasingFunction.SINUSOIDAL_IN_OUT,
        });
        if (!okLift || !isActive()) return;

        if (overlayLayerRef.current) overlayLayerRef.current.alpha = opacity;
        if (terminatorLayerRef.current) terminatorLayerRef.current.alpha = 1;

        await flyToStep(viewer, {
          destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, 8500000),
          orientation: {
            heading: 0,
            pitch: -Cesium.Math.PI_OVER_TWO,
            roll: 0,
          },
          duration: 1.45,
          easingFunction: Cesium.EasingFunction.CUBIC_OUT,
        });
        return;
      }

      const limbHorizonFlat = computeLimbPose(loc.lat, loc.lon, sunTime, true);
      const okBack1 = await flyToStep(viewer, {
        destination: limbHorizonFlat.destination,
        orientation: {
          direction: limbHorizonFlat.direction,
          up: limbHorizonFlat.up,
        },
        duration: 0.95,
        easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
      });
      if (!okBack1 || !isActive()) return;

      if (overlayLayerRef.current) overlayLayerRef.current.alpha = opacity;
      if (terminatorLayerRef.current) terminatorLayerRef.current.alpha = 1;

      await flyToStep(viewer, {
        destination: Cesium.Cartesian3.fromDegrees(loc.lon, loc.lat, 9500000),
        orientation: {
          heading: 0,
          pitch: -Cesium.Math.PI_OVER_TWO,
          roll: 0,
        },
        duration: 1.15,
        easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
      });
    })();
  }, [cameraMode]);

  // Update selected observer marker
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    if (pinEntityRef.current) {
      viewer.entities.remove(pinEntityRef.current);
      pinEntityRef.current = null;
    }

    const pos = Cesium.Cartesian3.fromDegrees(
      selectedLocation.lon,
      selectedLocation.lat,
      0,
    );

    pinEntityRef.current = viewer.entities.add({
      position: pos,
      point: {
        pixelSize: 11,
        color: Cesium.Color.fromCssColorString(redLightMode ? '#ff3b30' : '#f5b942'),
        outlineColor: Cesium.Color.fromCssColorString('#060911'),
        outlineWidth: 2.5,
      },
      label: selectedLocation.name
        ? {
            text: selectedLocation.name,
            font: '500 13px "Space Grotesk", sans-serif',
            fillColor: Cesium.Color.fromCssColorString('#f4f6fa'),
            outlineColor: Cesium.Color.fromCssColorString('#060911'),
            outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, -18),
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          }
        : undefined,
    });
  }, [selectedLocation, redLightMode]);

  // Smooth fly-to when triggered (search or GPS or preset) — only while in globe mode
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || flyToTrigger === 0 || cameraMode !== 'globe') return;

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        selectedLocation.lon,
        selectedLocation.lat,
        8500000,
      ),
      duration: 1.4,
    });
  }, [flyToTrigger, selectedLocation.lat, selectedLocation.lon, cameraMode]);

  if (webglError) {
    return (
      <div className="globe-fallback" role="alert">
        <h3>3D-Globus nicht verfügbar</h3>
        <p>{webglError}</p>
        <p>Wechsle oben auf die Horizont-Ansicht, um alle Berechnungen ohne WebGL zu nutzen.</p>
      </div>
    );
  }

  return (
    <div className={`globe-stage ${redLightMode ? 'is-redlight' : ''}`}>
      <div ref={containerRef} className="cesium-mount" />

      {cameraMode === 'globe' && (
        <div className="globe-hud-toolbar" aria-label="Globus-Steuerung">
          <div className="basemap-switch" role="group" aria-label="Flugkurs beim Übergang">
            <button
              type="button"
              className={`chip-toggle ${flightMode === 'direct' ? 'is-active' : ''}`}
              onClick={() => onFlightModeChange('direct')}
              title="Kontrollierte Hubschrauber-Landung über die Stadt zum Horizont (Satellitenbild & Landmarken sichtbar)"
            >
              Flug: Landung
            </button>
            <button
              type="button"
              className={`chip-toggle ${flightMode === 'orbit' ? 'is-active' : ''}`}
              onClick={() => onFlightModeChange('orbit')}
              title="Rauszoomen, um die Erde zur Sonne schwenken, auf 12 Uhr drehen, dann eintauchen"
            >
              Orbit
            </button>
          </div>

          <div className="basemap-switch" role="group" aria-label="Kartenstil">
            <button
              type="button"
              className={`chip-toggle ${basemap === 'satellite' ? 'is-active' : ''}`}
              onClick={() => onBasemapChange('satellite')}
            >
              Satellit
            </button>
            <button
              type="button"
              className={`chip-toggle ${basemap === 'dark' ? 'is-active' : ''}`}
              onClick={() => onBasemapChange('dark')}
            >
              Dunkel
            </button>
          </div>

          <label className="opacity-control">
            <span>Deckkraft</span>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={overlayOpacity}
              onChange={(e) => onOverlayOpacityChange(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {gridLoading && (
        <div className="globe-computing-badge" role="status" aria-live="polite">
          Berechne Konturen …
        </div>
      )}
    </div>
  );
}
