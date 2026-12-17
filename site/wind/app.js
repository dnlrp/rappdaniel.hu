/* /wind – térképlogika. Nincs külső könyvtár: SVG + saját nagyítás/mozgatás. */
(function () {
  'use strict';
  const A = window.ALAP, D = window.ADAT;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s) => document.querySelector(s);
  const el = (tag, at = {}, szulo) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (szulo) szulo.appendChild(e);
    return e;
  };
  const szam = (v, t = 1) => v == null ? '–' : v.toLocaleString('hu-HU', {maximumFractionDigits: t});
  const BIZ = {B: 'Biztos', V: 'Valószínű', S: 'Spekulatív'};
  const biz = (k) => `<span class="biz ${k}">${BIZ[k]}</span>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const forrasHTML = (lista) => '<div class="forras">Forrás:' + lista.map((k) => {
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
    uj: '<path d="M12 4v16M4 12h16"/>'
  };
  const SZIN = {turbina: 'var(--szel)', park: '#a8c7ff', cel: 'var(--zold)', mva: 'var(--arany)', ok: 'var(--narancs)', uj: 'var(--lila)'};
  const hozamok = $('#hozamok');
  D.hozam.forEach((h) => {
    const b = document.createElement('button');
    b.className = 'hozam'; b.style.color = SZIN[h.ik];
    b.title = `${h.c}: ${h.v} [${BIZ[h.biz]}]`;
    b.innerHTML = `<svg viewBox="0 0 24 24">${IK[h.ik]}</svg><span>${h.v}</span>`;
    b.addEventListener('click', () => panel(`<h2>${esc(h.c)}</h2><div class="alcimsor">${biz(h.biz)}</div>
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
  Object.values(csoportok).forEach((g) => el('path', {d: g.d, fill: g.szin, style: `filter:brightness(${[.92, 1, 1.08][g.fok]})`}, hexG));

  const megyeG = el('g', {}, vilag);
  A.megyek.forEach((m) => el('path', {class: 'megyehatar', d: m.d}, megyeG));
  const vizG = el('g', {'clip-path': 'url(#orszagClip)'}, vilag);
  A.folyok.forEach((f) => el('path', {class: 'folyo', d: f.d, 'stroke-width': f.w >= 1 ? 2.4 : 1.2}, vizG));
  A.tavak.forEach((t) => el('path', {class: 'to', d: t.d}, vilag));
  el('path', {class: 'orszaghatar', d: megyeUt, mask: 'url(#kulso)'}, vilag);

  // könnyített járások (világkoordinátában: a székhely körvonala)
  const jarasG = el('g', {class: 'jaras rejtett'}, vilag);
  D.jarasok.forEach((n) => A.korv[n] && el('path', {d: A.korv[n]}, jarasG));

  // 19 km-es sugár: körök + a körön belüli hatszögek kiemelése
  const sugarG = el('g', {class: 'sugar rejtett'}, vilag);
  const sugarHexG = el('g', {class: 'sugarhex rejtett'}, vilag);
  vilag.insertBefore(sugarHexG, megyeG);
  const R19 = 19 * KM;
  const cspPont = (c) => { const t = tele(c.t); return [t[0] + (c.dx || 0) * .5, t[1] + (c.dy || 0) * .5]; };
  let sd = '';
  A.hex.forEach(([c, r]) => {
    const [x, y] = hexKozep(c, r);
    if (D.csomopontok.some((p) => { const [px, py] = cspPont(p); return Math.hypot(px - x, py - y) <= R19; })) sd += hexUt(x, y, R * .96);
  });
  el('path', {d: sd}, sugarHexG);
  D.csomopontok.forEach((p) => { const [x, y] = cspPont(p); el('circle', {cx: x, cy: y, r: R19}, sugarG); });

  /* ---------- jelek (képernyő-koordinátában, hogy olvashatók maradjanak) ---------- */
  const jelLista = [];   // {g, x, y, prio, cimke:{w,h,el}, tipus}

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

  // szélparkok
  let kijelolt = null;
  D.parkok.forEach((p) => {
    const t = tele(p.t); if (!t) return;
    const g = el('g', {class: 'park' + (p.kis ? ' kis' : ''), tabindex: 0, role: 'button', 'aria-label': p.nev, 'data-reteg': 'parkok'}, jelek);
    const r = p.kis ? 4.2 : 5 + Math.sqrt(p.mw) * 0.95;
    el('circle', {class: 'lap', r}, g);
    const q = r * .78 / 8;
    el('path', {class: 'lapat', d: `M0 ${.5 * q}V${8 * q}M0 0V${-6.6 * q}M0 0L${-5.7 * q} ${3.3 * q}M0 0L${5.7 * q} ${3.3 * q}`}, g);
    const o = {g, x: t[0], y: t[1], prio: p.kis ? 2 : 5 + p.mw / 10, tipus: 'park', reteg: 'parkok', r, adat: p};
    if (!p.kis) {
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
    tip(g, () => `<b>${esc(p.nev)}</b><br>` + (p.kis ? 'Kis vagy adathiányos tétel' : `${szam(p.mw)} MW · ${p.db ?? '?'} turbina · ${p.ev}`));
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
    const t = tele(p.t); if (!t) return;
    const korabbi = tipus === 'korabbi';
    const g = el('g', {class: 'csp' + (p.visszavonva ? ' vissza' : '') + (korabbi ? ' korabbi' : ''), tabindex: 0, role: 'button', 'aria-label': p.nev, 'data-reteg': 'tender'}, jelek);
    const r = korabbi ? 7 : 8 + Math.sqrt(p.mva) * .45;
    el('path', {class: 'alap', d: hatszog(r + 2.5)}, g);
    if (!korabbi) donut(g, r - 1, p.visszavonva ? 0 : p.kioszt / p.mva, 'tele');
    if (p.visszavonva) el('path', {class: 'x', d: `M${-r * .45},${-r * .45}L${r * .45},${r * .45}M${r * .45},${-r * .45}L${-r * .45},${r * .45}`}, g);
    else if (!korabbi) { const tx = el('text', {}, g); tx.textContent = szam(p.mva, 0); }
    const f = el('text', {class: 'felirat', y: r + 9}, g); f.textContent = p.nev.toUpperCase();
    const o = {g, x: t[0] + (p.dx || 0), y: t[1] + (p.dy || 0), prio: korabbi ? 4 : 20 + p.mva / 50, tipus: 'csp', reteg: 'tender', r: r + 2.5, adat: p, felirat: f, fw: p.nev.length * 4.4};
    g.addEventListener('click', (e) => { e.stopPropagation(); valaszt(o); korabbi ? egyebPanel(p) : cspPanel(p); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { valaszt(o); korabbi ? egyebPanel(p) : cspPanel(p); } });
    tip(g, () => korabbi ? `<b>${esc(p.nev)}</b><br>${szam(p.mva)} MW csatlakozási jog (2024)` :
      `<b>${esc(p.nev)}</b><br>${p.visszavonva ? 'Visszavonva · ' : ''}${szam(p.kioszt)} / ${szam(p.mva)} MVA kiosztva · ${p.kv} kV`);
    jelLista.push(o);
  };
  D.csomopontok.forEach((p) => cspJel(p, 'csp'));
  D.egyeb.forEach((p) => cspJel(p, 'korabbi'));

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
    const uj = Math.max(k0 * .7, Math.min(k0 * 8, k * f));
    f = uj / k; tx = cx - (cx - tx) * f; ty = cy - (cy - ty) * f; k = uj; rajzol();
  }
  let rajzKert = false;
  function rajzol() {
    if (rajzKert) return; rajzKert = true;
    requestAnimationFrame(() => { rajzKert = false; frissit(); });
  }
  const reteg = {parkok: true, tender: true, sugar: false, jaras: false};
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
    lathato.forEach((o) => {
      const X = o.x * k + tx, Y = o.y * k + ty;
      const kint = X < -60 || Y < -60 || X > m.width + 60 || Y > m.height + 60;
      o.g.classList.toggle('rejtett', kint);
      if (kint) return;
      o.g.setAttribute('transform', `translate(${X.toFixed(1)},${Y.toFixed(1)}) scale(${s.toFixed(3)})`);
      if (o.r) foglalt.push({x: X - o.r * s, y: Y - o.r * s, w: 2 * o.r * s, h: 2 * o.r * s});
    });
    lathato.forEach((o) => {
      if (o.g.classList.contains('rejtett')) return;
      const X = o.x * k + tx, Y = o.y * k + ty;
      if (o.zaszlo) {
        // zászló: jobbra, balra, fölé vagy alá – ahol elfér
        const w = o.zw * s, h = 12 * s, r = o.r * s;
        const helyek = [[r + 3, -h / 2], [-r - 3 - w, -h / 2], [-w / 2, -r - 3 - h], [-w / 2, r + 3]];
        let jo = null;
        for (const [dx, dy] of helyek) { const b = {x: X + dx, y: Y + dy, w, h}; if (!utkozik(b)) { jo = [dx, dy]; foglalt.push(b); break; } }
        o.zaszlo.style.display = jo ? '' : 'none';
        if (jo) o.zaszlo.setAttribute('transform', `translate(${jo[0] / s},${jo[1] / s + 6})`);
      } else if (o.felirat) {
        const w = o.fw * s, h = 9 * s, b = {x: X - w / 2, y: Y + (o.r + 4) * s, w, h};
        const ok = !utkozik(b); o.felirat.style.display = ok ? '' : 'none'; if (ok) foglalt.push(b);
      } else if (o.cimke) {
        const b = {x: X, y: Y - 6 * s, w: o.cw * s, h: o.ch * s};
        const ok = !utkozik(b); o.g.classList.toggle('rejtett', !ok); if (ok) foglalt.push(b);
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
    if (n === 'sugar') { sugarG.classList.toggle('rejtett', !reteg.sugar); sugarHexG.classList.toggle('rejtett', !reteg.sugar); }
    if (n === 'jaras') jarasG.classList.toggle('rejtett', !reteg.jaras);
    jelmagyarazat(); rajzol();
  }
  lencseGombok.forEach((b) => b.addEventListener('click', () => retegAllit(b.dataset.l)));

  /* ---------- jelmagyarázat ---------- */
  const jm = $('#jelmagyarazat');
  function jelmagyarazat() {
    const zart = jm.classList.contains('zart');
    let h = `<button class="csuk" aria-label="Jelmagyarázat ki/be">${zart ? '▸' : '▾'}</button><h3>Jelmagyarázat</h3>`;
    if (reteg.parkok) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9" fill="#0c1628" stroke="#7fd3ff"/><path d="M0 .5V6.5M0 0V-5.5M0 0L-4.7 2.7M0 0L4.7 2.7" stroke="#e9f7ff" stroke-width="1.3" stroke-linecap="round"/></svg>Működő szélpark, méret ~ MW</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="5" fill="#121e33" stroke="#7a8fae"/></svg>Kis vagy adathiányos ${biz('S')}</div>`;
    if (reteg.tender) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#101b30" stroke="#e3c27a"/><circle r="6.5" fill="none" stroke="#ffffff30" stroke-width="2.4"/><circle r="6.5" fill="none" stroke="#f0a24a" stroke-width="2.4" stroke-dasharray="25 41" transform="rotate(-90)"/></svg>Csomópont: szám = meghirdetett MVA, ív = kiosztott rész</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#101b30" stroke="#e2675a" stroke-dasharray="2 1.5"/><path d="M-4-4L4 4M4-4L-4 4" stroke="#e2675a" stroke-width="1.6"/></svg>Visszavont csomópont</div>
      <div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="${hatszog(10)}" fill="#101b30" stroke="#b48cf0" stroke-dasharray="2.5 2"/></svg>Korábbi (2024-es) kör</div>`;
    if (reteg.sugar) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="9" fill="rgba(240,162,74,.2)" stroke="#f0a24a" stroke-dasharray="3 2"/></svg>19 km: ennyire lehet a park a csomóponttól ${biz('V')}</div>`;
    if (reteg.jaras) h += `<div class="sor"><svg width="22" height="22" viewBox="-11 -11 22 22"><path d="M-8 6L-5-7 7-5 8 7z" fill="rgba(180,140,240,.45)" stroke="#d6c2ff"/></svg>Könnyített járás székhelye (nem a járás határa)</div>`;
    h += `<div class="meta">Állapot: ${D.allapot} A pontok a település közepén ülnek, nem a turbinák vagy az alállomás helyén. Források: Almanach.</div>`;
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
  function parkPanel(p) {
    const t = tele(p.t);
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">Működő szélerőmű · ${esc(p.t)} ${biz(p.biz)}</div>` +
      (p.kis ? `<p class="megj">Csak a neve és a települése ismert nyilvános listákból. Teljesítmény, turbinaszám és az, hogy ma is üzemel-e, <b>nincs ellenőrizve</b>.</p>` :
      `<dl><dt>Teljesítmény</dt><dd>${szam(p.mw)} MW</dd><dt>Turbinák</dt><dd>${p.db ?? '?'} db${p.db ? ` (átlag ${szam(p.mw / p.db)} MW/db)` : ''}</dd><dt>Üzembe helyezés</dt><dd>${p.ev}</dd>
        <dt>Típus</dt><dd>nincs ellenőrzött adat</dd></dl>
        <p class="megj">Részesedés a ≈330 MW-os országos állományból: <b>${szam(p.mw / 330 * 100)}%</b>.${p.m ? ' ' + esc(p.m) : ''}</p>`) +
      `<p class="megj kicsi" style="color:var(--halk)">Hely: ${t[3]}° É, ${t[2]}° K (a település közepe).</p>` + forrasHTML(p.f));
  }
  function cspPanel(p) {
    const ar = p.mva ? p.kioszt / p.mva : 0;
    const R = D.csomopont_biz;
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">1. forduló csatlakozási pont · ${p.kv} kV ${biz(R.mva)}</div>
      <dl><dt>Meghirdetve</dt><dd>${szam(p.mva)} MVA</dd><dt>Kiosztva</dt><dd>${p.visszavonva ? '– (visszavonva)' : szam(p.kioszt) + ' MVA'}</dd>
      <dt>Szabadon maradt</dt><dd>${p.visszavonva ? szam(p.mva) : szam(p.mva - p.kioszt)} MVA</dd></dl>
      <div class="csik"><i style="width:${(ar * 100).toFixed(0)}%"></i></div>
      ${p.ny.length ? `<div class="kicsi" style="color:var(--halk)">Nyertesek ${biz(R.nyertes)}</div><ul>${p.ny.map(([n, v]) => `<li>${esc(n)}: <b>${szam(v)} MVA</b></li>`).join('')}</ul>` : ''}
      ${p.m ? `<p class="megj">${esc(p.m)}</p>` : ''}
      <p class="megj kicsi" style="color:var(--halk)">A pont a(z) ${esc(p.t)} település közepén van, az alállomás pontos helye nincs ellenőrizve. ${biz(R.hely)} A park legfeljebb 19 km-re lehet a csomóponttól.</p>
      ${forrasHTML(R.f)}`);
  }
  function egyebPanel(p) {
    panel(`<h2>${esc(p.nev)}</h2><div class="alcimsor">Korábbi csatlakozási kör ${biz(p.biz)}</div>
      <dl><dt>Kapacitás</dt><dd>${szam(p.mva)} MW</dd></dl><p class="megj">${esc(p.m)}</p>${forrasHTML(p.f)}`);
  }

  /* ---------- Almanach ---------- */
  const nagyok = D.parkok.filter((p) => !p.kis);
  const nagySum = nagyok.reduce((s, p) => s + p.mw, 0);
  const kisalfold = nagyok.filter((p) => ['Ács', 'Kisigmánd', 'Bőny', 'Levél', 'Sopronkövesd', 'Mosonmagyaróvár', 'Bábolna', 'Jánossomorja', 'Mosonszolnok', 'Ikervár'].includes(p.t)).reduce((s, p) => s + p.mw, 0);
  const cs = D.csomopontok;
  const OLDALAK = [
    ['Helyzetkép', `<h2>Helyzetkép</h2>
      <p>${biz('B')} Magyarországon <b>≈330 MW</b> szélerőmű működik, és ez a szám 2010–2011 óta lényegében nem nőtt. Összehasonlításul: a napelemes kapacitás ${biz('V')} ≈8,6 GW, a Paks I. ≈2 GW.</p>
      <p>${biz('B')} A térképen jól látszik a koncentráció: a 10 legnagyobb park (${szam(nagySum)} MW) mind a Kisalföldön és Nyugat-Dunántúlon van (Győr-Moson-Sopron, Komárom-Esztergom, Vas).</p>
      <h4>Miért állt meg?</h4>
      <p>${biz('B')} A 2016-os szabályozás 12 km-es védőtávolságot írt elő lakott területtől, ami gyakorlatilag kizárta az új parkokat. 2023 decemberében ezt 700 m-re csökkentették.</p>
      <h4>Mi változott 2026-ban?</h4>
      <ul>
        <li>${biz('B')} Az új kormány célja <b>4 000 MW</b> új szélkapacitás 2030-ig.</li>
        <li>${biz('B')} Uniós (RRF) mérföldkő: 2026. augusztus 31-ig legalább 700 MW-ra pályázatot kellett kiírni. Ez lett az 1. forduló (702 MVA).</li>
        <li>${biz('V')} 2027-től évente külön szélerőművi pályázat várható.</li>
        <li>${biz('V')} Szabálylazítások: 700 m-es távolság, legfeljebb 199 m-es turbinamagasság (a katonai radarokkal való összhang nyitott), 25 „könnyített” járás rövidebb engedélyezési határidőkkel (környezetvédelmi 30, építési 20 nap).</li>
        <li>${biz('V')} Nem könnyített: Natura 2000 és más védett területek, világörökség, kiemelt madár- és denevérélőhelyek, honvédelmi területek és védőövezeteik.</li>
      </ul>
      <p class="kicsi">Részletes forrásokat lásd a Források oldalon. A térképen a hatszögek színe csak megyénkénti díszítés, nem adat.</p>`],
    ['1. forduló (2026)', `<h2>1. forduló: 702 MVA, 9 csomópont</h2>
      <p>${biz('B')} A MEKH 2026 nyarán írta ki, az ajánlatokat október 30-ig lehetett beadni, az eredményt december 13-án hirdették ki. <b>253,9 MVA (36%)</b> talált gazdára.</p>
      <table><thead><tr><th>Csomópont</th><th>kV</th><th class="sz">Meghirdetve</th><th class="sz">Kiosztva</th><th>Nyertes(ek)</th></tr></thead><tbody>
      ${cs.map((p) => `<tr><td>${esc(p.nev)}</td><td>${p.kv}</td><td class="sz">${szam(p.mva)}</td><td class="sz">${p.visszavonva ? 'visszavonva' : szam(p.kioszt)}</td><td>${p.ny.map((n) => esc(n[0])).join(', ') || '–'}</td></tr>`).join('')}
      <tr><td><b>Összesen</b></td><td></td><td class="sz"><b>${szam(cs.reduce((s, p) => s + p.mva, 0))}</b></td><td class="sz"><b>${szam(cs.reduce((s, p) => s + p.kioszt, 0))}</b></td><td></td></tr></tbody></table>
      <p class="kicsi">MVA-értékek: ${biz('B')} (két forrás egyezik, és összegük kiadja a 702 / 253,9 MVA-t). Nyertesek: ${biz('V')} (economx).</p>
      <h4>Mi történt?</h4>
      <ul>
        <li>${biz('B')} 46 pályázat jött, ebből 26 volt érvényes. Országosan több mint 2,5-szeres volt a túljelentkezés, mégis a kapacitás kétharmada kiosztatlan maradt.</li>
        <li>${biz('B')} Az eredményhirdetés előtti napon kivették a <b>Szombathely OVIT</b> csomópontot (200 MVA), honvédelmi és természetvédelmi vizsgálatokra hivatkozva. Erre 15 pályázat érkezett, ezek érvénytelenné váltak.</li>
        <li>${biz('B')} Ócsán (255 MVA) egyetlen pályázó 49 MVA-t vitt el verseny nélkül. Székesfehérvár Nyugatra nem jött ajánlat.</li>
        <li>${biz('V')} A Greenergy-csoport (51%-ban KÉSZ Holding) négy csomóponton, 90/100 ponttal végzett elsőként, összesen 71,6 MVA-val. Az MVM Szélenergia Kft. nem nyert.</li>
      </ul>
      <div class="kerdes"><p><b>Amit a térkép mutat</b> ${biz('S')}: a kereslet ott volt, ahol a szél és a meglévő parkok (Vas, Kisalföld), a kínálat nagy része viszont Pest és Fejér megyében. Ezt a miniszter is „földrajzi eltérésnek” nevezte. Hogy Ócsánál a szélviszonyok, a 220 kV-os csatlakozás költsége vagy az agglomerációs telephelyhiány riasztott-e el, nyilvános adatból nem dönthető el.</p></div>`],
    ['Új kör (dec. 21.)', `<h2>Új kör: december 21.</h2>
      <ul>
        <li>${biz('V')} Kapitány István gazdasági és energetikai miniszter bejelentette, hogy december 21-én új szélerőművi pályázat indul, az 1. forduló tapasztalataival.</li>
        <li>${biz('V')} A Portfolio értesülése szerint kb. <b>400 MW</b>-ról lehet szó, és a feltételeket még az év vége előtt közzéteszik.</li>
        <li>${biz('S')} Helyszínek: <b>még nem ismertek</b>. Kormányzati nyilatkozat szerint a kihasználatlan kapacitást „más helyszíneken” írják ki újra, ezért nem biztos, hogy az 1. forduló csomópontjai visszatérnek.</li>
        <li>${biz('V')} A helyi közösségek továbbra is egyszeri és éves hozzájárulást, illetve legfeljebb 25%-os tulajdonrészt kaphatnak.</li>
        <li>${biz('V')} Háttér: az Európai Bizottság állítólag kifogásolta a szombathelyi csomópont kivételét. A kormány szerint a mérföldkő a meghirdetett (nem a kiosztott) kapacitásra vonatkozik.</li>
      </ul>
      <p class="kerdes">Teendő: ha megjelenik a kiírás, a csomópontjait fel kell venni az <code>adat.js</code> fájlba (új „2. forduló” réteg).</p>`],
    ['Pályázati szabályok', `<h2>Az 1. forduló főbb szabályai</h2>
      <p class="kicsi">Egy forrás összefoglalója alapján, a végleges kiírással nincs összevetve. Ezért az egész oldal ${biz('V')}.</p>
      <ul>
        <li>Ajánlatonként legalább <b>14 MVA</b> betáplálás és 14 MW szélteljesítmény, egy csomópontra egy erőmű.</li>
        <li>A telephely legalább 1 ha, és legfeljebb <b>19 km</b>-re lehet a csomóponttól (lásd a „19 km” réteget).</li>
        <li>Cégcsoportonként legfeljebb 200 MVA összesen és 100 MVA csomópontonként.</li>
        <li>Részvételi díj 3 millió Ft ajánlatonként. Ajánlati biztosíték: a referenciaérték 0,5%-a. A referenciaérték 406 millió Ft/MW, tehát kb. 2 millió Ft/MW. Teljesítési biztosíték legalább 2,5%, a döntéstől számított 15 napon belül.</li>
        <li>Pontozás: 100 pont, energiatárolóért legfeljebb 15 pont (a maximumhoz a tároló a szélteljesítmény több mint 50%-a).</li>
        <li>Energiaközösségek: legfeljebb 25%-os vételi jog.</li>
        <li>Mérföldkövek: jogerős építési engedély 2030. január 1-ig, legkorábbi csatlakozás 2030. szeptember 30., kereskedelmi üzem legkésőbb 2032. szeptember 30.</li>
      </ul>
      <h4>Ellentmondás a forrásokban</h4>
      <p>${biz('S')} A nyári kormányzati közlemény még <b>15 MW / 15 MVA</b> minimumot és „legfeljebb 30%-os” állami vagy önkormányzati vételi jogot említett. A fenti összefoglaló 14 MVA-t és 25%-ot ír. Valószínűleg a tervezet és a végleges kiírás eltéréséről van szó. A Kisbéren maradt 1,7 MVA-s maradék a 14 MVA-s küszöbbel összhangban van.</p>`],
    ['Bizonytalanságok', `<h2>Mit nem tud ez az oldal</h2>
      <ul>
        <li>${biz('B')} <b>A pontok helye közelítő.</b> Minden jel a település közepén ül, nem a turbinák vagy az alállomás valódi helyén. Ugyanazon a településen lévő csomópontokat kézzel toltam szét.</li>
        <li>${biz('S')} <b>A kis tételek.</b> A ≈330 MW-ból a 10 nagy park ${szam(nagySum)} MW. A maradék ≈${szam(330 - nagySum, 0)} MW kb. 25 kisebb helyszínen oszlik meg, ezekről csak névlista van (Wikidata, Wikipedia, The Wind Power). Lehet köztük leszerelt vagy egyturbinás tétel.</li>
        <li>${biz('S')} <b>Turbinatípusok</b>: nincs ellenőrzött, nyilvános és ingyenes forrás, ezért nem tüntetem fel.</li>
        <li>${biz('V')} <b>Termelési részarány</b>: az éves szélenergia-termelés a hazai áramtermelés néhány százaléka. Pontos, friss (MAVIR) számot nem találtam, ezért nem írok ki egyet.</li>
        <li>${biz('S')} <b>Szélviszonyok</b>: nincs szélsebesség-réteg. Ha kell, a Global Wind Atlas 100 m-es adata lenne a következő lépés.</li>
      </ul>`],
    ['Források', `<h2>Források</h2><ul>${Object.values(D.forrasok).map((f) => `<li><a href="${f.u}" target="_blank" rel="noopener">${esc(f.n)}</a></li>`).join('')}</ul>
      <p class="kicsi">A megjelenés a stratégiai játékok térképeire utal, saját megvalósítás, külső könyvtár nélkül. Az adatok ${D.allapot}-i állapotot tükröznek.
      Megyehatárok és település-körvonalak: OpenStreetMap közreműködők (ODbL) a geoHungary gyűjteményen át. Országhatár, folyók, tavak: Natural Earth (közkincs).</p>`]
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
    else if ('1234'.includes(e.key) && e.key.length === 1) retegAllit(['parkok', 'tender', 'sugar', 'jaras'][+e.key - 1]);
    else if (e.key.startsWith('Arrow')) {
      const l = 60; tx += e.key === 'ArrowLeft' ? l : e.key === 'ArrowRight' ? -l : 0; ty += e.key === 'ArrowUp' ? l : e.key === 'ArrowDown' ? -l : 0; rajzol();
    } else return;
    e.preventDefault();
  });

  jelmagyarazat();
  if (innerWidth < 760) jm.classList.add('zart'), jelmagyarazat();
  illeszt();
})();
