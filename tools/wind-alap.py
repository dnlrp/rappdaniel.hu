#!/usr/bin/env python3
"""A /wind térkép alaprétegeinek előállítása (egyszer kell futtatni, az eredmény a repóban van).

Bemenet (letöltve, NEM része a repónak):
  geoHungary/counties.geojson, geoHungary/settlements.geojson  (github.com/wuerdo/geoHungary, OSM-alapú)
  ne/ne_10m_admin_0_countries.geojson, ne/ne_10m_rivers_lake_centerlines.geojson (+ rivers_europe), ne/ne_10m_lakes.geojson (+ lakes_europe)  (Natural Earth, public domain)
Kimenet: site/wind/alap.js  (window.ALAP = {...})

Használat: python3 tools/wind-alap.py <geoHungary mappa> <natural earth mappa> site/wind/alap.js <nevek.json>
  (nevek.json: a site/wind/adat.js-ben használt településnevek listája)
"""
import json, math, sys

GH, NE, KI = sys.argv[1], sys.argv[2], sys.argv[3]
LON0, LAT0 = 19.4, 47.15
COS = math.cos(math.radians(LAT0))
K = 200.0                     # px / szélességi fok
HEX_KM = 3.4                  # hatszög sugara (középpont–csúcs), km
R = HEX_KM / 111.2 * K        # px

def P(lon, lat):
    return ((lon - LON0) * COS * K, -(lat - LAT0) * K)

def dp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy)
    imax, dmax = 0, -1
    for i in range(1, len(pts)-1):
        if L < 1e-9: d = math.hypot(pts[i][0]-a[0], pts[i][1]-a[1])   # zárt gyűrű
        else: d = abs(dy*(pts[i][0]-a[0]) - dx*(pts[i][1]-a[1])) / L
        if d > dmax: imax, dmax = i, d
    if dmax > eps:
        return dp(pts[:imax+1], eps)[:-1] + dp(pts[imax:], eps)
    return [a, b]

def rings(geom):
    if geom['type'] == 'Polygon': return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon': return geom['coordinates']
    return []

def path(ring, eps, close=True):
    pts = dp([P(*c[:2]) for c in ring], eps)
    if len(pts) < 2: return ''
    s = 'M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    return s + ('Z' if close else '')

def inpoly(x, y, poly):  # poly: lista gyűrűkből (px), páros-páratlan szabály
    ins = False
    for ring in poly:
        n = len(ring); j = n - 1
        for i in range(n):
            xi, yi = ring[i]; xj, yj = ring[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                ins = not ins
            j = i
    return ins

def centroid(ring):
    A = cx = cy = 0
    for i in range(len(ring)-1):
        x0, y0 = ring[i]; x1, y1 = ring[i+1]
        c = x0*y1 - x1*y0; A += c; cx += (x0+x1)*c; cy += (y0+y1)*c
    if abs(A) < 1e-12: return ring[0]
    return (cx/(3*A), cy/(3*A))

# --- megyék
cn = json.load(open(f'{GH}/counties.geojson'))
megyek, megye_poly = [], []
for f in cn['features']:
    nev = f['properties']['megye']
    polys = rings(f['geometry'])
    px = [[P(*c[:2]) for c in poly[0]] for poly in polys]
    megye_poly.append((nev, px))
    megyek.append({'n': nev, 'd': ''.join(path(poly[0], 0.35) for poly in polys)})

# --- hatszögrács (csúcsos tetejű)
w = math.sqrt(3) * R; h = 1.5 * R
xs = [p[0] for _, px in megye_poly for r in px for p in r]
ys = [p[1] for _, px in megye_poly for r in px for p in r]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
hexek = []
row = 0; y = y0
while y <= y1 + h:
    off = (w / 2) if row % 2 else 0
    col = 0; x = x0 + off
    while x <= x1 + w:
        for mi, (_, px) in enumerate(megye_poly):
            if inpoly(x, y, px):
                hexek.append([col, row, mi]); break
        col += 1; x += w
    row += 1; y += h

# --- települések (középpont + a járásszékhelyek körvonala)
st = json.load(open(f'{GH}/settlements.geojson'))
kell = set(json.load(open(sys.argv[4]))) if len(sys.argv) > 4 else set()
tele = {}
korv = {}
for f in st['features']:
    n = f['properties']['NAME']
    if n not in kell: continue
    polys = rings(f['geometry'])
    big = max(polys, key=lambda p: len(p[0]))
    cx, cy = centroid(big[0])
    x, y = P(cx, cy)
    tele[n] = [round(x, 1), round(y, 1), round(cx, 4), round(cy, 4)]
    korv[n] = path(big[0], 0.4)

# --- folyók, tavak (Natural Earth), az ország befoglaló téglalapjára vágva
BB = (15.9, 45.6, 23.1, 48.7)
def inbb(c): return BB[0] <= c[0] <= BB[2] and BB[1] <= c[1] <= BB[3]
fo = []
rv = json.load(open(f'{NE}/ne_10m_rivers_lake_centerlines.geojson'))
for f in rv['features']:
    g = f['geometry']
    if not g: continue
    lines = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
    for ln in lines:
        seg = []
        for c in ln + [None]:
            if c is not None and inbb(c): seg.append(c); continue
            if len(seg) > 1: fo.append({'n': f['properties'].get('name') or '', 'd': path(seg, 0.4, False), 'w': f['properties'].get('strokeweig') or 1})
            seg = []
to = []
lk = json.load(open(f'{NE}/ne_10m_lakes.geojson'))
for f in lk['features']:
    for poly in rings(f['geometry']):
        if any(inbb(c) for c in poly[0]):
            to.append({'n': f['properties'].get('name') or '', 'd': path(poly[0], 0.3)})

# --- országhatár (Natural Earth admin-0)
hatar = ''
for f in json.load(open(f'{NE}/ne_10m_admin_0_countries.geojson'))['features']:
    if f['properties'].get('ADM0_A3') == 'HUN':
        hatar = ''.join(path(poly[0], 0.3) for poly in rings(f['geometry']))

ki = {'k': K, 'lon0': LON0, 'lat0': LAT0, 'cos': COS, 'r': round(R, 3), 'x0': round(x0, 2), 'y0': round(y0, 2),
      'box': [round(x0 - 20), round(y0 - 20), round(x1 - x0 + 40), round(y1 - y0 + 40)],
      'hatar': hatar, 'megyek': megyek, 'hex': hexek, 'tele': tele, 'korv': korv, 'folyok': fo, 'tavak': to}
with open(KI, 'w') as o:
    o.write('/* Generálva: tools/wind-alap.py — megyék/települések: OSM (geoHungary), folyók/tavak: Natural Earth */\n')
    o.write('window.ALAP=' + json.dumps(ki, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(hexek), 'hatszög', len(tele), 'település', len(fo), 'folyószakasz', len(to), 'tó')
