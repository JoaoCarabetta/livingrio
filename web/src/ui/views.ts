import * as THREE from 'three';
import { U } from '../engine/env.ts';
import { h } from './dom.ts';

/** Data views, the way city-building games show their city: one variable at a time over a quiet grey city,
 *  with a legend that says what it is, where it comes from and when. Census figures come from tools/stats. */

type N = number | null;
export interface Tracts { code: string[]; h: number[]; pop: number[]; km2: number[]; homes: number[]; priv: number[]; vac: N[]; occ: N[]; size: N[]; aged: N[]; u15: N[]; o60: N[]; age: N[]; inc: N[]; incm: N[]; heads: N[]; type: number[]; x: number[]; y: number[] }
export interface Area { n: string; code?: string; pop: number; km2: number; homes: number; priv: number; vac: number; occ: number; size: N; aged: number; u15: number; o60: number; age: N; inc: N; incm: N; heads: N; favpop: number; favtracts: number; tracts: number; bairros?: number }
interface Source { id: string; name: string; provider: string; via: string; release?: string; retrieved?: string; url?: string; table?: string; sql?: string; fields: string[] }
interface Manifest { built: string; frame: { x0: number; n0: number; x1: number; n1: number; w: number; h: number; res: number }; tracts: number; drawn: number; bairros: number; types: Record<string, string>; sources: Source[] }
export type By = 'tract' | 'hood';
export interface ViewDef {
  id: string; name: string; short: string; group: string; kind: 'area' | 'height' | 'landuse'; say: string;
  t?: (s: Tracts, i: number) => N; a?: (a: Area) => N; f?: (v: number) => string;
  /** a figure about the people or homes of an area: fade it where almost nobody lives */
  thin?: boolean;
  /** by tract the value is a yes or no (1 or 0) */
  cat?: string;
  src: string[];
}

const fN = (v: number) => Math.round(v).toLocaleString('en-GB');
/** two significant figures for legend ticks above 100, so a tick reads R$10,000 rather than R$10,001 */
const nice = (v: number) => (Math.abs(v) < 100 ? v : (() => { const m = 10 ** (Math.floor(Math.log10(Math.abs(v))) - 1); return Math.round(v / m) * m; })());
const pct = (v: number) => `${(v * 100).toFixed(v < 0.095 ? 1 : 0)}%`;
const money = (v: number) => `R$${fN(v)}`;
const per = (a: N, b: N) => (a == null || b == null || b <= 0 ? null : a / b);
const big = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)} M` : fN(v));

export const VIEW_DEFS: ViewDef[] = [
  { id: 'density', name: 'Population density', short: 'Density', group: 'People', kind: 'area', say: 'People living in each area, per square kilometre of its land. Grey where nobody lives.', t: (s, i) => (s.pop[i] > 0 && s.km2[i] > 0 ? s.pop[i] / s.km2[i] : null), a: (a) => (a.km2 > 0 ? a.pop / a.km2 : null), f: (v) => `${fN(v)} per km²`, src: ['census-2022-evidence'] },
  { id: 'children', name: 'Children', short: 'Under 15', group: 'People', kind: 'area', thin: true, say: 'Share of residents under 15.', t: (s, i) => per(s.u15[i], s.aged[i]), a: (a) => per(a.u15, a.aged), f: pct, src: ['census-2022-evidence'] },
  { id: 'older', name: 'Older people', short: '60 and over', group: 'People', kind: 'area', thin: true, say: 'Share of residents aged 60 or more.', t: (s, i) => per(s.o60[i], s.aged[i]), a: (a) => per(a.o60, a.aged), f: pct, src: ['census-2022-evidence'] },
  { id: 'age', name: 'Median age', short: 'Median age', group: 'People', kind: 'area', thin: true, say: 'Half the residents are younger than this. Estimated from the census five- and ten-year age bands.', t: (s, i) => s.age[i], a: (a) => a.age, f: (v) => `${v.toFixed(1)} years`, src: ['census-2022-evidence'] },
  { id: 'household', name: 'People per home', short: 'Per home', group: 'People', kind: 'area', thin: true, say: 'Average number of people living in each occupied home.', t: (s, i) => s.size[i], a: (a) => a.size, f: (v) => v.toFixed(2), src: ['census-2022-evidence'] },
  { id: 'income', name: 'Household income', short: 'Income', group: 'Homes and income', kind: 'area', thin: true, say: 'Median monthly income of the person responsible for each home, among those with an income.', t: (s, i) => s.inc[i], a: (a) => a.inc, f: money, src: ['census-2022-renda'] },
  { id: 'empty', name: 'Empty homes', short: 'Vacant', group: 'Homes and income', kind: 'area', thin: true, say: 'Share of private homes the census found vacant. Homes kept for holidays or occasional use are not counted.', t: (s, i) => per(s.vac[i], s.priv[i]), a: (a) => per(a.vac, a.priv), f: pct, src: ['census-2022-basico'] },
  { id: 'favela', name: 'Favelas', short: 'In favelas', group: 'Homes and income', kind: 'area', cat: 'Favela or urban community', say: 'Census tracts IBGE classes as favelas and urban communities. By neighbourhood: share of residents living in them.', t: (s, i) => (s.pop[i] > 0 ? (s.type[i] === 1 ? 1 : 0) : null), a: (a) => per(a.favpop, a.pop), f: pct, src: ['census-2022-basico'] },
  { id: 'height', name: 'Building height', short: 'Height', group: 'The built city', kind: 'height', say: 'Every building coloured by its height.', src: [] },
  { id: 'landuse', name: 'Land use', short: 'Land use', group: 'The built city', kind: 'landuse', say: 'What the ground is used for, as mapped in OpenStreetMap.', src: [] },
];
const BUILT_SRC = { height: 'Instituto Pereira Passos building survey (2013), OpenStreetMap and Overture', landuse: 'OpenStreetMap land-use areas, as baked into the city' } as Record<string, string>;
// land-use colours match ground.ts (Okabe–Ito, distinguishable with colour-blindness)
const LANDUSE: [string, string][] = [['Homes', '#e69f00'], ['Shops and offices', '#0072b2'], ['Industry and rail yards', '#cc79a7'], ['Campuses and institutions', '#f0e442'], ['Parks, forest and green', '#009e73'], ['Construction', '#d55e00'], ['Beach', '#e6dcc0']];
const HEIGHT_TICKS = [3, 10, 25, 60, 150];
const FAVELA = '#e69f00';

/** viridis, the same curve as vRamp in env.ts, as a CSS colour */
function viridis(t: number): [number, number, number] {
  t = Math.min(1, Math.max(0, t)); const c = [[0.2777, 0.0054, 0.3341], [0.1051, 1.4046, 1.3846], [-0.3309, 0.2148, 0.0951], [-4.6342, -5.7991, -19.3324], [6.2283, 14.1799, 56.6906], [4.7764, -13.7451, -65.353], [-5.4355, 4.6459, 26.3124]];
  return [0, 1, 2].map((k) => { let v = c[6][k]; for (let j = 5; j >= 0; j--) v = c[j][k] + t * v; return Math.min(1, Math.max(0, v)); }) as [number, number, number];
}
const css = (c: [number, number, number]) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
const lin = (v: number) => Math.pow(v, 2.2);

export class CityViews {
  city: Area | null = null; hoods: Area[] = []; tracts: Tracts | null = null; manifest: Manifest | null = null;
  cur: ViewDef | null = null; by: By = 'tract'; focus = -1;
  /** called when the view, its grain or the focused neighbourhood changes */
  onChange: (() => void)[] = [];
  private ids: Uint16Array | null = null; private loading: Promise<void> | null = null; private colTex: THREE.DataTexture; private col = new Float32Array(128 * 128 * 4);
  private sorted = new Map<string, number[]>();
  legend = h('section', { class: 'vlegend', hidden: true, 'aria-label': 'View legend' });
  tip = h('div', { class: 'vtip', hidden: true });
  constructor(private base = 'stats/') {
    this.colTex = new THREE.DataTexture(this.col, 128, 128, THREE.RGBAFormat, THREE.FloatType); this.colTex.minFilter = this.colTex.magFilter = THREE.NearestFilter; this.colTex.generateMipmaps = false; this.colTex.needsUpdate = true; U.uViewCol.value = this.colTex;
  }
  /** Small files for the vitals and the cards; the map texture and tract table wait until a view is opened. */
  async init() {
    const j = (f: string) => fetch(this.base + f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
    [this.city, this.hoods, this.manifest] = await Promise.all([j('city.json'), j('bairros.json'), j('manifest.json')]);
  }
  private full() {
    return (this.loading ??= (async () => {
      const [t, blob] = await Promise.all([fetch(this.base + 'tracts.json').then((r) => r.json()), fetch(this.base + 'ids.png').then((r) => r.blob())]);
      const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(bmp, 0, 0);
      const px = cx.getImageData(0, 0, bmp.width, bmp.height).data, ids = new Uint16Array(bmp.width * bmp.height); for (let i = 0; i < ids.length; i++) ids[i] = px[i * 4] * 256 + px[i * 4 + 1]; cv.width = cv.height = 0;
      const tex = new THREE.Texture(bmp); tex.flipY = false; tex.premultiplyAlpha = false; tex.colorSpace = THREE.NoColorSpace; tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
      const f = this.manifest!.frame; U.uViewIds.value = tex; U.uViewBox.value.set(f.x0, f.n0, f.x1 - f.x0, f.n1 - f.n0); this.tracts = t; this.ids = ids;
    })().catch((e) => { this.loading = null; throw e; }));
  }
  ready() { return !!this.tracts; }
  def(id: string) { return VIEW_DEFS.find((d) => d.id === id) ?? null; }
  /** Turn a view on (or off with null). Resolves once its data is on the map. */
  async set(id: string | null, by?: By) {
    const d = id ? this.def(id) : null; if (by) this.by = by; this.tip.hidden = true;
    if (d?.kind === 'area') { try { await this.full(); } catch { this.cur = null; this.render(); return false; } }
    this.cur = d; if (d) { U.uView.value = d.kind === 'area' ? 1 : d.kind === 'height' ? 2 : 3; U.uViewBy.value = this.by === 'hood' ? 1 : 0; this.paint(); }
    this.render(); for (const f of this.onChange) f(); return true;
  }
  setFocus(i: number) { if (i === this.focus) return; this.focus = i; U.uViewHood.value = i >= 0 ? i + 1 : 0; for (const f of this.onChange) f(); }
  tick(dt: number) { const k = U.uViewK.value, g = this.cur ? 1 : 0; U.uViewK.value = Math.abs(g - k) < 0.003 ? g : k + (g - k) * (1 - Math.exp(-dt * 5)); if (!this.cur && U.uViewK.value === 0) U.uView.value = 0; }

  // ------------------------------------------------------------ values
  /** values of every unit at the current grain, index = unit */
  private values(d: ViewDef, by = this.by): N[] { if (by === 'hood' || !this.tracts) return this.hoods.map((a) => d.a?.(a) ?? null); const t = this.tracts; return t.pop.map((_, i) => d.t?.(t, i) ?? null); }
  private sortedOf(d: ViewDef, by = this.by) { const k = d.id + by; let s = this.sorted.get(k); if (!s) { s = this.values(d, by).filter((v): v is number => v != null && isFinite(v)).sort((a, b) => a - b); this.sorted.set(k, s); } return s; }
  /** where a value sits among all units at this grain, 0..1 */
  rank(d: ViewDef, v: number, by = this.by) { const s = this.sortedOf(d, by); if (s.length < 2) return 0.5; let lo = 0, hi = s.length; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < v) lo = m + 1; else hi = m; } let up = lo; while (up < s.length && s[up] === v) up++; return ((lo + up - 1) / 2) / (s.length - 1); }
  quantile(d: ViewDef, q: number, by = this.by) { const s = this.sortedOf(d, by); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] : NaN; }
  private categorical(d: ViewDef) { return !!d.cat && this.by === 'tract'; }
  private paint() {
    const d = this.cur; if (!d || d.kind !== 'area') return; this.col.fill(0); const v = this.values(d), cat = this.categorical(d), fav = new THREE.Color(FAVELA);
    v.forEach((x, i) => {
      if (x == null || !isFinite(x)) return; let r: number, g: number, b: number, a = 1;
      if (cat) { if (x < 0.5) return; [r, g, b] = [fav.r, fav.g, fav.b]; } else { [r, g, b] = viridis(this.rank(d, x)).map(lin); }
      if (d.thin && this.by === 'tract' && this.tracts) { const t = this.tracts, dens = t.km2[i] > 0 ? t.pop[i] / t.km2[i] : 0, s = Math.min(1, Math.max(0, (dens - 100) / 2900)); a = 0.28 + 0.72 * s * s * (3 - 2 * s); }
      const o = (i + 1) * 4; this.col[o] = r; this.col[o + 1] = g; this.col[o + 2] = b; this.col[o + 3] = a;
    });
    this.colTex.needsUpdate = true;
  }
  fmt(d: ViewDef, v: N) { return v == null || !isFinite(v) ? 'not published' : d.f ? d.f(v) : String(v); }

  // ------------------------------------------------------------ the map under the pointer
  /** tract index and neighbourhood index at a world point, -1 where none */
  at(x: number, z: number): { tract: number; hood: number } {
    const f = this.manifest?.frame, t = this.tracts; if (!f || !t || !this.ids) return { tract: -1, hood: -1 };
    const c = Math.floor((x - f.x0) / f.res), r = Math.floor((f.n1 + z) / f.res); if (c < 0 || r < 0 || c >= f.w || r >= f.h) return { tract: -1, hood: -1 };
    const id = this.ids[r * f.w + c] - 1; return { tract: id, hood: id >= 0 ? t.h[id] : -1 };
  }
  /** one line for the pointer: where, and the value there */
  describe(x: number, z: number): string | null {
    const d = this.cur; if (!d || d.kind !== 'area') return null; const p = this.at(x, z); if (p.tract < 0) return null; const hood = this.hoods[p.hood];
    if (this.by === 'hood') return `${hood.n}: ${this.fmt(d, d.a!(hood))}`;
    const t = this.tracts!, v = d.t!(t, p.tract), fav = t.type[p.tract] === 1 ? ' · favela' : '';
    const val = this.categorical(d) ? (v == null ? 'nobody lives here' : v > 0.5 ? 'favela or urban community' : 'not a favela tract') : v == null && t.pop[p.tract] === 0 ? 'nobody lives here' : this.fmt(d, v);
    return `${hood.n}, this tract${this.categorical(d) ? '' : fav}: ${val}`;
  }

  // ------------------------------------------------------------ legend
  private sourceLine(d: ViewDef) {
    if (d.kind !== 'area') return BUILT_SRC[d.id] ?? '';
    const S = this.manifest?.sources ?? []; return d.src.map((id) => S.find((s) => s.id === id)).filter(Boolean).map((s) => `${s!.provider}, ${s!.name.replace(/^IBGE /, '')}${s!.via === 'Evidence' ? ', via Evidence' : ''} (${s!.release ?? ''})`).join('; ');
  }
  render() {
    const d = this.cur, L = this.legend; L.hidden = !d; if (!d) { L.replaceChildren(); this.tip.hidden = true; return; }
    let scale: Node;
    if (d.kind === 'landuse') scale = h('ul', { class: 'sw' }, ...LANDUSE.map(([n, c]) => h('li', {}, h('i', { style: `background:${c}` }), n)));
    else if (d.kind === 'height') { const t = (m: number) => Math.log2(m / 3) / Math.log2(50); scale = h('div', { class: 'ramp' }, h('div', { class: 'bar', style: `background:linear-gradient(90deg,${[0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => css(viridis(x))).join(',')})` }), h('div', { class: 'ticks' }, ...HEIGHT_TICKS.map((m, i) => h('span', { style: `left:${t(m) * 100}%` }, `${m}${i === HEIGHT_TICKS.length - 1 ? '+' : ''} m`)))); }
    else if (this.categorical(d)) scale = h('ul', { class: 'sw' }, h('li', {}, h('i', { style: `background:${FAVELA}` }), d.cat!), h('li', {}, h('i', { style: 'background:#8a8984' }), 'Other tracts'));
    else {
      const qs = [0.05, 0.5, 0.95], city = this.city ? d.a?.(this.city) : null;
      scale = h('div', { class: 'ramp' }, h('div', { class: 'bar', style: `background:linear-gradient(90deg,${[0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => css(viridis(x))).join(',')})` }, city != null ? h('b', { class: 'city', style: `left:${this.rank(d, city) * 100}%`, title: `Whole city: ${this.fmt(d, city)}` }) : null), h('div', { class: 'ticks' }, ...qs.map((q) => h('span', { style: `left:${q * 100}%` }, this.fmt(d, nice(this.quantile(d, q))).replace(' per km²', '').replace(' years', '')))));
    }
    const grain = d.kind === 'area' ? h('div', { class: 'chips' }, ...(['tract', 'hood'] as By[]).map((b) => h('button', { class: this.by === b ? 'on' : '', onclick: () => void this.set(d.id, b) }, b === 'tract' ? 'Census tracts' : 'Neighbourhoods'))) : null;
    const note = d.kind === 'area' && !this.categorical(d) ? `Colours run from the lowest ${this.by === 'tract' ? 'tracts' : 'neighbourhoods'} (purple) to the highest (yellow), in equal steps of rank.${d.thin && this.by === 'tract' ? ' Faded where few people live.' : ''}${this.city && d.a?.(this.city) != null ? ` The mark is the whole city: ${this.fmt(d, d.a!(this.city))}.` : ''}` : '';
    L.replaceChildren(...[h('div', { class: 'dh' }, h('h2', {}, d.name), h('button', { onclick: () => void this.set(null), 'aria-label': 'Close the view' }, 'Off')), h('p', { class: 'say' }, d.say), scale, note ? h('p', { class: 'note' }, note) : null, grain, h('p', { class: 'prov soft' }, this.sourceLine(d))].filter((x): x is HTMLElement => !!x));
  }

  // ------------------------------------------------------------ cards
  private ord(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  /** rank among the neighbourhoods, highest first */
  hoodRank(d: ViewDef, i: number) { const v = d.a?.(this.hoods[i]); if (v == null) return null; let r = 1, n = 0; for (const a of this.hoods) { const x = d.a!(a); if (x == null) continue; n++; if (x > v) r++; } return { r, n }; }
  /** One row per figure: name, value, and how it compares. Every row turns its view on. */
  private figures(a: Area, i: number | null, go: (id: string) => void) {
    const rows: Node[] = [], row = (id: string, label: string, val: string, cmp = '') => rows.push(h('button', { class: 'vrow' + (this.cur?.id === id ? ' on' : ''), onclick: () => go(id), title: id ? `Show ${this.def(id)?.name.toLowerCase()} on the map` : '' }, h('span', {}, label), h('b', {}, val), h('em', {}, cmp)));
    const cmp = (id: string) => { const d = this.def(id)!; if (i == null) return ''; const c = this.city ? d.a?.(this.city) : null, rk = this.hoodRank(d, i); return [c != null ? `city ${this.fmt(d, c).replace(' per km²', '')}` : '', rk ? `${this.ord(rk.r)} of ${rk.n}` : ''].filter(Boolean).join(' · '); };
    const v = (id: string) => { const d = this.def(id)!; return this.fmt(d, d.a!(a)); };
    row('density', 'People', big(a.pop), i == null ? `${fN(a.km2)} km²` : `${a.km2.toFixed(1)} km²`);
    row('density', 'Density', v('density'), cmp('density'));
    row('income', 'Income', v('income'), cmp('income'));
    row('age', 'Median age', v('age'), cmp('age'));
    row('children', 'Under 15', v('children'), cmp('children'));
    row('older', '60 and over', v('older'), cmp('older'));
    row('household', 'Per home', a.size != null ? `${a.size.toFixed(2)} people` : 'not published', cmp('household'));
    row('empty', 'Vacant homes', v('empty'), `${fN(a.vac)} of ${fN(a.priv)}${a.occ ? `, plus ${fN(a.occ)} occasional` : ''}`);
    row('favela', 'In favelas', v('favela'), a.favpop ? `${fN(a.favpop)} people, ${fN(a.favtracts)} ${a.favtracts === 1 ? 'tract' : 'tracts'}` : 'no favela tracts');
    return h('div', { class: 'vrows' }, ...rows);
  }
  private sources() { const S = this.manifest?.sources ?? []; return h('p', { class: 'prov soft' }, 'IBGE Census 2022: ', ...S.map((s, k) => [k ? '; ' : '', s.name.replace(/^IBGE Census 2022, /, ''), s.via === 'Evidence' ? ' via Evidence' : '', s.release ? ` (${s.release})` : '']).flat(), '. Census day was 1 August 2022.'); }
  hoodCard(i: number, go: (id: string) => void, extra: Node[] = []): Node[] {
    const a = this.hoods[i]; if (!a) return [h('p', { class: 'gone' }, 'No census figures for this neighbourhood.')];
    return [h('p', { class: 'kick' }, 'Neighbourhood'), h('h2', {}, a.n), this.figures(a, i, go), ...extra, this.sources()];
  }
  cityCard(go: (id: string) => void, hood: (i: number) => void, extra: Node[] = []): Node[] {
    const c = this.city; if (!c) return [h('p', { class: 'gone' }, 'City figures are not available.')];
    const d = this.cur?.kind === 'area' ? this.cur : this.def('density')!, ranked = this.hoods.map((a, i) => ({ i, v: d.a!(a) })).filter((x): x is { i: number; v: number } => x.v != null).sort((a, b) => b.v - a.v);
    const low = ranked.length ? ranked[ranked.length - 1].v : NaN, ties = ranked.filter((x) => x.v === low).length;
    const list = (l: typeof ranked) => h('ol', { class: 'rank' }, ...l.map((x) => h('li', {}, h('button', { onclick: () => hood(x.i) }, h('span', {}, this.hoods[x.i].n), h('em', {}, this.fmt(d, x.v))))));
    return [h('p', { class: 'kick' }, `City · ${c.bairros ?? this.hoods.length} neighbourhoods, ${fN(c.tracts)} census tracts`), h('h2', {}, 'Rio de Janeiro'), this.figures(c, null, go), ...extra,
      h('h3', {}, `${d.name}: highest`), list(ranked.slice(0, 5)), h('h3', {}, `${d.name}: lowest`), ties > 5 ? h('p', { class: 'quiet' }, `${ties} neighbourhoods share the lowest value, ${this.fmt(d, low)}.`) : list(ranked.slice(-5).reverse()), this.sources()];
  }
  /** the city's headline figures for the vitals strip: label, value, view */
  vitals(): [string, string, string][] {
    const c = this.city; if (!c) return []; const g = (id: string) => { const d = this.def(id)!; return this.fmt(d, d.a!(c)); };
    return [['People', big(c.pop), 'density'], ['Median income', g('income'), 'income'], ['Median age', g('age').replace(' years', ''), 'age'], ['Vacant homes', g('empty'), 'empty'], ['In favelas', g('favela'), 'favela']];
  }
  /** the views drawer */
  drawer(city: () => void): Node[] {
    const groups = [...new Set(VIEW_DEFS.map((d) => d.group))], c = this.city;
    return [h('div', { class: 'dh' }, h('h2', {}, 'Views'), this.cur ? h('button', { onclick: () => void this.set(null) }, 'Off') : null),
      h('p', { class: 'quiet' }, 'One thing at a time, over a quiet grey city. Point at the map to read values.'),
      ...groups.map((g) => h('fieldset', {}, h('legend', {}, g), ...VIEW_DEFS.filter((d) => d.group === g).map((d) => h('button', { class: 'vpick' + (this.cur?.id === d.id ? ' on' : ''), 'aria-pressed': String(this.cur?.id === d.id), onclick: () => void this.set(this.cur?.id === d.id ? null : d.id) }, h('span', {}, d.name), h('em', {}, c && d.a ? this.fmt(d, d.a(c)) : ''))))),
      c ? h('div', { class: 'acts' }, h('button', { onclick: city }, 'Rio in numbers')) : null].filter((x): x is HTMLDivElement | HTMLFieldSetElement => !!x);
  }
}
