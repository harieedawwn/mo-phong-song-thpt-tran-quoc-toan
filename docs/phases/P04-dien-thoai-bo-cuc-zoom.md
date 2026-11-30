Status: DONE
Needs: P02, P03
Touches: index.html, css/style.css (phone block), js/ui.js, js/main.js (zoom / pinch / pan / loc), js/modes/*.js (only layout() sizing for short stages)
Model: Opus 5.5 · medium — phone layout is taste work + touch interaction (pinch, pan, drag-rotate) under CSS rotation; one session so layout and per-mode fitting are tuned together
Chain: no
Deploy: yes · Screenshots: ≤12
Read: HANDOFF.md §Avoid + §State, docs/phases/P02-dien-thoai-ngang-toan-man-hinh.md §Log (how rotation works), css/style.css lines 183–246, js/main.js lines 175–235

Owner tested P02 on his own phone: a tall Android, ≈ 360×800 CSS px (20:9), held upright, so the app is CSS-rotated (stage ≈ 540×345 after the left column).
His verdict: "1. zoom hoạt động lỗi 2. hiển thị chưa tối ưu 3. làm bố cục trên điện thoại đẹp". His screenshots show:
- The page is still the old stacked phone look: a ~200 px left column with title + school name + SÓNG CƠ / SÓNG ĐIỆN TỪ + sub-mode tabs + a "Sóng / Hiển thị" tab card, so the stage is small.
- The play bar (↻, Tạm dừng, 🔊) sits ON the stage and covers the drawing (in EM it covers the spectrum labels).
- Sóng âm: only a block of particles fills the stage; speaker and ear are not visible (zoomed in or mis-fitted). The "1:1" zoom button shows although he did not mean to zoom.
- Sóng điện từ: zoomed far in and off-centre after touching; the wave is tiny and squashed when not zoomed.

## Do
1. **Reproduce first** with Playwright touch emulation (`hasTouch`, `isMobile`) at 360×800 portrait (rotated) and 800×360 landscape: pinch, one-finger pan while zoomed, double-tap, EM drag-rotate, tap on the spectrum bar. Write in the Log what was wrong before fixing.
2. **Zoom on phones:** pinch zooms around the midpoint of the two fingers as seen on screen (rotation included), one-finger pan only while zoomed, never a zoom from a single tap/drag/double-tap by the browser (`touch-action:none` on the stage, `user-scalable=no` stays). EM: one finger = rotate when not zoomed. The 1:1 button appears only when zoom ≠ 1 and resets. Clamp pan so the picture can't leave the stage.
3. **New phone landscape layout** (`html.phone`, applies both to a real landscape phone and to the rotated portrait one; heights 320–430 px, widths 640–932 px, 20:9 included):
   - The stage takes the whole screen except a **slim left rail ≈ 60 px**: 5 icon buttons for the modes (Ngang – Dọc, Sóng âm, Sóng mặt, Sóng dừng, Điện từ) with 9–10 px labels under the icons, active one filled sea-blue; at the top of the rail a "Tùy chỉnh" (sliders icon) button.
   - "Tùy chỉnh" opens a **drawer** from the left over the stage (width min(320 px, 48 %), white card, shadow baked, close with ✕ or tap outside; the wave keeps running). It holds the red title "THÍ NGHIỆM MÔ PHỎNG SÓNG" small at its top, then all controls of the current mode (same groups and widgets as desktop; two columns of toggles where it saves height). Inner touch scrolling is allowed inside the drawer only, with no visible scrollbar.
   - **Play controls on the right edge, vertical** (↻, ▶/❚❚ as a round 48 px button, ⏭ when paused, 🔊), outside the drawing area; the fullscreen button above them at the top-right; 1:1 above them when zoomed. Nothing of the play bar may cover the stage drawing (the stage's drawing width excludes this column).
   - School name: one line, 9–10 px, red, bottom-left of the stage (next to the rail). No other chrome.
   - Remove the old phone pieces (stacked header, SÓNG CƠ / SÓNG ĐIỆN TỪ big buttons, sub-mode tabs, "Sóng / Hiển thị" card) from the phone layout. Desktop (≥ 1000 px wide, fine pointer) must not change at all.
4. **Every mode fits the short stage** (≈ 700×345 at 800×360): sound shows speaker → particles → ear completely; EM shows the full 3D wave at a readable size plus the spectrum bar with labels; standing shows graph + string; waves and surface fill nicely. Adjust only the modes' layout() sizing branches for `hh < 420`, not desktop numbers.
5. Keep the start dialog, auto fullscreen + landscape lock on first tap (P02), F key, all HANDOFF §Avoid rules.

## Done when
- [x] Before/after screenshots at 360×800 rotated and 800×360 for sound, em, standing (+ one of waves) — after: rail + full-width stage + right control column, nothing overlapping, whole experiment visible.
- [x] Pinch zoom stays under the fingers, pan works only when zoomed, 1:1 resets, no accidental zoom from tap/drag/double-tap, EM rotate by one finger — verified with touch emulation in both orientations; written in Log.
- [x] Drawer opens/closes, all controls of each mode reachable, sliders drag the right way when rotated.
- [x] Also checked at 667×375, 844×390, 915×412; desktop 1366×768 and 1920×1080 identical to before (compare shots).
- [x] `node tools/shot.mjs p --perf` ≥ 50 fps; all checker runs exit 0; HANDOFF §State updated in 1–2 lines.

## Log
- Tái hiện trước khi sửa (Playwright + CDP touch, 360×800 xoay và 800×360): pinch giữ đúng điểm dưới ngón, nhưng KHÔNG đi theo khi hai ngón cùng dịch (chỉ phóng, không kéo); pinch rất nhẹ để lại zoom 1,01× → nút 1:1 hiện "tự nhiên"; meta viewport thiếu `user-scalable=no` → trình duyệt tự phóng cả trang khi chụm/chạm đúp ngoài canvas (đây nhiều khả năng là "EM phóng to lệch" của chủ dự án). Sóng âm mất loa/tai vì sân khấu điện thoại < 600 px → bố cục "bars" (chỉ cột hạt). EM nhỏ/dẹt vì chừa 52 px cho thanh phát + 110 px nhãn.
- Đã sửa: pinch = phóng quanh trung điểm cũ rồi dời theo trung điểm mới; < 1,04× tự về 1; `maximum-scale=1, user-scalable=no`; `html.phone{touch-action:none}`.
- Bố cục mới: rail 60 px trái (Tùy chỉnh + 5 chế độ, nhãn 9,5 px), sân khấu, cột phải 48 px (⛶, 1:1, rồi ↻ ▶(48 px tròn) ⏭ 🔊 ở đáy). Ngăn kéo `#ctrl` được dời vào #stage (min(320 px, 48 %), tối thiểu 260 px), có tiêu đề đỏ + ✕, chạm nền mờ `#scrim` để đóng; desktop không đổi (so pixel cột trái = 0 khác biệt; sân khấu chỉ khác do thời điểm sóng).
- Gotcha: khi xoay CSS, cuộn chạm gốc của ngăn kéo không chạy (giống thanh trượt) → ui.js tự cuộn bằng pointer events (ngón sang phải = cuộn xuống), nuốt click ngay sau khi cuộn (60 ms). `measure()` chỉ tính thanh phát khi nó còn trong #stage.
- Chế độ: sound dùng bố cục 'side' khi hh < 420 (cả sân khấu hẹp 533 px ở 667×375); em: hh < 420 → chừa 18 px đáy, 64 px nhãn (sóng cao gấp ~3). Các chế độ khác giữ nguyên.
- Đã đo bằng chạm giả lập: pinch ×3 giữ điểm, pinch-kéo theo ngón, kéo 1 ngón chỉ khi đã phóng, 1:1 hiện/ẩn đúng, chạm đúp/kéo ở 1× không phóng, EM 1 ngón xoay; ngăn kéo: mở/đóng, đủ điều khiển 5 chế độ, thanh trượt kéo đúng chiều, cuộn được (cả khi xoay).

