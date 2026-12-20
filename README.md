# Moonalizer 2.0 — 3D Hilal Sighting Observatory

![Moonalizer 2.0 — 3D Hilal Sighting Observatory](./public/og-preview.png)

An open-source, browser-based **3D crescent moon (*Hilal*) visibility observatory** combining precision astronomical ephemerides, multi-criterion global sighting maps, a 360° interactive horizon simulator, weather-backed sighting probabilities, and nearby live webcams — running 100% client-side with zero backend hosting required.

**Live Demo:** [https://moon.yucel.de](https://moon.yucel.de)

---

## Heritage & Motivation

Moonalizer 2.0 is the modern open-source successor to earlier crescent-sighting tools built out of practical field experience in the **ICOP** (*Islamic Crescents' Observation Project*) community and the German sighting portal **[mondsichtung.de](https://www.mondsichtung.de)** (originally founded and operated by the author):

- **Predecessor repositories:**
  - [clicktrend/moonalizer.com](https://github.com/clicktrend/moonalizer.com) — original web observatory
  - [clicktrend/moonalizer.js](https://github.com/clicktrend/moonalizer.js) — early JavaScript crescent calculation library
- **Community references:**
  - [mondsichtung.de](https://www.mondsichtung.de) — German Hilal sighting reports & maps
  - [ICOP — International Astronomical Center](https://astronomycenter.net/icop.html) — global crescent observation network

Historically, generating crescent visibility maps relied heavily on closed-source Windows desktop software. Moonalizer 2.0 brings interactive global maps, 3D horizon simulation, weather forecasts, and live sky cameras into an open, verifiable, zero-install web app for both experienced observers (visual, binoculars, and daytime CCD imaging) and beginners.

---

## Key Features

- **Framework-Free Astronomy Engine (`src/core/`):**
  - High-precision ephemerides via `astronomy-engine` (VSOP87 / ELP2000), geocentric & topocentric conjunction, observer elevation, and temperature/pressure-corrected Bennett atmospheric refraction.
  - Four widely used sighting criteria evaluated side-by-side:
    - **Odeh (2006)** (*Experimental Astronomy 18, 39–64*)
    - **Yallop (1997)** (*NAO Technical Note 69*)
    - **SAAO (1993)** (*Caldwell & Laney*)
    - **Diyanet / Istanbul (2016)** (elongation ≥ 8° & altitude ≥ 5°)
  - Supports both **evening first crescent** and **morning last crescent**.
- **Interactive 3D Globe (CesiumJS):**
  - Smooth global visibility contours via Marching Squares (`d3-contour`) computed off the main thread in a Web Worker.
  - Translucent day/twilight/night solar terminator synced to the selected location's sunset/best time or live clock.
  - Optional real-time global IR satellite cloud layer (EUMETSAT / NOAA / JMA) and zoom-adaptive city labels.
  - Two choreographed Globe → Horizon transitions (*Direct Helicopter Descent* and *Orbital Limb*).
- **360° Interactive 3D Horizon & Sky Simulator:**
  - Pixel-locked directly onto Cesium's 3D terrain and real Sun position (zero jump across transitions).
  - Sighting timeline starting **2 hours before sunset (`-2h`)** for telescope setup, solar alignment, and daytime CCD stacking — plus a free **24h / Live (`Now`)** mode.
  - Realistic twilight & night sky darkening (golden hour → civil → nautical → astronomical night + emerging starfield) and optional 3-layer Open-Meteo horizon clouds & haze.
  - Physically oriented bright-limb lunar crescent, 10×50 binoculars (`5°`) FOV reticle, contextual hover/tap Moon optics loupe, nearby bright planets as sky anchors, and live instant criteria HUD.
- **Weather-Backed Sighting Probability (Open-Meteo):**
  - Automatic data selection: **Live Forecast + Aerosol/Dust (AOD)** (up to 15 days), **ERA5 Historical Reanalysis** (back to 1940), and **10-year ERA5 Climatology** for far-future Hijri months.
  - Altitude- and phase-aware sky transparency scoring plus a practical layperson field guide (arm-length fist/finger rule).
- **Nearby Live Cameras & Observatories (Horizon View):**
  - Curated free 24/7 observatory & Live TV feeds + optional nearby **Windy Webcams API v3** lookup within 50 km, with inline embedded playback and one-click **Jump** to any camera's exact horizon coordinates.
- **Multilingual & Native RTL (12 Languages):**
  - German, English, Arabic (`RTL`), Turkish, Indonesian, Malay, Urdu (`RTL`), Persian (`RTL`), French, Bengali, Bosnian, and Spanish.

---

## Quick Start

```bash
git clone https://github.com/clicktrend/moonalizer.git
cd moonalizer
npm install
npm run dev
```

Moonalizer runs out-of-the-box with **zero API keys required**. To enable nearby Windy webcams locally, copy `.env.example` to `.env.local` and add a free Windy Webcams API key.

### Tests & Production Build

```bash
npm test
npm run build
```

---

## Deploying to Cloudflare Pages (Free Tier — $0/mo)

Moonalizer is designed as a static SPA with an optional Cloudflare Pages Function (`functions/api/webcams.ts`) that keeps your `WINDY_API_KEY` secret server-side with 5-minute edge caching:

```bash
npm run build
npx wrangler login
npx wrangler pages project create moonalizer --production-branch main
npx wrangler pages deploy dist --project-name moonalizer --branch main

# Optional: enable nearby Windy webcams server-side
npx wrangler pages secret put WINDY_API_KEY --project-name moonalizer
```

---

## Open-Source & Data Attribution

- **Astronomy & Visualization:** [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT), [CesiumJS](https://cesium.com/platform/cesiumjs/) (Apache-2.0), [d3-contour](https://github.com/d3/d3-contour) (ISC), [React](https://react.dev/) (MIT).
- **Weather & Historical Climate:** [Open-Meteo](https://open-meteo.com/) (Forecast, Air Quality & ERA5 Reanalysis).
- **Basemaps & Geocoding:** Esri World Imagery & World Boundaries, CARTO Dark Matter, [OpenStreetMap / Nominatim](https://nominatim.openstreetmap.org/).
- **Cloud & Webcam Layers:** [Global Cloud Map](https://clouds.matteason.co.uk/) (EUMETSAT / NOAA / JMA), [Windy Webcams API](https://api.windy.com/webcams), and public observatory skycams (IAC Teide/GTC, ESO Paranal/La Silla, ALMA, Calar Alto, Skinakas, Siding Spring, Kitt Peak, Lick).

---

## Contributing

Contributions are very welcome! Especially valuable areas:
- Additional regional criteria (e.g., **MABIMS**, **Umm al-Qura**, **Ilyas**, **Shaukat**)
- Native speaker polish for the 12 locales in `src/i18n/locales/`
- Curated open observatory horizon/all-sky webcams in `src/core/liveCameras.ts`
- Verified community sighting report overlays

---

## License

[MIT](./LICENSE) — Copyright (c) 2026 Kadir Yücel
