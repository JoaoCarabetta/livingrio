"""Download Rio's official building parts (IPP, 2013 restitution with LiDAR heights) as one parquet in WGS84.

Each record is a prism: BASE = ground altitude, TOPO = roof altitude of that part. Towers come as stacked
'PROJECAO_n' parts that all start at the ground, so their union is the stepped form."""
import sys, os, json, gzip, time, requests, concurrent.futures as cf
OUT = sys.argv[1]; os.makedirs(OUT + '/pages', exist_ok=True)
B = 'https://services5.arcgis.com/mgrvZxGU0bSJbVld/arcgis/rest/services/Quadras_Lotes_Edificacoes/FeatureServer/0/query'
N = requests.get(B, params=dict(where='1=1', outStatistics=json.dumps([{'statisticType': 'max', 'onStatisticField': 'FID', 'outStatisticFieldName': 'm'}]), f='json'), timeout=60).json()['features'][0]['attributes']['m']
STEP = 2000
def page(a):
    p = f'{OUT}/pages/{a}.json.gz'
    if os.path.exists(p): return 0
    for k in range(6):
        try:
            r = requests.get(B, params=dict(where=f'FID>{a} AND FID<={a + STEP}', outFields='Tipo,TOPO,BASE,ALTURA', outSR=4326, geometryPrecision=7, f='geojson'), timeout=180)
            if r.status_code == 200 and r.text.startswith('{'):
                j = r.json()
                if 'features' in j:
                    open(p, 'wb').write(gzip.compress(r.content, 5)); return len(j['features'])
            print(a, r.status_code, r.text[:120], flush=True)
        except Exception as e: print(a, e, flush=True)
        time.sleep(4 * (k + 1))
    raise SystemExit(f'page {a} failed')
t = time.time(); tot = 0
with cf.ThreadPoolExecutor(6) as ex:
    for i, n in enumerate(ex.map(page, range(0, N, STEP))):
        tot += n
        if i % 50 == 0: print(i, '/', N // STEP, tot, round(time.time() - t), flush=True)
print('pages done', tot, round(time.time() - t))
