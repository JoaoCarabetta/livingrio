import type { CityEvent, Entity } from '../../../shared/model.ts';
import { cityDate, distM } from '../core/adapter.ts';
import type { Ctx, Rule } from './engine.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../core/load.ts';
import { CENTER, TZ } from '../../../shared/model.ts';
import { M_LAT, M_LON } from '../../../shared/geo.ts';

const T = (t: number) => new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const KMH = (mps: number) => Math.round(mps * 3.6), plural = (n: number, s: string, p = s + 's') => `${n} ${n === 1 ? s : p}`;
const MIN = 60e3, H = 3600e3;
let hoods: { n: string; r: [number, number][] }[] | null = null;
/** Rio bairro containing a point, from the baked city's own boundaries. */
export function hoodOf(lat: number, lon: number): string | null {
  if (!hoods) { try { hoods = JSON.parse(readFileSync(join(ROOT, 'web/public/city/meta.json'), 'utf8')).hoods; } catch { hoods = []; } }
  const x = (lon - CENTER.lon) * M_LON, n = (lat - CENTER.lat) * M_LAT;
  for (const { n: name, r } of hoods!) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > n !== r[j][1] > n && x < ((r[j][0] - r[i][0]) * (n - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; if (c) return name; }
  return null;
}
export const isOn = (e: CityEvent, now: number) => e.props.state === 'live' || (!!e.start && now > e.start && now < (e.end && e.end > e.start ? e.end : e.start + 2.75 * H) && (!e.end || e.end - e.start < 14 * H));
/** Densest ~600 m knot among located events. */
function knot(list: CityEvent[], r = 600) { let best: CityEvent[] = []; for (const a of list) { if (a.lat == null) continue; const g = list.filter((b) => b.lat != null && distM(a.lat!, a.lon!, b.lat!, b.lon!) < r); if (g.length > best.length) best = g; } return best; }
const mid = (l: { lat?: number; lon?: number }[]) => ({ lat: l.reduce((s, e) => s + e.lat!, 0) / l.length, lon: l.reduce((s, e) => s + e.lon!, 0) / l.length });
/** Santos Dumont, on the bay beside the centre, and Galeão on Ilha do Governador. */
const SDU = { lat: -22.9105, lon: -43.1631 }, GIG = { lat: -22.8089, lon: -43.2436 }, MID = { lat: -22.86, lon: -43.2 };
const nearAirports = (a: { lat: number; lon: number }, m: number) => distM(a.lat, a.lon, SDU.lat, SDU.lon) < m || distM(a.lat, a.lon, GIG.lat, GIG.lon) < m;
/** Inside Guanabara Bay, north of the entrance between Urca and Niterói. */
const inBay = (lat: number, lon: number) => lat > -22.94 && lat < -22.65 && lon > -43.29 && lon < -43.02;
const ORDINARY = /^(A31|A32|A20N|A21N|A19N|B73|B38|B39|B3[79]M|E17|E19|E75|E90|E29|CRJ|BCS|C402|P212|DH8|AT[47]|B75|B76|A33|B77|B78|A35|C17|C20|PC12|SR2|P28|BE|C5|C6|C7|GL|CL|E5|E55|LJ|F2T|F9|FA|H25|G[1-9]|GA|EC|A109|A139|B06|B407|B429|S76|R44|PC24|HDJT|SF50|C25|C68|PA|DA|M20|TBM|AA5|C82|BD|E3)/;

export const RULES: Rule[] = [
  { id: 'closure-delay', run(c) {
    const cl = c.events('road-closure', 'traffic').filter((e) => e.lat != null && (!e.start || e.start < c.now) && (!e.end || e.end > c.now)), segs = c.entities('roadsegment').filter((e) => typeof e.props.ratio === 'number' && (e.props.ratio as number) < 0.5);
    for (const e of cl) { const s = segs.filter((x) => distM(x.lat, x.lon, e.lat!, e.lon!) < 900); if (s.length >= 2) c.emit({ id: `jam:${e.id}`, kind: 'traffic', text: `Slow traffic within 900 m of ${e.title.replace(/\.$/, '')}.`, certainty: 'correlation', lat: e.lat, lon: e.lon, weight: 0.75, evidence: [e, ...s] }); } } },
  { id: 'storm', run(c) {
    const w = c.env('weather'); if (!w) return;
    // Rio floods fast in summer downpours; the rate is the model's (or the METAR's word for it), so it is stated as an estimate
    if ((w.precipMmH ?? 0) >= 10 || w.wx === 'thunder' && (w.precipMmH ?? 0) >= 4) c.emit({ id: 'rain', kind: 'weather', text: `${w.wx === 'thunder' ? 'Thunderstorm' : 'Heavy rain'} over the city, about ${Math.round(w.precipMmH)} mm an hour by the model. Low streets flood quickly in rain like this.`, certainty: 'inferred', lat: CENTER.lat, lon: CENTER.lon, weight: 0.8, sources: ['weather-now'] });
    if ((w.gustMps ?? 0) > 13.4) { const tk = c.entities('aircraft').filter((a) => Number(a.alt) < 600 && a.props.onGround !== true && nearAirports(a, 18000)), rw = c.env('runways'), rws = rw ? [...new Set([...(rw.arrivals ?? []), ...(rw.departures ?? [])])] : []; c.emit({ id: 'wind', kind: 'weather', text: `Gusts to ${KMH(w.gustMps)} km/h${rws.length && tk.length ? `. Traffic is using runway${rws.length > 1 ? 's' : ''} ${rws.join(', ')}` : ''}.`, certainty: rws.length && tk.length ? 'correlation' : 'observed', ...SDU, weight: 0.6, evidence: tk.slice(0, 4), sources: ['weather-now'] }); }
    if (w.tempC != null && w.tempC >= 38) c.emit({ id: 'heat', kind: 'weather', text: `${Math.round(w.tempC)}°C${w.feelsC != null && w.feelsC > w.tempC + 2 ? `, feeling like ${Math.round(w.feelsC)}°C` : ''}.`, certainty: 'observed', lat: CENTER.lat, lon: CENTER.lon, weight: 0.6, sources: ['weather-now'] }); } },
  { id: 'tide', run(c) {
    const t = c.env('tide'); if (!t) return; const p = { lat: -22.90, lon: -43.17 }, nx = (t.next ?? []).find((x: any) => x.t > c.now);
    if (nx && nx.t - c.now < 35 * MIN) c.emit({ id: 'turn:' + nx.t, kind: 'harbor', text: `${nx.type === 'H' ? 'High' : 'Low'} tide in Guanabara Bay around ${T(nx.t)}, by the ocean model.`, certainty: 'inferred', ...p, weight: 0.4, sources: ['marine'], expires: nx.t + 5 * MIN });
    const s = c.env('sea'); if ((s?.waveM ?? 0) >= 2.5) c.emit({ id: 'ressaca', kind: 'harbor', text: `Ressaca: waves near ${s.waveM.toFixed(1)} m off the ocean beaches${s.periodS ? `, every ${Math.round(s.periodS)} s` : ''}, by the ocean model.`, certainty: 'inferred', lat: -22.99, lon: -43.2, weight: 0.8, sources: ['marine'] }); } },
  { id: 'aircraft', run(c) {
    for (const a of c.entities('aircraft')) { const ty = String(a.props.type ?? ''), d = distM(a.lat, a.lon, MID.lat, MID.lon), vr = Number(a.props.vr ?? 0); if (!ty || d > 60000 || a.props.onGround === true || Number(a.alt) > 3000) continue; const big = /^(A38|B74|A34|MD11|A225|A124)/.test(ty), odd = !big && !ORDINARY.test(ty); if (!(big || odd) || vr > 1.5) continue; c.emit({ id: 'rare:' + a.id, kind: 'air', text: `${/^[AEIOU]/.test(String(a.props.typeName ?? ty)) ? 'An' : 'A'} ${a.props.typeName ?? ty}${a.props.airline ? ` of ${a.props.airline}` : ''}${a.props.from ? ` from ${a.props.from}` : ''} is low over Rio${vr < -1.5 && d < 40000 ? ', descending' : ''}.`, certainty: 'observed', lat: a.lat, lon: a.lon, weight: big ? 0.8 : 0.55, evidence: [a] }); }
    const air = c.entities('aircraft').filter((a) => distM(a.lat, a.lon, MID.lat, MID.lon) < 60000), r = c.env('runways'); if (r?.arrivals?.length) c.emit({ id: 'rwy:' + r.arrivals.join('/') + '>' + (r.departures ?? []).join('/'), kind: 'air', text: `Arrivals are landing on ${r.arrivals.join(' and ')}${r.departures?.length ? `, departures leaving from ${r.departures.join(' and ')}` : ''}, judging by tracks.`, certainty: 'inferred', ...SDU, weight: 0.42, evidence: air.slice(0, 3) }); const b = c.baseline('air', air.length); if (b.n > 240 && air.length > b.mean + 2.4 * b.sd && air.length > 25) c.emit({ id: 'airbusy', kind: 'air', text: `${air.length} aircraft within 60 km of the city, busier than usual for the past hours.`, certainty: 'observed', ...MID, weight: 0.5, evidence: air.slice(0, 3) }); } },
  // Guanabara is a working bay with dozens of ships moving at once: only large ships, cruise ships and research vessels make a note.
  { id: 'vessels', run(c) {
    for (const v of c.entities('vessel')) { const k = String(v.props.class ?? ''); if (!['cruise', 'container', 'tanker', 'cargo', 'research'].includes(k) || Number(v.props.length ?? 0) < (k === 'cruise' || k === 'research' ? 90 : 150)) continue; const key = 'bay:' + v.id; if (inBay(v.lat, v.lon) && (v.speed ?? 0) > 1) { const first = !c.seenBefore(key, 5 * H); if (first) c.emit({ id: key, kind: 'harbor', text: `${/^[aeiou]/.test(k) ? 'An' : 'A'} ${k} ship, ${v.label}, is under way in Guanabara Bay${v.props.length ? `, ${Math.round(Number(v.props.length))} m long` : ''}.`, certainty: 'observed', lat: v.lat, lon: v.lon, weight: k === 'cruise' ? 0.85 : 0.65, evidence: [v], expires: c.now + 2 * H }); } } } },
  { id: 'sky', run(c) {
    for (const e of c.events('satellite-pass')) if (e.start && e.start - c.now < 25 * MIN && (e.end ?? e.start) > c.now && /ISS|space station/i.test(e.title) && !/unseen|not visible|daylight/i.test(e.title)) { const w = c.env('weather'), clear = (w?.cloud ?? 1) < 0.5; c.emit({ id: 'iss:' + e.id, kind: 'sky', text: `${e.title.replace(/\.$/, '')}${/\d:\d\d/.test(e.title) ? '' : ` at ${T(e.start)}`}. ${clear ? 'The sky is clear enough to see it' : 'Cloud may hide it'}.`, certainty: 'inferred', lat: CENTER.lat, lon: CENTER.lon, weight: 0.75, evidence: [e], sources: ['weather-now'] }); }
    const q = c.events('earthquake').find((e) => c.now - e.t < 24 * H && /felt|Brazil|Brasil|Rio de Janeiro|Minas Gerais|S[ãa]o Paulo|Esp[íi]rito Santo/i.test(e.title + (e.place ?? ''))); if (q) c.emit({ id: 'quake:' + q.id, kind: 'earth', text: q.title, certainty: 'observed', lat: q.lat, lon: q.lon, t: q.t, weight: 0.7, evidence: [q] }); } },
  { id: 'bikes', run(c) {
    const b = c.entities('bikeshare'), n = b.reduce((s, e) => s + (Number(e.props.bikes) || 0), 0); if (b.length < 100) return; const empty = b.filter((e) => !(Number(e.props.bikes) > 0) && Number(e.props.capacity) > 6), s = c.baseline('bikesOut', n); const zone = knot(empty as any, 700) as unknown as Entity[]; if (zone.length >= 6) { const p = mid(zone), h = hoodOf(p.lat, p.lon); c.emit({ id: 'bikes-empty', kind: 'streets', text: `${zone.length} Bike Itaú docks are empty around ${h ?? zone[0].label}.`, certainty: 'observed', ...p, weight: 0.4, evidence: zone }); } if (s.n > 200 && n < s.mean - 3 * s.sd) c.emit({ id: 'bikes-out', kind: 'streets', text: `About ${Math.round((s.mean - n) / 10) * 10} more Bike Itaú bikes than usual are out on the streets.`, certainty: 'inferred', weight: 0.45, sources: ['bike-rio'], lat: CENTER.lat, lon: CENTER.lon }); } },
  { id: 'whales', run(c) { for (const e of c.events('wildlife')) if (/whale|baleia|Megaptera|Eubalaena|Balaenoptera/i.test(e.title) && c.now - e.t < 36 * H) { const sh = c.entities('vessel').filter((v) => e.lat != null && distM(v.lat, v.lon, e.lat!, e.lon!) < 15000 && Number(v.props.length) > 60); c.emit({ id: 'whale:' + e.id, kind: 'nature', text: sh.length ? `${e.title.replace(/\.$/, '')}; ${plural(sh.length, 'large ship')} within 15 km.` : e.title, certainty: sh.length ? 'correlation' : 'observed', lat: e.lat, lon: e.lon, t: e.t, weight: 0.65, evidence: [e, ...sh] }); } } },
  { id: 'rhythm', run(c) {
    const d = cityDate(c.now), brt = c.entities('silverline').filter((e) => c.now - e.t < 4 * MIN), b = c.baseline('brt', brt.length);
    if (b.n > 240 && brt.length > 0 && brt.length < b.mean - 3 * b.sd) c.emit({ id: 'brt-thin:' + d, kind: 'transit', text: `Only ${plural(brt.length, 'BRT bus', 'BRT buses')} reporting, against a recent norm of ${Math.round(b.mean)}.`, certainty: 'observed', lat: -22.97, lon: -43.36, weight: 0.6, evidence: brt.slice(0, 2) }); } },
];
