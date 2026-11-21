'use strict';
/* ===== Practice pages: cheat sheet, official exercises, mock test, flashcards ===== */

/** open question with personal answer box + reveal model answer */
function openQHTML(q, a, key, link) {
  return `<div class="card open-q"><div class="q" style="font-weight:600;margin-bottom:8px">${q}</div>
    <textarea placeholder="Tu respuesta…"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-reveal>Ver respuesta</button>${link ? `<a class="small muted" href="${link}">Ir a la estación</a>` : ''}</div>
    <div class="model">${a}</div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-reveal]'); if (!b) return; const m = b.closest('.open-q').querySelector('.model'); m.classList.toggle('show'); b.textContent = m.classList.contains('show') ? 'Ocultar' : 'Ver respuesta'; });

const stLink = id => { const st = T6.stations.find(s => s.id === id); return st ? `#/s/${st.s}/${id}` : null; };
const stName = id => (T6.stations.find(s => s.id === id) || {}).title || id;

/* ---------- Chuleta ---------- */
T6.pages.chuleta = () => {
  const TT = { partition: 'Particionado', replDB: 'Redis vs MongoDB vs Cassandra', sync: 'Síncrona / asíncrona', ids: 'IDs distribuidos', isolation: 'Niveles de aislamiento', cap: 'CAP', pacelc: 'PACELC', quorum: 'Quórum (N=3)', cassCL: 'Cassandra ONE / QUORUM / ALL', readConcern: 'MongoDB Read Concern', concurrency: 'Concurrencia', embed: 'Embeber vs referenciar', cdcEtl: 'CDC vs ETL', acidNeed: '¿Cuándo ACID?', dbUse: 'Qué BD para qué' };
  return `<div class="chsheet">
    <div class="row noprint" style="justify-content:space-between"><h1>Chuleta</h1>
      <div class="row"><input type="text" class="chsearch" placeholder="Filtrar…"><button class="btn" onclick="window.print()">Imprimir</button></div></div>
    ${T6.sessions.map(se => `<div class="s${se.n}"><h2>Sesión ${se.n} · ${se.title}</h2>${T6.stations.filter(s => s.s === se.n).map(st => `<div class="chi"><h3><a href="#/s/${se.n}/${st.id}">${st.title}</a></h3>${chuletaHTML(st.chuleta).replace('<h4>Chuleta</h4>', '')}</div>`).join('')}</div>`).join('')}
    <div class="s1"><h2>Tablas clave</h2>${Object.entries(T6.tables).map(([k, h]) => `<div class="chi"><h3>${TT[k] || k}</h3>${h}</div>`).join('')}</div>
    <div class="s2"><h2>Chuleta vs diapositivas</h2>${T6.conflicts.map(([t, d]) => `<div class="chi warnbox"><b>${t}.</b> ${d}</div>`).join('')}</div></div>`;
};
T6.mounts.chuleta = root => {
  const inp = $('.chsearch', root);
  inp.addEventListener('input', () => { const q = inp.value.trim().toLowerCase();
    $$('.chi', root).forEach(c => {
      const rows = $$('li, tr', c); rows.forEach(r => r.classList.remove('hide')); c.classList.remove('hide');
      if (!q) return;
      if (($('h3', c) || {}).textContent?.toLowerCase().includes(q)) return;
      if (!rows.length) return c.classList.toggle('hide', !c.textContent.toLowerCase().includes(q));
      let any = false;
      rows.forEach(r => { if ($('th', r)) return; const hit = r.textContent.toLowerCase().includes(q); r.classList.toggle('hide', !hit); any = any || hit; });
      c.classList.toggle('hide', !any); }); });
};

/* ---------- Practicar ---------- */
T6.pages.practica = (tab = 'oficial') => `<h1>Practicar</h1>
  <div class="ptabs">${[['oficial', 'Ejercicios oficiales'], ['reflex', 'Preguntas para reflexionar'], ['simulacro', 'Simulacro'], ['flash', 'Flashcards']].map(([k, l]) => `<a class="btn ${tab === k ? 'on' : ''}" href="#/practica/${k}">${l}</a>`).join('')}</div>
  <div id="ptab"></div>`;
T6.mounts.practica = (root, tab = 'oficial') => {
  const box = $('#ptab', root);
  if (tab === 'oficial') {
    box.innerHTML = `<h2>Test</h2>${T6.official.test.map(q => quizHTML({ ...q, train: false }, q.st)).join('')}
      <h2 style="margin-top:24px">Preguntas abiertas</h2>${T6.official.open.map((q, i) => openQHTML(q.q, q.a, 'off' + (i + 11), stLink(q.st))).join('')}`;
  } else if (tab === 'reflex') {
    box.innerHTML = T6.sessions.map(se => `<h2 class="s${se.n}">Sesión ${se.n}</h2>` + T6.pr[se.n].reflect.map(([q, a], i) => openQHTML(q, a, `rf${se.n}-${i}`)).join('')).join('');
  } else if (tab === 'simulacro') mountSim(box);
  else if (tab === 'flash') mountFlash(box);
};

function questionPool() {
  const p = []; T6.stations.forEach(st => (st.quiz || []).forEach(q => p.push({ ...q, st: st.id })));
  T6.official.test.forEach(q => p.push({ ...q, q: q.q.replace(/^\d+\.\s*/, ''), train: false }));
  return p;
}
function mountSim(box) {
  box.innerHTML = `<div class="row"><span class="small">Preguntas</span>${segHTML('n', [['10', '10'], ['15', '15'], ['25', '25']], '15')}<span class="small">Tiempo</span>${segHTML('t', [['0', 'sin límite'], ['15', '15 min'], ['30', '30 min']], '15')}<button class="btn pri" data-go>Empezar</button></div><div class="simbody"></div>`;
  let n = 15, t = 15, timer = null; onSeg(box, 'n', v => n = +v); onSeg(box, 't', v => t = +v);
  $('[data-go]', box).addEventListener('click', () => {
    clearInterval(timer); const qs = shuffle(questionPool()).slice(0, n); const sb = $('.simbody', box);
    sb.innerHTML = `<div class="simhead"><span class="timer">${t ? t + ':00' : ''}</span><button class="btn pri" data-fin>Corregir</button></div>` +
      qs.map((q, i) => { const ord = shuffle(q.o.map((_, k) => k)); return `<div class="qz" data-i="${i}"><div class="q">${i + 1}. ${q.q}</div><div class="opts">${ord.map(k => `<label class="opt" style="display:flex;gap:8px;align-items:center"><input type="radio" name="sq${i}" value="${k}"> <span>${q.o[k]}</span></label>`).join('')}</div><div class="why">${q.why || ''}</div></div>`; }).join('');
    const end = () => { clearInterval(timer); let ok = 0; const bad = new Set();
      qs.forEach((q, i) => { const el = $(`[data-i="${i}"]`, sb); const sel = $('input:checked', el); const good = sel && +sel.value === q.a; ok += good ? 1 : 0;
        if (!good && q.st) bad.add(q.st);
        $$('label', el).forEach(l => { const v = +$('input', l).value; if (v === q.a) l.classList.add('right'); else if (sel && +sel.value === v) l.classList.add('wrong'); $('input', l).disabled = true; });
        const w = $('.why', el); w.innerHTML = (good ? '✓ ' : '✗ ') + w.innerHTML; w.classList.add('show', good ? 'r' : 'w'); });
      $('[data-fin]', sb).disabled = true;
      sb.insertAdjacentHTML('afterbegin', `<div class="card" style="margin-top:12px"><h2>${ok}/${n}</h2>${bad.size ? `<p class="small">Repasa: ${[...bad].map(s => `<a href="${stLink(s)}">${stName(s)}</a>`).join(' · ')}</p>` : ''}</div>`);
      window.scrollTo({ top: 0, behavior: 'smooth' }); };
    $('[data-fin]', sb).addEventListener('click', end);
    if (t) { let s = t * 60; timer = setInterval(() => { s--; const el = $('.timer', sb); if (!el) return clearInterval(timer); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s <= 0) { toast('Tiempo'); end(); } }, 1000); }
  });
}

function mountFlash(box) {
  const deck = T6.stations.flatMap(st => st.chuleta.map(([f, b]) => ({ f, b, st })));
  let filt = 'all', queue = [];
  box.innerHTML = `<div class="row" style="justify-content:center;margin-bottom:14px">${segHTML('fs', [['all', 'Todas'], ['1', 'S1'], ['2', 'S2'], ['3', 'S3']], 'all')}</div>
    <div class="flash"><div class="fcard"><div class="fface"><span class="fs"></span><div class="ft"></div></div><div class="fface back"><span class="fs"></span><div class="fb"></div></div></div></div>
    <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-g="again">Otra vez</button><button class="btn pri" data-g="ok">Siguiente</button></div>`;
  const fill = () => { queue = shuffle(deck.filter(c => filt === 'all' || c.st.s === +filt)); };
  const show = () => { if (!queue.length) fill(); const c = queue[0]; $('.fcard', box).classList.remove('flip');
    $$('.fs', box).forEach(s => s.textContent = c.st.title); $('.ft', box).innerHTML = c.f; $('.fb', box).innerHTML = c.b; };
  onSeg(box, 'fs', v => { filt = v; fill(); show(); });
  $('.fcard', box).addEventListener('click', () => $('.fcard', box).classList.toggle('flip'));
  box.addEventListener('click', e => { const g = e.target.closest('[data-g]'); if (!g) return; const c = queue.shift();
    if (g.dataset.g === 'again') queue.splice(Math.min(3, queue.length), 0, c); show(); });
  const key = e => { if (!document.body.contains(box)) return document.removeEventListener('keydown', key); if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); $('.fcard', box).classList.toggle('flip'); } if (e.key === 'ArrowRight') $('[data-g=ok]', box).click(); if (e.key === 'ArrowLeft') $('[data-g=again]', box).click(); };
  document.addEventListener('keydown', key);
  fill(); show();
}
