import { useState } from 'react';
import { CrescentType, CriterionId } from '../core/types';
import { CRITERIA } from '../core/criteria';
import { LOCALE_LIST, LocaleId, useI18n } from '../i18n';
import { CLOUD_UI_STRINGS } from '../i18n/liveStrings';
import { ONBOARDING_STRINGS } from '../i18n/onboardingStrings';
import { BasemapStyle, FlightMode } from './GlobeView';
import {
  CloudIcon,
  GlobeIcon,
  HelpIcon,
  HorizonIcon,
  LandingIcon,
  LayersIcon,
  OpacityIcon,
  OrbitIcon,
  SidebarIcon,
  SlidersIcon,
} from './Icons';

export type ViewMode = 'globe' | 'horizon';

interface TopBarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  criterion: CriterionId;
  onCriterionChange: (criterion: CriterionId) => void;
  crescentType: CrescentType;
  onCrescentTypeChange: (type: CrescentType) => void;
  flightMode: FlightMode;
  onFlightModeChange: (mode: FlightMode) => void;
  basemap: BasemapStyle;
  onBasemapChange: (style: BasemapStyle) => void;
  overlayOpacity: number;
  onOverlayOpacityChange: (alpha: number) => void;
  showGlobeClouds: boolean;
  onToggleGlobeClouds: () => void;
  cloudOpacity: number;
  onCloudOpacityChange: (alpha: number) => void;
  sheetOpen: boolean;
  onToggleSheet: () => void;
  onStartTour: () => void;
}

export function TopBar({
  viewMode,
  onViewModeChange,
  criterion,
  onCriterionChange,
  crescentType,
  onCrescentTypeChange,
  flightMode,
  onFlightModeChange,
  basemap,
  onBasemapChange,
  overlayOpacity,
  onOverlayOpacityChange,
  showGlobeClouds,
  onToggleGlobeClouds,
  cloudOpacity,
  onCloudOpacityChange,
  sheetOpen,
  onToggleSheet,
  onStartTour,
}: TopBarProps) {
  const { locale, t, setLocale } = useI18n();
  const cloudT = CLOUD_UI_STRINGS[locale];
  const tourT = ONBOARDING_STRINGS[locale];
  const [openMenu, setOpenMenu] = useState<'none' | 'opacity' | 'options' | 'lang'>('none');

  const toggleMenu = (target: 'opacity' | 'options' | 'lang') => {
    setOpenMenu((prev) => (prev === target ? 'none' : target));
  };

  return (
    <>
      {/* Desktop expand-sheet button when floating side card is collapsed */}
      {!sheetOpen && (
        <button
          type="button"
          className="sheet-reopen-btn glass-panel"
          onClick={onToggleSheet}
          title={t.nav.openPanel}
          aria-label={t.nav.openPanel}
        >
          <SidebarIcon size={17} />
        </button>
      )}

      {/* Floating Top-Center Mode Pill (Apple Maps style) */}
      <nav className="floating-mode-pill glass-panel" role="tablist" aria-label={t.nav.globe}>
        <button
          type="button"
          role="tab"
          data-tour="globe-tab"
          aria-selected={viewMode === 'globe'}
          className={`mode-pill-btn ${viewMode === 'globe' ? 'is-active' : ''}`}
          onClick={() => onViewModeChange('globe')}
        >
          <GlobeIcon size={15} />
          <span>{t.nav.globe}</span>
        </button>
        <button
          type="button"
          role="tab"
          data-tour="horizon-tab"
          aria-selected={viewMode === 'horizon'}
          className={`mode-pill-btn ${viewMode === 'horizon' ? 'is-active' : ''}`}
          onClick={() => onViewModeChange('horizon')}
        >
          <HorizonIcon size={15} />
          <span>{t.nav.horizon}</span>
        </button>
      </nav>

      {/* Floating Top-Right Compact Icon Rail (only in Globe mode; Horizon has its own icon pill) */}
      {viewMode === 'globe' && (
        <div className="floating-globe-controls">
          <div className="icon-pill-group glass-panel" role="group" aria-label={t.nav.flightDirectTitle}>
            <button
              type="button"
              className={`icon-circle-btn ${flightMode === 'direct' ? 'is-active' : ''}`}
              onClick={() => onFlightModeChange('direct')}
              title={t.nav.flightDirectTitle}
              aria-label={t.nav.flightDirectTitle}
            >
              <LandingIcon size={16} />
            </button>
            <button
              type="button"
              className={`icon-circle-btn ${flightMode === 'orbit' ? 'is-active' : ''}`}
              onClick={() => onFlightModeChange('orbit')}
              title={t.nav.flightOrbitTitle}
              aria-label={t.nav.flightOrbitTitle}
            >
              <OrbitIcon size={16} />
            </button>
          </div>

          <div className="icon-pill-group glass-panel" role="group" aria-label={t.nav.settingsTitle}>
            <button
              type="button"
              className={`icon-circle-btn ${basemap === 'dark' ? 'is-active' : ''}`}
              onClick={() => onBasemapChange(basemap === 'satellite' ? 'dark' : 'satellite')}
              title={`${t.nav.basemapTitle}: ${basemap === 'satellite' ? t.nav.basemapDark : t.nav.basemapSatellite}`}
              aria-label={t.nav.basemapTitle}
            >
              <LayersIcon size={16} />
            </button>
            <button
              type="button"
              className={`icon-circle-btn ${showGlobeClouds ? 'is-active' : ''}`}
              onClick={onToggleGlobeClouds}
              title={cloudT.globeCloudsTitle}
              aria-label={cloudT.globeCloudsTitle}
              aria-pressed={showGlobeClouds}
            >
              <CloudIcon size={16} />
            </button>
            <button
              type="button"
              className={`icon-circle-btn ${openMenu === 'opacity' ? 'is-active' : ''}`}
              onClick={() => toggleMenu('opacity')}
              title={t.nav.opacityTitle}
              aria-label={t.nav.opacityTitle}
              aria-expanded={openMenu === 'opacity'}
            >
              <OpacityIcon size={16} />
            </button>
            <button
              type="button"
              className={`icon-circle-btn lang-code-btn mono-num ${openMenu === 'lang' ? 'is-active' : ''}`}
              onClick={() => toggleMenu('lang')}
              title={`${t.nav.languageLabel}: ${t.meta.nativeName}`}
              aria-label={t.nav.languageLabel}
              aria-expanded={openMenu === 'lang'}
            >
              {t.meta.shortCode}
            </button>
            <button
              type="button"
              className={`icon-circle-btn ${openMenu === 'options' ? 'is-active' : ''}`}
              onClick={() => toggleMenu('options')}
              title={t.nav.settingsTitle}
              aria-label={t.nav.settingsTitle}
              aria-expanded={openMenu === 'options'}
            >
              <SlidersIcon size={16} />
            </button>
            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => {
                setOpenMenu('none');
                onStartTour();
              }}
              title={tourT.restartTitle}
              aria-label={tourT.restartTitle}
            >
              <HelpIcon size={16} />
            </button>
          </div>

          {openMenu === 'opacity' && (
            <div className="floating-popover glass-panel">
              <label className="popover-slider-row">
                <span>{t.nav.opacityLabel}</span>
                <span className="mono-num">{Math.round(overlayOpacity * 100)} %</span>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={overlayOpacity}
                  onChange={(e) => onOverlayOpacityChange(Number(e.target.value))}
                />
              </label>
              {showGlobeClouds && (
                <>
                  <label className="popover-slider-row">
                    <span>{cloudT.globeCloudsOpacity}</span>
                    <span className="mono-num">{Math.round(cloudOpacity * 100)} %</span>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={cloudOpacity}
                      onChange={(e) => onCloudOpacityChange(Number(e.target.value))}
                    />
                  </label>
                  <span className="popover-note">{cloudT.globeCloudsSource}</span>
                </>
              )}
            </div>
          )}

          {openMenu === 'lang' && (
            <div className="floating-popover glass-panel lang-popover" role="menu" aria-label={t.nav.languageLabel}>
              <div className="lang-grid">
                {LOCALE_LIST.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={locale === item.id}
                    dir={item.dir}
                    className={`lang-option-btn ${locale === item.id ? 'is-active' : ''}`}
                    onClick={() => {
                      setLocale(item.id);
                      setOpenMenu('none');
                    }}
                  >
                    <span className="lang-native">{item.nativeName}</span>
                    <span className="lang-code mono-num">{item.shortCode}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {openMenu === 'options' && (
            <div className="floating-popover glass-panel">
              <div className="popover-field">
                <label htmlFor="crit-select">{t.nav.criterionLabel}</label>
                <select
                  id="crit-select"
                  className="soft-select"
                  value={criterion}
                  onChange={(e) => onCriterionChange(e.target.value as CriterionId)}
                >
                  {(Object.keys(CRITERIA) as CriterionId[]).map((id) => (
                    <option key={id} value={id}>
                      {t.criteria.names[id]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="popover-field">
                <label htmlFor="crescent-select">{t.nav.crescentTypeLabel}</label>
                <select
                  id="crescent-select"
                  className="soft-select"
                  value={crescentType}
                  onChange={(e) => onCrescentTypeChange(e.target.value as CrescentType)}
                >
                  <option value="evening">{t.nav.eveningCrescent}</option>
                  <option value="morning">{t.nav.morningCrescent}</option>
                </select>
              </div>
              <div className="popover-field">
                <label htmlFor="lang-select">{t.nav.languageLabel}</label>
                <select
                  id="lang-select"
                  className="soft-select"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as LocaleId)}
                >
                  {LOCALE_LIST.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nativeName} ({item.shortCode})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
