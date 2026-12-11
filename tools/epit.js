// Könyvjelző építése: node tools/epit.js  (terser kell: npm i terser)
// Tömöríti a tools/konyvjelzo.js-t, és beírja a site/messenger.html és apps-script/messenger.html .bm linkjébe.
const fs = require('fs'), path = require('path');
const { minify } = require(process.env.TERSER || 'terser');
const EXEC = 'https://script.google.com/macros/s/AKfycbwJFOYqHalA50ybSaLqVSttfaD_9OuA3DCTsARFNtiudeIqcBuhx8ckSUy_kMiDybHnpw/exec';
(async () => {
  const gy = path.join(__dirname, '..');
  const src = fs.readFileSync(path.join(gy, 'tools/konyvjelzo.js'), 'utf8').replace('__EXEC__', EXEC);
  const { code } = await minify(src, { compress: true, mangle: true });
  const href = ('javascript:' + encodeURIComponent(code)).replace(/&/g, '&amp;').replace(/'/g, '%27');
  for (const f of ['site/messenger.html', 'apps-script/messenger.html']) {
    const p = path.join(gy, f), h = fs.readFileSync(p, 'utf8');
    const u = h.replace(/(<a class="bm" href=")[^"]*(")/, (_, a, b) => a + href + b);
    if (u === h) throw new Error('nincs .bm link: ' + f);
    fs.writeFileSync(p, u);
    console.log(f, href.length, 'karakter');
  }
})();
