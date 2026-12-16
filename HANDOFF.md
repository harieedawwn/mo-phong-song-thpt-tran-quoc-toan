# HANDOFF – Mô phỏng sóng (manager memory, 2026-11-29)
Read with the `the-manager` skill. Repo: github.com/harieedawwn/mo-phong-song-thpt-tran-quoc-toan (branch `main`, push straight to main).
Live: https://harieedawwn.github.io/mo-phong-song-thpt-tran-quoc-toan/ · Read CLAUDE.md first (stack, rules, commands).

## Context
- Static teaching web app for Vật lí 11 *Kết nối tri thức*, used by a teacher on a laptop + classroom projector, students on phones (often inside Zalo). Feedback arrives from the teacher ("thầy") through the owner, usually as screenshots with crude paint marks + short Vietnamese notes; the owner sometimes numbers images off by one – match by content.
- Plain HTML/CSS/ES modules, Canvas 2D, SVG + WebP art. No libraries, no build. Deploy = push to main (Pages workflow with separate build/deploy jobs – a single-job version failed twice with "No artifacts named github-pages").
- Checker: `tools/shot.mjs` (5 viewports, `--paused`, `--all`, `--perf`). Hash params for checker links: `mode=`, `src=talker`, `end=free`, `beads=1`, `zoom=1`, `side=0`, `nodlg=1`. In this cloud sandbox use `CHROME=/usr/bin/google-chrome`.

## Owner: likes / dislikes
- Wants: compact, clean, "xịn" UI focused on the simulation; everything visible without scrolling or Ctrl+/-; fixes done fast; short Vietnamese answers; physics exactly as SGK KNTT.
- Cost-sensitive: hates Opus/high everywhere, hates quality drops too. Small fixes → the manager does them directly in the repo (no phase). Phases only for multi-file work.
- Laptop UI is the priority. Phones (v8, P02): always the compact landscape shell; held upright the whole app is rotated 90° by CSS (`html.phone` / `html.rot`, set in ui.js `applyView`); first tap → fullscreen + landscape lock.
- Was annoyed by: things "done" but broken (shared CSS removed → every panel's `.seg` broke), "phase done" when work sat on a `claude/*` branch, slow-motion ranges in the thousands (exception 02/12: owner asked Sóng âm to go slower than ×50, so sound now auto-slows to ≈ 0,6 Hz on screen, up to ×10.000), clutter of overlapping dashed lines.

## Avoid (all said by the owner/teacher)
- Sóng dừng trên lò xo, paused: no `Ngược pha` label and no horizontal velocity arrows on the coil (teacher, 16/12).
- No text on the stage while running (only axis letters); labels/rulers only when paused.
- Standing graph order: incident first, reflected when it starts, the sum ONLY where both exist (never before the reflected wave).
- No overlaying incident/reflected waves ON the string (judged "sai và loạn"). Standing: one separate graph ABOVE the string with Sóng tới / Sóng phản xạ / Sóng tổng hợp, each toggleable; velocity arrows on the dots only when paused.
- No listener head, no round magnifier/bezel around the ear (ear section shown plain, edges faded); no dark frame around the tracked sound column.
- No corner-bracket panel decoration, no ? help button, no camera button, no top reset button, no top-bar fullscreen button except the small round one in the stage's top-right corner (a start dialog also asks "Xem toàn màn hình?" with Có default; it also unlocks sound, which is ON by default).
- No "Phần tử đỏ" mini-scope graph panel (removed). The red bead is the same size as blue beads and shows its trajectory segment; in its toggle only the icon is red.
- Slow motion: max ×20 in every mode except Sóng âm: `soundSlow(f) = niceSlow(f, 0.6, 10000)` (e.g. 440 Hz → ×1.000), slider up to ×10.000.
- No grid at all (removed 2026-11-30): plain light paper. Theme = light sea blue (CSS vars keep old names: `--red` is the blue accent).
- Labels have NO frames/boxes (ink.js pill() draws haloed text only). No readout chip on the stage (main.js SHOW_CHIP=false). Removed notes: "Cùng pha", "Phản xạ ở đầu … ngược pha", "Đầu gắn cần rung ≈ nút", EM "Cùng pha: …". Colours: title red #d62828, "Bụng sóng" red, "Ngược pha" green #2b8a3e. School name: small sea-blue text (var(--red-dark)), no border, top-right corner of the stage; fullscreen button bottom-right (02/12). The start dialog "Xem toàn màn hình?" STAYS (owner). Switching mode always starts playing. Surface: one fixed px/m (λ on screen ∝ v/f, clamped only at extremes); clamped λ rulers say "(tỉ lệ minh họa)" in surface and sound. Sound: the Nguồn âm group is dimmed (not hidden) in water so sliders don't jump; note under Làm chậm says it auto-adjusts with f. Surface's "Phương truyền sóng" is top-LEFT; EM has no propagation line and no "E ⟂ B ⟂ c" legend.
- EM: axes labelled c / E / B with a small vector arrow above each letter (no x,y,z, no corner triad), E plane = very light red fill, NO border (owner removed it).
- Never break shared classes (`.seg`, `.tg`, `.chip`): after CSS edits screenshot the left panel of 2 modes.

## State (v7, all done)
- Desktop shell: left column = centred title THÍ NGHIỆM MÔ PHỎNG SÓNG, accordion "SÓNG CƠ" (Sóng ngang – Sóng dọc · Sóng âm · Sóng mặt · Sóng dừng), single button "SÓNG ĐIỆN TỪ", controls card. Column auto-compacts / folds the list when short (ui.js `fitSide`), collapses with a ‹ tab; collapsed → red mode name at the top of the stage. Play bar: ↻ ▶/❚❚ ⏭(step, paused) 🔊. School name: small blue text top-right of the stage (see Avoid).
- Modes: waves (big beads, "Chỉ phần tử", spring lane amplitude capped so beads never touch), sound (speaker / talker with vertical glottis, ear section; one air lattice that also fills the open air in front of the pinna, using the ear image alpha; no Cỡ hạt), surface, standing (fixed/free end, n = 1–6 resonant only, formation by reflection, 3-wave graph, auto slow ≈ 1,5 Hz on screen), em (rotatable 3D camera: drag / presets Nghiêng · Chính diện · Từ trên, double-click resets; thick axes O, c, E, B with vector arrows; `#cam=yaw,pitch`). "Cỡ hạt" slider ×0,6–×1,8 shared by waves, standing, surface (not sound). Content centred vertically on the running picture (main.js measure); a mode may set `dropY` (standing 0.07) to sit a little lower.
- Sóng dừng trên lò xo (P05, `state.stKind` string|spring, hash `&kind=spring`, `js/modes/standing-spring.js`): longitudinal u along Ox via the same `uAt()`; beads at `rest + kS·u` (kS = strain-capped drawing scale, free end also capped so the ring stays on its horizontal guide rod); driver lying like waves.js; paused: orange/blue strain bands at nodes, pills, λ/2 rulers, horizontal velocity arrows. `__app.dbg()` exposes `{L, xs, S}`; `node tools/check-spring.mjs [WxH]` checks gaps/nodes/ends.
- Phone: red mode name at the stage top (centred left of the school name), hidden while the drawer is open (12/12).
- Phone shell (P04, `html.phone`, landscape or CSS-rotated portrait): left rail (Tùy chỉnh + 5 modes) · full stage · right column (⛶, 1:1, ↻ ▶ ⏭ 🔊). Controls in a drawer over the stage (ui.js `placePhone` moves #ctrl/#play-wrap/#btn-full/#btn-zoom). Pinch zoom follows the finger midpoint, snaps back < 1,04×.
- Not tested on a real projector/phone by the manager; the owner tests on a 1920×1080 laptop (Opera).

## Process pitfalls already hit (do not repeat)
- Work landing on a `claude/*` branch = invisible to the next session → always `git push origin HEAD:main`; the executor prompt says so explicitly.
- Rewriting CSS for one component deleted shared rules (`.seg`) → every panel broke. After CSS edits screenshot the left panel of 2 modes.
- "Phase done" without opening the screenshot that proves it. Never claim a visual result unseen.
- GitHub Pages "No artifacts named github-pages": GitHub-side race; fixed by separate build/deploy jobs. If it recurs: re-run the workflow, nothing is wrong with the code.
- Owner's screenshots are numbered loosely (off by one); match notes to images by content. Teacher feedback can reverse earlier feedback (e.g. overlay → separate graph): the LATEST word wins, then update this file's Avoid list.
- Raising a value for one mode via a shared helper changed all modes (slow-motion caps). Change per mode unless the owner says "mọi chế độ".
- Sandbox: Playwright via `tools/` (`cd tools && npm i`), browser `CHROME=/usr/bin/google-chrome`; Playwright dblclick on the canvas hits the start dialog first – dispatch to `#cv` or use `&nodlg=1`.
- 12/12: executor Read PNGs one by one and spent 15 min building origin/main on a 2nd port to prove 'string unchanged' (manager wrote 'identical by eye' + never installed the kit). Fixed: tools/contact_sheet.py + imgdiff.py, CLAUDE.md rule. Write 'unchanged' checks as imgdiff, screenshots as 1 sheet.
- Git workflow: all changes push straight to `main` (`git push origin HEAD:main`), no feature branches. After the push, delete old `claude/*` remote branches that `main` already contains; branches with unmerged commits → ask the owner first.
- Keep this file current: after each batch of owner feedback, update Avoid/State in a few lines (English, terse).

## Next
- 2026-12-12: teacher asked for Sóng dừng trên lò xo inside Sóng dừng (seg `Trên dây | Trên lò xo`, `&kind=spring`, longitudinal u along Ox, free end = horizontal sliding ring, NOT the string's vertical rod; paused: light compress/stretch bands at nodes + horizontal velocity arrows, no vertical envelope). Planned as P05 (build) + P06 (verify). String kind must stay identical.
- P01–P04 DONE. Next phase file = P07. Triage `docs/INBOX.md` + the owner's messages: small fixes directly in the repo (push to main, check `gh run list -L 1`), big ones → `docs/phases/P05-*.md`, then give the executor prompt from the skill (§8) with `{project}` = "Mô phỏng sóng THPT Trần Quốc Toản".
