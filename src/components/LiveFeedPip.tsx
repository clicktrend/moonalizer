import { useEffect, useState } from 'react';
import {
  distanceKmBetween,
  getStationEmbedUrl,
  getStationName,
  getStationSubtitle,
  LiveCameraStation,
} from '../core/liveCameras';
import { ObserverLocation } from '../core/types';
import { formatFullDate, localizeCompass, useI18n } from '../i18n';
import { LIVE_FILTER_STRINGS, LIVE_STRINGS } from '../i18n/liveStrings';
import {
  CloseIcon,
  ExternalLinkIcon,
  GpsIcon,
  MaximizeIcon,
  RefreshIcon,
} from './Icons';

interface LiveFeedPipProps {
  stations: readonly LiveCameraStation[];
  activeIndex: number;
  currentLocation: ObserverLocation;
  onSelectIndex: (idx: number) => void;
  onJumpToStation: (station: LiveCameraStation) => void;
  dateStr: string;
  isLiveClockSynced: boolean;
  onSyncNow: () => void;
  onClose: () => void;
}

export function LiveFeedPip({
  stations,
  activeIndex,
  currentLocation,
  onSelectIndex,
  onJumpToStation,
  dateStr,
  isLiveClockSynced,
  onSyncNow,
  onClose,
}: LiveFeedPipProps) {
  const { locale, t } = useI18n();
  const liveT = LIVE_STRINGS[locale];
  const filterT = LIVE_FILTER_STRINGS[locale];
  const [expanded, setExpanded] = useState(false);
  const [refreshTick, setRefreshTick] = useState(() => Date.now());
  const [imgError, setImgError] = useState(false);

  const safeIdx = Math.max(0, Math.min(activeIndex, stations.length - 1));
  const station = stations[safeIdx];

  // Reset image error & timestamp when station switches
  useEffect(() => {
    if (!station) return;
    setImgError(false);
    setRefreshTick(Date.now());
  }, [station?.id]);

  // Auto-refresh live observatory snapshots on their configured cadence
  useEffect(() => {
    if (!station || station.feedKind !== 'image-refresh') return;
    const ms = Math.max(30, station.refreshIntervalSec ?? 60) * 1000;
    const id = window.setInterval(() => {
      setImgError(false);
      setRefreshTick(Date.now());
    }, ms);
    return () => window.clearInterval(id);
  }, [station]);

  if (!station) return null;

  const stationName = getStationName(station, locale);
  const stationSub = getStationSubtitle(station, locale);
  const embedUrl = getStationEmbedUrl(station);

  const todayIso = new Date().toISOString().slice(0, 10);
  const isToday = dateStr === todayIso;
  const simDateFormatted = formatFullDate(dateStr, locale);

  const updatedDate = station.lastUpdatedIso
    ? new Date(station.lastUpdatedIso)
    : new Date(refreshTick);
  const updatedHhmm = `${String(updatedDate.getHours()).padStart(2, '0')}:${String(updatedDate.getMinutes()).padStart(2, '0')}`;

  const imageSrc =
    station.feedKind === 'windy-webcam'
      ? (station.imageUrl ?? '')
      : station.imageUrl
        ? `${station.imageUrl}${station.imageUrl.includes('?') ? '&' : '?'}t=${refreshTick}`
        : '';

  const showIframe =
    (station.feedKind === 'youtube-live' || station.feedKind === 'windy-webcam') &&
    Boolean(embedUrl);

  return (
    <section
      className={`live-pip glass-panel ${expanded ? 'is-expanded' : ''}`}
      aria-label={`${liveT.badgeLive}: ${stationName}`}
    >
      <header className="live-pip-header">
        <div className="live-pip-title-wrap">
          <span className="live-badge">
            <span className="live-dot" aria-hidden="true" />
            {liveT.badgeLive}
          </span>
          <div className="live-pip-titles">
            <strong className="live-pip-name">{stationName}</strong>
            <span className="live-pip-sub">{stationSub}</span>
          </div>
        </div>

        <div className="live-pip-actions">
          {station.feedKind === 'image-refresh' && (
            <button
              type="button"
              className="icon-mini-btn"
              onClick={() => {
                setImgError(false);
                setRefreshTick(Date.now());
              }}
              title={liveT.refreshTitle}
              aria-label={liveT.refreshTitle}
            >
              <RefreshIcon size={13} />
            </button>
          )}
          <button
            type="button"
            className="icon-mini-btn desktop-only"
            onClick={() => setExpanded((v) => !v)}
            title={liveT.resizeTitle}
            aria-label={liveT.resizeTitle}
            aria-pressed={expanded}
          >
            <MaximizeIcon size={13} />
          </button>
          <a
            href={station.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="icon-mini-btn"
            title={liveT.openExternalTitle}
            aria-label={liveT.openExternalTitle}
          >
            <ExternalLinkIcon size={13} />
          </a>
          <button
            type="button"
            className="icon-mini-btn"
            onClick={onClose}
            title={liveT.closeTitle}
            aria-label={liveT.closeTitle}
          >
            <CloseIcon size={13} />
          </button>
        </div>
      </header>

      <div className="live-pip-media">
        {showIframe && embedUrl ? (
          <iframe
            key={station.id}
            src={embedUrl}
            title={stationName}
            className="live-pip-iframe"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : imgError || !imageSrc ? (
          <div className="live-pip-fallback">
            <p>{liveT.snapshotError}</p>
            <a
              href={station.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="live-pip-ext-link"
            >
              {station.provider}
            </a>
          </div>
        ) : (
          <img
            src={imageSrc}
            alt={stationName}
            className="live-pip-img"
            onError={() => setImgError(true)}
          />
        )}
      </div>

      <div className="live-pip-foot">
        <span className="live-pip-sync">
          {isToday && isLiveClockSynced
            ? liveT.liveNowSync
            : liveT.liveVsSimNotice(simDateFormatted)}
        </span>
        <div className="live-pip-foot-right">
          {(!isToday || !isLiveClockSynced) && (
            <button
              type="button"
              className="live-sync-btn"
              onClick={onSyncNow}
              title={liveT.nowTitle}
            >
              {liveT.syncNowShort}
            </button>
          )}
          <span className="live-pip-meta mono-num">
            {station.feedKind === 'windy-webcam' ? (
              <a
                href={station.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="live-pip-attribution"
              >
                Windy.com · {updatedHhmm}
              </a>
            ) : station.facingAzimuthDeg !== undefined ? (
              liveT.facingLabel(
                localizeCompass(t, station.facingAzimuthDeg),
                station.facingAzimuthDeg,
              )
            ) : station.feedKind === 'image-refresh' ? (
              liveT.updatedAt(updatedHhmm)
            ) : (
              liveT.youtubeHint
            )}
          </span>
        </div>
      </div>

      {/* Always-visible Nearby Camera Feed List with per-camera Jump action */}
      <div className="live-pip-list-section">
        <div className="live-pip-list-head">
          <span>{filterT.tabNearby}</span>
          <span className="mono-num">{stations.length}</span>
        </div>
        <div className="live-pip-list" role="listbox" aria-label={filterT.tabNearby}>
          {stations.map((st, idx) => {
            const isSelected = idx === safeIdx;
            const distKm = distanceKmBetween(
              currentLocation.lat,
              currentLocation.lon,
              st.lat,
              st.lon,
            );
            const isHere = distKm < 0.3;
            return (
              <div
                key={st.id}
                className={`live-pip-row ${isSelected ? 'is-selected' : ''}`}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="live-pip-row-select"
                  onClick={() => onSelectIndex(idx)}
                >
                  <span
                    className={`live-station-dot ${
                      st.feedKind === 'youtube-live'
                        ? 'is-tv'
                        : st.feedKind === 'windy-webcam'
                          ? 'is-windy'
                          : 'is-cam'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="live-station-copy">
                    <strong>{getStationName(st, locale)}</strong>
                    <span>{getStationSubtitle(st, locale)}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={`live-jump-btn ${isHere ? 'is-here' : ''}`}
                  disabled={isHere}
                  onClick={() => onJumpToStation(st)}
                  title={filterT.jumpTitle}
                >
                  <GpsIcon size={11} />
                  <span>{filterT.jumpLabel}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
