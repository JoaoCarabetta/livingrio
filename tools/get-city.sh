#!/bin/sh
# Install the baked city (about 330 MB), from a release or a local file:
#   CITY_URL=https://…/download tools/get-city.sh   download the version pinned in deploy/city.env from CITY_URL
#   (no Rio city release is published yet: run npm run bake, or tools/pack-city.sh on a machine that has baked it)
#   tools/get-city.sh path/to/city.tar       use a file you already have
set -e
cd "$(dirname "$0")/.."; . deploy/city.env
BASE=${CITY_URL:-}
T=${1:-}; if [ -z "$T" ]; then mkdir -p release; T=release/$CITY_FILE; [ -s "$T" ] || [ -n "$BASE" ] || { echo "no $T and no CITY_URL; run npm run bake instead"; exit 1; }; [ -s "$T" ] || { echo "downloading $BASE/$CITY_FILE"; curl -fL --retry 3 -o "$T.part" "$BASE/$CITY_FILE"; mv "$T.part" "$T"; }; fi
echo "$CITY_SHA256  $T" | sha256sum -c - || { echo "checksum mismatch"; exit 1; }
mkdir -p web/public; rm -rf web/public/city.new; mkdir web/public/city.new; tar -xf "$T" -C web/public/city.new --strip-components=1
rm -rf web/public/city.old; [ -d web/public/city ] && mv web/public/city web/public/city.old; mv web/public/city.new web/public/city; rm -rf web/public/city.old
chmod -R a+rX web/public/city; echo "city $CITY_FILE installed"
