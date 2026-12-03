# Data licenses and attribution

The MIT license covers the code in this repository. It does not cover data. Every source keeps its own terms; the full record for each
is in `registry/*.json` and summarized in [DATA_SOURCES.md](DATA_SOURCES.md).

## The baked city

The city tiles combine several datasets. Because they include OpenStreetMap and Overture data, **a tile package is offered under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)**. Keep this attribution with it:

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL): streets, rail, land use, inland water, places
- [Overture Maps Foundation](https://overturemaps.org/) (ODbL): building footprints and heights outside the municipality, coastline and water
- Prefeitura da Cidade do Rio de Janeiro, Instituto Pereira Passos, via [Data.Rio](https://www.data.rio/) (CC BY 4.0): building parts and
  heights, the 2019 LiDAR terrain model, neighbourhood limits
- Secretaria Municipal de Transportes (SMTR), Prefeitura do Rio (CC BY 4.0): bus and BRT route shapes from the static GTFS
- Meta and World Resources Institute, High Resolution Canopy Height Maps (CC BY 4.0): tree positions and heights
- Terrain Tiles (Mapzen, AWS Open Data): terrain outside the IPP model

## Live feeds with conditions

| Source | Condition |
|---|---|
| SMTR GPS (buses and BRT) | CC BY 4.0; credit the SMTR and the Prefeitura do Rio. No use of municipal marks or implied endorsement. |
| adsb.fi (aircraft) | Personal, non-commercial use, with citation and link. `AIRCRAFT_PROVIDER=adsb.lol` switches to ODbL data. |
| Open-Meteo (weather, marine and air-quality models) | CC BY 4.0, free tier is non-commercial. Air quality is Copernicus CAMS data under its licence. |
| METAR (Santos Dumont and Galeão) | Public aeronautical reports issued by DECEA, fetched from NOAA's Aviation Weather Center |
| Open Waters AIS (ships) | Free for personal use; commercial use by arrangement. Credit Open Waters AIS (openwaters.io/ais) and, for partner data, AISHub (aishub.net). Volunteer-receiver data is CC0 and the aggregate ODbL. Not for navigation. |
| iNaturalist | Observations carry their observers' licenses, mostly CC BY-NC; only facts and links are shown |
| Wikipedia recent changes | CC BY-SA 4.0; only titles and links are shown |
| Radiosondy.info | CC BY-SA 2.0 |

## Feeds whose terms are not stated or are unclear

Included because they are openly published and this is a small non-commercial experiment. Any can be switched off with
`DISABLE_ADAPTERS`, and we will remove one on request from its publisher.

- **Bike Itaú** (Tembici) GBFS: a public feed; data terms are not stated in it
- **Sensor.Community**, **CelesTrak**, **Argo**, **WSPR.live** and **EarthScope** seismographs: openly published; terms recorded as commonly
  stated, not re-read for this fork

## Not available

No open real-time vehicle feed was found for MetrôRio, VLT Carioca, SuperVia or CCR Barcas, INMET's station API returned empty replies,
and no open real-time feed was found for the Ilha Fiscal tide gauge. They are recorded as `unavailable` in the registry and are not contacted.

Living Rio is an independent experiment, adapted from [Living Boston](https://github.com/RealMithrandir/living-boston) (MIT). It is not
affiliated with or endorsed by the Prefeitura do Rio de Janeiro, the SMTR, the IPP, any transit operator or any data provider. Names
and marks belong to their owners.
