import { defineAdapter, plain, ts } from '../../core/adapter.ts';
import { BOUNDS, inBounds, type Entity } from '../../../../shared/model.ts';
import { HOUR } from './_util.ts';

/** Public chargers from Open Charge Map, the crowd-sourced registry (CC BY 4.0). Locations, not live occupancy. */
const ocm = defineAdapter({
  id: 'open-charge-map',
  intervalMs: 12 * HOUR,
  requires: ['OPENCHARGEMAP_API_KEY'],
  async poll(ctx) {
    const d = await ctx.json<any[]>(`https://api.openchargemap.io/v3/poi/?output=json&boundingbox=(${BOUNDS.south},${BOUNDS.west}),(${BOUNDS.north},${BOUNDS.east})&maxresults=700&compact=false&verbose=false&statustypeid=50,10,20`, { headers: { 'x-api-key': ctx.secret('OPENCHARGEMAP_API_KEY')! }, timeoutMs: 60e3 });
    ctx.setEntities(d.filter((s) => inBounds(s.AddressInfo?.Latitude, s.AddressInfo?.Longitude)).map((s): Entity => ({
      id: 'open-charge-map:' + s.ID, kind: 'ev', source: 'open-charge-map', basis: 'observed', label: plain(s.AddressInfo.Title, 60), lat: s.AddressInfo.Latitude, lon: s.AddressInfo.Longitude, t: ts(s.DateLastVerified) ?? ts(s.DateLastStatusUpdate) ?? Date.now(),
      props: { network: s.OperatorInfo?.Title, ports: s.NumberOfPoints ?? undefined, kW: Math.max(0, ...(s.Connections ?? []).map((c: any) => c.PowerKW ?? 0)) || undefined, status: s.StatusType?.Title, attribution: 'Open Charge Map, CC BY 4.0' },
    })));
  },
});
export default [ocm];
