import { defineAdapter, ts } from '../../core/adapter.ts';
import { inBounds, type Entity } from '../../../../shared/model.ts';

const BASE = 'https://riodejaneiro.publicbikesystem.net/customer/gbfs/v3.0';
type Info = [id: string, name: string, lat: number, lon: number, capacity: number];
let info: Info[] | undefined, infoAt = 0;
const text = (v: any): string => (Array.isArray(v) ? (v.find((x: any) => x.language === 'pt') ?? v[0])?.text : v) ?? '';
const EBIKE = /^E|BOOST|ICONIC|ASTRO|COSMO/;

/** Bike Itaú (Tembici) docks in Rio, GBFS 3.0. */
export default defineAdapter({
  id: 'bike-rio',
  intervalMs: 60e3,
  async poll(ctx) {
    if (!info || Date.now() - infoAt > 6 * 3600e3) {
      const d = await ctx.json<any>(`${BASE}/station_information`);
      info = d.data.stations.filter((s: any) => !s.is_virtual_station).map((s: any): Info => [s.station_id, text(s.name).replace(/^\d+\s*-\s*/, ''), s.lat, s.lon, s.capacity]); infoAt = Date.now();
    }
    const s = await ctx.json<any>(`${BASE}/station_status`), by = new Map<string, any>(s.data.stations.map((x: any) => [x.station_id, x])), feed = ts(s.last_updated)!;
    const out: Entity[] = [];
    for (const [id, name, lat, lon, capacity] of info!) {
      const x = by.get(id); if (!x || !x.is_installed || !lat || !inBounds(lat, lon)) continue;
      const ebikes = (x.vehicle_types_available ?? []).filter((v: any) => EBIKE.test(v.vehicle_type_id)).reduce((a: number, v: any) => a + (v.count ?? 0), 0);
      const t = ts(x.last_reported) ?? feed, out0 = !x.is_renting && !x.is_returning;
      out.push({
        id: 'bike-rio:' + id, kind: 'bikeshare', source: 'bike-rio', label: name, lat, lon, t, basis: 'observed', expires: Date.now() + 15 * 60e3,
        props: { bikes: x.num_vehicles_available, ebikes, docks: x.num_docks_available, capacity, status: out0 ? 'Out of service' : !x.is_renting ? 'Returns only' : !x.is_returning ? 'Rentals only' : undefined, url: 'https://bikeitau.com.br/rio/' },
      });
    }
    if (!out.length) throw new Error('no Bike Itaú stations in feed');
    ctx.setEntities(out);
  },
});
