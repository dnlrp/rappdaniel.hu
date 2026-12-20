/* /wind – térképlogika. Nincs külső könyvtár: SVG + saját nagyítás/mozgatás. */
(function () {
  'use strict';
  const A = window.ALAP, D = window.ADAT;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s) => document.querySelector(s);
  // nyelv: ?lang=en|hu, aztán a főoldallal közös mentett választás, végül a böngésző nyelve
  const NYELV = (() => {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'hu') { try { localStorage.setItem('nyelv', q); } catch (_) {} return q; }
    let m = null; try { m = localStorage.getItem('nyelv'); } catch (_) {}
    return m === 'en' || m === 'hu' ? m : ((navigator.language || 'hu').toLowerCase().startsWith('hu') ? 'hu' : 'en');
  })();
  const EN = NYELV === 'en';
  const L = (hu, en) => EN ? en : hu;
  if (EN && window.ADAT_EN) window.ADAT_EN(window.ADAT);
  document.documentElement.lang = NYELV;
  const LOC = EN ? 'en-GB' : 'hu-HU';
  const el = (tag, at = {}, szulo) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (szulo) szulo.appendChild(e);
    return e;
  };
  const szam = (v, t = 1) => v == null ? '–' : v.toLocaleString(LOC, {maximumFractionDigits: t});
  const ms = (v) => v == null ? '–' : v.toLocaleString(LOC, {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const BIZ = EN ? {B: 'Confident', V: 'Probable', S: 'Speculative'} : {B: 'Biztos', V: 'Valószínű', S: 'Spekulatív'};
  const biz = (k) => `<span class="biz ${k}">${BIZ[k]}</span>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const forrasHTML = (lista) => '<div class="forras">' + L('Forrás:', 'Sources:') + lista.map((k) => {
    const f = D.forrasok[k]; return f ? `<a href="${f.u}" target="_blank" rel="noopener">${esc(f.n)}</a>` : '';
  }).join('') + '</div>';
  const KM = A.k / 111.2;                       // px / km (a vetítés szélességi irányban)
  const tele = (n) => A.tele[n];

  /* ---------- felső sáv ---------- */
  const IK = {
    turbina: '<path d="M12 13v8M12 12V3M12 12l-7 4M12 12l7 4"/>',
    park: '<path d="M4 20h16M7 20V10M12 20V6M17 20v-8"/>',
    cel: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    mva: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/>',
    ok: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><path d="M8.5 12l2.4 2.4 4.6-4.8"/>',
    uj: '<path d="M12 4v16M4 12h16"/>',
    termeles: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>'
  };
  const SZIN = {turbina: 'var(--szel)', park: '#a8c7ff', cel: 'var(--zold)', mva: 'var(--arany)', ok: 'var(--narancs)', uj: '#4fe3c1', termeles: '#ffd27a'};
  const hozamok = $('#hozamok');
  D.hozam.forEach((h) => {
    const b = document.createElement('button');
    b.className = 'hozam'; b.style.color = SZIN[h.ik];
    b.title = `${h.c}: ${h.v} [${BIZ[h.biz]}]`;
    b.innerHTML = `<svg viewBox="0 0 24 24">${IK[h.ik]}</svg><span>${h.v}</span>`;
    b.addEventListener('click', () => panel(`<h2>${esc(h.c)}</h2><div class="alcimsor">${biz(h.biz)} <span class="tipus">${esc(h.tipus || '')}</span></div>
      <p style="font:600 30px var(--test);margin:4px 0 10px;color:${SZIN[h.ik]}">${h.v}</p>
      ${h.m ? `<p class="megj">${esc(h.m)}</p>` : ''}${forrasHTML(h.f)}`));
    hozamok.appendChild(b);
  });

  /* ---------- SVG felépítése ---------- */
  const svg = $('#svg');
  const defs = el('defs', {}, svg);
  // az országhatárt a megyék uniójából rajzoljuk: vastag vonal, amelynek csak az országon kívüli fele látszik
  const clip = el('clipPath', {id: 'orszagClip'}, defs);
  const maszk = el('mask', {id: 'kulso', maskUnits: 'userSpaceOnUse', x: -5000, y: -5000, width: 10000, height: 10000}, defs);
  el('rect', {x: -5000, y: -5000, width: 10000, height: 10000, fill: '#fff'}, maszk);
  A.megyek.forEach((m) => { el('path', {d: m.d}, clip); el('path', {d: m.d, fill: '#000'}, maszk); });
  const megyeUt = A.megyek.map((m) => m.d).join('');
  // szélturbina-jel (r=1 egységben)

  const vilag = el('g', {class: 'vilag'}, svg);
  const jelek = el('g', {class: 'jelek'}, svg);

  el('path', {class: 'orszagarnyek', d: megyeUt, mask: 'url(#kulso)'}, vilag);

  // hatszögek: megyénként egy földszín, apró zajjal; színcsoportonként egy path
  const R = A.r, W = Math.sqrt(3) * R, H = 1.5 * R;
  const FOLD = ['#6e8f3d', '#7f9a44', '#93a04a', '#a6a252', '#88963f', '#6a8a42', '#9aa957', '#768f3a'];
  const hexKozep = (c, r) => [A.x0 + c * W + (r % 2 ? W / 2 : 0), A.y0 + r * H];
  const hexUt = (x, y, rr = R) => {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 90);
      s += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1);
    }
    return s + 'Z';
  };
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const csoportok = {};
  A.hex.forEach(([c, r, m]) => {
    const [x, y] = hexKozep(c, r);
    const n = hash(c, r), alap = FOLD[(m * 5 + (n < .12 ? 1 : 0)) % FOLD.length];
    const fok = n < .33 ? 0 : n < .8 ? 1 : 2;
    (csoportok[alap + fok] ||= {szin: alap, fok, d: ''}).d += hexUt(x, y);
  });
  const hexG = el('g', {class: 'hex'}, vilag);
  Object.values(csoportok).forEach((g) => el('path', {d: g.d, fill: g.szin, style: `filter:brightness(${[.8, 1, 1.2][g.fok]})`}, hexG));

  // szélsebesség (Global Wind Atlas, 150 m) – hatszögenként, sávokba sorolva
  const SZEL = window.SZEL || [];
  const SAV = [[0, 55, '#1d3557'], [55, 60, '#25587e'], [60, 64, '#2a7f96'], [64, 68, '#3aa38f'], [68, 71, '#87bf62'], [71, 74, '#e0c04c'], [74, 99, '#f08c3a']];
  const savSzin = (v) => (SAV.find(([a, b]) => v >= a && v < b) || SAV[0])[2];
  const szelHexG = el('g', {class: 'hex szelhex'}, vilag);
  const szelUt = {};
  A.hex.forEach(([c, r], i) => { const v = SZEL[i]; if (!v) return; const [x, y] = hexKozep(c, r); const k = savSzin(v); szelUt[k] = (szelUt[k] || '') + hexUt(x, y); });
  Object.entries(szelUt).forEach(([szin, d]) => el('path', {d, fill: szin}, szelHexG));
  // helyi érték: a legközelebbi hatszög; és a 19 km-es körön belüli átlag/maximum
  const hexXY = A.hex.map(([c, r]) => hexKozep(c, r));
  const KOZ = [hexXY.reduce((a, p) => a + p[0], 0) / hexXY.length, hexXY.reduce((a, p) => a + p[1], 0) / hexXY.length];
  function helyiSzel(x, y) {
    let b = Infinity, j = -1;
    hexXY.forEach(([hx, hy], i) => { const d = (hx - x) ** 2 + (hy - y) ** 2; if (d < b) { b = d; j = i; } });
    return SZEL[j] ? SZEL[j] / 10 : null;
  }
  function korSzel(x, y, rr) {
    const v = []; hexXY.forEach(([hx, hy], i) => { if (SZEL[i] && Math.hypot(hx - x, hy - y) <= rr) v.push(SZEL[i] / 10); });
    if (!v.length) return null;
    return {atl: v.reduce((a, b) => a + b, 0) / v.length, max: Math.max(...v)};
  }

  // megyék: kattintható folt (összesítő) + szaggatott határ
  const RT = window.RETEG || {halozat: {}, allomas: []};
  if (EN) RT.allomas.forEach((a) => { if (a[3]) a[3] = a[3].replace(/ alállomás/g, ' substation').replace(/Transzformátor állomás/g, 'transformer station'); });
  const megyeFoltG = el('g', {class: 'megyefoltok rejtett'}, vilag);
  const megyeFolt = A.megyek.map((m, i) => {
    const p = el('path', {class: 'megyefolt', d: m.d}, megyeFoltG);
    p.addEventListener('click', (e) => { if (mozdult) return; e.stopPropagation(); valaszt(null); megyeJelol(i); megyePanel(i); });
    tip(p, () => `<b>${esc(m.n)}</b><br><span style="color:var(--halk)">${L('Kattints a megyei összesítőért', 'Click for the county summary')}</span>`);
    return p;
  });
  const megyeG = el('g', {class: 'megyek rejtett'}, vilag);
  A.megyek.forEach((m) => el('path', {class: 'megyealap', d: m.d}, megyeG));
  A.megyek.forEach((m) => el('path', {class: 'megyehatar', d: m.d}, megyeG));
  const vizG = el('g', {'clip-path': 'url(#orszagClip)'}, vilag);
  A.folyok.forEach((f) => el('path', {class: 'folyo', d: f.d, 'stroke-width': f.w >= 1 ? 2.4 : 1.2}, vizG));
  A.tavak.forEach((t) => el('path', {class: 'to', d: t.d}, vilag));
  // nagyfeszültségű hálózat (OSM)
  const haloG = el('g', {class: 'halo'}, vilag);
  [120, 220, 400, 750].forEach((kv) => RT.halozat[kv] && el('path', {class: 'vezetek v' + kv, d: RT.halozat[kv]}, haloG));
  el('path', {class: 'orszaghatar', d: megyeUt, mask: 'url(#kulso)'}, vilag);
  const pontBenne = (i, x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return megyeFolt[i].isPointInFill(p); };

  // könnyített járások (világkoordinátában: a székhely körvonala)
  const jarasG = el('g', {class: 'jaras rejtett'}, vilag);
  D.jarasok.forEach((n) => A.korv[n] && el('path', {d: A.korv[n]}, jarasG));

  // 19 km-es sugár: körök + a körön belüli hatszögek kiemelése
  const sugarG = el('g', {class: 'sugar rejtett'}, vilag);
  const sugarHexG = el('g', {class: 'sugarhex rejtett'}, vilag);
  vilag.insertBefore(sugarHexG, megyeG);
  const R19 = 19 * KM;
  // a 2. forduló csomópontjai a kiírásban megadott koordinátán ülnek (ll), az 1. fordulóé a település közepén
  const llPont = (ll) => [(ll[1] - A.lon0) * A.cos * A.k, (A.lat0 - ll[0]) * A.k];
  const cspPont = (c) => { if (c.ll) return llPont(c.ll); const t = tele(c.t); return [t[0] + (c.dx || 0) * .5, t[1] + (c.dy || 0) * .5]; };
  const F2 = D.fordulo2 || [];
  const korok = D.csomopontok.map((p) => ({p, r: R19, r2: false})).concat(F2.map((p) => ({p, r: p.km * KM, r2: true})));
  // fordulónként külön csoport: a távolságkör csak a bekapcsolt forduló(k) köreit mutatja
  const sugarResz = [false, true].map((r2) => {
    const kl = korok.filter((q) => q.r2 === r2);
    let sd = '';
    A.hex.forEach(([c, r]) => {
      const [x, y] = hexKozep(c, r);
      if (kl.some(({p, r: kr}) => { const [px, py] = cspPont(p); return Math.hypot(px - x, py - y) <= kr; })) sd += hexUt(x, y, R * .96);
    });
    const hx = el('path', {d: sd, class: r2 ? 'f2' : ''}, sugarHexG);
    const kg = el('g', {}, sugarG);
    kl.forEach(({p, r}) => { const [x, y] = cspPont(p); el('circle', {cx: x, cy: y, r, class: r2 ? 'f2' : ''}, kg); });
    return {hx, kg, reteg: r2 ? 'tender2' : 'tender'};
  });

  /* ---------- jelek (képernyő-koordinátában, hogy olvashatók maradjanak) ---------- */
  const jelLista = [];   // {g, x, y, prio, cimke:{w,h,el}, tipus}

  // alállomások (OSM): a 120–132 kV-osak csak nagyításnál
  RT.allomas.forEach((a) => {
    const [x, y, kv, nev] = a;
    const g = el('g', {class: 'allomas a' + kv, tabindex: 0, role: 'button', 'aria-label': (nev || L('Alállomás', 'Substation')) + ', ' + kv + ' kV'}, jelek);
    const r = kv >= 400 ? 4 : kv >= 220 ? 3.3 : 2.5;
    el('rect', {x: -r, y: -r, width: 2 * r, height: 2 * r, rx: .7}, g);
    const o = {g, x, y, prio: kv / 100, tipus: 'allomas', reteg: 'halo', r: r + .5, adat: a, minK: kv >= 220 ? 0 : 3.5};
    g.addEventListener('click', (e) => { e.stopPropagation(); valaszt(o); allomasPanel(a, o); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { valaszt(o); allomasPanel(a, o); } });
    tip(g, () => `<b>${esc(nev || L('Névtelen alállomás', 'Unnamed substation'))}</b><br>${kv === 120 ? '120–132' : kv} kV · OSM`);
    jelLista.push(o);
  });

  // városok (tájékozódás)
  D.varosok.forEach((n) => {
    const t = tele(n); if (!t) return;
    const g = el('g', {class: 'varos'}, jelek);
    el('circle', {r: 2.2}, g);
    const tx = el('text', {x: 4, y: 3}, g); tx.textContent = n.toUpperCase();
    jelLista.push({g, x: t[0], y: t[1], prio: 1, tipus: 'varos', cimke: tx, cw: n.length * 6.2 + 6, ch: 10});
  });

  // járás-feliratok
  D.jarasok.forEach((n) => {
    const t = tele(n); if (!t) return;
    const g = el('g', {class: 'jaras rejtett', 'data-reteg': 'jaras'}, jelek);
    const tx = el('text', {y: -6}, g); tx.textContent = n;
    jelLista.push({g, x: t[0], y: t[1], prio: 0, tipus: 'jaras', reteg: 'jaras'});
  });

  // megyenevek: a megye hatszögeinek súlypontjában
  A.megyek.forEach((m, i) => {
    let sx = 0, sy = 0, n = 0;
    A.hex.forEach(([c, r, mi]) => { if (mi === i) { const [x, y] = hexKozep(c, r); sx += x; sy += y; n++; } });
    if (!n) return;
    const nev = m.n === 'Jász-Nagykun-Szolnok' ? 'Jász-N.-Szolnok' : m.n === 'Szabolcs-Szatmár-Bereg' ? 'Szabolcs-Sz.-B.' : m.n === 'Borsod-Abaúj-Zemplén' ? 'Borsod-A.-Z.' : m.n;
    const g = el('g', {class: 'megyenev', 'data-reteg': 'megye'}, jelek);
    const tx = el('text', {}, g); tx.textContent = nev.toUpperCase();
    jelLista.push({g, x: sx / n, y: sy / n, prio: .5, tipus: 'megyenev', reteg: 'megye', mw: nev.length * 5.6 + 4});
  });

  // szélparkok
  let kijelolt = null;
  D.parkok.forEach((p) => {
    const t = p.xy || tele(p.t); if (!t) return;
    p.kis = p.mw < 3;
    const g = el('g', {class: 'park' + (p.kis ? ' kis' : ''), tabindex: 0, role: 'button', 'aria-label': p.nev, 'data-reteg': 'parkok'}, jelek);
    const r = p.kis ? 4.2 : 5 + Math.sqrt(p.mw) * 0.95;
    const ikon = el('g', {class: 'ikon'}, g);
    el('circle', {class: 'lap', r}, ikon);
    const q = r * .78 / 8;
    el('path', {class: 'lapat', d: `M0 ${.5 * q}V${8 * q}M0 0V${-6.6 * q}M0 0L${-5.7 * q} ${3.3 * q}M0 0L${5.7 * q} ${3.3 * q}`}, ikon);
    const o = {g, x: t[0], y: t[1], prio: p.kis ? 2 : 5 + p.mw / 10, tipus: 'park', reteg: 'parkok', r, adat: p, ikon};
    if (p.mw >= 10) {
      const zg = el('g', {class: 'zaszlo'}, g);
      const mw = szam(p.mw) + ' MW', nev = p.t.toUpperCase();
      const w = mw.length * 3.7 + nev.length * 4.6 + 16;
      el('rect', {x: 0, y: -6, width: w, height: 12, rx: 3}, zg);
      el('rect', {class: 'mw', x: 0, y: -6, width: mw.length * 3.7 + 6, height: 12, rx: 3}, zg);
      const a = el('text', {x: 3, y: 2.3, fill: '#071222', style: 'fill:#071222'}, zg); a.textContent = mw;
      const b = el('text', {class: 'nev', x: mw.length * 3.7 + 10, y: 2.3}, zg); b.textContent = nev;
      o.zaszlo = zg; o.zw = w;
    }
    g.addEventListener('click', (e) => { e.stopPropagation(); valaszt(o); parkPanel(p); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { valaszt(o); parkPanel(p); } });
    tip(g, () => `<b>${esc(p.nev)}</b><br>${szam(p.mw, 2)} MW · ${p.db} ${L('torony', 'turbines')} · ${p.ev}`);
    jelLista.push(o);
  });

  // engedélyezett, még nem épült parkok
  D.engedelyes.forEach((p) => {
    const t = tele(p.t); if (!t) return;
    const g = el('g', {class: 'park eng', tabindex: 0, role: 'button', 'aria-label': p.nev + L(' (engedélyezett)', ' (permitted)'), 'data-reteg': 'parkok'}, jelek);
    const r = 5 + Math.sqrt(p.mw) * 0.95, q = r * .78 / 8;
    el('circle', {class: 'lap', r}, g);
    el('path', {class: 'lapat', d: `M0 ${.5 * q}V${8 * q}M0 0V${-6.6 * q}M0 0L${-5.7 * q} ${3.3 * q}M0 0L${5.7 * q} ${3.3 * q}`}, g);
    const o = {g, x: t[0] + (p.dx || 0), y: t[1] + (p.dy || 0), prio: 6, tipus: 'park', reteg: 'parkok', r, adat: p, eng: true};
    g.addEventListener('click', (e) => { e.stopPropagation(); valaszt(o); engPanel(p, o); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { valaszt(o); engPanel(p, o); } });
    tip(g, () => `<b>${esc(p.nev)}</b><br>${L('Engedélyezett', 'Permitted')} · ${szam(p.mw, 2)} MW`);
    jelLista.push(o);
  });

  // pályázati csomópontok
  const donut = (g, r, arany, cls) => {
    const k = 2 * Math.PI * r;
    el('circle', {class: 'ures', r, 'stroke-width': 3}, g);
    if (arany > 0) el('circle', {class: cls, r, 'stroke-width': 3, 'stroke-dasharray': `${k * arany} ${k}`, transform: 'rotate(-90)'}, g);
  };
  const hatszog = (r) => { let s = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; s += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(2) + ',' + (r * Math.sin(a)).toFixed(2); } return s + 'Z'; };
  const cspJel = (p, tipus) => {
    const korabbi = tipus === 'korabbi', f2 = tipus === 'f2';
    const t = f2 ? llPont(p.ll) : tele(p.t); if (!t) return;
    const rt = f2 ? 'tender2' : 'tender';
    const g = el('g', {class: 'csp' + (p.visszavonva ? ' vissza' : '') + (korabbi ? ' korabbi' : '') + (f2 ? ' f2' : ''), tabindex: 0, role: 'button', 'aria-label': p.nev, 'data-reteg': rt}, jelek);
    const r = korabbi ? 7 : 8 + Math.sqrt(p.mva) * .45;
    el('path', {class: 'alap', d: hatszog(r + 2.5)}, g);
    if (f2) el('circle', {class: 'nyitott', r: r - 1, 'stroke-width': 2, 'stroke-dasharray': '3 2.2'}, g);
    else if (!korabbi) donut(g, r - 1, p.visszavonva ? 0 : p.kioszt / p.mva, 'tele');
    if (p.visszavonva) el('path', {class: 'x', d: `M${-r * .45},${-r * .45}L${r * .45},${r * .45}M${r * .45},${-r * .45}L${-r * .45},${r * .45}`}, g);
    else if (!korabbi) { const tx = el('text', {}, g); tx.textContent = szam(p.mva, 0); }
    const f = el('text', {class: 'felirat', y: r + 9}, g); f.textContent = p.nev.toUpperCase();
    const o = {g, x: t[0] + (p.dx || 0), y: t[1] + (p.dy || 0), prio: korabbi ? 4 : 20 + p.mva / 50, tipus: 'csp', reteg: rt, r: r + 2.5, adat: p, felirat: f, fw: p.nev.length * 4.4};
    const nyit = () => korabbi ? egyebPanel(p) : f2 ? f2Panel(p) : cspPanel(p);
    g.addEventListener('click', (e) => { e.stopPropagation(); valaszt(o); nyit(); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { valaszt(o); nyit(); } });
    tip(g, () => korabbi ? `<b>${esc(p.nev)}</b><br>${szam(p.mva)} ${L('MW csatlakozási jog (2024)', 'MW grid connection right (2024)')}` :
      f2 ? `<b>${esc(p.nev)}</b><br>${L('2. forduló', 'Round 2')} · ${szam(p.mva)} ${L('MVA meghirdetve', 'MVA offered')} · ${p.kv} kV<br><span style="color:var(--halk)">${L('Beadás: 2027. márc. 1. – ápr. 15.', 'Bids: 1 Mar – 15 Apr 2027')}</span>` :
      `<b>${esc(p.nev)}</b><br>${p.visszavonva ? L('Visszavonva · ', 'Withdrawn · ') : ''}${szam(p.kioszt)} / ${szam(p.mva)} ${L('MVA kiosztva', 'MVA awarded')} · ${p.kv} kV`);
    jelLista.push(o);
  };
  D.csomopontok.forEach((p) => cspJel(p, 'csp'));
  D.egyeb.forEach((p) => cspJel(p, 'korabbi'));
  F2.forEach((p) => cspJel(p, 'f2'));

  /* ---------- nagyítás / mozgatás ---------- */
  const terkep = $('#terkep');
  let k = 1, tx = 0, ty = 0, k0 = 1;
  const meret = () => terkep.getBoundingClientRect();
  function illeszt() {
    const m = meret(), [bx, by, bw, bh] = A.box;
    const alsoHely = innerWidth < 760 ? 120 : 70;
    k0 = k = Math.min(m.width / bw, (m.height - alsoHely) / bh) * .97;
    tx = (m.width - bw * k) / 2 - bx * k;
    ty = (m.height - alsoHely - bh * k) / 2 - by * k + 6;
    rajzol();
  }
  function zoomol(f, cx, cy) {
    const uj = Math.max(k0 * .7, Math.min(k0 * 20, k * f));
    f = uj / k; tx = cx - (cx - tx) * f; ty = cy - (cy - ty) * f; k = uj; rajzol();
  }
  let rajzKert = false;
  function rajzol() {
    if (rajzKert) return; rajzKert = true;
    requestAnimationFrame(() => { rajzKert = false; frissit(); });
  }
  const reteg = {szel: true, parkok: true, tender: true, tender2: true, sugar: false, jaras: false, megye: false, halo: true};
  // klaszterek: kizoomolva az egymást takaró parkok és csomópontok egy jelbe húzódnak, nagyításra szétnyílnak
  const klaszterek = [];
  function csoportJel(i) {
    if (klaszterek[i]) return klaszterek[i];
    const g = el('g', {class: 'klaszter rejtett', tabindex: 0, role: 'button', 'aria-label': L('Csoport: szélparkok és csomópontok, nagyítás', 'Group of wind farms and nodes, zoom in')}, jelek);
    const c = {g, kor: el('circle', {class: 'kk'}, g), belso: el('circle', {class: 'kb'}, g), lapat: el('path', {class: 'kl'}, g), szam: el('text', {class: 'ksz'}, g)};
    c.mwg = el('g', {}, g); c.mwr = el('rect', {class: 'kmwr', rx: 3, height: 10, y: -5}, c.mwg); c.mw = el('text', {class: 'kmw', y: 2.6}, c.mwg);
    c.cg = el('g', {class: 'kcsp'}, g); el('path', {d: hatszog(6.5)}, c.cg); c.csz = el('text', {y: 2.6}, c.cg);
    const nyit = () => {
      tt.hidden = true;
      let d = Infinity;
      c.tagok.forEach((a, i) => c.tagok.slice(i + 1).forEach((b) => { d = Math.min(d, Math.hypot(a.x - b.x, a.y - b.y)); }));
      zoomol(Math.max(1.7, Math.min(6, 60 / Math.max(d * k, .1))), c.X, c.Y);
    };
    g.addEventListener('click', (e) => { e.stopPropagation(); nyit(); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') nyit(); });
    tip(g, () => {
      const pk = c.tagok.filter((o) => o.tipus === 'park'), cs = c.tagok.filter((o) => o.tipus === 'csp');
      const sor = (o) => o.tipus === 'park' ? `${esc(o.adat.nev)}${o.eng ? L(' (engedélyezett)', ' (permitted)') : ''}: ${szam(o.adat.mw, 2)} MW` :
        `<span style="color:#f0c27a">${esc(o.adat.nev)}: ${o.adat.mva != null ? szam(o.adat.mva, 0) + ' MVA' : szam(o.adat.mw || 0) + ' MW'}${o.adat.visszavonva ? L(' (visszavonva)', ' (withdrawn)') : ''}${o.reteg === 'tender2' ? L(' · 2. forduló', ' · Round 2') : ''}</span>`;
      return `<b>${pk.length ? pk.length + L(' szélpark', pk.length > 1 ? ' wind farms' : ' wind farm') : ''}${pk.length && cs.length ? ' · ' : ''}${cs.length ? cs.length + L(' csomópont', cs.length > 1 ? ' nodes' : ' node') : ''}</b><br>${c.tagok.map(sor).join('<br>')}<br><span style="color:var(--halk)">${L('Kattints a nagyításhoz', 'Click to zoom in')}</span>`;
    });
    klaszterek[i] = c; return c;
  }
  function frissit() {
    vilag.setAttribute('transform', `translate(${tx},${ty}) scale(${k})`);
    const m = meret();
    const alap = innerWidth < 760 ? 1.15 : 1.45;
    const s = alap * Math.min(2, Math.pow(k / k0, .45));
    const foglalt = [];
    const utkozik = (b) => foglalt.some((a) => b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y);
    // először a jelek maguk (nagy prioritás előre), aztán a feliratok
    const lathato = jelLista.filter((o) => !o.reteg || reteg[o.reteg]);
    jelLista.forEach((o) => { if (o.reteg && !reteg[o.reteg]) o.g.classList.add('rejtett'); });
    lathato.sort((a, b) => b.prio - a.prio);
    // csoportosítás: a képernyőn egymásba érő park- és csomópontjelek egy jelbe olvadnak (összevonás, amíg van átfedés)
    const nagy = Math.max(0, Math.min(1, (k / k0 - 1) / 3.5));
    klaszterek.forEach((c) => c.g.classList.add('rejtett'));
    let gy = [];
    lathato.forEach((o) => {
      o.csoportban = false;
      if (o.tipus !== 'park' && o.tipus !== 'csp') return;
      const X = o.x * k + tx, Y = o.y * k + ty;
      if (X < -60 || Y < -60 || X > m.width + 60 || Y > m.height + 60) return;
      if (o.ikon) { o.f = (o.adat.kis ? .8 : .7) + (o.adat.kis ? .2 : .3) * nagy; o.rE = o.r * o.f; }
      gy.push({t: [o], X, Y, r: (o.rE || o.r) * s, w: o.tipus === 'park' ? o.adat.mw || 1 : 3});
    });
    // kizoomolva az egymásba érő jelek összevonása
    const res = 2 * s, cr = (t) => (9 + 2.4 * Math.sqrt(t.length)) * s;
    // kb. 2x nagyítás fölött már nincs összevonás: ott minden park és csomópont külön látszik
    for (; k / k0 < 1.9;) {
      let leg = null;
      for (let i = 0; i < gy.length; i++) for (let j = i + 1; j < gy.length; j++) {
        const a = gy[i], b = gy[j], d = Math.hypot(a.X - b.X, a.Y - b.Y) - a.r - b.r - res;
        if (d < 0 && (!leg || d < leg.d)) leg = {i, j, d};
      }
      if (!leg) break;
      const a = gy[leg.i], b = gy[leg.j], w = a.w + b.w, t = a.t.concat(b.t);
      gy.splice(leg.j, 1);
      gy[leg.i] = {t, X: (a.X * a.w + b.X * b.w) / w, Y: (a.Y * a.w + b.Y * b.w) / w, w, r: cr(t)};
    }
    let ci = 0;
    gy.filter((q) => q.t.length > 1).forEach((q) => {
      const c = csoportJel(ci++); c.tagok = q.t; c.X = q.X; c.Y = q.Y;
      q.t.forEach((o) => { o.csoportban = true; o.g.classList.add('rejtett'); });
      const pk = q.t.filter((o) => o.tipus === 'park'), ncs = q.t.length - pk.length;
      const r = 9 + 2.4 * Math.sqrt(q.t.length);
      c.kor.setAttribute('r', r); c.belso.setAttribute('r', r - 2.6);
            const hy = -r * .36, L = r * .3; c.lapat.setAttribute('d', pk.length ? `M0 ${hy}v${-L}M0 ${hy}l${-L * .87} ${L * .5}M0 ${hy}l${L * .87} ${L * .5}` : '');
      c.szam.textContent = q.t.length; c.szam.setAttribute('y', pk.length ? r * .5 + 1.5 : 3.6);
      const mw = pk.reduce((a, o) => a + o.adat.mw, 0);
      c.mwg.style.display = pk.length ? '' : 'none';
      if (pk.length) {
        const t = szam(mw, 0) + ' MW', w = t.length * 4.3 + 7;
        c.mw.textContent = t; c.mwr.setAttribute('width', w); c.mwr.setAttribute('x', -w / 2);
        c.mwg.setAttribute('transform', `translate(0,${(r + 7).toFixed(1)})`);
      }
      c.cg.style.display = ncs ? '' : 'none';
      if (ncs) { c.csz.textContent = ncs; c.cg.setAttribute('transform', `translate(${(r * .78).toFixed(1)},${(-r * .78).toFixed(1)})`); }
      c.g.setAttribute('transform', `translate(${q.X.toFixed(1)},${q.Y.toFixed(1)}) scale(${s.toFixed(3)})`);
      c.g.classList.remove('rejtett');
      foglalt.push({x: q.X - r * s, y: q.Y - r * s, w: 2 * r * s, h: (2 * r + 13) * s});
    });
    lathato.forEach((o) => {
      if (o.csoportban) return;
      const X = o.x * k + tx, Y = o.y * k + ty;
      const kint = X < -60 || Y < -60 || X > m.width + 60 || Y > m.height + 60 || !!(o.minK && k < k0 * o.minK);
      o.g.classList.toggle('rejtett', kint);
      if (kint) return;
      o.g.setAttribute('transform', `translate(${X.toFixed(1)},${Y.toFixed(1)}) scale(${s.toFixed(3)})`);
      if (o.ikon) o.ikon.setAttribute('transform', `scale(${o.f.toFixed(3)})`);
      const rE = o.rE || o.r;
      if (rE) foglalt.push({x: X - rE * s, y: Y - rE * s, w: 2 * rE * s, h: 2 * rE * s});
    });
    lathato.forEach((o) => {
      if (o.g.classList.contains('rejtett')) return;
      const X = o.x * k + tx, Y = o.y * k + ty;
      if (o.csoportban) return;
      if (o.zaszlo) {
        // címke a park mellett: előbb jobbra, aztán balra; ha sehol nem fér el, nagyításig rejtve
        const ri = o.rE * s, w = o.zw * s, h = 12 * s;
        let hely = null;
        for (const jobb of [true, false]) {
          const bx = jobb ? X + ri + 2 : X - ri - 2 - w, b = {x: bx, y: Y - h / 2, w, h};
          if (!utkozik(b)) { hely = [jobb, b]; break; }
        }
        o.zaszlo.style.display = hely ? '' : 'none';
        if (hely) {
          foglalt.push(hely[1]);
          o.zaszlo.setAttribute('transform', `translate(${(hely[0] ? o.rE + 2 / s : -o.rE - 2 / s - o.zw).toFixed(1)},0)`);
        }
      } else if (o.felirat) {
        const w = o.fw * s, h = 9 * s, b = {x: X - w / 2, y: Y + (o.r + 4) * s, w, h};
        const ok = !utkozik(b); o.felirat.style.display = ok ? '' : 'none'; if (ok) foglalt.push(b);
      } else if (o.cimke) {
        const b = {x: X, y: Y - 6 * s, w: o.cw * s, h: o.ch * s};
        const ok = !utkozik(b); o.g.classList.toggle('rejtett', !ok); if (ok) foglalt.push(b);
      } else if (o.tipus === 'megyenev') {
        const w = o.mw * s, b = {x: X - w / 2, y: Y - 5 * s, w, h: 9 * s};
        const ok = !utkozik(b); o.g.classList.toggle('rejtett', !ok); if (ok) foglalt.push(b);
        if (ok) o.g.setAttribute('transform', `translate(${X.toFixed(1)},${Y.toFixed(1)}) scale(${s.toFixed(3)})`);
      } else if (o.tipus === 'jaras') {
        const w = 40 * s, b = {x: X - w / 2, y: Y - 13 * s, w, h: 8 * s};
        const ok = !utkozik(b); o.g.classList.toggle('rejtett', !ok); if (ok) foglalt.push(b);
        if (ok) o.g.setAttribute('transform', `translate(${X.toFixed(1)},${Y.toFixed(1)}) scale(${s.toFixed(3)})`);
      }
    });
  }

  // egér / érintés
  const mutatok = new Map(); let huzas = null, csipes = null, mozdult = false;
  terkep.addEventListener('pointerdown', (e) => {
    mutatok.set(e.pointerId, [e.clientX, e.clientY]); mozdult = false;
    if (mutatok.size === 1) huzas = {x: e.clientX, y: e.clientY, tx, ty};
    if (mutatok.size === 2) { const [a, b] = [...mutatok.values()]; csipes = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), k}; }
  });
  terkep.addEventListener('pointermove', (e) => {
    if (!mutatok.has(e.pointerId)) return;
    mutatok.set(e.pointerId, [e.clientX, e.clientY]);
    const m = meret();
    if (mutatok.size === 2 && csipes) {
      const [a, b] = [...mutatok.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomol(csipes.k * d / csipes.d / k, (a[0] + b[0]) / 2 - m.left, (a[1] + b[1]) / 2 - m.top); mozdult = true;
    } else if (huzas) {
      const dx = e.clientX - huzas.x, dy = e.clientY - huzas.y;
      if (!mozdult && Math.abs(dx) + Math.abs(dy) > 3) { mozdult = true; terkep.classList.add('huz'); try { terkep.setPointerCapture(e.pointerId); } catch (_) {} }
      tx = huzas.tx + dx; ty = huzas.ty + dy; rajzol();
    }
  });
  const fel = (e) => {
    mutatok.delete(e.pointerId); terkep.classList.remove('huz');
    if (mutatok.size < 2) csipes = null;
    if (mutatok.size === 1) { const [p] = [...mutatok.values()]; huzas = {x: p[0], y: p[1], tx, ty}; } else huzas = null;
  };
  terkep.addEventListener('pointerup', fel); terkep.addEventListener('pointercancel', fel);
  terkep.addEventListener('wheel', (e) => {
    e.preventDefault(); const m = meret();
    zoomol(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX - m.left, e.clientY - m.top);
  }, {passive: false});
  terkep.addEventListener('dblclick', (e) => { const m = meret(); zoomol(1.8, e.clientX - m.left, e.clientY - m.top); });
  terkep.addEventListener('click', () => { if (!mozdult) { panelZar(); valaszt(null); } });
  const kozep = () => { const m = meret(); return [m.width / 2, m.height / 2]; };
  $('#zBe').onclick = () => zoomol(1.5, ...kozep());
  $('#zKi').onclick = () => zoomol(1 / 1.5, ...kozep());
  $('#zAlap').onclick = illeszt;
  addEventListener('resize', illeszt);

  /* ---------- tooltip ---------- */
  const tt = $('#tooltip');
  function tip(g, html) {
    g.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; tt.innerHTML = html(); tt.hidden = false; });
    g.addEventListener('pointermove', (e) => { tt.style.left = Math.min(e.clientX + 14, innerWidth - 270) + 'px'; tt.style.top = (e.clientY + 14) + 'px'; });
    g.addEventListener('pointerleave', () => { tt.hidden = true; });
  }

  /* ---------- rétegek ---------- */
  const lencseGombok = document.querySelectorAll('#lencsek button');
  function retegAllit(n, ertek) {
    reteg[n] = ertek ?? !reteg[n];
    document.querySelector(`#lencsek [data-l=${n}]`).setAttribute('aria-pressed', reteg[n]);
    if (n === 'sugar' || n === 'tender' || n === 'tender2') {
      sugarG.classList.toggle('rejtett', !reteg.sugar); sugarHexG.classList.toggle('rejtett', !reteg.sugar);
      sugarResz.forEach((q) => { const be = reteg.sugar && reteg[q.reteg]; q.hx.style.display = q.kg.style.display = be ? '' : 'none'; });
    }
    if (n === 'jaras') jarasG.classList.toggle('rejtett', !reteg.jaras);
    if (n === 'szel') szelHexG.classList.toggle('rejtett', !reteg.szel);
    if (n === 'megye') { megyeG.classList.toggle('rejtett', !reteg.megye); megyeFoltG.classList.toggle('rejtett', !reteg.megye); if (!reteg.megye) megyeJelol(null); }
    if (n === 'halo') haloG.classList.toggle('rejtett', !reteg.halo);
    jelmagyarazat(); rajzol();
  }
  lencseGombok.forEach((b) => b.addEventListener('click', () => retegAllit(b.dataset.l)));

  /* ---------- jelmagyarázat ---------- */
  const jm = $('#jelmagyarazat');
  function jelmagyarazat() {
    const zart = jm.classList.contains('zart');
    let h = `<button class="csuk" aria-label="${L('Jelmagyarázat ki/be', 'Toggle legend')}">${zart ? '▸' : '▾'}</button><h3>${L('Jelmagyarázat', 'Legend')}</h3>`;
    if (reteg.szel) h += `<div class="skala">${SAV.map(([a, b, c]) => `<i style="background:${c}"></i>`).join('')}</div>
      <div class="skalaszam"><span>&lt;${ms(5.5)}</span><span>${ms(6.4)}</span><span>${ms(7.1)}</span><span>${ms(7.4)}+ m/s</span></div>
      <div class="sor kicsi">${L('Átlagos szélsebesség 150 m-en, modell (GWA)', 'Mean wind speed at 150 m, model (GWA)')} ${biz('V')}</div>`;
    if (reteg.parkok) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9" fill="#0c1628" stroke="#7fd3ff"/><path d="M0 .5V6.5M0 0V-5.5M0 0L-4.7 2.7M0 0L4.7 2.7" stroke="#e9f7ff" stroke-width="1.3" stroke-linecap="round"/></svg>${L('Működő szélpark, méret ~ MW', 'Operating wind farm, size ~ MW')}</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="5" fill="#121e33" stroke="#7a8fae"/></svg>${L('3 MW alatti, egy-két torony', 'Under 3 MW, one or two turbines')}</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9.5" fill="#0c1628" stroke="#7fd3ff" stroke-width="2"/><text y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#e9f7ff">3</text></svg>${L('Csoport: szám = jelek, kék = park MW, sárga = csomópontok; kattintásra nagyít', 'Group: number = markers, blue = wind farm MW, yellow = nodes; click to zoom')}</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9" fill="#0c1628" stroke="#8ee08e" stroke-dasharray="3 2"/></svg>${L('Jogerős engedély, még nem épült', 'Final permit, not yet built')}</div>`;
    if (reteg.tender) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#101b30" stroke="#e3c27a"/><circle r="6.5" fill="none" stroke="#ffffff30" stroke-width="2.4"/><circle r="6.5" fill="none" stroke="#f0a24a" stroke-width="2.4" stroke-dasharray="25 41" transform="rotate(-90)"/></svg>${L('Csomópont: szám = meghirdetett MVA, ív = kiosztott rész', 'Node: number = MVA offered, arc = share awarded')}</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#101b30" stroke="#e2675a" stroke-dasharray="2 1.5"/><path d="M-4-4L4 4M4-4L-4 4" stroke="#e2675a" stroke-width="1.6"/></svg>${L('Visszavont csomópont', 'Withdrawn node')}</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#101b30" stroke="#b48cf0" stroke-dasharray="2.5 2"/></svg>${L('Korábbi (2024-es) kör', 'Earlier (2024) round')}</div>`;
    if (reteg.tender2) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#0f2228" stroke="#4fe3c1" stroke-width="1.4"/><circle r="6.5" fill="none" stroke="#4fe3c1" stroke-width="1.8" stroke-dasharray="3 2.2"/></svg>${L('2. forduló (2027): szám = meghirdetett MVA, a beadás még nyitott', 'Round 2 (2027): number = MVA offered, bidding still to come')} ${biz(D.fordulo2_biz.adat)}</div>`;
    if (reteg.sugar && reteg.tender) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9" fill="rgba(255,79,216,.3)" stroke="#ff4fd8" stroke-width="2" stroke-dasharray="4 2.5"/></svg>${L('Ennyire lehet a telephely a csomóponttól: 1. forduló 19 km', 'Maximum distance of the site from the node: Round 1, 19 km')} ${biz('V')}</div>`;
    if (reteg.sugar && reteg.tender2) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9" fill="rgba(79,227,193,.22)" stroke="#4fe3c1" stroke-width="2" stroke-dasharray="4 2.5"/></svg>${L('Ennyire lehet a telephely a csomóponttól: 2. forduló, Bicske Dél 19 km, Gönyű 25 km', 'Maximum distance of the site from the node: Round 2, Bicske Dél 19 km, Gönyű 25 km')} ${biz('V')}</div>`;
    if (reteg.jaras) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="M-8 6L-5-7 7-5 8 7z" fill="rgba(180,140,240,.45)" stroke="#d6c2ff"/></svg>${L('Könnyített járás székhelye (nem a járás határa)', 'Seat of a fast-track district (not the district boundary)')}</div>`;
    if (reteg.megye) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="M-9-5L-2-8 4-4 9-6V6L3 8-3 5-9 7z" fill="none" stroke="#fff5d7aa" stroke-dasharray="3 2"/></svg>${L('Megyehatár: kattints a megyére az összesítőért', 'County border: click a county for its summary')}</div>`;
    if (reteg.halo) h += `<div class="sor"><svg width="22" height="12" viewBox="0 0 22 12"><path d="M1 3h20" stroke="#c77dff" stroke-width="3"/><path d="M1 9h20" stroke="#ff5d5d" stroke-width="2.2"/></svg>750 kV · 400 kV</div>
      <div class="sor"><svg width="22" height="12" viewBox="0 0 22 12"><path d="M1 3h20" stroke="#ffa94d" stroke-width="1.7"/><path d="M1 9h20" stroke="#8ec5ff" stroke-width="1.1"/></svg>220 kV · 120–132 kV</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><rect x="-4" y="-4" width="8" height="8" rx=".7" fill="#0c1628" stroke="#ff5d5d" stroke-width="1.3"/></svg>${L('Alállomás (a 132 kV-osak nagyítva)', 'Substation (132 kV ones when zoomed in)')} ${biz('V')}</div>`;
    h += `<div class="meta">${L(`Állapot: ${D.allapot} A működő parkok az OSM-turbinák súlypontján, az 1. forduló csomópontjai és az engedélyek a település közepén, a 2. forduló csomópontjai a kiírás koordinátáin ülnek. Kizoomolva a közeli jelek csoportba húzódnak, nagyításra szétnyílnak. Források: Almanach.`, `As of ${D.allapot}. Operating farms sit at the centroid of their OSM turbines; Round 1 nodes and permitted farms at the settlement centre; Round 2 nodes at the coordinates given in the tender notice. Zoomed out, nearby markers merge into groups and split apart as you zoom in. Sources: Almanac.`)}</div>`;
    jm.innerHTML = h;
    jm.querySelector('.csuk').onclick = () => { jm.classList.toggle('zart'); jelmagyarazat(); };
  }

  /* ---------- részletpanel ---------- */
  const pn = $('#panel'), pt = $('#panelTartalom');
  function panel(html) { pt.innerHTML = html; pn.hidden = false; }
  function panelZar() { pn.hidden = true; }
  $('#panelBezar').onclick = () => { panelZar(); valaszt(null); };
  function valaszt(o) {
    if (kijelolt) kijelolt.g.classList.remove('kijelolt');
    kijelolt = o; if (o) o.g.classList.add('kijelolt');
  }
  const szelSor = (x, y) => { const v = helyiSzel(x, y); return v ? `<dt>${L('Szél 150 m-en', 'Wind at 150 m')}</dt><dd>≈${ms(v)} m/s <span class="biz V">${L('modell', 'model')}</span></dd>` : ''; };
  function parkPanel(p) {
    const t = p.xy ? [p.xy[0], p.xy[1], +(p.xy[0] / (A.cos * A.k) + A.lon0).toFixed(3), +(A.lat0 - p.xy[1] / A.k).toFixed(3)] : tele(p.t);
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">${L(`Működő szélerőmű · ${esc(p.megye)} megye`, `Operating wind farm · ${esc(p.megye)} County`)} ${biz(p.biz)}</div>
      <dl><dt>${L('Teljesítmény', 'Capacity')}</dt><dd>${szam(p.mw, 2)} MW</dd><dt>${L('Tornyok', 'Turbines')}</dt><dd>${p.db} ${L('db (átlag', '(avg.')} ${szam(p.mw / p.db, 2)} ${L('MW/db)', 'MW each)')}</dd><dt>${L('Üzembe helyezés', 'Commissioned')}</dt><dd>${p.ev}</dd>
      ${szelSor(t[0], t[1])}</dl>
      <p class="megj">${L('Részesedés az MSZÉT-féle', 'Share of the MSZÉT national total of')} ${szam(329.3)} ${L('MW-os összesből', 'MW')}: <b>${szam(p.mw / 329.3 * 100)}%</b>.</p>${p.m ? `<p class="megj">${esc(p.m)}</p>` : ''}
      <p class="megj kicsi" style="color:var(--halk)">${L(`Hely: ${t[3]}° É, ${t[2]}° K (az OSM-ben a település határán belül jelölt turbinák súlypontja). A szélsebesség hosszú távú modellezett átlag, nem mérés.`, `Location: ${t[3]}° N, ${t[2]}° E (centroid of the turbines mapped in OSM within the municipality). Wind speed is a long-term modelled mean, not a measurement.`)}</p>` + forrasHTML([...p.f, 'gwa']));
  }
  function engPanel(p, o) {
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">${L('Jogerős építési engedély, még nem épült', 'Final building permit, not yet built')} ${biz(p.biz)}</div>
      <dl><dt>${L('Teljesítmény', 'Capacity')}</dt><dd>${szam(p.mw, 2)} MW</dd><dt>${L('Gépek', 'Turbines')}</dt><dd>${p.db}${L(' db', '')}</dd><dt>${L('Állapot', 'Status')}</dt><dd>${esc(p.ev)}</dd>${szelSor(o.x, o.y)}</dl>
      <p class="megj">${esc(p.m)}</p>` + forrasHTML([...p.f, 'gwa']));
  }
  function cspPanel(p) {
    const ar = p.mva ? p.kioszt / p.mva : 0;
    const R = D.csomopont_biz;
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">${L('1. forduló csatlakozási pont', 'Round 1 connection node')} · ${p.kv} kV ${biz(R.mva)}</div>
      <dl><dt>${L('Meghirdetve', 'Offered')}</dt><dd>${szam(p.mva)} MVA</dd><dt>${L('Kiosztva', 'Awarded')}</dt><dd>${p.visszavonva ? L('– (visszavonva)', '– (withdrawn)') : szam(p.kioszt) + ' MVA'}</dd>
      <dt>${L('Szabadon maradt', 'Left unallocated')}</dt><dd>${p.visszavonva ? szam(p.mva) : szam(p.mva - p.kioszt)} MVA</dd>
      ${(() => { const [x, y] = cspPont(p); const h = helyiSzel(x, y), k = korSzel(x, y, R19); return (h ? `<dt>${L('Szél a csomópontnál', 'Wind at the node')}</dt><dd>≈${ms(h)} m/s</dd>` : '') + (k ? `<dt>${L('19 km-es körben', 'Within 19 km')}</dt><dd>${L('átlag', 'mean')} ≈${ms(k.atl)}, ${L('legjobb', 'best')} ≈${ms(k.max)} m/s</dd>` : ''); })()}</dl>
      <div class="csik"><i style="width:${(ar * 100).toFixed(0)}%"></i></div>
      ${p.ny.length ? `<div class="kicsi" style="color:var(--halk)">${L('Nyertesek', 'Winners')} ${biz(R.nyertes)}</div><ul>${p.ny.map(([n, v]) => `<li>${esc(n)}: <b>${ms(v)} MVA</b></li>`).join('')}</ul>` : ''}
      ${p.m ? `<p class="megj">${esc(p.m)}</p>` : ''}
      <p class="megj kicsi" style="color:var(--halk)">${L(`A pont a(z) ${esc(p.t)} település közepén van, az alállomás pontos helye nincs ellenőrizve.`, `The marker sits at the centre of ${esc(p.t)}; the exact substation location is not verified.`)} ${biz(R.hely)} ${L('A park legfeljebb 19 km-re lehet a csomóponttól.', 'The wind farm may be at most 19 km from the node.')}</p>
      <p class="megj kicsi" style="color:var(--halk)">${L('Szél: Global Wind Atlas, 150 m, hosszú távú átlag, modell.', 'Wind: Global Wind Atlas, 150 m, long-term mean, model.')} ${biz('V')}</p>
      ${forrasHTML([...R.f, 'gwa'])}`);
  }
  const ft = (v) => (v / 1e6).toLocaleString(LOC, {maximumFractionDigits: 1});
  function f2Panel(p) {
    const R = D.fordulo2_biz, [x, y] = cspPont(p), h = helyiSzel(x, y), kk = korSzel(x, y, p.km * KM);
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">${L('2. forduló csatlakozási pont', 'Round 2 connection node')} · ${p.kv} kV ${biz(R.adat)}</div>
      <dl><dt>${L('Meghirdetve', 'Offered')}</dt><dd>${szam(p.mva)} MVA</dd>
      <dt>${L('Azonosító', 'Node ID')}</dt><dd>${esc(p.azon)} · ${esc(p.jaras)}</dd>
      <dt>${L('Beadás', 'Bidding')}</dt><dd>${L('2027. márc. 1. 12:00 – ápr. 15. 12:00', '1 Mar 2027 12:00 – 15 Apr 2027 12:00')}</dd>
      <dt>${L('Eredmény', 'Results')}</dt><dd>${L('legkésőbb 2027. június 9.', 'by 9 June 2027 at the latest')}</dd>
      <dt>${L('Legkorábbi csatlakozás', 'Earliest connection')}</dt><dd>${esc(p.csatl)}</dd>
      <dt>${L('Telephely max. távolsága', 'Max. site distance')}</dt><dd>${p.km} km ${L('légvonalban', 'as the crow flies')}</dd>
      <dt>${L('Tartalék mező', 'Spare bays')}</dt><dd>${p.mezo}${L(' db', '')}</dd>
      <dt>${L('Rugalmas csatlakozás', 'Flexible connection')}</dt><dd>${p.rugalmas ? L('szükséges', 'required') : L('nem szükséges', 'not required')}</dd>
      <dt>${L('Várható közvetlen díj', 'Expected direct fee')}</dt><dd>${L(`${ft(p.kozvetlen)} millió Ft / csatlakozási pont`, `HUF ${ft(p.kozvetlen)} million per connection point`)}</dd>
      <dt>${L('Várható közvetett díj', 'Expected indirect fee')}</dt><dd>${L(`${ft(p.kozvetett)} millió Ft/MVA`, `HUF ${ft(p.kozvetett)} million/MVA`)}</dd>
      ${h ? `<dt>${L('Szél a csomópontnál', 'Wind at the node')}</dt><dd>≈${ms(h)} m/s</dd>` : ''}${kk ? `<dt>${L(`${p.km} km-es körben`, `Within ${p.km} km`)}</dt><dd>${L('átlag', 'mean')} ≈${ms(kk.atl)}, ${L('legjobb', 'best')} ≈${ms(kk.max)} m/s</dd>` : ''}</dl>
      <p class="megj">${L(`Teljes kiosztásnál a közvetett díj kb. ${ft(p.kozvetett * p.mva / 1000)} milliárd Ft a csomóponton (${szam(p.mva)} MVA × fajlagos díj; saját számítás).`, `If fully awarded, the indirect fee at this node would be about HUF ${ft(p.kozvetett * p.mva / 1000)} billion (${szam(p.mva)} MVA × unit fee; own calculation).`)} ${biz('V')}</p>
      <p class="megj kicsi" style="color:var(--halk)">${L(`Hely: ${p.ll[0]}° É, ${p.ll[1]}° K, a Pályázati kiírás 1. melléklete szerint.`, `Location: ${p.ll[0]}° N, ${p.ll[1]}° E, per Annex 1 of the tender notice.`)} ${L('Szél: Global Wind Atlas, 150 m, hosszú távú átlag, modell.', 'Wind: Global Wind Atlas, 150 m, long-term mean, model.')} ${biz('V')}</p>
      ${forrasHTML([...R.f, 'gwa'])}`);
  }
  let megyeKij = null;
  function megyeJelol(i) {
    if (megyeKij != null) megyeFolt[megyeKij].classList.remove('kijelolt');
    megyeKij = i; if (i != null) megyeFolt[i].classList.add('kijelolt');
  }
  function megyePanel(i) {
    const n = A.megyek[i].n;
    const pk = D.parkok.filter((p) => p.megye === n);
    const mw = pk.reduce((s, p) => s + p.mw, 0), db = pk.reduce((s, p) => s + p.db, 0);
    const eng = D.engedelyes.filter((p) => { const t = tele(p.t); return pontBenne(i, t[0], t[1]); });
    const cs = D.csomopontok.filter((p) => { const t = tele(p.t); return pontBenne(i, t[0], t[1]); });
    const cs2 = F2.filter((p) => { const t = llPont(p.ll); return pontBenne(i, t[0], t[1]); });
    const sz = []; A.hex.forEach(([, , m], j) => { if (m === i && SZEL[j]) sz.push(SZEL[j] / 10); });
    const atl = sz.length ? sz.reduce((a, b) => a + b, 0) / sz.length : null;
    const elso = sz.filter((v) => v >= 7).length;
    const al = RT.allomas.filter((a) => pontBenne(i, a[0], a[1]));
    const al220 = al.filter((a) => a[2] >= 220).length;
    panel(`<h2>${esc(n)}</h2><div class="alcimsor">${L('Megyei összesítő', 'County summary')}</div>
      <dl><dt>${L('Működő szélpark', 'Operating wind farms')}</dt><dd>${pk.length ? `${pk.length} ${L('helyszín', 'sites')} · ${szam(mw, 1)} MW · ${db} ${L('torony', 'turbines')}` : L('nincs', 'none')}</dd>
      <dt>${L('Jogerős engedély', 'Final permit')}</dt><dd>${eng.length ? eng.map((p) => `${esc(p.nev)} (${szam(p.mw, 2)} MW)`).join(', ') : L('nincs', 'none')}</dd>
      <dt>${L('1. forduló', 'Round 1')}</dt><dd>${cs.length ? `${cs.length} ${L('csomópont', 'nodes')} · ${szam(cs.reduce((s, p) => s + p.mva, 0))} ${L('MVA meghirdetve', 'MVA offered')} · ${szam(cs.reduce((s, p) => s + (p.visszavonva ? 0 : p.kioszt), 0))} ${L('MVA kiosztva', 'MVA awarded')}` : L('nem volt csomópont', 'no node')}</dd>
      <dt>${L('2. forduló', 'Round 2')}</dt><dd>${cs2.length ? cs2.map((p) => `${esc(p.nev)} (${szam(p.mva)} MVA, ${p.kv} kV)`).join(', ') : L('nincs csomópont', 'no node')}</dd>
      <dt>${L('Szél 150 m-en', 'Wind at 150 m')}</dt><dd>${atl ? `${L('átlag', 'mean')} ≈${ms(atl)} m/s, max ≈${ms(Math.max(...sz))} m/s` : '–'}</dd>
      ${atl ? `<dt>${L('7 m/s feletti terület', 'Area above 7 m/s')}</dt><dd>${szam(elso / sz.length * 100, 0)}% ${L('(hatszögek alapján)', '(by hexagons)')}</dd>` : ''}
      <dt>${L('Alállomás (120 kV+)', 'Substations (120 kV+)')}</dt><dd>${al.length}${L(' db, ebből 220 kV vagy több: ', ', of which 220 kV or more: ')}${al220}</dd></dl>
      ${pk.length ? `<ul>${pk.sort((a, b) => b.mw - a.mw).map((p) => `<li>${esc(p.nev)}: <b>${szam(p.mw, 2)} MW</b>, ${p.db} ${L('torony', 'turbines')} ${biz(p.biz)}</li>`).join('')}</ul>` : ''}
      <p class="megj kicsi" style="color:var(--halk)">${L('A szél modellérték (GWA), a megye hatszögeire átlagolva', 'Wind is a model value (GWA), averaged over the county’s hexagons')} ${biz('V')}. ${L('A csomópontok és engedélyek megyéjét a település közepe alapján számolom. Az alállomások az OSM szerint', 'Nodes and permits are assigned to counties by settlement centre. Substations per OSM')} ${biz('V')}.</p>
      ${forrasHTML(['mszet', 'osmT', 'mekhE', 'mekh2K', 'gwa', 'osmH'])}`);
  }
  function allomasPanel(a, o) {
    const [x, y, kv, nev, op] = a;
    let leg = null; D.csomopontok.concat(F2).forEach((p) => { const [px, py] = cspPont(p); const d = Math.hypot(px - x, py - y) / KM; if (!leg || d < leg.d) leg = {p, d}; });
    panel(`<h2>${esc(nev || L('Névtelen alállomás', 'Unnamed substation'))}</h2><div class="alcimsor">${L('Alállomás', 'Substation')} · ${kv === 120 ? '120–132' : kv} kV ${biz('V')}</div>
      <dl>${op ? `<dt>${L('Üzemeltető', 'Operator')}</dt><dd>${esc(op)}</dd>` : ''}${szelSor(x, y)}
      ${leg ? `<dt>${L('Legközelebbi csomópont', 'Nearest node')}</dt><dd>${esc(leg.p.nev)}, ≈${szam(leg.d, 0)} km</dd>` : ''}</dl>
      <p class="megj kicsi" style="color:var(--halk)">${L('Az OSM közösségi adat: a feszültségszint és a név hiányos vagy elavult lehet. Nem a MAVIR hivatalos térképe.', 'OSM is community data: voltage and name may be incomplete or outdated. This is not the official MAVIR (TSO) map.')}</p>
      ${forrasHTML(['osmH', 'gwa'])}`);
  }
  function egyebPanel(p) {
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">${L('Korábbi csatlakozási kör', 'Earlier connection round')} ${biz(p.biz)}</div>
      <dl><dt>${L('Kapacitás', 'Capacity')}</dt><dd>${szam(p.mva)} MW</dd></dl><p class="megj">${esc(p.m)}</p>${forrasHTML(p.f)}`);
  }

  /* ---------- Almanach ---------- */
  const parkSum = D.parkok.reduce((s, p) => s + p.mw, 0);
  const nyugat = D.parkok.filter((p) => ['Győr-Moson-Sopron', 'Komárom-Esztergom', 'Vas'].includes(p.megye)).reduce((s, p) => s + p.mw, 0);
  const cs = D.csomopontok;
  const cspSzel = cs.map((p) => { const [x, y] = cspPont(p); return {p, h: helyiSzel(x, y), k: korSzel(x, y, R19)}; });
  const parkSzel = (() => { let s = 0, w = 0; D.parkok.forEach((p) => { const t = p.xy || tele(p.t); const v = helyiSzel(t[0], t[1]); if (v) { s += v * p.mw; w += p.mw; } }); return s / w; })();
  const orszSzel = SZEL.filter(Boolean).reduce((a, b) => a + b, 0) / SZEL.filter(Boolean).length / 10;
  // 2. forduló: szél és a körön belüli működő parkok csomópontonként (almanachhoz)
  const f2Adat = F2.map((p) => {
    const [x, y] = cspPont(p), r = p.km * KM;
    const pk = D.parkok.filter((q) => { const t = q.xy || tele(q.t); return Math.hypot(t[0] - x, t[1] - y) <= r; });
    return {p, h: helyiSzel(x, y), k: korSzel(x, y, r), pk: pk.length, mw: pk.reduce((a, q) => a + q.mw, 0)};
  });
  const f2Tabla = (fej) => `<table><thead><tr>${fej.map((f, i) => `<th${i > 1 ? ' class="sz"' : ''}>${f}</th>`).join('')}</tr></thead><tbody>
      ${f2Adat.map(({p, h, k, pk, mw}) => `<tr><td>${esc(p.nev)}</td><td>${p.kv}</td><td class="sz">${szam(p.mva)}</td><td class="sz">${p.km} km</td><td class="sz">${h ? ms(h) : '–'}</td><td class="sz">${k ? ms(k.atl) + ' / ' + ms(k.max) : '–'}</td><td class="sz">${pk} · ${szam(mw, 0)} MW</td></tr>`).join('')}
      <tr><td><b>${L('Összesen', 'Total')}</b></td><td></td><td class="sz"><b>${szam(F2.reduce((a, p) => a + p.mva, 0))}</b></td><td></td><td></td><td></td><td></td></tr></tbody></table>`;
  const r1Maradt = cs.reduce((a, p) => a + (p.mva - p.kioszt), 0);
  const FG = {Hivatalos: 'Official', 'Mért': 'Measured', Modell: 'Model', 'Összesítő': 'Compilation', 'Sajtó': 'Press', 'Térképalap': 'Base map'};
  const OLDALAK_EN = [
    ['Overview', `<h2>Overview</h2>
      <p>${biz('B')} Hungary has about <b>325 MW</b> of operating wind capacity (Energiaklub: 325 MW, Világgazdaság: 323.3 MW), with 172 turbines according to the 2011 MSZÉT (Hungarian Wind Energy Association) compilation, at 31 sites when grouped by municipality. No new wind farm has been built since 2011. In 2025 wind supplied <b>1.7%</b> of domestic electricity generation (Electricity Maps) ${biz('V')}.</p>
      <p>${biz('B')} The concentration is visible on the map: of the ${szam(parkSum)} MW in the site list, ${szam(nyugat)} MW (${szam(nyugat / parkSum * 100, 0)}%) stands in Győr-Moson-Sopron, Komárom-Esztergom and Vas counties.</p>
      <h4>Why did it stall?</h4>
      <ul>
        <li>${biz('B')} A 410 MW tender was launched in 2009 (68 companies, 1,175.75 MW of bids), but it was withdrawn on 15 July 2010, before results were announced (Világgazdaság, Wolf Theiss).</li>
        <li>${biz('B')} From 2016, Government Decree 277/2016 required a 12 km setback from areas zoned for development, which in practice ruled out new wind farms.</li>
        <li>${biz('B')} In December 2023 the setback was cut to 700 m, but tower height was capped at 130 m. In July 2026 (promulgated 30 July) the maximum nacelle height was raised to 199 m (CMS).</li>
      </ul>
      <h4>2026</h4>
      <ul>
        <li>${biz('B')} Target: 4,000 MW, tendered by 2030, with at least one round a year from 2027.</li>
        <li>${biz('B')} Two projects already hold a final building permit: Ács (ALTEO, 19.95 MW) and Bana (4 × 7.2 MW, 215 m tip height).</li>
        <li>${biz('V')} In 25 designated “fast-track” districts, permitting deadlines are shorter. This does not apply to Natura 2000, protected or defence areas.</li>
      </ul>
      <p class="kicsi">With the wind layer switched off, hexagon colours are decorative only (by county), not data.</p>`],
    ['Wind', `<h2>Where does the wind blow?</h2>
      <p>${biz('V')} The base colour is the <b>Global Wind Atlas</b> long-term mean wind speed at 150 m, averaged per hexagon (about 6 km). It is a modelled value, not a measurement: good for order-of-magnitude comparison, not for site selection.</p>
      <p>${biz('V')} The national mean at 150 m is ≈${ms(orszSzel)} m/s. At existing wind farms, capacity-weighted, it is ≈${ms(parkSzel)} m/s.</p>
      <table><thead><tr><th>Node</th><th class="sz">MVA</th><th class="sz">Awarded</th><th class="sz">Wind at node</th><th class="sz">Within 19 km (mean / max)</th></tr></thead><tbody>
      ${cspSzel.map(({p, h, k}) => `<tr><td>${esc(p.nev)}</td><td class="sz">${szam(p.mva)}</td><td class="sz">${p.visszavonva ? '–' : szam(p.kioszt)}</td><td class="sz">${h ? ms(h) : '–'}</td><td class="sz">${k ? ms(k.atl) + ' / ' + ms(k.max) : '–'}</td></tr>`).join('')}
      </tbody></table>
      <div class="kerdes"><p><b>What this shows</b> ${biz('V')}: Ócsa, the largest node and the one left almost empty, is also the least windy of the nine. The other nodes sit in noticeably windier locations. Since power scales with the cube of wind speed, a 0.5–0.7 m/s difference means roughly 25–40% in theoretical output. Whether this was the decisive factor is unknown ${biz('S')}.</p></div>`],
    ['Round 1 (2026)', `<h2>Round 1: 702 MVA, 9 nodes</h2>
      <p>${biz('B')} Launched by MEKH (the Hungarian Energy and Public Utility Regulatory Authority) on 30 August 2026. At the bid opening on 2 November there were 46 bids: 37 bidders requested 1,834 MVA, backed by 2,289 MW of wind capacity. Results were announced on 13 December: 26 valid bids, 10 winners (3 partial), <b>253.9 MVA (36%)</b> awarded.</p>
      <table><thead><tr><th>Node</th><th>kV</th><th class="sz">Offered</th><th class="sz">Awarded</th><th>Winner(s)</th></tr></thead><tbody>
      ${cs.map((p) => `<tr><td>${esc(p.nev)}</td><td>${p.kv}</td><td class="sz">${szam(p.mva)}</td><td class="sz">${p.visszavonva ? 'withdrawn' : szam(p.kioszt)}</td><td>${p.ny.map((n) => esc(n[0])).join(', ') || '–'}</td></tr>`).join('')}
      <tr><td><b>Total</b></td><td></td><td class="sz"><b>${szam(cs.reduce((s, p) => s + p.mva, 0))}</b></td><td class="sz"><b>${szam(cs.reduce((s, p) => s + p.kioszt, 0))}</b></td><td></td></tr></tbody></table>
      <p class="kicsi">Per-node figures, winners, scores and the 26 valid / 20 invalid bids were checked against MEKH’s summary evaluation and its Annex 1. The bid-opening figures (37 bidders, 1,834 MVA, 2,289 MW) come from 444.hu ${biz('B')}.</p>
      <h4>What happened?</h4>
      <ul>
        <li>${biz('B')} The most bids, 15, went to Szombathely OVIT (755 MVA requested against 200). On 11 December the minister removed the node following defence and environmental objections, so all 15 bids became invalid.</li>
        <li>${biz('B')} Ócsa (255 MVA) received a single bid, which won unopposed with 10 points. 206 MVA remained unallocated. Székesfehérvár Nyugat received no bids.</li>
        <li>${biz('B')} The top score was 90 points, reached by four companies named Greenergy, each ranking first at its node. None of MVM’s five bids won.</li>
      </ul>
      <div class="kerdes"><p><b>What the map shows</b> ${biz('V')}: demand was where the wind and the existing wind farms are (Vas, Little Hungarian Plain). Most of the offered capacity, however, was placed in Pest and Fejér counties. Per the Wind page, Ócsa is the least windy node.</p></div>`],
    ['Round 2 (2027)', `<h2>Round 2: 300 MVA, 2 nodes</h2>
      <p>${biz('V')} MEKH published the tender on 19 December 2026, based on the minister’s request received on 18 December. Wind only, at two nodes. All figures below are from MEKH’s tender notice, its announcement and the term sheet; press confirmation is still pending.</p>
      ${f2Tabla(['Node', 'kV', 'MVA', 'Max. distance', 'Wind at node', 'Within radius (mean / max)', 'Operating farms within radius'])}
      <p class="kicsi">Wind: Global Wind Atlas, 150 m, model ${biz('V')}. Operating farms: the site list, by turbine centroid. Node coordinates per Annex 1 of the tender notice.</p>
      <h4>Timeline</h4>
      <ul>
        <li>${biz('V')} Bids: from <b>12:00 on 1 March 2027 to 12:00 on 15 April 2027</b>, electronically via the government portal (SZÜF, magyarorszag.hu).</li>
        <li>${biz('V')} Results by <b>9 June 2027</b> at the latest.</li>
        <li>${biz('V')} Final building permit to be sent to MEKH by 1 January 2030. Earliest connection: 30 September 2030 at both nodes; no connection date after 30 September 2032 may be specified.</li>
      </ul>
      <h4>Key rules</h4>
      <ul>
        <li>${biz('V')} At least <b>14 MVA</b> of feed-in and at least 14 MW of wind per bid, also under partial award. One bid covers one node.</li>
        <li>${biz('V')} At most 200 MVA per corporate group in total, and 100 MVA per group at one node.</li>
        <li>${biz('V')} The site must lie within <b>19 km</b> (Bicske Dél) or <b>25 km</b> (Gönyű) of the node, as the crow flies, and cover at least 1 ha (see the “Site radius” layer).</li>
        <li>${biz('V')} Participation fee HUF 3 million per bid. Bid bond 0.5%, performance bond 2.5% of the benchmark investment (wind: HUF 406 million/MW; battery: HUF 200 million/MWh).</li>
        <li>${biz('V')} Secondary technology can only be energy storage; no tertiary source. Tolerance between requested capacity and what is built: 10%. No free transfer of assets to the grid operator (TMÁ).</li>
        <li>${biz('V')} Bonds issued by an EU-based bank or denominated in EUR are also accepted.</li>
      </ul>
      <h4>Scoring (100 points)</h4>
      <ul>
        <li>${biz('V')} One-off local contribution to municipalities: <b>20</b> (minimum EUR 10,000/MW, full score at EUR 50,000/MW).</li>
        <li>${biz('V')} Annual local contribution: <b>15</b> (minimum EUR 2/MWh, full score at EUR 3/MWh).</li>
        <li>${biz('V')} Storage: <b>15</b>. Share of equipment from EU manufacturers (target: 80%): <b>15</b>. Overbuilding beyond the grid capacity: <b>10</b>. Brownfield site (at least 70%): <b>10</b>.</li>
        <li>${biz('V')} Accepting partial award: <b>5</b>. Higher performance bond: <b>5</b>. Sharing the connection point and line with later winners: <b>5</b>.</li>
      </ul>
      <h4>Energy communities (term sheet)</h4>
      <ul>
        <li>${biz('V')} Entry condition: a <b>25%</b> purchase right on the project company for energy communities designated by government decision. It can be exercised within two years of the connection-right decision becoming final.</li>
        <li>${biz('V')} Price: the audited capital contributions paid in up to that point, pro rata to the stake. This is not a market valuation. The community may object within 10 working days and request an independent audit.</li>
        <li>${biz('V')} Governance: at least one supervisory-board nominee, half-yearly financial and investment reports, notice of material events within 5 working days, and unanimity for capital contributions outside the business plan.</li>
      </ul>
      <div class="kerdes"><p><b>What the map shows</b>: Gönyű (400 kV) is on the Little Hungarian Plain, next to the existing wind farms, where most Round 1 demand also came from ${biz('V')}. Bicske Dél is in Fejér County; in Round 1 the nearby Székesfehérvár Nyugat node drew no bids ${biz('B')}. Whether that predicts weak demand at Bicske is unknown ${biz('S')}.</p>
      <p>${biz('V')} Portfolio had reported about 400 MW; the notice offers 300 MVA. Round 1 left ${szam(r1Maradt)} MVA unallocated (including the withdrawn Szombathely OVIT), so Round 2 does not re-offer all of it.</p>
      <p>${biz('S')} MEKH flags an expected change in the law: the EUR 10,000/MW and EUR 2/MWh contributions may become mandatory, with rules on splitting them between municipalities within 5 km of the turbines.</p></div>`],
    ['Tender rules', `<h2>Key rules of Round 1</h2>
      <ul>
        <li>${biz('B')} At least <b>14 MVA</b> of feed-in per bid (which is why 1.7 MVA at Kisbér and 0.4 MVA at Komárom went unallocated). One power plant per node.</li>
        <li>${biz('V')} The site must be at least 1 ha and at most <b>19 km</b> from the node (see the “19 km” layer).</li>
        <li>${biz('V')} At most 200 MVA per corporate group in total and 100 MVA per node.</li>
        <li>${biz('V')} Participation fee HUF 3 million per bid. Bid bond: 0.5% of the reference value (HUF 406 million/MW), about HUF 2 million/MW. Performance bond at least 2.5%.</li>
        <li>${biz('V')} Scoring out of 100: up to 15 points for energy storage, 10 points for a brownfield site (no one received these).</li>
        <li>${biz('V')} Energy communities: purchase right of up to 25%.</li>
        <li>${biz('V')} Final building permit by 1 January 2030, earliest connection 30 September 2030, commercial operation by 30 September 2032 at the latest.</li>
        <li>${biz('B')} The connection right is not state aid and does not exempt the project from permits.</li>
      </ul>
      <p class="kicsi">The government’s summer announcement still stated a 15 MW / 15 MVA minimum. MEKH’s results confirm the 14 MVA threshold, so the draft changed.</p>`],
    ['Uncertainties', `<h2>What this page does not know</h2>
      <ul>
        <li>${biz('B')} <b>Locations are approximate.</b> Operating wind farms sit at the centroid of the turbines mapped in OSM within the municipality; Round 1 nodes and permitted projects sit at the settlement centre, not at the substation or turbine locations. The two Round 2 nodes sit at the coordinates given in MEKH’s tender notice.</li>
        <li>${biz('V')} <b>Komárom-Esztergom breakdown.</b> The 2011 MSZÉT table is incomplete here (Kocs’s 7 turbines listed without capacity; the rows add up to only 296.9 MW of 329.3). Turbine counts for Ács, Kisigmánd and Nagyigmánd therefore come from OSM, with capacity = turbines × 2 MW. The resulting 328.9 MW total matches the MSZÉT summary, but the split between farms follows municipal borders.</li>
        <li>${biz('V')} <b>Wind speed is a model.</b> Global Wind Atlas long-term mean, averaged per hexagon. Terrain details and individual sites may differ.</li>
        <li>${biz('S')} <b>Turbine types</b>: per the MSZÉT list most machines are 2 MW. Models and rotor sizes are not shown.</li>
        <li>${biz('V')} <b>Grid</b>: OpenStreetMap, community data. Line voltages and substation names may be incomplete; this is not the official MAVIR map.</li>
        <li>${biz('S')} <b>Vadosfa (2024)</b>: a single press source. The fate of the 700 MW connection right is unclear.</li>
      </ul>`],
    ['Sources', (() => {
      const cs2 = {};
      Object.values(D.forrasok).forEach((f) => (cs2[f.g || 'Egyéb'] ||= []).push(f));
      const sor = ['Hivatalos', 'Mért', 'Modell', 'Összesítő', 'Sajtó', 'Térképalap'];
      return `<h2>Sources</h2>
      <p class="kicsi">By source type: <b>Official</b> (regulatory or stock-exchange disclosure), <b>Measured</b>, <b>Model</b>, <b>Compilation</b> (someone else’s processing), <b>Press</b>. A source is cited only where I found the figure in it myself. Most sources are in Hungarian.</p>
      ${sor.filter((g) => cs2[g]).map((g) => `<h4>${FG[g]}</h4><ul>${cs2[g].map((f) => `<li><a href="${f.u}" target="_blank" rel="noopener">${esc(f.n)}</a></li>`).join('')}</ul>`).join('')}
      <p class="kicsi">The look is inspired by strategy-game maps; own implementation, no external libraries. Data as of ${D.allapot}.</p>`;
    })()]
  ];
  const OLDALAK = EN ? OLDALAK_EN : [
    ['Helyzetkép', `<h2>Helyzetkép</h2>
      <p>${biz('B')} Magyarországon kb. <b>325 MW</b> szélerőmű működik (Energiaklub: 325, Világgazdaság: 323,3 MW), az MSZÉT 2011-es összesítése szerint 172 toronnyal (településenként 31 helyszín). 2011 óta nem épült új park. 2025-ben a szél a hazai áramtermelés <b>1,7%</b>-át adta (Electricity Maps) ${biz('V')}.</p>
      <p>${biz('B')} A koncentráció a térképen is látszik: a településenkénti lista ${szam(parkSum)} MW-jából ${szam(nyugat)} MW (${szam(nyugat / parkSum * 100, 0)}%) Győr-Moson-Sopron, Komárom-Esztergom és Vas megyében áll.</p>
      <h4>Miért állt meg?</h4>
      <ul>
        <li>${biz('B')} 2009-ben 410 MW-os pályázatot írtak ki (68 cég, 1175,75 MW igény), de 2010. július 15-én, az eredményhirdetés előtt visszavonták (Világgazdaság, Wolf Theiss).</li>
        <li>${biz('B')} 2016-tól a 277/2016. Korm. rendelet 12 km-es védőtávolságot írt elő a beépítésre szánt területektől, ami gyakorlatilag kizárta az új parkokat.</li>
        <li>${biz('B')} 2023 decemberében a védőtávolság 700 m lett, de a torony magasságát 130 m-ben maximálták. 2026 júliusában (kihirdetés: július 30.) a maximális gondolamagasság 199 m lett (CMS).</li>
      </ul>
      <h4>2026</h4>
      <ul>
        <li>${biz('B')} Cél: 4 000 MW. Kiírás 2030-ig, 2027-től évente legalább egy pályázattal.</li>
        <li>${biz('B')} Két parkra már van jogerős építési engedély: Ács (ALTEO, 19,95 MW) és Bana (4 × 7,2 MW, 215 m összmagasság).</li>
        <li>${biz('V')} 25 „könnyített” járásban rövidebbek az engedélyezési határidők. Natura 2000, védett és honvédelmi területekre ez nem vonatkozik.</li>
      </ul>
      <p class="kicsi">Ha a szélréteg ki van kapcsolva, a hatszögek színe csak megyénkénti díszítés, nem adat.</p>`],
    ['Szél', `<h2>Hol fúj?</h2>
      <p>${biz('V')} A térkép alapszíne a <b>Global Wind Atlas</b> 150 méteres hosszú távú átlagos szélsebessége, hatszögenként (kb. 6 km) átlagolva. Ez modellezett érték, nem mérés: nagyságrendi összevetésre jó, telephelyválasztásra nem.</p>
      <p>${biz('V')} Az ország átlaga 150 m-en ≈${ms(orszSzel)} m/s. A meglévő parkoknál, kapacitással súlyozva ≈${ms(parkSzel)} m/s.</p>
      <table><thead><tr><th>Csomópont</th><th class="sz">MVA</th><th class="sz">Kiosztva</th><th class="sz">Szél a pontnál</th><th class="sz">19 km-en belül (átl. / max)</th></tr></thead><tbody>
      ${cspSzel.map(({p, h, k}) => `<tr><td>${esc(p.nev)}</td><td class="sz">${szam(p.mva)}</td><td class="sz">${p.visszavonva ? '–' : szam(p.kioszt)}</td><td class="sz">${h ? ms(h) : '–'}</td><td class="sz">${k ? ms(k.atl) + ' / ' + ms(k.max) : '–'}</td></tr>`).join('')}
      </tbody></table>
      <div class="kerdes"><p><b>Amit ez mutat</b> ${biz('V')}: Ócsa, a legnagyobb, szinte üresen maradt csomópont a leggyengébb szelű is a kilenc közül. A többi pont ehhez képest érezhetően szelesebb helyen van. Mivel a teljesítmény a szélsebesség köbével nő, 0,5–0,7 m/s különbség nagyjából 25–40% eltérést jelent az elméleti termelésben. Hogy ez volt-e a döntő ok, nem tudjuk ${biz('S')}.</p></div>`],
    ['1. forduló (2026)', `<h2>1. forduló: 702 MVA, 9 csomópont</h2>
      <p>${biz('B')} A MEKH 2026. augusztus 30-án írta ki. A november 2-i bontáson 46 pályázat volt: 37 pályázó 1834 MVA-t kért, mögötte 2289 MW szélerőművel. December 13-án hirdettek eredményt: 26 érvényes, 10 nyertes (3 részben), <b>253,9 MVA (36%)</b>.</p>
      <table><thead><tr><th>Csomópont</th><th>kV</th><th class="sz">Meghirdetve</th><th class="sz">Kiosztva</th><th>Nyertes(ek)</th></tr></thead><tbody>
      ${cs.map((p) => `<tr><td>${esc(p.nev)}</td><td>${p.kv}</td><td class="sz">${szam(p.mva)}</td><td class="sz">${p.visszavonva ? 'visszavonva' : szam(p.kioszt)}</td><td>${p.ny.map((n) => esc(n[0])).join(', ') || '–'}</td></tr>`).join('')}
      <tr><td><b>Összesen</b></td><td></td><td class="sz"><b>${szam(cs.reduce((s, p) => s + p.mva, 0))}</b></td><td class="sz"><b>${szam(cs.reduce((s, p) => s + p.kioszt, 0))}</b></td><td></td></tr></tbody></table>
      <p class="kicsi">A csomópontonkénti számokat, a nyerteseket, a pontokat és a 26 érvényes / 20 érvénytelen pályázatot a MEKH összefoglaló értékelése és 1. melléklete alapján ellenőriztem. A bontási számok (37 pályázó, 1834 MVA, 2289 MW) a 444 cikkéből valók ${biz('B')}.</p>
      <h4>Mi történt?</h4>
      <ul>
        <li>${biz('B')} A legtöbb pályázat, 15, Szombathely OVIT-ra jött (755 MVA igény a 200-ra). December 11-én a miniszter honvédelmi és környezetvédelmi jelzésre kivette a csomópontot, így mind a 15 érvénytelen lett.</li>
        <li>${biz('B')} Ócsára (255 MVA) egyetlen pályázat jött, ez verseny nélkül, 10 ponttal nyert. 206 MVA kiosztatlan maradt. Székesfehérvár Nyugatra nem jött ajánlat.</li>
        <li>${biz('B')} A legtöbb pont 90 volt. Négy Greenergy nevű cég érte el, mind a négy első lett a maga csomópontján. Az MVM öt pályázatából egy sem nyert.</li>
      </ul>
      <div class="kerdes"><p><b>Amit a térkép mutat</b> ${biz('V')}: a kereslet ott volt, ahol a szél és a meglévő parkok (Vas, Kisalföld). A kiírt kapacitás nagy része viszont Pest és Fejér megyébe került. A Szél oldal számai szerint Ócsa a leggyengébb szelű csomópont.</p></div>`],
    ['2. forduló (2027)', `<h2>2. forduló: 300 MVA, 2 csomópont</h2>
      <p>${biz('V')} A MEKH 2026. december 19-én hirdette meg, a december 18-án érkezett miniszteri felkérőlevél alapján. Csak szélerőmű, két csomóponton. Az alábbiak a MEKH kiírásából, hirdetményéből és a term sheetből valók; sajtómegerősítés még nincs.</p>
      ${f2Tabla(['Csomópont', 'kV', 'MVA', 'Max. táv', 'Szél a pontnál', 'Körön belül (átl. / max)', 'Működő park a körben'])}
      <p class="kicsi">Szél: Global Wind Atlas, 150 m, modell ${biz('V')}. Működő parkok: a parklista, turbinasúlypont szerint. A csomópontok koordinátái a kiírás 1. mellékletéből.</p>
      <h4>Menetrend</h4>
      <ul>
        <li>${biz('V')} Beadás: <b>2027. március 1. 12:00 – április 15. 12:00</b>, elektronikusan, a SZÜF-ön (magyarorszag.hu) keresztül.</li>
        <li>${biz('V')} Eredményhirdetés legkésőbb <b>2027. június 9.</b></li>
        <li>${biz('V')} A végleges építési engedélyt 2030. január 1-ig kell a Hivatalnak megküldeni. Legkorábbi csatlakozás mindkét ponton 2030. szeptember 30.; 2032. szeptember 30. utáni csatlakozási időpont nem jelölhető meg.</li>
      </ul>
      <h4>Főbb szabályok</h4>
      <ul>
        <li>${biz('V')} Pályázatonként legalább <b>14 MVA</b> betáplálás és legalább 14 MW szélerőmű, részleges nyertesség esetén is. Egy pályázat egy csomópontra szólhat.</li>
        <li>${biz('V')} Cégcsoportonként legfeljebb 200 MVA összesen, és egy csomópontra legfeljebb 100 MVA.</li>
        <li>${biz('V')} A telephely légvonalban legfeljebb <b>19 km</b>-re (Bicske Dél), illetve <b>25 km</b>-re (Gönyű) lehet a csomóponttól, és legalább 1 ha (lásd a „Távolságkör” réteget).</li>
        <li>${biz('V')} Részvételi díj 3 millió Ft pályázatonként. Ajánlati biztosíték 0,5%, teljesítési biztosíték 2,5% a benchmark beruházási érték alapján (szél: 406 millió Ft/MW, akkumulátor: 200 millió Ft/MWh).</li>
        <li>${biz('V')} Másodlagos technológia csak energiatároló lehet, harmadlagos nem. A kért és a megépült teljesítmény közti tűréshatár 10%. Térítésmentes átadással (TMÁ) nem valósulhat meg.</li>
        <li>${biz('V')} EU-s székhelyű bank által kibocsátott vagy euróban denominált biztosíték is elfogadható.</li>
      </ul>
      <h4>Pontozás (100 pont)</h4>
      <ul>
        <li>${biz('V')} Egyszeri helyi hozzájárulás az önkormányzatoknak: <b>20</b> (minimum 10 000 EUR/MW, maximális pont 50 000 EUR/MW-nál).</li>
        <li>${biz('V')} Éves helyi hozzájárulás: <b>15</b> (minimum 2 EUR/MWh, maximális pont 3 EUR/MWh-nál).</li>
        <li>${biz('V')} Energiatároló: <b>15</b>. EU-ban gyártott berendezések aránya (cél: 80%): <b>15</b>. Túlépítés a hálózati kapacitás fölé: <b>10</b>. Barnamezős telephely (legalább 70%): <b>10</b>.</li>
        <li>${biz('V')} Részleges nyertesség vállalása: <b>5</b>. Magasabb teljesítési biztosíték: <b>5</b>. A csatlakozási pont és vezeték közös használata későbbi nyertesekkel: <b>5</b>.</li>
      </ul>
      <h4>Energiaközösségek (term sheet)</h4>
      <ul>
        <li>${biz('V')} Részvételi feltétel: <b>25%</b>-os vételi jog a projekttársaságban a kormányhatározattal kijelölt megújulóenergia-közösségek javára. A csatlakozási jogot megállapító határozat véglegessé válásától számított két éven belül gyakorolható.</li>
        <li>${biz('V')} Vételár: az addig befizetett, könyvvizsgáló által hitelesített vagyoni hozzájárulás arányos része, tehát nem piaci érték. A közösség 10 munkanapon belül kifogásolhatja, és független könyvvizsgálót kérhet.</li>
        <li>${biz('V')} Működés: legalább egy felügyelőbizottsági tagra javaslat, félévente pénzügyi és beruházási beszámoló, lényeges eseményről 5 munkanapon belül értesítés, az üzleti terven kívüli vagyoni hozzájárulásról egyhangú döntés.</li>
      </ul>
      <div class="kerdes"><p><b>Amit a térkép mutat</b>: Gönyű (400 kV) a Kisalföldön, a meglévő parkok szomszédságában van, ahonnan az 1. forduló keresletének nagy része is jött ${biz('V')}. Bicske Dél Fejér megyében van; az 1. fordulóban a közeli Székesfehérvár Nyugatra nem jött ajánlat ${biz('B')}. Hogy ez gyenge keresletet jelez-e Bicskén, nem tudható ${biz('S')}.</p>
      <p>${biz('V')} A Portfolio kb. 400 MW-ról írt, a kiírás 300 MVA. Az 1. fordulóban ${szam(r1Maradt)} MVA maradt kiosztatlan (a visszavont Szombathely OVIT-tal együtt), ezt tehát a 2. forduló nem írja ki teljes egészében újra.</p>
      <p>${biz('S')} A MEKH várható jogszabályváltozást jelez: a 10 000 EUR/MW és a 2 EUR/MWh hozzájárulás kötelező lehet, és szabályoznák a szélerőművek 5 km-es körzetében lévő települések közti felosztást.</p></div>`],
    ['Pályázati szabályok', `<h2>Az 1. forduló főbb szabályai</h2>
      <ul>
        <li>${biz('B')} Ajánlatonként legalább <b>14 MVA</b> betáplálás (ezért maradt Kisbéren 1,7 és Komáromban 0,4 MVA kiosztatlanul). Egy csomópontra egy erőmű.</li>
        <li>${biz('V')} A telephely legalább 1 ha, és legfeljebb <b>19 km</b>-re lehet a csomóponttól (lásd a „19 km” réteget).</li>
        <li>${biz('V')} Cégcsoportonként legfeljebb 200 MVA összesen és 100 MVA csomópontonként.</li>
        <li>${biz('V')} Részvételi díj 3 millió Ft ajánlatonként. Ajánlati biztosíték: a referenciaérték (406 millió Ft/MW) 0,5%-a, kb. 2 millió Ft/MW. Teljesítési biztosíték legalább 2,5%.</li>
        <li>${biz('V')} Pontozás 100 pontból: energiatárolóért legfeljebb 15 pont, barnamezős telephelyért 10 pont (ezt senki nem kapta meg).</li>
        <li>${biz('V')} Energiaközösségek: legfeljebb 25%-os vételi jog.</li>
        <li>${biz('V')} Jogerős építési engedély 2030. január 1-ig, legkorábbi csatlakozás 2030. szeptember 30., kereskedelmi üzem legkésőbb 2032. szeptember 30.</li>
        <li>${biz('B')} A csatlakozási jog nem állami támogatás, és az engedélyek alól sem mentesít.</li>
      </ul>
      <p class="kicsi">A nyári kormányzati közlemény még 15 MW / 15 MVA minimumot írt. A MEKH eredménye a 14 MVA-s küszöböt igazolja, tehát a tervezet változott.</p>`],
    ['Bizonytalanságok', `<h2>Mit nem tud ez az oldal</h2>
      <ul>
        <li>${biz('B')} <b>A pontok helye közelítő.</b> A működő parkok az OSM-ben az adott település határán belül jelölt turbinák súlypontján ülnek; az 1. forduló csomópontjai és az engedélyes parkok a település közepén, nem az alállomás vagy a turbinák helyén. A 2. forduló két csomópontja a MEKH kiírásában megadott koordinátán ül.</li>
        <li>${biz('V')} <b>Komárom-Esztergom bontása.</b> Az MSZÉT 2011-es táblázata itt hiányos (Kocs 7 tornya teljesítmény nélkül, soronként csak 296,9 MW jön ki a 329,3-ból). Ács, Kisigmánd és Nagyigmánd toronyszáma ezért az OSM-ből jön, a teljesítmény toronyszám × 2 MW. Az így kapott 328,9 MW összeg egyezik az MSZÉT összesítőjével, de a parkok közti határ településhatár szerinti közelítés.</li>
        <li>${biz('V')} <b>A szélsebesség modell.</b> A Global Wind Atlas hosszú távú átlaga, hatszögre átlagolva. Domborzati részletek és egy-egy telek eltérhet tőle.</li>
        <li>${biz('S')} <b>Turbinatípusok</b>: az MSZÉT-lista szerint a gépek többsége 2 MW-os. Típust és rotorméretet nem tüntetek fel.</li>
        <li>${biz('V')} <b>Hálózat</b>: OpenStreetMap, közösségi adat. A vezetékek feszültsége és az alállomások neve hiányos lehet; ez nem a MAVIR hivatalos térképe.</li>
        <li>${biz('S')} <b>Vadosfa (2024)</b>: csak egy sajtóforrás. A 700 MW-os csatlakozási jog sorsa nem tisztázott.</li>
      </ul>`],
    ['Források', (() => {
      const cs2 = {};
      Object.values(D.forrasok).forEach((f) => (cs2[f.g || 'Egyéb'] ||= []).push(f));
      const sor = ['Hivatalos', 'Mért', 'Modell', 'Összesítő', 'Sajtó', 'Térképalap'];
      return `<h2>Források</h2>
      <p class="kicsi">Forrástípus szerint: <b>Hivatalos</b> (hatósági vagy tőzsdei közlés), <b>Mért</b>, <b>Modell</b>, <b>Összesítő</b> (más feldolgozása), <b>Sajtó</b>. Csak olyan forrást jelölök, amelyben az adatot magam is megtaláltam.</p>
      ${sor.filter((g) => cs2[g]).map((g) => `<h4>${g}</h4><ul>${cs2[g].map((f) => `<li><a href="${f.u}" target="_blank" rel="noopener">${esc(f.n)}</a></li>`).join('')}</ul>`).join('')}
      <p class="kicsi">A megjelenés a stratégiai játékok térképeire utal, saját megvalósítás, külső könyvtár nélkül. Az adatok ${D.allapot}-i állapotot tükröznek.</p>`;
    })()]
  ];
  const alnav = $('#alnav'), allap = $('#allap'), alm = $('#almanach'), almH = $('#almanachHatter');
  OLDALAK.forEach(([cim], i) => {
    const b = document.createElement('button'); b.textContent = cim;
    b.onclick = () => oldal(i); alnav.appendChild(b);
  });
  function oldal(i) {
    allap.innerHTML = OLDALAK[i][1]; allap.scrollTop = 0;
    alnav.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', i === j));
  }
  function almanach(nyit, i) {
    if (nyit) { oldal(i ?? 0); alm.hidden = almH.hidden = false; alm.querySelector('.bezar').focus(); }
    else { alm.hidden = almH.hidden = true; }
  }
  $('#almanachGomb').onclick = () => almanach(alm.hidden);
  $('#almanachBezar').onclick = () => almanach(false);
  almH.onclick = () => { almanach(false); $('#sugo').hidden = true; };
  const sugo = $('#sugo');
  $('#sugoGomb').onclick = () => { sugo.hidden = !sugo.hidden; almH.hidden = sugo.hidden; };
  sugo.querySelector('.bezar').onclick = () => { sugo.hidden = almH.hidden = true; };

  /* ---------- billentyűk ---------- */
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const c = kozep();
    if (e.key === 'Escape') { almanach(false); sugo.hidden = true; almH.hidden = true; panelZar(); valaszt(null); }
    else if (e.key === '+' || e.key === '=') zoomol(1.4, ...c);
    else if (e.key === '-') zoomol(1 / 1.4, ...c);
    else if (e.key === '0') illeszt();
    else if (e.key === 'a' || e.key === 'A') almanach(alm.hidden);
    else if (e.key === '?') $('#sugoGomb').click();
    else if ('12345678'.includes(e.key) && e.key.length === 1) retegAllit(['szel', 'parkok', 'tender', 'tender2', 'sugar', 'jaras', 'megye', 'halo'][+e.key - 1]);
    else if (e.key.startsWith('Arrow')) {
      const l = 60; tx += e.key === 'ArrowLeft' ? l : e.key === 'ArrowRight' ? -l : 0; ty += e.key === 'ArrowUp' ? l : e.key === 'ArrowDown' ? -l : 0; rajzol();
    } else return;
    e.preventDefault();
  });

  /* ---------- statikus szövegek angolul + nyelvváltó ---------- */
  const nyGomb = $('#nyelvGomb');
  nyGomb.textContent = EN ? 'HU' : 'EN';
  nyGomb.title = EN ? 'Magyar változat' : 'English version';
  nyGomb.setAttribute('aria-label', nyGomb.title);
  nyGomb.onclick = () => { const u = new URL(location.href); u.searchParams.set('lang', EN ? 'hu' : 'en'); location.href = u.toString(); };
  if (EN) {
    document.title = 'Wind · Hungary wind energy map';
    const at = (sel, attr, v) => { const e = $(sel); if (e) e.setAttribute(attr, v); };
    const tx = (sel, v) => { const e = $(sel); if (e) e.textContent = v; };
    at('meta[name=description]', 'content', 'Hungary’s wind energy on a map: operating wind farms, the nodes and results of the 2026 wind grid-capacity tender, the Round 2 (2027) nodes, wind resource and grid.');
    tx('.cimszo', 'Wind'); at('.cimer', 'title', 'Back to rappdaniel.hu');
    at('#hozamok', 'aria-label', 'National figures');
    at('#sugoGomb', 'title', 'Controls (?)'); at('#sugoGomb', 'aria-label', 'Controls');
    at('#almanachGomb', 'title', 'Almanac: background and sources (A)'); at('#almanachGomb', 'aria-label', 'Almanac');
    at('#svg', 'aria-label', 'Hexagon map of Hungary with wind farms and tender nodes');
    at('#jelmagyarazat', 'aria-label', 'Legend');
    at('#zBe', 'aria-label', 'Zoom in'); at('#zKi', 'aria-label', 'Zoom out');
    at('#zAlap', 'aria-label', 'Whole country'); at('#zAlap', 'title', 'Whole country (0)');
    at('#lencsek', 'aria-label', 'Layers');
    const LN = {szel: 'Wind 150 m', parkok: 'Wind farms', tender: 'Round 1', tender2: 'Round 2', sugar: 'Site radius', jaras: 'Fast-track districts', megye: 'Counties', halo: 'Grid'};
    lencseGombok.forEach((b) => { b.querySelector('span').textContent = LN[b.dataset.l]; });
    at('#panelBezar', 'aria-label', 'Close');
    at('#almanach', 'aria-label', 'Almanac'); at('#almanachBezar', 'aria-label', 'Close almanac');
    alnav.querySelector('.alcim').textContent = 'Almanac';
    at('#sugo', 'aria-label', 'Controls'); at('#sugo .bezar', 'aria-label', 'Close');
    sugo.querySelector('.allap').innerHTML = `<h2>Controls</h2>
    <p><b>Pan:</b> drag or arrow keys · <b>Zoom:</b> scroll wheel, +/−, double-click, pinch · <b>0</b>: whole country</p>
    <p><b>Click</b> a wind farm or node for details with sources. <b>1–8</b>: toggle layers · click a county: county summary · <b>A</b>: Almanac · <b>Esc</b>: close.</p>
    <p>Certainty labels: <span class="biz B">Confident</span> several independent sources agree, <span class="biz V">Probable</span> one reliable source or an approximation, <span class="biz S">Speculative</span> incomplete or conflicting data.</p>`;
  }

  jelmagyarazat();
  if (innerWidth < 760) jm.classList.add('zart'), jelmagyarazat();
  illeszt();
})();
