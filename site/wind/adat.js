/* Kézzel gondozott adatok a /wind oldalhoz. Állapot: 2026-12-17.
   biz: 'B' = [Biztos] több, egymástól független forrás egyezik
        'V' = [Valószínű] egy megbízható forrás, vagy közelítés
        'S' = [Spekulatív] hiányos vagy ellentmondó adat
   A pontok helye a TELEPÜLÉS középpontja (OSM-körvonalból), nem a turbinák vagy az alállomás pontos helye. */
window.ADAT = {
  allapot: '2026. december 17.',

  forrasok: {
    mekhE:  {n: 'MEKH – összefoglaló értékelés a pályázat eredményéről (2026-12-13)', u: 'https://mekh.hu/osszefoglalo-ertekeles-a-kozep--es-nagyfeszultsegu-halozaton-elerheto-szabad-kapacitasok-kiosztasara-kiirt-palyazat-eredmenyerol', g: 'Hivatalos'},
    mekhB:  {n: 'MEKH – bontási dokumentumok (2026-11-03)', u: 'https://mekh.hu/bontasi-dokumentumok-', g: 'Hivatalos'},
    mavir:  {n: 'MAVIR – erőművi beépített teljesítőképesség (2026-10-01), a holaszel.hu közlése szerint', u: 'https://www.mavir.hu/', g: 'Hivatalos'},
    echarts:{n: 'energy-charts.info (Fraunhofer ISE; MAVIR / ENTSO-E) – mért termelés', u: 'https://energy-charts.info', g: 'Mért'},
    gwa:    {n: 'Global Wind Atlas 3 – 150 m-es átlagos szélsebesség (DTU, World Bank; CC-BY 4.0)', u: 'https://globalwindatlas.info', g: 'Modell'},
    holaszel:{n: 'holaszel.hu (Percze Rajmond) – parklista, élő és éves adatok, idővonal, pályázati összesítés', u: 'https://holaszel.hu', g: 'Összesítő'},
    telex:  {n: 'Telex, 2026-07-16 – 330 MW, 4 GW cél, Vadosfa', u: 'https://telex.hu/gazdasag/2026/07/16/rrf-unios-forras-kapitany-istvan-szelenergia-megujulo-energiamix', g: 'Sajtó'},
    schoen: {n: 'Schoenherr – Hungary’s wind energy comeback', u: 'https://www.schoenherr.eu/content/hungary-s-wind-energy-comeback-on-steroids-from-frozen-to-4-gw-in-four-years', g: 'Sajtó'},
    egov:   {n: 'Kormányzati hírlevél, 2026-08-30 – részletek, 25 járás', u: 'https://hirlevel.egov.hu/2026/08/30/szelenergia-palyazatok-reszletek-es-hataridok/', g: 'Hivatalos'},
    bij:    {n: 'Hungary’s 702 MVA grid tender explained (csomópontlista, szabályok)', u: 'https://bijenjalili.com/articles/hungary-702-mva-grid-capacity-tender/', g: 'Sajtó'},
    ecox:   {n: 'economx, 2026-12-13 – eredmény csomópontonként', u: 'https://www.economx.hu/magyar-gazdasag/2026/12/13/kihirdettek-a-szeleromu-tender-eredmenyet-36-szazaleka-kelt-el/', g: 'Sajtó'},
    portE:  {n: 'Portfolio, 2026-12-13 – 46 pályázat, nyertesek', u: 'https://www.portfolio.hu/gazdasag/20261213/megvan-a-szeleromu-palyazat-eredmenye-negy-helyszinen-tarolt-egy-cegcsoport-az-mvm-ures-kezzel-tavozott-883356', g: 'Sajtó'},
    hvg:    {n: 'hvg, 2026-12-13 – Szombathely OVIT kivétele', u: 'https://hvg.hu/gazdasag/20261213_szeleromutender-szombathely-csatlakozasi-pont-kihuzas-mekh', g: 'Sajtó'},
    portU:  {n: 'Portfolio, 2026-12-16 – újabb ~400 MW-os kör', u: 'https://www.portfolio.hu/gazdasag/20261216/ezt-nem-lattuk-jonni-ujabb-csavar-a-magyar-szeleromuvek-ugyeben-valamiert-nagyon-siet-a-kormany-884096', g: 'Sajtó'},
    alon:   {n: 'alon.hu – december 21-én új pályázat (Kapitány I.)', u: 'https://www.alon.hu/orszagos-hirek/2026/12/december-21-en-ujabb-szeleromu-palyazat-indul-fontos-bejelentest-tett-a-miniszter', g: 'Sajtó'},
    osm:    {n: 'OpenStreetMap / geoHungary – megye- és településhatárok (ODbL)', u: 'https://github.com/wuerdo/geoHungary', g: 'Térképalap'},
    ne:     {n: 'Natural Earth – folyók, tavak (közkincs)', u: 'https://www.naturalearthdata.com/', g: 'Térképalap'}
  },

  /* Felső sáv: országos „hozamok” */
  hozam: [
    {ik: 'turbina', v: '325 MW', c: 'Beépített szélkapacitás', biz: 'B', tipus: 'Statisztika', f: ['mavir', 'holaszel', 'telex'],
     m: 'MAVIR, 2026. október 1. A parkonkénti lista összege 329,1 MW; a 4 MW-os eltérés oka nem ismert. 2010–2011 óta lényegében változatlan.'},
    {ik: 'park', v: '31 park · 172 torony', c: 'Működő szélparkok', biz: 'V', tipus: 'Statisztika', f: ['holaszel'], m: 'A 2011-es MSZÉT-lista, a Komárom-Esztergom megyei parkok MEKH-engedélyek és OSM-toronyhelyek szerint.'},
    {ik: 'termeles', v: '1,5%', c: 'A hazai áramtermelésből (2025)', biz: 'B', tipus: 'Mért', f: ['holaszel', 'echarts'],
     m: '2025-ben 0,56 TWh a 37,6 TWh-s hazai nettó termelésből (Eurostat). Kihasználtság 2025-ben 19,6%, 2015 óta átlagosan kb. 22%.'},
    {ik: 'cel', v: '4 000 MW', c: 'Kormányzati cél', biz: 'B', tipus: 'Bejelentés', f: ['telex', 'schoen', 'alon', 'holaszel'], m: 'Kiírás 2030-ig; a holaszel.hu szerint az üzembe helyezés céldátuma 2032 vége.'},
    {ik: 'mva', v: '702 MVA', c: '1. forduló meghirdetve', biz: 'B', tipus: 'Hivatalos', f: ['mekhE', 'ecox', 'holaszel']},
    {ik: 'ok', v: '253,9 MVA', c: '1. forduló kiosztva (36%)', biz: 'B', tipus: 'Hivatalos', f: ['mekhE', 'ecox', 'holaszel']},
    {ik: 'uj', v: '≈400 MW', c: 'Új kör, dec. 21-től', biz: 'V', tipus: 'Bejelentés', f: ['portU', 'alon'], m: 'A méretet csak a Portfolio értesülése adja, a helyszínek nem ismertek.'}
  ],

  /* Működő szélparkok: a holaszel.hu 31 parkos listája (a 2011-es MSZÉT-lista, a Komárom-Esztergom megyei parkok
     MEKH-engedélyek és OSM-toronyhelyek szerint). Összesen 31 park, 172 torony, 329,1 MW; a MAVIR szerint 325,1 MW. */
  parkok: [
    {t: 'Levél', nev: 'Levél', megye: 'Győr-Moson-Sopron', mw: 48, db: 24, ev: '2006, 2008', biz: 'V', f: ['holaszel']},
    {t: 'Ács', nev: 'Ács', megye: 'Komárom-Esztergom', mw: 46, db: 23, ev: '2008, 2010', biz: 'V', f: ['holaszel']},
    {t: 'Kisigmánd', nev: 'Kisigmánd', megye: 'Komárom-Esztergom', mw: 38, db: 19, ev: '2009', biz: 'V', f: ['holaszel']},
    {t: 'Ikervár', nev: 'Ikervár', megye: 'Vas', mw: 34, db: 17, ev: '2011', biz: 'V', f: ['holaszel']},
    {t: 'Nagyigmánd', nev: 'Nagyigmánd', megye: 'Komárom-Esztergom', mw: 30, db: 15, ev: '2009, 2010', biz: 'V', f: ['holaszel']},
    {t: 'Bőny', nev: 'Bőny', megye: 'Győr-Moson-Sopron', mw: 25, db: 13, ev: '2009, 2010', biz: 'V', f: ['holaszel']},
    {t: 'Mosonmagyaróvár', nev: 'Mosonmagyaróvár', megye: 'Győr-Moson-Sopron', mw: 21.2, db: 12, ev: '2003, 2005, 2006', biz: 'V', f: ['holaszel']},
    {t: 'Bábolna', nev: 'Bábolna', megye: 'Komárom-Esztergom', mw: 15, db: 7, ev: '2010', biz: 'V', f: ['holaszel']},
    {t: 'Csém', nev: 'Csém', megye: 'Komárom-Esztergom', mw: 12, db: 6, ev: '2010', biz: 'V', f: ['holaszel']},
    {t: 'Sopronkövesd', nev: 'Sopronkövesd', megye: 'Győr-Moson-Sopron', mw: 12, db: 4, ev: '2008', biz: 'V', f: ['holaszel']},
    {t: 'Jánossomorja', nev: 'Jánossomorja', megye: 'Győr-Moson-Sopron', mw: 11.8, db: 6, ev: '2008, 2010', biz: 'V', f: ['holaszel']},
    {t: 'Nagylózs', nev: 'Nagylózs', megye: 'Győr-Moson-Sopron', mw: 11, db: 4, ev: '2008', biz: 'V', f: ['holaszel']},
    {t: 'Csetény', nev: 'Csetény', megye: 'Veszprém', mw: 4, db: 2, ev: '2006', biz: 'V', f: ['holaszel']},
    {t: 'Mosonszolnok', nev: 'Mosonszolnok', megye: 'Győr-Moson-Sopron', mw: 2, db: 3, ev: '2002, 2007', biz: 'V', f: ['holaszel']},
    {t: 'Bakonycsernye', nev: 'Bakonycsernye', megye: 'Fejér', mw: 2, db: 1, ev: '2007', biz: 'V', f: ['holaszel']},
    {t: 'Pápakovácsi', nev: 'Pápakovácsi', megye: 'Veszprém', mw: 2, db: 1, ev: '2008', biz: 'V', f: ['holaszel']},
    {t: 'Lövő', nev: 'Lövő', megye: 'Győr-Moson-Sopron', mw: 2, db: 1, ev: '2010', biz: 'V', f: ['holaszel']},
    {t: 'Szápár', nev: 'Szápár', megye: 'Veszprém', mw: 2, db: 1, ev: '2005', biz: 'V', f: ['holaszel']},
    {t: 'Felsőzsolca', nev: 'Felsőzsolca', megye: 'Borsod-Abaúj-Zemplén', mw: 1.8, db: 1, ev: '2006', biz: 'V', f: ['holaszel']},
    {t: 'Mezőtúr', nev: 'Mezőtúr', megye: 'Jász-Nagykun-Szolnok', mw: 1.5, db: 1, ev: '2006', biz: 'V', f: ['holaszel']},
    {t: 'Törökszentmiklós', nev: 'Törökszentmiklós', megye: 'Jász-Nagykun-Szolnok', mw: 1.5, db: 1, ev: '2006', biz: 'V', f: ['holaszel']},
    {t: 'Vönöck', nev: 'Vönöck', megye: 'Vas', mw: 0.85, db: 1, ev: '2008', biz: 'V', f: ['holaszel']},
    {t: 'Erk', nev: 'Erk', megye: 'Heves', mw: 0.8, db: 1, ev: '2005', biz: 'V', f: ['holaszel']},
    {t: 'Újrónafő', nev: 'Újrónafő', megye: 'Győr-Moson-Sopron', mw: 0.8, db: 1, ev: '2005', biz: 'V', f: ['holaszel']},
    {t: 'Csorna', nev: 'Csorna', megye: 'Győr-Moson-Sopron', mw: 0.8, db: 1, ev: '2007', biz: 'V', f: ['holaszel']},
    {t: 'Mecsér', nev: 'Mecsér', megye: 'Győr-Moson-Sopron', mw: 0.8, db: 1, ev: '2007', biz: 'V', f: ['holaszel']},
    {t: 'Vép', nev: 'Vép', megye: 'Vas', mw: 0.6, db: 1, ev: '2005', biz: 'V', f: ['holaszel']},
    {t: 'Ostffyasszonyfa', nev: 'Ostffyasszonyfa', megye: 'Vas', mw: 0.6, db: 1, ev: '2006', biz: 'V', f: ['holaszel']},
    {t: 'Kulcs', nev: 'Kulcs', megye: 'Fejér', mw: 0.6, db: 1, ev: '2001', biz: 'V', f: ['holaszel']},
    {t: 'Várpalota', nev: 'Inota (Várpalota)', megye: 'Veszprém', mw: 0.25, db: 1, ev: '2000', biz: 'V', f: ['holaszel']},
    {t: 'Bükkaranyos', nev: 'Bükkaranyos', megye: 'Borsod-Abaúj-Zemplén', mw: 0.23, db: 1, ev: '2005', biz: 'V', f: ['holaszel']}
  ],

  /* Jogerős építési engedéllyel rendelkező, még nem épült parkok */
  engedelyes: [
    {t: 'Ács', nev: 'Ács (ALTEO)', mw: 19.95, db: 3, ev: 'engedély: 2026. május 20.', biz: 'V', f: ['holaszel'], dx: 10, dy: 10,
     m: '2 × 7 MW + 1 × 6 MW, 19,95 MW hálózati csatlakozás. A cég szerint a kivitelezés 2027 első felében kezdődik.'},
    {t: 'Bana', nev: 'Bana', mw: 28.8, db: 4, ev: 'engedély: 2026. július', biz: 'V', f: ['holaszel'],
     m: '4 × 7,2 MW, 170 m-es rotor, 215 m összmagasság. Az építés megkezdéséről még nincs hír.'}
  ],

  /* 1. forduló (MEKH, 2026): 9 csatlakozási pont, 702 MVA. dx/dy: px-eltolás, hogy az egy településen lévők ne fedjék egymást. */
  csomopontok: [
    {t: 'Ács',             nev: 'Ács Katódgyár',        kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Gemenc', 14.3], ['Euronergy Thebe (részben)', 35.7]], dx: -4, dy: 16},
    {t: 'Dunaújváros',     nev: 'Dunaújváros Dél',      kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Wind Alpha', 14.3], ['Trantor SU Beta (részben)', 35.7]]},
    {t: 'Iváncsa',         nev: 'Iváncsa',              kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Wind Beta', 28.7], ['GORDON Energy (részben)', 21.3]]},
    {t: 'Kisbér',          nev: 'Kisbér',               kv: 22,  mva: 16,  kioszt: 14.3, ny: [['Greenergy Wind Gamma', 14.3]], m: '1,7 MVA maradt: 14 MVA-nál kisebb kapacitást nem lehetett kiosztani.'},
    {t: 'Komárom',         nev: 'Komárom Ipari Park',   kv: 22,  mva: 21,  kioszt: 20.6, ny: [['HELENA Energy', 20.6]], m: '0,4 MVA maradt a 14 MVA-s minimum miatt.'},
    {t: 'Ócsa',            nev: 'Ócsa',                 kv: 220, mva: 255, kioszt: 49,   ny: [['8G Energy Wind Two (verseny nélkül)', 49]], m: 'A legnagyobb tétel. Egyetlen pályázat jött, verseny nélkül nyert 100-ból 10 ponttal; 206 MVA kiosztatlan maradt.'},
    {t: 'Székesfehérvár',  nev: 'Székesfehérvár Nyugat',kv: 132, mva: 40,  kioszt: 0,    ny: [], m: 'Nem érkezett pályázat.'},
    {t: 'Szombathely',     nev: 'Szombathely Észak',    kv: 22,  mva: 20,  kioszt: 20,   ny: [['Bloch3 Alfa Kft.', 20]], dx: -5, dy: -7},
    {t: 'Szombathely',     nev: 'Szombathely OVIT',     kv: 132, mva: 200, kioszt: 0,    ny: [], visszavonva: 1, dx: 6, dy: 6,
       m: 'December 11-én a miniszter kivette a pályázatból, a Honvédelmi és az Élő Környezetért Felelős Minisztérium jelzésére. Ide jött a legtöbb, 15 pályázat: 755 MVA igény a kiírt 200-ra. Mind érvénytelen lett.'}
  ],
  csomopont_biz: {mva: 'B', hely: 'V', nyertes: 'B', f: ['mekhE', 'mekhB', 'holaszel', 'ecox', 'hvg']},

  /* Korábbi, 2024-es csatlakozási kör */
  egyeb: [
    {t: 'Vadosfa', nev: 'Vadosfa 2024', mva: 700, biz: 'V', f: ['telex'],
     m: '2024-ben 700 MW csatlakozási jog két cégnek. Az egyik a díj meg nem fizetése miatt elvesztette, újrakiírásról nincs hír.'}
  ],

  /* 25 könnyített (gyorsított engedélyezésű) járás – a térképen a járásszékhely körvonala látszik, nem a járás határa */
  jarasok: ['Aszód','Bácsalmás','Dunaújváros','Enying','Gyöngyös','Győr','Kisbér','Kiskunhalas','Komárom','Körmend','Kőszeg','Monor',
            'Mosonmagyaróvár','Nagykanizsa','Oroszlány','Pécs','Sárbogárd','Sárvár','Sopron','Székesfehérvár','Szombathely','Várpalota',
            'Vasvár','Zalaegerszeg','Zalaszentgrót'],

  varosok: ['Budapest','Debrecen','Szeged','Miskolc','Pécs','Győr','Nyíregyháza','Kecskemét','Székesfehérvár','Szombathely']
};
