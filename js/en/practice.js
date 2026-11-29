'use strict';
/* ===== Practice pages: cheat sheet, official exercises, mock test, flashcards ===== */

/** open question with personal answer box + reveal model answer */
function openQHTML(q, a, key, link) {
  return `<div class="card open-q"><div class="q" style="font-weight:600;margin-bottom:8px">${q}</div>
    <textarea placeholder="Your answer…"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-reveal>Show answer</button>${link ? `<a class="small muted" href="${link}">Go to the station</a>` : ''}</div>
    <div class="model">${a}</div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-reveal]'); if (!b) return; const m = b.closest('.open-q').querySelector('.model'); m.classList.toggle('show'); b.textContent = m.classList.contains('show') ? 'Hide' : 'Show answer'; });

const stLink = id => { const st = T6.stations.find(s => s.id === id); return st ? `#/s/${st.s}/${id}` : null; };
const stName = id => (T6.stations.find(s => s.id === id) || {}).title || id;

/* ---------- Chuleta ---------- */
T6.pages.chuleta = () => {
  const TT = { partition: 'Partitioning', replDB: 'Redis vs MongoDB vs Cassandra', sync: 'Synchronous / asynchronous', ids: 'Distributed IDs', isolation: 'Isolation levels', cap: 'CAP', pacelc: 'PACELC', quorum: 'Quorum (N=3)', cassCL: 'Cassandra ONE / QUORUM / ALL', readConcern: 'MongoDB Read Concern', concurrency: 'Concurrency', embed: 'Embedding vs referencing', cdcEtl: 'CDC vs ETL', acidNeed: 'When ACID?', dbUse: 'Which DB for what' };
  return `<div class="chsheet">
    <div class="row noprint" style="justify-content:space-between"><h1>Cheat sheet</h1>
      <div class="row"><input type="text" class="chsearch" placeholder="Filter…"><button class="btn" onclick="window.print()">Print</button></div></div>
    ${T6.sessions.map(se => `<div class="s${se.n}"><h2>Session ${se.n} · ${se.title}</h2>${T6.stations.filter(s => s.s === se.n).map(st => `<div class="chi"><h3><a href="#/s/${se.n}/${st.id}">${st.title}</a></h3>${chuletaHTML(st.chuleta).replace('<h4>Cheat sheet</h4>', '')}</div>`).join('')}</div>`).join('')}
    <div class="s1"><h2>Key tables</h2>${Object.entries(T6.tables).map(([k, h]) => `<div class="chi"><h3>${TT[k] || k}</h3>${h}</div>`).join('')}</div>
    <div class="s2"><h2>Cheat sheet vs slides</h2>${T6.conflicts.map(([t, d]) => `<div class="chi warnbox"><b>${t}.</b> ${d}</div>`).join('')}</div></div>`;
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
T6.pages.practica = (tab = 'oficial') => `<h1>Practise</h1>
  <div class="ptabs">${[['oficial', 'Official exercises'], ['simulacro', 'EC3 mock exam'], ['reflex', 'Reflection questions'], ['flash', 'Flashcards']].map(([k, l]) => `<a class="btn ${tab === k ? 'on' : ''}" href="#/practica/${k}">${l}</a>`).join('')}</div>
  <div id="ptab"></div>`;
T6.mounts.practica = (root, tab = 'oficial') => {
  const box = $('#ptab', root);
  if (tab === 'oficial') {
    box.innerHTML = `<h2>Test</h2>${T6.official.test.map(q => quizHTML({ ...q, train: false }, q.st)).join('')}
      <h2 style="margin-top:24px">Open questions</h2>${T6.official.open.map((q, i) => openQHTML(q.q, q.a, 'off' + (i + 11), stLink(q.st))).join('')}`;
  } else if (tab === 'reflex') {
    box.innerHTML = T6.sessions.map(se => `<h2 class="s${se.n}">Session ${se.n}</h2>` + T6.pr[se.n].reflect.map(([q, a], i) => openQHTML(q, a, `rf${se.n}-${i}`)).join('')).join('');
  } else if (tab === 'simulacro') mountSim(box);
  else if (tab === 'flash') mountFlash(box);
};

function questionPool() {
  const p = []; T6.stations.forEach(st => (st.quiz || []).forEach(q => p.push({ ...q, st: st.id })));
  T6.official.test.forEach(q => p.push({ ...q, q: q.q.replace(/^\d+\.\s*/, ''), train: false }));
  return p;
}
function mountFlash(box) {
  const deck = T6.stations.flatMap(st => st.chuleta.map(([f, b]) => ({ f, b, st })));
  let filt = 'all', queue = [];
  box.innerHTML = `<div class="row" style="justify-content:center;margin-bottom:14px">${segHTML('fs', [['all', 'All'], ['1', 'S1'], ['2', 'S2'], ['3', 'S3']], 'all')}</div>
    <div class="flash"><div class="fcard"><div class="fface"><span class="fs"></span><div class="ft"></div></div><div class="fface back"><span class="fs"></span><div class="fb"></div></div></div></div>
    <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-g="again">Again</button><button class="btn pri" data-g="ok">Next</button></div>`;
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
