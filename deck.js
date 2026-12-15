/* ErgoDirect social media plan: navigation, entrances, counters, the live carousel, the typed caption and the ruler canvases. */
(() => {
const html = document.documentElement;
const stage = document.getElementById('stage');
const slides = [...stage.querySelectorAll(':scope > section')];
const N = slides.length;
const ui = document.getElementById('ui'), count = document.getElementById('count'), bar = document.getElementById('bar'), hint = document.querySelector('.hint');
const prevB = ui.querySelector('[data-action="previous"]'), nextB = ui.querySelector('[data-action="next"]'), fullB = ui.querySelector('[data-action="fullscreen"]');
// ?still freezes everything at its last frame for captures. ?clean hides the controls.
let query = '';
try { query = location.search || ''; } catch (e) {}
const still = /[?&]still\b/.test(query);
if (still) html.classList.add('still');
if (/[?&]clean\b/.test(query)) html.classList.add('clean');
const pad = n => String(n).padStart(2, '0');
const NS = 'http://www.w3.org/2000/svg', XL = 'http://www.w3.org/1999/xlink';

/* ---------- one-time markup helpers ---------- */
// Headline lines: split on <br> so each line rises out of its own mask.
document.querySelectorAll('.title, .cover-title, .div-title').forEach(h => {
  const parts = h.innerHTML.split(/<br\s*\/?>/i);
  h.innerHTML = parts.map((p, i) => `<span class="ln"><i style="--d:${(i * 0.13).toFixed(2)}s">${p.trim()}</i></span>`).join('');
});
// Staggered groups: children enter one after another. --i is each child's place, used by the looping highlights.
document.querySelectorAll('[data-stagger]').forEach(g => {
  const step = parseFloat(g.dataset.stagger) || 0.1, base = parseFloat(g.dataset.base) || 0;
  [...g.children].forEach((c, i) => {
    if (!c.hasAttribute('data-a')) c.setAttribute('data-a', g.dataset.kind || 'rise');
    c.style.setProperty('--d', (base + i * step).toFixed(2) + 's');
    c.style.setProperty('--i', i);
  });
});
document.querySelectorAll('[data-idx]').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
// Wordmark and running folio on content slides.
slides.forEach((s, i) => {
  const f = s.dataset.folio;
  if (f === undefined) return;
  const b = document.createElement('div');
  b.className = 'brand'; b.setAttribute('aria-label', 'ErgoDirect');
  b.innerHTML = `<img src="assets/ergodirect-logo${s.classList.contains('dark') ? '-white' : ''}.png" alt="ErgoDirect" width="347" height="80">`;
  s.appendChild(b);
  const fo = document.createElement('div');
  fo.className = 'folio';
  fo.innerHTML = `<span>ErgoDirect · Social media plan</span><span>${f}<b>${pad(i + 1)}</b></span>`;
  s.appendChild(fo);
});
// Contents numbers on part dividers follow the real slide order.
document.querySelectorAll('[data-goto]').forEach(el => {
  const i = slides.findIndex(s => s.id === el.dataset.goto);
  if (i >= 0) el.querySelector('.num').textContent = pad(i + 1);
});
// Signals that keep travelling along a line: <path data-flow="seconds" data-n="2" data-begin="1.8">.
document.querySelectorAll('path[data-flow]').forEach((p, pi) => {
  if (!p.id) p.id = 'flow' + pi;
  const dur = parseFloat(p.dataset.flow) || 2.4, n = +p.dataset.n || 2, begin = parseFloat(p.dataset.begin || 1.6);
  const cls = p.dataset.cls || 'pulse', r = +p.dataset.r || 6;
  const g = document.createElementNS(NS, 'g');
  for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) {
    const c = document.createElementNS(NS, 'circle'), o = (1 - j * 0.24).toFixed(2), b = (begin + k * dur / n + j * 0.06).toFixed(2) + 's';
    c.setAttribute('class', cls + (j ? ' tail' : '')); c.setAttribute('r', (r * (1 - j * 0.2)).toFixed(1)); c.setAttribute('opacity', '0');
    const m = document.createElementNS(NS, 'animateMotion');
    m.setAttribute('dur', dur + 's'); m.setAttribute('begin', b); m.setAttribute('repeatCount', 'indefinite');
    const mp = document.createElementNS(NS, 'mpath');
    mp.setAttribute('href', '#' + p.id); mp.setAttributeNS(XL, 'xlink:href', '#' + p.id);
    m.appendChild(mp);
    const a = document.createElementNS(NS, 'animate');
    a.setAttribute('attributeName', 'opacity'); a.setAttribute('values', `0;${o};${o};0`); a.setAttribute('keyTimes', '0;.08;.88;1');
    a.setAttribute('dur', dur + 's'); a.setAttribute('begin', b); a.setAttribute('repeatCount', 'indefinite');
    c.append(m, a); g.appendChild(c);
  }
  p.parentNode.appendChild(g);
});

/* ---------- counters, the typed caption, the carousels ---------- */
const timers = new Set();
const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
function fmt(v, dec) { return dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); }
function runCounters(sec) {
  sec.querySelectorAll('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, delay = +(el.dataset.delay || 600), dur = 1500;
    if (still) { el.textContent = fmt(to, dec); return; }
    el.textContent = fmt(0, dec);
    later(() => {
      const t0 = performance.now();
      const tick = now => {
        if (!sec.classList.contains('on')) return;
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(to * e, dec);
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
  });
}
// A caption types itself, rests, then types again.
function runTyped(sec) {
  sec.querySelectorAll('[data-type]').forEach(box => {
    const out = box.querySelector('.typed'), text = box.dataset.type;
    if (still) { out.textContent = text; return; }
    const live = () => sec.classList.contains('on');
    const cycle = () => {
      if (!live()) return;
      out.textContent = '';
      let i = 0;
      const type = () => {
        if (!live()) return;
        out.textContent = text.slice(0, ++i);
        if (i < text.length) { later(type, 20 + (text[i - 1] === ' ' ? 22 : 0)); return; }
        later(cycle, 10000);
      };
      later(type, 500);
    };
    out.textContent = '';
    later(cycle, +(box.dataset.delay || 1400));
  });
}
// A carousel swipes on its own. Anything marked data-follow="<its id>" keeps step with it:
// dots, a filmstrip, a counter (data-mode="count"), or steps that light for a set of cards (data-cards="2,3,4").
function runCarousels(sec) {
  sec.querySelectorAll('[data-carousel]').forEach(box => {
    const reel = box.querySelector('.reel'), n = reel.children.length, every = +box.dataset.carousel || 2400;
    const followers = box.id ? [...sec.querySelectorAll(`[data-follow="${box.id}"]`)] : [];
    let i = +(still ? box.dataset.still || 0 : 0);
    const show = () => {
      reel.style.transform = `translateX(${-i * 100}%)`;
      followers.forEach(f => {
        if (f.dataset.mode === 'count') { f.textContent = `${pad(i + 1)} / ${pad(n)}`; return; }
        [...f.children].forEach((c, k) => {
          const set = c.dataset.cards;
          c.classList.toggle('cur', set ? set.split(',').includes(String(i + 1)) : k === i);
        });
      });
    };
    show();
    if (still) return;
    const tick = () => { if (!sec.classList.contains('on')) return; i = (i + 1) % n; show(); later(tick, every); };
    later(tick, every + (+box.dataset.delay || 1200));
  });
}

/* ---------- ruler canvas: measuring lines around a focus frame, each with a marker that keeps reading a height ---------- */
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const fx = new Map();
function rulers(cv) {
  const W = 1920, H = 1080;
  let ctx = null, base = null, items = null, rect = null, raf = 0, t0 = 0, freeT = 0;
  // Built when its slide arrives and released after it leaves, so only one big canvas is alive at a time.
  const build = () => {
    cv.width = W; cv.height = H; ctx = cv.getContext('2d');
    const R = rng(+cv.dataset.seed || 7);
    rect = (cv.dataset.rect || '1170,150,600,760').split(',').map(Number);
    const [rx, ry, rw, rh] = rect, n = +cv.dataset.n || 18, minX = +cv.dataset.minx || 1040, maxY = +cv.dataset.maxy || H - 36;
    const snap = v => Math.round(v / 12) * 12;
    items = [];
    let guard = 0;
    while (items.length < n && guard++ < 500) {
      const vert = R() < 0.55, sp = 0.03 + R() * 0.05, ph = R() * 2, lo = 22 + Math.floor(R() * 4), hi = 42 + Math.floor(R() * 8), bright = R() < 0.34;
      if (vert) {
        const x = snap(minX + R() * (W - minX + 30));
        if (x > rx - 30 && x < rx + rw + 30) continue;
        items.push({ vert, x, a: snap(R() * H * 0.36 - 30), b: snap(Math.min(maxY, H * 0.58 + R() * H * 0.46)), sp, ph, lo, hi, bright });
      } else {
        const y = snap(36 + R() * (maxY - 36));
        if (y > ry - 30 && y < ry + rh + 30) continue;
        const a = snap(minX + R() * 380);
        items.push({ vert, y, a, b: snap(Math.max(a + 420, W - 420 + R() * 460)), sp, ph, lo, hi, bright });
      }
    }
    base = document.createElement('canvas'); base.width = W; base.height = H;
    const b = base.getContext('2d');
    b.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = 48; x < W; x += 48) for (let y = 48; y < H; y += 48) b.fillRect(x - 1, y - 1, 2, 2);
    items.forEach(t => {
      b.strokeStyle = t.bright ? 'rgba(124,196,232,.34)' : 'rgba(124,196,232,.17)'; b.lineWidth = t.bright ? 1.6 : 1.2;
      b.beginPath();
      if (t.vert) { b.moveTo(t.x, t.a); b.lineTo(t.x, t.b); for (let y = t.a; y <= t.b; y += 12) { const L = (y - t.a) % 60 === 0 ? 13 : 6; b.moveTo(t.x, y); b.lineTo(t.x + L, y); } }
      else { b.moveTo(t.a, t.y); b.lineTo(t.b, t.y); for (let x = t.a; x <= t.b; x += 12) { const L = (x - t.a) % 60 === 0 ? 13 : 6; b.moveTo(x, t.y); b.lineTo(x, t.y - L); } }
      b.stroke();
    });
  };
  const frame = now => {
    if (!ctx) return;
    if (!t0) t0 = now;
    const time = still ? 3 : (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H); ctx.drawImage(base, 0, 0);
    const [rx, ry, rw, rh] = rect;
    const k = 0.5 + 0.5 * Math.sin(time * 1.4), g = 18 + 7 * k, L = 44;
    ctx.strokeStyle = `rgba(255,94,31,${(0.5 + 0.4 * k).toFixed(3)})`; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[rx - g, ry - g, 1, 1], [rx + rw + g, ry - g, -1, 1], [rx - g, ry + rh + g, 1, -1], [rx + rw + g, ry + rh + g, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(x + sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * L); ctx.stroke();
    });
    ctx.font = '500 15px "IBM Plex Mono", monospace';
    items.forEach(t => {
      let u = (time * t.sp + t.ph) % 2; if (u > 1) u = 2 - u;
      const e = u * u * (3 - 2 * u), p = t.a + (t.b - t.a) * e, val = t.hi - (t.hi - t.lo) * e, a = t.bright ? 0.95 : 0.5;
      ctx.strokeStyle = ctx.fillStyle = `rgba(255,94,31,${a})`; ctx.lineWidth = 2;
      ctx.beginPath();
      if (t.vert) {
        ctx.moveTo(t.x - 4, p); ctx.lineTo(t.x + 24, p); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(t.x - 4, p); ctx.lineTo(t.x - 13, p - 6); ctx.lineTo(t.x - 13, p + 6); ctx.closePath(); ctx.fill();
        if (t.bright) { ctx.fillStyle = 'rgba(255,183,150,.92)'; ctx.fillText(val.toFixed(1) + '″', t.x + 30, p + 5); }
      } else {
        ctx.moveTo(p, t.y + 4); ctx.lineTo(p, t.y - 24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p, t.y + 4); ctx.lineTo(p - 6, t.y + 13); ctx.lineTo(p + 6, t.y + 13); ctx.closePath(); ctx.fill();
        if (t.bright) { ctx.fillStyle = 'rgba(255,183,150,.92)'; ctx.fillText(val.toFixed(1) + '″', p + 10, t.y - 30); }
      }
    });
    if (!still) raf = requestAnimationFrame(frame);
  };
  return {
    start() { clearTimeout(freeT); if (!ctx) build(); cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); freeT = setTimeout(() => { ctx = null; base = null; cv.width = cv.height = 0; }, 1300); },
  };
}
document.querySelectorAll('canvas.fx').forEach(cv => fx.set(cv, rulers(cv)));

/* ---------- edge rulers: 15 px to the inch, so the slide stands six feet tall. A marker settles at desk heights. ---------- */
let edgeDark = false, edgeOff = false, edgeT0 = 0;
const edgeR = rng(41);
const edges = [...document.querySelectorAll('canvas.edge')].map((cv, i) => {
  cv.width = 96; cv.height = 1080;
  return { ctx: cv.getContext('2d'), right: i === 1, from: 28, to: i ? 23 : 28, at: 0, dur: 2.6, hold: 2.2 + i };
});
function edgeFrame(now) {
  if (!edgeT0) edgeT0 = now;
  const time = (now - edgeT0) / 1000;
  const tick = edgeDark ? 'rgba(124,196,232,.42)' : 'rgba(1,77,115,.38)', lab = edgeDark ? 'rgba(143,169,185,.9)' : 'rgba(63,78,89,.75)';
  edges.forEach(s => {
    const x = s.ctx;
    x.clearRect(0, 0, 96, 1080);
    if (edgeOff) return;
    const o = s.right ? 96 - 12 : 12, d = s.right ? -1 : 1;
    x.strokeStyle = tick; x.lineWidth = 1.4; x.lineCap = 'round';
    x.beginPath();
    for (let inch = 1; inch < 72; inch++) {
      const y = 1080 - inch * 15, L = inch % 12 === 0 ? 24 : inch % 6 === 0 ? 15 : 8;
      x.moveTo(o, y); x.lineTo(o + d * L, y);
    }
    x.stroke();
    x.font = '500 12px "IBM Plex Mono", monospace'; x.fillStyle = lab; x.textAlign = s.right ? 'right' : 'left';
    // the marker eases to a new desk height, holds, then moves again
    let u = (time - s.at) / s.dur;
    if (u >= 1 + s.hold / s.dur) { s.from = s.to; s.to = 22 + Math.round(edgeR() * 26); s.at = time; u = 0; }
    u = Math.max(0, Math.min(1, u));
    const e = still ? 1 : u * u * (3 - 2 * u), val = s.from + (s.to - s.from) * e, y = 1080 - val * 15;
    x.fillStyle = lab;
    for (let inch = 12; inch < 72; inch += 12) { const ty = 1080 - inch * 15 + 4; if (Math.abs(ty - (y - 9)) < 17) continue; x.fillText(inch + '″', o + d * 30, ty); }
    x.strokeStyle = x.fillStyle = '#FF5E1F'; x.lineWidth = 2.2;
    x.beginPath(); x.moveTo(o + d * 4, y); x.lineTo(o + d * 40, y); x.stroke();
    x.beginPath(); x.moveTo(o + d * 4, y); x.lineTo(o - d * 5, y - 6); x.lineTo(o - d * 5, y + 6); x.closePath(); x.fill();
    x.font = '500 13px "IBM Plex Mono", monospace';
    x.fillText(val.toFixed(1) + '″', o + d * 30, y - 9);
  });
  if (!still) requestAnimationFrame(edgeFrame);
}

/* ---------- navigation ---------- */
let cur = -1;
function fit() { const p = stage.parentElement; stage.style.setProperty('--s', Math.min(p.clientWidth / 1920, p.clientHeight / 1080)); }
function media(sec, on) {
  sec.querySelectorAll('svg').forEach(s => { try { if (on && !still) { s.setCurrentTime(0); s.unpauseAnimations(); } else s.pauseAnimations(); } catch (e) {} });
  sec.querySelectorAll('canvas.fx').forEach(cv => { const f = fx.get(cv); if (f) on ? f.start() : f.stop(); });
  sec.querySelectorAll('video').forEach(v => {
    try {
      if (on && !still) { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
    } catch (e) {}
  });
  if (on) { runCounters(sec); runTyped(sec); runCarousels(sec); }
}
function go(i, fromHash) {
  i = Math.max(0, Math.min(N - 1, i)); if (i === cur) return;
  timers.forEach(clearTimeout); timers.clear();
  const prev = slides[cur], next = slides[i], back = i < cur;
  if (prev) {
    prev.classList.remove('enter'); prev.classList.add('leave'); media(prev, false);
    setTimeout(() => { if (slides[cur] !== prev) prev.classList.remove('on', 'leave'); }, 950);
  }
  next.classList.remove('enter', 'leave', 'on'); void next.offsetWidth;   // restart the slide's own entrances and loops
  next.dataset.dir = back ? 'b' : 'f';
  next.classList.add('on'); if (prev) next.classList.add('enter');
  media(next, true);
  cur = i;
  edgeDark = next.classList.contains('dark'); edgeOff = !!next.querySelector('canvas.fx');
  if (still) edgeFrame(performance.now());
  count.textContent = pad(i + 1) + ' / ' + pad(N);
  prevB.disabled = i === 0; nextB.disabled = i === N - 1;
  bar.style.width = ((i + 1) / N * 100) + '%';
  if (i > 0 && hint) hint.classList.add('gone');
  if (!fromHash) { try { history.replaceState(null, '', '#' + (i + 1)); } catch (e) {} }
}
// Play the current slide again from its first frame.
function replay() {
  const s = slides[cur]; if (!s) return;
  timers.forEach(clearTimeout); timers.clear();
  s.classList.remove('on', 'enter', 'leave'); void s.offsetWidth;
  s.classList.add('on'); media(s, true);
}
const fromHash = () => { let h = ''; try { h = location.hash; } catch (e) {} const m = h.match(/(\d+)/); return m ? +m[1] - 1 : 0; };
addEventListener('resize', fit); fit();
addEventListener('hashchange', () => go(fromHash(), true));
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if ((k === 'Enter' || k === ' ') && e.target.closest && e.target.closest('#ui, a')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); go(cur + 1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); go(cur - 1); }
  else if (k === 'Home') go(0); else if (k === 'End') go(N - 1);
  else if (k === 'r' || k === 'R') replay();
  else if (k === 'f' || k === 'F') full();
});
function full() {
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
prevB.onclick = e => { e.stopPropagation(); go(cur - 1); };
nextB.onclick = e => { e.stopPropagation(); go(cur + 1); };
fullB.onclick = e => { e.stopPropagation(); full(); };
addEventListener('click', e => { if (e.target.closest('#ui, a')) return; go(e.clientX < innerWidth / 3 ? cur - 1 : cur + 1); });
let tx = null, ty = null;
addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => {
  if (tx === null) return;
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? cur + 1 : cur - 1); e.preventDefault(); }
  tx = null;
});
// Scrolling moves one slide per gesture: a trackpad's long glide counts once.
let wheelLast = 0, wheelArmed = true, wheelSum = 0;
addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey) return;
  const now = performance.now(), d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (now - wheelLast > 160) { wheelArmed = true; wheelSum = 0; }
  wheelLast = now;
  if (!wheelArmed) return;
  wheelSum += d;
  if (Math.abs(wheelSum) > 40) { wheelArmed = false; go(cur + (wheelSum > 0 ? 1 : -1)); }
}, { passive: true });
// Controls dim while the pointer rests, and come back on any movement.
let idle = 0;
const wake = () => { ui.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => ui.classList.add('idle'), 3200); };
['mousemove', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, wake, { passive: true }));
wake();
slides.forEach(s => media(s, false));
go(fromHash(), true);
if (!still) requestAnimationFrame(edgeFrame);
// A page opened in a background tab plays its opening while nobody is looking. When the viewer comes back
// after being away, the current slide plays again from its first frame.
let hiddenAt = document.hidden ? -1e9 : 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = performance.now(); return; }
  if (hiddenAt && performance.now() - hiddenAt > 1500) replay();
  hiddenAt = 0;
});
if (document.activeElement === document.body) stage.focus({ preventScroll: true });
})();
