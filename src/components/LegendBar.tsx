import { CriterionId, GridComputationResult } from '../core/types';
import { CRITERIA } from '../core/criteria';

interface LegendBarProps {
  criterion: CriterionId;
  grid: GridComputationResult | null;
  globeTime: Date | null;
  globeTimeLabelDe: string;
}

export function LegendBar({
  criterion,
  grid,
  globeTime,
  globeTimeLabelDe,
}: LegendBarProps) {
  const info = CRITERIA[criterion];
  const conjStr = grid
    ? `${grid.geocentricConjunctionIso.replace('T', ' ').slice(0, 16)} UTC`
    : '—';
  const globeTimeStr = globeTime
    ? `${globeTime.toISOString().replace('T', ' ').slice(11, 16)} UTC`
    : '—';

  return (
    <div className="legend-bar" aria-label="Kartenlegende">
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
        <span
          className="mono-num"
          title="Aktuelle Beleuchtungszeit des 3D-Globus passend zum aktiven Kriterium"
        >
          Globus: {globeTimeStr} ({globeTimeLabelDe})
        </span>
        <span className="mono-num" title="Geozentrische Neumond-Konjunktion">
          Konj.: {conjStr}
        </span>
      </div>
    </div>
  );
}
