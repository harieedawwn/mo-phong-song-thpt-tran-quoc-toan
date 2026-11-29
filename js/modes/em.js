// Sóng điện từ: rotatable 3D (drag / presets) – E (x–y plane, orange) and B (x–z plane over a faint floor grid, blue) in phase, u = cos(ωt − kx),
// plus the spectrum bar of Bảng 11.1 SGK KNTT (one rounded 7-segment bar, gamma → vô tuyến; visible light = rainbow). The on-screen wavelength is
// relative (geometric steps by band); readouts show the real values (λ = c/f with the band's representative frequency).
import {state, set} from '../state.js';
import {h, seg, toggle, group, slowControl} from '../ui.js';
import {lenParts} from '../fmt.js';
import {clamp, TAU} from '../physics.js';
import {C, font, pill, text, arrow, ruler, roundRect, textW, fx} from '../draw/ink.js';

const CC = 3e8;
// verbatim from Bảng 11.1; f = representative frequency used for the readout
const BANDS = [
  {name: 'Tia gamma', short: 'Gamma', lam: '10⁻⁵ nm – 0,1 nm', fr: '3·10¹⁸ – 3·10²² Hz', ex: 'Phóng xạ', f: 3e20, fText: '3·10²⁰ Hz', col: '#9a9ea8'},
  {name: 'Tia X', short: 'Tia X', lam: '30 pm – 3 nm', fr: '10¹⁷ – 10¹⁹ Hz', ex: 'Chụp X-quang', f: 3e18, fText: '3·10¹⁸ Hz', col: '#8fb4dc'},
  {name: 'Tia tử ngoại', short: 'Tử ngoại', lam: '10 nm – 400 nm', fr: '7,5·10¹⁴ – 3·10¹⁶ Hz', ex: 'Mặt Trời, đèn diệt khuẩn', f: 1e15, fText: '10¹⁵ Hz', col: '#c3b1e8'},
  {name: 'Ánh sáng nhìn thấy', short: 'Nhìn thấy', lam: '0,38 µm – 0,76 µm', fr: '3,9·10¹⁴ – 7,9·10¹⁴ Hz', ex: 'Ánh sáng (đỏ → tím)', f: 5e14, fText: '5·10¹⁴ Hz', col: null},
  {name: 'Tia hồng ngoại', short: 'Hồng ngoại', lam: '0,76 µm – 1 mm', fr: '3·10¹¹ – 3,9·10¹⁴ Hz', ex: 'Điều khiển TV, thân nhiệt', f: 3e13, fText: '3·10¹³ Hz', col: '#f2a6a0'},
  {name: 'Sóng vi ba', short: 'Vi ba', lam: '1 mm – 1 m', fr: '3·10⁸ – 3·10¹¹ Hz', ex: 'Lò vi sóng 2,45 GHz', f: 2.45e9, fText: '2,45 GHz', col: '#a9d6c9'},
  {name: 'Sóng vô tuyến', short: 'Vô tuyến', lam: '1 m – 100 km', fr: '3·10³ – 3·10⁸ Hz', ex: 'Đài FM 100 MHz', f: 1e8, fText: '100 MHz', col: '#c5d0e0'}
];
const RAINBOW = ['#8e2bb5', '#4263eb', '#1c9bd6', '#40c057', '#fcc419', '#f76707', '#e03131'];   // tím → đỏ (λ increasing, left → right)
// Real 3D camera. World: x = propagation (right, from the source O), y = E (up), z = B, so that E × B points along +x. Units ≈ stage px.
// The camera turns about the middle of the x axis: yaw about y, then pitch about the screen's horizontal axis (pitch > 0 = seen from above).
// Mild perspective (focal 3,5 × scene length); the scene's bounding box is fitted into the stage area again whenever the angle changes.
const D2R = Math.PI / 180, YAW0 = -25 * D2R, PIT0 = 15 * D2R, PMAX = 85 * D2R;
const VIEWS = {tilt: [YAW0, PIT0], front: [0, 0], top: [0, PMAX]};
const L = {};
const cam = {yaw: YAW0, pitch: PIT0, cy: 1, sy: 0, cp: 1, sp: 0, S: 1, ox: 0, oy: 0, F: 3000, cx: 0, fy: NaN, fp: NaN, boxB: 0, a: null};
{ const m = /cam=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(location.hash);   // checker / teacher link: #mode=em&cam=<yawDeg>,<pitchDeg>
  if (m) { cam.yaw = +m[1] * D2R; cam.pitch = clamp(+m[2] * D2R, -PMAX, PMAX); } }
if (state.emView === undefined) state.emView = cam.yaw === YAW0 && cam.pitch === PIT0 ? 'tilt' : '';
let RX = 0, RY = 0, RZ = 0, QX = 0, QY = 0, QZ = 0, QK = 1;   // rot() / proj() outputs (no allocation per call)
// rotation only (x already relative to the turning centre): RX right, RY up, RZ toward the viewer
function rot(x, y, z) {
  const zr = -x * cam.sy + z * cam.cy;
  RX = x * cam.cy + z * cam.sy; RY = y * cam.cp - zr * cam.sp; RZ = zr * cam.cp + y * cam.sp;
}
// world point → screen (QX, QY), camera depth QZ (+ = nearer) and perspective factor QK
function proj(x, y, z) {
  rot(x - cam.cx, y, z); QK = cam.F / (cam.F - RZ);
  QX = cam.ox + cam.S * RX * QK; QY = cam.oy - cam.S * RY * QK; QZ = RZ;
}
let U = new Float32Array(0), AX = U, AY = U, EX = U, EY = U, BX = U, BY = U;   // per-frame curve samples (preallocated)
const LD = new Float32Array(4), ORD = new Int8Array(4);       // layer depths and paint order (0 E+, 1 E−, 2 B+, 3 B−)
const DARK_E = '#7a2f06', DARK_B = '#0c3f73', BACK_E = 'rgba(232,89,12,.4)', BACK_B = 'rgba(28,126,214,.42)';

function layout(w, hh) {
  const phone = w < 600;
  L.w = w; L.h = hh; L.phone = phone; L.fs = phone ? 11 : 12.5;
  L.mx = phone ? 8 : 18;
  L.short = !phone && hh < 470;
  L.bh = phone ? 26 : L.short ? 24 : 36;      // bar height
  L.nameH = phone ? 22 : L.short ? 18 : 24;
  L.pb = phone ? 58 : L.short ? 52 : 62;      // room for the Phát / Tạm dừng buttons
  L.botH = 16 + 6 + L.bh + 4 + L.nameH + 6 + L.pb;
  L.micro = hh < 300;
  if (L.micro) { L.botH = 0; L.top = 40; } else L.top = phone ? 86 : L.short ? 44 : 64;
  L.bw = (w - 2 * L.mx) / 7;
  L.yBlocks = hh - L.botH + 22;
  L.vis = clamp(w * 0.14, 60, 150);
  // scene area: below the legend, above the propagation line (paused) and the spectrum bar
  L.py = L.yBlocks - (phone ? 42 : 46);
  L.at = L.micro ? 30 : phone ? L.top - 8 : L.short ? 36 : 40;
  L.ab = L.micro ? hh - 8 : L.py - 14;
  L.al = L.mx + (phone ? 2 : 8); L.ar = w - L.mx - 2;
  L.emax = clamp((L.ab - L.at - (L.micro ? 30 : 110)) / 2, 18, phone ? 100 : 130);
  L.lx = (L.ar - L.al) * 0.9;                  // x axis length (world)
  L.ax = L.lx - 14;                            // the wave runs up to here
  cam.cx = L.lx / 2; cam.F = 3.5 * L.lx; cam.fy = NaN;
  L.ax3 = phone ? 2.4 : 3; L.ah = phone ? 11 : 13; L.lf = phone ? 13 : 16;
  const n = Math.ceil(L.lx / 3) + 2;
  if (U.length < n) { U = new Float32Array(n); AX = new Float32Array(n); AY = new Float32Array(n); EX = new Float32Array(n); EY = new Float32Array(n); BX = new Float32Array(n); BY = new Float32Array(n); }
}
// fit the bounding box (x axis, ±E, ±B incl. axis letters and the λ ruler) into the scene area; only when the angle / layout changed
function fit() {
  if (cam.fy === cam.yaw && cam.fp === cam.pitch) return;
  cam.fy = cam.yaw; cam.fp = cam.pitch;
  cam.cy = Math.cos(cam.yaw); cam.sy = Math.sin(cam.yaw); cam.cp = Math.cos(cam.pitch); cam.sp = Math.sin(cam.pitch);
  const em = L.emax, Z = em * 1.3 + 30;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) {   // corners of the E plane (z = 0) and of the B plane (y = 0): the hull of the scene
    const b = i & 4, ys = i & 2 ? em + 36 : -em - 30, zs = i & 2 ? Z : -Z;
    rot((i & 1 ? L.lx + 12 : -16) - cam.cx, b ? 0 : ys, b ? zs : 0);
    const k = cam.F / (cam.F - RZ), sx = RX * k, sy = -RY * k;
    if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
  }
  const S = Math.min(1.5, (L.ar - L.al) / (x1 - x0), (L.ab - L.at) / (y1 - y0));
  cam.S = S; cam.ox = (L.al + L.ar) / 2 - S * (x0 + x1) / 2; cam.oy = (L.at + L.ab) / 2 - S * (y0 + y1) / 2;
  cam.boxB = cam.oy + S * y1;
}
// camera animation (presets, double-click reset): 350 ms ease-out
function camTick() {
  const a = cam.a; if (!a) return;
  const e = Math.min(1, (performance.now() - a.t0) / 350), q = 1 - (1 - e) * (1 - e) * (1 - e);
  cam.yaw = a.y0 + (a.y1 - a.y0) * q; cam.pitch = a.p0 + (a.p1 - a.p0) * q;
  if (e >= 1) { cam.a = null; cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); }
}
function animTo(yaw, pitch) {
  const d = Math.atan2(Math.sin(yaw - cam.yaw), Math.cos(yaw - cam.yaw));   // shortest way round
  cam.a = {y0: cam.yaw, y1: cam.yaw + d, p0: cam.pitch, p1: pitch, t0: performance.now()};
}
function view(v) { const p = VIEWS[v]; if (!p) return; animTo(p[0], p[1]); set('emView', v); }

// drawn λ grows with the band index (gamma shortest … vô tuyến longest)
const lamPx = i => {
  const hi = L.phone ? L.w * 0.5 : L.w * 0.36, lo = L.phone ? L.w * 0.14 : L.w * 0.075;
  return hi * Math.pow(lo / hi, (6 - i) / 6);
};
const amp = (xr, front, lam) => { const e = (front - xr) / (lam * 0.35); return e <= 0 ? 0 : e >= 1 ? 1 : e * e * (3 - 2 * e); };

const geom = () => {
  const lam = lamPx(state.band), em = L.emax, bm = Math.min(em * 1.3, lam * 0.45), front = L.vis * state.t;
  return {lam, em, bm, front, ph0: TAU / lam * front};
};

// faint floor grid in the x–z plane (the B plane): ~20 projected lines per frame + a very light fill
function floor(bm) {
  return ctx => {
    const Z = bm + 10, xl = -8, xr = L.lx, sx = L.lx / 14;
    ctx.beginPath();
    proj(xl, 0, -Z); ctx.moveTo(QX, QY); proj(xr, 0, -Z); ctx.lineTo(QX, QY); proj(xr, 0, Z); ctx.lineTo(QX, QY); proj(xl, 0, Z); ctx.lineTo(QX, QY); ctx.closePath();
    ctx.fillStyle = 'rgba(26,135,214,.04)'; ctx.fill(); ctx.strokeStyle = 'rgba(26,135,214,.22)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(26,135,214,.12)'; ctx.beginPath();
    for (let j = 1; j < 4; j++) { const z = -Z + j * Z / 2; proj(xl, 0, z); ctx.moveTo(QX, QY); proj(xr, 0, z); ctx.lineTo(QX, QY); }
    for (let x = xl + sx; x < xr - 4; x += sx) { proj(x, 0, -Z); ctx.moveTo(QX, QY); proj(x, 0, Z); ctx.lineTo(QX, QY); }
    ctx.stroke();
  };
}
const floorFn = {bm: -1, fn: null};

// field vectors from the x axis. field 0 = E (along y), 1 = B (along z); side 1 = u > 0 half-plane, −1 = u < 0.
// Arrowheads scale with perspective (bigger in front). Two passes (dark outline, colour) unless dark is null.
function vecs(ctx, g, field, side, color, dark, hd, back) {
  const {lam, em, bm, front, ph0} = g, k = TAU / lam, step = Math.max(lam / 16, 6), xmax = L.ax;
  for (let pass = dark ? 0 : 1; pass < 2; pass++) {
    ctx.strokeStyle = ctx.fillStyle = pass ? color : dark; ctx.lineWidth = pass ? (back ? 1.4 : 2) : 4;
    ctx.beginPath();
    for (let xr = 0; xr <= front && xr <= xmax; xr += step) {
      const u = amp(xr, front, lam) * Math.cos(ph0 - k * xr);
      if (side < 0 ? u >= 0 : u < 0) continue;
      proj(xr, 0, 0); const bx = QX, by = QY;
      if (field) proj(xr, 0, bm * u); else proj(xr, em * u, 0);
      const tx = QX, ty = QY, dx = tx - bx, dy = ty - by, l = Math.sqrt(dx * dx + dy * dy);
      if (l < 2.5) continue;
      const a = Math.atan2(dy, dx), s = Math.min(hd * QK * cam.S, l * 0.55);
      ctx.moveTo(bx, by); ctx.lineTo(tx - Math.cos(a) * s * 0.6, ty - Math.sin(a) * s * 0.6);
      ctx.moveTo(tx, ty); ctx.lineTo(tx - s * Math.cos(a - 0.45), ty - s * Math.sin(a - 0.45)); ctx.lineTo(tx - s * Math.cos(a + 0.45), ty - s * Math.sin(a + 0.45)); ctx.closePath();
    }
    ctx.stroke(); ctx.fill();
  }
}
// curve segments of one half-plane (side 1: u > 0, −1: u < 0) from the projected samples XA, YA
function sidePath(ctx, XA, YA, n, side) {
  let open = false;
  ctx.beginPath();
  for (let i = 0; i < n - 1; i++) {
    const m = U[i] + U[i + 1];
    if (side < 0 ? m >= 0 : m < 0) { open = false; continue; }
    if (!open) { ctx.moveTo(XA[i], YA[i]); open = true; }
    ctx.lineTo(XA[i + 1], YA[i + 1]);
  }
}
// one half-plane layer: arrows + curve together. Clearly behind (depth < −0,3·E) = light and thin; otherwise full colour, dark outline.
function layer(ctx, g, id, n, hd) {
  const field = id >> 1, side = id & 1 ? -1 : 1, back = LD[id] < -0.3 * L.emax;
  if (field ? !state.emB : !state.emE) return;
  const col = field ? C.rare : C.comp, dark = field ? DARK_B : DARK_E, bc = field ? BACK_B : BACK_E;
  const XA = field ? BX : EX, YA = field ? BY : EY;
  if (state.emArrows) vecs(ctx, g, field, side, back ? bc : col, back ? null : dark, back ? hd * 0.8 : hd, back);
  if (n < 2) return;
  if (back) { sidePath(ctx, XA, YA, n, side); ctx.strokeStyle = bc; ctx.lineWidth = 1.8; ctx.stroke(); return; }
  for (let pass = 0; pass < 2; pass++) { sidePath(ctx, XA, YA, n, side); ctx.strokeStyle = pass ? col : dark; ctx.lineWidth = pass ? 2.6 : 4.6; ctx.stroke(); }
}

const AXO = {width: 3, size: 13, color: C.ink};
// one axis from world point a to b (arrow at b) with its letter beyond the tip; seen end-on → ⊙ (toward the viewer) or ⊗
function axis(ctx, ax, ay, az, bx, by, bz, color, letter) {
  proj(ax, ay, az); const x1 = QX, y1 = QY;
  proj(bx, by, bz); const x2 = QX, y2 = QY, near = QZ > 0, dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy);
  AXO.width = L.ax3; AXO.size = L.ah; AXO.color = color;
  if (l > 14) {
    arrow(ctx, x1, y1, x2, y2, AXO);
    text(ctx, letter, x2 + dx / l * (L.lf * 0.8), y2 + dy / l * (L.lf * 0.8), {size: L.lf, weight: 800, color});
  } else {
    proj(0, 0, 0); const ox = QX, oy = QY, r = L.phone ? 6 : 7;
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = L.ax3 * 0.7;
    ctx.beginPath(); ctx.arc(ox, oy, r, 0, TAU); ctx.stroke(); ctx.beginPath();
    if (near) { ctx.arc(ox, oy, 2.2, 0, TAU); ctx.fill(); }
    else { const q = r * 0.62; ctx.moveTo(ox - q, oy - q); ctx.lineTo(ox + q, oy + q); ctx.moveTo(ox + q, oy - q); ctx.lineTo(ox - q, oy + q); ctx.stroke(); }
    text(ctx, letter, ox + r + L.lf * 0.55, oy + r + L.lf * 0.3, {size: L.lf, weight: 800, color});
  }
}
function axes(ctx, g) {
  const {em, bm} = g, bz = Math.max(bm, em * 0.5) + 16;
  axis(ctx, -14, 0, 0, L.lx, 0, 0, C.ink, 'x');
  axis(ctx, 0, -em * 0.25, 0, 0, em + 18, 0, C.comp, 'y');
  axis(ctx, 0, 0, -bz, 0, 0, bz, C.rare, 'z');
  // O: on the side away from the three positive axes
  rot(1, 0, 0); let ux = RX, uy = -RY; rot(0, 1, 0); ux += RX; uy -= RY; rot(0, 0, 1); ux += RX; uy -= RY;
  const ul = Math.sqrt(ux * ux + uy * uy) || 1;
  proj(0, 0, 0);
  text(ctx, 'O', QX - ux / ul * L.lf, QY - uy / ul * L.lf, {size: L.lf, weight: 800, color: C.ink});
}

function draw(ctx) {
  if (!L.w) return;
  camTick(); fit();
  const g = geom(), {lam, em, bm, front, ph0} = g, hd = L.phone ? 6 : 8;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // curve samples, projected once (no allocation)
  const k = TAU / lam, xEnd = Math.min(front, L.ax);
  let n = 0;
  for (let xr = 0; xr <= xEnd && n < U.length; xr += 3, n++) {
    const u = amp(xr, front, lam) * Math.cos(ph0 - k * xr); U[n] = u;
    proj(xr, 0, 0); AX[n] = QX; AY[n] = QY;
    proj(xr, em * u, 0); EX[n] = QX; EY[n] = QY;
    proj(xr, 0, bm * u); BX[n] = QX; BY[n] = QY;
  }
  // depth of each half-plane's centre → paint order far → near
  const cx = cam.cx;   // same x for all four: only the half-plane's orientation counts
  proj(cx, em / 2, 0); LD[0] = QZ; proj(cx, -em / 2, 0); LD[1] = QZ;
  proj(cx, 0, bm / 2); LD[2] = QZ; proj(cx, 0, -bm / 2); LD[3] = QZ;
  for (let i = 0; i < 4; i++) ORD[i] = i;
  for (let i = 1; i < 4; i++) for (let j = i; j > 0 && LD[ORD[j]] < LD[ORD[j - 1]]; j--) { const t = ORD[j]; ORD[j] = ORD[j - 1]; ORD[j - 1] = t; }

  // 1 · floor (x–z plane), very faint, under everything
  if (state.emB) { if (floorFn.bm !== bm) { floorFn.bm = bm; floorFn.fn = floor(bm); } floorFn.fn(ctx); }
  // 2 · layers behind the axes, 3 · axes, 4 · layers in front
  for (let i = 0; i < 4; i++) if (LD[ORD[i]] < 0) layer(ctx, g, ORD[i], n, hd);
  axes(ctx, g);
  for (let i = 0; i < 4; i++) if (LD[ORD[i]] >= 0) layer(ctx, g, ORD[i], n, hd);

  if (!L.micro) { triad(ctx); drawBar(ctx); }
}

// small 3D axis triad turning with the camera (letters only – axis letters are allowed while running): v along x, E along y, B along z
const TRO = {width: 1.6, size: 6, color: C.ink2};
function triad(ctx) {
  const s = L.phone ? 20 : 26, ox = L.w - (L.phone ? 34 : 46), oy = L.yBlocks - (L.phone ? 40 : 52);
  if (oy - s - 8 < cam.boxB - 30) return;
  const fs = L.phone ? 10 : 11.5;
  for (let i = 0; i < 3; i++) {
    rot(i === 0 ? s : 0, i === 1 ? s : 0, i === 2 ? s : 0);
    const dx = RX, dy = -RY, l = Math.sqrt(dx * dx + dy * dy), col = i === 0 ? C.ink2 : i === 1 ? C.comp : C.rare;
    TRO.color = col;
    if (l > 5) arrow(ctx, ox, oy, ox + dx, oy + dy, TRO);
    const q = l > 5 ? (l + 8) / l : 0;
    text(ctx, i === 0 ? 'v' : i === 1 ? 'E' : 'B', ox + dx * q + (q ? 0 : 9), oy + dy * q + (q ? 0 : -9), {size: fs, weight: 800, color: col});
  }
}

// screen direction of a world axis (unit, in SX / SY); 0 length when seen end-on
let SX = 0, SY = 0;
function sdir(x, y, z) { proj(0, 0, 0); const a = QX, b = QY; proj(x, y, z); SX = QX - a; SY = QY - b; const l = Math.sqrt(SX * SX + SY * SY); if (l > 1e-3) { SX /= l; SY /= l; } return l; }
// a pill beside an axis point, pushed to the left/upper side of the axis
function axisPill(ctx, t, x, y, z, ax, ay, az, col) {
  const l = sdir(ax, ay, az); proj(x, y, z);
  let nx = -SY, ny = SX; if (nx > 0.2 || (nx > -0.2 && ny > 0)) { nx = -nx; ny = -ny; }
  if (l < 14) { nx = 0.7; ny = -0.7; }
  pill(ctx, t, QX + nx * 18, QY + ny * 18, {size: L.fs, fill: col, stroke: col, color: '#fff', pad: 6});
}

// paused only: every word, the λ ruler and the "cùng pha" marker
function annotate(ctx) {
  if (!L.w) return;
  const {w, fs, phone} = L, {lam, em, bm, front} = geom(), band = BANDS[state.band] || BANDS[6];
  if (state.emE) axisPill(ctx, 'E', 0, em * 0.72, 0, 0, 1, 0, C.comp);
  if (state.emB) axisPill(ctx, 'B', 0, 0, Math.max(bm, em * 0.5) * 0.72, 0, 0, 1, C.rare);
  if (L.micro) return;

  // λ ruler between two E crests, along the x axis below the wave (skipped when the x axis is seen too end-on)
  const lx = sdir(L.lx, 0, 0);
  if (state.emE && front > 1.6 * lam && lx > 0.4 * 0.87 * L.lx * cam.S) {
    let xb = front - 0.5 * lam;
    xb -= Math.max(0, Math.ceil((xb - L.ax + 10) / lam)) * lam;
    const xa = xb - lam;
    if (xa >= 8) {
      const ry = -em - 22;
      ctx.strokeStyle = C.muted; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath();
      proj(xa, em, 0); ctx.moveTo(QX, QY); proj(xa, ry + 7 / cam.S, 0); ctx.lineTo(QX, QY);
      proj(xb, em, 0); ctx.moveTo(QX, QY); proj(xb, ry + 7 / cam.S, 0); ctx.lineTo(QX, QY);
      ctx.stroke(); ctx.setLineDash([]);
      proj(xa, ry, 0); let x1 = QX, y1 = QY; proj(xb, ry, 0); let x2 = QX, y2 = QY;
      if (x2 < x1) { const tx = x1, ty = y1; x1 = x2; y1 = y2; x2 = tx; y2 = ty; }
      const [a, b] = lenParts(CC / band.f);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
      ruler(ctx, 0, Math.hypot(x2 - x1, y2 - y1), 0, 'λ = ' + a + ' ' + b, {size: fs});
      ctx.restore();
    }
  }
  if (state.emE && state.emB) inPhase(ctx, lam, front, em, bm);

  // propagation direction (screen direction of +x) + speed, under the scene
  const py = L.py, ax0 = L.mx + 28;
  if (lx > 12) arrow(ctx, ax0 - SX * 18, py - SY * 18, ax0 + SX * 18, py + SY * 18, {width: 2, size: 8, color: C.ink2});
  text(ctx, phone ? 'Phương truyền sóng, v = c = 3·10⁸ m/s' : 'Phương truyền sóng (v = c = 3·10⁸ m/s)', ax0 + 26, py, {size: fs, weight: 700, align: 'left', color: C.ink2});
  // legend
  const lgx = phone ? 10 : w - 12, al = phone ? 'left' : 'right', ly = phone ? L.top - 28 : 16;
  text(ctx, 'E ⟂ B ⟂ v → sóng ngang', lgx, ly, {size: fs + 1, weight: 800, align: al});
  if (!L.short) text(ctx, 'Truyền được trong chân không', lgx, ly + 17, {size: fs, weight: 600, align: al, color: C.muted});

  // spectrum direction
  const ay = L.yBlocks - 14;
  arrow(ctx, L.mx, ay, w - L.mx, ay, {width: 1.6, size: 7, color: C.muted});
  pill(ctx, 'bước sóng tăng →', w / 2, ay, {size: fs - 1, fill: C.paper, stroke: null, color: C.muted});
  text(ctx, '← tần số tăng', L.mx + 4, ay - 11, {size: fs - 1.5, weight: 600, align: 'left', color: C.muted});
}

// "Cùng pha": one fully formed crest; the E arrow and the B arrow from the SAME axis point are both at maximum
function inPhase(ctx, lam, front, em, bm) {
  const span = Math.min(front - 0.4 * lam, L.ax - 10);
  if (span < 0.6 * lam) return;
  const mid = span * (L.phone ? 0.5 : 0.55);
  const m = Math.max(1, Math.round((front - mid) / lam)), xr = front - m * lam;
  if (xr < 0.3 * lam || xr > span) return;
  proj(xr, 0, 0); const x = QX, y = QY; proj(xr, em, 0); const ex = QX, ey = QY; proj(xr, 0, bm); const bx = QX, by = QY;
  proj(xr, -0.12 * em, 0);
  ctx.strokeStyle = C.ink2; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(QX, QY); ctx.stroke(); ctx.setLineDash([]);
  const eL = Math.hypot(ex - x, ey - y), bL = Math.hypot(bx - x, by - y);
  if (eL > 12) { arrow(ctx, x, y, ex, ey, {width: 7.5, size: 14, color: '#fff'}); arrow(ctx, x, y, ex, ey, {width: 3.4, size: 10, color: '#c2410c'}); }
  if (bL > 12) { arrow(ctx, x, y, bx, by, {width: 7.5, size: 14, color: '#fff'}); arrow(ctx, x, y, bx, by, {width: 3.4, size: 10, color: '#1361ad'}); }
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill();
  const t = L.phone ? 'Cùng pha: E, B cùng cực đại' : 'Cùng pha: E và B cùng đạt cực đại tại một điểm';
  ctx.font = font(L.fs - 0.5, 700);
  const tw = textW(ctx, t) + 14, lx = clamp(ex, tw / 2 + 4, L.w - tw / 2 - 4);
  pill(ctx, t, lx, Math.max(Math.min(ey, by) - 16, 12), {size: L.fs - 0.5});
}

// one rounded bar, 7 segments (gamma → vô tuyến) with soft vertical gradients; selected segment is raised with a red outline
function segFill(ctx, i, x, y, ww, bh) {
  const b = BANDS[i];
  if (b.col) ctx.fillStyle = b.col;
  else { const g = ctx.createLinearGradient(x, 0, x + ww, 0); RAINBOW.forEach((c, j) => g.addColorStop(j / 6, c)); ctx.fillStyle = g; }
  ctx.fillRect(x, y, ww, bh);
  const v = ctx.createLinearGradient(0, y, 0, y + bh);
  v.addColorStop(0, 'rgba(255,255,255,.38)'); v.addColorStop(0.45, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,0,0,.2)');
  ctx.fillStyle = v; ctx.fillRect(x, y, ww, bh);
}
function drawBar(ctx) {
  const {fs, phone, mx, bw, bh, yBlocks: y} = L, W = bw * 7;
  ctx.save(); ctx.beginPath(); roundRect(ctx, mx, y, W, bh, bh * 0.4); ctx.clip();
  for (let i = 0; i < 7; i++) segFill(ctx, i, mx + i * bw, y, bw + 0.5, bh);
  ctx.strokeStyle = 'rgba(21,24,29,.45)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 1; i < 7; i++) { ctx.moveTo(mx + i * bw, y); ctx.lineTo(mx + i * bw, y + bh); }
  ctx.stroke(); ctx.restore();
  ctx.beginPath(); roundRect(ctx, mx, y, W, bh, bh * 0.4); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.stroke();
  const si = state.band, sx = mx + si * bw, lift = 4;
  ctx.beginPath(); roundRect(ctx, sx - 1, y - lift + 3, bw + 2, bh + 2, 7); ctx.fillStyle = 'rgba(30,24,10,.28)'; ctx.fill();   // flat drop shadow (no shadowBlur per frame)
  ctx.save(); ctx.beginPath(); roundRect(ctx, sx - 1, y - lift, bw + 2, bh + 2, 7); ctx.clip();
  segFill(ctx, si, sx - 1, y - lift, bw + 2, bh + 2); ctx.restore();
  ctx.beginPath(); roundRect(ctx, sx - 1, y - lift, bw + 2, bh + 2, 7); ctx.strokeStyle = C.red; ctx.lineWidth = 2.8; ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const nm = phone || L.short ? BANDS[i].short : BANDS[i].name, sel = i === si, cx = mx + i * bw + bw / 2, ny = y + bh + 4 + L.nameH / 2;
    const col = sel ? C.red : C.ink, nsz = phone ? 9.5 : L.short ? fs - 1 : fs, wt = sel ? 800 : 700;
    ctx.font = font(nsz, wt);
    if (nm.indexOf(' ') > 0 && textW(ctx, nm) > bw - 4) {
      const parts = nm.split(' '), mid = Math.ceil(parts.length / 2);
      text(ctx, parts.slice(0, mid).join(' '), cx, ny - nsz * 0.6, {size: nsz, weight: wt, color: col});
      text(ctx, parts.slice(mid).join(' '), cx, ny + nsz * 0.6, {size: nsz, weight: wt, color: col});
    } else text(ctx, nm, cx, ny, {size: nsz, weight: wt, color: col});
  }
}

function pointer(x, y) {
  if (L.micro || y < L.yBlocks - 8 || y > L.yBlocks + L.bh + L.nameH + 6) return;
  const i = Math.floor((x - L.mx) / L.bw);
  if (i >= 0 && i < 7) set('band', i);
}

// drag on the stage (main.js, zoom 1): horizontal → yaw (full turn), vertical → pitch (±85°). Not from the spectrum bar.
const canDrag = (x, y) => L.micro || y < L.yBlocks - 10;
function drag(dx, dy) {
  cam.a = null; cam.yaw += dx * 0.01; cam.pitch = clamp(cam.pitch + dy * 0.01, -PMAX, PMAX);
  if (cam.yaw > Math.PI) cam.yaw -= TAU; else if (cam.yaw < -Math.PI) cam.yaw += TAU;
  if (state.emView) set('emView', '');
}
const dbl = () => view('tilt');
const busy = () => !!cam.a;

function controls() {
  return [
    group('wave', 'Làm chậm', ...slowControl()),
    group('show', 'Góc nhìn', seg([['tilt', 'Nghiêng'], ['front', 'Chính diện'], ['top', 'Từ trên']], () => state.emView, view, 'Góc nhìn')),
    group('show', 'Hiển thị',
      h('div', {class: 'tgs'},
        toggle('em', 'Điện trường E', () => state.emE, v => set('emE', v)),
        toggle('freq', 'Từ trường B', () => state.emB, v => set('emB', v)),
        toggle('transverse', 'Mũi tên', () => state.emArrows, v => set('emArrows', v))))
  ];
}

// mini-scope sample: E and B (in phase) at a point one wavelength from the source
const PR = {xy: false, a: 0, b: 0, ca: '#d7191f', cb: '#1c7ed6', lane: 'two'};
function probe() {
  const g = geom(), xr = Math.min(g.lam, g.front * 0.9), q = amp(xr, g.front, g.lam) * Math.cos(g.ph0 - TAU / g.lam * xr);
  PR.a = q; PR.b = q; return PR;
}

export default {
  probe, id: 'em', group: 'em', title: 'Sóng điện từ', short: 'Sóng điện từ', icon: 'em', ownCentre: true,
  defaults: {slow: 1},
  metrics: () => ({f: BANDS[state.band].f, v: CC}),
  readout: () => { const b = BANDS[state.band]; return b.name + ' · λ ' + b.lam + ' · f ' + b.fr + ' · ' + b.ex; },
  controls,
  layout, draw, annotate, pointer, drag, canDrag, dbl, busy, update() {}, reset() {}
};
