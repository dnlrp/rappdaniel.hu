/* Kézzel gondozott adatok a /wind oldalhoz. Állapot: 2026-12-20.
   biz: 'B' = [Biztos] több, egymástól független forrás egyezik
        'V' = [Valószínű] egy megbízható forrás, vagy közelítés
        'S' = [Spekulatív] hiányos vagy ellentmondó adat
   A pontok helye a TELEPÜLÉS középpontja (OSM-körvonalból), nem a turbinák vagy az alállomás pontos helye. */
window.ADAT = {
  allapot: '2026. december 20.',

  forrasok: {
    mekh2K: {n: 'MEKH – Pályázati kiírás, 2026/II. szélerőművi kapacitáspályázat, 1–15. melléklettel (2026-12-19)', u: 'https://www.mekh.hu/kapacitas-palyazati-eljaras-2026-ii', g: 'Hivatalos'},
    mekh2H: {n: 'MEKH – Hirdetmény a 2026/II. pályázati felhívásról (2026-12-19)', u: 'https://www.mekh.hu/kapacitas-palyazati-eljaras-2026-ii', g: 'Hivatalos'},
    mekh2T: {n: 'MEKH – az EMR 7. § (11) szerinti term sheet: az energiaközösségi kisebbségi részesedés lényeges feltételei (2026-12-19)', u: 'https://www.mekh.hu/kapacitas-palyazati-eljaras-2026-ii', g: 'Hivatalos'},
    mekhE:  {n: 'MEKH – összefoglaló értékelés a pályázat eredményéről, 1–2. melléklettel (2026-12-13)', u: 'https://mekh.hu/osszefoglalo-ertekeles-a-kozep--es-nagyfeszultsegu-halozaton-elerheto-szabad-kapacitasok-kiosztasara-kiirt-palyazat-eredmenyerol', g: 'Hivatalos'},
    mekhB:  {n: 'MEKH – bontási dokumentumok (2026-11-03)', u: 'https://mekh.hu/bontasi-dokumentumok-', g: 'Hivatalos'},
    mszet:  {n: 'Magyar Szélenergia Társaság – Statisztika: magyarországi szélerőművek (2011-04, archív; a Wikipédia „Magyarországi szélerőművek listája” táblázata ezt közli)', u: 'https://web.archive.org/web/20110413151102/http://www.mszet.hu/index.php?mid=53', g: 'Összesítő'},
    emaps:  {n: 'Electricity Maps – Grid in review 2025: Hungary (termelési és fogyasztási részarány)', u: 'https://www.electricitymaps.com/grid-in-review-2025/hungary', g: 'Mért'},
    alteo:  {n: 'ALTEO Nyrt. rendkívüli tájékoztatás, 2026-06-01 – Ács, jogerős építési engedély', u: 'https://www.bet.hu/newkibdata/129472954/Aerope_ALTEO_260601.pdf', g: 'Hivatalos'},
    portB:  {n: 'Portfolio, 2026-07-01 – Bana, 4 × 7,2 MW, 215 m', u: 'https://www.portfolio.hu/gazdasag/20260701/zold-utat-kapott-a-beruhazas-tobb-mint-200-meteres-szelturbinak-epulnek-magyarorszagon-847004', g: 'Sajtó'},
    vgB:    {n: 'Világgazdaság, 2026-08-16 – 323,3 MW hazai kapacitás; Bana 28,8 MW jogerős engedély', u: 'https://www.vg.hu/vilaggazdasag-magyar-gazdasag/2026/08/szeleromu-epites-bovites-magyar-napenergia-he-dreiht', g: 'Sajtó'},
    ecoxK:  {n: 'economx, 2026-09-24 – 325 MW (Energiaklub, Perger András)', u: 'https://www.economx.hu/gazdasag/legyozhetetlen-napelem-szeleromu-energiapolitika-eurostat-energiaklub/', g: 'Sajtó'},
    h444:   {n: '444, 2026-11-03 – bontás: 37 pályázó, 46 pályázat, 1834 MVA, 2289 MW (a MEKH bontási összesítője alapján)', u: 'https://444.hu/2026/11/03/a-szeleromuvekre-kiirt-palyazatokon-700-megawattnyi-kapacitasra-2300-megawattnyi-ajanlat-erkezett', g: 'Sajtó'},
    vg2013: {n: 'Világgazdaság, 2013-07 – a 2009-es 410 MW-os pályázat (68 cég, 1175,75 MW)', u: 'https://www.vg.hu/cegvilag/2013/07/kiesett-szeleromucegek', g: 'Sajtó'},
    wolf:   {n: 'Wolf Theiss – a 2009-es pályázat visszavonása (2010-07-15)', u: 'https://www.wolftheiss.com/app/uploads/3000/02/Positive-Outlook-for-Hungarys-wind-energy-regulations-English.pdf', g: 'Sajtó'},
    cms:    {n: 'CMS, 2026-08-04 – 199 m-es maximális gondolamagasság (kihirdetve 2026-07-30)', u: 'https://cms.law/en/hun/legal-updates/clearing-the-air-hungary-adopts-essential-provisions-to-fulfil-recovery-and-resilience-plan-commitments', g: 'Sajtó'},
    gwa:    {n: 'Global Wind Atlas 3 – 150 m-es átlagos szélsebesség (DTU, World Bank; CC-BY 4.0)', u: 'https://globalwindatlas.info', g: 'Modell'},
    telex:  {n: 'Telex, 2026-07-16 – 330 MW, 4 GW cél, Vadosfa', u: 'https://telex.hu/gazdasag/2026/07/16/rrf-unios-forras-kapitany-istvan-szelenergia-megujulo-energiamix', g: 'Sajtó'},
    schoen: {n: 'Schoenherr – Hungary’s wind energy comeback', u: 'https://www.schoenherr.eu/content/hungary-s-wind-energy-comeback-on-steroids-from-frozen-to-4-gw-in-four-years', g: 'Sajtó'},
    egov:   {n: 'Kormányzati hírlevél, 2026-08-30 – részletek, 25 járás', u: 'https://hirlevel.egov.hu/2026/08/30/szelenergia-palyazatok-reszletek-es-hataridok/', g: 'Hivatalos'},
    bij:    {n: 'Hungary’s 702 MVA grid tender explained (csomópontlista, szabályok)', u: 'https://bijenjalili.com/articles/hungary-702-mva-grid-capacity-tender/', g: 'Sajtó'},
    ecox:   {n: 'economx, 2026-12-13 – eredmény csomópontonként', u: 'https://www.economx.hu/magyar-gazdasag/2026/12/13/kihirdettek-a-szeleromu-tender-eredmenyet-36-szazaleka-kelt-el/', g: 'Sajtó'},
    portE:  {n: 'Portfolio, 2026-12-13 – 46 pályázat, nyertesek', u: 'https://www.portfolio.hu/gazdasag/20261213/megvan-a-szeleromu-palyazat-eredmenye-negy-helyszinen-tarolt-egy-cegcsoport-az-mvm-ures-kezzel-tavozott-883356', g: 'Sajtó'},
    hvg:    {n: 'hvg, 2026-12-13 – Szombathely OVIT kivétele', u: 'https://hvg.hu/gazdasag/20261213_szeleromutender-szombathely-csatlakozasi-pont-kihuzas-mekh', g: 'Sajtó'},
    portU:  {n: 'Portfolio, 2026-12-16 – újabb ~400 MW-os kör', u: 'https://www.portfolio.hu/gazdasag/20261216/ezt-nem-lattuk-jonni-ujabb-csavar-a-magyar-szeleromuvek-ugyeben-valamiert-nagyon-siet-a-kormany-884096', g: 'Sajtó'},
    alon:   {n: 'alon.hu – december 21-én új pályázat (Kapitány I.)', u: 'https://www.alon.hu/orszagos-hirek/2026/12/december-21-en-ujabb-szeleromu-palyazat-indul-fontos-bejelentest-tett-a-miniszter', g: 'Sajtó'},
    osmT:   {n: 'OpenStreetMap szélturbinák (generator:source=wind), az Overture Maps 2026-12-16-i kiadásából (ODbL)', u: 'https://www.openstreetmap.org/', g: 'Térképalap'},
    osmH:   {n: 'OpenStreetMap – 120–750 kV-os vezetékek és alállomások (ODbL), az Overture Maps 2026-12-16-i kiadásán át', u: 'https://www.openstreetmap.org/copyright', g: 'Térképalap'},
    osm:    {n: 'OpenStreetMap / geoHungary – megye- és településhatárok (ODbL)', u: 'https://github.com/wuerdo/geoHungary', g: 'Térképalap'},
    ne:     {n: 'Natural Earth – folyók, tavak (közkincs)', u: 'https://www.naturalearthdata.com/', g: 'Térképalap'}
  },

  /* Felső sáv: országos „hozamok” */
  hozam: [
    {ik: 'turbina', v: '≈325 MW', c: 'Beépített szélkapacitás', biz: 'B', tipus: 'Statisztika', f: ['ecoxK', 'vgB', 'telex', 'mszet'],
     m: 'Az Energiaklub 325 MW-ot, a Világgazdaság a legfrissebb hálózati statisztika alapján 323,3 MW-ot, a Telex 330 MW-ot ír. Az MSZÉT 2011-es összesítése 329,3 MW. 2011 óta lényegében változatlan.'},
    {ik: 'park', v: '31 park · 172 torony', c: 'Működő szélparkok', biz: 'V', tipus: 'Statisztika', f: ['mszet', 'osmT'], m: 'Az MSZÉT 2011-es listája településenként összevonva (31 helyszín, 172 torony). Komárom-Esztergomban a táblázat hiányos, ott a toronyszám az OSM-ből jön: 70 torony, ami 2 MW-os gépekkel 141 MW, és így az országos összeg 328,9 MW, közel az MSZÉT saját 329,3 MW-os összesítőjéhez.'},
    {ik: 'termeles', v: '1,7%', c: 'A hazai áramtermelésből (2025)', biz: 'V', tipus: 'Mért', f: ['emaps'],
     m: 'Electricity Maps: 2025-ben a hazai termelés 1,7%-a (0,3 százalékponttal kevesebb, mint 2024-ben). A fogyasztásban, az importot is követve, 3,9%.'},
    {ik: 'cel', v: '4 000 MW', c: 'Kormányzati cél', biz: 'B', tipus: 'Bejelentés', f: ['telex', 'schoen', 'alon'], m: 'Kiírás 2030-ig. Az 1. forduló szerint a kereskedelmi üzemnek legkésőbb 2032. szeptember 30-ig kell indulnia.'},
    {ik: 'mva', v: '702 MVA', c: '1. forduló meghirdetve', biz: 'B', tipus: 'Hivatalos', f: ['mekhE', 'ecox', 'portE']},
    {ik: 'ok', v: '253,9 MVA', c: '1. forduló kiosztva (36%)', biz: 'B', tipus: 'Hivatalos', f: ['mekhE', 'ecox', 'portE']},
    {ik: 'uj', v: '300 MVA', c: '2. forduló meghirdetve (beadás: 2027. márc. 1. – ápr. 15.)', biz: 'V', tipus: 'Hivatalos', f: ['mekh2K', 'mekh2H', 'portU'],
     m: 'Két csomópont: Bicske Dél (100 MVA, 132 kV) és Gönyű (200 MVA, 400 kV). A pályázatok 2027. március 1. 12:00 és április 15. 12:00 között adhatók be, eredmény legkésőbb 2027. június 9-én. A Portfolio korábban kb. 400 MW-os körről írt; a kiírás 300 MVA-t tartalmaz.'}
  ],

  /* Működő szélerőművek településenként: az MSZÉT 2011-es listája (a Wikipédia táblázatán keresztül), bővítésekkel összevonva.
     xy: a település határán belüli OSM-szélturbinák súlypontja a térkép vetületében (tools: Overture/OSM, 2026-12-16). */
  parkok: [
    {t: 'Levél', xy: [-298.3, -147.4], nev: 'Levél', megye: 'Győr-Moson-Sopron', mw: 48, db: 24, ev: '2006, 2008', biz: 'V', f: ['mszet']},
    {t: 'Ács', xy: [-191.4, -104.5], nev: 'Ács', megye: 'Komárom-Esztergom', mw: 46, db: 23, ev: '2008, 2010', biz: 'V', f: ['osmT', 'mszet'], m: 'Toronyszám az OSM-ből (22 Ács határában, 1 közvetlenül a bábolnai határon túl, ugyanabban a sorban). Teljesítmény = 23 × 2 MW: az MSZÉT-lista szerint a megye gépei 2 MW-osak.'},
    {t: 'Kisigmánd', xy: [-176.5, -102.1], nev: 'Kisigmánd', megye: 'Komárom-Esztergom', mw: 38, db: 19, ev: '2009', biz: 'V', f: ['osmT', 'mszet'], m: 'Toronyszám az OSM-ből (19). Teljesítmény = 19 × 2 MW (MSZÉT egységteljesítmény). Az MSZÉT táblázata 25 tornyot és 50 MW-ot ír, de a megyei sorai hiányosak.'},
    {t: 'Ikervár', xy: [-343.4, -11.8], nev: 'Ikervár', megye: 'Vas', mw: 34, db: 17, ev: '2011', biz: 'V', f: ['mszet']},
    {t: 'Nagyigmánd', xy: [-174.6, -96.4], nev: 'Nagyigmánd', megye: 'Komárom-Esztergom', mw: 30, db: 15, ev: '2010', biz: 'V', f: ['osmT', 'mszet'], m: 'Toronyszám az OSM-ből (15). Teljesítmény = 15 × 2 MW (MSZÉT egységteljesítmény). Az MSZÉT táblázata 9 tornyot és 18 MW-ot ír, de a megyei sorai hiányosak.'},
    {t: 'Bőny', xy: [-207.5, -103.8], nev: 'Bőny', megye: 'Győr-Moson-Sopron', mw: 25, db: 13, ev: '2009, 2010', biz: 'V', f: ['mszet']},
    {t: 'Mosonmagyaróvár', xy: [-294.0, -146.7], nev: 'Mosonmagyaróvár', megye: 'Győr-Moson-Sopron', mw: 21.2, db: 12, ev: '2003, 2005, 2006', biz: 'V', f: ['mszet']},
    {t: 'Bábolna', xy: [-189.5, -101.6], nev: 'Bábolna', megye: 'Komárom-Esztergom', mw: 15, db: 7, ev: '2010', biz: 'V', f: ['mszet']},
    {t: 'Csém', xy: [-181.2, -106.1], nev: 'Csém', megye: 'Komárom-Esztergom', mw: 12, db: 6, ev: '2010', biz: 'V', f: ['mszet']},
    {t: 'Sopronkövesd', xy: [-359.7, -81.0], nev: 'Sopronkövesd', megye: 'Győr-Moson-Sopron', mw: 12, db: 4, ev: '2008', biz: 'V', f: ['mszet']},
    {t: 'Jánossomorja', xy: [-306.4, -132.1], nev: 'Jánossomorja', megye: 'Győr-Moson-Sopron', mw: 11.8, db: 6, ev: '2008, 2010', biz: 'V', f: ['mszet']},
    {t: 'Nagylózs', xy: [-359.6, -82.9], nev: 'Nagylózs', megye: 'Győr-Moson-Sopron', mw: 11, db: 4, ev: '2008', biz: 'V', f: ['mszet']},
    {t: 'Csetény', xy: [-187.4, -30.8], nev: 'Csetény', megye: 'Veszprém', mw: 4, db: 2, ev: '2006', biz: 'V', f: ['mszet']},
    {t: 'Mosonszolnok', xy: [-302.4, -137.3], nev: 'Mosonszolnok', megye: 'Győr-Moson-Sopron', mw: 2, db: 3, ev: '2002, 2007', biz: 'V', f: ['mszet']},
    {t: 'Bakonycsernye', xy: [-176.0, -38.1], nev: 'Bakonycsernye', megye: 'Fejér', mw: 2, db: 1, ev: '2007', biz: 'V', f: ['mszet']},
    {t: 'Pápakovácsi', xy: [-259.1, -21.0], nev: 'Pápakovácsi', megye: 'Veszprém', mw: 2, db: 1, ev: '2008', biz: 'V', f: ['mszet']},
    {t: 'Lövő', xy: [-359.1, -74.7], nev: 'Lövő', megye: 'Győr-Moson-Sopron', mw: 2, db: 1, ev: '2010', biz: 'V', f: ['mszet']},
    {t: 'Szápár', xy: [-186.9, -32.7], nev: 'Szápár', megye: 'Veszprém', mw: 1.8, db: 1, ev: '2005', biz: 'V', f: ['mszet']},
    {t: 'Felsőzsolca', xy: [205.0, -189.6], nev: 'Felsőzsolca', megye: 'Borsod-Abaúj-Zemplén', mw: 1.8, db: 1, ev: '2006', biz: 'V', f: ['mszet']},
    {t: 'Mezőtúr', xy: [159.9, 26.3], nev: 'Mezőtúr', megye: 'Jász-Nagykun-Szolnok', mw: 1.5, db: 1, ev: '2006', biz: 'V', f: ['mszet']},
    {t: 'Törökszentmiklós', xy: [142.3, 1.4], nev: 'Törökszentmiklós', megye: 'Jász-Nagykun-Szolnok', mw: 1.5, db: 1, ev: '2006', biz: 'V', f: ['mszet']},
    {t: 'Vönöck', xy: [-306.8, -34.7], nev: 'Vönöck', megye: 'Vas', mw: 0.85, db: 1, ev: '2008', biz: 'V', f: ['mszet']},
    {t: 'Erk', xy: [93.7, -92.2], nev: 'Erk', megye: 'Heves', mw: 0.8, db: 1, ev: '2005', biz: 'V', f: ['mszet']},
    {t: 'Újrónafő', xy: [-302.2, -132.5], nev: 'Újrónafő', megye: 'Győr-Moson-Sopron', mw: 0.8, db: 1, ev: '2005', biz: 'V', f: ['mszet']},
    {t: 'Csorna', xy: [-289.7, -94.4], nev: 'Csorna', megye: 'Győr-Moson-Sopron', mw: 0.8, db: 1, ev: '2007', biz: 'V', f: ['mszet']},
    {t: 'Mecsér', xy: [-264.0, -128.7], nev: 'Mecsér', megye: 'Győr-Moson-Sopron', mw: 0.8, db: 1, ev: '2007', biz: 'V', f: ['mszet']},
    {t: 'Vép', xy: [-368.0, -16.2], nev: 'Vép', megye: 'Vas', mw: 0.6, db: 1, ev: '2005', biz: 'V', f: ['mszet']},
    {t: 'Ostffyasszonyfa', xy: [-317.5, -32.3], nev: 'Ostffyasszonyfa', megye: 'Vas', mw: 0.6, db: 1, ev: '2006', biz: 'V', f: ['mszet']},
    {t: 'Kulcs', xy: [-66.7, 18.1], nev: 'Kulcs', megye: 'Fejér', mw: 0.6, db: 1, ev: '2001', biz: 'V', f: ['mszet']},
    {t: 'Várpalota', xy: [-163.8, -10.8], nev: 'Inota (Várpalota)', megye: 'Veszprém', mw: 0.25, db: 1, ev: '2000', biz: 'V', f: ['mszet']},
    {t: 'Bükkaranyos', xy: [190.1, -163.8], nev: 'Bükkaranyos', megye: 'Borsod-Abaúj-Zemplén', mw: 0.23, db: 1, ev: '2005', biz: 'V', f: ['mszet']}
  ],

  /* Jogerős építési engedéllyel rendelkező, még nem épült parkok */
  engedelyes: [
    {t: 'Ács', nev: 'Ács (ALTEO)', mw: 19.95, db: 3, ev: 'engedély: 2026. május 20.', biz: 'B', f: ['alteo'], dx: 9, dy: -11,
     m: '2 × 7 MW + 1 × 6 MW, 19,95 MW hálózati csatlakozás. A cég szerint a kivitelezés 2027 első felében kezdődik.'},
    {t: 'Bana', nev: 'Bana', mw: 28.8, db: 4, ev: 'jogerős engedély: 2026. július', biz: 'B', f: ['portB', 'vgB'],
     m: '4 × 7,2 MW, 170 m-es rotor, 215 m összmagasság. Az építés megkezdéséről még nincs hír.'}
  ],

  /* 1. forduló (MEKH, 2026): 9 csatlakozási pont, 702 MVA. dx/dy: px-eltolás, hogy az egy településen lévők ne fedjék egymást. */
  csomopontok: [
    {t: 'Ács',             nev: 'Ács Katódgyár',        kv: 132, mva: 50,  kioszt: 50,   ny: [['Greenergy Gemenc', 14.3], ['Euronergy Thebe (részben)', 35.7]], dx: -16, dy: 12},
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
  csomopont_biz: {mva: 'B', hely: 'V', nyertes: 'B', f: ['mekhE', 'mekhB', 'h444', 'ecox', 'portE', 'hvg']},

  /* 2. forduló (MEKH 2026/II, kiírás 2026-12-19): a Pályázati kiírás 1. melléklete szerint.
     ll: a kiírásban megadott csomópont-koordináta [szélesség, hosszúság]; km: a telephely max. légvonalbeli távolsága a csomóponttól.
     kozvetett: várható közvetett fajlagos csatlakozási díj (Ft/MVA); kozvetlen: várható közvetlen csatlakozási díj (Ft/csatlakozási pont). */
  fordulo2: [
    {nev: 'Bicske Dél', azon: 'BICSDB 132.00', jaras: 'Bicskei járás', ll: [47.473268, 18.652868], kv: 132, mva: 100, km: 19, mezo: 1,
     csatl: '2030. szeptember 30.', rugalmas: false, kozvetett: 50189474, kozvetlen: 508345804},
    {nev: 'Gönyű', azon: 'GONYUB 400.00', jaras: 'Győri járás', ll: [47.7342556, 17.8048933], kv: 400, mva: 200, km: 25, mezo: 1,
     csatl: '2030. szeptember 30.', rugalmas: false, kozvetett: 51428124, kozvetlen: 2078695618}
  ],
  fordulo2_biz: {adat: 'V', f: ['mekh2K', 'mekh2H']},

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
