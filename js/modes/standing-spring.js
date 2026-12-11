// Sóng dừng trên lò xo (sóng dọc) – the same u(x,t) as the string (standing.js uAt), but displacement is ALONG Ox:
//   bead i sits at X_i = xc + i·dx + kS·u(i·dx, t), all on y = cy.  kS scales the drawing so neighbouring beads never touch
//   (max strain K·As ≤ min(0,8; 1 − (2r+3)/dx), as waves.js does for its spring lane).
// Running: coil + beads + the shared 3-wave graph + axis letters only. Paused: strain bands at the nodes, pills, λ/2 rulers, velocity arrows.
import {state} from '../state.js';
import {TAU} from '../physics.js';
import {C, font, text, arrow, textW} from '../draw/ink.js';
import {ball, drawBall, BALL, ballDpr, trace} from '../draw/ball.js';
import {ringLayer} from './waves.js';

const AX = 'rgba(21,24,29,.62)';
const AXO = {color: AX, width: 1.2, size: 6}, AXB = {color: AX, width: 1.2, size: 6, both: true};

export function createSpring(H) {
  const {L, S, xs, uAt, driver, DRV, anchor, topY, free, ORG, BLU, GRN, RED} = H;
  let spr = null, sprR = -1, rings = null, ringsVer = -1, rodG = null, postG = null, rodY = -1, postX = -1;

  // amplitude actually drawn (px along Ox): the standing amplitude A, clamped by the strain budget and the free-end guide rod
  function sync() {
    const budget = Math.max(0, Math.min(0.8, 1 - (2 * L.r + 3) / L.dx) - L.e / L.lpx);
    L.As = Math.min(L.apx, budget / L.K, L.AsCap);
    L.kS = L.apx > 0 ? L.As / L.apx : 0;
  }

  function sprites() {
    if (!spr || sprR !== L.r) { spr = {bead: ball(BALL.bead, L.r), red: ball(BALL.red, L.r), org: ball(BALL.orange, L.r)}; sprR = L.r; }
  }

  function drawEnd(ctx, cy) {
    const {xR, r} = L;
    if (free()) {   // guide rod (horizontal) + support at its far end; the last bead is a ring sliding on it
      const x0 = xR - L.AsCap - 4, x1 = L.w - 30;
      if (!rodG || rodY !== cy) { rodG = ctx.createLinearGradient(0, cy - 3, 0, cy + 3); rodG.addColorStop(0, '#f4f6f8'); rodG.addColorStop(0.45, '#adb5bd'); rodG.addColorStop(1, '#495057'); rodY = cy; }
      ctx.fillStyle = rodG; ctx.fillRect(x0, cy - 3, x1 - x0, 6);
      ctx.fillStyle = '#868e96'; ctx.fillRect(x1 - 1, cy - 17, 10, 34);
      ctx.fillStyle = '#495057'; ctx.fillRect(x1 - 5, cy + 15, 18, 4);
    } else {         // steel clamp post to the right of the end, small jaw holding the last bead
      const px = xR + r + 5;
      if (!postG || postX !== px) { postG = ctx.createLinearGradient(px, 0, px + 11, 0); postG.addColorStop(0, '#5c636b'); postG.addColorStop(0.3, '#e9ecef'); postG.addColorStop(0.7, '#9aa1a9'); postG.addColorStop(1, '#3d4248'); postX = px; }
      ctx.fillStyle = postG; ctx.fillRect(px, cy - 34, 11, 68);
      ctx.fillStyle = '#495057'; ctx.fillRect(px - 2, cy + 32, 15, 5);
      ctx.fillStyle = '#343a40'; ctx.fillRect(xR + r - 1, cy - 4, px - xR - r + 2, 8);
    }
  }

  function draw(ctx) {
    const {xc, dx, N, r, cy, s, e, T, lpx, kS} = L, a = anchor(), fr = free();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // axes: Ox through the beads, u = horizontal double arrow under the origin (as waves.js longitudinal), O
    arrow(ctx, xc + 6, cy, L.w - 8, cy, AXO);
    text(ctx, 'x', L.w - 13, cy - 11, {size: 12.5, weight: 700, color: C.ink});
    const ay = cy + r + 12, hl = 14 + 14 * s;
    arrow(ctx, xc - hl, ay, xc + hl, ay, AXB);
    text(ctx, 'u', xc + hl + 10, ay, {size: 12.5, weight: 700, color: C.ink});
    text(ctx, 'O', xc, ay + 16, {size: 12.5, weight: 700, color: C.ink});
    drawEnd(ctx, cy);
    for (let i = 0; i < N; i++) { const x = i * dx; xs[i] = xc + x + kS * (uAt(x) + e * (lpx - x) / lpx * T); }
    if (state.beadsOnly) {
      if (!rings || ringsVer !== L.ver) { const p = []; for (let i = 0; i < N; i++) p.push(xc + i * dx, cy); rings = ringLayer(L.w, L.h, r + 0.6, p); ringsVer = L.ver; }
      ctx.drawImage(rings, 0, 0, L.w, L.h);
    } else {
      // coil between neighbouring beads: light under-stroke + graphite zigzag
      const amp = 0.8 * r, TEETH = 5;
      ctx.beginPath();
      for (let i = 0; i < N - 1; i++) {
        const x0 = xs[i], d = xs[i + 1] - x0, ee = d * 0.14;
        ctx.moveTo(x0, cy); ctx.lineTo(x0 + ee, cy);
        for (let k = 1; k < 2 * TEETH; k++) ctx.lineTo(x0 + ee + (d - 2 * ee) * k / (2 * TEETH), cy + (k & 1 ? -amp : amp));
        ctx.lineTo(x0 + d - ee, cy); ctx.lineTo(x0 + d, cy);
      }
      ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.strokeStyle = '#495057'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    sprites();
    const tr = state.track, iR = L.iR, iO = L.iO;
    if (tr) { trace(ctx, 'h', xc + iR * dx, cy, Math.abs(S[iR]) * L.As, 0, r); if (iO >= 0) trace(ctx, 'h', xc + iO * dx, cy, Math.abs(S[iO]) * L.As, 0, r); }
    for (let i = 0; i < N; i++) { if (tr && (i === iR || i === iO)) continue; drawBall(ctx, spr.bead, xs[i], cy); }
    if (fr) { ctx.strokeStyle = '#495057'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(xs[N - 1], cy, 2.8, r + 3.5, 0, 0, TAU); ctx.stroke(); }
    if (tr) { drawBall(ctx, spr.red, xs[iR], cy); if (iO >= 0) drawBall(ctx, spr.org, xs[iO], cy); }
    // driver lying on its side: shaft slides along x by u(0,t) and pushes the first bead
    ctx.save(); ctx.translate(xc, cy); ctx.rotate(Math.PI / 2);
    DRV.shaft.dy = -kS * (uAt(0) + e * T) / s; DRV.shaft.clipY = topY();
    driver.draw(ctx, -a.x * s, -a.y * s, DRV);
    ctx.restore();
  }

  // paused, steady state only (standing.js has already drawn the legend and handled "still forming")
  function annotate(ctx, rul, tag, occ) {
    const {xc, xR, cy, fs, r, lpx, N, dx, lam, K, T, Td} = L, fr = free();
    const oP = (fill, color = '#fff') => ({size: fs - 1, fill, stroke: fill, color});
    const anti = L.anti, nodes = L.nodes;
    // coil compressed (light orange) / stretched (light blue) around each node, alpha ∝ |strain| = |T|·K·A·|cos(Kx)|
    const aT = Math.abs(T);
    if (aT > 0.2) {
      const y0 = cy - r - 14, hh = 2 * r + 28;
      for (const x of nodes) {
        const st = Math.cos(K * x) * T;                       // sign of ∂u/∂x: > 0 stretched, < 0 compressed
        const x0 = Math.max(0, x - lam / 4), x1 = Math.min(lpx, x + lam / 4);
        ctx.fillStyle = (st < 0 ? 'rgba(232,89,12,' : 'rgba(28,126,214,') + (0.13 * aT).toFixed(3) + ')';
        ctx.fillRect(xc + x0, y0, x1 - x0, hh);
      }
    }
    const yB = cy - r - 34, yN = cy + r + 36, yRa = cy - r - 64, yRn = cy + r + 66;
    const ay = cy + r + 12;                                   // u arrow + O under the origin
    occ.push([xc - 20, ay - 8, xc + 14 + 14 * L.s + 24, ay + 26]);
    ctx.font = font(fs - 1, 700);
    const lam2 = lam / 2;
    const tN = lam2 < textW(ctx, 'Nút sóng') + 22 ? 'Nút' : 'Nút sóng', tB = lam2 < textW(ctx, 'Bụng sóng') + textW(ctx, 'Ngược pha') + 44 ? 'Bụng' : 'Bụng sóng';
    if (anti.length > 1) rul(ctx, xc + anti[0], xc + anti[1], yRa);
    const pick = anti.length > 1 ? anti[1] : anti[0];
    let b0 = -1;
    for (let j = 0; j + 1 < nodes.length; j++) if (nodes[j] < pick && nodes[j + 1] > pick) b0 = j;
    if (b0 >= 0) rul(ctx, xc + nodes[b0], xc + nodes[b0 + 1], yRn);
    if (fr) { ctx.font = font(fs - 1, 700); const fw = textW(ctx, 'Đầu tự do = bụng') + 14; tag(ctx, 'Đầu tự do = bụng', Math.min(xR, L.w - 6 - fw / 2), yB, oP(RED)); }
    for (const x of anti) tag(ctx, tB, xc + x, yB, oP(RED));
    for (const x of nodes) if (x > 1) tag(ctx, tN, xc + x, yN, oP(C.rare));
    if (state.track && anti.length > 1) {
      const xm = xc + (anti[0] + anti[1]) / 2, o = {size: fs - 1, fill: '#fff', stroke: GRN, color: GRN};
      if (!tag(ctx, 'Ngược pha', xm, yB, o)) tag(ctx, 'Ngược pha', xm, yRa - 26, o);
    }
    // horizontal velocity arrows (sign of ∂u/∂t) on beads moving ≥ 30 % of the maximum: one direction inside a bó, opposite in the next
    let vt = Td;
    if (Math.abs(vt) < 0.05) vt = -T;                         // at an extreme: the direction it is about to move (toward VTCB)
    const every = dx < 15 ? 2 : 1, al = Math.max(8, Math.min(22, every * dx * 0.7)), y = cy - r - 9;
    for (let i = 0; i < N; i += every) {
      const Si = S[i]; if (Math.abs(Si) < 0.3) continue;
      const dir = Si * vt > 0 ? 1 : -1, x = xs[i];
      arrow(ctx, x - dir * al / 2, y, x + dir * al / 2, y, {color: i === L.iR || i === L.iO ? C.track : C.ink2, width: 1.5, size: 5});
    }
  }

  return {sync, draw, annotate};
}
