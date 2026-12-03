'use strict';
/* ===== Prácticas oficiales de T6 (PR1–PR3, enunciados de Aula Global del 20/11/2026) como casos prácticos =====
   Sustituye los bloques PR de s1/s2/s3 por los pasos reales de cada práctica. Las prácticas no puntúan:
   las respuestas modelo son material de estudio. */

const lstep = (id, num, title, inner) => `<div class="lstep" id="st-pr-${id}"><div class="lnum">${num}</div><div class="lbody"><h3>${title}</h3>${inner}</div></div>`;
const cmdBox = (title, code) => `<div class="cmdbox"><div class="cmdt">${title}</div><pre>${code}</pre></div>`;
const lookBox = html => `<div class="look"><b>👀 What you see.</b> ${html}</div>`;
const whyBox = html => `<div class="why2"><b>🧠 Why.</b> ${html}</div>`;
const trapBox = html => `<div class="warnbox"><b>Exam trap:</b> ${html}</div>`;
const labMap = (n, steps) => `<div class="labmap">${steps.map(([id, t], i) => `<a href="#/s/${n}/pr-${id}"><b>${i + 1}</b>${t}</a>`).join('')}</div>`;
const termAdd = (el, prompt, c, out, cls = '') => {
  el.insertAdjacentHTML('beforeend', `${c ? `<div class="tl"><span class="tp">${prompt}</span> ${esc(c)}</div>` : ''}${out != null && out !== '' ? `<div class="to ${cls}">${out}</div>` : ''}`);
  el.scrollTop = el.scrollHeight;
};

/* ---------- interactive terminals: each button runs one command against a shared state ---------- */
function tsimHTML(terms, stateFirst = true) {
  return `<div class="tsim" style="--tn:${terms.length}">${stateFirst ? '<div class="tstate"></div>' : ''}${terms.map(t => `<div class="tcol" data-t="${t.id}"><div class="tth">${t.title}</div>
    <div class="tbtns">${t.cmds.map((c, i) => `<button class="cmdbtn" data-c="${t.id}:${i}">${esc(c)}</button>`).join('')}</div><pre class="term"></pre></div>`).join('')}</div>
    <div class="row" style="justify-content:space-between;margin-top:8px"><div class="cap" style="flex:1"></div><button class="btn sm ghost" data-a="treset" title="Reset">⟲</button></div>`;
}
function tsimMount(root, { prompt, init, run, view, cap = '' }) {
  let s = init(); const st = $('.tstate', root);
  const draw = () => { if (st) st.innerHTML = view(s); };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (b) { const tid = b.dataset.c.split(":")[0], c = b.textContent; const r = run(s, c, tid) || {};
      termAdd($(`[data-t="${tid}"] .term`, root), r.prompt || prompt, c, r.out, r.cls); if (r.msg) $('.cap', root).innerHTML = r.msg;
      sfx(r.sfx || 'click'); draw(); if (r.flash && st) st.animate([{ boxShadow: `0 0 0 4px ${r.flash}` }, { boxShadow: '0 0 0 0 transparent' }], { duration: 600 }); return; }
    if (e.target.closest('[data-a=treset]')) { s = init(); $$('.term', root).forEach(t => t.innerHTML = ''); $('.cap', root).innerHTML = cap; draw(); sfx('whoosh'); }
  });
  $('.cap', root).innerHTML = cap; draw();
  return { draw, get s() { return s; } };
}
const keepRedrawing = (root, fn, ms = 250) => { const t = setInterval(() => { if (!root.isConnected) return clearInterval(t); fn(); }, ms); };
const redisTTL = (s, k) => !(k in s.keys) ? -2 : s.exp[k] == null ? -1 : Math.max(0, Math.round((s.exp[k] - Date.now()) / 1000));
const redisExpire = s => { Object.keys(s.exp).forEach(k => { if (s.exp[k] != null && s.exp[k] <= Date.now()) { delete s.keys[k]; delete s.exp[k]; } }); };
const ttlCard = (k, v, ttl, total) => `<div class="keycard ${ttl === -2 ? 'gone' : ''}"><div class="ttlring" style="--p:${ttl > 0 && total ? ttl / total * 100 : ttl === -1 ? 100 : 0}%"><span>${ttl === -2 ? '∅' : ttl === -1 ? '∞' : ttl + ' s'}</span></div>
  <div><code>${k}</code><div class="mono small">${ttl === -2 ? '(does not exist)' : esc(v)}</div><div class="tiny t3">TTL = ${ttl}</div></div></div>`;
const mysqlTable = (cols, rows) => { const w = cols.map((c, i) => Math.max(c.length, ...rows.map(r => String(r[i]).length)));
  const line = '+' + w.map(x => '-'.repeat(x + 2)).join('+') + '+'; const row = r => '| ' + r.map((v, i) => String(v).padStart(w[i])).join(' | ') + ' |';
  return [line, row(cols), line, ...rows.map(row), line, `${rows.length} row${rows.length === 1 ? '' : 's'} in set (0.00 sec)`].join('\n'); };
const qok = n => `Query OK, ${n} row${n === 1 ? '' : 's'} affected (0.01 sec)${n !== null ? `\nRows matched: ${n}  Changed: ${n}  Warnings: 0` : ''}`;

/* ============================== PR1 ============================== */
const OLD_REFLECT = { 1: T6.pr[1].reflect, 2: T6.pr[2].reflect, 3: T6.pr[3].reflect };
T6.pr[1] = {
  steps: [['p1', 'Redis Cluster'], ['p2', 'MongoDB: shard keys'], ['p3', 'Cassandra: consistency'], ['p4', 'Report']],
  body() { return `<div class="one">You set up three real clusters (Redis Cluster, sharded MongoDB and Cassandra) and check with data what the theory says: how keys are distributed, what a hotspot is, why shard key cardinality matters and what each consistency level requires.</div>
  ${labMap(1, this.steps)}

  ${lstep('p1', 1, 'Redis Cluster: 16384 slots spread over 3 nodes', `
    <div class="tiny t3" style="margin-bottom:8px">A cluster of 3 masters <b>with no replicas</b>. Two scripts: one distributes 10,000 keys and counts slots; the other compares writing the same key 10,000 times against writing different keys.</div>
    <div class="sim" data-sim="slots"><div class="sim-ctrl"><button class="btn sm pri" data-a="run">▶ Distribute 10,000 keys</button><span class="lbl">the same 10,000 keys <code>sensor:{i}:temperatura</code>, each with its real slot (CRC16 mod 16384)</span></div>
      <canvas class="slotc" width="900" height="80"></canvas>
      <div class="slotlab"><span>redis-1 · slots 0–5460</span><span>redis-2 · 5461–10922</span><span>redis-3 · 10923–16383</span></div>
      <div class="grid2" style="align-items:start"><pre class="term sout"></pre><div class="sbars"></div></div></div>
    <div class="sim" data-sim="hot" style="margin-top:12px"><div class="sim-ctrl">${segHTML('hm', [['hot', 'Same key (hotspot)'], ['dist', 'Different keys']], 'hot')}<button class="btn sm pri" data-a="go">▶ 10,000 × SET</button></div>
      <div class="nodes3"></div><div class="cap"></div></div>
    ${lookBox('The slots are split into three ranges (5461 / 5462 / 5461). The 10,000 keys occupy a few thousand slots with 1–4 keys each: the distribution is <b>even but not identical</b>.')}
    ${whyBox('The slot comes from the key, not from the node: <code>CRC16(key) mod 16384</code>. Different keys get spread out; <b>the same key always lands in the same slot</b> and therefore on the same node. On a laptop the timings barely differ: you do not see the hotspot in seconds, you see it in the fact that <b>a single node carries all the load</b>.')}
    ${trapBox('The lab cluster has no replicas: if a node goes down, <b>nobody can take over its slots</b>. The even distribution applies to <b>different</b> keys; a single key is never spread out.')}`)}

  ${lstep('p2', 2, 'MongoDB: low vs high cardinality shard key', `
    <div class="sim ks" data-sim="ks"><div class="tiny t3">Key space <code>usuario_id</code> 1–500, cut into <b>chunks</b>; each chunk belongs to a <b>shard</b>. Click a chunk to move it: it changes shard, not range.</div>
      <div class="ksstrip">${['MinKey, 125', '125, 250', '250, 375', '375, MaxKey'].map((r, i) => `<button class="ksc" data-i="${i}"><b>Chunk ${i + 1}</b><span>[ ${r} )</span></button>`).join('')}<i class="ksm"></i></div>
      <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path/><path/><path/><path/></svg>
      <div class="ksshards">${[1, 2].map(s => `<div class="kss" data-s="${s}"><b>shard${s}set</b> <span></span></div>`).join('')}</div>
      <input type="range" min="1" max="500" value="310" aria-label="usuario_id"><div class="cap"></div></div>
    ${cmdBox('pr1-sharding.js (the essentials)', `sh.enableSharding("tienda")
db.pedidos_baja.createIndex({ estado: 1 })                 <span class="c">// index that STARTS with the shard key</span>
db.pedidos_alta.createIndex({ usuario_id: 1, _id: 1 })
sh.shardCollection("tienda.pedidos_baja", { estado: 1 })                <span class="c">// 4 values → the bad one</span>
sh.shardCollection("tienda.pedidos_alta", { usuario_id: 1, _id: 1 })    <span class="c">// 500 users + _id → the good one</span>
sh.splitAt("tienda.pedidos_alta", { usuario_id: 125, _id: MinKey })     <span class="c">// split a chunk</span>
sh.moveChunk("tienda.pedidos_alta", { usuario_id: 300, _id: MinKey }, destino)   <span class="c">// move it</span>`)}
    <div data-sim="mongo"><div class="sim mtop"><div class="mcap cap"></div><div class="mcom"></div><div class="mcmds"></div><div class="bar"></div></div>
      <div class="sim mbot"><div class="mpanels"></div></div></div>
    ${lookBox('<code>pedidos_baja</code> ends up with <b>100 % on one shard</b>; <code>pedidos_alta</code>, with 2 + 2 chunks and ≈ 50/50. At the end, the script tries to move the “pendiente” chunk and MongoDB refuses.')}
    ${whyBox('A chunk is a <b>range of shard key values</b>. All documents with the same value must live in the same chunk, so with 4 statuses there are at most 4 chunks, and the “pendiente” documents (90 %) <b>cannot be split up</b>: there is nowhere to cut between them and together they weigh more than the maximum chunk size. With <code>usuario_id</code> (+ <code>_id</code>) there are hundreds of split points.')}
    ${trapBox('A <b>hashed</b> shard key does not fix low cardinality: the same value gives the same hash (this came up in EC2). The lab uses two collections because you cannot simply change the shard key of a collection that is already sharded.')}`)}

  ${lstep('p3', 3, 'Cassandra: ONE, QUORUM and ALL with RF = 3', `
    ${cmdBox('pr1-consistencia.cql', `CREATE KEYSPACE IF NOT EXISTS laboratorio
  WITH replication = {'class': 'NetworkTopologyStrategy', 'dc1': 3};
CREATE TABLE IF NOT EXISTS pedidos (usuario TEXT, id UUID, producto TEXT, total DECIMAL,
  PRIMARY KEY (usuario, id));          <span class="c">-- WHERE usuario = 'Ana' without ALLOW FILTERING</span>
<span class="k">CONSISTENCY ONE;</span>     INSERT INTO pedidos (...) VALUES ('Ana', uuid(), 'Camiseta', 15.00);
<span class="k">CONSISTENCY QUORUM;</span>  INSERT INTO pedidos (...) VALUES ('Bob', uuid(), 'Pantalón', 30.00);
<span class="k">CONSISTENCY ALL;</span>     INSERT INTO pedidos (...) VALUES ('Carlos', uuid(), 'Zapatos', 50.00);`)}
    <div class="sim" data-sim="cl"><div class="sim-ctrl">${segHTML('op', [['w', 'INSERT'], ['r', 'SELECT']], 'w')}${segHTML('cl', [['1', 'ONE'], ['2', 'QUORUM'], ['3', 'ALL']], '2')}<button class="btn sm pri" data-a="run">▶ Run</button><span class="lbl">👆 <b>Click cassandra2 or cassandra3</b> to simulate a failure</span></div>
      <div class="clsim"><div class="fbox cq">💻 cqlsh<small>connected to cassandra1</small></div>
        <div class="fbox cn" data-n="1">cassandra1<small>rack1 · coordinator and replica</small><span class="acks"></span></div>
        <div class="ccol">${[2, 3].map(k => `<div class="fbox cn can" data-n="${k}" role="button" tabindex="0" aria-pressed="false">cassandra${k}<small>rack${k} · replica</small><span class="kill"></span></div>`).join('')}</div></div>
      <pre class="term cout"></pre></div>
    ${lookBox('With all 3 nodes up, everything works at any level. Stop one node: ONE and QUORUM still work, ALL fails with <code>Unavailable</code>. Stop two: only ONE works. Compare INSERT and SELECT at the same level: the INSERT goes out to every replica; a SELECT at ONE never leaves cassandra1.')}
    ${whyBox('With RF = 3, ONE asks for 1 replica, QUORUM asks for <b>⌊3/2⌋+1 = 2</b> and ALL for all 3. <b>INSERT:</b> the coordinator sends the write to <b>every</b> replica in parallel, whatever the level; the level only decides how many acknowledgements it waits for before replying. <b>SELECT:</b> it only contacts <b>as many replicas as the level requires</b>. It asks the fastest one according to the snitch (here cassandra1 itself, which is also a replica) for the data, and the others for a <i>digest</i> (a hash) to compare.')}
    ${trapBox('<code>CONSISTENCY</code> is a <b>cqlsh</b> command, not a CQL one: it sets the level for the following statements in the session.')}`)}

  ${lstep('p4', 4, 'Report: verify and document', `<div class="tiny t3" style="margin-bottom:8px">The Step 4 questions. The lab's reflection questions are just below.</div>
    ${[['How many slots does Redis Cluster assign per node? Was the distribution even?', 'With 3 masters it assigns <b>5461, 5462 and 5461</b> slots (0–5460, 5461–10922, 10923–16383); 16384 in total. The 10,000 keys are spread <b>evenly on average but not identically</b>: they occupy a few thousand slots with 1–4 keys each, and each node gets ≈ a third. That is what you would expect from a hash (CRC16 mod 16384).'],
      ['What performance difference did you observe between the hotspot and distributed keys? When would it really show?', 'In the local test the performance difference was <b>small</b> because a single client was writing sequentially. With the hotspot, <b>every write went to the same slot and therefore to the same node</b>. With distributed keys, the writes were spread across several nodes. The difference would really show with <b>many clients writing at the same time</b>. The hotspot node would become the <b>bottleneck</b>, whereas several nodes could process writes in parallel and handle more operations per second.'],
      ['Why does the low-cardinality shard key end up with all the data on a single shard, while the high-cardinality one spreads out?', 'Chunks are <b>ranges of shard key values</b> and you cannot cut inside a single value. With <code>estado</code> (4 values) there are at most 4 chunks, and “pendiente” holds 90 %: its documents cannot be split from one another and weigh more than the maximum chunk size, so the chunk containing them <b>cannot be moved</b> (jumbo). With <code>{usuario_id, _id}</code> there are hundreds of distinct values: it is cut at 125/250/375 and 2 of the 4 chunks are moved → ≈ 50/50.'],
      ['When would you use ONE vs QUORUM vs ALL in Cassandra? What would have happened with QUORUM if one node had been down?', '<b>ONE</b>: lowest latency and highest availability when slightly stale data does not matter (logs, metrics, likes). <b>QUORUM</b>: the default balance; writing and reading with QUORUM gives W + R = 4 &gt; 3 → you read the latest value. <b>ALL</b>: almost never, because a single replica down blocks the operation. With one node down, <b>QUORUM keeps working</b>: it needs 2 replicas and 2 are still alive (ALL would fail).']]
      .map(([q, a], i) => openQHTML(q, a, 'pr1i' + i)).join('')}`)}`; },
  reflect: [
    ['<b>PR1:</b> If you had 10 million users, which shard key would you choose in MongoDB? Why?', '<code>usuario_id</code> (or the compound <code>{usuario_id: 1, _id: 1}</code>, as in PR1): <b>high cardinality</b> (10 M values) → it can be cut into many chunks and spread out; and the typical queries (“a user\'s orders”) go <b>to a single shard</b> instead of to all of them. If the IDs are increasing and many new users are created at once, <b>hashed</b> is better so you do not always load the last chunk. Avoid <code>estado</code> (low cardinality) or <code>fecha</code>/timestamp (monotonic → hotspot on the last shard).'],
    ['<b>PR1:</b> What would happen if a Redis Cluster node failed? Is data lost?', 'In PR1 the cluster is set up <b>with no replicas</b> (3 masters and nothing else), so there is none to promote. (In production you would normally have at least one replica per master.) That node\'s slots (≈ a third of the keys) become unavailable and, with the default configuration (<code>cluster-require-full-coverage yes</code>), the cluster stops accepting requests until the node comes back. Anything not persisted to disk is lost. With one replica per master, that replica would be promoted automatically (failover).'],
    ['<b>PR1:</b> In Cassandra, if you set W = 1 and R = 1 with N = 3 replicas, do you guarantee strong consistency? Why?', '<b>No.</b> W + R = 2 ≤ N = 3: the replica that acknowledges the write and the one that answers the read may be different, so you can read an old value. That is <b>eventual</b> consistency. For strong consistency you need W + R &gt; N (e.g. QUORUM + QUORUM = 2 + 2 &gt; 3).'],
    ['<b>PR1:</b> When would you choose synchronous vs asynchronous replication?', '<b>Synchronous</b> when you cannot lose an acknowledged write or read stale data: payments, balances, inventory (at the cost of higher latency and lower availability if a replica does not respond). <b>Asynchronous</b> when latency comes first and a small lag or loss is tolerable: catalogues, feeds, metrics, replicas in other regions. In between: semi-synchronous or <code>w: majority</code>.'],
    ['<b>PR1:</b> How does geographic latency affect the choice of consistency level?', 'If the replicas are in distant regions, a <b>global</b> QUORUM or ALL forces you to wait for round trips between continents (tens or hundreds of ms) on every operation. That is why multi-region setups usually require a quorum <b>within the region</b> (Cassandra has per-datacentre levels such as <code>LOCAL_QUORUM</code>, which are not in the slides) and replicate to the other regions asynchronously, accepting eventual consistency between regions. It is the “Else → Latency or Consistency” of PACELC.'],
    ...OLD_REFLECT[1]
  ],
  mount(root) {
    /* --- 1.2 slots --- */
    const sl = $('[data-sim=slots]', root), cv = $('.slotc', sl), ctx = cv.getContext('2d');
    const css = v => getComputedStyle(sl).getPropertyValue(v).trim() || '#888';
    const RANGES = [[0, 5460], [5461, 10922], [10923, 16383]], NCOL = ['--s1', '--s2', '--s3'], NAMES = ['redis-1', 'redis-2', 'redis-3'];
    const nodeOf = slot => slot <= 5460 ? 0 : slot <= 10922 ? 1 : 2;
    const KEYS = Array.from({ length: 10000 }, (_, i) => `sensor:${i}:temperatura`); let SLOTS = null;
    const slotsOf = () => SLOTS || (SLOTS = KEYS.map(keySlot));
    const base = () => { ctx.clearRect(0, 0, cv.width, cv.height); RANGES.forEach(([a, b], i) => { ctx.globalAlpha = .12; ctx.fillStyle = css(NCOL[i]); ctx.fillRect(a / 16384 * cv.width, 0, (b - a + 1) / 16384 * cv.width, cv.height); }); ctx.globalAlpha = 1; };
    const bars = (cnt, tot) => { $('.sbars', sl).innerHTML = NAMES.map((n, i) => `<div class="row" style="gap:8px;margin-bottom:6px"><b style="width:70px;color:var(${NCOL[i]})">${n}</b><div class="prog" style="flex:1;margin:0"><i style="width:${tot ? cnt[i] / tot * 100 : 0}%;background:var(${NCOL[i]})"></i></div><span class="tiny" style="width:92px">${cnt[i].toLocaleString('en')} keys</span></div>`).join('')
      + `<div class="tiny t3">slots per node: 5461 · 5462 · 5461</div>`; };
    base(); bars([0, 0, 0], 0); $('.sout', sl).textContent = '(distribution result)';
    let running = false;
    $('[data-a=run]', sl).addEventListener('click', () => {
      if (running) return; running = true; base(); const S = slotsOf(), cnt = new Map(), per = [0, 0, 0]; let i = 0;
      $('.sout', sl).textContent = '…';
      const step = () => {
        const end = Math.min(i + 250, S.length);
        for (; i < end; i++) { const s = S[i], c = (cnt.get(s) || 0) + 1; cnt.set(s, c); per[nodeOf(s)]++;
          ctx.fillStyle = css(NCOL[nodeOf(s)]); const x = Math.floor(s / 16384 * cv.width); ctx.fillRect(x, cv.height - c * 18, 1, 16); }
        bars(per, 10000); if (i % 1000 === 0) sfx('tick');
        if (i < S.length) return requestAnimationFrame(step);
        const v = [...cnt.values()], mn = Math.min(...v), mx = Math.max(...v);
        $('.sout', sl).textContent = `Total de slots utilizados: ${cnt.size}\nKeys por slot: min=${mn}, max=${mx}\nRatio max/min: ${(mx / mn).toFixed(2)}`;
        sfx('ok'); running = false;
      };
      requestAnimationFrame(step);
    });
    /* --- 1.3 hotspot --- */
    const hs = $('[data-sim=hot]', root); let hm = 'hot', hb = false;
    const HOTKEY = 'sensor:1:temperatura';
    const nodes = $('.nodes3', hs);
    nodes.innerHTML = NAMES.map((n, i) => `<div class="n3"><div class="n3bar"><i style="background:var(${NCOL[i]})"></i></div><b>${n}</b><span class="mono small n3c">0</span></div>`).join('');
    const hcap = () => { const sl0 = keySlot(HOTKEY); $('.cap', hs).innerHTML = hm === 'hot' ? `<code>SET ${HOTKEY}</code> × 10,000. Its slot is <b>${sl0}</b> → always <b>${NAMES[nodeOf(sl0)]}</b>.` : '<code>SET sensor:{i}:temperatura</code> for i = 0 … 9,999: each key has its own slot.'; };
    onSeg(hs, 'hm', v => { hm = v; hcap(); }); hcap();
    $('[data-a=go]', hs).addEventListener('click', () => {
      if (hb) return; hb = true; const fin = [0, 0, 0];
      if (hm === 'hot') fin[nodeOf(keySlot(HOTKEY))] = 10000; else slotsOf().forEach(s => fin[nodeOf(s)]++);
      const t0 = performance.now(), D = 1400; sfx('whoosh');
      const anim = now => { const p = Math.min(1, (now - t0) / D);
        $$('.n3', nodes).forEach((el, i) => { const v = Math.round(fin[i] * p); $('i', el).style.height = (v / 10000 * 100) + '%'; $('.n3c', el).textContent = v.toLocaleString('en'); el.classList.toggle('hotn', hm === 'hot' && fin[i] > 0); });
        if (p < 1) return requestAnimationFrame(anim);
        hb = false; sfx(hm === 'hot' ? 'bad' : 'ok');
        $('.cap', hs).innerHTML = hm === 'hot' ? '🔥 <b>Hotspot:</b> one node does all the work while the other two watch. With 100 clients at once, that node limits the whole system.' : '✓ <b>Distributed:</b> each node gets ≈ a third. Adding nodes really does spread the load.'; };
      requestAnimationFrame(anim);
    });

    /* --- 2 espacio de claves: valor → chunk → shard --- */
    const ks = $('[data-sim=ks]', root), own = [1, 1, 2, 2], LO = [1, 125, 250, 375, 501], ksIn = $('input', ks);
    const drawKS = () => { const id = +ksIn.value, k = LO.findIndex(v => id < v) - 1;
      $$('.ksc', ks).forEach((b, i) => { b.dataset.s = own[i]; b.classList.toggle('on', i === k); });
      $$('path', ks).forEach((p, i) => { const x = 12.5 + 25 * i, to = own[i] * 50 - 25; p.setAttribute('d', `M${x},0 C${x},18 ${to},16 ${to},34`); p.dataset.s = own[i]; p.classList.toggle('on', i === k); });
      $('.ksm', ks).style.left = (k + .06 + (id - LO[k]) / (LO[k + 1] - LO[k]) * .88) * 25 + '%';
      [1, 2].forEach(s => { const c = own.map((o, i) => o === s ? i + 1 : 0).filter(Boolean); $(`.kss[data-s="${s}"] span`, ks).textContent = c.length ? `· chunk${c.length > 1 ? 's' : ''} ${c.join(', ')}` : '· empty'; });
      $('.cap', ks).innerHTML = `<code>usuario_id: ${id}</code> → <b>chunk ${k + 1}</b> → <b>shard${own[k]}set</b>`; };
    ksIn.addEventListener('input', drawKS);
    $$('.ksc', ks).forEach((b, i) => b.addEventListener('click', () => { own[i] = 3 - own[i]; sfx('pop'); drawKS(); }));
    drawKS();

    /* --- 2 MongoDB shard keys --- */
    const mg = $('[data-sim=mongo]', root);
    const ST = [
      { c: '<b>Seed.</b> <code>pr1-pedidos.js</code> inserts 1,000 orders into <code>tienda.pedidos</code>: 500 distinct users, but the status is very unbalanced (70 % “pendiente”).', seed: true },
      { c: '<b>$out + index + shardCollection.</b> Copies the same orders into <code>pedidos_baja</code> and <code>pedidos_alta</code> and shards each one with its own key. Everything starts in <b>a single chunk</b> on the database\'s primary shard.',
        b: [{ r: 'MinKey → MaxKey', n: 1000, sh: 1 }], a: [{ r: 'MinKey → MaxKey', n: 1000, sh: 1 }] },
      { c: '<b>+30,000 orders</b>, even more unbalanced: 90 % “pendiente”. It is still one chunk: since MongoDB 6.0.3 there is no automatic splitting, so the script splits and moves by hand (and sets 1 MB chunks so the effect shows).',
        b: [{ r: 'MinKey → MaxKey', n: 31000, sh: 1 }], a: [{ r: 'MinKey → MaxKey', n: 31000, sh: 1 }] },
      { c: '<b>sh.splitAt.</b> High: cuts at <code>usuario_id</code> = 125, 250 and 375 → 4 similar chunks. Low: you can only cut where the status changes (completado, enviado) → 3 chunks, one of them huge.',
        b: [{ r: 'MinKey → completado', n: 650, sh: 1 }, { r: 'completado → enviado', n: 1300, sh: 1 }, { r: 'enviado → MaxKey', n: 29050, sh: 1 }],
        a: [{ r: 'MinKey → 125', n: 7688, sh: 1 }, { r: '125 → 250', n: 7750, sh: 1 }, { r: '250 → 375', n: 7750, sh: 1 }, { r: '375 → MaxKey', n: 7812, sh: 1 }] },
      { c: '<b>sh.moveChunk.</b> High: the chunks for <code>usuario_id</code> 300 and 450 move to the other shard. Low: the script tries to move the <code>[ enviado, MaxKey )</code> chunk, the one containing “pendiente”, and <b>MongoDB rejects it</b>: it weighs more than the maximum chunk size. You could cut at “pendiente” to separate “enviado”, but the “pendiente” part would still be too big and, since all its documents have the same value, it cannot be cut any further.', fx: true,
        b: [{ r: 'MinKey → completado', n: 650, sh: 1 }, { r: 'completado → enviado', n: 1300, sh: 1 }, { r: 'enviado → MaxKey', n: 29050, sh: 1, bad: true }],
        a: [{ r: 'MinKey → 125', n: 7688, sh: 1 }, { r: '125 → 250', n: 7750, sh: 1 }, { r: '250 → 375', n: 7750, sh: 2, mv: true }, { r: '375 → MaxKey', n: 7812, sh: 2, mv: true }] },
      { c: '<b>Result</b> (<code>getShardDistribution()</code>). Low: 100 % of the data on one shard. High: 2 + 2 chunks, ≈ 50/50. ', end: true,
        b: [{ r: 'MinKey → completado', n: 650, sh: 1 }, { r: 'completado → enviado', n: 1300, sh: 1 }, { r: 'enviado → MaxKey', n: 29050, sh: 1, bad: true }],
        a: [{ r: 'MinKey → 125', n: 7688, sh: 1 }, { r: '125 → 250', n: 7750, sh: 1 }, { r: '250 → 375', n: 7750, sh: 2 }, { r: '375 → MaxKey', n: 7812, sh: 2 }] }
    ];
    /* comandos reales de pr1-sharding.js para cada paso: [comunes, pedidos_baja, pedidos_alta] */
    const CMD = [
      ['db.pedidos.insertMany(docs);'],
      ['sh.enableSharding("tienda");',
        'db.pedidos.aggregate([{ $out: "pedidos_baja" }]);\ndb.pedidos_baja.createIndex({ estado: 1 });\nsh.shardCollection("tienda.pedidos_baja",\n  { estado: 1 });',
        'db.pedidos.aggregate([{ $out: "pedidos_alta" }]);\ndb.pedidos_alta.createIndex({ usuario_id: 1, _id: 1 });\nsh.shardCollection("tienda.pedidos_alta",\n  { usuario_id: 1, _id: 1 });'],
      ['db.getSiblingDB("config").settings.updateOne(\n  { _id: "chunksize" }, { $set: { value: 1 } }, { upsert: true });',
        'db.pedidos_baja.insertMany(lote);', 'db.pedidos_alta.insertMany(lote);'],
      ['',
        'sh.splitAt("tienda.pedidos_baja",\n  { estado: "completado" });\nsh.splitAt("tienda.pedidos_baja",\n  { estado: "enviado" });',
        [125, 250, 375].map(p => `sh.splitAt("tienda.pedidos_alta",\n  { usuario_id: ${p}, _id: new MinKey() });`).join('\n')],
      ['',
        'sh.moveChunk("tienda.pedidos_baja",\n  { estado: "pendiente" }, "shard2set");\n// ✗ error: cannot be moved',
        [300, 450].map(p => `sh.moveChunk("tienda.pedidos_alta",\n  { usuario_id: ${p}, _id: new MinKey() }, "shard2set");`).join('\n')],
      ['',
        'db.getSiblingDB(\'tienda\')\n  .pedidos_baja.getShardDistribution()',
        'db.getSiblingDB(\'tienda\')\n  .pedidos_alta.getShardDistribution()']
    ];
    const mcmd = c => c ? `<pre class="mcmd">${esc(c)}</pre>` : '';
    /* rango de un chunk [desde, hasta) */
    const chunkBox = (c, mid) => { const [lo, hi] = c.r.split(' → ');
      return `<div class="cb"><i>[</i> ${lo}, ${hi} <i>)</i></div>${mid}`; };
    /* slice = 'alta' | 'baja': en el paso de sh.splitAt los chunks salen de un solo bloque que se va cortando */
    const panel = (title, key, ch, slice) => { const tot = ch.reduce((x, c) => x + c.n, 0);
      const one = (c, j) => `<div class="chunk ${c.bad ? 'bad' : ''} ${c.mv ? 'mv' : ''}" style="min-height:${Math.round(36 + c.n / tot * 96)}px;--d:${j * .9 + .3}s">${slice && j ? '<i class="blade"></i>' : ''}${chunkBox(c, `${slice === 'baja' && j === 2 ? '<div class="cand">┄ another possible cut: “pendiente”<br>(the script does not make it)</div>' : ''}<div class="cfoot"><b>${c.n.toLocaleString('en')} docs</b>${c.bad ? '<em>🚫 cannot be moved</em>' : ''}</div>`)}</div>`;
      return `<div class="mcol"><div class="mh"><b>${title}</b> <code>${key}</code></div><div class="mshards">${[1, 2].map(sh => { const mine = ch.filter(c => c.sh === sh), n = mine.reduce((x, c) => x + c.n, 0), boxes = mine.map(one).join('');
        return `<div class="mshard"><div class="msh">${sh === 1 ? 'shard1set <small>(primary)</small>' : 'shard2set'}</div>${boxes ? (slice ? `<div class="slab ${slice}" style="--end:${(mine.length - 1) * .9 + .5}s">${boxes}</div>` : boxes) : '<div class="tiny t3" style="padding:10px">empty</div>'}
          <div class="mpct">${tot ? Math.round(n / tot * 1000) / 10 : 0} %</div></div>`; }).join('')}</div></div>`; };
    mg.addEventListener('click', e => { if (!e.target.closest('[data-replay]')) return; const p = $('.mpanels', mg); p.innerHTML = p.innerHTML; sfx('step'); });
    const SEED = [['pendiente', 700], ['enviado', 150], ['completado', 100], ['cancelado', 50]];
    const NOTE = { baja: '4 values → only <b>3 possible cuts</b>. It is cut at <b>completado</b> and <b>enviado</b>.', alta: 'Each line = one possible cut (500 users; not all are drawn). It is cut at <b>125, 250 and 375</b>.' };
    const note = k => `<div class="cutnote">${NOTE[k]} <button class="btn sm ghost" data-replay>↻ replay</button></div>`;
    const render = i => { const s = ST[i]; $('.mcap', mg).innerHTML = `<b>Step ${i + 1}.</b> ${s.c}`;
      const [com, cb, ca] = CMD[i]; $('.mcom', mg).innerHTML = mcmd(com);
      $('.mcmds', mg).innerHTML = cb ? [[cb, 'baja'], [ca, 'alta']].map(([c, k]) => `<div>${mcmd(c)}${i === 3 ? note(k) : ''}</div>`).join('') : '';
      $('.mpanels', mg).innerHTML = s.seed ? `<div class="seedh">${SEED.map(([e, n]) => `<div><span class="mono small">${e}</span><div class="prog" style="margin:0"><i style="width:${n / 7}%"></i></div><b class="small">${n}</b></div>`).join('')}<div class="tiny t3">tienda.pedidos · usuario_id: 1…500 (2 orders per user)</div></div>`
        : panel('pedidos_baja', '{ estado: 1 }', s.b, i === 3 && 'baja') + panel('pedidos_alta', '{ usuario_id: 1, _id: 1 }', s.a, i === 3 && 'alta')
          + '<div class="mlegend"><b>MinKey</b> = −∞ · <b>MaxKey</b> = +∞ · <b>[</b> includes the bound · <b>)</b> excludes it · statuses in alphabetical order.</div>'; };
    /* la tarjeta de shards tiene altura constante (la del paso más alto); la de arriba se adapta a su texto */
    const mp = $('.mpanels', mg), bar = $('.bar', mg); let cur = 0, wid = 0;
    const fit = () => { let max = 0; mg.classList.add('measuring'); mp.style.minHeight = '';
      ST.forEach((_, k) => { render(k); max = Math.max(max, mp.offsetHeight); });
      mg.classList.remove('measuring'); render(cur); mp.style.minHeight = max + 'px'; };
    /* al cambiar de paso se compensa el scroll para que los shards y los botones no se muevan en pantalla */
    stepper(bar, ST.length, i => { cur = i; const y = bar.getBoundingClientRect().top, de = document.documentElement; de.style.overflowAnchor = 'none';
      render(i); if (y) scrollBy({ top: bar.getBoundingClientRect().top - y, behavior: 'instant' }); requestAnimationFrame(() => de.style.overflowAnchor = '');
      const s = ST[i]; sfx(s.fx ? 'bad' : s.end ? 'win' : 'step'); });
    new ResizeObserver(() => { if (mg.clientWidth && mg.clientWidth !== wid) { wid = mg.clientWidth; fit(); } }).observe(mg);

    /* --- 3 Cassandra CL --- */
    const cs = $('[data-sim=cl]', root); let op = 'w', cl = 2, busy = false; const down = { 1: false, 2: false, 3: false };
    const CLN = { 1: 'ONE', 2: 'QUORUM', 3: 'ALL' }, N = k => $(`.cn[data-n="${k}"]`, cs), cq = $('.cq', cs), out = $('.cout', cs);
    const P = 'cqlsh:laboratorio>'; let row = 0; const USERS = [['Ana', 'Camiseta', '15.00'], ['Bob', 'Pantalón', '30.00'], ['Carlos', 'Zapatos', '50.00']];
    onSeg(cs, 'op', v => op = v); onSeg(cs, 'cl', v => cl = +v);
    cs.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.cn.can')) { e.preventDefault(); e.target.click(); } });
    cs.addEventListener('click', async e => {
      const nd = e.target.closest('.cn');
      if (nd && !busy) { const k = +nd.dataset.n; if (k === 1) return toast('Your cqlsh is connected to cassandra1: if you stop it, you lose the session.');
        down[k] = !down[k]; nd.classList.toggle('down', down[k]); nd.setAttribute('aria-pressed', down[k]); cs.classList.add('tried'); sfx(down[k] ? 'crash' : 'ok'); out.insertAdjacentHTML('beforeend', `<div class="to ${down[k] ? 'err' : 'ok'}">— cassandra${k} ${down[k] ? 'down' : 'back up'} —</div>`); return; }
      if (!e.target.closest('[data-a=run]') || busy) return; busy = true;
      const u = USERS[row % 3], stmt = op === 'w' ? `INSERT INTO pedidos (usuario, id, producto, total) VALUES ('${u[0]}', uuid(), '${u[1]}', ${u[2]});` : `SELECT usuario, producto, total FROM pedidos WHERE usuario = '${u[0]}';`;
      termAdd(out, P, `CONSISTENCY ${CLN[cl]};`, `Consistency level set to ${CLN[cl]}.`);
      const alive = [1, 2, 3].filter(k => !down[k]), ack = $('.acks', N(1));
      try {
        await travel(cq, N(1), { label: op === 'w' ? 'INSERT' : 'SELECT', ms: 900, soft: true });
        if (alive.length < cl) { await travel(N(1), cq, { label: '✗', color: 'var(--bad)', sound: 'bad', ms: 850, soft: true });
          termAdd(out, P, stmt, `NoHostAvailable: Unavailable: Error from server: code=1000 [Unavailable exception] message="Cannot achieve consistency level ${CLN[cl]}" info={'consistency': '${CLN[cl]}', 'required_replicas': ${cl}, 'alive_replicas': ${alive.length}}`, 'err');
          return; }
        let acks = 1; ack.textContent = `replies ${acks}/${cl}`; let fin;
        const done = new Promise(r => fin = r); if (acks >= cl) fin();
        /* INSERT: to every live replica in parallel. SELECT: only as many as the level needs; cassandra1 (the closest) reads the data locally and asks the others for a digest */
        const others = alive.filter(k => k !== 1), targets = op === 'w' ? others : others.slice(0, cl - 1);
        if (op === 'r') N(1).animate([{ boxShadow: '0 0 0 0 var(--ok)' }, { boxShadow: '0 0 0 10px transparent' }], { duration: 700 });
        targets.forEach((k, j) => travel(N(1), N(k), { label: op === 'w' ? 'write' : 'digest', delay: j * 220, ms: 850, soft: true, sound: j ? false : 'send' })
          .then(() => travel(N(k), N(1), { label: 'ok', color: 'var(--ok)', ms: 850, soft: true, sound: false })).then(() => { acks++; ack.textContent = `replies ${acks}/${cl}`; if (acks >= cl) fin(); }));
        await done; await travel(N(1), cq, { label: 'OK', color: 'var(--ok)', sound: 'ok', ms: 850, soft: true });
        termAdd(out, P, stmt, op === 'w' ? '' : ` usuario | producto | total\n---------+----------+-------\n${u[0].padStart(8)} | ${u[1].padEnd(8)} | ${u[2]}\n\n(1 rows)`, 'ok');
        if (op === 'w') row++;
      } finally { busy = false; setTimeout(() => ack.textContent = '', 1500); }
    });
  }
};

/* ============================== PR2 ============================== */
T6.pr[2] = {
  steps: [['p1', 'Cassandra: levels'], ['p2', 'Reservation with SETNX'], ['p3', 'Optimistic (version)'], ['p4', 'Soft hold with TTL']],
  body() { return `<div class="one">You test the consistency levels on a real 3-node Cassandra and three ways of solving “two users, one product”: an atomic reservation with <code>SETNX</code>, optimistic concurrency with a <code>version</code> column in MySQL, and a soft hold with TTL.</div>
  ${labMap(2, this.steps)}
  <div class="tiny t3" style="margin:-4px 0 14px">Why 3 nodes? With only one, QUORUM and ALL have no replicas to draw on and the experiment proves nothing.</div>

  ${lstep('p1', 1, 'Cassandra: can I read the old value?', `
    ${cmdBox('CQL', `CREATE KEYSPACE IF NOT EXISTS consistencia_lab
  WITH replication = {'class': 'NetworkTopologyStrategy', 'dc1': 3};
USE consistencia_lab;
CREATE TABLE IF NOT EXISTS inventario (producto_id UUID PRIMARY KEY, stock INT, precio DECIMAL);
<span class="k">CONSISTENCY ONE;</span>    INSERT INTO inventario (producto_id, stock, precio) VALUES (uuid(), 100, 25.00);
<span class="k">CONSISTENCY ONE;</span>    SELECT * FROM inventario;     <span class="c">-- may read stale data</span>
<span class="k">CONSISTENCY QUORUM;</span> SELECT * FROM inventario;     <span class="c">-- 2 of 3 replicas</span>
<span class="k">CONSISTENCY ALL;</span>    SELECT * FROM inventario;     <span class="c">-- all 3</span>`)}
    <div class="tiny t3">1.3 · Two terminals: in T1 an UPDATE with QUORUM; in T2, straight afterwards, a read with ONE. Here you can exaggerate the slow replica's delay to see it.</div>
    <div class="sim" data-sim="lag"><div class="sim-ctrl"><button class="btn sm pri" data-a="upd">T1 ▸ UPDATE stock = 99 (QUORUM)</button><span class="lbl">T2 reads with</span>${segHTML('rl', [['1', 'ONE'], ['2', 'QUORUM']], '1')}<button class="btn sm" data-a="read">T2 ▸ SELECT</button><button class="btn sm ghost" data-a="reset">⟲</button></div>
      <div class="row" style="margin:6px 0"><span class="lbl">Slow replica delay</span><input type="range" min="0" max="4000" step="250" value="2500" data-k="lag" style="flex:1;max-width:260px"><b class="lagv mono small"></b></div>
      <div class="reps3"></div><div class="grid2"><pre class="term t1"></pre><pre class="term t2"></pre></div><div class="verdict"></div></div>
    ${lookBox('With all 3 nodes on the same laptop you will almost never see the old value: every replica receives the write within milliseconds. But it is <b>not guaranteed</b>.')}
    ${whyBox('The coordinator sends the UPDATE to all 3 replicas and replies to T1 once 2 have acknowledged (QUORUM). If T2 reads with ONE it may hit the third. <b>QUORUM + ONE = 2 + 1 = 3, which is not &gt; 3</b>: there is no guaranteed overlap. With QUORUM + QUORUM (4 &gt; 3), there always is.')}`)}

  ${lstep('p2', 2, 'Atomic reservation with SETNX (pessimistic locking)', `
    <div class="sim" data-sim="setnx">${tsimHTML([{ id: 't1', title: 'Terminal 1 · user 12345', cmds: ['SETNX reserva:producto:42 usuario:12345', 'DEL reserva:producto:42', 'GET reserva:producto:42'] }, { id: 't2', title: 'Terminal 2 · user 67890', cmds: ['SETNX reserva:producto:42 usuario:67890', 'GET reserva:producto:42'] }])}</div>
    ${whyBox('<code>SETNX</code> = “SET if Not eXists”, and it is <b>atomic</b> (Redis runs one command at a time): of two simultaneous requests only one gets <code>1</code>. Whoever gets <code>0</code> knows someone else holds the reservation. It is released with <code>DEL</code>.')}
`)}

  ${lstep('p3', 3, 'Optimistic concurrency with a version (MySQL)', `
    <div class="tiny t3" style="margin-bottom:8px">Table <code>productos</code> with a <code>version</code> column; the row id = 1 starts with stock = 10 and version = 1. Two MySQL sessions at the same time.</div>
    <div class="sim" data-sim="opt">${tsimHTML([{ id: 't1', title: 'Terminal 1', cmds: ['SELECT id, stock, version FROM productos WHERE id = 1;', 'UPDATE productos SET stock = 9, version = 2 WHERE id = 1 AND version = 1;'] },
      { id: 't2', title: 'Terminal 2', cmds: ['SELECT id, stock, version FROM productos WHERE id = 1;', 'UPDATE productos SET stock = 8, version = 2 WHERE id = 1 AND version = 1;', 'UPDATE productos SET stock = 8, version = 3 WHERE id = 1 AND version = 2;'] }])}</div>
    ${whyBox('The condition <code>WHERE version = 1</code> compares the version you <b>read</b> with the one that is there <b>now</b>. If someone else wrote first, your UPDATE affects <b>0 rows</b>: there are no locks, only validation at write time. You have to re-read and retry.')}
    ${trapBox('“0 rows affected” is <b>not a MySQL error</b>: the application has to check the affected rows and react (in an API, typically <code>409 Conflict</code> and a retry).')}`)}

  ${lstep('p4', 4, 'Soft hold with TTL (Booking / Airbnb)', `
    <div class="sim" data-sim="hold">${tsimHTML([{ id: 't1', title: 'redis-cli', cmds: ['SETNX reserva:habitacion:42 usuario:12345', 'EXPIRE reserva:habitacion:42 900', 'TTL reserva:habitacion:42', 'DEL reserva:habitacion:42', 'SETNX reserva:habitacion:42 usuario:67890', 'EXPIRE reserva:habitacion:42 5', 'GET reserva:habitacion:42'] }])}</div>
    ${lookBox('<code>TTL</code> ≈ 900 after the EXPIRE; after the <code>DEL</code> (the user has paid), <code>-2</code>. With <code>EXPIRE … 5</code>, wait 6 s: the key disappears on its own.')}
    ${whyBox('The reservation is exclusive (<code>SETNX</code>) and <b>expires on its own</b> if the user does not pay: nobody locks the inventory indefinitely and no clean-up process is needed.')}
    ${trapBox('<code>TTL</code> returns <b>-2</b> if the key does not exist and <b>-1</b> if it exists but never expires. <code>SETNX</code> + <code>EXPIRE</code> are two commands: if the client goes down between them, the reservation never expires. As a single atomic command: <code>SET reserva:habitacion:42 usuario:12345 NX EX 900</code>.')}`)}`; },
  reflect: [
    ['<b>PR2:</b> In what scenario would you use consistency ALL in Cassandra? What is the cost?', 'When reading or acknowledging incomplete data is worse than not responding: e.g. a critical write that must be on <b>every</b> replica before carrying on, or a verification read. Cost: <b>latency</b> (you wait for the slowest replica) and <b>availability</b>: with a single replica down the operation fails. That is why it is rarely used; QUORUM + QUORUM already gives strong consistency.'],
    ['<b>PR2:</b> What are the differences between pessimistic and optimistic locking? When would you use each?', '<b>Pessimistic</b>: you lock before operating (<code>SELECT … FOR UPDATE</code>, <code>SETNX</code>); the others wait or fail. There is never a conflict, but throughput drops and there is a risk of deadlocks. For <b>high contention</b> and critical data (balance, Bizum). <b>Optimistic</b>: you do not lock; when writing you check the version and, if it changed, you retry. Cheap when conflicts are <b>rare</b> (Ticketmaster, profile editing); with high contention, retries shoot up.'],
    ['<b>PR2:</b> Why is Redis SETNX ideal for temporary reservations as in Booking/Airbnb?', 'Because it is <b>atomic</b> (only one user gets the key), <b>very fast</b> (in memory, &lt; 1 ms) and it combines with a <b>TTL</b>: if the user does not pay, the reservation is released on its own, with no clean-up processes or locked inventory. Even better with <code>SET … NX EX</code> as a single command.'],
    ['<b>PR2:</b> What would happen if you used consistency ONE for financial data?', 'With ONE a single replica is enough: a read can return an <b>old balance</b> (another replica has the new write) and an acknowledged write can be <b>lost</b> if that single replica goes down before propagating it. You could approve a payment against a balance that no longer exists (double spending). For money: QUORUM/QUORUM at the very least or, better, an ACID database.'],
    ['<b>PR2:</b> How is the Soft Hold combined with an asynchronous payment system?', 'On reserving: <code>SET … NX EX 900</code> → the user has 15 min. The payment is started; the gateway replies <b>later</b> (webhook/event). If “payment OK” arrives <b>before</b> it expires: the reservation is confirmed in the transactional (ACID) database and the hold is removed with <code>DEL</code>. If it does not arrive or fails: the TTL frees the room on its own. You have to cover the case “payment confirmed after expiry” (check availability when confirming and, if there is none left, refund) and make the confirmation <b>idempotent</b>, because the webhook may arrive more than once.'],
    ...OLD_REFLECT[2]
  ],
  mount(root) {
    /* --- 1.3 replica lag --- */
    const lg = $('[data-sim=lag]', root); let lag = 2500, rl = 1, val = [100, 100, 100], pend = null, written = false;
    const draw = () => { $('.reps3', lg).innerHTML = val.map((v, i) => `<div class="rep ${v === 99 ? 'new' : ''} ${pend && i === 2 && val[2] !== 99 ? 'lagging' : ''}" data-r="${i}"><b>replica ${i + 1}</b><span class="mono">stock = ${v}</span></div>`).join(''); $('.lagv', lg).textContent = lag + ' ms'; };
    const reset = () => { clearTimeout(pend); pend = null; val = [100, 100, 100]; written = false; $$('.term', lg).forEach(t => t.innerHTML = ''); const v = $('.verdict', lg); v.className = 'verdict'; v.innerHTML = 'Press T1 and, straight afterwards, T2.'; draw(); };
    $('[data-k=lag]', lg).addEventListener('input', e => { lag = +e.target.value; draw(); sfx('tick'); });
    onSeg(lg, 'rl', v => rl = +v);
    lg.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'reset') return reset();
      if (a === 'upd') { clearTimeout(pend); val = [100, 100, 100]; draw(); termAdd($('.t1', lg), 'cqlsh>', 'CONSISTENCY QUORUM; UPDATE inventario SET stock = 99 WHERE producto_id = …;', null);
        const R = $$('.rep', lg); sfx('send');
        await Promise.all([0, 1].map(i => travel($('.t1', lg), R[i], { label: 'stock=99', ms: 850, soft: true, sound: false }).then(() => { val[i] = 99; draw(); })));
        written = true; termAdd($('.t1', lg), '', '', '(OK: 2 of 3 replicas have acknowledged)', 'ok'); sfx('ok');
        pend = setTimeout(() => { val[2] = 99; pend = null; draw(); sfx('pop'); }, lag); draw(); return; }
      if (a === 'read') { const R = $$('.rep', lg); const pick = shuffle([0, 1, 2]).slice(0, rl);
        await Promise.all(pick.map((i, k) => travel($('.t2', lg), R[i], { label: '?', color: 'var(--s2)', ms: 850, soft: true, delay: k * 180, sound: k ? false : 'send' })));
        const got = Math.min(...pick.map(i => val[i])) === 99 || rl > 1 && pick.some(i => val[i] === 99) ? 99 : 100;
        termAdd($('.t2', lg), 'cqlsh>', `CONSISTENCY ${rl === 1 ? 'ONE' : 'QUORUM'}; SELECT stock FROM inventario;`, ` stock\n-------\n    ${got}\n\n(1 rows)   ← replica${pick.length > 1 ? 's' : ''} ${pick.map(i => i + 1).join(' and ')}`, got === 99 ? 'ok' : 'err');
        const v = $('.verdict', lg);
        if (!written) { v.className = 'verdict'; v.innerHTML = 'You have not written anything yet: every replica has 100.'; }
        else if (got === 100) { v.className = 'verdict bad'; v.innerHTML = '⚠ <b>Old value (100).</b> You hit the replica that does not have the UPDATE yet. QUORUM (2) + ONE (1) = 3, not &gt; 3.'; sfx('bad'); }
        else { v.className = 'verdict ok'; v.innerHTML = rl > 1 ? '✓ <b>99.</b> With QUORUM you read 2 replicas: at least one has the UPDATE (2 + 2 &gt; 3) and the most recent timestamp wins.' : '✓ <b>99</b>, this time. With ONE it depends on which replica answers: repeat while replica 3 is still behind.'; sfx('ok'); } } });
    reset();

    /* --- 2 SETNX --- */
    tsimMount($('[data-sim=setnx]', root), { prompt: '127.0.0.1:6379>', init: () => ({ v: null }),
      cap: 'Run them in order: T1 reserves, T2 tries, T1 releases, T2 reserves.',
      view: s => `<div class="keycard ${s.v ? '' : 'gone'}"><div class="ttlring" style="--p:${s.v ? 100 : 0}%"><span>${s.v ? '🔒' : '∅'}</span></div><div><code>reserva:producto:42</code><div class="mono small">${s.v ? esc(s.v) : '(does not exist: free)'}</div></div></div>`,
      run(s, c) { const [cm, , v] = c.split(' ');
        if (cm === 'SETNX') { if (s.v) return { out: '(integer) 0', cls: 'err', sfx: 'bad', msg: `<b>0</b>: already reserved by <code>${s.v}</code>. Nothing changes.` }; s.v = v; return { out: '(integer) 1', cls: 'ok', sfx: 'lock', flash: 'var(--ok)', msg: `<b>1</b>: reservation obtained by <code>${v}</code>.` }; }
        if (cm === 'DEL') { const had = !!s.v; s.v = null; return { out: `(integer) ${had ? 1 : 0}`, sfx: 'pop', msg: had ? 'Reservation released: someone else can reserve now.' : 'There was nothing to delete.' }; }
        return { out: s.v ? `"${s.v}"` : '(nil)' }; } });

    /* --- 3 optimistic --- */
    tsimMount($('[data-sim=opt]', root), { prompt: 'mysql>', init: () => ({ stock: 10, version: 1 }),
      cap: 'Both terminals read <b>version = 1</b>. Then both write with <code>WHERE version = 1</code>.',
      view: s => `<div class="mono small">productos</div><pre class="mtbl">${mysqlTable(['id', 'stock', 'version'], [[1, s.stock, s.version]]).split('\n').slice(0, -1).join('\n')}</pre>`,
      run(s, c, t) {
        if (c.startsWith('SELECT')) return { out: mysqlTable(['id', 'stock', 'version'], [[1, s.stock, s.version]]), msg: `${t.toUpperCase()} reads <b>version = ${s.version}</b>.` };
        const m = c.match(/stock = (\d+), version = (\d+) WHERE id = 1 AND version = (\d+)/); const [, ns, nv, cond] = m.map(Number);
        if (s.version === cond) { s.stock = ns; s.version = nv; return { out: qok(1), cls: 'ok', sfx: 'ok', flash: 'var(--ok)', msg: `✓ 1 row affected: the version was still ${cond}. Now stock = ${ns}, version = ${nv}.` }; }
        return { out: qok(0).replace('Rows matched: 0  Changed: 0', 'Rows matched: 0  Changed: 0'), cls: 'err', sfx: 'bad', flash: 'var(--bad)', msg: `✗ <b>0 rows</b>: the version is already ${s.version}, not ${cond}. Conflict detected: re-read (SELECT) and retry with <code>WHERE version = ${s.version}</code>.` }; } });

    /* --- 4 soft hold --- */
    const hd = $('[data-sim=hold]', root);
    const sim = tsimMount(hd, { prompt: '127.0.0.1:6379>', init: () => ({ keys: {}, exp: {}, tot: {} }),
      cap: 'Follow the order in the lab handout: reserve, set the TTL, check it, confirm (DEL)… and then the 5 s demo.',
      view: s => { redisExpire(s); const k = 'reserva:habitacion:42'; return ttlCard(k, s.keys[k], redisTTL(s, k), s.tot[k]); },
      run(s, c) { redisExpire(s); const [cm, k, v] = c.split(' ');
        if (cm === 'SETNX') { if (k in s.keys) return { out: '(integer) 0', cls: 'err', sfx: 'bad', msg: 'It already exists: the room is held by someone else.' }; s.keys[k] = v; s.exp[k] = null; return { out: '(integer) 1', cls: 'ok', sfx: 'lock', msg: `Hold created for <code>${v}</code>… but still <b>with no expiry</b> (TTL = -1).` }; }
        if (cm === 'EXPIRE') { if (!(k in s.keys)) return { out: '(integer) 0', cls: 'err', msg: 'EXPIRE on a key that does not exist returns 0.' }; s.exp[k] = Date.now() + +v * 1000; s.tot[k] = +v; return { out: '(integer) 1', cls: 'ok', sfx: 'tick', msg: `Expires in ${v} s${+v === 900 ? ' (15 min)' : ''}.` }; }
        if (cm === 'TTL') { const t = redisTTL(s, k); return { out: `(integer) ${t}`, msg: t === -2 ? '<b>-2</b>: the key does not exist.' : t === -1 ? '<b>-1</b>: it exists but never expires.' : `<b>${t} s</b> left.` }; }
        if (cm === 'DEL') { const had = k in s.keys; delete s.keys[k]; delete s.exp[k]; return { out: `(integer) ${had ? 1 : 0}`, sfx: 'pop', msg: had ? 'The user paid: hold deleted.' : 'There was no hold.' }; }
        return { out: k in s.keys ? `"${s.keys[k]}"` : '(nil)', msg: k in s.keys ? '' : '(nil): Redis deleted it on its own when the TTL ran out, without anyone running DEL.' }; } });
    let had = false; keepRedrawing(hd, () => { const s = sim.s, k = 'reserva:habitacion:42'; const before = k in s.keys; sim.draw(); if (had && before && !(k in s.keys)) sfx('pop'); had = k in s.keys; });
  }
};

/* ============================== PR3 ============================== */
T6.pr[3] = {
  steps: [['p1', 'Choice per component'], ['p2', 'Operations'], ['p3', 'Full architecture']],
  body() { return `<div class="one">A <b>selection and design</b> lab: you choose the database for each component of an e-commerce site, run their typical operations in Redis and MySQL, and design the full architecture with its synchronisation. MongoDB and Cassandra are only designed, not run.</div>
  ${labMap(3, this.steps)}

  ${lstep('p1', 1, 'Choosing a technology per component', `
    <div class="tiny t3" style="margin-bottom:8px">Decide first yourself (component → database → one sentence), applying the <a href="#/s/3/poliglota">8 questions from T6.3</a>. Then compare with the table.</div>
    ${dragSortHTML([['Product catalogue (search by multiple criteria)', 'MongoDB'], ['Shopping cart (temporary, high concurrency)', 'Redis'], ['Orders and payments (critical transactions)', 'MySQL'], ['Counters (views, likes, statistics)', 'Redis'], ['Recommendations and history (behaviour analysis)', 'Cassandra']], ['MongoDB', 'Redis', 'MySQL', 'Cassandra'], 'Drag each component to its database')}
    <details class="refdet"><summary>Reference table from the lab handout (look at it afterwards)</summary><div class="tbl"><table><tr><th>Component</th><th>Technology</th><th>Justification</th></tr>
      <tr><td>Catalogue</td><td>MongoDB</td><td>Hierarchical data, built-in search, flexible schema</td></tr>
      <tr><td>Cart</td><td>Redis</td><td>Latency &lt;1 ms, TTL, high concurrency, temporary data</td></tr>
      <tr><td>Orders/Payments</td><td>MySQL</td><td>ACID transactions, referential integrity, history</td></tr>
      <tr><td>Counters</td><td>Redis</td><td>Atomic INCR, sub-millisecond latency</td></tr>
      <tr><td>Recommendations and history</td><td>Cassandra</td><td>Massive writes (order and action history), high availability, time-series</td></tr></table></div>
      <div class="tiny t3">“Your decision —not the table— is what is assessed”: if you choose something else, justify it.</div></details>`)}

  ${lstep('p2', 2, 'Representative operations', `
    <h4 class="small muted">a · Catalogue in MongoDB (reference: not run)</h4>
    <div class="grid2" style="align-items:start"><pre>db.productos.insertOne({
  nombre: "Camiseta UC3M", precio: 15.00,
  categorias: ["ropa", "accesorios"],
  attributes: { talla: ["S","M","L","XL"],
                color: ["azul","blanco"] },
  stock: 150 })
db.productos.find({ precio: { $lte: 20 },
                    categorias: "ropa" })
            .sort({ precio: 1 })</pre>
      <div class="kc"><h5>Why MongoDB</h5><p>Each category has <b>different attributes</b> (sizes, colours…): a flexible schema, with no empty columns. <code>categorias: "ropa"</code> matches if the array <b>contains</b> “ropa”; it is combined with the price filter and sorted.</p></div></div>

    <h4 class="small muted" style="margin-top:14px">b · Cart in Redis</h4>
    <div class="sim" data-sim="cart">${tsimHTML([{ id: 't1', title: 'redis-cli', cmds: [`HSET carrito:usuario:12345 producto:42 '{"nombre":"Camiseta","cantidad":2,"precio":15.00}'`, 'EXPIRE carrito:usuario:12345 1800', 'HGETALL carrito:usuario:12345', 'TTL carrito:usuario:12345', 'HDEL carrito:usuario:12345 producto:42'] }])}</div>

    <h4 class="small muted" style="margin-top:14px">c · Order in MySQL with an ACID transaction</h4>
    <div class="sim" data-sim="tx"><div class="sim-ctrl"><span class="lbl">Stock of product 42</span>${segHTML('sk', [['150', '150 (seeded)'], ['1', '1 (what if there isn\'t enough?)']], '150')}</div>
      <div class="txbtns"></div><div class="grid2" style="align-items:start"><pre class="term txo"></pre><div class="txstate"></div></div><div class="verdict"></div></div>

    <h4 class="small muted" style="margin-top:14px">d · Counters in Redis</h4>
    <div class="sim" data-sim="cnt">${tsimHTML([{ id: 't1', title: 'redis-cli', cmds: ['INCR views:producto:42', 'INCR likes:producto:42', 'INCRBY web:visits:2026-08-25 1', 'GET views:producto:42'] }])}</div>
    ${trapBox('In the transaction, if <code>UPDATE … WHERE id = 42 AND stock &gt;= 2</code> affects <b>0 rows</b>, MySQL <b>does not abort</b>: the COMMIT would confirm the order and the payment without deducting stock. The application has to check the affected rows and <b>ROLLBACK</b>. Try it with stock = 1.')}`)}

  ${lstep('p3', 3, 'Full architecture and synchronisation', `
    <div class="sim" data-sim="arch3"><div class="sim-ctrl"><button class="btn sm pri" data-a="order">🛒 New order</button><button class="btn sm" data-a="cass">💀 Take Cassandra down</button><span class="lbl">Synchronise with</span>${segHTML('sync', [['cdc', 'CDC (MySQL log)'], ['dual', 'The app writes to both']], 'cdc')}<button class="btn sm ghost" data-a="reset">⟲</button></div>
      <div class="a3"><div class="fbox on a3app">Web application</div><div class="fbox on a3gw"><b>Data Gateway</b></div>
        <div class="a3dbs"><div class="fbox" data-d="redis">Redis<small>cache · cart · counters</small></div><div class="fbox" data-d="mongo">MongoDB<small>catalogue · search</small></div><div class="fbox" data-d="mysql">MySQL<small>orders · payments</small></div><div class="fbox" data-d="cass">Cassandra<small>recommendations · history</small></div></div>
        <div class="fbox a3cdc">CDC / Kafka<small>MySQL binlog → history</small><span class="qbadge"></span></div></div>
      <div class="grid3" style="margin-top:10px"><div class="stat"><span class="tiny">orders in MySQL</span><span class="big-num c1">0</span></div><div class="stat"><span class="tiny">orders in the history (Cassandra)</span><span class="big-num c2">0</span></div><div class="stat"><span class="tiny">changes waiting in the log</span><span class="big-num c3">0</span></div></div>
      <div class="cap"></div></div>
    <div class="tiny t3" style="margin:6px 0">The CDC/Kafka arrow is conceptual: Kafka is not used in the course. What you need to be able to justify is why that synchronisation is needed and what happens without it.</div>
    ${[['<b>Mission 1.</b> Draw your architecture and justify each component.', 'Application → <b>Data Gateway</b> (a single entry point that routes requests: the client does not know which database holds each piece of data) → <b>Redis</b> (cart with TTL and counters with INCR: &lt; 1 ms, temporary data), <b>MongoDB</b> (catalogue with variable attributes and search by several criteria), <b>MySQL</b> (orders and payments: ACID and referential integrity, the <b>source of truth</b>) and <b>Cassandra</b> (history and recommendations: massive writes, high availability, time-series). <b>CDC</b> arrow MySQL → Cassandra. Each choice answers one of the 8 questions: ACID? → MySQL; latency &lt; 1 ms? → Redis; massive writes? → Cassandra; hierarchical/flexible schema? → MongoDB.'],
      ['<b>Mission 2.</b> How do you synchronise MySQL with the Cassandra history? Defend your choice.', '<b>CDC</b>: a connector reads the MySQL <b>binlog</b> and publishes each change (e.g. to Kafka) so it gets written to Cassandra. The application writes <b>only once</b> (to MySQL); with <b>dual writes</b> from the app, if one of the two fails the data diverges and there is no transaction spanning two databases (2PC would be slow and blocking). Acceptable delay: seconds, because the history and recommendations tolerate eventual consistency.'],
      ['<b>Mission 3.</b> What happens to the synchronisation if Cassandra goes down for an hour? Are orders lost? Where does the “true” system live?', '<b>No orders are lost</b>: they keep being stored in <b>MySQL, which is the source of truth</b> (ACID). The changes stay in the binlog / in Kafka and the consumer applies them to Cassandra when it comes back: the history lags behind during that hour (eventual consistency) and then catches up. Condition: the log/Kafka retention must cover the outage. With dual writes in the app, on the other hand, that hour\'s orders would be missing from the history unless there are retries.']]
      .map(([q, a], i) => openQHTML(q, a, 'pr3m' + i)).join('')}`)}`; },
  reflect: [
    ['<b>PR3:</b> Why would you not use MySQL for the shopping cart?', 'The cart is <b>temporary</b>, changes constantly and has a lot of concurrency: in MySQL every change is a disk write with a transaction and indexes, and abandoned carts would have to be deleted by hand. It needs neither ACID nor referential integrity. Redis solves it with a <b>hash per user</b>, latency &lt; 1 ms and a <b>TTL</b> (the abandoned cart expires on its own). When the purchase is made, the order does go to MySQL.'],
    ['<b>PR3:</b> How would you synchronise changes from MySQL to the Cassandra history in real time, without the application writing them twice?', 'With <b>CDC</b>: Debezium (or another connector) reads the MySQL <b>binlog</b> without running queries, publishes each change as an event to Kafka, and a consumer writes it to Cassandra. Latency from ms to seconds, minimal load on MySQL and a single write from the application.'],
    ['<b>PR3:</b> Which concurrency pattern would you use for product stock? Why?', 'A <b>conditional atomic update</b> (mixed): <code>UPDATE productos SET stock = stock - 2 WHERE id = 42 AND stock &gt;= 2</code> inside the transaction, checking the affected rows (0 → out of stock → ROLLBACK). It never oversells and does not need to lock beforehand. With very high contention on one product (Black Friday), pessimistic (<code>SELECT … FOR UPDATE</code>); if conflicts are rare, optimistic with a version. To hold stock while payment goes through, a soft hold in Redis.'],
    ['<b>PR3:</b> What kind of IDs would you use for each component? Snowflake, UUID v7 or Redis INCR?', '<b>Orders and payments</b>: Snowflake or UUID v7 (unique without coordination, <b>sortable by time</b> → good for indexes; Snowflake is more compact, 64 bits). <b>History in Cassandra</b>: UUID v7 / TimeUUID (sortable for clustering by time). <b>Catalogue</b>: MongoDB\'s ObjectId (it also carries a timestamp). <b>Visible, sequential numbers</b> (order number for the customer, invoices): Redis <code>INCR</code>/<code>INCRBY</code> in batches. Avoid AUTO_INCREMENT if data is spread across nodes.'],
    ['<b>PR3:</b> How would you handle a Redis failure without losing a user\'s cart?', 'In-memory Redis can lose data if it goes down: enable <b>persistence</b> (AOF/RDB) and <b>replication</b> with failover (Sentinel or Redis Cluster with replicas). Also, degrade gracefully: if Redis does not respond, store the cart on the <b>client</b> (cookie/localStorage) or in a backup database and rebuild it when Redis comes back. The critical part (the order) already goes to MySQL at payment.'],
    ...OLD_REFLECT[3]
  ],
  mount(root) {
    /* --- carrito --- */
    const ca = $('[data-sim=cart]', root);
    const cart = tsimMount(ca, { prompt: '127.0.0.1:6379>', init: () => ({ h: {}, exp: null }),
      cap: 'One <b>hash</b> per user: each field is a product. The TTL applies to the whole cart.',
      view: s => { if (s.exp && s.exp <= Date.now()) { s.h = {}; s.exp = null; } const ex = Object.keys(s.h).length > 0, ttl = !ex ? -2 : s.exp ? Math.round((s.exp - Date.now()) / 1000) : -1;
        return `<div class="keycard ${ex ? '' : 'gone'}"><div class="ttlring" style="--p:${ttl > 0 ? ttl / 18 : ttl === -1 ? 100 : 0}%"><span>${ttl === -2 ? '∅' : ttl === -1 ? '∞' : ttl + ' s'}</span></div><div><code>carrito:usuario:12345</code> <span class="tiny t3">(hash)</span>${ex ? Object.entries(s.h).map(([f, v]) => `<div class="mono small">${f} → ${esc(v)}</div>`).join('') : '<div class="mono small">(empty / does not exist)</div>'}</div></div>`; },
      run(s, c) { const p = c.split(' ');
        if (p[0] === 'HSET') { const nw = !(p[2] in s.h); s.h[p[2]] = c.slice(c.indexOf("'") + 1, -1); return { out: `(integer) ${nw ? 1 : 0}`, cls: 'ok', sfx: 'pop', msg: nw ? 'Product added (1 = new field).' : 'Field updated (0 = it already existed).' }; }
        if (p[0] === 'EXPIRE') { if (!Object.keys(s.h).length) return { out: '(integer) 0', cls: 'err', msg: 'The cart does not exist.' }; s.exp = Date.now() + 1800e3; return { out: '(integer) 1', cls: 'ok', sfx: 'tick', msg: 'The whole cart expires in 30 min if the user does not come back.' }; }
        if (p[0] === 'HGETALL') { const e = Object.entries(s.h); return { out: e.length ? e.flatMap(([f, v], i) => [`${2 * i + 1}) "${f}"`, `${2 * i + 2}) "${v.replace(/"/g, '\\"')}"`]).join('\n') : '(empty array)' }; }
        if (p[0] === 'TTL') { const ex = Object.keys(s.h).length; return { out: `(integer) ${!ex ? -2 : s.exp ? Math.round((s.exp - Date.now()) / 1000) : -1}` }; }
        const had = p[2] in s.h; delete s.h[p[2]]; if (!Object.keys(s.h).length) s.exp = null; return { out: `(integer) ${had ? 1 : 0}`, sfx: 'pop', msg: had ? 'Product removed. With no fields left, Redis deletes the whole key.' : 'It was not in the cart.' }; } });
    keepRedrawing(ca, cart.draw, 1000);

    /* --- transacción --- */
    const tx = $('[data-sim=tx]', root); let sk0 = 150, st, step;
    const STEPS = [['BEGIN;'], ['INSERT INTO pedidos (usuario_id, fecha, total) VALUES (12345, NOW(), 30.00);'], ['UPDATE productos SET stock = stock - 2 WHERE id = 42 AND stock >= 2;'], ["INSERT INTO pagos (pedido_id, monto, estado) VALUES (LAST_INSERT_ID(), 30.00, 'completado');"], ['COMMIT;'], ['ROLLBACK;']];
    const initTx = () => { st = { c: { stock: sk0, ped: 3, pag: 2 }, w: null, affected: null }; step = 0; $('.txo', tx).innerHTML = ''; const v = $('.verdict', tx); v.className = 'verdict'; v.innerHTML = ''; drawTx(); };
    const drawTx = () => { const w = st.w || st.c;
      $('.txbtns', tx).innerHTML = STEPS.map(([c], i) => `<button class="cmdbtn ${i === 5 ? 'rb' : ''}" data-x="${i}" ${(i === 5 ? !st.w : i !== step) ? 'disabled' : ''}>${esc(c)}</button>`).join('') + '<button class="btn sm ghost" data-x="r">⟲</button>';
      const pend = (a, b) => st.w && a !== b ? ' class="pend"' : '';
      $('.txstate', tx).innerHTML = `<div class="tiny t3">${st.w ? '🟡 inside the transaction (others cannot see it yet)' : '🟢 committed data'}</div>
        <table class="mini"><tr><th colspan="2">productos (id = 42)</th></tr><tr><td>stock</td><td${pend(w.stock, st.c.stock)}>${w.stock}</td></tr></table>
        <table class="mini"><tr><th>pedidos</th><th>pagos</th></tr><tr><td${pend(w.ped, st.c.ped)}>${w.ped} rows</td><td${pend(w.pag, st.c.pag)}>${w.pag} rows</td></tr></table>`; };
    onSeg(tx, 'sk', v => { sk0 = +v; initTx(); });
    tx.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'r') return initTx();
      const i = +b.dataset.x, o = $('.txo', tx), v = $('.verdict', tx); let out = '';
      if (i === 0) { st.w = { ...st.c }; out = 'Query OK, 0 rows affected (0.00 sec)'; }
      else if (i === 1) { st.w.ped++; out = qok(1).split('\n')[0]; }
      else if (i === 2) { const ok = st.w.stock >= 2; if (ok) st.w.stock -= 2; st.affected = ok ? 1 : 0; out = qok(st.affected); if (!ok) { v.className = 'verdict mid'; v.innerHTML = '⚠ <b>0 rows affected</b>: there is not enough stock, but <b>the transaction is still open</b>. COMMIT or ROLLBACK?'; sfx('bad'); } }
      else if (i === 3) { st.w.pag++; out = qok(1).split('\n')[0]; }
      else if (i === 4) { st.c = st.w; st.w = null; out = 'Query OK, 0 rows affected (0.01 sec)';
        if (st.affected === 0) { v.className = 'verdict bad'; v.innerHTML = '✗ <b>Inconsistent:</b> an order and a payment have been committed <b>without deducting stock</b>. The app should have checked the affected rows and run ROLLBACK.'; sfx('bad'); }
        else { v.className = 'verdict ok'; v.innerHTML = '✓ COMMIT: order, stock (150 → 148) and payment are committed <b>together</b>. If anything had failed earlier, ROLLBACK would undo it all (atomicity).'; sfx('win'); } }
      else { st.w = null; out = 'Query OK, 0 rows affected (0.00 sec)'; v.className = 'verdict ok'; v.innerHTML = '↩ ROLLBACK: <b>nothing</b> is left of the order or the payment. All or nothing.'; sfx('whoosh'); }
      termAdd(o, 'mysql>', STEPS[i][0], out, i === 2 && st.affected === 0 ? 'err' : ''); if (i < 2 || i === 3) sfx('click');
      step = i >= 4 ? 99 : i + 1; drawTx(); });
    initTx();

    /* --- contadores --- */
    tsimMount($('[data-sim=cnt]', root), { prompt: '127.0.0.1:6379>', init: () => ({ v: {} }),
      cap: '<code>INCR</code> is atomic: even if a thousand clients run it at once, none of them loses an increment.',
      view: s => `<div class="cnts">${[['views:producto:42', '👁 views'], ['likes:producto:42', '❤ likes'], ['web:visits:2026-08-25', '🌐 web visits']].map(([k, l]) => `<div class="stat"><span class="tiny">${l}</span><span class="big-num">${s.v[k] || 0}</span><span class="tiny mono">${k}</span></div>`).join('')}</div>`,
      run(s, c) { const [cm, k, n] = c.split(' ');
        if (cm === 'GET') return { out: k in s.v ? `"${s.v[k]}"` : '(nil)', msg: 'GET returns the counter as a string.' };
        s.v[k] = (s.v[k] || 0) + (cm === 'INCRBY' ? +n : 1); return { out: `(integer) ${s.v[k]}`, cls: 'ok', sfx: 'pop', msg: s.v[k] === 1 ? 'The first time it returns 1 (the key did not exist: Redis starts from 0).' : `Now at ${s.v[k]}.` }; } });

    /* --- arquitectura --- */
    const ar = $('[data-sim=arch3]', root); let mode = 'cdc', cdown = false, c1 = 0, c2 = 0, q = 0, lost = 0, busy = false;
    const B = sel => $(sel, ar), D = d => $(`[data-d=${d}]`, ar);
    const upd = () => { $('.c1', ar).textContent = c1; $('.c2', ar).textContent = c2; $('.c3', ar).textContent = q; $('.qbadge', ar).textContent = q ? q + ' queued' : '';
      D('cass').classList.toggle('down', cdown); B('.a3cdc').classList.toggle('hide', mode !== 'cdc'); $('[data-a=cass]', ar).textContent = cdown ? '🩹 Bring Cassandra back' : '💀 Take Cassandra down'; };
    const cap = h => $('.cap', ar).innerHTML = h;
    const reset = () => { cdown = false; c1 = c2 = q = lost = 0; upd(); cap(mode === 'cdc' ? 'The app writes the order <b>only to MySQL</b>; CDC copies the change from the binlog to the history.' : 'The app writes the order to MySQL <b>and also</b> to Cassandra.'); };
    onSeg(ar, 'sync', v => { mode = v; reset(); });
    ar.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a || busy) return;
      if (a === 'reset') return reset();
      if (a === 'cass') { cdown = !cdown; upd(); sfx(cdown ? 'crash' : 'ok');
        if (!cdown && mode === 'cdc' && q) { busy = true; cap(`Cassandra is back: the consumer applies the <b>${q}</b> pending changes from the log.`);
          while (q) { await travel(B('.a3cdc'), D('cass'), { label: 'Δ', ms: 380, sound: 'tick' }); q--; c2++; upd(); }
          busy = false; sfx('win'); cap('✓ History up to date: no orders lost. That was <b>eventual consistency</b>: delayed, but complete.'); }
        else cap(cdown ? '💀 Cassandra is down. Place some orders and see what happens to the history.' : 'Cassandra is back.'); return; }
      busy = true;
      try {
        await travel(B('.a3app'), B('.a3gw'), { label: 'POST /pedido', ms: 450 });
        await travel(B('.a3gw'), D('mysql'), { label: 'INSERT', ms: 450 }); c1++; upd(); sfx('ok');
        if (mode === 'cdc') { await travel(D('mysql'), B('.a3cdc'), { label: 'binlog', ms: 450, sound: 'tick' });
          if (cdown) { q++; upd(); cap(`MySQL (source of truth) has the order. Cassandra is down: the change <b>waits in the log</b> (${q} queued).`); }
          else { await travel(B('.a3cdc'), D('cass'), { label: 'Δ', ms: 450 }); c2++; upd(); cap('✓ A single write from the app; the history is updated via CDC within seconds.'); } }
        else { if (cdown) { await travel(B('.a3gw'), D('cass'), { label: 'INSERT', color: 'var(--bad)', ms: 450, sound: 'bad' }); lost++;
            cap(`✗ The second write fails: the history has lost <b>${lost}</b> order(s). MySQL and Cassandra <b>diverge</b> and the app would have to retry on its own.`); }
          else { await travel(B('.a3gw'), D('cass'), { label: 'INSERT', ms: 450 }); c2++; upd(); cap('It works… as long as both databases respond. They are two writes with no shared transaction.'); } }
      } finally { busy = false; }
    });
    reset();
  }
};

/* ---------- lab cross-references shown at the top of each station ---------- */
T6.labRefs = {
  particionado: [['PR1 · Step 1', '#/s/1/pr-p1', 'slots and hotspots in Redis Cluster'], ['PR1 · Step 2', '#/s/1/pr-p2', 'shard keys in MongoDB']],
  anillo: [['PR1 · Step 1', '#/s/1/pr-p1', 'Redis Cluster uses 16384 fixed slots']],
  replicacion: [['PR1 · Step 3', '#/s/1/pr-p3', 'RF = 3 in Cassandra']],
  quorum: [['PR1 · Step 3', '#/s/1/pr-p3', 'ONE / QUORUM / ALL with a node down'], ['PR2 · Step 1', '#/s/2/pr-p1', 'reading the old value']],
  niveles: [['PR2 · Step 1', '#/s/2/pr-p1', 'consistency in Cassandra']],
  concurrencia: [['PR2 · Step 2', '#/s/2/pr-p2', 'SETNX'], ['PR2 · Step 3', '#/s/2/pr-p3', 'version in MySQL'], ['PR2 · Step 4', '#/s/2/pr-p4', 'soft hold with TTL']],
  acid: [['PR3 · Step 2', '#/s/3/pr-p2', 'the order transaction']],
  ids: [['PR3 · Step 2', '#/s/3/pr-p2', 'counters with INCR']],
  sqlnosql: [['PR3 · Step 2', '#/s/3/pr-p2', 'catalogue in MongoDB']],
  poliglota: [['PR3 · Step 1', '#/s/3/pr-p1', 'choice per component'], ['PR3 · Step 3', '#/s/3/pr-p3', 'full architecture']],
  cdc: [['PR3 · Step 3', '#/s/3/pr-p3', 'MySQL → history in Cassandra']],
  cqrs: [['PR3 · Step 3', '#/s/3/pr-p3', 'full architecture']],
  gateway: [['PR3 · Step 3', '#/s/3/pr-p3', 'Data Gateway']]
};
