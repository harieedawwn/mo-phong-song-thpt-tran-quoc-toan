Status: DONE
Needs: –
Touches: index.html, css/style.css, js/ui.js, js/main.js (loc / pointer mapping, resize), js/modes/em.js (only to move its top-right legend clear of the new button)
Model: Sonnet 5.5 · high — precise spec, but phones, rotation, pointer mapping and in-app browsers are edge-case heavy and need careful self-checking
Chain: no
Deploy: yes · Screenshots: ≤8
Read: HANDOFF.md §Avoid + §State, css/style.css media blocks (lines 150–236), js/ui.js lines 150–180 and 270–279

Teacher's requests: (1) on phones force landscape so it looks like the laptop version, tuned for common phones; auto fullscreen on phones.
(2) Keep the start dialog "Xem toàn màn hình?" (owner: do NOT remove it) AND add a fullscreen button in the top-right corner, where it doesn't take simulation space.

## Do
1. **Phone = landscape desktop layout.** A phone (`(pointer:coarse)` and the short screen side < 600 px) always shows the laptop-style shell: left column (title, accordion, controls) + stage. The old portrait phone layout (bottom tabs "Sóng / Hiển thị", stacked header) is no longer shown on phones; delete it only if nothing else uses it.
   - Physically landscape → normal layout sized for heights 320–430 px.
   - Physically portrait → rotate the whole app 90° with CSS (`#app` sized 100dvh × 100dvw, `transform: rotate(90deg)` + translate, transform-origin set so it fills the screen exactly; no scrollbars). The user then simply turns the phone. Use `matchMedia('(orientation: portrait)')` + resize to switch.
   - Compact the shell for landscape phones: left column ≈ 190–220 px (title one or two short lines, smaller paddings, the existing `fitSide` auto-compact), the stage takes the rest; play bar buttons ≥ 40 px. Target phones: 667×375 (iPhone SE), 844×390 (iPhone 14), 932×430 (iPhone Pro Max), 800×360 and 915×412 (Android). Every mode must fit with no scroll and no overlap.
2. **Pointer mapping while rotated.** `loc()` in main.js (and anything in ui.js that reads clientX/Y, e.g. the side collapse tab, sliders if they are custom) must invert the CSS rotation, so taps on the spectrum bar, EM drag-rotate, pinch-zoom and range sliders all act where the finger is. Native `<input type=range>` inside a rotated parent: test drag direction; if it is wrong on Chromium mobile emulation, drive the slider value from pointer events yourself (keep the same element, same look).
3. **Auto fullscreen on phones.** Fullscreen needs a user gesture: on the first tap anywhere (including the start dialog's buttons) call `requestFullscreen` (+ webkit prefix), then `screen.orientation.lock('landscape')` (catch every error). When the lock succeeds the CSS rotation turns off by itself (the viewport is landscape). iPhone Safari and Zalo/Facebook in-app browsers can't do element fullscreen → CSS rotation only, no error, no broken button.
4. **Fullscreen button, top-right corner of the stage** (inside the stage frame, ~8 px from the corner, 36 px desktop / 40 px phone, round, same style as the play-bar round buttons, icon "expand" ↔ "collapse" by `fullscreenchange`, title "Toàn màn hình" / "Thoát toàn màn hình"). Hidden where the Fullscreen API is missing. Keep the start dialog and the F key. In em mode move its top-right legend ("E ⟂ B ⟂ c → sóng ngang …") left of the button so nothing overlaps.
5. Update `tools/shot.mjs` viewports only if needed to check a rotated portrait phone (e.g. 390×844 with `isMobile`/`hasTouch`) and the landscape phones above.
6. HANDOFF.md: replace the "no fullscreen button" ban and "phone layout accepted as is" with the new state in one line each.

## Done when
- [ ] 390×844 portrait touch viewport: app shown rotated, fills the screen, no scrollbar, taps on chips/toggles/spectrum bar hit the right control, a slider drag moves the right way, EM drag-rotate works.
- [ ] 844×390, 667×375, 800×360: every mode (waves, sound, surface, standing, em) fits with no scroll/overlap; screenshots of standing + em at 667×375.
- [ ] Desktop 1366×768 and 1920×1080 unchanged except the new top-right button (before/after shot of the left panel in 2 modes: `.seg`, `.tg`, `.chip` intact).
- [ ] Fullscreen button toggles on desktop Chromium; start dialog still appears and "Có" still goes fullscreen.
- [ ] `node tools/shot.mjs p --perf` ≥ 50 fps; all checker runs exit 0.

## Log
- Điện thoại (chạm, cạnh ngắn < 600 px) luôn dùng bố cục ngang gọn (`html.phone`, CSS cũ "dọc" đã xoá); cầm dọc thì cả `#app` xoay 90° bằng CSS (`html.rot`, `--vw/--vh` do `applyView()` trong ui.js đặt). Cột trái trên điện thoại vẫn dùng popover "Sóng / Hiển thị" cho bảng điều khiển (không đủ cao 375 px để xếp hết trong cột).
- `loc()` trong main.js đảo phép xoay; thanh trượt gốc của Chromium không kéo được khi bị xoay → ui.js tự điều khiển giá trị bằng pointer events (cùng phần tử, cùng giao diện). Đã đo: chạm góc canvas, kéo xoay EM, kéo thanh trượt đều đúng chỗ/chiều.
- Chạm lần đầu trên điện thoại → fullscreen + `orientation.lock('landscape')`; nút toàn màn hình `#btn-full` (góc phải trên sân khấu); hộp thoại giữ nguyên, phím F giữ nguyên. Nút zoom 1:1 dời sang trái nút mới; chú thích EM và chú giải sóng dừng tránh nút.
- Gotcha: code sau `return` trong `mountShell` (listener resize → `fitSide`) trước đây không bao giờ chạy; nay đã chạy. Khi xoay, dpr giới hạn 1.25 (1.5 làm Sóng mặt tụt còn ~45 fps ở checker). Checker: `--vp=WxH`, `--all` thêm 667×375, 800×360, 932×430; kiểm tra tên trường dùng `offsetHeight` (bbox bị xoay).
- Chưa thử trên máy thật (iPhone Safari / Zalo không có Fullscreen API → chỉ xoay CSS, nút ẩn).
