import { describe, expect, it } from 'vitest';
import { DICTIONARIES, LOCALE_LIST, buildLocalizedGuide, evaluateLocalizedInstantCriteria, localizeCompass } from '../src/i18n';
import { LIVE_FILTER_STRINGS, LIVE_STRINGS } from '../src/i18n/liveStrings';
import {
  LIVE_CAMERA_STATIONS,
  filterLiveStations,
  getStationName,
  getStationSubtitle,
  findStationAtLocation,
} from '../src/core/liveCameras';
import { parseWindyFacingAzimuth } from '../src/core/windyWebcams';
import { analyzeLocation } from '../src/core/criteria';

describe('Moonalizer Multilingual & RTL i18n', () => {
  it('ships all 12 locales with accurate RTL/LTR direction metadata', () => {
    expect(LOCALE_LIST).toHaveLength(12);
    const rtlIds = LOCALE_LIST.filter((l) => l.dir === 'rtl').map((l) => l.id).sort();
    expect(rtlIds).toEqual(['ar', 'fa', 'ur']);
  });

  it('provides 12 Hijri months, 16 compass labels, localized guide & instant HUD in every language', () => {
    const mecca = { lat: 21.4225, lon: 39.8262, elevationMeters: 290, name: 'Mecca' };
    const analysis = analyzeLocation('2026-12-10', mecca, 'odeh', 'evening');
    const geom = analysis.ephemeris.atBestTime!;

    for (const meta of LOCALE_LIST) {
      const dict = DICTIONARIES[meta.id];
      expect(dict.hijriMonths).toHaveLength(12);
      expect(dict.compass).toHaveLength(16);
      expect(localizeCompass(dict, 250).length).toBeGreaterThan(0);

      const guide = buildLocalizedGuide(analysis, null, dict);
      expect(guide.verdictDe.length).toBeGreaterThan(5);
      expect(guide.handRuleDe).toBeTruthy();
      expect(guide.stepsDe.length).toBe(3);

      const hud = evaluateLocalizedInstantCriteria(geom, analysis.ephemeris, dict);
      expect(hud.headlineDe.length).toBeGreaterThan(3);
      expect(hud.rows).toHaveLength(4);
      for (const row of hud.rows) {
        expect(row.statusDe.length).toBeGreaterThan(1);
      }
    }
  });

  it('provides 14 verified localized live camera stations, filter strings, and working filters across all 12 languages', () => {
    expect(LIVE_CAMERA_STATIONS).toHaveLength(14);
    for (const st of LIVE_CAMERA_STATIONS) {
      expect(st.sourceUrl.startsWith('https://')).toBe(true);
      expect(findStationAtLocation({ lat: st.lat, lon: st.lon })?.id).toBe(st.id);
      for (const meta of LOCALE_LIST) {
        expect(getStationName(st, meta.id).length).toBeGreaterThan(2);
        expect(getStationSubtitle(st, meta.id).length).toBeGreaterThan(3);
      }
    }
    for (const meta of LOCALE_LIST) {
      expect(LIVE_STRINGS[meta.id].badgeLive.length).toBeGreaterThan(1);
      expect(LIVE_FILTER_STRINGS[meta.id].catAll.length).toBeGreaterThan(1);
    }

    expect(
      filterLiveStations(LIVE_CAMERA_STATIONS, { category: 'tv', region: 'all', query: '' }, 'de'),
    ).toHaveLength(3);
    expect(
      filterLiveStations(LIVE_CAMERA_STATIONS, { category: 'observatory', region: 'all', query: '' }, 'de'),
    ).toHaveLength(11);
    expect(
      filterLiveStations(LIVE_CAMERA_STATIONS, { category: 'all', region: 'americas', query: '' }, 'en').length,
    ).toBeGreaterThanOrEqual(5);
    expect(
      filterLiveStations(LIVE_CAMERA_STATIONS, { category: 'all', region: 'all', query: 'chajnantor' }, 'de')[0]?.id,
    ).toBe('alma-chile');
    expect(parseWindyFacingAzimuth('Sarıyer › South-west')).toBe(225);
    expect(parseWindyFacingAzimuth('Cologne › West')).toBe(270);
  });
});
