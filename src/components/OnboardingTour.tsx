import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { ONBOARDING_STRINGS } from '../i18n/onboardingStrings';
import { CloseIcon } from './Icons';
import { ViewMode } from './TopBar';

type PreferredSide = 'right' | 'left' | 'bottom' | 'top';

interface TourStepConfig {
  selectors: string[];
  preferredSide: PreferredSide;
  requiredView: ViewMode;
  requiresSheet?: boolean;
}

const TOUR_STEPS: readonly TourStepConfig[] = [
  // 1. Location input / quick cities / click globe
  {
    selectors: ['[data-tour="location"]'],
    preferredSide: 'right',
    requiredView: 'globe',
    requiresSheet: true,
  },
  // 2. Hijri Month & Date
  {
    selectors: ['[data-tour="date"]'],
    preferredSide: 'right',
    requiredView: 'globe',
    requiresSheet: true,
  },
  // 3. Horizon button in Mode Pill
  {
    selectors: ['[data-tour="horizon-tab"]'],
    preferredSide: 'bottom',
    requiredView: 'globe',
  },
  // 4. Time scrubber: Sighting & Live Now
  {
    selectors: ['[data-tour="time-dock"]'],
    preferredSide: 'top',
    requiredView: 'horizon',
  },
  // 5. Optional: Criterion selector (desktop sheet dropdown, fallback to criteria icon on mobile)
  {
    selectors: ['[data-tour="criterion"]', '[data-tour="horizon-criteria-btn"]'],
    preferredSide: 'right',
    requiredView: 'horizon',
    requiresSheet: true,
  },
  // 6. Optional: Filters (Live Cams, Clouds, Grid, Binoculars, Criteria)
  {
    selectors: ['[data-tour="horizon-filters"]'],
    preferredSide: 'left',
    requiredView: 'horizon',
  },
  // 7. Optional: Back to Globe tab
  {
    selectors: ['[data-tour="globe-tab"]'],
    preferredSide: 'bottom',
    requiredView: 'horizon',
  },
];

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PlacedCard {
  left: number;
  top: number;
  arrowSide: 'left' | 'right' | 'top' | 'bottom' | 'none';
  arrowOffsetPx: number;
}

interface OnboardingTourProps {
  isOpen: boolean;
  stepIndex: number;
  onStepChange: (nextStep: number) => void;
  onClose: () => void;
  viewMode: ViewMode;
  horizonVisible: boolean;
  onRequestViewMode: (mode: ViewMode) => void;
  onEnsureSheetOpen: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function findVisibleTargetRect(selectors: readonly string[]): TargetRect | null {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  for (const sel of selectors) {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    // Skip elements translated off-screen (e.g. collapsed desktop sheet or hidden mobile sheet)
    if (r.right <= 0 || r.left >= vw || r.bottom <= 0 || r.top >= vh) continue;
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || Number(style.opacity) < 0.1) continue;
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  return null;
}

function computeCardPlacement(
  rect: TargetRect | null,
  preferred: PreferredSide,
  cardW: number,
  cardH: number,
  isRtl: boolean,
): PlacedCard {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const gap = 16;

  if (!rect) {
    return {
      left: Math.round((vw - cardW) / 2),
      top: Math.round(clamp((vh - cardH) / 2, 72, vh - cardH - 24)),
      arrowSide: 'none',
      arrowOffsetPx: 0,
    };
  }

  const targetCx = rect.left + rect.width / 2;
  const targetCy = rect.top + rect.height / 2;

  // Mirror horizontal preference cleanly in RTL locales
  const mirroredPref: PreferredSide =
    isRtl && preferred === 'right'
      ? 'left'
      : isRtl && preferred === 'left'
        ? 'right'
        : preferred;

  const order: PreferredSide[] = [
    mirroredPref,
    ...(['bottom', 'top', 'right', 'left'] as PreferredSide[]).filter((s) => s !== mirroredPref),
  ];

  const fits = (side: PreferredSide): boolean => {
    switch (side) {
      case 'right':
        return rect.left + rect.width + gap + cardW + margin <= vw;
      case 'left':
        return rect.left - gap - cardW >= margin;
      case 'bottom':
        return rect.top + rect.height + gap + cardH + margin <= vh;
      case 'top':
        return rect.top - gap - cardH >= margin;
    }
  };

  const chosen = order.find(fits) ?? order[0];

  let left = 0;
  let top = 0;
  let arrowSide: PlacedCard['arrowSide'] = 'none';
  let arrowOffsetPx = 0;

  if (chosen === 'right') {
    left = rect.left + rect.width + gap;
    top = clamp(targetCy - cardH / 2, margin, vh - cardH - margin);
    arrowSide = 'left';
    arrowOffsetPx = clamp(targetCy - top, 22, cardH - 22);
  } else if (chosen === 'left') {
    left = rect.left - gap - cardW;
    top = clamp(targetCy - cardH / 2, margin, vh - cardH - margin);
    arrowSide = 'right';
    arrowOffsetPx = clamp(targetCy - top, 22, cardH - 22);
  } else if (chosen === 'bottom') {
    left = clamp(targetCx - cardW / 2, margin, vw - cardW - margin);
    top = rect.top + rect.height + gap;
    arrowSide = 'top';
    arrowOffsetPx = clamp(targetCx - left, 24, cardW - 24);
  } else {
    left = clamp(targetCx - cardW / 2, margin, vw - cardW - margin);
    top = rect.top - gap - cardH;
    arrowSide = 'bottom';
    arrowOffsetPx = clamp(targetCx - left, 24, cardW - 24);
  }

  left = clamp(left, margin, Math.max(margin, vw - cardW - margin));
  top = clamp(top, margin, Math.max(margin, vh - cardH - margin));

  return {
    left: Math.round(left),
    top: Math.round(top),
    arrowSide,
    arrowOffsetPx: Math.round(arrowOffsetPx),
  };
}

export function OnboardingTour({
  isOpen,
  stepIndex,
  onStepChange,
  onClose,
  viewMode,
  horizonVisible,
  onRequestViewMode,
  onEnsureSheetOpen,
}: OnboardingTourProps) {
  const { locale, dir } = useI18n();
  const strings = ONBOARDING_STRINGS[locale];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [cardSize, setCardSize] = useState<{ w: number; h: number }>({ w: 320, h: 196 });

  const safeIdx = clamp(stepIndex, 0, TOUR_STEPS.length - 1);
  const stepCfg = TOUR_STEPS[safeIdx];
  const stepCopy = strings.steps[safeIdx];
  const waitingForHorizon = stepCfg.requiredView === 'horizon' && !horizonVisible;

  // Automatically sync Globe/Horizon view and Inspector visibility for the current tour step
  useEffect(() => {
    if (!isOpen) return;
    if (stepCfg.requiresSheet) {
      onEnsureSheetOpen();
    }
    if (stepCfg.requiredView !== viewMode) {
      onRequestViewMode(stepCfg.requiredView);
    }
  }, [isOpen, safeIdx, stepCfg.requiredView, stepCfg.requiresSheet, viewMode, onRequestViewMode, onEnsureSheetOpen]);

  // Measure target element continuously during transitions, resizes, and scrolls
  const measureTarget = useCallback(() => {
    if (!isOpen || waitingForHorizon) {
      setTargetRect(null);
      return;
    }
    const next = findVisibleTargetRect(stepCfg.selectors);
    setTargetRect((prev) => {
      if (!prev && !next) return prev;
      if (
        prev &&
        next &&
        Math.abs(prev.left - next.left) < 1 &&
        Math.abs(prev.top - next.top) < 1 &&
        Math.abs(prev.width - next.width) < 1 &&
        Math.abs(prev.height - next.height) < 1
      ) {
        return prev;
      }
      return next;
    });
  }, [isOpen, waitingForHorizon, stepCfg.selectors]);

  useEffect(() => {
    if (!isOpen) return;
    measureTarget();
    const t1 = window.setTimeout(measureTarget, 120);
    const t2 = window.setTimeout(measureTarget, 360);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, safeIdx, horizonVisible, viewMode, measureTarget]);

  // Track card dimensions for exact clamping & arrow positioning
  useLayoutEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.w - r.width) < 2 && Math.abs(prev.h - r.height) < 2
          ? prev
          : { w: r.width, h: r.height },
      );
    }
  }, [isOpen, safeIdx, locale, waitingForHorizon]);

  // Keyboard shortcuts: Esc closes anytime, Left/Right navigate
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && safeIdx < TOUR_STEPS.length - 1) {
        onStepChange(safeIdx + 1);
      } else if (e.key === 'ArrowLeft' && safeIdx > 0) {
        onStepChange(safeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, safeIdx, onClose, onStepChange]);

  if (!isOpen) return null;

  const pad = 6;
  const spotLeft = targetRect ? Math.max(2, targetRect.left - pad) : 0;
  const spotTop = targetRect ? Math.max(2, targetRect.top - pad) : 0;
  const spotW = targetRect ? targetRect.width + pad * 2 : 0;
  const spotH = targetRect ? targetRect.height + pad * 2 : 0;

  const placed = computeCardPlacement(
    targetRect,
    stepCfg.preferredSide,
    cardSize.w,
    cardSize.h,
    dir === 'rtl',
  );

  const arrowStyle: React.CSSProperties =
    placed.arrowSide === 'left' || placed.arrowSide === 'right'
      ? { top: `${placed.arrowOffsetPx}px` }
      : placed.arrowSide === 'top' || placed.arrowSide === 'bottom'
        ? { left: `${placed.arrowOffsetPx}px` }
        : {};

  const isCoreFinalStep = safeIdx === 3;
  const isLastStep = safeIdx === TOUR_STEPS.length - 1;

  const handleFinish = () => {
    if (isLastStep && viewMode === 'horizon') {
      onRequestViewMode('globe');
    }
    onClose();
  };

  return (
    <div className="tour-layer" role="dialog" aria-modal="true" aria-label={stepCopy.title}>
      {/* SVG Spotlight Mask Backdrop */}
      <svg className="tour-backdrop-svg" aria-hidden="true">
        <defs>
          <mask id="moonalizer-tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={spotLeft}
                y={spotTop}
                width={spotW}
                height={spotH}
                rx={14}
                ry={14}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(4, 7, 14, 0.56)"
          mask="url(#moonalizer-tour-mask)"
        />
      </svg>

      {/* Luminous Accent Ring Highlighting the Active Control */}
      {targetRect && (
        <div
          className="tour-spotlight-ring"
          style={{
            transform: `translate3d(${spotLeft}px, ${spotTop}px, 0)`,
            width: `${spotW}px`,
            height: `${spotH}px`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Anchored Apple-Glass Coachmark Card with Directional Arrow */}
      <div
        ref={cardRef}
        className="tour-card glass-panel"
        style={{
          transform: `translate3d(${placed.left}px, ${placed.top}px, 0)`,
        }}
      >
        {placed.arrowSide !== 'none' && (
          <span
            className={`tour-arrow is-${placed.arrowSide}`}
            style={arrowStyle}
            aria-hidden="true"
          />
        )}

        <header className="tour-card-head">
          <div className="tour-step-meta">
            <span className="tour-step-counter mono-num">
              {safeIdx + 1} / {TOUR_STEPS.length}
            </span>
            {stepCopy.optional && (
              <span className="tour-optional-pill">{strings.optionalTag}</span>
            )}
          </div>
          <button
            type="button"
            className="icon-mini-btn tour-close-btn"
            onClick={onClose}
            title={strings.closeLabel}
            aria-label={strings.closeLabel}
          >
            <CloseIcon size={14} />
          </button>
        </header>

        <h3 className="tour-title">{stepCopy.title}</h3>
        <p className="tour-body">
          {waitingForHorizon ? strings.transitionHint : stepCopy.body}
        </p>

        {/* Progress Dots (1–4 core, 5–7 optional) */}
        <div className="tour-dots" aria-hidden="true">
          {TOUR_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              tabIndex={-1}
              className={`tour-dot ${idx === safeIdx ? 'is-current' : idx < safeIdx ? 'is-done' : ''} ${idx >= 4 ? 'is-optional' : ''}`}
              onClick={() => onStepChange(idx)}
            />
          ))}
        </div>

        <footer className="tour-footer">
          {safeIdx > 0 ? (
            <button
              type="button"
              className="tour-btn-ghost"
              onClick={() => onStepChange(safeIdx - 1)}
            >
              {strings.backLabel}
            </button>
          ) : (
            <span />
          )}

          <div className="tour-footer-right">
            {isCoreFinalStep ? (
              <>
                <button
                  type="button"
                  className="tour-btn-ghost"
                  onClick={() => onStepChange(safeIdx + 1)}
                >
                  {strings.moreTipsCta}
                </button>
                <button type="button" className="btn-primary" onClick={onClose}>
                  {strings.coreDoneCta}
                </button>
              </>
            ) : isLastStep ? (
              <button type="button" className="btn-primary" onClick={handleFinish}>
                {strings.finishLabel}
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onStepChange(safeIdx + 1)}
              >
                {strings.nextLabel}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
