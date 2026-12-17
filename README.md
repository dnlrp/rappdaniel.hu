# rappdaniel.hu

- `site/` – a rappdaniel.hu nyitóoldal. Push után a GitHub Pages automatikusan kiteszi.
- `site/wind/` – szélenergia-térkép (rappdaniel.hu/wind, noindex). Tartalom: `adat.js` (kézzel, forrással és bizonyosságjelöléssel), alaptérkép: `alap.js` (a `tools/wind-alap.py` generálja OSM/geoHungary és Natural Earth adatból).
- `apps-script/` – a Bagel osztály honlapja (Google Apps Script). Push után a GitHub Action `clasp`-pal feltölti, és új verziót tesz a meglévő webalkalmazás-telepítésre (a link nem változik).

A személyes adatok (email-címek, titkos naptár-címek, bankszámla) **nincsenek** a repóban: a `titkos.gs` csak az Apps Script projektben él, a telepítés megtartja.
