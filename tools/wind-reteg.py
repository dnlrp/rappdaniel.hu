#!/usr/bin/env python3
"""Hálózati és védett területi réteg a /wind térképhez.

Bemenet: Overture Maps base téma (OSM-ből) kivonatai Magyarország köré:
  infra.parquet  (type=infrastructure, subtype=power)
  landuse.parquet (type=land_use, subtype=protected)
  counties.geojson (geoHungary) az országhatárhoz.
Kimenet: site/wind/reteg.js (window.RETEG; a védett területeket egyelőre csak kiszámolja, nem írja ki), a térkép vetületében (lásd wind-alap.py).
Használat: python3 -I tools/wind-reteg.py infra.parquet landuse.parquet counties.geojson site/wind/reteg.js
"""
import sys, json, math
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import shape, LineString, MultiLineString, Polygon, MultiPolygon
from shapely.ops import unary_union, linemerge

infra, landuse, megyek, ki = sys.argv[1:5]
K, LON0, LAT0 = 200.0, 19.4, 47.15
COS = math.cos(math.radians(LAT0))
def pr(lon, lat): return ((lon - LON0) * COS * K, -(lat - LAT0) * K)
from shapely.ops import transform
def proj(g): return transform(lambda x, y, z=None: pr(x, y), g)

hu = unary_union([shape(f['geometry']) for f in json.load(open(megyek))['features']])
hu_b = hu.buffer(0.02)

def fesz(v):
    best = 0
    for p in str(v or '').replace(',', ';').split(';'):
        try: best = max(best, int(float(p.strip())))
        except ValueError: pass
    return best
def osztaly(v):
    if v >= 700000: return 750
    if v >= 380000: return 400
    if v >= 200000: return 220
    if v >= 100000: return 120
    return 0

def ut(g, nd=1):
    """Shapely vonal/poligon -> SVG path (abszolút, kerekítve)."""
    f = lambda c: ' '.join(f'{x:.{nd}f},{y:.{nd}f}' for x, y in c)
    out = []
    if isinstance(g, (LineString,)): out.append('M' + f(g.coords).replace(' ', 'L', 1).replace(' ', 'L'))
    elif isinstance(g, MultiLineString):
        for l in g.geoms: out.append('M' + f(l.coords).replace(' ', 'L'))
    elif isinstance(g, Polygon):
        for r in [g.exterior, *g.interiors]: out.append('M' + f(r.coords).replace(' ', 'L') + 'Z')
    elif isinstance(g, MultiPolygon):
        for p in g.geoms: out.append(ut(p, nd))
    elif hasattr(g, 'geoms'):
        for p in g.geoms: out.append(ut(p, nd))
    return ''.join(out)

# --- Hálózat ---
t = pq.read_table(infra, columns=['geometry', 'class', 'source_tags', 'names']).to_pylist()
vonal = {750: [], 400: [], 220: [], 120: []}
allomas = []
for r in t:
    c = r['class']
    if c not in ('power_line', 'cable', 'substation'): continue
    tg = dict(r['source_tags'] or [])
    o = osztaly(fesz(tg.get('voltage')))
    if not o: continue
    g = wkb.loads(r['geometry'])
    if not g.intersects(hu_b): continue
    if c == 'substation':
        p = g.centroid
        if not hu.contains(p): continue
        nev = (r['names'] or {}).get('primary') or tg.get('name') or ''
        x, y = pr(p.x, p.y)
        allomas.append([round(x, 1), round(y, 1), o, nev, tg.get('operator', '')])
    else:
        g = g.intersection(hu_b)
        if not g.is_empty: vonal[o].append(g)
halozat = {}
for o, gs in vonal.items():
    m = linemerge(unary_union(gs)) if gs else None
    if m is None: continue
    m = proj(m).simplify(0.25)
    halozat[o] = ut(m)
allomas.sort(key=lambda a: -a[2])

# --- Védett területek ---
t = pq.read_table(landuse, columns=['geometry', 'class', 'source_tags', 'names']).to_pylist()
np_, egyeb = {}, []
for r in t:
    g = wkb.loads(r['geometry'])
    if g.geom_type not in ('Polygon', 'MultiPolygon') or not g.intersects(hu): continue
    tg = dict(r['source_tags'] or [])
    nev = (r['names'] or {}).get('primary') or tg.get('name') or ''
    cim = (tg.get('protection_title') or '').lower()
    if 'natura' in cim or 'naturpark' in cim: continue
    g = g.intersection(hu).buffer(0)
    if g.is_empty: continue
    if r['class'] == 'national_park' or 'nemzeti park' in nev.lower():
        kulcs = nev.split(',')[0].split('(')[0].strip()
        kulcs = kulcs.replace('NP', 'Nemzeti Park').replace('nemzeti Park', 'Nemzeti Park').replace('–', '-')
        np_.setdefault(kulcs, []).append(g)
    else:
        egyeb.append((nev, cim, g))
nemzeti = []
for kulcs, gs in sorted(np_.items()):
    if 'Nemzeti Park' not in kulcs: continue
    u = proj(unary_union(gs)).simplify(0.3)
    if u.area < 0.2: continue
    nemzeti.append([kulcs, ut(u), round(u.area / (K * K) * (111.32 ** 2) * COS, 0)])
eu = proj(unary_union([g for _, _, g in egyeb])).simplify(0.3)
eu = eu.buffer(0)
egyeb_ut = ut(eu)

json_out = {'halozat': halozat, 'allomas': allomas,
            'forras': 'OpenStreetMap közreműködők (ODbL), az Overture Maps 2026-12-16-i kiadásán át'}
with open(ki, 'w') as f:
    f.write('/* Generált: tools/wind-reteg.py. Forrás: OpenStreetMap (ODbL) az Overture Maps kiadásán át. */\n')
    f.write('window.RETEG=' + json.dumps(json_out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print({o: len(v) for o, v in halozat.items()}, len(allomas), 'védett (nem kerül ki):', [(n[0], n[2]) for n in nemzeti], len(egyeb_ut))
