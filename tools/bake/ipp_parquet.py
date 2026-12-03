"""IPP building parts (GeoJSON pages from fetch_ipp.py) -> one parquet: tipo, altura, base, topo, wkb (EPSG:4326)."""
import sys, glob, gzip, json, numpy as np, shapely, pyarrow as pa, pyarrow.parquet as pq
src, out = sys.argv[1], sys.argv[2]
T, A, B, H, G = [], [], [], [], []
for f in sorted(glob.glob(src + '/*.json.gz')):
    for ft in json.load(gzip.open(f))['features']:
        if not ft.get('geometry'): continue
        p = ft['properties']; T.append(p.get('Tipo') or ''); A.append(p.get('ALTURA')); B.append(p.get('BASE')); H.append(p.get('TOPO')); G.append(ft['geometry'])
g = shapely.from_geojson([json.dumps(x) for x in G])
f = lambda v: pa.array([float(x) if x is not None else None for x in v], pa.float32())
pq.write_table(pa.table({'tipo': pa.array(T).dictionary_encode(), 'altura': f(A), 'base': f(B), 'topo': f(H), 'wkb': pa.array(shapely.to_wkb(g), pa.binary())}), out, compression='zstd')
print(len(T))
