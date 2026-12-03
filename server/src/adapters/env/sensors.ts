import { defineAdapter, ts, MPS_PER_KNOT } from '../../core/adapter.ts';
import { BOUNDS, inBounds, type Entity } from '../../../../shared/model.ts';
import { readings } from './_readings.ts';

const asos = defineAdapter({
  id: 'asos',
  intervalMs: 10 * 60e3,
  async poll(ctx) {
    const d = await ctx.json(`https://aviationweather.gov/api/data/metar?bbox=${BOUNDS.south},${BOUNDS.west},${BOUNDS.north},${BOUNDS.east}&format=json`), out: Entity[] = [];
    for (const m of d ?? []) {
      const t = ts(m.obsTime); if (!t || Date.now() - t > 3 * 3600e3) continue;
      const base = (m.clouds ?? []).find((c: any) => /BKN|OVC|VV/.test(c.cover))?.base, vis = /^[\d.]+/.exec(String(m.visib ?? ''))?.[0];
      out.push({
        id: 'asos:' + m.icaoId, kind: 'sensor', source: 'asos', basis: 'observed', label: `${String(m.name).split(',')[0].replace(/ (Intl|Arpt|Fld)\b/g, (x) => ({ ' Intl': ' Airport', ' Arpt': ' Airport', ' Fld': ' Field' }[x] ?? x))} weather station`, lat: m.lat, lon: m.lon, t,
        props: { readings: readings([['Temperature', m.temp, '°C'], ['Dew point', m.dewp, '°C'], ['Wind', m.wspd == null ? undefined : m.wspd * MPS_PER_KNOT, 'm/s'], ['Gust', m.wgst == null ? undefined : m.wgst * MPS_PER_KNOT, 'm/s'], ['Wind from', typeof m.wdir === 'number' ? m.wdir : undefined, '°'], ['Pressure', m.altim ?? m.slp, 'hPa'], ['Visibility', vis ? (+vis >= 100 ? +vis / 1000 : +vis * 1.609344) : undefined, 'km'], ['Ceiling', base == null ? undefined : base * 0.3048, 'm']]), status: m.fltCat, raw: m.rawOb },
      });
    }
    if (!out.length) throw new Error('no METARs in bounds');
    ctx.setEntities(out);
  },
});

const sensorCommunity = defineAdapter({
  id: 'sensor-community',
  intervalMs: 5 * 60e3,
  async poll(ctx) {
    const d = await ctx.json<any[]>('https://data.sensor.community/airrohr/v1/filter/area=-22.93,-43.38,45', { timeoutMs: 30000 });
    const NAME: Record<string, [string, string, number]> = { P1: ['PM10', 'µg/m³', 1], P2: ['PM2.5', 'µg/m³', 1], temperature: ['Temperature', '°C', 1], humidity: ['Humidity', '%', 1], pressure_at_sealevel: ['Pressure', 'hPa', 0.01], noise_LAeq: ['Noise', 'dB(A)', 1] };
    const by = new Map<string, { lat: number; lon: number; t: number; rows: Map<string, [string, number, string]> }>();
    for (const s of d.sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1))) {
      const lat = +s.location.latitude, lon = +s.location.longitude, t = Date.parse(s.timestamp.replace(' ', 'T') + 'Z'); if (s.location.indoor || !inBounds(lat, lon, 0.02)) continue;
      const e = by.get(s.location.id) ?? { lat, lon, t, rows: new Map() }; e.t = Math.max(e.t, t);
      for (const v of s.sensordatavalues) { const n = NAME[v.value_type]; if (n && Number.isFinite(+v.value)) e.rows.set(n[0], [n[0], +v.value * n[2], n[1]]); }
      by.set(s.location.id, e);
    }
    // an empty list is a truthful answer: there are very few of these in Rio
    ctx.setEntities([...by].map(([id, e]): Entity => ({ id: 'sensor-community:' + id, kind: 'sensor', source: 'sensor-community', basis: 'observed', label: 'Community air sensor', lat: e.lat, lon: e.lon, t: e.t, props: { readings: readings([...e.rows.values()]), status: 'Sensor.Community (location rounded by provider)' } })));
  },
});

/** Keyed networks. Each is dormant until its key exists. Shapes follow the providers' published API docs. */
const purpleair = defineAdapter({
  id: 'purpleair',
  intervalMs: 20 * 60e3, // points-metered API: fetch sparingly
  requires: ['PURPLEAIR_API_KEY'],
  async poll(ctx) {
    const d = await ctx.json(`https://api.purpleair.com/v1/sensors?fields=name,latitude,longitude,last_seen,pm2.5_10minute,humidity,temperature,confidence&location_type=0&max_age=3600&nwlng=${BOUNDS.west}&nwlat=${BOUNDS.north}&selng=${BOUNDS.east}&selat=${BOUNDS.south}`, { headers: { 'x-api-key': ctx.secret('PURPLEAIR_API_KEY')! } });
    const ix = (n: string) => d.fields.indexOf(n), out: Entity[] = [];
    for (const r of d.data) {
      const lat = r[ix('latitude')], lon = r[ix('longitude')], pm = r[ix('pm2.5_10minute')], rh = r[ix('humidity')]; if (lat == null || pm == null || (r[ix('confidence')] ?? 100) < 70) continue;
      out.push({ id: 'purpleair:' + r[ix('sensor_index')], kind: 'sensor', source: 'purpleair', basis: 'observed', label: 'PurpleAir sensor', lat: Math.round(lat * 500) / 500, lon: Math.round(lon * 500) / 500, t: r[ix('last_seen')] * 1000, props: { readings: readings([['PM2.5, EPA corrected', rh == null ? undefined : Math.max(0, 0.524 * pm - 0.0862 * rh + 5.75), 'µg/m³'], ['PM2.5, raw', pm, 'µg/m³'], ['Humidity', rh, '%']]) } });
    }
    ctx.setEntities(out.slice(0, 400));
  },
});

const openaq = defineAdapter({
  id: 'openaq',
  intervalMs: 30 * 60e3,
  requires: ['OPENAQ_API_KEY'],
  async poll(ctx) {
    const headers = { 'x-api-key': ctx.secret('OPENAQ_API_KEY')! }, B = 'https://api.openaq.org/v3';
    const l = await ctx.json(`${B}/locations?bbox=${BOUNDS.west},${BOUNDS.south},${BOUNDS.east},${BOUNDS.north}&limit=100`, { headers }), out: Entity[] = [];
    const recent = l.results.filter((x: any) => x.isMonitor && ts(x.datetimeLast?.utc)! > Date.now() - 12 * 3600e3).slice(0, 25);
    for (const x of recent) {
      const s = new Map<number, any>(x.sensors.map((q: any) => [q.id, q.parameter])), m = await ctx.json(`${B}/locations/${x.id}/latest`, { headers });
      const ok = m.results.filter((r: any) => ts(r.datetime.utc)! > Date.now() - 12 * 3600e3); if (!ok.length) continue;
      out.push({ id: 'openaq:' + x.id, kind: 'sensor', source: 'openaq', basis: 'observed', label: `Air monitor, ${x.name}`, lat: x.coordinates.latitude, lon: x.coordinates.longitude, t: Math.max(...ok.map((r: any) => ts(r.datetime.utc)!)), props: { readings: readings(ok.map((r: any) => [s.get(r.sensorsId)?.displayName ?? '?', r.value, s.get(r.sensorsId)?.units ?? ''])), status: x.provider?.name } });
    }
    ctx.setEntities(out);
  },
});

export default [asos, sensorCommunity, purpleair, openaq];
