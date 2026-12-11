// Boot, render loop, canvas sizing, mode routing. Exposes window.__app for the checker.
import {state, bus, set} from './state.js';
import {mountShell, toggleFull, uiStore, view} from './ui.js';
import {makeGrid} from './draw/grid.js';
import {setBallDpr} from './draw/ball.js';
import {fx, C, font, textW, roundRect} from './draw/ink.js';
import {freqParts, timeParts, lenParts, speedParts} from './fmt.js';
import waves from './modes/waves.js';
import sound from './modes/sound.js';
import surface from './modes/surface.js';
import standing from './modes/standing.js';
import em from './modes/em.js';
import './audio.js';

const MODES = [waves, sound, surface, standing, em];
const ALIAS = {transverse: 'waves', longitudinal: 'sound'};   // old #mode= links keep working
const byId = id => MODES.find(m => m.id === (ALIAS[id] || id));
const canvas = document.getElementById('cv'), stage = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let zs = 1, zx = 0, zy = 0;       // stage zoom (1–4×) and pan, CSS px
const zbtn = document.getElementById('btn-zoom');
let mode = MODES[0], W = 0, H = 0, grid = null, dirty = true, raf = 0, last = 0, fadeT0 = 0;
const FADE = 250, calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
// annotations (annotate()) exist only while paused: fade in over 0,25 s after Pause, vanish at once on Play
function startFade() { if (calm) fx.a = 1; else { fx.a = 0; fadeT0 = performance.now(); } }

function play() { set('playing', true); }
function pause() { set('playing', false); }
function toggle() { state.playing ? pause() : play(); }
function restart() { state.t = 0; if (mode.reset) mode.reset(); dirty = true; }
function modeFromHash() { const m = /mode=([a-z]+)/.exec(location.hash); return m && byId(m[1]) ? byId(m[1]).id : null; }

// step (paused only): advance one twelfth of the current mode's period and redraw (annotations stay)
function step() { if (state.playing) return; const f = mode.metrics().f; if (f > 0) { const dt = 1 / f / 12; state.t += dt; mode.update(dt); } dirty = true; }
const ui = mountShell({modes: MODES, onMode: id => setMode(id), onRestart: restart, onToggle: toggle, onStep: step});

// readout chip collapse: a small ‹ at its right edge folds it into a 28 px "ⓘ" button (remembered)
const chipTab = document.getElementById('chip-tab');
const SHOW_CHIP = false;   // teacher: no readout box on the stage (kept in code, switched off)
let chipOpen = uiStore.get('ui.chip') !== '0', chipX = -1, chipY = -1;
function syncChipTab() {
  chipTab.textContent = chipOpen ? '‹' : 'ⓘ';
  const t = chipOpen ? 'Thu gọn bảng số liệu' : 'Hiện bảng số liệu';
  chipTab.title = t; chipTab.setAttribute('aria-label', t); chipTab.classList.toggle('closed', !chipOpen);
  if (!chipOpen) placeChipTab(8, 8);
}
function placeChipTab(x, y) { if (x !== chipX || y !== chipY) { chipX = x; chipY = y; chipTab.style.left = x + 'px'; chipTab.style.top = y + 'px'; } }
chipTab.addEventListener('click', () => { chipOpen = !chipOpen; uiStore.set('ui.chip', chipOpen ? '1' : '0'); syncChipTab(); dirty = true; });
syncChipTab();

function setMode(id) {
  const m = byId(id) || MODES[0];
  if (mode && mode !== m && mode.leave) mode.leave();
  const switching = !!mode && mode !== m;
  mode = m; state.t = 0; zoomTo(1, 0, 0); if (m.reset) m.reset();
  canvas.style.cursor = m.drag ? 'grab' : '';
  set('mode', m.id);
  set('slow', m.defaults.slow);
  if (switching && !state.playing) play();   // a new mode always starts running (a pause in the previous tab must not carry over)
  m.layout(W, H);
  needBox = true;
  ui.setMode(m);
  try { history.replaceState(null, '', '#mode=' + m.id); } catch (e) { /* in-app browsers may refuse */ }
  dirty = true;
}

function resize() {
  const phone = view.phone || innerWidth < 1000;
  const dpr = Math.min(window.devicePixelRatio || 1, phone ? (view.rot ? 1.25 : 1.5) : 2);
  W = stage.clientWidth; H = stage.clientHeight;
  if (!W || !H) return;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  setBallDpr(dpr);
  grid = makeGrid(W, H, dpr);
  mode.layout(W, H);
  zoomTo(zs, zx, zy);
  // play bar: centred on the SCREEN (not on the stage, which sits right of the side column) – this also leaves the corner free for the school name
  const pw = document.getElementById('play-wrap'), sr = stage.getBoundingClientRect();
  if (pw) {
    let dx = innerWidth >= 1000 && !view.phone ? Math.round(innerWidth / 2 - (sr.left + W / 2)) : 0;
    const sc = document.getElementById('school');   // school box (bottom-left of the stage) must never sit under the play bar → centre on the stage instead
    if (dx && sc && sc.parentNode === stage && sr.left + W / 2 + dx - 150 < sr.left + 10 + sc.offsetWidth + 8) dx = 0;
    pw.style.transform = dx ? 'translateX(' + dx + 'px)' : '';
  }
  bus.emit('change', {key: 'layout'});
  needBox = true; dirty = true;
}

// readout chip (paused only): line 1 = real f · T · λ · v from metrics(), line 2 (muted) = mode.readout()
const parts = p => p[0] + ' ' + p[1];
function chip() {
  const {f, v} = mode.metrics(), n2 = mode.readout && H >= 440 ? mode.readout() : '';   // short stage (phone landscape): one line only
  const items = ['f = ' + parts(freqParts(f)), 'T = ' + parts(timeParts(1 / f)), 'λ = ' + parts(lenParts(v / f)), 'v = ' + parts(speedParts(v))];
  const fs = W < 600 ? 11 : 12.5, pad = 9, lh = fs + 5;
  ctx.font = font(fs, 700, true);
  const one = items.join(' · '), split = textW(ctx, one) + 2 * pad > W - 16;
  const rows = split ? [items.slice(0, 2).join(' · '), items.slice(2).join(' · ')] : [one];
  ctx.font = font(fs - 1.5, 600);
  const sub = n2 || '', subW = sub ? textW(ctx, sub) : 0;
  ctx.font = font(fs, 700, true);
  const w = Math.min(W - 16, Math.max(subW, ...rows.map(r => textW(ctx, r))) + 2 * pad), hh = (rows.length + (sub ? 0.85 : 0)) * lh + 8;
  placeChipTab(8 + w - 1, 8 + Math.round(hh / 2) - 14);
  ctx.beginPath(); roundRect(ctx, 8, 8, w, hh, 8); ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  rows.forEach((r, i) => ctx.fillText(r, 8 + pad, 8 + 4 + lh * (i + 0.5) + 0.5));
  if (sub) { ctx.font = font(fs - 1.5, 600); ctx.fillStyle = C.muted; ctx.fillText(sub, 8 + pad, 8 + 4 + lh * (rows.length + 0.4) + 0.5); }
}
// vertical centring: one offset oy per layout. The content box (draw + annotate, measured on a ¼-scale offscreen canvas at a settled time,
// 3 phases of one period) is centred between stage top + 12 and play-bar top − 12. Content taller than that (sóng mặt fills the stage) → 0.
// Modes that place themselves (ownCentre) are skipped. Runs only after layout / state changes, never per frame.
let oy = 0, needBox = true, boxX = null;
const boxC = document.createElement('canvas');
function measure() {
  needBox = false; oy = 0;
  if (mode.ownCentre || !W || !H) return;
  const s = 0.25, bw = Math.ceil(W * s), bh = Math.ceil(H * s);
  if (boxC.width !== bw || boxC.height !== bh || !boxX) { boxC.width = bw; boxC.height = bh; boxX = boxC.getContext('2d', {willReadFrequently: true}); }
  const t0 = state.t, a0 = fx.a, f = mode.metrics().f, T = f > 0 ? 1 / f : 1;
  // two boxes: D = the running picture (draw only), A = with the paused labels. Centre D (what is on screen most of the time),
  // then shift only as much as needed to keep A inside the free area.
  const D = [bh, -1], A = [bh, -1];
  const scan = (b) => {
    const d = boxX.getImageData(0, 0, bw, bh).data;
    for (let y = 0; y < bh; y++) {
      if (y >= b[0] && y <= b[1]) continue;
      for (let i = y * bw * 4 + 3, e = i + bw * 4; i < e; i += 4) if (d[i] > 24) { if (y < b[0]) b[0] = y; if (y > b[1]) b[1] = y; break; }
    }
  };
  fx.a = 1;
  try {
    for (let k = 0; k < 3; k++) {
      boxX.setTransform(1, 0, 0, 1, 0, 0); boxX.clearRect(0, 0, bw, bh); boxX.globalAlpha = 1;
      boxX.setTransform(s, 0, 0, s, 0, 0);
      state.t = 60 + k * T / 3;
      mode.draw(boxX, W, H); scan(D);
      if (mode.annotate) { mode.annotate(boxX, W, H); scan(A); }
    }
  } finally { state.t = t0; fx.a = a0; }
  if (D[1] < D[0]) return;
  if (A[1] < A[0]) { A[0] = D[0]; A[1] = D[1]; }
  const pw = document.getElementById('play-wrap');
  let pbTop = H;
  if (pw && pw.parentNode === stage && pw.offsetHeight) { const t = pw.offsetTop + stage.clientTop; if (t < H - 8) pbTop = t; }
  const lo = 12, hi = pbTop - 12, at = A[0] / s, ab = (A[1] + 1) / s;
  if (ab - at > hi - lo) return;
  let o = Math.round((lo + hi) / 2 - (D[0] / s + (D[1] + 1) / s) / 2);
  if (mode.dropY) o += mode.dropY * (hi - lo);   // a mode may sit a bit lower than centre (standing: more air under the header)
  if (at + o < lo) o = lo - at; else if (ab + o > hi) o = hi - ab;
  oy = Math.round(o);
}
function draw(annotate) {
  if (!grid) return;
  if (needBox) measure();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(grid, 0, 0);
  const kx = canvas.width / W, ky = canvas.height / H;
  ctx.setTransform(kx * zs, 0, 0, ky * zs, kx * zx, ky * (zy + zs * oy));
  mode.draw(ctx, W, H);
  if (annotate && fx.a > 0) {
    ctx.globalAlpha = fx.a; fx.shadow = true;
    if (mode.annotate) mode.annotate(ctx, W, H);
    ctx.setTransform(kx, 0, 0, ky, 0, 0);
    if (SHOW_CHIP && chipOpen) chip();
    fx.shadow = false; ctx.globalAlpha = 1;
  }
}

function frame(ts) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
  if (!state.playing && fx.a < 1) { const e = Math.min(1, Math.max(0, (performance.now() - fadeT0) / FADE)); fx.a = e * (2 - e); dirty = true; }
  if (state.playing) { const sdt = dt * state.slow; state.t += sdt; mode.update(sdt); draw(false); dirty = false; }
  else if (dirty || (mode.busy && mode.busy())) { draw(true); dirty = false; }
}
function startLoop() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }

bus.on('change', e => {
  if (e.key === 'playing') { if (state.playing) fx.a = 0; else startFade(); chipTab.hidden = !SHOW_CHIP || state.playing; }
  else needBox = true;
  dirty = true;
});
// ---- zoom (wheel / pinch 1–4×, drag pans, double-click or "1:1" resets). Mode code never sees the transform: hits use the inverse.
function zoomTo(z, x, y) {
  zs = Math.min(4, Math.max(1, z)); if (zs < 1.04 && !ptrs.size) zs = 1;   // a tiny accidental pinch snaps back (no stray 1:1 button)
  zx = zs === 1 ? 0 : Math.min(0, Math.max(W * (1 - zs), x)); zy = zs === 1 ? 0 : Math.min(0, Math.max(H * (1 - zs), y));
  if (zbtn) zbtn.hidden = zs === 1;
  dirty = true;
}
function zoomAt(z, px, py) {                       // keep the stage point under (px, py) fixed
  const k = Math.min(4, Math.max(1, z)) / zs;
  zoomTo(zs * k, px - (px - zx) * k, py - (py - zy) * k);
}
// pointer → canvas px. While the app is rotated 90° (html.rot) invert the CSS rotation: app u = clientY - top, v = right - clientX.
const appEl = document.getElementById('app');
const loc = e => {
  if (view.rot) {
    const a = appEl.getBoundingClientRect();
    return [e.clientY - a.top - stage.offsetLeft - stage.clientLeft, a.right - e.clientX - stage.offsetTop - stage.clientTop];
  }
  const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
};
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const [x, y] = loc(e); zoomAt(zs * Math.exp(-e.deltaY * 0.0015), x, y);
}, {passive: false});
canvas.addEventListener('dblclick', () => { zoomTo(1, 0, 0); if (mode.dbl) { mode.dbl(); dirty = true; } });
if (zbtn) zbtn.addEventListener('click', () => zoomTo(1, 0, 0));
const ptrs = new Map();            // active pointers (css px) for pinch
let drag = null, pinch0 = 0, pmx = 0, pmy = 0, moved = false, lastTap = 0, rotating = false;
// optional mode.drag(dx, dy): a one-pointer drag at zoom 1 turns the mode's camera instead of panning (mode.canDrag(x, y) may veto by start point)
const stageXY = (x, y) => [(x - zx) / zs, (y - zy) / zs - oy];
canvas.addEventListener('pointerdown', e => {
  if (e.button && e.button !== 0) return;
  ptrs.set(e.pointerId, loc(e)); moved = false;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); pmx = (a[0] + b[0]) / 2; pmy = (a[1] + b[1]) / 2; drag = null; moved = true; }
  else drag = {x: ptrs.get(e.pointerId)[0], y: ptrs.get(e.pointerId)[1]};
  rotating = false;
});
canvas.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  const p = loc(e), old = ptrs.get(e.pointerId); ptrs.set(e.pointerId, p);
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (pinch0 > 0) { zoomAt(zs * d / pinch0, pmx, pmy); zoomTo(zs, zx + mx - pmx, zy + my - pmy); }   // scale about the old midpoint, then follow its move
    pinch0 = d; pmx = mx; pmy = my; return;
  }
  if (drag && !moved && Math.hypot(p[0] - drag.x, p[1] - drag.y) > 5) {
    moved = true;
    rotating = zs === 1 && !!mode.drag && (!mode.canDrag || mode.canDrag(...stageXY(drag.x, drag.y)));
    if (rotating) canvas.style.cursor = 'grabbing';
  }
  if (!drag || !moved) return;
  if (rotating) { mode.drag(p[0] - old[0], p[1] - old[1]); dirty = true; }
  else if (zs > 1) zoomTo(zs, zx + p[0] - old[0], zy + p[1] - old[1]);
});
const up = e => {
  if (!ptrs.has(e.pointerId)) return;
  const was = ptrs.size; ptrs.delete(e.pointerId);
  if (was === 1 && !moved && e.type === 'pointerup' && mode.pointer) {       // a tap: inverse transform to stage coordinates
    const [x, y] = loc(e); mode.pointer(...stageXY(x, y)); dirty = true;
  }
  if (was === 1 && !moved && e.type === 'pointerup' && e.pointerType === 'touch' && mode.dbl) {   // double-tap (touch has no reliable dblclick)
    const now = performance.now(); if (now - lastTap < 320) { mode.dbl(); dirty = true; lastTap = 0; } else lastTap = now;
  }
  if (rotating && !ptrs.size) { rotating = false; canvas.style.cursor = 'grab'; }
  if (ptrs.size < 2) pinch0 = 0;
  if (!ptrs.size && zs < 1.04 && zs !== 1) zoomTo(1, 0, 0);
  if (!ptrs.size) drag = null;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
addEventListener('keydown', e => {
  if (e.key === 'Escape') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target, tag = t && t.tagName;
  if (tag === 'INPUT' && t.type !== 'range') return;
  if (e.key >= '1' && e.key <= String(MODES.length)) { setMode(MODES[+e.key - 1].id); return; }
  if (e.key === 'f' || e.key === 'F') { toggleFull(); return; }
  // Space toggles play/pause unless a button/link has focus (it would click it itself)
  if ((e.key === ' ' || e.code === 'Space') && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SELECT') { e.preventDefault(); toggle(); }
});
new ResizeObserver(resize).observe(stage);
addEventListener('hashchange', () => { const id = modeFromHash(); if (id && id !== mode.id) setMode(id); });
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else startLoop(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; });

if (calm) state.playing = false;
fx.a = state.playing ? 0 : 1;
chipTab.hidden = !SHOW_CHIP || state.playing;
window.__app = {zoom: (z, x, y) => zoomTo(z, x, y), get z() { return [zs, zx, zy]; }, loc: (x, y) => loc({clientX: x, clientY: y}), play, pause, restart, setMode, dbg: () => mode.debug && mode.debug(), get mode() { return mode.id; }, state};
if (/src=talker/.test(location.hash)) state.source = 'talker';   // checker / teacher link: #mode=sound&src=talker
{ const mm = /med=(air|water)/.exec(location.hash); if (mm) state.medium = mm[1]; }   // checker / teacher link: #mode=sound&med=water
if (/end=free/.test(location.hash)) state.stEnd = 'free';          // #mode=standing&end=free
if (/kind=spring/.test(location.hash)) state.stKind = 'spring';    // #mode=standing&kind=spring
if (/beads=1/.test(location.hash)) state.beadsOnly = true;         // &beads=1 → Chỉ phần tử
{ const bm = /bead=([0-9.]+)/.exec(location.hash); if (bm && +bm[1] >= 0.6 && +bm[1] <= 1.8) state.beadK = +bm[1]; }   // checker: &bead=1.6 → Cỡ hạt ×1,6 (not saved)
setMode(modeFromHash() || 'waves');
resize();
startLoop();
// make sure canvas text uses the web fonts as soon as they are loaded
if (document.fonts && document.fonts.load) ['800 20px "Be Vietnam Pro"', '600 14px "Be Vietnam Pro"', '700 14px "JetBrains Mono"'].forEach(f => document.fonts.load(f).then(() => { dirty = true; }).catch(() => {}));
