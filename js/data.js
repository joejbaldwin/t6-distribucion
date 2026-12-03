'use strict';
/* ===== Static data: sessions, official concept map, key tables, official exercises ===== */

T6.ec3 = '2026-12-04';

T6.sessions = [
  { n: 1, title: 'Distribución y replicación', src: 'T6.1', pr: 'PR1 · Particionado y replicación multi-región', prDesc: 'Redis Cluster, MongoDB sharding, replicación y consistencia en Cassandra' },
  { n: 2, title: 'Consistencia y CAP', src: 'T6.2', pr: 'PR2 · Consistencia y concurrencia', prDesc: 'Niveles de consistencia, estrategias de concurrencia y vectores de relojes' },
  { n: 3, title: 'Modelado y persistencia políglota', src: 'T6.3', pr: 'PR3 · Persistencia políglota y selección tecnológica', prDesc: 'Selección multi-BD, patrones CQRS/CDC, arquitectura completa' }
];

/* Official "Mapa conceptual" (T6.pdf) — 7 + 8 + 8 nodes; st = station that covers it */
T6.map = [
  [1, 'Particionado', 'Hash / Range / Directorio', 'particionado'],
  [1, 'Consistent Hashing', 'Anillo con virtual nodes', 'anillo'],
  [1, 'Shard Key', 'Selección y anti-patrones', 'particionado'],
  [1, 'Replicación', 'Primario-réplica / P2P', 'replicacion'],
  [1, 'Gossip / Raft', 'Detección y consenso', 'consenso'],
  [1, 'Split-brain', 'Fallos de partición', 'consenso'],
  [1, 'IDs distribuidos', 'Snowflake / UUID v7', 'ids'],
  [2, 'ACID / BASE', 'Transacciones RDBMS vs NoSQL', 'acid'],
  [2, 'CAP / PACELC', 'P es innegociable', 'cap'],
  [2, 'Quórum', 'W+R>N', 'quorum'],
  [2, 'Concurrencia', 'Optimista / Pesimista / Soft Hold', 'concurrencia'],
  [2, 'Idempotencia', 'RequestId / reintentos', 'concurrencia'],
  [2, 'Vector Clocks', 'Detección de conflictos', 'vclocks'],
  [2, 'Linealizabilidad', 'Consistencia fuerte', 'niveles'],
  [2, 'MongoDB Read Concern', 'local / majority / linearizable', 'niveles'],
  [3, 'SQL vs NoSQL', 'Embeber vs Referenciar', 'sqlnosql'],
  [3, 'Persistencia políglota', 'Framework de decisión', 'poliglota'],
  [3, 'CQRS', 'Command Query Separation', 'cqrs'],
  [3, 'CDC', 'Debezium / Change Streams', 'cdc'],
  [3, 'Event Sourcing', 'Event store + proyecciones', 'cqrs'],
  [3, '2PC', 'Transacciones distribuidas', 'tpc'],
  [3, 'Vistas materializadas', 'Pre-cálculo para lecturas', 'gateway'],
  [3, 'Data Gateway', 'API unificada multi-fuente', 'gateway']
].map(([s, name, sub, st]) => ({ s, name, sub, st }));

const Y = '<span class="yes">Sí</span>', N = '<span class="no">No</span>';

/* Key tables — reused in stations and in the cheat sheet page */
T6.tables = {
  /* one card per strategy; the rows line up so they can be compared across (✓ good, ~ depends, ✘ bad) */
  partition: `<div class="cmp3">${[
    ['Hash', '<code>hash(key) % n</code>', [['ok', 'Uniforme'], ['bad', 'No soportadas'], ['ok', 'Raros'], ['', 'Rehashing']], 'No hay rangos', 'Redis Cluster (CRC16 % 16384)'],
    ['Range', 'intervalos <code>[min, max)</code>', [['mid', 'Depende de los datos'], ['ok', 'Nativas'], ['bad', 'Frecuentes'], ['', 'Splits / merges']], 'Hotspot en los últimos rangos', 'IDs por tramos'],
    ['Directorio', 'tabla lookup key → shard', [['mid', 'Manual'], ['mid', 'Posibles (scan)'], ['mid', 'Depende del directorio'], ['', 'Reasignación manual']], '<abbr title="Single Point Of Failure">SPOF</abbr> + cuello de botella<small><b>SPOF</b> (<i>Single Point Of Failure</i>, punto único de fallo): una sola pieza que, si cae, deja parado todo el sistema.</small>', 'Couchbase vBuckets, HBase region tables']
  ].map(([name, how, rows, problem, example]) => `<div class="cmpc"><h5>${name}</h5><div class="how">${how}</div>
    ${rows.map(([k, v], i) => `<div class="cmpr"><span>${['Distribución', 'Consultas por rango', 'Hotspots', 'Rebalanceo'][i]}</span><b class="${k}">${{ ok: '✓ ', bad: '✘ ', mid: '~ ' }[k] || ''}${v}</b></div>`).join('')}
    <div class="prob"><span>Problema</span>${problem}</div><div class="exm">Ej.: ${example}</div></div>`).join('')}</div>`,
  replDB: `<div class="tbl"><table class="dbcmp"><colgroup><col><col class="r"><col class="m"><col class="c"></colgroup><tr><th>Aspecto</th><th class="db r"><span class="dblogo r"></span>Redis</th><th class="db m"><span class="dblogo m"></span>MongoDB</th><th class="db c"><span class="dblogo c"></span>Cassandra</th></tr>
    <tr><td>Modelo</td><td>Primario/Réplica (async)</td><td>Replica Set (primario + réplicas)</td><td>Peer-to-peer (sin primario)</td></tr>
    <tr><td>Escritura</td><td>Solo primario</td><td>Solo primario</td><td>Cualquier nodo (coordinador)</td></tr>
    <tr><td>Lectura</td><td>Primario o réplicas</td><td>Primario o réplicas (configurable)</td><td>Cualquier nodo</td></tr>
    <tr><td>Detección de fallos</td><td>Sentinel (externo)</td><td>Elección interna (tipo Raft)</td><td>Gossip</td></tr>
    <tr><td>Failover automático</td><td>Sí (Sentinel o Cluster)</td><td>Sí (elección)</td><td>Sí (nodos reemplazables)</td></tr>
    <tr><td>Particionado</td><td>Hash slots (16384)</td><td>Shard key + router <code>mongos</code></td><td>Token ring + partition key</td></tr>
    <tr><td>Consistencia configurable</td><td>No</td><td>Sí (read/write concern)</td><td>Sí (ONE, QUORUM, ALL)</td></tr>
    <tr><td>Multi-región</td><td>Cluster (mismo datacenter)</td><td>Sí (replica sets globales)</td><td>Sí (<code>NetworkTopologyStrategy</code>)</td></tr></table></div>`,
  sync: `<div class="tbl"><table><tr><th>Modo</th><th>Consistencia</th><th>Latencia</th><th>Riesgo de pérdida</th><th>Cuándo</th></tr>
    <tr><td>Síncrono</td><td>Fuerte</td><td class="no">Alta (espera ACK)</td><td class="yes">Bajo</td><td>Datos financieros, transacciones críticas</td></tr>
    <tr><td>Asíncrono</td><td>Eventual</td><td class="yes">Baja (responde ya)</td><td class="no">Alto (si cae antes de replicar)</td><td>Logs, métricas, datos tolerantes a pérdida</td></tr>
    <tr><td>Semi-síncrono</td><td>Compromiso</td><td class="mid">Media</td><td class="mid">Medio</td><td>≥1 réplica síncrona + resto async (MySQL semi-sync)</td></tr></table></div>`,
  ids: `<div class="tbl"><table><tr><th>Estrategia</th><th>Ordenable</th><th>Distribuido</th><th>Compacto</th><th>Uso ideal</th></tr>
    <tr><td>AUTO_INCREMENT</td><td>${Y}</td><td>${N}</td><td>${Y}</td><td>SQL tradicional, un solo nodo</td></tr>
    <tr><td>Snowflake</td><td>${Y}</td><td>${Y}</td><td>${Y} (64 bits)</td><td>Discord, Twitter, mensajería</td></tr>
    <tr><td>UUID v4</td><td>${N}</td><td>${Y}</td><td>${N} (128 bits)</td><td>Identificadores genéricos</td></tr>
    <tr><td>UUID v7</td><td>${Y}</td><td>${Y}</td><td>${N} (128 bits)</td><td>MongoDB, PostgreSQL moderno</td></tr>
    <tr><td>ULID</td><td>${Y}</td><td>${Y}</td><td class="mid">Medio (26 chars)</td><td>APIs REST, URLs legibles</td></tr>
    <tr><td>YouTube ID</td><td>${N}</td><td>${Y}</td><td>${Y} (11 chars)</td><td>URLs públicas no predecibles</td></tr>
    <tr><td>Redis INCR</td><td>${Y}</td><td class="mid">Parcial</td><td>${Y}</td><td>Secuencias de negocio</td></tr></table></div>`,
  isolation: `<div class="tbl"><table><tr><th>Nivel</th><th>Dirty read</th><th>Non-repeatable</th><th>Phantom</th><th>Rendimiento</th></tr>
    <tr><td>Read Uncommitted</td><td>${Y}</td><td>${Y}</td><td>${Y}</td><td>Máximo</td></tr>
    <tr><td>Read Committed</td><td>${N}</td><td>${Y}</td><td>${Y}</td><td>Alto</td></tr>
    <tr><td>Repeatable Read</td><td>${N}</td><td>${N}</td><td>${Y}</td><td>Medio</td></tr>
    <tr><td>Serializable</td><td>${N}</td><td>${N}</td><td>${N}</td><td>Bajo</td></tr></table></div>`,
  cap: `<div class="tbl"><table><tr><th>Sistema</th><th>CAP</th><th>¿Por qué?</th></tr>
    <tr><td>Redis</td><td>CP</td><td>Consistente, pero puede perder escrituras en fallo de red</td></tr>
    <tr><td>MongoDB</td><td>CP</td><td>Con write concern majority garantiza consistencia</td></tr>
    <tr><td>Cassandra</td><td>AP</td><td>Siempre disponible, consistencia eventual configurable</td></tr>
    <tr><td>DynamoDB</td><td>AP</td><td>Alta disponibilidad, consistencia eventual por defecto</td></tr>
    <tr><td>Google Spanner</td><td>CP</td><td>Consistencia fuerte con TrueTime; sacrifica disponibilidad</td></tr>
    <tr><td>MySQL monolítico</td><td>CA</td><td>Consistente y disponible, pero no tolera particiones</td></tr></table></div>`,
  pacelc: `<div class="tbl"><table><tr><th>Sistema</th><th>Si Partición →</th><th>Else (sin partición) →</th><th>Clasificación</th></tr>
    <tr><td>Cassandra</td><td>A</td><td>L</td><td><b>PA/EL</b></td></tr>
    <tr><td>DynamoDB</td><td>A</td><td>L</td><td><b>PA/EL</b></td></tr>
    <tr><td>MongoDB</td><td>C</td><td>C</td><td><b>PC/EC</b></td></tr>
    <tr><td>Redis Cluster</td><td>C</td><td>L</td><td><b>PC/EL</b> <span class="tiny">(diapo: "CP/EL")</span></td></tr>
    <tr><td>HBase</td><td>C</td><td>C</td><td><b>PC/EC</b></td></tr>
    <tr><td>CockroachDB</td><td>C</td><td>C</td><td><b>PC/EC</b></td></tr></table></div>`,
  quorum: `<div class="tbl"><table><tr><th>N=3</th><th>W</th><th>R</th><th>W+R</th><th>Resultado</th></tr>
    <tr><td>Mayoría activa</td><td>2</td><td>2</td><td>4 &gt; 3</td><td class="yes">Consistencia fuerte</td></tr>
    <tr><td>Rápido pero inseguro</td><td>1</td><td>1</td><td>2 &lt; 3</td><td class="no">Puede leer datos desactualizados</td></tr>
    <tr><td>Escritura segura, lectura rápida</td><td>3</td><td>1</td><td>4 &gt; 3</td><td class="yes">Fuerte (escritura lenta)</td></tr>
    <tr><td>Escritura rápida, lectura segura</td><td>1</td><td>3</td><td>4 &gt; 3</td><td class="yes">Fuerte (lectura lenta)</td></tr></table></div>`,
  cassCL: `<div class="tbl"><table><tr><th>Nivel</th><th>W/R</th><th>Consistencia</th><th>Disponibilidad</th><th>Cuándo</th></tr>
    <tr><td>ONE</td><td>1 de 3</td><td>Baja</td><td>Máxima</td><td>Caché, contadores, métricas, sensores IoT</td></tr>
    <tr><td>QUORUM</td><td>2 de 3</td><td>Media-alta</td><td>Alta</td><td>Pedidos, mensajes, datos de usuario, pagos</td></tr>
    <tr><td>ALL</td><td>3 de 3</td><td>Máxima</td><td>Baja</td><td>Datos financieros, inventario crítico, censo</td></tr></table></div>`,
  readConcern: `<div class="tbl"><table><tr><th>Read concern</th><th>Qué garantiza</th><th>Latencia</th><th>Cuándo</th></tr>
    <tr><td><code>local</code></td><td>Lee del nodo (puede ver datos no replicados / stale)</td><td>Mínima</td><td>Feeds, métricas, dashboards</td></tr>
    <tr><td><code>majority</code></td><td>Solo datos confirmados por la mayoría de réplicas</td><td>Media</td><td>Pagos, pedidos</td></tr>
    <tr><td><code>linearizable</code></td><td>Siempre el último valor escrito (consistencia fuerte)</td><td>Alta</td><td>Transferencias, concurrencia estricta</td></tr>
    <tr><td><code>snapshot</code></td><td>Vista consistente en el momento de la transacción</td><td>Media</td><td>Transacciones multi-documento</td></tr></table></div>`,
  concurrency: `<div class="tbl"><table><tr><th>Estrategia</th><th>Mecanismo</th><th>Contención</th><th>Throughput</th><th>Complejidad</th><th>Ejemplo (diapos)</th></tr>
    <tr><td>Pesimista</td><td><code>SELECT … FOR UPDATE</code></td><td>Alta</td><td class="no">Bajo</td><td>Baja</td><td>Bancos, Bizum</td></tr>
    <tr><td>Optimista</td><td><code>UPDATE … WHERE version = @v</code></td><td>Baja-media</td><td class="yes">Alto</td><td>Media</td><td>Ticketmaster</td></tr>
    <tr><td>Mixto</td><td><code>UPDATE … WHERE reservado = false</code> (atómico)</td><td>Baja</td><td class="yes">Alto</td><td>Baja</td><td>Wallapop</td></tr>
    <tr><td>Soft Hold</td><td>Redis <code>SETNX</code> + <code>EXPIRE</code> (TTL)</td><td>Media</td><td class="yes">Alto</td><td>Alta</td><td>Booking, Airbnb</td></tr></table></div>`,
  embed: `<div class="tbl"><table><tr><th>Criterio</th><th>Embeber</th><th>Referenciar</th></tr>
    <tr><td>Relación</td><td>1:1 o 1:N con acceso conjunto</td><td>N:M o datos independientes</td></tr>
    <tr><td>¿Se consultan juntos?</td><td>Sí</td><td>No</td></tr>
    <tr><td>¿Se modifican juntos?</td><td>Sí (misma transacción)</td><td>No (transacciones separadas)</td></tr>
    <tr><td>Consistencia</td><td>Transaccional (una escritura)</td><td>Eventual (dos escrituras)</td></tr>
    <tr><td>Escalabilidad</td><td class="no">Límite 16 MB/doc (MongoDB)</td><td class="yes">Sin límite</td></tr>
    <tr><td>Consulta</td><td>Un solo documento, sin JOINs</td><td>Puede requerir JOINs / <code>$lookup</code></td></tr>
    <tr><td>Ejemplo</td><td>Dirección de usuario en pedido; Uber: viaje con conductor + pasajeros + ruta</td><td>Productos de un catálogo de millones; Uber: IDs de rutas → BD relacional</td></tr></table></div>`,
  cdcEtl: `<div class="tbl"><table><tr><th>Criterio</th><th>CDC (streaming)</th><th>ETL batch</th></tr>
    <tr><td>Latencia</td><td class="yes">Milisegundos / segundos</td><td class="no">Minutos / horas</td></tr>
    <tr><td>Volumen por ejecución</td><td>Deltas incrementales</td><td>Datasets completos</td></tr>
    <tr><td>Carga en la fuente</td><td class="yes">Baja (lee WAL / binlog)</td><td class="no">Alta (full scan)</td></tr>
    <tr><td>Complejidad</td><td>Alta (Kafka, conectores)</td><td>Media (Airflow, scripts)</td></tr>
    <tr><td>Consistencia</td><td>Casi en tiempo real</td><td>Punto en el tiempo</td></tr>
    <tr><td>Cuándo</td><td>Sincronización en tiempo real, Event Sourcing, CQRS</td><td>Reporting, análisis nocturno, data warehouse</td></tr></table></div>`,
  acidNeed: `<div class="tbl"><table><tr><th>Caso</th><th>¿ACID?</th><th>¿Por qué?</th></tr>
    <tr><td>Pagos y transferencias</td><td>${Y}</td><td>El dinero no puede aparecer o desaparecer</td></tr>
    <tr><td>Inventarios</td><td>${Y}</td><td>No puedes vender lo que ya no tienes</td></tr>
    <tr><td>Catálogo de productos</td><td>${N}</td><td>Un dato desactualizado 5 s no es crítico</td></tr>
    <tr><td>Redes sociales (likes)</td><td>${N}</td><td>Consistencia eventual aceptable</td></tr>
    <tr><td>Logs y métricas</td><td>${N}</td><td>Perder un evento es tolerable</td></tr>
    <tr><td>Sesiones de usuario</td><td>${N}</td><td>Redis con TTL es suficiente</td></tr></table></div>`,
  dbUse: `<div class="tbl"><table><tr><th>BD</th><th>Cuándo usarla</th><th>Ejemplo real</th></tr>
    <tr><td>Redis</td><td>Caché (&lt;1 ms), sesiones, rate limiting, colas</td><td>Twitter: timeline en caché</td></tr>
    <tr><td>MongoDB</td><td>Catálogos jerárquicos, esquema flexible; full-text, facetado</td><td>eBay: listings · Slack: búsqueda</td></tr>
    <tr><td>MySQL / PostgreSQL</td><td>Transacciones ACID, integridad referencial</td><td>Shopify: pedidos y pagos</td></tr>
    <tr><td>Cassandra</td><td>Escritura masiva, alta disponibilidad</td><td>Spotify: historial de reproducción</td></tr>
    <tr><td>Neo4j</td><td>Grafo social (recorridos de relaciones)</td><td>—</td></tr>
    <tr><td>InfluxDB / TimescaleDB</td><td>Series temporales</td><td>—</td></tr>
    <tr><td>Kafka</td><td>Log / cola de mensajes, throughput masivo</td><td>Netflix: canalización de eventos</td></tr></table></div>`
};

/* Places where the slides and the cheat sheet (or two slides) disagree */
T6.conflicts = [
  ['Fórmula de mayoría (quórum)', 'La chuleta escribe <code>Q = ⌈N/2⌉ + 1</code>. Para N=3 eso da 3 (= ALL), lo cual es incorrecto. La diapositiva T6.1 dice <b>N/2 + 1</b> con división entera: <b><code>Q = ⌊N/2⌋ + 1</code></b> → N=3 → 2, N=5 → 3. Usa esta.'],
  ['Ejemplos de concurrencia', 'Diapositivas T6.2: Bizum = <b>pesimista</b>, Ticketmaster = optimista, Wallapop = <b>mixto</b> (UPDATE WHERE atómico), Booking/Airbnb = <b>soft hold</b>. La chuleta dice Bizum = optimista + soft hold, Wallapop = optimista con retry y Booking = optimista + versionado/idempotencia, y define «mixta» como «pesimista para lo crítico + optimista para el resto». En un examen, usa la versión de las diapositivas y justifica.'],
  ['PACELC de Cassandra/DynamoDB', 'La tabla de la diapositiva T6.2 dice <b>PA/EL</b>. El árbol de la chuleta las etiqueta «PA/EC» en la rama de partición (y «PA/EL — Cassandra default» en la otra). Usa la tabla: Cassandra y DynamoDB = PA/EL, MongoDB = PC/EC, Redis Cluster = PC/EL.'],
  ['YouTube ID', 'Diapositiva T6.3: 64 bits <b>aleatorios</b> codificados en <b>Base64 URL-safe</b> (11 caracteres, 64¹¹ = 2⁶⁶). La chuleta dice que YouTube usa Snowflake internamente y codifica en <b>Base62</b>. Lo común a ambas: 11 caracteres URL-safe y no predecibles.'],
  ['Las «8 preguntas» de decisión', 'Las diapositivas (T6.3.3) y la chuleta (sección 9) traen <b>dos listas distintas</b> de 8 preguntas. Ambas aparecen en la estación de persistencia políglota.'],
  ['MongoDB y Raft', 'La tabla comparativa dice «elección interna (Raft)», pero el texto dice «protocolo de elección similar (basado en Bully, migrando a Raft)». Lo seguro: los replica sets eligen el primario automáticamente mediante votación por mayoría.']
];

/* Official self-assessment exercises (Ejercicios_T6_Distribucion.pdf) */
T6.official = {
  test: [
    { q: '1. ¿Qué tipo de particionado distribuye los datos por rangos de valores de la shard key?', o: ['Hash partitioning', 'Range partitioning', 'Directory partitioning', 'Round-robin partitioning'], a: 1, st: 'particionado', why: 'Range = intervalos [min, max) de la shard key.' },
    { q: '2. En el teorema CAP, ¿qué propiedad garantiza que cada petición reciba una respuesta?', o: ['Consistencia', 'Disponibilidad', 'Tolerancia a particiones', 'Atomicidad'], a: 1, st: 'cap', why: 'Availability: cada petición recibe una respuesta (aunque pueda ser stale). Atomicidad es ACID, no CAP.' },
    { q: '3. ¿Qué sistema usa replicación peer-to-peer sin nodo primario?', o: ['Redis', 'MySQL', 'Cassandra', 'PostgreSQL'], a: 2, st: 'replicacion', why: 'Cassandra: todos los nodos son iguales y cualquiera acepta lecturas y escrituras.' },
    { q: '4. Si W=2, R=2 y N=3, ¿qué consistencia garantiza la fórmula W + R > N?', o: ['Consistencia eventual', 'Consistencia fuerte', 'Consistencia causal', 'No garantiza ninguna'], a: 1, st: 'quorum', why: '2+2 = 4 > 3 → los conjuntos de escritura y lectura se solapan en ≥1 réplica → fuerte.' },
    { q: '5. ¿Qué estrategia de concurrencia usa SELECT FOR UPDATE?', o: ['Optimista', 'Pesimista', 'Mixta', 'Soft Hold'], a: 1, st: 'concurrencia', why: 'Bloquea la fila desde que se lee hasta el COMMIT: bloqueo previo = pesimista.' },
    { q: '6. ¿Cuál es la principal desventaja de usar hash partitioning?', o: ['Crea hotspots', 'No permite consultas por rango', 'Requiere un directorio centralizado', 'Solo funciona con Redis'], a: 1, st: 'particionado', why: 'El hash dispersa claves contiguas → un rango toca todos los shards. Los hotspots son el problema del range.' },
    { q: '7. ¿Qué tipo de ID genera Twitter/Snowflake?', o: ['UUID v4 aleatorio', 'ID de 64 bits ordenable cronológicamente', 'AUTO_INCREMENT secuencial', 'ULID de 26 caracteres'], a: 1, st: 'ids', why: '1 bit signo + 41 timestamp + 10 worker + 12 secuencia = 64 bits, ordenable por tiempo.' },
    { q: '8. ¿Qué patrón separa las operaciones de escritura de las de lectura?', o: ['CDC', 'CQRS', 'Data Gateway', 'Vistas materializadas'], a: 1, st: 'cqrs', why: 'Command Query Responsibility Segregation. CDC solo sincroniza.' },
    { q: '9. ¿Cuál es la shard key ideal?', o: ['Un campo con solo 3 valores posibles', 'Un UUID con cardinalidad alta y distribución uniforme', 'La fecha de creación del registro', 'Un campo booleano'], a: 1, st: 'particionado', why: 'Alta cardinalidad + distribución uniforme. La fecha es monótona → hotspot.' },
    { q: '10. ¿Qué propiedad define la consistencia eventual según Werner Vogels?', o: ['Las escrituras siempre son síncronas', 'Si no hay nuevas actualizaciones, las réplicas convergen al mismo valor', 'Todos los nodos siempre ven los mismos datos', 'Las lecturas siempre retornan el último valor escrito'], a: 1, st: 'niveles', why: 'Vogels (2009): sin nuevas escrituras, todas las réplicas convergen. No dice CUÁNDO. (c) y (d) describen consistencia fuerte.' }
  ],
  open: [
    { q: '11. Explica la diferencia entre escalado vertical y horizontal. Proporciona un ejemplo de cada uno.', st: 'particionado', a: `<ul><li><b>Vertical (scale-up):</b> más CPU/RAM/disco en <i>un</i> nodo. Complejidad baja, pero coste lineal → exponencial y límite físico del hardware. <i>Ej.:</i> subir el servidor de 16 GB a 64 GB de RAM.</li><li><b>Horizontal (scale-out):</b> añadir más nodos baratos (arquitectura shared-nothing: cada nodo con su CPU, RAM y disco). Coste lineal y límite prácticamente ilimitado, pero complejidad alta por la coordinación distribuida. <i>Ej.:</i> pasar de 3 a 30 nodos en un clúster de Cassandra o Redis Cluster.</li><li>El escalado horizontal también aporta disponibilidad (si un nodo cae, los demás siguen) y menor latencia geográfica.</li></ul>` },
    { q: '12. Describe las tres estrategias de particionado (range, hash, directorio) con sus ventajas e inconvenientes.', st: 'particionado', a: `<ul><li><b>Range:</b> cada shard cubre un intervalo de la shard key. ✔ consultas por rango eficientes y orden preservado. ✘ hotspots: con claves crecientes (fechas, IDs) todas las escrituras van al último rango.</li><li><b>Hash:</b> <code>shard = hash(key) % n</code> (Redis: CRC16(key) % 16384 slots). ✔ distribución uniforme. ✘ las consultas por rango son imposibles (scatter-gather a todos los shards), y con <code>% N</code> cambiar N obliga a rehashear todo. El hash consistente lo mitiga: solo se mueve ~1/N de las claves.</li><li><b>Directorio:</b> una tabla central de lookup key → shard. ✔ flexibilidad máxima: puedes mover claves sin rehash. ✘ punto único de fallo y cuello de botella (latencia extra). Se mitiga replicando el directorio con consenso (ZooKeeper, etcd). Ej.: Couchbase vBuckets.</li></ul>` },
    { q: '13. ¿Qué es un sistema AP en el teorema CAP? Enumera dos bases de datos que sean AP y justifica por qué.', st: 'cap', a: `<ul><li>Como las particiones de red son inevitables (P es innegociable), un sistema <b>AP</b> elige <b>disponibilidad</b>: durante una partición todos los nodos siguen respondiendo y aceptando escrituras, aunque puedan devolver datos desactualizados. Después convergen: consistencia eventual.</li><li><b>Cassandra:</b> es peer-to-peer sin primario, cualquier nodo acepta escrituras, detecta fallos con gossip y la consistencia es configurable por operación (ONE / QUORUM / ALL). PACELC: PA/EL. Uber la usa porque prefiere un precio desfasado 2 s a que la app no cargue.</li><li><b>DynamoDB / Dynamo:</b> cada nodo sigue aceptando escrituras durante la partición y los conflictos se reconcilian con vector clocks. Amazon prefiere poder vender siempre (carrito de la compra) a tener consistencia perfecta.</li></ul>` },
    { q: '14. Explica la diferencia entre replicación síncrona y asíncrona. ¿Cuándo usarías cada una?', st: 'replicacion', a: `<ul><li><b>Síncrona:</b> el primario espera el ACK de las réplicas antes de confirmar al cliente. Consistencia fuerte y riesgo de pérdida bajo, pero latencia alta. Úsala para datos financieros y transacciones críticas.</li><li><b>Asíncrona:</b> confirma de inmediato y las réplicas se actualizan después. Latencia baja y consistencia eventual, pero si el primario cae antes de replicar se pierden escrituras. Úsala para logs, métricas, catálogos y feeds. Ej.: Spotify con su catálogo, donde la versión síncrona añadiría latencia sin aportar valor.</li><li><b>Semi-síncrona:</b> espera a ≥1 réplica y el resto va en asíncrono. Es un compromiso (MySQL semi-sync).</li></ul>` },
    { q: '15. Describe las 4 estrategias de control de concurrencia (pesimista, optimista, mixta, soft hold) con un caso de uso para cada una.', st: 'concurrencia', a: `<ul><li><b>Pesimista:</b> <code>SELECT … FOR UPDATE</code> bloquea la fila hasta el COMMIT y los demás esperan. Para alta contención y datos críticos. <i>Bizum/bancos:</i> nunca hay doble gasto.</li><li><b>Optimista:</b> no bloquea. Escribe con <code>UPDATE … SET version = version+1 WHERE id = ? AND version = @v</code>; si se afectan 0 filas, otro proceso ganó → 409 y reintento con backoff. Para baja contención y mucho tráfico. <i>Ticketmaster:</i> 500.000 usuarios para 50.000 entradas.</li><li><b>Mixta:</b> una sola sentencia atómica <code>UPDATE … WHERE id = 100 AND reservado = false</code>, sin BEGIN/COMMIT ni SELECT previo. Si devuelve 1 fila, reservado; si devuelve 0, ya lo tenía otro. <i>Wallapop</i> (un artículo, pocos compradores).</li><li><b>Soft hold:</b> reserva temporal con TTL en Redis (<code>SETNX</code> + <code>EXPIRE 900</code>) que se libera sola si no se paga. <i>Booking/Airbnb.</i></li></ul><p class="small">(La chuleta asigna los ejemplos de otra forma; ver «Ojo» en la estación.)</p>` },
    { q: '16. ¿Por qué AUTO_INCREMENT no funciona en sistemas distribuidos? Describe 3 alternativas.', st: 'ids', a: `<ul><li>Problemas: (1) un solo nodo genera los IDs → punto único de fallo y cuello de botella; (2) los IDs son secuenciales → hotspot en el nodo generador y en el último shard; (3) son predecibles → problema de seguridad.</li><li><b>Snowflake</b> (Twitter, Discord): 64 bits = 1 signo + 41 timestamp en ms (~69 años) + 10 worker (1024 nodos) + 12 secuencia (4096 IDs/ms por worker). Es ordenable por tiempo y cada nodo lo genera sin coordinarse con los demás.</li><li><b>UUID v7:</b> 128 bits con un timestamp en los primeros 48 → ordenable y distribuido, pero no compacto. (UUID v4 es aleatorio y no ordenable.)</li><li><b>Redis INCR / INCRBY:</b> contador atómico para secuencias de negocio. <code>INCRBY seq 100</code> reserva lotes de IDs.</li></ul>` },
    { q: '17. Explica qué es la persistencia políglota y por qué Netflix usa 4+ bases de datos diferentes.', st: 'poliglota', a: `<ul><li>La <b>persistencia políglota</b> consiste en usar varias tecnologías de BD en una misma aplicación, cada una para el patrón de acceso en el que es mejor: no usar una sola BD para todo.</li><li><b>Netflix:</b> MySQL para usuarios y transacciones (ACID), Cassandra para el historial de reproducción (escritura masiva, AP), Redis para la caché de sesiones y recomendaciones (&lt;1 ms) y Kafka para la canalización de eventos.</li><li>Por qué: ninguna BD es óptima a la vez en transacciones, escritura masiva, latencia y búsqueda. El precio es más complejidad y la necesidad de sincronizar los datos (CDC, CQRS, Data Gateway).</li></ul>` },
    { q: '18. ¿Qué es CQRS y por qué Slack escribe en MySQL pero lee de MongoDB?', st: 'cqrs', a: `<ul><li><b>CQRS:</b> separar el modelo y la BD de escritura (Command) del modelo de lectura (Query), sincronizados mediante CDC/Kafka. Las necesidades son opuestas: la escritura pide integridad y ACID, la lectura pide velocidad y flexibilidad.</li><li><b>Slack:</b> escribe los mensajes en MySQL (normalizado, integridad) y los lee de un modelo desnormalizado optimizado para búsqueda (MongoDB/Elasticsearch): sin JOINs y con búsqueda full-text. Un Data Gateway enruta las escrituras a MySQL y las lecturas al modelo de lectura.</li><li>Coste: dos esquemas, un retraso eventual de 1–5 s e infraestructura adicional (Kafka, Debezium).</li></ul>` },
    { q: '19. Explica la diferencia entre CDC y ETL batch. ¿Cuándo usarías cada uno?', st: 'cdc', a: `<ul><li><b>CDC:</b> lee el log de transacciones (binlog de MySQL, WAL de PostgreSQL, Change Streams/oplog de MongoDB) y propaga cada cambio en tiempo real (Debezium → Kafka). Latencia de ms–s, deltas incrementales y carga baja en la fuente, pero complejidad alta.</li><li><b>ETL batch:</b> consultas periódicas (full scan) que mueven datasets completos. Latencia de minutos u horas y carga alta en la fuente, pero complejidad media (Airflow, scripts).</li><li>CDC → sincronización en tiempo real entre BDs, caché y búsqueda (Shopify: MySQL → Elasticsearch + Redis en &lt;1 s), CQRS, event sourcing. ETL → reporting, análisis nocturno, data warehouse.</li></ul>` },
    { q: '20. Diseña la arquitectura políglota de un sistema de reservas de hoteles: catálogo, reservas, pagos, disponibilidad en tiempo real y caché.', st: 'poliglota', a: `<ul><li><b>Catálogo</b> (hoteles, habitaciones, fotos, servicios) → <b>MongoDB</b>: documentos jerárquicos con esquema flexible y búsqueda full-text/facetas. Embeber las habitaciones en el hotel.</li><li><b>Reservas</b> → <b>MySQL/PostgreSQL</b> (ACID): no puedes vender dos veces la misma habitación. Usar <code>UPDATE … WHERE disponible = true</code> atómico o concurrencia optimista.</li><li><b>Pagos</b> → <b>MySQL/PostgreSQL</b> con transacción ACID: el dinero no puede aparecer ni desaparecer.</li><li><b>Disponibilidad en tiempo real</b> → <b>Redis</b> con soft hold <code>SETNX reserva:hab:42 … + EXPIRE 900</code> mientras el usuario paga, para que la habitación se libere sola.</li><li><b>Caché</b> (resultados de búsqueda, sesiones) → <b>Redis</b> con TTL (cache-aside), &lt;1 ms.</li><li>Extra: auditoría y logs → Cassandra (escritura masiva). Sincronizar MySQL → MongoDB/Redis con <b>CDC</b> (Debezium + Kafka) aplicando <b>CQRS</b> (se escribe en SQL y se lee de MongoDB), con un <b>Data Gateway</b> como API única. Consistencia fuerte para reserva y pago; eventual para catálogo y reseñas.</li></ul>` }
  ]
};
