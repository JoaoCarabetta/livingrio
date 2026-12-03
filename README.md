# Living Rio

**A live, three-dimensional miniature of Rio de Janeiro, in the browser.** Buses, BRT, ships and planes move where they really are.
Sugarloaf throws its shadow across Botafogo at the real hour. Clouds and rain follow the airport reports.

![Pão de Açúcar, Botafogo and Flamengo at golden hour](docs/media/sugarloaf.jpg)

Living Rio is a fork of [Living Boston](https://github.com/RealMithrandir/living-boston) by RealMithrandir (MIT), rebuilt for Rio de Janeiro:
the same renderer and live engine, with a new bake from Rio's open data and new adapters for Rio's feeds. It is an independent experiment
built with AI-assisted development. The interface is in English; places keep their Portuguese names.

| | |
|---|---|
| ![Copacabana after dark](docs/media/copacabana-night.jpg) | ![Cristo Redentor on Corcovado](docs/media/cristo.jpg) |
| ![Centro and the bay at night](docs/media/centro-night.jpg) | ![Ipê bloom preview over the Lagoa](docs/media/lagoa-ipe.jpg) |

## What it does

- **A real city.** About 3.4 million buildings and building parts: the city's own survey from Instituto Pereira Passos inside the
  municipality, Overture beyond it across Niterói, the Baixada and São Gonçalo. Terrain from the city's 2019 LiDAR elevation model, so
  Corcovado, Pedra da Gávea and the Tijuca massif stand at their true heights. 1.6 million trees where satellite canopy height saw them.
  Coast, lagoons, streets, rail and 162 neighbourhoods in their places.
- **Real motion.** About 2,600 municipal buses and 180 BRT articulated buses from the city's GPS feed, ships in Guanabara Bay from AIS,
  aircraft at Santos Dumont and Galeão, all snapped to their routes and moved smoothly. Follow any of them.
- **Real conditions.** Sun, moon, cloud, rain, visibility and wind come from the Santos Dumont and Galeão METARs and Open-Meteo.
  At night the bay and the Lagoa reflect the actual skyline.
- **A city that notices things.** A rules engine reads across sources: heavy rain, a ressaca swell, a cargo ship under way in the bay,
  an unusual aircraft on approach, a thin BRT service, empty bike docks. Each note says whether it is observed, a correlation or an inference, and what it rests on.
- **Breadth.** Bike Itaú docks, iNaturalist sightings, satellite passes, earthquakes, Argo floats, radiosondes, internet routing and
  more: 27 live sources working with no keys.
- **Also:** 48 hours of playback, search, neighbourhoods, saved and shareable views, weather and season previews (ipê bloom, dry
  season, summer storms), ambient mode, source health.

Every item shows its source, its age, and whether it is *observed, estimated, scheduled, historical* or *simulated*.

## Run it

Needs Node 20 or newer, and for the city bake [uv](https://docs.astral.sh/uv/), curl, about 6 GB of disk and 12 GB of memory.

```sh
git clone https://github.com/JoaoCarabetta/livingrio && cd livingrio
npm install
npm run bake             # builds the city from public sources, about 40 minutes on 4 cores
npm run build
npm start                # http://localhost:8787
```

There is no downloadable Rio city release yet, so the first run needs the bake. It fetches OpenStreetMap, Overture, the IPP building
survey and elevation model, Meta's canopy height and the SMTR timetable (about 4 GB in `.geo/`) and writes 330 MB of tiles to
`web/public/city`. Once you have baked it, `sh tools/pack-city.sh` packs it for `tools/get-city.sh` to download elsewhere.

No keys are needed. `npm run dev` gives hot reload on port 5173.

**Deploy it** on a small server with Docker and Cloudflare: [docs/DEPLOY.md](docs/DEPLOY.md).

## How it works

```
 public sources ──► adapters ──► store ──► one shared stream ──► browser
                       │           ├──► rules ──► observations
                       │           └──► SQLite history
 IPP · OSM · Overture · canopy ──► bake ──► 330 MB of compressed tiles ──► browser
```

Three.js with hand-written shaders, one Node process, SQLite, server-sent events. No map library, no UI framework, no external
services. Each source is one small file; adding one needs no core changes. Details: [ARCHITECTURE.md](ARCHITECTURE.md),
[writing an adapter](docs/ADAPTERS.md).

## Data

The main sources are Instituto Pereira Passos (Data.Rio), the Secretaria Municipal de Transportes (SMTR) GPS and GTFS feeds,
OpenStreetMap, Overture, Meta and WRI canopy height, the DECEA METARs via NOAA's Aviation Weather Center, Open-Meteo,
Open Waters AIS, adsb.fi and adsb.lol, Bike Itaú, iNaturalist, CelesTrak, RIPE NCC and USGS. Every source that was considered,
including the ones that are not integrated yet and why: [DATA_SOURCES.md](DATA_SOURCES.md). Licences and attribution:
[DATA_LICENSES.md](DATA_LICENSES.md).

Free keys add more. Copy `.env.example` to `.env`: TomTom or HERE for road speeds and incidents, an Open Waters token for higher AIS
limits. The keyed adapters are written but have not yet run against their live services.

Privacy by design: no personal data, no free text from the public without redaction, and no military, police, medical or
privacy-flagged aircraft.

## Using it

Drag to pan, right-drag to turn and tilt, scroll to zoom. On touch, pinch and twist. Click anything; double-click a vehicle to ride along.
`/` search · `L` layers · `P` places · `T` time and playback · `U` underground · `M` ambient · `H` hide interface · `?` about

## Known limits

- An alpha. Tested here in software rendering (SwiftShader) and in the upstream's GPU work; Safari, Firefox and integrated graphics
  get lighter settings but little real testing.
- **No live metro, VLT or SuperVia trains.** No public real-time feed was found for any of them. Their lines are drawn; the trains
  are not. CCR Barcas ferries appear only when their AIS is heard. The registry records each as unavailable.
- **The sea level is modelled** (Open-Meteo Marine) and marked estimated: no open real-time feed was found for the Ilha Fiscal gauge.
- **Few aircraft.** Community ADS-B receivers around Rio are sparse, so many flights are missed, especially low over the bay.
- Building heights come from the IPP survey of 2013 (with later updates in places); newer towers in Barra and Porto Maravilha may be
  missing or short. Outside the city, heights are Overture's estimates.
- Street lamps, lit windows and street cars are simulated. Tree species are stylized.
- Open-Meteo and pt.wikipedia limit requests per address; a shared server can hit those limits, and those panels then go stale.
- Vehicles run one reporting interval behind reality, by design.

More in [ROADMAP.md](ROADMAP.md).

## Development

`npm test` · `npm run typecheck` · `npm run probe -- '^rio' 20` runs adapters against the real feeds · `npm run registry` rewrites the
source report from a running server · `tools/dev/` has screenshot, load, soak and film tools (Chromium via `npx playwright install chromium`,
or point `LB_CHROME` at an existing one).

Code is [MIT](LICENSE), as upstream. Data keeps its own licences. Not affiliated with or endorsed by the Prefeitura do Rio de Janeiro,
SMTR, IPP, any transit operator or any data provider. Not for navigation or safety decisions.
