'use strict';
/* ===== Simulacro con el formato de la EC2 (Modelo A, 27/11/2026): A test · B V/F justificada · C diseño =====
   Preguntas ORIGINALES de entrenamiento basadas en T6 y en las prácticas PR1–PR3; no son preguntas oficiales. */

T6.ec = {
  /* Parte A: [enunciado, [a, b, c, d], índice correcto, explicación] */
  A: [
    ['A Redis Cluster has 3 masters. How many hash slots does it distribute in total?', ['1024', '4096', '16384', 'It depends on the number of nodes'], 2, 'Always 16384 slots; with 3 masters, 5461 / 5462 / 5461.'],
    ['How does Redis Cluster decide which slot a key goes in?', ['MD5 consistent hashing on a ring', 'CRC16(key) mod 16384', 'By the alphabetical order of the key', 'Round-robin across the nodes'], 1, 'CRC16 of the key (or of its hash tag {…}) modulo 16384.'],
    ['A Redis Cluster with 3 masters and <b>no replicas</b> loses one of them. What happens to its slots?', ['Another master takes them over automatically', 'They are out of service: there is no replica to promote', 'They redistribute themselves among the surviving nodes', 'Redis switches to standalone mode'], 1, 'Without replicas, no failover is possible for those slots.'],
    ['A script runs 10,000 <code>SET sensor:1:temperatura</code> commands against a 3-node Redis Cluster. Where are they written?', ['They are spread across the three nodes', 'All to the same slot and therefore to the same node', 'To whichever node is least loaded at the time', 'To all three nodes, through replication'], 1, 'The same key always maps to the same slot: it is a hotspot.'],
    ['In PR1, <code>pedidos_baja</code> is sharded on <code>{estado: 1}</code> (4 values, 90 % «pendiente»). What happens?', ['Each shard receives 25 % of the data', 'The «pendiente» chunk cannot be split or moved, so the data piles up on one shard', 'MongoDB changes the shard key automatically', 'mongos distributes the documents round-robin'], 1, 'All documents with the same value must live in the same chunk.'],
    ['Before sharding a collection that already contains data, MongoDB requires…', ['An index that starts with the shard key', 'Emptying the collection', 'Disabling the balancer', 'A five-member replica set'], 0, 'The PR1 script creates the index before sh.shardCollection.'],
    ['Which component of a sharded MongoDB cluster records which chunk is on which shard?', ['mongos', 'The config servers', 'The primary of each shard', 'The application driver'], 1, 'The config servers hold the metadata; mongos queries it to route requests.'],
    ['What are <code>sh.splitAt</code> and <code>sh.moveChunk</code> for?', ['To change the shard key', 'To split a chunk at a value and move it to another shard', 'To create indexes', 'To replicate a shard'], 1, 'Splitting and moving chunks: what the balancer does, but by hand.'],
    ['Keyspace with <code>{\'class\': \'NetworkTopologyStrategy\', \'dc1\': 3}</code>. With <code>CONSISTENCY QUORUM</code>, how many replicas must respond?', ['1', '2', '3', 'It depends on the number of nodes in the cluster'], 1, '⌊3/2⌋+1 = 2.'],
    ['RF = 3 and one node is down. Which operation fails?', ['INSERT with ONE', 'SELECT with QUORUM', 'INSERT with ALL', 'None'], 2, 'ALL needs all 3 replicas; QUORUM is satisfied by the 2 that are still up.'],
    ['<code>CONSISTENCY QUORUM;</code> in cqlsh is…', ['A CQL statement that is stored in the table', 'A cqlsh client command that sets the level for the following statements', 'A keyspace option', 'A table property'], 1, 'It is not CQL: it is a cqlsh command (in a driver, you set it per statement).'],
    ['Table with <code>PRIMARY KEY (usuario, id)</code>. Which query works without ALLOW FILTERING?', ["WHERE producto = 'Camiseta'", "WHERE usuario = 'Ana'", 'WHERE total > 20', 'WHERE id = ? (without usuario)'], 1, 'It filters on the full partition key.'],
    ['RF = 3. You write with QUORUM and immediately read with ONE. What does Cassandra guarantee?', ['That you always read the latest value', 'Nothing: you may read the old value because 2 + 1 is not greater than 3', 'That the read fails until the write has propagated', 'That it turns the read into a QUORUM read'], 1, 'W + R = 3 = N: no guaranteed overlap.'],
    ['<code>SETNX reserva:producto:42 usuario:67890</code> returns <code>(integer) 0</code>. This means…', ['There is a syntax error', 'The key already existed: another user holds the reservation', 'The key has been created with the value 0', 'The key has expired'], 1, '1 = created; 0 = it already existed and is left untouched.'],
    ['Optimistic concurrency: <code>UPDATE productos SET stock = 8, version = 2 WHERE id = 1 AND version = 1</code> affects 0 rows. What do you do?', ['Nothing: the write went through', 'Re-read the row and retry with the current version', 'Lock the whole table', 'Restart MySQL'], 1, 'Another process wrote first: conflict detected.'],
    ['After <code>DEL reserva:habitacion:42</code>, <code>TTL reserva:habitacion:42</code> returns…', ['0', '-1', '-2', '900'], 2, '-2: it does not exist. -1: it exists with no expiry.'],
    ['Why does SETNX + TTL suit the Booking/Airbnb soft hold?', ['It locks the row in MySQL', 'The reservation is exclusive and releases itself if not paid for', 'It guarantees ACID across Redis and MySQL', 'It replicates the reservation to every region'], 1, 'Atomic mutual exclusion + automatic expiry.'],
    ['What is the risk of running <code>SETNX</code> and <code>EXPIRE</code> as two separate commands?', ['None', 'If the client crashes between the two, the reservation never expires', 'EXPIRE deletes the key immediately', 'SETNX ignores keys that have a TTL'], 1, 'Avoided with a single command: SET clave valor NX EX 900.'],
    ['In PR3, which DB is recommended for the shopping cart?', ['MySQL, for its referential integrity', 'Redis: latency < 1 ms, TTL and temporary data', 'Cassandra, for its high write throughput', 'MongoDB, for its flexible schema'], 1, 'Temporary data with high concurrency and expiry.'],
    ['In PR3, which DB stores orders and payments?', ['Redis', 'MongoDB', 'MySQL', 'Cassandra'], 2, 'They need ACID transactions and referential integrity.'],
    ['<code>HSET carrito:usuario:12345 producto:42 \'{…}\'</code> followed by <code>EXPIRE carrito:usuario:12345 1800</code>. What does this achieve?', ['A list in which each product expires after 30 min', 'One hash per user (field = product), and the whole cart expires after 30 min', 'A set that expires after 1800 ms', 'A string that never expires'], 1, 'The TTL applies to the whole key, not to each field.'],
    ['In the PR3 transaction, <code>UPDATE productos SET stock = stock - 2 WHERE id = 42 AND stock &gt;= 2</code> affects 0 rows and then COMMIT runs. What happens?', ['MySQL rolls back automatically', 'The order and payment are committed without decrementing stock: the app should have issued a ROLLBACK', 'The COMMIT fails', 'Stock goes negative'], 1, 'Affecting 0 rows is not an error.'],
    ['You want every MySQL order to appear in the Cassandra history without the application writing twice. What do you use?', ['2PC between the two DBs', 'CDC: read the MySQL binlog and propagate each change', 'A nightly ETL', 'Synchronous replication from MySQL to Cassandra'], 1, 'Change Data Capture, typically with Debezium and Kafka.'],
    ['View counter for a very popular product:', ['One UPDATE in MySQL per view', 'INCR in Redis', 'A MongoDB document with a $push per view', 'A Cassandra table with ALL'], 1, 'Atomic and sub-millisecond.'],
    ['In the PR3 architecture with CDC, Cassandra goes down for an hour. What happens to the orders?', ['That hour\'s orders are lost', 'They remain in MySQL (source of truth); the changes wait in the log and are applied when Cassandra comes back', 'The shop stops selling', 'They are stored in Redis'], 1, 'Eventual consistency for the history, with no loss (as long as log retention covers the outage).'],
    ['<code>db.productos.find({ precio: { $lte: 20 }, categorias: "ropa" })</code>, with <code>categorias</code> as an array. What does it return?', ['Only products whose sole category is «ropa»', 'Products with «ropa» among their categories and price ≤ 20', 'An error: $in is required', 'All products with price ≤ 20'], 1, 'Equality on an array = «contains».'],
    ['During a network partition, a CP system…', ['Always responds, even with stale data', 'Rejects or blocks operations so as not to return inconsistent data', 'Ignores the partition', 'Becomes CA'], 1, 'It sacrifices availability.'],
    ['Vectors <code>{A:2, B:1}</code> and <code>{A:1, B:2}</code>:', ['The first caused the second', 'The second caused the first', 'They are concurrent: there is a conflict', 'They are equal'], 2, 'Neither is ≤ the other in every component.'],
    ['In Raft, a candidate becomes leader when…', ['Its timeout expires', 'It receives votes from a majority', 'It has the longest log', 'The client chooses it'], 1, 'A majority of votes in its term.'],
    ['With N = 5 replicas, which combination guarantees consistent reads?', ['W = 2, R = 2', 'W = 3, R = 3', 'W = 1, R = 4', 'W = 2, R = 3'], 1, '3 + 3 = 6 > 5. (1 + 4 = 5 and 2 + 3 = 5 do not exceed N.)'],
    ['In a 64-bit Snowflake ID, how many bits does the timestamp take?', ['32', '41', '48', '64'], 1, '1 sign + 41 timestamp + 10 worker + 12 sequence.'],
    ['With consistent hashing (no vnodes), adding a node moves…', ['All the keys', 'Only the keys in the segment the new node takes over', 'Half the keys', 'No keys'], 1, 'Compared with hash % N, which moves almost all of them.'],
    ['What prevents split-brain in a 5-node cluster split into 2 + 3?', ['Letting the 2-node side elect its own leader', 'Requiring a majority quorum (3) to elect a leader and to write', 'Asynchronous replication', 'Increasing the timeout'], 1, 'Only the side with the majority can act.'],
    ['With CQRS, a user creates an order and does not see it straight away in «my orders». Why?', ['The COMMIT failed', 'Eventual lag between the write model and the read model', 'It is an index bug', 'Because of 2PC'], 1, 'The read model converges within seconds.'],
    ['A shard key on an increasing <code>timestamp</code> with range partitioning causes…', ['A perfect distribution', 'A hotspot on the last shard (every new insert goes there)', 'Queries by date become impossible', 'Double writes'], 1, 'Monotonically increasing → always the last range.']
  ],
  /* Parte B: [afirmación, verdadera?, justificación] */
  B: [
    ['In a 3-node Redis Cluster, 10,000 writes to the same key are spread across the three nodes because CRC16 distributes uniformly.', false, 'The same key always gives the same slot and therefore the same node. CRC16 spreads <b>different</b> keys, not writes to a single key.'],
    ['With RF = 3, if one Cassandra node is down, writes with QUORUM keep working.', true, 'QUORUM with RF = 3 needs 2 replicas and 2 are still up. ALL would fail.'],
    ['If you write with QUORUM and read with ONE (RF = 3), the read always returns the latest value written.', false, 'W + R = 2 + 1 = 3, which is not greater than N = 3: the replica you read from may not have the write yet.'],
    ['Hashing a shard key with 4 possible values spreads the documents evenly across many shards.', false, 'Same value → same hash: there are still only 4 key values. Hashing does not increase cardinality.'],
    ['In PR1, the «pendiente» chunk of <code>pedidos_baja</code> cannot be moved because all its documents have the same shard key value and it exceeds the maximum chunk size.', true, 'You cannot split within a single value and, since it exceeds the maximum size, it cannot be moved either (jumbo chunk).'],
    ['<code>CONSISTENCY ONE;</code> is a CQL statement that is stored in the table definition.', false, 'It is a cqlsh client command: it sets the level for the following statements in that session; it does not change the table.'],
    ['In optimistic concurrency, if <code>UPDATE … WHERE id = 1 AND version = 1</code> affects 0 rows, another process modified the row first and you must re-read and retry.', true, 'The version is no longer 1: the condition detects the conflict without locks. You re-read the current version and retry.'],
    ['After <code>SETNX reserva:habitacion:42 usuario:12345</code> and <code>EXPIRE reserva:habitacion:42 900</code>, if the user does not pay you have to delete the reservation manually with DEL.', false, 'Redis deletes it by itself when the TTL (900 s) runs out. DEL is only used when the payment is confirmed.'],
    ['<code>TTL</code> returns -2 when the key exists but has no expiry.', false, '-2 means the key does not exist; -1 means it exists with no expiry.'],
    ['In the PR3 transaction, if the stock UPDATE affects 0 rows, MySQL automatically undoes the order INSERT.', false, 'Affecting 0 rows is not an error: if you COMMIT, the order and payment are committed. The application must check and issue a ROLLBACK.'],
    ['In the PR3 architecture with CDC, if Cassandra goes down for an hour, that hour\'s orders are lost.', false, 'The orders are stored in MySQL, the source of truth. The changes wait in the log/Kafka and are applied when Cassandra comes back.'],
    ['Redis is the best choice for the shop\'s orders and payments because it is the fastest DB.', false, 'Orders and payments need ACID transactions and referential integrity → MySQL. Speed is not the deciding factor here.'],
    ['With N = 3 replicas, W = 1 and R = 1 guarantee strong consistency.', false, '1 + 1 = 2 ≤ 3: the replica that is written and the one that is read may not be the same. Eventual consistency.'],
    ['With <code>NetworkTopologyStrategy {\'dc1\': 3}</code> in a 3-node cluster, each node holds a replica of every partition.', true, 'RF = 3 with 3 nodes in the same DC: every partition is on all three.'],
    ['A compound shard key such as <code>{usuario_id: 1, _id: 1}</code> increases cardinality and allows chunks to be split within a single user.', true, 'Adding _id makes every combination unique, so you can split even between documents of the same user.'],
    ['During a partition, an AP system may return stale data.', true, 'It prioritises responding (availability) over consistency; it converges once the network is repaired.']
  ],
  /* Parte C: diseño con rúbrica */
  C: [
    { t: 'Polyglot architecture for a marketplace', q: 'A marketplace has: a catalogue whose attributes vary by category, a shopping cart, orders and payments, per-product view counters and a browsing history (millions of events a day).<br>a) Choose a DB for each component and justify it in one sentence. (1.25 points)<br>b) How would you keep the history in sync with the orders without the application writing twice? What happens if the history DB goes down for an hour? (0.75 points)<br>c) How would you avoid selling more units than there are in stock? (0.5 points)',
      a: '<b>a)</b> Catalogue → <b>MongoDB</b> (flexible schema, variable attributes, search on several criteria). Cart → <b>Redis</b> (hash per user, TTL, &lt; 1 ms). Orders and payments → <b>MySQL/PostgreSQL</b> (ACID, referential integrity). Counters → <b>Redis</b> (atomic <code>INCR</code>). History → <b>Cassandra</b> (high write throughput, high availability, time-series).<br><b>b)</b> <b>CDC</b>: read the MySQL binlog (Debezium → Kafka) and write to Cassandra. If Cassandra goes down, the orders remain in MySQL (source of truth) and the changes wait in the log; when it comes back they are applied → the history lags behind but loses nothing.<br><b>c)</b> <code>UPDATE productos SET stock = stock - n WHERE id = ? AND stock &gt;= n</code> inside the order transaction, checking the affected rows (0 → ROLLBACK). Valid alternatives: pessimistic with <code>SELECT … FOR UPDATE</code> or optimistic with a version.',
      r: [['A suitable DB for each component (5 × 0.15)', .75], ['Justification for each choice', .5], ['CDC (or an equivalent mechanism) clearly explained', .4], ['Outage: MySQL is the source of truth, changes wait in the log, no loss', .35], ['Correct stock mechanism', .3], ['Check affected rows / ROLLBACK', .2]] },
    { t: 'Sharding and quorums for an orders application', q: 'An orders application has 10 million users. The main query is «a user\'s orders».<br>a) Propose a shard key for MongoDB and explain why you would not use <code>estado</code> or <code>fecha</code>. (1 point)<br>b) The orders are replicated in Cassandra with RF = 3. Choose write and read levels so that a read always sees the latest write. Do they still work if a node goes down? (1 point)<br>c) In Redis Cluster, a global counter <code>visitas:total</code> receives millions of INCRs. What is the problem? (0.5 points)',
      a: '<b>a)</b> <code>usuario_id</code> (or <code>{usuario_id: 1, _id: 1}</code>): high cardinality → many chunks that can be distributed; the per-user query goes to <b>a single shard</b>. <code>estado</code>: few values → chunks that cannot be split (everything on one shard, as in PR1). <code>fecha</code>: monotonically increasing → hotspot on the last shard (with range partitioning).<br><b>b)</b> QUORUM + QUORUM: W + R = 2 + 2 = 4 &gt; 3 → there is always one replica in common. With one node down they keep working (2 replicas remain = QUORUM). ALL would fail.<br><b>c)</b> It is a <b>hotspot</b>: a single key → a single slot → a single node receives every INCR, however many nodes the cluster has. You can spread it over several keys (e.g. <code>visitas:total:{0..9}</code>) and add them up when reading.',
      r: [['High-cardinality shard key aligned with the query', .4], ['Why not estado (cardinality) and not fecha (hotspot)', .6], ['QUORUM + QUORUM with W + R > N', .6], ['With one node down: they keep working (2 of 3)', .4], ['Hotspot: same key → same slot → same node', .35], ['A reasonable mitigation', .15]] },
    { t: 'Concurrency in ticket sales', q: 'A ticketing site is selling 50,000 tickets for a concert with 500,000 people in the queue.<br>a) Pessimistic or optimistic locking to decrement the tickets? Justify your answer. (0.75 points)<br>b) Once they pick a seat, the user has 10 minutes to pay. Design the hold with Redis: the commands, and what happens if they do not pay. (1 point)<br>c) The user clicks «Pay» twice because of a timeout. How do you avoid charging twice? (0.75 points)',
      a: '<b>a)</b> <b>Optimistic</b> (version or conditional UPDATE): with so many people, locking rows would create queues and reduce throughput; conflicts are detected at write time (0 rows → retry). This is the Ticketmaster example in the slides.<br><b>b)</b> <b>Soft hold</b>: <code>SET reserva:asiento:{id} usuario:{u} NX EX 600</code> (or <code>SETNX</code> + <code>EXPIRE 600</code>). If it returns OK/1, the seat is theirs for 10 min; if it returns nil/0, someone else has it. If they pay → confirm in the transactional DB and <code>DEL</code>. If they do not pay → the TTL releases it automatically.<br><b>c)</b> <b>Idempotency</b>: each payment attempt carries a unique <code>requestId</code>; the server stores those already processed and, if a repeat arrives, returns the previous result without charging again.',
      r: [['Optimistic, justified by contention/throughput', .75], ['Command with NX and expiry (EX 600 or EXPIRE)', .5], ['What happens if they pay (DEL/confirm) and if not (TTL)', .5], ['Idempotency with requestId', .5], ['Store and check processed IDs', .25]] }
  ]
};

/* ---------- Simulacro (formato EC) + test rápido ---------- */
function ecPoolA() {
  const own = T6.ec.A.map(([q, o, a, why]) => ({ q, o, a, why, ec: true }));
  return [...shuffle(own).slice(0, 11), ...shuffle(questionPool()).slice(0, 4)];
}
function mountSim(box) {
  box.innerHTML = `<div class="row" style="margin-bottom:10px">${segHTML('mode', [['ec', 'EC format (A + B + C)'], ['quick', 'Quick test']], 'ec')}</div><div class="simwrap"></div>`;
  const wrap = $('.simwrap', box);
  onSeg(box, 'mode', v => v === 'ec' ? ecIntro(wrap) : quickSim(wrap)); ecIntro(wrap);
}

function ecIntro(w) {
  w.innerHTML = `<div class="card ecintro"><h2>EC3 mock exam · practice</h2>
    <p class="small">Same format as EC2 (Model A). <b>Original</b> questions on T6 and labs PR1–PR3, not official ones. No notes and no AI, just like the exam.</p>
    <div class="grid3"><div class="kc"><h5>A · Multiple choice (3 pts)</h5><p>15 questions, one correct answer each. +0.20 correct · −0.10 wrong · up to 3 left blank without penalty.</p></div>
    <div class="kc"><h5>B · Justified true/false (4.5 pts)</h5><p>3 statements × 1.5. If the justification is missing or wrong, 0.</p></div>
    <div class="kc"><h5>C · Design (2.5 pts)</h5><p>One case: a diagram plus a short explanation. You mark it yourself with the rubric.</p></div></div>
    <div class="row" style="margin-top:12px"><span class="small">Timer</span>${segHTML('t', [['0', 'no limit'], ['30', '30 min'], ['45', '45 min'], ['60', '60 min']], '0')}<button class="btn pri" data-go>Start</button></div>
    <div class="tiny t3" style="margin-top:6px">The length of EC3 has not been confirmed: choose whichever you like.</div></div>`;
  let t = 0; onSeg(w, 't', v => t = +v);
  $('[data-go]', w).addEventListener('click', () => { sfx('whoosh'); ecRun(w, t); });
}

function ecRun(w, mins) {
  const A = ecPoolA(), B = shuffle(T6.ec.B).slice(0, 3), C = T6.ec.C[Math.floor(Math.random() * T6.ec.C.length)];
  w.innerHTML = `<div class="simhead ec"><span class="timer">${mins ? mins + ':00' : '0:00'}</span><span class="small muted">A ${A.length} · B 3 · C 1</span><button class="btn pri" data-fin>Submit and mark</button></div>
    <h2 class="ecpart">Part A · Multiple choice <span class="tiny">3 points</span></h2>
    ${A.map((q, i) => { const ord = shuffle(q.o.map((_, k) => k)); return `<div class="qz ecq" data-i="${i}"><div class="q">${i + 1}. ${q.q}</div><div class="opts">${ord.map((k, j) => `<label class="opt"><input type="radio" name="ea${i}" value="${k}"> <b>${'abcd'[j]})</b> <span>${q.o[k]}</span></label>`).join('')}</div>
      <button class="btn sm ghost blank" data-blank="${i}">leave blank</button><div class="why">${q.why || ''}</div></div>`; }).join('')}
    <h2 class="ecpart">Part B · True or false with justification <span class="tiny">4.5 points</span></h2>
    ${B.map(([s], i) => `<div class="card ecb" data-b="${i}"><div class="q"><b>${i + 1}.</b> (1.5 points) ${s}</div>
      <div class="row vf">${['V', 'F'].map(x => `<label class="opt"><input type="radio" name="eb${i}" value="${x}"> ${x === 'V' ? 'True' : 'False'}</label>`).join('')}</div>
      <textarea placeholder="Justification (1 or 2 sentences)…"></textarea><div class="model"></div></div>`).join('')}
    <h2 class="ecpart">Part C · Design and concepts <span class="tiny">2.5 points</span></h2>
    <div class="card ecc"><div class="q"><b>1. ${C.t}.</b> ${C.q}</div><textarea style="min-height:220px" placeholder="Diagram + short explanation. No code needed."></textarea><div class="model"></div></div>
    <div class="ecscore"></div>`;
  let timer = null, sec = mins * 60, el = 0;
  timer = setInterval(() => { const tm = $('.timer', w); if (!tm) return clearInterval(timer);
    if (mins) { sec--; tm.textContent = `${Math.floor(Math.max(sec, 0) / 60)}:${String(Math.max(sec, 0) % 60).padStart(2, '0')}`; if (sec === 300) { toast('5 minutes left'); sfx('tick'); } if (sec <= 0) { toast('Time is up'); finish(); } }
    else { el++; tm.textContent = `${Math.floor(el / 60)}:${String(el % 60).padStart(2, '0')}`; } }, 1000);
  w.addEventListener('click', e => { const b = e.target.closest('[data-blank]'); if (!b) return; $$(`input[name=ea${b.dataset.blank}]`, w).forEach(x => x.checked = false); sfx('tick'); });
  let done = false;
  const finish = () => {
    if (done) return; done = true; clearInterval(timer);
    let ok = 0, bad = 0, blank = 0;
    A.forEach((q, i) => { const box = $(`.ecq[data-i="${i}"]`, w), sel = $('input:checked', box);
      if (!sel) blank++; else if (+sel.value === q.a) ok++; else bad++;
      $$('label', box).forEach(l => { const v = +$('input', l).value; if (v === q.a) l.classList.add('right'); else if (sel && +sel.value === v) l.classList.add('wrong'); $('input', l).disabled = true; });
      $('.blank', box).remove(); const why = $('.why', box); why.innerHTML = (!sel ? '○ blank · ' : +sel.value === q.a ? '✓ ' : '✗ ') + why.innerHTML; why.classList.add('show', sel && +sel.value === q.a ? 'r' : 'w'); });
    const sA = Math.max(0, Math.round((0.2 * ok - 0.1 * bad - 0.1 * Math.max(0, blank - 3)) * 100) / 100);
    B.forEach(([, v, j], i) => { const c = $(`.ecb[data-b="${i}"]`, w), sel = $('input:checked', c), right = sel && (sel.value === 'V') === v;
      $$('input', c).forEach(x => x.disabled = true);
      const m = $('.model', c); m.classList.add('show');
      m.innerHTML = `<b>${v ? 'True' : 'False'}.</b> ${j}<div class="row selfm" style="margin-top:8px">${right ? `<span class="small">You chose the right answer. Does your justification say the same?</span><button class="btn sm" data-sb="${i}" data-v="1.5">Yes · 1.5</button><button class="btn sm ghost" data-sb="${i}" data-v="0">No · 0</button>` : `<span class="small" style="color:var(--bad)">${sel ? 'Wrong option' : 'Left blank'} → 0 points</span>`}</div>`;
      c.dataset.pts = right ? '' : '0'; });
    const mc = $('.ecc .model', w); mc.classList.add('show');
    mc.innerHTML = `<h4 style="margin-top:0">Model answer</h4>${C.a}<h4>Self-marking rubric</h4>${C.r.map(([d, p], i) => `<label class="rub"><input type="checkbox" data-rp="${p}"> ${d} <b>(${String(p)})</b></label>`).join('')}`;
    const total = () => { const pB = $$('.ecb', w).reduce((x, c) => x + (+c.dataset.pts || 0), 0), pend = $$('.ecb', w).filter(c => c.dataset.pts === '').length;
      const pC = Math.round($$('[data-rp]', w).filter(x => x.checked).reduce((x, c) => x + +c.dataset.rp, 0) * 100) / 100;
      const f = n => n.toFixed(2);
      $('.ecscore', w).innerHTML = `<div class="card ectotal"><h2>${f(sA + pB + pC)} / 10</h2><div class="grid3"><div class="stat"><span class="tiny">Part A</span><span class="big-num">${f(sA)}</span><span class="tiny">${ok} ✓ · ${bad} ✗ · ${blank} blank</span></div>
        <div class="stat"><span class="tiny">Part B</span><span class="big-num">${f(pB)}</span><span class="tiny">${pend ? pend + ' still to self-mark' : 'marked'}</span></div><div class="stat"><span class="tiny">Part C</span><span class="big-num">${f(pC)}</span><span class="tiny">tick the rubric</span></div></div></div>`;
      const top = $('.ectop', w); if (top) top.innerHTML = $('.ecscore', w).innerHTML; };
    w.addEventListener('click', e => { const sb = e.target.closest('[data-sb]'); if (!sb) return; const c = $(`.ecb[data-b="${sb.dataset.sb}"]`, w); c.dataset.pts = sb.dataset.v; $$('[data-sb]', c).forEach(x => x.classList.toggle('on', x === sb)); sfx(+sb.dataset.v ? 'ok' : 'bad'); total(); });
    w.addEventListener('change', e => { if (e.target.matches('[data-rp]')) { sfx('tick'); total(); } });
    $('[data-fin]', w).disabled = true; w.insertAdjacentHTML('afterbegin', '<div class="ectop"></div>'); total();
    sfx(sA >= 2 ? 'win' : 'pop'); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  $('[data-fin]', w).addEventListener('click', () => { if (confirm('Submit the mock exam?')) finish(); });
}

function quickSim(box) {
  box.innerHTML = `<div class="row"><span class="small">Questions</span>${segHTML('n', [['10', '10'], ['15', '15'], ['25', '25']], '15')}<span class="small">Time</span>${segHTML('t', [['0', 'no limit'], ['15', '15 min'], ['30', '30 min']], '15')}<button class="btn pri" data-go>Start</button></div><div class="simbody"></div>`;
  let n = 15, t = 15, timer = null; onSeg(box, 'n', v => n = +v); onSeg(box, 't', v => t = +v);
  $('[data-go]', box).addEventListener('click', () => {
    clearInterval(timer); const pool = [...questionPool(), ...T6.ec.A.map(([q, o, a, why]) => ({ q, o, a, why }))]; const qs = shuffle(pool).slice(0, n); const sb = $('.simbody', box);
    sb.innerHTML = `<div class="simhead"><span class="timer">${t ? t + ':00' : ''}</span><button class="btn pri" data-fin>Mark</button></div>` +
      qs.map((q, i) => { const ord = shuffle(q.o.map((_, k) => k)); return `<div class="qz" data-i="${i}"><div class="q">${i + 1}. ${q.q}</div><div class="opts">${ord.map(k => `<label class="opt" style="display:flex;gap:8px;align-items:center"><input type="radio" name="sq${i}" value="${k}"> <span>${q.o[k]}</span></label>`).join('')}</div><div class="why">${q.why || ''}</div></div>`; }).join('');
    const end = () => { clearInterval(timer); let ok = 0; const bad = new Set();
      qs.forEach((q, i) => { const el = $(`[data-i="${i}"]`, sb); const sel = $('input:checked', el); const good = sel && +sel.value === q.a; ok += good ? 1 : 0;
        if (!good && q.st) bad.add(q.st);
        $$('label', el).forEach(l => { const v = +$('input', l).value; if (v === q.a) l.classList.add('right'); else if (sel && +sel.value === v) l.classList.add('wrong'); $('input', l).disabled = true; });
        const wy = $('.why', el); wy.innerHTML = (good ? '✓ ' : '✗ ') + wy.innerHTML; wy.classList.add('show', good ? 'r' : 'w'); });
      $('[data-fin]', sb).disabled = true; sfx(ok / n >= .7 ? 'win' : 'pop');
      sb.insertAdjacentHTML('afterbegin', `<div class="card" style="margin-top:12px"><h2>${ok}/${n}</h2>${bad.size ? `<p class="small">Review: ${[...bad].map(s => `<a href="${stLink(s)}">${stName(s)}</a>`).join(' · ')}</p>` : ''}</div>`);
      window.scrollTo({ top: 0, behavior: 'smooth' }); };
    $('[data-fin]', sb).addEventListener('click', end);
    if (t) { let s = t * 60; timer = setInterval(() => { s--; const el = $('.timer', sb); if (!el) return clearInterval(timer); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s <= 0) { toast('Time is up'); end(); } }, 1000); }
  });
}
