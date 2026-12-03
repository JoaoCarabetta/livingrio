import { defineAdapter } from '../../core/adapter.ts';
import type { CityEvent } from '../../../../shared/model.ts';

// Model points: the mouth of Guanabara Bay (tide) and the open sea off Copacabana (waves). Rio's tide gauges
// (DHN Ilha Fiscal, INPH) publish no open real-time feed, so both readings are model output, labelled as such.
const MARINE = 'https://marine-api.open-meteo.com/v1/marine?timeformat=unixtime&cell_selection=sea';
const BAY = { lat: -22.935, lon: -43.145 }, OPEN = { lat: -23.0, lon: -43.18 };
const r = (v: number | undefined | null, n = 2) => (v == null || !Number.isFinite(v) ? undefined : Math.round(v * 10 ** n) / 10 ** n);

/** Turning points of an hourly series, refined with a parabola through the three samples around each. */
function extrema(t: number[], v: number[]) {
  const out: { t: number; type: 'H' | 'L'; m: number }[] = [];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1], b = v[i], c = v[i + 1]; if (a == null || b == null || c == null) continue;
    const hi = b >= a && b > c, lo = b <= a && b < c; if (!hi && !lo) continue;
    const den = a - 2 * b + c, dx = den ? (0.5 * (a - c)) / den : 0, h = (t[i + 1] - t[i - 1]) / 2;
    out.push({ t: Math.round(t[i] + dx * h), type: hi ? 'H' : 'L', m: r(b - 0.25 * (a - c) * dx)! });
  }
  return out;
}

export default defineAdapter({
  id: 'marine',
  intervalMs: 20 * 60e3,
  staleAfterMs: 3 * 3600e3,
  async poll(ctx) {
    const now = Date.now();
    const [bay, open] = await Promise.all([
      ctx.json(`${MARINE}&latitude=${BAY.lat}&longitude=${BAY.lon}&hourly=sea_level_height_msl&current=sea_level_height_msl,sea_surface_temperature&past_days=1&forecast_days=3`),
      ctx.json(`${MARINE}&latitude=${OPEN.lat}&longitude=${OPEN.lon}&current=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction,sea_surface_temperature`).catch(() => undefined),
    ]);
    const T: number[] = (bay.hourly?.time ?? []).map((x: number) => x * 1000), V: number[] = bay.hourly?.sea_level_height_msl ?? [];
    if (!T.length) throw new Error('marine model returned no sea level');
    const at = (t: number) => { const i = T.findIndex((x) => x > t); if (i < 1 || V[i - 1] == null || V[i] == null) return undefined; return V[i - 1] + ((V[i] - V[i - 1]) * (t - T[i - 1])) / (T[i] - T[i - 1]); };
    const t = (bay.current?.time ?? now / 1000) * 1000, level = bay.current?.sea_level_height_msl ?? at(now);
    if (level == null) throw new Error('no current sea level');
    const turns = extrema(T, V), next = turns.filter((x) => x.t > now).slice(0, 5), curve: { t: number; m: number }[] = [];
    for (let x = now - 6 * 3600e3; x <= now + 42 * 3600e3; x += 1800e3) { const m = at(x); if (m !== undefined) curve.push({ t: Math.round(x / 1000) * 1000, m: r(m)! }); }
    const sst = bay.current?.sea_surface_temperature ?? open?.current?.sea_surface_temperature;
    ctx.env('tide', JSON.parse(JSON.stringify({
      levelMsl: r(level, 3), levelM: r(level, 3), trend: next[0]?.type === 'H' ? 'rising' : 'falling', next, curve,
      waterTempC: r(sst, 1), waterTempStation: 'Open-Meteo marine model', datum: 'MSL', station: 'Open-Meteo marine model, mouth of Guanabara Bay',
    })), t, 'estimated');
    const c = open?.current;
    if (c) ctx.env('sea', JSON.parse(JSON.stringify({
      waveM: r(c.wave_height), periodS: r(c.wave_period, 1), dirDeg: r(c.wave_direction, 0), swellM: r(c.swell_wave_height), swellPeriodS: r(c.swell_wave_period, 1), swellDirDeg: r(c.swell_wave_direction, 0),
      waterTempC: r(c.sea_surface_temperature, 1), station: 'Open-Meteo marine model, 4 km off Copacabana',
    })), (c.time ?? now / 1000) * 1000, 'estimated');
    // Ressaca: big southerly swell is what floods the Zona Sul seafront and closes the beach kiosks
    const ev: CityEvent[] = [];
    const wave = c?.wave_height;
    if (wave != null && wave >= 2.5) ev.push({
      id: 'marine:ressaca-' + Math.floor(now / 864e5), kind: 'weather-alert', source: 'marine', title: `Heavy surf: ${r(wave, 1)} m waves off Copacabana`,
      detail: 'Modelled significant wave height. Ressacas this size can push the sea over the Zona Sul seawalls; the Navy issues the official warnings.',
      lat: -22.985, lon: -43.19, place: 'Zona Sul beaches', t: now, severity: wave >= 3.5 ? 2 : 1, basis: 'estimated', expires: now + 6 * 3600e3, props: {},
    });
    ctx.setEvents(ev);
  },
});
