'use strict';
/* ===== Sesión 2 — Consistencia y CAP (T6.2) ===== */

/* small database icon (replaces emoji icons in the replica boxes) */
const dbIco = dead => `<svg viewBox="0 0 20 22" aria-hidden="true"><ellipse cx="10" cy="5" rx="7" ry="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3,5v12c0,1.7 3.1,3 7,3s7-1.3 7-3V5 M3,11c0,1.7 3.1,3 7,3s7-1.3 7-3" fill="none" stroke="currentColor" stroke-width="1.8"/>${dead ? '<path d="M2,2L18,20M18,2L2,20" stroke="currentColor" stroke-width="2.2"/>' : ''}</svg>`;

/* ---------------- 2.1 ACID / BASE ---------------- */
T6.stations.push({
  id: 'acid', s: 2, title: 'ACID vs BASE', nodes: ['ACID / BASE'], src: 'T6.2.1 · T6.3.1',
  one: 'ACID = notaría (todo firmado y garantizado). BASE = periódico online (publicas, unos lo leen antes y otros después, pero al final todos ven lo mismo).',
  oneSub: 'In distributed systems ACID is expensive (needs cross-node coordination), so NoSQL usually prefers BASE.',
  body: () => `<div class="grid2">
    <div class="card acid" style="border-top:4px solid var(--blue)"><h3>ACID <span class="pill">SQL / RDBMS</span></h3>
      <div class="grid2" style="grid-template-columns:1fr 1fr;gap:8px">
        <div class="kc"><h5><span class="lt">A</span>Atomicidad</h5><p>Todo o nada. Si el débito falla, no hay crédito.</p></div>
        <div class="kc"><h5><span class="lt">C</span>Consistencia</h5><p>Se cumplen las reglas (FK, CHECK, UNIQUE): de un estado válido a otro válido.</p></div>
        <div class="kc"><h5><span class="lt">I</span>Aislamiento</h5><p>Las transacciones concurrentes no se interfieren (como si fueran secuenciales).</p></div>
        <div class="kc"><h5><span class="lt">D</span>Durabilidad</h5><p>Confirmado = persiste aunque se caiga el sistema. Se consigue con el <b>WAL</b>.</p></div></div></div>
    <div class="card base" style="border-top:4px solid var(--s2)"><h3>BASE <span class="pill">NoSQL distribuido</span></h3>
      <div class="grid2" style="grid-template-columns:1fr;gap:8px">
        <div class="kc"><h5><span class="lt">BA</span>Basically Available</h5><p>El sistema SIEMPRE responde, aunque sea con datos stale o parciales.</p></div>
        <div class="kc"><h5><span class="lt">S</span>Soft state</h5><p>El estado puede cambiar sin entrada externa (las réplicas se van sincronizando).</p></div>
        <div class="kc"><h5><span class="lt">E</span>Eventually consistent</h5><p>Si dejan de llegar escrituras, todos los nodos convergen. No dice <b>cuándo</b>.</p></div></div></div></div>
  <div class="grid3 blk">
    <div class="kc lc acid"><h5>Atomicidad: todo o nada</h5><p>La transferencia se confirma entera o, si falla a mitad, se deshace (ROLLBACK).</p>${Anim2.atomic()}</div>
    <div class="kc lc acid"><h5>Durabilidad: el WAL</h5><p>El cambio se escribe primero en el log de disco y luego se confirma. Tras una caída, se rehace desde el log.</p>${Anim2.wal()}</div>
    <div class="kc lc base"><h5>Eventually consistent</h5><p>La escritura se propaga de réplica en réplica. Durante la ventana de desfase se puede leer el dato viejo.</p>${Anim2.eventual()}</div></div>
  <div class="blk"><h4>Niveles de aislamiento</h4><div class="sim" data-sim="iso">
    <div class="sim-ctrl">${segHTML('lvl', [['0', 'Read Uncommitted'], ['1', 'Read Committed'], ['2', 'Repeatable Read'], ['3', 'Serializable']], '1')}</div>
    <div class="grid3 an"></div><div class="cap"></div></div></div>
  <div class="grid2 blk">
    <div><h4 class="small muted">SQL — transacción ACID</h4><pre><span class="k">BEGIN</span>;
UPDATE cuentas SET saldo = saldo - 100 WHERE id = 1;
UPDATE cuentas SET saldo = saldo + 100 WHERE id = 2;
<span class="k">COMMIT</span>;   <span class="c">-- si algo falla: ROLLBACK</span></pre></div>
    <div><h4 class="small muted">MongoDB ≥ 4.0 — transacción multi-documento</h4><pre>const session = client.startSession();
session.startTransaction();
try { db.cuentas.updateOne({_id:1},{$inc:{saldo:-100}},{session});
      db.cuentas.updateOne({_id:2},{$inc:{saldo:+100}},{session});
      session.<span class="k">commitTransaction</span>();
} catch (e) { session.<span class="k">abortTransaction</span>(); }</pre></div></div>
  <div class="blk"><h4>¿Cuándo necesitas ACID?</h4>${dragSortHTML([['Pagos y transferencias', 'Sí, ACID'], ['Inventarios', 'Sí, ACID'], ['Catálogo de productos', 'BASE basta'], ['Likes en redes sociales', 'BASE basta'], ['Logs y métricas', 'BASE basta'], ['Sesiones de usuario', 'BASE basta']], ['Sí, ACID', 'BASE basta'], 'Arrastra cada caso: ¿necesita ACID?')}${T6.tables.acidNeed}</div>`,
  mount(root) {
    const sim = $('[data-sim=iso]', root);
    const A = [['Dirty read', 'Lees datos que otra transacción aún <b>no ha confirmado</b> (y que quizá haga rollback).'], ['Non-repeatable read', 'Lees la misma fila dos veces y su <b>valor ha cambiado</b> porque otra transacción hizo UPDATE entre medias.'], ['Phantom read', 'Repites una consulta de rango y <b>aparecen o desaparecen filas</b> porque otra transacción hizo INSERT/DELETE.']];
    const M = [[1, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0]]; const P = ['Máximo', 'Alto', 'Medio', 'Bajo'];
    const draw = l => { $('.an', sim).innerHTML = A.map(([n, d], i) => `<div class="kc ${M[l][i] ? 'bad' : 'good'}"><h5><span class="tag ${M[l][i] ? 'bad' : 'ok'}">${M[l][i] ? 'Posible' : 'Evitada'}</span>${n}</h5><p>${d}</p></div>`).join('');
      $('.cap', sim).innerHTML = `Rendimiento: <b>${P[l]}</b>. Cuanto más aislamiento, menos anomalías pero más bloqueos. Truco: cada nivel elimina <b>una</b> anomalía más, en el orden dirty → non-repeatable → phantom.`; };
    onSeg(sim, 'lvl', v => draw(+v)); draw(1);
    Anim.mount(root);
  },
  chuleta: [
    ['A · Atomicidad', 'Todo o nada (transferencia: débito + crédito juntos)'],
    ['C · Consistencia', 'Siempre se cumplen las reglas de integridad (constraints, triggers, FK)'],
    ['I · Aislamiento', 'Las transacciones concurrentes no interfieren; se controla con niveles'],
    ['D · Durabilidad', 'Committed = persistente; mediante <b>write-ahead log (WAL)</b>'],
    ['Niveles de aislamiento', 'RU (todo posible) → RC (sin dirty) → RR (sin non-repeatable) → Serializable (sin phantom)'],
    ['BASE', '<b>B</b>asically <b>A</b>vailable (siempre responde) · <b>S</b>oft state · <b>E</b>ventually consistent (no dice cuándo)'],
    ['Por qué BASE', 'En distribuido, ACID es caro: requiere coordinación entre nodos (2PC, locks distribuidos)'],
    ['ACID sí', 'Pagos, transferencias, inventario'],
    ['ACID no', 'Catálogo, likes, logs/métricas, sesiones (Redis + TTL)'],
    ['MongoDB', 'Transacciones ACID multi-documento desde la <b>4.0</b>']
  ],
  quiz: [
    { q: 'Lees el saldo dos veces dentro de la misma transacción y obtienes 100 y luego 80 (otro hizo UPDATE + COMMIT entre medias). ¿Qué anomalía es y qué nivel mínimo la evita?', o: ['Dirty read · Read Committed', 'Non-repeatable read · Repeatable Read', 'Phantom · Serializable', 'Ninguna'], a: 1, why: 'El valor de una fila ya leída ha cambiado → non-repeatable read, que se evita desde Repeatable Read.' },
    { q: '¿Qué propiedad ACID se implementa con un <b>write-ahead log</b>?', o: ['Atomicidad', 'Consistencia', 'Aislamiento', 'Durabilidad'], a: 3, why: 'Los cambios se escriben en disco (WAL) antes de confirmar al cliente.' },
    { q: 'La «E» de BASE garantiza que…', o: ['Las réplicas convergen en menos de 1 s', 'Si no hay nuevas escrituras, todas las réplicas acaban convergiendo (sin decir cuándo)', 'Toda lectura devuelve el último valor', 'Las escrituras son atómicas'], a: 1, why: 'La consistencia eventual no define una ventana de tiempo.' }
  ]
});

/* ---------------- 2.2 CAP / PACELC ---------------- */
T6.stations.push({
  id: 'cap', s: 2, title: 'Teorema CAP y PACELC', nodes: ['CAP / PACELC'], src: 'T6.2.2 – T6.2.2b',
  one: 'Las particiones de red siempre van a ocurrir (P es innegociable). La pregunta real es: durante una partición, ¿sigues respondiendo (A) o garantizas datos correctos (C)?',
  oneSub: 'PACELC adds: Else (no partition) → choose Latency or Consistency. Cassandra PA/EL · MongoDB PC/EC.',
  body: () => `<div class="sim" data-sim="cap"><div class="sim-ctrl">${segHTML('mode', [['cp', 'Sistema CP'], ['ap', 'Sistema AP']], 'cp')}
      <button class="btn sm" data-a="part">Cortar la red</button><button class="btn sm" data-a="w">Escribir precio = 35 € en Nodo 1</button><button class="btn sm" data-a="r">Leer en Nodo 2</button><button class="btn sm" data-a="heal">Reparar la red</button></div>
    <div class="csvg"></div><div class="cap"></div></div>
  <div class="grid2 blk">
    <div class="kc"><h5>El triángulo CAP</h5><p>P no se elige: la red fallará. Lo que eliges es el lado CP o el lado AP.</p>${Anim2.capTri()}</div>
    <div class="capdefs">
      <div class="kc lc" style="--c:var(--blue)"><h5><span class="lt">C</span>Consistency</h5><p>Todos los nodos ven los mismos datos.</p></div>
      <div class="kc lc" style="--c:var(--s2)"><h5><span class="lt">A</span>Availability</h5><p>Cada petición recibe una respuesta.</p></div>
      <div class="kc lc" style="--c:var(--bad)"><h5><span class="lt">P</span>Partition tolerance</h5><p>El sistema funciona aunque falle la red.</p></div></div></div>
  <div class="grid2 blk"><div><h4 class="small muted">CAP (diapositivas)</h4>${T6.tables.cap}</div>
    <div><h4 class="small muted">PACELC (Abadi, 2012)</h4>
    <svg class="anim" data-still="0.9" viewBox="0 0 420 190"><rect x="150" y="6" width="120" height="30" rx="8" class="nd"/><text x="210" y="26" text-anchor="middle" font-size="13" font-weight="700">¿Partición?</text>
      <path d="M180 36 L95 72 M240 36 L325 72" class="ln"/><text x="122" y="56" font-size="12" class="t2">Sí</text><text x="290" y="56" font-size="12" class="t2">No (Else)</text>
      <rect x="35" y="72" width="120" height="28" rx="8" class="nd"/><text x="95" y="91" text-anchor="middle" font-size="12" font-weight="700">A o C</text>
      <rect x="265" y="72" width="120" height="28" rx="8" class="nd"/><text x="325" y="91" text-anchor="middle" font-size="12" font-weight="700">L o C</text>
      <path d="M75 100 L50 130 M115 100 L140 130 M305 100 L280 130 M345 100 L370 130" class="ln"/>
      <text x="45" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--s2)">A</text><text x="45" y="164" text-anchor="middle" font-size="10" class="t2">Cassandra</text><text x="45" y="177" text-anchor="middle" font-size="10" class="t2">DynamoDB</text>
      <text x="145" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--blue)">C</text><text x="145" y="164" text-anchor="middle" font-size="10" class="t2">MongoDB</text><text x="145" y="177" text-anchor="middle" font-size="10" class="t2">HBase</text>
      <text x="275" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--s2)">L</text><text x="275" y="164" text-anchor="middle" font-size="10" class="t2">Cassandra</text><text x="275" y="177" text-anchor="middle" font-size="10" class="t2">Redis Cluster</text>
      <text x="375" y="148" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--blue)">C</text><text x="375" y="164" text-anchor="middle" font-size="10" class="t2">MongoDB</text><text x="375" y="177" text-anchor="middle" font-size="10" class="t2">Spanner/Cockroach</text>${Anim2.pacelcFlow()}</svg>
    ${T6.tables.pacelc}</div></div>
  <div class="blk">${dragSortHTML([['Redis', 'CP'], ['MongoDB', 'CP'], ['Google Spanner', 'CP'], ['Cassandra', 'AP'], ['DynamoDB', 'AP'], ['MySQL monolítico', 'CA']], ['CP', 'AP', 'CA'], 'Clasifica (CAP): arrastra cada sistema')}</div>
  <div class="blk">${dragSortHTML([['Cassandra', 'PA/EL'], ['DynamoDB', 'PA/EL'], ['MongoDB', 'PC/EC'], ['Redis Cluster', 'PC/EL'], ['HBase', 'PC/EC'], ['CockroachDB', 'PC/EC']], ['PA/EL', 'PC/EC', 'PC/EL'], 'Clasifica (PACELC): arrastra cada sistema')}</div>
  <div class="case"><b>Uber + Cassandra (AP/EL):</b> mejor ver un precio desactualizado 2 s que una app que no carga. · <b>Spanner (CP):</b> TrueTime (relojes atómicos + GPS) da consistencia global a costa de ~10 ms extra. · <b>DynamoDB (AP):</b> sigue aceptando escrituras en la partición y reconcilia después con vector clocks.</div>`,
  mount(root) {
    const sim = $('[data-sim=cap]', root); let mode = 'cp', cut = false, v1 = 30, v2 = 30, last = '', fx = '';
    const FX = () => ({ repl: svgPacket(204, 85, 436, 85, 'var(--acc)', 0, .7, 8) + svgPulse(490, 85, 'var(--acc)', 52, .7),
      blocked: svgPacket(204, 85, 298, 85, 'var(--bad)', 0, .55, 8) + svgPulse(320, 85, 'var(--bad)', 16, .55),
      part: svgPulse(320, 85, 'var(--bad)', 18, 0) + svgPulse(320, 85, 'var(--bad)', 18, .25),
      rerr: svgPulse(490, 85, 'var(--bad)', 52, 0), rstale: svgPulse(490, 85, 'var(--warn)', 52, 0), rok: svgPulse(490, 85, 'var(--ok)', 52, 0) });
    const draw = msg => {
      const err = last === 'err', stale = last === 'stale';
      let s = `<svg viewBox="0 0 640 170">
        <circle cx="150" cy="85" r="52" fill="var(--accl)" stroke="var(--acc)" stroke-width="3"/><text x="150" y="80" text-anchor="middle" font-size="14" font-weight="700">Nodo 1</text><text x="150" y="101" text-anchor="middle" font-size="15">${v1} €</text>
        <circle cx="490" cy="85" r="52" fill="${err ? 'var(--badl)' : stale ? 'var(--warnl)' : 'var(--accl)'}" stroke="${err ? 'var(--bad)' : stale ? 'var(--warn)' : 'var(--acc)'}" stroke-width="3"/><text x="490" y="80" text-anchor="middle" font-size="14" font-weight="700">Nodo 2</text><text x="490" y="101" text-anchor="middle" font-size="15" ${err ? 'font-weight="800" style="fill:var(--bad)"' : ''}>${err ? 'error' : v2 + ' €'}</text>
        <line x1="204" y1="85" x2="${cut ? 300 : 436}" y2="85" stroke="var(--acc)" stroke-width="4"/>${cut ? `<line x1="340" y1="85" x2="436" y2="85" stroke="var(--acc)" stroke-width="4"/><path d="M310,73 l20,24 M330,73 l-20,24" stroke="var(--bad)" stroke-width="4" stroke-linecap="round"/><text x="320" y="130" text-anchor="middle" font-size="12" style="fill:var(--bad)" font-weight="700">PARTICIÓN</text>${svgFlow(210, 85, 296, 85, 'var(--bad)', 0, 1.8, .9, 4)}` : `<text x="320" y="75" text-anchor="middle" font-size="12" class="t2">red OK · replicación</text>${svgFlow(210, 85, 430, 85, 'var(--acc)', 0, 2.4, 1.2, 4)}${svgFlow(210, 85, 430, 85, 'var(--acc)', 1.2, 2.4, 1.2, 4)}`}
      ${FX()[fx] || ''}</svg>`; fx = '';
      $('.csvg', sim).innerHTML = s; $('.cap', sim).innerHTML = msg;
    };
    const intro = () => draw(mode === 'cp' ? '<b>CP</b> (Redis, MongoDB, Spanner): durante una partición prefiere <b>no responder</b> antes que dar un dato incorrecto. Pulsa «Cortar», luego «Escribir» y luego «Leer».' : '<b>AP</b> (Cassandra, DynamoDB): durante una partición <b>siempre responde</b>, aunque sea con datos viejos. Pulsa «Cortar», luego «Escribir» y luego «Leer».');
    onSeg(sim, 'mode', v => { mode = v; cut = false; v1 = v2 = 30; last = ''; intro(); });
    sim.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; last = '';
      if (a === 'part') { cut = true; fx = 'part'; sfx('cut'); draw('La red entre los nodos se ha cortado. En un sistema distribuido esto <b>va a pasar</b>: P es innegociable.'); }
      else if (a === 'heal') { cut = false; v2 = v1; fx = 'repl'; sfx('send'); setTimeout(() => sfx('ok'), 700); draw('Red reparada: las réplicas se sincronizan y <b>convergen</b> al mismo valor (consistencia eventual en AP).'); }
      else if (a === 'w') {
        if (!cut) { v1 = v2 = 35; fx = 'repl'; sfx('send'); setTimeout(() => sfx('pop'), 700); return draw('Sin partición, la escritura se replica y ambos nodos tienen 35 €. (Aquí manda PACELC: ¿esperas a replicar (C) o respondes ya (L)?)'); }
        fx = 'blocked'; sfx('send'); setTimeout(() => sfx('bad'), 550);
        if (mode === 'cp') { draw('Nodo 1 no puede replicar a Nodo 2. Un sistema <b>CP</b> rechazaría o bloquearía esta escritura (no hay mayoría). Para la demo la aceptamos en Nodo 1: lee en Nodo 2 a ver qué pasa.'); v1 = 35; }
        else { v1 = 35; draw('Sistema <b>AP</b>: Nodo 1 acepta la escritura (35 €) aunque no pueda replicarla. Ahora lee en Nodo 2.'); }
      } else if (a === 'r') {
        if (!cut) { fx = 'rok'; sfx('ok'); return draw(`Lectura en Nodo 2: ${v2} €. Sin partición todo es coherente.`); }
        if (v1 === v2) return draw('Primero escribe en Nodo 1 durante la partición.');
        if (mode === 'cp') { last = 'err'; fx = 'rerr'; sfx('bad'); draw('<b>CP:</b> Nodo 2 sabe que puede estar desactualizado, así que devuelve <b>error/timeout</b>. Los datos son <b>consistentes</b>, pero el sistema <b>no está disponible</b>.'); }
        else { last = 'stale'; fx = 'rstale'; sfx('lock'); draw('<b>AP:</b> Nodo 2 responde <b>30 €</b>, un dato viejo (stale). El sistema está <b>disponible</b>, pero <b>no es consistente</b> hasta que se repare la red.'); }
      } });
    intro();
    Anim.mount(root);
  },
  chuleta: [
    ['CAP', 'Con partición de red solo puedes garantizar 2 de 3 → en la práctica, <b>C o A</b> (P es innegociable)'],
    ['CP', 'Redis, MongoDB, Google Spanner → ante la partición devuelve error antes que datos incorrectos'],
    ['AP', 'Cassandra, DynamoDB → siempre responde, aunque sea con datos stale, y luego converge'],
    ['CA', 'SQL monolítico (no tolera particiones: no está distribuido)'],
    ['PACELC', 'Si <b>P</b>artición → <b>A</b> o <b>C</b>; <b>E</b>lse → <b>L</b>atencia o <b>C</b>onsistencia'],
    ['Clasificación', 'Cassandra y DynamoDB <b>PA/EL</b> · MongoDB, HBase y CockroachDB <b>PC/EC</b> · Redis Cluster <b>PC/EL</b>'],
    ['Spanner', 'TrueTime (relojes atómicos + GPS) → consistencia fuerte global, ~10 ms de coste'],
    ['Práctica', 'La mayoría elige AP y usa quórums para acercarse a C cuando importa']
  ],
  warn: 'La tabla PACELC de la diapositiva T6.2 dice que Cassandra y DynamoDB son <b>PA/EL</b>; el árbol de la chuleta las etiqueta «PA/EC» en una rama. Usa la tabla.',
  quiz: [
    { q: 'Durante un apagón de AWS, Slack eligió <b>AP</b>. ¿Qué notan los usuarios?', o: ['Errores hasta que se repare la red', 'La app sigue funcionando, pero algunos usuarios pueden ver mensajes desactualizados o en distinto orden durante un rato', 'Pérdida segura de mensajes', 'Nada: AP garantiza consistencia'], a: 1, why: 'AP = disponible pero eventual: se ven datos stale hasta que todo converge.' },
    { q: 'Sin ninguna partición, MongoDB sigue priorizando la consistencia sobre la latencia. En PACELC es…', o: ['PA/EL', 'PC/EC', 'PC/EL', 'PA/EC'], a: 1, why: 'Ante partición elige C, y sin partición (Else) también C.' },
    { q: '¿Por qué no tiene sentido «elegir CA» en un sistema distribuido?', o: ['Porque CA es más lento', 'Porque las particiones de red son inevitables: no puedes renunciar a P', 'Porque CA no existe', 'Porque CA solo vale para NoSQL'], a: 1, why: 'CA solo es posible en un sistema monolítico (sin red entre nodos).' }
  ]
});

/* ---------------- 2.3 Quórum ---------------- */
T6.stations.push({
  id: 'quorum', s: 2, title: 'Quórums: W + R > N', nodes: ['Quórum'], src: 'T6.2.3 – T6.2.4',
  one: 'Si W + R > N, el conjunto de réplicas que escribe y el que lee se solapan siempre en al menos una réplica, y esa réplica tiene el dato nuevo.',
  oneSub: 'N replicas, W must ack the write, R answer the read. Overlap ⇒ strong consistency. W+R ≤ N ⇒ you may read stale data.',
  body: () => `<div class="sim" data-sim="q">
    <div class="sim-ctrl"><span class="lbl">N</span><input type="range" min="1" max="7" value="3" data-k="N"><b class="vN"></b>
      <span class="lbl">W</span><input type="range" min="1" max="3" value="2" data-k="W"><b class="vW"></b>
      <span class="lbl">R</span><input type="range" min="1" max="3" value="2" data-k="R"><b class="vR"></b>
      <span class="lbl">Cassandra:</span><button class="btn sm" data-p="one">ONE</button><button class="btn sm" data-p="quorum">QUORUM</button><button class="btn sm" data-p="all">ALL</button></div>
    <div class="legend"><span><i style="background:var(--bluel);border:2px solid var(--blue)"></i>confirmó la escritura (W)</span><span><i style="background:var(--panel2);box-shadow:inset 0 -4px 0 var(--s2)"></i>consultada en la lectura (R)</span><span><i style="background:var(--okl);border:2px solid var(--ok)"></i>solape ✓</span></div>
    <div class="repl"></div><div class="verdict"></div><div class="cap small"></div></div>
  <div class="grid2 blk">
    <div class="kc lc" style="--c:var(--ok)"><h5>W + R &gt; N: siempre se solapan</h5><p>La lectura toca al menos una réplica que recibió la escritura, y se devuelve la versión más nueva.</p>${Anim2.quorum(true)}</div>
    <div class="kc lc" style="--c:var(--bad)"><h5>W + R ≤ N: pueden no tocarse</h5><p>La escritura y la lectura caen en réplicas distintas: la lectura devuelve un dato viejo.</p>${Anim2.quorum(false)}</div></div>
  <div class="blk"><h4>Juega: tumba réplicas, escribe y lee</h4><div class="sim qplay" data-sim="qp">
    <div class="qclient"><button class="btn sm pri" data-a="w">Escribir v2</button><div class="fbox qcl">Cliente</div><button class="btn sm" data-a="r">Leer</button><button class="btn sm ghost" data-a="reset">⟲</button></div>
    <div class="repl qrep"></div><div class="cap"></div></div></div>
  <div class="grid2 blk"><div>${T6.tables.quorum}</div><div>${T6.tables.cassCL}</div></div>
  <div class="grid2 blk"><div><h4 class="small muted">cqlsh — nivel por operación</h4><pre><span class="c">-- CONSISTENCY es un comando de cqlsh (no es CQL)</span>
CONSISTENCY ONE;     INSERT INTO pedidos (...) VALUES (...);
CONSISTENCY <span class="k">QUORUM</span>;  INSERT INTO pedidos (...) VALUES (...);
CONSISTENCY ALL;     INSERT INTO pedidos (...) VALUES (...);
<span class="c">// en un driver: statement.setConsistencyLevel(ConsistencyLevel.QUORUM)</span></pre></div>
    <div class="analog" style="margin:0">Como un jurado: si 2 de 3 miembros aprueban, hay quórum y la decisión es válida. Si solo vota 1, no hay garantía.</div></div>`,
  mount(root) {
    const sim = $('[data-sim=q]', root); const v = { N: 3, W: 2, R: 2 };
    const draw = () => {
      ['W', 'R'].forEach(k => { const el = $(`[data-k=${k}]`, sim); el.max = v.N; v[k] = clamp(v[k], 1, v.N); el.value = v[k]; });
      $('[data-k=N]', sim).value = v.N; ['N', 'W', 'R'].forEach(k => $('.v' + k, sim).textContent = v[k]);
      const { N, W, R } = v; const rep = $('.repl', sim); rep.style.setProperty('--n', N);
      // worst case: write goes to the first W replicas, read asks the last R replicas
      rep.innerHTML = Array.from({ length: N }, (_, i) => { const w = i < W, r = i >= N - R; return `<div class="rbox ${w && r ? 'both' : w ? 'w' : ''} ${r ? 'r' : ''}"><span class="ic">${dbIco()}</span>Réplica ${i + 1}<br><span class="tiny">${w ? 'v2 (nuevo)' : 'v1 (viejo)'}</span></div>`; }).join('');
      const ok = W + R > N, maj = Math.floor(N / 2) + 1, vd = $('.verdict', sim);
      if (vd.dataset.ok !== String(ok)) { if (vd.dataset.ok) sfx(ok ? 'ok' : 'bad'); vd.dataset.ok = ok; vd.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 250 }); } else sfx('tick');
      vd.className = 'verdict ' + (ok ? 'ok' : 'bad');
      vd.innerHTML = ok ? `✓ W + R = ${W + R} &gt; N = ${N} → hay solape en ≥1 réplica → <b>consistencia fuerte</b>${W === N ? ' (escritura lenta)' : R === N ? ' (lectura lenta)' : ''}.`
        : `✗ W + R = ${W + R} ≤ N = ${N} → en el peor caso la lectura consulta réplicas que <b>no</b> recibieron la escritura → <b>puede leer datos stale</b> (consistencia eventual).`;
      $('.cap', sim).innerHTML = `Peor caso dibujado: la escritura llega a las primeras W réplicas y la lectura pregunta a las últimas R. Mayoría (QUORUM) para N=${N}: <b>⌊${N}/2⌋+1 = ${maj}</b>. Con W = R = ${maj}: ${2 * maj} &gt; ${N} ✓. Disponibilidad: toleras que caigan ${N - W} réplica(s) al escribir y ${N - R} al leer.`;
    };
    const qp = $('[data-sim=qp]', root); let ver, dead, busy = false;
    const qBoxes = () => $$('.rbox', qp);
    const qDraw = (hit = {}) => { const rep = $('.qrep', qp); rep.style.setProperty('--n', v.N);
      rep.innerHTML = ver.map((x, i) => `<div class="rbox ${dead[i] ? 'dead' : ''} ${x === 2 ? 'v2' : ''} ${hit.w?.includes(i) ? 'hitw' : ''} ${hit.r?.includes(i) ? 'hitr' : ''}" data-i="${i}"><span class="ic">${dbIco(dead[i])}</span>Réplica ${i + 1}<span class="ver">v${x}</span></div>`).join(''); };
    const qReset = msg => { ver = Array(v.N).fill(1); dead = Array(v.N).fill(false); qDraw(); $('.cap', qp).innerHTML = msg || `N = ${v.N}, W = ${v.W}, R = ${v.R}. <b>Haz clic en una réplica</b> para tumbarla y luego escribe y lee. (Peor caso: la escritura llega a las primeras W réplicas vivas y la lectura pregunta a las últimas R vivas.)`; };
    qp.addEventListener('click', async e => {
      if (busy) return; const box = e.target.closest('.rbox');
      if (box) { const i = +box.dataset.i; dead[i] = !dead[i]; sfx(dead[i] ? 'crash' : 'ok'); qDraw(); return; }
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'reset') return qReset();
      const alive = ver.map((_, i) => i).filter(i => !dead[i]), cl = $('.qcl', qp), cap = $('.cap', qp), need = a === 'w' ? v.W : v.R;
      if (alive.length < need) { sfx('bad'); cl.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 250, iterations: 2 });
        cap.innerHTML = `✗ Solo hay <b>${alive.length}</b> réplica(s) viva(s) y ${a === 'w' ? 'W' : 'R'} = ${need} → la ${a === 'w' ? 'escritura' : 'lectura'} <b>falla</b>: no se reúnen las ${need} respuestas necesarias. Más ${a === 'w' ? 'W' : 'R'} = más consistencia pero menos disponibilidad.`; return; }
      busy = true;
      try {
        if (a === 'w') { const tg = alive.slice(0, v.W);
          await Promise.all(tg.map((i, k) => travel(cl, qBoxes()[i], { color: 'var(--blue)', label: 'v2', delay: k * 110, sound: k ? false : 'send' })));
          tg.forEach(i => ver[i] = 2); qDraw({ w: tg }); sfx('ok');
          cap.innerHTML = `✓ ${v.W} réplica(s) confirman → escritura OK. En el peor caso las demás siguen con <b>v1</b> hasta que se sincronicen.`; }
        else { const tg = alive.slice(-v.R); qDraw({ r: tg });
          await Promise.all(tg.map((i, k) => travel(cl, qBoxes()[i], { color: 'var(--s2)', label: '?', delay: k * 110, sound: k ? false : 'send' })));
          await Promise.all(tg.map((i, k) => travel(qBoxes()[i], cl, { color: ver[i] === 2 ? 'var(--ok)' : 'var(--warn)', label: 'v' + ver[i], delay: k * 110, sound: false })));
          const got = Math.max(...tg.map(i => ver[i])), w2 = ver.some(x => x === 2);
          if (got === 2) { sfx('win'); cap.innerHTML = `✓ Lees <b>v2</b>: al menos una de las ${v.R} réplicas consultadas tenía el dato nuevo (<b>solape</b>) y se devuelve la versión más reciente.`; }
          else { sfx('bad'); cap.innerHTML = !w2 ? 'Lees v1: todavía no has escrito v2. Pulsa «Escribir v2» primero.'
            : `Lees <b>v1 (stale)</b>: ninguna de las ${v.R} réplicas consultadas tenía la escritura. ${v.W + v.R > v.N ? 'Aquí W + R &gt; N, pero la réplica con v2 que daba el solape está <b>caída</b>.' : `W + R = ${v.W + v.R} ≤ N = ${v.N}: no hay solape garantizado.`}`; } }
      } finally { busy = false; }
    });
    $$('input[type=range]', sim).forEach(i => i.addEventListener('input', () => { v[i.dataset.k] = +i.value; draw(); qReset(); }));
    sim.addEventListener('click', e => { const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; const m = Math.floor(v.N / 2) + 1; v.W = v.R = p === 'one' ? 1 : p === 'all' ? v.N : m; draw(); qReset(); });
    draw(); qReset();
    Anim.mount(root);
  },
  chuleta: [
    ['Fórmula', '<b>W + R &gt; N</b> → solape → consistencia fuerte'],
    ['N, W, R', 'N = réplicas totales · W = deben confirmar la escritura · R = responden a la lectura'],
    ['W + R ≤ N', 'La escritura puede quedar en nodos que la lectura no consulta → <b>stale</b> (N=3, W=1, R=1)'],
    ['Mayoría (QUORUM)', '<b>⌊N/2⌋ + 1</b> → N=3: 2 · N=5: 3 (¡no uses el ⌈N/2⌉+1 de la chuleta!)'],
    ['W=2, R=2, N=3', '4 &gt; 3 → fuerte (balance «mayoría activa»)'],
    ['W=N, R=1 / W=1, R=N', 'Fuerte con escritura lenta / fuerte con lectura lenta'],
    ['W=1, R=1', 'Máxima disponibilidad y rapidez, consistencia eventual'],
    ['Cassandra', 'ONE (caché, métricas, IoT) · QUORUM (pedidos, mensajes, pagos) · ALL (finanzas, inventario crítico); <b>por operación</b>']
  ],
  warn: 'La chuleta escribe <code>Q = ⌈N/2⌉ + 1</code>, que para N=3 da 3 (eso sería ALL). La mayoría correcta es <b><code>⌊N/2⌋ + 1</code></b>, la «N/2+1» de la diapositiva T6.1 con división entera.',
  quiz: [
    { q: 'N = 5, W = 2, R = 3. ¿Consistencia fuerte?', o: ['Sí, 5 &gt; 5', 'No: 2 + 3 = 5, que no es &gt; 5', 'Sí, porque R es mayoría', 'Depende de la red'], a: 1, why: 'Hace falta que W + R > N estrictamente; 5 no es mayor que 5.' },
    { q: 'Banca online en Cassandra con RF=3: quieres consistencia fuerte y tolerar la caída de 1 réplica. ¿Qué niveles usas?', o: ['ONE / ONE', 'QUORUM / QUORUM', 'ALL / ALL', 'ONE / ALL'], a: 1, why: '2 + 2 > 3 → fuerte, y cada operación sigue funcionando con 1 réplica caída. ALL no tolera ninguna caída.' },
    { q: 'Para una red social (likes), ¿qué nivel es razonable?', o: ['ALL', 'QUORUM', 'ONE', 'Linearizable'], a: 2, why: 'La consistencia eventual es aceptable y se gana disponibilidad y latencia.' }
  ]
});

/* ---------------- 2.4 Niveles de consistencia + linealizabilidad + read concern ---------------- */
T6.stations.push({
  id: 'niveles', s: 2, title: 'Niveles de consistencia, linealizabilidad y Read Concern', nodes: ['Linealizabilidad', 'MongoDB Read Concern'], src: 'T6.2.1 · T6.2.4',
  one: 'Va de más fuerte (siempre lees el último valor, latencia alta) a más débil (eventual: rápido, pero con una ventana de desfase). En MongoDB se elige con el readConcern.',
  oneSub: 'Linearizable = behaves like a single node processing everything in real-time order. Strongest and slowest.',
  body: () => `<div class="sim"><svg viewBox="0 0 640 96">
      <defs><linearGradient id="gcons" x1="0" x2="1"><stop offset="0" stop-color="var(--blue)"/><stop offset="1" stop-color="var(--s2)"/></linearGradient></defs>
      <rect x="20" y="30" width="600" height="14" rx="7" fill="url(#gcons)"/>
      <text x="20" y="20" font-size="12" font-weight="700" style="fill:var(--blue)">← más consistencia · más latencia</text><text x="620" y="20" font-size="12" font-weight="700" text-anchor="end" style="fill:var(--s2)">más rápido · más desfase →</text>
      ${[[40, 'Linealizable', 'Spanner'], [180, 'Fuerte', 'SQL'], [320, 'Causal', 'Mongo causal'], [450, 'Bounded', 'Cosmos DB'], [590, 'Eventual', 'Cassandra']].map(([x, t, e]) => `<circle cx="${x}" cy="37" r="9" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/><text x="${x}" y="66" text-anchor="middle" font-size="12.5" font-weight="700">${t}</text><text x="${x}" y="82" text-anchor="middle" font-size="11" class="t3">${e}</text>`).join('')}</svg></div>
  <div class="grid2 blk">
    <div class="kc"><h5>Fuerte</h5><p>La lectura siempre devuelve el último valor escrito. Hay que sincronizar antes de responder.</p></div>
    <div class="kc"><h5>Eventual</h5><p>Las réplicas convergen «en algún momento». Puedes leer un valor viejo durante unos ms.</p></div>
    <div class="kc"><h5>Causal</h5><p>Si A causó B, todo nodo ve A antes que B. Ej.: el comentario aparece antes que su like. Se implementa con vectores de causalidad.</p></div>
    <div class="kc"><h5>Bounded staleness</h5><p>La lectura puede estar desfasada, pero como máximo <i>k</i> escrituras o <i>t</i> segundos (Cosmos DB).</p></div></div>
  <div class="blk"><h4>¿Qué devuelve una lectura después de escribir?</h4><div class="sim">${Anim2.timeline()}</div></div>
  <div class="blk"><h4>Fuerte vs eventual vs causal</h4><div class="sim" data-sim="se"><div class="sim-ctrl">${segHTML('m', [['f', 'Fuerte'], ['e', 'Eventual'], ['c', 'Causal (comentario → like)']], 'f')}</div><div class="seq"></div><div class="cap"></div><div class="bar"></div></div></div>
  <div class="blk"><h4>MongoDB Read Concern</h4><div class="sim" data-sim="rc">
    <div class="sim-ctrl">${segHTML('rc', [['local', 'local'], ['majority', 'majority'], ['linearizable', 'linearizable']], 'local')}</div>
    <div class="grid3 rcv"></div><div class="cap"></div></div>
    <pre>db.pedidos.find({}).readConcern(<span class="s">"local"</span>)         <span class="c">// rápido, puede ver datos no replicados</span>
db.pedidos.find({}).readConcern(<span class="s">"majority"</span>)      <span class="c">// solo lo confirmado por la mayoría</span>
db.pedidos.find({}).readConcern(<span class="s">"linearizable"</span>)  <span class="c">// siempre el último valor (lento)</span></pre>
    ${T6.tables.readConcern}</div>
  <div class="case"><b>Linealizabilidad</b> = la lectura devuelve el resultado de la última escritura completada con éxito, como si un solo nodo lo procesara todo en orden. Se diferencia de la <i>sequential consistency</i> en que respeta el <b>tiempo real</b>, no solo el orden del programa.</div>
  <div class="case"><b>Werner Vogels (CTO de Amazon, 2009):</b> «si no se realizan nuevas actualizaciones, eventualmente todas las réplicas convergerán». La clave es la <b>ventana de convergencia</b>. Ejemplos: tweets en Europa con ~100 ms de retraso, comentarios de YouTube con ~200 ms, carrito de Amazon.</div>`,
  mount(root) {
    const se = $('[data-sim=se]', root); const L = ['Cliente', 'Primario', 'Réplica'];
    const D = {
      f: { m: [{ f: 0, t: 1, l: 'UPDATE precio = 35', s: 0 }, { f: 1, t: 2, l: 'sincronizar ANTES de responder', s: 1 }, { f: 2, t: 1, l: 'ACK', s: 2 }, { f: 1, t: 0, l: 'OK', s: 3, c: 'ok' }, { f: 0, t: 2, l: 'SELECT precio → 35 €', s: 4, c: 'ok' }], st: [['', '35', '30'], ['', '35', '30→35'], ['', '35', '35'], ['✓', '35', '35'], ['35 ✓', '35', '35']],
        c: ['El cliente actualiza el precio.', 'El primario sincroniza con la réplica <b>antes</b> de responder…', '…espera el ACK…', '…y solo entonces confirma. Latencia alta.', 'Cualquier lectura, incluso en la réplica, devuelve <b>siempre el último valor</b>.'] },
      e: { m: [{ f: 0, t: 1, l: 'UPDATE precio = 35', s: 0 }, { f: 1, t: 0, l: 'OK (sin esperar)', s: 1, c: 'ok' }, { f: 0, t: 2, l: 'SELECT precio → 30 € (stale)', s: 2, c: 'bad' }, { f: 1, t: 2, l: '…ms después: sincroniza', s: 3, d: 1 }, { f: 0, t: 2, l: 'SELECT precio → 35 € (convergió)', s: 4, c: 'ok' }], st: [['', '35', '30'], ['✓', '35', '30'], ['30 (viejo)', '35', '30'], ['', '35', '35'], ['35 ✓', '35', '35']],
        c: ['El cliente actualiza el precio.', 'El primario responde OK <b>sin esperar</b> a la réplica. Es rápido.', 'Una lectura en la réplica devuelve <b>30 €, un dato viejo</b>: es la ventana de desfase.', 'Unos milisegundos después, la réplica se sincroniza.', 'Ahora sí devuelve 35 €: <b>ha convergido</b>. Eso es la consistencia eventual.'] },
      c: { m: [{ f: 0, t: 1, l: 'A: publicar comentario', s: 0 }, { f: 0, t: 1, l: 'B: like (A → B)', s: 1 }, { f: 1, t: 2, l: 'sincronizar A y B en orden causal', s: 2 }, { f: 0, t: 2, l: 'leer timeline → comentario, luego like', s: 3, c: 'ok' }], st: [['', 'A', '—'], ['', 'A, B', '—'], ['', 'A, B', 'A → B'], ['✓', 'A, B', 'A, B']],
        c: ['Un usuario publica un comentario (A).', 'Después da like a ese comentario (B). B depende causalmente de A.', 'La consistencia causal garantiza que todo nodo recibe A antes que B.', 'Ningún nodo muestra el like sin el comentario. Con consistencia eventual pura podría pasar, porque los mensajes viajan por caminos distintos.'] }
    };
    let m = 'f', stp; const draw = i => { $('.seq', se).innerHTML = seqSVG(L, D[m].m, i, D[m].st); $('.cap', se).innerHTML = `<b>Paso ${i + 1}.</b> ${D[m].c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', se), D[m].c.length, draw); };
    onSeg(se, 'm', x => { m = x; init(); }); init();

    const rc = $('[data-sim=rc]', root);
    const R = {
      local: [1, 'Mínima', 1, 'Posible doble venta', 'La réplica de Madrid responde al instante, pero si Tokio aún no se ha sincronizado, otro cliente en Tokio puede comprar el mismo producto. Úsalo para feeds, métricas y dashboards.'],
      majority: [2, 'Media', 2, 'Seguro', 'Solo se leen datos que ya tiene la mayoría de réplicas, así que no se ve nada que pueda deshacerse con un rollback. Úsalo para pagos y pedidos.'],
      linearizable: [3, 'Alta', 3, 'Máxima', 'La lectura siempre devuelve el último valor escrito, como si hubiera un solo nodo. Úsalo para transferencias y concurrencia estricta.']
    };
    /* two meters that slide when the level changes (latency: more is worse; safety: more is better) */
    const C3 = ['var(--ok)', 'var(--warn)', 'var(--bad)'];
    $('.rcv', rc).innerHTML = `<div class="stat"><span class="tiny">Latencia</span><div class="meter"><i data-m="lat"></i></div><b data-v="lat"></b></div><div class="stat"><span class="tiny">Seguridad</span><div class="meter"><i data-m="saf"></i></div><b data-v="saf"></b></div><div class="stat"><span class="tiny">readConcern</span><b class="mono" data-v="k"></b></div>`;
    const dr = k => { const [lat, latL, saf, safL, txt] = R[k];
      Object.assign($('[data-m=lat]', rc).style, { width: lat * 33.3 + '%', background: C3[lat - 1] }); $('[data-v=lat]', rc).textContent = latL;
      Object.assign($('[data-m=saf]', rc).style, { width: saf * 33.3 + '%', background: C3[3 - saf] }); $('[data-v=saf]', rc).textContent = safL;
      $('[data-v=k]', rc).textContent = `"${k}"`; $('.cap', rc).innerHTML = txt; };
    onSeg(rc, 'rc', dr); dr('local');
    Anim.mount(root);
  },
  chuleta: [
    ['Fuerte', 'Siempre el último valor · latencia alta · SQL tradicional, Spanner'],
    ['Eventual', 'Convergen eventualmente · latencia baja · Cassandra, DynamoDB'],
    ['Causal', 'Respeta el orden causal (comentario antes que like) · MongoDB causal consistency · vectores de causalidad'],
    ['Bounded staleness', 'Desfase máximo de k escrituras o t segundos · Cosmos DB'],
    ['Linealizabilidad', 'La más fuerte: como un solo nodo; respeta el <b>tiempo real</b> (≠ sequential consistency)'],
    ['readConcern local', 'Lee del nodo; puede ver datos no replicados → feeds, métricas'],
    ['readConcern majority', 'Solo datos confirmados por la mayoría → pagos, pedidos'],
    ['readConcern linearizable', 'Último valor → transferencias (lento)'],
    ['readConcern snapshot', 'Vista consistente → transacciones multi-documento'],
    ['Vogels (2009)', 'Sin nuevas actualizaciones, todas las réplicas convergen; importa la ventana de convergencia']
  ],
  quiz: [
    { q: 'Reservas de vuelos: ¿qué nivel usas para <b>mostrar disponibilidad</b> y cuál para <b>confirmar la reserva</b>?', o: ['Fuerte para las dos', 'Eventual para mostrar (tolera un desfase) y fuerte/majority para confirmar', 'Eventual para las dos', 'Fuerte para mostrar y eventual para confirmar'], a: 1, why: 'La misma app puede necesitar distintos niveles por operación: el listado tolera stale, la confirmación no.' },
    { q: 'En MongoDB, ¿qué readConcern garantiza que no lees un dato que luego podría deshacerse en un failover?', o: ['local', 'majority', 'available', 'snapshot'], a: 1, why: 'Lo confirmado por la mayoría sobrevive a la elección de un nuevo primario.' },
    { q: 'Ves el like de un comentario antes que el propio comentario. ¿Qué garantía <b>no</b> se cumple?', o: ['Durabilidad', 'Consistencia causal', 'Disponibilidad', 'Atomicidad'], a: 1, why: 'El like depende causalmente del comentario y debería verse después.' }
  ]
});

/* ---------------- 2.5 Vector clocks ---------------- */
T6.stations.push({
  id: 'vclocks', s: 2, title: 'Vector clocks: detectar conflictos', nodes: ['Vector Clocks'], src: 'T6.2.4',
  one: 'Un timestamp dice cuándo pasó algo; un vector de relojes dice en qué orden. Si ningún vector domina al otro, las operaciones fueron concurrentes y hay un conflicto que resolver.',
  oneSub: 'Each node keeps one counter per node. V1 ≤ V2 component-wise ⇒ V1 happened-before V2. Neither ≤ the other ⇒ concurrent ⇒ conflict.',
  body: () => `<div class="sim" data-sim="vc">
    <div class="sim-ctrl"><span class="lbl">Evento local:</span><button class="btn sm" data-a="l" data-n="0">A</button><button class="btn sm" data-a="l" data-n="1">B</button><button class="btn sm" data-a="l" data-n="2">C</button>
      <span class="lbl">Enviar:</span><button class="btn sm" data-a="s" data-f="0" data-t="1">A → B</button><button class="btn sm" data-a="s" data-f="1" data-t="2">B → C</button><button class="btn sm" data-a="s" data-f="2" data-t="0">C → A</button><button class="btn sm" data-a="s" data-f="0" data-t="2">A → C</button>
      <span class="lbl">Carrito Dynamo:</span><button class="btn sm" data-a="cart" data-r="1">1 · Ediciones concurrentes</button><button class="btn sm" data-a="cart" data-r="2">2 · B ve antes la edición de A</button><button class="btn sm" data-a="reset">⟲</button></div>
    <div class="vc-lanes"></div>
    <div class="cap">Crea eventos y luego <b>haz clic en dos eventos</b> para compararlos.</div></div>
  <div class="grid3 blk">
    <div class="kc"><h5>Evento local</h5><p>El nodo incrementa <b>su propio</b> contador.</p>${Anim2.vcLocal()}</div>
    <div class="kc"><h5>Recibir un mensaje</h5><p>Se queda con el <b>máximo</b> componente a componente y luego incrementa el suyo.</p>${Anim2.vcRecv()}</div>
    <div class="kc"><h5>Comparar</h5><p>V1 ≤ V2 en todos los componentes → V1 <b>causó</b> V2. Si no, son <b>concurrentes</b> → conflicto (LWW o fusión por la app).</p>${Anim2.vcCompare()}</div></div>
  <div class="case"><b>Carrito de Amazon (Dynamo):</b> los dos nodos parten del mismo carrito vacío. Durante una partición, un usuario añade «zapatos» en el nodo A (<code>A: 1, B: 0</code>) y otro añade «calcetines» en el nodo B (<code>A: 0, B: 1</code>). Al resolverse, <b>a cada copia le falta una edición</b> → conflicto detectado → la app <b>fusiona</b> los carritos (zapatos + calcetines). Sin vector clocks, una de las dos escrituras se perdería en silencio.</div>
  <pre><span class="c"># Escritura concurrente en Dynamo (diapositiva)</span>
Nodo A: precio = 10 → VC {A:1}      Nodo B: precio = 15 → VC {B:1}
<span class="c">--- partición ---</span>
Nodo A: precio = 20 → VC {A:2}      Nodo B: precio = 25 → VC {B:2}
<span class="k">{A:2} vs {B:2} → CONFLICTO</span> → Dynamo usa LWW / la aplicación decide</pre>`,
  mount(root) {
    const sim = $('[data-sim=vc]', root); const NM = ['A', 'B', 'C']; let ev, clk, sel, fresh = [];
    const reset = () => { ev = [[], [], []]; clk = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; sel = []; draw('Crea eventos y luego <b>haz clic en dos eventos</b> para compararlos.'); };
    const vs = v => '{' + v.map((x, i) => x ? `${NM[i]}:${x}` : null).filter(Boolean).join(', ') + '}';
    const push = (n, label) => { fresh.push(n + ':' + ev[n].length); ev[n].push({ v: clk[n].slice(), label, id: n + ':' + ev[n].length }); };
    const local = (n, label) => { clk[n][n]++; push(n, label || 'local'); };
    const send = (f, t) => { clk[f][f]++; push(f, 'envía→' + NM[t]); const msg = clk[f].slice(); clk[t] = clk[t].map((x, i) => Math.max(x, msg[i])); clk[t][t]++; push(t, 'recibe←' + NM[f]); };
    const leq = (a, b) => a.every((x, i) => x <= b[i]);
    const draw = msg => {
      $('.vc-lanes', sim).innerHTML = NM.map((n, i) => `<div class="vc-lane"><b>Nodo ${n}</b>${ev[i].map(e => `<button class="vc-ev ${sel.includes(e.id) ? 'sel' : ''} ${fresh.includes(e.id) ? 'new' : ''}" data-id="${e.id}" title="${e.label}">${vs(e.v)}<br><span class="tiny">${e.label}</span></button>`).join('<span class="tiny">→</span>') || '<span class="tiny">sin eventos</span>'}</div>`).join('');
      if (msg) $('.cap', sim).innerHTML = msg; fresh = [];
    };
    /* cart scenarios: [step, cart, [A, B] version counters] per copy */
    const CA = [['Inicio', '(vacío)', [0, 0]], ['Añade zapatos', 'Zapatos', [1, 0]]];
    const CART = { 1: [CA, [['Inicio', '(vacío)', [0, 0]], ['Añade calcetines', 'Calcetines', [0, 1]]]],
      2: [CA, [['Inicio', '(vacío)', [0, 0]], ['Recibe la edición de A', 'Zapatos', [1, 0]], ['Añade calcetines', 'Zapatos + calcetines', [1, 1]]]] };
    const cart = r => {
      const card = (n, rows, win) => `<div class="cart-card ${win ? 'win' : ''}"><b>Copia del nodo ${n}</b>${rows.map(([w, it, v], i) => `<div class="cart-row ${i === rows.length - 1 ? 'last' : ''}"><span class="tiny">${w}</span><span><span class="cart-k">Carrito</span>${it}</span><span><span class="cart-k">Contadores de versión</span><code>A: ${v[0]}, B: ${v[1]}</code></span></div>`).join('')}</div>`;
      $('.vc-lanes', sim).innerHTML = `<div class="cart-pair">${card('A', CART[r][0])}${card('B', CART[r][1], r === 2)}</div>`;
      $('.cap', sim).innerHTML = r === 1
        ? `<div class="verdict bad">A cada copia le falta una edición.</div><p class="tiny"><code>A: 1, B: 0</code> frente a <code>A: 0, B: 1</code>: ningún vector es ≤ el otro → concurrentes → conflicto. Lo que ocurre según cómo se resuelva:</p>
          <table class="cart-out"><tr><th>Quedarse con la copia de A</th><th>Quedarse con la copia de B</th><th>Fusionar las adiciones</th></tr><tr><td class="bad">Zapatos. Se pierden los calcetines.</td><td class="bad">Calcetines. Se pierden los zapatos.</td><td class="ok">Zapatos y calcetines.</td></tr></table>
          <p class="tiny">Quedarse con una sola copia es lo que hace LWW. Dynamo deja que la app fusione. Prueba ahora el escenario 2.</p>`
        : `<div class="verdict ok">La copia de B ya incluye las dos ediciones, así que puede sustituir a la de A sin riesgo.</div><p class="tiny"><code>A: 1, B: 0</code> ≤ <code>A: 1, B: 1</code> en todos los contadores → la edición de A ocurrió antes que la de B → sin conflicto, no se pierde nada.</p>`;
      sfx(r === 1 ? 'bad' : 'ok');
    };
    sim.addEventListener('click', e => {
      const evb = e.target.closest('.vc-ev');
      if (evb) { const id = evb.dataset.id; sel = sel.includes(id) ? sel.filter(x => x !== id) : [...sel.slice(-1), id];
        if (sel.length === 2) { const [a, b] = sel.map(id => { const [n, k] = id.split(':').map(Number); return ev[n][k].v; });
          const r = leq(a, b) && !leq(b, a) ? `<b>${vs(a)} → ${vs(b)}</b>: el primero ≤ el segundo en todos los componentes, así que <b>lo causó</b> (happened-before). Sin conflicto.`
            : leq(b, a) && !leq(a, b) ? `<b>${vs(b)} → ${vs(a)}</b>: el segundo causó el primero. Sin conflicto.`
            : leq(a, b) ? 'Son el mismo vector.' : `<b>${vs(a)} ∥ ${vs(b)}</b>: ninguno domina al otro → <b>CONCURRENTES → conflicto</b>. La aplicación debe resolverlo (LWW o fusión).`;
          sfx(r.includes('CONCURRENTES') ? 'bad' : 'ok'); return draw(r); }
        return draw('Elige un segundo evento para comparar.'); }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; sel = [];
      if (a === 'reset') return reset();
      if (a === 'l') { sfx('pop'); local(+b.dataset.n); return draw('Evento local: el nodo incrementa <b>su</b> contador.'); }
      if (a === 's') { const f = +b.dataset.f, t = +b.dataset.t; send(f, t); const rid = t + ':' + (ev[t].length - 1);
        draw('Mensaje: el emisor incrementa su contador; el receptor toma el <b>máximo</b> componente a componente y luego incrementa el suyo.');
        const re = $(`[data-id="${rid}"]`, sim); re.classList.add('late');
        travel($(`[data-id="${f}:${ev[f].length - 1}"]`, sim), re, { label: 'VC', ms: 600, delay: 150 }).then(() => sfx('pop')); return; }
      if (a === 'cart') { ev = [[], [], []]; clk = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; return cart(+b.dataset.r); }
    });
    reset();
    Anim.mount(root);
  },
  chuleta: [
    ['Vector clock', 'Cada nodo mantiene <b>un contador por cada nodo</b> conocido'],
    ['Timestamp vs VC', 'El timestamp dice «cuándo»; el VC dice «en qué orden» (como un carnet de firmas)'],
    ['Reglas', 'Evento local: +1 al propio · Recibir: máximo componente a componente, luego +1'],
    ['V1 → V2', 'V1 ≤ V2 en todos los componentes ⇒ V1 causó V2'],
    ['Concurrentes', 'Incomparables (p. ej. <code>{A:2}</code> vs <code>{B:2}</code>) ⇒ <b>conflicto</b> que resuelve la app (LWW o merge)'],
    ['Dynamo', 'Carrito: fusiona zapatos + calcetines; sin VC una escritura se perdería en silencio']
  ],
  quiz: [
    { q: '¿<code>{A:2, B:1}</code> vs <code>{A:1, B:2}</code>?', o: ['El primero causó el segundo', 'El segundo causó el primero', 'Son concurrentes → conflicto', 'Son iguales'], a: 2, why: 'A: 2 > 1, pero B: 1 < 2 → ninguno domina.' },
    { q: '¿<code>{A:1, B:1}</code> vs <code>{A:2, B:1}</code>?', o: ['Concurrentes', 'El primero causó el segundo (happened-before)', 'El segundo causó el primero', 'No se puede saber'], a: 1, why: 'Todos los componentes son ≤ y al menos uno es menor.' },
    { q: '¿Qué hace la aplicación (estilo Dynamo) al detectar vectores incomparables en un carrito?', o: ['Descarta los dos', 'Fusiona ambas versiones (o aplica LWW)', 'Bloquea la fila', 'Reinicia el nodo'], a: 1, why: 'El conflicto se resuelve en la capa de aplicación.' }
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
  id: 'concurrencia', s: 2, title: 'Control de concurrencia e idempotencia', nodes: ['Concurrencia', 'Idempotencia'], src: 'T6.2.5 · chuleta §5',
  one: 'Dos usuarios escriben el mismo dato a la vez. Puedes bloquear antes (pesimista: dos Bizums a la misma tienda), detectar el conflicto al escribir (optimista: dos editores de la misma página), hacerlo en una sola sentencia atómica (mixta) o reservar con caducidad (soft hold).',
  oneSub: 'Pessimistic = lock first. Optimistic = check version on write, retry on 409. Mixed = one atomic conditional UPDATE. Soft hold = Redis SETNX + TTL.',
  body: () => `<div class="sim" data-sim="race"><div class="sim-ctrl">${segHTML('str', [['pes', 'Pesimista'], ['opt', 'Optimista'], ['mix', 'Mixta'], ['soft', 'Soft hold']], 'pes')}</div>
    <div class="seq"></div><div class="bar"></div><div class="grid2" style="align-items:start"><pre class="code"></pre><div class="cap"></div></div></div>
  <div class="blk">${T6.tables.concurrency}</div>
  <div class="grid2 blk">
    <div class="terms">
      <div class="kc lc" style="--c:var(--s2)"><h5>Contención</h5><p>Cuántos procesos compiten por los mismos datos (alta en el saldo de una cuenta, baja en un catálogo).</p></div>
      <div class="kc lc" style="--c:var(--ok)"><h5>Throughput</h5><p>Operaciones completadas por unidad de tiempo (ops/s).</p></div>
      <div class="kc lc" style="--c:var(--blue)"><h5>Overhead</h5><p>El «impuesto» de coordinar (locks, comprobaciones de versión, TTL).</p></div></div>
    <div class="kc lc" style="--c:var(--bad)"><h5>Deadlock</h5><p>A bloquea la fila 1 y espera la 2; B bloquea la 2 y espera la 1 → esperan para siempre. Riesgo real en el pesimista.</p>${Anim2.deadlock()}</div></div>
  <div class="blk">${dragSortHTML([['Bizum (transferir saldo)', 'Pesimista'], ['Ticketmaster (500.000 personas, 50.000 entradas)', 'Optimista'], ['Wallapop (1 artículo, pocos compradores)', 'Mixta'], ['Booking/Airbnb (habitación 15 min mientras pagas)', 'Soft hold']], ['Pesimista', 'Optimista', 'Mixta', 'Soft hold'], '¿Qué estrategia usa cada empresa? Arrastra')}</div>
  <div class="blk"><h4>Idempotencia</h4>
  <div class="grid2" style="margin-bottom:12px">
    <div class="kc"><h5>Repetir la misma petición</h5><p><code>SET</code> deja siempre el mismo estado; <code>INCR</code> suma en cada reintento.</p>${Anim2.idemSetIncr()}</div>
    <div class="kc"><h5>Patrón requestId</h5><p>El servidor guarda los IDs ya procesados y descarta un reintento con el mismo ID.</p>${Anim2.idemReqId()}</div></div>
  <div class="sim" data-sim="idem">
    <div class="sim-ctrl">${segHTML('id', [['no', 'Sin requestId (INCR)'], ['si', 'Con requestId']], 'no')}<button class="btn sm pri" data-a="send">Enviar «añadir 1 entrada»</button><button class="btn sm" data-a="retry">Timeout → reenviar</button><button class="btn sm" data-a="reset">⟲</button></div>
    <div class="grid3"><div class="stat"><span class="tiny">entradas en el carrito</span><span class="big-num cnt">0</span></div><div class="stat"><span class="tiny">peticiones recibidas</span><span class="big-num req">0</span></div><div class="stat"><span class="tiny">requestIds procesados</span><span class="mono ids small">—</span></div></div>
    <div class="cap"></div></div></div>
  <div class="case"><b>Black Friday en Amazon:</b> stock con <code>UPDATE productos SET stock = stock - 1 WHERE id = ? AND stock &gt;= 1</code> (si afecta 0 filas → 409), carrito en Redis (eventual) y pagos con ACID en MySQL.</div>`,
  mount(root) {
    const sim = $('[data-sim=race]', root); const L = ['Ana', 'BD / Redis', 'Luis'];
    const D = {
      pes: { L: ['Ana', 'BD: cuenta tienda', 'Luis'], big: 1,
        code: `-- Ana paga 30 € (Luis, igual con 20 €)\nBEGIN;\nSELECT saldo FROM cuentas\n  WHERE id = 'tienda'\n  FOR UPDATE;        -- 🔒 bloquea la fila\nUPDATE cuentas SET saldo = saldo + 30\n  WHERE id = 'tienda';\nCOMMIT;              -- 🔓 libera el lock`,
        m: [{ f: 0, t: 1, l: 'SELECT saldo … FOR UPDATE', s: 0 }, { f: 1, t: 0, l: '200 € · fila bloqueada 🔒', s: 0, c: 'bad' },
          { f: 2, t: 1, l: 'SELECT saldo … FOR UPDATE', s: 1 }, { f: 2, l: '⏳ espera: fila bloqueada', s: 1, c: 'warn' },
          { f: 0, t: 1, l: 'UPDATE saldo = 200 + 30', s: 2 }, { f: 0, t: 1, l: 'COMMIT → libera 🔓', s: 3, c: 'ok' },
          { f: 1, t: 2, l: 'lock concedido → 230 € 🔒', s: 4, c: 'bad' }, { f: 2, t: 1, l: 'UPDATE saldo = 230 + 20', s: 5 }, { f: 2, t: 1, l: 'COMMIT → libera 🔓', s: 6, c: 'ok' }],
        locks: [{ lane: 1, a: 1, b: 5, l: 'lock de Ana' }, { lane: 2, a: 3, b: 6, c: 'warn', l: 'Luis espera' }, { lane: 1, a: 6, b: 8, l: 'lock de Luis' }],
        st: [['paga 30 €', '200 €', ''], ['paga 30 €', '200 €', 'paga 20 €'], ['paga 30 €', '230 € (sin COMMIT)', 'esperando'], ['✓ pagado', '230 €', 'esperando'], ['✓', '230 €', 'lee 230 €'], ['✓', '250 € (sin COMMIT)', 'paga 20 €'], ['✓', '250 € ✓', '✓ pagado']],
        c: ['Ana paga 30 € a la tienda por Bizum. Lee el saldo con <code>FOR UPDATE</code>: <b>la fila queda bloqueada</b> (barra roja) hasta su COMMIT (<b>bloqueo exclusivo</b>). Bloquea <i>antes</i> de operar porque da por hecho que habrá conflicto: de ahí «pesimista».',
          'Luis paga 20 € a la <b>misma</b> tienda a la vez. Su <code>SELECT … FOR UPDATE</code> choca con el lock: <b>no falla, espera</b> (barra ámbar). Esto es la <b>contención</b>: muchos clientes escribiendo en la misma fila.',
          'Ana actualiza: 200 + 30 = 230 €. Hasta el COMMIT, nadie más ve ese 230 € (<b>aislamiento</b>, la I de ACID). Luis sigue esperando y su pago tarda más (<b>latencia</b> añadida).',
          'COMMIT de Ana: el cambio queda confirmado de forma permanente (<b>durabilidad</b>, la D de ACID) y <b>el lock se libera</b> (fin de la barra roja).',
          'Ahora Luis obtiene el lock y lee el saldo <b>actual</b>: 230 €, no los 200 € de antes: siempre opera sobre el último valor confirmado (<b>consistencia fuerte</b>).',
          'Luis escribe 230 + 20 = 250 €. Todo el ciclo leer → calcular → escribir (<b>read-modify-write</b>) está protegido por el lock: nadie puede meterse en medio.',
          'COMMIT de Luis: saldo final correcto, <b>250 €</b>. Sin el lock, los dos habrían leído 200 € y el último en escribir dejaría 220 €: el pago de Ana se perdería (<i>lost update</i>). El precio: Luis estuvo esperando todo el tiempo (<b>throughput bajo</b> y más <b>overhead</b> de coordinación) y, si se bloquean varias filas, hay riesgo de <b>deadlock</b>.'] },
      opt: { L: ['Ana (editora)', 'CMS: página /inicio', 'Luis (editor)'], btn: ['Comprar', 'Contacto'],
        code: `-- 1. Leer sin bloquear (v = 7)\nSELECT contenido, version FROM paginas\n  WHERE id = 'inicio';\n-- 2. Cada editor trabaja en su copia\n-- 3. Guardar si la versión sigue igual\nUPDATE paginas\n  SET contenido = @nuevo,\n      version = version + 1\n  WHERE id = 'inicio' AND version = 7;\n-- 1 fila  → guardado (v8)\n-- 0 filas → 409 → recargar y decidir`,
        m: [{ f: 0, t: 1, l: 'GET página → v7', s: 0 }, { f: 2, t: 1, l: 'GET página → v7', s: 0 },
          { f: 0, l: 'quita el botón «Contacto»', s: 1 }, { f: 2, l: 'pinta «Contacto» de verde', s: 1 },
          { f: 0, t: 1, l: 'UPDATE … WHERE version = 7', s: 2 }, { f: 1, t: 0, l: '1 fila ✓ → v8', s: 2, c: 'ok' },
          { f: 2, t: 1, l: 'UPDATE … WHERE version = 7', s: 3 }, { f: 1, t: 2, l: '0 filas → 409 Conflict', s: 3, c: 'bad' },
          { f: 2, t: 1, l: 'GET página → v8', s: 4 }, { f: 2, l: 'el botón ya no existe → decide', s: 4 }],
        pages: [[{ v: 7, c: 'n' }, { v: 7, c: 'n' }, { v: 7, c: 'n' }],
          [{ v: 7, f: 'edit', n: 'sin guardar' }, { v: 7, c: 'n' }, { v: 7, c: 'g', f: 'edit', n: 'sin guardar' }],
          [{ v: 8, f: 'ok', n: '✓ guardada' }, { v: 8, f: 'ok', n: 'nueva versión' }, { v: 7, c: 'g', f: 'edit', n: 'sin guardar' }],
          [{ v: 8, f: 'ok', n: '✓ guardada' }, { v: 8, f: 'ok', n: 'nueva versión' }, { v: 7, c: 'g', f: 'stale', n: '✗ copia obsoleta' }],
          [{ v: 8 }, { v: 8 }, { v: 8, n: 'recargada' }]],
        c: ['Ana y Luis abren la misma página para editarla. Los dos leen la <b>versión 7</b>. Nadie bloquea nada (<b>sin overhead</b> de locks): pueden trabajar a la vez (<b>throughput alto</b>).',
          'Cada uno edita <b>su copia</b>. Ana quita el botón «Contacto»; Luis lo pinta de verde. El CMS todavía no sabe nada: se da por hecho que no habrá conflicto, de ahí «optimista».',
          'Ana guarda primero, con la condición <code>version = 7</code>. Comprobar la versión y escribir van en una sola sentencia (<b>atómico</b>): nadie puede colarse entre la comprobación y la escritura. Se cumple → 1 fila → la página pasa a <b>v8</b>, sin «Contacto».',
          'Luis guarda con <code>version = 7</code>, pero ya es 8 → <b>0 filas → 409</b> (el conflicto se <b>detecta</b> al escribir, no se evita antes). Su copia está <b>obsoleta</b>: edita un botón que ya no existe. Sin versión, su guardado habría sobrescrito la página entera y <b>resucitado</b> el botón que Ana quitó (<i>lost update</i>).',
          'Luis recarga la v8 y decide con el estado real (aquí, ya no hay botón que pintar). Coste: solo el que pierde repite trabajo (<b>reintento</b>; si es automático, con <b>backoff exponencial</b>), y sin conflicto nadie espera (<b>baja latencia</b>). Por eso conviene con <b>baja contención</b>: conflictos raros.'] },
      mix: { code: `UPDATE productos\n  SET reservado = true, reservado_por = 42\n  WHERE id = 100 AND reservado = false;\n-- affected_rows = 1 → reserva OK\n-- affected_rows = 0 → otro ya lo reservó`,
        m: [{ f: 0, t: 1, l: 'UPDATE … WHERE reservado=false', s: 0 }, { f: 1, t: 0, l: '1 fila ✓', s: 1, c: 'ok' }, { f: 2, t: 1, l: 'UPDATE … WHERE reservado=false', s: 2 }, { f: 1, t: 2, l: '0 filas → «ya lo compraron»', s: 2, c: 'bad' }],
        st: [['', 'reservado=false', ''], ['✓', 'reservado=true', ''], ['✓', 'reservado=true', '✗']],
        c: ['Ana lanza <b>una sola sentencia</b>: sin BEGIN/COMMIT y sin SELECT previo. Comprobar <code>reservado = false</code> y marcarlo es indivisible (<b>atómico</b>) y cuesta una sola ida y vuelta a la BD (<b>baja latencia</b>).', 'La condición <code>reservado = false</code> se cumple → 1 fila → reservado. La BD solo bloquea la fila durante esa sentencia: microsegundos, no toda una transacción (<b>overhead</b> mínimo).', 'La misma sentencia de Luis ya no cumple la condición → 0 filas, al instante. Es simple y rapidísimo (<b>throughput alto</b>, sin riesgo de <b>deadlock</b>: no hay transacción larga). Wallapop.'] },
      soft: { code: `SETNX reserva:habitacion:42 usuario:12345\nEXPIRE reserva:habitacion:42 900   # 15 min\n# mejor (atómico): SET key val NX EX 900\n# pago OK → DEL reserva:habitacion:42\n# sin pago → expira sola`,
        m: [{ f: 0, t: 1, l: 'SETNX reserva:hab:42 + EXPIRE 900', s: 0 }, { f: 1, t: 0, l: '1 → hold 15 min ✓', s: 0, c: 'ok' }, { f: 2, t: 1, l: 'SETNX reserva:hab:42', s: 1 }, { f: 1, t: 2, l: '0 → ocupada', s: 1, c: 'bad' }, { f: 1, l: 'TTL expira (Ana no pagó)', s: 2 }, { f: 2, t: 1, l: 'SETNX → 1 ✓', s: 3, c: 'ok' }],
        st: [['hold', 'key (TTL 900)', ''], ['hold', 'key (TTL 612)', '✗'], ['…', '(sin key)', ''], ['', 'key Luis', '✓ hold']],
        c: ['Ana selecciona la habitación: Redis crea la reserva <b>solo si no existe</b> (NX). Comprobar «¿existe?» y crear la clave es una sola operación indivisible (<b>atómico</b>): Redis ejecuta cada comando entero antes del siguiente, así que dos usuarios nunca pueden crear la misma reserva. Lleva un TTL de 15 min. Ojo: <code>SETNX</code> + <code>EXPIRE</code> son dos comandos; <code>SET … NX EX 900</code> hace las dos cosas de forma atómica (si el cliente cae entre ambos, la clave se quedaría sin caducidad).', 'Luis lo intenta: la clave existe → 0 → ocupada. La respuesta es inmediata, sin cola ni espera (<b>baja latencia</b>: Redis trabaja en memoria y, a diferencia del pesimista, no hace esperar).', 'Ana no paga: el <b>TTL expira</b> y la reserva se libera sola, sin intervención humana ni proceso de limpieza (<b>caducidad automática</b>).', 'Luis ya puede reservar. Nadie bloquea el inventario indefinidamente: el TTL evita reservas «huérfanas» si un cliente desaparece (<b>disponibilidad</b> del inventario). Booking/Airbnb.'] }
    };
    let k = 'pes', stp; const draw = i => { $('.seq', sim).innerHTML = D[k].L ? raceSVG(D[k].L, D[k], i) : seqSVG(L, D[k].m, i, D[k].st); $('.code', sim).textContent = D[k].code; $('.cap', sim).innerHTML = `<b>Paso ${i + 1}.</b> ${D[k].c[i]}`; };
    const init = () => { stp && stp.stop(); stp = stepper($('.bar', sim), D[k].c.length, draw); };
    onSeg(sim, 'str', v => { k = v; init(); }); init();

    const id = $('[data-sim=idem]', root); let mode = 'no', cnt = 0, req = 0, done = new Set(), lastId = null, n = 0;
    const show = m => { const c = $('.cnt', id); if (c.textContent !== String(cnt)) c.animate([{ transform: 'scale(1.5)', color: 'var(--acc)' }, { transform: 'none' }], { duration: 400 }); c.textContent = cnt; $('.req', id).textContent = req; $('.ids', id).textContent = done.size ? [...done].join(', ') : '—'; $('.cap', id).innerHTML = m; };
    onSeg(id, 'id', v => { mode = v; cnt = req = 0; done = new Set(); lastId = null; show(v === 'no' ? 'El servidor ejecuta <code>INCR carrito</code> cada vez que llega una petición: <b>no es idempotente</b>.' : 'Cada operación lleva un <b>requestId único</b>. El servidor guarda los IDs procesados y rechaza los duplicados.'); });
    id.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'reset') { cnt = req = 0; done = new Set(); lastId = null; return show('Reiniciado.'); }
      if (a === 'send') { lastId = 'req-' + (++n); }
      if (!lastId) return show('Primero envía una petición.');
      req++;
      if (mode === 'no') { cnt++; sfx(a === 'retry' ? 'bad' : 'ok'); show(a === 'retry' ? 'El reintento se ha ejecutado otra vez: <b>entrada duplicada</b>. INCR no es idempotente (cada ejecución incrementa).' : 'Petición procesada (INCR). Ahora imagina que la respuesta se pierde por un timeout…'); }
      else if (done.has(lastId)) sfx('lock'), show(`✓ <code>${lastId}</code> ya estaba procesado → se ignora. El resultado es el mismo aunque se ejecute varias veces: <b>idempotente</b>.`);
      else { done.add(lastId); cnt++; sfx('ok'); show(`Procesada <code>${lastId}</code> y guardada en la lista de IDs procesados. Prueba a reenviarla.`); } });
    show('El servidor ejecuta <code>INCR carrito</code> cada vez que llega una petición: <b>no es idempotente</b>.');
    Anim.mount(root);
  },
  chuleta: [
    ['Pesimista', '<code>SELECT … FOR UPDATE</code> bloquea hasta COMMIT; los demás esperan · alta contención · throughput bajo · riesgo de deadlock → <b>Bizum, bancos</b>'],
    ['Optimista', 'Sin bloqueo; <code>UPDATE … WHERE version = @v</code>; 0 filas → <b>409</b> + retry con backoff · baja contención → <b>Ticketmaster</b>'],
    ['Mixta (diapos)', 'Una sentencia atómica <code>UPDATE … WHERE reservado = false</code>, sin BEGIN/COMMIT → <b>Wallapop</b>'],
    ['Soft hold', 'Reserva temporal con TTL: <code>SETNX</code> + <code>EXPIRE 900</code> (o <code>SET NX EX</code>) → se libera sola → <b>Booking, Airbnb</b>'],
    ['Black Friday', '<code>… SET stock = stock - 1 WHERE id = ? AND stock &gt;= 1</code>; pagos con ACID'],
    ['Términos', 'Contención (competencia) · throughput (ops/s) · overhead (coste de coordinar) · deadlock (espera mutua)'],
    ['Idempotencia', 'Mismo resultado aunque se ejecute 1 o N veces → clave para los reintentos'],
    ['Ejemplos', 'Idempotente: <code>SET key value</code> · NO idempotente: <code>INCR key</code>'],
    ['Patrón', '<b>RequestId</b> único por operación; el servidor guarda los IDs procesados y rechaza duplicados']
  ],
  warn: 'Las diapositivas dicen Bizum = <b>pesimista</b>, Wallapop = <b>mixto</b> y Booking = <b>soft hold</b>. La chuleta dice Bizum = optimista + soft hold, Wallapop = optimista con retry y Booking = optimista + versionado, y define «mixta» como «pesimista para lo crítico + optimista para el resto». En el examen, usa las diapositivas y justifica el porqué.',
  quiz: [
    { q: 'Venta de entradas: 500.000 usuarios, la mayoría solo mira. ¿Por qué <b>no</b> pesimista?', o: ['Porque no garantiza consistencia', 'Porque bloquear filas para tantos usuarios colapsaría el sistema; el optimista solo paga reintentos', 'Porque SQL no lo soporta', 'Porque genera dobles ventas'], a: 1, why: 'Con baja contención real, el optimista ofrece un throughput mucho mayor.' },
    { q: '<code>UPDATE … WHERE id = 1 AND version = 7</code> devuelve <code>affected_rows = 0</code>. ¿Qué significa?', o: ['La fila no existe', 'Otro proceso modificó la fila (la versión ya no es 7) → conflicto, reintentar', 'Deadlock', 'Se ha bloqueado la fila'], a: 1, why: 'Es el patrón CAS/RowVersion: 0 filas = alguien llegó antes.' },
    { q: '¿Cuál de estas operaciones es idempotente?', o: ['INCR visitas', 'SET usuario:1:nombre "Ana"', 'LPUSH cola x', 'saldo = saldo - 10'], a: 1, why: 'SET siempre deja el mismo estado; las demás acumulan efecto en cada ejecución.' }
  ]
});

/* ---------------- PR2 block ---------------- */
T6.pr[2] = {
  body: () => `${matchHTML([
    ['<code>CONSISTENCY ONE;</code>', 'Máxima disponibilidad (1 réplica)'],
    ['<code>CONSISTENCY QUORUM;</code>', 'Mayoría de réplicas'],
    ['<code>CONSISTENCY ALL;</code>', 'Todas las réplicas'],
    ['<code>.readConcern("majority")</code>', 'Solo datos confirmados por mayoría'],
    ['<code>.readConcern("linearizable")</code>', 'Siempre el último valor'],
    ['<code>SELECT … FOR UPDATE</code>', 'Bloqueo pesimista'],
    ['<code>UPDATE … WHERE version = @v</code>', 'Control optimista'],
    ['<code>SETNX k v</code> + <code>EXPIRE k 900</code>', 'Soft hold con TTL']
  ], 'Empareja cada instrucción con su garantía')}
  <div class="blk"><h4>Drills</h4><div class="grid2">
    <div class="kc"><h5>1 · Quórum en cqlsh</h5><p>Con RF=3, escribe con <code>CONSISTENCY ONE</code> y lee con <code>ONE</code>. Para un nodo y repite con <code>ALL</code>. <b>Deberías ver:</b> ALL falla con un nodo caído y QUORUM no.</p></div>
    <div class="kc"><h5>2 · Carrera optimista</h5><p>Abre dos sesiones SQL, lee la misma fila con <code>version</code> y ejecuta el UPDATE condicional en ambas. <b>Deberías ver:</b> 1 fila en una y 0 filas en la otra.</p></div>
    <div class="kc"><h5>3 · Soft hold en Redis</h5><p><code>SET reserva:hab:42 u1 NX EX 20</code>, luego <code>SET … NX</code> con otro usuario, y <code>TTL reserva:hab:42</code>. <b>Deberías ver:</b> (nil) para el segundo y la clave desaparece a los 20 s.</p></div>
    <div class="kc"><h5>4 · Vector clocks en papel</h5><p>Usa el simulador de la estación 2.5: genera 2 eventos concurrentes y 2 causales y justifica cada comparación.</p></div>
  </div></div>`,
  reflect: [
    ['Banca online con consistencia fuerte: ¿qué quórum en Cassandra? ¿Y para una red social?', 'Banca: <b>QUORUM</b> en escritura y en lectura (con RF=3, W=2 y R=2 → 4 &gt; 3, consistencia fuerte, y tolera la caída de 1 réplica). ALL sería todavía más fuerte, pero una sola réplica caída tumbaría el servicio. Red social: <b>ONE</b>, porque se tolera la consistencia eventual y se gana disponibilidad y latencia.'],
    ['Slack eligió AP durante un apagón de AWS. ¿Qué implica para los usuarios?', 'La aplicación siguió <b>disponible</b> (se podía leer y escribir), pero sin consistencia inmediata: algunos usuarios pudieron ver mensajes con retraso, en distinto orden o temporalmente ausentes, hasta que las réplicas <b>convergieron</b> al recuperarse la red. Es preferible a que Slack no funcione.'],
    ['Reservas de vuelos: ¿qué consistencia para <b>mostrar disponibilidad</b> y cuál para <b>confirmar</b>?', '<b>Mostrar disponibilidad:</b> consistencia eventual (lecturas locales o ONE), porque es de lectura masiva y un desfase de segundos es tolerable. <b>Confirmar la reserva:</b> consistencia fuerte (QUORUM / <code>majority</code> o <code>linearizable</code>, o una transacción ACID con control de concurrencia) para no vender el mismo asiento dos veces. La misma aplicación elige el nivel <b>por operación</b>, según el coste de equivocarse.']
  ]
};
