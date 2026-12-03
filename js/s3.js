'use strict';
/* ===== Sesión 3 — Modelado y persistencia políglota (T6.3) ===== */

/* ---------------- 3.1 SQL vs NoSQL ---------------- */
T6.stations.push({
  id: 'sqlnosql', s: 3, title: 'SQL vs NoSQL: normalizar, embeber o referenciar', nodes: ['SQL vs NoSQL'], src: 'T6.3.1',
  one: 'SQL normaliza (3NF) y reconstruye con JOINs. NoSQL modela por patrón de acceso: embebe lo que siempre se lee junto y referencia lo compartido o lo grande.',
  oneSub: '«Normalisation removes redundancy but complicates queries; denormalisation simplifies queries but you must keep it in sync.» (Fowler)',
  body: () => `<div class="sim" data-sim="model"><div class="sim-ctrl">${segHTML('m', [['sql', 'SQL normalizado'], ['emb', 'NoSQL: embeber'], ['ref', 'NoSQL: referenciar']], 'sql')}</div>
    <div class="grid2" style="align-items:start"><div class="mv"></div><pre class="code"></pre></div><div class="cap"></div></div>
  <div class="blk"><h4>Embeber vs referenciar</h4>${T6.tables.embed}</div>
  <div class="blk">${dragSortHTML([
    ['Dirección de envío dentro del pedido', 'Embeber'], ['Productos de un catálogo de millones dentro de cada pedido', 'Referenciar'],
    ['Viaje de Uber con conductor, pasajeros y ruta', 'Embeber'], ['Comentarios ilimitados de un post viral (riesgo de superar 16 MB)', 'Referenciar'],
    ['Variantes (talla/color) de un producto en Shopify', 'Embeber'], ['Autores compartidos por muchos libros (N:M)', 'Referenciar']], ['Embeber', 'Referenciar'], '¿Embeber o referenciar? Arrastra cada caso')}</div>
  <div class="case"><b>Uber/Shopify:</b> Uber empezó con documentos embebidos en MongoDB y, al cruzar viajes con pagos y conductores, pasó a un modelo <b>híbrido</b>: embebe lo que viaja junto (viaje + ubicaciones) y referencia lo compartido (conductores, vehículos). Shopify embebe las variantes en el producto y referencia los productos desde los pedidos.
    <p class="tiny" style="margin:8px 0 0">Esquemas ilustrativos para ver la idea, no los reales de Uber o Shopify.</p>
    <div class="grid2" style="align-items:start">
      <div><h5>Uber: antes (todo embebido)</h5>
<pre><span class="c">// viajes</span>
{
  _id: ObjectId("…v1"),
<span class="hl">  conductor: { nombre: "Luis", valoracion: 4.8,</span>
<span class="hl">               coche: "Toyota Prius 1234-KLM" },</span>
  ruta: [ { lat: 40.33, lng: -3.77 }, … ]
}
<span class="c">// ✘ Luis cambia de coche → hay que actualizar</span>
<span class="c">//   sus miles de viajes (dato duplicado)</span></pre>
        <h5>Uber: después (híbrido)</h5>
<pre><span class="c">// viajes</span>
{
  _id: ObjectId("…v1"),
<span class="hl">  conductor_id: ObjectId("…c7"), <span class="c">// REFERENCIA</span></span>
<span class="hl">  vehiculo_id:  ObjectId("…h3"), <span class="c">// REFERENCIA</span></span>
<span class="hl">  ruta: [                        <span class="c">// EMBEBIDO</span></span>
    { lat: 40.33, lng: -3.77, t: "10:02" },
    { lat: 40.42, lng: -3.70, t: "10:21" }
  ],
  precio: { base: 12.5, multiplicador: 1.3 }
}
<span class="c">// solo el viaje: 1 find, sin JOIN</span>
db.viajes.findOne({ _id: ObjectId("…v1") })
<span class="c">// con el conductor: + $lookup (≈ JOIN)</span>
db.viajes.aggregate([
  { $match: { _id: ObjectId("…v1") } },
<span class="hl">  { $lookup: { from: "conductores",</span>
<span class="hl">      localField: "conductor_id",</span>
      foreignField: "_id", as: "conductor" } }
])</pre></div>
      <div><h5>Shopify: producto (variantes embebidas)</h5>
<pre><span class="c">// productos</span>
{
  _id: ObjectId("…p1"),
  titulo: "Camiseta básica",
<span class="hl">  variantes: [                   <span class="c">// EMBEBIDO</span></span>
    { sku: "CAM-S-NEG", talla: "S", color: "negro",
      precio: 15, stock: 40 },
    { sku: "CAM-M-NEG", talla: "M", color: "negro",
      precio: 15, stock: 12 }
  ]
}
<span class="c">// una variante solo existe dentro de su producto</span>
<span class="c">// y la ficha las muestra todas: 1 find</span></pre>
        <h5>Shopify: pedido (producto referenciado)</h5>
<pre><span class="c">// pedidos</span>
{
  _id: ObjectId("…o9"),
<span class="hl">  cliente_id: ObjectId("…u3"),   <span class="c">// REFERENCIA</span></span>
  lineas: [
<span class="hl">    { producto_id: ObjectId("…p1"), <span class="c">// REFERENCIA</span></span>
      sku: "CAM-M-NEG", cantidad: 2,
<span class="hl">      precio_unitario: 15 }      <span class="c">// copia</span></span>
  ]
}
<span class="c">// el producto vive en el catálogo y lo usan miles</span>
<span class="c">// de pedidos → referencia. El precio se copia a</span>
<span class="c">// propósito: el pedido guarda el del momento de</span>
<span class="c">// la compra (desnormalización intencionada)</span></pre></div>
    </div></div>`,
  mount(root) {
    const sim = $('[data-sim=model]', root);
    const box = (t, f, c) => `<div class="kc" style="margin-bottom:6px;${c ? `border-left:4px solid ${c}` : ''}"><h5 class="mono">${t}</h5><p class="mono small">${f}</p></div>`;
    const V = {
      sql: { v: box('usuarios', 'id · nombre · email', 'var(--blue)') + box('pedidos', 'id · usuario_id (FK) · fecha · total', 'var(--blue)') + box('pedido_items', 'pedido_id (FK) · producto_id (FK) · cantidad', 'var(--blue)') + box('productos', 'id · nombre · precio', 'var(--blue)'),
        code: `SELECT p.id, u.nombre, p.fecha, p.total\nFROM pedidos p\nJOIN usuarios u ON p.usuario_id = u.id\nWHERE p.id = 12345;\n-- + JOIN pedido_items + JOIN productos`,
        cap: '<b>3NF:</b> sin redundancia (cada dato vive en un solo sitio). Leer el pedido completo exige <b>3 JOINs</b>. Es ideal para integridad y escrituras (ACID).' },
      emb: { v: box('pedidos  (1 documento)', '{ _id, fecha, total,<br>&nbsp; usuario: { nombre: "Ana", email },<br>&nbsp; items: [ {producto:"Camiseta", cantidad:2, precio:15},<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {producto:"Pantalón", cantidad:1, precio:30} ] }', 'var(--ok)'),
        code: `db.pedidos.insertOne({\n  usuario: { nombre: "Ana", email: "ana@ej.com" },\n  fecha: ISODate(),\n  items: [ { producto: "Camiseta", cantidad: 2, precio: 15 },\n           { producto: "Pantalón", cantidad: 1, precio: 30 } ]\n})\n// leer: 1 solo find, sin JOINs`,
        cap: '<b>Embeber:</b> todo en un documento, así que un solo <code>find</code> lo devuelve (lectura rapidísima) y se escribe en una sola operación atómica. ✘ duplicas datos del usuario, hay límite de 16 MB y es difícil actualizar lo compartido.' },
      ref: { v: box('pedidos', '{ _id, usuario_id: ObjectId(…), fecha,<br>&nbsp; items: [ { producto_id: ObjectId(…), cantidad: 2, precio: 15 } ] }', 'var(--s2)') + box('usuarios', '{ _id, nombre, email }', 'var(--s2)') + box('productos', '{ _id, nombre, precio, … }', 'var(--s2)'),
        code: `db.pedidos.insertOne({\n  usuario_id: ObjectId("..."),\n  fecha: ISODate(),\n  items: [ { producto_id: ObjectId("..."), cantidad: 2, precio: 15 } ]\n})\n// leer: find + $lookup (≈ JOIN)`,
        cap: '<b>Referenciar:</b> guardas IDs, igual que las FK en SQL. ✔ flexible, sin duplicar, sin límite de tamaño, bueno para datos compartidos o N:M. ✘ hace falta <code>$lookup</code> y son dos escrituras (consistencia eventual entre documentos).' }
    };
    const draw = k => { $('.mv', sim).innerHTML = V[k].v; $('.code', sim).textContent = V[k].code; $('.cap', sim).innerHTML = V[k].cap; };
    onSeg(sim, 'm', draw); draw('sql');
  },
  chuleta: [
    ['SQL', 'Normalización (3NF) → sin redundancia → consultas con JOINs'],
    ['NoSQL', 'Agregados: embeber o referenciar según el <b>patrón de acceso</b>'],
    ['Embeber si…', 'Se consultan juntos · se modifican juntos (misma transacción) · 1:1 o 1:N acotado · ej.: dirección en pedido'],
    ['Referenciar si…', 'N:M · datos compartidos o independientes · riesgo de superar <b>16 MB</b> · ej.: productos de un catálogo de millones'],
    ['Consistencia', 'Embeber = una escritura (transaccional) · Referenciar = dos escrituras (eventual)'],
    ['Uber', 'Viaje embebido (conductor + pasajeros + ruta); rutas de alto nivel referenciadas a una BD relacional'],
    ['Fowler', 'La normalización elimina redundancia pero complica las consultas; la desnormalización las simplifica pero hay que mantenerla sincronizada']
  ],
  quiz: [
    { q: 'Un documento de pedido embebe al cliente completo. El cliente cambia su email. ¿Qué problema aparece?', o: ['Ninguno', 'Hay que actualizar el email en todos los pedidos donde está duplicado (la desnormalización hay que mantenerla sincronizada)', 'Supera 16 MB', 'Se pierde la atomicidad'], a: 1, why: 'Es el coste de duplicar. Si el dato es compartido y cambia, mejor referenciarlo.' },
    { q: '¿Qué límite de MongoDB te empuja a <b>referenciar</b> colecciones que crecen sin límite?', o: ['1 MB por colección', '16 MB por documento', '100 campos por documento', '4096 índices'], a: 1, why: 'Un array ilimitado embebido acabaría superando los 16 MB por documento.' }
  ]
});

/* ---------------- 3.2 Persistencia políglota ---------------- */
T6.stations.push({
  id: 'poliglota', s: 3, title: 'Persistencia políglota y framework de decisión', nodes: ['Persistencia políglota'], src: 'T6.3.2 – T6.3.3',
  one: 'Usa la base de datos adecuada para cada problema dentro de la misma aplicación, no una sola para todo. Pero cada tecnología tiene que resolver un problema concreto.',
  oneSub: '«Polyglot persistence isn\'t a fad, it\'s pragmatism. Each piece of data has an optimal access pattern.» (Fowler)',
  body: () => `<div class="sim" data-sim="arch"><div class="flow" style="justify-content:center">
      <div class="fbox app" style="min-width:110px"><b>Aplicación</b><small>una clase, 4 BDs</small><button class="btn sm pri" data-a="flow" style="margin-top:6px">▶ Flujo</button></div><span class="farrow">⇉</span>
      <div class="grid2" style="grid-template-columns:repeat(2,minmax(140px,1fr));gap:8px;flex:1;max-width:520px">
        <button class="fbox" data-db="redis"><b>Redis</b><small>caché &lt;1 ms · sesiones · rate limiting</small></button>
        <button class="fbox" data-db="mongo"><b>MongoDB</b><small>catálogo · documentos · búsqueda</small></button>
        <button class="fbox" data-db="mysql"><b>MySQL</b><small>pedidos · pagos (ACID)</small></button>
        <button class="fbox" data-db="cass"><b>Cassandra</b><small>logs · historial (escritura masiva)</small></button></div></div>
    <div class="cap">Haz clic en una BD. Flujo de la diapositiva: 1) buscar el producto en <b>MongoDB</b> → 2) si está en caché, servirlo desde <b>Redis</b> (&lt;1 ms) → 3) crear el pedido en <b>MySQL</b> (ACID) → 4) registrar la auditoría en <b>Cassandra</b>.</div></div>
  <div class="blk"><h4>Árbol de decisión</h4><div class="sim" data-sim="tree"><div class="trail"></div><div class="tq"></div></div></div>
  <div class="grid2 blk">
    <div class="card"><h4>8 preguntas (diapositivas)</h4><div class="tbl"><table><tr><th>#</th><th>Pregunta</th><th>Sí →</th><th>No →</th></tr>
      ${[['¿Esquema conocido y estable?', 'SQL', 'MongoDB'], ['¿Transacciones ACID?', 'MySQL', 'Redis / Cassandra'], ['¿Crecimiento predecible?', 'SQL (vertical)', 'NoSQL (horizontal)'], ['¿Consultas de rango complejas (JOIN, GROUP BY)?', 'SQL', 'MongoDB'], ['¿Escritura masiva (&gt;10k ops/s)?', 'Cassandra o Redis', 'SQL puede servir'], ['¿Latencia &lt;1 ms?', 'Redis', 'Cualquier otra'], ['¿Modelo jerárquico?', 'MongoDB (embebidos)', 'SQL tablas planas'], ['¿Disponibilidad &gt;99,99 %?', 'Cassandra (AP)', 'MySQL (CP + réplicas)']].map((r, i) => `<tr><td>${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div></div>
    <div class="card"><h4>8 preguntas (chuleta)</h4><ol class="small" style="margin:0;padding-left:20px;line-height:1.8">
      <li>¿Patrón de acceso principal? (key-value, documento, grafo, columna, relación)</li><li>¿Nivel de consistencia? (fuerte, eventual, causal)</li><li>¿Volumen de datos? (GB, TB, PB)</li><li>¿Tasa de lecturas/escrituras? (QPS)</li><li>¿Transacciones ACID? (sí → RDBMS)</li><li>¿Latencia aceptable? (ms, s)</li><li>¿Escalado? (vertical / horizontal)</li><li>¿Tolerancia a fallos? (RPO, RTO)</li></ol></div></div>
  <div class="blk">${dragSortHTML([
    ['E-commerce: catálogo', 'MongoDB'], ['E-commerce: pedidos', 'MySQL'], ['Feed de red social', 'Cassandra'], ['Sesión de usuario', 'Redis'],
    ['Búsqueda de productos (full-text, facetas)', 'Elasticsearch'], ['Sensores IoT (time-series, alta escritura)', 'Cassandra'], ['Analítica / reporting', 'PostgreSQL + Columnstore']],
    ['MongoDB', 'MySQL', 'Cassandra', 'Redis', 'Elasticsearch', 'PostgreSQL + Columnstore'], 'Caso de uso → tecnología: arrastra')}</div>
  <div class="blk">${T6.tables.dbUse}</div>
  <div class="case"><b>Netflix</b>, el ejemplo paradigmático: MySQL (usuarios, transacciones), Cassandra (historial de reproducción), Redis (caché de sesiones y recomendaciones) y Kafka (eventos). · <b>Expedia:</b> 70 % lecturas de catálogo (MongoDB), 20 % búsqueda de hoteles (Elasticsearch), 10 % reservas (MySQL) → cada componente escala por separado.</div>`,
  mount(root) {
    const ar = $('[data-sim=arch]', root);
    const T = { redis: '<b>Redis</b> — caché con TTL (5 min), sesiones, rate limiting, colas. Latencia &lt;1 ms. Ej.: Twitter guarda el timeline en caché.', mongo: '<b>MongoDB</b> — catálogos jerárquicos con esquema flexible y búsqueda full-text/facetada. Ej.: eBay (listings), Slack (búsqueda).', mysql: '<b>MySQL</b> — transacciones ACID e integridad referencial: pedidos y pagos. Ej.: Shopify.', cass: '<b>Cassandra</b> — escritura masiva y alta disponibilidad: logs, auditoría, historial. Ej.: Spotify (historial de reproducción).' };
    const app = $('.app', ar); let run = 0;
    const pick = db => { const b = $(`[data-db=${db}]`, ar); $$('[data-db]', ar).forEach(x => x.classList.toggle('on', x === b)); return b; };
    ar.addEventListener('click', async e => {
      if (e.target.closest('[data-a=flow]')) { const my = ++run;
        const F = [['mongo', '1) Buscar el producto → <b>MongoDB</b> (catálogo).', 'find'], ['redis', '2) ¿Está en caché? → <b>Redis</b> (&lt;1 ms).', 'GET'], ['mysql', '3) Crear el pedido → <b>MySQL</b> (transacción ACID).', 'INSERT'], ['cass', '4) Registrar la auditoría → <b>Cassandra</b> (escritura masiva).', 'log']];
        for (const [db, t, lbl] of F) { if (my !== run) return; const b = pick(db); $('.cap', ar).innerHTML = t; await travel(app, b, { label: lbl, ms: 700 }); await wait(350); }
        if (my === run) { sfx('win'); $('.cap', ar).innerHTML = '✓ Una sola petición del usuario ha usado <b>4 BDs</b>, cada una para lo que mejor hace: eso es persistencia políglota.'; } return; }
      const b = e.target.closest('[data-db]'); if (!b) return; run++; pick(b.dataset.db); $('.cap', ar).innerHTML = T[b.dataset.db]; travel(app, b, { ms: 550 }); });

    const tr = $('[data-sim=tree]', root);
    const Q = [['¿Necesitas transacciones ACID?', 'MySQL / PostgreSQL'], ['¿Caché con latencia &lt;1 ms?', 'Redis'], ['¿Escritura masiva?', 'Cassandra'], ['¿Búsqueda full-text?', 'MongoDB'], ['¿Catálogo jerárquico?', 'MongoDB']];
    let i = 0, path = [];
    const draw = () => {
      $('.trail', tr).innerHTML = path.map(p => `<span class="pill">${p}</span>`).join('');
      if (i === -1) return;
      $('.tq', tr).innerHTML = `<div class="tree-q pop">${Q[i][0]}</div><div class="yn"><button class="btn pri" data-y="1">Sí</button><button class="btn" data-y="0">No</button></div>`;
    };
    const result = db => { i = -1; sfx('win'); $('.tq', tr).innerHTML = `<div class="tiny">Recomendación</div><div class="result-db pop">${db}</div><button class="btn sm" data-r style="margin-top:8px">⟲ Otra vez</button>`; };
    tr.addEventListener('click', e => {
      if (e.target.closest('[data-r]')) { i = 0; path = []; return draw(); }
      const b = e.target.closest('[data-y]'); if (!b) return; const y = b.dataset.y === '1'; sfx(y ? 'pop' : 'tick');
      path.push(Q[i][0].replace(/¿|\?/g, '') + (y ? ' → sí' : ' → no'));
      if (y) { draw(); return result(Q[i][1]); }
      i++; if (i >= Q.length) { draw(); return result('MySQL (por defecto)'); }
      draw();
    });
    draw();
  },
  chuleta: [
    ['Definición', 'Usar <b>varias tecnologías de BD</b> en una misma app, cada una para lo que mejor hace'],
    ['Redis', 'Caché &lt;1 ms, sesiones, rate limiting, colas'],
    ['MongoDB', 'Catálogos jerárquicos, esquema flexible, full-text/facetado'],
    ['MySQL / PostgreSQL', 'Transacciones ACID, integridad referencial (pedidos, pagos)'],
    ['Cassandra', 'Escritura masiva, alta disponibilidad (logs, historial, IoT, feeds)'],
    ['Árbol', 'ACID → MySQL · &lt;1 ms → Redis · escritura masiva → Cassandra · full-text → MongoDB · jerárquico → MongoDB · si no → MySQL'],
    ['Netflix', 'MySQL (usuarios/transacciones) + Cassandra (historial) + Redis (caché) + Kafka (eventos)'],
    ['Expedia', '70 % catálogo (MongoDB) · 20 % búsqueda (Elasticsearch) · 10 % reservas (MySQL)'],
    ['Regla práctica', 'No uses 10 tecnologías porque sí: cada una debe resolver un problema concreto']
  ],
  warn: 'Las diapositivas (T6.3.3) y la chuleta (§9) traen <b>dos listas distintas</b> de «8 preguntas». Arriba tienes las dos. Si preguntan «criterios de decisión», mezcla los de ambas: ACID, latencia, volumen y escritura, consistencia, esquema y jerarquía, disponibilidad.',
  quiz: [
    { q: 'Necesitas &lt;1 ms de latencia para sesiones con caducidad automática. ¿Qué BD?', o: ['Cassandra', 'MongoDB', 'Redis', 'MySQL'], a: 2, why: 'Key-value en memoria con TTL nativo.' },
    { q: 'Historial de reproducción: millones de escrituras por segundo y alta disponibilidad. ¿Qué BD?', o: ['MySQL', 'Cassandra', 'Redis', 'Neo4j'], a: 1, why: 'Escritura masiva + AP → Cassandra (Spotify, Netflix).' },
    { q: 'Proyecto de 5 personas: ¿cuándo sería excesiva la persistencia políglota?', o: ['Nunca', 'Cuando añades BDs que no resuelven un problema concreto: cada una suma operación, monitorización, backups y sincronización', 'Siempre que haya más de una BD', 'Cuando usas Redis'], a: 1, why: 'Diapositiva: «no uses 10 tecnologías porque sí». Empieza con lo mínimo (p. ej. SQL + Redis).' }
  ]
});

/* ---------------- 3.3 CQRS + Event Sourcing ---------------- */
T6.stations.push({
  id: 'cqrs', s: 3, title: 'CQRS y Event Sourcing', nodes: ['CQRS', 'Event Sourcing'], src: 'T6.3.5',
  one: 'CQRS separa el modelo de escritura (normalizado, ACID) del de lectura (desnormalizado, rápido). Event Sourcing guarda la secuencia de eventos en lugar del estado actual.',
  oneSub: 'Restaurant: kitchen (writes) and dining room (reads) are separate; Kafka is the corridor. Event sourcing = a bank statement, not just a balance.',
  body: () => `<div class="sim" data-sim="cqrs"><div class="sim-ctrl"><button class="btn sm pri" data-a="cmd">✍ Command: crear pedido</button><button class="btn sm" data-a="qry">👁 Query: ver mis pedidos</button>
      <span class="lbl">Animación:</span><button class="btn sm" data-a="pause">⏸ Pausar</button><button class="btn sm" data-a="step" disabled>Paso ▶</button><button class="btn sm" data-a="reset">⟲ Reiniciar contadores</button></div>
    <div class="flow"><div class="fbox" data-b="c">Command<small>CreateOrder</small></div><span class="farrow" data-b="a1">→</span>
      <div class="fbox" data-b="w">MySQL<small>escritura · normalizado · ACID</small></div><span class="farrow" data-b="a2">→</span>
      <div class="fbox" data-b="k">CDC / Kafka<small>propagación (1–5 s)</small></div><span class="farrow" data-b="a3">→</span>
      <div class="fbox" data-b="r">MongoDB<small>lectura · desnormalizado</small></div><span class="farrow" data-b="a4">←</span>
      <div class="fbox" data-b="q">Query<small>find, sin JOINs</small></div></div>
    <div class="grid3" style="margin-top:10px"><div class="stat"><span class="tiny">pedidos en el modelo de escritura</span><span class="big-num wc">0</span></div><div class="stat"><span class="tiny">pedidos en el modelo de lectura</span><span class="big-num rc">0</span></div><div class="stat"><span class="tiny">lectura</span><span class="big-num">1–5 ms</span><span class="tiny">vs 50–200 ms con 3 JOINs</span></div></div>
    <div class="pipes"></div>
    <div class="cap">Crea un pedido y consulta <b>inmediatamente</b>: ¿aparece? Para verlo paso a paso, pulsa <b>⏸ Pausar</b>, crea el pedido y avanza con <b>Paso ▶</b>.</div></div>
  <div class="grid2 blk"><div class="tbl"><table><tr><th>✔ Ventajas</th><th>✘ Inconvenientes</th></tr>
    <tr><td>Cada modelo se optimiza para su función</td><td>Dos esquemas que mantener</td></tr>
    <tr><td>Escalan por separado (lecturas ≠ escrituras)</td><td>Retraso eventual (1–5 s)</td></tr>
    <tr><td>Lecturas mucho más rápidas (sin JOINs)</td><td>Más infraestructura (Kafka, Debezium)</td></tr>
    <tr><td>Las escrituras mantienen ACID</td><td>Datos y lógica de sync duplicados; más puntos de fallo</td></tr></table></div>
    <div class="grid2" style="grid-template-columns:1fr;gap:8px">
      <div class="kc good"><h5>Usar CQRS cuando…</h5><p>Las cargas de lectura y escritura son muy diferentes, necesitas modelos de lectura desnormalizados o escalar cada lado por separado, o el dominio es complejo y la lectura simple.</p></div>
      <div class="kc bad"><h5>NO usarlo cuando…</h5><p>Es un CRUD simple, las cargas son parecidas, no toleras el retraso de sincronización o el equipo es pequeño y sin experiencia en sistemas distribuidos.</p></div></div></div>
  <div class="blk"><h4>Event Sourcing: event store de ORD-42</h4><div class="sim" data-sim="es">
    <input type="range" min="0" max="4" value="0" style="width:100%">
    <div class="grid2" style="align-items:start;margin-top:8px"><div class="tbl"><table class="evstore"><tr><th>#</th><th>Aggregate</th><th>Evento</th><th>Payload</th></tr>
      <tr data-e="1"><td>1</td><td>ORD-42</td><td>OrderCreated</td><td>{ customerId: "C-7", items: [] }</td></tr>
      <tr data-e="2"><td>2</td><td>ORD-42</td><td>ItemAdded</td><td>{ productId: "P-101", qty: 2, price: 25 }</td></tr>
      <tr data-e="3"><td>3</td><td>ORD-42</td><td>PaymentReceived</td><td>{ method: "card", amount: 50 }</td></tr>
      <tr data-e="4"><td>4</td><td>ORD-42</td><td>OrderShipped</td><td>{ carrier: "GLS", trackingId: "GLS-998877" }</td></tr></table></div>
      <div><div class="tiny">Estado reconstruido (proyección)</div><div class="statecard"></div></div></div>
    <div class="cap">El estado <b>no se guarda</b>: se <b>deriva</b> reproduciendo los eventos en orden (append-only). Si hay un error, se reconstruye el estado correcto.</div></div>
    <div class="analog">Como un extracto bancario: no te dicen «tu saldo es 1000 €», sino «+1000, −200, +500, −300». El saldo (1000 €) se deriva de la historia.</div></div>
  <div class="case"><b>Slack:</b> escribe los mensajes en MySQL (integridad) y los lee de MongoDB/Elasticsearch (búsqueda); un Data Gateway enruta. · <b>Spotify:</b> las valoraciones van a MySQL y se propagan con CDC a MongoDB; el historial de escucha se guarda con <b>event sourcing</b> (play, skip, like), que alimenta Discover Weekly.</div>`,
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
      const pb = $('[data-a=pause]', sim); pb.innerHTML = paused ? '▶ Seguir' : '⏸ Pausar'; pb.classList.toggle('pri', paused); $('[data-a=step]', sim).disabled = !paused;
      $('.pipes', sim).innerHTML = orders.length ? orders.slice(-4).map(o => `<div class="pipe"><b>Pedido ${o.id}</b>${ST.map((s, i) => `<span class="pst ${o.st > i ? 'ok' : o.st === i ? 'cur' : ''}">${o.st > i ? '✓' : o.st === i ? (o.wait ? '⏸' : '…') : '·'} ${s}</span>`).join('<span class="tiny">→</span>')}</div>`).join('') : '<span class="tiny">Aún no hay pedidos.</span>';
    };
    /* between stages: a short delay when playing; when paused, wait for «Paso ▶» or «Seguir» */
    const gate = async (o, ms, g) => {
      if (!paused && ms) await wait(ms); if (g !== gen) throw 0;
      if (paused) { o.wait = true; drawQ(); await new Promise(res => waiters.push(res)); o.wait = false; drawQ(); }
      if (g !== gen) throw 0;
    };
    const run = async () => {
      const g = gen, o = { id: ++n, st: 0 }; orders.push(o); drawQ();
      try {
        await gate(o, 0, g);
        hl(['c', 'a1', 'w']); cap(`<b>Pedido ${o.id} · paso 1/3.</b> INSERT en MySQL dentro de una transacción ACID (pedidos + pedido_items + usuarios).`);
        await travel(B('c'), B('w'), { label: 'INSERT', color: 'var(--blue)' }); if (g !== gen) return;
        w++; o.st = 1; drawQ(); bump($('.wc', sim)); sfx('ok');
        cap(`<b>Pedido ${o.id} · escrito en MySQL.</b> El modelo de lectura todavía no lo tiene: prueba la query <b>ahora</b>.`);
        await gate(o, 1200, g);
        hl(['w', 'a2', 'k']); cap(`<b>Pedido ${o.id} · paso 2/3.</b> CDC (Debezium) lee el cambio en el binlog de MySQL y lo publica como evento en Kafka.`);
        await travel(B('w'), B('k'), { label: 'evento', ms: 900 }); if (g !== gen) return;
        o.st = 2; drawQ();
        await gate(o, 400, g);
        hl(['k', 'a3', 'r']); cap(`<b>Pedido ${o.id} · paso 3/3.</b> Un consumidor lee el evento de Kafka y actualiza el documento desnormalizado en MongoDB.`);
        await travel(B('k'), B('r'), { label: 'evento', ms: 900 }); if (g !== gen) return;
        r++; o.st = 3; drawQ(); bump($('.rc', sim)); sfx('pop');
        cap(`✓ <b>Pedido ${o.id}:</b> el modelo de lectura (MongoDB, documento embebido <code>{pedido, usuario, items[], total}</code>) ya lo tiene: ha <b>convergido</b>.`);
      } catch (e) { /* «Reiniciar» cancelled this order */ }
    };
    sim.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'cmd') return run();
      if (a === 'pause') { paused = !paused; packets().forEach(x => paused ? x.pause() : x.play()); if (!paused) waiters.splice(0).forEach(f => f()); drawQ();
        return cap(paused ? '<b>En pausa.</b> Pulsa <b>Paso ▶</b> para avanzar una etapa. Mientras tanto puedes lanzar la query para ver qué devuelve.' : 'Animación en marcha.'); }
      if (a === 'step') { const p = packets().filter(x => x.playState === 'paused'); if (p.length) return p.forEach(x => x.play());
        const f = waiters.shift(); return f ? f() : cap('No hay ninguna etapa pendiente: crea un pedido con <b>✍ Command</b>.'); }
      if (a === 'reset') { gen++; packets().forEach(x => x.cancel()); $$('.packet').forEach(d => d.remove()); waiters.splice(0).forEach(f => f());
        w = r = n = 0; orders = []; hl([]); drawQ(); return cap('Contadores a cero. Crea un pedido y consulta <b>inmediatamente</b>: ¿aparece?'); }
      hl(['q', 'a4', 'r']); travel(B('q'), B('r'), { label: 'find', color: 'var(--s2)', arc: -28 }).then(() => travel(B('r'), B('q'), { label: String(r), color: r < w ? 'var(--warn)' : 'var(--ok)', arc: -28, sound: r < w ? 'bad' : 'ok' })).catch(() => {}); cap(r < w ? `😕 La query lee de MongoDB, que aún tiene <b>${r}</b> pedido(s) frente a los <b>${w}</b> del modelo de escritura. Es el <b>retraso eventual</b> de CQRS (1–5 s). Espera un momento y repite.` : '✓ Un solo <code>findOne</code> sobre el documento desnormalizado: 1–5 ms, sin JOINs, con búsqueda full-text y paginación.'); });
    drawQ();

    const es = $('[data-sim=es]', root);
    const S = ['(vacío: aún no hay eventos)', 'ORD-42\n  cliente: C-7\n  items:   []\n  estado:  CREADO', 'ORD-42\n  cliente: C-7\n  items:   2 × P-101 (25 €) = 50 €\n  estado:  CREADO', 'ORD-42\n  cliente: C-7\n  items:   2 × P-101 = 50 €\n  pago:    50 € tarjeta ✓\n  estado:  PAGADO', 'ORD-42\n  cliente: C-7\n  items:   2 × P-101 = 50 €\n  pago:    50 € tarjeta ✓\n  envío:   GLS · GLS-998877\n  estado:  ENVIADO'];
    const draw = n => { $$('tr[data-e]', es).forEach(t => { const k = +t.dataset.e; t.classList.toggle('off', k > n); t.classList.toggle('cur', k === n); }); $('.statecard', es).textContent = S[n]; };
    $('input', es).addEventListener('input', e => { draw(+e.target.value); sfx('tick'); $('.statecard', es).animate([{ opacity: .3, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); }); draw(0);
  },
  chuleta: [
    ['CQRS', 'Command Query Responsibility Segregation: modelos/BDs <b>separados</b> para escritura (Command) y lectura (Query)'],
    ['Por qué', 'La escritura necesita integridad y ACID; la lectura, velocidad y flexibilidad. Son necesidades opuestas'],
    ['Típico', 'Escritura en MySQL (normalizado) → CDC/Kafka → lectura en MongoDB (desnormalizado)'],
    ['Números', '3 JOINs ≈ 50–200 ms vs documento embebido ≈ 1–5 ms · retraso de sincronización 1–5 s'],
    ['Contras', 'Dos esquemas, consistencia eventual, más infraestructura, más puntos de fallo'],
    ['Event Sourcing', 'Guardar la <b>secuencia de eventos</b> (append-only); el estado se deriva haciendo replay'],
    ['ES + CQRS', 'Los eventos son la fuente de verdad (lado command); las proyecciones son el lado query; CDC une los dos'],
    ['Cuándo ES', 'Trazabilidad y auditoría completas, time travel (banca, bolsa, IoT). Empieza CQRS <b>sin</b> ES'],
    ['Analogías', 'CQRS = cocina/comedor (Kafka es el pasillo) · ES = extracto bancario']
  ],
  quiz: [
    { q: 'Con CQRS, un usuario crea un pedido y al instante no lo ve en «mis pedidos». ¿Por qué?', o: ['Es un bug de MongoDB', 'Por el retraso eventual entre el modelo de escritura y el de lectura (CDC/Kafka)', 'Porque falló el 2PC', 'Porque MySQL no hizo COMMIT'], a: 1, why: 'Es el precio de CQRS: el modelo de lectura converge en 1–5 s.' },
    { q: 'Eventos: CuentaCreada(1000), Retiro(200), Depósito(500), Retiro(300). ¿Saldo?', o: ['500', '1000', '1300', '700'], a: 1, why: '1000 − 200 + 500 − 300 = 1000.' },
    { q: '¿Qué caso <b>no</b> justifica CQRS?', o: ['Muchas más lecturas que escrituras con búsquedas complejas', 'Un CRUD simple de un equipo pequeño', 'Necesitar escalar lecturas y escrituras por separado', 'Un modelo de lectura desnormalizado para búsqueda'], a: 1, why: 'Para un CRUD simple la complejidad no compensa.' }
  ]
});

/* ---------------- 3.4 CDC ---------------- */
T6.stations.push({
  id: 'cdc', s: 3, title: 'CDC: Change Data Capture', nodes: ['CDC'], src: 'T6.3.5 · chuleta §8',
  one: 'En lugar de copiar la base de datos cada noche (ETL batch), CDC lee el log de transacciones y propaga cada cambio en tiempo real a los demás sistemas.',
  oneSub: 'Debezium reads MySQL binlog / PostgreSQL WAL → Kafka. MongoDB Change Streams: watch() on a replica set, resumable with a resume token.',
  body: () => `<div class="sim" data-sim="cdc"><div class="sim-ctrl">${segHTML('m', [['cdc', 'CDC (streaming)'], ['etl', 'ETL batch']], 'cdc')}
      <button class="btn sm pri" data-a="upd">✏ UPDATE precio en MySQL</button><button class="btn sm" data-a="batch">⏰ Ejecutar el batch nocturno</button></div>
    <div class="flow"><div class="fbox" data-b="src">MySQL<small>fuente</small></div><span class="farrow" data-b="x1">→</span>
      <div class="fbox" data-b="log">binlog / WAL<small>log de transacciones</small></div><span class="farrow" data-b="x2">→</span>
      <div class="fbox" data-b="dbz">Debezium<small>Kafka Connect</small></div><span class="farrow" data-b="x3">→</span>
      <div class="fbox" data-b="kaf">Kafka<small>change events</small></div><span class="farrow" data-b="x4">→</span>
      <div style="display:grid;gap:6px"><div class="fbox" data-b="t1">MongoDB<small>búsqueda · <span class="v1">19,99 €</span></small></div><div class="fbox" data-b="t2">Cassandra<small>historial · <span class="v2">19,99 €</span></small></div><div class="fbox" data-b="t3">Redis<small>caché · <span class="v3">19,99 €</span></small></div></div></div>
    <div class="cap"></div></div>
  <div class="grid2 blk"><div>${T6.tables.cdcEtl}</div>
    <div><pre><span class="c">// MongoDB Change Streams (requiere replica set)</span>
const cs = db.collection(<span class="s">'productos'</span>).watch();
cs.on(<span class="s">'change'</span>, (change) =&gt; {
  <span class="c">// operationType: insert | update | replace | delete…</span>
  if (change.operationType === <span class="s">'update'</span>) {
    syncToElasticsearch(change.fullDocument);
    invalidateRedisCache(change.documentKey._id);
  }
});</pre>
    <div class="kc"><h5>Debezium vs Change Streams</h5><p><b>Debezium:</b> SQL (binlog/WAL) → Kafka; no ejecuta consultas contra la BD («escuchar sin participar») · <b>Change Streams:</b> sin Kafka intermedio, &lt;100 ms, <b>resumable</b> (resume token), pero acoplado a MongoDB.</p></div></div></div>
  <div class="case"><b>Shopify:</b> un vendedor cambia un precio en MySQL → CDC lo propaga a Elasticsearch en &lt;1 s (para la búsqueda) y a Redis (invalida la caché). Sin CDC necesitaría batch nocturnos con <b>horas</b> de inconsistencia.</div>
  <div class="analog">CDC es como un periódico: cada noticia nueva de la fuente se distribuye a todos los lectores en tiempo real; los lectores no tienen que ir a buscarla.</div>`,
  mount(root) {
    const sim = $('[data-sim=cdc]', root); let mode = 'cdc', price = 19.99, tv = [19.99, 19.99, 19.99], T = [], run = 0;
    const f = p => p.toFixed(2).replace('.', ',') + ' €';
    const hl = ids => $$('[data-b]', sim).forEach(b => b.classList.toggle('on', ids.includes(b.dataset.b)));
    const show = () => { [1, 2, 3].forEach(i => { $('.v' + i, sim).textContent = f(tv[i - 1]); $(`[data-b=t${i}]`, sim).classList.toggle('err', tv[i - 1] !== price); }); };
    const intro = () => { $('.cap', sim).innerHTML = mode === 'cdc' ? 'Modo <b>CDC</b>: cada cambio en MySQL queda en el <b>binlog</b>. Debezium lo lee sin consultar la BD y lo publica en Kafka, desde donde llega a todos los destinos en ms o s.' : 'Modo <b>ETL batch</b>: los destinos solo se actualizan cuando se ejecuta el proceso nocturno, que hace un <b>full scan</b> de la fuente. Cambia el precio y mira los destinos.'; $('[data-a=batch]', sim).classList.toggle('hide', mode === 'cdc'); };
    onSeg(sim, 'm', v => { mode = v; run++; T.forEach(clearTimeout); hl([]); intro(); });
    sim.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; T.forEach(clearTimeout); T = [];
      const my = ++run, B = k => $(`.fbox[data-b=${k}]`, sim);
      if (a === 'upd') { price = +(price + 5).toFixed(2); show(); hl(['src']); sfx('pop');
        if (mode === 'cdc') { $('.cap', sim).innerHTML = 'El UPDATE se escribe en el binlog → Debezium → Kafka → destinos…';
          for (const [x, y, ar] of [['src', 'log', 'x1'], ['log', 'dbz', 'x2'], ['dbz', 'kaf', 'x3']]) { if (my !== run) return; hl([x, ar, y]); await travel(B(x), B(y), { label: 'Δ', ms: 420, sound: 'tick' }); }
          if (my !== run) return; hl(['kaf', 'x4', 't1', 't2', 't3']);
          await Promise.all(['t1', 't2', 't3'].map((t, k) => travel(B('kaf'), B(t), { label: 'Δ', ms: 500, delay: k * 90, sound: k ? false : 'send' })));
          if (my !== run) return; tv = [price, price, price]; show(); sfx('ok');
          $('.cap', sim).innerHTML = `✓ Los 3 destinos tienen ${f(price)} en <b>milisegundos</b>, propagando solo el <b>delta</b> y con carga mínima en la fuente.`; }
        else { setTimeout(() => sfx('bad'), 250); $('.cap', sim).innerHTML = `MySQL ya dice ${f(price)}, pero los destinos (en rojo) siguen con el precio viejo hasta el próximo batch: <b>horas de inconsistencia</b>.`; } }
      else { hl(['src', 't1', 't2', 't3']); B('src').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08) rotate(-1deg)' }, { transform: 'scale(1)' }], { duration: 300, iterations: 3 }); sfx('whoosh');
        await Promise.all(['t1', 't2', 't3'].map((t, k) => travel(B('src'), B(t), { label: 'FULL SCAN', ms: 1100, delay: k * 150, arc: 60, color: 'var(--warn)', sound: false })));
        if (my !== run) return; tv = [price, price, price]; show(); sfx('ok'); $('.cap', sim).innerHTML = 'Batch ejecutado: <b>full scan</b> de la tabla entera (carga alta en la fuente) y los destinos quedan como estaban «en ese punto en el tiempo».'; } });
    intro(); show();
  },
  chuleta: [
    ['CDC', 'Capturar los cambios de la BD fuente y propagarlos en <b>tiempo real</b>, leyendo su log de transacciones'],
    ['Logs', 'MySQL <b>binlog</b> · PostgreSQL <b>WAL</b> · MongoDB <b>oplog / Change Streams</b>'],
    ['Debezium', 'Open source sobre Kafka Connect; lee binlog/WAL → Kafka; no consulta la BD (overhead ≈ 0)'],
    ['Change Streams', '<code>watch()</code>; requiere replica set; &lt;100 ms; resumable (resume token); solo MongoDB'],
    ['CDC vs ETL', 'CDC: ms/s, deltas, carga baja, complejidad alta · ETL: min/h, datasets completos, full scan, reporting nocturno'],
    ['Cuándo CDC', 'Sincronización en tiempo real (BD → búsqueda/caché), CQRS, Event Sourcing'],
    ['Cuándo ETL', 'Reporting, análisis nocturno, data warehouse'],
    ['Shopify', 'MySQL → Elasticsearch (&lt;1 s) + Redis (invalidar caché)']
  ],
  quiz: [
    { q: '¿Por qué CDC con Debezium apenas carga la BD fuente?', o: ['Porque usa índices', 'Porque lee el log de transacciones que la BD ya genera, sin lanzar consultas', 'Porque se ejecuta de noche', 'Porque comprime los datos'], a: 1, why: '«Escuchar una conversación sin participar».' },
    { q: 'Informe de ventas para dirección que se mira cada lunes. ¿CDC o ETL?', o: ['CDC, siempre', 'ETL batch: no hace falta tiempo real y es más simple', 'Ninguno', '2PC'], a: 1, why: 'Para reporting y análisis periódico sirve el batch.' },
    { q: '¿Qué necesita MongoDB para usar Change Streams?', o: ['Un sharded cluster obligatoriamente', 'Un replica set (o sharded cluster)', 'Kafka', 'Debezium'], a: 1, why: 'Se apoyan en el oplog de la replicación.' }
  ]
});

/* ---------------- 3.5 2PC ---------------- */
T6.stations.push({
  id: 'tpc', s: 3, title: 'Two-Phase Commit (2PC)', nodes: ['2PC'], src: 'T6.3.5 · chuleta §5',
  one: 'Para que <mark class="key">varias bases de datos hagan commit o rollback <b>juntas</b></mark>: primero el coordinador pregunta «¿podéis?» (prepare) y después ordena «commit» o «rollback». Si el coordinador cae entre fases, todos quedan bloqueados.',
  oneSub: 'Phase 1 = vote; phase 2 = decide. Blocking protocol → in practice prefer eventual consistency + compensation (Saga), or CQRS/CDC events.',
  body: () => `<div class="sim" data-sim="tpc"><div class="sim-ctrl">${segHTML('c', [['ok', 'Todos dicen SÍ'], ['no', 'Uno dice NO'], ['crash', 'El coordinador cae']], 'ok')}</div><div class="seq"></div><div class="cap"></div><div class="bar"></div></div>
  <div class="grid2 blk">
    <div class="kc"><h5>Fase 1 · Prepare</h5><p>«¿Podéis hacer commit?» → cada nodo responde SÍ (listo, deja los recursos bloqueados) o NO (abortar).</p></div>
    <div class="kc"><h5>Fase 2 · Commit / Abort</h5><p>Si todos dicen SÍ → <b>COMMIT</b>. Si alguno dice NO → <b>ROLLBACK</b> en todos.</p></div></div>
  <div class="case"><b>Alternativa en la práctica:</b> consistencia eventual + <b>compensación</b> (patrón <b>Saga</b>: cada paso tiene su operación inversa) o eventos CQRS/CDC, que son más resilientes que el bloqueo del 2PC.</div>`,
  mount(root) {
    const sim = $('[data-sim=tpc]', root); const L = ['Coordinador', 'Nodo A (MySQL)', 'Nodo B (PostgreSQL)'];
    const P = [{ f: 0, t: 1, l: '¿Puedes hacer commit?', s: 0 }, { f: 0, t: 2, l: '¿Puedes hacer commit?', s: 0 }];
    const D = {
      ok: { m: [...P, { f: 1, t: 0, l: 'SÍ (listo) 🔒', s: 1 }, { f: 2, t: 0, l: 'SÍ (listo) 🔒', s: 1 }, { f: 0, t: 1, l: 'COMMIT', s: 2, c: 'ok' }, { f: 0, t: 2, l: 'COMMIT', s: 2, c: 'ok' }], st: [['fase 1', '', ''], ['', 'preparado 🔒', 'preparado 🔒'], ['✓', 'committed', 'committed']],
        c: ['<b>Fase 1 (prepare):</b> el coordinador pregunta a todos los participantes.', 'Ambos responden <b>SÍ</b> y dejan sus recursos bloqueados mientras esperan la decisión.', '<b>Fase 2:</b> todos dijeron sí → <b>COMMIT</b> en todos. Atomicidad distribuida.'] },
      no: { m: [...P, { f: 1, t: 0, l: 'SÍ (listo)', s: 1 }, { f: 2, t: 0, l: 'NO (abortar)', s: 1, c: 'bad' }, { f: 0, t: 1, l: 'ROLLBACK', s: 2, c: 'bad' }, { f: 0, t: 2, l: 'ROLLBACK', s: 2, c: 'bad' }], st: [['fase 1', '', ''], ['', 'preparado', '✗'], ['abortado', 'rollback', 'rollback']],
        c: ['<b>Fase 1:</b> el coordinador pregunta.', 'A dice SÍ, pero B dice <b>NO</b> (p. ej., viola una restricción).', '<b>Fase 2:</b> basta un NO → <b>ROLLBACK</b> en todos. Nadie queda a medias.'] },
      crash: { m: [...P, { f: 1, t: 0, l: 'SÍ (listo) 🔒', s: 1 }, { f: 2, t: 0, l: 'SÍ (listo) 🔒', s: 1 }, { f: 0, l: '💥 cae antes de la fase 2', s: 2, c: 'bad' }, { f: 1, l: '🔒 ¿commit o rollback? …esperando', s: 3, c: 'bad' }, { f: 2, l: '🔒 …esperando indefinidamente', s: 3, c: 'bad' }], st: [['fase 1', '', ''], ['', 'preparado 🔒', 'preparado 🔒'], ['💀', 'preparado 🔒', 'preparado 🔒'], ['💀', 'BLOQUEADO', 'BLOQUEADO']],
        c: ['<b>Fase 1:</b> el coordinador pregunta.', 'Ambos dicen SÍ y bloquean sus recursos.', '💥 El coordinador cae <b>entre la fase 1 y la 2</b>.', 'Los participantes no saben si hacer commit o rollback, así que se quedan <b>bloqueados indefinidamente</b> con sus locks. Por eso en la práctica se prefiere consistencia eventual + compensación (Saga).'] }
    };
    /* official logos (Simple Icons, CC0) in a badge left of each DB lane; lane x as in seqSVG (W 660, x0 70) */
    const LOGO = [[1, 'img/mysql.svg', '#4479A1'], [2, 'img/postgresql.svg', '#4169E1']];
    const logos = svg => svg.replace('</svg>', LOGO.map(([i, src, c]) => { const x = 70 + i * 260 - 76; return `<circle cx="${x}" cy="19" r="15" fill="#fff" stroke="${c}" stroke-width="2"/><image href="${src}" x="${x - 10}" y="9" width="20" height="20"/>`; }).join('') + '</svg>');
    let k = 'ok', stp; const draw = i => { $('.seq', sim).innerHTML = logos(seqSVG(L, D[k].m, i, D[k].st)); $('.cap', sim).innerHTML = `<b>Paso ${i + 1}.</b> ${D[k].c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', sim), D[k].c.length, draw); };
    onSeg(sim, 'c', v => { k = v; init(); }); init();
  },
  chuleta: [
    ['2PC', 'Protocolo clásico de transacción distribuida: coordinador + N participantes'],
    ['Fase 1 · Prepare', '«¿Podéis hacer commit?» → SÍ (listo) / NO (abortar)'],
    ['Fase 2', 'Todos SÍ → COMMIT · algún NO → ROLLBACK'],
    ['Problema', 'Si el coordinador cae entre la fase 1 y la 2 → participantes <b>bloqueados</b> esperando'],
    ['Alternativa', 'Consistencia eventual + compensación (<b>Saga</b>) · eventos CQRS/CDC']
  ],
  quiz: [
    { q: 'En 2PC, A y B han votado SÍ y el coordinador cae. ¿Qué les pasa?', o: ['Hacen commit automáticamente', 'Hacen rollback automáticamente', 'Quedan bloqueados sin saber qué decidir (con recursos bloqueados)', 'Eligen un nuevo coordinador con Raft'], a: 2, why: 'Es el defecto clásico del 2PC: es un protocolo bloqueante.' },
    { q: '¿Qué alternativa al 2PC proponen las diapositivas para arquitecturas políglotas?', o: ['Más coordinadores', 'Consistencia eventual + compensación / eventos CQRS-CDC', 'Locks distribuidos más largos', 'Serializable'], a: 1, why: 'Los eventos y la compensación (Saga) evitan el bloqueo.' }
  ]
});

/* ---------------- 3.6 Vistas materializadas + Data Gateway ---------------- */
T6.stations.push({
  id: 'gateway', s: 3, title: 'Vistas materializadas y Data Gateway', nodes: ['Vistas materializadas', 'Data Gateway'], src: 'T6.3.5 · chuleta §9–10',
  one: 'Vista materializada = calcular la consulta pesada una vez y servir el resultado guardado. Data Gateway = una única puerta de entrada que sabe en qué base de datos está cada dato.',
  oneSub: 'MV = a printed menu (no need to ask the kitchen). Gateway = hospital receptionist: you ask for the cardiologist, they know which floor.',
  body: () => `<div class="sim" data-sim="mv"><div class="sim-ctrl"><button class="btn sm" data-a="raw">🐢 Consulta directa (4 JOINs + GROUP BY)</button><button class="btn sm pri" data-a="mv">⚡ Leer vista materializada</button>
      <span class="lbl">Refresco:</span>${segHTML('rf', [['full', 'Completo'], ['inc', 'Incremental']], 'full')}</div>
    <div class="row"><div style="flex:1"><div class="tiny">latencia de la última lectura</div><div class="prog" style="height:16px"><i class="lat" style="width:0%"></i></div></div><b class="latv big-num" style="min-width:110px;text-align:right">–</b></div>
    <div class="cap">Una homepage que ejecuta esta consulta en cada visita se nota lenta. Compara.</div></div>
  <div class="blk"><h4>Data Gateway (Amazon)</h4><div class="sim" data-sim="gw">
    <div class="sim-ctrl">${['GET /catalogo', 'GET /perfil', 'POST /pedido', 'GET /historial'].map(r => `<button class="btn sm mono" data-r="${r}">${r}</button>`).join('')}</div>
    <div class="flow" style="justify-content:center"><div class="fbox on">Cliente<small>web · móvil · Alexa</small></div><span class="farrow on">→</span><div class="fbox on" style="min-width:130px"><b>Data Gateway</b><small>API REST única</small></div><span class="farrow on">→</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div class="fbox" data-d="dyn">DynamoDB<small>catálogo flexible</small></div><div class="fbox" data-d="red">ElastiCache / Redis<small>sesión, TTL</small></div><div class="fbox" data-d="aur">Aurora PostgreSQL<small>transacción ACID</small></div><div class="fbox" data-d="str">DynamoDB Streams<small>lectura masiva</small></div></div></div>
    <div class="cap">Elige una petición. El cliente <b>no sabe</b> en qué BD está cada dato.</div></div></div>
  <div class="grid3 blk">
    <div class="kc"><h5>Enrutar</h5><p>Por tipo de consulta: SELECT → réplica de lectura · INSERT → primario.</p></div>
    <div class="kc"><h5>Agregar</h5><p>Una petición combina Redis (caché) + MongoDB (catálogo) + MySQL (precio) en un único JSON.</p></div>
    <div class="kc"><h5>Traducir</h5><p>HTTP/REST → CQL, protocolo de MongoDB, comandos Redis, SQL. (También caché y seguridad centralizada.)</p></div></div>
  <pre><span class="c">// Patrón: interfaz común; una implementación por BD</span>
interface DataGateway { Get(key); Set(key, value); Delete(key); }
class RedisGateway : DataGateway {…}   class MongoGateway : DataGateway {…}   class MySqlGateway : DataGateway {…}
<span class="c">// si cambias MongoDB por PostgreSQL → solo cambia el gateway, no la app</span></pre>`,
  mount(root) {
    const mv = $('[data-sim=mv]', root); let rf = 'full';
    onSeg(mv, 'rf', v => { rf = v; $('.cap', mv).innerHTML = v === 'full' ? '<b>Refresco completo:</b> se recalcula todo el resultado. Sencillo, pero lento con datasets grandes.' : '<b>Refresco incremental:</b> solo se actualizan los datos nuevos o modificados. Más complejo, pero rápido.'; });
    mv.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; const ms = a === 'raw' ? 200 + Math.round(Math.random() * 300) : 3 + Math.round(Math.random() * 6);
      const lat = $('.lat', mv); lat.style.transition = 'none'; lat.style.width = '0%'; lat.offsetWidth; lat.style.transition = `width ${a === 'raw' ? ms * 3 : 120}ms linear`;
      lat.style.width = (ms / 500 * 100) + '%'; lat.style.background = a === 'raw' ? 'var(--bad)' : 'var(--ok)'; $('.latv', mv).textContent = '…';
      setTimeout(() => { $('.latv', mv).textContent = ms + ' ms'; sfx(a === 'raw' ? 'bad' : 'ok'); }, a === 'raw' ? ms * 3 : 120);
      $('.cap', mv).innerHTML = a === 'raw' ? `🐢 ${ms} ms: la consulta compleja se ejecuta <b>en cada petición</b>.` : `⚡ ${ms} ms: se sirve el resultado <b>precalculado</b> (&lt;10 ms). El precio: puede estar <b>stale</b> según la frecuencia de refresco (${rf === 'full' ? 'completo' : 'incremental'}). Ej.: Spotify precalcula Discover Weekly y lo carga en &lt;50 ms; la homepage de Netflix (EVCache) se calcula de noche.`; });

    const gw = $('[data-sim=gw]', root);
    const M = { 'GET /catalogo': ['dyn', 'Catálogo → <b>DynamoDB</b> (flexible).'], 'GET /perfil': ['red', 'Perfil/sesión activa → <b>ElastiCache/Redis</b> (TTL, &lt;1 ms).'], 'POST /pedido': ['aur', 'Pedido → <b>Aurora PostgreSQL</b> (transacción ACID).'], 'GET /historial': ['str', 'Historial → <b>DynamoDB Streams</b> (lectura masiva).'] };
    let gbusy = false;
    gw.addEventListener('click', async e => { const b = e.target.closest('[data-r]'); if (!b || gbusy) return; const [d, t] = M[b.dataset.r]; gbusy = true;
      const [cli, gtw] = $$('.flow > .fbox', gw), db = $(`[data-d=${d}]`, gw); $$('[data-r]', gw).forEach(x => x.classList.toggle('on', x === b)); $$('[data-d]', gw).forEach(x => x.classList.remove('on'));
      try { await travel(cli, gtw, { label: b.dataset.r.split(' ')[0], ms: 500 }); await travel(gtw, db, { label: '→', ms: 500 }); db.classList.add('on'); sfx('pop');
        await travel(db, cli, { label: 'JSON', ms: 650, arc: 70, color: 'var(--ok)', sound: false }); } finally { gbusy = false; }
      $('.cap', gw).innerHTML = `${t} Si Amazon mañana migra esa BD, el cliente no se entera: solo cambia la implementación del gateway.`; });
  },
  chuleta: [
    ['Vista materializada', 'Resultado de una consulta <b>precalculado y almacenado</b> → 200–500 ms pasan a &lt;10 ms'],
    ['Refresco', '<b>Completo</b> (recalcular todo: sencillo, lento) · <b>Incremental</b> (solo los cambios: complejo, rápido)'],
    ['Pega', 'Los datos pueden estar <b>stale</b> según la frecuencia de actualización'],
    ['Ejemplos MV', 'Spotify Discover Weekly (&lt;50 ms) · homepage de Netflix (EVCache) · analogía: menú impreso'],
    ['Data Gateway', 'Punto de entrada <b>único</b> que enruta a la fuente adecuada; abstrae la persistencia políglota'],
    ['Funciones', 'Enrutar (SELECT → réplica, INSERT → primario) · agregar resultados · traducir protocolos · caché · seguridad'],
    ['Patrón', 'Interfaz común (Get/Set/Delete) + RedisGateway, MongoGateway… → cambiar de BD = cambiar el gateway'],
    ['Amazon', '/catalogo → DynamoDB · /perfil → Redis · /pedido → Aurora PostgreSQL · /historial → DynamoDB Streams']
  ],
  quiz: [
    { q: 'La homepage ejecuta una consulta con 4 JOINs y GROUP BY en cada visita (400 ms). ¿Mejor solución?', o: ['Más índices y rezar', 'Una vista materializada refrescada periódicamente o por eventos', '2PC', 'Bajar el aislamiento a Read Uncommitted'], a: 1, why: 'Se precalcula una vez y se sirve en <10 ms (aceptando un posible desfase).' },
    { q: '¿Cuál es la ventaja principal de un Data Gateway en una arquitectura políglota?', o: ['Más rendimiento de escritura', 'Desacopla al cliente de dónde está cada dato: una API única; migrar una BD no afecta a los clientes', 'Elimina la necesidad de réplicas', 'Garantiza ACID entre BDs'], a: 1, why: 'Es el «recepcionista del hospital».' }
  ]
});

/* ---------------- PR3 block ---------------- */
T6.pr[3] = {
  body: () => `<div class="blk">${dragSortHTML([
    ['Sesiones y carrito temporal', 'Redis'], ['Catálogo con atributos variables por categoría', 'MongoDB'], ['Pedidos y pagos', 'MySQL/PostgreSQL'],
    ['Logs de navegación / auditoría (millones/día)', 'Cassandra'], ['Rate limiting de la API', 'Redis'], ['Inventario (no vender lo que no hay)', 'MySQL/PostgreSQL'],
    ['Historial de reproducción / clics', 'Cassandra'], ['Búsqueda full-text con facetas', 'MongoDB']], ['Redis', 'MongoDB', 'MySQL/PostgreSQL', 'Cassandra'], 'Tienda online: arrastra cada componente a su BD')}</div>
  <div class="blk"><h4>¿Qué patrón resuelve cada problema?</h4>${matchHTML([
    ['Las lecturas necesitan un modelo desnormalizado distinto del de escritura', 'CQRS'], ['Sincronizar MySQL con la búsqueda y la caché en tiempo real', 'CDC'],
    ['Auditoría completa y reconstruir el estado en cualquier momento', 'Event Sourcing'], ['Precalcular una consulta pesada para la homepage', 'Vista materializada'],
    ['Que el cliente no sepa en qué BD está cada dato', 'Data Gateway'], ['Commit atómico en dos BDs distintas (aceptando bloqueo)', '2PC']])}</div>
  <div class="blk"><h4>Ejercicio de diseño</h4><div class="kc"><p>Ejercicio 20 (reservas de hoteles) en papel: diagrama de cajas y una línea de justificación por componente. Respuesta modelo en <a href="#/practica">Practicar</a>.</p></div></div>`,
  reflect: [
    ['¿Cuándo es excesiva la persistencia políglota? ¿Cuántas BDs son «muchas» para un proyecto de 5 personas?', 'Es excesiva cuando una tecnología <b>no resuelve un problema concreto</b> que las demás no cubran. Cada BD añade operación, monitorización, backups, sincronización (CDC) y conocimiento que el equipo tiene que mantener. Para 5 personas, lo razonable es empezar con <b>1–2</b> (p. ej. PostgreSQL + Redis) y añadir una tercera solo ante una necesidad medible (escritura masiva → Cassandra, búsqueda → MongoDB/Elasticsearch). Más de 3 suele ser «muchas».'],
    ['Si necesitas 50.000 IDs únicos por segundo, ¿Snowflake, UUID o Redis INCR? ¿Por qué?', '<b>Snowflake:</b> cada nodo genera hasta 4096 IDs/ms (≈4 millones/s por worker) <b>sin coordinarse</b> con los demás, en 64 bits compactos y ordenables por tiempo (buenos para índices). UUID también funciona sin coordinación, pero ocupa 128 bits y el v4 no es ordenable (el v7 sí). Redis INCR centraliza la generación en un nodo (cuello de botella y SPOF), salvo que se reserven lotes con INCRBY.'],
    ['Banco online con cuentas, transferencias, notificaciones y chat de atención al cliente: ¿qué BD para cada caso?', '<b>Cuentas y transferencias</b> → PostgreSQL/MySQL (ACID, bloqueo pesimista <code>SELECT … FOR UPDATE</code>; opcionalmente event sourcing para la auditoría). <b>Notificaciones</b> → Redis (colas/pub-sub, baja latencia) o Kafka, guardando el histórico en Cassandra. <b>Chat de atención</b> → Cassandra (escritura masiva de mensajes, alta disponibilidad, consistencia eventual aceptable) o MongoDB. <b>Sesiones y caché</b> → Redis con TTL. <b>Búsqueda de movimientos</b> → MongoDB/Elasticsearch alimentado por <b>CDC</b> desde la BD transaccional (CQRS).']
  ]
};
