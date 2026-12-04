# Data sources

Generated 2026-12-03 15:20 UTC by `npm run registry` from `registry/*.json` and a running server. Do not edit by hand; edit the registry.

**55 sources investigated.** 27 integrated with no credentials, 11 integrated but waiting for a key, 11 baked into the city, 0 verified but not integrated, 0 restricted by terms or access, 6 unavailable, 0 rejected. At generation time 26 adapters were healthy and 1 were failing.

Classes: *live*, *near-real-time*, *scheduled*, *historical*, *static*, *simulated*. "Age" is how old the newest observation was when we last heard from the source. Full fields (endpoints, limits, licenses, caveats) are in the registry files and in the app under data sources.

## Waiting for a key

| Source | What it adds | To activate |
|---|---|---|
| PurpleAir | JSON | PURPLEAIR_API_KEY |
| OpenAQ | JSON | OPENAQ_API_KEY |
| Open Charge Map | JSON | OPENCHARGEMAP_API_KEY (free) |
| Traffic flow vector tiles | Vector tiles: speed relative to free flow, closures | TOMTOM_API_KEY (free, no card) |
| Traffic incidents | JSON | TOMTOM_API_KEY |
| Real-time traffic flow | JSON: speed, free flow, jam factor, shape | HERE_API_KEY |
| Traffic incidents | JSON | HERE_API_KEY |
| Birds | JSON | EBIRD_API_KEY |
| Cloudflare Radar outages | JSON | CLOUDFLARE_RADAR_TOKEN |
| AIS Stream | AIS position and static messages over websocket | AISSTREAM_API_KEY (free at aisstream.io) |
| AISHub data exchange | Latest vessel positions JSON | AISHUB_USERNAME (run and share an AIS receiver) |

## Integrated (27)

| Source | Provider | Class | State | Age | Response | License | Known limitations |
|---|---|---|---|---|---|---|---|
| [AQI, pollutants and UV](https://open-meteo.com/en/docs/air-quality-api) | Copernicus CAMS via Open-Meteo | live | ok | 2 min | 0.93 s (1.4 MB file), 0… | CAMS data, Copernicus licence; Open-Meteo CC BY 4.0 | Modelled, not measured: Rio's MonitorAr stations have no open real-time feed we could find. Shown on the US AQI scale and marked estimated. |
| [Sensor.Community](https://github.com/opendata-stuttgart/meta/wiki/EN-APIs) | Sensor.Community | live | ok | – | 1.6 to 2.8 s | Open Database License (as commonly published by the provide… | Sparse here. The provider already rounds positions. |
| [Live aircraft positions (adsb.fi, fallback adsb.lol)](https://github.com/adsbfi/opendata) | adsb.fi / adsb.lol | live | ok | 1 s | 513 ms | adsb.fi: personal, non-commercial use, must cite and link a… | Community receivers; coverage over the bay and the Zona Oeste depends on volunteers. Runway use is inferred from tracks. Private aircraft a… |
| [Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/) | USGS | live | ok | 3 d | 0.29 s | US Government work, public domain | Brazil is seismically quiet; most events shown are distant. The national network (RSBR) is reached through the seismographs adapter. |
| [Seismic stations](https://service.iris.edu/fdsnws/station/1/) | EarthScope/IRIS FDSN station service; n… | static | ok | 0 s | 0.34 to 0.56 s | open (as commonly published by the provider; terms not re-r… | Locations only, no waveforms. |
| [Weather balloons](https://github.com/projecthorus/sondehub-infra/wiki) | SondeHub | live | ok | 80 min | 475 ms | CC BY-SA 2.0 (as commonly published by the provider; terms … | Launches from Galeão (SBGL) and the Navy at 00 and 12 UTC when operating; tracks appear only if volunteers receive them. |
| [Campus network visibility](https://stat.ripe.net/docs/) | RIPEstat | near-real-time | ok | 7 h | 0.5 to 7.5 s; data up t… | RIPEstat terms | Updated every 8 h, so it will not catch short outages. |
| [Data centers and the cable landing at Lynn](https://www.peeringdb.com/apidocs/) | PeeringDB | static | ok | 39 d | 0.34 to 0.39 s | PeeringDB acceptable use | User-maintained. |
| [Internet probes online](https://atlas.ripe.net/docs/apis/) | RIPE NCC | live | ok | 0 s | 0.16 to 0.46 s | RIPE Atlas terms | Counts only: probe descriptions can identify volunteers, so they are not requested. |
| [Wildlife seen in the last 48 h](https://api.inaturalist.org/v2/docs/) | iNaturalist | near-real-time | ok | 10 min | 0.69 to 1.2 s | per observation, mostly CC BY-NC | People excluded by taxon. Positions rounded to 100 m, obscured ones to 0.1 degree and kept obscured. No observer names; photos only when CC… |
| [Tide and sea state (model)](https://open-meteo.com/en/docs/marine-weather-api) | Open-Meteo Marine (Copernicus/ECMWF/DWD… | near-real-time | ok | 5 min | 768 ms | CC BY 4.0 (Open-Meteo); underlying model licences | Modelled sea level (including tide) and waves, not a tide gauge: the Marinha's Ilha Fiscal gauge has no open real-time feed we could find. … |
| [Shortwave radio conditions](https://wspr.live/) | WSPR.live | live | ok | 10 min | 1369 ms | free, volunteer service (as commonly published by the provi… | Totals only, no callsigns. |
| [Argo floats](https://erddap.ifremer.fr/erddap/) | Argo GDAC via Ifremer ERDDAP | near-real-time | ok | 4 d | 1.1 to 1.5 s | open, cite Argo (as commonly published by the provider; ter… | Surface about every 10 days; positions can be two weeks old. |
| [Sea surface temperature](https://coastwatch.pfeg.noaa.gov/erddap/) | NASA JPL MUR via NOAA CoastWatch | near-real-time | ok | 30 h | 0.64 s | US Government work, public domain | Analysis, a day or more behind. |
| [Asteroid close approaches](https://ssd-api.jpl.nasa.gov/doc/cad.html) | NASA JPL CNEOS | scheduled | ok | 15 h | 0.36 to 0.64 s | US Government work, public domain | Sizes are a range inferred from brightness. |
| [Kp, aurora, flares, solar wind](https://www.swpc.noaa.gov/products) | NOAA SWPC | live | ok | 12 min | 0.09 to 1.1 s | US Government work, public domain | Products now use objects instead of arrays of arrays; both shapes are handled. |
| [Moon, planets, meteor showers, eclipses](https://www.imo.net/) | Computed (Meeus; JPL approximate elemen… | scheduled | ok | 0 s | – | own computation | Moon 0.02 degree, planets a few arcminutes; planet magnitudes rough. |
| [Satellites above Rio and ISS/Tiangong/Hubble passes](https://celestrak.org/NORAD/documentation/gp-data-formats.php) | CelesTrak + local SGP4 | live | ok | 0 s | 0.46 to 3.8 s | free, credit CelesTrak (as commonly published by the provid… | Basis is estimated. Near-Earth orbits only. Elements refreshed every 6 h (limit 1 per 2 h). Reboosts shift passes by seconds to minutes unt… |
| [Bike Itaú docks](https://riodejaneiro.publicbikesystem.net/customer/gbfs/v3.0/gbfs.json) | Tembici (Bike Itaú Rio) | live | ok | 31 s | 172 ms | Public GBFS feed; terms not stated in the feed | Dock counts only; no trips. |
| [MOBI-Rio BRT, live positions](https://dados.mobilidade.rio/) | SMTR / MOBI-Rio | live | ok | 27 s | 496 ms | CC BY 4.0, SMTR / Prefeitura do Rio | Beta feed; drawn on the BRT corridors from OSM and GTFS shapes. |
| [Rio buses, live positions](https://dados.mobilidade.rio/) | SMTR (Secretaria Municipal de Transport… | live | ok | 4 s | 396 ms | CC BY 4.0, SMTR / Prefeitura do Rio | Beta feed. Some speeds are garbage (dropped above 40 m/s). No occupancy, no vehicle labels; trip ids give direction and headsign via the st… |
| [Open Waters AIS](https://openwaters.io/api/ais/) | Open Waters | live | ok | 5 s | 1002 ms | Free personal use, beta, no SLA. Volunteer-receiver data CC… | Depends on volunteer receivers around the bay. Aids to navigation and base stations are dropped. CCR Barcas ferries appear only by their AI… |
| [48 h forecast and 10 day history](https://open-meteo.com/en/docs) | Open-Meteo + RCC-ACIS | scheduled | error | – | 0.13 s; ACIS 0.20 s | Open-Meteo CC BY 4.0 non-commercial; ACIS public | Model forecast (best match for the point); no official forecast feed is used. |
| [Airport weather stations](https://aviationweather.gov/data/api/) | DECEA via NOAA aviationweather.gov | live | ok | 11 min | 0.45 s | Public METAR reports (DECEA) via NOAA aviationweather.gov | Hourly reports from airport stations only. |
| [Current weather at Santos Dumont](https://aviationweather.gov/data/api/) | DECEA METAR via aviationweather.gov, pl… | live | ok | 17 min | 0.12 s NWS, 0.45 s AWC,… | METAR public; Open-Meteo CC BY 4.0 | Santos Dumont (SBRJ) first, Galeão (SBGL) as fallback; upper cloud and precipitation rate come from the Open-Meteo model and are marked est… |
| [OpenStreetMap edits in Rio](https://wiki.openstreetmap.org/wiki/API_v0.6) | OpenStreetMap | live | ok | 6 h | 0.5 to 0.7 s; newest 90… | ODbL | Editor names dropped, comments redacted, large changesets skipped. |
| [Wikipedia (pt) articles about Rio places, recently edited](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) | Wikimedia | live | ok | – | 478 ms | CC BY-SA 4.0 | Wikimedia gives 200 requests/min only to clients whose User-Agent carries contact details. Ours deliberately has none, so the adapter stays… |

## Baked into the city (11)

| Source | Provider | License | Result | Limitations |
|---|---|---|---|---|
| [OpenStreetMap (state of Rio de Janeiro extract)](https://download.openstreetmap.fr/extracts/south-america/brazil/southeast/) | OpenStreetMap contributors via openstre… | ODbL 1.0 | roads, rail, parks, water, POIs; metro, VLT, SuperVia, tram, Corcovado railway and ferry routes | Street lights are not mapped widely, so lamps are placed procedurally every 34 m on main roads (illustrative). |
| [Neighbourhood limits (Limite de Bairros)](https://www.data.rio/) | Instituto Pereira Passos (IPP) | data.rio open data, CC BY 4.0 | 162 features | None noted. |
| [Rio building parts (Quadras, Lotes e Edificações)](https://www.data.rio/) | Instituto Pereira Passos (IPP), Prefeit… | data.rio open data, CC BY 4.0 | 2,295,822 parts downloaded; 2,164,452 kept after dropping awnings, shafts and site works | Survey of 2013: newer towers (e.g. in Barra and Porto Maravilha) may be missing or shorter; OSM/Overture fill the gaps outside it… |
| [Census 2022 tract aggregates: neighbourhood, tract type, vacant homes and household-head income](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/) | IBGE | IBGE public statistics, reusable with credit to I… | 162 neighbourhoods match the city's list (three spelled differently); 388,344 vacant homes; 13,474 tracts carry income, city medi… | Fetched directly because Evidence does not hold these tables yet. Income is that of the person responsible for each home, among t… |
| [Census 2022 tracts: boundaries, people, homes and ages](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/) | IBGE, mirrored by Base dos Dados, queri… | IBGE public statistics, reusable with credit to I… | 13,782 tracts, 6,211,223 people: matches IBGE's own tract file person for person; 360 MB scanned, $0.002 | Evidence holds the preliminary release (2025-02-13). Age bands are suppressed in very small tracts; median age is estimated from … |
| [Overture Maps base: water](https://docs.overturemaps.org/guides/base/) | Overture Maps Foundation | ODbL 1.0 | used in the Rio bake | Inland water in use comes from OSM directly |
| [Overture Maps buildings](https://docs.overturemaps.org/guides/buildings/) | Overture Maps Foundation | ODbL 1.0 | used in the Rio bake | Heights where untagged come from LiDAR or an estimate |
| [Terrain Tiles (Terrarium)](https://registry.opendata.aws/terrain-tiles/) | Mapzen / AWS Open Data | Open, attribution required | used in the Rio bake | Coarser; used only where LiDAR has gaps |
| [Rio bare-earth terrain (2019 LiDAR)](https://www.data.rio/) | Instituto Pereira Passos (IPP) | data.rio open data, CC BY 4.0 | level 14 tiles (about 8.8 m) mosaicked to a 10 m grid | Outside the municipality (Niterói, Baixada) the ground comes from Terrarium, feathered over 300 m. |
| [SMTR GTFS (static): buses and BRT](https://dados.mobilidade.rio/) | SMTR, Mobilidade Rio | CC BY 4.0, SMTR / Prefeitura do Rio | feed valid through 2026-12-31; shapes baked for buses and BRT, routes and trips read live | No metro, VLT, SuperVia trains or ferries; their lines come from OpenStreetMap. |
| [Global canopy height, 1 m](https://registry.opendata.aws/dataforgood-fb-forests/) | Meta and World Resources Institute | CC BY 4.0 | quadkeys 211200003 and 211200012; trees placed where canopy is over 3 m | Model estimate from satellite imagery, not LiDAR; Tijuca Forest and Pedra Branca are dense and approximate. |

## Unavailable (6)

| Source | Provider | Tested | Why |
|---|---|---|---|
| Ferries (CCR Barcas) live | CCR Barcas | 2026-12-03: not found / not reachable | No public real-time feed; ferries appear only when their AIS is received by the ship feeds. |
| MetrôRio live trains | MetrôRio | 2026-12-03: not found / not reachable | No public real-time feed found during research (December 2026); lines 1, 2 and 4 are drawn from OpenStreetMap without trains. |
| SuperVia live trains | SuperVia | 2026-12-03: not found / not reachable | No public real-time feed found during research; the commuter lines are drawn without trains. |
| VLT Carioca live trams | VLT Carioca | 2026-12-03: not found / not reachable | No public real-time feed found during research; the four VLT lines are drawn without trams. |
| Ilha Fiscal tide gauge | Marinha do Brasil (DHN/CHM) | 2026-12-03: not found / not reachable | No open real-time feed found; the modelled sea level from Open-Meteo Marine is shown and marked estimated. |
| INMET automatic weather stations | INMET | 2026-12-03: not found / not reachable | apitempo.inmet.gov.br returned empty replies during research; METAR and Open-Meteo are used instead. |
