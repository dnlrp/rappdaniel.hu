// Bagel Messenger könyvjelző – forrás. A site/messenger.html-ben ennek a tömörített változata van.
// A messenger.com (vagy facebook.com/messages) nyitott csoportbeszélgetéséből a betöltött üzeneteket
// a vágólapra teszi, és megnyitja a Bagel beolvasó oldalt. Nem kattint, nem ír, nem fut a háttérben.
(() => {
  const CEL = '__EXEC__?m=messenger';
  const fo = document.querySelector('[role="main"]') || document.body;
  let sorok = [...fo.querySelectorAll('[role="row"]')].map(r => r.innerText.trim()).filter(Boolean);
  if (sorok.length < 3) sorok = fo.innerText.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
  if (!sorok.length) { alert('Bagel: nem találtam üzeneteket. Nyisd meg a csoportbeszélgetést.'); return; }
  const csomag = JSON.stringify({ bagel: 'messenger', v: 1, csoport: document.title, ido: new Date().toISOString(), sorok: sorok.slice(-400) });
  const ta = document.createElement('textarea');
  ta.value = csomag; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  const nyit = () => window.open(CEL, '_blank');
  if (ok) nyit();
  else navigator.clipboard.writeText(csomag).then(nyit, () => alert('Bagel: nem sikerült a vágólapra másolni.'));
})();
