// DOM helpers + control builders and the app shell (side column, mode accordion, play bar, start dialog).
import {state, bus, set} from './state.js';
import {slowText} from './fmt.js';

export const PATHS = {
  chev: '<path d="M6 9l6 6 6-6"/>',
  step: '<path d="M6 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/>',
  vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  collapse: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  slow: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  freq: '<path d="M2 12h2l2-6 3 12 3-12 3 12 3-12 2 6h2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.5h.01"/>',
  longitudinal: '<path d="M3 5v14M6 5v14M9 5v14M15 5v14M21 5v14"/>',
  transverse: '<path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 3.5-5 5-3"/>',
  surface: '<path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><circle cx="12" cy="15" r="3.5"/><path d="M12 11.5v.01"/>',
  em: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
  tag: '<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  medium: '<path d="M3 8c3-2 6 2 9 0s6-2 9 0M3 16c3-2 6 2 9 0s6-2 9 0"/>',
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  standing: '<path d="M2 12c3-6 7-6 10 0s7 6 10 0"/><path d="M2 12c3 6 7 6 10 0s7-6 10 0" stroke-dasharray="2 2.5"/>',
  beads: '<circle cx="5" cy="12" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  source: '<rect x="3" y="6" width="6" height="12" rx="1"/><path d="M9 9l6-5v16l-6-5"/>'
};
export function icon(name, size = 20, cls = '') {
  const s = document.createElement('span');
  s.className = 'ico ' + cls;
  s.innerHTML = '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[name] || '') + '</svg>';
  return s;
}
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
}

/* ---- control builders: each registers a sync() that re-reads state ---- */
let binds = [];
export const bind = f => { binds.push(f); };
export const clearBinds = () => { binds = []; };
export const syncBinds = () => { for (const f of binds) { try { f(); } catch (e) { console.warn('UI sync', e); } } };

export function chip(content, isOn, onClick, cls) {
  const b = h('button', {type: 'button', class: 'chip ' + (cls || ''), 'aria-pressed': 'false', onclick: onClick}, content);
  bind(() => b.setAttribute('aria-pressed', String(!!isOn())));
  return b;
}
// Segmented control (active = black fill). opts: [[value, label], ...]
export function seg(opts, get, setter, label) {
  return h('div', {class: 'seg seg-in', role: 'group', 'aria-label': label},
    ...opts.map(([v, t]) => {
      const b = h('button', {type: 'button', 'aria-pressed': 'false', onclick: () => setter(v)}, t);
      bind(() => b.setAttribute('aria-pressed', String(get() === v)));
      return b;
    }));
}
export function toggle(ic, label, get, setter, tip, cls) {
  const b = h('button', {type: 'button', class: 'tg' + (cls ? ' ' + cls : ''), 'aria-pressed': 'false', title: tip || label, 'aria-label': tip || label, onclick: () => setter(!get())}, icon(ic, 18), h('span', {text: label}));
  bind(() => b.setAttribute('aria-pressed', String(!!get())));
  return b;
}
// Flat slider: track + fill are two solid blocks under a transparent <input type=range>.
export function slider({min, max, step = 1, label, pos, apply, sync}) {
  const i = h('input', {type: 'range', min, max, step, 'aria-label': label});
  const wrap = h('div', {class: 'rng'}, h('i', {class: 'trk'}), h('i', {class: 'fil'}), i);
  const paint = () => wrap.style.setProperty('--p', ((+i.value - min) / (max - min) * 100) + '%');
  i.value = String(pos()); paint();
  i.addEventListener('input', () => { paint(); apply(+i.value); });
  bind(() => { if (document.activeElement !== i) { const p = String(pos()); if (i.value !== p) { i.value = p; paint(); } } if (sync) sync(); });
  return wrap;
}
// Log slider for the slow-motion factor (×1 … ×maxN, default ×20) snapped to 1-2-5 steps.
export function slowControl(maxN = 20) {
  const val = h('span', {class: 'val'});
  const LO = 1 / maxN, SPAN = Math.log10(maxN);  // decades
  const s = slider({min: 0, max: 1000, label: 'Làm chậm',
    pos: () => Math.round(1000 * (Math.log10(Math.min(1, Math.max(LO, state.slow))) - Math.log10(LO)) / SPAN),
    apply: p => {
      const n = Math.pow(10, SPAN * (1 - p / 1000)), e = Math.floor(Math.log10(n) + 1e-9), m = n / 10 ** e;
      const nice = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * 10 ** e;
      if (Math.abs(1 / nice - state.slow) > 1e-12) set('slow', 1 / nice);
    },
    sync: () => { val.textContent = slowText(state.slow); }});
  return [lab('slow', 'Làm chậm', val), s];
}
// "Cỡ hạt" slider (×0,6 … ×1,8), shared by waves / standing / sound / surface; saved in localStorage.
export function beadControl() {
  const val = h('span', {class: 'val'});
  const s = slider({min: 6, max: 18, step: 1, label: 'Cỡ hạt', pos: () => Math.round(state.beadK * 10),
    apply: p => { const k = p / 10; if (k !== state.beadK) { set('beadK', k); try { localStorage.setItem('beadK', String(k)); } catch (e) {} } },
    sync: () => { val.textContent = '×' + String(state.beadK).replace('.', ','); }});
  return [lab('beads', 'Cỡ hạt', val), s];
}
export const lab = (ic, text, valEl) => h('div', {class: 'lab'}, h('span', {class: 'ic'}, icon(ic, 15), text), valEl || null);
// A controls group; `tab` is its id in the phone bottom sheet ("wave" | "show").
export const group = (tab, title, ...nodes) => h('section', {class: 'grp', 'data-grp': tab}, h('h2', {class: 'grp-h', text: title}), ...nodes);

/* ---- app shell ---- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode / blocked storage */ } }
};
export const uiStore = store;
/* Phone view: a touch phone (short screen side < 600 px) always gets the compact landscape shell. Held upright (portrait) the
   whole app is rotated 90° with CSS (html.rot), so the user simply turns the phone. Short desktop windows get the same shell, unrotated. */
export const view = {phone: false, rot: false};
const coarseMQ = window.matchMedia ? matchMedia('(pointer:coarse)') : {matches: false};
const viewSubs = [];
export const onView = fn => viewSubs.push(fn);
export const isDesk = () => !view.phone;
function applyView() {
  const w = innerWidth, hh = innerHeight, short = Math.min(w, hh);
  const phone = short < 600 && (coarseMQ.matches || hh <= 520), rot = phone && coarseMQ.matches && hh > w;
  const de = document.documentElement;
  if (phone) { de.style.setProperty('--aw', (rot ? hh : w) + 'px'); de.style.setProperty('--ah', (rot ? w : hh) + 'px'); }
  if (rot) { de.style.setProperty('--vw', w + 'px'); de.style.setProperty('--vh', hh + 'px'); }
  if (phone === view.phone && rot === view.rot) return;
  view.phone = phone; view.rot = rot;
  de.classList.toggle('phone', phone); de.classList.toggle('rot', rot);
  for (const f of viewSubs) f();
}
applyView();
// Rotated app: Chromium's native range drag ignores the CSS rotation (taps jump, drags do nothing) → drive the value from pointer events.
// In the rotated frame the slider's own x axis runs down the screen, so value = (clientY - top) along its rotated bounding box.
document.addEventListener('pointerdown', e => {
  const i = e.target;
  if (!view.rot || !i.matches || !i.matches('.rng input') || i.disabled) return;
  const set = ev => {
    const r = i.getBoundingClientRect(), min = +i.min || 0, max = +i.max || 100, st = +i.step || 1, th = 9;
    const f = Math.min(1, Math.max(0, (ev.clientY - r.top - th) / Math.max(1, r.height - 2 * th)));
    const v = Math.min(max, Math.max(min, Math.round((min + f * (max - min) - min) / st) * st + min));
    if (String(v) !== i.value) { i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); }
  };
  e.preventDefault();
  try { i.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  set(e);
  const end = () => { i.removeEventListener('pointermove', set); i.removeEventListener('pointerup', end); i.removeEventListener('pointercancel', end); i.dispatchEvent(new Event('change', {bubbles: true})); };
  i.addEventListener('pointermove', set); i.addEventListener('pointerup', end); i.addEventListener('pointercancel', end);
}, true);
// Rotated app: native touch scrolling of the controls drawer does not follow the CSS rotation either → scroll it by hand.
// App y runs along screen −x, so a finger moving right on screen scrolls the drawer's content up (scrollTop grows).
document.addEventListener('pointerdown', e => {
  if (!view.rot || e.pointerType === 'mouse') return;
  const c = e.target.closest && e.target.closest('#ctrl');
  if (!c || e.target.closest('.rng')) return;
  const x0 = e.clientX, s0 = c.scrollTop;
  let moved = false;
  const mv = ev => {
    const d = ev.clientX - x0;
    if (!moved && Math.abs(d) < 6) return;
    moved = true; c.scrollTop = s0 + d;
  };
  const end = () => {
    removeEventListener('pointermove', mv, true); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true);
    if (!moved) return;
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };   // a scroll is not a tap: swallow the click that may follow it
    addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
  };
  addEventListener('pointermove', mv, true); addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
}, true);
addEventListener('resize', applyView);
addEventListener('orientationchange', applyView);

export function mountShell({modes, onMode, onRestart, onToggle, onStep}) {
  const $ = id => document.getElementById(id);
  const app = $('app'), stage = $('stage');

  // school name: top-right of the stage, left of the fullscreen button (phone: smaller, right corner; CSS)
  stage.append($('school'));

  // side column collapse (desktop): slide out with transform, then drop the grid column once (one stage re-layout)
  const sideTab = $('side-tab'), side = $('side');
  const hideSide = /side=0/.test(location.hash) || store.get('ui.side') === '0';
  const syncSideTab = closed => {
    sideTab.textContent = closed ? '›' : '‹';
    const t = closed ? 'Mở bảng điều khiển' : 'Thu gọn bảng điều khiển';
    sideTab.title = t; sideTab.setAttribute('aria-label', t); sideTab.setAttribute('aria-expanded', String(!closed));
  };
  if (hideSide) { app.classList.add('side-slide', 'side-closed'); }
  syncSideTab(hideSide);
  sideTab.addEventListener('click', () => {
    const closing = !app.classList.contains('side-slide');
    store.set('ui.side', closing ? '0' : '1'); syncSideTab(closing);
    if (closing) {
      app.classList.add('side-slide');
      const done = () => { side.removeEventListener('transitionend', done); clearTimeout(tm); if (app.classList.contains('side-slide')) app.classList.add('side-closed'); };
      const tm = setTimeout(done, 320);
      side.addEventListener('transitionend', done);
    } else {
      app.classList.remove('side-closed');
      requestAnimationFrame(() => requestAnimationFrame(() => app.classList.remove('side-slide')));
    }
  });

  // start dialog (every load): fullscreen? Either answer is the user gesture that unlocks audio.
  const dlg = $('dlg');
  const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!/nodlg=1/.test(location.hash)) {
    dlg.hidden = false;
    const yes = dlg.querySelector('[data-full]');
    yes.focus();
    dlg.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      dlg.hidden = true;
      // the click itself is the user gesture: always request here (a short desktop window also gets the phone shell, with a mouse)
      if (b.dataset.full && canFull && !isFull()) toggleFull(true);
      set('muted', false);
    });
  }

  // play bar: [↻] [▶ Phát] [⏭ step, paused only] [🔊/🔇]
  const btnMute = h('button', {type: 'button', id: 'btn-mute', class: 'rbtn', onclick: () => set('muted', !state.muted)});
  const syncMute = () => {
    const t = state.muted ? 'Bật âm thanh' : 'Tắt âm thanh';
    btnMute.title = t; btnMute.setAttribute('aria-label', t); btnMute.setAttribute('aria-pressed', String(!state.muted));
    btnMute.replaceChildren(icon(state.muted ? 'mute' : 'vol', 20));
  };

  // mode accordion (desktop) = two tab rows on phones: group buttons + the list of their modes
  const tabs = $('tabs');
  const mech = modes.filter(m => m.group === 'mech'), emM = modes.filter(m => m.group === 'em');
  const itemBtn = m => h('button', {type: 'button', class: 'item', 'data-id': m.id, 'aria-current': 'false', onclick: () => onMode(m.id)},
    icon(m.icon, 18), h('span', {class: 't-l', text: m.title}), h('span', {class: 't-s', text: m.short}));
  const tabBtns = [...mech, ...emM].map(itemBtn);
  const inGroup = list => tabBtns.filter(b => list.some(m => m.id === b.dataset.id));
  let lastMech = (mech[0] || {}).id, open = null, cur = null;
  const groups = {};
  const mkGroup = (g, list, label) => {
    const lst = h('div', {class: 'glist', id: 'gl-' + g, role: 'group', 'aria-label': label}, ...inGroup(list));
    const btn = h('button', {type: 'button', class: 'gbtn', id: 'gb-' + g, 'data-g': g, 'aria-expanded': 'false', 'aria-controls': 'gl-' + g, 'aria-selected': 'false',
      onclick: () => {
        if (view.phone) { onMode(g === 'mech' ? lastMech : list[0].id); return; }   // phone: group tab selects its mode
        setOpen(open === g ? null : g);
      }}, icon(list[0].icon, 18), h('span', {class: 'gl', text: label}), h('span', {class: 'gcur'}), icon('chev', 16, 'chev'));
    groups[g] = {btn, lst};
    if (g === 'em') { btn.classList.add('single'); btn.onclick = () => onMode(list[0].id); return [btn]; }   // one plain button → mode em
    return [btn, lst];
  };
  const setOpen = g => { open = g; for (const k in groups) { groups[k].btn.setAttribute('aria-expanded', String(k === g)); groups[k].lst.dataset.open = String(k === g); } };
  tabs.append(...mkGroup('mech', mech, 'Sóng cơ'), ...mkGroup('em', emM, 'Sóng điện từ'));

  // controls + phone bottom-sheet tabs + phone bottom-sheet tabs
  const ctrl = $('ctrl'), grps = $('grps'), dock = $('dock');

  /* Phone shell (html.phone): slim mode rail on the left (Tùy chỉnh + 5 modes), controls in a drawer over the stage,
     play controls in a column right of the stage. The same nodes move back into the desktop shell when the view changes. */
  const RAIL = {waves: 'Ngang – Dọc', sound: 'Sóng âm', surface: 'Sóng mặt', standing: 'Sóng dừng', em: 'Điện từ'};
  const closeDrawer = () => setDrawer(false);
  const setDrawer = on => { app.classList.toggle('drawer', on); btnTune.setAttribute('aria-expanded', String(on)); };
  const btnTune = h('button', {type: 'button', class: 'rb tune', 'aria-expanded': 'false', 'aria-controls': 'ctrl', onclick: () => setDrawer(!app.classList.contains('drawer'))},
    icon('sliders', 22), h('span', {text: 'Tùy chỉnh'}));
  const railBtns = modes.map(m => h('button', {type: 'button', class: 'rb', 'data-id': m.id, 'aria-current': 'false', onclick: () => onMode(m.id)},
    icon(m.icon, 22), h('span', {text: RAIL[m.id] || m.short})));
  const rail = h('nav', {id: 'rail', 'aria-label': 'Chọn loại sóng'}, btnTune, h('i', {class: 'rsep'}), ...railBtns);
  const rcol = h('div', {id: 'rcol'});
  const drHead = h('div', {class: 'dr-head'}, h('b', {text: 'THÍ NGHIỆM MÔ PHỎNG SÓNG'}),
    h('button', {type: 'button', class: 'dr-x', 'aria-label': 'Đóng', title: 'Đóng', onclick: closeDrawer}, icon('close', 18)));
  const scrim = h('div', {id: 'scrim', onclick: closeDrawer});
  ctrl.prepend(drHead);
  app.append(rail, rcol);
  const placePhone = () => {
    const pw = $('play-wrap'), full = $('btn-full'), zb = $('btn-zoom');
    if (view.phone) { rcol.append(full, zb, pw); stage.append(scrim, ctrl); }
    else { stage.append(full, pw, zb); side.insertBefore(ctrl, sideTab); scrim.remove(); setDrawer(false); }
  };
  placePhone();
  onView(placePhone);
  const DOCK = {wave: ['freq', 'Sóng'], show: ['eye', 'Hiển thị']};
  function buildControls(m) {
    clearBinds();
    const groups = m.controls();
    grps.replaceChildren(...groups);
    const ids = [...new Set(groups.map(g => g.dataset.grp))];
    ctrl.dataset.tab = 'none';
    dock.replaceChildren(...ids.map(k => h('button', {type: 'button', 'data-k': k, 'aria-pressed': 'false', onclick: () => { ctrl.dataset.tab = ctrl.dataset.tab === k ? 'none' : k; syncDock(); }}, icon(DOCK[k][0], 20), DOCK[k][1])));
    syncDock(); syncBinds();
  }
  function syncDock() { for (const b of dock.children) b.setAttribute('aria-pressed', String(b.dataset.k === ctrl.dataset.tab)); }
  ctrl.dataset.tab = 'none';

  const playLab = h('span', {text: 'Phát'});
  const btnPlay = h('button', {type: 'button', id: 'btn-play', 'data-playing': 'false', 'aria-label': 'Phát', onclick: onToggle},
    icon('play', 22, 'i-play'), icon('pause', 22, 'i-pause'), playLab);
  const btnRestart = h('button', {type: 'button', id: 'btn-restart', class: 'rbtn', 'aria-label': 'Bắt đầu lại', title: 'Bắt đầu lại', onclick: onRestart}, icon('reset', 20));
  const btnStep = h('button', {type: 'button', id: 'btn-step', class: 'rbtn', 'aria-label': 'Tiến một bước (T/12)', title: 'Tiến một bước (T/12)', onclick: onStep}, icon('step', 20));
  $('play-wrap').append(btnRestart, btnPlay, btnStep, btnMute);
  function syncPlay() {
    const p = !!state.playing;
    btnPlay.dataset.playing = String(p);
    playLab.textContent = p ? 'Tạm dừng' : 'Phát';
    btnPlay.setAttribute('aria-label', playLab.textContent);
    btnPlay.setAttribute('aria-pressed', String(p));
    btnStep.hidden = p;
  }
  bus.on('change', e => { if (e.key === 'muted') syncMute(); if (e.key === 'playing') syncPlay(); syncBinds(); });
  syncMute(); syncPlay();

  // mode name over the stage while the left column is collapsed (desktop CSS shows it only with #app.side-slide)
  const nameEl = h('div', {id: 'mode-name', 'aria-hidden': 'true'});
  stage.append(nameEl);
  let curMode = null;
  const NAMES = {sound: 'SÓNG ÂM', surface: 'SÓNG MẶT NƯỚC', standing: 'SÓNG DỪNG', em: 'SÓNG ĐIỆN TỪ'};
  const syncName = () => {
    if (!curMode) return;
    nameEl.textContent = curMode.id === 'waves' ? (state.lane === 'rope' ? 'SÓNG NGANG' : state.lane === 'spring' ? 'SÓNG DỌC' : 'SÓNG NGANG – SÓNG DỌC') : (NAMES[curMode.id] || curMode.title.toUpperCase());
  };
  bus.on('change', e => { if (e && e.key === 'lane') syncName(); });

  addEventListener('resize', () => { clearTimeout(fitSide.t); fitSide.t = setTimeout(fitSide, 120); });
  onView(fitSide);

  // fullscreen button (top-right corner of the stage); hidden where the Fullscreen API is missing (iPhone Safari, in-app browsers)
  const btnFull = $('btn-full');
  if (canFull) {
    const syncFull = () => {
      const on = isFull(), t = on ? 'Thoát toàn màn hình' : 'Toàn màn hình';
      btnFull.title = t; btnFull.setAttribute('aria-label', t); btnFull.setAttribute('aria-pressed', String(on));
      btnFull.replaceChildren(icon(on ? 'collapse' : 'expand', 20));
    };
    btnFull.hidden = false; btnFull.onclick = () => toggleFull();
    document.addEventListener('fullscreenchange', syncFull); document.addEventListener('webkitfullscreenchange', syncFull);
    syncFull();
    // phones: the first tap anywhere (a user gesture) goes fullscreen + landscape lock; the CSS rotation then switches itself off
    // touchend/click are real activation events (a mouse pointerup is NOT, so fullscreen used to be refused); the "Không" button opts out
    if (view.phone && coarseMQ.matches) {
      const first = e => {
        removeEventListener('touchend', first, true); removeEventListener('click', first, true);
        const b = e.target.closest && e.target.closest('#dlg button');
        if (b && !b.dataset.full) return;
        if (!isFull()) toggleFull(true);
      };
      addEventListener('touchend', first, true); addEventListener('click', first, true);
    }
  }

  return {
    setMode(m) {
      for (const b of tabBtns) b.setAttribute('aria-current', String(b.dataset.id === m.id));
      for (const b of railBtns) b.setAttribute('aria-current', String(b.dataset.id === m.id));
      if (m.group === 'mech') lastMech = m.id;
      tabs.dataset.g = m.group;
      for (const k in groups) groups[k].btn.setAttribute('aria-selected', String(k === m.group));
      if (cur !== m.group) { cur = m.group; setOpen(m.group); }   // the current mode's group opens on load / group change
      groups[m.group].btn.querySelector('.gcur').textContent = m.title;
      for (const k in groups) if (k !== m.group) groups[k].btn.querySelector('.gcur').textContent = '';
      curMode = m; syncName();
      buildControls(m);
      fitSide();
    }
  };
  // Desktop: everything in the left column must fit without scrolling. Step 1 = compact sizes, step 2 = fold the mode list
  // (the group button then shows the current mode's name). Re-run on resize and after every mode change.
  function fitSide() {
    const app = $('app'), side = $('side');
    if (!app || !side) return;
    app.classList.remove('tight');
    if (view.phone) return;
    const over = () => side.scrollHeight > side.clientHeight + 1 || grps.scrollHeight > grps.clientHeight + 1;
    if (open !== cur) setOpen(cur);
    if (!over()) return;
    app.classList.add('tight');
    if (over()) setOpen(null);
  }
}
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function lockLand(p) {       // phones: lock landscape once fullscreen is granted (every error ignored)
  const lock = () => { try { if (view.phone && screen.orientation && screen.orientation.lock) { const q = screen.orientation.lock('landscape'); if (q && q.catch) q.catch(() => {}); } } catch (e) { /* unsupported */ } };
  if (p && p.then) p.then(lock, () => {}); else if (p === undefined) lock();
}
export function toggleFull(on) {
  try {
    const d = document.documentElement, isOn = isFull();
    if (on === undefined) on = !isOn;
    if (on && !isOn) { const r = (d.requestFullscreen || d.webkitRequestFullscreen); if (r) { const p = r.call(d); lockLand(p); } }
    else if (!on && isOn) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } catch (e) { /* iPhone / in-app browsers: no fullscreen API */ }
}
