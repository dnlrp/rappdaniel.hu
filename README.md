# rappdaniel.hu

- `site/` – a rappdaniel.hu nyitóoldal. Push után a GitHub Pages automatikusan kiteszi.
- `site/wind/` – szélenergia-térkép (rappdaniel.hu/wind, a főoldal szél-ikonja linkeli). Tartalom: `adat.js` (kézzel, forrással és bizonyosságjelöléssel), alaptérkép: `alap.js` (`tools/wind-alap.py`, OSM/geoHungary + Natural Earth), szélsebesség: `szel.js` (`tools/wind-szel.py`, Global Wind Atlas 150 m), hálózat és védett területek: `reteg.js` (`tools/wind-reteg.py`, OSM az Overture Maps base témáján át, bbox szerint szűrt parquet-kivonatból).
- `apps-script/` – a Bagel osztály honlapja (Google Apps Script). Push után a GitHub Action `clasp`-pal feltölti, és új verziót tesz a meglévő webalkalmazás-telepítésre (a link nem változik).

A személyes adatok (email-címek, titkos naptár-címek, bankszámla) **nincsenek** a repóban: a `titkos.gs` csak az Apps Script projektben él, a telepítés megtartja.
