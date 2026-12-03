import { defineAdapter, ts, cityDate, MPS_PER_KNOT } from '../../core/adapter.ts';
import { CENTER, TZ } from '../../../../shared/model.ts';

const OM = `https://api.open-meteo.com/v1/forecast?latitude=${CENTER.lat}&longitude=${CENTER.lon}&wind_speed_unit=ms&timeformat=unixtime&timezone=${encodeURIComponent(TZ)}`;
// Santos Dumont sits on the bay beside the centre; Galeão is the fallback.
const AWC = 'https://aviationweather.gov/api/data/metar?ids=SBRJ,SBGL&format=json';
type Wx = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'sleet' | 'thunder';

/** WMO weather code (Open-Meteo) → our condition. */
export function wmo(code: number, cloud: number): Wx {
  if (code >= 95) return 'thunder';
  if ([56, 57, 66, 67].includes(code)) return 'sleet';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 65) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  return cloud >= 0.5 ? 'cloudy' : 'clear';
}

const OKTA: Record<string, number> = { CLR: 0, SKC: 0, NSC: 0, NCD: 0, CAVOK: 0, FEW: 0.19, SCT: 0.44, BKN: 0.75, OVC: 1, VV: 1 };
interface Obs {
  t: number; station: string; tempC?: number; dewC?: number; windMps?: number; windDir?: number; gustMps?: number;
  pressureHpa?: number; visibilityM?: number; text?: string; wx?: Wx; layers: { amount: number; baseM?: number }[];
}
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const TEXT: Record<Wx, string> = { thunder: 'Thunderstorm', sleet: 'Sleet', snow: 'Snow', rain: 'Rain', fog: 'Fog', cloudy: 'Cloudy', clear: 'Clear' };

function fromMetar(m: any): Obs | undefined {
  const t = ts(m?.obsTime); if (!t) return undefined;
  const w = String(m.wxString ?? '').split(/\s+/).filter((x) => x && !x.startsWith('VC')), has = (re: RegExp) => w.some((x) => re.test(x));
  const wx: Wx | undefined = has(/TS/) ? 'thunder' : has(/PL|FZRA|FZDZ|GS|GR/) || (has(/RA/) && has(/SN/)) ? 'sleet' : has(/SN|SG/) ? 'snow' : has(/RA|DZ|UP/) ? 'rain' : has(/FG|BR/) ? 'fog' : undefined;
  // Brazilian METARs report visibility in metres ("9999"); the API passes it through as a number or "6+"
  const v = String(m.visib ?? ''), vis = /^\d{4}$/.test(v) ? +v : /^([\d.]+)\+?$/.test(v) ? Math.round(parseFloat(v) * 1609.344) : undefined;
  return {
    t, station: m.icaoId, tempC: num(m.temp), dewC: num(m.dewp), windMps: num(m.wspd) !== undefined ? m.wspd * MPS_PER_KNOT : undefined,
    windDir: num(m.wdir), gustMps: num(m.wgst) !== undefined ? m.wgst * MPS_PER_KNOT : undefined,
    pressureHpa: num(m.altim) ?? num(m.slp), visibilityM: vis, wx, text: wx ? TEXT[wx] : undefined,
    layers: (m.clouds ?? []).map((l: any) => ({ amount: OKTA[l.cover] ?? 0, baseM: num(l.base) !== undefined ? l.base * 0.3048 : undefined })),
  };
}
/** Magnus formula. */
const rh = (t?: number, d?: number) => (t === undefined || d === undefined ? undefined
  : Math.min(100, 100 * Math.exp((17.625 * d) / (243.04 + d) - (17.625 * t) / (243.04 + t))));
const r = (v: number | undefined, n = 1) => (v === undefined ? undefined : Math.round(v * 10 ** n) / 10 ** n);
const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as T;

const weather = defineAdapter({
  id: 'weather-now',
  intervalMs: 5 * 60e3,
  staleAfterMs: 40 * 60e3,
  async poll(ctx) {
    const [b, c] = await Promise.allSettled([
      ctx.json<any[]>(AWC),
      ctx.json(OM + '&current=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,visibility,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation,rain,weather_code,is_day'),
    ]);
    const metars = b.status === 'fulfilled' ? (b.value ?? []) : [];
    const o = ['SBRJ', 'SBGL'].map((id) => fromMetar(metars.find((m: any) => m.icaoId === id))).find((x): x is Obs => !!x && Date.now() - x.t < 100 * 60e3);
    const om = c.status === 'fulfilled' ? c.value?.current : undefined;
    if (!o && !om) throw (c as PromiseRejectedResult).reason ?? new Error('no current weather from any source');
    const per = om ? 3600 / (om.interval || 900) : 0, pct = (v: any) => (num(v) !== undefined ? v / 100 : undefined);
    // METAR cloud groups describe the lowest layers only: above that, trust the model.
    const band = (lo: number, hi: number) => {
      const l = o?.layers.filter((x) => x.baseM !== undefined && x.baseM >= lo && x.baseM < hi); return l?.length ? Math.max(...l.map((x) => x.amount)) : undefined;
    };
    const sky = !!o?.layers.length, low = band(0, 2000) ?? (sky ? 0 : pct(om?.cloud_cover_low)), mid = band(2000, 6000) ?? pct(om?.cloud_cover_mid), high = band(6000, 2e4) ?? pct(om?.cloud_cover_high);
    const cloud = sky ? Math.max(...o!.layers.map((l) => l.amount), mid ?? 0, high ?? 0) : pct(om?.cloud_cover);
    const name = o?.station === 'SBRJ' ? 'Santos Dumont' : 'Galeão';
    ctx.env('weather', clean({
      tempC: r(o?.tempC ?? om?.temperature_2m), feelsC: r(om?.apparent_temperature ?? o?.tempC), dewC: r(o?.dewC ?? om?.dew_point_2m),
      humidity: r(rh(o?.tempC, o?.dewC) ?? om?.relative_humidity_2m, 0),
      windMps: r(o?.windMps ?? om?.wind_speed_10m), windDir: r(o?.windDir ?? om?.wind_direction_10m, 0),
      gustMps: r(o ? o.gustMps : om?.wind_gusts_10m), pressureHpa: r(o?.pressureHpa ?? om?.pressure_msl), visibilityM: r(o?.visibilityM ?? om?.visibility, 0),
      cloud: r(cloud, 2), cloudLow: r(low, 2), cloudMid: r(mid, 2), cloudHigh: r(high, 2),
      precipMmH: r(num(om?.precipitation) !== undefined ? om.precipitation * per : undefined, 2),
      rainMmH: r(num(om?.rain) !== undefined ? om.rain * per : undefined, 2),
      snowMmH: 0, snowDepthM: 0,
      text: o?.text, isDay: om ? om.is_day === 1 : undefined,
      wx: o?.wx ?? (om ? wmo(om.weather_code, cloud ?? 0) : cloud !== undefined && cloud >= 0.5 ? 'cloudy' : 'clear'),
      sources: [o ? `${o.station} (${name}) METAR via aviationweather.gov` : undefined, om ? 'Open-Meteo current' + (o ? ' (upper cloud, precipitation, gaps)' : '') : undefined].filter(Boolean),
    }), o?.t ?? ts(om.time)!, o ? 'observed' : 'estimated');
  },
});

const forecast = defineAdapter({
  id: 'weather-forecast',
  intervalMs: 30 * 60e3,
  async poll(ctx) {
    const d = await ctx.json(OM + '&forecast_days=4&past_days=10&hourly=temperature_2m,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,precipitation_sum');
    const h = d.hourly, now = Date.now(), hourly: any[] = [];
    for (let i = 0; i < h.time.length && hourly.length < 48; i++) {
      const t = h.time[i] * 1000; if (t < now - 3600e3) continue;
      const c = (h.cloud_cover[i] ?? 0) / 100;
      hourly.push(clean({
        t, tempC: h.temperature_2m[i], cloud: c, precipMmH: h.precipitation[i],
        windMps: h.wind_speed_10m[i], windDir: h.wind_direction_10m[i], wx: wmo(h.weather_code[i] ?? 0, c),
        pop: h.precipitation_probability[i] == null ? undefined : h.precipitation_probability[i] / 100,
      }));
    }
    if (!hourly.length) throw new Error('forecast has no future hours');
    const days: any[] = [];
    for (let i = 0; i < d.daily.time.length; i++) {
      const date = cityDate(d.daily.time[i] * 1000 + 6 * 3600e3); if (date >= cityDate(now)) continue;
      days.push({ date, minC: d.daily.temperature_2m_min[i], maxC: d.daily.temperature_2m_max[i], precipMm: d.daily.precipitation_sum[i], source: 'Open-Meteo' });
    }
    ctx.env('forecast', { hourly, historyDays: days.slice(-10), sources: ['Open-Meteo'] }, now, 'estimated');
  },
});

const air = defineAdapter({
  id: 'air-quality',
  intervalMs: 20 * 60e3,
  async poll(ctx) {
    const d = await ctx.json(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${CENTER.lat}&longitude=${CENTER.lon}&timeformat=unixtime&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide,aerosol_optical_depth,dust,uv_index,uv_index_clear_sky&hourly=uv_index&forecast_days=1&timezone=${encodeURIComponent(TZ)}`);
    const c = d.current, cat = (a: number) => ['Good', 'Moderate', 'Unhealthy for sensitive groups', 'Unhealthy', 'Very unhealthy', 'Hazardous'][a <= 50 ? 0 : a <= 100 ? 1 : a <= 150 ? 2 : a <= 200 ? 3 : a <= 300 ? 4 : 5];
    // No open real-time feed from Rio's monitoring network (MonitorAr), so this is the CAMS model on the US AQI scale.
    ctx.env('air', clean({ aqi: c.us_aqi, category: cat(c.us_aqi), pm25: c.pm2_5, pm10: c.pm10, ozone: c.ozone, no2: c.nitrogen_dioxide, dust: c.dust, aod: c.aerosol_optical_depth, unit: 'µg/m³', stations: [], sources: ['CAMS model via Open-Meteo (US AQI scale)'] }), c.time * 1000, 'estimated');
    const max = Math.max(...(d.hourly?.uv_index ?? []).filter((v: any) => v != null));
    ctx.env('uv', clean({ uv: c.uv_index, clearSky: c.uv_index_clear_sky, maxToday: Number.isFinite(max) ? max : undefined, source: 'CAMS model via Open-Meteo' }), c.time * 1000, 'estimated');
  },
});

export default [weather, forecast, air];
