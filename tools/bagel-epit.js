// rappdaniel.hu/bagel építése az Apps Script oldal.html-ből (a Pages workflow futtatja).
// Ugyanaz a felület; adat nincs benne, belépés után az Apps Script doPost-ja adja (jelszó/jegy ellenőrzéssel).
const fs = require('fs'), path = require('path');
const EXEC = 'https://script.google.com/macros/s/AKfycbwJFOYqHalA50ybSaLqVSttfaD_9OuA3DCTsARFNtiudeIqcBuhx8ckSUy_kMiDybHnpw/exec';
const gy = path.join(__dirname, '..');
let h = fs.readFileSync(path.join(gy, 'apps-script/oldal.html'), 'utf8');
const data = JSON.stringify({ mode: 'web', locked: true, api: EXEC }).replace(/</g, '\\u003c');
if (!h.includes('__DATA__')) throw new Error('nincs __DATA__ az oldal.html-ben');
h = h.replace('__DATA__', data)
  .replace('<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">\n' +
    `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='%231E2156'/><text x='32' y='43' font-family='Arial' font-weight='700' font-size='30' fill='white' text-anchor='middle'>B</text></svg>">`);
fs.mkdirSync(path.join(gy, 'site/bagel'), { recursive: true });
fs.writeFileSync(path.join(gy, 'site/bagel/index.html'), h);
console.log('site/bagel/index.html', h.length);
