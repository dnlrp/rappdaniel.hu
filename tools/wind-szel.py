#!/usr/bin/env python3
"""Szélsebesség-réteg a /wind térképhez: Global Wind Atlas 150 m-es átlagsebesség hatszögenként.

Bemenet: a GWA országos GeoTIFF-je (https://globalwindatlas.info/api/gis/country/HUN/wind-speed/150,
         CC-BY 4.0, DTU / World Bank Group), valamint a site/wind/alap.js (hatszögrács).
Kimenet: site/wind/szel.js  (window.SZEL = [dm/s, ...] az ALAP.hex sorrendjében; 0 = nincs adat)
Használat: python3 tools/wind-szel.py hun150.tif site/wind/alap.js site/wind/szel.js
Kell hozzá: numpy, tifffile, imagecodecs
"""
import json, math, sys
import numpy as np, tifffile

TIF, ALAP, KI = sys.argv[1:4]
src = open(ALAP).read()
A = json.loads(src[src.index('=') + 1:].rstrip().rstrip(';'))
t = tifffile.TiffFile(TIF); p = t.pages[0]
a = p.asarray().astype('float64')
sx, sy = p.tags['ModelPixelScaleTag'].value[:2]
lon0, lat0 = p.tags['ModelTiepointTag'].value[3:5]
a[~np.isfinite(a) | (a <= 0) | (a > 40)] = np.nan

R = A['r']; W = math.sqrt(3) * R; H = 1.5 * R
def inv(x, y):  # px -> lon, lat (az alap.js vetítésének inverze)
    return A['lon0'] + x / (A['cos'] * A['k']), A['lat0'] - y / A['k']

ki = []
for c, r, _ in A['hex']:
    x = A['x0'] + c * W + (W / 2 if r % 2 else 0); y = A['y0'] + r * H
    lon, lat = inv(x, y)
    rlat = R * .95 / A['k']; rlon = rlat / A['cos']
    j0, j1 = int((lon - rlon - lon0) / sx), int((lon + rlon - lon0) / sx) + 1
    i0, i1 = int((lat0 - (lat + rlat)) / sy), int((lat0 - (lat - rlat)) / sy) + 1
    blk = a[max(i0, 0):max(i1, 0), max(j0, 0):max(j1, 0)]
    v = np.nanmean(blk) if blk.size and np.isfinite(blk).any() else 0
    ki.append(int(round(v * 10)) if v else 0)
with open(KI, 'w') as o:
    o.write('/* Generálva: tools/wind-szel.py — Global Wind Atlas 3, 150 m-es hosszú távú átlagos szélsebesség (CC-BY 4.0), hatszögenként átlagolva, dm/s */\n')
    o.write('window.SZEL=' + json.dumps(ki, separators=(',', ':')) + ';\n')
v = [x for x in ki if x]
print(len(ki), 'hatszög,', len(ki) - len(v), 'adat nélkül; min/medián/max:', min(v) / 10, sorted(v)[len(v) // 2] / 10, max(v) / 10)
