import { useEffect, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { GridComputationResult, ObserverLocation } from '../core/types';
import { renderGridToContourCanvas } from '../core/grid';
import { getSubsolarPoint } from '../core/ephemeris';

export type BasemapStyle = 'satellite' | 'dark';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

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
  overlayOpacity: number;
  flyToTrigger: number;
  globeTime: Date | null;
  redLightMode: boolean;
  cameraMode: 'globe' | 'horizon';
  horizonAzimuthDeg: number;
  horizonCovered: boolean;
  onDiveReady: () => void;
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
  overlayOpacity,
  flyToTrigger,
  globeTime,
  redLightMode,
  cameraMode,
  horizonAzimuthDeg,
  horizonCovered,
  onDiveReady,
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
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;
  const onDiveReadyRef = useRef(onDiveReady);
  onDiveReadyRef.current = onDiveReady;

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
    if (cameraMode === 'horizon') {
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          selectedLocation.lon,
          selectedLocation.lat,
          Math.max(800, (selectedLocation.elevationMeters ?? 0) + 600),
        ),
        orientation: {
          heading: Cesium.Math.toRadians(horizonAzimuthDeg),
          pitch: Cesium.Math.toRadians(3),
          roll: 0,
        },
      });
    } else {
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(15, 22, 17500000),
      });
    }

    // Click anywhere on the globe to inspect location
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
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

    return () => {
      handler.destroy();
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
    terminatorLayerRef.current = termLayer;
  }, [globeTime, grid?.dateStr]);

  // Update overlay opacity without re-rasterizing (hidden while diving into ground horizon)
  useEffect(() => {
    if (overlayLayerRef.current) {
      overlayLayerRef.current.alpha = cameraMode === 'horizon' ? 0 : overlayOpacity;
    }
  }, [overlayOpacity, cameraMode]);

  // Pause Cesium render loop once HorizonSkyView completely covers it; resume when uncovered
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    if (horizonCovered) {
      const id = window.setTimeout(() => {
        if (!viewer.isDestroyed()) {
          viewer.useDefaultRenderLoop = false;
        }
      }, 360);
      return () => window.clearTimeout(id);
    }
    viewer.useDefaultRenderLoop = true;
    viewer.render();
  }, [horizonCovered]);

  // Cinematic orbital dive (Globe -> Horizon) and orbital pull-back (Horizon -> Globe)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const prevMode = prevCameraModeRef.current;
    prevCameraModeRef.current = cameraMode;
    if (prevMode === cameraMode) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewer.useDefaultRenderLoop = true;
    viewer.camera.cancelFlight();

    const groundHeight = Math.max(800, (selectedLocation.elevationMeters ?? 0) + 600);

    if (cameraMode === 'horizon') {
      // Hide contour overlay during atmospheric descent so the real Earth & horizon shine
      if (overlayLayerRef.current) {
        overlayLayerRef.current.alpha = 0;
      }

      if (reducedMotion) {
        viewer.camera.setView({
          destination: Cesium.Cartesian3.fromDegrees(
            selectedLocation.lon,
            selectedLocation.lat,
            groundHeight,
          ),
          orientation: {
            heading: Cesium.Math.toRadians(horizonAzimuthDeg),
            pitch: Cesium.Math.toRadians(3),
            roll: 0,
          },
        });
        onDiveReadyRef.current();
        return;
      }

      // Cross-fade HorizonSkyView in during the final ~300 ms of landing
      let revealed = false;
      const revealTimer = window.setTimeout(() => {
        if (!revealed) {
          revealed = true;
          onDiveReadyRef.current();
        }
      }, 1250);

      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          selectedLocation.lon,
          selectedLocation.lat,
          groundHeight,
        ),
        orientation: {
          heading: Cesium.Math.toRadians(horizonAzimuthDeg),
          pitch: Cesium.Math.toRadians(3),
          roll: 0,
        },
        duration: 1.55,
        easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
        complete: () => {
          window.clearTimeout(revealTimer);
          if (!revealed) {
            revealed = true;
            onDiveReadyRef.current();
          }
        },
        cancel: () => {
          window.clearTimeout(revealTimer);
        },
      });

      return () => {
        window.clearTimeout(revealTimer);
      };
    }

    // Returning from Horizon -> Globe: if we were fully in Horizon view, start from the current city's horizon
    if (horizonCoveredRef.current) {
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          selectedLocation.lon,
          selectedLocation.lat,
          groundHeight,
        ),
        orientation: {
          heading: Cesium.Math.toRadians(horizonAzimuthDeg),
          pitch: Cesium.Math.toRadians(3),
          roll: 0,
        },
      });
      viewer.render();
    }

    if (overlayLayerRef.current) {
      overlayLayerRef.current.alpha = overlayOpacity;
    }

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        selectedLocation.lon,
        selectedLocation.lat,
        10500000,
      ),
      orientation: {
        heading: 0,
        pitch: -Cesium.Math.PI_OVER_TWO,
        roll: 0,
      },
      duration: reducedMotion ? 0 : 1.45,
      easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
    });
  }, [
    cameraMode,
    selectedLocation.lat,
    selectedLocation.lon,
    selectedLocation.elevationMeters,
    horizonAzimuthDeg,
    overlayOpacity,
  ]);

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
      {gridLoading && (
        <div className="globe-computing-badge" role="status" aria-live="polite">
          Berechne globale Sichtbarkeitskonturen …
        </div>
      )}
      <div className="globe-hint">
        Klicke auf einen beliebigen Punkt der Erde für Standort-Analyse &amp; Horizont-Ansicht
      </div>
    </div>
  );
}
