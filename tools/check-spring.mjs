// Invariants of Sóng dừng trên lò xo (standing-spring.js), measured over ≥ 2 s of steady state (several periods) in a real browser.
// Usage: node tools/check-spring.mjs [WxH]   (server: node tools/serve.mjs). Exit 1 on any violation. Cases: end × n = 1…6 × Cỡ hạt ×1 / ×1,8, A max.
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({chromium} = require('./node_modules/playwright')); } catch { ({chromium} = require('playwright')); }
const [w, h] = (process.argv[2] || '1366x768').split('x').map(Number), mobile = w < 700 || h < 500;
const BASE = 'http://localhost:8765/mo-phong-song-thpt-tran-quoc-toan/';
const b = await chromium.launch(), ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1});
const bad = []; let cases = 0;
const p = await ctx.newPage();
p.on('pageerror', e => bad.push('pageerror ' + e.message)); p.on('console', m => m.type() === 'error' && bad.push('console ' + m.text()));
for (const end of ['fixed', 'free']) for (const bead of [1, 1.8]) {
  await p.goto('about:blank');
  await p.goto(BASE + `#mode=standing&kind=spring&end=${end}&bead=${bead}&nodlg=1`, {waitUntil: 'load'});
  await p.waitForTimeout(600);
  for (let n = 1; n <= 6; n++) {
    cases++;
    await p.evaluate(async n => { const {set} = await import('./js/state.js'); set('stN', n); set('stA', 6); window.__app.play(); }, n);
    const ok = await p.evaluate(n => new Promise(res => {
      const t0 = performance.now();
      const tick = () => { const L = window.__app.dbg().L; if (L.n === n && L.kd === 'spring' && L.steady) res(true); else if (performance.now() - t0 > 25000) res(false); else setTimeout(tick, 100); };
      tick();
    }), n);
    const tag = `[${w}x${h} ${end} n=${n} ×${bead}]`;
    if (!ok) { bad.push(tag + ' never reached steady state'); continue; }
    const r = await p.evaluate(() => new Promise(res => {
      const d = window.__app.dbg(), {L, xs, S} = d, N = L.N; const rest = i => L.xc + i * L.dx;
      let minGap = 1e9, nodeMax = 0, lastMax = 0, antMax = 0, frames = 0, inv = 0; const t0 = performance.now();
      const tick = () => {
        for (let i = 0; i < N - 1; i++) { const g = xs[i + 1] - xs[i] - (2 * L.r + 3); if (g < minGap) minGap = g; if (xs[i + 1] <= xs[i]) inv++; }
        for (let i = 0; i < N; i++) { const dsp = Math.abs(xs[i] - rest(i)); if (Math.abs(S[i]) < 1e-3 && i > 0) nodeMax = Math.max(nodeMax, dsp); if (Math.abs(S[i]) > 0.999) antMax = Math.max(antMax, dsp); }
        lastMax = Math.max(lastMax, Math.abs(xs[N - 1] - rest(N - 1))); frames++;
        performance.now() - t0 < 2500 ? requestAnimationFrame(tick) : res({minGap, nodeMax, lastMax, antMax, frames, inv, As: L.As, apx: L.apx, r: L.r, dx: L.dx, free: L.sg > 0});
      };
      requestAnimationFrame(tick);
    }));
    const msg = `${tag} gap≥${r.minGap.toFixed(2)} node|u|≤${r.nodeMax.toFixed(2)} last≤${r.lastMax.toFixed(2)} antinode≤${r.antMax.toFixed(1)} As=${r.As.toFixed(1)}/${r.apx.toFixed(0)}px r=${r.r.toFixed(1)} dx=${r.dx.toFixed(1)}`;
    if (process.env.V) console.log(msg);
    if (r.minGap < -0.02) bad.push(msg + ' → beads touch (gap < 2r+3)');
    if (r.inv) bad.push(msg + ' → bead order inverted');
    if (r.nodeMax >= 1) bad.push(msg + ' → a node bead moves ≥ 1 px');
    if (end === 'fixed' && r.lastMax >= 0.5) bad.push(msg + ' → fixed end moves');
    if (end === 'free' && r.lastMax < 0.9 * r.As) bad.push(msg + ' → free end does not move with the antinode amplitude');
    if (r.As < 3) bad.push(msg + ' → drawn amplitude < 3 px (nothing visible)');
  }
}
await b.close();
console.log(bad.length ? bad.join('\n') : `OK: ${cases} cases (${w}x${h}): gaps ≥ 2r+3, nodes still, fixed end still, free end at full amplitude`);
process.exit(bad.length ? 1 : 0);
