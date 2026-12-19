import { contours as d3Contours } from 'd3-contour';
import {
  GridComputationRequest,
  GridComputationResult,
  VisibilityZone,
  ZoneMeta,
} from './types';
import { computeEphemerisSnapshot } from './ephemeris';
import { findNearestConjunction } from './hijri';
import { CRITERIA } from './criteria';

const LAT_MIN = -60;
const LAT_MAX = 60;
const LON_MIN = -180;
const LON_MAX = 180;

/**
 * Computes a global visibility grid (-60°..+60° lat, -180°..+180° lon) for a given date and criterion.
 * Designed to run inside a Web Worker or Node CLI without DOM dependencies.
 */
export function computeVisibilityGrid(req: GridComputationRequest): GridComputationResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const criterionInfo = CRITERIA[req.criterion];
  const zoneOrder = criterionInfo.zones.map((z) => z.zone);
  const geoConjunction = findNearestConjunction(req.dateStr);

  const rows = Math.floor((LAT_MAX - LAT_MIN) / req.latStep) + 1;
  const cols = Math.floor((LON_MAX - LON_MIN) / req.lonStep) + 1;
  const total = rows * cols;

  const zoneIndices = new Uint8Array(total);
  const scores = new Float32Array(total);

  for (let r = 0; r < rows; r++) {
    const lat = LAT_MAX - r * req.latStep; // North to South (row 0 = +60°)
    for (let c = 0; c < cols; c++) {
      const lon = LON_MIN + c * req.lonStep; // West to East (col 0 = -180°)
      const idx = r * cols + c;

      // Skip exact topocentric bisection on coarse global grid for 4x speed;
      // geocentric conjunction matches global maps within <0.2° longitude and
      // single-location inspector uses full topocentric conjunction.
      const eph = computeEphemerisSnapshot(
        req.dateStr,
        { lat, lon, elevationMeters: 0 },
        req.crescentType,
        undefined,
        geoConjunction,
        true,
      );
      const evalRes = criterionInfo.evaluate(eph);
      const zoneIdx = zoneOrder.indexOf(evalRes.zone);
      zoneIndices[idx] = zoneIdx >= 0 ? zoneIdx : zoneOrder.length - 1;
      scores[idx] = evalRes.score ?? Number.NaN;
    }
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    dateStr: req.dateStr,
    criterion: req.criterion,
    crescentType: req.crescentType,
    latMin: LAT_MIN,
    latMax: LAT_MAX,
    lonMin: LON_MIN,
    lonMax: LON_MAX,
    latStep: req.latStep,
    lonStep: req.lonStep,
    rows,
    cols,
    zoneIndices,
    scores,
    geocentricConjunctionIso: geoConjunction.toISOString(),
    computeMs: Math.round(t1 - t0),
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Renders smooth Marching-Squares contour bands onto an HTMLCanvasElement (2:1 equirectangular)
 * covering -180..+180 longitude and -60..+60 latitude for crisp draping over the Cesium 3D globe!
 */
export function renderGridToContourCanvas(
  grid: GridComputationResult,
  width = 1440,
  height = 480,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, width, height);

  const criterionInfo = CRITERIA[grid.criterion];
  const zones = criterionInfo.zones;
  const scaleX = width / (grid.cols - 1);
  const scaleY = height / (grid.rows - 1);

  const generator = d3Contours().size([grid.cols, grid.rows]).smooth(true);

  const drawMask = (mask: number[], meta: ZoneMeta) => {
    if (meta.alpha <= 0) return;
    const multiPoly = generator.contour(mask, 0.5);
    if (!multiPoly.coordinates.length) return;

    ctx.beginPath();
    for (const polygon of multiPoly.coordinates) {
      for (const ring of polygon) {
        for (let i = 0; i < ring.length; i++) {
          const x = ring[i][0] * scaleX;
          const y = ring[i][1] * scaleY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
    }
    ctx.fillStyle = hexToRgba(meta.colorHex, meta.alpha);
    ctx.fill('evenodd');

    // Subtle crisp contour edge line
    ctx.strokeStyle = hexToRgba(meta.colorHex, Math.min(0.95, meta.alpha + 0.25));
    ctx.lineWidth = 1.25;
    ctx.stroke();
  };

  // Render from outer/impossible zones up to best zone so nested bands layer cleanly without seams
  const zoneByName = (name: VisibilityZone): number =>
    zones.findIndex((z) => z.zone === name);

  const impossibleOrder: VisibilityZone[] = ['moonset-before-sunset', 'before-conjunction'];
  for (const zName of impossibleOrder) {
    const zIdx = zoneByName(zName);
    if (zIdx < 0) continue;
    const mask = new Array<number>(grid.rows * grid.cols);
    for (let i = 0; i < mask.length; i++) {
      mask[i] = grid.zoneIndices[i] === zIdx ? 1 : 0;
    }
    drawMask(mask, zones[zIdx]);
  }

  // Visibility zones (cumulative from lowest visible band up to A for smooth non-overlapping contour transitions!)
  const visibleBands = zones
    .map((meta, idx) => ({ meta, idx }))
    .filter(
      ({ meta }) =>
        meta.alpha > 0 &&
        meta.zone !== 'moonset-before-sunset' &&
        meta.zone !== 'before-conjunction',
    );

  // Draw from worst visible band (highest index) to best (index 0 = Zone A),
  // replacing lower band pixels cleanly using destination-out before filling each band
  for (let b = visibleBands.length - 1; b >= 0; b--) {
    const { meta, idx } = visibleBands[b];
    const mask = new Array<number>(grid.rows * grid.cols);
    for (let i = 0; i < mask.length; i++) {
      // Include this band and all strictly better bands so outer contour is smooth
      mask[i] = grid.zoneIndices[i] <= idx ? 1 : 0;
    }
    const multiPoly = generator.contour(mask, 0.5);
    if (!multiPoly.coordinates.length) continue;

    ctx.beginPath();
    for (const polygon of multiPoly.coordinates) {
      for (const ring of polygon) {
        for (let i = 0; i < ring.length; i++) {
          const x = ring[i][0] * scaleX;
          const y = ring[i][1] * scaleY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
    }

    // Clear underlying band first so semi-transparent alphas don't stack Muddy colors!
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.fill('evenodd');
    ctx.restore();

    ctx.fillStyle = hexToRgba(meta.colorHex, meta.alpha);
    ctx.fill('evenodd');

    ctx.strokeStyle = hexToRgba(meta.colorHex, Math.min(0.95, meta.alpha + 0.25));
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  return canvas;
}
