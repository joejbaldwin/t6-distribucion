'use strict';
/* ===== FX toolkit: synthesised sound, packets, FLIP, drag-sort, reveal ===== */

/* ---------- Sound (Web Audio, no files) ---------- */
const Sound = (() => {
  let ctx = null, on = true, armed = false;
  const ac = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());
  addEventListener('pointerdown', () => { armed = true; if (ctx && ctx.state === 'suspended') ctx.resume(); }, { capture: true });
  function tone(f, d = .08, type = 'sine', vol = .05, when = 0, slide = 0) {
    const c = ac(), t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .03);
  }
  function noise(d = .25, vol = .12, when = 0, hp = 400) {
    const c = ac(), t = c.currentTime + when, len = Math.floor(c.sampleRate * d), b = c.createBuffer(1, len, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start(t);
  }
  const fx = {
    click: () => tone(540, .05, 'triangle', .035),
    tick: () => tone(1250, .025, 'square', .012),
    step: () => tone(620, .07, 'triangle', .04, 0, 760),
    send: () => { tone(320, .22, 'sine', .035, 0, 900); noise(.12, .025, 0, 2500); },
    pop: () => tone(420, .1, 'sine', .06, 0, 980),
    ok: () => { tone(660, .1, 'triangle', .05); tone(990, .18, 'triangle', .05, .08); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'triangle', .045, i * .07)),
    bad: () => { tone(240, .12, 'sawtooth', .03); tone(170, .2, 'sawtooth', .03, .09); },
    crash: () => { noise(.45, .16, 0, 120); tone(110, .3, 'sawtooth', .04, 0, 50); },
    lock: () => { tone(300, .05, 'square', .03); tone(200, .07, 'square', .03, .05); },
    cut: () => { noise(.08, .1, 0, 3000); tone(1800, .06, 'square', .02, 0, 600); },
    whoosh: () => noise(.3, .05, 0, 900)
  };
  return {
    play(n) { if (!on || !armed) return; try { fx[n] && fx[n](); } catch (e) { /* audio unavailable */ } },
    toggle() { on = !on; return on; }, get on() { return on; }
  };
})();
const sfx = n => Sound.play(n);

/* sound hooks for shared components */
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('.qz button.opt')) { const ok = t.closest('.opt').dataset.ok === '1'; sfx(ok ? 'ok' : 'bad'); }
  else if (t.closest('[data-a=next],[data-a=prev]')) sfx('step');
  else if (t.closest('.seg button')) sfx('click');
  else if (t.closest('[data-reveal]')) sfx('pop');
  else if (t.closest('[data-check]')) { setTimeout(() => { const box = document.getElementById(t.closest('[data-check]').dataset.check); sfx($$('.mrow.wrong', box).length ? 'bad' : 'win'); }); }
  else if (t.closest('.fcard')) sfx('whoosh');
}, true);

/* ---------- Animated packet between two HTML elements ---------- */
function travel(from, to, o = {}) {
  if (!from || !to) return Promise.resolve();
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const col = o.color || getComputedStyle(from).getPropertyValue('--acc').trim() || '#0f766e';
  const d = document.createElement('div'); d.className = 'packet'; d.style.background = col; if (o.label) { d.textContent = o.label; d.classList.add('lbl'); }
  if (o.soft) { d.classList.add('soft'); d.style.background = ''; d.style.setProperty('--pk', col); }
  document.body.appendChild(d);
  const x0 = a.left + a.width / 2 + scrollX, y0 = a.top + a.height / 2 + scrollY, x1 = b.left + b.width / 2 + scrollX, y1 = b.top + b.height / 2 + scrollY;
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - (o.arc ?? 28);
  const kf = [0, .25, .5, .75, 1].map(t => { const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1;
    return { transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${t === 0 ? .4 : 1})`, opacity: t === 0 ? 0 : 1 }; });
  const an = d.animate(kf, { duration: o.ms || 650, easing: 'cubic-bezier(.45,.05,.35,1)', delay: o.delay || 0, fill: 'both' });
  if (o.sound !== false) setTimeout(() => sfx(o.sound || 'send'), o.delay || 0);
  return an.finished.then(() => { d.remove(); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 260 }); });
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- FLIP: animate elements (data-k) from old to new layout ---------- */
function flip(container, mutate, sel = '[data-k]') {
  const first = new Map($$(sel, container).map(el => [el.dataset.k, el.getBoundingClientRect()]));
  mutate();
  $$(sel, container).forEach((el, i) => {
    const f = first.get(el.dataset.k); if (!f) return; const l = el.getBoundingClientRect();
    const dx = f.left - l.left, dy = f.top - l.top; if (!dx && !dy) return;
    el.animate([{ transform: `translate(${dx}px,${dy}px)`, zIndex: 3 }, { transform: 'none', zIndex: 3 }], { duration: 650, delay: i * 12, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' });
  });
}

/* ---------- Drag & drop sorter ---------- */
function dragSortHTML(items, buckets, title) {
  const id = uid('ds');
  return `<div class="dsort" id="${id}">${title ? `<div class="small muted" style="margin-bottom:8px">${title}</div>` : ''}
    <div class="ds-pool">${shuffle(items).map(([l, b]) => `<div class="ds-chip" data-b="${esc(b)}">${l}</div>`).join('')}</div>
    <div class="ds-buckets" style="--n:${buckets.length}">${buckets.map(b => `<div class="ds-zone" data-b="${esc(b)}"><div class="ds-h">${b}</div><div class="ds-in"></div></div>`).join('')}</div>
    <div class="row" style="margin-top:8px"><span class="ds-res small muted">Arrastra cada tarjeta a su caja</span><button class="btn sm ghost" data-dsreset>⟲</button></div></div>`;
}
(() => {
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const chip = e.target.closest('.ds-chip:not(.done)'); if (!chip || e.button > 0) return;
    e.preventDefault(); const r = chip.getBoundingClientRect();
    drag = { chip, box: chip.closest('.dsort'), ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, moved: false, x0: e.clientX, y0: e.clientY };
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return; const { chip } = drag;
    if (!drag.moved) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return; drag.moved = true; chip.classList.add('drag'); chip.style.width = drag.w + 'px'; sfx('tick'); }
    chip.style.left = (e.clientX - drag.ox) + 'px'; chip.style.top = (e.clientY - drag.oy) + 'px';
    const z = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ds-zone');
    $$('.ds-zone', drag.box).forEach(x => x.classList.toggle('over', x === z));
  });
  const end = e => {
    if (!drag) return; const { chip, box, moved } = drag; drag = null;
    $$('.ds-zone', box).forEach(x => x.classList.remove('over'));
    const sel = $('.ds-chip.sel', box);
    if (!moved) { // click-to-select fallback
      if (sel && sel !== chip) sel.classList.remove('sel'); chip.classList.toggle('sel'); return;
    }
    chip.classList.remove('drag'); chip.style.cssText = '';
    const z = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ds-zone');
    if (z && z.closest('.dsort') === box) drop(chip, z, box);
  };
  function drop(chip, z, box) {
    if (z.dataset.b === chip.dataset.b) {
      $('.ds-in', z).appendChild(chip); chip.classList.remove('sel'); chip.classList.add('done'); sfx('ok');
      if (!$('.ds-pool .ds-chip', box)) { $('.ds-res', box).textContent = '¡Todo bien colocado!'; sfx('win'); box.classList.add('won'); }
      else $('.ds-res', box).textContent = `${$$('.ds-chip.done', box).length} / ${$$('.ds-chip', box).length}`;
    } else { sfx('bad'); chip.classList.remove('sel'); chip.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 320 }); z.animate([{ background: 'var(--badl)' }, { background: 'transparent' }], { duration: 500 }); }
  }
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('click', e => {
    const z = e.target.closest('.ds-zone'); if (z) { const box = z.closest('.dsort'), sel = $('.ds-chip.sel', box); if (sel) drop(sel, z, box); }
    const r = e.target.closest('[data-dsreset]'); if (r) { const box = r.closest('.dsort'), pool = $('.ds-pool', box);
      shuffle($$('.ds-chip', box)).forEach(c => { c.classList.remove('done', 'sel'); pool.appendChild(c); }); box.classList.remove('won'); $('.ds-res', box).textContent = 'Arrastra cada tarjeta a su caja'; }
  });
})();

/* ---------- Scroll reveal ---------- */
const revealer = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); revealer.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
function reveal(root) { if (!revealer) return; $$('.blk, .sim, .one, .st-head, .grid3, .grid2, .case, .analog', root).forEach(el => { el.classList.add('rv'); revealer.observe(el); }); }

/* ---------- SVG helpers ---------- */
/** SMIL packet travelling from (x1,y1) to (x2,y2) inside an SVG string */
function svgPacket(x1, y1, x2, y2, col, delay = 0, dur = .6, r = 6) {
  return `<circle r="${r}" fill="${col}" cx="${x1}" cy="${y1}" opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${delay}s" dur=".05s" fill="freeze"/>
    <animate attributeName="cx" from="${x1}" to="${x2}" begin="${delay}s" dur="${dur}s" fill="freeze" calcMode="spline" keySplines=".45 .05 .35 1" keyTimes="0;1"/>
    <animate attributeName="cy" from="${y1}" to="${y2}" begin="${delay}s" dur="${dur}s" fill="freeze" calcMode="spline" keySplines=".45 .05 .35 1" keyTimes="0;1"/>
    <animate attributeName="opacity" from="1" to="0" begin="${delay + dur}s" dur=".2s" fill="freeze"/></circle>`;
}
/** looping packet: travels x1,y1 -> x2,y2 every `period` s, starting at `delay` */
function svgFlow(x1, y1, x2, y2, col, delay = 0, period = 2.4, travelT = .7, r = 5) {
  const fr = (travelT / period).toFixed(3);
  return `<circle r="${r}" fill="${col}" opacity="0"><animateMotion path="M${x1},${y1} L${x2},${y2}" dur="${period}s" begin="${delay}s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;${fr};1" calcMode="linear"/>
    <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;${fr};${Math.min(+fr + .02, 1).toFixed(3)};1" dur="${period}s" begin="${delay}s" repeatCount="indefinite"/></circle>`;
}
/** expanding ring pulse at (x,y) */
function svgPulse(x, y, col, r0 = 20, delay = 0) {
  return `<circle cx="${x}" cy="${y}" r="${r0}" fill="none" stroke="${col}" stroke-width="3" opacity="0"><animate attributeName="r" from="${r0}" to="${r0 + 18}" begin="${delay}s" dur=".7s" fill="freeze"/><animate attributeName="opacity" values="0;.9;0" begin="${delay}s" dur=".7s" fill="freeze"/></circle>`;
}
function svgPoint(svg, e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
