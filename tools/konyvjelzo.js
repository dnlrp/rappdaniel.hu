// Bagel Messenger könyvjelző – forrás. A site/messenger.html-ben és az apps-script/messenger.html-ben
// ennek a tömörített változata van (tools/epit.sh). A messenger.com nyitott csoportbeszélgetésében
// felfelé görget, és GÖRGETÉS KÖZBEN gyűjti az üzeneteket (a Messenger a régebbieket kiveszi az oldalból,
// ezért a végén már nem lennének ott). A "Kész" gombra vágólapra teszi őket, és megnyitja a Bagel
// beolvasó oldalt. Nem kattint a chatbe, nem ír, nem fut a háttérben.
(() => {
  if (window.__bagelDoboz) { window.__bagelDoboz.remove(); window.__bagelLeall && window.__bagelLeall(); }
  const CEL = '__EXEC__?m=messenger';
  const MAX = 3000;
  const fo = document.querySelector('[role="main"]') || document.body;
  const sorokMost = () => {
    let s = [...fo.querySelectorAll('[role="row"]')].map(r => r.innerText.trim()).filter(Boolean);
    if (s.length < 3) s = fo.innerText.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
    return s;
  };
  // Sorrend megőrzése: minden sor kap egy sorszámot; a felülről érkező újak a már ismertek elé kerülnek.
  const seq = new Map(); let felso = 0;
  const gyujt = () => {
    const s = sorokMost(); let cur = null; const alap = felso + 1;
    for (let i = s.length - 1; i >= 0; i--) {
      const x = s[i];
      if (seq.has(x)) cur = seq.get(x);
      else { cur = cur === null ? alap + i : cur - 1e-6; seq.set(x, cur); if (cur > felso) felso = cur; }
    }
  };
  const gorgeto = () => {
    let best = null;
    for (const el of fo.querySelectorAll('div')) {
      if (el.scrollHeight > el.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(el).overflowY) &&
        (!best || el.clientHeight > best.clientHeight)) best = el;
    }
    return best;
  };

  const d = document.createElement('div');
  window.__bagelDoboz = d;
  d.style.cssText = 'position:fixed;z-index:2147483647;right:16px;bottom:16px;width:300px;padding:14px 16px;border-radius:14px;' +
    'background:#1E2156;color:#fff;font:14px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)';
  d.innerHTML = '<b>⇢ Bagel</b><div data-i style="margin:6px 0 10px"></div>' +
    '<button data-k style="font:inherit;font-weight:700;padding:8px 14px;border:0;border-radius:10px;background:#3B82F6;color:#fff;cursor:pointer">Kész – másolás</button> ' +
    '<button data-g style="font:inherit;padding:8px 10px;border:0;border-radius:10px;background:#2E3383;color:#fff;cursor:pointer">Szünet</button> ' +
    '<button data-m style="font:inherit;padding:8px 10px;border:0;border-radius:10px;background:transparent;color:#cfd2ff;cursor:pointer">Mégse</button>';
  document.body.appendChild(d);
  const info = d.querySelector('[data-i]');

  let auto = true, all = 0, utolso = -1, g = gorgeto();
  const mo = new MutationObserver(() => gyujt());
  mo.observe(fo, { childList: true, subtree: true });
  const frissit = (uzenet) => {
    info.innerHTML = `<b>${seq.size}</b> üzenet összegyűjtve.<br>` + (uzenet ||
      (auto ? 'Görgetek felfelé… Ha elérted az utolsó beolvasást (pl. a múlt heti üzeneteket), nyomd a <b>Kész</b> gombot.'
        : 'Szünet. Görgethetsz kézzel is, a gyűjtés megy tovább.'));
  };
  const t = setInterval(() => {
    gyujt();
    if (seq.size >= MAX) { auto = false; frissit(`Elértem a ${MAX} üzenetes határt. Nyomd a Kész gombot.`); return; }
    if (!auto) { frissit(); return; }
    if (!g || !g.isConnected) g = gorgeto();
    if (!g) { auto = false; frissit('Nem találtam a görgethető részt. Görgess kézzel felfelé, a gyűjtés megy; utána Kész.'); return; }
    if (g.scrollTop <= 2 && seq.size === utolso) all++; else all = 0;
    utolso = seq.size;
    if (all >= 10) { auto = false; frissit('A chat elejéhez értem (vagy nem tölt tovább). Nyomd a Kész gombot.'); return; }
    g.scrollTop = Math.max(0, g.scrollTop - g.clientHeight * 0.7);
    frissit();
  }, 700);
  const leall = () => { clearInterval(t); mo.disconnect(); };
  window.__bagelLeall = leall;
  gyujt(); frissit();

  d.querySelector('[data-g]').onclick = e => { auto = !auto; all = 0; e.target.textContent = auto ? 'Szünet' : 'Folytatás'; frissit(); };
  d.querySelector('[data-m]').onclick = () => { leall(); d.remove(); };
  d.querySelector('[data-k]').onclick = () => {
    gyujt(); leall();
    const sorok = [...seq.entries()].sort((a, b) => a[1] - b[1]).map(e => e[0]);
    if (!sorok.length) { frissit('Nem találtam üzeneteket. Nyisd meg a csoportbeszélgetést.'); return; }
    const csomag = JSON.stringify({ bagel: 'messenger', v: 2, csoport: document.title, ido: new Date().toISOString(), sorok });
    const ta = document.createElement('textarea');
    ta.value = csomag; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    const nyit = () => { info.innerHTML = `<b>${sorok.length}</b> üzenet a vágólapon. A Bagel lapon nyomj Cmd+V-t.`; window.open(CEL, '_blank'); setTimeout(() => d.remove(), 8000); };
    if (ok) nyit();
    else navigator.clipboard.writeText(csomag).then(nyit, () => frissit('Nem sikerült a vágólapra másolni.'));
  };
})();
