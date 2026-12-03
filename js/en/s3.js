'use strict';
/* ===== Sesión 3 — Modelado y persistencia políglota (T6.3) ===== */

/* ---------------- 3.1 SQL vs NoSQL ---------------- */
T6.stations.push({
  id: 'sqlnosql', s: 3, title: 'SQL vs NoSQL: normalise, embed or reference', nodes: ['SQL vs NoSQL'], src: 'T6.3.1',
  one: 'SQL normalises (3NF) and rebuilds the data with JOINs. NoSQL models by access pattern: embed what is always read together and reference what is shared or large.',
  oneSub: '«Normalisation removes redundancy but complicates queries; denormalisation simplifies queries but you must keep it in sync.» (Fowler)',
  body: () => `<div class="sim" data-sim="model"><div class="sim-ctrl">${segHTML('m', [['sql', 'Normalised SQL'], ['emb', 'NoSQL: embed'], ['ref', 'NoSQL: reference']], 'sql')}</div>
    <div class="grid2" style="align-items:start"><div class="mv"></div><pre class="code"></pre></div><div class="cap"></div></div>
  <div class="blk"><h4>Embed vs reference</h4>${T6.tables.embed}</div>
  <div class="blk">${dragSortHTML([
    ['Shipping address inside the order', 'Embed'], ['Products from a catalogue of millions inside every order', 'Reference'],
    ['Uber trip with driver, passengers and route', 'Embed'], ['Unlimited comments on a viral post (risk of exceeding 16 MB)', 'Reference'],
    ['Variants (size/colour) of a product in Shopify', 'Embed'], ['Authors shared by many books (N:M)', 'Reference']], ['Embed', 'Reference'], 'Embed or reference? Drag each case')}</div>
  <div class="case"><b>Uber/Shopify:</b> Uber started with embedded documents in MongoDB and, once it had to cross-reference trips with payments and drivers, moved to a <b>hybrid</b> model: it embeds what travels together (trip + locations) and references what is shared (drivers, vehicles). Shopify embeds variants in the product and references products from orders.
    <p class="tiny" style="margin:8px 0 0">Illustrative schemas to show the idea, not Uber's or Shopify's real ones.</p>
    <div class="grid2" style="align-items:start">
      <div><h5>Uber: before (all embedded)</h5>
<pre><span class="c">// viajes (trips)</span>
{
  _id: ObjectId("…v1"),
<span class="hl">  conductor: { nombre: "Luis", valoracion: 4.8,</span>
<span class="hl">               coche: "Toyota Prius 1234-KLM" },</span>
  ruta: [ { lat: 40.33, lng: -3.77 }, … ]
}
<span class="c">// ✘ Luis changes car → you must update his</span>
<span class="c">//   thousands of trips (duplicated data)</span></pre>
        <h5>Uber: after (hybrid)</h5>
<pre><span class="c">// viajes (trips)</span>
{
  _id: ObjectId("…v1"),
<span class="hl">  conductor_id: ObjectId("…c7"), <span class="c">// REFERENCE</span></span>
<span class="hl">  vehiculo_id:  ObjectId("…h3"), <span class="c">// REFERENCE</span></span>
<span class="hl">  ruta: [                        <span class="c">// EMBEDDED</span></span>
    { lat: 40.33, lng: -3.77, t: "10:02" },
    { lat: 40.42, lng: -3.70, t: "10:21" }
  ],
  precio: { base: 12.5, multiplicador: 1.3 }
}
<span class="c">// trip only: 1 find, no JOIN</span>
db.viajes.findOne({ _id: ObjectId("…v1") })
<span class="c">// with the driver: + $lookup (≈ JOIN)</span>
db.viajes.aggregate([
  { $match: { _id: ObjectId("…v1") } },
<span class="hl">  { $lookup: { from: "conductores",</span>
<span class="hl">      localField: "conductor_id",</span>
      foreignField: "_id", as: "conductor" } }
])</pre></div>
      <div><h5>Shopify: product (variants embedded)</h5>
<pre><span class="c">// productos (products)</span>
{
  _id: ObjectId("…p1"),
  titulo: "Camiseta básica",
<span class="hl">  variantes: [                   <span class="c">// EMBEDDED</span></span>
    { sku: "CAM-S-NEG", talla: "S", color: "negro",
      precio: 15, stock: 40 },
    { sku: "CAM-M-NEG", talla: "M", color: "negro",
      precio: 15, stock: 12 }
  ]
}
<span class="c">// a variant only exists inside its product</span>
<span class="c">// and the product page shows them all: 1 find</span></pre>
        <h5>Shopify: order (product referenced)</h5>
<pre><span class="c">// pedidos (orders)</span>
{
  _id: ObjectId("…o9"),
<span class="hl">  cliente_id: ObjectId("…u3"),   <span class="c">// REFERENCE</span></span>
  lineas: [
<span class="hl">    { producto_id: ObjectId("…p1"), <span class="c">// REFERENCE</span></span>
      sku: "CAM-M-NEG", cantidad: 2,
<span class="hl">      precio_unitario: 15 }      <span class="c">// copy</span></span>
  ]
}
<span class="c">// the product lives in the catalogue and thousands</span>
<span class="c">// of orders use it → reference. The price is copied</span>
<span class="c">// on purpose: the order keeps the price at the time</span>
<span class="c">// of purchase (intentional denormalisation)</span></pre></div>
    </div></div>`,
  mount(root) {
    const sim = $('[data-sim=model]', root);
    const box = (t, f, c) => `<div class="kc" style="margin-bottom:6px;${c ? `border-left:4px solid ${c}` : ''}"><h5 class="mono">${t}</h5><p class="mono small">${f}</p></div>`;
    const V = {
      sql: { v: box('usuarios', 'id · nombre · email', 'var(--blue)') + box('pedidos', 'id · usuario_id (FK) · fecha · total', 'var(--blue)') + box('pedido_items', 'pedido_id (FK) · producto_id (FK) · cantidad', 'var(--blue)') + box('productos', 'id · nombre · precio', 'var(--blue)'),
        code: `SELECT p.id, u.nombre, p.fecha, p.total\nFROM pedidos p\nJOIN usuarios u ON p.usuario_id = u.id\nWHERE p.id = 12345;\n-- + JOIN pedido_items + JOIN productos`,
        cap: '<b>3NF:</b> no redundancy (each piece of data lives in exactly one place). Reading the full order needs <b>3 JOINs</b>. Ideal for integrity and writes (ACID).' },
      emb: { v: box('pedidos  (1 document)', '{ _id, fecha, total,<br>&nbsp; usuario: { nombre: "Ana", email },<br>&nbsp; items: [ {producto:"Camiseta", cantidad:2, precio:15},<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {producto:"Pantalón", cantidad:1, precio:30} ] }', 'var(--ok)'),
        code: `db.pedidos.insertOne({\n  usuario: { nombre: "Ana", email: "ana@ej.com" },\n  fecha: ISODate(),\n  items: [ { producto: "Camiseta", cantidad: 2, precio: 15 },\n           { producto: "Pantalón", cantidad: 1, precio: 30 } ]\n})\n// read: a single find, no JOINs`,
        cap: '<b>Embed:</b> everything sits in one document, so a single <code>find</code> returns it (very fast reads) and it is written in a single atomic operation. ✘ you duplicate the user\'s data, there is a 16 MB limit and shared data is hard to update.' },
      ref: { v: box('pedidos', '{ _id, usuario_id: ObjectId(…), fecha,<br>&nbsp; items: [ { producto_id: ObjectId(…), cantidad: 2, precio: 15 } ] }', 'var(--s2)') + box('usuarios', '{ _id, nombre, email }', 'var(--s2)') + box('productos', '{ _id, nombre, precio, … }', 'var(--s2)'),
        code: `db.pedidos.insertOne({\n  usuario_id: ObjectId("..."),\n  fecha: ISODate(),\n  items: [ { producto_id: ObjectId("..."), cantidad: 2, precio: 15 } ]\n})\n// read: find + $lookup (≈ JOIN)`,
        cap: '<b>Reference:</b> you store IDs, just like foreign keys in SQL. ✔ flexible, no duplication, no size limit, good for shared or N:M data. ✘ you need <code>$lookup</code> and it takes two writes (eventual consistency between documents).' }
    };
    const draw = k => { $('.mv', sim).innerHTML = V[k].v; $('.code', sim).textContent = V[k].code; $('.cap', sim).innerHTML = V[k].cap; };
    onSeg(sim, 'm', draw); draw('sql');
  },
  chuleta: [
    ['SQL', 'Normalisation (3NF) → no redundancy → queries with JOINs'],
    ['NoSQL', 'Aggregates: embed or reference depending on the <b>access pattern</b>'],
    ['Embed if…', 'Queried together · modified together (same transaction) · 1:1 or bounded 1:N · e.g. address in an order'],
    ['Reference if…', 'N:M · shared or independent data · risk of exceeding <b>16 MB</b> · e.g. products from a catalogue of millions'],
    ['Consistency', 'Embed = one write (transactional) · Reference = two writes (eventual)'],
    ['Uber', 'Trip embedded (driver + passengers + route); high-level routes referenced in a relational DB'],
    ['Fowler', 'Normalisation removes redundancy but complicates queries; denormalisation simplifies them but has to be kept in sync']
  ],
  quiz: [
    { q: 'An order document embeds the full customer. The customer changes their email. What problem appears?', o: ['None', 'The email has to be updated in every order where it is duplicated (denormalised data must be kept in sync)', 'It exceeds 16 MB', 'Atomicity is lost'], a: 1, why: 'That is the cost of duplication. If the data is shared and changes, it is better to reference it.' },
    { q: 'Which MongoDB limit pushes you to <b>reference</b> collections that grow without bound?', o: ['1 MB per collection', '16 MB per document', '100 fields per document', '4096 indexes'], a: 1, why: 'An unbounded embedded array would eventually exceed the 16 MB per-document limit.' }
  ]
});

/* ---------------- 3.2 Persistencia políglota ---------------- */
T6.stations.push({
  id: 'poliglota', s: 3, title: 'Polyglot persistence and decision framework', nodes: ['Polyglot persistence'], src: 'T6.3.2 – T6.3.3',
  one: 'Use the right database for each problem within the same application, rather than one database for everything. But each technology must solve a specific problem.',
  oneSub: '«Polyglot persistence isn\'t a fad, it\'s pragmatism. Each piece of data has an optimal access pattern.» (Fowler)',
  body: () => `<div class="sim" data-sim="arch"><div class="flow" style="justify-content:center">
      <div class="fbox app" style="min-width:110px"><b>Application</b><small>one class, 4 DBs</small><button class="btn sm pri" data-a="flow" style="margin-top:6px">▶ Flow</button></div><span class="farrow">⇉</span>
      <div class="grid2" style="grid-template-columns:repeat(2,minmax(140px,1fr));gap:8px;flex:1;max-width:520px">
        <button class="fbox" data-db="redis"><b>Redis</b><small>cache &lt;1 ms · sessions · rate limiting</small></button>
        <button class="fbox" data-db="mongo"><b>MongoDB</b><small>catalogue · documents · search</small></button>
        <button class="fbox" data-db="mysql"><b>MySQL</b><small>orders · payments (ACID)</small></button>
        <button class="fbox" data-db="cass"><b>Cassandra</b><small>logs · history (heavy writes)</small></button></div></div>
    <div class="cap">Click a DB. The flow from the slide: 1) look up the product in <b>MongoDB</b> → 2) if it is cached, serve it from <b>Redis</b> (&lt;1 ms) → 3) create the order in <b>MySQL</b> (ACID) → 4) record the audit entry in <b>Cassandra</b>.</div></div>
  <div class="blk"><h4>Decision tree</h4><div class="sim" data-sim="tree"><div class="trail"></div><div class="tq"></div></div></div>
  <div class="grid2 blk">
    <div class="card"><h4>8 questions (slides)</h4><div class="tbl"><table><tr><th>#</th><th>Question</th><th>Yes →</th><th>No →</th></tr>
      ${[['Known, stable schema?', 'SQL', 'MongoDB'], ['ACID transactions?', 'MySQL', 'Redis / Cassandra'], ['Predictable growth?', 'SQL (vertical)', 'NoSQL (horizontal)'], ['Complex range queries (JOIN, GROUP BY)?', 'SQL', 'MongoDB'], ['Heavy writes (&gt;10k ops/s)?', 'Cassandra or Redis', 'SQL may do'], ['Latency &lt;1 ms?', 'Redis', 'Any other'], ['Hierarchical model?', 'MongoDB (embedded)', 'SQL flat tables'], ['Availability &gt;99.99 %?', 'Cassandra (AP)', 'MySQL (CP + replicas)']].map((r, i) => `<tr><td>${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div></div>
    <div class="card"><h4>8 questions (cheat sheet)</h4><ol class="small" style="margin:0;padding-left:20px;line-height:1.8">
      <li>Main access pattern? (key-value, document, graph, column, relational)</li><li>Consistency level? (strong, eventual, causal)</li><li>Data volume? (GB, TB, PB)</li><li>Read/write rate? (QPS)</li><li>ACID transactions? (yes → RDBMS)</li><li>Acceptable latency? (ms, s)</li><li>Scaling? (vertical / horizontal)</li><li>Fault tolerance? (RPO, RTO)</li></ol></div></div>
  <div class="blk">${dragSortHTML([
    ['E-commerce: catalogue', 'MongoDB'], ['E-commerce: orders', 'MySQL'], ['Social network feed', 'Cassandra'], ['User session', 'Redis'],
    ['Product search (full-text, facets)', 'Elasticsearch'], ['IoT sensors (time series, heavy writes)', 'Cassandra'], ['Analytics / reporting', 'PostgreSQL + Columnstore']],
    ['MongoDB', 'MySQL', 'Cassandra', 'Redis', 'Elasticsearch', 'PostgreSQL + Columnstore'], 'Use case → technology: drag')}</div>
  <div class="blk">${T6.tables.dbUse}</div>
  <div class="case"><b>Netflix</b>, the textbook example: MySQL (users, transactions), Cassandra (viewing history), Redis (session and recommendation cache) and Kafka (events). · <b>Expedia:</b> 70 % catalogue reads (MongoDB), 20 % hotel search (Elasticsearch), 10 % bookings (MySQL) → each component scales independently.</div>`,
  mount(root) {
    const ar = $('[data-sim=arch]', root);
    const T = { redis: '<b>Redis</b> — cache with TTL (5 min), sessions, rate limiting, queues. Latency &lt;1 ms. E.g. Twitter caches the timeline.', mongo: '<b>MongoDB</b> — hierarchical catalogues with a flexible schema and full-text/faceted search. E.g. eBay (listings), Slack (search).', mysql: '<b>MySQL</b> — ACID transactions and referential integrity: orders and payments. E.g. Shopify.', cass: '<b>Cassandra</b> — heavy writes and high availability: logs, auditing, history. E.g. Spotify (listening history).' };
    const app = $('.app', ar); let run = 0;
    const pick = db => { const b = $(`[data-db=${db}]`, ar); $$('[data-db]', ar).forEach(x => x.classList.toggle('on', x === b)); return b; };
    ar.addEventListener('click', async e => {
      if (e.target.closest('[data-a=flow]')) { const my = ++run;
        const F = [['mongo', '1) Look up the product → <b>MongoDB</b> (catalogue).', 'find'], ['redis', '2) Is it cached? → <b>Redis</b> (&lt;1 ms).', 'GET'], ['mysql', '3) Create the order → <b>MySQL</b> (ACID transaction).', 'INSERT'], ['cass', '4) Record the audit entry → <b>Cassandra</b> (heavy writes).', 'log']];
        for (const [db, t, lbl] of F) { if (my !== run) return; const b = pick(db); $('.cap', ar).innerHTML = t; await travel(app, b, { label: lbl, ms: 700 }); await wait(350); }
        if (my === run) { sfx('win'); $('.cap', ar).innerHTML = '✓ A single user request has used <b>4 DBs</b>, each for what it does best: that is polyglot persistence.'; } return; }
      const b = e.target.closest('[data-db]'); if (!b) return; run++; pick(b.dataset.db); $('.cap', ar).innerHTML = T[b.dataset.db]; travel(app, b, { ms: 550 }); });

    const tr = $('[data-sim=tree]', root);
    const Q = [['Do you need ACID transactions?', 'MySQL / PostgreSQL'], ['Cache with latency &lt;1 ms?', 'Redis'], ['Heavy writes?', 'Cassandra'], ['Full-text search?', 'MongoDB'], ['Hierarchical catalogue?', 'MongoDB']];
    let i = 0, path = [];
    const draw = () => {
      $('.trail', tr).innerHTML = path.map(p => `<span class="pill">${p}</span>`).join('');
      if (i === -1) return;
      $('.tq', tr).innerHTML = `<div class="tree-q pop">${Q[i][0]}</div><div class="yn"><button class="btn pri" data-y="1">Yes</button><button class="btn" data-y="0">No</button></div>`;
    };
    const result = db => { i = -1; sfx('win'); $('.tq', tr).innerHTML = `<div class="tiny">Recommendation</div><div class="result-db pop">${db}</div><button class="btn sm" data-r style="margin-top:8px">⟲ Again</button>`; };
    tr.addEventListener('click', e => {
      if (e.target.closest('[data-r]')) { i = 0; path = []; return draw(); }
      const b = e.target.closest('[data-y]'); if (!b) return; const y = b.dataset.y === '1'; sfx(y ? 'pop' : 'tick');
      path.push(Q[i][0].replace(/¿|\?/g, '') + (y ? ' → yes' : ' → no'));
      if (y) { draw(); return result(Q[i][1]); }
      i++; if (i >= Q.length) { draw(); return result('MySQL (default)'); }
      draw();
    });
    draw();
  },
  chuleta: [
    ['Definition', 'Using <b>several DB technologies</b> in the same app, each for what it does best'],
    ['Redis', 'Cache &lt;1 ms, sessions, rate limiting, queues'],
    ['MongoDB', 'Hierarchical catalogues, flexible schema, full-text/faceted search'],
    ['MySQL / PostgreSQL', 'ACID transactions, referential integrity (orders, payments)'],
    ['Cassandra', 'Heavy writes, high availability (logs, history, IoT, feeds)'],
    ['Tree', 'ACID → MySQL · &lt;1 ms → Redis · heavy writes → Cassandra · full-text → MongoDB · hierarchical → MongoDB · otherwise → MySQL'],
    ['Netflix', 'MySQL (users/transactions) + Cassandra (history) + Redis (cache) + Kafka (events)'],
    ['Expedia', '70 % catalogue (MongoDB) · 20 % search (Elasticsearch) · 10 % bookings (MySQL)'],
    ['Rule of thumb', 'Don\'t use 10 technologies just because you can: each one must solve a specific problem']
  ],
  warn: 'The slides (T6.3.3) and the cheat sheet (§9) give <b>two different lists</b> of «8 questions». Both are shown above. If you are asked for «decision criteria», combine the two: ACID, latency, volume and write load, consistency, schema and hierarchy, availability.',
  quiz: [
    { q: 'You need &lt;1 ms latency for sessions that expire automatically. Which DB?', o: ['Cassandra', 'MongoDB', 'Redis', 'MySQL'], a: 2, why: 'In-memory key-value store with native TTL.' },
    { q: 'Listening history: millions of writes per second and high availability. Which DB?', o: ['MySQL', 'Cassandra', 'Redis', 'Neo4j'], a: 1, why: 'Heavy writes + AP → Cassandra (Spotify, Netflix).' },
    { q: 'A 5-person project: when would polyglot persistence be overkill?', o: ['Never', 'When you add DBs that do not solve a specific problem: each one adds operations, monitoring, backups and synchronisation', 'Whenever there is more than one DB', 'When you use Redis'], a: 1, why: 'Slide: «don\'t use 10 technologies just because you can». Start with the minimum (e.g. SQL + Redis).' }
  ]
});

/* ---------------- 3.3 CQRS + Event Sourcing ---------------- */
T6.stations.push({
  id: 'cqrs', s: 3, title: 'CQRS and Event Sourcing', nodes: ['CQRS', 'Event Sourcing'], src: 'T6.3.5',
  one: 'CQRS separates the write model (normalised, ACID) from the read model (denormalised, fast). Event Sourcing stores the sequence of events instead of the current state.',
  oneSub: 'Restaurant: kitchen (writes) and dining room (reads) are separate; Kafka is the corridor. Event sourcing = a bank statement, not just a balance.',
  body: () => `<div class="sim" data-sim="cqrs"><div class="sim-ctrl"><button class="btn sm pri" data-a="cmd">✍ Command: create order</button><button class="btn sm" data-a="qry">👁 Query: view my orders</button>
      <span class="lbl">Animation:</span><button class="btn sm" data-a="pause">⏸ Pause</button><button class="btn sm" data-a="step" disabled>Step ▶</button><button class="btn sm" data-a="reset">⟲ Reset counters</button></div>
    <div class="flow"><div class="fbox" data-b="c">Command<small>CreateOrder</small></div><span class="farrow" data-b="a1">→</span>
      <div class="fbox" data-b="w">MySQL<small>write · normalised · ACID</small></div><span class="farrow" data-b="a2">→</span>
      <div class="fbox" data-b="k">CDC / Kafka<small>propagation (1–5 s)</small></div><span class="farrow" data-b="a3">→</span>
      <div class="fbox" data-b="r">MongoDB<small>read · denormalised</small></div><span class="farrow" data-b="a4">←</span>
      <div class="fbox" data-b="q">Query<small>find, no JOINs</small></div></div>
    <div class="grid3" style="margin-top:10px"><div class="stat"><span class="tiny">orders in the write model</span><span class="big-num wc">0</span></div><div class="stat"><span class="tiny">orders in the read model</span><span class="big-num rc">0</span></div><div class="stat"><span class="tiny">read</span><span class="big-num">1–5 ms</span><span class="tiny">vs 50–200 ms with 3 JOINs</span></div></div>
    <div class="pipes"></div>
    <div class="cap">Create an order and query <b>straight away</b>: does it show up? To see it step by step, press <b>⏸ Pause</b>, create the order and advance with <b>Step ▶</b>.</div></div>
  <div class="grid2 blk"><div class="tbl"><table><tr><th>✔ Advantages</th><th>✘ Drawbacks</th></tr>
    <tr><td>Each model is optimised for its job</td><td>Two schemas to maintain</td></tr>
    <tr><td>They scale independently (reads ≠ writes)</td><td>Eventual lag (1–5 s)</td></tr>
    <tr><td>Much faster reads (no JOINs)</td><td>More infrastructure (Kafka, Debezium)</td></tr>
    <tr><td>Writes keep ACID</td><td>Duplicated data and sync logic; more points of failure</td></tr></table></div>
    <div class="grid2" style="grid-template-columns:1fr;gap:8px">
      <div class="kc good"><h5>Use CQRS when…</h5><p>Read and write loads are very different, you need denormalised read models or to scale each side separately, or the domain is complex while reads are simple.</p></div>
      <div class="kc bad"><h5>DON'T use it when…</h5><p>It is a simple CRUD app, the loads are similar, you cannot tolerate the sync lag, or the team is small with no distributed-systems experience.</p></div></div></div>
  <div class="blk"><h4>Event Sourcing: event store for ORD-42</h4><div class="sim" data-sim="es">
    <input type="range" min="0" max="4" value="0" style="width:100%">
    <div class="grid2" style="align-items:start;margin-top:8px"><div class="tbl"><table class="evstore"><tr><th>#</th><th>Aggregate</th><th>Event</th><th>Payload</th></tr>
      <tr data-e="1"><td>1</td><td>ORD-42</td><td>OrderCreated</td><td>{ customerId: "C-7", items: [] }</td></tr>
      <tr data-e="2"><td>2</td><td>ORD-42</td><td>ItemAdded</td><td>{ productId: "P-101", qty: 2, price: 25 }</td></tr>
      <tr data-e="3"><td>3</td><td>ORD-42</td><td>PaymentReceived</td><td>{ method: "card", amount: 50 }</td></tr>
      <tr data-e="4"><td>4</td><td>ORD-42</td><td>OrderShipped</td><td>{ carrier: "GLS", trackingId: "GLS-998877" }</td></tr></table></div>
      <div><div class="tiny">Rebuilt state (projection)</div><div class="statecard"></div></div></div>
    <div class="cap">The state is <b>not stored</b>: it is <b>derived</b> by replaying the events in order (append-only). If there is a bug, the correct state can be rebuilt.</div></div>
    <div class="analog">Like a bank statement: it doesn't say «your balance is €1000», it says «+1000, −200, +500, −300». The balance (€1000) is derived from the history.</div></div>
  <div class="case"><b>Slack:</b> writes messages to MySQL (integrity) and reads them from MongoDB/Elasticsearch (search); a Data Gateway does the routing. · <b>Spotify:</b> ratings go to MySQL and are propagated to MongoDB with CDC; listening history is stored with <b>event sourcing</b> (play, skip, like), which feeds Discover Weekly.</div>`,
  mount(root) {
    const sim = $('[data-sim=cqrs]', root); let w = 0, r = 0, n = 0, gen = 0, paused = false, waiters = [], orders = [];
    const hl = ids => $$('[data-b]', sim).forEach(b => b.classList.toggle('on', ids.includes(b.dataset.b)));
    const B = k => $(`.fbox[data-b=${k}]`, sim);
    const bump = el => el.animate([{ transform: 'scale(1.5)', color: 'var(--acc)' }, { transform: 'none' }], { duration: 400 });
    const cap = h => { $('.cap', sim).innerHTML = h; };
    const packets = () => document.getAnimations().filter(x => x.effect?.target?.classList?.contains('packet'));
    const ST = ['MySQL', 'Kafka', 'MongoDB'];
    const drawQ = () => {
      $('.wc', sim).textContent = w; $('.rc', sim).textContent = r;
      const pb = $('[data-a=pause]', sim); pb.innerHTML = paused ? '▶ Resume' : '⏸ Pause'; pb.classList.toggle('pri', paused); $('[data-a=step]', sim).disabled = !paused;
      $('.pipes', sim).innerHTML = orders.length ? orders.slice(-4).map(o => `<div class="pipe"><b>Order ${o.id}</b>${ST.map((s, i) => `<span class="pst ${o.st > i ? 'ok' : o.st === i ? 'cur' : ''}">${o.st > i ? '✓' : o.st === i ? (o.wait ? '⏸' : '…') : '·'} ${s}</span>`).join('<span class="tiny">→</span>')}</div>`).join('') : '<span class="tiny">No orders yet.</span>';
    };
    /* between stages: a short delay when playing; when paused, wait for «Step ▶» or «Resume» */
    const gate = async (o, ms, g) => {
      if (!paused && ms) await wait(ms); if (g !== gen) throw 0;
      if (paused) { o.wait = true; drawQ(); await new Promise(res => waiters.push(res)); o.wait = false; drawQ(); }
      if (g !== gen) throw 0;
    };
    const run = async () => {
      const g = gen, o = { id: ++n, st: 0 }; orders.push(o); drawQ();
      try {
        await gate(o, 0, g);
        hl(['c', 'a1', 'w']); cap(`<b>Order ${o.id} · step 1/3.</b> INSERT into MySQL inside an ACID transaction (pedidos + pedido_items + usuarios).`);
        await travel(B('c'), B('w'), { label: 'INSERT', color: 'var(--blue)' }); if (g !== gen) return;
        w++; o.st = 1; drawQ(); bump($('.wc', sim)); sfx('ok');
        cap(`<b>Order ${o.id} · written to MySQL.</b> The read model does not have it yet: try the query <b>now</b>.`);
        await gate(o, 1200, g);
        hl(['w', 'a2', 'k']); cap(`<b>Order ${o.id} · step 2/3.</b> CDC (Debezium) reads the change from the MySQL binlog and publishes it as an event to Kafka.`);
        await travel(B('w'), B('k'), { label: 'event', ms: 900 }); if (g !== gen) return;
        o.st = 2; drawQ();
        await gate(o, 400, g);
        hl(['k', 'a3', 'r']); cap(`<b>Order ${o.id} · step 3/3.</b> A consumer reads the event from Kafka and updates the denormalised document in MongoDB.`);
        await travel(B('k'), B('r'), { label: 'event', ms: 900 }); if (g !== gen) return;
        r++; o.st = 3; drawQ(); bump($('.rc', sim)); sfx('pop');
        cap(`✓ <b>Order ${o.id}:</b> the read model (MongoDB, embedded document <code>{pedido, usuario, items[], total}</code>) now has it: it has <b>converged</b>.`);
      } catch (e) { /* «Reset» cancelled this order */ }
    };
    sim.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'cmd') return run();
      if (a === 'pause') { paused = !paused; packets().forEach(x => paused ? x.pause() : x.play()); if (!paused) waiters.splice(0).forEach(f => f()); drawQ();
        return cap(paused ? '<b>Paused.</b> Press <b>Step ▶</b> to advance one stage. Meanwhile you can run the query to see what it returns.' : 'Animation running.'); }
      if (a === 'step') { const p = packets().filter(x => x.playState === 'paused'); if (p.length) return p.forEach(x => x.play());
        const f = waiters.shift(); return f ? f() : cap('No stage is pending: create an order with <b>✍ Command</b>.'); }
      if (a === 'reset') { gen++; packets().forEach(x => x.cancel()); $$('.packet').forEach(d => d.remove()); waiters.splice(0).forEach(f => f());
        w = r = n = 0; orders = []; hl([]); drawQ(); return cap('Counters reset. Create an order and query <b>straight away</b>: does it show up?'); }
      hl(['q', 'a4', 'r']); travel(B('q'), B('r'), { label: 'find', color: 'var(--s2)', arc: -28 }).then(() => travel(B('r'), B('q'), { label: String(r), color: r < w ? 'var(--warn)' : 'var(--ok)', arc: -28, sound: r < w ? 'bad' : 'ok' })).catch(() => {}); cap(r < w ? `😕 The query reads from MongoDB, which still has <b>${r}</b> order(s) against the <b>${w}</b> in the write model. This is CQRS's <b>eventual lag</b> (1–5 s). Wait a moment and try again.` : '✓ A single <code>findOne</code> on the denormalised document: 1–5 ms, no JOINs, with full-text search and pagination.'); });
    drawQ();

    const es = $('[data-sim=es]', root);
    const S = ['(empty: no events yet)', 'ORD-42\n  customer: C-7\n  items:    []\n  status:   CREATED', 'ORD-42\n  customer: C-7\n  items:    2 × P-101 (€25) = €50\n  status:   CREATED', 'ORD-42\n  customer: C-7\n  items:    2 × P-101 = €50\n  payment:  €50 card ✓\n  status:   PAID', 'ORD-42\n  customer: C-7\n  items:    2 × P-101 = €50\n  payment:  €50 card ✓\n  shipping: GLS · GLS-998877\n  status:   SHIPPED'];
    const draw = n => { $$('tr[data-e]', es).forEach(t => { const k = +t.dataset.e; t.classList.toggle('off', k > n); t.classList.toggle('cur', k === n); }); $('.statecard', es).textContent = S[n]; };
    $('input', es).addEventListener('input', e => { draw(+e.target.value); sfx('tick'); $('.statecard', es).animate([{ opacity: .3, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); }); draw(0);
  },
  chuleta: [
    ['CQRS', 'Command Query Responsibility Segregation: <b>separate</b> models/DBs for writes (Command) and reads (Query)'],
    ['Why', 'Writes need integrity and ACID; reads need speed and flexibility. These needs pull in opposite directions'],
    ['Typical', 'Writes to MySQL (normalised) → CDC/Kafka → reads from MongoDB (denormalised)'],
    ['Numbers', '3 JOINs ≈ 50–200 ms vs embedded document ≈ 1–5 ms · sync lag 1–5 s'],
    ['Cons', 'Two schemas, eventual consistency, more infrastructure, more points of failure'],
    ['Event Sourcing', 'Store the <b>sequence of events</b> (append-only); the state is derived by replaying them'],
    ['ES + CQRS', 'Events are the source of truth (command side); projections are the query side; CDC joins the two'],
    ['When to use ES', 'Full traceability and auditing, time travel (banking, stock markets, IoT). Start with CQRS <b>without</b> ES'],
    ['Analogies', 'CQRS = kitchen/dining room (Kafka is the corridor) · ES = bank statement']
  ],
  quiz: [
    { q: 'With CQRS, a user creates an order and does not see it in «my orders» straight away. Why?', o: ['It is a MongoDB bug', 'Because of the eventual lag between the write model and the read model (CDC/Kafka)', 'Because 2PC failed', 'Because MySQL did not COMMIT'], a: 1, why: 'That is the price of CQRS: the read model converges within 1–5 s.' },
    { q: 'Events: AccountCreated(1000), Withdrawal(200), Deposit(500), Withdrawal(300). Balance?', o: ['500', '1000', '1300', '700'], a: 1, why: '1000 − 200 + 500 − 300 = 1000.' },
    { q: 'Which case does <b>not</b> justify CQRS?', o: ['Far more reads than writes, with complex searches', 'A simple CRUD app built by a small team', 'Needing to scale reads and writes separately', 'A denormalised read model for search'], a: 1, why: 'For a simple CRUD app the complexity is not worth it.' }
  ]
});

/* ---------------- 3.4 CDC ---------------- */
T6.stations.push({
  id: 'cdc', s: 3, title: 'CDC: Change Data Capture', nodes: ['CDC'], src: 'T6.3.5 · cheat sheet §8',
  one: 'Instead of copying the database every night (batch ETL), CDC reads the transaction log and propagates each change to the other systems in real time.',
  oneSub: 'Debezium reads MySQL binlog / PostgreSQL WAL → Kafka. MongoDB Change Streams: watch() on a replica set, resumable with a resume token.',
  body: () => `<div class="sim" data-sim="cdc"><div class="sim-ctrl">${segHTML('m', [['cdc', 'CDC (streaming)'], ['etl', 'Batch ETL']], 'cdc')}
      <button class="btn sm pri" data-a="upd">✏ UPDATE price in MySQL</button><button class="btn sm" data-a="batch">⏰ Run the nightly batch</button></div>
    <div class="flow"><div class="fbox" data-b="src">MySQL<small>source</small></div><span class="farrow" data-b="x1">→</span>
      <div class="fbox" data-b="log">binlog / WAL<small>transaction log</small></div><span class="farrow" data-b="x2">→</span>
      <div class="fbox" data-b="dbz">Debezium<small>Kafka Connect</small></div><span class="farrow" data-b="x3">→</span>
      <div class="fbox" data-b="kaf">Kafka<small>change events</small></div><span class="farrow" data-b="x4">→</span>
      <div style="display:grid;gap:6px"><div class="fbox" data-b="t1">MongoDB<small>search · <span class="v1">19,99 €</span></small></div><div class="fbox" data-b="t2">Cassandra<small>history · <span class="v2">19,99 €</span></small></div><div class="fbox" data-b="t3">Redis<small>cache · <span class="v3">19,99 €</span></small></div></div></div>
    <div class="cap"></div></div>
  <div class="grid2 blk"><div>${T6.tables.cdcEtl}</div>
    <div><pre><span class="c">// MongoDB Change Streams (requires a replica set)</span>
const cs = db.collection(<span class="s">'productos'</span>).watch();
cs.on(<span class="s">'change'</span>, (change) =&gt; {
  <span class="c">// operationType: insert | update | replace | delete…</span>
  if (change.operationType === <span class="s">'update'</span>) {
    syncToElasticsearch(change.fullDocument);
    invalidateRedisCache(change.documentKey._id);
  }
});</pre>
    <div class="kc"><h5>Debezium vs Change Streams</h5><p><b>Debezium:</b> SQL (binlog/WAL) → Kafka; it runs no queries against the DB («listening without taking part») · <b>Change Streams:</b> no Kafka in between, &lt;100 ms, <b>resumable</b> (resume token), but tied to MongoDB.</p></div></div></div>
  <div class="case"><b>Shopify:</b> a merchant changes a price in MySQL → CDC propagates it to Elasticsearch in &lt;1 s (for search) and to Redis (invalidating the cache). Without CDC it would need nightly batches, with <b>hours</b> of inconsistency.</div>
  <div class="analog">CDC is like a newspaper: every new story from the source is delivered to all readers in real time; the readers do not have to go and look for it.</div>`,
  mount(root) {
    const sim = $('[data-sim=cdc]', root); let mode = 'cdc', price = 19.99, tv = [19.99, 19.99, 19.99], T = [], run = 0;
    const f = p => p.toFixed(2).replace('.', ',') + ' €';
    const hl = ids => $$('[data-b]', sim).forEach(b => b.classList.toggle('on', ids.includes(b.dataset.b)));
    const show = () => { [1, 2, 3].forEach(i => { $('.v' + i, sim).textContent = f(tv[i - 1]); $(`[data-b=t${i}]`, sim).classList.toggle('err', tv[i - 1] !== price); }); };
    const intro = () => { $('.cap', sim).innerHTML = mode === 'cdc' ? '<b>CDC</b> mode: every change in MySQL is written to the <b>binlog</b>. Debezium reads it without querying the DB and publishes it to Kafka, from where it reaches every target in ms or s.' : '<b>Batch ETL</b> mode: the targets are only updated when the nightly job runs, which does a <b>full scan</b> of the source. Change the price and watch the targets.'; $('[data-a=batch]', sim).classList.toggle('hide', mode === 'cdc'); };
    onSeg(sim, 'm', v => { mode = v; run++; T.forEach(clearTimeout); hl([]); intro(); });
    sim.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; T.forEach(clearTimeout); T = [];
      const my = ++run, B = k => $(`.fbox[data-b=${k}]`, sim);
      if (a === 'upd') { price = +(price + 5).toFixed(2); show(); hl(['src']); sfx('pop');
        if (mode === 'cdc') { $('.cap', sim).innerHTML = 'The UPDATE is written to the binlog → Debezium → Kafka → targets…';
          for (const [x, y, ar] of [['src', 'log', 'x1'], ['log', 'dbz', 'x2'], ['dbz', 'kaf', 'x3']]) { if (my !== run) return; hl([x, ar, y]); await travel(B(x), B(y), { label: 'Δ', ms: 420, sound: 'tick' }); }
          if (my !== run) return; hl(['kaf', 'x4', 't1', 't2', 't3']);
          await Promise.all(['t1', 't2', 't3'].map((t, k) => travel(B('kaf'), B(t), { label: 'Δ', ms: 500, delay: k * 90, sound: k ? false : 'send' })));
          if (my !== run) return; tv = [price, price, price]; show(); sfx('ok');
          $('.cap', sim).innerHTML = `✓ All 3 targets show ${f(price)} within <b>milliseconds</b>, propagating only the <b>delta</b> with minimal load on the source.`; }
        else { setTimeout(() => sfx('bad'), 250); $('.cap', sim).innerHTML = `MySQL already says ${f(price)}, but the targets (in red) keep the old price until the next batch: <b>hours of inconsistency</b>.`; } }
      else { hl(['src', 't1', 't2', 't3']); B('src').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08) rotate(-1deg)' }, { transform: 'scale(1)' }], { duration: 300, iterations: 3 }); sfx('whoosh');
        await Promise.all(['t1', 't2', 't3'].map((t, k) => travel(B('src'), B(t), { label: 'FULL SCAN', ms: 1100, delay: k * 150, arc: 60, color: 'var(--warn)', sound: false })));
        if (my !== run) return; tv = [price, price, price]; show(); sfx('ok'); $('.cap', sim).innerHTML = 'Batch done: a <b>full scan</b> of the whole table (heavy load on the source), and the targets now reflect the data «at that point in time».'; } });
    intro(); show();
  },
  chuleta: [
    ['CDC', 'Capture changes in the source DB and propagate them in <b>real time</b> by reading its transaction log'],
    ['Logs', 'MySQL <b>binlog</b> · PostgreSQL <b>WAL</b> · MongoDB <b>oplog / Change Streams</b>'],
    ['Debezium', 'Open source, built on Kafka Connect; reads binlog/WAL → Kafka; does not query the DB (overhead ≈ 0)'],
    ['Change Streams', '<code>watch()</code>; requires a replica set; &lt;100 ms; resumable (resume token); MongoDB only'],
    ['CDC vs ETL', 'CDC: ms/s, deltas, low load, high complexity · ETL: min/h, full datasets, full scan, nightly reporting'],
    ['When to use CDC', 'Real-time sync (DB → search/cache), CQRS, Event Sourcing'],
    ['When to use ETL', 'Reporting, nightly analysis, data warehouse'],
    ['Shopify', 'MySQL → Elasticsearch (&lt;1 s) + Redis (cache invalidation)']
  ],
  quiz: [
    { q: 'Why does CDC with Debezium put almost no load on the source DB?', o: ['Because it uses indexes', 'Because it reads the transaction log the DB already produces, without running queries', 'Because it runs at night', 'Because it compresses the data'], a: 1, why: '«Listening to a conversation without taking part».' },
    { q: 'A sales report for management that is checked every Monday. CDC or ETL?', o: ['CDC, always', 'Batch ETL: real time is not needed and it is simpler', 'Neither', '2PC'], a: 1, why: 'For reporting and periodic analysis, batch is enough.' },
    { q: 'What does MongoDB need in order to use Change Streams?', o: ['A sharded cluster, compulsorily', 'A replica set (or sharded cluster)', 'Kafka', 'Debezium'], a: 1, why: 'They rely on the replication oplog.' }
  ]
});

/* ---------------- 3.5 2PC ---------------- */
T6.stations.push({
  id: 'tpc', s: 3, title: 'Two-Phase Commit (2PC)', nodes: ['2PC'], src: 'T6.3.5 · cheat sheet §5',
  one: 'To make <mark class="key">several databases commit or roll back <b>together</b></mark>: first the coordinator asks «can you?» (prepare), then it orders «commit» or «rollback». If the coordinator goes down between the phases, everyone is left blocked.',
  oneSub: 'Phase 1 = vote; phase 2 = decide. Blocking protocol → in practice prefer eventual consistency + compensation (Saga), or CQRS/CDC events.',
  body: () => `<div class="sim" data-sim="tpc"><div class="sim-ctrl">${segHTML('c', [['ok', 'Everyone says YES'], ['no', 'One says NO'], ['crash', 'The coordinator goes down']], 'ok')}</div><div class="seq"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="grid2 blk">
    <div class="kc"><h5>Phase 1 · Prepare</h5><p>«Can you commit?» → each node answers YES (ready, keeping its resources locked) or NO (abort).</p></div>
    <div class="kc"><h5>Phase 2 · Commit / Abort</h5><p>If everyone says YES → <b>COMMIT</b>. If anyone says NO → <b>ROLLBACK</b> on all of them.</p></div></div>
  <div class="case"><b>The alternative in practice:</b> eventual consistency + <b>compensation</b> (the <b>Saga</b> pattern: each step has an inverse operation) or CQRS/CDC events, which are more resilient than 2PC's blocking.</div>`,
  mount(root) {
    const sim = $('[data-sim=tpc]', root); const L = ['Coordinator', 'Node A (MySQL)', 'Node B (PostgreSQL)'];
    const P = [{ f: 0, t: 1, l: 'Can you commit?', s: 0 }, { f: 0, t: 2, l: 'Can you commit?', s: 0 }];
    const D = {
      ok: { m: [...P, { f: 1, t: 0, l: 'YES (ready) 🔒', s: 1 }, { f: 2, t: 0, l: 'YES (ready) 🔒', s: 1 }, { f: 0, t: 1, l: 'COMMIT', s: 2, c: 'ok' }, { f: 0, t: 2, l: 'COMMIT', s: 2, c: 'ok' }], st: [['phase 1', '', ''], ['', 'prepared 🔒', 'prepared 🔒'], ['✓', 'committed', 'committed']],
        c: ['<b>Phase 1 (prepare):</b> the coordinator asks every participant.', 'Both answer <b>YES</b> and keep their resources locked while they wait for the decision.', '<b>Phase 2:</b> everyone said yes → <b>COMMIT</b> on all of them. Distributed atomicity.'] },
      no: { m: [...P, { f: 1, t: 0, l: 'YES (ready)', s: 1 }, { f: 2, t: 0, l: 'NO (abort)', s: 1, c: 'bad' }, { f: 0, t: 1, l: 'ROLLBACK', s: 2, c: 'bad' }, { f: 0, t: 2, l: 'ROLLBACK', s: 2, c: 'bad' }], st: [['phase 1', '', ''], ['', 'prepared', '✗'], ['aborted', 'rollback', 'rollback']],
        c: ['<b>Phase 1:</b> the coordinator asks.', 'A says YES, but B says <b>NO</b> (e.g. it would violate a constraint).', '<b>Phase 2:</b> a single NO is enough → <b>ROLLBACK</b> on all of them. Nobody is left half-done.'] },
      crash: { m: [...P, { f: 1, t: 0, l: 'YES (ready) 🔒', s: 1 }, { f: 2, t: 0, l: 'YES (ready) 🔒', s: 1 }, { f: 0, l: '💥 goes down before phase 2', s: 2, c: 'bad' }, { f: 1, l: '🔒 commit or rollback? …waiting', s: 3, c: 'bad' }, { f: 2, l: '🔒 …waiting indefinitely', s: 3, c: 'bad' }], st: [['phase 1', '', ''], ['', 'prepared 🔒', 'prepared 🔒'], ['💀', 'prepared 🔒', 'prepared 🔒'], ['💀', 'BLOCKED', 'BLOCKED']],
        c: ['<b>Phase 1:</b> the coordinator asks.', 'Both say YES and lock their resources.', '💥 The coordinator goes down <b>between phase 1 and phase 2</b>.', 'The participants do not know whether to commit or roll back, so they stay <b>blocked indefinitely</b>, holding their locks. That is why, in practice, eventual consistency + compensation (Saga) is preferred.'] }
    };
    /* official logos (Simple Icons, CC0) in a badge left of each DB lane; lane x as in seqSVG (W 660, x0 70) */
    const LOGO = [[1, 'img/mysql.svg', '#4479A1'], [2, 'img/postgresql.svg', '#4169E1']];
    const logos = svg => svg.replace('</svg>', LOGO.map(([i, src, c]) => { const x = 70 + i * 260 - 76; return `<circle cx="${x}" cy="19" r="15" fill="#fff" stroke="${c}" stroke-width="2"/><image href="${src}" x="${x - 10}" y="9" width="20" height="20"/>`; }).join('') + '</svg>');
    let k = 'ok', stp; const draw = i => { $('.seq', sim).innerHTML = logos(seqSVG(L, D[k].m, i, D[k].st)); $('.cap', sim).innerHTML = `<b>Step ${i + 1}.</b> ${D[k].c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', sim), D[k].c.length, draw); };
    onSeg(sim, 'c', v => { k = v; init(); }); init();
  },
  chuleta: [
    ['2PC', 'Classic distributed-transaction protocol: a coordinator + N participants'],
    ['Phase 1 · Prepare', '«Can you commit?» → YES (ready) / NO (abort)'],
    ['Phase 2', 'All YES → COMMIT · any NO → ROLLBACK'],
    ['Problem', 'If the coordinator goes down between phase 1 and phase 2 → participants left <b>blocked</b>, waiting'],
    ['Alternative', 'Eventual consistency + compensation (<b>Saga</b>) · CQRS/CDC events']
  ],
  quiz: [
    { q: 'In 2PC, A and B have voted YES and the coordinator goes down. What happens to them?', o: ['They commit automatically', 'They roll back automatically', 'They are left blocked, unable to decide (with their resources locked)', 'They elect a new coordinator with Raft'], a: 2, why: 'This is 2PC\'s classic flaw: it is a blocking protocol.' },
    { q: 'What alternative to 2PC do the slides propose for polyglot architectures?', o: ['More coordinators', 'Eventual consistency + compensation / CQRS-CDC events', 'Longer distributed locks', 'Serializable'], a: 1, why: 'Events and compensation (Saga) avoid the blocking.' }
  ]
});

/* ---------------- 3.6 Vistas materializadas + Data Gateway ---------------- */
T6.stations.push({
  id: 'gateway', s: 3, title: 'Materialised views and Data Gateway', nodes: ['Materialised views', 'Data Gateway'], src: 'T6.3.5 · cheat sheet §9–10',
  one: 'Materialised view = compute the heavy query once and serve the stored result. Data Gateway = a single entry point that knows which database holds each piece of data.',
  oneSub: 'MV = a printed menu (no need to ask the kitchen). Gateway = hospital receptionist: you ask for the cardiologist, they know which floor.',
  body: () => `<div class="sim" data-sim="mv"><div class="sim-ctrl"><button class="btn sm" data-a="raw">🐢 Direct query (4 JOINs + GROUP BY)</button><button class="btn sm pri" data-a="mv">⚡ Read materialised view</button>
      <span class="lbl">Refresh:</span>${segHTML('rf', [['full', 'Full'], ['inc', 'Incremental']], 'full')}</div>
    <div class="row"><div style="flex:1"><div class="tiny">latency of the last read</div><div class="prog" style="height:16px"><i class="lat" style="width:0%"></i></div></div><b class="latv big-num" style="min-width:110px;text-align:right">–</b></div>
    <div class="cap">A homepage that runs this query on every visit feels slow. Compare.</div></div>
  <div class="blk"><h4>Data Gateway (Amazon)</h4><div class="sim" data-sim="gw">
    <div class="sim-ctrl">${['GET /catalogo', 'GET /perfil', 'POST /pedido', 'GET /historial'].map(r => `<button class="btn sm mono" data-r="${r}">${r}</button>`).join('')}</div>
    <div class="flow" style="justify-content:center"><div class="fbox on">Client<small>web · mobile · Alexa</small></div><span class="farrow on">→</span><div class="fbox on" style="min-width:130px"><b>Data Gateway</b><small>single REST API</small></div><span class="farrow on">→</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div class="fbox" data-d="dyn">DynamoDB<small>flexible catalogue</small></div><div class="fbox" data-d="red">ElastiCache / Redis<small>session, TTL</small></div><div class="fbox" data-d="aur">Aurora PostgreSQL<small>ACID transaction</small></div><div class="fbox" data-d="str">DynamoDB Streams<small>bulk reads</small></div></div></div>
    <div class="cap">Pick a request. The client <b>does not know</b> which DB holds each piece of data.</div></div></div>
  <div class="grid3 blk">
    <div class="kc"><h5>Route</h5><p>By query type: SELECT → read replica · INSERT → primary.</p></div>
    <div class="kc"><h5>Aggregate</h5><p>One request combines Redis (cache) + MongoDB (catalogue) + MySQL (price) into a single JSON.</p></div>
    <div class="kc"><h5>Translate</h5><p>HTTP/REST → CQL, the MongoDB protocol, Redis commands, SQL. (Also caching and centralised security.)</p></div></div>
  <pre><span class="c">// Pattern: a common interface; one implementation per DB</span>
interface DataGateway { Get(key); Set(key, value); Delete(key); }
class RedisGateway : DataGateway {…}   class MongoGateway : DataGateway {…}   class MySqlGateway : DataGateway {…}
<span class="c">// if you swap MongoDB for PostgreSQL → only the gateway changes, not the app</span></pre>`,
  mount(root) {
    const mv = $('[data-sim=mv]', root); let rf = 'full';
    onSeg(mv, 'rf', v => { rf = v; $('.cap', mv).innerHTML = v === 'full' ? '<b>Full refresh:</b> the whole result is recomputed. Simple, but slow with large datasets.' : '<b>Incremental refresh:</b> only new or modified data is updated. More complex, but fast.'; });
    mv.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; const ms = a === 'raw' ? 200 + Math.round(Math.random() * 300) : 3 + Math.round(Math.random() * 6);
      const lat = $('.lat', mv); lat.style.transition = 'none'; lat.style.width = '0%'; lat.offsetWidth; lat.style.transition = `width ${a === 'raw' ? ms * 3 : 120}ms linear`;
      lat.style.width = (ms / 500 * 100) + '%'; lat.style.background = a === 'raw' ? 'var(--bad)' : 'var(--ok)'; $('.latv', mv).textContent = '…';
      setTimeout(() => { $('.latv', mv).textContent = ms + ' ms'; sfx(a === 'raw' ? 'bad' : 'ok'); }, a === 'raw' ? ms * 3 : 120);
      $('.cap', mv).innerHTML = a === 'raw' ? `🐢 ${ms} ms: the complex query runs <b>on every request</b>.` : `⚡ ${ms} ms: the <b>precomputed</b> result is served (&lt;10 ms). The price: it may be <b>stale</b>, depending on how often it is refreshed (${rf === 'full' ? 'full' : 'incremental'}). E.g. Spotify precomputes Discover Weekly and loads it in &lt;50 ms; Netflix's homepage (EVCache) is computed overnight.`; });

    const gw = $('[data-sim=gw]', root);
    const M = { 'GET /catalogo': ['dyn', 'Catalogue → <b>DynamoDB</b> (flexible).'], 'GET /perfil': ['red', 'Profile/active session → <b>ElastiCache/Redis</b> (TTL, &lt;1 ms).'], 'POST /pedido': ['aur', 'Order → <b>Aurora PostgreSQL</b> (ACID transaction).'], 'GET /historial': ['str', 'History → <b>DynamoDB Streams</b> (bulk reads).'] };
    let gbusy = false;
    gw.addEventListener('click', async e => { const b = e.target.closest('[data-r]'); if (!b || gbusy) return; const [d, t] = M[b.dataset.r]; gbusy = true;
      const [cli, gtw] = $$('.flow > .fbox', gw), db = $(`[data-d=${d}]`, gw); $$('[data-r]', gw).forEach(x => x.classList.toggle('on', x === b)); $$('[data-d]', gw).forEach(x => x.classList.remove('on'));
      try { await travel(cli, gtw, { label: b.dataset.r.split(' ')[0], ms: 500 }); await travel(gtw, db, { label: '→', ms: 500 }); db.classList.add('on'); sfx('pop');
        await travel(db, cli, { label: 'JSON', ms: 650, arc: 70, color: 'var(--ok)', sound: false }); } finally { gbusy = false; }
      $('.cap', gw).innerHTML = `${t} If Amazon migrates that DB tomorrow, the client never notices: only the gateway implementation changes.`; });
  },
  chuleta: [
    ['Materialised view', 'The result of a query, <b>precomputed and stored</b> → 200–500 ms becomes &lt;10 ms'],
    ['Refresh', '<b>Full</b> (recompute everything: simple, slow) · <b>Incremental</b> (only the changes: complex, fast)'],
    ['Catch', 'The data may be <b>stale</b>, depending on how often it is refreshed'],
    ['MV examples', 'Spotify Discover Weekly (&lt;50 ms) · Netflix homepage (EVCache) · analogy: a printed menu'],
    ['Data Gateway', 'A <b>single</b> entry point that routes to the right source; it abstracts away polyglot persistence'],
    ['Functions', 'Route (SELECT → replica, INSERT → primary) · aggregate results · translate protocols · caching · security'],
    ['Pattern', 'Common interface (Get/Set/Delete) + RedisGateway, MongoGateway… → changing DB = changing the gateway'],
    ['Amazon', '/catalogo → DynamoDB · /perfil → Redis · /pedido → Aurora PostgreSQL · /historial → DynamoDB Streams']
  ],
  quiz: [
    { q: 'The homepage runs a query with 4 JOINs and a GROUP BY on every visit (400 ms). Best solution?', o: ['More indexes and hope for the best', 'A materialised view refreshed periodically or on events', '2PC', 'Lower the isolation level to Read Uncommitted'], a: 1, why: 'It is computed once and served in <10 ms (accepting it may be slightly out of date).' },
    { q: 'What is the main advantage of a Data Gateway in a polyglot architecture?', o: ['Higher write performance', 'It decouples the client from where each piece of data lives: a single API, and migrating a DB does not affect clients', 'It removes the need for replicas', 'It guarantees ACID across DBs'], a: 1, why: 'It is the «hospital receptionist».' }
  ]
});

/* ---------------- PR3 block ---------------- */
T6.pr[3] = {
  body: () => `<div class="blk">${dragSortHTML([
    ['Sessions and temporary basket', 'Redis'], ['Catalogue with attributes that vary by category', 'MongoDB'], ['Orders and payments', 'MySQL/PostgreSQL'],
    ['Browsing / audit logs (millions per day)', 'Cassandra'], ['API rate limiting', 'Redis'], ['Inventory (never sell what you don\'t have)', 'MySQL/PostgreSQL'],
    ['Listening history / clicks', 'Cassandra'], ['Full-text search with facets', 'MongoDB']], ['Redis', 'MongoDB', 'MySQL/PostgreSQL', 'Cassandra'], 'Online shop: drag each component to its DB')}</div>
  <div class="blk"><h4>Which pattern solves each problem?</h4>${matchHTML([
    ['Reads need a denormalised model different from the write model', 'CQRS'], ['Sync MySQL with search and the cache in real time', 'CDC'],
    ['Full audit trail and rebuilding the state at any point in time', 'Event Sourcing'], ['Precompute a heavy query for the homepage', 'Materialised view'],
    ['The client should not know which DB holds each piece of data', 'Data Gateway'], ['Atomic commit across two different DBs (accepting blocking)', '2PC']])}</div>
  <div class="blk"><h4>Design exercise</h4><div class="kc"><p>Exercise 20 (hotel bookings) on paper: a box diagram and one line of justification per component. Model answer in <a href="#/practica">Practise</a>.</p></div></div>`,
  reflect: [
    ['When is polyglot persistence overkill? How many DBs are «too many» for a 5-person project?', 'It is overkill when a technology <b>does not solve a specific problem</b> that the others do not already cover. Every DB adds operations, monitoring, backups, synchronisation (CDC) and knowledge the team has to maintain. For 5 people, the sensible approach is to start with <b>1–2</b> (e.g. PostgreSQL + Redis) and add a third only when there is a measurable need (heavy writes → Cassandra, search → MongoDB/Elasticsearch). More than 3 is usually «too many».'],
    ['If you need 50,000 unique IDs per second, Snowflake, UUID or Redis INCR? Why?', '<b>Snowflake:</b> each node generates up to 4096 IDs/ms (≈4 million/s per worker) <b>without coordinating</b> with the others, in a compact 64 bits that sort by time (good for indexes). UUID also works without coordination, but takes 128 bits and v4 is not sortable (v7 is). Redis INCR centralises generation in one node (a bottleneck and SPOF), unless you reserve batches with INCRBY.'],
    ['An online bank with accounts, transfers, notifications and customer-service chat: which DB for each?', '<b>Accounts and transfers</b> → PostgreSQL/MySQL (ACID, pessimistic locking <code>SELECT … FOR UPDATE</code>; optionally event sourcing for auditing). <b>Notifications</b> → Redis (queues/pub-sub, low latency) or Kafka, keeping the history in Cassandra. <b>Customer-service chat</b> → Cassandra (heavy message writes, high availability, eventual consistency is acceptable) or MongoDB. <b>Sessions and cache</b> → Redis with TTL. <b>Transaction search</b> → MongoDB/Elasticsearch fed by <b>CDC</b> from the transactional DB (CQRS).']
  ]
};
