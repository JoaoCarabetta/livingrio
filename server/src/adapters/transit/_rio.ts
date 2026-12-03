import { csv, type AdapterContext } from '../../core/adapter.ts';
import { unzip } from './_gtfs.ts';

/** SMTR static GTFS (buses and BRT): route names and colours, and each trip's direction and headsign. */
export const SCHEDULE = 'https://dados.mobilidade.rio/gtfs/schedule';
export interface RioRoute { short: string; long: string; color?: string; text?: string; type: string }
export interface RioStatic { routes: Record<string, RioRoute>; trips: Record<string, [dir: number, headsign: string]> }

let cur: RioStatic | undefined, at = 0, pending: Promise<RioStatic> | undefined;
/** Shared by the bus and BRT adapters; refreshed twice a day. A failed refresh keeps the previous copy. */
export async function rioStatic(ctx: AdapterContext): Promise<RioStatic> {
  if (cur && Date.now() - at < 12 * 3600e3) return cur;
  pending ??= (async () => {
    try {
      const f = unzip(await ctx.buffer(SCHEDULE, { timeoutMs: 120e3, maxBytes: 60e6 }), ['routes.txt', 'trips.txt']);
      const routes: RioStatic['routes'] = {}, trips: RioStatic['trips'] = {};
      for (const r of csv(f['routes.txt'] ?? '')) routes[r.route_id] = {
        short: r.route_short_name, long: r.route_long_name, type: r.route_type,
        color: /^[0-9a-f]{6}$/i.test(r.route_color) ? '#' + r.route_color : undefined, text: /^[0-9a-f]{6}$/i.test(r.route_text_color) ? '#' + r.route_text_color : undefined,
      };
      for (const t of csv(f['trips.txt'] ?? '')) trips[t.trip_id] = [Number(t.direction_id) || 0, t.trip_headsign];
      if (!Object.keys(routes).length) throw new Error('GTFS schedule has no routes');
      cur = { routes, trips }; at = Date.now(); return cur;
    } finally { pending = undefined; }
  })();
  try { return await pending; } catch (e) { if (cur) return cur; throw e; }
}
