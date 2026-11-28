// Pebble OS core: boot, lock screen, home, app lifecycle, settings
const $ = (s, el = document) => el.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('pebble:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pebble:' + k, JSON.stringify(v)); } catch {} }
};

const WALLS = {
  Lagoon: 'linear-gradient(160deg,#16313a 0%,#1d4a4a 45%,#3b6b5e 100%)',
  Dusk: 'linear-gradient(160deg,#2b2347 0%,#5a3d6e 50%,#c27b7f 100%)',
  Sand: 'linear-gradient(160deg,#3a3326 0%,#7a6a47 55%,#d3b989 100%)',
  Slate: 'linear-gradient(160deg,#10151c 0%,#232d3a 100%)'
};
const settings = Object.assign({ light: false, wall: 'Lagoon', brightness: 100, wifi: true, bt: true, plane: false }, store.get('settings', {}));
const saveSettings = () => { store.set('settings', settings); applySettings(); };

function applySettings() {
  document.body.classList.toggle('light', settings.light);
  $('#phone').style.background = WALLS[settings.wall] || WALLS.Lagoon;
  $('#dim').style.opacity = (100 - settings.brightness) / 130;
  const wifi = settings.wifi && !settings.plane, bt = settings.bt && !settings.plane;
  $('#sIcons').innerHTML =
    (settings.plane ? '<svg viewBox="0 0 24 24"><path d="M2 14l8-3V5a2 2 0 014 0v6l8 3v2l-8-1.5V19l2 1.5V22l-4-1-4 1v-1.5l2-1.5v-4.5L2 16z"/></svg>' : '') +
    (wifi ? '<svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01"/></svg>' : '') +
    (bt ? '<svg viewBox="0 0 24 24"><path d="M7 7l10 10-5 4V3l5 4L7 17"/></svg>' : '') +
    '<span class="bat"><i><b></b></i></span>';
}

// ---- fit the phone to whatever size the window is ----
let scale = 1;
function fit() {
  scale = Math.min(innerWidth / 390, innerHeight / 844);
  $('#phone').style.transform = `scale(${scale})`;
}
addEventListener('resize', fit); fit();

// ---- clock ----
const pad = n => String(n).padStart(2, '0');
function tick() {
  const d = new Date(), t = `${d.getHours()}:${pad(d.getMinutes())}`;
  const date = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  $('#sTime').textContent = t; $('#lTime').textContent = t; $('#wTime').textContent = t;
  $('#lDate').textContent = date; $('#wDate').textContent = date;
}
setInterval(tick, 1000); tick();

// ---- boot & lock ----
setTimeout(() => { $('#boot').style.opacity = 0; setTimeout(() => $('#boot').remove(), 600); }, 1800);
const lock = $('#lock');
let startY = null;
lock.addEventListener('pointerdown', e => { startY = e.clientY; lock.setPointerCapture(e.pointerId); });
lock.addEventListener('pointerup', e => { if (startY !== null && (startY - e.clientY > 60 || Math.abs(startY - e.clientY) < 5)) unlock(); startY = null; });
const unlock = () => lock.classList.add('gone');
const relock = () => { closeApp(true); $('#shade').classList.remove('open'); lock.classList.remove('gone'); };

// ---- toast ----
function toast(msg) { const t = el('div', 'toast', msg); $('#phone').append(t); setTimeout(() => t.remove(), 1800); }

// ---- apps registry & lifecycle ----
const APPS = [];
let current = null;
function registerApp(app) { APPS.push(app); }

function buildHome() {
  const grid = $('#grid'), dock = $('#dock');
  grid.innerHTML = ''; dock.innerHTML = '';
  APPS.forEach(app => {
    const b = el('button', 'ico', `<div class="tile" style="background:${app.color}">${app.icon}</div><span>${app.name}</span>`);
    b.onclick = () => openApp(app, b);
    (app.dock ? dock : grid).append(b);
  });
}

function openApp(app, from) {
  if (current) return;
  const r = from ? from.getBoundingClientRect() : null, pr = $('#phone').getBoundingClientRect();
  const view = el('div', 'app');
  view.style.setProperty('--ox', (r ? (r.left + r.width / 2 - pr.left) / scale : 195) + 'px');
  view.style.setProperty('--oy', (r ? (r.top + r.height / 2 - pr.top) / scale : 422) + 'px');
  $('#appLayer').append(view);
  document.body.classList.add('appopen');
  current = { app, view, cleanup: app.render(view) };
}
function closeApp(instant) {
  if (!current) return;
  const { view, cleanup } = current; current = null;
  if (typeof cleanup === 'function') cleanup();
  document.body.classList.remove('appopen');
  if (instant) return view.remove();
  view.classList.add('closing'); setTimeout(() => view.remove(), 220);
}
function header(view, title, extra) {
  const bar = el('div', 'bar', `<h1>${title}</h1>`);
  if (extra) bar.append(extra);
  view.append(bar);
  return bar;
}

$('#homeBar').onclick = () => { if (current) closeApp(); else if (!lock.classList.contains('gone')) return; else relock(); };
$('#status').onclick = () => $('#shade').classList.toggle('open');
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#shade').classList.contains('open')) $('#shade').classList.remove('open'); else closeApp(); } });
$('#phone').addEventListener('click', e => { if (!e.target.closest('#shade, #status')) $('#shade').classList.remove('open'); });

function buildShade() {
  const s = $('#shade'); s.innerHTML = '';
  const t = el('div', 'tiles'); s.append(t);
  [['wifi', 'Wi-Fi'], ['bt', 'Bluetooth'], ['plane', 'Airplane mode'], ['light', 'Light theme']].forEach(([k, label]) => {
    const b = el('button', settings[k] ? 'on' : '', label);
    b.onclick = () => { settings[k] = !settings[k]; saveSettings(); b.classList.toggle('on', settings[k]); };
    t.append(b);
  });
  const r = el('div', 'row', '<span>Brightness</span>'); r.style.borderRadius = '14px';
  const sl = el('input'); sl.type = 'range'; sl.min = 30; sl.max = 100; sl.value = settings.brightness;
  sl.oninput = () => { settings.brightness = +sl.value; saveSettings(); };
  r.append(sl); s.append(r);
  const lk = el('button', 'chip', 'Lock phone'); lk.style.marginTop = '14px'; lk.onclick = relock; s.append(lk);
}
new MutationObserver(() => {}).observe(document.body, {});
$('#status').addEventListener('click', buildShade);
