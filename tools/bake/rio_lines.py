"""Canonical transit alignments for Rio -> data/transit-shapes.json ([{route, color, name, type, path: [[lat, lon], ...]}]).

  Metrô, VLT, SuperVia, the Santa Teresa tram, the Corcovado railway and the Barcas ferries come from OpenStreetMap
  route relations (no open GTFS covers them). BRT corridors come from the SMTR GTFS (route_type 702), so live BRT
  vehicles snap to the same geometry the feed describes.

  usage: rio_lines.py <osm.pbf> <gtfs.zip> <out.json>
"""
import sys, json, csv, io, zipfile, collections, re, osmium, shapely
from shapely.geometry import LineString, MultiLineString
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from geo import *
pbf, gtfs, out = sys.argv[1:4]
PAD = 0.02
KIND = {'subway': 'subway', 'light_rail': 'lightrail', 'tram': 'lightrail', 'train': 'commuter', 'ferry': 'ferry'}
SKIP_ROLE = re.compile(r'platform|stop|station|entrance', re.I)
rels = []
for o in osmium.FileProcessor(pbf, osmium.osm.RELATION):
    t = o.tags
    if t.get('type') != 'route' or t.get('route') not in KIND: continue
    ways = [m.ref for m in o.members if m.type == 'w' and not SKIP_ROLE.search(m.role or '')]
    if ways: rels.append(dict(id=o.id, kind=KIND[t['route']], name=t.get('name', ''), ref=t.get('ref', ''), colour=t.get('colour', ''), network=t.get('network', ''), operator=t.get('operator', ''), ways=ways))
need = {w for r in rels for w in r['ways']}; geo = {}
for o in osmium.FileProcessor(pbf, osmium.osm.WAY | osmium.osm.NODE).with_locations():
    if o.is_way() and o.id in need:
        try: geo[o.id] = [(n.lon, n.lat) for n in o.nodes]
        except osmium.InvalidLocationError: pass
def inb(lon, lat): return W - PAD < lon < E + PAD and S - PAD < lat < N + PAD
def clean(s): return re.sub(r'\s+', ' ', s).strip()
def key(r):
    # one corridor per line: both directions and variants collapse onto the line's ref or name stem
    if r['kind'] == 'ferry': return 'ferry', ' - '.join(sorted(clean(x).lower() for x in re.split(r'\s[-–→>]\s', r['name'])))
    stem = re.split(r':|\s[-–→>]\s|\(|=>', r['name'])[0]
    return r['kind'], clean(r['ref'] or stem).lower()
COL = {'subway': '#E36D1D', 'lightrail': '#1C9AD6', 'commuter': '#8C2E8B', 'ferry': '#2f86a6'}
groups = collections.defaultdict(list)
for r in rels:
    segs = [LineString(geo[w]) for w in r['ways'] if w in geo and len(geo[w]) > 1]
    segs = [g for g in segs if any(inb(*c) for c in g.coords)]
    if not segs: continue
    m = shapely.line_merge(MultiLineString(segs)); parts = [p for p in shapely.get_parts(m) if p.length > 0.0004]
    if parts: r['parts'] = parts; r['len'] = sum(p.length for p in parts); groups[key(r)].append(r)
res = []
for (kind, k), rs in sorted(groups.items()):
    r = max(rs, key=lambda r: r['len'])
    name = clean(r['name'] or r['ref']) or k; route = f"{kind}:{k}"
    for p in r['parts']:
        res.append(dict(route=route, color=r['colour'] if re.match(r'^#[0-9a-fA-F]{6}$', r['colour'] or '') else COL[kind], name=name, type=kind, path=[[round(lat, 6), round(lon, 6)] for lon, lat in p.coords]))
    print(f'{kind:10} {route:40} {len(r["parts"]):3} parts  {r["name"][:50]}')
# BRT corridors from the city GTFS: the longest shape per route and direction
z = zipfile.ZipFile(gtfs); rd = lambda f: csv.DictReader(io.TextIOWrapper(z.open(f), 'utf-8-sig'))
routes = {r['route_id']: r for r in rd('routes.txt') if r['route_type'] == '702'}
want = collections.defaultdict(collections.Counter)
for t in rd('trips.txt'):
    if t['route_id'] in routes and t['shape_id']: want[(t['route_id'], t['direction_id'])][t['shape_id']] += 1
sids = {c.most_common(1)[0][0]: k for k, c in want.items()}; pts = collections.defaultdict(list)
for r in rd('shapes.txt'):
    if r['shape_id'] in sids: pts[r['shape_id']].append((int(r['shape_pt_sequence']), float(r['shape_pt_lat']), float(r['shape_pt_lon'])))
for sid, (rid, d) in sorted(sids.items(), key=lambda kv: kv[1]):
    if d != '0' and any(x['route'] == rid for x in res): continue   # one direction draws the corridor
    p = [[la, lo] for _, la, lo in sorted(pts[sid])]
    if len(p) < 2: continue
    r = routes[rid]; res.append(dict(route=rid, color='#' + (r['route_color'] or '8a959c'), name=f"BRT {r['route_short_name']} {r['route_long_name']}".strip(), type='silverline', path=p))
print('brt routes', len({x['route'] for x in res if x['type'] == 'silverline'}))
json.dump(res, open(out, 'w'), separators=(',', ':')); print('wrote', out, len(res))
