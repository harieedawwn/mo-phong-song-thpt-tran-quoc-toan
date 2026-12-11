// Controls of Sóng dừng trên lò xo: Trên dây ↔ Trên lò xo keeps n/A/v/end/toggles and restarts at t = 0; toggles, ▶/❚❚, ⏭, ↻ work in spring kind;
// node/antinode positions (graph == spring), strain sign at nodes (compressed/stretched bands sit at nodes, not antinodes).
// Usage: node tools/check-spring-ui.mjs [WxH]   (server: node tools/serve.mjs). Exit 1 on any violation.
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({chromium} = require('./node_modules/playwright')); } catch { ({chromium} = require('playwright')); }
const [w, h] = (process.argv[2] || '1366x768').split('x').map(Number);
const BASE = 'http://localhost:8765/mo-phong-song-thpt-tran-quoc-toan/';
const b = await chromium.launch(), ctx = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1});
const bad = [], ok = []; const p = await ctx.newPage();
p.on('pageerror', e => bad.push('pageerror ' + e.message)); p.on('console', m => m.type() === 'error' && bad.push('console ' + m.text()));
const chk = (c, msg) => (c ? ok : bad).push((c ? 'ok   ' : 'FAIL ') + msg);
await p.goto('about:blank'); await p.goto(BASE + '#mode=standing&end=free&nodlg=1', {waitUntil: 'load'}); await p.waitForTimeout(800);
// non-default values, string kind
await p.evaluate(async () => { const {set} = await import('./js/state.js'); set('stN', 4); set('stA', 3); set('stv', 8); set('stShowS', false); set('track', false); set('beadK', 1.4); });
const snap = () => p.evaluate(() => { const s = window.__app.state; return JSON.stringify([s.stN, s.stA, s.stv, s.stEnd, s.stShowT, s.stShowR, s.stShowS, s.track, s.beadsOnly, s.beadK]); });
const before = await snap();
await p.waitForTimeout(1500);
const tBefore = await p.evaluate(() => window.__app.state.t);
await p.getByRole('button', {name: 'Trên lò xo'}).click(); await p.waitForTimeout(250);
const r1 = await p.evaluate(() => ({kind: window.__app.state.stKind, t: window.__app.state.t, playing: window.__app.state.playing, kd: window.__app.dbg().L.kd}));
chk(tBefore > 0.05, `string was running before switch (t=${tBefore.toFixed(2)} s, slow-motion time)`);
chk(r1.kind === 'spring' && r1.kd === 'spring', 'Trên lò xo selected, layout switched');
chk((await snap()) === before, 'n/A/v/end/toggles/beadK kept after Trên dây → Trên lò xo');
chk(r1.t < 0.3 && r1.playing, `restart at t = 0 and still playing (t=${r1.t.toFixed(3)} s)`);
// toggles in spring kind
const pix = () => p.evaluate(() => { const c = document.getElementById('cv'), x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 97) s = (s * 31 + d[i]) | 0; return s; });
for (const [name, key] of [['Phần tử đỏ', 'track'], ['Chỉ phần tử', 'beadsOnly'], ['Sóng tới', 'stShowT'], ['Sóng phản xạ', 'stShowR'], ['Sóng tổng hợp', 'stShowS']]) {
  const v0 = await p.evaluate(k => window.__app.state[k], key);
  await p.locator('.tg', {hasText: new RegExp('^' + name + '$')}).first().click(); await p.waitForTimeout(150);
  const v1 = await p.evaluate(k => window.__app.state[k], key);
  chk(v1 === !v0, `toggle ${name} flips ${key} in spring kind`);
}
// beadK slider / n chips still work
await p.getByRole('button', {name: '2', exact: true}).click(); await p.waitForTimeout(200);
chk(await p.evaluate(() => window.__app.state.stN === 2 && window.__app.dbg().L.n === 2 && window.__app.state.t < 0.5), 'n chip 2 re-lays out the spring and restarts');
// ▶/❚❚, ⏭, ↻
await p.click('#btn-play'); await p.waitForTimeout(200);
chk(!(await p.evaluate(() => window.__app.state.playing)), '❚❚ pauses');
const t0 = await p.evaluate(() => window.__app.state.t); await p.click('#btn-step'); await p.waitForTimeout(150);
const t1 = await p.evaluate(() => window.__app.state.t);
chk(t1 > t0, `⏭ steps while paused (Δt = ${(t1 - t0).toFixed(4)} s)`);
await p.click('#btn-restart'); await p.waitForTimeout(150);
chk(await p.evaluate(() => window.__app.state.t === 0), '↻ restarts at t = 0');
await p.click('#btn-play'); await p.waitForTimeout(400);
chk(await p.evaluate(() => window.__app.state.playing && window.__app.state.t > 0), '▶ plays again');
// back to string: kept again
await p.getByRole('button', {name: 'Trên dây'}).click(); await p.waitForTimeout(250);
chk(await p.evaluate(() => window.__app.state.stKind === 'string' && window.__app.dbg().L.kd === 'string' && window.__app.state.t < 0.3), 'Trên lò xo → Trên dây works and restarts');
// geometry (steady state): graph node/antinode x == spring node/antinode x; strain sign at nodes; zero strain at antinodes
for (const end of ['fixed', 'free']) for (const n of [1, 2, 3, 6]) {
  await p.goto('about:blank'); await p.goto(BASE + `#mode=standing&kind=spring&end=${end}&nodlg=1`, {waitUntil: 'load'}); await p.waitForTimeout(500);
  await p.evaluate(async n => { const {set} = await import('./js/state.js'); set('stN', n); set('stA', 6); }, n);
  await p.evaluate(n => new Promise(res => { const t0 = performance.now(); const t = () => { const L = window.__app.dbg().L; (L.n === n && L.steady) || performance.now() - t0 > 30000 ? res() : setTimeout(t, 100); }; t(); }), n);
  const g = await p.evaluate(() => new Promise(res => {
    const {L, xs} = window.__app.dbg(); let nodeOff = 0, antOff = 0, signBad = 0, signN = 0, antStrain = 0, nodeStrain = 0; const t0 = performance.now();
    const tick = () => {
      for (const x of L.nodes) { const i = Math.round(x / L.dx); nodeOff = Math.max(nodeOff, Math.abs(x - i * L.dx)); }
      for (const x of L.anti) { const i = Math.round(x / L.dx); antOff = Math.max(antOff, Math.abs(x - i * L.dx)); }
      if (Math.abs(L.T) > 0.5) {
        for (const x of L.nodes) { const i = Math.round(x / L.dx); if (i < 1 || i >= L.N - 1) continue; const st = (xs[i + 1] - xs[i - 1]) / (2 * L.dx) - 1, ex = Math.cos(L.K * x) * L.T; signN++; if (st * ex <= 0) signBad++; nodeStrain = Math.max(nodeStrain, Math.abs(st)); }
        for (const x of L.anti) { const i = Math.round(x / L.dx); if (i < 1 || i >= L.N - 1) continue; antStrain = Math.max(antStrain, Math.abs((xs[i + 1] - xs[i - 1]) / (2 * L.dx) - 1)); }
      }
      performance.now() - t0 < 1500 ? requestAnimationFrame(tick) : res({nodeOff, antOff, signBad, signN, antStrain, nodeStrain});
    };
    requestAnimationFrame(tick);
  }));
  const tag = `[${end} n=${n}]`;
  chk(g.nodeOff <= 1 && g.antOff <= 1, `${tag} graph node/antinode x = spring bead x (±${Math.max(g.nodeOff, g.antOff).toFixed(2)} px)`);
  chk(g.signBad === 0 && g.signN > 0 || g.signN === 0, `${tag} strain sign at nodes = band colour (${g.signN} samples, ${g.signBad} wrong)`);
  chk(g.antStrain < Math.max(0.01, 0.08 * g.nodeStrain), `${tag} strain at antinodes ≈ 0 (${g.antStrain.toFixed(4)} vs node ${g.nodeStrain.toFixed(4)})`);
}
await b.close();
console.log(ok.join('\n')); console.log(bad.length ? bad.join('\n') : `OK: ${ok.length} checks`);
process.exit(bad.some(x => x.startsWith('FAIL') || !x.startsWith('ok')) ? 1 : 0);
