'use strict';
/* ===== Router, home, session pages ===== */

T6.pages.home = () => `<div class="home">
  <h1>Tema 6 · Distribución y Arquitecturas Avanzadas</h1>
  <div class="scards">${T6.sessions.map(se => `<section class="scard s${se.n}">
      <a class="scard-h" href="#/s/${se.n}"><span class="scard-n">${se.n}</span><span>${se.title}</span><i>→</i></a>
      <div class="scard-grid">${T6.map.filter(m => m.s === se.n).map(m => `<a class="cnode" href="#/s/${se.n}/${m.st}">${m.name}</a>`).join('')}</div></section>`).join('')}</div>
  <div class="quick">
    <a class="btn" href="#/chuleta">Chuleta</a>
    <a class="btn" href="#/practica/oficial">Ejercicios oficiales</a>
    <a class="btn" href="#/practica/reflex">Preguntas para reflexionar</a>
    <a class="btn" href="#/practica/simulacro">Simulacro</a>
    <a class="btn" href="#/practica/flash">Flashcards</a>
  </div></div>`;

T6.pages.session = n => {
  const se = T6.sessions[n - 1]; const sts = T6.stations.filter(s => s.s === n); const pr = T6.pr[n];
  return `<div class="s${n}">
  <button class="toc-btn" title="Índice">☰</button>
  <aside class="drawer">
    <div class="drawer-ss">${T6.sessions.map(x => `<a class="s${x.n} ${x.n === n ? 'on' : ''}" href="#/s/${x.n}">S${x.n}</a>`).join('')}</div>
    <div class="tt">${se.title}</div>
    ${sts.map((s, i) => `<a href="#/s/${n}/${s.id}"><span>${n}.${i + 1}</span>${s.title}</a>`).join('')}
    <a href="#/s/${n}/pr"><span>PR${n}</span>Práctica · ${se.pr.split(' · ')[1]}</a>
    ${(pr.steps || []).map(([id, t], i) => `<a class="sub" href="#/s/${n}/pr-${id}"><span>${i + 1}</span>${t}</a>`).join('')}
  </aside><div class="scrim"></div>
  <article class="lesson">
    <header class="shead"><div class="tiny">Sesión ${n}</div><h1>${se.title}</h1></header>
    ${sts.map(stationHTML).join('')}
    <section class="station lab" id="st-pr"><div class="st-head"><span class="st-num">PR${n}</span><h2>${se.pr.split(' · ')[1]}</h2></div><div class="tiny t3" style="margin:-6px 0 10px">Caso práctico · práctica oficial de la sesión ${n}</div>
      ${pr.body()}
      <div class="blk"><h4>Preguntas para reflexionar</h4>${pr.reflect.map(([q, a], i) => openQHTML(q, a, `rf${n}-${i}`)).join('')}</div></section>
    <nav class="pager">
      ${n > 1 ? `<a class="btn" href="#/s/${n - 1}">← ${T6.sessions[n - 2].title}</a>` : '<span></span>'}
      ${n < 3 ? `<a class="btn" href="#/s/${n + 1}">${T6.sessions[n].title} →</a>` : '<a class="btn" href="#/practica">Practicar →</a>'}</nav>
  </article></div>`;
};

function mountDrawer(main) {
  const body = document.body, close = () => body.classList.remove('drawer-open');
  $('.toc-btn', main).addEventListener('click', () => body.classList.toggle('drawer-open'));
  $('.scrim', main).addEventListener('click', close);
  $$('.drawer a', main).forEach(a => a.addEventListener('click', close));
}

function renderNav(route) {
  const items = [['#/', 'Inicio', 'home'], ['#/s/1', 'S1 Distribución', 's1'], ['#/s/2', 'S2 Consistencia', 's2'], ['#/s/3', 'S3 Políglota', 's3'], ['#/chuleta', 'Chuleta', 'chuleta'], ['#/practica', 'Practicar', 'practica']];
  $('#topnav').innerHTML = items.map(([h, l, k]) => `<a href="${h}" class="${route === k ? 'on' : ''}">${l}</a>`).join('');
}

/* top bar hides while scrolling down, comes back when scrolling up */
(() => {
  let last = 0; const top = $('.top');
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    top.classList.toggle('hidden', y > last && y > 60);
    last = y;
  }, { passive: true });
})();

let lastPage = '';
function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const main = $('#main'); let key = 'home', anchor = null;
  document.body.classList.remove('drawer-open');
  if (parts[0] === 's' && [1, 2, 3].includes(+parts[1])) {
    const n = +parts[1]; key = 's' + n; anchor = parts[2] || null;
    if (lastPage !== key) {
      main.innerHTML = T6.pages.session(n); mountDrawer(main);
      T6.stations.filter(s => s.s === n).forEach(st => { try { st.mount($('#st-' + st.id)); } catch (err) { console.error(st.id, err); } });
      try { T6.pr[n].mount?.($('#st-pr')); } catch (err) { console.error('pr' + n, err); }
    }
  } else if (parts[0] === 'chuleta') { key = 'chuleta'; main.innerHTML = T6.pages.chuleta(); T6.mounts.chuleta(main); }
  else if (parts[0] === 'practica') { key = 'practica'; const tab = parts[1] || 'oficial'; main.innerHTML = T6.pages.practica(tab); T6.mounts.practica(main, tab); }
  else { main.innerHTML = T6.pages.home(); }
  main.className = key[0] === 's' && key.length === 2 ? 'lesson-main' : '';
  reveal(main);
  renderNav(key);
  document.title = 'T6 · ' + ({ home: 'Distribución', chuleta: 'Chuleta', practica: 'Practicar' }[key] || T6.sessions[+key[1] - 1].title);
  lastPage = key === 'practica' ? 'practica/' + (parts[1] || '') : key;
  if (anchor) { const el = document.getElementById('st-' + anchor); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); }
  else window.scrollTo({ top: 0, behavior: 'instant' });
}
$('#sndBtn').addEventListener('click', e => { const on = Sound.toggle(); e.currentTarget.textContent = on ? '🔊' : '🔇'; if (on) sfx('pop'); });
window.addEventListener('hashchange', route);
route();
