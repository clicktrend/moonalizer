import { CriterionId, GridComputationResult } from '../core/types';
import { CRITERIA } from '../core/criteria';
import { BasemapStyle, FlightMode } from './GlobeView';

interface LegendBarProps {
  criterion: CriterionId;
  grid: GridComputationResult | null;
  globeTime: Date | null;
  globeTimeLabelDe: string;
  basemap: BasemapStyle;
  onBasemapChange: (style: BasemapStyle) => void;
  flightMode: FlightMode;
  onFlightModeChange: (mode: FlightMode) => void;
  overlayOpacity: number;
  onOverlayOpacityChange: (alpha: number) => void;
}

export function LegendBar({
  criterion,
  grid,
  globeTime,
  globeTimeLabelDe,
  basemap,
  onBasemapChange,
  flightMode,
  onFlightModeChange,
  overlayOpacity,
  onOverlayOpacityChange,
}: LegendBarProps) {
  const info = CRITERIA[criterion];
  const conjStr = grid
    ? `${grid.geocentricConjunctionIso.replace('T', ' ').slice(0, 19)} UTC`
    : '—';
  const globeTimeStr = globeTime
    ? `${globeTime.toISOString().replace('T', ' ').slice(11, 16)} UTC`
    : '—';

  return (
    <div className="legend-bar" aria-label="Kartenlegende und Ebenensteuerung">
      <div className="legend-zones">
        {info.zones.map((z) => (
          <div key={z.zone} className="legend-item">
            <span
              className="legend-swatch"
              style={{
                backgroundColor: z.alpha > 0 ? z.colorHex : 'transparent',
                opacity: z.alpha > 0 ? Math.max(0.75, z.alpha) : 1,
              }}
            />
            <span>{z.shortLabelDe}</span>
          </div>
        ))}
      </div>

      <div className="legend-meta">
        <span className="mono-num" title="Aktuelle Beleuchtungszeit des 3D-Globus passend zum aktiven Kriterium">
          Globus: {globeTimeStr} ({globeTimeLabelDe})
        </span>
        <span className="mono-num" title="Geozentrische Neumond-Konjunktion">
          Konjunktion: {conjStr}
        </span>
        {grid && (
          <span className="mono-num legend-perf">
            {grid.computeMs} ms
          </span>
        )}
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
        <div className="basemap-switch" role="group" aria-label="Flugkurs beim Übergang">
          <button
            type="button"
            className={`chip-toggle ${flightMode === 'direct' ? 'is-active' : ''}`}
            onClick={() => onFlightModeChange('direct')}
            title="Direkt über die Stadt reinzoomen und Horizont aufrichten"
          >
            Flug: Direkt
          </button>
          <button
            type="button"
            className={`chip-toggle ${flightMode === 'orbit' ? 'is-active' : ''}`}
            onClick={() => onFlightModeChange('orbit')}
            title="Erst rauszoomen, um die Erde zur Sonne schwenken, dann eintauchen"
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
      </div>
    </div>
  );
}
