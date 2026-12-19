import { useEffect, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { GridComputationResult, ObserverLocation } from '../core/types';
import { renderGridToContourCanvas } from '../core/grid';

export type BasemapStyle = 'satellite' | 'dark';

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
}: GlobeViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const basemapLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const overlayLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const pinEntityRef = useRef<Cesium.Entity | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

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
    viewer.scene.globe.enableLighting = true;
    viewer.scene.globe.showGroundAtmosphere = true;
    // Keep the day/night terminator visible at all zoom levels (Cesium defaults to fading it out below ~10,000 km)
    viewer.scene.globe.lightingFadeOutDistance = 1;
    viewer.scene.globe.lightingFadeInDistance = 2;
    viewer.scene.globe.nightFadeOutDistance = 1;
    viewer.scene.globe.nightFadeInDistance = 2;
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

    // Initial camera looking at Europe / MENA / Africa / Atlantic
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(15, 22, 17500000),
    });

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

    const layer = layers.addImageryProvider(provider);
    layer.alpha = overlayOpacity;
    overlayLayerRef.current = layer;
  }, [grid]);

  // Sync Cesium Sun lighting (day/night terminator) to the selected city's Best Time (or sunset)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const targetIso = globeTime
      ? globeTime.toISOString()
      : grid
        ? `${grid.dateStr}T17:30:00Z`
        : null;
    if (!targetIso) return;

    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(targetIso);
  }, [globeTime, grid?.dateStr]);

  // Update overlay opacity without re-rasterizing
  useEffect(() => {
    if (overlayLayerRef.current) {
      overlayLayerRef.current.alpha = overlayOpacity;
    }
  }, [overlayOpacity]);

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

  // Smooth fly-to when triggered (search or GPS or preset)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || flyToTrigger === 0) return;

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        selectedLocation.lon,
        selectedLocation.lat,
        8500000,
      ),
      duration: 1.4,
    });
  }, [flyToTrigger, selectedLocation.lat, selectedLocation.lon]);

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
