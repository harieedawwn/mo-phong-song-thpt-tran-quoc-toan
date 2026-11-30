Status: DONE
Needs: –
Touches: js/modes/sound.js, img/anchors.json (only if the ear canal anchor must change)
Model: Sonnet 5.5 · medium — clear geometric spec in one mode file; the result is checked on screenshots
Chain: no
Deploy: yes · Screenshots: ≤6
Read: HANDOFF.md §Avoid, SPEC.md §7 (raster art anchors), js/modes/sound.js layout() (around line 300) and the ear/particle drawing

Teacher's requests for Sóng âm (laptop first; P02 handles phones):
- The ear and the particles must sit closer to the source; the wave must go straight into the ear. Today the outside column ends far left of the ear and only a small block of particles is drawn inside the canal (looks unbalanced).
- No "Cỡ hạt" control in this mode: fixed particle size.
- Particles a bit denser and evenly spaced.
- Particles outside and inside the ear are the same air particles: same size, same rows, same spacing, lined up.

## Do
1. Remove `beadControl()` from sound controls and stop reading `state.beadK` in sound.js (other modes keep it). Pick one fixed radius that looks right at 1366×768 and 1920×1080 (today ×1 gives r ≈ 3–4,4 px; aim ≈ 4–5 px desktop).
2. One air lattice from the source surface to the end of the ear canal: same row y's and the same rest spacing all the way. Make it denser: rest x-spacing ≈ 2,4 × diameter, row spacing ≈ 2,6 × diameter (tune by eye, keep it even). Compressions/rarefactions keep today's physics (longitudinal displacement, same λ and slow-motion rules).
3. Move/scale the ear art so its canal entrance sits right where the column arrives (no empty gap); particles continue inside the canal up to the eardrum, clipped to the canal shape the way the current inside block is. Speaker → column → ear must read as one continuous path, centred in the stage with balanced margins. Same for the talker source and for medium water.
4. Keep: no listener head, no magnifier/bezel, no dark frame (HANDOFF §Avoid); the red tracked particle; paused labels frameless (pill() already draws no box).

## Done when
- [ ] Shots at 1366×768 and 1920×1080, running and paused (`#mode=sound`, `#mode=sound&src=talker`): particles continuous from source into the ear canal, same size and spacing inside and outside, no gap; no Cỡ hạt control in this mode, other modes still have it.
- [ ] `node tools/shot.mjs p --perf` ≥ 50 fps for sound; checker exit 0.

## Log
- Bỏ 'Cỡ hạt' khỏi Sóng âm (r cố định 3,6×wsc). Một lưới hạt duy nhất loa→ống tai (buildLat): cùng dx≈8,6 / dy≈11,5 / r; cột khí chạy tiếp qua vành tai, ống tai ở đúng 1 ô sau cột cuối; điểm trên ảnh tai do ear.draw vẽ, cắt theo dải ống tai + chừa biên độ cho màng nhĩ. Điện thoại (stack/bars) và nước giữ đường cũ.
- Gotcha: earBase() đổi theo L.fixedR; airR = w-2-earW+eo (tai chồng lên cột).
