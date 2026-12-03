# Roadmap

## Highest value next

1. **Live rail and ferries.** Ask MetrôRio, VLT Carioca, SuperVia and CCR Barcas for a GTFS-realtime feed or permission to use their
   apps' positions. The lines are already baked and the fleet code already runs trains underground.
2. **A measured tide.** The Marinha's Ilha Fiscal gauge, or the GLOSS station data, would replace the modelled sea level.
3. **Newer building heights.** The IPP survey dates from 2013. Newer towers in Barra, Porto Maravilha and the Zona Oeste could come
   from Overture where it is taller, or from the IPP's 2019 LiDAR surface model if it is published.
4. **More aircraft.** A public ADS-B receiver near Santos Dumont would fill the low approaches over the bay that community
   receivers miss today.
5. **TomTom or HERE keys** (free tiers). Road speeds and incidents; the closure rule already consumes them.

## Look

- Verify the renderer on Safari, Firefox and integrated GPUs.
- More bare granite: OSM maps only part of the rock faces, so some cliffs on Dois Irmãos, Pedra da Gávea and the Tijuca massif
  still read as lawn.
- Favela fabric: denser, smaller and more varied roofs where the IPP marks it, and their own light at night.
- Calçadão patterns on the Copacabana and Ipanema promenades; the Arcos da Lapa as arches rather than a block.
- Anti-aliased ribbons for flight and vessel trails; they are one-pixel lines today.

## Depth

- Bathymetry under Guanabara Bay, and surf on the ocean beaches driven by the marine swell.
- Real street-tree species, if the city publishes a tree inventory, for flowering in season (ipê, flamboyant, jacaranda).
- Bus predictions at stops, vehicle history ribbons, per-route pages.
- The Carnaval calendar: blocos and the Sambódromo parades as scheduled events.
- Sound: an optional ambient mix driven by weather, sea and traffic.

## Breadth

- The Centro de Operações Rio (COR) alert stages and the Alerta Rio rain gauges, if an open feed can be agreed.
- The "not integrated" rows in DATA_SOURCES.md are the queue.

## Engineering

- WebGPU back end once it earns its place.
- Real-device testing on integrated GPUs, iOS and Android.
- Accessibility: the feed, search and panels are keyboard reachable; the scene itself needs a described-list alternative.
- `tools/dev/film.mjs` still holds the upstream's Boston shot list; it needs Rio shots before it can make a preview film.

## Known weaknesses

- Vehicles run one reporting interval behind reality, by design.
- Flight origin and destination come from community schedules and are sometimes wrong.
- Cameras shared by link reopen the view but not the selected object.
- Adapters for keyed services have not run against their live authenticated endpoints.
