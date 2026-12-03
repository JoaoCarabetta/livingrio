"""Rio's bare-earth terrain (IPP 2019 LiDAR, 5 m) from its cached elevation service -> one GeoTIFF in Web Mercator.

The service is a LERC tile cache; level 14 (about 8.8 m on the ground at this latitude) is plenty for the 10 m grid."""
import sys, os, math, time, requests, numpy as np, lerc, rasterio, concurrent.futures as cf
from rasterio.transform import Affine
OUT = sys.argv[1]; LV = int(sys.argv[2]) if len(sys.argv) > 2 else 14
S = 'https://tiles.arcgis.com/tiles/OlP4dGNtIcnD3RYf/arcgis/rest/services/Painel_de_Monitoramento_3D_Reviver_Centro__23032022__WEL/ImageServer'
info = requests.get(S, params={'f': 'json'}, timeout=60).json(); ext = info['extent']; ti = info['tileInfo']
O = ti['origin']; res = next(l['resolution'] for l in ti['lods'] if l['level'] == LV); TS = ti['rows'] * res
c0, c1 = int((ext['xmin'] - O['x']) // TS), int((ext['xmax'] - O['x']) // TS); r0, r1 = int((O['y'] - ext['ymax']) // TS), int((O['y'] - ext['ymin']) // TS)
W, H = (c1 - c0 + 1) * 256, (r1 - r0 + 1) * 256
M = np.full((H, W), np.nan, 'f4')
def get(rc):
    r, c = rc
    for k in range(4):
        try:
            q = requests.get(f'{S}/tile/{LV}/{r}/{c}', timeout=60)
            if q.status_code == 404 or len(q.content) < 20: return 0
            if q.status_code != 200: time.sleep(2 * (k + 1)); continue
            out = lerc.decode(q.content); a, m = out[1], out[2]
            a = np.asarray(a, 'f4'); a = a[..., 0] if a.ndim == 3 else a
            if m is not None: a = np.where(np.asarray(m).reshape(a.shape) > 0, a, np.nan)
            a = a[:256, :256]  # elevation caches carry one row and column of overlap
            M[(r - r0) * 256:(r - r0 + 1) * 256, (c - c0) * 256:(c - c0 + 1) * 256] = a; return 1
        except Exception as e: print(r, c, e, flush=True); time.sleep(2)
    return 0
jobs = [(r, c) for r in range(r0, r1 + 1) for c in range(c0, c1 + 1)]
with cf.ThreadPoolExecutor(8) as ex: n = sum(ex.map(get, jobs))
print('tiles', n, '/', len(jobs), 'valid', np.isfinite(M).mean(), np.nanmin(M), np.nanmax(M), flush=True)
T = Affine(res, 0, O['x'] + c0 * TS, 0, -res, O['y'] - r0 * TS)
with rasterio.open(f'{OUT}/ipp_dtm.tif', 'w', driver='GTiff', width=W, height=H, count=1, dtype='float32', crs='EPSG:3857', transform=T, nodata=np.nan, compress='deflate', tiled=True) as d: d.write(M, 1)
