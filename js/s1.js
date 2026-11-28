'use strict';
/* ===== Sesión 1 — Distribución y replicación (T6.1 + IDs de T6.3.4, como en el mapa conceptual) ===== */
const NODE_COL = { A: '#2563eb', B: '#059669', C: '#d97706', D: '#9333ea', E: '#db2777', F: '#0891b2', G: '#65a30d', H: '#dc2626' };

/** Generic sequence diagram. lanes: [name]; msgs: [{f, t, l, s(step), c(class)}]; states: per step array of lane labels */
function seqSVG(lanes, msgs, step, states) {
  const W = 660, x0 = 70, gap = (W - 2 * x0) / Math.max(1, lanes.length - 1);
  const X = i => x0 + i * gap; const vis = msgs.filter(m => m.s <= step);
  /* a lane dies with a «💥 … cae» self-message; a lane is promoted with a «promovida …» one */
  const own = (m, re) => (m.t == null || m.t === m.f) && re.test(m.l);
  const promotes = msgs.some(m => own(m, /promovida/));
  const H = 96 + Math.max(4, msgs.length) * 34 + 10 + (promotes ? 34 : 0);
  const st = states ? states[Math.min(step, states.length - 1)] : null;
  let s = `<svg viewBox="0 0 ${W} ${H}">`;
  lanes.forEach((l, i) => {
    const dead = vis.find(m => m.f === i && own(m, /💥.*cae/)), lead = vis.find(m => m.f === i && own(m, /promovida/));
    const box = (name, extra) => `<rect x="${X(i) - 58}" y="6" width="116" height="26" rx="8" ${extra}/><text x="${X(i)}" y="24" text-anchor="middle" font-size="13" font-weight="700">${name}</text>`;
    s += `<line x1="${X(i)}" y1="56" x2="${X(i)}" y2="${H - 6}" stroke="var(--line2)" stroke-dasharray="4 4"/>` + box(l, 'class="nd"');
    const mark = dead || lead;
    if (mark) {
      /* recolour the whole lane and its node; fade it in on the step where it happens */
      const col = dead ? 'var(--bad)' : 'var(--ok)', fill = dead ? 'var(--badl)' : 'var(--okl)', now = mark.s === step, at = dead ? 0 : .7;
      s += `<g ${now ? 'opacity="0"' : ''}>${now ? `<animate attributeName="opacity" from="0" to="1" begin="${at}s" dur=".5s" fill="freeze"/>` : ''}
        <line x1="${X(i)}" y1="32" x2="${X(i)}" y2="${H - 6}" stroke="${col}" stroke-width="5"/>${box(dead ? `💀 ${l}` : `👑 Líder (${l.replace('Réplica ', 'R')})`, `fill="${fill}" stroke="${col}" stroke-width="3"`)}</g>`;
      if (lead && now) s += svgPulse(X(i), 19, 'var(--ok)', 30, 1);
    }
    if (st && st[i] != null) s += `<text x="${X(i)}" y="49" text-anchor="middle" font-size="12" class="t2">${st[i]}</text>`;
  });
  let j = 0; const DUR = .55;
  vis.forEach((m, k) => {
    const y = 78 + k * 34, cur = m.s === step; const col = m.c === 'bad' ? 'var(--bad)' : m.c === 'ok' ? 'var(--ok)' : cur ? 'var(--acc)' : 'var(--ink3)';
    const dl = cur ? (j++) * .22 : 0; // stagger messages of the current step
    const op = cur ? 'opacity="0"' : '';
    const fa = t0 => cur ? `<animate attributeName="opacity" from="0" to="1" begin="${t0}s" dur=".25s" fill="freeze"/>` : '';
    if (m.t == null || m.t === m.f) {
      s += `<g ${op}>${fa(dl)}
        <rect x="${X(m.f) - 82}" y="${y - 14}" width="164" height="24" rx="7" fill="${m.c === 'bad' ? 'var(--badl)' : m.c === 'ok' ? 'var(--okl)' : 'var(--panel2)'}" stroke="${col}"/><text x="${X(m.f)}" y="${y + 3}" text-anchor="middle" font-size="12" ${cur ? 'font-weight="700"' : ''}>${m.l}</text></g>`;
      if (cur && m.c === 'bad') s += svgPulse(X(m.f), y, 'var(--bad)', 14, dl);
    } else {
      const a = X(m.f), b = X(m.t), dir = b > a ? 1 : -1, len = Math.abs(b - a);
      const draw = cur && !m.d ? `stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" from="${len}" to="0" begin="${dl}s" dur="${DUR}s" fill="freeze"/></line>` : `${m.d ? 'stroke-dasharray="5 4"' : ''}/>`;
      s += `<line x1="${a}" y1="${y}" x2="${b - dir * 8}" y2="${y}" stroke="${col}" stroke-width="${cur ? 2.5 : 1.6}" ${draw}`;
      s += `<path d="M${b},${y} L${b - dir * 10},${y - 5} L${b - dir * 10},${y + 5}z" fill="${col}" ${op}>${fa(dl + DUR * .8)}</path>`;
      s += `<text x="${(a + b) / 2}" y="${y - 6}" text-anchor="middle" font-size="12" ${cur ? 'font-weight="700"' : 'class="t2"'} ${op}>${fa(dl + DUR * .4)}${m.l}</text>`;
      if (cur) s += svgPacket(a, y, b - dir * 6, y, col, dl, DUR, 6);
    }
  });
  /* arrow from the dead primary to the replica that takes over */
  const up = vis.find(m => own(m, /promovida/)), down = vis.find(m => own(m, /💥.*cae/));
  if (up && down) {
    const y = H - 16, a = X(down.f) + 6, b = X(up.f) - 6, now = up.s === step;
    s += `<g ${now ? 'opacity="0"' : ''}>${now ? '<animate attributeName="opacity" from="0" to="1" begin=".7s" dur=".5s" fill="freeze"/>' : ''}
      <line x1="${a}" y1="${y}" x2="${b - 9}" y2="${y}" stroke="var(--ok)" stroke-width="4"/><path d="M${b},${y} L${b - 12},${y - 7} L${b - 12},${y + 7}z" fill="var(--ok)"/>
      <text x="${(a + b) / 2}" y="${y - 8}" text-anchor="middle" font-size="12" font-weight="800" style="fill:var(--ok)">promoción a líder</text></g>`;
    if (now) s += svgPacket(a, y, b, y, 'var(--ok)', .7, .8, 7);
  }
  const now = msgs.filter(m => m.s === step);
  if (now.length) sfx(now.some(m => /💥/.test(m.l)) ? 'crash' : now.some(m => m.c === 'bad') ? 'bad' : now.some(m => m.c === 'ok') && now.every(m => m.t == null || m.c === 'ok') ? 'ok' : 'send');
  return s + '</svg>';
}

/** Same data as seqSVG for client + primary + 2 replicas, drawn as a node graph */
function netSVG(lanes, msgs, step, states, pend) {
  const P = [[70, 140], [270, 140], [520, 62], [520, 218]], R = [34, 40, 36, 36];
  const self = m => m.t == null || m.t === m.f;
  const vis = msgs.filter(m => m.s <= step), now = msgs.filter(m => m.s === step);
  const down = vis.find(m => self(m) && /💥.*cae/.test(m.l)), up = vis.find(m => self(m) && /promovida/.test(m.l));
  const st = states ? states[Math.min(step, states.length - 1)] : [];
  const fade = (on, at, inner) => on ? `<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${at}s" dur=".5s" fill="freeze"/>${inner}</g>` : `<g>${inner}</g>`;
  /* straight link between two nodes, trimmed to their edges */
  const ends = (f, t) => { const [x1, y1] = P[f], [x2, y2] = P[t], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    return { x1: x1 + ux * R[f], y1: y1 + uy * R[f], x2: x2 - ux * (R[t] + 3), y2: y2 - uy * (R[t] + 3), ux, uy }; };
  const head = (x, y, ux, uy, col) => `<path d="M${x},${y} L${x - ux * 12 - uy * 6},${y - uy * 12 + ux * 6} L${x - ux * 12 + uy * 6},${y - uy * 12 - ux * 6}z" fill="${col}"/>`;
  let s = '<svg viewBox="0 0 640 300">';
  [[0, 1], [1, 2], [1, 3]].forEach(([a, b]) => { const e = ends(a, b); const line = (col, w, extra = '') => `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${col}" stroke-width="${w}" ${extra}/>`;
    s += line('var(--line2)', 2, 'stroke-dasharray="6 4"');
    if (down && (a === down.f || b === down.f)) s += fade(down.s === step, 0, line('var(--bad)', 5)); });
  /* the replica that takes over */
  if (up && down) { const e = ends(down.f, up.f);
    s += fade(up.s === step, .7, `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2 - e.ux * 9}" y2="${e.y2 - e.uy * 9}" stroke="var(--ok)" stroke-width="5"/>${head(e.x2, e.y2, e.ux, e.uy, 'var(--ok)')}
      <text x="${(e.x1 + e.x2) / 2 - 12}" y="${(e.y1 + e.y2) / 2 - 14}" text-anchor="middle" font-size="12.5" font-weight="800" style="fill:var(--ok)">promoción a líder</text>`);
    if (up.s === step) s += svgPacket(e.x1, e.y1, e.x2, e.y2, 'var(--ok)', .7, .8, 7); }
  /* async: writes that leave the primary «for later» and stop short of the replicas; lost if it dies */
  if (pend && step >= pend.from && step <= pend.to) {
    const lost = !!down, col = lost ? 'var(--bad)' : 'var(--warn)';
    [2, 3].forEach(t => { const e = ends(1, t), k = e.uy < 0 ? 15 : -15, ox = -e.uy * k, oy = e.ux * k;
      const x1 = e.x1 + ox, y1 = e.y1 + oy, x2 = x1 + (e.x2 - e.x1) * .55, y2 = y1 + (e.y2 - e.y1) * .55;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3.5" stroke-dasharray="7 5">${lost ? '' : '<animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.4s" repeatCount="indefinite"/>'}</line>` +
        (lost ? `<text x="${x2}" y="${y2 + 6}" text-anchor="middle" font-size="19" font-weight="800" style="fill:var(--bad)">✗</text>` : head(x2 + e.ux * 8, y2 + e.uy * 8, e.ux, e.uy, col)); });
    s += `<text x="470" y="137" text-anchor="middle" font-size="12.5" font-weight="800" style="fill:${col}">${lost ? 'x=5 nunca llega' : 'x=5 se enviará'}<tspan x="470" dy="15">${lost ? 'a las réplicas' : '«más tarde»…'}</tspan></text>`;
  }
  /* messages travelling in this step */
  now.filter(m => !self(m)).forEach((m, j) => {
    const col = m.c === 'bad' ? 'var(--bad)' : m.c === 'ok' ? 'var(--ok)' : 'var(--acc)', dl = j * .25, dash = m.d ? 'stroke-dasharray="6 4"' : '';
    if (Math.abs(m.f - m.t) === 2 && m.f * m.t === 0) { /* client reading a replica directly: arc over the primary */
      const path = 'M88,111 Q240,-34 487,46';
      s += `<path d="${path}" fill="none" stroke="${col}" stroke-width="3" ${dash}/>${head(487, 46, .95, .31, col)}<circle r="7" fill="${col}"><animateMotion path="${path}" dur=".9s" fill="freeze"/></circle>
        <text x="262" y="18" text-anchor="middle" font-size="12.5" font-weight="700">${m.l}</text>`;
      return;
    }
    const e = ends(m.f, m.t), mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2, flat = Math.abs(e.y1 - e.y2) < 5;
    s += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2 - e.ux * 9}" y2="${e.y2 - e.uy * 9}" stroke="${col}" stroke-width="3" ${dash}/>${head(e.x2, e.y2, e.ux, e.uy, col)}` + svgPacket(e.x1, e.y1, e.x2, e.y2, col, dl, .7, 7);
    /* labels: above flat links (two lines if long), beside the sloped ones */
    const words = m.l.split(' ('), y = flat ? my - (words.length > 1 ? 24 : 10) : my + (my < 140 ? -12 : 22);
    s += `<text x="${flat ? mx : mx - 14}" y="${y}" text-anchor="middle" font-size="12" font-weight="700">${words[0]}${words[1] ? `<tspan x="${mx}" dy="14">(${words[1]}</tspan>` : ''}</text>`;
  });
  lanes.forEach((l, i) => {
    const [x, y] = P[i], dead = down && down.f === i, lead = up && up.f === i;
    const circle = (fill, col, w) => `<circle cx="${x}" cy="${y}" r="${R[i]}" fill="${fill}" stroke="${col}" stroke-width="${w}"/>`;
    const name = n => `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12.5" font-weight="700">${n}</text>`;
    s += circle('var(--panel)', i === 1 ? 'var(--acc)' : 'var(--line2)', 3) + (dead || lead ? '' : name(l));
    if (dead) s += fade(down.s === step, 0, circle('var(--badl)', 'var(--bad)', 5) + name('💀 ' + l));
    if (lead) { s += name(l); s += fade(up.s === step, .7, circle('var(--okl)', 'var(--ok)', 5) + name('👑 Líder') + `<text x="${x}" y="${y - R[i] - 8}" text-anchor="middle" font-size="11" class="t2">${l}</text>`);
      if (up.s === step) s += svgPulse(x, y, 'var(--ok)', R[i], 1); }
    if (st[i]) s += `<text x="${x}" y="${y + R[i] + 16}" text-anchor="middle" font-size="12.5" font-weight="700" class="t2">${st[i]}</text>`;
  });
  if (now.length) sfx(now.some(m => /💥/.test(m.l)) ? 'crash' : now.some(m => m.c === 'bad') ? 'bad' : 'send');
  return s + '</svg>';
}

/* ---------------- 1.1 Particionado + Shard key ---------------- */
T6.stations.push({
  id: 'particionado', s: 1, title: 'Particionado (sharding) y shard key', nodes: ['Particionado', 'Shard Key'], src: 'T6.1.1 – T6.1.2',
  one: 'Sharding = repartir <u>distintos</u> datos entre nodos para escalar. La shard key decide dónde va cada dato y no se puede cambiar sin migrarlo todo.',
  oneSub: 'Sharding splits different data across nodes (capacity). Replication copies the same data (resilience). Real systems do both.',
  body: () => `
  <div class="grid3">
    <div class="kc"><h5>Scale-up (vertical)</h5><p>Más CPU/RAM en un nodo. Simple, pero tiene límite físico y coste lineal → exponencial.</p><div class="ex">Ej.: de 16 GB a 64 GB de RAM</div>${Anim.scaleUp()}</div>
    <div class="kc"><h5>Scale-out (horizontal)</h5><p>Más nodos baratos. Límite ≈ ilimitado y coste lineal, pero complejidad alta.</p><div class="ex">Ej.: pasar de 3 a 30 nodos</div>${Anim.scaleOut()}</div>
    <div class="kc"><h5>Shared-nothing</h5><p>Cada nodo tiene su propia CPU + RAM + disco. Sin recursos compartidos no hay cuello de botella común.</p><div class="ex">Paradigma dominante · Amazon Dynamo (2007)</div>${Anim.sharedNothing()}</div>
  </div>
  <div class="blk"><h4>Reparte las claves</h4><div class="sim" data-sim="part">
    <div class="sim-ctrl">${segHTML('strat', [['hash', 'Hash'], ['range', 'Range'], ['dir', 'Directorio']], 'hash')}
      <button class="btn sm" data-a="ins">＋ Insertar 4 IDs nuevos (crecientes)</button>
      <button class="btn sm" data-a="q">🔍 Consulta rango 110–130</button>
      <button class="btn sm" data-a="move">↔ Mover una clave</button>
      <button class="btn sm" data-a="kill">💥 Tirar el directorio</button>
      <button class="btn sm" data-a="reset">↺ Reiniciar</button></div>
    <div class="dirtbl small mono muted" style="margin-bottom:8px"></div>
    <div class="shards"></div>
    <div class="advs">${[['rango', 'Consultas por rango', [['range', 'Range']]], ['ins', 'Inserción repartida / flexible', [['hash', 'Hash'], ['dir', 'Directorio']]], ['hot', 'Sin hotspots', [['hash', 'Hash']]]].map(([c, head, strats]) =>
      `<div class="advcol ${c}"><h6>${head}</h6>${strats.map(([id, name]) => `<span class="adv" data-s="${id}">${id === 'dir' ? '✓✓' : '✓'} ${name}</span>`).join('')}</div>`).join('')}</div>
    <div class="cap"></div></div></div>
  <div class="blk"><h4>Redis Cluster: <code>CRC16(key) % 16384</code></h4><div class="sim" data-sim="slot">
    <div class="sim-ctrl"><input type="text" value="user:1001:name" style="flex:1;min-width:200px" spellcheck="false"><button class="btn sm" data-a="reset">↺ Reiniciar</button><span class="lbl"></span></div>
    <svg viewBox="0 0 640 70"><rect x="10" y="22" width="206" height="24" rx="4" fill="${NODE_COL.A}" opacity=".25"/><rect x="217" y="22" width="206" height="24" rx="4" fill="${NODE_COL.B}" opacity=".25"/><rect x="424" y="22" width="206" height="24" rx="4" fill="${NODE_COL.C}" opacity=".25"/>
      <text x="113" y="39" text-anchor="middle" font-size="12">Nodo 1 · 0–5460</text><text x="320" y="39" text-anchor="middle" font-size="12">Nodo 2 · 5461–10922</text><text x="527" y="39" text-anchor="middle" font-size="12">Nodo 3 · 10923–16383</text>
      <g class="mk"><line y1="14" y2="54" stroke="var(--ink)" stroke-width="3"/><text y="68" text-anchor="middle" font-size="12" font-weight="700"></text></g></svg>
    <div class="cap"></div></div></div>
  <div class="blk"><h4>¿Buena shard key? (tabla <code>pedidos</code>)</h4><div class="sim" data-sim="skey">
    <div class="choices"></div><div class="verdict mid">Elige una candidata…</div></div></div>
  <div class="blk"><h4>Comparativa</h4>${T6.tables.partition}</div>
  <div class="analog">Elegir la shard key es como elegir el índice de un libro: si lo cambias después de imprimirlo, hay que reescribir y reorganizar todo.</div>`,
  mount(root) {
    Anim.mount(root);
    /* --- partition game --- */
    const sim = $('[data-sim=part]', root); let strat = 'hash', next = 150, dirDead = false, qRange = null, fresh = new Set();
    const START = [101, 104, 108, 112, 115, 118, 121, 124, 127, 133, 138, 144];
    let keys = [...START];
    let dir = {}; const hashShard = k => fnv1a('u' + k) % 3;
    keys.forEach(k => dir[k] = hashShard(k));
    const shardOf = k => strat === 'hash' ? hashShard(k) : strat === 'range' ? (k < 120 ? 0 : k < 140 ? 1 : 2) : dir[k];
    const labels = { hash: ['hash % 3 = 0', 'hash % 3 = 1', 'hash % 3 = 2'], range: ['[100, 120)', '[120, 140)', '[140, ∞)'], dir: ['shard-1', 'shard-2', 'shard-3'] };
    const draw = msg => {
      const by = [[], [], []]; keys.forEach(k => by[shardOf(k)].push(k));
      const max = Math.max(...by.map(b => b.length));
      const IV = [[0, 120], [120, 140], [140, Infinity]];
      const hit = qRange ? (strat === 'range' ? [0, 1, 2].filter(i => qRange[0] < IV[i][1] && qRange[1] >= IV[i][0]) : [0, 1, 2]) : [];
      $('.shards', sim).innerHTML = by.map((b, i) => `<div class="shard ${hit.includes(i) ? 'hit' : ''} ${b.length === max && max >= 7 ? 'hot' : ''} ${dirDead ? 'dead' : ''}">
        <h5><span>Shard ${i + 1} · Nodo ${i + 1}</span><span class="tiny">${labels[strat][i]}</span></h5>
        <div class="chips">${b.sort((x, y) => x - y).map(k => `<span data-k="${k}" class="chip ${fresh.has(k) ? 'new' : ''} ${qRange && k >= qRange[0] && k <= qRange[1] ? 'hl' : ''}">${k}</span>`).join('')}</div>
        <div class="tiny" style="margin-top:6px">${b.length} claves</div></div>`).join('');
      $('.dirtbl', sim).innerHTML = strat === 'dir' ? (dirDead ? '<span class="no">DIRECTORIO CAÍDO — ninguna petición sabe a qué shard ir</span>' : 'Directorio (lookup): ' + keys.slice(0, 8).map(k => `${k}→s${dir[k] + 1}`).join(' · ') + ' …') : '';
      $$('.adv', sim).forEach(a => a.classList.toggle('on', a.dataset.s === strat));
      $$('[data-a=move],[data-a=kill]', sim).forEach(b => b.classList.toggle('hide', strat !== 'dir'));
      $('.cap', sim).innerHTML = msg || {
        hash: '<b>Hash:</b> cada clave va a <code>hash(key) % 3</code>. El reparto es pseudoaleatorio pero determinista, y por tanto uniforme. Prueba los botones.',
        range: '<b>Range:</b> cada shard cubre un intervalo de IDs, como una biblioteca ordenada alfabéticamente. Prueba a insertar IDs nuevos.',
        dir: '<b>Directorio:</b> un servicio central dice «la clave X está en el shard Y». Es flexible, pero ¿qué pasa si cae?'
      }[strat];
    };
    onSeg(sim, 'strat', v => { strat = v; qRange = null; fresh.clear(); dirDead = false; flip(sim, () => draw()); sfx('whoosh'); });
    sim.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; qRange = null;
      sfx({ ins: 'pop', q: 'send', move: 'whoosh', kill: dirDead ? 'ok' : 'crash', reset: 'whoosh' }[a]);
      if (a === 'reset') {
        /* back to the 12 starting keys; the chosen strategy stays selected */
        keys = [...START]; next = 150; dirDead = false; fresh = new Set(); dir = {}; keys.forEach(k => dir[k] = hashShard(k));
        return flip(sim, () => draw());
      }
      if (a === 'move' && !dirDead) {
        const k = keys[Math.floor(Math.random() * keys.length)]; dir[k] = (dir[k] + 1) % 3; fresh = new Set([k]);
        return flip(sim, () => draw(`<b>Directorio:</b> clave ${k} movida al shard ${dir[k] + 1} cambiando una sola fila de la tabla, sin rehash. Esta es su ventaja: flexibilidad máxima.`));
      }
      if (a === 'ins') {
        fresh = new Set(); for (let i = 0; i < 4; i++) { const k = next++; keys.push(k); fresh.add(k); dir[k] = hashShard(k); }
        draw(strat === 'range' ? '<b>🔥 Hotspot:</b> todos los IDs nuevos son crecientes, así que caen en el <u>último</u> rango. Ese shard recibe todas las escrituras mientras los demás descansan. Por eso las claves monótonas (timestamps, autoincrement) son malas shard keys en range.'
          : strat === 'hash' ? '<b>Hash:</b> los IDs nuevos se reparten entre los 3 shards aunque sean crecientes. No hay hotspot.' : '<b>Directorio:</b> las claves nuevas se registran en la tabla de lookup y van donde diga el directorio.');
      } else if (a === 'q') {
        qRange = [110, 130];
        draw(strat === 'range' ? '<b>Range:</b> la consulta 110–130 solo toca los shards 1 y 2, los que cubren ese intervalo. Las consultas por rango son eficientes.'
          : strat === 'hash' ? '<b>Hash:</b> el hash dispersa las claves contiguas, así que hay que preguntar a <u>todos</u> los shards (scatter-gather). Las consultas por rango son prácticamente imposibles: esta es la desventaja principal del hash.'
          : '<b>Directorio:</b> hay que escanear el directorio para saber qué claves están en el rango. Es posible, pero lento.');
      } else if (a === 'move') {
        if (dirDead) return draw();
        const k = keys[Math.floor(Math.random() * keys.length)]; dir[k] = (dir[k] + 1) % 3; fresh = new Set([k]);
        draw(`<b>Directorio:</b> clave ${k} movida al shard ${dir[k] + 1} cambiando una sola fila de la tabla, sin rehash. Esta es su ventaja: flexibilidad máxima.`);
      } else if (a === 'kill') {
        dirDead = !dirDead; draw(dirDead ? '<b>💥 SPOF (Single Point Of Failure, punto único de fallo):</b> si el directorio cae, ninguna petición puede rutear. La solución es replicarlo con consenso (ZooKeeper, etcd). Pulsa otra vez para recuperarlo.' : undefined);
      }
    });
    draw();

    /* --- keyslot --- */
    const ss = $('[data-sim=slot]', root); const inp = $('input', ss);
    const upd = () => {
      const k = inp.value || ''; const slot = keySlot(k); const node = slot <= 5460 ? 1 : slot <= 10922 ? 2 : 3; const x = 10 + slot / 16383 * 620;
      const mk = $('.mk', ss); mk.style.transition = 'transform .45s cubic-bezier(.3,1.4,.5,1)'; mk.style.transform = `translateX(${x}px)`; $('.mk text', ss).textContent = slot; sfx('tick');
      $('.cap', ss).innerHTML = `<code>CLUSTER KEYSLOT "${esc(k)}"</code> → <b>${slot}</b> → vive en el <b>Nodo ${node}</b>. Cambia una letra y salta a otra parte: así es el hash.`;
    };
    inp.addEventListener('input', upd); upd();
    $('[data-a=reset]', ss).addEventListener('click', () => { inp.value = inp.defaultValue; upd(); });

    /* --- shard key judge --- */
    const sk = $('[data-sim=skey]', root);
    const C = [
      ['user_id', 'ok', 'Buena: <b>cardinalidad alta</b> (millones), <b>distribución uniforme</b> (con hash) y aparece en el <b>WHERE</b> de las consultas frecuentes («pedidos del usuario X»).'],
      ['email', 'ok', 'Buena: valores únicos, cardinalidad alta y distribución uniforme con hash. Solo es útil si consultas por email.'],
      ['hash(order_id)', 'ok', 'Buena para repartir la carga: uniforme y sin hotspots. Pero «pedidos del usuario X» se convierte en scatter-gather.'],
      ['estado (3 valores)', 'bad', 'Mala: <b>baja cardinalidad</b>. Solo hay 3 shards posibles como máximo y uno («pendiente») será un hotspot.'],
      ['fecha_creacion', 'bad', 'Mala: es <b>monótona creciente</b>. Todas las escrituras nuevas van al último shard (hotspot) y además no aparece en las consultas por usuario.'],
      ['activo (booleano)', 'bad', 'Pésima: 2 valores. Es el anti-patrón de libro.'],
      ['país', 'mid', 'Regular: cardinalidad baja/media y muy desbalanceada (España ≫ Andorra). Se generan hotspots.']
    ];
    $('.choices', sk).innerHTML = C.map((c, i) => `<button class="btn sm" data-i="${i}">${c[0]}</button>`).join('');
    sk.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = C[+b.dataset.i]; $$('[data-i]', sk).forEach(x => x.classList.toggle('on', x === b)); const v = $('.verdict', sk); v.className = 'verdict ' + c[1]; sfx(c[1] === 'ok' ? 'ok' : c[1] === 'bad' ? 'bad' : 'click'); v.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); v.innerHTML = (c[1] === 'ok' ? '✓ ' : c[1] === 'bad' ? '✗ ' : '~ ') + c[2]; });
  },
  chuleta: [
    ['Sharding', 'Divide los datos en fragmentos (shards) repartidos por nodos → <b>escalar</b> (capacidad)'],
    ['Directorio', '✔ Flexibilidad máxima (mover sin rehash) · contra el SPOF: replicar con ZooKeeper/etcd'],
    ['Redis Cluster', 'Slots con 3 nodos: 0–5460 / 5461–10922 / 10923–16383'],
    ['Buena shard key', '<b>Cardinalidad alta</b> · <b>distribución uniforme</b> · está en el <b>WHERE</b> de las consultas frecuentes · <b>no monótona</b>'],
    ['Anti-patrones', 'Baja cardinalidad (estado, género, booleano), timestamps monótonos sin salting, campos que cambian a menudo'],
    ['Regla de oro', 'Elige la shard key <b>ANTES</b> de tener datos: cambiarla = migración completa'],
    ['Sharding + replicación', 'Sharding = escalar · replicación = resiliencia. Redis Cluster: cada maestro con ≥1 réplica'],
    ['Scale-up vs scale-out', 'Vertical: 1 nodo más potente (límite físico) · Horizontal: más nodos commodity (shared-nothing)']
  ],
  quiz: [
    { q: 'Tabla de pedidos particionada <b>por rango de <code>created_at</code></b>. ¿Qué ocurre en hora punta?', o: ['Las escrituras se reparten uniformemente', 'Todas las escrituras nuevas caen en el último shard (hotspot)', 'Las consultas por rango se vuelven imposibles', 'El directorio se convierte en SPOF'], a: 1, why: 'Una clave monótona creciente + range = todo lo nuevo va al último intervalo.' },
    { q: 'Con shard key <code>user_id</code>, ¿qué pasa con <code>WHERE user_id = 42</code> y con <code>WHERE ciudad = \'Madrid\'</code>?', o: ['Ambas van a un solo shard', 'La 1.ª va directa a un shard; la 2.ª es scatter-gather (todos los shards)', 'Ambas son scatter-gather', 'La 2.ª va directa porque Madrid es frecuente'], a: 1, why: 'Solo las consultas que filtran por la shard key saben a qué shard ir. El resto pregunta a todos.' },
    { q: '¿Qué estrategia permite mover una clave a otro nodo <b>sin rehash</b>?', o: ['Hash', 'Range', 'Directorio', 'Ninguna'], a: 2, why: 'Basta con cambiar la fila de la tabla de lookup. El precio es que el directorio es un SPOF.' }
  ]
});

/* ---------------- 1.2 Consistent hashing ---------------- */
T6.stations.push({
  id: 'anillo', s: 1, title: 'Hash consistente y virtual nodes', nodes: ['Consistent Hashing'], src: 'T6.1.2',
  one: 'Con <code>hash % N</code>, cambiar N mueve casi todas las claves. En el anillo, al añadir un nodo solo se mueve ~1/N.',
  oneSub: 'Each key walks clockwise to the first node. Virtual nodes = each physical node sits at many points → even load.',
  body: () => `<div class="sim" data-sim="ring">
    <div class="sim-ctrl"><button class="btn sm pri" data-a="find">🔎 Buscar una clave</button><button class="btn sm" data-a="add">＋ Añadir nodo D</button><button class="btn sm" data-a="rem">－ Quitar nodo B</button></div>
    <div class="vnbox"><div><b>Virtual nodes (vnodes)</b>Cada nodo físico ocupa <u>varias posiciones</u> en el anillo → carga más uniforme y menos hotspots. Pruébalo:</div>
      <div class="vnpick"><span>vnodes por nodo</span>${segHTML('vn', [['1', '1'], ['8', '8']], '1')}</div></div>
    <div class="grid2" style="align-items:center"><div class="ringsvg"></div>
      <div><div class="grid2" style="grid-template-columns:1fr 1fr;gap:8px">
        <div class="stat"><span class="tiny">Claves movidas · anillo</span><span class="big-num m1">–</span></div>
        <div class="stat"><span class="tiny">Si fuera hash % N</span><span class="big-num m2">–</span></div></div>
        <div class="blk"><h4>Carga por nodo físico</h4><div class="loads"></div></div></div></div>
    <div class="cap"></div></div>
  <div class="grid2 blk">
    <div class="kc"><h5>Añadir nodo</h5><p><b>Hash % N:</b> rehash de TODAS las claves. <b>Anillo:</b> solo ~1/N se mueve (las que hay entre el predecesor y el nodo nuevo).</p></div>
    <div class="kc"><h5>Quitar nodo</h5><p><b>Hash % N:</b> rehash de todas. <b>Anillo:</b> solo las claves de ese nodo pasan al siguiente en sentido horario.</p></div>
  </div>
  <div class="case"><b>¿Quién lo usa?</b> Cassandra (token ring + vnodes), Amazon Dynamo (pionero), Redis Cluster (16384 slots, «similar en espíritu»), Kafka, Akamai CDN.</div>`,
  mount(root) {
    const sim = $('[data-sim=ring]', root); let nodes = ['A', 'B', 'C'], vn = 1, prev = null, prevMod = null; const pos = {};
    const KEYS = Array.from({ length: 36 }, (_, i) => 'key' + (i + 1));
    const MAX = 2 ** 32, cx = 170, cy = 170, R = 128, RK = R - 24;
    const nodeP = (n, v) => vn === 1 && pos[n] != null ? pos[n] : fnv1a(n + '#' + v);
    const points = () => nodes.flatMap(n => Array.from({ length: vn }, (_, v) => ({ n, p: nodeP(n, v) }))).sort((a, b) => a.p - b.p);
    const owner = (pts, kp) => (pts.find(x => x.p >= kp) || pts[0]).n;
    const ownersRing = () => { const pts = points(); return Object.fromEntries(KEYS.map(k => [k, owner(pts, fnv1a(k))])); };
    const ownersMod = () => Object.fromEntries(KEYS.map(k => [k, nodes[fnv1a(k) % nodes.length]]));
    const ang = p => p / MAX * 2 * Math.PI - Math.PI / 2;
    const xy = (p, r) => [cx + r * Math.cos(ang(p)), cy + r * Math.sin(ang(p))];
    const arc = (p1, p2, r) => { const span = ((p2 - p1) % MAX + MAX) % MAX || MAX; const [x1, y1] = xy(p1, r), [x2, y2] = xy(p2 === p1 ? p2 - 1 : p2, r); return `M${x1},${y1} A${r},${r} 0 ${span > MAX / 2 ? 1 : 0} 1 ${x2},${y2}`; };
    $('.ringsvg', sim).innerHTML = `<svg viewBox="0 0 340 340"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--line)" stroke-width="12"/><g class="arcs"></g>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13" font-weight="700">Anillo</text><text x="${cx}" y="${cy + 13}" text-anchor="middle" font-size="11" class="t3">0 … 2³²−1</text>
      <text x="${cx}" y="18" text-anchor="middle" font-size="10" class="t3">0 ↻</text>
      <path d="M201.6,21.3 A152,152 0 0 1 312.8,118" fill="none" stroke="var(--acc)" stroke-width="3.5" stroke-linecap="round"/><path d="M11,0 L-2,-6.5 L-2,6.5z" transform="translate(312.8,118) rotate(70)" fill="var(--acc)"/>
      <path id="ringDirPath" d="M211.4,15.4 A160,160 0 0 1 324.6,128.6" fill="none"/><text font-size="11" font-weight="700" style="fill:var(--acc)"><textPath href="#ringDirPath" startOffset="50%" text-anchor="middle">sentido horario</textPath></text>
      <g class="keys">${KEYS.map(k => { const [x, y] = xy(fnv1a(k), RK); return `<circle class="keydot" data-k="${k}" cx="${x}" cy="${y}" r="4"><title>${k}</title></circle>`; }).join('')}</g>
      <g class="walk"></g><g class="nodes"></g></svg>`;
    const svg = $('svg', sim);
    const paint = (moved = []) => {
      const pts = points(), own = ownersRing();
      $$('.keydot', svg).forEach(c => { c.style.fill = NODE_COL[own[c.dataset.k]]; const mv = moved.includes(c.dataset.k); c.setAttribute('r', mv ? 6.5 : 4); c.setAttribute('stroke', mv ? 'var(--ink)' : 'none'); c.setAttribute('stroke-width', 2); });
      $('.arcs', svg).innerHTML = pts.map((x, i) => `<path d="${arc(pts[(i - 1 + pts.length) % pts.length].p, x.p, R)}" fill="none" stroke="${NODE_COL[x.n]}" stroke-width="12" opacity=".55"/>`).join('');
      const cnt = Object.fromEntries(nodes.map(n => [n, 0])); KEYS.forEach(k => cnt[own[k]]++);
      $('.loads', sim).innerHTML = nodes.map(n => `<div class="row" style="gap:8px;margin-bottom:4px"><b style="width:18px;color:${NODE_COL[n]}">${n}</b><div class="prog" style="flex:1;margin:0"><i style="width:${cnt[n] / 36 * 100}%;background:${NODE_COL[n]}"></i></div><span class="tiny" style="width:52px">${cnt[n]} claves</span></div>`).join('');
      return own;
    };
    const drawNodes = () => {
      $('.nodes', svg).innerHTML = points().map(({ n, p }) => { const [x, y] = xy(p, R);
        return vn === 1 ? `<g class="drag-handle" data-n="${n}" transform="translate(${x},${y})"><circle r="14" fill="${NODE_COL[n]}" stroke="var(--panel)" stroke-width="3"/><text y="4.5" text-anchor="middle" font-size="12.5" font-weight="700" style="fill:#fff">${n}</text></g>`
          : `<circle cx="${x}" cy="${y}" r="7" fill="${NODE_COL[n]}" stroke="var(--panel)" stroke-width="2"/>`; }).join('');
    };
    const draw = msg => {
      const own = ownersRing(), mod = ownersMod();
      const moved = prev ? KEYS.filter(k => prev[k] !== own[k]) : [], movedMod = prevMod ? KEYS.filter(k => prevMod[k] !== mod[k]) : [];
      paint(moved); drawNodes();
      $('.m1', sim).textContent = prev ? `${moved.length}/36` : '–'; $('.m2', sim).textContent = prevMod ? `${movedMod.length}/36` : '–';
      $('.cap', sim).innerHTML = msg || 'Cada arco de color es el tramo que cubre un nodo: las claves de ese tramo van al nodo que hay <b>al final, en sentido horario</b>. <b>Arrastra un nodo</b> por el anillo, añade o quita nodos, o busca una clave.';
      $('[data-a=add]', sim).textContent = nodes.includes('D') ? '－ Quitar nodo D' : '＋ Añadir nodo D';
      $('[data-a=rem]', sim).textContent = nodes.includes('B') ? '－ Quitar nodo B' : '＋ Volver a poner B';
    };
    const change = (fn, what) => { prev = ownersRing(); prevMod = ownersMod(); fn(); const own = ownersRing(); const mv = KEYS.filter(k => prev[k] !== own[k]).length; const mm = KEYS.filter(k => prevMod[k] !== ownersMod()[k]).length;
      sfx(mv ? 'whoosh' : 'click'); setTimeout(() => sfx('pop'), 250);
      draw(`<b>${what}:</b> en el anillo se mueven <b>${mv}</b> de 36 claves (las de borde grueso); con <code>hash % N</code> se habrían movido <b>${mm}</b>.`); };
    sim.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'add') change(() => { nodes = nodes.includes('D') ? nodes.filter(n => n !== 'D') : [...nodes, 'D']; }, nodes.includes('D') ? 'Quitar D' : 'Añadir D');
      else if (a === 'rem') change(() => { nodes = nodes.includes('B') ? nodes.filter(n => n !== 'B') : [...nodes, 'B'].sort(); }, nodes.includes('B') ? 'Quitar B' : 'Añadir B');
      else if (a === 'find') {
        const k = KEYS[Math.floor(Math.random() * KEYS.length)], kp = fnv1a(k), pts = points(), tgt = pts.find(x => x.p >= kp) || pts[0];
        const [kx, ky] = xy(kp, RK), [tx, ty] = xy(tgt.p, R); const span = ((tgt.p - kp) % MAX + MAX) % MAX; const dur = .5 + span / MAX * 2.2;
        $('.walk', svg).innerHTML = `<path d="${arc(kp, tgt.p, RK)}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="4 4" opacity=".6"/>
          <circle r="7" fill="var(--ink)"><animateMotion dur="${dur}s" fill="freeze" path="${arc(kp, tgt.p, RK)} L${tx},${ty}"/></circle>${svgPulse(kx, ky, 'var(--ink)', 6)}${svgPulse(tx, ty, NODE_COL[tgt.n], 16, dur)}`;
        sfx('send'); setTimeout(() => sfx('pop'), dur * 1000);
        $('.cap', sim).innerHTML = `<b>${k}</b> → hash = posición en el anillo → camina <b>en sentido horario</b> → el primer nodo que encuentra es <b style="color:${NODE_COL[tgt.n]}">${tgt.n}</b>.`;
      } });
    /* drag nodes around the ring */
    let dragN = null, start = null, lastMv = 0;
    svg.addEventListener('pointerdown', e => { const g = e.target.closest('[data-n]'); if (!g || vn !== 1) return; dragN = g.dataset.n; start = ownersRing(); svg.setPointerCapture(e.pointerId); $('.walk', svg).innerHTML = ''; sfx('tick'); });
    svg.addEventListener('pointermove', e => {
      if (!dragN) return; const pt = svgPoint(svg, e); let a = Math.atan2(pt.y - cy, pt.x - cx) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
      pos[dragN] = Math.floor(a / (2 * Math.PI) * MAX) % MAX;
      const [x, y] = xy(pos[dragN], R); $(`[data-n="${dragN}"]`, svg).setAttribute('transform', `translate(${x},${y})`);
      const own = paint(KEYS.filter(k => start[k] !== ownersRing()[k])); const mv = KEYS.filter(k => start[k] !== own[k]).length;
      if (mv !== lastMv) { sfx('tick'); lastMv = mv; }
      $('.cap', sim).innerHTML = `Moviendo <b style="color:${NODE_COL[dragN]}">${dragN}</b>: <b>${mv}</b> claves cambian de dueño. Solo las del tramo que gana o pierde; las demás no se mueven.`;
    });
    const up = () => { if (!dragN) return; dragN = null; lastMv = 0; sfx('pop'); };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    onSeg(sim, 'vn', v => { vn = +v; prev = prevMod = null; draw(vn > 1 ? 'Ahora cada nodo físico ocupa 8 posiciones en el anillo (en Cassandra, p. ej., 150 vnodes × 4 nodos = 600 puntos). Mira los arcos y las barras: la carga queda más uniforme. (Para arrastrar, vuelve a 1 vnode.)' : undefined); });
    draw();
  },
  chuleta: [
    ['Problema de <code>% N</code>', 'Si cambia N, hay que reasignar <b>todas</b> las claves → inaceptable en producción'],
    ['Anillo', 'Nodos y claves se mapean a <code>0 … 2³²−1</code>; cada clave va al <b>primer nodo en sentido horario</b>'],
    ['Añadir / quitar nodo', 'Solo se mueve <b>~1/N</b> de las claves (las vecinas); el resto se queda donde estaba'],
    ['Virtual nodes', 'Cada nodo físico ocupa <b>M posiciones</b> en el anillo → distribución uniforme y menos hotspots (150 vnodes × 4 nodos = 600 puntos)'],
    ['Quién', 'Cassandra (token ring + vnodes) · Dynamo (pionero) · Redis Cluster (16384 slots) · Kafka']
  ],
  quiz: [
    { q: 'Tienes 4 nodos con hash consistente y añades un 5.º. ¿Aproximadamente qué fracción de claves se mueve?', o: ['Todas', '~1/5', 'La mitad', 'Ninguna'], a: 1, why: 'Solo las claves entre el predecesor y el nuevo nodo cambian de dueño: ~1/N.' },
    { q: '¿Qué problema resuelven los <b>virtual nodes</b>?', o: ['El split-brain', 'La distribución desigual cuando los nodos quedan agrupados en una zona del anillo', 'Las consultas por rango', 'La latencia de red'], a: 1, why: 'Más puntos por nodo físico → el anillo queda mejor repartido.' }
  ]
});

/* ---------------- 1.3 Replicación ---------------- */
T6.stations.push({
  id: 'replicacion', s: 1, title: 'Replicación: topologías y sincronía', nodes: ['Replicación'], src: 'T6.1.3 – T6.1.4',
  one: 'La replicación guarda <u>copias iguales</u> en varios nodos. Hay que decidir quién acepta escrituras (topología) y cuándo se confirma al cliente (sincronía).',
  oneSub: 'Primary/replica = one writer. Peer-to-peer = anyone writes. Sync = wait for ACKs (safe, slow). Async = reply now (fast, can lose data).',
  body: () => `<div class="sim" data-sim="topo"><div class="sim-ctrl">${segHTML('topo', [['pr', 'Primario / Réplica'], ['p2p', 'Peer-to-peer']], 'pr')}</div><div class="tsvg"></div><div class="cap"></div></div>
  <div class="blk"><h4>Síncrona vs asíncrona</h4><div class="sim" data-sim="sync">
    <div class="sim-ctrl">${segHTML('mode', [['sync', 'Síncrona'], ['async', 'Asíncrona'], ['semi', 'Semi-síncrona']], 'sync')}
      <span class="lbl" style="margin-left:auto">Vista</span>${segHTML('view', [['seq', 'Secuencia'], ['net', 'Nodos']], 'seq')}</div>
    <div class="seq"></div><div class="cap"></div><div class="bar"></div></div></div>
  <div class="blk">${T6.tables.sync}</div>
  <div class="analog">Síncrono = burofax con acuse de recibo: no te libras hasta que el receptor confirma. Asíncrono = mandar un email y suponer que llegará.</div>
  <div class="blk"><h4>Redis vs MongoDB vs Cassandra</h4>
    <div class="grid3" style="margin-bottom:12px">
      <div class="kc"><h5>Redis</h5><p>Primario / Réplica (async). Solo escribe el primario.</p>${Anim.redisTopo()}</div>
      <div class="kc"><h5>MongoDB</h5><p>Replica Set: primario + réplicas. Elección interna si cae.</p>${Anim.mongoTopo()}</div>
      <div class="kc"><h5>Cassandra</h5><p>Peer-to-peer, sin primario. Cualquier nodo coordina.</p>${Anim.cassandraTopo()}</div>
    </div>${T6.tables.replDB}</div>
  <div class="blk">${dragSortHTML([['Redis', 'Primario / Réplica'], ['MongoDB', 'Primario / Réplica'], ['MySQL', 'Primario / Réplica'], ['Cassandra', 'Peer-to-peer']], ['Primario / Réplica', 'Peer-to-peer'], 'Arrastra cada base de datos a su topología')}</div>
  <div class="grid3 blk">
    <div class="kc"><h5>Redis</h5><pre><span class="c"># réplica: redis.conf</span>
replicaof 127.0.0.1 6379
<span class="c"># verificar</span>
INFO replication
<span class="c"># role:master/slave · master_link_status:up</span></pre></div>
    <div class="kc"><h5>MongoDB</h5><pre>mongosh "mongodb://mongo1,mongo2,
  mongo3/?replicaSet=rs-tienda"
rs.status()  <span class="c">// quién es primario</span></pre></div>
    <div class="kc"><h5>Cassandra</h5><pre>CREATE KEYSPACE tienda WITH replication = {
 'class': 'NetworkTopologyStrategy',
 'europa': 3, 'america': 2, 'asia': 2 };</pre></div>
  </div>
  <div class="case"><b>Instagram multi-región:</b> replica entre US-East, US-West y Europa de forma asíncrona, con <code>w:majority</code> (la escritura se confirma cuando la mayoría de réplicas la tiene).</div>`,
  mount(root) {
    Anim.mount(root);
    const t = $('[data-sim=topo]', root);
    const drawT = m => {
      let s = '<svg viewBox="0 0 640 210"><defs><marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--acc)"/></marker></defs>';
      if (m === 'pr') {
        s += `<text x="50" y="108" font-size="13" text-anchor="middle" font-weight="700">✍ Escrituras</text><line x1="92" y1="104" x2="226" y2="104" stroke="var(--acc)" stroke-width="3" marker-end="url(#ar2)"/>
          <circle cx="270" cy="104" r="40" fill="var(--accl)" stroke="var(--acc)" stroke-width="3"/><text x="270" y="101" text-anchor="middle" font-size="13" font-weight="700">Primario</text><text x="270" y="117" text-anchor="middle" font-size="11" class="t2">lee + escribe</text>`;
        [40, 104, 168].forEach((y, i) => { s += `<line x1="312" y1="104" x2="410" y2="${y}" stroke="var(--line2)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#ar2)"/><circle cx="440" cy="${y}" r="27" class="nd"/><text x="440" y="${y + 4}" text-anchor="middle" font-size="12">Réplica ${i + 1}</text><line x1="468" y1="${y}" x2="540" y2="${y}" stroke="var(--s2)" stroke-width="2"/>`; });
        s += `<text x="590" y="108" font-size="13" text-anchor="middle" font-weight="700">👁 Lecturas</text>`;
      } else {
        const P = [[320, 40], [440, 150], [200, 150]];
        P.forEach(([x, y], i) => P.forEach(([x2, y2], j) => { if (j > i) s += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="var(--acc)" stroke-width="2.5"/>`; }));
        P.forEach(([x, y], i) => { s += `<circle cx="${x}" cy="${y}" r="32" fill="var(--accl)" stroke="var(--acc)" stroke-width="3"/><text x="${x}" y="${y + 1}" text-anchor="middle" font-size="12" font-weight="700">Nodo ${i + 1}</text><text x="${x}" y="${y + 15}" text-anchor="middle" font-size="10" class="t2">R + W</text>`; });
        s += `<text x="70" y="70" font-size="13" font-weight="700">✍👁 Cualquiera</text><text x="70" y="88" font-size="12" class="t2">acepta lecturas</text><text x="70" y="104" font-size="12" class="t2">y escrituras</text>`;
      }
      if (m === 'pr') { s += svgFlow(92, 104, 226, 104, 'var(--blue)', 0);
        [40, 104, 168].forEach((y, i) => { s += svgFlow(312, 104, 410, y, 'var(--acc)', .7 + i * .08) + svgFlow(470, y, 540, y, 'var(--s2)', 1.5 + i * .25, 2.4, .4); }); }
      else { const P = [[320, 40], [440, 150], [200, 150]]; let d = 0;
        P.forEach(([x, y], i) => P.forEach(([x2, y2], j) => { if (i !== j) { s += svgFlow(x, y, x2, y2, 'var(--acc)', d, 3, .8); d += .5; } })); }
      sfx('whoosh');
      $('.tsvg', t).innerHTML = s + '</svg>';
      $('.cap', t).innerHTML = m === 'pr' ? '<b>Primario/Réplica:</b> un nodo acepta escrituras y las réplicas solo lecturas. Es el modelo clásico de MySQL, MongoDB y Redis. ✔ simple, escala lecturas · ✘ punto único de escritura → necesita failover.'
        : '<b>Peer-to-peer:</b> todos los nodos son iguales y cualquiera lee y escribe. Es el modelo de Cassandra. ✔ sin punto único de fallo, multi-región · ✘ conflictos y concurrencia más compleja.';
    };
    onSeg(t, 'topo', drawT); drawT('pr');

    const sy = $('[data-sim=sync]', root); const L = ['Cliente', 'Primario', 'Réplica 1', 'Réplica 2'];
    const S = {
      sync: { m: [{ f: 0, t: 1, l: 'SET x = 5', s: 0 }, { f: 1, t: 2, l: 'replicar x=5', s: 1 }, { f: 1, t: 3, l: 'replicar x=5', s: 1 }, { f: 2, t: 1, l: 'ACK', s: 2 }, { f: 3, t: 1, l: 'ACK', s: 2 }, { f: 1, t: 0, l: 'OK (tras TODOS los ACK)', s: 3, c: 'ok' }, { f: 1, l: '💥 primario cae', s: 4, c: 'bad' }, { f: 2, l: 'promovida · x = 5 ✓', s: 4, c: 'ok' }],
        st: [['', 'x=4', 'x=4', 'x=4'], ['', 'x=5', 'x=4', 'x=4'], ['', 'x=5', 'x=5', 'x=5'], ['✓ OK', 'x=5', 'x=5', 'x=5'], ['✓', '💀', 'x=5 (líder)', 'x=5']],
        c: ['El cliente escribe en el primario.', 'El primario envía el cambio a <b>todas</b> las réplicas y <b>espera</b>.', 'Las réplicas confirman (ACK).', 'Solo ahora responde OK al cliente. Por eso la <b>latencia es alta</b>: hay que esperar a la réplica más lenta.', '💥 El primario cae. Las réplicas ya tienen x=5, así que se promueve una y <b>no se pierde nada</b>.'] },
      async: { pend: { from: 1, to: 2 }, m: [{ f: 0, t: 1, l: 'SET x = 5', s: 0 }, { f: 1, t: 0, l: 'OK inmediato', s: 1, c: 'ok' }, { f: 1, l: '💥 cae ANTES de replicar', s: 2, c: 'bad' }, { f: 2, l: 'promovida · x = 4 ✗', s: 3, c: 'bad' }, { f: 0, t: 2, l: 'GET x → 4 (¡perdido!)', s: 3, c: 'bad' }],
        st: [['', 'x=5', 'x=4', 'x=4'], ['✓ OK', 'x=5', 'x=4', 'x=4'], ['✓ OK', '💀 x=5', 'x=4', 'x=4'], ['😱', '💀', 'x=4 (líder)', 'x=4']],
        c: ['El cliente escribe en el primario.', 'El primario responde OK <b>sin esperar</b> a las réplicas: latencia baja. Las réplicas se actualizarían «después».', '💥 Pero el primario cae antes de replicar…', 'Se promueve una réplica que todavía tiene x=4. La escritura confirmada <b>se ha perdido</b>: es el riesgo del modo asíncrono.'] },
      semi: { m: [{ f: 0, t: 1, l: 'SET x = 5', s: 0 }, { f: 1, t: 2, l: 'replicar (síncrono)', s: 1 }, { f: 1, t: 3, l: 'replicar (async)', s: 1, d: 1 }, { f: 2, t: 1, l: 'ACK', s: 2 }, { f: 1, t: 0, l: 'OK (tras 1 ACK)', s: 3, c: 'ok' }, { f: 1, l: '💥 primario cae', s: 4, c: 'bad' }, { f: 2, l: 'promovida · x = 5 ✓', s: 4, c: 'ok' }],
        st: [['', 'x=5', 'x=4', 'x=4'], ['', 'x=5', 'x=5', 'x=4…'], ['', 'x=5', 'x=5', 'x=4…'], ['✓ OK', 'x=5', 'x=5', 'x=5?'], ['✓', '💀', 'x=5 (líder)', 'se pone al día']],
        c: ['El cliente escribe.', 'Replica de forma <b>síncrona</b> a ≥1 réplica y <b>asíncrona</b> al resto.', 'Basta con el ACK de la réplica síncrona…', '…para responder OK. Latencia media.', '💥 Si el primario cae, la réplica síncrona tiene el dato: es un compromiso entre seguridad y latencia (MySQL semi-sync).'] }
    };
    let mode = 'sync', view = 'seq', cur = 0, stp;
    const draw = i => { cur = i; const d = S[mode]; $('.seq', sy).innerHTML = (view === 'net' ? netSVG : seqSVG)(L, d.m, i, d.st, d.pend); $('.cap', sy).innerHTML = `<b>Paso ${i + 1}.</b> ${d.c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', sy), S[mode].c.length, draw); };
    onSeg(sy, 'mode', v => { mode = v; init(); }); onSeg(sy, 'view', v => { view = v; draw(cur); }); init();
  },
  chuleta: [
    ['Sharding vs replicación', 'Sharding = <b>distintos</b> datos por nodo · Replicación = <b>copias iguales</b> (tolerancia a fallos)'],
    ['Primario/Réplica', 'Solo el primario escribe; las réplicas leen. Simple pero con <b>punto único de escritura</b> (failover). MySQL, MongoDB, Redis'],
    ['Peer-to-peer', 'Todos iguales, cualquiera lee/escribe, <b>sin SPOF</b>, más complejo (conflictos). Cassandra'],
    ['Síncrona', 'Espera los ACK → consistencia fuerte · latencia alta · pérdida baja → finanzas'],
    ['Asíncrona', 'Responde ya → eventual · latencia baja · <b>pérdida si cae antes de replicar</b> → logs, métricas'],
    ['Semi-síncrona', '≥1 réplica síncrona + resto async → compromiso (MySQL semi-sync)'],
    ['Redis', 'Primario/réplica async; failover con <b>Sentinel</b>; <code>replicaof</code>, <code>INFO replication</code>'],
    ['MongoDB', '<b>Replica Set</b>, elección automática, read/write concern; <code>rs.status()</code>'],
    ['Cassandra', 'P2P + <b>gossip</b>; <code>NetworkTopologyStrategy</code> = réplicas por datacenter; ONE/QUORUM/ALL']
  ],
  quiz: [
    { q: 'El primario confirma la escritura al cliente y cae 5 ms después, antes de enviarla a las réplicas. ¿Qué modo de replicación tenía?', o: ['Síncrona', 'Asíncrona', 'Semi-síncrona', 'Peer-to-peer'], a: 1, why: 'Solo en asíncrono se confirma antes de replicar, y por eso se puede perder una escritura confirmada.' },
    { q: '¿Qué base de datos detecta fallos mediante un componente <b>externo</b> (Sentinel)?', o: ['Redis', 'MongoDB', 'Cassandra', 'Ninguna'], a: 0, why: 'MongoDB hace una elección interna y Cassandra usa gossip.' },
    { q: 'En Cassandra, <code>{\'class\':\'NetworkTopologyStrategy\', \'europa\':3, \'asia\':2}</code> significa…', o: ['3 shards en Europa', '3 réplicas en el datacenter «europa» y 2 en «asia»', 'Consistencia QUORUM de 3', '3 nodos primarios'], a: 1, why: 'El factor de replicación se define por datacenter en el keyspace.' }
  ]
});

/* ---------------- 1.4 Gossip / Raft / Split-brain ---------------- */
/* a, b = node [state, label]; w = write from a node to storage; kill = STONITH shot */
const FENCE = {
  ft: [
    { a: ['lead', 'líder · token 41'], b: ['idle', 'seguidor'], tok: '—', tokNew: '41', w: { from: 'a', label: '41', ok: true }, c: '<b>A</b> es líder con el <b>token 41</b>. El almacenamiento acepta su escritura y recuerda el token más alto visto.' },
    { a: ['pause', 'pausa larga (GC)'], b: ['idle', 'seguidor'], tok: '41', c: '<b>A se congela</b> (pausa de GC o partición). El clúster cree que ha muerto.' },
    { a: ['pause', 'sigue en pausa'], b: ['lead', 'líder · token 42'], tok: '41', tokNew: '42', w: { from: 'b', label: '42', ok: true }, fx: 'ok', c: '<b>B</b> es elegido líder y recibe un token <b>mayor: 42</b>. Escribe y el almacenamiento actualiza el máximo.' },
    { a: ['zombie', 'cree ser líder (41)'], b: ['lead', 'líder · token 42'], tok: '42', w: { from: 'a', label: '41', ok: false }, fx: 'bad', c: '<b>A revive</b> y escribe con su token viejo: <b>41 &lt; 42 → rechazado</b>. Los datos no se corrompen.' }
  ],
  stn: [
    { a: ['lead', 'líder'], b: ['idle', 'reserva'], w: { from: 'a', label: 'W', ok: true }, c: '<b>A</b> es el líder y escribe. <b>Pacemaker</b> vigila el clúster.' },
    { a: ['pause', '¿vivo? no responde'], b: ['idle', 'reserva'], c: '<b>A deja de responder.</b> Podría estar muerto… o solo lento y seguir escribiendo. No se puede saber.' },
    { a: ['dead', 'apagado'], b: ['idle', 'esperando'], kill: true, fx: 'crash', c: '<b>«Shoot The Other Node In The Head»</b>: antes de promover a nadie, Pacemaker <b>corta la corriente</b> (o aísla) a A.' },
    { a: ['dead', 'apagado'], b: ['lead', 'nuevo líder'], w: { from: 'b', label: 'W', ok: true }, fx: 'win', c: 'Solo con A <b>confirmado fuera</b> se promueve <b>B</b>. Es imposible que haya dos líderes escribiendo.' }
  ]
};
function fenceSVG(kind, st) {
  const P = { a: [110, 90], b: [530, 90] }, foot = { a: 262, b: 378 };
  const C = { lead: ['var(--okl)', 'var(--ok)', '👑'], idle: ['var(--panel)', 'var(--line2)', ''], pause: ['var(--warnl)', 'var(--warn)', '⏳'], zombie: ['var(--warnl)', 'var(--warn)', '🧟'], dead: ['var(--badl)', 'var(--bad)', '💀'] };
  const t = (x, y, s, o = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${o}>${s}</text>`;
  const late = (at, inner) => `<g opacity="0"><set attributeName="opacity" to="1" begin="${at}s" fill="freeze"/>${inner}</g>`;
  let s = '<svg viewBox="0 0 640 300">';
  ['a', 'b'].forEach(n => { const [x, y] = P[n], cut = st[n][0] === 'dead';
    s += `<line x1="${x}" y1="${y + 38}" x2="${foot[n]}" y2="220" stroke="${cut ? 'var(--bad)' : 'var(--line2)'}" stroke-width="2.5" stroke-dasharray="6 5"/>`;
    if (cut) s += t((x + foot[n]) / 2, 183, '✕', 'font-size="28" font-weight="800" style="fill:var(--bad)"'); });
  ['a', 'b'].forEach(n => { const [x, y] = P[n], [f, sk, ic] = C[st[n][0]];
    s += `<circle cx="${x}" cy="${y}" r="38" fill="${f}" stroke="${sk}" stroke-width="3.5"/>` + t(x, y + 8, n.toUpperCase(), 'font-size="22" font-weight="800"') +
      (ic ? t(x, y - 46, ic, 'font-size="22"') : '') + t(x, y + 58, st[n][1], `font-size="13" font-weight="700" style="fill:${st[n][0] === 'idle' ? 'var(--ink3)' : sk}"`); });
  s += `<rect x="240" y="220" width="160" height="66" rx="12" fill="var(--panel)" stroke="var(--line2)" stroke-width="3">${st.w && !st.w.ok ? '<set attributeName="stroke" to="var(--bad)" begin=".9s" fill="freeze"/>' : ''}</rect>` + t(320, 244, '🗄 Almacenamiento', 'font-size="13" font-weight="700"');
  if (kind === 'ft') {
    const max = (v, o = '') => t(320, 270, 'máx. token: ' + v, `font-size="14" font-weight="700" font-family="monospace" ${o}`);
    s += st.tokNew ? `<g>${max(st.tok)}<set attributeName="opacity" to="0" begin="1s" fill="freeze"/></g>` + late(1, max(st.tokNew, 'style="fill:var(--ok)"')) + svgPulse(320, 253, 'var(--ok)', 34, 1) : max(st.tok);
  } else {
    s += t(320, 270, 'datos compartidos', 'font-size="12" class="t2"') +
      '<rect x="255" y="16" width="130" height="40" rx="10" fill="var(--accl)" stroke="var(--acc)" stroke-width="2.5"/>' + t(320, 41, 'Pacemaker', 'font-size="14" font-weight="700"');
  }
  if (st.kill) s += '<path d="M255,40 L200,46 L214,62 L148,76" fill="none" stroke="var(--bad)" stroke-width="5" stroke-linejoin="round" stroke-dasharray="150" stroke-dashoffset="150"><animate attributeName="stroke-dashoffset" from="150" to="0" begin=".2s" dur=".45s" fill="freeze"/><animate attributeName="opacity" values="1;.2;1;.2;1" begin=".65s" dur=".8s" fill="freeze"/></path>' +
    svgPulse(110, 90, 'var(--bad)', 40, .65) + svgPulse(110, 90, 'var(--bad)', 40, 1.1) + t(198, 24, 'STONITH ⚡', 'font-size="14" font-weight="800" style="fill:var(--bad)"');
  if (st.w) { const [x, y] = P[st.w.from], x2 = foot[st.w.from], y0 = y + 38, ok = st.w.ok;
    const path = ok ? `M${x},${y0} L${x2},220` : `M${x},${y0} L${x2 - 22},203 L${(x + x2) / 2},${(y0 + 220) / 2}`;
    s += `<g opacity="0"><set attributeName="opacity" to="1" begin=".15s" fill="freeze"/><animateMotion path="${path}" begin=".15s" dur="${ok ? .85 : 1.5}s" fill="freeze"/>
      <rect x="-19" y="-13" width="38" height="26" rx="8" fill="${ok ? 'var(--ok)' : 'var(--warn)'}">${ok ? '' : '<set attributeName="fill" to="var(--bad)" begin=".9s" fill="freeze"/>'}</rect>${t(0, 5, st.w.label, 'font-size="14" font-weight="800" style="fill:#fff"')}</g>`;
    if (!ok) s += svgPulse(x2 - 22, 203, 'var(--bad)', 16, .9) + late(.95, t(320, 196, '✕ RECHAZADO', 'font-size="17" font-weight="800" style="fill:var(--bad)"'));
  }
  return s + '</svg>';
}

T6.stations.push({
  id: 'consenso', s: 1, title: 'Gossip, Raft y split-brain', nodes: ['Gossip / Raft', 'Split-brain'], src: 'T6.1.3',
  one: 'Gossip <u>propaga estado y detecta fallos</u>. Raft <u>pone de acuerdo</u> a los nodos sobre una secuencia de operaciones. El quórum evita tener dos líderes.',
  oneSub: 'Gossip = rumours spread randomly (eventually everyone knows). Raft = elect one leader by majority vote, commit when a majority confirms.',
  body: () => `<div class="sim-ctrl">${segHTML('cs', [['g', 'Gossip'], ['r', 'Raft'], ['sb', 'Split-brain']], 'g')}</div>
  <div class="sim" data-sim="gossip"><div class="sim-ctrl"><button class="btn sm pri" data-a="round">Siguiente ronda</button><button class="btn sm" data-a="auto">▶ Auto</button><button class="btn sm ghost" data-a="reset">⟲</button><span class="lbl">Haz clic en un nodo para tumbarlo 💀</span></div>
    <div class="grid2" style="align-items:center"><div class="gsvg"></div><div class="cap"></div></div></div>
  <div class="sim hide" data-sim="raft"><div class="rsvg"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="sim hide" data-sim="sb"><div class="sim-ctrl"><span class="lbl">Nodos</span>${segHTML('n', [['4', '4'], ['5', '5'], ['7', '7']], '5')}
    ${segHTML('q', [['no', 'Sin quórum'], ['si', 'Con quórum (mayoría)']], 'no')}<span class="lbl">Arrastra la línea roja ↔</span></div><div class="sbv"></div><div class="verdict"></div></div>
  <div class="sim hide" data-sim="ft"><div class="fsvg"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="sim hide" data-sim="stn"><div class="fsvg"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="grid3 blk">
    <div class="kc"><h5>Quórum</h5><p>Toda operación necesita la mayoría <code>⌊N/2⌋+1</code>. Un grupo sin mayoría no puede escribir.</p></div>
    <div class="kc clk" data-fx="ft" role="button" tabindex="0"><h5>Fencing tokens <span>▶ ver</span></h5><p>Cada liderato recibe un token monótonamente creciente. Si el líder viejo escribe con un token obsoleto, se rechaza.</p></div>
    <div class="kc clk" data-fx="stn" role="button" tabindex="0"><h5>STONITH <span>▶ ver</span></h5><p>«Shoot The Other Node In The Head»: se apaga o aísla físicamente el nodo viejo antes de que tome el control el nuevo (Pacemaker).</p></div>
  </div>
  <div class="case"><b>Redis Sentinel:</b> usa quórum (solo la mayoría de sentinels puede promover un maestro). Además, el maestro viejo se configura con <code>min-replicas-to-write</code> para que deje de aceptar escrituras si pierde réplicas.</div>`,
  mount(root) {
    const views = { g: $('[data-sim=gossip]', root), r: $('[data-sim=raft]', root), sb: $('[data-sim=sb]', root), ft: $('[data-sim=ft]', root), stn: $('[data-sim=stn]', root) };
    const cards = $$('[data-fx]', root); let play = null;
    const stopPlay = () => { clearInterval(play); play = null; };
    const show = v => { stopPlay(); Object.entries(views).forEach(([k, el]) => el.classList.toggle('hide', k !== v)); cards.forEach(c => c.classList.toggle('on', c.dataset.fx === v)); };
    onSeg(root, 'cs', show);

    /* fencing tokens / STONITH: click a card -> auto-playing scene above */
    ['ft', 'stn'].forEach(k => {
      const el = views[k], card = cards.find(c => c.dataset.fx === k); let ready = false;
      const ctl = stepper($('.bar', el), FENCE[k].length, i => { const st = FENCE[k][i];
        $('.fsvg', el).innerHTML = fenceSVG(k, st); $('.cap', el).innerHTML = `<b>Paso ${i + 1}.</b> ${st.c}`;
        if (ready) { sfx('send'); if (st.fx) setTimeout(() => sfx(st.fx), 900); } });
      $('.bar', el).addEventListener('click', stopPlay);
      const start = () => { show(k); ready = true; let i = 0; ctl.go(0); $$('[data-seg=cs] button', root).forEach(b => b.classList.remove('on'));
        play = setInterval(() => { if (!el.isConnected) return stopPlay(); ctl.go(++i); if (i >= FENCE[k].length - 1) stopPlay(); }, 2800);
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
      card.addEventListener('click', start);
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } });
    });

    /* gossip */
    const g = views.g, NN = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    let know, round, dead, miss, links, fresh, auto = null;
    const pos = i => { const a = i / 8 * 2 * Math.PI - Math.PI / 2; return [150 + 112 * Math.cos(a), 140 + 112 * Math.sin(a)]; };
    const drawG = msg => {
      let s = '<svg viewBox="0 0 300 280" style="cursor:pointer">';
      links.forEach(([a, b], i) => { const [x1, y1] = pos(a), [x2, y2] = pos(b); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--acc)" stroke-width="2" stroke-dasharray="4 4" opacity=".45"/>` + svgPacket(x1, y1, x2, y2, 'var(--acc)', i * .06, .55, 6); });
      NN.forEach((n, i) => { const [x, y] = pos(i); const isDead = dead === n; const m = miss[n] || 0, nw = fresh.has(n);
        const fill = isDead ? 'var(--badl)' : know.has(n) ? 'var(--accl)' : 'var(--panel)';
        const stroke = isDead ? 'var(--bad)' : know.has(n) ? 'var(--acc)' : 'var(--line2)';
        s += `<g data-node="${n}"><circle cx="${x}" cy="${y}" r="22" fill="${nw ? 'var(--panel)' : fill}" stroke="${nw ? 'var(--line2)' : stroke}" stroke-width="3">${nw ? `<set attributeName="fill" to="var(--accl)" begin=".6s" fill="freeze"/><set attributeName="stroke" to="var(--acc)" begin=".6s" fill="freeze"/>` : ''}</circle>
          <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15" font-weight="700">${isDead ? '💀' : n}</text></g>`;
        if (nw) s += svgPulse(x, y, 'var(--acc)', 22, .6);
        if (dead && !isDead && i % 2 === 0) s += `<text x="${x}" y="${y + 37}" text-anchor="middle" font-size="9.5" class="t2">${m >= 5 ? dead + ': muerto' : m >= 3 ? dead + ': sospechoso' : dead + ' sin noticias: ' + m}</text>`; });
      $('.gsvg', g).innerHTML = s + '</svg>'; $('.cap', g).innerHTML = msg;
    };
    const stopAuto = () => { clearInterval(auto); auto = null; $('[data-a=auto]', g).textContent = '▶ Auto'; };
    const reset = () => { stopAuto(); know = new Set(['A']); round = 0; dead = null; miss = {}; links = []; fresh = new Set(); drawG('Ronda 0: solo <b>A</b> conoce la novedad («carga de A = 80 %»). En cada ronda, cada nodo que la conoce se la cuenta a <b>un nodo al azar</b>.'); };
    const doRound = () => { if (!g.isConnected) return stopAuto();
      round++; links = []; fresh = new Set(); const alive = NN.filter(n => n !== dead);
      [...know].filter(n => n !== dead).forEach(n => { const others = alive.filter(x => x !== n); const t = others[Math.floor(Math.random() * others.length)]; links.push([NN.indexOf(n), NN.indexOf(t)]); if (!know.has(t)) fresh.add(t); know.add(t); });
      if (dead) alive.forEach(n => miss[n] = (miss[n] || 0) + 1);
      const k = [...know].filter(n => n !== dead).length, all = k === alive.length;
      let m = `Ronda ${round}: <b>${k}/${alive.length}</b> nodos vivos conocen la novedad. `;
      m += all ? '✅ <b>Todos lo saben</b> sin coordinador central: es consistencia <b>eventual</b> (con unas rondas de retraso).' : 'Se propaga como un rumor y crece de forma exponencial.';
      if (dead) { const mm = miss[alive[0]]; m += mm >= 5 ? ` 💀 Tras varias rondas sin respuesta, ${dead} queda <b>marcado como muerto</b> y otros asumen sus réplicas.` : mm >= 3 ? ` ⚠ ${dead} lleva ≥3 rondas sin responder → <b>sospechoso</b>.` : ''; }
      drawG(m); sfx('send'); if (fresh.size) setTimeout(() => sfx('pop'), 600);
      if (all && !dead) { setTimeout(() => sfx('win'), 800); stopAuto(); }
      if (dead && miss[alive[0]] >= 5 && all) stopAuto();
    };
    g.addEventListener('click', e => {
      const nd = e.target.closest('[data-node]');
      if (nd) { const n = nd.dataset.node; dead = dead === n ? null : n; miss = {}; if (dead) know.delete(dead); links = []; fresh = new Set(); sfx(dead ? 'crash' : 'ok');
        return drawG(dead ? `${dead} ha caído: ya no envía heartbeats. Sigue con las rondas: los demás cuentan las rondas sin noticias de ${dead}.` : `${n} ha vuelto.`); }
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'reset') return reset();
      if (a === 'auto') { if (auto) return stopAuto(); e.target.textContent = '⏸ Pausa'; doRound(); auto = setInterval(doRound, 1300); return; }
      doRound();
    });
    reset();

    /* raft */
    const r = views.r; const RN = ['A', 'B', 'C', 'D', 'E'];
    const rp = i => { const a = i / 5 * 2 * Math.PI - Math.PI / 2; return [320 + 115 * Math.cos(a), 150 + 115 * Math.sin(a)]; };
    const RS = [
      { ro: 'LFFFF', t: '11111', lg: ['', '', '', '', ''], msg: [[0, 1], [0, 2], [0, 3], [0, 4]], ml: 'heartbeat', c: '<b>Estado normal.</b> A es <b>Leader</b> (term 1) y envía <b>heartbeats</b> periódicos (AppendEntries vacíos) a los followers para mantener su autoridad.' },
      { ro: 'XFFFF', t: '11111', lg: ['', '', '', '', ''], msg: [], fx: 'crash', c: '💥 <b>El líder A cae.</b> Los followers dejan de recibir heartbeats y cada uno tiene un timeout aleatorio.' },
      { ro: 'XFCFF', t: '11211', lg: ['', '', '', '', ''], msg: [[2, 1], [2, 3], [2, 4], [2, 0]], ml: 'RequestVote(term=2)', c: 'El timeout de <b>C</b> expira primero → <b>incrementa su term (2)</b>, pasa a <b>Candidate</b>, se vota a sí mismo y pide votos con <b>RequestVote</b>.' },
      { ro: 'XFLFF', t: '12222', lg: ['', '', '', '', ''], msg: [[1, 2], [3, 2], [4, 2]], ml: 'VoteGranted', fx: 'win', c: 'B, D y E responden <b>VoteGranted</b>. C tiene 4/5 votos ≥ <b>mayoría (3)</b> → es el nuevo <b>Leader</b> del term 2. Recuperado en segundos.' },
      { ro: 'XFLFF', t: '12222', lg: ['', '', 'x=7 (pend.)', '', ''], msg: [], fx: 'pop', c: 'Un cliente escribe <code>x=7</code>. C la añade a su <b>log local</b>, pero todavía <b>no está comprometida</b>.' },
      { ro: 'XFLFF', t: '12222', lg: ['', 'x=7 (pend.)', 'x=7 (pend.)', 'x=7 (pend.)', 'x=7 (pend.)'], msg: [[2, 1], [2, 3], [2, 4]], ml: 'AppendEntries(x=7)', c: 'C envía la entrada a los followers con <b>AppendEntries</b>.' },
      { ro: 'XFLFF', t: '12222', lg: ['', 'x=7 ✓', 'x=7 ✓', 'x=7 ✓', 'x=7 (pend.)'], msg: [[1, 2], [3, 2]], ml: 'OK', fx: 'ok', c: 'B y D confirman: con C son 3/5, la <b>mayoría</b> → la entrada queda <b>COMMITTED</b> y se responde al cliente. (E puede ir más lento.)' },
      { ro: 'FFLFF', t: '22222', lg: ['x=7 ✓', 'x=7 ✓', 'x=7 ✓', 'x=7 ✓', 'x=7 ✓'], msg: [[2, 0], [2, 4]], ml: 'heartbeat (term 2)', c: 'A vuelve con term 1. Recibe un heartbeat con <b>term 2 &gt; 1</b> → reconoce al nuevo líder, pasa a <b>Follower</b> y se pone al día con el log.' }
    ];
    const RC = { L: ['var(--okl)', 'var(--ok)', 'Leader'], F: ['var(--panel)', 'var(--line2)', 'Follower'], C: ['var(--warnl)', 'var(--warn)', 'Candidate'], X: ['var(--badl)', 'var(--bad)', 'caído'] };
    let lastR = 0;
    const drawR = i => { const st = RS[i], pv = RS[lastR]; lastR = i;
      let s = '<svg viewBox="0 0 640 300">';
      st.msg.forEach(([a, b], k) => { const [x1, y1] = rp(a), [x2, y2] = rp(b); const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
        const sx = x1 + dx / d * 34, sy = y1 + dy / d * 34, ex = x2 - dx / d * 36, ey = y2 - dy / d * 36;
        s += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="var(--acc)" stroke-width="2" stroke-dasharray="4 4" opacity=".45"/>` + svgPacket(sx, sy, ex, ey, 'var(--acc)', k * .08, .6, 7); });
      if (st.ml) s += `<text x="320" y="154" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--acc)">${st.ml}</text>`;
      RN.forEach((n, k) => { const [x, y] = rp(k); const [f, sk, lab] = RC[st.ro[k]];
        if (st.ro[k] === 'L') s += `<circle cx="${x}" cy="${y}" r="31" fill="none" stroke="var(--ok)" stroke-width="2"><animate attributeName="r" values="31;44" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="1.4s" repeatCount="indefinite"/></circle>`;
        if (pv && pv.ro[k] !== st.ro[k]) s += svgPulse(x, y, sk, 31, .15);
        s += `<circle cx="${x}" cy="${y}" r="31" fill="${f}" stroke="${sk}" stroke-width="3"/><text x="${x}" y="${y - 4}" text-anchor="middle" font-size="16" font-weight="800">${st.ro[k] === 'X' ? '💀' : n}</text><text x="${x}" y="${y + 12}" text-anchor="middle" font-size="10">${lab} · t${st.t[k]}</text>`;
        if (st.lg[k]) s += `<text x="${x}" y="${y + (y > 150 ? 46 : -38)}" text-anchor="middle" font-size="11" class="t2" font-family="monospace">${st.lg[k]}</text>`; });
      $('.rsvg', r).innerHTML = s + '</svg>'; $('.cap', r).innerHTML = `<b>Paso ${i + 1}.</b> ${st.c}`;
      if (st.msg.length) sfx('send'); if (st.fx) setTimeout(() => sfx(st.fx), st.msg.length ? 550 : 0); };
    stepper($('.bar', r), RS.length, drawR);

    /* split brain: drag the partition line */
    const sb = views.sb; let N = 5, K = 3, Q = 'no', lastState = '';
    const W = 640, nx = j => 60 + j * (W - 120) / (N - 1);
    const drawSB = () => {
      K = clamp(K, 1, N - 1);
      const maj = Math.floor(N / 2) + 1, sides = [K, N - K], can = sides.map(c => Q === 'no' ? c >= 1 : c >= maj);
      const lx = (nx(K - 1) + nx(K)) / 2;
      let s = `<svg viewBox="0 0 ${W} 190">`;
      [[0, lx], [lx, W]].forEach(([a, b], side) => { s += `<rect x="${a + 6}" y="8" width="${b - a - 12}" height="150" rx="14" fill="${can[side] ? 'var(--okl)' : 'var(--panel2)'}" stroke="${can[side] ? 'var(--ok)' : 'var(--line2)'}" stroke-width="2" style="transition:all .3s"/>
        <text x="${(a + b) / 2}" y="30" text-anchor="middle" font-size="12.5" font-weight="700">${can[side] ? '👑 elige líder · escribe' : '🚫 sin mayoría'}</text>`; });
      for (let j = 0; j < N; j++) { const side = j < K ? 0 : 1, lead = can[side] && (j === 0 || j === K);
        s += `<circle cx="${nx(j)}" cy="92" r="19" fill="${lead ? 'var(--ok)' : 'var(--panel)'}" stroke="var(--line2)" stroke-width="2"/><text x="${nx(j)}" y="97" text-anchor="middle" font-size="13" font-weight="700" ${lead ? 'style="fill:#fff"' : ''}>${String.fromCharCode(65 + j)}</text>`;
        if (lead) s += `<text x="${nx(j)}" y="66" text-anchor="middle" font-size="16">👑</text>`; }
      s += `<g class="drag-handle"><rect x="${lx - 16}" y="0" width="32" height="190" fill="transparent"/><line x1="${lx}" y1="0" x2="${lx}" y2="170" stroke="var(--bad)" stroke-width="4" stroke-dasharray="10 6"/>
        <circle cx="${lx}" cy="172" r="11" fill="var(--bad)"/><text x="${lx}" y="176.5" text-anchor="middle" font-size="12" style="fill:#fff" font-weight="700">↔</text></g></svg>`;
      $('.sbv', sb).innerHTML = s; const v = $('.verdict', sb); let state;
      if (can[0] && can[1]) { state = 'bad'; v.className = 'verdict bad'; v.innerHTML = '⚠ <b>SPLIT-BRAIN:</b> dos líderes aceptan escrituras distintas a la vez → los datos divergen de forma irreconciliable. Activa el quórum.'; }
      else if (!can[0] && !can[1]) { state = 'mid'; v.className = 'verdict mid'; v.innerHTML = `Ningún lado tiene mayoría (${maj} de ${N}), así que nadie escribe: el sistema queda <b>no disponible</b> pero <b>consistente</b>. Por eso los clústeres suelen tener un número <b>impar</b> de nodos.`; }
      else { state = 'ok'; v.className = 'verdict ok'; v.innerHTML = `✓ Solo el lado con mayoría (≥ ${maj} = ⌊${N}/2⌋+1) elige líder. El otro no puede escribir, así que <b>nunca hay dos líderes</b>.`; }
      if (state !== lastState) { sfx(state === 'bad' ? 'bad' : state === 'ok' ? 'ok' : 'lock'); lastState = state; }
    };
    let dragging = false;
    const sbMove = e => { const x = svgPoint($('svg', sb), e).x; const k = clamp(Math.round((x - 60) / ((W - 120) / (N - 1)) + .5), 1, N - 1); if (k !== K) { K = k; sfx('tick'); drawSB(); } };
    sb.addEventListener('pointerdown', e => { if (!e.target.closest('.sbv svg')) return; dragging = true; sbMove(e); });
    addEventListener('pointermove', e => { if (dragging) sbMove(e); });
    addEventListener('pointerup', () => { dragging = false; });
    onSeg(sb, 'n', v => { N = +v; K = Math.min(K, N - 1); drawSB(); }); onSeg(sb, 'q', v => { Q = v; drawSB(); });
    drawSB();
  },
  chuleta: [
    ['Gossip', 'Cada ~1 s un nodo elige otro <b>al azar</b> y le pasa su estado (heartbeat, carga). Tras N rondas todos tienen la vista del clúster'],
    ['Gossip: propiedades', '✔ descentralizado, tolerante a fallos, eventualmente consistente · ✘ consume ancho de banda constante, la detección no es instantánea'],
    ['Detección de fallos', 'Sin respuesta durante varias rondas (p. ej. 3) → <b>sospechoso</b> → <b>muerto</b>; otros asumen sus réplicas'],
    ['Quién usa gossip', 'Cassandra (principal), Consul, Redis Cluster (ping/pong)'],
    ['Raft', 'Consenso: que un grupo acuerde una <b>secuencia de operaciones</b>. Roles: <b>Leader / Follower / Candidate</b>'],
    ['Raft: elección', 'Timeout sin heartbeats → <b>term+1</b> → Candidate → <code>RequestVote</code> → con <b>mayoría</b> pasa a Leader'],
    ['Raft: log', 'El líder hace <code>AppendEntries</code> → cuando la <b>mayoría</b> confirma, la entrada queda <b>committed</b>'],
    ['Quién usa Raft', 'etcd, CockroachDB, TiKV; MongoDB usa una elección similar. Raft = alternativa comprensible a Paxos'],
    ['Gossip vs Raft', 'Gossip = propagar estado / detectar fallos · Raft = acuerdo fuerte (consenso)'],
    ['Split-brain', 'Una partición divide el clúster → cada grupo elige líder → <b>2 líderes</b> → divergencia irreconciliable'],
    ['Soluciones', '<b>Quórum</b> (⌊N/2⌋+1) · <b>fencing tokens</b> (monótonos) · <b>STONITH</b> · (tests con Jepsen)']
  ],
  quiz: [
    { q: 'Clúster de 5 nodos con quórum de mayoría. Una partición deja 2 | 3. ¿Qué pasa?', o: ['Ambos lados eligen líder', 'Solo el lado de 3 puede elegir líder y escribir', 'Ningún lado puede escribir', 'El lado de 2 gana por llegar antes'], a: 1, why: 'La mayoría es ⌊5/2⌋+1 = 3, y solo el grupo de 3 la alcanza.' },
    { q: 'En Raft, ¿cuándo se considera <b>committed</b> una entrada del log?', o: ['Cuando el líder la escribe en su log', 'Cuando la mayoría de nodos la confirma', 'Cuando TODOS los nodos la confirman', 'Cuando el cliente la lee'], a: 1, why: 'Basta con la mayoría (el líder incluido); no hace falta esperar a todos.' },
    { q: '¿Qué mecanismo usa principalmente Cassandra para detectar fallos sin coordinador?', o: ['Raft', 'Sentinel', 'Gossip', '2PC'], a: 2, why: 'Gossip: rondas periódicas con un nodo aleatorio.' },
    { q: 'Un líder antiguo «revive» e intenta escribir con un token 41 cuando el actual es 42. Se rechaza. ¿Qué técnica es?', o: ['STONITH', 'Fencing tokens', 'Vector clocks', 'Gossip'], a: 1, why: 'Los fencing tokens son monótonamente crecientes y un token obsoleto se rechaza.' }
  ]
});

/* ---------------- 1.5 IDs distribuidos ---------------- */
T6.stations.push({
  id: 'ids', s: 1, title: 'IDs distribuidos', nodes: ['IDs distribuidos'], src: 'T6.3.4 (en el mapa, Sesión 1)',
  one: 'AUTO_INCREMENT necesita un único nodo que reparta números. Snowflake, UUID v7, ULID o Redis INCR generan IDs únicos sin ese cuello de botella.',
  oneSub: 'Why it lives in session 1: monotonic IDs = shard-key hotspots. Snowflake = time | worker | sequence in 64 bits.',
  body: () => `<div><h4>El punto de partida: AUTO_INCREMENT</h4>
    <p>Cada fila necesita una <b>clave primaria</b> (<i>primary key</i>): un valor único que la identifica. Con <code>AUTO_INCREMENT</code> no la eliges tú: la base de datos guarda un <b>contador por tabla</b> y asigna el siguiente número a cada fila nueva.</p>
    <div class="grid2" style="align-items:center"><pre style="font-size:12px;min-width:0"><span class="k">CREATE TABLE</span> pedidos (
  id      BIGINT <span class="k">AUTO_INCREMENT PRIMARY KEY</span>,
  cliente VARCHAR(50)
);

<span class="c">-- el id no se envía: lo pone la BD</span>
<span class="k">INSERT INTO</span> pedidos (cliente) <span class="k">VALUES</span> (<span class="s">'Ana'</span>);   <span class="c">-- id 1</span>
<span class="k">INSERT INTO</span> pedidos (cliente) <span class="k">VALUES</span> (<span class="s">'Luis'</span>);  <span class="c">-- id 2</span>

<span class="k">SELECT</span> LAST_INSERT_ID();   <span class="c">-- 2</span></pre>
      <div class="kc good"><h5>En un solo servidor funciona muy bien</h5><p>Números cortos, únicos y en orden de creación, sin código extra. Se usan para relacionar tablas (p. ej. <code>lineas.pedido_id → pedidos.id</code>). En PostgreSQL: <code>SERIAL</code> o <code>GENERATED AS IDENTITY</code>.</p></div></div></div>
  <div class="blk"><h4>¿Qué pasa al repartir la tabla en varios nodos?</h4>
    <div class="grid3">
      <div class="kc bad"><h5>A · Cada shard cuenta por su cuenta</h5><p>Shard A crea 1, 2, 3… y Shard B también crea 1, 2, 3… → <b>colisión</b>: dos pedidos distintos con el id 1.</p></div>
      <div class="kc bad"><h5>B · Un nodo reparte los números</h5><p>Ya no hay duplicados, pero <b>cada INSERT</b> de cualquier shard tiene que preguntar antes a ese nodo.</p></div>
      <div class="kc good"><h5>C · Generación distribuida</h5><p>Cada nodo crea IDs que <b>no pueden repetirse</b> en otro, sin preguntar a nadie. Es lo que hacen Snowflake, UUID y ULID.</p></div></div></div>
  <div class="blk"><h4>Por qué AUTO_INCREMENT no escala</h4><div class="grid3">
    <div class="kc bad"><h5>1 · Un solo nodo</h5><p>Si cae, no se puede insertar nada (<b>punto único de fallo</b>). Y su capacidad limita a todo el sistema: <b>cuello de botella</b> (Twitter: 50.000 IDs/s en 1 nodo).</p></div>
    <div class="kc bad"><h5>2 · Secuencial</h5><p>Los ids nuevos son siempre los más altos. Con sharding por rangos, todas las inserciones van al <b>último shard</b> (<i>hotspot</i>) mientras los demás esperan.</p></div>
    <div class="kc bad"><h5>3 · Predecible</h5><p>Si tu pedido es <code>/pedidos/1042</code>, puedes probar <code>1041</code> y, sin control de acceso, ver el de otra persona. También revela cuántos pedidos hay.</p></div></div></div>
  <div class="blk"><h4>Las alternativas, en una frase</h4><div class="grid3">
    <div class="kc"><h5>Snowflake</h5><p>Cada máquina compone el ID con <b>hora + su número de worker + un contador</b>. Corto (64 bits) y ordenable.</p></div>
    <div class="kc"><h5>UUID v4 / v7 · ULID</h5><p>128 bits con tanta aleatoriedad que repetirse es prácticamente imposible. <b>v7 y ULID</b> ponen la hora delante, así que se ordenan.</p></div>
    <div class="kc"><h5>Redis INCR</h5><p>Sigue siendo un <b>contador central</b>, pero en memoria y atómico. Reservar lotes (<code>INCRBY</code>) reduce las llamadas.</p></div></div></div>
  <div class="blk"><h4>Snowflake (64 bits)</h4>
<div class="bits"><div style="width:5%;background:#64748b">1<br><small>signo</small></div><div style="width:52%;background:var(--s1)">41 bits · timestamp (ms)<br><small>~69 años</small></div><div style="width:18%;background:var(--s2)">10 · worker<br><small>1024 nodos</small></div><div style="width:25%;background:var(--s3)">12 · secuencia<br><small>4096 IDs/ms</small></div></div>
    <div class="sim" data-sim="snow" style="margin-top:10px"><div class="sim-ctrl"><span class="lbl">Worker ID</span><input type="number" min="0" max="1023" value="1" style="width:80px">
      <button class="btn sm pri" data-a="1">Generar 1</button><button class="btn sm" data-a="5">Generar 5 en el mismo ms</button></div>
      <div class="bitgrid"></div><div class="tiny t3" style="margin:4px 0 10px">Los 64 bits del último ID (iluminados = 1). Pulsa varias veces: solo cambian los bits de la derecha.</div>
      <div class="tbl"><table><thead><tr><th>ID (decimal)</th><th>timestamp</th><th>worker</th><th>seq</th></tr></thead><tbody></tbody></table></div>
      <div class="cap">El <b>timestamp</b> va primero, así que los IDs salen <b>ordenados por tiempo</b>. En el mismo ms desempata la <b>secuencia</b>.</div></div></div>
  <div class="blk"><h4>UUID v4 · UUID v7 · ULID · YouTube ID</h4><div class="sim" data-sim="uuid">
    <div class="sim-ctrl"><button class="btn sm pri" data-a="gen">Generar</button></div><div class="grid2 out"></div></div></div>
  <div class="blk"><h4>Redis INCR</h4><div class="sim" data-sim="incr"><div class="sim-ctrl"><button class="btn sm" data-a="i"><code>INCR sequence:pedidos</code></button><button class="btn sm" data-a="b"><code>INCRBY sequence:pedidos 100</code></button></div><div class="cap"><code>sequence:pedidos</code> = 0</div></div></div>
  <div class="blk"><h4>Comparativa</h4>${T6.tables.ids}</div>`,
  mount(root) {
    const sn = $('[data-sim=snow]', root); const EPOCH = 1288834974657n; let lastTs = -1n, seq = 0n; const rows = [];
    const gen = w => { let ts = BigInt(Date.now()) - EPOCH; if (ts === lastTs) { seq = (seq + 1n) & 0xFFFn; if (seq === 0n) ts++; } else seq = 0n; lastTs = ts; return { id: (ts << 22n) | (BigInt(w) << 12n) | seq, ts, w, seq }; };
    sn.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; const w = clamp(+$('input', sn).value || 0, 0, 1023);
      for (let i = 0; i < +a; i++) rows.unshift(gen(w)); rows.length = Math.min(rows.length, 8);
      $('tbody', sn).innerHTML = rows.map(r => `<tr><td class="mono">${r.id}</td><td class="mono">${r.ts}</td><td class="mono">${r.w}</td><td class="mono">${r.seq}</td></tr>`).join('');
      drawBits(rows[0].id); sfx(+a > 1 ? 'whoosh' : 'pop'); });
    let prevBits = '';
    const drawBits = id => { const b = id.toString(2).padStart(64, '0');
      $('.bitgrid', sn).innerHTML = [...b].map((c, i) => `<span class="${i === 0 ? 'b0' : i <= 41 ? 'b1' : i <= 51 ? 'b2' : 'b3'}${c === '1' ? ' one' : ''}${prevBits && prevBits[i] !== c ? ' flip' : ''}">${c}</span>`).join(''); prevBits = b; };
    drawBits(0n);

    const uu = $('[data-sim=uuid]', root);
    const rnd = n => crypto.getRandomValues(new Uint8Array(n));
    const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    const fmt = h => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
    const v4 = () => { const b = rnd(16); b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80; return fmt(hex(b)); };
    const v7 = ms => { const b = rnd(16); let t = BigInt(ms); for (let i = 5; i >= 0; i--) { b[i] = Number(t & 0xffn); t >>= 8n; } b[6] = (b[6] & 0x0f) | 0x70; b[8] = (b[8] & 0x3f) | 0x80; return fmt(hex(b)); };
    const CR = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const ulid = ms => { let t = ms, s = ''; for (let i = 0; i < 10; i++) { s = CR[t % 32] + s; t = Math.floor(t / 32); } rnd(16).forEach(x => s += CR[x % 32]); return s; };
    const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const yt = () => { let v = 0n; rnd(8).forEach(x => v = (v << 8n) | BigInt(x)); let s = ''; for (let i = 0; i < 11; i++) { s += B64[Number(v & 63n)]; v >>= 6n; } return s; };
    const sorted = a => a.every((x, i) => i === 0 || a[i - 1] <= x);
    const box = (t, list, note) => `<div class="kc"><h5>${t} ${sorted(list) ? '<span class="yes">· ordenados ✓</span>' : '<span class="no">· desordenados ✗</span>'}</h5><div class="idlist">${list.map(x => `<div>${x}</div>`).join('')}</div><div class="ex">${note}</div></div>`;
    $('[data-a=gen]', uu).addEventListener('click', () => { sfx('pop'); const t0 = Date.now(); const ts = [0, 1, 2, 3, 4, 5].map(i => t0 + i * 1500);
      $('.out', uu).innerHTML = box('UUID v4', ts.map(v4), '128 bits completamente aleatorios → no ordenable. Para IDs genéricos.')
        + box('UUID v7', ts.map(v7), 'Los primeros 48 bits son un timestamp → <b>ordenable</b>. 128 bits (no compacto).')
        + box('ULID', ts.map(ulid), '26 caracteres (Crockford base32): 10 de tiempo + 16 aleatorios → ordenable y legible.')
        + box('YouTube ID', ts.map(yt), '64 bits aleatorios en Base64 URL-safe (11 chars, 64¹¹ = 2⁶⁶) → no predecible, no ordenable.'); });

    const ic = $('[data-sim=incr]', root); let ctr = 0;
    ic.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      sfx(a === 'i' ? 'tick' : 'pop'); if (a === 'i') { ctr++; $('.cap', ic).innerHTML = `<code>INCR</code> → <b>${ctr}</b>. Es atómico (Redis es single-thread), así que dos clientes nunca reciben el mismo número.`; }
      else { const s = ctr + 1; ctr += 100; $('.cap', ic).innerHTML = `<code>INCRBY 100</code> → devuelve <b>${ctr}</b> (el <b>final</b> del rango). El servidor de aplicación se queda el lote ${s}–${ctr} y lo reparte sin volver a llamar a Redis: es más eficiente.`; } });
  },
  chuleta: [
    ['AUTO_INCREMENT ✘', '1 nodo (SPOF y cuello de botella) · secuencial (hotspot) · predecible (seguridad)'],
    ['Snowflake', '<code>[1 signo][41 timestamp ms][10 worker][12 secuencia]</code> = <b>64 bits</b>, ordenable, distribuido (Twitter, Discord)'],
    ['Snowflake: cifras', '41 bits ≈ <b>69 años</b> · 10 bits = <b>1024</b> workers · 12 bits = <b>4096 IDs/ms</b> por worker'],
    ['UUID v4', '128 bits aleatorios → <b>no</b> ordenable · IDs genéricos'],
    ['UUID v7', '128 bits, <b>48 bits de timestamp</b> al principio → ordenable · MongoDB, PostgreSQL moderno'],
    ['ULID', '26 caracteres, ordenable y legible → APIs REST, URLs'],
    ['YouTube ID', '11 caracteres URL-safe, no predecible → URLs públicas'],
    ['Redis INCR', 'Contador atómico para secuencias de negocio; <code>INCRBY n</code> reserva un lote'],
    ['Flickr ticket server', 'Servidor central de IDs incrementales (SPOF compensado con réplicas)']
  ],
  quiz: [
    { q: 'Necesitas 50.000 IDs únicos/s, ordenables por tiempo y compactos (64 bits) en 20 servidores. ¿Cuál eliges?', o: ['AUTO_INCREMENT', 'UUID v4', 'Snowflake', 'Redis INCR en un solo nodo'], a: 2, why: 'Snowflake da 4096 IDs/ms por worker sin coordinación, ordenables y en 64 bits.' },
    { q: '¿Por qué UUID v7 es mejor que v4 como clave de un índice B-tree?', o: ['Es más corto', 'Es ordenable por tiempo (timestamp en los primeros 48 bits): las inserciones van al final y no fragmentan', 'Es más aleatorio', 'Lo genera la BD'], a: 1, why: 'El v4 es aleatorio → inserciones dispersas. El v7 lleva el tiempo delante. <b>Ojo:</b> aquí el orden no causa un hotspot problemático, porque es el índice B-tree de <b>un nodo</b> (escribir al final es bueno). Con <b>sharding por rangos</b> sí lo sería: todas las escrituras irían al mismo shard.' },
    { q: 'Snowflake: ¿cuántos IDs puede generar <b>un</b> worker en <b>un</b> milisegundo?', o: ['1024', '4096', '2⁴¹', '64'], a: 1, why: '12 bits de secuencia = 2¹² = 4096.' }
  ]
});

/* ---------------- PR1 block ---------------- */
T6.pr = T6.pr || {};
T6.pr[1] = {
  body: () => `${matchHTML([
    ['<code>CLUSTER KEYSLOT "user:1001:name"</code>', 'Redis · slot de una clave'],
    ['<code>redis-cli --cluster check …</code>', 'Redis · ver reparto de slots'],
    ['<code>replicaof 127.0.0.1 6379</code>', 'Redis · configurar réplica'],
    ['<code>INFO replication</code>', 'Redis · rol, link y offset'],
    ['<code>rs.status()</code>', 'MongoDB · estado del replica set'],
    ['<code>mongodb://m1,m2,m3/?replicaSet=rs-tienda</code>', 'MongoDB · conectar al replica set'],
    ['<code>\'class\': \'NetworkTopologyStrategy\', \'europa\': 3</code>', 'Cassandra · réplicas por datacenter'],
    ['<code>CONSISTENCY QUORUM;</code>', 'Cassandra · nivel de consistencia (cqlsh)']
  ], 'Empareja cada comando con lo que hace')}
  <div class="blk"><h4>Drills en Docker</h4><div class="grid2">
    <div class="kc"><h5>1 · Slots</h5><p>Ejecuta <code>CLUSTER KEYSLOT</code> con 3 claves y compáralo con la calculadora de la estación 1.1. <b>Deberías ver:</b> exactamente el mismo número.</p></div>
    <div class="kc"><h5>2 · Replicación Redis</h5><p><code>INFO replication</code> en el primario y en la réplica. <b>Deberías ver:</b> <code>role:master</code> / <code>role:slave</code>, <code>master_link_status:up</code> y que <code>master_repl_offset</code> avanza.</p></div>
    <div class="kc"><h5>3 · Failover MongoDB</h5><p><code>rs.status()</code> → identifica el PRIMARY. Para su contenedor y repite. <b>Deberías ver:</b> otro nodo elegido PRIMARY en segundos (elección por mayoría).</p></div>
    <div class="kc"><h5>4 · Cassandra multi-DC</h5><p>Crea un keyspace con <code>NetworkTopologyStrategy</code>. <b>Pregúntate:</b> con RF=3 en un DC, ¿cuántas réplicas exige QUORUM? (→ 2)</p></div>
  </div></div>`,
  reflect: [
    ['Si eliges <b>timestamp</b> como shard key en una tabla de pedidos, ¿qué hotspot aparece? ¿Qué shard key elegirías?', 'El timestamp es <b>monótono creciente</b>: con range, todos los pedidos nuevos van al shard del intervalo más reciente, que recibe todas las escrituras mientras los demás están ociosos. Elegiría una clave de <b>alta cardinalidad y distribución uniforme</b> que esté en las consultas frecuentes, como <code>user_id</code> (con hash) o <code>hash(order_id)</code>. Si hace falta orden temporal, usaría IDs tipo Snowflake/UUID v7 como valor, no como clave de rango.'],
    ['¿Por qué Spotify usa replicación <b>asíncrona</b> para su catálogo? ¿Qué perdería con síncrona?', 'El catálogo se lee muchísimo, cambia poco y tolera unos segundos de desfase (consistencia eventual). Con replicación síncrona cada escritura esperaría el ACK de todas las réplicas, incluidas las de otras regiones: perdería <b>latencia</b> y <b>disponibilidad</b> (una réplica lenta o caída bloquearía las escrituras) sin un beneficio real para el usuario.'],
    ['Diseñas un sistema tipo WhatsApp: los mensajes deben llegar <b>siempre</b>, aunque sea con retardo. ¿Qué estrategia de replicación eliges?', 'Priorizar <b>disponibilidad y durabilidad</b> frente a consistencia inmediata (AP): replicación <b>peer-to-peer/multi-región</b> (estilo Cassandra) o primario/réplica <b>semi-síncrona</b>, para que ningún mensaje confirmado se pierda (p. ej. escribir con <code>QUORUM</code>/<code>w:majority</code>) y entregar con <b>consistencia eventual</b>. Añadiría <b>idempotencia</b> (requestId por mensaje) para que los reintentos no dupliquen mensajes.']
  ]
};
