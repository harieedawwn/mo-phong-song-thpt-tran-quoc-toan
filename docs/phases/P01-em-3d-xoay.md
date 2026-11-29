Status: DONE
Needs: –
Touches: js/modes/em.js, js/main.js (pointer handlers only), css/style.css (only if a cursor rule is needed)
Model: Opus 5.5 · medium — real 3D camera + drag interaction + depth ordering is design/taste work that a spec can't fully pin down; medium is enough for one file
Chain: no
Deploy: yes · Screenshots: ≤6
Read: HANDOFF.md §Avoid, js/modes/em.js (whole file, 320 lines), js/main.js lines 180–215

Teacher's request (Vietnamese, verbatim meaning): "Làm sóng điện từ dạng 3D, xoay được nhiều góc độ. Bỏ hình chữ nhật nhỏ trên trục Oy (done by the manager: the antenna mast is removed). Làm trục Ox và Oy to lên."

## Do
1. **Real 3D camera in em.js.** Replace the fixed oblique projection (KX/KY) with a camera: world axes x = propagation (right), y = E (up), z = B (+z = E × … so that E × B points along +x, as now). State `L.yaw`, `L.pitch` (radians, not saved). Default view looks like today's picture (≈ yaw −30°, pitch +18°) so the first impression doesn't change. One `proj(x, y, z)` that writes into preallocated module-level vars (no array per call) with a mild perspective (focal ≈ 3–4 × scene width; objects must not distort much) and auto-fit: the scene's bounding box (x axis length, ±E amplitude, ±B amplitude) stays inside the stage area above the spectrum bar at every angle (recompute scale when the angle changes, not per frame).
2. **Drag to rotate.** In main.js add a generic optional hook: when `mode.drag` exists and zoom is 1, a one-pointer drag (after the existing 5 px threshold) calls `mode.drag(dx, dy)` instead of panning; taps keep working (band selection on the bar). A drag that starts on the spectrum bar must not rotate. Horizontal drag → yaw (full turn allowed), vertical → pitch clamped to ±85°. Double-click / double-tap on the stage in em mode = animate back to the default view (≈ 350 ms ease-out). Canvas cursor `grab` / `grabbing` in em mode. Check that `touch-action` on the canvas lets a phone drag rotate without scrolling the page.
3. **View presets** in the em controls (one `seg`, label "Góc nhìn"): **Nghiêng** (default 3D) · **Chính diện** (yaw 0, pitch 0: the E plane flat, B edge-on) · **Từ trên** (pitch ≈ 85°: the B plane flat). Clicking animates the camera (same easing). Dragging leaves no preset highlighted. Don't break the shared `.seg` class.
4. **Depth ordering.** Treat the four half-planes E+ (y>0), E− , B+ (z>0), B− as layers; each frame sort them by the camera-space depth of their centre and paint far → near (curve + its arrows together). Back layers lighter/thinner as today (`BACK_B` idea generalised), near ones full colour with the dark outline. The floor grid (x–z plane) is drawn per frame as ~20 projected lines (no cached bitmap tied to the old projection), very faint, under everything.
5. **Bigger axes Ox, Oy (and Oz).** Three axes from O at the source: x along propagation (full stage width), y vertical (beyond +E amplitude by ~18 px, and a little below), z (beyond ±B amplitude). Stroke ≈ 3 px desktop / 2,4 px phone, arrowheads ≈ 13 px, ink colour for x, `C.comp` for y, `C.rare` for z. Letters **O, x, y, z** in bold ≈ 16 px desktop / 13 px phone at the ends (axis letters are allowed while running; nothing else on the stage while running). Keep the small corner triad (E, B, v) but make it rotate with the camera.
6. Port `annotate` (paused pills, λ ruler, "Cùng pha" arrows) and `vecs` / `bPath` / `inPhase` to `proj()`. Pills must stay readable at any angle (anchor them at projected points; skip the λ ruler when the x axis is shorter than 40 % of its default screen length).
7. Checker hook: hash `cam=<yawDeg>,<pitchDeg>` sets the initial view (e.g. `#mode=em&cam=0,0`).

## Done when
- [x] Dragging on the stage rotates the wave smoothly on desktop and on a 390×844 touch viewport; taps on the spectrum bar still change the band; double-click returns to the default view.
- [x] Presets Nghiêng / Chính diện / Từ trên animate correctly; E stays ⟂ B ⟂ x and E, B stay in phase at every angle (screenshot `#mode=em&cam=0,0`, `cam=0,85`, `cam=-120,25`).
- [x] No antenna rectangle; axes x, y, z clearly thicker with letters O, x, y, z.
- [x] Near/far layering looks right from the back (`cam=150,20`) and from below (`cam=-30,-40`).
- [x] `tools/shot.mjs p --perf` ≥ 50 fps; `tools/shot.mjs v7 "mode=em" --all` exit 0; left panel `.seg` still fine in em and waves modes.
- [x] HANDOFF.md §State updated in one line (em = rotatable 3D).

## Log
- 2026-11-29 manager: removed the white antenna-mast rectangle at the source (em.js draw step "source").
- 2026-11-29 executor: em.js rewritten around `proj()` (yaw about y, pitch about screen x, perspective F = 3,5·Lx, auto-fit on the hull of the E and B planes, scale ≤ 1,5, recomputed only when the angle changes). Default view yaw −25°, pitch 15° (−30/18 tilted the x axis too much). 4 half-plane layers sorted by depth of their centre at the turning centre; "back" style only when depth < −0,3·E (else E− turned pale at the default view). Axes drawn between the layers behind and in front; an end-on axis shows ⊙/⊗. Floor = 20 projected lines per frame. main.js: generic `mode.drag/canDrag/dbl/busy` hooks (drag at zoom 1 rotates, double-tap on touch, cursor grab/grabbing, paused redraw while `busy()`). Preset state `state.emView` ('' after a drag). Perf em 55,5 fps.
- Gotcha: Playwright's dblclick on the canvas hits the start dialog `#dlg` first; dispatch the event to `#cv` in tests.
