'use strict';
/* ===== Sesión 2 — Consistencia y CAP (T6.2) ===== */

/* small database icon (replaces emoji icons in the replica boxes) */
const dbIco = dead => `<svg viewBox="0 0 20 22" aria-hidden="true"><ellipse cx="10" cy="5" rx="7" ry="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3,5v12c0,1.7 3.1,3 7,3s7-1.3 7-3V5 M3,11c0,1.7 3.1,3 7,3s7-1.3 7-3" fill="none" stroke="currentColor" stroke-width="1.8"/>${dead ? '<path d="M2,2L18,20M18,2L2,20" stroke="currentColor" stroke-width="2.2"/>' : ''}</svg>`;

/* ---------------- 2.1 ACID / BASE ---------------- */
T6.stations.push({
  id: 'acid', s: 2, title: 'ACID vs BASE', nodes: ['ACID / BASE'], src: 'T6.2.1 · T6.3.1',
  one: 'ACID = a notary\'s office (everything signed and guaranteed). BASE = an online newspaper (you publish, some read it sooner and others later, but in the end everyone sees the same thing).',
  oneSub: 'In distributed systems ACID is expensive (needs cross-node coordination), so NoSQL usually prefers BASE.',
  body: () => `<div class="grid2">
    <div class="card acid" style="border-top:4px solid var(--blue)"><h3>ACID <span class="pill">SQL / RDBMS</span></h3>
      <div class="grid2" style="grid-template-columns:1fr 1fr;gap:8px">
        <div class="kc"><h5><span class="lt">A</span>Atomicity</h5><p>All or nothing. If the debit fails, there is no credit.</p></div>
        <div class="kc"><h5><span class="lt">C</span>Consistency</h5><p>The rules are respected (FK, CHECK, UNIQUE): from one valid state to another valid state.</p></div>
        <div class="kc"><h5><span class="lt">I</span>Isolation</h5><p>Concurrent transactions do not interfere with each other (as if they ran one after another).</p></div>
        <div class="kc"><h5><span class="lt">D</span>Durability</h5><p>Committed = it persists even if the system crashes. Achieved with the <b>WAL</b>.</p></div></div></div>
    <div class="card base" style="border-top:4px solid var(--s2)"><h3>BASE <span class="pill">Distributed NoSQL</span></h3>
      <div class="grid2" style="grid-template-columns:1fr;gap:8px">
        <div class="kc"><h5><span class="lt">BA</span>Basically Available</h5><p>The system ALWAYS responds, even if with stale or partial data.</p></div>
        <div class="kc"><h5><span class="lt">S</span>Soft state</h5><p>The state can change without external input (the replicas keep syncing).</p></div>
        <div class="kc"><h5><span class="lt">E</span>Eventually consistent</h5><p>If writes stop arriving, all nodes converge. It does not say <b>when</b>.</p></div></div></div></div>
  <div class="grid3 blk">
    <div class="kc lc acid"><h5>Atomicity: all or nothing</h5><p>The transfer is committed in full or, if it fails halfway, it is undone (ROLLBACK).</p>${Anim2.atomic()}</div>
    <div class="kc lc acid"><h5>Durability: the WAL</h5><p>The change is first written to the on-disk log and only then committed. After a crash, it is replayed from the log.</p>${Anim2.wal()}</div>
    <div class="kc lc base"><h5>Eventually consistent</h5><p>The write spreads from replica to replica. During the lag window you may read the old value.</p>${Anim2.eventual()}</div></div>
  <div class="blk"><h4>Isolation levels</h4><div class="sim" data-sim="iso">
    <div class="sim-ctrl">${segHTML('lvl', [['0', 'Read Uncommitted'], ['1', 'Read Committed'], ['2', 'Repeatable Read'], ['3', 'Serializable']], '1')}</div>
    <div class="grid3 an"></div><div class="cap"></div></div></div>
  <div class="grid2 blk">
    <div><h4 class="small muted">SQL — ACID transaction</h4><pre><span class="k">BEGIN</span>;
UPDATE cuentas SET saldo = saldo - 100 WHERE id = 1;
UPDATE cuentas SET saldo = saldo + 100 WHERE id = 2;
<span class="k">COMMIT</span>;   <span class="c">-- si algo falla: ROLLBACK</span></pre></div>
    <div><h4 class="small muted">MongoDB ≥ 4.0 — multi-document transaction</h4><pre>const session = client.startSession();
session.startTransaction();
try { db.cuentas.updateOne({_id:1},{$inc:{saldo:-100}},{session});
      db.cuentas.updateOne({_id:2},{$inc:{saldo:+100}},{session});
      session.<span class="k">commitTransaction</span>();
} catch (e) { session.<span class="k">abortTransaction</span>(); }</pre></div></div>
  <div class="blk"><h4>When do you need ACID?</h4>${dragSortHTML([['Payments and transfers', 'Yes, ACID'], ['Inventory', 'Yes, ACID'], ['Product catalogue', 'BASE is enough'], ['Social media likes', 'BASE is enough'], ['Logs and metrics', 'BASE is enough'], ['User sessions', 'BASE is enough']], ['Yes, ACID', 'BASE is enough'], 'Drag each case: does it need ACID?')}${T6.tables.acidNeed}</div>`,
  mount(root) {
    const sim = $('[data-sim=iso]', root);
    const A = [['Dirty read', 'You read data that another transaction has <b>not yet committed</b> (and might roll back).'], ['Non-repeatable read', 'You read the same row twice and its <b>value has changed</b> because another transaction ran an UPDATE in between.'], ['Phantom read', 'You repeat a range query and <b>rows appear or disappear</b> because another transaction ran an INSERT/DELETE.']];
    const M = [[1, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0]]; const P = ['Highest', 'High', 'Medium', 'Low'];
    const draw = l => { $('.an', sim).innerHTML = A.map(([n, d], i) => `<div class="kc ${M[l][i] ? 'bad' : 'good'}"><h5><span class="tag ${M[l][i] ? 'bad' : 'ok'}">${M[l][i] ? 'Possible' : 'Prevented'}</span>${n}</h5><p>${d}</p></div>`).join('');
      $('.cap', sim).innerHTML = `Performance: <b>${P[l]}</b>. The more isolation, the fewer anomalies but the more locking. Tip: each level removes <b>one</b> more anomaly, in the order dirty → non-repeatable → phantom.`; };
    onSeg(sim, 'lvl', v => draw(+v)); draw(1);
    Anim.mount(root);
  },
  chuleta: [
    ['A · Atomicity', 'All or nothing (transfer: debit + credit together)'],
    ['C · Consistency', 'The integrity rules are always respected (constraints, triggers, FK)'],
    ['I · Isolation', 'Concurrent transactions do not interfere; controlled with levels'],
    ['D · Durability', 'Committed = persistent; via the <b>write-ahead log (WAL)</b>'],
    ['Isolation levels', 'RU (anything possible) → RC (no dirty) → RR (no non-repeatable) → Serializable (no phantom)'],
    ['BASE', '<b>B</b>asically <b>A</b>vailable (always responds) · <b>S</b>oft state · <b>E</b>ventually consistent (does not say when)'],
    ['Why BASE', 'In a distributed system ACID is expensive: it needs coordination between nodes (2PC, distributed locks)'],
    ['ACID yes', 'Payments, transfers, inventory'],
    ['ACID no', 'Catalogue, likes, logs/metrics, sessions (Redis + TTL)'],
    ['MongoDB', 'Multi-document ACID transactions since <b>4.0</b>']
  ],
  quiz: [
    { q: 'You read the balance twice within the same transaction and get 100 and then 80 (someone else ran UPDATE + COMMIT in between). Which anomaly is it, and what is the minimum level that prevents it?', o: ['Dirty read · Read Committed', 'Non-repeatable read · Repeatable Read', 'Phantom · Serializable', 'None'], a: 1, why: 'The value of a row you had already read has changed → non-repeatable read, which is prevented from Repeatable Read upwards.' },
    { q: 'Which ACID property is implemented with a <b>write-ahead log</b>?', o: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], a: 3, why: 'Changes are written to disk (WAL) before the client gets its confirmation.' },
    { q: 'The “E” in BASE guarantees that…', o: ['Replicas converge in under 1 s', 'If there are no new writes, all replicas eventually converge (without saying when)', 'Every read returns the latest value', 'Writes are atomic'], a: 1, why: 'Eventual consistency does not define a time window.' }
  ]
});

/* ---------------- 2.2 CAP / PACELC ---------------- */
T6.stations.push({
  id: 'cap', s: 2, title: 'CAP theorem and PACELC', nodes: ['CAP / PACELC'], src: 'T6.2.2 – T6.2.2b',
  one: 'Network partitions will always happen (P is non-negotiable). The real question is: during a partition, do you keep responding (A) or do you guarantee correct data (C)?',
  oneSub: 'PACELC adds: Else (no partition) → choose Latency or Consistency. Cassandra PA/EL · MongoDB PC/EC.',
  body: () => `<div class="sim" data-sim="cap"><div class="sim-ctrl">${segHTML('mode', [['cp', 'CP system'], ['ap', 'AP system']], 'cp')}
      <button class="btn sm" data-a="part">Cut the network</button><button class="btn sm" data-a="w">Write price = €35 on Node 1</button><button class="btn sm" data-a="r">Read on Node 2</button><button class="btn sm" data-a="heal">Repair the network</button></div>
    <div class="csvg"></div><div class="cap"></div></div>
  <div class="grid2 blk">
    <div class="kc"><h5>The CAP triangle</h5><p>You do not choose P: the network will fail. What you choose is the CP side or the AP side.</p>${Anim2.capTri()}</div>
    <div class="capdefs">
      <div class="kc lc" style="--c:var(--blue)"><h5><span class="lt">C</span>Consistency</h5><p>All nodes see the same data.</p></div>
      <div class="kc lc" style="--c:var(--s2)"><h5><span class="lt">A</span>Availability</h5><p>Every request receives a response.</p></div>
      <div class="kc lc" style="--c:var(--bad)"><h5><span class="lt">P</span>Partition tolerance</h5><p>The system keeps working even if the network fails.</p></div></div></div>
  <div class="grid2 blk"><div><h4 class="small muted">CAP (slides)</h4>${T6.tables.cap}</div>
    <div><h4 class="small muted">PACELC (Abadi, 2012)</h4>
    <svg class="anim" data-still="0.9" viewBox="0 0 420 190"><rect x="150" y="6" width="120" height="30" rx="8" class="nd"/><text x="210" y="26" text-anchor="middle" font-size="13" font-weight="700">Partition?</text>
      <path d="M180 36 L95 72 M240 36 L325 72" class="ln"/><text x="122" y="56" font-size="12" class="t2">Yes</text><text x="290" y="56" font-size="12" class="t2">No (Else)</text>
      <rect x="35" y="72" width="120" height="28" rx="8" class="nd"/><text x="95" y="91" text-anchor="middle" font-size="12" font-weight="700">A or C</text>
      <rect x="265" y="72" width="120" height="28" rx="8" class="nd"/><text x="325" y="91" text-anchor="middle" font-size="12" font-weight="700">L or C</text>
      <path d="M75 100 L50 130 M115 100 L140 130 M305 100 L280 130 M345 100 L370 130" class="ln"/>
      <text x="45" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--s2)">A</text><text x="45" y="164" text-anchor="middle" font-size="10" class="t2">Cassandra</text><text x="45" y="177" text-anchor="middle" font-size="10" class="t2">DynamoDB</text>
      <text x="145" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--blue)">C</text><text x="145" y="164" text-anchor="middle" font-size="10" class="t2">MongoDB</text><text x="145" y="177" text-anchor="middle" font-size="10" class="t2">HBase</text>
      <text x="275" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--s2)">L</text><text x="275" y="164" text-anchor="middle" font-size="10" class="t2">Cassandra</text><text x="275" y="177" text-anchor="middle" font-size="10" class="t2">Redis Cluster</text>
      <text x="375" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--blue)">C</text><text x="375" y="164" text-anchor="middle" font-size="10" class="t2">MongoDB</text><text x="375" y="177" text-anchor="middle" font-size="10" class="t2">Spanner/Cockroach</text>${Anim2.pacelcFlow()}</svg>
    ${T6.tables.pacelc}</div></div>
  <div class="blk">${dragSortHTML([['Redis', 'CP'], ['MongoDB', 'CP'], ['Google Spanner', 'CP'], ['Cassandra', 'AP'], ['DynamoDB', 'AP'], ['Monolithic MySQL', 'CA']], ['CP', 'AP', 'CA'], 'Classify (CAP): drag each system')}</div>
  <div class="blk">${dragSortHTML([['Cassandra', 'PA/EL'], ['DynamoDB', 'PA/EL'], ['MongoDB', 'PC/EC'], ['Redis Cluster', 'PC/EL'], ['HBase', 'PC/EC'], ['CockroachDB', 'PC/EC']], ['PA/EL', 'PC/EC', 'PC/EL'], 'Classify (PACELC): drag each system')}</div>
  <div class="case"><b>Uber + Cassandra (AP/EL):</b> better to see a price that is 2 s out of date than an app that will not load. · <b>Spanner (CP):</b> TrueTime (atomic clocks + GPS) gives global consistency at the cost of ~10 ms extra. · <b>DynamoDB (AP):</b> keeps accepting writes during the partition and reconciles afterwards with vector clocks.</div>`,
  mount(root) {
    const sim = $('[data-sim=cap]', root); let mode = 'cp', cut = false, v1 = 30, v2 = 30, last = '', fx = '';
    const FX = () => ({ repl: svgPacket(204, 85, 436, 85, 'var(--acc)', 0, .7, 8) + svgPulse(490, 85, 'var(--acc)', 52, .7),
      blocked: svgPacket(204, 85, 298, 85, 'var(--bad)', 0, .55, 8) + svgPulse(320, 85, 'var(--bad)', 16, .55),
      part: svgPulse(320, 85, 'var(--bad)', 18, 0) + svgPulse(320, 85, 'var(--bad)', 18, .25),
      rerr: svgPulse(490, 85, 'var(--bad)', 52, 0), rstale: svgPulse(490, 85, 'var(--warn)', 52, 0), rok: svgPulse(490, 85, 'var(--ok)', 52, 0) });
    const draw = msg => {
      const err = last === 'err', stale = last === 'stale';
      let s = `<svg viewBox="0 0 640 170">
        <circle cx="150" cy="85" r="52" fill="var(--accl)" stroke="var(--acc)" stroke-width="3"/><text x="150" y="80" text-anchor="middle" font-size="14" font-weight="700">Node 1</text><text x="150" y="101" text-anchor="middle" font-size="15">€${v1}</text>
        <circle cx="490" cy="85" r="52" fill="${err ? 'var(--badl)' : stale ? 'var(--warnl)' : 'var(--accl)'}" stroke="${err ? 'var(--bad)' : stale ? 'var(--warn)' : 'var(--acc)'}" stroke-width="3"/><text x="490" y="80" text-anchor="middle" font-size="14" font-weight="700">Node 2</text><text x="490" y="101" text-anchor="middle" font-size="15" ${err ? 'font-weight="800" style="fill:var(--bad)"' : ''}>${err ? 'error' : '€' + v2}</text>
        <line x1="204" y1="85" x2="${cut ? 300 : 436}" y2="85" stroke="var(--acc)" stroke-width="4"/>${cut ? `<line x1="340" y1="85" x2="436" y2="85" stroke="var(--acc)" stroke-width="4"/><path d="M310,73 l20,24 M330,73 l-20,24" stroke="var(--bad)" stroke-width="4" stroke-linecap="round"/><text x="320" y="130" text-anchor="middle" font-size="12" style="fill:var(--bad)" font-weight="700">PARTITION</text>${svgFlow(210, 85, 296, 85, 'var(--bad)', 0, 1.8, .9, 4)}` : `<text x="320" y="75" text-anchor="middle" font-size="12" class="t2">network OK · replicating</text>${svgFlow(210, 85, 430, 85, 'var(--acc)', 0, 2.4, 1.2, 4)}${svgFlow(210, 85, 430, 85, 'var(--acc)', 1.2, 2.4, 1.2, 4)}`}
      ${FX()[fx] || ''}</svg>`; fx = '';
      $('.csvg', sim).innerHTML = s; $('.cap', sim).innerHTML = msg;
    };
    const intro = () => draw(mode === 'cp' ? '<b>CP</b> (Redis, MongoDB, Spanner): during a partition it prefers <b>not to respond</b> rather than return incorrect data. Press “Cut”, then “Write” and then “Read”.' : '<b>AP</b> (Cassandra, DynamoDB): during a partition it <b>always responds</b>, even with old data. Press “Cut”, then “Write” and then “Read”.');
    onSeg(sim, 'mode', v => { mode = v; cut = false; v1 = v2 = 30; last = ''; intro(); });
    sim.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; last = '';
      if (a === 'part') { cut = true; fx = 'part'; sfx('cut'); draw('The network between the nodes has been cut. In a distributed system this <b>will happen</b>: P is non-negotiable.'); }
      else if (a === 'heal') { cut = false; v2 = v1; fx = 'repl'; sfx('send'); setTimeout(() => sfx('ok'), 700); draw('Network repaired: the replicas sync and <b>converge</b> on the same value (eventual consistency in AP).'); }
      else if (a === 'w') {
        if (!cut) { v1 = v2 = 35; fx = 'repl'; sfx('send'); setTimeout(() => sfx('pop'), 700); return draw('With no partition, the write is replicated and both nodes hold €35. (This is where PACELC applies: do you wait to replicate (C) or reply straight away (L)?)'); }
        fx = 'blocked'; sfx('send'); setTimeout(() => sfx('bad'), 550);
        if (mode === 'cp') { draw('Node 1 cannot replicate to Node 2. A <b>CP</b> system would reject or block this write (there is no majority). For the demo we accept it on Node 1: read on Node 2 and see what happens.'); v1 = 35; }
        else { v1 = 35; draw('<b>AP</b> system: Node 1 accepts the write (€35) even though it cannot replicate it. Now read on Node 2.'); }
      } else if (a === 'r') {
        if (!cut) { fx = 'rok'; sfx('ok'); return draw(`Read on Node 2: €${v2}. With no partition everything is consistent.`); }
        if (v1 === v2) return draw('First write on Node 1 during the partition.');
        if (mode === 'cp') { last = 'err'; fx = 'rerr'; sfx('bad'); draw('<b>CP:</b> Node 2 knows it may be out of date, so it returns an <b>error/timeout</b>. The data is <b>consistent</b>, but the system is <b>not available</b>.'); }
        else { last = 'stale'; fx = 'rstale'; sfx('lock'); draw('<b>AP:</b> Node 2 answers <b>€30</b>, an old (stale) value. The system is <b>available</b>, but it is <b>not consistent</b> until the network is repaired.'); }
      } });
    intro();
    Anim.mount(root);
  },
  chuleta: [
    ['CAP', 'With a network partition you can only guarantee 2 of 3 → in practice, <b>C or A</b> (P is non-negotiable)'],
    ['CP', 'Redis, MongoDB, Google Spanner → during a partition returns an error rather than incorrect data'],
    ['AP', 'Cassandra, DynamoDB → always responds, even with stale data, and converges later'],
    ['CA', 'Monolithic SQL (does not tolerate partitions: it is not distributed)'],
    ['PACELC', 'If <b>P</b>artition → <b>A</b> or <b>C</b>; <b>E</b>lse → <b>L</b>atency or <b>C</b>onsistency'],
    ['Classification', 'Cassandra and DynamoDB <b>PA/EL</b> · MongoDB, HBase and CockroachDB <b>PC/EC</b> · Redis Cluster <b>PC/EL</b>'],
    ['Spanner', 'TrueTime (atomic clocks + GPS) → global strong consistency, ~10 ms cost'],
    ['In practice', 'Most systems choose AP and use quorums to get closer to C when it matters']
  ],
  warn: 'The PACELC table on slide T6.2 says Cassandra and DynamoDB are <b>PA/EL</b>; the cheat-sheet tree labels them “PA/EC” on one branch. Go with the table.',
  quiz: [
    { q: 'During an AWS outage, Slack chose <b>AP</b>. What do users notice?', o: ['Errors until the network is repaired', 'The app keeps working, but some users may see out-of-date messages or messages in a different order for a while', 'Guaranteed message loss', 'Nothing: AP guarantees consistency'], a: 1, why: 'AP = available but eventual: stale data is visible until everything converges.' },
    { q: 'With no partition at all, MongoDB still prioritises consistency over latency. In PACELC it is…', o: ['PA/EL', 'PC/EC', 'PC/EL', 'PA/EC'], a: 1, why: 'During a partition it chooses C, and with no partition (Else) it also chooses C.' },
    { q: 'Why does it make no sense to “choose CA” in a distributed system?', o: ['Because CA is slower', 'Because network partitions are inevitable: you cannot give up P', 'Because CA does not exist', 'Because CA only applies to NoSQL'], a: 1, why: 'CA is only possible in a monolithic system (no network between nodes).' }
  ]
});

/* ---------------- 2.3 Quórum ---------------- */
T6.stations.push({
  id: 'quorum', s: 2, title: 'Quorums: W + R > N', nodes: ['Quórum'], src: 'T6.2.3 – T6.2.4',
  one: 'If W + R > N, the set of replicas that write and the set that read always overlap in at least one replica, and that replica has the new value.',
  oneSub: 'N replicas, W must ack the write, R answer the read. Overlap ⇒ strong consistency. W+R ≤ N ⇒ you may read stale data.',
  body: () => `<div class="sim" data-sim="q">
    <div class="sim-ctrl"><span class="lbl">N</span><input type="range" min="1" max="7" value="3" data-k="N"><b class="vN"></b>
      <span class="lbl">W</span><input type="range" min="1" max="3" value="2" data-k="W"><b class="vW"></b>
      <span class="lbl">R</span><input type="range" min="1" max="3" value="2" data-k="R"><b class="vR"></b>
      <span class="lbl">Cassandra:</span><button class="btn sm" data-p="one">ONE</button><button class="btn sm" data-p="quorum">QUORUM</button><button class="btn sm" data-p="all">ALL</button></div>
    <div class="legend"><span><i style="background:var(--bluel);border:2px solid var(--blue)"></i>acknowledged the write (W)</span><span><i style="background:var(--panel2);box-shadow:inset 0 -4px 0 var(--s2)"></i>queried by the read (R)</span><span><i style="background:var(--okl);border:2px solid var(--ok)"></i>overlap ✓</span></div>
    <div class="repl"></div><div class="verdict"></div><div class="cap small"></div></div>
  <div class="grid2 blk">
    <div class="kc lc" style="--c:var(--ok)"><h5>W + R &gt; N: they always overlap</h5><p>The read reaches at least one replica that received the write, and the newest version is returned.</p>${Anim2.quorum(true)}</div>
    <div class="kc lc" style="--c:var(--bad)"><h5>W + R ≤ N: they may not meet</h5><p>The write and the read land on different replicas: the read returns an old value.</p>${Anim2.quorum(false)}</div></div>
  <div class="blk"><h4>Play: knock out replicas, write and read</h4><div class="sim qplay" data-sim="qp">
    <div class="qclient"><button class="btn sm pri" data-a="w">Write v2</button><div class="fbox qcl">Client</div><button class="btn sm" data-a="r">Read</button><button class="btn sm ghost" data-a="reset">⟲</button></div>
    <div class="repl qrep"></div><div class="cap"></div></div></div>
  <div class="grid2 blk"><div>${T6.tables.quorum}</div><div>${T6.tables.cassCL}</div></div>
  <div class="grid2 blk"><div><h4 class="small muted">cqlsh — level per operation</h4><pre><span class="c">-- CONSISTENCY is a cqlsh command (not CQL)</span>
CONSISTENCY ONE;     INSERT INTO pedidos (...) VALUES (...);
CONSISTENCY <span class="k">QUORUM</span>;  INSERT INTO pedidos (...) VALUES (...);
CONSISTENCY ALL;     INSERT INTO pedidos (...) VALUES (...);
<span class="c">// in a driver: statement.setConsistencyLevel(ConsistencyLevel.QUORUM)</span></pre></div>
    <div class="analog" style="margin:0">Like a jury: if 2 of 3 members approve, there is a quorum and the decision is valid. If only 1 votes, there is no guarantee.</div></div>`,
  mount(root) {
    const sim = $('[data-sim=q]', root); const v = { N: 3, W: 2, R: 2 };
    const draw = () => {
      ['W', 'R'].forEach(k => { const el = $(`[data-k=${k}]`, sim); el.max = v.N; v[k] = clamp(v[k], 1, v.N); el.value = v[k]; });
      $('[data-k=N]', sim).value = v.N; ['N', 'W', 'R'].forEach(k => $('.v' + k, sim).textContent = v[k]);
      const { N, W, R } = v; const rep = $('.repl', sim); rep.style.setProperty('--n', N);
      // worst case: write goes to the first W replicas, read asks the last R replicas
      rep.innerHTML = Array.from({ length: N }, (_, i) => { const w = i < W, r = i >= N - R; return `<div class="rbox ${w && r ? 'both' : w ? 'w' : ''} ${r ? 'r' : ''}"><span class="ic">${dbIco()}</span>Replica ${i + 1}<br><span class="tiny">${w ? 'v2 (new)' : 'v1 (old)'}</span></div>`; }).join('');
      const ok = W + R > N, maj = Math.floor(N / 2) + 1, vd = $('.verdict', sim);
      if (vd.dataset.ok !== String(ok)) { if (vd.dataset.ok) sfx(ok ? 'ok' : 'bad'); vd.dataset.ok = ok; vd.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 250 }); } else sfx('tick');
      vd.className = 'verdict ' + (ok ? 'ok' : 'bad');
      vd.innerHTML = ok ? `✓ W + R = ${W + R} &gt; N = ${N} → overlap in ≥1 replica → <b>strong consistency</b>${W === N ? ' (slow writes)' : R === N ? ' (slow reads)' : ''}.`
        : `✗ W + R = ${W + R} ≤ N = ${N} → in the worst case the read queries replicas that did <b>not</b> receive the write → <b>it may read stale data</b> (eventual consistency).`;
      $('.cap', sim).innerHTML = `Worst case shown: the write reaches the first W replicas and the read asks the last R. Majority (QUORUM) for N=${N}: <b>⌊${N}/2⌋+1 = ${maj}</b>. With W = R = ${maj}: ${2 * maj} &gt; ${N} ✓. Availability: you can tolerate ${N - W} replica(s) down when writing and ${N - R} when reading.`;
    };
    const qp = $('[data-sim=qp]', root); let ver, dead, busy = false;
    const qBoxes = () => $$('.rbox', qp);
    const qDraw = (hit = {}) => { const rep = $('.qrep', qp); rep.style.setProperty('--n', v.N);
      rep.innerHTML = ver.map((x, i) => `<div class="rbox ${dead[i] ? 'dead' : ''} ${x === 2 ? 'v2' : ''} ${hit.w?.includes(i) ? 'hitw' : ''} ${hit.r?.includes(i) ? 'hitr' : ''}" data-i="${i}"><span class="ic">${dbIco(dead[i])}</span>Replica ${i + 1}<span class="ver">v${x}</span></div>`).join(''); };
    const qReset = msg => { ver = Array(v.N).fill(1); dead = Array(v.N).fill(false); qDraw(); $('.cap', qp).innerHTML = msg || `N = ${v.N}, W = ${v.W}, R = ${v.R}. <b>Click a replica</b> to knock it out, then write and read. (Worst case: the write reaches the first W live replicas and the read asks the last R live ones.)`; };
    qp.addEventListener('click', async e => {
      if (busy) return; const box = e.target.closest('.rbox');
      if (box) { const i = +box.dataset.i; dead[i] = !dead[i]; sfx(dead[i] ? 'crash' : 'ok'); qDraw(); return; }
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'reset') return qReset();
      const alive = ver.map((_, i) => i).filter(i => !dead[i]), cl = $('.qcl', qp), cap = $('.cap', qp), need = a === 'w' ? v.W : v.R;
      if (alive.length < need) { sfx('bad'); cl.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 250, iterations: 2 });
        cap.innerHTML = `✗ Only <b>${alive.length}</b> replica(s) alive and ${a === 'w' ? 'W' : 'R'} = ${need} → the ${a === 'w' ? 'write' : 'read'} <b>fails</b>: the ${need} required responses cannot be gathered. Higher ${a === 'w' ? 'W' : 'R'} = more consistency but less availability.`; return; }
      busy = true;
      try {
        if (a === 'w') { const tg = alive.slice(0, v.W);
          await Promise.all(tg.map((i, k) => travel(cl, qBoxes()[i], { color: 'var(--blue)', label: 'v2', delay: k * 110, sound: k ? false : 'send' })));
          tg.forEach(i => ver[i] = 2); qDraw({ w: tg }); sfx('ok');
          cap.innerHTML = `✓ ${v.W} replica(s) acknowledge → write OK. In the worst case the others still hold <b>v1</b> until they sync.`; }
        else { const tg = alive.slice(-v.R); qDraw({ r: tg });
          await Promise.all(tg.map((i, k) => travel(cl, qBoxes()[i], { color: 'var(--s2)', label: '?', delay: k * 110, sound: k ? false : 'send' })));
          await Promise.all(tg.map((i, k) => travel(qBoxes()[i], cl, { color: ver[i] === 2 ? 'var(--ok)' : 'var(--warn)', label: 'v' + ver[i], delay: k * 110, sound: false })));
          const got = Math.max(...tg.map(i => ver[i])), w2 = ver.some(x => x === 2);
          if (got === 2) { sfx('win'); cap.innerHTML = `✓ You read <b>v2</b>: at least one of the ${v.R} replicas queried had the new value (<b>overlap</b>) and the most recent version is returned.`; }
          else { sfx('bad'); cap.innerHTML = !w2 ? 'You read v1: you have not written v2 yet. Press “Write v2” first.'
            : `You read <b>v1 (stale)</b>: none of the ${v.R} replicas queried had the write. ${v.W + v.R > v.N ? 'Here W + R &gt; N, but the replica with v2 that provided the overlap is <b>down</b>.' : `W + R = ${v.W + v.R} ≤ N = ${v.N}: no overlap is guaranteed.`}`; } }
      } finally { busy = false; }
    });
    $$('input[type=range]', sim).forEach(i => i.addEventListener('input', () => { v[i.dataset.k] = +i.value; draw(); qReset(); }));
    sim.addEventListener('click', e => { const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; const m = Math.floor(v.N / 2) + 1; v.W = v.R = p === 'one' ? 1 : p === 'all' ? v.N : m; draw(); qReset(); });
    draw(); qReset();
    Anim.mount(root);
  },
  chuleta: [
    ['Formula', '<b>W + R &gt; N</b> → overlap → strong consistency'],
    ['N, W, R', 'N = total replicas · W = must acknowledge the write · R = answer the read'],
    ['W + R ≤ N', 'The write may sit on nodes the read does not query → <b>stale</b> (N=3, W=1, R=1)'],
    ['Majority (QUORUM)', '<b>⌊N/2⌋ + 1</b> → N=3: 2 · N=5: 3 (do not use the ⌈N/2⌉+1 from the cheat sheet!)'],
    ['W=2, R=2, N=3', '4 &gt; 3 → strong (the “active majority” balance)'],
    ['W=N, R=1 / W=1, R=N', 'Strong with slow writes / strong with slow reads'],
    ['W=1, R=1', 'Maximum availability and speed, eventual consistency'],
    ['Cassandra', 'ONE (cache, metrics, IoT) · QUORUM (orders, messages, payments) · ALL (finance, critical inventory); <b>per operation</b>']
  ],
  warn: 'The cheat sheet writes <code>Q = ⌈N/2⌉ + 1</code>, which gives 3 for N=3 (that would be ALL). The correct majority is <b><code>⌊N/2⌋ + 1</code></b>, i.e. the “N/2+1” on slide T6.1 with integer division.',
  quiz: [
    { q: 'N = 5, W = 2, R = 3. Strong consistency?', o: ['Yes, 5 &gt; 5', 'No: 2 + 3 = 5, which is not &gt; 5', 'Yes, because R is a majority', 'It depends on the network'], a: 1, why: 'W + R must be strictly greater than N; 5 is not greater than 5.' },
    { q: 'Online banking on Cassandra with RF=3: you want strong consistency and to tolerate 1 replica going down. Which levels do you use?', o: ['ONE / ONE', 'QUORUM / QUORUM', 'ALL / ALL', 'ONE / ALL'], a: 1, why: '2 + 2 > 3 → strong, and each operation keeps working with 1 replica down. ALL tolerates no failures at all.' },
    { q: 'For a social network (likes), which level is reasonable?', o: ['ALL', 'QUORUM', 'ONE', 'Linearizable'], a: 2, why: 'Eventual consistency is acceptable, and you gain availability and latency.' }
  ]
});

/* ---------------- 2.4 Niveles de consistencia + linealizabilidad + read concern ---------------- */
T6.stations.push({
  id: 'niveles', s: 2, title: 'Consistency levels, linearisability and Read Concern', nodes: ['Linealizabilidad', 'MongoDB Read Concern'], src: 'T6.2.1 · T6.2.4',
  one: 'It runs from strongest (you always read the latest value, high latency) to weakest (eventual: fast, but with a lag window). In MongoDB you choose it with the readConcern.',
  oneSub: 'Linearizable = behaves like a single node processing everything in real-time order. Strongest and slowest.',
  body: () => `<div class="sim"><svg viewBox="0 0 640 96">
      <defs><linearGradient id="gcons" x1="0" x2="1"><stop offset="0" stop-color="var(--blue)"/><stop offset="1" stop-color="var(--s2)"/></linearGradient></defs>
      <rect x="20" y="30" width="600" height="14" rx="7" fill="url(#gcons)"/>
      <text x="20" y="20" font-size="12" font-weight="700" style="fill:var(--blue)">← more consistency · more latency</text><text x="620" y="20" font-size="12" font-weight="700" text-anchor="end" style="fill:var(--s2)">faster · more lag →</text>
      ${[[40, 'Linearisable', 'Spanner'], [180, 'Strong', 'SQL'], [320, 'Causal', 'Mongo causal'], [450, 'Bounded', 'Cosmos DB'], [590, 'Eventual', 'Cassandra']].map(([x, t, e]) => `<circle cx="${x}" cy="37" r="9" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/><text x="${x}" y="66" text-anchor="middle" font-size="12.5" font-weight="700">${t}</text><text x="${x}" y="82" text-anchor="middle" font-size="11" class="t3">${e}</text>`).join('')}</svg></div>
  <div class="grid2 blk">
    <div class="kc"><h5>Strong</h5><p>A read always returns the last value written. Replicas must sync before responding.</p></div>
    <div class="kc"><h5>Eventual</h5><p>Replicas converge “at some point”. You may read an old value for a few ms.</p></div>
    <div class="kc"><h5>Causal</h5><p>If A caused B, every node sees A before B. E.g. a comment appears before its like. Implemented with causality vectors.</p></div>
    <div class="kc"><h5>Bounded staleness</h5><p>A read may be out of date, but by at most <i>k</i> writes or <i>t</i> seconds (Cosmos DB).</p></div></div>
  <div class="blk"><h4>What does a read return after a write?</h4><div class="sim">${Anim2.timeline()}</div></div>
  <div class="blk"><h4>Strong vs eventual vs causal</h4><div class="sim" data-sim="se"><div class="sim-ctrl">${segHTML('m', [['f', 'Strong'], ['e', 'Eventual'], ['c', 'Causal (comment → like)']], 'f')}</div><div class="seq"></div><div class="cap"></div><div class="bar"></div></div></div>
  <div class="blk"><h4>MongoDB Read Concern</h4><div class="sim" data-sim="rc">
    <div class="sim-ctrl">${segHTML('rc', [['local', 'local'], ['majority', 'majority'], ['linearizable', 'linearizable']], 'local')}</div>
    <div class="grid3 rcv"></div><div class="cap"></div></div>
    <pre>db.pedidos.find({}).readConcern(<span class="s">"local"</span>)         <span class="c">// fast, may see unreplicated data</span>
db.pedidos.find({}).readConcern(<span class="s">"majority"</span>)      <span class="c">// only what the majority has acknowledged</span>
db.pedidos.find({}).readConcern(<span class="s">"linearizable"</span>)  <span class="c">// always the latest value (slow)</span></pre>
    ${T6.tables.readConcern}</div>
  <div class="case"><b>Linearisability</b> = a read returns the result of the last successfully completed write, as if a single node processed everything in order. It differs from <i>sequential consistency</i> in that it respects <b>real time</b>, not just program order.</div>
  <div class="case"><b>Werner Vogels (Amazon CTO, 2009):</b> “if no new updates are made, eventually all replicas will converge”. The key is the <b>convergence window</b>. Examples: tweets in Europe with ~100 ms delay, YouTube comments with ~200 ms, the Amazon shopping cart.</div>`,
  mount(root) {
    const se = $('[data-sim=se]', root); const L = ['Client', 'Primary', 'Replica'];
    const D = {
      f: { m: [{ f: 0, t: 1, l: 'UPDATE price = 35', s: 0 }, { f: 1, t: 2, l: 'sync BEFORE replying', s: 1 }, { f: 2, t: 1, l: 'ACK', s: 2 }, { f: 1, t: 0, l: 'OK', s: 3, c: 'ok' }, { f: 0, t: 2, l: 'SELECT price → €35', s: 4, c: 'ok' }], st: [['', '35', '30'], ['', '35', '30→35'], ['', '35', '35'], ['✓', '35', '35'], ['35 ✓', '35', '35']],
        c: ['The client updates the price.', 'The primary syncs with the replica <b>before</b> replying…', '…waits for the ACK…', '…and only then confirms. High latency.', 'Any read, even on the replica, <b>always returns the latest value</b>.'] },
      e: { m: [{ f: 0, t: 1, l: 'UPDATE price = 35', s: 0 }, { f: 1, t: 0, l: 'OK (no waiting)', s: 1, c: 'ok' }, { f: 0, t: 2, l: 'SELECT price → €30 (stale)', s: 2, c: 'bad' }, { f: 1, t: 2, l: '…ms later: syncs', s: 3, d: 1 }, { f: 0, t: 2, l: 'SELECT price → €35 (converged)', s: 4, c: 'ok' }], st: [['', '35', '30'], ['✓', '35', '30'], ['30 (old)', '35', '30'], ['', '35', '35'], ['35 ✓', '35', '35']],
        c: ['The client updates the price.', 'The primary replies OK <b>without waiting</b> for the replica. It is fast.', 'A read on the replica returns <b>€30, an old value</b>: this is the lag window.', 'A few milliseconds later, the replica syncs.', 'Now it does return €35: <b>it has converged</b>. That is eventual consistency.'] },
      c: { m: [{ f: 0, t: 1, l: 'A: post comment', s: 0 }, { f: 0, t: 1, l: 'B: like (A → B)', s: 1 }, { f: 1, t: 2, l: 'sync A and B in causal order', s: 2 }, { f: 0, t: 2, l: 'read timeline → comment, then like', s: 3, c: 'ok' }], st: [['', 'A', '—'], ['', 'A, B', '—'], ['', 'A, B', 'A → B'], ['✓', 'A, B', 'A, B']],
        c: ['A user posts a comment (A).', 'Then they like that comment (B). B depends causally on A.', 'Causal consistency guarantees that every node receives A before B.', 'No node shows the like without the comment. With pure eventual consistency this could happen, because messages travel along different paths.'] }
    };
    let m = 'f', stp; const draw = i => { $('.seq', se).innerHTML = seqSVG(L, D[m].m, i, D[m].st); $('.cap', se).innerHTML = `<b>Step ${i + 1}.</b> ${D[m].c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', se), D[m].c.length, draw); };
    onSeg(se, 'm', x => { m = x; init(); }); init();

    const rc = $('[data-sim=rc]', root);
    const R = {
      local: [1, 'Minimal', 1, 'Double sale possible', 'The Madrid replica answers instantly, but if Tokyo has not synced yet, another customer in Tokyo can buy the same product. Use it for feeds, metrics and dashboards.'],
      majority: [2, 'Medium', 2, 'Safe', 'Only data that a majority of replicas already hold is read, so you never see anything that could be undone by a rollback. Use it for payments and orders.'],
      linearizable: [3, 'High', 3, 'Maximum', 'A read always returns the last value written, as if there were a single node. Use it for transfers and strict concurrency.']
    };
    /* two meters that slide when the level changes (latency: more is worse; safety: more is better) */
    const C3 = ['var(--ok)', 'var(--warn)', 'var(--bad)'];
    $('.rcv', rc).innerHTML = `<div class="stat"><span class="tiny">Latency</span><div class="meter"><i data-m="lat"></i></div><b data-v="lat"></b></div><div class="stat"><span class="tiny">Safety</span><div class="meter"><i data-m="saf"></i></div><b data-v="saf"></b></div><div class="stat"><span class="tiny">readConcern</span><b class="mono" data-v="k"></b></div>`;
    const dr = k => { const [lat, latL, saf, safL, txt] = R[k];
      Object.assign($('[data-m=lat]', rc).style, { width: lat * 33.3 + '%', background: C3[lat - 1] }); $('[data-v=lat]', rc).textContent = latL;
      Object.assign($('[data-m=saf]', rc).style, { width: saf * 33.3 + '%', background: C3[3 - saf] }); $('[data-v=saf]', rc).textContent = safL;
      $('[data-v=k]', rc).textContent = `"${k}"`; $('.cap', rc).innerHTML = txt; };
    onSeg(rc, 'rc', dr); dr('local');
    Anim.mount(root);
  },
  chuleta: [
    ['Strong', 'Always the latest value · high latency · traditional SQL, Spanner'],
    ['Eventual', 'Replicas converge eventually · low latency · Cassandra, DynamoDB'],
    ['Causal', 'Respects causal order (comment before like) · MongoDB causal consistency · causality vectors'],
    ['Bounded staleness', 'Maximum lag of k writes or t seconds · Cosmos DB'],
    ['Linearisability', 'The strongest: like a single node; respects <b>real time</b> (≠ sequential consistency)'],
    ['readConcern local', 'Reads from the node; may see unreplicated data → feeds, metrics'],
    ['readConcern majority', 'Only data acknowledged by the majority → payments, orders'],
    ['readConcern linearizable', 'Latest value → transfers (slow)'],
    ['readConcern snapshot', 'Consistent view → multi-document transactions'],
    ['Vogels (2009)', 'With no new updates, all replicas converge; what matters is the convergence window']
  ],
  quiz: [
    { q: 'Flight bookings: which level do you use to <b>show availability</b> and which to <b>confirm the booking</b>?', o: ['Strong for both', 'Eventual to show (tolerates some lag) and strong/majority to confirm', 'Eventual for both', 'Strong to show and eventual to confirm'], a: 1, why: 'The same app can need different levels per operation: the listing tolerates stale data, the confirmation does not.' },
    { q: 'In MongoDB, which readConcern guarantees you do not read a value that could later be undone in a failover?', o: ['local', 'majority', 'available', 'snapshot'], a: 1, why: 'Whatever the majority has acknowledged survives the election of a new primary.' },
    { q: 'You see the like on a comment before the comment itself. Which guarantee is <b>not</b> being met?', o: ['Durability', 'Causal consistency', 'Availability', 'Atomicity'], a: 1, why: 'The like depends causally on the comment and should be seen after it.' }
  ]
});

/* ---------------- 2.5 Vector clocks ---------------- */
T6.stations.push({
  id: 'vclocks', s: 2, title: 'Vector clocks: detecting conflicts', nodes: ['Vector Clocks'], src: 'T6.2.4',
  one: 'A timestamp tells you when something happened; a vector clock tells you in what order. If neither vector dominates the other, the operations were concurrent and there is a conflict to resolve.',
  oneSub: 'Each node keeps one counter per node. V1 ≤ V2 component-wise ⇒ V1 happened-before V2. Neither ≤ the other ⇒ concurrent ⇒ conflict.',
  body: () => `<div class="sim" data-sim="vc">
    <div class="sim-ctrl"><span class="lbl">Local event:</span><button class="btn sm" data-a="l" data-n="0">A</button><button class="btn sm" data-a="l" data-n="1">B</button><button class="btn sm" data-a="l" data-n="2">C</button>
      <span class="lbl">Send:</span><button class="btn sm" data-a="s" data-f="0" data-t="1">A → B</button><button class="btn sm" data-a="s" data-f="1" data-t="2">B → C</button><button class="btn sm" data-a="s" data-f="2" data-t="0">C → A</button><button class="btn sm" data-a="s" data-f="0" data-t="2">A → C</button>
      <span class="lbl">Dynamo cart:</span><button class="btn sm" data-a="cart" data-r="1">1 · Concurrent edits</button><button class="btn sm" data-a="cart" data-r="2">2 · B sees A's edit first</button><button class="btn sm" data-a="reset">⟲</button></div>
    <div class="vc-lanes"></div>
    <div class="cap">Create events, then <b>click two events</b> to compare them.</div></div>
  <div class="grid3 blk">
    <div class="kc"><h5>Local event</h5><p>The node increments <b>its own</b> counter.</p>${Anim2.vcLocal()}</div>
    <div class="kc"><h5>Receiving a message</h5><p>It keeps the <b>component-wise maximum</b> and then increments its own counter.</p>${Anim2.vcRecv()}</div>
    <div class="kc"><h5>Comparing</h5><p>V1 ≤ V2 in every component → V1 <b>caused</b> V2. Otherwise they are <b>concurrent</b> → conflict (LWW or a merge by the app).</p>${Anim2.vcCompare()}</div></div>
  <div class="case"><b>Amazon shopping cart (Dynamo):</b> both nodes start with the same empty cart. During a partition, one user adds “shoes” on node A (<code>A: 1, B: 0</code>) and another adds “socks” on node B (<code>A: 0, B: 1</code>). When it heals, <b>each copy is missing one edit</b> → conflict detected → the app <b>merges</b> the carts (shoes + socks). Without vector clocks, one of the two writes would be silently lost.</div>
  <pre><span class="c"># Concurrent write in Dynamo (slide)</span>
Node A: price = 10 → VC {A:1}       Node B: price = 15 → VC {B:1}
<span class="c">--- partition ---</span>
Node A: price = 20 → VC {A:2}       Node B: price = 25 → VC {B:2}
<span class="k">{A:2} vs {B:2} → CONFLICT</span> → Dynamo uses LWW / the application decides</pre>`,
  mount(root) {
    const sim = $('[data-sim=vc]', root); const NM = ['A', 'B', 'C']; let ev, clk, sel, fresh = [];
    const reset = () => { ev = [[], [], []]; clk = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; sel = []; draw('Create events, then <b>click two events</b> to compare them.'); };
    const vs = v => '{' + v.map((x, i) => x ? `${NM[i]}:${x}` : null).filter(Boolean).join(', ') + '}';
    const push = (n, label) => { fresh.push(n + ':' + ev[n].length); ev[n].push({ v: clk[n].slice(), label, id: n + ':' + ev[n].length }); };
    const local = (n, label) => { clk[n][n]++; push(n, label || 'local'); };
    const send = (f, t) => { clk[f][f]++; push(f, 'sends→' + NM[t]); const msg = clk[f].slice(); clk[t] = clk[t].map((x, i) => Math.max(x, msg[i])); clk[t][t]++; push(t, 'receives←' + NM[f]); };
    const leq = (a, b) => a.every((x, i) => x <= b[i]);
    const draw = msg => {
      $('.vc-lanes', sim).innerHTML = NM.map((n, i) => `<div class="vc-lane"><b>Node ${n}</b>${ev[i].map(e => `<button class="vc-ev ${sel.includes(e.id) ? 'sel' : ''} ${fresh.includes(e.id) ? 'new' : ''}" data-id="${e.id}" title="${e.label}">${vs(e.v)}<br><span class="tiny">${e.label}</span></button>`).join('<span class="tiny">→</span>') || '<span class="tiny">no events</span>'}</div>`).join('');
      if (msg) $('.cap', sim).innerHTML = msg; fresh = [];
    };
    /* cart scenarios: [step, cart, [A, B] version counters] per copy */
    const CA = [['Start', '(empty)', [0, 0]], ['Adds shoes', 'Shoes', [1, 0]]];
    const CART = { 1: [CA, [['Start', '(empty)', [0, 0]], ['Adds socks', 'Socks', [0, 1]]]],
      2: [CA, [['Start', '(empty)', [0, 0]], ["Receives A's edit", 'Shoes', [1, 0]], ['Adds socks', 'Shoes + socks', [1, 1]]]] };
    const cart = r => {
      const card = (n, rows, win) => `<div class="cart-card ${win ? 'win' : ''}"><b>Node ${n}'s copy</b>${rows.map(([w, it, v], i) => `<div class="cart-row ${i === rows.length - 1 ? 'last' : ''}"><span class="tiny">${w}</span><span><span class="cart-k">Cart</span>${it}</span><span><span class="cart-k">Version counters</span><code>A: ${v[0]}, B: ${v[1]}</code></span></div>`).join('')}</div>`;
      $('.vc-lanes', sim).innerHTML = `<div class="cart-pair">${card('A', CART[r][0])}${card('B', CART[r][1], r === 2)}</div>`;
      $('.cap', sim).innerHTML = r === 1
        ? `<div class="verdict bad">Each copy is missing one edit.</div><p class="tiny"><code>A: 1, B: 0</code> vs <code>A: 0, B: 1</code>: neither vector is ≤ the other → concurrent → conflict. What happens depending on how you resolve it:</p>
          <table class="cart-out"><tr><th>Keep A's copy</th><th>Keep B's copy</th><th>Merge additions</th></tr><tr><td class="bad">Shoes. Socks lost.</td><td class="bad">Socks. Shoes lost.</td><td class="ok">Shoes and socks.</td></tr></table>
          <p class="tiny">Keeping a single copy is what LWW does. Dynamo lets the app merge. Now try scenario 2.</p>`
        : `<div class="verdict ok">B's copy already includes both edits, so it can safely replace A's.</div><p class="tiny"><code>A: 1, B: 0</code> ≤ <code>A: 1, B: 1</code> in every counter → A's edit happened before B's → no conflict, nothing lost.</p>`;
      sfx(r === 1 ? 'bad' : 'ok');
    };
    sim.addEventListener('click', e => {
      const evb = e.target.closest('.vc-ev');
      if (evb) { const id = evb.dataset.id; sel = sel.includes(id) ? sel.filter(x => x !== id) : [...sel.slice(-1), id];
        if (sel.length === 2) { const [a, b] = sel.map(id => { const [n, k] = id.split(':').map(Number); return ev[n][k].v; });
          const r = leq(a, b) && !leq(b, a) ? `<b>${vs(a)} → ${vs(b)}</b>: the first is ≤ the second in every component, so it <b>caused it</b> (happened-before). No conflict.`
            : leq(b, a) && !leq(a, b) ? `<b>${vs(b)} → ${vs(a)}</b>: the second caused the first. No conflict.`
            : leq(a, b) ? 'They are the same vector.' : `<b>${vs(a)} ∥ ${vs(b)}</b>: neither dominates the other → <b>CONCURRENT → conflict</b>. The application must resolve it (LWW or merge).`;
          sfx(r.includes('CONCURRENT') ? 'bad' : 'ok'); return draw(r); }
        return draw('Pick a second event to compare.'); }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; sel = [];
      if (a === 'reset') return reset();
      if (a === 'l') { sfx('pop'); local(+b.dataset.n); return draw('Local event: the node increments <b>its own</b> counter.'); }
      if (a === 's') { const f = +b.dataset.f, t = +b.dataset.t; send(f, t); const rid = t + ':' + (ev[t].length - 1);
        draw('Message: the sender increments its counter; the receiver takes the <b>component-wise maximum</b> and then increments its own.');
        const re = $(`[data-id="${rid}"]`, sim); re.classList.add('late');
        travel($(`[data-id="${f}:${ev[f].length - 1}"]`, sim), re, { label: 'VC', ms: 600, delay: 150 }).then(() => sfx('pop')); return; }
      if (a === 'cart') { ev = [[], [], []]; clk = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; return cart(+b.dataset.r); }
    });
    reset();
    Anim.mount(root);
  },
  chuleta: [
    ['Vector clock', 'Each node keeps <b>one counter for every known node</b>'],
    ['Timestamp vs VC', 'The timestamp says “when”; the VC says “in what order” (like a card of signatures)'],
    ['Rules', 'Local event: +1 to your own · Receive: component-wise maximum, then +1'],
    ['V1 → V2', 'V1 ≤ V2 in every component ⇒ V1 caused V2'],
    ['Concurrent', 'Incomparable (e.g. <code>{A:2}</code> vs <code>{B:2}</code>) ⇒ <b>conflict</b> resolved by the app (LWW or merge)'],
    ['Dynamo', 'Cart: merges shoes + socks; without VCs one write would be silently lost']
  ],
  quiz: [
    { q: '<code>{A:2, B:1}</code> vs <code>{A:1, B:2}</code>?', o: ['The first caused the second', 'The second caused the first', 'They are concurrent → conflict', 'They are equal'], a: 2, why: 'A: 2 > 1, but B: 1 < 2 → neither dominates.' },
    { q: '<code>{A:1, B:1}</code> vs <code>{A:2, B:1}</code>?', o: ['Concurrent', 'The first caused the second (happened-before)', 'The second caused the first', 'Impossible to tell'], a: 1, why: 'Every component is ≤ and at least one is smaller.' },
    { q: 'What does the application (Dynamo-style) do when it detects incomparable vectors in a cart?', o: ['Discards both', 'Merges both versions (or applies LWW)', 'Locks the row', 'Restarts the node'], a: 1, why: 'The conflict is resolved in the application layer.' }
  ]
});

/* Concurrency sim: same look as seqSVG, plus lock bars on a lane (d.locks), a big value under one lane (d.big)
   and a mini web page per lane (d.pages). Messages must be ordered by step. */
function racePage(cx, y, p, B, changed) {
  const w = 128, h = 98, x = cx - w / 2, col = { edit: 'var(--blue)', ok: 'var(--ok)', stale: 'var(--bad)' }[p.f] || 'var(--line2)';
  const btn = (bx, bw, label, fill, ink, extra = '') => `<rect x="${bx}" y="${y + 55}" width="${bw}" height="18" rx="5" fill="${fill}" ${extra}/><text x="${bx + bw / 2}" y="${y + 67.5}" text-anchor="middle" font-size="10" font-weight="700" style="fill:${ink}">${label}</text>`;
  let s = `<g ${changed ? 'opacity=".15"' : ''}>${changed ? '<animate attributeName="opacity" from=".15" to="1" begin=".35s" dur=".5s" fill="freeze"/>' : ''}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="var(--panel)" stroke="${col}" stroke-width="${p.f ? 2.5 : 1.5}"/>
    <path d="M${x + 1},${y + 15}h${w - 2}" stroke="var(--line)"/>${[0, 1, 2].map(i => `<circle cx="${x + 9 + i * 8}" cy="${y + 8}" r="2.4" fill="var(--line2)"/>`).join('')}
    <text x="${x + w - 8}" y="${y + 11.5}" text-anchor="end" font-size="10" font-weight="800" style="fill:${p.f ? col : 'var(--ink2)'}">v${p.v}</text>
    <rect x="${x + 10}" y="${y + 23}" width="74" height="7" rx="3" fill="var(--line2)"/><rect x="${x + 10}" y="${y + 35}" width="100" height="4" rx="2" fill="var(--line)"/><rect x="${x + 10}" y="${y + 43}" width="86" height="4" rx="2" fill="var(--line)"/>`;
  s += btn(x + 10, 50, B[0], 'var(--acc)', 'var(--bg)');
  s += p.c === 'g' ? btn(x + 66, 54, B[1], 'var(--ok)', 'var(--bg)') : p.c ? btn(x + 66, 54, B[1], 'var(--panel2)', 'var(--ink)', 'stroke="var(--line2)"')
    : `<rect x="${x + 66}" y="${y + 55}" width="54" height="18" rx="5" fill="none" stroke="var(--line2)" stroke-dasharray="3 3"/>`;
  if (p.n) s += `<text x="${cx}" y="${y + 89}" text-anchor="middle" font-size="10.5" font-weight="700" style="fill:${p.f ? col : 'var(--ink2)'}">${p.n}</text>`;
  if (changed && p.f === 'stale') s += svgPulse(cx, y + h / 2, 'var(--bad)', 50, .4);
  return s + '</g>';
}
function raceSVG(lanes, d, step) {
  const W = 660, x0 = 100, gap = (W - 2 * x0) / (lanes.length - 1), X = i => x0 + i * gap;
  const pg = d.pages && d.pages[Math.min(step, d.pages.length - 1)], prev = d.pages && step > 0 ? d.pages[step - 1] : null;
  const top = pg ? 188 : 96, Y = k => top + k * 36, H = top + Math.max(5, d.m.length) * 36;
  const vis = d.m.filter(m => m.s <= step), last = vis.length - 1;
  const st = d.st ? d.st[Math.min(step, d.st.length - 1)] : null;
  const C = c => c === 'bad' ? ['var(--bad)', 'var(--badl)'] : c === 'warn' ? ['var(--warn)', 'var(--warnl)'] : c === 'ok' ? ['var(--ok)', 'var(--okl)'] : null;
  const locks = (d.locks || []).filter(b => d.m[b.a].s <= step).map(b => ({ ...b, open: d.m[b.b].s > step }));
  let s = `<svg viewBox="0 0 ${W} ${H}">`;
  lanes.forEach((l, i) => {
    const lk = locks.find(b => b.lane === i && b.open), lc = lk && C(lk.c || 'bad');
    s += `<line x1="${X(i)}" y1="32" x2="${X(i)}" y2="${H - 6}" stroke="var(--line2)" stroke-dasharray="4 4"/>
      <rect x="${X(i) - 74}" y="6" width="148" height="26" rx="8" ${lc ? `fill="${lc[1]}" stroke="${lc[0]}" stroke-width="2.5"` : 'class="nd"'}/><text x="${X(i)}" y="24" text-anchor="middle" font-size="13" font-weight="700">${l}</text>`;
    if (st && st[i]) s += i === d.big ? `<text x="${X(i)}" y="56" text-anchor="middle" font-size="18" font-weight="800">${st[i]}</text>`
      : `<text x="${X(i)}" y="52" text-anchor="middle" font-size="12" class="t2">${st[i]}</text>`;
    if (pg && pg[i]) s += racePage(X(i), 70, pg[i], d.btn, !!prev && JSON.stringify(prev[i]) !== JSON.stringify(pg[i]));
  });
  locks.forEach(b => {
    const col = C(b.c || 'bad')[0], y1 = Y(b.a) - 10, y2 = b.open ? Y(last) + 20 : Y(b.b) + 4, x = X(b.lane), now = d.m[b.a].s === step;
    s += `<g ${now ? 'opacity="0"' : ''}>${now ? '<animate attributeName="opacity" from="0" to="1" begin=".45s" dur=".4s" fill="freeze"/>' : ''}
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${col}" stroke-width="9" stroke-linecap="round" opacity=".85"/>
      ${y2 - y1 > b.l.length * 6 + 6 ? `<text transform="translate(${x + 17},${(y1 + y2) / 2}) rotate(-90)" text-anchor="middle" font-size="11" font-weight="800" style="fill:${col}">${b.l}</text>` : ''}</g>`;
  });
  let j = 0; const DUR = .55;
  vis.forEach((m, k) => {
    const y = Y(k), cur = m.s === step, cc = C(m.c), col = cc ? cc[0] : cur ? 'var(--acc)' : 'var(--ink3)';
    const dl = cur ? (j++) * .22 : 0, op = cur ? 'opacity="0"' : '';
    const fa = t0 => cur ? `<animate attributeName="opacity" from="0" to="1" begin="${t0}s" dur=".25s" fill="freeze"/>` : '';
    if (m.t == null) {
      const w = Math.max(150, m.l.length * 6.6 + 26), bx = Math.min(Math.max(X(m.f) - w / 2, 4), W - 4 - w);
      s += `<g ${op}>${fa(dl)}<rect x="${bx}" y="${y - 14}" width="${w}" height="24" rx="7" fill="${cc ? cc[1] : 'var(--panel2)'}" stroke="${col}"/><text x="${bx + w / 2}" y="${y + 3}" text-anchor="middle" font-size="12" ${cur ? 'font-weight="700"' : ''}>${m.l}</text></g>`;
      if (cur && m.c === 'bad') s += svgPulse(X(m.f), y, 'var(--bad)', 14, dl);
    } else {
      const a = X(m.f), b = X(m.t), dir = b > a ? 1 : -1, len = Math.abs(b - a);
      s += `<line x1="${a}" y1="${y}" x2="${b - dir * 8}" y2="${y}" stroke="${col}" stroke-width="${cur ? 2.5 : 1.6}" ${cur ? `stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" from="${len}" to="0" begin="${dl}s" dur="${DUR}s" fill="freeze"/></line>` : '/>'}`;
      s += `<path d="M${b},${y} L${b - dir * 10},${y - 5} L${b - dir * 10},${y + 5}z" fill="${col}" ${op}>${fa(dl + DUR * .8)}</path>`;
      s += `<text x="${(a + b) / 2}" y="${y - 6}" text-anchor="middle" font-size="12" ${cur ? 'font-weight="700"' : 'class="t2"'} ${op}>${fa(dl + DUR * .4)}${m.l}</text>`;
      if (cur) s += svgPacket(a, y, b - dir * 6, y, col, dl, DUR, 6);
    }
  });
  const now = d.m.filter(m => m.s === step);
  if (now.length) sfx(now.some(m => m.c === 'bad') ? 'bad' : now.some(m => m.c === 'warn') ? 'lock' : now.some(m => m.c === 'ok') ? 'ok' : 'send');
  return s + '</svg>';
}

/* ---------------- 2.6 Concurrencia + Idempotencia ---------------- */
T6.stations.push({
  id: 'concurrencia', s: 2, title: 'Concurrency control and idempotency', nodes: ['Concurrencia', 'Idempotencia'], src: 'T6.2.5 · cheat sheet §5',
  one: 'Two users write the same data at the same time. You can lock first (pessimistic: two Bizums to the same shop), detect the conflict on write (optimistic: two editors of the same page), do it in a single atomic statement (mixed) or reserve with an expiry (soft hold).',
  oneSub: 'Pessimistic = lock first. Optimistic = check version on write, retry on 409. Mixed = one atomic conditional UPDATE. Soft hold = Redis SETNX + TTL.',
  body: () => `<div class="sim" data-sim="race"><div class="sim-ctrl">${segHTML('str', [['pes', 'Pessimistic'], ['opt', 'Optimistic'], ['mix', 'Mixed'], ['soft', 'Soft hold']], 'pes')}</div>
    <div class="seq"></div><div class="bar"></div><div class="grid2" style="align-items:start"><pre class="code"></pre><div class="cap"></div></div></div>
  <div class="blk">${T6.tables.concurrency}</div>
  <div class="grid2 blk">
    <div class="terms">
      <div class="kc lc" style="--c:var(--s2)"><h5>Contention</h5><p>How many processes compete for the same data (high for an account balance, low for a catalogue).</p></div>
      <div class="kc lc" style="--c:var(--ok)"><h5>Throughput</h5><p>Operations completed per unit of time (ops/s).</p></div>
      <div class="kc lc" style="--c:var(--blue)"><h5>Overhead</h5><p>The “tax” of coordinating (locks, version checks, TTLs).</p></div></div>
    <div class="kc lc" style="--c:var(--bad)"><h5>Deadlock</h5><p>A locks row 1 and waits for row 2; B locks row 2 and waits for row 1 → they wait forever. A real risk with pessimistic locking.</p>${Anim2.deadlock()}</div></div>
  <div class="blk">${dragSortHTML([['Bizum (transferring a balance)', 'Pessimistic'], ['Ticketmaster (500,000 people, 50,000 tickets)', 'Optimistic'], ['Wallapop (1 item, few buyers)', 'Mixed'], ['Booking/Airbnb (room held 15 min while you pay)', 'Soft hold']], ['Pessimistic', 'Optimistic', 'Mixed', 'Soft hold'], 'Which strategy does each company use? Drag')}</div>
  <div class="blk"><h4>Idempotency</h4>
  <div class="grid2" style="margin-bottom:12px">
    <div class="kc"><h5>Repeating the same request</h5><p><code>SET</code> always leaves the same state; <code>INCR</code> adds on every retry.</p>${Anim2.idemSetIncr()}</div>
    <div class="kc"><h5>The requestId pattern</h5><p>The server stores the IDs it has already processed and discards a retry with the same ID.</p>${Anim2.idemReqId()}</div></div>
  <div class="sim" data-sim="idem">
    <div class="sim-ctrl">${segHTML('id', [['no', 'No requestId (INCR)'], ['si', 'With requestId']], 'no')}<button class="btn sm pri" data-a="send">Send “add 1 ticket”</button><button class="btn sm" data-a="retry">Timeout → resend</button><button class="btn sm" data-a="reset">⟲</button></div>
    <div class="grid3"><div class="stat"><span class="tiny">tickets in the cart</span><span class="big-num cnt">0</span></div><div class="stat"><span class="tiny">requests received</span><span class="big-num req">0</span></div><div class="stat"><span class="tiny">requestIds processed</span><span class="mono ids small">—</span></div></div>
    <div class="cap"></div></div></div>
  <div class="case"><b>Black Friday at Amazon:</b> stock with <code>UPDATE productos SET stock = stock - 1 WHERE id = ? AND stock &gt;= 1</code> (if it affects 0 rows → 409), cart in Redis (eventual) and payments with ACID in MySQL.</div>`,
  mount(root) {
    const sim = $('[data-sim=race]', root); const L = ['Ana', 'DB / Redis', 'Luis'];
    const D = {
      pes: { L: ['Ana', 'DB: shop account', 'Luis'], big: 1,
        code: `-- Ana pays 30 € (Luis: same with 20 €)\nBEGIN;\nSELECT saldo FROM cuentas\n  WHERE id = 'tienda'\n  FOR UPDATE;        -- 🔒 locks the row\nUPDATE cuentas SET saldo = saldo + 30\n  WHERE id = 'tienda';\nCOMMIT;              -- 🔓 releases the lock`,
        m: [{ f: 0, t: 1, l: 'SELECT saldo … FOR UPDATE', s: 0 }, { f: 1, t: 0, l: '200 € · row locked 🔒', s: 0, c: 'bad' },
          { f: 2, t: 1, l: 'SELECT saldo … FOR UPDATE', s: 1 }, { f: 2, l: '⏳ waits: row locked', s: 1, c: 'warn' },
          { f: 0, t: 1, l: 'UPDATE saldo = 200 + 30', s: 2 }, { f: 0, t: 1, l: 'COMMIT → releases 🔓', s: 3, c: 'ok' },
          { f: 1, t: 2, l: 'lock granted → 230 € 🔒', s: 4, c: 'bad' }, { f: 2, t: 1, l: 'UPDATE saldo = 230 + 20', s: 5 }, { f: 2, t: 1, l: 'COMMIT → releases 🔓', s: 6, c: 'ok' }],
        locks: [{ lane: 1, a: 1, b: 5, l: 'Ana\'s lock' }, { lane: 2, a: 3, b: 6, c: 'warn', l: 'Luis waits' }, { lane: 1, a: 6, b: 8, l: 'Luis\'s lock' }],
        st: [['pays 30 €', '200 €', ''], ['pays 30 €', '200 €', 'pays 20 €'], ['pays 30 €', '230 € (no COMMIT)', 'waiting'], ['✓ paid', '230 €', 'waiting'], ['✓', '230 €', 'reads 230 €'], ['✓', '250 € (no COMMIT)', 'pays 20 €'], ['✓', '250 € ✓', '✓ paid']],
        c: ['Ana pays the shop 30 € by Bizum. She reads the balance with <code>FOR UPDATE</code>: <b>the row is locked</b> (red bar) until her COMMIT (<b>exclusive lock</b>). It locks <i>before</i> working because it assumes there will be a conflict: hence “pessimistic”.',
          'Luis pays 20 € to the <b>same</b> shop at the same time. His <code>SELECT … FOR UPDATE</code> hits the lock: <b>it does not fail, it waits</b> (amber bar). This is <b>contention</b>: many customers writing to the same row.',
          'Ana updates: 200 + 30 = 230 €. Until the COMMIT, nobody else sees that 230 € (<b>isolation</b>, the I in ACID). Luis is still waiting and his payment takes longer (added <b>latency</b>).',
          'Ana\'s COMMIT: the change is confirmed permanently (<b>durability</b>, the D in ACID) and <b>the lock is released</b> (end of the red bar).',
          'Now Luis gets the lock and reads the <b>current</b> balance: 230 €, not the earlier 200 €: he always works on the latest committed value (<b>strong consistency</b>).',
          'Luis writes 230 + 20 = 250 €. The whole read → compute → write cycle (<b>read-modify-write</b>) is protected by the lock: nobody can get in between.',
          'Luis\'s COMMIT: correct final balance, <b>250 €</b>. Without the lock, both would have read 200 € and whoever wrote last would leave 220 €: Ana\'s payment would be lost (<i>lost update</i>). The price: Luis waited the whole time (<b>low throughput</b> and more coordination <b>overhead</b>) and, if several rows are locked, there is a risk of <b>deadlock</b>.'] },
      opt: { L: ['Ana (editor)', 'CMS: /home page', 'Luis (editor)'], btn: ['Buy', 'Contact'],
        code: `-- 1. Read without locking (v = 7)\nSELECT contenido, version FROM paginas\n  WHERE id = 'inicio';\n-- 2. Each editor works on their copy\n-- 3. Save if the version is unchanged\nUPDATE paginas\n  SET contenido = @nuevo,\n      version = version + 1\n  WHERE id = 'inicio' AND version = 7;\n-- 1 row  → saved (v8)\n-- 0 rows → 409 → reload and decide`,
        m: [{ f: 0, t: 1, l: 'GET page → v7', s: 0 }, { f: 2, t: 1, l: 'GET page → v7', s: 0 },
          { f: 0, l: 'removes the “Contact” button', s: 1 }, { f: 2, l: 'paints “Contact” green', s: 1 },
          { f: 0, t: 1, l: 'UPDATE … WHERE version = 7', s: 2 }, { f: 1, t: 0, l: '1 row ✓ → v8', s: 2, c: 'ok' },
          { f: 2, t: 1, l: 'UPDATE … WHERE version = 7', s: 3 }, { f: 1, t: 2, l: '0 rows → 409 Conflict', s: 3, c: 'bad' },
          { f: 2, t: 1, l: 'GET page → v8', s: 4 }, { f: 2, l: 'button no longer exists → decide', s: 4 }],
        pages: [[{ v: 7, c: 'n' }, { v: 7, c: 'n' }, { v: 7, c: 'n' }],
          [{ v: 7, f: 'edit', n: 'unsaved' }, { v: 7, c: 'n' }, { v: 7, c: 'g', f: 'edit', n: 'unsaved' }],
          [{ v: 8, f: 'ok', n: '✓ saved' }, { v: 8, f: 'ok', n: 'new version' }, { v: 7, c: 'g', f: 'edit', n: 'unsaved' }],
          [{ v: 8, f: 'ok', n: '✓ saved' }, { v: 8, f: 'ok', n: 'new version' }, { v: 7, c: 'g', f: 'stale', n: '✗ stale copy' }],
          [{ v: 8 }, { v: 8 }, { v: 8, n: 'reloaded' }]],
        c: ['Ana and Luis open the same page to edit it. Both read <b>version 7</b>. Nobody locks anything (<b>no lock overhead</b>): they can work at the same time (<b>high throughput</b>).',
          'Each one edits <b>their own copy</b>. Ana removes the “Contact” button; Luis paints it green. The CMS knows nothing yet: it assumes there will be no conflict, hence “optimistic”.',
          'Ana saves first, with the condition <code>version = 7</code>. Checking the version and writing happen in a single statement (<b>atomic</b>): nobody can sneak in between the check and the write. It holds → 1 row → the page becomes <b>v8</b>, without “Contact”.',
          'Luis saves with <code>version = 7</code>, but it is already 8 → <b>0 rows → 409</b> (the conflict is <b>detected</b> on write, not prevented beforehand). His copy is <b>stale</b>: he is editing a button that no longer exists. Without a version, his save would have overwritten the whole page and <b>brought back</b> the button Ana removed (<i>lost update</i>).',
          'Luis reloads v8 and decides based on the real state (here, there is no button left to paint). Cost: only the loser redoes work (<b>retry</b>; if automatic, with <b>exponential backoff</b>), and with no conflict nobody waits (<b>low latency</b>). That is why it suits <b>low contention</b>: rare conflicts.'] },
      mix: { code: `UPDATE productos\n  SET reservado = true, reservado_por = 42\n  WHERE id = 100 AND reservado = false;\n-- affected_rows = 1 → reservation OK\n-- affected_rows = 0 → someone else already reserved it`,
        m: [{ f: 0, t: 1, l: 'UPDATE … WHERE reservado=false', s: 0 }, { f: 1, t: 0, l: '1 row ✓', s: 1, c: 'ok' }, { f: 2, t: 1, l: 'UPDATE … WHERE reservado=false', s: 2 }, { f: 1, t: 2, l: '0 rows → “already sold”', s: 2, c: 'bad' }],
        st: [['', 'reservado=false', ''], ['✓', 'reservado=true', ''], ['✓', 'reservado=true', '✗']],
        c: ['Ana fires <b>a single statement</b>: no BEGIN/COMMIT and no prior SELECT. Checking <code>reservado = false</code> and setting it is indivisible (<b>atomic</b>) and costs a single round trip to the DB (<b>low latency</b>).', 'The condition <code>reservado = false</code> holds → 1 row → reserved. The DB only locks the row for that one statement: microseconds, not a whole transaction (minimal <b>overhead</b>).', 'Luis\'s identical statement no longer meets the condition → 0 rows, instantly. Simple and very fast (<b>high throughput</b>, no <b>deadlock</b> risk: there is no long transaction). Wallapop.'] },
      soft: { code: `SETNX reserva:habitacion:42 usuario:12345\nEXPIRE reserva:habitacion:42 900   # 15 min\n# better (atomic): SET key val NX EX 900\n# payment OK → DEL reserva:habitacion:42\n# no payment → expires on its own`,
        m: [{ f: 0, t: 1, l: 'SETNX reserva:hab:42 + EXPIRE 900', s: 0 }, { f: 1, t: 0, l: '1 → hold 15 min ✓', s: 0, c: 'ok' }, { f: 2, t: 1, l: 'SETNX reserva:hab:42', s: 1 }, { f: 1, t: 2, l: '0 → taken', s: 1, c: 'bad' }, { f: 1, l: 'TTL expires (no payment)', s: 2 }, { f: 2, t: 1, l: 'SETNX → 1 ✓', s: 3, c: 'ok' }],
        st: [['hold', 'key (TTL 900)', ''], ['hold', 'key (TTL 612)', '✗'], ['…', '(no key)', ''], ['', 'key Luis', '✓ hold']],
        c: ['Ana selects the room: Redis creates the reservation <b>only if it does not exist</b> (NX). Checking “does it exist?” and creating the key is one indivisible operation (<b>atomic</b>): Redis runs each command to completion before the next, so two users can never create the same reservation. It carries a 15-min TTL. Careful: <code>SETNX</code> + <code>EXPIRE</code> are two commands; <code>SET … NX EX 900</code> does both atomically (if the client crashes in between, the key would be left with no expiry).', 'Luis tries: the key exists → 0 → taken. The answer is immediate, with no queue or waiting (<b>low latency</b>: Redis works in memory and, unlike pessimistic locking, nobody is made to wait).', 'Ana does not pay: the <b>TTL expires</b> and the reservation frees itself, with no human intervention or clean-up process (<b>automatic expiry</b>).', 'Now Luis can book. Nobody locks the inventory indefinitely: the TTL prevents “orphaned” reservations if a customer disappears (inventory <b>availability</b>). Booking/Airbnb.'] }
    };
    let k = 'pes', stp; const draw = i => { $('.seq', sim).innerHTML = D[k].L ? raceSVG(D[k].L, D[k], i) : seqSVG(L, D[k].m, i, D[k].st); $('.code', sim).textContent = D[k].code; $('.cap', sim).innerHTML = `<b>Step ${i + 1}.</b> ${D[k].c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', sim), D[k].c.length, draw); };
    onSeg(sim, 'str', v => { k = v; init(); }); init();

    const id = $('[data-sim=idem]', root); let mode = 'no', cnt = 0, req = 0, done = new Set(), lastId = null, n = 0;
    const show = m => { const c = $('.cnt', id); if (c.textContent !== String(cnt)) c.animate([{ transform: 'scale(1.5)', color: 'var(--acc)' }, { transform: 'none' }], { duration: 400 }); c.textContent = cnt; $('.req', id).textContent = req; $('.ids', id).textContent = done.size ? [...done].join(', ') : '—'; $('.cap', id).innerHTML = m; };
    onSeg(id, 'id', v => { mode = v; cnt = req = 0; done = new Set(); lastId = null; show(v === 'no' ? 'The server runs <code>INCR carrito</code> every time a request arrives: <b>it is not idempotent</b>.' : 'Each operation carries a <b>unique requestId</b>. The server stores the processed IDs and rejects duplicates.'); });
    id.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'reset') { cnt = req = 0; done = new Set(); lastId = null; return show('Reset.'); }
      if (a === 'send') { lastId = 'req-' + (++n); }
      if (!lastId) return show('Send a request first.');
      req++;
      if (mode === 'no') { cnt++; sfx(a === 'retry' ? 'bad' : 'ok'); show(a === 'retry' ? 'The retry has been executed again: <b>duplicate ticket</b>. INCR is not idempotent (every execution increments).' : 'Request processed (INCR). Now imagine the response is lost to a timeout…'); }
      else if (done.has(lastId)) sfx('lock'), show(`✓ <code>${lastId}</code> was already processed → ignored. The result is the same no matter how many times it runs: <b>idempotent</b>.`);
      else { done.add(lastId); cnt++; sfx('ok'); show(`Processed <code>${lastId}</code> and saved it in the list of processed IDs. Try resending it.`); } });
    show('The server runs <code>INCR carrito</code> every time a request arrives: <b>it is not idempotent</b>.');
    Anim.mount(root);
  },
  chuleta: [
    ['Pessimistic', '<code>SELECT … FOR UPDATE</code> locks until COMMIT; others wait · high contention · low throughput · deadlock risk → <b>Bizum, banks</b>'],
    ['Optimistic', 'No locking; <code>UPDATE … WHERE version = @v</code>; 0 rows → <b>409</b> + retry with backoff · low contention → <b>Ticketmaster</b>'],
    ['Mixed (slides)', 'A single atomic statement <code>UPDATE … WHERE reservado = false</code>, no BEGIN/COMMIT → <b>Wallapop</b>'],
    ['Soft hold', 'Temporary reservation with a TTL: <code>SETNX</code> + <code>EXPIRE 900</code> (or <code>SET NX EX</code>) → frees itself → <b>Booking, Airbnb</b>'],
    ['Black Friday', '<code>… SET stock = stock - 1 WHERE id = ? AND stock &gt;= 1</code>; payments with ACID'],
    ['Terms', 'Contention (competition) · throughput (ops/s) · overhead (cost of coordinating) · deadlock (mutual waiting)'],
    ['Idempotency', 'Same result whether it runs 1 or N times → key for retries'],
    ['Examples', 'Idempotent: <code>SET key value</code> · NOT idempotent: <code>INCR key</code>'],
    ['Pattern', 'A unique <b>RequestId</b> per operation; the server stores processed IDs and rejects duplicates']
  ],
  warn: 'The slides say Bizum = <b>pessimistic</b>, Wallapop = <b>mixed</b> and Booking = <b>soft hold</b>. The cheat sheet says Bizum = optimistic + soft hold, Wallapop = optimistic with retry and Booking = optimistic + versioning, and defines “mixed” as “pessimistic for the critical parts + optimistic for the rest”. In the exam, go with the slides and justify why.',
  quiz: [
    { q: 'Ticket sales: 500,000 users, most of them only browsing. Why <b>not</b> pessimistic?', o: ['Because it does not guarantee consistency', 'Because locking rows for so many users would bring the system down; optimistic only pays for retries', 'Because SQL does not support it', 'Because it causes double sales'], a: 1, why: 'With low real contention, optimistic control gives much higher throughput.' },
    { q: '<code>UPDATE … WHERE id = 1 AND version = 7</code> returns <code>affected_rows = 0</code>. What does it mean?', o: ['The row does not exist', 'Another process modified the row (the version is no longer 7) → conflict, retry', 'Deadlock', 'The row has been locked'], a: 1, why: 'This is the CAS/RowVersion pattern: 0 rows = someone got there first.' },
    { q: 'Which of these operations is idempotent?', o: ['INCR visitas', 'SET usuario:1:nombre "Ana"', 'LPUSH cola x', 'saldo = saldo - 10'], a: 1, why: 'SET always leaves the same state; the others add to their effect on every execution.' }
  ]
});

/* ---------------- PR2 block ---------------- */
T6.pr[2] = {
  body: () => `${matchHTML([
    ['<code>CONSISTENCY ONE;</code>', 'Maximum availability (1 replica)'],
    ['<code>CONSISTENCY QUORUM;</code>', 'Majority of replicas'],
    ['<code>CONSISTENCY ALL;</code>', 'All replicas'],
    ['<code>.readConcern("majority")</code>', 'Only data acknowledged by a majority'],
    ['<code>.readConcern("linearizable")</code>', 'Always the latest value'],
    ['<code>SELECT … FOR UPDATE</code>', 'Pessimistic locking'],
    ['<code>UPDATE … WHERE version = @v</code>', 'Optimistic control'],
    ['<code>SETNX k v</code> + <code>EXPIRE k 900</code>', 'Soft hold with TTL']
  ], 'Match each instruction to its guarantee')}
  <div class="blk"><h4>Drills</h4><div class="grid2">
    <div class="kc"><h5>1 · Quorum in cqlsh</h5><p>With RF=3, write with <code>CONSISTENCY ONE</code> and read with <code>ONE</code>. Stop a node and repeat with <code>ALL</code>. <b>You should see:</b> ALL fails with a node down and QUORUM does not.</p></div>
    <div class="kc"><h5>2 · Optimistic race</h5><p>Open two SQL sessions, read the same row with <code>version</code> and run the conditional UPDATE in both. <b>You should see:</b> 1 row in one and 0 rows in the other.</p></div>
    <div class="kc"><h5>3 · Soft hold in Redis</h5><p><code>SET reserva:hab:42 u1 NX EX 20</code>, then <code>SET … NX</code> with another user, and <code>TTL reserva:hab:42</code>. <b>You should see:</b> (nil) for the second one, and the key disappears after 20 s.</p></div>
    <div class="kc"><h5>4 · Vector clocks on paper</h5><p>Use the simulator in station 2.5: generate 2 concurrent and 2 causal events and justify each comparison.</p></div>
  </div></div>`,
  reflect: [
    ['Online banking with strong consistency: which quorum in Cassandra? And for a social network?', 'Banking: <b>QUORUM</b> for writes and reads (with RF=3, W=2 and R=2 → 4 &gt; 3, strong consistency, and it tolerates 1 replica going down). ALL would be stronger still, but a single replica going down would take the service down. Social network: <b>ONE</b>, because eventual consistency is acceptable and you gain availability and latency.'],
    ['Slack chose AP during an AWS outage. What does that mean for users?', 'The application stayed <b>available</b> (you could read and write), but without immediate consistency: some users may have seen messages delayed, in a different order or temporarily missing, until the replicas <b>converged</b> once the network recovered. That is better than Slack not working at all.'],
    ['Flight bookings: what consistency to <b>show availability</b> and what to <b>confirm</b>?', '<b>Showing availability:</b> eventual consistency (local reads or ONE), because it is read-heavy and a lag of a few seconds is tolerable. <b>Confirming the booking:</b> strong consistency (QUORUM / <code>majority</code> or <code>linearizable</code>, or an ACID transaction with concurrency control) so the same seat is never sold twice. The same application chooses the level <b>per operation</b>, according to the cost of getting it wrong.']
  ]
};
