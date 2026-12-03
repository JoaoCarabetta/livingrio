#!/bin/sh
# Install the baked city (about 330 MB), from a release, the city branch or a local file:
#   tools/get-city.sh                        download the version pinned in deploy/city.env (CITY_URL overrides the release)
#   tools/get-city.sh path/to/city.tar       use a file you already have
# Without a file on the release, it joins the parts kept on the repository's `city` branch (CITY_PARTS_URL overrides).
set -e
cd "$(dirname "$0")/.."; . deploy/city.env
BASE=${CITY_URL:-https://github.com/JoaoCarabetta/livingrio/releases/download/city}
PARTS=${CITY_PARTS_URL:-https://raw.githubusercontent.com/JoaoCarabetta/livingrio/city}
# part0, part1, … until the next one is missing; a short or broken download fails the checksum below
join_parts() {
  : > "$1"; i=0
  while curl -fsL --retry 3 -o "$1.$i" "$PARTS/$CITY_FILE.part$i"; do echo "  part $i"; cat "$1.$i" >> "$1"; rm -f "$1.$i"; i=$((i + 1)); done
  rm -f "$1.$i"; [ "$i" -gt 0 ]
}
T=${1:-}
if [ -z "$T" ]; then
  mkdir -p release; T=release/$CITY_FILE
  if [ ! -s "$T" ]; then
    echo "downloading $BASE/$CITY_FILE"
    if curl -fL --retry 3 -o "$T.part" "$BASE/$CITY_FILE"; then mv "$T.part" "$T"
    else echo "no file on the release; joining the parts from $PARTS"; join_parts "$T.part" && mv "$T.part" "$T"; fi
  fi
fi
echo "$CITY_SHA256  $T" | sha256sum -c - || { echo "checksum mismatch"; exit 1; }
mkdir -p web/public; rm -rf web/public/city.new; mkdir web/public/city.new; tar -xf "$T" -C web/public/city.new --strip-components=1
rm -rf web/public/city.old; [ -d web/public/city ] && mv web/public/city web/public/city.old; mv web/public/city.new web/public/city; rm -rf web/public/city.old
chmod -R a+rX web/public/city; echo "city $CITY_FILE installed"
