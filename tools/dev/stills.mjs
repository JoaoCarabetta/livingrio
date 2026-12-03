// High-resolution stills and social images:  node tools/dev/stills.mjs [url]
import { launch } from './browser.mjs'; import { mkdirSync, writeFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:8787/', O = 'release/media/screenshots'; mkdirSync(O, { recursive: true });
const b = await launch(1920, 1080), ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +(process.env.LB_DPR ?? 1.75) }), p = await ctx.newPage(); await p.addInitScript(() => { localStorage.setItem('lb.met', 'true'); sessionStorage.setItem('lb.force', '1'); });
await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.lb?.app && !document.querySelector('.boot'), null, { timeout: 90000 }); await p.evaluate(() => { lb.e.pxBudget = 1e9; lb.e.setQuality('high'); lb.e.auto = false; lb.e.post.dof = 0.7; }); await p.waitForTimeout(9000);
const only = process.argv[3];
const shot = async (n, { pose, light = null, preview = null, ui = false, glyphs = false, labels = false, js = '', follow = null, xray = 0, wait = 3000 }) => {
  if (only && !new RegExp(only).test(n)) return;
  if (follow) await p.waitForFunction((f) => [...lb.fleet.tracks.values()].some((0, eval)('(t)=>' + f)), follow.f, { timeout: 240000, polling: 400 }).catch(() => console.log(n, 'no subject'));
  await p.evaluate(({ pose, light, preview, ui, glyphs, labels, js, follow, xray }) => { const L = lb, r = L.e.rig; r.follow = null; r.drift = 0; L.app.select(null); L.app.close(); L.clock.preview = preview; L.clock.setLight(light); L.clock.fire(); L.fleet.xray = xray; document.getElementById('ui').style.opacity = ui ? 1 : 0; L.labels.on = labels; L.world.group.visible = glyphs; if (pose) r.snap(pose); if (js) (0, eval)(js); if (follow) { const t = [...L.fleet.tracks.values()].filter((t) => (0, eval)('(t)=>' + follow.f)(t)).sort((a, b) => (0, eval)('(t)=>' + (follow.s ?? '0'))(a) - (0, eval)('(t)=>' + (follow.s ?? '0'))(b))[0]; if (t) { const v = L.fleet.pos(t.e.id), az = follow.to ? (Math.atan2(follow.to[0] - v.x, v.z - follow.to[1]) * 180) / Math.PI : t.hd + (follow.az ?? 40); r.snap({ x: v.x, z: v.z, dist: follow.dist, az: az + (follow.daz ?? 0), tilt: follow.tilt }); r.startFollow(() => L.fleet.pos(t.e.id)); r.followBlend = 1; r.focusY = v.y; if (ui) L.app.select({ t: 'entity', id: t.e.id }); window.__last = t.e.label; } } }, { pose, light, preview, ui, glyphs, labels, js, follow, xray });
  await p.waitForTimeout(1500); await p.waitForFunction(() => lb.e.city.pending === 0 && lb.e.city.stats().queue === 0, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(wait);
  if (ui || labels) { const f = `${O}/${n}.png`; await p.screenshot({ path: f, timeout: 60000 }); } else { const u = await p.evaluate(() => { lb.e.frame(0.001, performance.now()); return lb.e.canvas.toDataURL('image/png'); }); writeFileSync(`${O}/${n}.png`, Buffer.from(u.split(',')[1], 'base64')); } console.log(n);
};
// clear-sky previews say so in their captions; 'live' shots keep the real weather
const CLEAR = "lb.clock.weather = () => ({ cloud: 0.15, tempC: 28, wx: 'clear', windMps: 3, windDir: 150, visibilityM: 30000 })";
await shot('01-sugarloaf-golden-hour', { pose: { x: 300, z: 4200, dist: 4800, az: 315, tilt: 19 }, light: 17.9, js: CLEAR });
await shot('02-copacabana-night', { pose: { x: -1500, z: 7000, dist: 3600, az: 315, tilt: 24 }, light: 19.9, js: CLEAR });
await shot('03-cristo-redentor', { pose: { x: -3857, z: 4994, dist: 1100, az: 250, tilt: 16 }, light: 16.5, js: CLEAR });
await shot('04-centro-night', { pose: { x: -600, z: -450, dist: 3600, az: 290, tilt: 30 }, light: 20.2, js: CLEAR });
await shot('05-lagoa-ipe-bloom', { pose: { x: -4030, z: 7330, dist: 3000, az: 300, tilt: 30 }, light: 15.5, preview: 'spring', js: CLEAR });
await shot('06-rio-niteroi-bridge', { pose: { x: 2500, z: -4500, dist: 7000, az: 60, tilt: 22 }, light: 17.6, js: CLEAR });
await shot('07-whole-city-night', { pose: { x: -24000, z: 3000, dist: 60000, az: 350, tilt: 50 }, light: 20, js: CLEAR });
await shot('12-app-live', { pose: { x: 300, z: 4200, dist: 4800, az: 315, tilt: 20 }, light: null, ui: true, glyphs: true, labels: true, js: 'delete lb.clock.weather' });
await b.close();
