'use strict';
/* ===== Static data: sessions, official concept map, key tables, official exercises ===== */

T6.ec3 = '2026-12-04';

T6.sessions = [
  { n: 1, title: 'Distribution and replication', src: 'T6.1', pr: 'PR1 · Multi-region partitioning and replication', prDesc: 'Redis Cluster, MongoDB sharding, replication and consistency in Cassandra' },
  { n: 2, title: 'Consistency and CAP', src: 'T6.2', pr: 'PR2 · Consistency and concurrency', prDesc: 'Consistency levels, concurrency strategies and vector clocks' },
  { n: 3, title: 'Modelling and polyglot persistence', src: 'T6.3', pr: 'PR3 · Polyglot persistence and technology selection', prDesc: 'Multi-DB selection, CQRS/CDC patterns, full architecture' }
];

/* Official "Mapa conceptual" (T6.pdf) — 7 + 8 + 8 nodes; st = station that covers it */
T6.map = [
  [1, 'Partitioning', 'Hash / Range / Directory', 'particionado'],
  [1, 'Consistent Hashing', 'Ring with virtual nodes', 'anillo'],
  [1, 'Shard Key', 'Choosing one and anti-patterns', 'particionado'],
  [1, 'Replication', 'Primary-replica / P2P', 'replicacion'],
  [1, 'Gossip / Raft', 'Failure detection and consensus', 'consenso'],
  [1, 'Split-brain', 'Partition failures', 'consenso'],
  [1, 'Distributed IDs', 'Snowflake / UUID v7', 'ids'],
  [2, 'ACID / BASE', 'RDBMS vs NoSQL transactions', 'acid'],
  [2, 'CAP / PACELC', 'P is non-negotiable', 'cap'],
  [2, 'Quorum', 'W+R>N', 'quorum'],
  [2, 'Concurrency', 'Optimistic / Pessimistic / Soft Hold', 'concurrencia'],
  [2, 'Idempotency', 'RequestId / retries', 'concurrencia'],
  [2, 'Vector Clocks', 'Conflict detection', 'vclocks'],
  [2, 'Linearisability', 'Strong consistency', 'niveles'],
  [2, 'MongoDB Read Concern', 'local / majority / linearizable', 'niveles'],
  [3, 'SQL vs NoSQL', 'Embed vs Reference', 'sqlnosql'],
  [3, 'Polyglot persistence', 'Decision framework', 'poliglota'],
  [3, 'CQRS', 'Command Query Separation', 'cqrs'],
  [3, 'CDC', 'Debezium / Change Streams', 'cdc'],
  [3, 'Event Sourcing', 'Event store + projections', 'cqrs'],
  [3, '2PC', 'Distributed transactions', 'tpc'],
  [3, 'Materialised views', 'Pre-computed for reads', 'gateway'],
  [3, 'Data Gateway', 'Unified multi-source API', 'gateway']
].map(([s, name, sub, st]) => ({ s, name, sub, st }));

const Y = '<span class="yes">Yes</span>', N = '<span class="no">No</span>';

/* Key tables — reused in stations and in the cheat sheet page */
T6.tables = {
  /* one card per strategy; the rows line up so they can be compared across (✓ good, ~ depends, ✘ bad) */
  partition: `<div class="cmp3">${[
    ['Hash', '<code>hash(key) % n</code>', [['ok', 'Uniform'], ['bad', 'Not supported'], ['ok', 'Rare'], ['', 'Rehashing']], 'No ranges', 'Redis Cluster (CRC16 % 16384)'],
    ['Range', 'intervals <code>[min, max)</code>', [['mid', 'Depends on the data'], ['ok', 'Native'], ['bad', 'Frequent'], ['', 'Splits / merges']], 'Hotspot on the latest ranges', 'IDs in blocks'],
    ['Directory', 'lookup table key → shard', [['mid', 'Manual'], ['mid', 'Possible (scan)'], ['mid', 'Depends on the directory'], ['', 'Manual reassignment']], '<abbr title="Single Point Of Failure">SPOF</abbr> + bottleneck<small><b>SPOF</b> (<i>Single Point Of Failure</i>): a single component that, if it goes down, brings the whole system to a halt.</small>', 'Couchbase vBuckets, HBase region tables']
  ].map(([name, how, rows, problem, example]) => `<div class="cmpc"><h5>${name}</h5><div class="how">${how}</div>
    ${rows.map(([k, v], i) => `<div class="cmpr"><span>${['Distribution', 'Range queries', 'Hotspots', 'Rebalancing'][i]}</span><b class="${k}">${{ ok: '✓ ', bad: '✘ ', mid: '~ ' }[k] || ''}${v}</b></div>`).join('')}
    <div class="prob"><span>Problem</span>${problem}</div><div class="exm">E.g.: ${example}</div></div>`).join('')}</div>`,
  replDB: `<div class="tbl"><table class="dbcmp"><colgroup><col><col class="r"><col class="m"><col class="c"></colgroup><tr><th>Aspect</th><th class="db r"><span class="dblogo r"></span>Redis</th><th class="db m"><span class="dblogo m"></span>MongoDB</th><th class="db c"><span class="dblogo c"></span>Cassandra</th></tr>
    <tr><td>Model</td><td>Primary/Replica (async)</td><td>Replica Set (primary + replicas)</td><td>Peer-to-peer (no primary)</td></tr>
    <tr><td>Writes</td><td>Primary only</td><td>Primary only</td><td>Any node (coordinator)</td></tr>
    <tr><td>Reads</td><td>Primary or replicas</td><td>Primary or replicas (configurable)</td><td>Any node</td></tr>
    <tr><td>Failure detection</td><td>Sentinel (external)</td><td>Internal election (Raft-like)</td><td>Gossip</td></tr>
    <tr><td>Automatic failover</td><td>Yes (Sentinel or Cluster)</td><td>Yes (election)</td><td>Yes (replaceable nodes)</td></tr>
    <tr><td>Partitioning</td><td>Hash slots (16384)</td><td>Shard key + <code>mongos</code> router</td><td>Token ring + partition key</td></tr>
    <tr><td>Configurable consistency</td><td>No</td><td>Yes (read/write concern)</td><td>Yes (ONE, QUORUM, ALL)</td></tr>
    <tr><td>Multi-region</td><td>Cluster (same datacentre)</td><td>Yes (global replica sets)</td><td>Yes (<code>NetworkTopologyStrategy</code>)</td></tr></table></div>`,
  sync: `<div class="tbl"><table><tr><th>Mode</th><th>Consistency</th><th>Latency</th><th>Risk of data loss</th><th>When</th></tr>
    <tr><td>Synchronous</td><td>Strong</td><td class="no">High (waits for ACK)</td><td class="yes">Low</td><td>Financial data, critical transactions</td></tr>
    <tr><td>Asynchronous</td><td>Eventual</td><td class="yes">Low (replies straight away)</td><td class="no">High (if it goes down before replicating)</td><td>Logs, metrics, loss-tolerant data</td></tr>
    <tr><td>Semi-synchronous</td><td>Compromise</td><td class="mid">Medium</td><td class="mid">Medium</td><td>≥1 synchronous replica + the rest async (MySQL semi-sync)</td></tr></table></div>`,
  ids: `<div class="tbl"><table><tr><th>Strategy</th><th>Sortable</th><th>Distributed</th><th>Compact</th><th>Ideal use</th></tr>
    <tr><td>AUTO_INCREMENT</td><td>${Y}</td><td>${N}</td><td>${Y}</td><td>Traditional SQL, single node</td></tr>
    <tr><td>Snowflake</td><td>${Y}</td><td>${Y}</td><td>${Y} (64 bits)</td><td>Discord, Twitter, messaging</td></tr>
    <tr><td>UUID v4</td><td>${N}</td><td>${Y}</td><td>${N} (128 bits)</td><td>Generic identifiers</td></tr>
    <tr><td>UUID v7</td><td>${Y}</td><td>${Y}</td><td>${N} (128 bits)</td><td>MongoDB, modern PostgreSQL</td></tr>
    <tr><td>ULID</td><td>${Y}</td><td>${Y}</td><td class="mid">Medium (26 chars)</td><td>REST APIs, readable URLs</td></tr>
    <tr><td>YouTube ID</td><td>${N}</td><td>${Y}</td><td>${Y} (11 chars)</td><td>Unpredictable public URLs</td></tr>
    <tr><td>Redis INCR</td><td>${Y}</td><td class="mid">Partial</td><td>${Y}</td><td>Business sequences</td></tr></table></div>`,
  isolation: `<div class="tbl"><table><tr><th>Level</th><th>Dirty read</th><th>Non-repeatable</th><th>Phantom</th><th>Performance</th></tr>
    <tr><td>Read Uncommitted</td><td>${Y}</td><td>${Y}</td><td>${Y}</td><td>Maximum</td></tr>
    <tr><td>Read Committed</td><td>${N}</td><td>${Y}</td><td>${Y}</td><td>High</td></tr>
    <tr><td>Repeatable Read</td><td>${N}</td><td>${N}</td><td>${Y}</td><td>Medium</td></tr>
    <tr><td>Serializable</td><td>${N}</td><td>${N}</td><td>${N}</td><td>Low</td></tr></table></div>`,
  cap: `<div class="tbl"><table><tr><th>System</th><th>CAP</th><th>Why?</th></tr>
    <tr><td>Redis</td><td>CP</td><td>Consistent, but can lose writes during a network failure</td></tr>
    <tr><td>MongoDB</td><td>CP</td><td>With write concern majority it guarantees consistency</td></tr>
    <tr><td>Cassandra</td><td>AP</td><td>Always available, configurable eventual consistency</td></tr>
    <tr><td>DynamoDB</td><td>AP</td><td>High availability, eventual consistency by default</td></tr>
    <tr><td>Google Spanner</td><td>CP</td><td>Strong consistency with TrueTime; sacrifices availability</td></tr>
    <tr><td>Monolithic MySQL</td><td>CA</td><td>Consistent and available, but does not tolerate partitions</td></tr></table></div>`,
  pacelc: `<div class="tbl"><table><tr><th>System</th><th>If Partition →</th><th>Else (no partition) →</th><th>Classification</th></tr>
    <tr><td>Cassandra</td><td>A</td><td>L</td><td><b>PA/EL</b></td></tr>
    <tr><td>DynamoDB</td><td>A</td><td>L</td><td><b>PA/EL</b></td></tr>
    <tr><td>MongoDB</td><td>C</td><td>C</td><td><b>PC/EC</b></td></tr>
    <tr><td>Redis Cluster</td><td>C</td><td>L</td><td><b>PC/EL</b> <span class="tiny">(slide: "CP/EL")</span></td></tr>
    <tr><td>HBase</td><td>C</td><td>C</td><td><b>PC/EC</b></td></tr>
    <tr><td>CockroachDB</td><td>C</td><td>C</td><td><b>PC/EC</b></td></tr></table></div>`,
  quorum: `<div class="tbl"><table><tr><th>N=3</th><th>W</th><th>R</th><th>W+R</th><th>Result</th></tr>
    <tr><td>Active majority</td><td>2</td><td>2</td><td>4 &gt; 3</td><td class="yes">Strong consistency</td></tr>
    <tr><td>Fast but unsafe</td><td>1</td><td>1</td><td>2 &lt; 3</td><td class="no">May read stale data</td></tr>
    <tr><td>Safe write, fast read</td><td>3</td><td>1</td><td>4 &gt; 3</td><td class="yes">Strong (slow writes)</td></tr>
    <tr><td>Fast write, safe read</td><td>1</td><td>3</td><td>4 &gt; 3</td><td class="yes">Strong (slow reads)</td></tr></table></div>`,
  cassCL: `<div class="tbl"><table><tr><th>Level</th><th>W/R</th><th>Consistency</th><th>Availability</th><th>When</th></tr>
    <tr><td>ONE</td><td>1 of 3</td><td>Low</td><td>Maximum</td><td>Cache, counters, metrics, IoT sensors</td></tr>
    <tr><td>QUORUM</td><td>2 of 3</td><td>Medium-high</td><td>High</td><td>Orders, messages, user data, payments</td></tr>
    <tr><td>ALL</td><td>3 of 3</td><td>Maximum</td><td>Low</td><td>Financial data, critical inventory, census</td></tr></table></div>`,
  readConcern: `<div class="tbl"><table><tr><th>Read concern</th><th>What it guarantees</th><th>Latency</th><th>When</th></tr>
    <tr><td><code>local</code></td><td>Reads from the node (may see unreplicated / stale data)</td><td>Minimal</td><td>Feeds, metrics, dashboards</td></tr>
    <tr><td><code>majority</code></td><td>Only data acknowledged by a majority of replicas</td><td>Medium</td><td>Payments, orders</td></tr>
    <tr><td><code>linearizable</code></td><td>Always the last value written (strong consistency)</td><td>High</td><td>Transfers, strict concurrency</td></tr>
    <tr><td><code>snapshot</code></td><td>Consistent view as of the moment of the transaction</td><td>Medium</td><td>Multi-document transactions</td></tr></table></div>`,
  concurrency: `<div class="tbl"><table><tr><th>Strategy</th><th>Mechanism</th><th>Contention</th><th>Throughput</th><th>Complexity</th><th>Example (slides)</th></tr>
    <tr><td>Pessimistic</td><td><code>SELECT … FOR UPDATE</code></td><td>High</td><td class="no">Low</td><td>Low</td><td>Banks, Bizum</td></tr>
    <tr><td>Optimistic</td><td><code>UPDATE … WHERE version = @v</code></td><td>Low-medium</td><td class="yes">High</td><td>Medium</td><td>Ticketmaster</td></tr>
    <tr><td>Mixed</td><td><code>UPDATE … WHERE reservado = false</code> (atomic)</td><td>Low</td><td class="yes">High</td><td>Low</td><td>Wallapop</td></tr>
    <tr><td>Soft Hold</td><td>Redis <code>SETNX</code> + <code>EXPIRE</code> (TTL)</td><td>Medium</td><td class="yes">High</td><td>High</td><td>Booking, Airbnb</td></tr></table></div>`,
  embed: `<div class="tbl"><table><tr><th>Criterion</th><th>Embed</th><th>Reference</th></tr>
    <tr><td>Relationship</td><td>1:1 or 1:N, accessed together</td><td>N:M or independent data</td></tr>
    <tr><td>Queried together?</td><td>Yes</td><td>No</td></tr>
    <tr><td>Modified together?</td><td>Yes (same transaction)</td><td>No (separate transactions)</td></tr>
    <tr><td>Consistency</td><td>Transactional (one write)</td><td>Eventual (two writes)</td></tr>
    <tr><td>Scalability</td><td class="no">16 MB/doc limit (MongoDB)</td><td class="yes">No limit</td></tr>
    <tr><td>Query</td><td>A single document, no JOINs</td><td>May need JOINs / <code>$lookup</code></td></tr>
    <tr><td>Example</td><td>User's address inside an order; Uber: trip with driver + passengers + route</td><td>Products in a catalogue of millions; Uber: route IDs → relational DB</td></tr></table></div>`,
  cdcEtl: `<div class="tbl"><table><tr><th>Criterion</th><th>CDC (streaming)</th><th>Batch ETL</th></tr>
    <tr><td>Latency</td><td class="yes">Milliseconds / seconds</td><td class="no">Minutes / hours</td></tr>
    <tr><td>Volume per run</td><td>Incremental deltas</td><td>Full datasets</td></tr>
    <tr><td>Load on the source</td><td class="yes">Low (reads WAL / binlog)</td><td class="no">High (full scan)</td></tr>
    <tr><td>Complexity</td><td>High (Kafka, connectors)</td><td>Medium (Airflow, scripts)</td></tr>
    <tr><td>Consistency</td><td>Near real time</td><td>Point in time</td></tr>
    <tr><td>When</td><td>Real-time synchronisation, Event Sourcing, CQRS</td><td>Reporting, overnight analysis, data warehouse</td></tr></table></div>`,
  acidNeed: `<div class="tbl"><table><tr><th>Case</th><th>ACID?</th><th>Why?</th></tr>
    <tr><td>Payments and transfers</td><td>${Y}</td><td>Money cannot appear or disappear</td></tr>
    <tr><td>Inventories</td><td>${Y}</td><td>You cannot sell what you no longer have</td></tr>
    <tr><td>Product catalogue</td><td>${N}</td><td>Data that is 5 s out of date is not critical</td></tr>
    <tr><td>Social networks (likes)</td><td>${N}</td><td>Eventual consistency is acceptable</td></tr>
    <tr><td>Logs and metrics</td><td>${N}</td><td>Losing an event is tolerable</td></tr>
    <tr><td>User sessions</td><td>${N}</td><td>Redis with a TTL is enough</td></tr></table></div>`,
  dbUse: `<div class="tbl"><table><tr><th>DB</th><th>When to use it</th><th>Real-world example</th></tr>
    <tr><td>Redis</td><td>Cache (&lt;1 ms), sessions, rate limiting, queues</td><td>Twitter: cached timeline</td></tr>
    <tr><td>MongoDB</td><td>Hierarchical catalogues, flexible schema; full-text, faceted search</td><td>eBay: listings · Slack: search</td></tr>
    <tr><td>MySQL / PostgreSQL</td><td>ACID transactions, referential integrity</td><td>Shopify: orders and payments</td></tr>
    <tr><td>Cassandra</td><td>Massive write volumes, high availability</td><td>Spotify: listening history</td></tr>
    <tr><td>Neo4j</td><td>Social graph (traversing relationships)</td><td>—</td></tr>
    <tr><td>InfluxDB / TimescaleDB</td><td>Time series</td><td>—</td></tr>
    <tr><td>Kafka</td><td>Log / message queue, massive throughput</td><td>Netflix: event pipeline</td></tr></table></div>`
};

/* Places where the slides and the cheat sheet (or two slides) disagree */
T6.conflicts = [
  ['Majority formula (quorum)', 'The cheat sheet writes <code>Q = ⌈N/2⌉ + 1</code>. For N=3 that gives 3 (= ALL), which is wrong. Slide T6.1 says <b>N/2 + 1</b> with integer division: <b><code>Q = ⌊N/2⌋ + 1</code></b> → N=3 → 2, N=5 → 3. Use this one.'],
  ['Concurrency examples', 'Slides T6.2: Bizum = <b>pessimistic</b>, Ticketmaster = optimistic, Wallapop = <b>mixed</b> (atomic UPDATE WHERE), Booking/Airbnb = <b>soft hold</b>. The cheat sheet says Bizum = optimistic + soft hold, Wallapop = optimistic with retry and Booking = optimistic + versioning/idempotency, and defines "mixed" as "pessimistic for the critical parts + optimistic for the rest". In an exam, use the slides\' version and justify it.'],
  ['PACELC for Cassandra/DynamoDB', 'The table on slide T6.2 says <b>PA/EL</b>. The cheat sheet\'s tree labels them "PA/EC" on the partition branch (and "PA/EL — Cassandra default" on the other). Go with the table: Cassandra and DynamoDB = PA/EL, MongoDB = PC/EC, Redis Cluster = PC/EL.'],
  ['YouTube ID', 'Slide T6.3: 64 <b>random</b> bits encoded in <b>URL-safe Base64</b> (11 characters, 64¹¹ = 2⁶⁶). The cheat sheet says YouTube uses Snowflake internally and encodes in <b>Base62</b>. What both agree on: 11 URL-safe, unpredictable characters.'],
  ['The "8 questions" for choosing a DB', 'The slides (T6.3.3) and the cheat sheet (section 9) give <b>two different lists</b> of 8 questions. Both appear in the polyglot persistence station.'],
  ['MongoDB and Raft', 'The comparison table says "internal election (Raft)", but the text says "a similar election protocol (based on Bully, migrating to Raft)". The safe statement: replica sets elect the primary automatically through a majority vote.']
];

/* Official self-assessment exercises (Ejercicios_T6_Distribucion.pdf) */
T6.official = {
  test: [
    { q: '1. Which type of partitioning distributes data by ranges of shard key values?', o: ['Hash partitioning', 'Range partitioning', 'Directory partitioning', 'Round-robin partitioning'], a: 1, st: 'particionado', why: 'Range = intervals [min, max) of the shard key.' },
    { q: '2. In the CAP theorem, which property guarantees that every request receives a response?', o: ['Consistency', 'Availability', 'Partition tolerance', 'Atomicity'], a: 1, st: 'cap', why: 'Availability: every request receives a response (even if it may be stale). Atomicity belongs to ACID, not CAP.' },
    { q: '3. Which system uses peer-to-peer replication with no primary node?', o: ['Redis', 'MySQL', 'Cassandra', 'PostgreSQL'], a: 2, st: 'replicacion', why: 'Cassandra: all nodes are equal and any of them accepts reads and writes.' },
    { q: '4. If W=2, R=2 and N=3, what consistency does the formula W + R > N guarantee?', o: ['Eventual consistency', 'Strong consistency', 'Causal consistency', 'It guarantees none'], a: 1, st: 'quorum', why: '2+2 = 4 > 3 → the write and read sets overlap in ≥1 replica → strong.' },
    { q: '5. Which concurrency strategy uses SELECT FOR UPDATE?', o: ['Optimistic', 'Pessimistic', 'Mixed', 'Soft Hold'], a: 1, st: 'concurrencia', why: 'It locks the row from the moment it is read until the COMMIT: locking up front = pessimistic.' },
    { q: '6. What is the main disadvantage of hash partitioning?', o: ['It creates hotspots', 'It does not allow range queries', 'It requires a centralised directory', 'It only works with Redis'], a: 1, st: 'particionado', why: 'Hashing scatters contiguous keys → a range touches every shard. Hotspots are the problem with range partitioning.' },
    { q: '7. What type of ID does Twitter/Snowflake generate?', o: ['Random UUID v4', 'Chronologically sortable 64-bit ID', 'Sequential AUTO_INCREMENT', '26-character ULID'], a: 1, st: 'ids', why: '1 sign bit + 41 timestamp + 10 worker + 12 sequence = 64 bits, sortable by time.' },
    { q: '8. Which pattern separates write operations from read operations?', o: ['CDC', 'CQRS', 'Data Gateway', 'Materialised views'], a: 1, st: 'cqrs', why: 'Command Query Responsibility Segregation. CDC only synchronises.' },
    { q: '9. What is the ideal shard key?', o: ['A field with only 3 possible values', 'A UUID with high cardinality and uniform distribution', 'The record\'s creation date', 'A boolean field'], a: 1, st: 'particionado', why: 'High cardinality + uniform distribution. A date is monotonic → hotspot.' },
    { q: '10. Which property defines eventual consistency according to Werner Vogels?', o: ['Writes are always synchronous', 'If there are no new updates, the replicas converge to the same value', 'All nodes always see the same data', 'Reads always return the last value written'], a: 1, st: 'niveles', why: 'Vogels (2009): with no new writes, all replicas converge. It does not say WHEN. (c) and (d) describe strong consistency.' }
  ],
  open: [
    { q: '11. Explain the difference between vertical and horizontal scaling. Give an example of each.', st: 'particionado', a: `<ul><li><b>Vertical (scale-up):</b> more CPU/RAM/disk on <i>one</i> node. Low complexity, but cost goes from linear → exponential and you hit the physical limit of the hardware. <i>E.g.:</i> upgrading the server from 16 GB to 64 GB of RAM.</li><li><b>Horizontal (scale-out):</b> adding more cheap nodes (shared-nothing architecture: each node has its own CPU, RAM and disk). Linear cost and a practically unlimited ceiling, but high complexity because of distributed coordination. <i>E.g.:</i> going from 3 to 30 nodes in a Cassandra or Redis Cluster cluster.</li><li>Horizontal scaling also brings availability (if a node goes down, the others carry on) and lower geographic latency.</li></ul>` },
    { q: '12. Describe the three partitioning strategies (range, hash, directory) with their advantages and disadvantages.', st: 'particionado', a: `<ul><li><b>Range:</b> each shard covers an interval of the shard key. ✔ efficient range queries and order is preserved. ✘ hotspots: with increasing keys (dates, IDs) every write goes to the last range.</li><li><b>Hash:</b> <code>shard = hash(key) % n</code> (Redis: CRC16(key) % 16384 slots). ✔ uniform distribution. ✘ range queries become impossible (scatter-gather to every shard), and with <code>% N</code> changing N forces you to rehash everything. Consistent hashing mitigates this: only ~1/N of the keys move.</li><li><b>Directory:</b> a central lookup table key → shard. ✔ maximum flexibility: you can move keys without rehashing. ✘ single point of failure and bottleneck (extra latency). Mitigated by replicating the directory with consensus (ZooKeeper, etcd). E.g.: Couchbase vBuckets.</li></ul>` },
    { q: '13. What is an AP system in the CAP theorem? Name two databases that are AP and justify why.', st: 'cap', a: `<ul><li>Since network partitions are inevitable (P is non-negotiable), an <b>AP</b> system chooses <b>availability</b>: during a partition every node keeps responding and accepting writes, even if it may return stale data. Afterwards they converge: eventual consistency.</li><li><b>Cassandra:</b> it is peer-to-peer with no primary, any node accepts writes, it detects failures with gossip and consistency is configurable per operation (ONE / QUORUM / ALL). PACELC: PA/EL. Uber uses it because it would rather show a price that is 2 s out of date than have the app fail to load.</li><li><b>DynamoDB / Dynamo:</b> every node keeps accepting writes during the partition and conflicts are reconciled with vector clocks. Amazon would rather always be able to sell (the shopping basket) than have perfect consistency.</li></ul>` },
    { q: '14. Explain the difference between synchronous and asynchronous replication. When would you use each?', st: 'replicacion', a: `<ul><li><b>Synchronous:</b> the primary waits for the replicas\' ACK before confirming to the client. Strong consistency and a low risk of data loss, but high latency. Use it for financial data and critical transactions.</li><li><b>Asynchronous:</b> it confirms immediately and the replicas are updated afterwards. Low latency and eventual consistency, but if the primary goes down before replicating, writes are lost. Use it for logs, metrics, catalogues and feeds. E.g.: Spotify with its catalogue, where the synchronous version would add latency without adding value.</li><li><b>Semi-synchronous:</b> it waits for ≥1 replica and the rest is asynchronous. It is a compromise (MySQL semi-sync).</li></ul>` },
    { q: '15. Describe the 4 concurrency control strategies (pessimistic, optimistic, mixed, soft hold) with a use case for each.', st: 'concurrencia', a: `<ul><li><b>Pessimistic:</b> <code>SELECT … FOR UPDATE</code> locks the row until the COMMIT and everyone else waits. For high contention and critical data. <i>Bizum/banks:</i> there is never any double spending.</li><li><b>Optimistic:</b> no locking. It writes with <code>UPDATE … SET version = version+1 WHERE id = ? AND version = @v</code>; if 0 rows are affected, another process won → 409 and retry with backoff. For low contention and heavy traffic. <i>Ticketmaster:</i> 500,000 users for 50,000 tickets.</li><li><b>Mixed:</b> a single atomic statement <code>UPDATE … WHERE id = 100 AND reservado = false</code>, with no BEGIN/COMMIT and no prior SELECT. If it returns 1 row, it is reserved; if it returns 0, someone else already had it. <i>Wallapop</i> (one item, few buyers).</li><li><b>Soft hold:</b> a temporary reservation with a TTL in Redis (<code>SETNX</code> + <code>EXPIRE 900</code>) that releases itself if it is not paid for. <i>Booking/Airbnb.</i></li></ul><p class="small">(The cheat sheet assigns the examples differently; see "Watch out" in the station.)</p>` },
    { q: '16. Why does AUTO_INCREMENT not work in distributed systems? Describe 3 alternatives.', st: 'ids', a: `<ul><li>Problems: (1) a single node generates the IDs → single point of failure and bottleneck; (2) the IDs are sequential → hotspot on the generating node and on the last shard; (3) they are predictable → a security problem.</li><li><b>Snowflake</b> (Twitter, Discord): 64 bits = 1 sign + 41 timestamp in ms (~69 years) + 10 worker (1024 nodes) + 12 sequence (4096 IDs/ms per worker). It is sortable by time and each node generates it without coordinating with the others.</li><li><b>UUID v7:</b> 128 bits with a timestamp in the first 48 → sortable and distributed, but not compact. (UUID v4 is random and not sortable.)</li><li><b>Redis INCR / INCRBY:</b> an atomic counter for business sequences. <code>INCRBY seq 100</code> reserves batches of IDs.</li></ul>` },
    { q: '17. Explain what polyglot persistence is and why Netflix uses 4+ different databases.', st: 'poliglota', a: `<ul><li><b>Polyglot persistence</b> means using several DB technologies in the same application, each for the access pattern it is best at, rather than one DB for everything.</li><li><b>Netflix:</b> MySQL for users and transactions (ACID), Cassandra for viewing history (massive writes, AP), Redis for the session and recommendation cache (&lt;1 ms) and Kafka for the event pipeline.</li><li>Why: no single DB is optimal at transactions, massive writes, latency and search all at once. The price is more complexity and the need to synchronise the data (CDC, CQRS, Data Gateway).</li></ul>` },
    { q: '18. What is CQRS and why does Slack write to MySQL but read from MongoDB?', st: 'cqrs', a: `<ul><li><b>CQRS:</b> separating the write model and DB (Command) from the read model (Query), kept in sync via CDC/Kafka. Their needs are opposite: writing calls for integrity and ACID, reading calls for speed and flexibility.</li><li><b>Slack:</b> writes messages to MySQL (normalised, integrity) and reads them from a denormalised model optimised for search (MongoDB/Elasticsearch): no JOINs and with full-text search. A Data Gateway routes writes to MySQL and reads to the read model.</li><li>Cost: two schemas, an eventual delay of 1–5 s and extra infrastructure (Kafka, Debezium).</li></ul>` },
    { q: '19. Explain the difference between CDC and batch ETL. When would you use each?', st: 'cdc', a: `<ul><li><b>CDC:</b> reads the transaction log (MySQL binlog, PostgreSQL WAL, MongoDB Change Streams/oplog) and propagates each change in real time (Debezium → Kafka). Latency of ms–s, incremental deltas and low load on the source, but high complexity.</li><li><b>Batch ETL:</b> periodic queries (full scan) that move complete datasets. Latency of minutes or hours and high load on the source, but medium complexity (Airflow, scripts).</li><li>CDC → real-time synchronisation between DBs, cache and search (Shopify: MySQL → Elasticsearch + Redis in &lt;1 s), CQRS, event sourcing. ETL → reporting, overnight analysis, data warehouse.</li></ul>` },
    { q: '20. Design the polyglot architecture of a hotel booking system: catalogue, bookings, payments, real-time availability and cache.', st: 'poliglota', a: `<ul><li><b>Catalogue</b> (hotels, rooms, photos, amenities) → <b>MongoDB</b>: hierarchical documents with a flexible schema and full-text/faceted search. Embed the rooms in the hotel.</li><li><b>Bookings</b> → <b>MySQL/PostgreSQL</b> (ACID): you cannot sell the same room twice. Use an atomic <code>UPDATE … WHERE disponible = true</code> or optimistic concurrency.</li><li><b>Payments</b> → <b>MySQL/PostgreSQL</b> with an ACID transaction: money cannot appear or disappear.</li><li><b>Real-time availability</b> → <b>Redis</b> with a soft hold <code>SETNX reserva:hab:42 … + EXPIRE 900</code> while the user pays, so the room releases itself.</li><li><b>Cache</b> (search results, sessions) → <b>Redis</b> with a TTL (cache-aside), &lt;1 ms.</li><li>Extra: auditing and logs → Cassandra (massive writes). Synchronise MySQL → MongoDB/Redis with <b>CDC</b> (Debezium + Kafka) applying <b>CQRS</b> (write to SQL, read from MongoDB), with a <b>Data Gateway</b> as the single API. Strong consistency for booking and payment; eventual for catalogue and reviews.</li></ul>` }
  ]
};
