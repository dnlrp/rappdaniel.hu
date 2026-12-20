/* Angol szövegek az adat.js-hez. Csak a fordítandó mezők; a nevek (települések, csomópontok, cégek) eredetiben maradnak.
   Az app.js akkor hívja meg, ha az oldal angolul fut. */
window.ADAT_EN = function (D) {
  D.allapot = '20 December 2026';
  const F = {
    mekh2K: 'MEKH (regulator) – Tender notice, 2026/II wind grid-capacity tender, with Annexes 1–15 (19 Dec 2026)',
    mekh2H: 'MEKH – Announcement of the 2026/II call for bids (19 Dec 2026)',
    mekh2T: 'MEKH – term sheet under Section 7(11) of the EMR decree: key terms of the energy-community minority stake (19 Dec 2026)',
    mekhE: 'MEKH (regulator) – summary evaluation of the tender results, with Annexes 1–2 (13 Dec 2026)',
    mekhB: 'MEKH – bid-opening documents (3 Nov 2026)',
    mszet: 'Hungarian Wind Energy Association (MSZÉT) – statistics: wind farms in Hungary (Apr 2011, archived; reproduced in the Hungarian Wikipedia list of wind farms)',
    emaps: 'Electricity Maps – Grid in review 2025: Hungary (share of generation and consumption)',
    alteo: 'ALTEO Nyrt. extraordinary disclosure, 1 Jun 2026 – Ács, final building permit',
    portB: 'Portfolio, 1 Jul 2026 – Bana, 4 × 7.2 MW, 215 m',
    vgB: 'Világgazdaság, 16 Aug 2026 – 323.3 MW national capacity; Bana 28.8 MW final permit',
    ecoxK: 'economx, 24 Sep 2026 – 325 MW (Energiaklub, András Perger)',
    h444: '444, 3 Nov 2026 – bid opening: 37 bidders, 46 bids, 1,834 MVA, 2,289 MW (based on MEKH’s bid-opening summary)',
    vg2013: 'Világgazdaság, Jul 2013 – the 2009 410 MW tender (68 companies, 1,175.75 MW)',
    wolf: 'Wolf Theiss – withdrawal of the 2009 tender (15 Jul 2010)',
    cms: 'CMS, 4 Aug 2026 – 199 m maximum nacelle height (promulgated 30 Jul 2026)',
    gwa: 'Global Wind Atlas 3 – mean wind speed at 150 m (DTU, World Bank; CC-BY 4.0)',
    telex: 'Telex, 16 Jul 2026 – 330 MW, 4 GW target, Vadosfa',
    egov: 'Government newsletter, 30 Aug 2026 – details, 25 districts',
    bij: 'Hungary’s 702 MVA grid tender explained (node list, rules)',
    ecox: 'economx, 13 Dec 2026 – results by node',
    portE: 'Portfolio, 13 Dec 2026 – 46 bids, winners',
    hvg: 'hvg, 13 Dec 2026 – removal of Szombathely OVIT',
    portU: 'Portfolio, 16 Dec 2026 – new ~400 MW round',
    alon: 'alon.hu – new tender on 21 December (István Kapitány)',
    osmT: 'OpenStreetMap wind turbines (generator:source=wind), from the Overture Maps 16 Dec 2026 release (ODbL)',
    osmH: 'OpenStreetMap – 120–750 kV lines and substations (ODbL), via the Overture Maps 16 Dec 2026 release',
    osm: 'OpenStreetMap / geoHungary – county and municipal boundaries (ODbL)',
    ne: 'Natural Earth – rivers, lakes (public domain)'
  };
  for (const k in F) if (D.forrasok[k]) D.forrasok[k].n = F[k];

  const H = [
    {v: '≈325 MW', c: 'Installed wind capacity', tipus: 'Statistics',
     m: 'Energiaklub cites 325 MW, Világgazdaság 323.3 MW based on the latest grid statistics, Telex 330 MW. The 2011 MSZÉT compilation gives 329.3 MW. Essentially unchanged since 2011.'},
    {v: '31 farms · 172 turbines', c: 'Operating wind farms', tipus: 'Statistics',
     m: 'The 2011 MSZÉT list, grouped by municipality (31 sites, 172 turbines). In Komárom-Esztergom the table is incomplete, so turbine counts there come from OSM: 70 turbines, i.e. 141 MW with 2 MW machines, giving a national total of 328.9 MW, close to MSZÉT’s own 329.3 MW total.'},
    {v: '1.7%', c: 'Share of domestic generation (2025)', tipus: 'Measured',
     m: 'Electricity Maps: 1.7% of domestic generation in 2025 (0.3 percentage points less than in 2024). In consumption, tracing imports, 3.9%.'},
    {v: '4,000 MW', c: 'Government target', tipus: 'Announcement',
     m: 'Tendered by 2030. Under Round 1, commercial operation must start by 30 September 2032 at the latest.'},
    {v: '702 MVA', c: 'Round 1 offered', tipus: 'Official'},
    {v: '253.9 MVA', c: 'Round 1 awarded (36%)', tipus: 'Official'},
    {v: '300 MVA', c: 'Round 2 offered (bids: 1 Mar – 15 Apr 2027)', tipus: 'Official',
     m: 'Two nodes: Bicske Dél (100 MVA, 132 kV) and Gönyű (200 MVA, 400 kV). Bids can be submitted from 12:00 on 1 March to 12:00 on 15 April 2027; results by 9 June 2027 at the latest. Portfolio had earlier reported a round of about 400 MW; the tender notice offers 300 MVA.'}
  ];
  D.hozam.forEach((h, i) => Object.assign(h, H[i]));

  const PM = {
    'Ács': 'Turbine count from OSM (22 within Ács, 1 just across the Bábolna border in the same row). Capacity = 23 × 2 MW: per the MSZÉT list, the county’s machines are 2 MW.',
    'Kisigmánd': 'Turbine count from OSM (19). Capacity = 19 × 2 MW (MSZÉT unit size). The MSZÉT table lists 25 turbines and 50 MW, but its county rows are incomplete.',
    'Nagyigmánd': 'Turbine count from OSM (15). Capacity = 15 × 2 MW (MSZÉT unit size). The MSZÉT table lists 9 turbines and 18 MW, but its county rows are incomplete.'
  };
  D.parkok.forEach((p) => { if (PM[p.t]) p.m = PM[p.t]; });

  const E = [
    {ev: 'permit: 20 May 2026', m: '2 × 7 MW + 1 × 6 MW, 19.95 MW grid connection. According to the company, construction starts in the first half of 2027.'},
    {ev: 'final permit: July 2026', m: '4 × 7.2 MW, 170 m rotor, 215 m tip height. No news yet on the start of construction.'}
  ];
  D.engedelyes.forEach((p, i) => Object.assign(p, E[i]));

  const CM = {
    'Kisbér': '1.7 MVA remained: capacity below 14 MVA could not be awarded.',
    'Komárom Ipari Park': '0.4 MVA remained due to the 14 MVA minimum.',
    'Ócsa': 'The largest lot. A single bid arrived and won unopposed with 10 points out of 100; 206 MVA remained unallocated.',
    'Székesfehérvár Nyugat': 'No bids received.',
    'Szombathely OVIT': 'On 11 December the minister removed it from the tender at the request of the Ministry of Defence and the Ministry for the Living Environment. It drew the most bids, 15: 755 MVA requested against the 200 offered. All became invalid.'
  };
  D.csomopontok.forEach((p) => {
    if (CM[p.nev]) p.m = CM[p.nev];
    p.ny.forEach((n) => { n[0] = n[0].replace(' (részben)', ' (partial)').replace(' (verseny nélkül)', ' (unopposed)'); });
  });
  D.fordulo2.forEach((p) => { p.jaras = p.jaras.replace('Bicskei járás', 'Bicske district').replace('Győri járás', 'Győr district'); p.csatl = '30 September 2030'; });
  D.egyeb[0].m = 'In 2024, 700 MW of connection rights went to two companies. One lost its right for non-payment of the fee; there is no news of a re-tender.';
};
