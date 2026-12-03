#!/bin/sh
# Rebuild Rio from public sources. Needs: uv (or python3.12 + pip), curl, ~6 GB disk, ~12 GB RAM, ~40 min on 4 cores.
set -e
cd "$(dirname "$0")/.."; ROOT=$(pwd); G=$ROOT/.geo; OUT=$ROOT/web/public/city
mkdir -p "$G/osm" "$G/overture" "$G/ipp" "$G/dem" "$G/chm" "$G/ras" "$G/misc" "$OUT" "$ROOT/data"
[ -x "$G/venv/bin/python" ] || { uv venv -q --python 3.12 "$G/venv"; uv pip install -q --python "$G/venv/bin/python" -r tools/bake/requirements.txt; }
PY=$G/venv/bin/python
get() { [ -s "$2" ] || curl -fsSL --retry 3 -o "$2" "$1"; }
# OpenStreetMap, state of Rio de Janeiro (ODbL)
get https://download.openstreetmap.fr/extracts/south-america/brazil/southeast/rio-de-janeiro-latest.osm.pbf "$G/osm/rj.osm.pbf"
# Instituto Pereira Passos: neighbourhood limits (CC BY 4.0)
get "https://services1.arcgis.com/OlP4dGNtIcnD3RYf/arcgis/rest/services/Atlas_Bairros/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson&geometryPrecision=6" "$G/misc/hoods.geojson"
# SMTR static GTFS: buses and BRT (CC BY 4.0)
get https://dados.mobilidade.rio/gtfs/schedule "$G/misc/gtfs.zip"
# Meta / World Resources Institute 1 m canopy height (CC BY 4.0)
for q in 211200003 211200012; do get "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/$q.tif" "$G/chm/$q.tif"; done
[ -s "$G/overture/water.parquet" ] || "$PY" tools/bake/fetch_overture.py "$G/overture"
[ -s "$G/ipp/ipp.parquet" ] || { "$PY" tools/bake/fetch_ipp.py "$G/ipp"; "$PY" tools/bake/ipp_parquet.py "$G/ipp/pages" "$G/ipp/ipp.parquet"; }
[ -s "$G/dem/ipp_dtm.tif" ] || "$PY" tools/bake/fetch_mdt.py "$G/dem"
[ -s "$G/osm/layers.pkl" ] || "$PY" tools/bake/osm_extract.py "$G/osm/rj.osm.pbf" "$G/osm/layers.pkl"
[ -s "$G/ras/dtm10f.npy" ] || { "$PY" tools/bake/rasters.py "$G" "$G/ras"; "$PY" tools/bake/fill_dtm.py "$G/ras"; }
"$PY" tools/bake/bake.py "$G" "$OUT" ${BAKE_ONLY:-}
"$PY" tools/bake/shore.py "$G" "$OUT"
[ -s data/transit-shapes.json ] || "$PY" tools/bake/rio_lines.py "$G/osm/rj.osm.pbf" "$G/misc/gtfs.zip" data/transit-shapes.json
"$PY" tools/bake/shapes.py "$G" data/transit-shapes.json "$OUT"
"$PY" tools/bake/codec.py "$OUT"
echo "City baked into $OUT"
