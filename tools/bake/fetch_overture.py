"""Clip the newest Overture release (buildings, water) to Rio and Niterói."""
import sys, os, re, glob, urllib.request, duckdb
out = sys.argv[1]; x = urllib.request.urlopen('https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/', timeout=60).read().decode()
rel = sorted(re.findall(r'<Prefix>release/([0-9][^/]+)/</Prefix>', x))[-1]; print('release', rel, flush=True)
c = duckdb.connect()
for ext in ('spatial', 'httpfs'):
    # prefer the pip-packaged binaries (duckdb-extension-*) when the extension host is unreachable
    try: import importlib; m = importlib.import_module(f'duckdb_extension_{ext}'); f = glob.glob(os.path.dirname(m.__file__) + f'/extensions/*/{ext}.duckdb_extension')[0]; c.execute(f"load '{f}'")
    except Exception: c.execute(f'install {ext}; load {ext}')
c.execute("create or replace secret anon (type s3, key_id '', secret '', region 'us-west-2')")  # Overture is public: no credentials
px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
if px: c.execute(f"set http_proxy='{px.split('://', 1)[-1].rstrip('/')}'")
ca = os.environ.get('SSL_CERT_FILE') or os.environ.get('REQUESTS_CA_BUNDLE')
if ca:
    try: c.execute(f"set ca_cert_file='{ca}'")
    except Exception as e: print('ca_cert_file', e)
bb = 'bbox.xmin<-42.98 and bbox.xmax>-43.82 and bbox.ymin<-22.72 and bbox.ymax>-23.11'
p = f's3://overturemaps-us-west-2/release/{rel}'
c.execute(f"copy (select id,subtype,class,names.primary as name,is_salt,ST_AsWKB(geometry) wkb from read_parquet('{p}/theme=base/type=water/*') where {bb} and ST_GeometryType(geometry) in ('POLYGON','MULTIPOLYGON')) to '{out}/water.parquet' (format parquet)")
print('water done', flush=True)
c.execute(f"copy (select id,height,num_floors,min_height,roof_shape,roof_height,ST_AsWKB(geometry) wkb,names.primary as name,subtype,class,has_parts,sources[1].dataset as ds from read_parquet('{p}/theme=buildings/type=building/*') where {bb}) to '{out}/building.parquet' (format parquet)")
print('buildings done', flush=True)
