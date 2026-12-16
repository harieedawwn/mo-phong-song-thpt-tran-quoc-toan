# Mô phỏng sóng 2D – THPT Trần Quốc Toản (Đồng Tháp)

2D wave simulator for Vietnamese grade-11 physics (Vật lí 11, *Kết nối tri thức*). Static site: plain HTML + CSS + ES modules,
**Canvas 2D + SVG art files, no libraries, no build step**. Deployed by GitHub Pages on every push to `main`
(`.github/workflows/pages.yml` uploads the whole folder). Live: https://harieedawwn.github.io/mo-phong-song-thpt-tran-quoc-toan/

State: v7 finished (laptop UI redesign, sea-blue theme, standing waves, 3D EM). History: `docs/history.md` (never read it).
`SPEC.md` = what to build (partly older than v7 – where it disagrees with `HANDOFF.md` §State, HANDOFF wins). Phases = `docs/phases/Pxx-*.md`, one file each.
Bugs/wishes from the owner: `docs/INBOX.md`. The manager chat plans phases; the executor prompt (pasted by the owner) says how to claim one.

## Executor checklist (on top of the pasted prompt)
- `node tools/serve.mjs &` then visual phases shoot `before`/`after` with `tools/shot.mjs` (exit 0 = no console error, no 404, no scrollbar, school name on one line).
- Verify once at the end, open only the PNGs you need; `--perf` ≥ 50 fps when drawing code changed. Bump `version.json` in the last commit.
- Deploy = every push to `main` (GitHub Pages workflow, build + deploy jobs). After pushing: `gh run list -L 1` must say success.
- Report to the owner in Vietnamese, ≤ 5 lines.

## Save tokens (important)
- **No subagents / Task / Explore agents**, no web search, no package installs beyond `tools/` (Playwright is already set up).
- Never read `fonts/`, `docs/history.md`, `node_modules/`, `shots/` (except the PNGs from step 7), reference PNGs unless the phase names them.
- Edit in place; never rewrite or print whole files that only need a few changes. No refactors outside the phase.
- While drawing SVG art, iterate with `--page=art/<file>.svg` shots (1 image) instead of full-app shots (several images).

## Code map
- `index.html`, `css/style.css` (phone layouts at the end), `fonts/` – shell, header, left panel, stage.
- `js/main.js` – loop, resize/DPR, mode routing (`#mode=` + aliases), calls `draw` every frame and `annotate` only when paused, `window.__app`.
- `js/state.js` – store + bus. `js/ui.js` – DOM helpers, controls, side column (accordion nav, fitSide auto-compact, collapse tab), play bar (↻ ▶ ⏭ 🔊), start dialog (fullscreen?). `js/fmt.js` – Vietnamese numbers.
- `js/physics.js` – `makeWave()`, speeds, pitch text. `js/audio.js` – WebAudio (muted by default).
- `js/modes/` – `waves.js` (sóng ngang + sóng dọc), `sound.js` (sóng âm), `surface.js` (sóng mặt), `standing.js` (sóng dừng, nút luôn trùng hạt), `em.js` (sóng điện từ).
- `js/draw/` – `grid.js` (paper background), `ink.js` (pills, arrows, rulers, `fx.a`), `ball.js` (3D sphere sprites).
- `js/art/sprite.js` – loads `art/*.svg`, splits `data-move` layers, rasterises once per resize and crops each layer to its painted box (per frame = small drawImage only). `art/` – driver, speaker, speaker-out, transducer, head, talker, ear SVGs.
- `img/` – realistic WebP art + `anchors.json` (SPEC §7), loaded by `js/art/raster.js`.
- `tools/` – `serve.mjs`, `shot.mjs` (checker; `--perf` = 4× CPU throttle, 390×844, fps of each mode, must be ≥ 50).

## Hard rules
- **User-facing text is Vietnamese** (correct diacritics). Reports to the owner: Vietnamese, short. Code/comments: English.
- **Physics must match Vật lí 11 KNTT** (SPEC §2). Never fake motion; if an option would be physically wrong, redesign it (SPEC says how).
- **While the wave runs, no text on the stage** (axis letters O, x, u only). All labels/rulers/readouts appear only when paused (SPEC §1).
- **Depth is wanted:** gradients and baked shadows are allowed (v2's no-gradient rule is cancelled). Still forbidden: neon, glow/bloom,
  CSS `filter`/`backdrop-filter`, `shadowBlur` in per-frame loops, WebGL, any library, network fonts/requests.
- Keep the school identity (layout per HANDOFF): title **THÍ NGHIỆM MÔ PHỎNG SÓNG** (red #d62828, top of the left column; phone: in the drawer) and school name **TRƯỜNG THPT TRẦN QUỐC TOẢN (ĐỒNG THÁP)** on one line: small sea-blue text, no box, top-right corner of the stage (`#school`). The round fullscreen button is at the stage's BOTTOM-right (1:1 zoom above it); phone: bottom of `#rcol`. Nothing may cover the school name, and modes keep their top-right corner free.
- **No scrollbar** (page or panels) at any checker size. **Fast on phones and in the Zalo in-app browser** (≥ 50 fps, no per-frame allocation).
- All URLs **relative** (site lives under `/mo-phong-song-thpt-tran-quoc-toan/`). File names are case-sensitive.
- Graphics may only get better: compare before/after screenshots; revert anything not clearly better.
- **Branches:** every change goes straight to `main` (`git push origin HEAD:main`); never open feature branches. After `main` is pushed, delete old `claude/*` remote branches already contained in `main` (`git push origin --delete <branch>`); never delete or merge ones with unmerged commits without asking the owner.
- Small commits, **Vietnamese commit messages**, push to `main` yourself (that deploys). Never force-push. Never commit `node_modules/` or `shots/`.

## Run & verify
```bash
node tools/serve.mjs &                          # http://localhost:8765/mo-phong-song-thpt-tran-quoc-toan/
node tools/shot.mjs <name> [hash] [--all] [--paused]   # shots/<name>-<vp>[-paused].png; exit 1 on errors / 404 / scrollbars / school name wrap
node tools/shot.mjs p --perf                     # fps per mode on a throttled phone, exit 1 if < 50
node tools/shot.mjs <name> --page=art/driver.svg   # one SVG (or any repo file) alone, 900×700
# first time: cd tools && npm i && npx playwright install chromium   (if the download fails, shot.mjs falls back to any installed Chromium; or CHROME=/path)
find js -name '*.js' -exec node --check {} \;   # syntax check
```
Never claim something works without opening the screenshot that shows it.
**Looking at screenshots:** never Read single PNGs one by one. Tile them: `python3 tools/contact_sheet.py shots/a.png shots/b.png … [--crop x,y,w,h] --out shots/sheet.png`, then Read only the sheet (1 image per check round).
"Unchanged" checks are text, not eyes: `python3 tools/imgdiff.py before.png after.png` (shoot `before` from the clean checkout BEFORE editing; never start a second server/worktree for it). Run servers in the background and give every command a timeout; a command running > 3 min is stuck → kill it.
`window.__app` exposes `play()`, `pause()`, `restart()`, `setMode(id)`, `mode`, `state`.

## Deploy check
`https://harieedawwn.github.io/mo-phong-song-thpt-tran-quoc-toan/version.json` must show the `{"phase":"<N>","build":"<YYYY-MM-DD HH:MM>"}`
written in the phase's last commit (routine step 9). If `gh` is installed, `gh run list -L 1` showing `success` is enough.
