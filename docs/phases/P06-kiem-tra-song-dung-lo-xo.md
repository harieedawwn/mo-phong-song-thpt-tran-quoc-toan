Status: DONE
Needs: P05
Touches: js/modes/standing.js, js/modes/standing-spring.js, tools/check-spring.mjs
Model: Sonnet 5.5 · high — verify pass in a fresh session (the builder must not grade itself); checks are scripted invariants + physics reading of screenshots, which a precise checklist makes checkable without Opus
Chain: no
Deploy: yes (only if something was fixed) · Screenshots: ≤8, viewed only as contact sheets (CLAUDE.md)
Read: docs/phases/P05-song-dung-lo-xo.md (Do + Done when + Log), HANDOFF.md §Avoid

Report only spec gaps, physics errors, overlaps/visual breakage, missing checks and string-mode regressions. Skip style. Paste the command output that proves each claim, then fix what you found (inside Touches).

## Do
1. Re-run P05's checks yourself: `tools/check-spring.mjs` (or write it if missing) for fixed and free, n = 1, 3, 6, beadK ×1,8, A max; checker shots; `--perf`.
2. Physics against KNTT Bài 13: fixed → both ends nodes, n bó, ℓ = nλ/2; free → right end antinode, ℓ = (2n − 1)λ/4; reflected wave σ = −1 / +1; sum appears only where both waves exist; graph node/antinode x equals spring node/antinode x (± 1 px); compression/stretch bands sit at nodes, not antinodes; velocity arrows: same direction inside one bó, opposite in adjacent bó, at the same instant as the graph-dot arrows.
3. Controls: Trên dây ↔ Trên lò xo keeps n/A/v/end/toggles, restarts at t = 0; Chỉ phần tử, Phần tử đỏ (horizontal trajectories), Cỡ hạt, graph toggles, ▶/❚❚, ⏭, ↻ all work in spring kind.
4. String kind and the other 4 modes unchanged (shots of the left panel in 2 modes, HANDOFF pitfall).

## Done when
- [ ] Every item above has pasted proof (script output or a named screenshot you opened).
- [ ] Found issues fixed and re-checked; `gh run list -L 1` = success if pushed.

## Log
- DONE, no code change needed (no spring bug found). Proof: `node tools/check-spring.mjs` 1366×768, 1920×1080, 844×390, 390×844 → "OK: 24 cases" each (gap ≥ 2r+3, order never inverted, nodes < 1 px, fixed end still, free end at full amplitude, fixed/free × n=1–6 × ×1/×1,8, A max).
- New `node tools/check-spring-ui.mjs [WxH]` → OK: 39 checks: Trên dây ↔ Trên lò xo keeps n/A/v/end/toggles/beadK and restarts at t = 0 (still playing); Phần tử đỏ / Chỉ phần tử / 3 graph toggles / n chip / ❚❚ / ⏭ / ↻ / ▶ work in spring kind; graph node/antinode x = spring bead x (±0,00 px, fixed + free, n = 1,2,3,6); strain sign at every node = band colour (≈ 1000 samples, 0 wrong); strain at antinodes ≈ 0 (< 0,001 vs 0,35 at nodes).
- Physics read in code: σ = −1 / +1, ℓ = nλ/2 / (2n−1)λ/4, sum curve only for x ≥ 2ℓ − ct (drawInc), spring arrow dir = sign(S·Td) = sign(∂u/∂t) = graph-dot arrow (dS) → same instant. Shots opened (3 sheets + 3 crops): fixed n=3, free n=3 (+ red/orange), free n=6 ×1,8, fixed n=1 @1920, phone landscape, phone portrait, Chỉ phần tử; no overlap, no inverted coil, school-name corner free; left panel of Sóng ngang and Sóng dừng (dây) intact.
- perf (4× CPU, 390×844): standing 60,2 / standing+spring 60,2 fps. surface was 49,3 once, 54,7 on rerun (untouched mode, noise).
- Gotcha: toggles have aria-label = tooltip, not the visible text → select with `.tg` + hasText in Playwright.
