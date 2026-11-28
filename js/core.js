'use strict';
/* ===== Core helpers, storage, shared UI components ===== */
const T6 = { stations: [], pages: {}, mounts: [] };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uid = (() => { let n = 0; return p => (p || 'u') + (++n); })();

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
}

/* ---------- Components ---------- */

/** Multiple choice question. q = {q, o:[...], a, why, train?} */
function quizHTML(q, stId) {
  const order = shuffle(q.o.map((t, i) => i));
  return `<div class="qz" data-st="${stId || ''}">
    <div class="q">${q.q}</div>
    <div class="opts">${order.map(i => `<button class="opt" data-ok="${i === q.a ? 1 : 0}">${q.o[i]}</button>`).join('')}</div>
    <div class="why">${q.why || ''}</div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.qz button.opt'); if (!b || b.disabled) return;
  const box = b.closest('.qz'); const ok = b.dataset.ok === '1';
  $$('.opt', box).forEach(o => { o.disabled = true; if (o.dataset.ok === '1') o.classList.add('right'); });
  if (!ok) b.classList.add('wrong');
  const w = $('.why', box);
  w.innerHTML = (ok ? '✓ <b>Correcto.</b> ' : '✗ <b>No.</b> ') + w.innerHTML;
  w.classList.add('show', ok ? 'r' : 'w');
});

function chuletaHTML(items) {
  return `<div class="blk chu"><h4>Chuleta</h4><ul>${items.map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('')}</ul></div>`;
}

/** Matching exercise: pairs [[left, right]] ; options = distinct rights */
function matchHTML(pairs, title) {
  const id = uid('m'); const opts = [...new Set(pairs.map(p => p[1]))].sort();
  return `<div class="match" id="${id}" data-st="">${title ? `<div class="small muted">${title}</div>` : ''}
    ${shuffle(pairs).map(([l, r]) => `<div class="mrow" data-a="${esc(r)}"><span>${l}</span>
      <select><option value="">—</option>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select></div>`).join('')}
    <div class="row"><button class="btn sm" data-check="${id}">Comprobar</button><span class="small muted" data-res></span></div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-check]'); if (!b) return;
  const box = document.getElementById(b.dataset.check); let ok = 0, n = 0;
  $$('.mrow', box).forEach(r => { n++; const v = $('select', r).value; const good = v === r.dataset.a; ok += good; r.classList.remove('right', 'wrong'); r.classList.add(good ? 'right' : 'wrong'); $('.fix', r)?.remove(); if (!good) $('span', r).insertAdjacentHTML('beforeend', ` <b class="fix">→ ${esc(r.dataset.a)}</b>`); });
  $('[data-res]', box).textContent = `${ok}/${n}`;
});

/** Generic stepper. bar = element to fill with controls; n = number of steps; draw(i) */
function stepper(bar, n, draw) {
  let i = 0;
  bar.classList.add('stepbar');
  bar.innerHTML = `<button class="btn sm" data-a="prev">◀</button><span class="n"></span>
    <button class="btn sm pri" data-a="next">Siguiente ▶</button><button class="btn sm ghost" data-a="reset" title="Reiniciar">⟲</button>`;
  const upd = () => {
    $('.n', bar).textContent = `${i + 1} / ${n}`;
    $('[data-a=prev]', bar).disabled = i === 0; $('[data-a=next]', bar).disabled = i === n - 1;
  };
  const go = k => { i = clamp(k, 0, n - 1); draw(i); upd(); };
  bar.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'next') go(i + 1); else if (a === 'prev') go(i - 1); else if (a === 'reset') go(0);
  });
  go(0);
  return { go, stop() {} };
}

/** segmented control helper: returns html; handler via onSeg */
function segHTML(name, items, cur) {
  return `<div class="seg" data-seg="${name}">${items.map(([v, l]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function onSeg(root, name, fn) {
  const s = $(`[data-seg="${name}"]`, root); if (!s) return;
  s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); fn(b.dataset.v); });
}

/* hashing helpers (deterministic) */
function fnv1a(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15; return h >>> 0; }
/* Redis Cluster: CRC16-XMODEM (CCITT, poly 0x1021, init 0) */
function crc16(str) {
  const bytes = new TextEncoder().encode(str); let crc = 0;
  for (const b of bytes) { crc ^= b << 8; for (let k = 0; k < 8; k++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff; }
  return crc;
}
function keySlot(key) {
  const s = key.indexOf('{'); if (s > -1) { const e = key.indexOf('}', s + 1); if (e > s + 1) key = key.slice(s + 1, e); }
  return crc16(key) % 16384;
}

/* ---------- Station rendering ---------- */
function stationHTML(st, idx) {
  return `<section class="station s${st.s}" id="st-${st.id}">
    <div class="st-head"><span class="st-num">${st.s}.${idx + 1}</span><h2>${st.title}</h2></div>
    <div class="one">${st.one}</div>
    ${(T6.labRefs?.[st.id] || []).length ? `<div class="labrefs">🧪 En la práctica: ${T6.labRefs[st.id].map(([l, h, t]) => `<a href="${h}"><b>${l}</b> ${t}</a>`).join('')}</div>` : ''}
    ${st.body()}
    ${st.warn ? `<div class="warnbox"><b>Ojo:</b> ${st.warn}</div>` : ''}
    ${chuletaHTML(st.chuleta)}
    ${st.quiz && st.quiz.length ? `<div class="blk"><h4>Comprueba</h4>${st.quiz.map(q => quizHTML(q, st.id)).join('')}</div>` : ''}
    </section>`;
}
