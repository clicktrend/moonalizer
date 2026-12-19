import { FormEvent, useState } from 'react';
import { CrescentType, CriterionId, ObserverLocation } from '../core/types';
import { CRITERIA } from '../core/criteria';
import { HIJRI_MONTHS, HijriMonthInfo } from '../core/hijri';

export type ViewMode = 'globe' | 'horizon';

interface TopBarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  hijriYear: number;
  hijriMonth: number;
  hijriInfo: HijriMonthInfo;
  onHijriChange: (year: number, month: number) => void;
  dateStr: string;
  onDateChange: (dateStr: string) => void;
  criterion: CriterionId;
  onCriterionChange: (criterion: CriterionId) => void;
  crescentType: CrescentType;
  onCrescentTypeChange: (type: CrescentType) => void;
  redLightMode: boolean;
  onToggleRedLight: () => void;
  onSelectLocation: (loc: ObserverLocation, flyTo?: boolean) => void;
}

interface NominatimHit {
  display_name: string;
  lat: string;
  lon: string;
}

export function TopBar({
  viewMode,
  onViewModeChange,
  hijriYear,
  hijriMonth,
  hijriInfo,
  onHijriChange,
  dateStr,
  onDateChange,
  criterion,
  onCriterionChange,
  crescentType,
  onCrescentTypeChange,
  redLightMode,
  onToggleRedLight,
  onSelectLocation,
}: TopBarProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<NominatimHit[]>([]);
  const [locating, setLocating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchError(null);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'de,en' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: NominatimHit[] = await res.json();
      setResults(data);
      if (data.length === 0) {
        setSearchError('Kein Ort gefunden.');
      }
    } catch {
      setSearchError('Ortssuche derzeit nicht erreichbar.');
    } finally {
      setSearching(false);
    }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setSearchError('Browser unterstützt keine Standortabfrage.');
      return;
    }
    setLocating(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onSelectLocation(
          {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
            elevationMeters: pos.coords.altitude ? Math.round(pos.coords.altitude) : 0,
            name: 'Mein Standort',
          },
          true,
        );
      },
      () => {
        setLocating(false);
        setSearchError('Standortfreigabe wurde abgelehnt oder ist nicht verfügbar.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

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
            className={`chip-toggle mobile-menu-btn ${mobileMenuOpen ? 'is-active' : ''}`}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? 'Schließen' : 'Filter'}
          </button>
        </div>
      </div>

      <div className={`topbar-controls ${mobileMenuOpen ? 'is-open' : ''}`}>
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
            aria-label="Hijri-Monat"
            className="ctrl-select"
            value={hijriMonth}
            onChange={(e) => onHijriChange(hijriYear, Number(e.target.value))}
          >
            {HIJRI_MONTHS.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>

          <input
            aria-label="Hijri-Jahr"
            type="number"
            className="ctrl-input ctrl-year mono-num"
            min={1360}
            max={1500}
            value={hijriYear}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (val >= 1360 && val <= 1500) {
                onHijriChange(val, hijriMonth);
              }
            }}
          />

          <div className="candidate-days" role="group" aria-label="Sichtungsabende">
            {hijriInfo.candidateDates.map((d, idx) => (
              <button
                key={d}
                type="button"
                className={`day-btn mono-num ${dateStr === d ? 'is-active' : ''}`}
                onClick={() => onDateChange(d)}
                title={`Sichtungsabend ${idx + 1}: ${d}`}
              >
                {d.slice(8, 10)}.{d.slice(5, 7)}.
              </button>
            ))}
          </div>

          <input
            aria-label="Freies Datum"
            type="date"
            className="ctrl-input mono-num"
            value={dateStr}
            min="1940-01-01"
            max="2099-12-31"
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
          />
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
        </div>

        <div className="search-wrap">
          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="search"
              className="ctrl-input search-input"
              placeholder="Ort suchen (z. B. Köln, Mekka) …"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Ort suchen"
            />
            <button type="submit" className="btn-secondary" disabled={searching}>
              {searching ? '…' : 'Suchen'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleLocate}
              disabled={locating}
              title="Aktuellen GPS-Standort verwenden"
            >
              {locating ? 'Orte …' : 'GPS'}
            </button>
          </form>

          {searchError && (
            <div className="search-dropdown search-error" role="alert">
              {searchError}
            </div>
          )}

          {results.length > 0 && (
            <ul className="search-dropdown" role="listbox">
              {results.map((hit) => (
                <li key={`${hit.lat}-${hit.lon}`}>
                  <button
                    type="button"
                    className="search-hit"
                    onClick={() => {
                      const shortName = hit.display_name.split(',')[0];
                      onSelectLocation(
                        {
                          lat: Number(Number(hit.lat).toFixed(4)),
                          lon: Number(Number(hit.lon).toFixed(4)),
                          name: shortName,
                        },
                        true,
                      );
                      setQuery(shortName);
                      setResults([]);
                    }}
                  >
                    {hit.display_name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          className={`chip-toggle ${redLightMode ? 'is-active' : ''}`}
          onClick={onToggleRedLight}
          title="Dunkeladaption im Feld schützen (Rotlicht-Modus)"
        >
          Rotlicht
        </button>
      </div>
    </header>
  );
}
