const ic = d => `<svg viewBox="0 0 24 24">${d}</svg>`;

// Small expression parser (no eval, so it works under the app's security policy)
function evalExpr(src) {
  const t = src.match(/\d*\.?\d+|[-+*/()]/g) || []; let p = 0;
  const prim = () => { const x = t[p++]; if (x === '-') return -prim(); if (x === '+') return prim();
    if (x === '(') { const v = add(); p++; return v; } const n = parseFloat(x); if (isNaN(n)) throw 0; return n; };
  const mul = () => { let v = prim(); while (t[p] === '*' || t[p] === '/') { const o = t[p++], r = prim(); v = o === '*' ? v * r : v / r; } return v; };
  const add = () => { let v = mul(); while (t[p] === '+' || t[p] === '-') { const o = t[p++], r = mul(); v = o === '+' ? v + r : v - r; } return v; };
  const v = add(); if (p < t.length) throw 0; return v;
}

// ---------- Phone-style Calculator ----------
registerApp({ name: 'Calculator', color: '#d9822b', icon: ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>'),
  render(view) {
    view.innerHTML = '<div class="calc"><div class="out"><small></small><div>0</div></div><div class="keys"></div></div>';
    const small = $('small', view), big = $('.out div', view), keys = $('.keys', view);
    let expr = '', result = '0';
    const layout = ['C|fn', '±|fn', '%|fn', '÷|op', '7', '8', '9', '×|op', '4', '5', '6', '−|op', '1', '2', '3', '+|op', '0|zero', '.', '=|op'];
    const show = () => { big.textContent = expr || result; big.style.fontSize = (expr || result).length > 9 ? '40px' : '64px'; };
    const calc = () => {
      const js = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
      if (!/^[0-9+\-*/.() ]+$/.test(js)) return 'Error';
      try { const v = evalExpr(js); return Number.isFinite(v) ? String(+v.toFixed(10)) : 'Error'; } catch { return 'Error'; }
    };
    const press = k => {
      if (k === 'C') { expr = ''; result = '0'; small.textContent = ''; }
      else if (k === '=') { if (expr) { small.textContent = expr; result = calc(); expr = ''; } }
      else if (k === '±') { if (expr) expr = expr.startsWith('−') ? expr.slice(1) : '−' + expr; }
      else if (k === '%') { expr = String(+calc() / 100); }
      else { if (!expr && result !== '0' && /[0-9.]/.test(k) === false) expr = result; expr += k; }
      show();
    };
    layout.forEach(l => { const [k, cls] = l.split('|'); const b = el('button', cls || '', k); b.onclick = () => press(k); keys.append(b); });
    show();
  } });

// ---------- Browser (Electron <webview>, mobile user agent) ----------
registerApp({ name: 'Browser', dock: true, color: '#3b82c4', icon: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>'),
  render(view) {
    const QUICK = [['Search', 'https://duckduckgo.com', '#de5833', 'D'], ['Wikipedia', 'https://en.m.wikipedia.org', '#5c6b78', 'W'], ['GitHub', 'https://github.com', '#2d333b', 'G'], ['YouTube', 'https://m.youtube.com', '#d23b3b', 'Y'],
      ['BBC', 'https://www.bbc.com/news', '#b3262d', 'B'], ['Reddit', 'https://www.reddit.com', '#e0652b', 'R'], ['Maps', 'https://www.openstreetmap.org', '#4a9a5f', 'M'], ['Node.js', 'https://nodejs.org', '#5a9a46', 'N']];
    view.innerHTML = `<div class="bbar"><input class="url" placeholder="Search or enter address" spellcheck="false"><button class="chip go">Go</button></div>
      <div class="start"><h2>Browse</h2><div class="quick"></div></div>
      <webview class="wv" partition="persist:pebble" useragent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" style="display:none"></webview>
      <div class="bnav"><button class="bk">◀</button><button class="fw">▶</button><button class="rl">⟳</button><button class="hm">⌂</button></div>`;
    const url = $('.url', view), start = $('.start', view), wv = $('.wv', view), bk = $('.bk', view), fw = $('.fw', view), rl = $('.rl', view);
    let loading = false;
    $('.quick', view).innerHTML = QUICK.map(([n, u, c, l]) => `<button data-u="${u}"><i style="background:${c}">${l}</i>${n}</button>`).join('');
    const buttons = () => { let b = false, f = false; try { b = wv.canGoBack(); f = wv.canGoForward(); } catch {} bk.disabled = !b && wv.style.display === 'none'; fw.disabled = !f; };
    const go = text => {
      let v = text.trim(); if (!v) return;
      if (!/^[a-z]+:\/\//i.test(v)) v = (/^[^\s]+\.[^\s]{2,}$/.test(v) || /^localhost(:\d+)?/.test(v)) ? 'https://' + v : 'https://duckduckgo.com/?q=' + encodeURIComponent(v);
      start.style.display = 'none'; wv.style.display = 'flex'; wv.src = v; url.value = v; url.blur();
    };
    const home = () => { wv.style.display = 'none'; start.style.display = ''; url.value = ''; buttons(); };
    $('.quick', view).onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.u); };
    $('.go', view).onclick = () => go(url.value);
    url.addEventListener('keydown', e => { if (e.key === 'Enter') go(url.value); e.stopPropagation(); });
    url.addEventListener('focus', () => url.select());
    bk.onclick = () => { try { if (wv.canGoBack()) return wv.goBack(); } catch {} home(); };
    fw.onclick = () => { try { wv.goForward(); } catch {} };
    rl.onclick = () => { if (wv.style.display === 'none') return; loading ? wv.stop() : wv.reload(); };
    $('.hm', view).onclick = home;
    const sync = e => { if (e.url && e.url !== 'about:blank') url.value = e.url; buttons(); };
    wv.addEventListener('did-navigate', sync); wv.addEventListener('did-navigate-in-page', sync);
    wv.addEventListener('did-start-loading', () => { loading = true; rl.textContent = '✕'; });
    wv.addEventListener('did-stop-loading', () => { loading = false; rl.textContent = '⟳'; buttons(); });
    wv.addEventListener('did-fail-load', e => { if (e.isMainFrame && e.errorCode !== -3) toast("Couldn't load this page"); });
    buttons();
  } });

// ---------- Music player (built-in synth tracks + your own audio files) ----------
const Music = (() => {
  let ctx, master, analyser, audio, noise, bus = null, timer = null;
  let idx = -1, playing = false, acc = 0, t0 = 0, stepI = 0, vol = 0.8;
  const listeners = new Set(), emit = () => listeners.forEach(f => f());
  const P = [220, 261.63, 293.66, 329.63, 392];
  const note = n => P[((n % 5) + 5) % 5] * 2 ** Math.floor(n / 5);
  const tone = (o, f, t, d, type = 'sine', g = 0.12) => { const os = ctx.createOscillator(), e = ctx.createGain(); os.type = type; os.frequency.value = f;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + Math.min(0.03, d / 4)); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    os.connect(e).connect(o); os.start(t); os.stop(t + d + 0.05); };
  const kick = (o, t) => { const os = ctx.createOscillator(), e = ctx.createGain(); os.frequency.setValueAtTime(140, t); os.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    e.gain.setValueAtTime(0.6, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.2); os.connect(e).connect(o); os.start(t); os.stop(t + 0.25); };
  const hat = (o, t) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
    e.gain.setValueAtTime(0.12, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f).connect(e).connect(o); s.start(t); s.stop(t + 0.06); };

  const tracks = [
    { name: 'Lagoon Drift', artist: 'Pebble Synth', kind: 'synth', hue: 175, step: 0.43, play(i, t, o) {
      const arp = [0, 2, 4, 7, 5, 4, 2, 1], ch = [[110, 164.8, 220], [87.3, 130.8, 174.6], [130.8, 196, 261.6], [98, 146.8, 196]];
      tone(o, note(arp[i % 8] + 5), t, 1.2, 'sine', 0.12);
      if (i % 16 === 0) ch[(i / 16 | 0) % 4].forEach(f => tone(o, f, t, 7, 'triangle', 0.07)); } },
    { name: 'Pocket Groove', artist: 'Pebble Synth', kind: 'synth', hue: 285, step: 0.15, play(i, t, o) {
      const bass = [55, 0, 55, 0, 65.4, 0, 55, 0, 73.4, 0, 65.4, 0, 49, 0, 55, 0], s = i % 16;
      if (s % 4 === 0) kick(o, t); if (s % 2 === 1) hat(o, t);
      if (bass[s]) tone(o, bass[s], t, 0.28, 'sawtooth', 0.1);
      if (i % 8 === 6) tone(o, note(4 + (i / 8 | 0) % 3), t, 0.2, 'square', 0.04); } },
    { name: 'Night Bus', artist: 'Pebble Synth', kind: 'synth', hue: 225, step: 0.36, play(i, t, o) {
      if ((i * 7) % 5 < 2) { const f = note((i * 3) % 10 + 5); tone(o, f, t, 2.2, 'sine', 0.1); tone(o, f * 2.01, t, 1.2, 'sine', 0.03); }
      if (i % 32 === 0) tone(o, 55, t, 12, 'sine', 0.12); } }
  ];

  function init() {
    if (ctx) return;
    ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = vol;
    analyser = ctx.createAnalyser(); analyser.fftSize = 64; master.connect(analyser); analyser.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    audio = new Audio(); ctx.createMediaElementSource(audio).connect(master); audio.onended = () => api.next();
  }
  function startSynth(tr) {
    bus = ctx.createGain(); bus.connect(master); let next = ctx.currentTime + 0.05; t0 = next;
    timer = setInterval(() => { while (next < ctx.currentTime + 0.15) { tr.play(stepI++, next, bus); next += tr.step; } }, 25);
  }
  function stopSynth() { clearInterval(timer); if (bus) { const b = bus; b.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => b.disconnect(), 500); bus = null; } }
  function halt() { if (!ctx) return; const tr = tracks[idx]; if (tr && tr.kind === 'synth' && playing) acc += ctx.currentTime - t0; stopSynth(); audio.pause(); playing = false; }

  const api = {
    tracks: () => tracks, index: () => idx, current: () => tracks[idx], playing: () => playing,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    select(i, auto = true) { halt(); idx = i; acc = 0; stepI = 0; if (auto) api.play(); else emit(); },
    play() { init(); ctx.resume(); const tr = tracks[idx]; if (!tr) return;
      if (tr.kind === 'synth') startSynth(tr); else { if (audio.src !== tr.url) audio.src = tr.url; audio.play(); }
      playing = true; emit(); },
    pause() { halt(); emit(); },
    toggle() { if (idx < 0) api.select(0); else playing ? api.pause() : api.play(); },
    next() { api.select((idx + 1) % tracks.length); },
    prev() { if (api.elapsed() > 3) api.select(idx); else api.select((idx - 1 + tracks.length) % tracks.length); },
    elapsed() { const tr = tracks[idx]; if (!tr || !ctx) return 0; return tr.kind === 'synth' ? acc + (playing ? ctx.currentTime - t0 : 0) : audio.currentTime || 0; },
    duration() { const tr = tracks[idx]; return tr && tr.kind === 'file' && audio && isFinite(audio.duration) ? audio.duration : 0; },
    seek(f) { const d = api.duration(); if (d) audio.currentTime = f * d; },
    volume(v) { vol = v; if (master) master.gain.value = v; }, getVolume: () => vol,
    freq(arr) { if (!analyser) return false; analyser.getByteFrequencyData(arr); return true; },
    add(files) { [...files].forEach(f => tracks.push({ name: f.name.replace(/\.[^.]+$/, ''), artist: 'On this phone', kind: 'file', url: URL.createObjectURL(f), hue: Math.floor(Math.random() * 360) })); emit(); }
  };
  return api;
})();

registerApp({ name: 'Music', dock: true, color: '#c44a76', icon: ic('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  render(view) {
    header(view, 'Music'); const body = el('div', 'body'); view.append(body);
    const I = { play: '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
      prev: '<svg viewBox="0 0 24 24"><path d="M6 4h2v16H6zM20 4v16L9 12z"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M16 4h2v16h-2zM4 4v16l11-8z"/></svg>' };
    body.innerHTML = `<div class="cover"><svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg></div>
      <div class="mt"></div><div class="ma"></div><canvas class="vis" width="350" height="44"></canvas>
      <input class="seek" type="range" min="0" max="1000" value="0"><div class="tl mute"><span class="t0">0:00</span><span class="t1"></span></div>
      <div class="ctl"><button class="pv">${I.prev}</button><button class="big pp"></button><button class="nx">${I.next}</button></div>
      <div class="row" style="border-radius:16px;margin-bottom:14px"><span>Volume</span><input class="vol" type="range" min="0" max="100"></div>
      <button class="chip add">Add songs from this computer</button><div class="group pl" style="margin-top:16px"></div><input class="file" type="file" accept="audio/*" multiple hidden>`;
    const q = s => $(s, body), seek = q('.seek'), pp = q('.pp'), vis = q('.vis'), vc = vis.getContext('2d'), fmt = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
    const accent = getComputedStyle(document.body).getPropertyValue('--accent');
    q('.vol').value = Music.getVolume() * 100; q('.vol').oninput = e => Music.volume(e.target.value / 100);
    q('.pv').onclick = () => Music.prev(); q('.nx').onclick = () => Music.next(); pp.onclick = () => Music.toggle();
    seek.oninput = () => Music.seek(seek.value / 1000);
    q('.add').onclick = () => q('.file').click(); q('.file').onchange = e => { Music.add(e.target.files); toast('Added to your music'); };
    const paint = () => {
      const tr = Music.current();
      q('.mt').textContent = tr ? tr.name : 'Pick a song'; q('.ma').textContent = tr ? tr.artist : 'Tap a track below';
      q('.cover').style.background = tr ? `linear-gradient(145deg,hsl(${tr.hue} 55% 48%),hsl(${(tr.hue + 50) % 360} 50% 28%))` : '';
      pp.innerHTML = Music.playing() ? I.pause : I.play; seek.disabled = !tr || tr.kind === 'synth';
      const pl = q('.pl'); pl.innerHTML = '';
      Music.tracks().forEach((t, i) => { const b = el('button', 'track' + (i === Music.index() ? ' on' : ''), `<i style="background:hsl(${t.hue} 45% 45%)"></i><span><b></b><small></small></span>`);
        $('b', b).textContent = t.name; $('small', b).textContent = t.artist; b.onclick = () => Music.select(i); pl.append(b); });
    };
    const bars = new Uint8Array(32);
    const poll = () => {
      const e = Music.elapsed(), d = Music.duration();
      q('.t0').textContent = fmt(e); q('.t1').textContent = d ? fmt(d) : (Music.current() ? 'live' : '');
      if (d && document.activeElement !== seek) seek.value = e / d * 1000;
      vc.clearRect(0, 0, 350, 44); vc.fillStyle = accent;
      if (Music.playing() && Music.freq(bars)) bars.forEach((v, i) => { const h = Math.max(3, v / 255 * 44); vc.fillRect(i * 11 + 1, 44 - h, 8, h); });
      else for (let i = 0; i < 32; i++) vc.fillRect(i * 11 + 1, 41, 8, 3);
    };
    const off = Music.on(paint); paint(); const iv = setInterval(poll, 70);
    return () => { off(); clearInterval(iv); }; // music keeps playing after the app closes
  } });

// ---------- Notes (saved to localStorage) ----------
registerApp({ name: 'Notes', dock: true, color: '#e0b43c', icon: ic('<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>'),
  render(view) {
    let notes = store.get('notes', [{ id: 1, text: 'Welcome to Pebble OS\nTap + to write a note. Notes save automatically.' }]);
    const save = () => store.set('notes', notes);
    const list = () => {
      view.innerHTML = ''; header(view, 'Notes');
      const body = el('div', 'body'); view.append(body);
      if (!notes.length) body.append(el('p', 'mute', 'No notes yet. Tap + to write one.'));
      notes.forEach(n => {
        const [title, ...rest] = (n.text || 'New note').split('\n');
        const c = el('div', 'note'); c.innerHTML = `<b></b><span class="mute"></span>`;
        $('b', c).textContent = title || 'New note'; $('span', c).textContent = rest.join(' ').slice(0, 70) || 'No more text';
        c.onclick = () => edit(n); body.append(c);
      });
      const f = el('button', 'fab', '+'); f.onclick = () => { const n = { id: Date.now(), text: '' }; notes.unshift(n); save(); edit(n); }; view.append(f);
    };
    const edit = n => {
      view.innerHTML = '';
      const del = el('button', 'chip', 'Delete'); const back = el('button', 'chip', 'Done');
      const bar = header(view, '', null); bar.innerHTML = ''; bar.style.justifyContent = 'space-between'; bar.append(back, del);
      const body = el('div', 'body'); const ta = el('textarea'); ta.value = n.text; ta.placeholder = 'Start typing…';
      ta.oninput = () => { n.text = ta.value; save(); }; body.append(ta); view.append(body); ta.focus();
      back.onclick = () => { if (!n.text.trim()) notes = notes.filter(x => x !== n); save(); list(); };
      del.onclick = () => { notes = notes.filter(x => x !== n); save(); list(); toast('Note deleted'); };
    };
    list();
  } });

// ---------- Clock + Stopwatch ----------
registerApp({ name: 'Clock', color: '#4a7bd0', icon: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  render(view) {
    header(view, 'Clock');
    const body = el('div', 'body'); view.append(body);
    const tabs = el('div', '', ''); tabs.style.cssText = 'display:flex;gap:8px;margin-bottom:10px';
    const a = el('button', 'chip on', 'Clock'), b = el('button', 'chip', 'Stopwatch'); tabs.append(a, b); body.append(tabs);
    const pane = el('div'); body.append(pane);
    let timer, sw = { t: 0, run: false, last: 0 };
    const clock = () => {
      clearInterval(timer);
      pane.innerHTML = '<div class="analog"><i class="h"></i><i class="m"></i><i class="s"></i></div><p class="mute" style="text-align:center" id="tz"></p>';
      $('#tz', pane).textContent = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const u = () => { const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
        $('.s', pane).style.transform = `rotate(${s * 6}deg)`; $('.m', pane).style.transform = `rotate(${m * 6}deg)`; $('.h', pane).style.transform = `rotate(${h * 30}deg)`; };
      u(); timer = setInterval(u, 500);
    };
    const stop = () => {
      clearInterval(timer);
      pane.innerHTML = '<div class="sw-time">00:00.0</div><div class="btns"><button id="r">Reset</button><button class="go" id="g">Start</button></div>';
      const out = $('.sw-time', pane), g = $('#g', pane);
      const draw = () => { if (sw.run) sw.t += Date.now() - sw.last, sw.last = Date.now(); const s = sw.t / 1000; out.textContent = `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}.${Math.floor(s * 10) % 10}`; };
      g.textContent = sw.run ? 'Stop' : 'Start'; draw();
      g.onclick = () => { sw.run = !sw.run; sw.last = Date.now(); g.textContent = sw.run ? 'Stop' : 'Start'; };
      $('#r', pane).onclick = () => { sw = { t: 0, run: false, last: 0 }; g.textContent = 'Start'; draw(); };
      timer = setInterval(draw, 100);
    };
    a.onclick = () => { a.className = 'chip on'; b.className = 'chip'; clock(); };
    b.onclick = () => { b.className = 'chip on'; a.className = 'chip'; stop(); };
    clock(); return () => clearInterval(timer);
  } });

// ---------- Files (uses Node's fs through Electron IPC) ----------
registerApp({ name: 'Files', color: '#5b9a6a', icon: ic('<path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>'),
  async render(view) {
    header(view, 'Files'); const body = el('div', 'body'); view.append(body);
    const open = async rel => {
      const r = await window.node.list(rel);
      body.innerHTML = `<p class="mute" style="margin-bottom:10px">~/${r.path || ''}</p>`;
      const g = el('div', 'group'); body.append(g);
      if (r.path) { const up = el('button', 'row', '<span>⬆︎ Up one folder</span>'); up.style.width = '100%'; up.onclick = () => open(r.path.split(/[\\/]/).slice(0, -1).join('/')); g.append(up); }
      if (r.error) body.append(el('p', 'mute', 'Cannot open this folder: ' + r.error));
      else if (!r.items.length) body.append(el('p', 'mute', 'This folder is empty.'));
      r.items.slice(0, 200).forEach(i => { const row = el('button', 'row'); row.style.width = '100%'; row.innerHTML = '<span></span>'; $('span', row).textContent = (i.dir ? '📁 ' : '📄 ') + i.name; if (i.dir) row.onclick = () => open((r.path ? r.path + '/' : '') + i.name); g.append(row); });
    };
    open('');
  } });

// ---------- Snake ----------
registerApp({ name: 'Snake', color: '#8a5bc4', icon: ic('<path d="M5 19h8a4 4 0 000-8H9a4 4 0 010-8h9"/><path d="M18 3h.01"/>'),
  render(view) {
    header(view, 'Snake'); const body = el('div', 'body'); view.append(body);
    const N = 20, S = 17, cv = el('canvas'); cv.width = cv.height = N * S; body.append(cv);
    const info = el('p', 'mute', ''); info.style.textAlign = 'center'; body.append(info);
    const pad4 = el('div', 'dpad'); body.append(pad4);
    const ctx = cv.getContext('2d');
    let snake, dir, next, food, score, dead, loop;
    const reset = () => { snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]; dir = next = { x: 1, y: 0 }; score = 0; dead = false; place(); };
    const place = () => { do food = { x: Math.random() * N | 0, y: Math.random() * N | 0 }; while (snake.some(p => p.x === food.x && p.y === food.y)); };
    const css = n => getComputedStyle(document.body).getPropertyValue(n);
    const draw = () => {
      ctx.fillStyle = css('--panel'); ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = css('--danger'); ctx.beginPath(); ctx.arc(food.x * S + S / 2, food.y * S + S / 2, S / 2 - 2, 0, 7); ctx.fill();
      ctx.fillStyle = css('--accent'); snake.forEach((p, i) => { ctx.globalAlpha = i ? .8 : 1; ctx.fillRect(p.x * S + 1, p.y * S + 1, S - 2, S - 2); }); ctx.globalAlpha = 1;
      info.textContent = dead ? `Game over. Score ${score}. Press any arrow to restart.` : `Score ${score}. Use arrow keys or the buttons.`;
    };
    const step = () => {
      if (dead) return draw();
      dir = next; const h = { x: (snake[0].x + dir.x + N) % N, y: (snake[0].y + dir.y + N) % N };
      if (snake.some(p => p.x === h.x && p.y === h.y)) { dead = true; return draw(); }
      snake.unshift(h); if (h.x === food.x && h.y === food.y) { score++; place(); } else snake.pop(); draw();
    };
    const turn = (x, y) => { if (dead) reset(); if (x !== -dir.x || y !== -dir.y) next = { x, y }; };
    [['', 0, 0], ['▲', 0, -1], ['', 0, 0], ['◀', -1, 0], ['▼', 0, 1], ['▶', 1, 0]].forEach(([t, x, y]) => { const b = el('button', '', t); if (t) b.onclick = () => turn(x, y); else b.style.visibility = 'hidden'; pad4.append(b); });
    const key = e => { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (m) { e.preventDefault(); turn(...m); } };
    document.addEventListener('keydown', key); reset(); draw(); loop = setInterval(step, 110);
    return () => { clearInterval(loop); document.removeEventListener('keydown', key); };
  } });

// ---------- Settings (dock) ----------
registerApp({ name: 'Settings', dock: true, color: '#5c6b78', icon: ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'),
  async render(view) {
    header(view, 'Settings'); const body = el('div', 'body'); view.append(body);
    const toggle = (label, key) => { const r = el('button', 'row', `<span>${label}</span><div class="sw ${settings[key] ? 'on' : ''}"></div>`); r.style.width = '100%';
      r.onclick = () => { settings[key] = !settings[key]; saveSettings(); $('.sw', r).classList.toggle('on', settings[key]); }; return r; };
    const g1 = el('div', 'group'); ['wifi:Wi-Fi', 'bt:Bluetooth', 'plane:Airplane mode', 'light:Light theme'].forEach(s => { const [k, l] = s.split(':'); g1.append(toggle(l, k)); }); body.append(g1);
    const g2 = el('div', 'group'); const br = el('div', 'row', '<span>Brightness</span>');
    const sl = el('input'); sl.type = 'range'; sl.min = 30; sl.max = 100; sl.value = settings.brightness; sl.oninput = () => { settings.brightness = +sl.value; saveSettings(); }; br.append(sl); g2.append(br); body.append(g2);
    body.append(el('p', 'mute', 'Wallpaper')); const wr = el('div'); wr.style.cssText = 'display:flex;gap:8px;margin:8px 0 18px;flex-wrap:wrap';
    Object.keys(WALLS).forEach(w => { const c = el('button', 'chip' + (settings.wall === w ? ' on' : ''), w); c.onclick = () => { settings.wall = w; saveSettings(); [...wr.children].forEach(x => x.classList.toggle('on', x === c)); }; wr.append(c); }); body.append(wr);
    const info = await window.node.info(); const g3 = el('div', 'group');
    [['Pebble OS', '1.0'], ['Node.js', info.node], ['Electron', info.electron], ['Chromium', info.chrome], ['Host', info.platform], ['CPU cores', info.cpus], ['Memory', info.memGB + ' GB']]
      .forEach(([a, b]) => g3.append(el('div', 'row', `<span>${a}</span><span class="mute">${b}</span>`))); body.append(g3);
    const reset = el('button', 'chip', 'Erase notes and settings'); reset.style.color = 'var(--danger)'; reset.onclick = () => { localStorage.clear(); location.reload(); }; body.append(reset);
  } });

buildHome(); applySettings(); buildShade();
