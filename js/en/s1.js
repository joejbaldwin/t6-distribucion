'use strict';
/* ===== Session 1 — Distribution and replication (T6.1 + IDs from T6.3.4, as in the concept map) ===== */
const NODE_COL = { A: '#2563eb', B: '#059669', C: '#d97706', D: '#9333ea', E: '#db2777', F: '#0891b2', G: '#65a30d', H: '#dc2626' };

/** Generic sequence diagram. lanes: [name]; msgs: [{f, t, l, s(step), c(class)}]; states: per step array of lane labels */
function seqSVG(lanes, msgs, step, states) {
  const W = 660, x0 = 70, gap = (W - 2 * x0) / Math.max(1, lanes.length - 1);
  const X = i => x0 + i * gap; const vis = msgs.filter(m => m.s <= step);
  /* a lane dies with a «💥 … goes down» self-message; a lane is promoted with a «promoted …» one */
  const own = (m, re) => (m.t == null || m.t === m.f) && re.test(m.l);
  const promotes = msgs.some(m => own(m, /promoted/));
  const H = 96 + Math.max(4, msgs.length) * 34 + 10 + (promotes ? 34 : 0);
  const st = states ? states[Math.min(step, states.length - 1)] : null;
  let s = `<svg viewBox="0 0 ${W} ${H}">`;
  lanes.forEach((l, i) => {
    const dead = vis.find(m => m.f === i && own(m, /💥.*goes down/)), lead = vis.find(m => m.f === i && own(m, /promoted/));
    const box = (name, extra) => `<rect x="${X(i) - 58}" y="6" width="116" height="26" rx="8" ${extra}/><text x="${X(i)}" y="24" text-anchor="middle" font-size="13" font-weight="700">${name}</text>`;
    s += `<line x1="${X(i)}" y1="56" x2="${X(i)}" y2="${H - 6}" stroke="var(--line2)" stroke-dasharray="4 4"/>` + box(l, 'class="nd"');
    const mark = dead || lead;
    if (mark) {
      /* recolour the whole lane and its node; fade it in on the step where it happens */
      const col = dead ? 'var(--bad)' : 'var(--ok)', fill = dead ? 'var(--badl)' : 'var(--okl)', now = mark.s === step, at = dead ? 0 : .7;
      s += `<g ${now ? 'opacity="0"' : ''}>${now ? `<animate attributeName="opacity" from="0" to="1" begin="${at}s" dur=".5s" fill="freeze"/>` : ''}
        <line x1="${X(i)}" y1="32" x2="${X(i)}" y2="${H - 6}" stroke="${col}" stroke-width="5"/>${box(dead ? `💀 ${l}` : `👑 Leader (${l.replace('Replica ', 'R')})`, `fill="${fill}" stroke="${col}" stroke-width="3"`)}</g>`;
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
  const up = vis.find(m => own(m, /promoted/)), down = vis.find(m => own(m, /💥.*goes down/));
  if (up && down) {
    const y = H - 16, a = X(down.f) + 6, b = X(up.f) - 6, now = up.s === step;
    s += `<g ${now ? 'opacity="0"' : ''}>${now ? '<animate attributeName="opacity" from="0" to="1" begin=".7s" dur=".5s" fill="freeze"/>' : ''}
      <line x1="${a}" y1="${y}" x2="${b - 9}" y2="${y}" stroke="var(--ok)" stroke-width="4"/><path d="M${b},${y} L${b - 12},${y - 7} L${b - 12},${y + 7}z" fill="var(--ok)"/>
      <text x="${(a + b) / 2}" y="${y - 8}" text-anchor="middle" font-size="12" font-weight="800" style="fill:var(--ok)">promoted to leader</text></g>`;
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
  const down = vis.find(m => self(m) && /💥.*goes down/.test(m.l)), up = vis.find(m => self(m) && /promoted/.test(m.l));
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
      <text x="${(e.x1 + e.x2) / 2 - 12}" y="${(e.y1 + e.y2) / 2 - 14}" text-anchor="middle" font-size="12.5" font-weight="800" style="fill:var(--ok)">promoted to leader</text>`);
    if (up.s === step) s += svgPacket(e.x1, e.y1, e.x2, e.y2, 'var(--ok)', .7, .8, 7); }
  /* async: writes that leave the primary «for later» and stop short of the replicas; lost if it dies */
  if (pend && step >= pend.from && step <= pend.to) {
    const lost = !!down, col = lost ? 'var(--bad)' : 'var(--warn)';
    [2, 3].forEach(t => { const e = ends(1, t), k = e.uy < 0 ? 15 : -15, ox = -e.uy * k, oy = e.ux * k;
      const x1 = e.x1 + ox, y1 = e.y1 + oy, x2 = x1 + (e.x2 - e.x1) * .55, y2 = y1 + (e.y2 - e.y1) * .55;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3.5" stroke-dasharray="7 5">${lost ? '' : '<animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.4s" repeatCount="indefinite"/>'}</line>` +
        (lost ? `<text x="${x2}" y="${y2 + 6}" text-anchor="middle" font-size="19" font-weight="800" style="fill:var(--bad)">✗</text>` : head(x2 + e.ux * 8, y2 + e.uy * 8, e.ux, e.uy, col)); });
    s += `<text x="470" y="137" text-anchor="middle" font-size="12.5" font-weight="800" style="fill:${col}">${lost ? 'x=5 never reaches' : 'x=5 will be sent'}<tspan x="470" dy="15">${lost ? 'the replicas' : '«later»…'}</tspan></text>`;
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
    if (lead) { s += name(l); s += fade(up.s === step, .7, circle('var(--okl)', 'var(--ok)', 5) + name('👑 Leader') + `<text x="${x}" y="${y - R[i] - 8}" text-anchor="middle" font-size="11" class="t2">${l}</text>`);
      if (up.s === step) s += svgPulse(x, y, 'var(--ok)', R[i], 1); }
    if (st[i]) s += `<text x="${x}" y="${y + R[i] + 16}" text-anchor="middle" font-size="12.5" font-weight="700" class="t2">${st[i]}</text>`;
  });
  if (now.length) sfx(now.some(m => /💥/.test(m.l)) ? 'crash' : now.some(m => m.c === 'bad') ? 'bad' : 'send');
  return s + '</svg>';
}

/* ---------------- 1.1 Particionado + Shard key ---------------- */
T6.stations.push({
  id: 'particionado', s: 1, title: 'Partitioning (sharding) and shard key', nodes: ['Particionado', 'Shard Key'], src: 'T6.1.1 – T6.1.2',
  one: 'Sharding = spreading <u>different</u> data across nodes in order to scale. The shard key decides where each piece of data goes, and it cannot be changed without migrating everything.',
  oneSub: 'Sharding splits different data across nodes (capacity). Replication copies the same data (resilience). Real systems do both.',
  body: () => `
  <div class="grid3">
    <div class="kc"><h5>Scale-up (vertical)</h5><p>More CPU/RAM in one node. Simple, but it has a physical limit and its cost goes from linear → exponential.</p><div class="ex">E.g. from 16 GB to 64 GB of RAM</div>${Anim.scaleUp()}</div>
    <div class="kc"><h5>Scale-out (horizontal)</h5><p>More cheap nodes. The limit is ≈ unlimited and the cost linear, but complexity is high.</p><div class="ex">E.g. going from 3 to 30 nodes</div>${Anim.scaleOut()}</div>
    <div class="kc"><h5>Shared-nothing</h5><p>Each node has its own CPU + RAM + disk. With no shared resources there is no common bottleneck.</p><div class="ex">Dominant paradigm · Amazon Dynamo (2007)</div>${Anim.sharedNothing()}</div>
  </div>
  <div class="blk"><h4>Distribute the keys</h4><div class="sim" data-sim="part">
    <div class="sim-ctrl">${segHTML('strat', [['hash', 'Hash'], ['range', 'Range'], ['dir', 'Directory']], 'hash')}
      <button class="btn sm" data-a="ins">＋ Insert 4 new (increasing) IDs</button>
      <button class="btn sm" data-a="q">🔍 Range query 110–130</button>
      <button class="btn sm" data-a="move">↔ Move a key</button>
      <button class="btn sm" data-a="kill">💥 Take down the directory</button>
      <button class="btn sm" data-a="reset">↺ Reset</button></div>
    <div class="dirtbl small mono muted" style="margin-bottom:8px"></div>
    <div class="shards"></div>
    <div class="advs">${[['rango', 'Range queries', [['range', 'Range']]], ['ins', 'Spread / flexible inserts', [['hash', 'Hash'], ['dir', 'Directory']]], ['hot', 'No hotspots', [['hash', 'Hash']]]].map(([c, head, strats]) =>
      `<div class="advcol ${c}"><h6>${head}</h6>${strats.map(([id, name]) => `<span class="adv" data-s="${id}">${id === 'dir' ? '✓✓' : '✓'} ${name}</span>`).join('')}</div>`).join('')}</div>
    <div class="cap"></div></div></div>
  <div class="blk"><h4>Redis Cluster: <code>CRC16(key) % 16384</code></h4><div class="sim" data-sim="slot">
    <div class="sim-ctrl"><input type="text" value="user:1001:name" style="flex:1;min-width:200px" spellcheck="false"><button class="btn sm" data-a="reset">↺ Reset</button><span class="lbl"></span></div>
    <svg viewBox="0 0 640 70"><rect x="10" y="22" width="206" height="24" rx="4" fill="${NODE_COL.A}" opacity=".25"/><rect x="217" y="22" width="206" height="24" rx="4" fill="${NODE_COL.B}" opacity=".25"/><rect x="424" y="22" width="206" height="24" rx="4" fill="${NODE_COL.C}" opacity=".25"/>
      <text x="113" y="39" text-anchor="middle" font-size="12">Node 1 · 0–5460</text><text x="320" y="39" text-anchor="middle" font-size="12">Node 2 · 5461–10922</text><text x="527" y="39" text-anchor="middle" font-size="12">Node 3 · 10923–16383</text>
      <g class="mk"><line y1="14" y2="54" stroke="var(--ink)" stroke-width="3"/><text y="68" text-anchor="middle" font-size="12" font-weight="700"></text></g></svg>
    <div class="cap"></div></div></div>
  <div class="blk"><h4>Good shard key? (<code>pedidos</code> table)</h4><div class="sim" data-sim="skey">
    <div class="choices"></div><div class="verdict mid">Pick a candidate…</div></div></div>
  <div class="blk"><h4>Comparison</h4>${T6.tables.partition}</div>
  <div class="analog">Choosing the shard key is like choosing a book's index: if you change it after printing, you have to rewrite and reorganise everything.</div>`,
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
        <h5><span>Shard ${i + 1} · Node ${i + 1}</span><span class="tiny">${labels[strat][i]}</span></h5>
        <div class="chips">${b.sort((x, y) => x - y).map(k => `<span data-k="${k}" class="chip ${fresh.has(k) ? 'new' : ''} ${qRange && k >= qRange[0] && k <= qRange[1] ? 'hl' : ''}">${k}</span>`).join('')}</div>
        <div class="tiny" style="margin-top:6px">${b.length} keys</div></div>`).join('');
      $('.dirtbl', sim).innerHTML = strat === 'dir' ? (dirDead ? '<span class="no">DIRECTORY DOWN — no request knows which shard to go to</span>' : 'Directory (lookup): ' + keys.slice(0, 8).map(k => `${k}→s${dir[k] + 1}`).join(' · ') + ' …') : '';
      $$('.adv', sim).forEach(a => a.classList.toggle('on', a.dataset.s === strat));
      $$('[data-a=move],[data-a=kill]', sim).forEach(b => b.classList.toggle('hide', strat !== 'dir'));
      $('.cap', sim).innerHTML = msg || {
        hash: '<b>Hash:</b> each key goes to <code>hash(key) % 3</code>. The spread is pseudo-random but deterministic, and therefore even. Try the buttons.',
        range: '<b>Range:</b> each shard covers an interval of IDs, like a library sorted alphabetically. Try inserting new IDs.',
        dir: '<b>Directory:</b> a central service says «key X is on shard Y». It is flexible, but what happens if it goes down?'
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
        return flip(sim, () => draw(`<b>Directory:</b> key ${k} moved to shard ${dir[k] + 1} by changing a single row of the table, with no rehash. This is its advantage: maximum flexibility.`));
      }
      if (a === 'ins') {
        fresh = new Set(); for (let i = 0; i < 4; i++) { const k = next++; keys.push(k); fresh.add(k); dir[k] = hashShard(k); }
        draw(strat === 'range' ? '<b>🔥 Hotspot:</b> all the new IDs are increasing, so they land in the <u>last</u> range. That shard receives every write while the others sit idle. That is why monotonic keys (timestamps, autoincrement) make bad shard keys with range.'
          : strat === 'hash' ? '<b>Hash:</b> the new IDs are spread across the 3 shards even though they are increasing. No hotspot.' : '<b>Directory:</b> the new keys are registered in the lookup table and go wherever the directory says.');
      } else if (a === 'q') {
        qRange = [110, 130];
        draw(strat === 'range' ? '<b>Range:</b> the 110–130 query only touches shards 1 and 2, the ones covering that interval. Range queries are efficient.'
          : strat === 'hash' ? '<b>Hash:</b> hashing scatters adjacent keys, so you have to ask <u>all</u> the shards (scatter-gather). Range queries are practically impossible: this is the main drawback of hashing.'
          : '<b>Directory:</b> you have to scan the directory to find out which keys are in the range. Possible, but slow.');
      } else if (a === 'move') {
        if (dirDead) return draw();
        const k = keys[Math.floor(Math.random() * keys.length)]; dir[k] = (dir[k] + 1) % 3; fresh = new Set([k]);
        draw(`<b>Directory:</b> key ${k} moved to shard ${dir[k] + 1} by changing a single row of the table, with no rehash. This is its advantage: maximum flexibility.`);
      } else if (a === 'kill') {
        dirDead = !dirDead; draw(dirDead ? '<b>💥 SPOF (Single Point Of Failure):</b> if the directory goes down, no request can be routed. The fix is to replicate it with consensus (ZooKeeper, etcd). Click again to bring it back.' : undefined);
      }
    });
    draw();

    /* --- keyslot --- */
    const ss = $('[data-sim=slot]', root); const inp = $('input', ss);
    const upd = () => {
      const k = inp.value || ''; const slot = keySlot(k); const node = slot <= 5460 ? 1 : slot <= 10922 ? 2 : 3; const x = 10 + slot / 16383 * 620;
      const mk = $('.mk', ss); mk.style.transition = 'transform .45s cubic-bezier(.3,1.4,.5,1)'; mk.style.transform = `translateX(${x}px)`; $('.mk text', ss).textContent = slot; sfx('tick');
      $('.cap', ss).innerHTML = `<code>CLUSTER KEYSLOT "${esc(k)}"</code> → <b>${slot}</b> → lives on <b>Node ${node}</b>. Change one letter and it jumps somewhere else: that is hashing.`;
    };
    inp.addEventListener('input', upd); upd();
    $('[data-a=reset]', ss).addEventListener('click', () => { inp.value = inp.defaultValue; upd(); });

    /* --- shard key judge --- */
    const sk = $('[data-sim=skey]', root);
    const C = [
      ['user_id', 'ok', 'Good: <b>high cardinality</b> (millions), <b>even distribution</b> (with hash) and it appears in the <b>WHERE</b> of frequent queries («orders of user X»).'],
      ['email', 'ok', 'Good: unique values, high cardinality and even distribution with hash. Only useful if you query by email.'],
      ['hash(order_id)', 'ok', 'Good for spreading the load: even and with no hotspots. But «orders of user X» becomes scatter-gather.'],
      ['estado (3 values)', 'bad', 'Bad: <b>low cardinality</b>. There are at most 3 possible shards, and one («pendiente») will be a hotspot.'],
      ['fecha_creacion', 'bad', 'Bad: it is <b>monotonically increasing</b>. All new writes go to the last shard (hotspot), and it does not appear in per-user queries either.'],
      ['activo (boolean)', 'bad', 'Terrible: 2 values. The textbook anti-pattern.'],
      ['país', 'mid', 'So-so: low/medium cardinality and very unbalanced (Spain ≫ Andorra). Hotspots appear.']
    ];
    $('.choices', sk).innerHTML = C.map((c, i) => `<button class="btn sm" data-i="${i}">${c[0]}</button>`).join('');
    sk.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = C[+b.dataset.i]; $$('[data-i]', sk).forEach(x => x.classList.toggle('on', x === b)); const v = $('.verdict', sk); v.className = 'verdict ' + c[1]; sfx(c[1] === 'ok' ? 'ok' : c[1] === 'bad' ? 'bad' : 'click'); v.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); v.innerHTML = (c[1] === 'ok' ? '✓ ' : c[1] === 'bad' ? '✗ ' : '~ ') + c[2]; });
  },
  chuleta: [
    ['Sharding', 'Splits the data into pieces (shards) spread across nodes → <b>scale</b> (capacity)'],
    ['Directory', '✔ Maximum flexibility (move without rehash) · against the SPOF: replicate with ZooKeeper/etcd'],
    ['Redis Cluster', 'Slots with 3 nodes: 0–5460 / 5461–10922 / 10923–16383'],
    ['Good shard key', '<b>High cardinality</b> · <b>even distribution</b> · appears in the <b>WHERE</b> of frequent queries · <b>not monotonic</b>'],
    ['Anti-patterns', 'Low cardinality (status, gender, boolean), monotonic timestamps without salting, fields that change often'],
    ['Golden rule', 'Choose the shard key <b>BEFORE</b> you have data: changing it = full migration'],
    ['Sharding + replication', 'Sharding = scale · replication = resilience. Redis Cluster: each master with ≥1 replica'],
    ['Scale-up vs scale-out', 'Vertical: 1 more powerful node (physical limit) · Horizontal: more commodity nodes (shared-nothing)']
  ],
  quiz: [
    { q: 'An orders table partitioned <b>by range of <code>created_at</code></b>. What happens at peak time?', o: ['Writes are spread evenly', 'All new writes land on the last shard (hotspot)', 'Range queries become impossible', 'The directory becomes a SPOF'], a: 1, why: 'A monotonically increasing key + range = everything new goes to the last interval.' },
    { q: 'With shard key <code>user_id</code>, what happens with <code>WHERE user_id = 42</code> and with <code>WHERE ciudad = \'Madrid\'</code>?', o: ['Both go to a single shard', 'The 1st goes straight to one shard; the 2nd is scatter-gather (all shards)', 'Both are scatter-gather', 'The 2nd goes straight there because Madrid is frequent'], a: 1, why: 'Only queries that filter on the shard key know which shard to go to. The rest ask every shard.' },
    { q: 'Which strategy lets you move a key to another node <b>without a rehash</b>?', o: ['Hash', 'Range', 'Directory', 'None'], a: 2, why: 'You just change the row in the lookup table. The price is that the directory is a SPOF.' }
  ]
});

/* ---------------- 1.2 Consistent hashing ---------------- */
T6.stations.push({
  id: 'anillo', s: 1, title: 'Consistent hashing and virtual nodes', nodes: ['Consistent Hashing'], src: 'T6.1.2',
  one: 'With <code>hash % N</code>, changing N moves almost every key. On the ring, adding a node moves only ~1/N of them.',
  oneSub: 'Each key walks clockwise to the first node. Virtual nodes = each physical node sits at many points → even load.',
  body: () => `<div class="sim" data-sim="ring">
    <div class="sim-ctrl"><button class="btn sm pri" data-a="find">🔎 Look up a key</button><button class="btn sm" data-a="add">＋ Add node D</button><button class="btn sm" data-a="rem">－ Remove node B</button></div>
    <div class="vnbox"><div><b>Virtual nodes (vnodes)</b>Each physical node takes <u>several positions</u> on the ring → more even load and fewer hotspots. Try it:</div>
      <div class="vnpick"><span>vnodes per node</span>${segHTML('vn', [['1', '1'], ['8', '8']], '1')}</div></div>
    <div class="grid2" style="align-items:center"><div class="ringsvg"></div>
      <div><div class="grid2" style="grid-template-columns:1fr 1fr;gap:8px">
        <div class="stat"><span class="tiny">Keys moved · ring</span><span class="big-num m1">–</span></div>
        <div class="stat"><span class="tiny">If it were hash % N</span><span class="big-num m2">–</span></div></div>
        <div class="blk"><h4>Load per physical node</h4><div class="loads"></div></div></div></div>
    <div class="cap"></div></div>
  <div class="grid2 blk">
    <div class="kc"><h5>Adding a node</h5><p><b>Hash % N:</b> rehash of ALL keys. <b>Ring:</b> only ~1/N move (the ones between the predecessor and the new node).</p></div>
    <div class="kc"><h5>Removing a node</h5><p><b>Hash % N:</b> rehash of all of them. <b>Ring:</b> only that node's keys pass to the next node clockwise.</p></div>
  </div>
  <div class="case"><b>Who uses it?</b> Cassandra (token ring + vnodes), Amazon Dynamo (the pioneer), Redis Cluster (16384 slots, «similar in spirit»), Kafka, Akamai CDN.</div>`,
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
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13" font-weight="700">Ring</text><text x="${cx}" y="${cy + 13}" text-anchor="middle" font-size="11" class="t3">0 … 2³²−1</text>
      <text x="${cx}" y="18" text-anchor="middle" font-size="10" class="t3">0 ↻</text>
      <path d="M201.6,21.3 A152,152 0 0 1 312.8,118" fill="none" stroke="var(--acc)" stroke-width="3.5" stroke-linecap="round"/><path d="M11,0 L-2,-6.5 L-2,6.5z" transform="translate(312.8,118) rotate(70)" fill="var(--acc)"/>
      <path id="ringDirPath" d="M211.4,15.4 A160,160 0 0 1 324.6,128.6" fill="none"/><text font-size="11" font-weight="700" style="fill:var(--acc)"><textPath href="#ringDirPath" startOffset="50%" text-anchor="middle">clockwise</textPath></text>
      <g class="keys">${KEYS.map(k => { const [x, y] = xy(fnv1a(k), RK); return `<circle class="keydot" data-k="${k}" cx="${x}" cy="${y}" r="4"><title>${k}</title></circle>`; }).join('')}</g>
      <g class="walk"></g><g class="nodes"></g></svg>`;
    const svg = $('svg', sim);
    const paint = (moved = []) => {
      const pts = points(), own = ownersRing();
      $$('.keydot', svg).forEach(c => { c.style.fill = NODE_COL[own[c.dataset.k]]; const mv = moved.includes(c.dataset.k); c.setAttribute('r', mv ? 6.5 : 4); c.setAttribute('stroke', mv ? 'var(--ink)' : 'none'); c.setAttribute('stroke-width', 2); });
      $('.arcs', svg).innerHTML = pts.map((x, i) => `<path d="${arc(pts[(i - 1 + pts.length) % pts.length].p, x.p, R)}" fill="none" stroke="${NODE_COL[x.n]}" stroke-width="12" opacity=".55"/>`).join('');
      const cnt = Object.fromEntries(nodes.map(n => [n, 0])); KEYS.forEach(k => cnt[own[k]]++);
      $('.loads', sim).innerHTML = nodes.map(n => `<div class="row" style="gap:8px;margin-bottom:4px"><b style="width:18px;color:${NODE_COL[n]}">${n}</b><div class="prog" style="flex:1;margin:0"><i style="width:${cnt[n] / 36 * 100}%;background:${NODE_COL[n]}"></i></div><span class="tiny" style="width:52px">${cnt[n]} keys</span></div>`).join('');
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
      $('.cap', sim).innerHTML = msg || 'Each coloured arc is the stretch a node covers: the keys on that stretch go to the node <b>at its end, clockwise</b>. <b>Drag a node</b> around the ring, add or remove nodes, or look up a key.';
      $('[data-a=add]', sim).textContent = nodes.includes('D') ? '－ Remove node D' : '＋ Add node D';
      $('[data-a=rem]', sim).textContent = nodes.includes('B') ? '－ Remove node B' : '＋ Put B back';
    };
    const change = (fn, what) => { prev = ownersRing(); prevMod = ownersMod(); fn(); const own = ownersRing(); const mv = KEYS.filter(k => prev[k] !== own[k]).length; const mm = KEYS.filter(k => prevMod[k] !== ownersMod()[k]).length;
      sfx(mv ? 'whoosh' : 'click'); setTimeout(() => sfx('pop'), 250);
      draw(`<b>${what}:</b> on the ring <b>${mv}</b> of 36 keys move (the thick-bordered ones); with <code>hash % N</code>, <b>${mm}</b> would have moved.`); };
    sim.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'add') change(() => { nodes = nodes.includes('D') ? nodes.filter(n => n !== 'D') : [...nodes, 'D']; }, nodes.includes('D') ? 'Remove D' : 'Add D');
      else if (a === 'rem') change(() => { nodes = nodes.includes('B') ? nodes.filter(n => n !== 'B') : [...nodes, 'B'].sort(); }, nodes.includes('B') ? 'Remove B' : 'Add B');
      else if (a === 'find') {
        const k = KEYS[Math.floor(Math.random() * KEYS.length)], kp = fnv1a(k), pts = points(), tgt = pts.find(x => x.p >= kp) || pts[0];
        const [kx, ky] = xy(kp, RK), [tx, ty] = xy(tgt.p, R); const span = ((tgt.p - kp) % MAX + MAX) % MAX; const dur = .5 + span / MAX * 2.2;
        $('.walk', svg).innerHTML = `<path d="${arc(kp, tgt.p, RK)}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="4 4" opacity=".6"/>
          <circle r="7" fill="var(--ink)"><animateMotion dur="${dur}s" fill="freeze" path="${arc(kp, tgt.p, RK)} L${tx},${ty}"/></circle>${svgPulse(kx, ky, 'var(--ink)', 6)}${svgPulse(tx, ty, NODE_COL[tgt.n], 16, dur)}`;
        sfx('send'); setTimeout(() => sfx('pop'), dur * 1000);
        $('.cap', sim).innerHTML = `<b>${k}</b> → hash = position on the ring → walk <b>clockwise</b> → the first node it meets is <b style="color:${NODE_COL[tgt.n]}">${tgt.n}</b>.`;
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
      $('.cap', sim).innerHTML = `Moving <b style="color:${NODE_COL[dragN]}">${dragN}</b>: <b>${mv}</b> keys change owner. Only those on the stretch it gains or loses; the rest stay put.`;
    });
    const up = () => { if (!dragN) return; dragN = null; lastMv = 0; sfx('pop'); };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    onSeg(sim, 'vn', v => { vn = +v; prev = prevMod = null; draw(vn > 1 ? 'Now each physical node takes 8 positions on the ring (in Cassandra, e.g., 150 vnodes × 4 nodes = 600 points). Look at the arcs and the bars: the load is more even. (To drag, go back to 1 vnode.)' : undefined); });
    draw();
  },
  chuleta: [
    ['The <code>% N</code> problem', 'If N changes, <b>every</b> key has to be reassigned → unacceptable in production'],
    ['Ring', 'Nodes and keys are mapped onto <code>0 … 2³²−1</code>; each key goes to the <b>first node clockwise</b>'],
    ['Add / remove a node', 'Only <b>~1/N</b> of the keys move (the neighbouring ones); the rest stay where they were'],
    ['Virtual nodes', 'Each physical node takes <b>M positions</b> on the ring → even distribution and fewer hotspots (150 vnodes × 4 nodes = 600 points)'],
    ['Who', 'Cassandra (token ring + vnodes) · Dynamo (the pioneer) · Redis Cluster (16384 slots) · Kafka']
  ],
  quiz: [
    { q: 'You have 4 nodes with consistent hashing and add a 5th. Roughly what fraction of the keys moves?', o: ['All of them', '~1/5', 'Half', 'None'], a: 1, why: 'Only the keys between the predecessor and the new node change owner: ~1/N.' },
    { q: 'What problem do <b>virtual nodes</b> solve?', o: ['Split-brain', 'Uneven distribution when the nodes end up clustered in one part of the ring', 'Range queries', 'Network latency'], a: 1, why: 'More points per physical node → the ring is shared out better.' }
  ]
});

/* ---------------- 1.3 Replicación ---------------- */
T6.stations.push({
  id: 'replicacion', s: 1, title: 'Replication: topologies and synchrony', nodes: ['Replicación'], src: 'T6.1.3 – T6.1.4',
  one: 'Replication keeps <u>identical copies</u> on several nodes. You have to decide who accepts writes (topology) and when the client gets its confirmation (synchrony).',
  oneSub: 'Primary/replica = one writer. Peer-to-peer = anyone writes. Sync = wait for ACKs (safe, slow). Async = reply now (fast, can lose data).',
  body: () => `<div class="sim" data-sim="topo"><div class="sim-ctrl">${segHTML('topo', [['pr', 'Primary / Replica'], ['p2p', 'Peer-to-peer']], 'pr')}</div><div class="tsvg"></div><div class="cap"></div></div>
  <div class="blk"><h4>Synchronous vs asynchronous</h4><div class="sim" data-sim="sync">
    <div class="sim-ctrl">${segHTML('mode', [['sync', 'Synchronous'], ['async', 'Asynchronous'], ['semi', 'Semi-synchronous']], 'sync')}
      <span class="lbl" style="margin-left:auto">View</span>${segHTML('view', [['seq', 'Sequence'], ['net', 'Nodes']], 'seq')}</div>
    <div class="seq"></div><div class="cap"></div><div class="bar"></div></div></div>
  <div class="blk">${T6.tables.sync}</div>
  <div class="analog">Synchronous = recorded delivery with a signed receipt: you are not done until the recipient confirms. Asynchronous = sending an email and assuming it will arrive.</div>
  <div class="blk"><h4>Redis vs MongoDB vs Cassandra</h4>
    <div class="grid3" style="margin-bottom:12px">
      <div class="kc"><h5>Redis</h5><p>Primary / Replica (async). Only the primary writes.</p>${Anim.redisTopo()}</div>
      <div class="kc"><h5>MongoDB</h5><p>Replica Set: primary + replicas. Internal election if it goes down.</p>${Anim.mongoTopo()}</div>
      <div class="kc"><h5>Cassandra</h5><p>Peer-to-peer, no primary. Any node can coordinate.</p>${Anim.cassandraTopo()}</div>
    </div>${T6.tables.replDB}</div>
  <div class="blk">${dragSortHTML([['Redis', 'Primary / Replica'], ['MongoDB', 'Primary / Replica'], ['MySQL', 'Primary / Replica'], ['Cassandra', 'Peer-to-peer']], ['Primary / Replica', 'Peer-to-peer'], 'Drag each database to its topology')}</div>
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
  <div class="case"><b>Instagram multi-region:</b> replicates asynchronously between US-East, US-West and Europe, with <code>w:majority</code> (the write is acknowledged once a majority of replicas have it).</div>`,
  mount(root) {
    Anim.mount(root);
    const t = $('[data-sim=topo]', root);
    const drawT = m => {
      let s = '<svg viewBox="0 0 640 210"><defs><marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--acc)"/></marker></defs>';
      if (m === 'pr') {
        s += `<text x="50" y="108" font-size="13" text-anchor="middle" font-weight="700">✍ Writes</text><line x1="92" y1="104" x2="226" y2="104" stroke="var(--acc)" stroke-width="3" marker-end="url(#ar2)"/>
          <circle cx="270" cy="104" r="40" fill="var(--accl)" stroke="var(--acc)" stroke-width="3"/><text x="270" y="101" text-anchor="middle" font-size="13" font-weight="700">Primary</text><text x="270" y="117" text-anchor="middle" font-size="11" class="t2">reads + writes</text>`;
        [40, 104, 168].forEach((y, i) => { s += `<line x1="312" y1="104" x2="410" y2="${y}" stroke="var(--line2)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#ar2)"/><circle cx="440" cy="${y}" r="27" class="nd"/><text x="440" y="${y + 4}" text-anchor="middle" font-size="12">Replica ${i + 1}</text><line x1="468" y1="${y}" x2="540" y2="${y}" stroke="var(--s2)" stroke-width="2"/>`; });
        s += `<text x="590" y="108" font-size="13" text-anchor="middle" font-weight="700">👁 Reads</text>`;
      } else {
        const P = [[320, 40], [440, 150], [200, 150]];
        P.forEach(([x, y], i) => P.forEach(([x2, y2], j) => { if (j > i) s += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="var(--acc)" stroke-width="2.5"/>`; }));
        P.forEach(([x, y], i) => { s += `<circle cx="${x}" cy="${y}" r="32" fill="var(--accl)" stroke="var(--acc)" stroke-width="3"/><text x="${x}" y="${y + 1}" text-anchor="middle" font-size="12" font-weight="700">Node ${i + 1}</text><text x="${x}" y="${y + 15}" text-anchor="middle" font-size="10" class="t2">R + W</text>`; });
        s += `<text x="70" y="70" font-size="13" font-weight="700">✍👁 Any node</text><text x="70" y="88" font-size="12" class="t2">accepts reads</text><text x="70" y="104" font-size="12" class="t2">and writes</text>`;
      }
      if (m === 'pr') { s += svgFlow(92, 104, 226, 104, 'var(--blue)', 0);
        [40, 104, 168].forEach((y, i) => { s += svgFlow(312, 104, 410, y, 'var(--acc)', .7 + i * .08) + svgFlow(470, y, 540, y, 'var(--s2)', 1.5 + i * .25, 2.4, .4); }); }
      else { const P = [[320, 40], [440, 150], [200, 150]]; let d = 0;
        P.forEach(([x, y], i) => P.forEach(([x2, y2], j) => { if (i !== j) { s += svgFlow(x, y, x2, y2, 'var(--acc)', d, 3, .8); d += .5; } })); }
      sfx('whoosh');
      $('.tsvg', t).innerHTML = s + '</svg>';
      $('.cap', t).innerHTML = m === 'pr' ? '<b>Primary/Replica:</b> one node accepts writes and the replicas only reads. It is the classic model of MySQL, MongoDB and Redis. ✔ simple, scales reads · ✘ single point of writing → needs failover.'
        : '<b>Peer-to-peer:</b> all nodes are equal and any of them reads and writes. It is Cassandra\'s model. ✔ no single point of failure, multi-region · ✘ conflicts and more complex concurrency.';
    };
    onSeg(t, 'topo', drawT); drawT('pr');

    const sy = $('[data-sim=sync]', root); const L = ['Client', 'Primary', 'Replica 1', 'Replica 2'];
    const S = {
      sync: { m: [{ f: 0, t: 1, l: 'SET x = 5', s: 0 }, { f: 1, t: 2, l: 'replicate x=5', s: 1 }, { f: 1, t: 3, l: 'replicate x=5', s: 1 }, { f: 2, t: 1, l: 'ACK', s: 2 }, { f: 3, t: 1, l: 'ACK', s: 2 }, { f: 1, t: 0, l: 'OK (after ALL ACKs)', s: 3, c: 'ok' }, { f: 1, l: '💥 primary goes down', s: 4, c: 'bad' }, { f: 2, l: 'promoted · x = 5 ✓', s: 4, c: 'ok' }],
        st: [['', 'x=4', 'x=4', 'x=4'], ['', 'x=5', 'x=4', 'x=4'], ['', 'x=5', 'x=5', 'x=5'], ['✓ OK', 'x=5', 'x=5', 'x=5'], ['✓', '💀', 'x=5 (leader)', 'x=5']],
        c: ['The client writes to the primary.', 'The primary sends the change to <b>all</b> the replicas and <b>waits</b>.', 'The replicas acknowledge (ACK).', 'Only now does it reply OK to the client. That is why <b>latency is high</b>: it has to wait for the slowest replica.', '💥 The primary goes down. The replicas already have x=5, so one is promoted and <b>nothing is lost</b>.'] },
      async: { pend: { from: 1, to: 2 }, m: [{ f: 0, t: 1, l: 'SET x = 5', s: 0 }, { f: 1, t: 0, l: 'OK immediately', s: 1, c: 'ok' }, { f: 1, l: '💥 goes down before sync', s: 2, c: 'bad' }, { f: 2, l: 'promoted · x = 4 ✗', s: 3, c: 'bad' }, { f: 0, t: 2, l: 'GET x → 4 (lost!)', s: 3, c: 'bad' }],
        st: [['', 'x=5', 'x=4', 'x=4'], ['✓ OK', 'x=5', 'x=4', 'x=4'], ['✓ OK', '💀 x=5', 'x=4', 'x=4'], ['😱', '💀', 'x=4 (leader)', 'x=4']],
        c: ['The client writes to the primary.', 'The primary replies OK <b>without waiting</b> for the replicas: low latency. The replicas would be updated «later».', '💥 But the primary goes down before replicating…', 'A replica that still has x=4 is promoted. The acknowledged write <b>has been lost</b>: that is the risk of asynchronous mode.'] },
      semi: { m: [{ f: 0, t: 1, l: 'SET x = 5', s: 0 }, { f: 1, t: 2, l: 'replicate (sync)', s: 1 }, { f: 1, t: 3, l: 'replicate (async)', s: 1, d: 1 }, { f: 2, t: 1, l: 'ACK', s: 2 }, { f: 1, t: 0, l: 'OK (after 1 ACK)', s: 3, c: 'ok' }, { f: 1, l: '💥 primary goes down', s: 4, c: 'bad' }, { f: 2, l: 'promoted · x = 5 ✓', s: 4, c: 'ok' }],
        st: [['', 'x=5', 'x=4', 'x=4'], ['', 'x=5', 'x=5', 'x=4…'], ['', 'x=5', 'x=5', 'x=4…'], ['✓ OK', 'x=5', 'x=5', 'x=5?'], ['✓', '💀', 'x=5 (leader)', 'catching up']],
        c: ['The client writes.', 'It replicates <b>synchronously</b> to ≥1 replica and <b>asynchronously</b> to the rest.', 'The ACK from the synchronous replica is enough…', '…to reply OK. Medium latency.', '💥 If the primary goes down, the synchronous replica has the data: a compromise between safety and latency (MySQL semi-sync).'] }
    };
    let mode = 'sync', view = 'seq', cur = 0, stp;
    const draw = i => { cur = i; const d = S[mode]; $('.seq', sy).innerHTML = (view === 'net' ? netSVG : seqSVG)(L, d.m, i, d.st, d.pend); $('.cap', sy).innerHTML = `<b>Step ${i + 1}.</b> ${d.c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', sy), S[mode].c.length, draw); };
    onSeg(sy, 'mode', v => { mode = v; init(); }); onSeg(sy, 'view', v => { view = v; draw(cur); }); init();
  },
  chuleta: [
    ['Sharding vs replication', 'Sharding = <b>different</b> data per node · Replication = <b>identical copies</b> (fault tolerance)'],
    ['Primary/Replica', 'Only the primary writes; the replicas serve reads. Simple but with a <b>single point of writing</b> (failover). MySQL, MongoDB, Redis'],
    ['Peer-to-peer', 'All equal, any node reads/writes, <b>no SPOF</b>, more complex (conflicts). Cassandra'],
    ['Synchronous', 'Waits for the ACKs → strong consistency · high latency · low data loss → finance'],
    ['Asynchronous', 'Replies at once → eventual · low latency · <b>data loss if it goes down before replicating</b> → logs, metrics'],
    ['Semi-synchronous', '≥1 synchronous replica + the rest async → compromise (MySQL semi-sync)'],
    ['Redis', 'Async primary/replica; failover with <b>Sentinel</b>; <code>replicaof</code>, <code>INFO replication</code>'],
    ['MongoDB', '<b>Replica Set</b>, automatic election, read/write concern; <code>rs.status()</code>'],
    ['Cassandra', 'P2P + <b>gossip</b>; <code>NetworkTopologyStrategy</code> = replicas per datacentre; ONE/QUORUM/ALL']
  ],
  quiz: [
    { q: 'The primary acknowledges the write to the client and goes down 5 ms later, before sending it to the replicas. Which replication mode was it using?', o: ['Synchronous', 'Asynchronous', 'Semi-synchronous', 'Peer-to-peer'], a: 1, why: 'Only in asynchronous mode is the write acknowledged before replicating, which is why an acknowledged write can be lost.' },
    { q: 'Which database detects failures using an <b>external</b> component (Sentinel)?', o: ['Redis', 'MongoDB', 'Cassandra', 'None'], a: 0, why: 'MongoDB holds an internal election and Cassandra uses gossip.' },
    { q: 'In Cassandra, <code>{\'class\':\'NetworkTopologyStrategy\', \'europa\':3, \'asia\':2}</code> means…', o: ['3 shards in Europe', '3 replicas in the «europa» datacentre and 2 in «asia»', 'QUORUM consistency of 3', '3 primary nodes'], a: 1, why: 'The replication factor is defined per datacentre in the keyspace.' }
  ]
});

/* ---------------- 1.4 Gossip / Raft / Split-brain ---------------- */
/* a, b = node [state, label]; w = write from a node to storage; kill = STONITH shot */
const FENCE = {
  ft: [
    { a: ['lead', 'leader · token 41'], b: ['idle', 'follower'], tok: '—', tokNew: '41', w: { from: 'a', label: '41', ok: true }, c: '<b>A</b> is leader with <b>token 41</b>. The storage accepts its write and remembers the highest token seen.' },
    { a: ['pause', 'long pause (GC)'], b: ['idle', 'follower'], tok: '41', c: '<b>A freezes</b> (GC pause or partition). The cluster thinks it has died.' },
    { a: ['pause', 'still paused'], b: ['lead', 'leader · token 42'], tok: '41', tokNew: '42', w: { from: 'b', label: '42', ok: true }, fx: 'ok', c: '<b>B</b> is elected leader and receives a <b>higher token: 42</b>. It writes and the storage updates the maximum.' },
    { a: ['zombie', 'thinks it leads (41)'], b: ['lead', 'leader · token 42'], tok: '42', w: { from: 'a', label: '41', ok: false }, fx: 'bad', c: '<b>A comes back</b> and writes with its old token: <b>41 &lt; 42 → rejected</b>. The data is not corrupted.' }
  ],
  stn: [
    { a: ['lead', 'leader'], b: ['idle', 'standby'], w: { from: 'a', label: 'W', ok: true }, c: '<b>A</b> is the leader and writes. <b>Pacemaker</b> monitors the cluster.' },
    { a: ['pause', 'alive? no reply'], b: ['idle', 'standby'], c: '<b>A stops responding.</b> It could be dead… or just slow and still writing. There is no way to tell.' },
    { a: ['dead', 'powered off'], b: ['idle', 'waiting'], kill: true, fx: 'crash', c: '<b>«Shoot The Other Node In The Head»</b>: before promoting anyone, Pacemaker <b>cuts the power</b> to A (or isolates it).' },
    { a: ['dead', 'powered off'], b: ['lead', 'new leader'], w: { from: 'b', label: 'W', ok: true }, fx: 'win', c: 'Only once A is <b>confirmed out</b> is <b>B</b> promoted. Two leaders writing at once is impossible.' }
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
  s += `<rect x="240" y="220" width="160" height="66" rx="12" fill="var(--panel)" stroke="var(--line2)" stroke-width="3">${st.w && !st.w.ok ? '<set attributeName="stroke" to="var(--bad)" begin=".9s" fill="freeze"/>' : ''}</rect>` + t(320, 244, '🗄 Storage', 'font-size="13" font-weight="700"');
  if (kind === 'ft') {
    const max = (v, o = '') => t(320, 270, 'max token: ' + v, `font-size="14" font-weight="700" font-family="monospace" ${o}`);
    s += st.tokNew ? `<g>${max(st.tok)}<set attributeName="opacity" to="0" begin="1s" fill="freeze"/></g>` + late(1, max(st.tokNew, 'style="fill:var(--ok)"')) + svgPulse(320, 253, 'var(--ok)', 34, 1) : max(st.tok);
  } else {
    s += t(320, 270, 'shared data', 'font-size="12" class="t2"') +
      '<rect x="255" y="16" width="130" height="40" rx="10" fill="var(--accl)" stroke="var(--acc)" stroke-width="2.5"/>' + t(320, 41, 'Pacemaker', 'font-size="14" font-weight="700"');
  }
  if (st.kill) s += '<path d="M255,40 L200,46 L214,62 L148,76" fill="none" stroke="var(--bad)" stroke-width="5" stroke-linejoin="round" stroke-dasharray="150" stroke-dashoffset="150"><animate attributeName="stroke-dashoffset" from="150" to="0" begin=".2s" dur=".45s" fill="freeze"/><animate attributeName="opacity" values="1;.2;1;.2;1" begin=".65s" dur=".8s" fill="freeze"/></path>' +
    svgPulse(110, 90, 'var(--bad)', 40, .65) + svgPulse(110, 90, 'var(--bad)', 40, 1.1) + t(198, 24, 'STONITH ⚡', 'font-size="14" font-weight="800" style="fill:var(--bad)"');
  if (st.w) { const [x, y] = P[st.w.from], x2 = foot[st.w.from], y0 = y + 38, ok = st.w.ok;
    const path = ok ? `M${x},${y0} L${x2},220` : `M${x},${y0} L${x2 - 22},203 L${(x + x2) / 2},${(y0 + 220) / 2}`;
    s += `<g opacity="0"><set attributeName="opacity" to="1" begin=".15s" fill="freeze"/><animateMotion path="${path}" begin=".15s" dur="${ok ? .85 : 1.5}s" fill="freeze"/>
      <rect x="-19" y="-13" width="38" height="26" rx="8" fill="${ok ? 'var(--ok)' : 'var(--warn)'}">${ok ? '' : '<set attributeName="fill" to="var(--bad)" begin=".9s" fill="freeze"/>'}</rect>${t(0, 5, st.w.label, 'font-size="14" font-weight="800" style="fill:#fff"')}</g>`;
    if (!ok) s += svgPulse(x2 - 22, 203, 'var(--bad)', 16, .9) + late(.95, t(320, 196, '✕ REJECTED', 'font-size="17" font-weight="800" style="fill:var(--bad)"'));
  }
  return s + '</svg>';
}

T6.stations.push({
  id: 'consenso', s: 1, title: 'Gossip, Raft and split-brain', nodes: ['Gossip / Raft', 'Split-brain'], src: 'T6.1.3',
  one: 'Gossip <u>spreads state and detects failures</u>. Raft <u>gets the nodes to agree</u> on a sequence of operations. A quorum prevents having two leaders.',
  oneSub: 'Gossip = rumours spread randomly (eventually everyone knows). Raft = elect one leader by majority vote, commit when a majority confirms.',
  body: () => `<div class="sim-ctrl">${segHTML('cs', [['g', 'Gossip'], ['r', 'Raft'], ['sb', 'Split-brain']], 'g')}</div>
  <div class="sim" data-sim="gossip"><div class="sim-ctrl"><button class="btn sm pri" data-a="round">Next round</button><button class="btn sm" data-a="auto">▶ Auto</button><button class="btn sm ghost" data-a="reset">⟲</button><span class="lbl">Click a node to knock it out 💀</span></div>
    <div class="grid2" style="align-items:center"><div class="gsvg"></div><div class="cap"></div></div></div>
  <div class="sim hide" data-sim="raft"><div class="rsvg"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="sim hide" data-sim="sb"><div class="sim-ctrl"><span class="lbl">Nodes</span>${segHTML('n', [['4', '4'], ['5', '5'], ['7', '7']], '5')}
    ${segHTML('q', [['no', 'No quorum'], ['si', 'With quorum (majority)']], 'no')}<span class="lbl">Drag the red line ↔</span></div><div class="sbv"></div><div class="verdict"></div></div>
  <div class="sim hide" data-sim="ft"><div class="fsvg"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="sim hide" data-sim="stn"><div class="fsvg"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="grid3 blk">
    <div class="kc"><h5>Quorum</h5><p>Every operation needs a majority <code>⌊N/2⌋+1</code>. A group without a majority cannot write.</p></div>
    <div class="kc clk" data-fx="ft" role="button" tabindex="0"><h5>Fencing tokens <span>▶ watch</span></h5><p>Each leadership term gets a monotonically increasing token. If the old leader writes with a stale token, the write is rejected.</p></div>
    <div class="kc clk" data-fx="stn" role="button" tabindex="0"><h5>STONITH <span>▶ watch</span></h5><p>«Shoot The Other Node In The Head»: the old node is physically powered off or isolated before the new one takes over (Pacemaker).</p></div>
  </div>
  <div class="case"><b>Redis Sentinel:</b> uses a quorum (only a majority of sentinels can promote a master). On top of that, the old master is configured with <code>min-replicas-to-write</code> so it stops accepting writes if it loses its replicas.</div>`,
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
        $('.fsvg', el).innerHTML = fenceSVG(k, st); $('.cap', el).innerHTML = `<b>Step ${i + 1}.</b> ${st.c}`;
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
        if (dead && !isDead && i % 2 === 0) s += `<text x="${x}" y="${y + 37}" text-anchor="middle" font-size="9.5" class="t2">${m >= 5 ? dead + ': dead' : m >= 3 ? dead + ': suspect' : dead + ' silent rounds: ' + m}</text>`; });
      $('.gsvg', g).innerHTML = s + '</svg>'; $('.cap', g).innerHTML = msg;
    };
    const stopAuto = () => { clearInterval(auto); auto = null; $('[data-a=auto]', g).textContent = '▶ Auto'; };
    const reset = () => { stopAuto(); know = new Set(['A']); round = 0; dead = null; miss = {}; links = []; fresh = new Set(); drawG('Round 0: only <b>A</b> knows the news («A\'s load = 80 %»). In each round, every node that knows it tells <b>one random node</b>.'); };
    const doRound = () => { if (!g.isConnected) return stopAuto();
      round++; links = []; fresh = new Set(); const alive = NN.filter(n => n !== dead);
      [...know].filter(n => n !== dead).forEach(n => { const others = alive.filter(x => x !== n); const t = others[Math.floor(Math.random() * others.length)]; links.push([NN.indexOf(n), NN.indexOf(t)]); if (!know.has(t)) fresh.add(t); know.add(t); });
      if (dead) alive.forEach(n => miss[n] = (miss[n] || 0) + 1);
      const k = [...know].filter(n => n !== dead).length, all = k === alive.length;
      let m = `Round ${round}: <b>${k}/${alive.length}</b> live nodes know the news. `;
      m += all ? '✅ <b>Everyone knows</b> with no central coordinator: this is <b>eventual</b> consistency (a few rounds late).' : 'It spreads like a rumour and grows exponentially.';
      if (dead) { const mm = miss[alive[0]]; m += mm >= 5 ? ` 💀 After several rounds with no reply, ${dead} is <b>marked as dead</b> and others take over its replicas.` : mm >= 3 ? ` ⚠ ${dead} has not replied for ≥3 rounds → <b>suspect</b>.` : ''; }
      drawG(m); sfx('send'); if (fresh.size) setTimeout(() => sfx('pop'), 600);
      if (all && !dead) { setTimeout(() => sfx('win'), 800); stopAuto(); }
      if (dead && miss[alive[0]] >= 5 && all) stopAuto();
    };
    g.addEventListener('click', e => {
      const nd = e.target.closest('[data-node]');
      if (nd) { const n = nd.dataset.node; dead = dead === n ? null : n; miss = {}; if (dead) know.delete(dead); links = []; fresh = new Set(); sfx(dead ? 'crash' : 'ok');
        return drawG(dead ? `${dead} has gone down: it no longer sends heartbeats. Keep running rounds: the others count the rounds without news from ${dead}.` : `${n} is back.`); }
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'reset') return reset();
      if (a === 'auto') { if (auto) return stopAuto(); e.target.textContent = '⏸ Pause'; doRound(); auto = setInterval(doRound, 1300); return; }
      doRound();
    });
    reset();

    /* raft */
    const r = views.r; const RN = ['A', 'B', 'C', 'D', 'E'];
    const rp = i => { const a = i / 5 * 2 * Math.PI - Math.PI / 2; return [320 + 115 * Math.cos(a), 150 + 115 * Math.sin(a)]; };
    const RS = [
      { ro: 'LFFFF', t: '11111', lg: ['', '', '', '', ''], msg: [[0, 1], [0, 2], [0, 3], [0, 4]], ml: 'heartbeat', c: '<b>Normal state.</b> A is <b>Leader</b> (term 1) and sends periodic <b>heartbeats</b> (empty AppendEntries) to the followers to keep its authority.' },
      { ro: 'XFFFF', t: '11111', lg: ['', '', '', '', ''], msg: [], fx: 'crash', c: '💥 <b>Leader A goes down.</b> The followers stop receiving heartbeats, and each one has a random timeout.' },
      { ro: 'XFCFF', t: '11211', lg: ['', '', '', '', ''], msg: [[2, 1], [2, 3], [2, 4], [2, 0]], ml: 'RequestVote(term=2)', c: '<b>C</b>\'s timeout expires first → it <b>increments its term (2)</b>, becomes a <b>Candidate</b>, votes for itself and asks for votes with <b>RequestVote</b>.' },
      { ro: 'XFLFF', t: '12222', lg: ['', '', '', '', ''], msg: [[1, 2], [3, 2], [4, 2]], ml: 'VoteGranted', fx: 'win', c: 'B, D and E reply <b>VoteGranted</b>. C has 4/5 votes ≥ <b>majority (3)</b> → it is the new <b>Leader</b> for term 2. Recovered in seconds.' },
      { ro: 'XFLFF', t: '12222', lg: ['', '', 'x=7 (pend.)', '', ''], msg: [], fx: 'pop', c: 'A client writes <code>x=7</code>. C appends it to its <b>local log</b>, but it is <b>not committed</b> yet.' },
      { ro: 'XFLFF', t: '12222', lg: ['', 'x=7 (pend.)', 'x=7 (pend.)', 'x=7 (pend.)', 'x=7 (pend.)'], msg: [[2, 1], [2, 3], [2, 4]], ml: 'AppendEntries(x=7)', c: 'C sends the entry to the followers with <b>AppendEntries</b>.' },
      { ro: 'XFLFF', t: '12222', lg: ['', 'x=7 ✓', 'x=7 ✓', 'x=7 ✓', 'x=7 (pend.)'], msg: [[1, 2], [3, 2]], ml: 'OK', fx: 'ok', c: 'B and D confirm: together with C that is 3/5, a <b>majority</b> → the entry is <b>COMMITTED</b> and the client gets its reply. (E may lag behind.)' },
      { ro: 'FFLFF', t: '22222', lg: ['x=7 ✓', 'x=7 ✓', 'x=7 ✓', 'x=7 ✓', 'x=7 ✓'], msg: [[2, 0], [2, 4]], ml: 'heartbeat (term 2)', c: 'A comes back with term 1. It receives a heartbeat with <b>term 2 &gt; 1</b> → recognises the new leader, becomes a <b>Follower</b> and catches up with the log.' }
    ];
    const RC = { L: ['var(--okl)', 'var(--ok)', 'Leader'], F: ['var(--panel)', 'var(--line2)', 'Follower'], C: ['var(--warnl)', 'var(--warn)', 'Candidate'], X: ['var(--badl)', 'var(--bad)', 'down'] };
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
      $('.rsvg', r).innerHTML = s + '</svg>'; $('.cap', r).innerHTML = `<b>Step ${i + 1}.</b> ${st.c}`;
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
        <text x="${(a + b) / 2}" y="30" text-anchor="middle" font-size="12.5" font-weight="700">${can[side] ? '👑 elects leader · writes' : '🚫 no majority'}</text>`; });
      for (let j = 0; j < N; j++) { const side = j < K ? 0 : 1, lead = can[side] && (j === 0 || j === K);
        s += `<circle cx="${nx(j)}" cy="92" r="19" fill="${lead ? 'var(--ok)' : 'var(--panel)'}" stroke="var(--line2)" stroke-width="2"/><text x="${nx(j)}" y="97" text-anchor="middle" font-size="13" font-weight="700" ${lead ? 'style="fill:#fff"' : ''}>${String.fromCharCode(65 + j)}</text>`;
        if (lead) s += `<text x="${nx(j)}" y="66" text-anchor="middle" font-size="16">👑</text>`; }
      s += `<g class="drag-handle"><rect x="${lx - 16}" y="0" width="32" height="190" fill="transparent"/><line x1="${lx}" y1="0" x2="${lx}" y2="170" stroke="var(--bad)" stroke-width="4" stroke-dasharray="10 6"/>
        <circle cx="${lx}" cy="172" r="11" fill="var(--bad)"/><text x="${lx}" y="176.5" text-anchor="middle" font-size="12" style="fill:#fff" font-weight="700">↔</text></g></svg>`;
      $('.sbv', sb).innerHTML = s; const v = $('.verdict', sb); let state;
      if (can[0] && can[1]) { state = 'bad'; v.className = 'verdict bad'; v.innerHTML = '⚠ <b>SPLIT-BRAIN:</b> two leaders accept different writes at the same time → the data diverges irreconcilably. Turn on the quorum.'; }
      else if (!can[0] && !can[1]) { state = 'mid'; v.className = 'verdict mid'; v.innerHTML = `Neither side has a majority (${maj} of ${N}), so nobody writes: the system is <b>unavailable</b> but <b>consistent</b>. That is why clusters usually have an <b>odd</b> number of nodes.`; }
      else { state = 'ok'; v.className = 'verdict ok'; v.innerHTML = `✓ Only the side with a majority (≥ ${maj} = ⌊${N}/2⌋+1) elects a leader. The other cannot write, so <b>there are never two leaders</b>.`; }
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
    ['Gossip', 'Every ~1 s a node picks another <b>at random</b> and passes it its state (heartbeat, load). After N rounds everyone has the view of the cluster'],
    ['Gossip: properties', '✔ decentralised, fault-tolerant, eventually consistent · ✘ uses constant bandwidth, detection is not instant'],
    ['Failure detection', 'No reply for several rounds (e.g. 3) → <b>suspect</b> → <b>dead</b>; others take over its replicas'],
    ['Who uses gossip', 'Cassandra (main user), Consul, Redis Cluster (ping/pong)'],
    ['Raft', 'Consensus: getting a group to agree on a <b>sequence of operations</b>. Roles: <b>Leader / Follower / Candidate</b>'],
    ['Raft: election', 'Timeout with no heartbeats → <b>term+1</b> → Candidate → <code>RequestVote</code> → with a <b>majority</b> it becomes Leader'],
    ['Raft: log', 'The leader sends <code>AppendEntries</code> → once a <b>majority</b> confirms, the entry is <b>committed</b>'],
    ['Who uses Raft', 'etcd, CockroachDB, TiKV; MongoDB uses a similar election. Raft = an understandable alternative to Paxos'],
    ['Gossip vs Raft', 'Gossip = spread state / detect failures · Raft = strong agreement (consensus)'],
    ['Split-brain', 'A partition splits the cluster → each group elects a leader → <b>2 leaders</b> → irreconcilable divergence'],
    ['Solutions', '<b>Quorum</b> (⌊N/2⌋+1) · <b>fencing tokens</b> (monotonic) · <b>STONITH</b> · (testing with Jepsen)']
  ],
  quiz: [
    { q: 'A 5-node cluster with a majority quorum. A partition leaves 2 | 3. What happens?', o: ['Both sides elect a leader', 'Only the side of 3 can elect a leader and write', 'Neither side can write', 'The side of 2 wins by getting there first'], a: 1, why: 'The majority is ⌊5/2⌋+1 = 3, and only the group of 3 reaches it.' },
    { q: 'In Raft, when is a log entry considered <b>committed</b>?', o: ['When the leader writes it to its log', 'When a majority of nodes confirm it', 'When ALL the nodes confirm it', 'When the client reads it'], a: 1, why: 'A majority is enough (the leader included); there is no need to wait for everyone.' },
    { q: 'Which mechanism does Cassandra mainly use to detect failures without a coordinator?', o: ['Raft', 'Sentinel', 'Gossip', '2PC'], a: 2, why: 'Gossip: periodic rounds with a random node.' },
    { q: 'An old leader «comes back to life» and tries to write with token 41 when the current one is 42. It is rejected. Which technique is this?', o: ['STONITH', 'Fencing tokens', 'Vector clocks', 'Gossip'], a: 1, why: 'Fencing tokens are monotonically increasing, and a stale token is rejected.' }
  ]
});

/* ---------------- 1.5 IDs distribuidos ---------------- */
T6.stations.push({
  id: 'ids', s: 1, title: 'Distributed IDs', nodes: ['IDs distribuidos'], src: 'T6.3.4 (in the map, Session 1)',
  one: 'AUTO_INCREMENT needs a single node to hand out numbers. Snowflake, UUID v7, ULID or Redis INCR generate unique IDs without that bottleneck.',
  oneSub: 'Why it lives in session 1: monotonic IDs = shard-key hotspots. Snowflake = time | worker | sequence in 64 bits.',
  body: () => `<div><h4>The starting point: AUTO_INCREMENT</h4>
    <p>Every row needs a <b>primary key</b> (<i>clave primaria</i>): a unique value that identifies it. With <code>AUTO_INCREMENT</code> you do not choose it: the database keeps a <b>counter per table</b> and assigns the next number to each new row.</p>
    <div class="grid2" style="align-items:center"><pre style="font-size:12px;min-width:0"><span class="k">CREATE TABLE</span> pedidos (
  id      BIGINT <span class="k">AUTO_INCREMENT PRIMARY KEY</span>,
  cliente VARCHAR(50)
);

<span class="c">-- el id no se envía: lo pone la BD</span>
<span class="k">INSERT INTO</span> pedidos (cliente) <span class="k">VALUES</span> (<span class="s">'Ana'</span>);   <span class="c">-- id 1</span>
<span class="k">INSERT INTO</span> pedidos (cliente) <span class="k">VALUES</span> (<span class="s">'Luis'</span>);  <span class="c">-- id 2</span>

<span class="k">SELECT</span> LAST_INSERT_ID();   <span class="c">-- 2</span></pre>
      <div class="kc good"><h5>On a single server it works very well</h5><p>Short, unique numbers in creation order, with no extra code. They are used to link tables (e.g. <code>lineas.pedido_id → pedidos.id</code>). In PostgreSQL: <code>SERIAL</code> or <code>GENERATED AS IDENTITY</code>.</p></div></div></div>
  <div class="blk"><h4>What happens when the table is split across several nodes?</h4>
    <div class="grid3">
      <div class="kc bad"><h5>A · Each shard counts on its own</h5><p>Shard A creates 1, 2, 3… and Shard B also creates 1, 2, 3… → <b>collision</b>: two different orders with id 1.</p></div>
      <div class="kc bad"><h5>B · One node hands out the numbers</h5><p>No more duplicates, but <b>every INSERT</b> from any shard has to ask that node first.</p></div>
      <div class="kc good"><h5>C · Distributed generation</h5><p>Each node creates IDs that <b>cannot be repeated</b> on another node, without asking anyone. This is what Snowflake, UUID and ULID do.</p></div></div></div>
  <div class="blk"><h4>Why AUTO_INCREMENT does not scale</h4><div class="grid3">
    <div class="kc bad"><h5>1 · A single node</h5><p>If it goes down, nothing can be inserted (<b>single point of failure</b>). And its capacity limits the whole system: a <b>bottleneck</b> (Twitter: 50,000 IDs/s on 1 node).</p></div>
    <div class="kc bad"><h5>2 · Sequential</h5><p>New ids are always the highest. With range sharding, every insert goes to the <b>last shard</b> (<i>hotspot</i>) while the others wait.</p></div>
    <div class="kc bad"><h5>3 · Predictable</h5><p>If your order is <code>/pedidos/1042</code>, you can try <code>1041</code> and, without access control, see someone else's. It also reveals how many orders there are.</p></div></div></div>
  <div class="blk"><h4>The alternatives, in one sentence</h4><div class="grid3">
    <div class="kc"><h5>Snowflake</h5><p>Each machine builds the ID from <b>time + its worker number + a counter</b>. Short (64 bits) and sortable.</p></div>
    <div class="kc"><h5>UUID v4 / v7 · ULID</h5><p>128 bits with so much randomness that a repeat is practically impossible. <b>v7 and ULID</b> put the time first, so they sort.</p></div>
    <div class="kc"><h5>Redis INCR</h5><p>Still a <b>central counter</b>, but in memory and atomic. Reserving batches (<code>INCRBY</code>) cuts down the calls.</p></div></div></div>
  <div class="blk"><h4>Snowflake (64 bits)</h4>
<div class="bits"><div style="width:5%;background:#64748b">1<br><small>sign</small></div><div style="width:52%;background:var(--s1)">41 bits · timestamp (ms)<br><small>~69 years</small></div><div style="width:18%;background:var(--s2)">10 · worker<br><small>1024 nodes</small></div><div style="width:25%;background:var(--s3)">12 · sequence<br><small>4096 IDs/ms</small></div></div>
    <div class="sim" data-sim="snow" style="margin-top:10px"><div class="sim-ctrl"><span class="lbl">Worker ID</span><input type="number" min="0" max="1023" value="1" style="width:80px">
      <button class="btn sm pri" data-a="1">Generate 1</button><button class="btn sm" data-a="5">Generate 5 in the same ms</button></div>
      <div class="bitgrid"></div><div class="tiny t3" style="margin:4px 0 10px">The 64 bits of the latest ID (lit = 1). Click several times: only the bits on the right change.</div>
      <div class="tbl"><table><thead><tr><th>ID (decimal)</th><th>timestamp</th><th>worker</th><th>seq</th></tr></thead><tbody></tbody></table></div>
      <div class="cap">The <b>timestamp</b> comes first, so the IDs come out <b>sorted by time</b>. Within the same ms, the <b>sequence</b> breaks the tie.</div></div></div>
  <div class="blk"><h4>UUID v4 · UUID v7 · ULID · YouTube ID</h4><div class="sim" data-sim="uuid">
    <div class="sim-ctrl"><button class="btn sm pri" data-a="gen">Generate</button></div><div class="grid2 out"></div></div></div>
  <div class="blk"><h4>Redis INCR</h4><div class="sim" data-sim="incr"><div class="sim-ctrl"><button class="btn sm" data-a="i"><code>INCR sequence:pedidos</code></button><button class="btn sm" data-a="b"><code>INCRBY sequence:pedidos 100</code></button></div><div class="cap"><code>sequence:pedidos</code> = 0</div></div></div>
  <div class="blk"><h4>Comparison</h4>${T6.tables.ids}</div>`,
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
    const box = (t, list, note) => `<div class="kc"><h5>${t} ${sorted(list) ? '<span class="yes">· sorted ✓</span>' : '<span class="no">· unsorted ✗</span>'}</h5><div class="idlist">${list.map(x => `<div>${x}</div>`).join('')}</div><div class="ex">${note}</div></div>`;
    $('[data-a=gen]', uu).addEventListener('click', () => { sfx('pop'); const t0 = Date.now(); const ts = [0, 1, 2, 3, 4, 5].map(i => t0 + i * 1500);
      $('.out', uu).innerHTML = box('UUID v4', ts.map(v4), '128 fully random bits → not sortable. For generic IDs.')
        + box('UUID v7', ts.map(v7), 'The first 48 bits are a timestamp → <b>sortable</b>. 128 bits (not compact).')
        + box('ULID', ts.map(ulid), '26 characters (Crockford base32): 10 for time + 16 random → sortable and readable.')
        + box('YouTube ID', ts.map(yt), '64 random bits in URL-safe Base64 (11 chars, 64¹¹ = 2⁶⁶) → unpredictable, not sortable.'); });

    const ic = $('[data-sim=incr]', root); let ctr = 0;
    ic.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      sfx(a === 'i' ? 'tick' : 'pop'); if (a === 'i') { ctr++; $('.cap', ic).innerHTML = `<code>INCR</code> → <b>${ctr}</b>. It is atomic (Redis is single-threaded), so two clients never get the same number.`; }
      else { const s = ctr + 1; ctr += 100; $('.cap', ic).innerHTML = `<code>INCRBY 100</code> → returns <b>${ctr}</b> (the <b>end</b> of the range). The application server keeps the batch ${s}–${ctr} and hands it out without calling Redis again: more efficient.`; } });
  },
  chuleta: [
    ['AUTO_INCREMENT ✘', '1 node (SPOF and bottleneck) · sequential (hotspot) · predictable (security)'],
    ['Snowflake', '<code>[1 sign][41 timestamp ms][10 worker][12 sequence]</code> = <b>64 bits</b>, sortable, distributed (Twitter, Discord)'],
    ['Snowflake: numbers', '41 bits ≈ <b>69 years</b> · 10 bits = <b>1024</b> workers · 12 bits = <b>4096 IDs/ms</b> per worker'],
    ['UUID v4', '128 random bits → <b>not</b> sortable · generic IDs'],
    ['UUID v7', '128 bits, <b>48-bit timestamp</b> at the start → sortable · MongoDB, modern PostgreSQL'],
    ['ULID', '26 characters, sortable and readable → REST APIs, URLs'],
    ['YouTube ID', '11 URL-safe characters, unpredictable → public URLs'],
    ['Redis INCR', 'Atomic counter for business sequences; <code>INCRBY n</code> reserves a batch'],
    ['Flickr ticket server', 'Central server of incrementing IDs (SPOF offset with replicas)']
  ],
  quiz: [
    { q: 'You need 50,000 unique IDs/s, sortable by time and compact (64 bits), across 20 servers. Which do you choose?', o: ['AUTO_INCREMENT', 'UUID v4', 'Snowflake', 'Redis INCR on a single node'], a: 2, why: 'Snowflake gives 4096 IDs/ms per worker with no coordination, sortable and in 64 bits.' },
    { q: 'Why is UUID v7 better than v4 as the key of a B-tree index?', o: ['It is shorter', 'It is sortable by time (timestamp in the first 48 bits): inserts go at the end and do not fragment', 'It is more random', 'The DB generates it'], a: 1, why: 'v4 is random → scattered inserts. v7 puts the time first. <b>Watch out:</b> here the ordering does not cause a problematic hotspot, because it is the B-tree index of <b>a single node</b> (writing at the end is good). With <b>range sharding</b> it would: every write would go to the same shard.' },
    { q: 'Snowflake: how many IDs can <b>one</b> worker generate in <b>one</b> millisecond?', o: ['1024', '4096', '2⁴¹', '64'], a: 1, why: '12 sequence bits = 2¹² = 4096.' }
  ]
});

/* ---------------- PR1 block ---------------- */
T6.pr = T6.pr || {};
T6.pr[1] = {
  body: () => `${matchHTML([
    ['<code>CLUSTER KEYSLOT "user:1001:name"</code>', 'Redis · a key\'s slot'],
    ['<code>redis-cli --cluster check …</code>', 'Redis · see the slot distribution'],
    ['<code>replicaof 127.0.0.1 6379</code>', 'Redis · configure a replica'],
    ['<code>INFO replication</code>', 'Redis · role, link and offset'],
    ['<code>rs.status()</code>', 'MongoDB · replica set status'],
    ['<code>mongodb://m1,m2,m3/?replicaSet=rs-tienda</code>', 'MongoDB · connect to the replica set'],
    ['<code>\'class\': \'NetworkTopologyStrategy\', \'europa\': 3</code>', 'Cassandra · replicas per datacentre'],
    ['<code>CONSISTENCY QUORUM;</code>', 'Cassandra · consistency level (cqlsh)']
  ], 'Match each command to what it does')}
  <div class="blk"><h4>Docker drills</h4><div class="grid2">
    <div class="kc"><h5>1 · Slots</h5><p>Run <code>CLUSTER KEYSLOT</code> with 3 keys and compare it with the calculator in station 1.1. <b>You should see:</b> exactly the same number.</p></div>
    <div class="kc"><h5>2 · Redis replication</h5><p><code>INFO replication</code> on the primary and on the replica. <b>You should see:</b> <code>role:master</code> / <code>role:slave</code>, <code>master_link_status:up</code> and <code>master_repl_offset</code> advancing.</p></div>
    <div class="kc"><h5>3 · Failover MongoDB</h5><p><code>rs.status()</code> → identify the PRIMARY. Stop its container and repeat. <b>You should see:</b> another node elected PRIMARY within seconds (majority election).</p></div>
    <div class="kc"><h5>4 · Cassandra multi-DC</h5><p>Create a keyspace with <code>NetworkTopologyStrategy</code>. <b>Ask yourself:</b> with RF=3 in one DC, how many replicas does QUORUM require? (→ 2)</p></div>
  </div></div>`,
  reflect: [
    ['If you choose <b>timestamp</b> as the shard key in an orders table, what hotspot appears? Which shard key would you choose?', 'The timestamp is <b>monotonically increasing</b>: with range, all new orders go to the shard holding the most recent interval, which receives every write while the others sit idle. I would choose a key with <b>high cardinality and even distribution</b> that appears in the frequent queries, such as <code>user_id</code> (with hash) or <code>hash(order_id)</code>. If time ordering is needed, I would use Snowflake/UUID v7-style IDs as the value, not as the range key.'],
    ['Why does Spotify use <b>asynchronous</b> replication for its catalogue? What would it lose with synchronous?', 'The catalogue is read constantly, changes little and tolerates a few seconds of lag (eventual consistency). With synchronous replication every write would wait for the ACK of every replica, including those in other regions: it would lose on <b>latency</b> and <b>availability</b> (one slow or failed replica would block writes) with no real benefit for the user.'],
    ['You are designing a WhatsApp-style system: messages must <b>always</b> arrive, even if late. Which replication strategy do you choose?', 'Prioritise <b>availability and durability</b> over immediate consistency (AP): <b>peer-to-peer/multi-region</b> replication (Cassandra-style) or <b>semi-synchronous</b> primary/replica, so that no acknowledged message is lost (e.g. writing with <code>QUORUM</code>/<code>w:majority</code>), and deliver with <b>eventual consistency</b>. I would add <b>idempotency</b> (a requestId per message) so that retries do not duplicate messages.']
  ]
};
