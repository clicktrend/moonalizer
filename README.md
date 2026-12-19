# Moonalizer 2.0 — Hilal Sichtbarkeits-Observatorium

Open-Source 3D-Observatorium für die astronomische und praktische Mondsichtung (*Hilal*), komplett im Browser.

## Features (Stufe 1 & 2)

- **Framework-freie Astronomie-Engine (`src/core/`):**
  - Ephemeriden via `astronomy-engine` (VSOP87/ELP2000), geozentrische & topozentrische Konjunktion, Standort-Höhe ü. NN und Druck-/Temperatur-korrigierte atmosphärische Refraktion (Bennett).
  - Vier anerkannte Kriterien im direkten Vergleich: **Odeh (2006)**, **Yallop (1997)**, **SAAO (1993)** und **Diyanet / Istanbul (2016)**.
  - Unterstützung für **Abendsichel** (*First Crescent*) und **Morgensichel** (*Last Crescent*).
- **3D-Globus (CesiumJS):**
  - Läuft out-of-the-box ohne API-Key (freie Satelliten- & Dark-Basemaps; optional mit `VITE_CESIUM_ION_TOKEN` für Cesium World Terrain).
  - Glatte **Marching-Squares-Sichtbarkeitskonturen** (`d3-contour`), live im Web Worker berechnet.
- **Interaktive Horizont-Ansicht:**
  - Realistischer Dämmerungsverlauf, physikalisch korrekt gekippte Mondsichel (*Bright Limb Angle*) + vergrößerte Optik-Lupe.
  - Vollständige Mond-Bahnkurve ab 20 Minuten **vor** Sonnenuntergang inkl. **Sonnen-Kalibrierungsvektor**, 5°-Gitter, 10×50-Fernglas-Gesichtsfeld, nahen Planeten als Himmels-Ankern und direktem **Street-View-Deep-Link** exakt in Mondrichtung.
- **Wetter & Laien-Guide (Open-Meteo):**
  - Automatische Quellenwahl: **Live-Vorhersage + Aerosol/Staub (AOD)** (bis 16 Tage), **ERA5-Historie** (zurück bis 1940) und **mehrjährige ERA5-Klimatologie** für ferne Zukunftsdaten.
  - Kombinierte Sichtungs-Wahrscheinlichkeit, Zeitfenster, Himmelsrichtung, **Faust-/Finger-Regel** und **Rotlicht-Modus** für den Feldeinsatz.

## Starten

```bash
npm install
npm run dev
```

## Tests & Build

```bash
npm test
npm run build
```
