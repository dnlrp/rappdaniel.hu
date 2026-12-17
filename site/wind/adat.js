/* Kézzel gondozott adatok a /wind oldalhoz. Állapot: 2026-12-17.
   biz: 'B' = [Biztos] több, egymástól független forrás egyezik
        'V' = [Valószínű] egy megbízható forrás, vagy közelítés
        'S' = [Spekulatív] hiányos vagy ellentmondó adat
   A pontok helye a TELEPÜLÉS középpontja (OSM-körvonalból), nem a turbinák vagy az alállomás pontos helye. */
window.ADAT = {
  allapot: '2026. december 17.',

  forrasok: {
    wiki:   {n: 'Wikipedia – Wind power in Hungary', u: 'https://en.wikipedia.org/wiki/Wind_power_in_Hungary'},
    wd:     {n: 'Wikidata – magyarországi szélerőmű-elemek', u: 'https://www.wikidata.org/wiki/Q872662'},
    twp:    {n: 'The Wind Power – Hungary (névlista)', u: 'https://www.thewindpower.net/country_windfarms_en_39_.php'},
    telex:  {n: 'Telex, 2026-07-16 – 330 MW, 4 GW cél, Vadosfa', u: 'https://telex.hu/gazdasag/2026/07/16/rrf-unios-forras-kapitany-istvan-szelenergia-megujulo-energiamix'},
    schoen: {n: 'Schoenherr – Hungary’s wind energy comeback', u: 'https://www.schoenherr.eu/content/hungary-s-wind-energy-comeback-on-steroids-from-frozen-to-4-gw-in-four-years'},
    egov:   {n: 'Kormányzati hírlevél, 2026-08-30 – részletek, 25 járás', u: 'https://hirlevel.egov.hu/2026/08/30/szelenergia-palyazatok-reszletek-es-hataridok/'},
    bij:    {n: 'Hungary’s 702 MVA grid tender explained (csomópontlista, szabályok)', u: 'https://bijenjalili.com/articles/hungary-702-mva-grid-capacity-tender/'},
    ecox:   {n: 'economx, 2026-12-13 – eredmény csomópontonként', u: 'https://www.economx.hu/magyar-gazdasag/2026/12/13/kihirdettek-a-szeleromu-tender-eredmenyet-36-szazaleka-kelt-el/'},
    portE:  {n: 'Portfolio, 2026-12-13 – 46 pályázat, nyertesek', u: 'https://www.portfolio.hu/gazdasag/20261213/megvan-a-szeleromu-palyazat-eredmenye-negy-helyszinen-tarolt-egy-cegcsoport-az-mvm-ures-kezzel-tavozott-883356'},
    hvg:    {n: 'hvg, 2026-12-13 – Szombathely OVIT kivétele', u: 'https://hvg.hu/gazdasag/20261213_szeleromutender-szombathely-csatlakozasi-pont-kihuzas-mekh'},
    portU:  {n: 'Portfolio, 2026-12-16 – újabb ~400 MW-os kör', u: 'https://www.portfolio.hu/gazdasag/20261216/ezt-nem-lattuk-jonni-ujabb-csavar-a-magyar-szeleromuvek-ugyeben-valamiert-nagyon-siet-a-kormany-884096'},
    alon:   {n: 'alon.hu – december 21-én új pályázat (Kapitány I.)', u: 'https://www.alon.hu/orszagos-hirek/2026/12/december-21-en-ujabb-szeleromu-palyazat-indul-fontos-bejelentest-tett-a-miniszter'},
    osm:    {n: 'OpenStreetMap / geoHungary – megye- és településhatárok', u: 'https://github.com/wuerdo/geoHungary'},
    ne:     {n: 'Natural Earth – folyók, tavak', u: 'https://www.naturalearthdata.com/'}
  },

  /* Felső sáv: országos „hozamok” */
  hozam: [
    {ik: 'turbina', v: '≈330 MW', c: 'Beépített szélkapacitás', biz: 'B', f: ['telex', 'wiki', 'schoen'], m: '2010–2011 óta lényegében változatlan.'},
    {ik: 'park', v: '≈170 db', c: 'Turbina', biz: 'V', f: ['wiki'], m: 'A Wikipedia 2011-es összesítése: 172 turbina, 39 szélpark. Azóta bontás/csere lehetett.'},
    {ik: 'cel', v: '4 000 MW', c: 'Kormányzati cél 2030-ig', biz: 'B', f: ['telex', 'schoen', 'alon']},
    {ik: 'mva', v: '702 MVA', c: '1. forduló meghirdetve', biz: 'B', f: ['ecox', 'bij', 'portU']},
    {ik: 'ok', v: '253,9 MVA', c: '1. forduló kiosztva (36%)', biz: 'B', f: ['ecox', 'portE', 'portU']},
    {ik: 'uj', v: '≈400 MW', c: 'Új kör, dec. 21-től', biz: 'V', f: ['portU', 'alon'], m: 'A méretet csak a Portfolio értesülése adja, a helyszínek nem ismertek.'}
  ],

  /* Működő szélparkok. mw/db/ev a Wikipedia listájából; a 'kis' tételeknél nincs megbízható szám. */
  parkok: [
    {t: 'Ács',              nev: 'Ácsi szélpark (I–II)',            mw: 74,   db: 37, ev: '2008–2011', biz: 'V', f: ['wiki']},
    {t: 'Kisigmánd',        nev: 'Kisigmándi szélpark',              mw: 50,   db: 25, ev: '2009',      biz: 'V', f: ['wiki', 'twp']},
    {t: 'Ikervár',          nev: 'Ikervári szélpark (I–II)',         mw: 34,   db: 17, ev: '2011',      biz: 'V', f: ['wiki', 'twp']},
    {t: 'Bőny',             nev: 'Bőnyi szélpark',                   mw: 25,   db: 13, ev: '2009–2010', biz: 'V', f: ['wiki']},
    {t: 'Levél',            nev: 'Levéli szélpark',                  mw: 24,   db: 12, ev: '2006–2008', biz: 'V', f: ['wiki']},
    {t: 'Sopronkövesd',     nev: 'Sopronkövesdi szélpark',           mw: 23,   db: 8,  ev: '2008',      biz: 'V', f: ['wiki']},
    {t: 'Mosonmagyaróvár',  nev: 'Mosonmagyaróvári szélparkok (I–VIII)', mw: 21.2, db: 12, ev: '2003–2008', biz: 'V', f: ['wiki', 'wd']},
    {t: 'Bábolna',          nev: 'Bábolnai szélpark',                mw: 15,   db: 7,  ev: '2010',      biz: 'V', f: ['wiki']},
    {t: 'Jánossomorja',     nev: 'Jánossomorjai szélpark',           mw: 10,   db: null, ev: '2010',    biz: 'V', f: ['wiki']},
    {t: 'Mosonszolnok',     nev: 'Mosonszolnoki szélpark (I–II)',    mw: 6,    db: 4,  ev: '2002–2007', biz: 'V', f: ['wiki']},
    {t: 'Kulcs',            nev: 'Kulcsi szélerőmű (az első, 2001)', mw: 0.6,  db: 1,  ev: '2001',      biz: 'V', f: ['wd'], m: 'Wikidata: 600 kW.'},
    {t: 'Ostffyasszonyfa',  nev: 'Ostffyasszonyfai szélerőmű', kis: 1, biz: 'S', f: ['wd']},
    {t: 'Vép',              nev: 'Vépi szélerőmű',               kis: 1, biz: 'S', f: ['wd', 'wiki']},
    {t: 'Csetény',          nev: 'Csetényi szélerőmű',           kis: 1, biz: 'S', f: ['wd', 'twp']},
    {t: 'Szápár',           nev: 'Szápári szélerőmű',            kis: 1, biz: 'S', f: ['wd', 'twp']},
    {t: 'Bakonycsernye',    nev: 'Bakonycsernye',                kis: 1, biz: 'S', f: ['twp']},
    {t: 'Várpalota',        nev: 'Várpalota',                    kis: 1, biz: 'S', f: ['twp']},
    {t: 'Vönöck',           nev: 'Vönöck',                       kis: 1, biz: 'S', f: ['twp']},
    {t: 'Pápakovácsi',      nev: 'Pápakovácsi',                  kis: 1, biz: 'S', f: ['twp']},
    {t: 'Csorna',           nev: 'Csorna',                       kis: 1, biz: 'S', f: ['twp']},
    {t: 'Lövő',             nev: 'Lövő',                         kis: 1, biz: 'S', f: ['twp']},
    {t: 'Mecsér',           nev: 'Mecsér',                       kis: 1, biz: 'S', f: ['twp']},
    {t: 'Kőszeg',           nev: 'Kőszeg',                       kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Csepreg',          nev: 'Csepreg',                      kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Söjtör',           nev: 'Söjtör',                       kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Balatonberény',    nev: 'Balatonberény',                kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Százhalombatta',   nev: 'Százhalombatta',               kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Paks',             nev: 'Paks',                         kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Pécs',             nev: 'Pécs',                         kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Nagykőrös',        nev: 'Nagykőrös',                    kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Monor',            nev: 'Monor',                        kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Visonta',          nev: 'Visonta',                      kis: 1, biz: 'S', f: ['wiki']},
    {t: 'Erk',              nev: 'Erki szélerőmű',               kis: 1, biz: 'S', f: ['wd', 'twp']},
    {t: 'Törökszentmiklós', nev: 'Törökszentmiklósi szélerőmű',  kis: 1, biz: 'S', f: ['wd', 'twp']},
    {t: 'Mezőtúr',          nev: 'Mezőtúr',                      kis: 1, biz: 'S', f: ['twp']},
    {t: 'Hódmezővásárhely', nev: 'Hódmezővásárhely',             kis: 1, biz: 'S', f: ['twp']},
    {t: 'Bükkaranyos',      nev: 'Bükkaranyosi szélerőmű',       kis: 1, biz: 'S', f: ['wd', 'twp']},
    {t: 'Felsőzsolca',      nev: 'Felsőzsolcai szélerőmű',       kis: 1, biz: 'S', f: ['wd', 'wiki', 'twp']}
  ],

  /* 1. forduló (MEKH, 2026): 9 csatlakozási pont, 702 MVA. dx/dy: px-eltolás, hogy az egy településen lévők ne fedjék egymást. */
  csomopontok: [
    {t: 'Ács',             nev: 'Ács Katódgyár',        kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Gemenc', 14.3], ['Euronergy Thebe (részben)', 35.7]], dx: -4, dy: 16},
    {t: 'Dunaújváros',     nev: 'Dunaújváros Dél',      kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Wind Alpha', 14.3], ['Trantor SU Beta (részben)', 35.7]]},
    {t: 'Iváncsa',         nev: 'Iváncsa',              kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Wind Beta', 28.7], ['GORDON Energy (részben)', 21.3]]},
    {t: 'Kisbér',          nev: 'Kisbér',               kv: 22,  mva: 16,  kioszt: 14.3, ny: [['Greenergy Wind Gamma', 14.3]], m: '1,7 MVA maradt: a minimum 14 MVA alatti maradékot nem lehet kiosztani.'},
    {t: 'Komárom',         nev: 'Komárom Ipari Park',   kv: 22,  mva: 21,  kioszt: 20.6, ny: [['HELENA Energy', 20.6]]},
    {t: 'Ócsa',            nev: 'Ócsa',                 kv: 220, mva: 255, kioszt: 49,   ny: [['8G Energy Wind Two (verseny nélkül)', 49]], m: 'A legnagyobb tétel, 206 MVA kiosztatlan. Nem igényelt hálózati fejlesztést (TMÁ).'},
    {t: 'Székesfehérvár',  nev: 'Székesfehérvár Nyugat',kv: 132, mva: 40,  kioszt: 0,    ny: [], m: 'Nem érkezett pályázat.'},
    {t: 'Szombathely',     nev: 'Szombathely Észak',    kv: 22,  mva: 20,  kioszt: 20,   ny: [['Bloch3 Alfa Kft.', 20]], dx: -5, dy: -7},
    {t: 'Szombathely',     nev: 'Szombathely OVIT',     kv: 132, mva: 200, kioszt: 0,    ny: [], visszavonva: 1, dx: 6, dy: 6,
       m: 'Az eredményhirdetés előtti napon kivették (honvédelmi és természetvédelmi indokkal). 15 pályázat, közel négyszeres túljelentkezés.'}
  ],
  csomopont_biz: {mva: 'B', hely: 'V', nyertes: 'V', f: ['ecox', 'bij', 'portE', 'hvg']},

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
