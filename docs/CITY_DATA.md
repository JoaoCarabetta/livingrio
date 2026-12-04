# Everything we can get about Rio

A catalogue of the data about Rio de Janeiro that Living Rio uses today, could add, or cannot use, and why.
Researched and checked on **4 December 2026**: endpoints were called from a cloud container with a generic
User-Agent. That container is **outside Brazil**, so a few `.rio` / `.rj.gov.br` hosts that refused it may still
work from a Brazilian server (see [Retest from Brazil](#retest-from-brazil)).

The project's rules still apply to everything below ([ADAPTERS.md](ADAPTERS.md)): documented or clearly public
endpoints only, within their terms; no logins, bot walls, private app APIs or extracted keys; nothing personal.

**Fit:** ★ add next · ◐ worth it with work or a decision · ○ context only · ✗ not usable.
**Access:** open · free key · approval (sign-up reviewed by the provider) · partnership · paid · none.

## At a glance

| | Count |
|---|---|
| Sources already in Living Rio | 53 (26 working, 1 failing, 11 waiting for a key, 9 baked into the city, 6 with no feed) |
| New sources checked | about 120 |
| Ready to add, no key | 30 or so (★ below) |
| Exist but not usable (private, login, bot wall, terms) | about 25 |

### The 15 best additions

| # | Data | Why | Access |
|---|---|---|---|
| 1 | **VLT trams, live** (SMTR ITS API) | First public live tram feed; the registry still says "unavailable" | open |
| 2 | **Weather radar** (REDEMET, Pico do Couto) | The app's radar layer has been empty since the Boston→Rio switch | free key |
| 3 | **City stage 1–5 and heat level** (COR.Rio) | The city's own one-word status, shown on cor.rio | open, ask COR |
| 4 | **COR.Rio news feed** | Stage changes, tunnel and road closures, special operations, several a day | open |
| 5 | **INMET severe-weather warnings** (CAP) | Official warnings with polygons | open |
| 6 | **Measured tide, Guanabara Bay** (IOC, Niterói gauge) | Replaces the missing Ilha Fiscal gauge with a real one | open |
| 7 | **Bay buoys** (SiMCosta RJ-4, Ilha do Pai) | Measured water temperature, salinity, waves, currents at the bay mouth | open (key requested by docs) |
| 8 | **Flights scheduled today at GIG and SDU** (ANAC SIROS) | Departures/arrivals board; legal origin/destination for aircraft | open |
| 9 | **Cruise ships at Píer Mauá** | Ship name and berth times months ahead; match to AIS | open |
| 10 | **Ship movements, port of Rio** (PortosRio) | Today's arrivals, departures and berths | open (HTML) |
| 11 | **Fire hotspots** (INPE Queimadas) | Every 10 min; dry-season fires in Tijuca and Pedra Branca | open |
| 12 | **Satellite clouds** (NASA GIBS, GOES-East) | A real cloud layer every 10 min | open |
| 13 | **Dengue / chikungunya alert level** (InfoDengue) | Weekly city health badge, no personal data | open |
| 14 | **Football at Maracanã, Nilton Santos, São Januário** (football-data.org) | Match days drive crowds and traffic | free key |
| 15 | **Water supply outages** (Águas do Rio RSS) | Several notices a day | open |

---

## 1. What Living Rio already has

From [DATA_SOURCES.md](../DATA_SOURCES.md) and the live server (`/api/sources`) on 4 December 2026.

**Working (26):** live aircraft (adsb.fi/adsb.lol) · Rio buses and BRT, live (SMTR) · Bike Itaú docks (GBFS) ·
ships (Open Waters AIS) · METAR weather at SDU/GIG · current weather · 48 h forecast (Open-Meteo) · modelled air
quality and UV (CAMS) · Sensor.Community · modelled tide and waves (Open-Meteo Marine) · earthquakes (USGS) ·
seismic stations (IRIS) · weather balloons (SondeHub) · space weather (NOAA SWPC) · asteroid close approaches
(JPL) · moon, planets and meteor showers (computed) · satellites overhead (CelesTrak) · Argo floats · wildlife
(iNaturalist) · internet probes (RIPE Atlas) · routing visibility (RIPEstat) · data centres (PeeringDB) ·
shortwave conditions (WSPR) · OpenStreetMap edits · Wikipedia (pt) edits.

**Failing (1):** sea surface temperature (NASA MUR via NOAA CoastWatch): `fetch failed`.

**Waiting for a key (11):** TomTom flow and incidents (`TOMTOM_API_KEY`) · HERE flow and incidents
(`HERE_API_KEY`) · PurpleAir · OpenAQ · Open Charge Map · eBird · Cloudflare Radar · aisstream.io (shuts down
31 Dec 2026) · AISHub.

**Baked into the 3D city (9):** IPP buildings (2013 survey), IPP 2019 LiDAR terrain, IPP neighbourhood limits,
SMTR GTFS, OpenStreetMap, Overture buildings and water, Terrarium terrain, Meta canopy height.

**No public feed (6):** MetrôRio, SuperVia (now TrensRJ), VLT (**now available, see Mobility**), CCR Barcas (now
Barcas Rio), Ilha Fiscal tide gauge (**a nearby gauge is now available, see Sea**), INMET stations (needs a token).

**Chosen, not built yet:** public webcams via the Windy Webcams API (free key; images must load straight from
Windy with the "Webcams provided by windy.com" credit). Rio's own COR.Rio cameras have no open feed: the official
app streams them as video through a private interface that refuses viewers outside Brazil.

---

## 2. Catalogue by theme

### Mobility and transport

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| **Live vehicle positions: buses (incl. new Sistema RIO), BRT and VLT trams** | SMTR / MOBI-Rio ITS API — `its.mobilidade.rio/v1/geolocalizacao/veiculos` ([docs](https://its.mobilidade.rio/docs)) | Vehicle id, mode, line, direction, lat/lon, speed and heading (none for VLT), GTFS ids; one-minute windows, cursor pages of 5,000 | live | open, 5 req/s | 200. One minute: 3,471 buses, 861 BRT, 22 trams. `?modo=vlt` works | ★ CC BY 4.0, beta. Deduplicate trams by `id_veiculo` |
| Scheduled flights per day, GIG and SDU | ANAC SIROS — `sas.anac.gov.br/sas/siros_api/api/voos?dataReferencia=DDMMAAAA` | Airline, flight, aircraft type, seats, origin/destination, planned times | daily schedule | open | 200; 552 legs touching Rio on 4 Dec | ★ licence not stated |
| Cruise ship calls | Píer Mauá — iCal `piermaua.rio/eventos/?ical=1`, REST `/wp-json/tribe/events/v1/events` | Ship name, berth start/end, months ahead | scheduled | open | 200; MSC Splendida, MSC Divina… | ★ terms not stated |
| Ship movement schedule (pré-pauta), ports of Rio, Niterói, Itaguaí, Angra | PortosRio — [programação de navios](https://www.portosrio.gov.br/pt-br/portos/programacao-de-navios) | Time, IMO, ship, entry/exit, berth, agent, draught | today + days ahead | open (HTML table) | 200, about 56 rows | ★ fragile to parse |
| Bike lane network | IPP / CET-Rio via data.rio (pgeo3 `Rede_Cicloviária_do_Rio`) | 576 lane segments, type, name | static | open | 200 | ★ bake |
| Bus stops, BRS lanes, BRT/VLT/metro/rail/ferry stations, cable cars | SMTR / IPP via data.rio (pgeo3 `Transporte_publico`, 20 layers) | Geometry and names; 7,612 stops | static | open | 200 | ★ bake, CC BY 4.0 |
| Heliports and helidecks | ANAC open data (`Helipontos.csv`) | Code, name, lat/lon, elevation, day/night | static (daily file) | open | 200, 184 in RJ state | ★ bake |
| COR news: closures, stage changes, operations | COR.Rio — `cor.rio/feed/` | Titles and text, several a day | near-real-time | open | 200 | ◐ text only; match place names |
| COR incidents (flooding, crashes, potholes) | COR via BigQuery `datario.adm_cor_comando.ocorrencias` | Type, severity, status, bairro, lat/lon since 2015 | daily | free key (Google Cloud) | not queried; `api.dados.rio` returns 503 | ◐ licence CC BY-ND 3.0: ask IplanRio |
| Jams and alerts | Waze for Cities | Incidents with geometry, every 2 min | live | partnership (COR is a partner) | programme page only | ◐ best incident source, by agreement |
| Ponte Rio–Niterói and Dutra traffic counts | ANTT open data (`volume-sat`, `volume-radar`, toll plazas) | Per counter, lane, class, speed band | monthly, ~5 weeks behind | open | 200, Ponte counters to 28 Oct | ◐ typical-day curves, CC BY |
| Actual flights and delays (VRA) | ANAC | Planned vs actual, cancellations | monthly | open | 200 (Oct 2026 posted) | ○ history |
| Historical bus/BRT GPS | SMTR via BigQuery `rj-smtr` | Per-minute positions since 2021 | daily load | free key (Google Cloud) | not queried | ○ replay only, CC BY-ND 3.0 |
| Ridership: metro, VLT, BRT, ferries, airports, port | IPP via data.rio | Monthly/annual by station | periodic | open | catalogue 200 | ○ sizes crowds |
| Vehicle fleet by type, fuel, colour | SENATRAN | Monthly spreadsheets | monthly | open | 200 (Oct 2026) | ○ realistic car mix |
| Crashes on federal highways | PRF; ANTT (concessions) | Date, km, type, lat/lon | yearly / monthly | open | 200 | ○ aggregated hotspots |
| NOTAMs (runway closures) | DECEA AISWEB | NOTAM text and validity | live | free key | 200 (key required) | ○ |
| Live gates, delays | AeroDataBox, aviationstack, FlightAware | Status, gates | live | paid | not called | ○ |
| Airport departures from ADS-B | OpenSky | First/last seen per airport | previous day | free account | host unreachable here | ○ redundant |
| Callsign routes | adsbdb.com | Origin/destination | lookup | open | 200 | ✗ terms forbid republishing; use ANAC |
| Metro trains and line status | MetrôRio (`ondeestameutrem` app API) | Live trains, line status | live | none | not called | ✗ private API with an embedded token: ask MetrôRio |
| Airport boards | RIOgaleão, Infraero | Gates, status | live | none | private web backends | ✗ use ANAC |
| Bridge conditions | Ecovias Ponte | Speed per segment | live | none | 403 Akamai | ✗ bot wall; TomTom/HERE cover it |
| CET-Rio closures pages | prefeitura.rio/cet-rio | Articles | text | none from here | firewall | ✗ COR feed republishes most |
| Commuter trains | TrensRJ (replaced SuperVia 29 May 2026) | — | — | none | content site only | ✗ |
| Ferries | Barcas Rio (replaced CCR Barcas 2025) | — | — | none | — | ✗ AIS only |
| Highway cameras (Dutra) | RioSP / Motiva | HLS video, 2 cameras in RJ | live | page only | 200 | ✗ far from the city, no terms |
| Bus arrival predictions, GTFS-RT alerts | SMTR | — | — | none | not published | ✗ estimate from GPS + GTFS |
| Uber Movement; scooters; taxis; parking | — | — | — | none | Uber Movement shut down | ✗ |

### Weather, hazards and environment

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| **Weather radar** | REDEMET / DECEA — `api-redemet.decea.mil.br/produtos/radar/maxcappi?area=pc` | PNG with bounds, CAPPI levels, ~10 min | near-real-time | free key | 401 without key (exists) | ★ fills the empty radar layer |
| City operational stage (1–5) | COR.Rio — `appcor.cor-rio.work/estagio_cidade` | Stage, colour, message, start | live | open (called by cor.rio's homepage; no terms) | 200 `Estágio 1` | ★ ask COR to confirm use |
| Heat protocol level (1–5) | COR.Rio — `appcor.cor-rio.work/calor_api?formato=texto` | `"calor 1"` | live | as above | 200 | ★ ask COR |
| Severe-weather warnings (CAP) | INMET — `apiprevmet3.inmet.gov.br/avisos/rss`, `/avisos/ativos` | Event, severity, onset/expiry, polygon | live | open, public domain | 200, 73 items | ★ |
| Satellite clouds (GOES-East IR, GeoColor) | NASA GIBS WMS/WMTS | Images every 10 min | near-real-time | open | 200 PNG for the Rio box | ★ |
| Fire hotspots | INPE Queimadas (10-min CSV) | lat, lon, satellite, time | near-real-time | open | 200 | ★ cite INPE |
| Sirens, Alerta Rio stations, rain zones, landslide susceptibility | Defesa Civil / GeoRio (pgeo3) | 163 sirens, 33 stations, 33 zones, susceptibility map | static | open | 200 | ★ bake |
| Rain gauges, 15 min (33 stations) | Alerta Rio — `alertario.rio.rj.gov.br/upload/xml/Chuvas.xml` | Rain 5 min to 96 h; 8 met stations | live | undocumented static file | 200 once, then "Request Rejected" (firewall) | ◐ retest from Brazil and ask COR |
| Official forecast, UV, waves | CPTEC/INPE XML (city 241) | 4-day forecast, UV, wave forecast | daily | open, cite CPTEC/INPE | 200 | ◐ overlaps Open-Meteo |
| Global radar composite | RainViewer | Tiles every 10 min | near-real-time | open | 200, echoes over Rio | ◐ "personal and educational use" terms |
| Lightning | NOAA GOES-19 GLM on AWS | NetCDF every 20 s | near-real-time | open | 200 listing | ◐ needs NetCDF parsing |
| Rain gauges (~30 in Rio) | CEMADEN PED | 1–96 h totals | near-real-time | free key (registration) | PED 200 | ◐ |
| INMET stations (Forte de Copacabana, Jacarepaguá, Vila Militar, Marambaia) | INMET `apitempo` | Hourly observations | near-real-time | free key (token by email) | list 200, data 204 without token | ◐ |
| Grid load and reservoir storage (Paraíba do Sul → Guandu) | ONS open data | Hourly MW; daily reservoir % | ~2-day lag | open, CC BY | 200 | ○ |
| Fire hotspots (NASA) | FIRMS | VIIRS/MODIS | near-real-time | free key | endpoint exists | ○ duplicates INPE |
| Optical imagery | Sentinel-2 (CDSE / Element84 STAC) | Scenes every ~5 days | periodic | open | 200 | ○ |
| Climate data lake (Alerta Rio, CEMADEN, Websirene rain, INMET) | Escritório de Dados BigQuery `datario` | History tables | daily | free key (Google Cloud) | metadata 200 | ○ backfill |
| Beach water quality | INEA bulletins | Proper/improper per point | twice weekly | open (PDF) | unreachable from here | ◐ retest from Brazil |
| River levels; state air stations | INEA Alerta de Cheias | Telemetry | live | ? | 503 / reset | ◐ retest from Brazil |
| River telemetry | ANA HidroWebService | Levels, flow | near-real-time | free key | timed out | ○ retest |
| City air quality (MonitorAr) | SMAC / MMA | Daily index ends 2024-12-31 | historical | open | 200 | ✗ no live feed; keep CAMS |
| Alerta Rio pages (Sumaré radar, landslide risk) | Alerta Rio | Images, risk | live | none from here | firewall / bot wall | ✗ for now |
| Siren activations | Websirene | Triggers | live | login | login page | ✗ |
| Lightning (crowd) | Blitzortung | Strikes | live | station operators only | — | ✗ |
| Tide tables, PNBOIA buoys | Marinha CHM | — | — | none | Cloudflare bot wall | ✗ |
| Pollen, noise, coral stations | — | — | — | none | — | ✗ |

### Sea and bay

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| **Measured tide, Guanabara Bay** | IOC Sea Level Monitoring, station `dhnn` (Niterói radar gauge) | 1-minute sea level, arbitrary zero | live | open, cite VLIZ/IOC | 200, 1,055 points today | ★ replaces the missing Ilha Fiscal gauge |
| **Bay buoys** | SiMCosta (FURG/UFRJ): RJ-4 at the bay entrance; Ilha do Pai; DHN Niterói | Water temperature, salinity, wind, currents, waves; 10–30 min | live | docs ask for an `x-api-key` (answered without) | 200, 58 stations, 10 in RJ | ★ credit SiMCosta; not for navigation |
| Ocean model | Copernicus Marine | Currents, chlorophyll | periodic | free account | not checked | ○ |

### Civic life and public safety

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| COR.Rio news (also in Mobility) | `cor.rio/feed/` | Stage changes, operations, weather | near-real-time | open | 200 | ★ |
| City hall news | `prefeitura.rio/feed/` | Official releases | near-real-time | open | 200 | ★ |
| Official gazette, full text | Querido Diário API (territory 3304557) | Editions and full-text search: closures, authorised events | daily, with gaps | open | 200, 6,408 editions | ★ topic/place/time only, never names |
| Crime by police district | ISP-RJ `BaseDPEvolucaoMensalCisp.csv` + CISP boundaries | 65 indicators per district per month | monthly, 1–2 months lag | open | 200, latest Oct 2026 | ★ `historical`; already aggregated |
| Public holidays | BrasilAPI `feriados` | National holidays | annual | open | 200 | ★ add São Sebastião (20 Jan) and São Jorge (23 Apr) by hand |
| Shootings | Fogo Cruzado API v2 | Date, lat/lon, bairro, police action | near-real-time | approval | 401 (credentials needed) | ◐ delay, snap to bairro, drop victim fields |
| 1746 service requests | BigQuery `datario.administracao_servicos_publicos.chamado_1746` | Type (street lights, potholes…), status, bairro since 2011 | daily | free key (Google Cloud) | not queried | ◐ CC BY-ND 3.0; drop door numbers |
| Rio open-data API | `api.dados.rio` v1/v2 | Formerly COR occurrences etc. | — | — | 503 everywhere | ◐ ask IplanRio |
| Election results 2026 | TSE open data | By zone and polling place | static | open, CC BY | 200 | ○ |
| City council | Câmara Municipal | Bills, sessions | periodic | ? | unreachable from here | ○ retest |
| Spending, contracts | Rio Transparente, ContasRio, PNCP | Contracts, payments | periodic | ? | firewall / timeout | ○ retest |
| Social posts | Bluesky, Mastodon | No geotags | — | — | — | ✗ privacy |

### Health

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| Dengue, chikungunya, zika | InfoDengue API (geocode 3304557) | Cases, nowcast, Rt, alert level 1–4 | weekly | open | 200 | ★ |
| Municipal health units | SMS via data.rio (ArcGIS) | 351 units, type, opening hours | static | open, CC BY 4.0 | 200 | ★ "open now" layer |
| National facility register | CNES API | Establishments | static | open | unreachable from here | ○ use data.rio |
| Epidemiology panels, ER waiting times | EpiRio, RIOSAÚDE | Panels and PDFs only | — | none | no API | ✗ |

### Culture, sport and events

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| Brasileirão fixtures and results | football-data.org (`BSA`) | Teams, kickoff, score, table | scheduled + delayed | free key | 403 without key | ★ map home teams to stadiums |
| Museums, theatres, stadiums, cinemas | Wikidata SPARQL | 120 museums, 90 cinemas, 13 theatres, 18 stadiums with coordinates | static | open, CC0 | 200 | ★ |
| Cinemas | Ancine open data | 219 active screens in 49 complexes | static | open | 200 | ★ no showtimes anywhere open |
| Live scores incl. Carioca and Copa do Brasil | API-Football | Fixtures, live scores | live | free key (100/day) | 403 without key | ◐ |
| Football events with venues | TheSportsDB | Events, scores | near-real-time | test key thin; premium paid | 200 | ○ |
| Cultural spaces and events | Mapa da Cultura (MinC) | 131 spaces, few events | static / scheduled | open | 200 | ○ thin for Rio |
| Carnival parades | Riotur / carnavalderua.rio, Liesa | 462 authorised parades (2026) | annual | none (app only) | unreachable | ◐ curate yearly, or from the Diário Oficial |
| City events agenda | Riotur | — | — | none | no events feed | ✗ |
| Tickets | Sympla, Eventim, Ingresso.com | — | — | organiser-only / partner | 401 | ✗ |
| Museum registry | Ibram Museus BR | — | — | open | TLS broken | ✗ use Wikidata |

### News

| Data | Provider | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|
| G1 Rio | `g1.globo.com/dynamo/rj/rio-de-janeiro/rss2.xml` | near-real-time | open feed | 200, ~94 items | ◐ headline and link; crime stories need the delay rule |
| Veja Rio, The Rio Times, Agência Brasil | RSS | near-real-time | open | 200 each | ◐ |
| GDELT DOC 2.0 | API | 15 min | open (1 req / 5 s) | 429 then timeout | ○ news intensity |
| O Globo, Extra, O Dia | RSS | — | — | dead or stale | ✗ |

### Infrastructure and utilities

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| Water supply outages | Águas do Rio — `aguasdorio.com.br/feed/` (category Comunicados) | Outage and normalisation notices | several a day | open | 200 | ★ place names from text |
| Public works sites | Prefeitura (pgeo3 `Mapa_de_Obras_CGO`) | 149 works, 2,564 street segments | ~weekly | open | 200 | ◐ not on data.rio: confirm licence |
| Grid load interruptions (Light, Enel Rio) | ONS `INTERRUPCAO_CARGA.csv` | Event time, MW cut, duration | daily, after the fact | open, CC BY | 200 | ○ |
| Live power outages | Light outage map; ANEEL RADAR | Customers without power | live | none | private backend / Power BI | ✗ ask Light or ANEEL |
| Fuel prices by station | ANP weekly CSV | 102 Rio stations, price, brand | weekly | open | 200 | ◐ geocode by CEP |
| Cell sites | Anatel (Mosaico) | Station, technology, azimuth | periodic | open | 200 form | ○ |
| Broadband, internet speeds | Anatel; Ookla open data | Accesses; tile speeds | monthly / quarterly | open | 200 | ○ Ookla is CC BY-NC-SA |
| Distributed solar | ANEEL open data | Installations by municipality | periodic | open | unreachable from here | ◐ retest |
| Comlurb routes, WiFi.Rio points, Rioluz lamps, tree census | — | — | — | none found | — | ✗ |

### Internet

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| IX.br Rio health and incidents | `status.ix.br/api/v1/components` (ids 4, 5, 6) | Fabric, route servers, looking glass; incidents | live | open | 200, all operational | ★ |
| Internet outage signal, RJ state | IODA (region 499) | Probing, BGP, telescope; alerts | 5–10 min | open | 200 | ★ cite IODA |
| Submarine cables landing in Rio | TeleGeography | 8 cables: AMX-1, Brazilian Festoon, BRUSA, GlobeNet, Junior, Malbec, SAm-1, SAC | static | open, CC BY-SA with credit | 200 | ★ offshore lines |
| Rio IXPs and data centres | PeeringDB (already integrated) | IX.br Rio (535 networks), Equinix RJ1/RJ2, Ascenty, GlobeNet landing station | static | open | 200 | ★ only the Boston name needs fixing |
| Routing visibility of Rio networks | RIPEstat (already integrated for RNP) | Add Oi AS7738, Embratel AS4230 | ~8 h | open | 200 | ★ |
| IX.br Rio traffic | ix.br graphs | PNG only | near-real-time | open | 200 | ○ no numbers |

### Economy, property and population

| Data | Provider | What it gives | Freshness | Access | Checked 4 Dec | Fit |
|---|---|---|---|---|---|---|
| Inflation, population, GDP | IBGE SIDRA | IPCA/IPCA-15 for Rio; 6,731,133 people (2026); GDP R$418.5 bn (2023) | monthly / annual | open | 200 | ★ ticker |
| Census 2022 by tract | IBGE | Population, households, income | static | open | 200 | ★ density layer |
| Businesses opened (ISS) | SMF via data.rio | Establishments opened per street/bairro, by activity | monthly | open, CC BY 4.0 | 200 | ★ |
| Property sales (ITBI), register (IPTU) | SMF via data.rio | Sales count, mean value, area per street | monthly / yearly | open, CC BY 4.0 | 200 | ★ |
| Schools, Ecopontos, praças | SME, Comlurb via pgeo3 | 1,590 schools, 128 Ecopontos | static | open | 200 | ○ overlaps OSM |
| Exchange rate, Selic | Banco Central SGS / PTAX | Daily | daily | open | 200 | ○ |
| Company register | Receita Federal CNPJ dumps | Every company, opening date, activity | monthly | open | 200 | ○ tens of GB; bairro counts only (names and MEI addresses) |
| Property prices | FipeZap | Sale and rent index | monthly | open download | 200 | ○ terms unclear |
| Formal jobs (CAGED) | MTE | By municipality | monthly | open | not reached | ○ |
| Hotel occupancy | HotéisRIO / ABIH | Press releases only | — | none | — | ✗ |

### Open-data portals (where to look for more)

| Portal | What is there | Checked 4 Dec |
|---|---|---|
| [data.rio](https://www.data.rio/) (IPP, ArcGIS Hub) | 2,063 items, 219 with live ArcGIS endpoints: favelas 1999–2022, land use, zoning, drainage, bus stops, social development index, Census by bairro | 200 (DCAT feed, search API) |
| pgeo3.rio.rj.gov.br (city ArcGIS server) | Layers not all catalogued on data.rio (public works, sirens, schools) | 200 |
| BigQuery `datario` / `rj-smtr` (Escritório de Dados) | 1746, COR incidents, GPS history, climate lake; needs a Google Cloud project; mostly CC BY-ND 3.0 | not queried |
| dadosabertos.rj.gov.br (state CKAN) | 1,157 datasets, mostly state-level | 200 |
| dados.gov.br | Federal catalogue (Anatel, ANEEL…) | 401 without a gov.br key |
| Base dos Dados | BigQuery mirrors of ISP, CNES, TSE, INEP | 200 |

---

## 3. Fixes found in the current app

1. **The radar layer is empty.** The Boston version drew the Iowa Mesonet NEXRAD composite; that adapter was removed
   in the Rio switch (commit `54462ed`), but the "Precipitation radar" layer and the image relay still expect an
   env `radar` value. REDEMET (free key) or RainViewer (no key, personal/educational terms) can fill it.
2. **VLT is no longer unavailable:** live trams are in the SMTR ITS API (above). Sistema RIO buses are there too.
3. **Boston leftovers:** `registry/science.json` still says "Campus network visibility" and "Data centers and the
   cable landing at Lynn", and the Cloudflare outage title falls back to `'Massachusetts'` in
   `server/src/adapters/science/network.ts`.
4. **Operators renamed:** SuperVia → TrensRJ (29 May 2026), CCR Barcas → Barcas Rio (2025), CCR → Motiva.
5. **The SMTR GTFS expires on 31 December 2026.** Watch for the 2027 feed, or buses lose their shapes.
6. **Sea surface temperature is failing** (`fetch failed` from NOAA CoastWatch).
7. **Bike Itaú licence:** MobilityData lists the GBFS feed as CC BY 4.0; the registry says "terms not stated".
8. **aisstream.io shuts down on 31 December 2026.**

## 4. Retest from Brazil

These refused or timed out from a container outside Brazil, which often means a geographic or firewall block rather
than no data: Alerta Rio (pages and rain XML), INEA (beach and river data), ANA, ANEEL open data, CNES API, Câmara
Municipal, Rio Transparente, ContasRio, PNCP, ANTAQ, SMDU permits, `prefeitura.rio` sub-sites, Infraero.
`api.dados.rio` returned a genuine 503 from its own server.

## 5. Who to ask

| Ask | For |
|---|---|
| COR.Rio | Permission to show the stage and heat endpoints and the Alerta Rio XML; a Waze for Cities data share; camera stills |
| IplanRio / Escritório de Dados | Whether `api.dados.rio` comes back; whether CC BY-ND allows showing 1746 and COR aggregates |
| MetrôRio | Access to live trains (`ondeestameutrem`) |
| Light / ANEEL | A live outage feed |
| Fogo Cruzado | API approval |
| INMET | Station data token (by email) |
| SiMCosta | An API key, as their docs request |
| FIPE | Terms for the FipeZap index |
