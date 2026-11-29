// Paper background, rendered once per size into an offscreen canvas: one barely visible cool grid (72 px) + a very soft baked vignette.
export const PAPER = '#f5fafe', LINE = 'rgba(26,135,214,.045)';
export function makeGrid(w, h, dpr, cell = 72) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  g.lineWidth = 1; g.strokeStyle = LINE;
  g.beginPath();
  for (let x = 0; x <= w; x += cell) { g.moveTo(Math.round(x) + .5, 0); g.lineTo(Math.round(x) + .5, h); }
  for (let y = 0; y <= h; y += cell) { g.moveTo(0, Math.round(y) + .5); g.lineTo(w, Math.round(y) + .5); }
  g.stroke();
  // vignette: transparent centre → faint cool edge
  const r = Math.hypot(w, h) / 2, v = g.createRadialGradient(w / 2, h / 2, r * 0.55, w / 2, h / 2, r);
  v.addColorStop(0, 'rgba(30,90,150,0)'); v.addColorStop(1, 'rgba(30,90,150,.06)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}
