import { defineAdapter } from '../../core/adapter.ts';
import { inBounds, type Entity, type EntityKind } from '../../../../shared/model.ts';
import { vehiclePositions } from './_gtfs.ts';
import { rioStatic } from './_rio.ts';

const RT = 'https://dados.mobilidade.rio/gtfs/realtime';

/** One GTFS-realtime VehiclePositions feed from SMTR's Mobilidade Rio (beta, CC BY 4.0). Speeds arrive in m/s. */
function feed(id: string, path: string, kind: EntityKind, label: (short: string) => string, fallback: string) {
  return defineAdapter({
    id,
    // the feed is cached for 10 s upstream and capped at 60 requests a minute per client
    intervalMs: 15e3,
    staleAfterMs: 120e3,
    async poll(ctx) {
      const [buf, st] = await Promise.all([ctx.buffer(`${RT}/${path}/vehicle-positions`, { maxBytes: 8e6 }), rioStatic(ctx).catch(() => undefined)]);
      const d = vehiclePositions(buf), now = Date.now(), out: Entity[] = [];
      for (const v of d.vehicles) {
        const t = v.t ?? d.t; if (!t || now - t > 10 * 60e3 || !inBounds(v.lat, v.lon) || !v.id) continue;
        const r = v.route ? st?.routes[v.route] : undefined, trip = v.trip ? st?.trips[v.trip] : undefined;
        const short = r?.short || v.route || '';
        out.push({
          id: `${id}:${v.id}`, kind, source: id, basis: 'observed', label: short ? label(short) : fallback,
          lat: v.lat, lon: v.lon, heading: v.bearing, speed: v.speed != null && v.speed >= 0 && v.speed < 40 ? v.speed : undefined, t,
          expires: now + 5 * 60e3,
          props: { route: v.route, name: r?.long, color: r?.color ?? (kind === 'silverline' ? '#4A86E8' : '#FFC72C'), textColor: r?.text, to: trip?.[1] || undefined, dir: trip?.[0], vehicle: v.id },
        });
      }
      if (!out.length) throw new Error(`no ${id} vehicles in feed`);
      ctx.setEntities(out);
    },
  });
}

export default [
  feed('rio-buses', 'onibus', 'bus', (s) => `Route ${s}`, 'Bus'),
  feed('rio-brt', 'brt', 'silverline', (s) => `BRT ${s}`, 'BRT'),
];
