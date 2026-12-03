# Living Rio: baked city

This branch holds only the baked city tiles for [Living Rio](https://github.com/JoaoCarabetta/livingrio), split into parts under
GitHub's 100 MB file limit. `tools/get-city.sh` on `main` downloads and joins them for you.

By hand:

```sh
cat living-rio-city-4e1e781947.tar.part? > living-rio-city-4e1e781947.tar
sha256sum living-rio-city-4e1e781947.tar   # 094d52a83e7207564eed8fc1e655f4320f1bc2c9a15aa032718387334516a843
sh tools/get-city.sh living-rio-city-4e1e781947.tar
```

Built 2026-12-03 (version 4e1e781947) from Instituto Pereira Passos / Data.Rio (CC BY 4.0), the SMTR GTFS (CC BY 4.0),
OpenStreetMap and Overture (ODbL), Meta and WRI canopy height (CC BY 4.0) and Terrain Tiles. The tile package is offered under the
Open Database License 1.0; keep the attribution in DATA_LICENSES.md on `main` with it.
