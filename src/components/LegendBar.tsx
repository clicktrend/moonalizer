import { CriterionId, GridComputationResult, VisibilityZone } from '../core/types';
import { CRITERIA } from '../core/criteria';
import { useI18n } from '../i18n';

interface LegendBarProps {
  criterion: CriterionId;
  grid: GridComputationResult | null;
  globeTime: Date | null;
  globeTimeLabel: string;
}

export function LegendBar({
  criterion,
  grid,
  globeTime,
  globeTimeLabel,
}: LegendBarProps) {
  const { t } = useI18n();
  const info = CRITERIA[criterion];
  const visibleZones = info.zones.filter((z) => z.alpha > 0);
  const globeTimeStr = globeTime
    ? `${globeTime.toISOString().replace('T', ' ').slice(11, 16)} UTC`
    : '—';

  const compactZoneLabel = (zone: VisibilityZone): string => {
    if (criterion === 'diyanet' && zone === 'A') return t.legend.met;
    if (criterion === 'diyanet' && zone === 'invisible') return t.legend.notMet;
    switch (zone) {
      case 'A':
        return t.legend.nakedEye;
      case 'B':
        return t.legend.maybeNakedEye;
      case 'C':
      case 'D':
      case 'E':
        return t.legend.opticalAid;
      case 'moonset-before-sunset':
        return t.legend.moonBeforeSun;
      case 'before-conjunction':
        return t.legend.beforeConj;
      default:
        return t.legend.notVisible;
    }
  };

  return (
    <div className="floating-legend glass-panel" aria-label={t.legend.ariaLabel}>
      <div className="legend-swatches">
        {visibleZones.map((z) => (
          <span
            key={z.zone}
            className="legend-chip"
            title={t.criteria.zoneShort(criterion, z.zone)}
          >
            <span
              className="legend-dot"
              style={{ backgroundColor: z.colorHex }}
            />
            <span className="legend-text">{compactZoneLabel(z.zone)}</span>
          </span>
        ))}
      </div>
      <span className="legend-sep" aria-hidden="true" />
      <span
        className="legend-time mono-num"
        title={`${globeTimeLabel}${grid ? ` · ${t.inspector.conjGeo}: ${grid.geocentricConjunctionIso.replace('T', ' ').slice(0, 16)} UTC` : ''}`}
      >
        {t.criteria.shortNames[criterion]} · {globeTimeStr}
      </span>
    </div>
  );
}
