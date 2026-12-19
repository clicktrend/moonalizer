import { useState } from 'react';
import { CrescentType, CriterionId } from '../core/types';
import { CRITERIA } from '../core/criteria';

export type ViewMode = 'globe' | 'horizon';

interface TopBarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  criterion: CriterionId;
  onCriterionChange: (criterion: CriterionId) => void;
  crescentType: CrescentType;
  onCrescentTypeChange: (type: CrescentType) => void;
  redLightMode: boolean;
  onToggleRedLight: () => void;
}

export function TopBar({
  viewMode,
  onViewModeChange,
  criterion,
  onCriterionChange,
  crescentType,
  onCrescentTypeChange,
  redLightMode,
  onToggleRedLight,
}: TopBarProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);

  return (
    <header className="topbar">
      <div className="topbar-head">
        <div className="topbar-brand">
          <svg
            className="brand-mark"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M15.8 3.6a8.6 8.6 0 1 0 4.6 15.2A7.2 7.2 0 0 1 15.8 3.6Z"
              fill="currentColor"
            />
          </svg>
          <span className="brand-name">Moonalizer</span>
        </div>

        <div className="topbar-mobile-actions">
          <div className="segmented-group" role="tablist" aria-label="Ansichtsmodus">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'globe'}
              className={`seg-btn ${viewMode === 'globe' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('globe')}
            >
              Globus
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'horizon'}
              className={`seg-btn ${viewMode === 'horizon' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('horizon')}
            >
              Horizont
            </button>
          </div>

          <button
            type="button"
            className={`chip-toggle ${optionsOpen ? 'is-active' : ''}`}
            aria-expanded={optionsOpen}
            onClick={() => setOptionsOpen((v) => !v)}
          >
            Optionen
          </button>
        </div>
      </div>

      <div className={`topbar-controls ${optionsOpen ? 'is-open' : ''}`}>
        <div className="segmented-group desktop-mode-tabs" role="tablist" aria-label="Ansichtsmodus">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'globe'}
            className={`seg-btn ${viewMode === 'globe' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('globe')}
          >
            3D-Globus
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'horizon'}
            className={`seg-btn ${viewMode === 'horizon' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('horizon')}
          >
            Horizont
          </button>
        </div>

        <div className="control-cluster">
          <select
            aria-label="Sichtbarkeitskriterium"
            className="ctrl-select"
            value={criterion}
            onChange={(e) => onCriterionChange(e.target.value as CriterionId)}
          >
            {Object.values(CRITERIA).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sichel-Typ"
            className="ctrl-select"
            value={crescentType}
            onChange={(e) => onCrescentTypeChange(e.target.value as CrescentType)}
          >
            <option value="evening">Abendsichel</option>
            <option value="morning">Morgensichel</option>
          </select>

          <button
            type="button"
            className={`chip-toggle ${redLightMode ? 'is-active' : ''}`}
            onClick={onToggleRedLight}
            title="Dunkeladaption im Feld schützen (Rotlicht-Modus)"
          >
            Rotlicht
          </button>
        </div>
      </div>
    </header>
  );
}
