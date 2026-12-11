// Helper: node tools/shot-st.mjs <name> <hash> <WxH> [mobile] — runs, shoots running + paused PNGs (shots/<name>-run|paused.png)
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({chromium} = require('./node_modules/playwright')); } catch { ({chromium} = require('playwright')); }
const [name, hash, vp, mob] = process.argv.slice(2);
const [w, h] = vp.split('x').map(Number), mobile = !!mob;
const b = await chromium.launch(), ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1});
const p = await ctx.newPage(); const errs = [];
p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://localhost:${process.env.PORT || 8765}/mo-phong-song-thpt-tran-quoc-toan/#` + hash + '&nodlg=1', {waitUntil: 'load'});
await p.waitForTimeout(1500); await p.evaluate(() => window.__app.play());
await p.waitForTimeout(+process.env.WAIT || 9000);
await p.screenshot({path: `shots/${name}-run.png`});
await p.evaluate(() => window.__app.pause()); await p.waitForTimeout(600);
if (process.env.STEPS) { await p.evaluate(() => window.__app.restart()); for (let i = 0; i < +process.env.STEPS; i++) await p.click('#btn-step'); await p.waitForTimeout(800); }
await p.screenshot({path: `shots/${name}-paused.png`});
console.log(errs.length ? errs.join('\n') : 'ok'); await b.close();
