/**
 * Osztály-emlékeztető – Google Apps Script (a bagelosztaly@gmail.com fiókban fut).
 *
 * Mit csinál:
 *  1. feldolgozBeerkezett(): óránként megnézi a fiók beérkezett leveleit, Claude-dal tételekre bontja
 *     őket, és "javaslat" állapotban beírja a "Tételek" lapra. Utána összefoglalót küld a jóváhagyónak.
 *     - Csak iskolai (@lauder.hu) feladótól és a jóváhagyótól (Messenger-bemásolás) dolgoz fel; szülői válaszokat nem.
 *     - Az idézett (válaszban visszaküldött) részt levágja.
 *     - Ha a levélhez .eml van csatolva (régi levelek egyben továbbítva), azokat egyenként dolgozza fel.
 *     - Ugyanazt a levelet (Message-ID) csak egyszer dolgozza fel.
 *  2. Te a táblázatban az "Állapot" oszlopot "jóváhagyva"-ra (vagy "elvetve"-re) állítod.
 *  3. szinkronNaptar(): óránként a jóváhagyott tételeket beírja a fiók "Bagel osztály" naptárába,
 *     emlékeztetővel 3 nappal előtte és előző este 19:00-kor. Ami módosult, frissíti; ami elvetett, törli.
 *  4. doGet(): ez a honlap. A jóváhagyott tételeket mutatja (webalkalmazásként kell közzétenni).
 *
 * Beállítás: lásd BEALLITAS.md.
 */

const CONFIG = {
  osztaly: 'Bagel',
  evfolyam: '4. évfolyam (alsó tagozat, "elemi")',
  naptarNev: 'Bagel osztály',
  osszefoglaloEmail: false,       // true: minden futás után email az új javaslatokról. Most ki van kapcsolva: a jóváhagyás a Claude projektben megy.
  model: 'claude-opus-5-5',
  feldolgozottCimke: 'feldolgozva',
  esteOra: 19,                    // előző esti emlékeztető órája
  kezdoDatum: '2026-11-01',       // ennél régebbi levelet és eseményt nem veszünk fel
  iskolaDomain: 'lauder.hu',      // innen jönnek az iskolai körlevelek
  iskolaMasolatNev: 'Bagel – iskolai programok',
  orarendMasolatNev: 'Bagel – órarend',
  evfolyamSzam: 4,                // a központi naptárból csak az ezt érintő (vagy évfolyam nélküli) eseményeket mutatjuk
  iskolaiNapok: 42,               // a központi naptárból ennyi napot mutatunk előre
};

// Személyes / titkos beállítások (email-címek, titkos naptár-címek, bankszámla) NEM ebben a fájlban vannak,
// hanem a csak az Apps Script projektben élő "titkos.gs"-ben (const TITKOS = {...}). Így ez a fájl
// nyugodtan lehet nyilvános GitHub-repóban. Futáskor olvassuk, ezért a fájlok sorrendje mindegy.
['jovahagyoEmail', 'osztalyfonokok', 'naptarTitkosIcal', 'iskolaTitkosIcal', 'orarendTitkosIcal', 'fizetes',
  'naptarId', 'kozpontiNaptarId', 'orarendNaptarId'].forEach(k => Object.defineProperty(CONFIG, k, {
  enumerable: true,
  get() {
    if (typeof TITKOS === 'undefined') throw new Error('Hiányzik a titkos.gs fájl (const TITKOS = {...}) az Apps Script projektből.');
    return TITKOS[k];
  },
}));

const LAP = 'Tételek';
const OSZLOPOK = ['id', 'Állapot', 'Típus', 'Cím', 'Dátum', 'Vége', 'Idő', 'Vég idő', 'Hely', 'Vigyen',
  'Összeg (Ft)', 'Hogyan fizet', 'Részletek', 'Kapcsolódik', 'Módosítja', 'Idézet', 'Bizonyosság', 'Forrás', 'Naptár-id',
  'Kinek'];
const ALLAPOTOK = ['javaslat', 'jóváhagyva', 'lezárva', 'elvetve', 'lecserélve']; // lezárva: rendezett befizetés, a „Volt már” alatt látszik
const CSALADOK = 'Családok';      // A oszlop: család (pl. gyerek becenév), B: megjegyzés
const BEFIZ = 'Befizetések';      // sor = család, oszlop = befizetési tétel, pipa = megjött

/* ---------------- Biztonság: belső függvények védelme ----------------
 * A webalkalmazás (bárki, névtelenül is elérheti) HtmlService-oldalain a google.script.run a projekt
 * MINDEN olyan függvényét meghívhatja, aminek a neve nem "_"-ra végződik – a böngésző konzoljából is.
 * Ezért az időzítős és menüs függvények elején ellenőrizzük, honnan jött a hívás:
 *  - óránkénti időzítő: valódi, ehhez a projekthez tartozó trigger-azonosító (kívülről nem kitalálható),
 *  - táblázat menüje: csak ott érhető el a SpreadsheetApp.getUi().
 * Kívülről nyitva csak: doGet, doPost, belepes, adatok (jelszó/jegy), messengerBeolvas (admin kulcs). */
function csakBelso_(e) {
  if (e && e.triggerUid) {
    if (ScriptApp.getProjectTriggers().some(t => t.getUniqueId() === String(e.triggerUid))) return;
  } else {
    try { SpreadsheetApp.getUi(); return; } catch (err) { /* nem a táblázatból futott */ }
  }
  throw new Error('Tiltott hívás: ez a függvény csak időzítőből vagy a táblázat Bagel menüjéből futhat.');
}

/** Egyszer futtasd le (táblázat → Bagel menü → Beállítás): létrehozza a lapot, a naptárat és az óránkénti időzítőket. */
function beallitas() {
  csakBelso_();
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(LAP);
  if (!sh) sh = ss.insertSheet(LAP);
  sh.getRange(1, 1, 1, OSZLOPOK.length).setValues([OSZLOPOK]).setFontWeight('bold');
  sh.setFrozenRows(1);
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(ALLAPOTOK, true).build();
  sh.getRange(2, 2, 1000, 1).setDataValidation(rule);
  if (!ss.getSheetByName(CSALADOK)) {
    ss.insertSheet(CSALADOK).getRange(1, 1, 1, 2).setValues([['Család', 'Megjegyzés']]).setFontWeight('bold');
  }
  if (!ss.getSheetByName(BEFIZ)) ss.insertSheet(BEFIZ).getRange(1, 1).setValue('Család').setFontWeight('bold');
  naptar_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('feldolgozBeerkezett').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('szinkronNaptar').timeBased().everyHours(1).create();
  if (!PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY')) {
    throw new Error('Még hiányzik az ANTHROPIC_API_KEY a Projektbeállítások > Szkripttulajdonságok alatt.');
  }
}

/* ---------------- 1. Levelek feldolgozása ---------------- */

function feldolgozBeerkezett(e) {
  csakBelso_(e);
  if (typeof Gmail === 'undefined') {
    throw new Error('Hiányzik a Gmail speciális szolgáltatás: Apps Script → Szolgáltatások (+) → Gmail API → Hozzáadás. Enélkül a csatolt régi levelek kimaradnak.');
  }
  const label = GmailApp.getUserLabelByName(CONFIG.feldolgozottCimke) || GmailApp.createLabel(CONFIG.feldolgozottCimke);
  const after = CONFIG.kezdoDatum.replace(/-/g, '/');
  const threads = GmailApp.search(`in:inbox -label:${CONFIG.feldolgozottCimke} after:${after}`, 0, 10);
  const osszefoglalo = [];
  const latott = latottIdk_();
  const kezdes = Date.now(), idoVege = () => Date.now() - kezdes > 4.5 * 60 * 1000; // Apps Script 6 perces korlát
  threads.forEach(th => {
    if (idoVege()) return;                     // a maradékot a következő óránkénti futás viszi
    let hibas = false;
    th.getMessages().forEach(m => {
      // Régi levelek egyben továbbítva: a csatolt .eml-eket egyenként dolgozzuk fel, a törzset nem.
      const emlek = emlCsatolmanyok_(m);
      const levelek = emlek.length
        ? emlek.map(a => { try { return emlBontas_(a.bytes()); } catch (e) { osszefoglalo.push(`[HIBA] ${a.name}: ${e.message}`); return null; } }).filter(Boolean)
        : [{ id: m.getHeader('Message-ID') || m.getId(), from: m.getFrom(), date: m.getDate(), subject: m.getSubject(), body: m.getPlainBody() }];
      levelek.forEach(l => {
        if (latott.has(l.id)) return;
        if (idoVege()) { hibas = true; return; } // nem fért bele, a szál címke nélkül marad
        // Google automatikus értesítések (naptármegosztás, meghívó, biztonsági riasztás) nem források
        if (/has (added|shared|invited) you|shared calendar|^(Invitation|Updated invitation|Meghívó):|Security alert|Biztonsági figyelmeztetés/i.test(l.subject)) {
          latott.add(l.id); return;
        }
        let forras = forrasTipus_(l.from);
        if (!forras) {
          // Szülői válasz: ha iskolai levelet idéz, az idézett tanári szöveget dolgozzuk fel (egy tanári levél csak egyszer).
          const iz = idezettIskolai_(l.body);
          const izId = iz && 'idezet:' + iz.from + ':' + iz.body.replace(/\s+/g, ' ').slice(0, 300);
          if (iz && !latott.has(izId)) {
            latott.add(izId);
            forras = forrasTipus_(iz.from);
            l = Object.assign({}, l, { from: iz.from, body: iz.body, subject: l.subject + ' (idézett iskolai levél)' });
          }
        }
        if (!forras) {                                          // szülői válasz iskolai idézet nélkül: kihagyjuk
          if (emlek.length) osszefoglalo.push(`[KIHAGYVA, nem iskolai feladó] ${l.subject}`);
          latott.add(l.id); return;
        }
        if (l.date < datum_(CONFIG.kezdoDatum)) { latott.add(l.id); return; }
        const datumSzoveg = Utilities.formatDate(l.date, 'Europe/Budapest', 'yyyy-MM-dd HH:mm');
        const szoveg = `Forrás típusa: ${forras}\nFeladó: ${l.from}\nDátum: ${datumSzoveg}\nTárgy: ${l.subject}\n\n${idezetNelkul_(l.body)}`;
        try {
          const res = kinyer_(szoveg);
          res.items.forEach(it => {
            if (sorBeir_(it, `${datumSzoveg} ${l.subject}`) === false) osszefoglalo.push(`[KIHAGYVA, kezdő dátum előtti] ${it.date} ${it.title}`);
            else osszefoglalo.push(sorSzoveg_(it));
          });
          res.ignored.forEach(x => osszefoglalo.push('[KIHAGYVA] ' + x));
          latott.add(l.id);
          latottMent_(latott);                  // menet közben mentünk, hogy időtúllépésnél se fusson le kétszer
        } catch (e) {
          osszefoglalo.push(`[HIBA] "${l.subject}": ${e.message}`);
          hibas = true; // ezt a szálat nem címkézzük, a következő körben újrapróbálja
        }
      });
    });
    latottMent_(latott);
    if (!hibas) th.addLabel(label);
  });
  if (osszefoglalo.length && CONFIG.osszefoglaloEmail && CONFIG.jovahagyoEmail) {
    MailApp.sendEmail(CONFIG.jovahagyoEmail, `${CONFIG.osztaly}: ${osszefoglalo.length} új javaslat`,
      osszefoglalo.join('\n\n') + '\n\nJóváhagyás: ' + SpreadsheetApp.getActive().getUrl());
  }
}

/** 'osztalyfonok' | 'iskolai korlevel' | 'kezi bemasolas' | null (= nem dolgozzuk fel). */
function forrasTipus_(from) {
  const m = String(from).match(/[\w.+-]+@[\w.-]+/);
  const cim = m ? m[0].toLowerCase() : '';
  if (CONFIG.osztalyfonokok.indexOf(cim) !== -1) return 'osztalyfonok';
  if (CONFIG.jovahagyoEmail && cim === CONFIG.jovahagyoEmail.toLowerCase()) return 'kezi bemasolas';
  if (cim.endsWith('@' + CONFIG.iskolaDomain)) return 'iskolai korlevel';
  return null;
}

/**
 * A levélhez csatolt levelek (.eml / message/rfc822). A GmailApp getAttachments() a csatolt leveleket
 * nem mindig adja vissza, ezért a Gmail speciális szolgáltatással (Szolgáltatások → Gmail API) is megnézzük.
 * Visszaad: [{ name, bytes: () => byte[] }]
 */
function emlCsatolmanyok_(m) {
  const sima = m.getAttachments({ includeInlineImages: false })
    .filter(a => a.getContentType() === 'message/rfc822' || /\.eml$/i.test(a.getName()))
    .map(a => ({ name: a.getName(), bytes: () => a.getBytes() }));
  if (sima.length || typeof Gmail === 'undefined') return sima;
  const ki = [];
  const bejar = p => {
    if (!p) return;
    if ((p.mimeType === 'message/rfc822' || /\.eml$/i.test(p.filename || '')) && p.body && p.body.attachmentId) {
      const attId = p.body.attachmentId;
      ki.push({ name: p.filename || 'csatolt level.eml', bytes: () => {
        const d = Gmail.Users.Messages.Attachments.get('me', m.getId(), attId).data;
        return typeof d === 'string' ? Utilities.base64DecodeWebSafe(d) : d;
      } });
      return;
    }
    (p.parts || []).forEach(bejar);
  };
  bejar(Gmail.Users.Messages.get('me', m.getId(), { format: 'full' }).payload);
  return ki;
}

/**
 * Szülői válaszban idézett iskolai levél: az első olyan idézet-fejléc ("X <y@lauder.hu> ezt írta" / "On ... <y@lauder.hu> wrote:")
 * utáni idézett szöveg, egy szint '>' nélkül, a mélyebb idézetek levágva. Ha nincs ilyen, null.
 */
function idezettIskolai_(t) {
  const sorok = String(t).replace(/\r/g, '').split('\n');
  const domain = '@' + CONFIG.iskolaDomain;
  const melyseg = s => (s.match(/^\s*((>\s?)*)/)[1].match(/>/g) || []).length;
  const tisztit = s => s.replace(/^\s*(>\s?)*/, '');
  for (let i = 0; i < sorok.length; i++) {
    // az idézet-fejléc 1-3 sorba is tördelődhet; a lezáró sor ("ezt írta" / "wrote:") indexe j
    let j = -1, fej = '';
    for (let k = i; k < Math.min(i + 3, sorok.length); k++) {
      fej = sorok.slice(i, k + 1).map(tisztit).join(' ');
      if (/(ezt\s+írta|wrote:)/.test(fej)) { j = k; break; }
    }
    if (j < 0) continue;
    // "... ezt írta (időpont: 2026. nov. 23.," + "Hét 15:02):" – a fejléc a kettőspontig tart
    while (j + 1 < sorok.length && j < i + 3 && !/:\s*$/.test(tisztit(sorok[j]))) { j++; fej += ' ' + tisztit(sorok[j]); }
    const cim = (fej.match(/[\w.+-]+@[\w.-]+/) || [''])[0].toLowerCase();
    if (!cim.endsWith(domain)) { i = j; continue; }
    // az idézett levél mélysége: az első nem üres sor utána (Gmailnél eggyel mélyebb, iPhone-nál azonos szintű)
    let e = j + 1; while (e < sorok.length && tisztit(sorok[e]).replace(/\uFEFF/g, '').trim() === '') e++;
    if (e >= sorok.length || melyseg(sorok[e]) < melyseg(sorok[j])) { i = j; continue; }
    const d0 = melyseg(sorok[e]);
    const idezett = [];
    for (let k = j + 1; k < sorok.length; k++) {
      const s = sorok[k];
      if (tisztit(s).trim() !== '' && melyseg(s) < d0) break;
      idezett.push(s.replace(new RegExp('^\\s*(>\\s?){' + d0 + '}'), ''));
    }
    const body = idezetNelkul_(idezett.join('\n'));
    if (body.length > 40) return { from: cim, body };
    i = j;
  }
  return null;
}

/** Levágja a válaszban idézett korábbi levelet és a lista láblécét. */
function idezetNelkul_(t) {
  const sorok = String(t).replace(/\r/g, '').split('\n');
  const ki = [];
  for (let i = 0; i < sorok.length; i++) {
    const s = sorok[i];
    if (/^To unsubscribe from this group/.test(s)) break;
    if (/^-{5,} ?(Forwarded message|Továbbított üzenet)/i.test(s)) { ki.push(s); continue; } // továbbított levél: marad
    // "X ezt írta (időpont: ...):" / "On ... wrote:" – akár két sorba tördelve
    if (/^-- ?$/.test(s)) break;                                   // aláírás-elválasztó
    const ket = (s + ' ' + (sorok[i + 1] || '')).trim();
    if (/ezt írta/.test(s) || /\bwrote:\s*$/.test(s) || (/^On .*\d/.test(s) && /\bwrote:\s*$/.test(ket))) break;
    if (/^\s*>/.test(s)) continue;
    ki.push(s);
  }
  return ki.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Feldolgozott Message-ID-k (hogy a továbbított és az .eml-ből importált példány ne fusson le kétszer). */
// Rövid hash-t tárolunk, mert egy szkripttulajdonság legfeljebb ~9 KB lehet.
function latottIdk_() {
  const v = PropertiesService.getScriptProperties().getProperty('LATOTT_IDK');
  const set = new Set(v ? JSON.parse(v) : []);
  const h = id => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(id))).slice(0, 16);
  return { has: id => set.has(h(id)), add: id => set.add(h(id)), lista: () => Array.from(set) };
}
function latottMent_(latott) {
  PropertiesService.getScriptProperties().setProperty('LATOTT_IDK', JSON.stringify(latott.lista().slice(-350)));
}

/* --- egyszerű .eml (MIME) bontó a csatolt régi levelekhez --- */

function emlBontas_(bytes) {
  const raw = Utilities.newBlob(bytes).getDataAsString('ISO-8859-1'); // bájthű; a karakterkódolást részenként kezeljük
  const r = mimeResz_(raw);
  const h = r.headers;
  return {
    id: h['message-id'] || Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw.slice(0, 5000))),
    from: fejlecDekod_(h['from'] || ''), subject: fejlecDekod_(h['subject'] || ''),
    date: h['date'] ? new Date(h['date']) : new Date(), body: szovegResz_(r) || '',
  };
}

function mimeResz_(raw) {
  const i = raw.search(/\r?\n\r?\n/);
  const fej = i < 0 ? raw : raw.slice(0, i), torzs = i < 0 ? '' : raw.slice(i).replace(/^\r?\n\r?\n/, '');
  const headers = {};
  fej.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/).forEach(s => {
    const k = s.indexOf(':');
    if (k > 0) { const n = s.slice(0, k).trim().toLowerCase(); if (!(n in headers)) headers[n] = s.slice(k + 1).trim(); }
  });
  return { headers, body: torzs };
}

/** Az első text/plain rész (ha nincs, a text/html szövegként), dekódolva. */
function szovegResz_(r) {
  const ct = r.headers['content-type'] || 'text/plain';
  const b = ct.match(/boundary="?([^";]+)"?/i);
  if (/^multipart\//i.test(ct) && b) {
    const reszek = r.body.split('--' + b[1]).slice(1).filter(p => !/^--/.test(p)).map(p => mimeResz_(p.replace(/^\r?\n/, '')));
    const sima = reszek.map(p => /^(text\/plain|multipart\/)/i.test(p.headers['content-type'] || 'text/plain') ? szovegResz_(p) : null).find(Boolean);
    if (sima) return sima;
    const html = reszek.map(p => /^text\/html/i.test(p.headers['content-type'] || '') ? szovegResz_(p) : null).find(Boolean);
    return html || null;
  }
  if (!/^text\//i.test(ct)) return null;
  const cs = (ct.match(/charset="?([^";]+)"?/i) || [, 'UTF-8'])[1];
  const enc = (r.headers['content-transfer-encoding'] || '').toLowerCase();
  let bajtok;
  if (enc === 'base64') bajtok = Utilities.base64Decode(r.body.replace(/\s+/g, ''));
  else if (enc === 'quoted-printable') bajtok = qpBajtok_(r.body);
  else bajtok = latin1Bajtok_(r.body);
  let s = Utilities.newBlob(bajtok).getDataAsString(cs);
  if (/^text\/html/i.test(ct)) s = s.replace(/<br\s*\/?>|<\/(p|div|li|tr)>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  return s;
}

function latin1Bajtok_(s) { const out = []; for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 255); return out.map(b => b > 127 ? b - 256 : b); }

function qpBajtok_(s) {
  s = s.replace(/=\r?\n/g, '');
  const out = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '=' && /^[0-9A-F]{2}$/i.test(s.substr(i + 1, 2))) { out.push(parseInt(s.substr(i + 1, 2), 16)); i += 2; }
    else out.push(s.charCodeAt(i) & 255);
  }
  return out.map(b => b > 127 ? b - 256 : b);
}

/** =?UTF-8?B?...?= és =?UTF-8?Q?...?= fejlécek dekódolása. */
function fejlecDekod_(s) {
  return s.replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_, cs, e, t) => {
    const bajtok = e.toUpperCase() === 'B' ? Utilities.base64Decode(t) : qpBajtok_(t.replace(/_/g, ' '));
    return Utilities.newBlob(bajtok).getDataAsString(cs);
  });
}

const SEMA = {
  type: 'object', additionalProperties: false, required: ['items', 'ignored'],
  properties: {
    ignored: { type: 'array', items: { type: 'string' } },
    items: { type: 'array', items: {
      type: 'object', additionalProperties: false,
      required: ['id', 'kind', 'audience', 'title', 'date', 'end_date', 'time', 'end_time', 'location', 'bring', 'amount_huf',
        'pay_how', 'details', 'related_id', 'updates_id', 'quote', 'confidence'],
      properties: {
        id: { type: 'string' }, kind: { type: 'string', enum: ['esemeny', 'befizetes', 'teendo', 'tudnivalo', 'keres'] },
        audience: { type: 'string', enum: ['mindenki', 'onkentes'] },
        title: { type: 'string' }, date: { type: ['string', 'null'] }, end_date: { type: ['string', 'null'] },
        time: { type: ['string', 'null'] }, end_time: { type: ['string', 'null'] }, location: { type: ['string', 'null'] },
        bring: { type: 'array', items: { type: 'string' } }, amount_huf: { type: ['integer', 'null'] },
        pay_how: { type: ['string', 'null'] }, details: { type: ['string', 'null'] },
        related_id: { type: ['string', 'null'] }, updates_id: { type: ['string', 'null'] },
        quote: { type: 'string' }, confidence: { type: 'string', enum: ['magas', 'kozepes', 'alacsony'] },
      } } },
  },
};

const RENDSZER = `Egy általános iskolai osztály (${CONFIG.osztaly}, ${CONFIG.evfolyam}) szülőinek készítesz áttekintést.
A bemenet: osztályfőnöki levél, iskolai körlevél, vagy a szülői chatből bemásolt üzenet ("Forrás típusa" mondja meg).
Bontsd szét önálló tételekre: esemeny (program adott napon), befizetes (pénz; külön tétel, related_id-vel az eseményhez),
teendo (amit vinni vagy tenni kell), tudnivalo (információ teendő nélkül),
keres (állandó / folyamatos tanári kérés konkrét nap nélkül, pl. "öltöztessétek melegen", "legyen váltásruha", "legyen otthon a szótár").
A keres tételnél date = a levél napja, end_date = null (amíg vissza nem vonják), a title rövid felszólítás.
Szabályok:
- Csak azt írd ki, ami a szövegben áll. Pontatlan időt ("3-4. óra", "első két tanóra") a details mezőbe írd, a time maradjon null.
- Az évszámot és a relatív napokat ("pénteken", "holnap") a levél dátumából számold ki.
  Ha a szövegben nincs évszám, a levél dátumához legközelebbi, a tanévbe (szeptember–augusztus) eső évet válaszd; tavalyi évet soha ne adj meg, ha a levél idei.
- A kezdő dátum előtti eseményeket hagyd ki (ignored). Az ennél későbbi, de már elmúlt eseményeket VEDD FEL (a honlap "volt már" részébe kerülnek).
- Iskolai körlevélből csak azt vedd fel, ami erre az osztályra/évfolyamra vagy minden diákra/szülőre vonatkozik
  (pl. szünet, parkolás, biztonsági gyakorlat, iskolai vásár). Ami más évfolyamnak, felső tagozatnak, gimnáziumnak,
  óvodának vagy csak dolgozóknak szól, az ignored. Adománygyűjtés, felnőtt program: tudnivalo, ha minden szülőnek szól.
- audience: "onkentes", ha a levél segítőt/vállalkozót keres ("ki vállalja", "jelezzétek, ha tudtok segíteni"); különben "mindenki".
- Minden tételnek legyen date-je, ha bármi támpont van:
  befizetésnél határidő hiányában a kapcsolódó esemény napja (és írd a details-be: "határidő nincs megadva");
  dátum nélküli teendőnél és tudnivalónál date = a levél napja, end_date = a levél napja + 7 nap.
  Csak akkor null, ha a levél kifejezetten azt írja, hogy még nincs időpont.
- Ha a levélen belül két adat ellentmond egymásnak (pl. szöveg és táblázat), mindkettőt írd a details-be, confidence = "alacsony".
- Gyerekek és szülők nevét, telefonszámát, számlaszámát ne írd ki sehova, a quote-ba sem: a nevet cseréld "[név]"-re.
  Kivétel: ha a pénzt egy szülőnek kell utalni, a pay_how-ba "befizetés-felelős szülőnek" kerüljön, név nélkül.
- Ha a levél egy meglévő tételt módosít vagy pontosít (új időpont, hely, érte menés ideje), adj vissza teljes javított tételt,
  updates_id = a meglévő id. Ha csak megismétli, ne adj vissza tételt, írd az ignored listába.
- A quote a forrás pontos mondata (nevek kitakarva). A title rövid, egy sorban olvasható. Az id rövid, ékezet nélküli.
- Minden szöveg magyarul.`;

function kinyer_(szoveg) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  const meglevo = tetelek_().filter(t => t['Állapot'] !== 'elvetve' && t['Állapot'] !== 'lecserélve')
    .map(t => `- ${t.id} | ${t['Típus']} | ${t['Dátum']} ${t['Idő']} | ${t['Cím']} | hely: ${t['Hely'] || '-'}` +
      (t['Összeg (Ft)'] ? ` | ${t['Összeg (Ft)']} Ft` : '') + (t['Részletek'] ? ` | ${String(t['Részletek']).slice(0, 150)}` : ''))
    .join('\n') || '(még nincs tétel)';
  const ma = Utilities.formatDate(new Date(), 'Europe/Budapest', 'yyyy-MM-dd');
  const body = {
    model: CONFIG.model,
    max_tokens: 16000,
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SEMA } },
    system: RENDSZER,
    messages: [{ role: 'user', content: `Mai dátum: ${ma}\nKezdő dátum: ${CONFIG.kezdoDatum}\n\nMeglévő tételek:\n${meglevo}\n\nÚj forrás:\n<forras>\n${szoveg}\n</forras>` }],
  };
  const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' },
    payload: JSON.stringify(body),
  });
  const code = r.getResponseCode();
  if (code !== 200) throw new Error(`API ${code}: ${r.getContentText().slice(0, 300)}`);
  const msg = JSON.parse(r.getContentText());
  if (msg.stop_reason === 'refusal') throw new Error('a modell nem dolgozta fel');
  if (msg.stop_reason === 'max_tokens') throw new Error('túl hosszú válasz');
  const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text);
}

/** Évszám-ellenőrzés: kezdő dátum előtti (pl. tavalyi) tételt nem veszünk fel; ami túl messze van a jövőben, gyanús. */
function datumRendben_(it) {
  const veg = it.end_date || it.date;
  if (veg && veg < CONFIG.kezdoDatum) return false;   // teljesen a kezdő dátum előtt: kihagyjuk
  const maxDatum = Utilities.formatDate(new Date(Date.now() + 400 * 864e5), 'Europe/Budapest', 'yyyy-MM-dd');
  if (it.date && it.date > maxDatum) {
    it.confidence = 'alacsony';
    it.details = `[ELLENŐRIZD AZ ÉVET] ${it.details || ''}`.trim();
  }
  return true;
}

function sorBeir_(it, forras) {
  if (!datumRendben_(it)) return false;
  const sh = SpreadsheetApp.getActive().getSheetByName(LAP);
  const ids = new Set(tetelek_().map(t => t.id));
  let id = it.id, n = 2;
  while (ids.has(id)) id = `${it.id}-${n++}`;
  sh.appendRow([id, 'javaslat', it.kind, it.title, it.date || '', it.end_date || '', it.time || '', it.end_time || '',
    it.location || '', (it.bring || []).join('; '), it.amount_huf || '', it.pay_how || '', it.details || '',
    it.related_id || '', it.updates_id || '', it.quote, it.confidence, forras, '', it.audience || 'mindenki']);
  // a dátum/idő cellák maradjanak szövegek, ne alakítsa át a táblázat
  sh.getRange(sh.getLastRow(), 5, 1, 4).setNumberFormat('@').setValues([[it.date || '', it.end_date || '', it.time || '', it.end_time || '']]);
}

function sorSzoveg_(it) {
  return `[${it.updates_id ? 'MÓDOSÍTÁS' : 'ÚJ'}${it.audience === 'onkentes' ? ', ÖNKÉNTES' : ''}] ${it.date || '?'} ${it.time || ''} ${it.title}` +
    (it.amount_huf ? ` – ${it.amount_huf} Ft` : '') + `\n    „${it.quote}”`;
}

/* ---------------- 2. Táblázat olvasása ---------------- */

function tetelek_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(LAP);
  const v = sh.getDataRange().getDisplayValues();
  const head = v.shift();
  return v.filter(r => r[0]).map((r, i) => {
    const o = { _sor: i + 2 };
    head.forEach((h, j) => { o[h] = r[j]; });
    return o;
  });
}

/** Egy jóváhagyott módosítás lecseréli az eredetit (és átveszi a naptár-eseményét). */
function modositasokAtvezetese_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(LAP);
  const T = tetelek_(), byId = {};
  T.forEach(t => { byId[t.id] = t; });
  const col = h => OSZLOPOK.indexOf(h) + 1;
  T.filter(t => t['Állapot'] === 'jóváhagyva' && t['Módosítja']).forEach(t => {
    const old = byId[t['Módosítja']];
    if (!old || old['Állapot'] === 'lecserélve') return;
    sh.getRange(old._sor, col('Állapot')).setValue('lecserélve');
    if (old['Naptár-id'] && !t['Naptár-id']) {
      sh.getRange(t._sor, col('Naptár-id')).setValue(old['Naptár-id']);
      sh.getRange(old._sor, col('Naptár-id')).setValue('');
    }
  });
}

/* ---------------- 3. Naptár ---------------- */

function naptar_() {
  if (CONFIG.naptarId) { const c = CalendarApp.getCalendarById(CONFIG.naptarId); if (c) return c; }
  const cals = CalendarApp.getCalendarsByName(CONFIG.naptarNev);
  return cals.length ? cals[0] : CalendarApp.createCalendar(CONFIG.naptarNev, { timeZone: 'Europe/Budapest' });
}

function datum_(s, ido) {
  const [y, m, d] = s.split('-').map(Number);
  const [hh, mm] = (ido || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

function szinkronNaptar(e) {
  csakBelso_(e);
  // az Állapot legördülő mindig a friss listát kínálja (pl. „lezárva”)
  SpreadsheetApp.getActive().getSheetByName(LAP).getRange(2, 2, 1000, 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ALLAPOTOK, true).build());
  modositasokAtvezetese_();
  befizetesTabla_();
  const cal = naptar_();
  const sh = SpreadsheetApp.getActive().getSheetByName(LAP);
  const col = OSZLOPOK.indexOf('Naptár-id') + 1;
  const osszes = tetelek_();
  const byId = {}; osszes.forEach(t => { byId[t.id] = t; });
  const jo = t => t && t['Állapot'] === 'jóváhagyva';
  // a programhoz kötött befizetés nem külön naptáresemény: a program leírásába kerül
  const programFizetes = {};
  osszes.forEach(t => { if (t['Típus'] === 'befizetes' && jo(t) && jo(byId[t['Kapcsolódik']]) && byId[t['Kapcsolódik']]['Típus'] !== 'befizetes') programFizetes[t['Kapcsolódik']] = t; });
  // Kímélő írás: csak ott ír, ahol tényleg változott valami; futásonként legfeljebb 40 írás,
  // írások között szünet; a Google „túl sok” hibájánál csendben leáll, a többit a következő futás pótolja.
  const keret = { db: 0, max: 40, leallt: false };
  const ir = (fn, suly) => {
    if (keret.leallt || keret.db >= keret.max) { keret.leallt = true; return false; }
    try { fn(); keret.db += suly || 1; Utilities.sleep(800); return true; }
    catch (err) {
      if (/too many|try again later|rate limit|quota/i.test(String(err))) { keret.leallt = true; return false; }
      throw err;
    }
  };
  const azonos = (a, b) => String(a || '') === String(b || '');
  for (const t of osszes) {
    if (keret.leallt) break;
    let ev = t['Naptár-id'] ? cal.getEventById(t['Naptár-id']) : null;
    const beolvasztva = t['Típus'] === 'befizetes' && jo(t) && programFizetes[t['Kapcsolódik']] === t;
    const kimarad = t['Kinek'] === 'onkentes' || beolvasztva || t['Típus'] === 'keres';   // önkéntes-keresés és programhoz kötött befizetés nem külön esemény
    if (t['Állapot'] !== 'jóváhagyva' || !t['Dátum'] || kimarad) {
      if (ev && (t['Állapot'] === 'elvetve' || kimarad) && ir(() => ev.deleteEvent())) sh.getRange(t._sor, col).setValue('');
      continue;
    }
    const fiz = programFizetes[t.id];
    const cim = (t['Típus'] === 'befizetes' ? 'Befizetés: ' : '') + t['Cím'] + (fiz && fiz['Összeg (Ft)'] ? ` (${fiz['Összeg (Ft)']} Ft)` : '');
    const leiras = [t['Részletek'], t['Vigyen'] ? 'Vigyen: ' + t['Vigyen'] : '',
      t['Összeg (Ft)'] ? t['Összeg (Ft)'] + ' Ft' : '', t['Hogyan fizet'],
      fiz ? `Befizetés: ${fiz['Összeg (Ft)']} Ft, határidő ${fiz['Dátum']}${fiz['Hogyan fizet'] ? ' – ' + fiz['Hogyan fizet'] : ''}` : ''].filter(String).join('\n');
    const start = datum_(t['Dátum'], t['Idő']);
    let vege, egesz = !t['Idő'];
    if (!egesz) vege = t['Vég idő'] ? datum_(t['Dátum'], t['Vég idő']) : new Date(start.getTime() + 3600e3);
    else { const v = datum_(t['Vége'] || t['Dátum']); vege = new Date(v.getFullYear(), v.getMonth(), v.getDate() + 1); }
    // ha egy korábbi, félbeszakadt futás már létrehozta, de az azonosítót nem írta vissza: azt használjuk, nem duplikálunk
    if (!ev) ev = cal.getEvents(start, vege).find(e => e.getTitle() === cim) || null;
    const este = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1, CONFIG.esteOra);
    const emlek = t['Típus'] === 'tudnivalo' ? [] : [3 * 24 * 60, Math.round((start - este) / 60000)].sort((x, y) => x - y);
    if (!ev) {
      if (!ir(() => { ev = egesz ? cal.createAllDayEvent(cim, start, vege, { description: leiras, location: t['Hely'] })
                                 : cal.createEvent(cim, start, vege, { description: leiras, location: t['Hely'] }); })) break;
    } else {
      const idoJo = egesz
        ? ev.isAllDayEvent() && ev.getAllDayStartDate().getTime() === start.getTime() && ev.getAllDayEndDate().getTime() === vege.getTime()
        : !ev.isAllDayEvent() && ev.getStartTime().getTime() === start.getTime() && ev.getEndTime().getTime() === vege.getTime();
      if (!idoJo && !ir(() => egesz ? ev.setAllDayDates(start, vege) : ev.setTime(start, vege))) break;
      if (!azonos(ev.getTitle(), cim) && !ir(() => ev.setTitle(cim))) break;
      if (!azonos(ev.getDescription(), leiras) && !ir(() => ev.setDescription(leiras))) break;
      if (!azonos(ev.getLocation(), t['Hely']) && !ir(() => ev.setLocation(t['Hely'] || ''))) break;
    }
    const most = ev.getPopupReminders().slice().sort((x, y) => x - y);
    if (most.join(',') !== emlek.join(',')) {
      if (!ir(() => { ev.removeAllReminders(); emlek.forEach(m => ev.addPopupReminder(m)); }, 1 + emlek.length)) break;
    }
    if (!azonos(t['Naptár-id'], ev.getId())) sh.getRange(t._sor, col).setValue(ev.getId());
  }
  console.log('Naptár: ' + keret.db + ' írás' + (keret.leallt ? ' – a többit a következő futás pótolja.' : ' – minden naprakész.'));
}

/* ---------------- 3b. Ki fizetett ---------------- */

/** Minden jóváhagyott befizetéshez egy pipálható oszlop, minden családhoz egy sor. Te pipálsz, ha megjött a pénz. */
function befizetesTabla_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(BEFIZ), cs = ss.getSheetByName(CSALADOK);
  if (!sh || !cs) return;
  const csaladok = cs.getRange(2, 1, Math.max(cs.getLastRow() - 1, 1), 1).getDisplayValues().map(r => r[0]).filter(String);
  const fej = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getDisplayValues()[0];
  tetelek_().filter(t => t['Típus'] === 'befizetes' && t['Állapot'] === 'jóváhagyva').forEach(t => {
    if (fej.indexOf(t.id) === -1) { fej.push(t.id); sh.getRange(1, fej.length).setValue(t.id).setNote(t['Cím'] + ' – ' + t['Összeg (Ft)'] + ' Ft, határidő ' + t['Dátum']); }
  });
  const meglevo = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(r => r[0]);
  csaladok.forEach(c => { if (meglevo.indexOf(c) === -1) { sh.appendRow([c]); meglevo.push(c); } });
  if (sh.getLastRow() > 1 && fej.length > 1) sh.getRange(2, 2, sh.getLastRow() - 1, fej.length - 1).insertCheckboxes();
}

/** Befizetésenként: hány család fizetett (nevek nélkül, a honlapra). */
function fizetesAllas_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(BEFIZ);
  if (!sh || sh.getLastRow() < 2 || sh.getLastColumn() < 2) return {};
  const v = sh.getDataRange().getValues(), fej = v.shift(), out = {};
  fej.forEach((id, j) => { if (j && id) out[id] = { paid: v.filter(r => r[j] === true).length, total: v.filter(r => r[0]).length }; });
  return out;
}

/** Kinek kell még szólni: a te emailedbe megy, név szerint (a honlapra nem kerül). */
function hianyzoBefizetesek(e) {
  csakBelso_(e);
  const sh = SpreadsheetApp.getActive().getSheetByName(BEFIZ);
  const v = sh.getDataRange().getValues(), fej = v.shift();
  const sorok = fej.slice(1).map((id, k) => `${id}: ${v.filter(r => r[0] && r[k + 1] !== true).map(r => r[0]).join(', ') || 'mindenki fizetett'}`);
  if (CONFIG.jovahagyoEmail) MailApp.sendEmail(CONFIG.jovahagyoEmail, `${CONFIG.osztaly}: hiányzó befizetések`, sorok.join('\n'));
}

/* ---------------- 4. Honlap ---------------- */

/* ---------------- Honlap: belépés közös szülői jelszóval ---------------- */
// A kezdő HTML-ben nincs adat. A jelszót a szerver ellenőrzi (sózott SHA-256 a Szkripttulajdonságokban),
// siker esetén aláírt (HMAC) belépőjegyet ad, amit a böngésző megjegyez. Jelszócserénél minden régi jegy érvénytelen.

const JEGY_NAP = 180;              // ennyi napig marad bejelentkezve egy telefon
const HIBA_LIMIT = 10;             // ennyi rossz jelszó 15 percen belül → 15 perc zárolás (mindenkire)

function doGet(e) {
  if (e && e.parameter && e.parameter.m === 'messenger') {
    return HtmlService.createHtmlOutputFromFile('messenger').setTitle(`${CONFIG.osztaly} – Messenger beolvasás`)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  // A szülői felület új helye: rappdaniel.hu/bagel (statikus oldal, adatok a doPost-on át).
  // Az Apps Script iframe-ből automatikus átirányítás nem mindig engedett, ezért gomb is van (target=_top).
  return HtmlService.createHtmlOutput(UJ_CIM_OLDAL_)
    .setTitle(`${CONFIG.osztaly} – új cím`)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

const UJ_CIM_OLDAL_ = '<!DOCTYPE html><html lang="hu"><head><meta charset="utf-8">' +
  '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;font:17px/1.6 system-ui,sans-serif;' +
  'background:linear-gradient(135deg,#1E2156,#2E3383);color:#fff}a{display:inline-block;margin-top:16px;font-weight:700;padding:14px 24px;' +
  'border-radius:14px;background:#fff;color:#1E2156;text-decoration:none}p{opacity:.85;margin:6px 0 0}</style></head><body><main>' +
  '<h1 style="margin:0;font-size:26px">Új címre költöztünk</h1><p>A szülői oldal mostantól itt érhető el: <b>rappdaniel.hu/bagel</b></p>' +
  '<a href="https://rappdaniel.hu/bagel/" target="_top">Tovább az új oldalra →</a>' +
  '<p style="font-size:14px;margin-top:14px">Az új címen egyszer újra be kell írni a szülői jelszót.</p></main>' +
  '<script>try{window.top.location.href="https:"+"/"+"/rappdaniel.hu/bagel/";}catch(e){}</script></body></html>';

/** rappdaniel.hu/bagel (statikus oldal) hívja fetch-csel, text/plain JSON törzzsel: { fn, arg }.
 *  Csak a belépés és az adatlekérés érhető el így; mindkettő ugyanazt a jelszó-/jegyellenőrzést használja. */
function doPost(e) {
  let v;
  try {
    const k = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (k.fn === 'belepes') v = belepes(String(k.arg || ''));
    else if (k.fn === 'adatok') v = adatok(String(k.arg || ''));
    else v = { hiba: 'Ismeretlen kérés.' };
  } catch (err) { v = { hiba: 'Hibás kérés.' }; }
  return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);
}

/** A táblázat menüjéből: Bagel → Új szülői jelszó. A régi jelszó és minden bejelentkezés azonnal érvénytelen. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu(CONFIG.osztaly).addItem('Új szülői jelszó…', 'ujJelszo')
    .addItem('Messenger admin kulcs…', 'messengerKulcs').addSeparator()
    .addItem('Levelek feldolgozása most', 'feldolgozBeerkezett').addItem('Naptár szinkron most', 'szinkronNaptar')
    .addItem('Naptár-másolatok szinkron most', 'szinkronMasolatok').addItem('Hiányzó befizetések emailben', 'hianyzoBefizetesek')
    .addSeparator().addItem('Beállítás (időzítők újra)', 'beallitas').addToUi();
}

function ujJelszo() {
  csakBelso_();
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Új szülői jelszó', 'Legalább 10 karakter, pl. három szó: "kakaós bagel karácsony". A régi jelszó és minden belépés megszűnik.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const jelszo = r.getResponseText().trim();
  if (jelszo.length < 10) { ui.alert('Túl rövid: legalább 10 karakter kell.'); return; }
  jelszoBeallit_(jelszo);
  ui.alert('Kész. Az új jelszót küldd el a szülői chatbe (a honlap linkjével külön üzenetben).');
}

function jelszoBeallit_(jelszo) {
  const p = PropertiesService.getScriptProperties();
  const so = Utilities.getUuid();
  p.setProperties({
    JELSZO_SO: so, JELSZO_HASH: hash_(so + jelszo), JEGY_KULCS: Utilities.getUuid() + Utilities.getUuid(),
  });
}

const hash_ = s => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
const alair_ = (s, k) => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, k, Utilities.Charset.UTF_8)).replace(/=+$/, '');

/** Időzítés-biztos összehasonlítás. */
function egyezik_(a, b) {
  if (a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

function jegyKeszit_() {
  const lejar = Date.now() + JEGY_NAP * 864e5;
  const p = String(lejar);
  return p + '.' + alair_(p, PropertiesService.getScriptProperties().getProperty('JEGY_KULCS'));
}

function jegyErvenyes_(jegy) {
  const kulcs = PropertiesService.getScriptProperties().getProperty('JEGY_KULCS');
  if (!kulcs || typeof jegy !== 'string') return false;
  const [p, al] = jegy.split('.');
  if (!p || !al || !(Number(p) > Date.now())) return false;
  return egyezik_(alair_(p, kulcs), al);
}

/** Kliensből hívva (google.script.run): jelszó → { jegy, data } vagy { hiba }. */
function belepes(jelszo) {
  const props = PropertiesService.getScriptProperties();
  const so = props.getProperty('JELSZO_SO'), h = props.getProperty('JELSZO_HASH');
  if (!so || !h) return { hiba: 'A honlap még nincs beállítva (nincs jelszó).' };
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const hibak = Number(cache.get('rossz_jelszo') || 0);
    if (hibak >= HIBA_LIMIT) return { hiba: 'Túl sok próbálkozás. Próbáld újra 15 perc múlva.' };
    if (!egyezik_(hash_(so + String(jelszo || '').trim()), h)) {
      cache.put('rossz_jelszo', String(hibak + 1), 15 * 60);
      Utilities.sleep(800);
      return { hiba: 'Hibás jelszó.' };
    }
  } finally { lock.releaseLock(); }
  return { jegy: jegyKeszit_(), data: adatok_() };
}

/** Kliensből hívva: elmentett belépőjegy → { data } vagy { kilep: true }. */
function adatok(jegy) {
  if (!jegyErvenyes_(jegy)) return { kilep: true };
  return { data: adatok_() };
}

/** A honlap adatai: CSAK sikeres belépés után adjuk ki (lásd belepes / adatok). */
function adatok_() {
  const items = tetelek_().filter(t => t['Állapot'] === 'jóváhagyva' || t['Állapot'] === 'lezárva').map(t => ({
    id: t.id, status: 'jovahagyva', closed: t['Állapot'] === 'lezárva', kind: t['Típus'], audience: t['Kinek'] || 'mindenki', title: t['Cím'], date: t['Dátum'] || null,
    end_date: t['Vége'] || null, time: t['Idő'] || null, end_time: t['Vég idő'] || null, location: t['Hely'] || null,
    bring: t['Vigyen'] ? t['Vigyen'].split(';').map(s => s.trim()) : [],
    amount_huf: t['Összeg (Ft)'] ? Number(String(t['Összeg (Ft)']).replace(/\D/g, '')) : null,
    pay_how: t['Hogyan fizet'] || null, details: t['Részletek'] || null, updates_id: t['Módosítja'] || null,
    related_id: t['Kapcsolódik'] || null,
    quote: t['Idézet'], source: t['Forrás'], confidence: t['Bizonyosság'],
  }));
  const allas = fizetesAllas_();
  items.forEach(i => { if (allas[i.id]) i.paid = allas[i.id]; });
  const data = {
    mode: 'apps', class_name: CONFIG.osztaly, items, since: CONFIG.kezdoDatum,
    // webcal:// = telefonon egy koppintással feliratkozás; üresen a gomb nem csinál semmit
    subscribe_url: '',
    feeds: [
      ['Osztályprogramok', 'Programok, befizetési határidők, emlékeztetővel', CONFIG.naptarTitkosIcal],
      ['Iskolai programok', 'A Lauder központi naptárából, ami a 4. évfolyamot vagy mindenkit érint', CONFIG.iskolaTitkosIcal],
      ['Órarend', 'Heti órák (sok bejegyzés – csak ha kell)', CONFIG.orarendTitkosIcal],
    ].filter(f => f[2]).map(([name, desc, url]) => ({ name, desc, webcal: url.replace(/^https?:/, 'webcal:'), google: 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(url.replace(/^https?:/, 'webcal:')) })),
    payment: CONFIG.fizetes,
    site_url: ScriptApp.getService().getUrl(),
    school: iskolaiNaptar_(),
    timetable: orarend_(),
  };
  return data;
}

/* ---------------- Iskolai naptár és órarend a honlapra (csak olvasás) ---------------- */

/** Igaz, ha az esemény a mi évfolyamunkat érinti: nincs benne évfolyam, vagy a megadott tartomány tartalmazza. */
function evfolyamunk_(cim) {
  if (/óvod|\bovi\b|dolgozói|szalagavató|érettségi|ballagás|gimn/i.test(cim)) return false;
  const re = /(\d{1,2})\s*(?:-\s*(\d{1,2}))?\.\s*évf/gi;
  let m, volt = false;
  while ((m = re.exec(cim))) {
    volt = true;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (CONFIG.evfolyamSzam >= a && CONFIG.evfolyamSzam <= b) return true;
  }
  return !volt;
}

const nap_ = d => Utilities.formatDate(d, 'Europe/Budapest', 'yyyy-MM-dd');
const ora_ = d => Utilities.formatDate(d, 'Europe/Budapest', 'HH:mm');

/** A központi iskolai naptár következő hetei. A gyertyagyújtás / szombat vége időpontokat külön mezőbe tesszük. */
function iskolaiNaptar_() {
  if (!CONFIG.kozpontiNaptarId) return [];
  const cal = CalendarApp.getCalendarById(CONFIG.kozpontiNaptarId);
  if (!cal) return [];
  const most = new Date(), vege = new Date(most.getTime() + CONFIG.iskolaiNapok * 864e5);
  const tegnap = new Date(most.getTime() - 864e5);
  return cal.getEvents(tegnap, vege).map(e => {
    const cim = e.getTitle().trim();
    const egesz = e.isAllDayEvent();
    const kezd = egesz ? e.getAllDayStartDate() : e.getStartTime();
    const veg = egesz ? new Date(e.getAllDayEndDate().getTime() - 864e5) : e.getEndTime();
    return {
      title: cim, date: nap_(kezd), end_date: nap_(veg) !== nap_(kezd) ? nap_(veg) : null,
      time: egesz ? null : ora_(kezd), sabbat: /^(Gyertyagyújtás|Sábát vége)/i.test(cim),
    };
  }).filter(e => evfolyamunk_(e.title));
}

/** Az órarend a következő 7 napra (a mai nappal), naponként. */
function orarend_() {
  if (!CONFIG.orarendNaptarId) return [];
  const cal = CalendarApp.getCalendarById(CONFIG.orarendNaptarId);
  if (!cal) return [];
  const ma = new Date(); ma.setHours(0, 0, 0, 0);
  return cal.getEvents(ma, new Date(ma.getTime() + 7 * 864e5)).filter(e => !e.isAllDayEvent())
    .map(e => ({ date: nap_(e.getStartTime()), time: ora_(e.getStartTime()), end_time: ora_(e.getEndTime()), title: e.getTitle().trim() }));
}

/* ---------------- Feliratkozható másolat-naptárak (iskolai, órarend) ---------------- */
// A forrásnaptárakat nem tesszük közzé: a szkript a saját két naptárába tükrözi a szükséges eseményeket
// (az iskolait évfolyamra szűrve), és a szülők ezekre iratkoznak fel titkos iCal címmel.

function masolatNaptar_(nev, kulcs) {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty(kulcs);
  let cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    cal = CalendarApp.createCalendar(nev, { timeZone: 'Europe/Budapest', color: CalendarApp.Color.BLUE });
    p.setProperty(kulcs, cal.getId());
  }
  return cal;
}

/** Forrás → cél tükrözés a megadott időablakban. Csak a saját (címkézett) eseményeihez nyúl.
 *  Kímélő: csak a különbséget írja, írások között szünetet tart, futásonként legfeljebb
 *  keret.max írást végez, és a Google „túl sok” hibájánál leáll – a többit a következő futás viszi. */
function tukroz_(forras, cel, tol, ig, szuro, keret) {
  const kulcs = e => [e.getTitle().trim(), e.isAllDayEvent() ? 'N' : 'I',
    (e.isAllDayEvent() ? e.getAllDayStartDate() : e.getStartTime()).getTime(),
    (e.isAllDayEvent() ? e.getAllDayEndDate() : e.getEndTime()).getTime()].join('|');
  const kell = new Map();
  forras.getEvents(tol, ig).filter(e => szuro(e.getTitle())).forEach(e => kell.set(kulcs(e), e));
  const van = new Set(), torlendo = [];
  cel.getEvents(tol, ig).forEach(e => {
    const k = e.getTag('bagelKulcs');
    if (!k) return;                                   // kézzel felvett eseményhez nem nyúlunk
    if (kell.has(k) && !van.has(k)) van.add(k); else torlendo.push(e);
  });
  const ir = fn => {                                  // egy naptárírás, keretben, hibakezeléssel
    if (keret.leallt || keret.db >= keret.max || keret.idoVege()) { keret.leallt = true; return false; }
    try { fn(); keret.db++; Utilities.sleep(keret.szunet); return true; }
    catch (err) {
      if (/too many|try again later|rate limit|quota/i.test(String(err))) { keret.leallt = true; keret.korlat = true; return false; }
      throw err;
    }
  };
  for (const e of torlendo) if (!ir(() => e.deleteEvent())) break;
  for (const [k, e] of kell) {
    if (van.has(k)) continue;
    if (keret.leallt) break;
    ir(() => {
      const ev = e.isAllDayEvent()
        ? cel.createAllDayEvent(e.getTitle().trim(), e.getAllDayStartDate(), e.getAllDayEndDate())
        : cel.createEvent(e.getTitle().trim(), e.getStartTime(), e.getEndTime(), { location: e.getLocation() || '' });
      ev.setTag('bagelKulcs', k);
      ev.removeAllReminders();
    });
  }
}

/** Óránként fut (az első kézi futtatás beállítja az időzítőt). Ha minden kész, csak olvas.
 *  Egy futás legfeljebb 60 naptárírást végez, így a Google korlátját nem lépi túl;
 *  a hiányzó eseményeket a következő órák pótolják, duplikáció nélkül. */
function szinkronMasolatok(e) {
  csakBelso_(e);
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('MASOLAT_IDOZITO') !== 'orankent') {
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'szinkronMasolatok')
      .forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger('szinkronMasolatok').timeBased().everyHours(1).create();
    p.setProperty('MASOLAT_IDOZITO', 'orankent');
  }
  const kezdes = Date.now();
  const keret = { max: 60, db: 0, szunet: 1000, leallt: false, korlat: false,
    idoVege: () => Date.now() - kezdes > 4.5 * 60 * 1000 };
  const most = new Date(), nap = 864e5;
  // a saját osztálynaptár neve legyen újra egyértelmű
  const sajat = naptar_(); if (sajat.getName() !== CONFIG.naptarNev) sajat.setName(CONFIG.naptarNev);
  // először az órarend (a közeli hetek a legfontosabbak), utána az iskolai naptár
  const ora = CalendarApp.getCalendarById(CONFIG.orarendNaptarId);
  if (ora) tukroz_(ora, masolatNaptar_(CONFIG.orarendMasolatNev, 'ORAREND_MASOLAT_ID'),
    new Date(most.getTime() - 1 * nap), new Date(most.getTime() + 21 * nap), () => true, keret);
  const isk = CalendarApp.getCalendarById(CONFIG.kozpontiNaptarId);
  if (isk) tukroz_(isk, masolatNaptar_(CONFIG.iskolaMasolatNev, 'ISKOLA_MASOLAT_ID'),
    new Date(most.getTime() - 31 * nap), new Date(most.getTime() + 180 * nap), evfolyamunk_, keret);
  console.log('Másolatok: ' + keret.db + ' írás' + (keret.korlat ? ', Google-korlát miatt leállt' : '') +
    (keret.leallt ? ' – a többit a következő óránkénti futás pótolja.' : ' – minden naprakész.'));
}


/* ---------------- Messenger beolvasás (könyvjelzőből) ----------------
 * A könyvjelző a messenger.com-on látható üzeneteket a vágólapra teszi (JSON: {bagel:'messenger', v:1, csoport, ido, sorok:[...]}),
 * és megnyitja a /exec?m=messenger oldalt. Ott Cmd+V → messengerBeolvas(kulcs, szoveg).
 * Csak az admin kulcs birtokosa (Dani) küldhet. Már látott üzenetsorokat (hash) nem küldünk újra a modellnek.
 */
const MSG_LATOTT = 'Messenger-látott';   // rejtett lap: A oszlop = sor-hash, B = mikor

/** Táblázat menü: admin kulcs megjelenítése (első alkalommal létrehozza). */
function messengerKulcs() {
  csakBelso_();
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('ADMIN_KULCS');
  if (!k) { k = Utilities.getUuid().replace(/-/g, ''); p.setProperty('ADMIN_KULCS', k); }
  SpreadsheetApp.getUi().alert('Messenger admin kulcs',
    `${k}\n\nEzt a Messenger beolvasó oldalon egyszer kell beírni (a böngésző megjegyzi). Ne oszd meg a szülőkkel.`,
    SpreadsheetApp.getUi().ButtonSet.OK);
}

function msgLatottLap_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(MSG_LATOTT);
  if (!sh) { sh = ss.insertSheet(MSG_LATOTT); sh.hideSheet(); }
  return sh;
}

const msgHash_ = t => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,
  String(t).replace(/\s+/g, ' ').trim(), Utilities.Charset.UTF_8)).slice(0, 16);

/** Kliensből hívva (messenger.html): { uj, kihagyva, tetelek:[szöveg] } vagy { hiba }. */
function messengerBeolvas(kulcs, szoveg) {
  const k = PropertiesService.getScriptProperties().getProperty('ADMIN_KULCS');
  if (!k || typeof kulcs !== 'string' || !egyezik_(kulcs.trim(), k)) { Utilities.sleep(800); return { hiba: 'Hibás admin kulcs.' }; }
  szoveg = String(szoveg || '').slice(0, 800000);
  let csomag = null;
  try { const j = JSON.parse(szoveg); if (j && j.bagel === 'messenger' && Array.isArray(j.sorok)) csomag = j; } catch (e) { /* sima szöveg */ }
  const sorok = (csomag ? csomag.sorok : szoveg.split(/\n\s*\n/)).map(x => String(x).trim()).filter(Boolean);
  if (!sorok.length) return { hiba: 'Üres a beillesztett szöveg.' };

  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = msgLatottLap_();
    const latott = new Set(sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0]) : []);
    const ujak = sorok.filter(x => !latott.has(msgHash_(x)));
    if (!ujak.length) return { uj: 0, kihagyva: [], tetelek: [], megjegyzes: 'Nincs új üzenet a legutóbbi beolvasás óta.' };
    const most = Utilities.formatDate(new Date(), 'Europe/Budapest', 'yyyy-MM-dd HH:mm');
    const fej = `Forrás típusa: kezi bemasolas (szülői Messenger-csoport${csomag && csomag.csoport ? ': ' + csomag.csoport : ''})\n` +
      `Dátum: ${most}\nMegjegyzés: chatüzenetek időrendben, a sorok elején/végén a Messenger időbélyegei és nevek lehetnek. ` +
      `Csak a konkrét programot, befizetést, teendőt, határidőt vedd fel; a csevegést, köszönömöt, kérdést válasz nélkül hagyd ki.`;
    // Darabolás: egy modellhívás legfeljebb ~25 000 karakter; egy futásban legfeljebb 4 darab (Apps Script 6 perces korlát).
    // A fel nem dolgozott sorok nem kerülnek a "látott" lapra, így a következő beillesztés folytatja.
    const darabok = []; let akt = [], hossz = 0;
    for (const x of ujak) {
      if (akt.length && hossz + x.length > 25000) { darabok.push(akt); akt = []; hossz = 0; }
      akt.push(x); hossz += x.length + 5;
    }
    if (akt.length) darabok.push(akt);
    const forras = `${most} Messenger`;
    const beirtOssz = [], kihagyva = [];
    let kesz = 0;
    for (const d of darabok.slice(0, 4)) {
      const res = kinyer_(`${fej}\n\n${d.join('\n---\n')}`);
      const beirt = res.items.filter(it => sorBeir_(it, forras) !== false);
      beirtOssz.push(...beirt);
      kihagyva.push(...(res.ignored || []), ...res.items.filter(it => !beirt.includes(it)).map(it => `Kezdő dátum előtti: ${it.date} ${it.title}`));
      const ido = new Date();
      sh.getRange(sh.getLastRow() + 1, 1, d.length, 2).setValues(d.map(x => [msgHash_(x), ido]));
      kesz += d.length;
    }
    if (sh.getLastRow() > 20000) sh.deleteRows(1, sh.getLastRow() - 20000);
    const maradt = ujak.length - kesz;
    return { uj: kesz, maradt, tetelek: beirtOssz.map(sorSzoveg_), kihagyva,
      folytasd: maradt ? `Még ${maradt} üzenet maradt. Illeszd be újra ugyanazt (Cmd+V), a már feldolgozottakat kihagyom.` : '' };
  } finally { lock.releaseLock(); }
}
