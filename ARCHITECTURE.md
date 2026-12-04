# Architecture

```
 public sources ──► adapters ──► store ──► SSE (1 Hz deltas) ──► browser
                       │           ├──► intelligence rules ──► observations
                       │           └──► SQLite: frames, events, env, health
 IPP · OSM · Overture · canopy ──► bake ──► 330 MB of compressed tiles ──► browser
```

## Choices

| Question | Choice | Why |
|---|---|---|
| Renderer | Three.js, WebGL 2, hand-written shaders | The look is the product. MapLibre and deck.gl assume a map; we wanted one lighting model over everything. WebGPU would narrow reach for no visible gain here. |
| City data | Baked binary tiles, not vector tiles | Unioned building parts, LiDAR terrain and draped roads need offline work. PMTiles would still need a tessellator in the client. |
| Transport | Server-Sent Events | One-way, proxies well, reconnects simply. |
| Server | Plain Node HTTP, `better-sqlite3`, `ws` | Three runtime dependencies besides Three.js and tsx. |
| UI | No framework | About 400 lines of DOM. Every feed string goes through `textContent`. |

## Bake (`tools/bake`, Python)

1. `fetch_ipp` and `ipp_parquet` page through the IPP building survey (2.3 million parts, each a prism from ground to roof);
   `fetch_overture` takes buildings and water beyond the municipality; `fetch_mdt` reads the IPP 2019 LiDAR terrain from its tile
   cache; `osm_extract` reads the OSM extract of the state.
2. `rasters` and `fill_dtm` mosaic ground (10 m) from the IPP model and tree height (2 m) from Meta's canopy map, filling terrain gaps
   with Terrarium.
3. `bake` emits tiles, 18 processes, 5 minutes:
   - `g` ground 1 km: land cut to the true coast and terrain grid, land use, sidewalks, roads, rail; bridge decks take their clearance
     from the OSM layer and, over water, from the span (no open deck survey covers Rio)
   - `b` buildings: the stacked IPP parts of each building unioned into one stepped form, with OSM names; `m` simplified; `l` 4 km far;
     `f` 4 km far ground; `t` trees (canopy-height maxima) and street lamps placed along OSM streets
4. `shore` (distance to land), `rio_lines` (metro, VLT, SuperVia, trams and ferries from OSM route relations, BRT from the SMTR GTFS)
   and `shapes` (those lines and bus routes with tunnels and viaducts).
5. `codec` rewrites every section as per-component deltas, zigzag and byte planes before gzip. That cuts the city by more than half,
   losslessly, and decodes in a worker in about 0.2 ms a tile.

## Stats (`tools/stats`, Python)

`build_stats.py` turns the 2022 census into what the views and cards read, in `web/static/stats/` (committed, about 2 MB):
- Tract boundaries, people, homes and age bands come through **Evidence**: `tracts_2022.sql` runs on its copy of the census (Base
  dos Dados on BigQuery, $0.002 a run) and the result is downloaded as CSV into `.geo/stats/`. Evidence does not hold the
  newer IBGE files yet, so each tract's neighbourhood, type (favela, barracks...), vacant homes and household-head income are read
  from IBGE's own releases, fetched into the same folder.
- `ids.png`: the tracts drawn into a 4096 × 1974 texture (20 m pixels) over the city grid, R·256+G = tract, B = neighbourhood.
- `tracts.json` (one array per figure), `bairros.json` and `city.json` (sums of tracts; median age from summed bands; income from
  IBGE's own neighbourhood and city aggregates), `manifest.json` (texture frame, sources, release dates).
The 162 IBGE neighbourhoods are the IPP list the app already draws; three are spelled differently and are matched by alias.

Local frame: metres east and south of 22.9068 S, 43.1729 W (Centro), y up (`shared/geo.ts` mirrors `tools/bake/geo.py`).
Vertices are `SNORM16×4` + `UNORM8×4`, 12 bytes. Normalized formats matter: non-normalized ones are converted on the CPU by D3D and
Metal drivers and cost a factor of ten. Normals come from screen-space derivatives.

## Renderer (`web/src/engine`)

- **tiles**: distance-based LOD. Far 4 km tiles stay until near tiles have loaded; a per-tile 16-bit mask discards covered cells
  (integer bit tests, since floating-point powers of two are not exact on every GPU). All far terrain and skyline is fetched in the background after the first
  view, so no flight outruns the ground. Mid and far building tiles carry the real, vertex-clustered form of every tower, so the
  skyline never collapses to boxes. LRU eviction under a byte budget.
- **ground**: one shader for all surfaces. Overlays use painter's order with no depth writes. Lane markings, a hierarchy of street
  light (arterials bright, side streets dim, park paths dark) and representative cars are procedural.
- **buildings**: facades, windows and occupancy by hour are procedural; the form is measured. Beyond window range a facade still
  shows its floors as bands, lit floor by floor at night. Named landmarks get their known material (the Theatro Municipal's
  gilded dome, Candelária's white towers, the Maracanã and the Museu do Amanhã as white structures, mirror-glass towers in Centro).
- **water**: drawn after the land, so hidden water costs nothing. The city is rendered a second time, mirrored about the waterline
  at half resolution on alternate frames, and the water reflects it: once as a wave-broken mirror, and again as long columns that
  only true light sources throw toward the viewer. No shader features that depend on `flat` interpolation: Direct3D emulates them
  with geometry shaders.
- **sky**: solar and lunar ephemeris drive light; observed cloud, visibility, precipitation, wind and sea level bend it.
  City lights come up through sunset.
- **post**: HDR scene → AO → bloom → grade (AgX) at an internal resolution, then a contrast-adaptive sharpening pass resamples to
  the display's full resolution. The canvas always matches the display; a pixel budget per tier decides the internal size.
- **device**: four tiers set reach, density and the pixel budget. The frame loop sheds internal resolution in small steps before
  it ever drops a tier, and climbs back after a calm spell. Software rendering, missing WebGL 2 and repeated context loss get a film.
- **views** (`ui/views.ts` with hooks in the ground, building and tree shaders): one variable at a time over a grey city. Area views
  look each ground or wall point up in the tract texture, blend the four nearest texels so areas meet softly, and colour by rank
  (viridis). Building height is coloured in the building shader; land use from the baked ground materials. The texture and tract
  table load on first use; city and neighbourhood figures load at start for the vitals strip and the cards.
- The shadow map is fixed in the world and redrawn only when the view, the sun or the loaded city changes.

## Live client (`web/src/live`)

- **fleet**: each fix is projected onto its route; the displayed position chases the latest fix over one reporting interval, so motion is
  smooth and lags by about that much. Aircraft and vessels dead-reckon from reported velocity for at most 25 s.
  Nothing is extrapolated along a route beyond the last report. Underground trains are drawn translucent.
- **world**: glyphs with zoom thresholds and screen-space de-collision; venue light when an event is on.
- **Exaggeration:** models grow as you zoom out so they stay legible. Aircraft altitude is compressed above 250 m.

## Server (`server/src`)

- **Adapter** = `{ id, intervalMs, poll | stream }`, discovered from the file system. It gets a context, never the store.
- **Runner** schedules with jitter, backs off exponentially from at most a minute, honours `Retry-After`, uses conditional requests,
  tracks latency and newest observation, and marks quiet sources stale. A failing adapter cannot affect another.
- Sources slower than five minutes keep their last good result in SQLite, so a restart neither blanks the city nor re-polls everyone.
- **Streams**: each delta is deflated once with a full flush and the same bytes go to every viewer, so cost barely grows with the audience.
- **Guard**: per-visitor token buckets (IPv6 by /64), stream caps, a small gate around history and image work, body caches, header and
  request timeouts. History is served in aligned five-minute blocks that a CDN can cache. A watchdog thread restarts a stalled process.
- **Store** holds the normalized entity, event, env and observation maps, a grid spatial index, and coalesced per-field patches.
- **History**: a gzipped frame of every moving thing each 15 s (about 100 MB a day), events, env, observations. Limits in `.env`.
- **Intelligence** (`intel/rules.ts`): rules run every 20 s and emit short sentences marked *observed*, *correlation* or *inferred*, with
  evidence ids. Baselines are running means kept in SQLite. No LLM is involved.
- **On demand**: departures for one station and camera or radar images are fetched through a shared cache. The image relay serves only
  URLs that live data currently references.

## What is not observed

Cars on streets (labeled simulated), window lights, street lamps (Rio publishes no open inventory), bridge clearances, tree species,
roof pitch of small houses, and lane counts where OSM has none. These are representative and never presented as data.

## Failure behaviour

Provider down: last good data stays, marked stale, then expires. Server down: the city keeps rendering, the status line says so, and the client reconnects
with backoff to a fresh snapshot. Slow client: dropped and resynchronized. SQLite unavailable: live view continues without history.
