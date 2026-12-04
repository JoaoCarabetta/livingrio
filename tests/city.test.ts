import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadAdapters, loadRegistry, ROOT } from '../server/src/core/load.ts';
import { sunMoon, phenology } from '../web/src/engine/sky.ts';
import { toLat, toLon, toX, toZ } from '../shared/geo.ts';
import { Path, aircraftModel, skyY } from '../web/src/live/fleet.ts';
import { decodeHeight, decodeTile } from '../web/src/engine/codec.ts';
import { LAYERS, layerOfEvent } from '../web/src/live/layers.ts';
import { Intelligence } from '../server/src/intel/engine.ts';
import { Store } from '../server/src/core/store.ts';
import type { CityEvent, Entity } from '../shared/model.ts';

describe('registry', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('has unique ids and required fields', () => { expect(new Set(reg.map((r) => r.id)).size).toBe(reg.length); const bad = reg.filter((r) => !r.name || !r.provider || !r.license || !['live', 'near-real-time', 'scheduled', 'historical', 'static', 'simulated'].includes(r.class) || !['integrated', 'needs-key', 'baked', 'verified', 'restricted', 'unavailable', 'rejected'].includes(r.status)); expect(bad.map((r) => r.id)).toEqual([]); });
  it('describes every adapter', () => { const ids = new Set(reg.map((r) => r.id)); expect(ad.filter((a) => !ids.has(a.id)).map((a) => a.id)).toEqual([]); });
  it('never claims an integration that has no adapter', () => { const ids = new Set(ad.map((a) => a.id)); expect(reg.filter((r) => r.status === 'integrated' && !ids.has(r.id) && !ids.has((r.adapter ?? '').split(/[\s,\n]/)[0])).map((r) => r.id)).toEqual([]); });
  it('requires keys for everything marked needs-key', () => { expect(reg.filter((r) => r.status === 'needs-key').map((r) => r.id).filter((id) => { const a = ad.find((x) => x.id === id); return a && !a.requires?.length; })).toEqual([]); });
  it('polls no faster than every 4 seconds', () => expect(ad.filter((a) => a.poll && a.intervalMs < 4000).map((a) => a.id)).toEqual([]));
});

describe('sky', () => {
  // almanac values for Rio from the independent astral library (sunrise and sunset at -0.833 degrees)
  it('puts the sun where the almanac says', () => { const rise = sunMoon(Date.parse('2026-11-30T04:58:53-03:00')).sun.alt, set = sunMoon(Date.parse('2026-11-30T18:24:03-03:00')).sun.alt; expect(Math.abs(rise + 0.8)).toBeLessThan(1); expect(Math.abs(set + 0.8)).toBeLessThan(1); const noon = sunMoon(Date.parse('2026-06-21T11:54:24-03:00')).sun; expect(noon.alt).toBeCloseTo(43.7, 0); expect(Math.min(noon.az, 360 - noon.az)).toBeLessThan(4); expect(sunMoon(Date.parse('2026-12-21T11:50:31-03:00')).sun.alt).toBeGreaterThan(88.5); });
  it('knows the moon phase', () => { expect(sunMoon(Date.parse('2026-11-24T14:54:00Z')).illum).toBeGreaterThan(0.98); expect(sunMoon(Date.parse('2026-12-09T00:52:00Z')).illum).toBeLessThan(0.03); });
  it('keeps the forest evergreen, with blossom in late winter and spring', () => { for (const m of [0, 3, 6, 9]) expect(phenology(Date.UTC(2026, m, 15)).leaf).toBe(1); expect(phenology(Date.UTC(2026, 8, 15)).spring).toBeGreaterThan(0.6); expect(phenology(Date.UTC(2026, 2, 15)).spring).toBe(0); expect(phenology(Date.UTC(2026, 7, 1)).grass).toBeLessThan(phenology(Date.UTC(2026, 1, 1)).grass); });
});

describe('geometry', () => {
  it('round-trips coordinates', () => { expect(toLon(toX(-43.1631))).toBeCloseTo(-43.1631, 9); expect(toLat(toZ(-22.9105))).toBeCloseTo(-22.9105, 9); });
  it('projects onto a path and back', () => { const p = new Path(Float32Array.from([0, 0, 5, 0, 100, 0, 5, 1, 100, 100, 9, 0])); expect(p.len).toBe(200); const [s, d] = p.project(50, 4); expect(s).toBeCloseTo(50); expect(d).toBeCloseTo(4); const o = p.at(150, { x: 0, y: 0, z: 0, tx: 0, tz: 0, u: 0 }); expect([o.x, o.z, o.y]).toEqual([100, 50, 7]); });
  it('picks plausible aircraft', () => { expect(aircraftModel('B789')).toBe('wide'); expect(aircraftModel('A321')).toBe('narrow'); expect(aircraftModel('E75L')).toBe('regional'); expect(aircraftModel('', 'A7')).toBe('heli'); expect(skyY(200)).toBe(200); expect(skyY(10000)).toBeLessThan(2500); });
  it('gives every switchable event a layer', () => { expect(layerOfEvent({ kind: 'sports', source: 'x' } as any)?.id).toBe('sports'); expect(new Set(LAYERS.map((l) => l.id)).size).toBe(LAYERS.length); });
});

const city = ROOT + 'web/public/city';
describe.skipIf(!existsSync(city + '/meta.json'))('baked city', () => {
  const meta = existsSync(city + '/meta.json') ? JSON.parse(readFileSync(city + '/meta.json', 'utf8')) : null;
  it('lists only tiles that exist', () => { for (const k of ['g', 'b', 'm', 't', 'f', 'l']) { const have = new Set(readdirSync(`${city}/${k}`)); expect(meta.tiles[k].filter(([x, y]: number[]) => !have.has(`${x}_${y}.bin.gz`))).toEqual([]); } });
  it('has sane downtown buildings with real names', () => { const b = gunzipSync(readFileSync(city + '/b/-1_0.bin.gz')), n = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + n).toString()); expect(b.subarray(0, 4).toString()).toBe('LBT2'); expect(head.names).toContain('Paço Imperial'); expect(head.s.info[1] / 7).toBeGreaterThan(2000); });
  it('decodes tiles into geometry inside their own bounds', () => { const z = gunzipSync(readFileSync(city + '/b/-1_0.bin.gz')), { s } = decodeTile(z.buffer.slice(z.byteOffset, z.byteOffset + z.byteLength) as ArrayBuffer); let far = 0; for (let i = 0; i < s.p.length; i += 4) far = Math.max(far, Math.abs(s.p[i] / 16)); expect(far).toBeGreaterThan(450); expect(far).toBeLessThan(1200); expect(Math.max(...Array.from(s.i.subarray(0, 3000) as Uint16Array))).toBeLessThan(s.p.length / 4); });
  it('raises Pão de Açúcar and Corcovado above Copacabana beach', () => { const z = gunzipSync(readFileSync(city + '/height.bin.gz')), h = decodeHeight(z.buffer.slice(z.byteOffset, z.byteOffset + z.byteLength) as ArrayBuffer, meta.gw, meta.gh), at = (lat: number, lon: number) => h[Math.round((-toZ(lat) - meta.gn0) / meta.cell) * meta.gw + Math.round((toX(lon) - meta.gx0) / meta.cell)] / 16, peak = (lat: number, lon: number) => { let m = -1e9; for (let dy = -250; dy <= 250; dy += 25) for (let dx = -250; dx <= 250; dx += 25) m = Math.max(m, at(lat + dy / 110750, lon + dx / 102550)); return m; }; expect(peak(-22.9486, -43.1572)).toBeGreaterThan(370); expect(peak(-22.9519, -43.2105)).toBeGreaterThan(680); expect(at(-22.9711, -43.1863)).toBeLessThan(10); });
});

describe('census stats', () => {
  const dir = ROOT + 'web/static/stats/', J = (f: string) => JSON.parse(readFileSync(dir + f, 'utf8'));
  const city = J('city.json'), hoods = J('bairros.json'), t = J('tracts.json'), man = J('manifest.json');
  it('adds up: tracts to neighbourhoods to the city', () => { const sum = (a: number[]) => a.reduce((s, x) => s + (x ?? 0), 0); expect(city.pop).toBe(6211223); expect(sum(t.pop)).toBe(city.pop); expect(sum(hoods.map((h: any) => h.pop))).toBe(city.pop); expect(sum(hoods.map((h: any) => h.homes))).toBe(city.homes); expect(t.pop.length).toBe(man.tracts); });
  it('uses the neighbourhoods the app draws', () => { expect(hoods.length).toBe(162); expect(new Set(t.h).size).toBe(162); expect(Math.max(...t.h)).toBe(161); if (existsSync(ROOT + 'web/public/city/meta.json')) expect(hoods.map((h: any) => h.n)).toEqual(JSON.parse(readFileSync(ROOT + 'web/public/city/meta.json', 'utf8')).hoods.map((h: any) => h.n)); });
  it('keeps figures plausible', () => { expect(city.inc).toBeGreaterThan(1000); expect(city.inc).toBeLessThan(5000); expect(city.age).toBeGreaterThan(30); expect(city.age).toBeLessThan(45); const cop = hoods.find((h: any) => h.n === 'Copacabana'); expect(cop.pop / cop.km2).toBeGreaterThan(20000); expect(cop.o60 / cop.aged).toBeGreaterThan(city.o60 / city.aged); });
  it('has a texture the size the manifest says', () => { const b = readFileSync(dir + 'ids.png'); expect(b.subarray(1, 4).toString()).toBe('PNG'); expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([man.frame.w, man.frame.h]); });
});

describe('intelligence', () => {
  const now = Date.now(), ev = (id: string, o: Partial<CityEvent>): CityEvent => ({ id, kind: 'traffic', source: 'tomtom-incidents', title: 'Closure: Avenida Brasil', t: now - 6e5, severity: 0, basis: 'observed', props: {}, lat: -22.87, lon: -43.25, ...o }), v = (id: string, o: Partial<Entity>): Entity => ({ id, kind: 'bus', source: 'rio-buses', label: 'Route 474', lat: -22.97, lon: -43.19, t: now, basis: 'observed', props: {}, ...o });
  const run = (f: (s: Store) => void) => { const s = new Store(); f(s); new Intelligence(s, null).tick(now); return [...s.observations.values()]; };
  it('calls a downpour an estimate, not an observation', () => { const o = run((s) => s.setEnv({ key: 'weather', value: { precipMmH: 18, wx: 'rain', gustMps: 4 }, t: now, source: 'weather-now', basis: 'observed' })).find((x) => x.id === 'rain'); expect(o?.certainty).toBe('inferred'); expect(o?.text).toMatch(/18 mm an hour/); expect(o?.text).not.toMatch(/caus|because/i); });
  it('says nothing about a calm day', () => expect(run((s) => s.setEnv({ key: 'weather', value: { gustMps: 3, tempC: 25 }, t: now, source: 'w', basis: 'observed' }))).toEqual([]));
  it('links slow traffic to a closure as correlation, not cause', () => { const o = run((s) => { s.putEvent(ev('c', { kind: 'road-closure' })); for (let i = 0; i < 3; i++) s.putEntity(v('r' + i, { kind: 'roadsegment', source: 'tomtom-flow', lat: -22.87 + i * 0.002, lon: -43.25, props: { ratio: 0.3 } })); }).find((x) => x.id === 'jam:c'); expect(o?.certainty).toBe('correlation'); expect(o?.evidence.length).toBe(4); });
  it('notices a big ship under way in Guanabara Bay, once', () => { const o = run((s) => { s.putEntity(v('s', { kind: 'vessel', source: 'openwaters', label: 'Atlantico', lat: -22.86, lon: -43.17, speed: 4, props: { class: 'cargo', length: 150 } })); s.putEntity(v('y', { kind: 'vessel', source: 'openwaters', label: 'Small', lat: -22.86, lon: -43.17, speed: 4, props: { class: 'sailing', length: 12 } })); s.putEntity(v('o', { kind: 'vessel', source: 'openwaters', label: 'Offshore', lat: -23.1, lon: -43.17, speed: 4, props: { class: 'tanker', length: 250 } })); }).filter((x) => x.id.startsWith('bay:')); expect(o.map((x) => x.text)).toEqual(['A cargo ship, Atlantico, is under way in Guanabara Bay, 150 m long.']); });
  it('calls out a rare heavy but ignores routine jets and privacy-hidden types', () => { const o = run((s) => { s.putEntity(v('a', { kind: 'aircraft', lat: -22.85, lon: -43.25, alt: 900, props: { type: 'A388', typeName: 'Airbus A380' } })); s.putEntity(v('b', { kind: 'aircraft', lat: -22.85, lon: -43.25, alt: 900, props: { type: 'B738', typeName: 'Boeing 737-800' } })); s.putEntity(v('c', { kind: 'aircraft', lat: -22.85, lon: -43.25, alt: 900, props: {} })); }).filter((x) => x.id.startsWith('rare:')); expect(o.length).toBe(1); expect(o[0].text).toMatch(/A380/); });
  it('does not repeat a past report as if it were happening', () => expect(run((s) => s.putEvent(ev('c', { kind: 'crime-report', basis: 'historical', severity: 0 })))).toEqual([]));
});

describe('runways', () => {
  it('reads a final approach into Santos Dumont from the north', async () => { const { classify } = await import('../server/src/adapters/air/_runways.ts'); const r = classify({ lat: -22.8777, lon: -43.1636, alt: 170, track: 177, gs: 70, vr: -3.5 }); expect(r?.op).toBe('arr'); expect(r?.apt).toBe('SDU'); expect(r?.rwy).toMatch(/^20[LR]$/); });
  it('reads a climb-out from Galeão runway 10', async () => { const { classify, RUNWAYS } = await import('../server/src/adapters/air/_runways.ts'); const r10 = RUNWAYS.find((r) => r.apt === 'GIG' && r.id === '10')!, k = Math.PI / 180, d = r10.len + 1500; const lat = r10.lat + (d * Math.cos(r10.hdg * k)) / 111000, lon = r10.lon + (d * Math.sin(r10.hdg * k)) / (111000 * Math.cos(r10.lat * k)); expect(classify({ lat, lon, alt: 400, track: r10.hdg, gs: 85, vr: 8 })).toEqual({ op: 'dep', rwy: '10', apt: 'GIG' }); });
});

describe('renderer portability', () => {
  const dir = ROOT + 'web/src/', src = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');
  it('avoids shader features that Direct3D emulates slowly or inexactly', () => { expect(src).not.toMatch(/flat varying/); expect(src).not.toMatch(/exp2\(/); });
  it('keeps the default display mode free of extra passes', async () => { const { MODES } = await import('../web/src/engine/modes.ts'); expect(MODES.default).toEqual({ id: 'default', edges: null, overlay: false, mono: false }); for (const [id, m] of Object.entries(MODES)) { expect(m.id).toBe(id); if (m.edges) { for (const c of [...m.edges.line, ...m.edges.back]) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(1); } expect(m.edges.keep).toBeLessThan(1); } } });
  it('orders quality tiers sensibly', async () => { const { SETTINGS, TIERS } = await import('../web/src/engine/device.ts'); for (let i = 1; i < TIERS.length; i++) { const a = SETTINGS[TIERS[i - 1]], b = SETTINGS[TIERS[i]]; expect(b.maxPx).toBeGreaterThan(a.maxPx); expect(b.city).toBeGreaterThan(a.city); expect(b.budget).toBeGreaterThan(a.budget); } expect(SETTINGS.high.refl && SETTINGS.high.ao).toBe(true); });
});
