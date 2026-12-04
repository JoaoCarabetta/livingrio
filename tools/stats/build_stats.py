#!/usr/bin/env python3
"""Neighbourhood and census-tract statistics for the map views.

Inputs
  --evidence  CSV result of tools/stats/tracts_2022.sql, run through Evidence: tract boundaries, people,
              homes, household size and age bands (IBGE Census 2022 via Base dos Dados).
  IBGE files  fetched from ftp.ibge.gov.br into --cache. Evidence does not hold these yet: which
              neighbourhood and tract type (favela, barracks...) each tract is, vacant and occasional-use
              homes, and household-head income (released 2026-05-08, after Evidence's copy).
  --meta      meta.json of the baked city: the local frame and the 162 IPP neighbourhoods the app draws.
Outputs (--out, default web/static/stats)
  ids.png       RGB, about 20 m per pixel over the city grid, row 0 = north.
                R*256+G = tract index + 1, B = neighbourhood index + 1 (0 = outside the city).
  tracts.json   one array per field, in tract index order.
  bairros.json  one object per neighbourhood, in meta.hoods order.
  city.json     whole-city figures.
  manifest.json frame of ids.png, sources, dates, counts.
Run: python tools/stats/build_stats.py --evidence .geo/stats/tracts_2022.csv
"""
import argparse, csv, io, json, math, os, sys, urllib.request, zipfile
from datetime import date
import numpy as np
from PIL import Image, ImageDraw
import shapely
from shapely import wkt as shapely_wkt

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'bake'))
from geo import fwd  # noqa: E402

RIO = '3304557'
IBGE = 'https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022'
FILES = {
    'basico_setores': (f'{IBGE}/Agregados_por_Setores_Censitarios/Agregados_por_Setor_csv/Agregados_por_setores_basico_BR_20260520.zip', '2026-05-20'),
    'renda_setores': (f'{IBGE}/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/Agregados_por_setores_renda_responsavel_BR_20260508_csv.zip', '2026-05-08'),
    'renda_bairros': (f'{IBGE}/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/Agregados_por_bairros_renda_responsavel_BR_20260508_csv.zip', '2026-05-08'),
    'renda_municipios': (f'{IBGE}/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/Agregados_por_municipios_renda_responsavel_BR_20260508_csv.zip', '2026-05-08'),
}
# IBGE spells three neighbourhoods differently from the city's own list (meta.hoods comes from IPP)
ALIAS = {'São Cristóvão': 'Imperial de São Cristóvão', 'Freguesia (Ilha do Governador)': 'Freguesia (Ilha)', 'Brás de Pina': 'Braz de Pina'}
# IBGE 2022 tract types (CD_TIPO)
TYPES = {0: 'ordinary', 1: 'favela or urban community', 2: 'barracks or military base', 3: 'lodging or camp', 4: 'few homes',
         5: 'indigenous grouping', 6: 'prison', 7: 'convent, hospital, care home or similar', 8: 'agrarian settlement', 9: 'quilombola grouping'}
AGE_COLS = [f'v010{i}' for i in range(31, 42)]
AGE_EDGES = [0, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 90]  # last band (70+) closed at 90 for the estimate
TEX_W = 4096


def fetch(cache, key):
    url = FILES[key][0]; p = os.path.join(cache, url.rsplit('/', 1)[1])
    if not os.path.exists(p):
        print('fetch', url, file=sys.stderr)
        req = urllib.request.Request(url, headers={'user-agent': 'living-rio-stats/1'})
        with urllib.request.urlopen(req, timeout=600) as r, open(p + '.part', 'wb') as f:
            while b := r.read(1 << 20): f.write(b)
        os.replace(p + '.part', p)
    return p


def rows(zpath, keep):
    """Rows of the CSV inside an IBGE zip (semicolon separated, Latin-1) whose first column passes keep()."""
    with zipfile.ZipFile(zpath) as z:
        name = next(n for n in z.namelist() if n.lower().endswith('.csv'))
        with z.open(name) as raw:
            rd = csv.reader(io.TextIOWrapper(raw, encoding='latin-1', newline=''), delimiter=';')
            head = next(rd)
            for r in rd:
                if r and keep(r[0]): yield dict(zip(head, r))


def num(v):
    """IBGE numbers: '1.55' in tract files, '1,55' in the others; 'X' or '' where suppressed."""
    v = (v or '').strip()
    if not v or v in ('X', '.', '-'): return None
    try: return float(v.replace(',', '.'))
    except ValueError: return None


def median_age(bands):
    tot = sum(bands)
    if tot <= 0: return None
    half, cum = tot / 2, 0.0
    for i, b in enumerate(bands):
        if cum + b >= half and b > 0:
            lo, hi = AGE_EDGES[i], AGE_EDGES[i + 1]
            return round(lo + (half - cum) / b * (hi - lo), 1)
        cum += b
    return None


def main():
    here = os.path.dirname(os.path.abspath(__file__)); repo = os.path.normpath(os.path.join(here, '..', '..'))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--evidence', default=os.path.join(repo, '.geo/stats/tracts_2022.csv'))
    ap.add_argument('--cache', default=os.path.join(repo, '.geo/stats'))
    ap.add_argument('--meta', default=os.path.join(repo, 'web/public/city/meta.json'))
    ap.add_argument('--out', default=os.path.join(repo, 'web/static/stats'))
    ap.add_argument('--retrieved', default=date.today().isoformat(), help='date the Evidence query ran')
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True); os.makedirs(a.out, exist_ok=True)
    meta = json.load(open(a.meta))
    hoods = [h['n'] for h in meta['hoods']]; hood_ix = {n: i for i, n in enumerate(hoods)}

    # Evidence: boundaries, people, homes, ages
    csv.field_size_limit(1 << 30)
    ev = sorted(csv.DictReader(open(a.evidence, newline='')), key=lambda r: r['id_setor_censitario'])
    codes = [r['id_setor_censitario'] for r in ev]; n = len(codes); ix = {c: i for i, c in enumerate(codes)}
    print(f'{n} tracts from Evidence', file=sys.stderr)

    # IBGE: neighbourhood, tract type, vacant and occasional-use homes; household-head income
    basico = {r['CD_SETOR']: r for r in rows(fetch(a.cache, 'basico_setores'), lambda c: c.startswith(RIO))}
    renda = {r['CD_SETOR']: r for r in rows(fetch(a.cache, 'renda_setores'), lambda c: c.startswith(RIO))}
    renda_b = {r['CD_BAIRRO']: r for r in rows(fetch(a.cache, 'renda_bairros'), lambda c: c.startswith(RIO))}
    renda_m = next(rows(fetch(a.cache, 'renda_municipios'), lambda c: c == RIO))
    missing = [c for c in codes if c not in basico]
    if missing: sys.exit(f'{len(missing)} Evidence tracts missing from the IBGE file, e.g. {missing[:3]}')

    I = lambda v: None if v in (None, '') else int(float(v))
    T = {k: [None] * n for k in ('h', 'pop', 'km2', 'homes', 'priv', 'vac', 'occ', 'size', 'aged', 'u15', 'o60', 'age', 'inc', 'incm', 'heads', 'type', 'x', 'y')}
    bands = np.zeros((n, len(AGE_COLS)))
    geoms = [None] * n; bairro_code = {}
    for i, r in enumerate(ev):
        b = basico[r['id_setor_censitario']]
        name = ALIAS.get(b['NM_BAIRRO'], b['NM_BAIRRO'])
        if name not in hood_ix: sys.exit(f'neighbourhood {name!r} not in meta.hoods')
        h = hood_ix[name]; bairro_code[h] = b['CD_BAIRRO']
        g = shapely.transform(shapely_wkt.loads(r['wkt']), lambda c: np.column_stack(fwd(c[:, 0], c[:, 1])))
        geoms[i] = g; p = g.point_on_surface()
        T['h'][i] = h; T['type'][i] = int(b['CD_TIPO']); T['x'][i] = round(p.x); T['y'][i] = round(p.y)
        T['pop'][i] = int(r['pessoas']); T['km2'][i] = round(float(r['area']), 5)
        T['homes'][i] = int(r['domicilios_particulares_ocupados']); T['priv'][i] = int(r['domicilios_particulares'])
        T['vac'][i] = I(num(b['v0009'])); T['occ'][i] = I(num(b['v0008']))
        T['size'][i] = round(float(r['media_moradores_domicilios']), 2) if T['homes'][i] else None
        ag = [I(r[c]) for c in AGE_COLS]
        if r['v01006'] and None not in ag:
            bands[i] = ag; T['aged'][i] = int(r['v01006'])
            T['u15'][i] = sum(ag[:3]); T['o60'][i] = sum(ag[9:]); T['age'][i] = median_age(ag)
        q = renda.get(r['id_setor_censitario'])
        if q:
            T['heads'][i] = I(num(q['V06001'])); T['incm'][i] = I(num(q['V06004'])); T['inc'][i] = I(num(q['V06006']))

    # ids.png over the city grid: draw the largest tracts first so tracts inside holes land on top
    x0, n0 = meta['gx0'], meta['gn0']; x1 = x0 + (meta['gw'] - 1) * meta['cell']; n1 = n0 + (meta['gh'] - 1) * meta['cell']
    res = (x1 - x0) / TEX_W; W, H = TEX_W, round((n1 - n0) / res)
    img = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(img)
    px = lambda cs: [((x - x0) / res, (n1 - y) / res) for x, y in cs]
    for i in sorted(range(n), key=lambda i: -geoms[i].area):
        for part in getattr(geoms[i], 'geoms', [geoms[i]]):
            if part.is_empty or part.geom_type != 'Polygon': continue
            dr.polygon(px(part.exterior.coords), fill=i + 1)
            for hole in part.interiors: dr.polygon(px(hole.coords), fill=0)
    ids = np.asarray(img, dtype=np.int64)
    hood_of = np.array([-1] + T['h'], dtype=np.int64)
    rgb = np.stack([(ids >> 8) & 255, ids & 255, np.where(ids > 0, hood_of[ids] + 1, 0)], -1).astype(np.uint8)
    Image.fromarray(rgb, 'RGB').save(os.path.join(a.out, 'ids.png'), optimize=True)
    drawn = len(np.unique(ids)) - 1
    print(f'ids.png {W}x{H} at {res:.2f} m, {drawn}/{n} tracts visible', file=sys.stderr)

    # neighbourhoods and city: sums of tracts; median age from summed bands; income from IBGE's own aggregates
    def agg(sel, inc_row):
        s = lambda k: sum(T[k][i] or 0 for i in sel)
        homes = s('homes'); pop_dpo = sum((T['size'][i] or 0) * (T['homes'][i] or 0) for i in sel)
        aged = s('aged')
        return {
            'pop': s('pop'), 'km2': round(s('km2'), 3), 'homes': homes, 'priv': s('priv'), 'vac': s('vac'), 'occ': s('occ'),
            'size': round(pop_dpo / homes, 2) if homes else None, 'aged': aged, 'u15': s('u15'), 'o60': s('o60'),
            'age': median_age(bands[sel].sum(0)) if len(sel) else None,
            'inc': I(num(inc_row['V06006'])) if inc_row else None, 'incm': I(num(inc_row['V06004'])) if inc_row else None,
            'heads': I(num(inc_row['V06001'])) if inc_row else None,
            'favpop': sum(T['pop'][i] for i in sel if T['type'][i] == 1), 'favtracts': sum(1 for i in sel if T['type'][i] == 1),
            'tracts': len(sel),
        }
    by_hood = [[] for _ in hoods]
    for i in range(n): by_hood[T['h'][i]].append(i)
    bairros = [{'n': hoods[h], 'code': bairro_code.get(h), **agg(by_hood[h], renda_b.get(bairro_code.get(h)))} for h in range(len(hoods))]
    city = {'n': 'Rio de Janeiro', 'code': RIO, **agg(list(range(n)), renda_m), 'bairros': len(hoods)}

    J = lambda name, obj: json.dump(obj, open(os.path.join(a.out, name), 'w'), separators=(',', ':'), ensure_ascii=False)
    J('tracts.json', {'code': codes, **T})
    J('bairros.json', bairros)
    J('city.json', city)
    evidence = {'id': 'urn:table:bdd:br_ibge_censo_2022.setor_censitario', 'table': 'basedosdados.br_ibge_censo_2022.setor_censitario',
                'sql': 'tools/stats/tracts_2022.sql', 'retrieved': a.retrieved, 'release': '2025-02-13'}
    J('manifest.json', {
        'built': date.today().isoformat(),
        'frame': {'x0': x0, 'n0': n0, 'x1': x1, 'n1': n1, 'w': W, 'h': H, 'res': round(res, 4)},
        'tracts': n, 'drawn': int(drawn), 'bairros': len(hoods), 'types': TYPES,
        'sources': [
            {'id': 'census-2022-evidence', 'name': 'IBGE Census 2022, tract boundaries, people, homes and ages', 'provider': 'IBGE, mirrored by Base dos Dados',
             'via': 'Evidence', 'fields': ['pop', 'km2', 'homes', 'priv', 'size', 'aged', 'u15', 'o60', 'age', 'geometry'], **evidence},
            {'id': 'census-2022-basico', 'name': 'IBGE Census 2022, basic tract aggregates', 'provider': 'IBGE', 'via': 'ftp.ibge.gov.br',
             'url': FILES['basico_setores'][0], 'release': FILES['basico_setores'][1], 'fields': ['h', 'type', 'vac', 'occ']},
            {'id': 'census-2022-renda', 'name': 'IBGE Census 2022, income of the person responsible for the home', 'provider': 'IBGE', 'via': 'ftp.ibge.gov.br',
             'url': FILES['renda_setores'][0], 'release': FILES['renda_setores'][1], 'fields': ['inc', 'incm', 'heads']},
        ],
    })
    print(json.dumps({k: city[k] for k in ('pop', 'km2', 'homes', 'vac', 'occ', 'age', 'inc', 'favpop')}), file=sys.stderr)


if __name__ == '__main__':
    main()
