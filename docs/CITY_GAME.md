# Living Rio as a city game: how to organise and show the data

A design note, December 2026. Nothing here is built yet.

Living Rio is a digital twin, not a simulation. Every number stays real, sourced and dated. What we want from
city-builder games is how they **organise and show** a city's data. A player of one of those games can tell in
seconds what is wrong, where it is, and why.

The note studies three games that do this well: Cities: Skylines (2015), Cities: Skylines II (2023, updated
through December 2026) and TheoTown (phones and PC). It borrows their conventions and none of their names, art
or look. Living Rio keeps its own style.

---

## 1. What the games do

| Mechanism | Cities: Skylines (2015) | Cities: Skylines II | TheoTown | What players had to add with mods |
|---|---|---|---|---|
| **Data views** (one button opens a grid of map overlays) | 19 at launch, 37 with DLC. The city turns flat white and only the measured thing is coloured. Most use red→green ramps; service coverage is painted on the roads (green reached, red not). A side panel shows the legend and a city-wide meter. Some views have tabs (school levels; health vs death care). | About 35. The city turns a neutral colour and data is drawn four ways: **icons** on key objects, **buildings** coloured on a scale, **roads** coloured, **heat maps** on the ground (pollution, density, coverage, wind arrows). The side panel has charts: availability bars, age chart, jobs by education. | An "eye" button opens a list of about 20 views. Each has its own icon and a **one-line plain explanation** ("Nobody wants to live in a noisy area"). The minimap follows the active view. | A dark version of the views ("I can't see anything while in info mode and it hurts my eyes"). |
| **Views open by context** | Picking a service building opens its view. | Same; zoning tools open suitability views. | Laying wires shows powered and unpowered tiles; placing a building previews its reach. | — |
| **Click anything** | A panel per object: building (residents, education, age, jobs), citizen (home and workplace as **links**), service building (upkeep, capacity, vehicles). | The same idea with hover breakdowns ("why is this household unhappy"), **Follow**, a life story per citizen, and capacity bars with the number printed. | One **identical dialog for every tile**. Each influence listed in it is a button that opens that view on the map. | — |
| **Districts** | Painted areas with names floating over the city and icons for their policies. A district panel shows population, ages, land value and building levels. | Districts drawn as polygons. Since Dec 2026: glowing borders, fills that brighten on hover, labels that scale with zoom, clickable markers. Park districts can overlap ordinary ones. | Not much at district level. A region map links neighbouring cities. | Hiding district names: the floating labels clutter the map. |
| **City at a glance** | A bottom bar: money, population with a trend arrow, happiness, demand bars, milestone ring. | The bottom bar keeps demand bars and money. Hotkeys open Economy, City information, Statistics, Transport, Progression. | A thin top strip with name, population, happiness, rank, money and date. **Every number is a button** that opens its detailed tab. | Always-on **vitals strips**: City Vitals Watch, and City Stats then City Monitor for II. A row of small meters, green to red, each opening its view, with sparklines on hover. |
| **Statistics** | One line graph buried in the pause menu ("like your mother experimented with the Excel chart wizard"). | Time-series charts with a time-scale control. | Line graphs with arrows to switch graph and +/− to change the time range. | More City Statistics: 537 series, 10 at once, hover values, date range, **CSV export**. InfoLoom: age histogram, workforce, every demand factor. |
| **Problems** | Icons over buildings, in two stages (warning, then urgent red). **No list**: you hunt the map. | 82 kinds of warning icon. Affected buildings are highlighted. | Icons grouped per building. Each notification has a **location button** that jumps the camera there. | Watch It!: a **problem panel listing every building and road with an issue**. Others hide icons entirely. |
| **News feed** | A bird-themed citizen feed. Some clues, much filler. Players asked to mute it; mods filter or remove it. | The same, with likes. Called spammy, and it sometimes reports problems that do not exist. | Short lines in the citizens' voice ("We would like to have more parks") and phone notifications. | Filters, removal. |
| **Phones** | — | — | Thin bars at the edges, the map takes the rest. Tap, tap, confirm instead of precise drags. Adjustable UI size, side and orientation. | — |

**What the three games agree on:**

1. **One visual language for every view.** Neutral city, one variable in colour, a legend that says in one line what
   you are looking for.
2. **Four ways to draw data:** icons on things, coloured buildings, coloured roads, colour on the ground.
3. **Overview first, then detail.** A vitals strip shows that something is off. One click opens the view showing
   where, and another opens the object panel showing why.
4. **Everything links.** A number opens its view; a row opens its object; an object links to the related ones.
5. **Areas you can name** (districts) are how people talk about a city. They get a panel of their own.

**What players kept fixing:**

- views too bright
- vital signs hidden behind panels
- no list of problems
- weak statistics
- a chatty feed with little signal
- labels piling up on the map

Each of these became a popular mod, and in Cities: Skylines II several later became official features.

## 2. Rules for Living Rio

1. **One view at a time.** The city goes neutral and the view's data takes the colour.
   - The neutral base is the existing "Plain model" in a mid tone, not white. It keeps day and night, and data
     colours stay readable at night.
   - Live vehicles stay visible but muted.
2. **Every view has a legend.** It holds a colour ramp, one plain sentence of explanation, and the **source with
   its date**: "Census 2022", "SMTR, live", "ISP, October 2026".
   - This is where we go beyond the games. A twin mixes data of very different ages.
3. **Colour-blind-safe ramps.**
   - Sequential ramps for amounts.
   - Diverging ramps for "better or worse than the city median".
   - A categorical palette for land use.
   - No red-versus-green-only scales: the games' default excludes many viewers.
4. **A vitals strip that is always on.** Each item is a button that opens its view or panel (TheoTown). Each item is
   green, amber or red against a stated threshold.
5. **A problems list**, with "go there" on every row, rather than icons to hunt for. Map icons appear only above a
   severity threshold and are grouped per place.
6. **The same panel skeleton for everything.**
   - Kind and name, key facts, status, links to related things, actions (Follow, Go there, Show in a view), source
     line.
   - The provenance line Living Rio already has stays.
7. **Neighbourhoods are the districts.** Every bairro has a card. Names appear when zoomed out or when a
   neighbourhood view is on, not everywhere all the time.
8. **Hovering shows the value.** In a view, the cursor reads e.g. "Copacabana · density · 3rd of 162".
9. **Context opens views, it doesn't force them.**
   - Selecting a bus line shows its route and stops.
   - Heavy rain offers the rain view.
   - Opening a neighbourhood offers its census views.
10. **One store of numbers.** The strip, views, cards, city panel and charts all read the same values, so they
    never disagree. Cities: Skylines II shipped a fix in Dec 2026 because its land-value view and panel disagreed.
11. **The feed only speaks for real sources:** agencies, sensors, published records.
    - No invented citizen voices.
    - It can be filtered by topic, and nothing in it is filler.
12. **Every layer can be switched off.** That covers views, icons, labels and the feed (the most popular mod in
    the 2015 game did exactly this).

## 3. The screen

Desktop: today's layout, with three things added.

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ Living Rio  14:32 Thursday · 27 °C, light rain                       [ tools ▸ ] │
│ [Stage 1] [Rain 2 mm/h] [Tide ↑] [Air: good] [⚠ 3] [2,140 moving] [Bikes 61 %]   │  ← vitals strip (new)
│                                                                    ┌───────────┐ │
│                                                                    │ drawer:   │ │
│                       3D city (one view active)                    │ Views ▾   │ │
│                                                                    │ People    │ │
│ ┌──────────────────────┐                                           │ City form │ │
│ │ Activity │ Problems  │  ← feed gains a Problems tab              │ Moving    │ │
│ │ …                    │                                           └───────────┘ │
│ └──────────────────────┘   [■■■■■■■■] People per km² · Census 2022    [ panel ]  │  ← legend (new)
│ 2,140 moving · 26 sources live                                                   │
└──────────────────────────────────────────────────────────────────────────────────┘
```

Phone:
- The tools rail stays across the top.
- The vitals strip scrolls sideways under it.
- Views open as an icon grid.
- Panels become a bottom sheet.
- The legend shrinks to one line above the sheet.
- One tap does each thing; nothing needs a precise drag (the TheoTown lesson).

## 4. Views for Rio

The **How it's drawn** column says which of four ways the view uses:
- **area:** colour on the ground and on the buildings standing on it, per census tract or bairro
- **building:** per building, computed in the shader
- **road:** colour along streets or routes
- **icons:** symbols placed over things

Readiness: ● already in Living Rio · ◐ open data checked, needs a bake or an adapter · ○ needs a key, an
agreement or more research.

| Group | View | What gets colour | How it's drawn | Data, freshness | Ready |
|---|---|---|---|---|---|
| **People** | Population density | people per km² | area (tract) | IBGE Census 2022, tract aggregates | ◐ population and households checked; other 2022 tract variables to confirm |
| | Age | median age, share over 60, share under 15 | area (tract) | Census 2022 (2010 tables certain) | ◐ |
| | Income | household head's income | area (tract) | Census 2010 tract income; 2022 if published | ◐/○ |
| | Social development | IDS by bairro | area (bairro) | IPP, 2010 | ◐ |
| | Favelas | favela and urban-community boundaries | area outline | IBGE 2022 favelas; IPP limits | ◐ |
| **City form** | Building height | storeys or metres | building | IPP survey, already baked | ● data in tiles |
| | Land use | residential, commercial, industrial, parks… | area | already baked into the ground | ● |
| | Green cover | tree canopy | area | Meta/WRI canopy, already baked | ● raster at bake time |
| | Terrain | height above sea | area | IPP LiDAR, already baked | ● |
| **Getting around** | Moving now | live vehicles by mode | icons | SMTR, adsb, AIS, live | ● |
| | Transit reach | walk time to the nearest station or stop | area / road | SMTR GTFS + data.rio stops | ◐ computed at bake time |
| | Service frequency | departures per hour | road (routes) | SMTR GTFS, scheduled | ◐ |
| | Road speeds | observed speed vs free flow | road | TomTom / HERE | ○ key |
| | Bikes | bikes and docks free | icons | Bike Itaú GBFS, live | ● |
| | Ridership | passengers per station | icons | data.rio, monthly | ◐ |
| **Services** | Schools | walk time to a school, seats | area + icons | data.rio (1,590 municipal), INEP census | ◐ |
| | Health | walk time to a clinic, what is open now | area + icons | SMS via data.rio (351 units) | ◐ |
| | Safety | recorded crime per police district | area (CISP) | ISP-RJ, monthly, 1–2 months behind | ◐ published aggregates only |
| **Environment** | Rain now | radar, gauges | area | REDEMET radar (key), Alerta Rio | ○ |
| | Risk | landslide susceptibility, flood zones, sirens | area + icons | GeoRio / Defesa Civil | ◐ |
| | Air | modelled pollution, sensors | area + icons | CAMS, Sensor.Community | ● |
| | Heat | land surface temperature | area | Landsat via Earth Engine | ○ research |
| | Beaches | proper / improper for bathing | icons | INEA bulletins | ○ retest from Brazil |
| **Now** | Problems | alerts, closures, outages | icons | COR, INMET, Águas do Rio, transit | ◐ |
| | Events | what's on today | icons | already in Living Rio | ● |
| | Works | public works sites | road | Prefeitura works map | ◐ licence to confirm |

Not in the games but natural for a twin:
- **"Then and now"**: the same view at another date, either by replaying our own recordings or comparing censuses
  (2010 vs 2022).
- **"Compared with the city"**: a switch that turns any area view into a diverging map around the city median.

## 5. Neighbourhoods (the district layer)

**Rio's own hierarchy:** city → 5 planning areas (AP) → 33 administrative regions (RA) → 162 bairros → census
tracts → buildings. Police districts (CISP) and favela boundaries overlap it. Like Cities: Skylines II's park
districts, they are separate layers that may overlap.

**The neighbourhood card** opens from a click on the ground in an area view, from search, or from the
neighbourhood list:

- **Identity:** name, RA and AP, area.
- **People:**
  - population (2022) and change since 2010
  - density, with its rank ("3rd densest of 162")
  - age mix bar, households
  - income or IDS, labelled with its year
- **Form:**
  - tallest and median building height
  - green cover %
  - land use mix
- **Getting around:**
  - stations and lines inside
  - median walk time to transit
  - bike docks
- **Services:** schools, clinics, the nearest hospital.
- **Risk:** share of the area at high landslide susceptibility; sirens.
- **Now:**
  - buses inside the bairro right now
  - bikes free
  - events today
  - active problems
  - today's weather there
- **Links:** every row opens its view with the neighbourhood outlined. A "compare with" control sets the card beside
  the city average or another bairro.
- **Source line** with each figure's year.

## 6. City panel and statistics

**City panel** (the city's information page). Each figure carries its source and year:
- **People:** population (Census 2022 and the latest IBGE estimate), age pyramid, households, area and density.
- **Economy:** GDP (IBGE municipal GDP), formal jobs (monthly CAGED balance), active companies (CNPJ register).
- **Public money:** the city budget, revenue by source and spending by function (Treasury Siconfi).
- **Services:** schools and students (INEP), health units (CNES), vehicles registered (SENATRAN).

**Statistics** come from two kinds of series:

- **Recorded by Living Rio itself**, minute by minute, from its own history store. Today it already keeps frames,
  events and the environment in SQLite. Series:
  - vehicles moving by mode
  - buses in service
  - aircraft overhead, ships in the bay
  - bikes free
  - temperature, rain, tide, air quality
  - sources online
- **Official series:**
  - population at every census since 1872
  - monthly jobs
  - Rio inflation (IPCA)
  - weekly dengue cases
  - monthly crime by police district
  - monthly ridership

The chart panel lets you:
- pick up to about six series
- read values on hover
- choose a range: day, week, year, all
- download a CSV

A sparkline on each vitals item links into it.

## 7. Problems and headlines

**Problems.** One ranked list of what is wrong right now. Each row has an icon, what, where, since when and the
source, plus **Go there**.
- **Sources:**
  - INMET warnings
  - COR closures and operations
  - water outages
  - transit alerts
  - weather and flood alerts
- **A second tab: "the twin's own problems"**, i.e. sources down or stale. This is honest, and nothing in the
  games resembles it.
- **On the map:** only problems above a severity threshold show an icon, grouped per place.

**Headlines.** The current "City activity" feed, kept factual and filterable by topic. New text sources:
- COR.Rio news
- Prefeitura releases
- the official gazette, via Querido Diário

A neighbourhood filter already exists.

## 8. How to draw it

- **Neutral base:** the existing Plain model uniform (`uPlain`), toned to a mid grey and kept lit by the sun and
  city lights.
- **Area views:** one id texture plus small value textures.
  - Bake once: a raster of census-tract ids over the municipality, e.g. 4096×2048, 16-bit, a few MB compressed.
    Also bake one of bairro ids.
  - A view is then a small texture holding one value per tract (≈13–15 thousand values) and a colour ramp.
  - The ground and building shaders look up id → value → colour. Switching views swaps a texture of a few tens of
    KB.
  - Hover and click read the same id raster on the CPU.
- **Building views:** height and land use need no new data. The building shader already has each building's
  height, and the ground shader already has the land-use material.
- **Road views:** colour the baked route shapes (frequency, ridership). Street speeds wait for a traffic key.
- **Icons:** the existing glyph system in `live/world.ts`, with grouping per place.
- **Night:** data colours are partly emissive so the views read after dark.

## 9. Data plumbing

- **A `stats` bake step** (`tools/stats`, Python; built, census only so far):
  - takes census tracts, people, homes and ages through Evidence (`tracts_2022.sql`), and what Evidence lacks
    (neighbourhood and type of each tract, vacant homes, income) from IBGE's own files
  - writes `web/static/stats/`: the id texture, `tracts.json`, `bairros.json`, `city.json` and a manifest with
    the texture frame, sources and release dates. Legend text and ramps live with the view definitions in
    `web/src/ui/views.ts`
  - registers both sources in `registry/` as `baked`, so the Sources drawer lists them
  - still to add: IPP, GeoRio and data.rio tables (green cover, risk, services)
- **A server endpoint `api/series`:** aggregates the recorded history into the chart series, in cacheable
  five-minute blocks like `api/history`.
- **New live adapters** for problems and headlines: COR feed, INMET CAP, Águas do Rio, Prefeitura feed.

## 10. Build order

1. **Views foundation and neighbourhood cards.** Built (December 2026):
   - The stats bake (Census 2022 tracts and bairros), id texture, the view engine (area, building height,
     land use), legend, hover values.
   - Views: population density, children, older people, median age, people per home, household income,
     empty homes, favelas, building height, land use. Green cover and transit reach are still to come.
   - The neighbourhood card: every figure is a button that shows it on the map, with the city value and rank.
2. **Vitals strip, problems list, city panel.** Built: the strip shows the city's headline figures, buses
   reporting now and alerts in force; the city panel adds what needs attention now (alerts, feeds not reporting)
   and the highest and lowest neighbourhoods for the current view.
3. **Statistics:** `api/series`, the chart panel, CSV.
4. **More views and feeds:**
   - services (schools, health) and risk (landslide, flood, sirens)
   - safety by police district
   - COR, INMET and Prefeitura adapters
5. **Phone pass**, contextual views, road colouring once a traffic key exists.

## 11. Open questions

The first build went with the recommended answers: a muted grey city, census tracts on the map with a switch to
neighbourhoods, English, and no visitor milestones. Each can still change.

1. **Look of the views:** a muted mid-grey city that keeps day and night (recommended), or a flat light
   "blueprint"?
2. **Map grain:** census tracts on the map and bairros in cards and comparisons (recommended), or bairros only
   (simpler, coarser)?
3. **First milestone:** is the list in step 1 right?
4. **Language:** stay English, or Portuguese and English?
5. **Visitor progress** (the games' milestones): leave out, or a light version such as a city history timeline?

## Sources

**Cities: Skylines (2015):**
- [Info views (official wiki)](https://skylines.paradoxwikis.com/Info_views)
- [Districts](https://skylines.paradoxwikis.com/Districts)
- [City Information](https://skylines.paradoxwikis.com/City_Information)
- [Notifications](https://skylines.paradoxwikis.com/Notifications)
- [User manual](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/255710/manuals/CitiesSkylines-UserManual_EN.pdf)
- [Dev Diary 9, Info Views](https://forum.paradoxplaza.com/forum/developer-diary/cities-skylines-dev-diary-9-info-views.833752/)
- [Stevivor review](https://stevivor.com/reviews/review-cities-skylines/)
- Mods: [City Vitals Watch](https://steamcommunity.com/sharedfiles/filedetails/?id=410151616),
  [Watch It!](https://steamcommunity.com/workshop/filedetails/?id=1643902284),
  [More City Statistics](https://steamcommunity.com/workshop/filedetails/?id=2685974449),
  [Toggle It!](https://steamcommunity.com/sharedfiles/filedetails/?id=1764637396),
  [Toggleable Whiteness](https://steamcommunity.com/sharedfiles/filedetails/?id=465318661)

**Cities: Skylines II:**
- [Info views](https://cs2.paradoxwikis.com/Info_views)
- [Districts](https://cs2.paradoxwikis.com/Districts)
- [Economy](https://cs2.paradoxwikis.com/Economy)
- [Notification icons](https://cs2.paradoxwikis.com/Category:Notification_icons)
- [Patch 1.7.0 notes](https://store.steampowered.com/news/app/949230/view/704411368981267655)
- [City Corner #1](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/upcoming-visual-updates)
- [Rock Paper Shotgun review](https://www.rockpapershotgun.com/cities-skylines-2-review)
- Mods: [InfoLoom](https://github.com/Infixo/CS2-InfoLoom), [City Stats](https://github.com/kendallroth/cs2-city-stats)

**TheoTown:**
- [Info views](https://theotowngame.fandom.com/wiki/Info_views)
- [GUI compendium](https://forum.theotown.com/viewtopic.php?p=164287)
- [GUI 1](https://forum.theotown.com/viewtopic.php?t=6688)
- [GUI 2](https://forum.theotown.com/viewtopic.php?t=6697)
- [City API](https://doc.theotown.com/modules/City.html)
- [Steam reviews](https://steamcommunity.com/app/1084020/reviews/?browsefilter=toprated)
- [148Apps review](https://www.148apps.com/theotown/theotown-review/)
