'use strict';
/* ===== Prácticas oficiales de T6 (PR1–PR3, enunciados de Aula Global del 20/11/2026) como casos prácticos =====
   Sustituye los bloques PR de s1/s2/s3 por los pasos reales de cada práctica. Las prácticas no puntúan:
   las respuestas modelo son material de estudio. */

const lstep = (id, num, title, inner) => `<div class="lstep" id="st-pr-${id}"><div class="lnum">${num}</div><div class="lbody"><h3>${title}</h3>${inner}</div></div>`;
const cmdBox = (title, code) => `<div class="cmdbox"><div class="cmdt">${title}</div><pre>${code}</pre></div>`;
const lookBox = html => `<div class="look"><b>👀 Qué ves.</b> ${html}</div>`;
const whyBox = html => `<div class="why2"><b>🧠 Por qué.</b> ${html}</div>`;
const trapBox = html => `<div class="warnbox"><b>Trampa de examen:</b> ${html}</div>`;
const labMap = (n, steps) => `<div class="labmap">${steps.map(([id, t], i) => `<a href="#/s/${n}/pr-${id}"><b>${i + 1}</b>${t}</a>`).join('')}</div>`;
const termAdd = (el, prompt, c, out, cls = '') => {
  el.insertAdjacentHTML('beforeend', `${c ? `<div class="tl"><span class="tp">${prompt}</span> ${esc(c)}</div>` : ''}${out != null && out !== '' ? `<div class="to ${cls}">${out}</div>` : ''}`);
  el.scrollTop = el.scrollHeight;
};

/* ---------- interactive terminals: each button runs one command against a shared state ---------- */
function tsimHTML(terms, stateFirst = true) {
  return `<div class="tsim" style="--tn:${terms.length}">${stateFirst ? '<div class="tstate"></div>' : ''}${terms.map(t => `<div class="tcol" data-t="${t.id}"><div class="tth">${t.title}</div>
    <div class="tbtns">${t.cmds.map((c, i) => `<button class="cmdbtn" data-c="${t.id}:${i}">${esc(c)}</button>`).join('')}</div><pre class="term"></pre></div>`).join('')}</div>
    <div class="row" style="justify-content:space-between;margin-top:8px"><div class="cap" style="flex:1"></div><button class="btn sm ghost" data-a="treset" title="Reiniciar">⟲</button></div>`;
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
  <div><code>${k}</code><div class="mono small">${ttl === -2 ? '(no existe)' : esc(v)}</div><div class="tiny t3">TTL = ${ttl}</div></div></div>`;
const mysqlTable = (cols, rows) => { const w = cols.map((c, i) => Math.max(c.length, ...rows.map(r => String(r[i]).length)));
  const line = '+' + w.map(x => '-'.repeat(x + 2)).join('+') + '+'; const row = r => '| ' + r.map((v, i) => String(v).padStart(w[i])).join(' | ') + ' |';
  return [line, row(cols), line, ...rows.map(row), line, `${rows.length} row${rows.length === 1 ? '' : 's'} in set (0.00 sec)`].join('\n'); };
const qok = n => `Query OK, ${n} row${n === 1 ? '' : 's'} affected (0.01 sec)${n !== null ? `\nRows matched: ${n}  Changed: ${n}  Warnings: 0` : ''}`;

/* ============================== PR1 ============================== */
const OLD_REFLECT = { 1: T6.pr[1].reflect, 2: T6.pr[2].reflect, 3: T6.pr[3].reflect };
T6.pr[1] = {
  steps: [['p1', 'Redis Cluster'], ['p2', 'MongoDB: shard keys'], ['p3', 'Cassandra: consistencia'], ['p4', 'Informe']],
  body() { return `<div class="one">Montas tres clústeres reales (Redis Cluster, MongoDB sharded y Cassandra) y compruebas con datos lo que dice la teoría: cómo se reparten las claves, qué es un hotspot, por qué importa la cardinalidad de la shard key y qué exige cada nivel de consistencia.</div>
  ${labMap(1, this.steps)}

  ${lstep('p1', 1, 'Redis Cluster: 16384 slots repartidos en 3 nodos', `
    <div class="tiny t3" style="margin-bottom:8px">Clúster de 3 maestros <b>sin réplicas</b>. Dos scripts: uno reparte 10.000 claves y cuenta slots; otro compara escribir 10.000 veces la misma clave frente a claves distintas.</div>
    <div class="sim" data-sim="slots"><div class="sim-ctrl"><button class="btn sm pri" data-a="run">▶ Repartir 10.000 claves</button><span class="lbl">las mismas 10.000 claves <code>sensor:{i}:temperatura</code>, con su slot real (CRC16 mod 16384)</span></div>
      <canvas class="slotc" width="900" height="80"></canvas>
      <div class="slotlab"><span>redis-1 · slots 0–5460</span><span>redis-2 · 5461–10922</span><span>redis-3 · 10923–16383</span></div>
      <div class="grid2" style="align-items:start"><pre class="term sout"></pre><div class="sbars"></div></div></div>
    <div class="sim" data-sim="hot" style="margin-top:12px"><div class="sim-ctrl">${segHTML('hm', [['hot', 'Misma clave (hotspot)'], ['dist', 'Claves distintas']], 'hot')}<button class="btn sm pri" data-a="go">▶ 10.000 × SET</button></div>
      <div class="nodes3"></div><div class="cap"></div></div>
    ${lookBox('Los slots se reparten en tres rangos (5461 / 5462 / 5461). Las 10.000 claves ocupan unos miles de slots con 1–4 claves cada uno: el reparto es <b>uniforme pero no idéntico</b>.')}
    ${whyBox('El slot sale de la clave, no del nodo: <code>CRC16(clave) mod 16384</code>. Claves distintas se reparten; <b>la misma clave cae siempre en el mismo slot</b> y, por tanto, en el mismo nodo. En el portátil los tiempos apenas difieren: el hotspot no se ve en segundos, se ve en que <b>un solo nodo carga con todo</b>.')}
    ${trapBox('El clúster de la práctica no tiene réplicas: si cae un nodo, <b>nadie puede asumir sus slots</b>. El reparto uniforme es entre claves <b>distintas</b>; una misma clave nunca se reparte.')}`)}

  ${lstep('p2', 2, 'MongoDB: shard key de baja vs alta cardinalidad', `
    <div class="sim ks" data-sim="ks"><div class="tiny t3">Espacio de claves <code>usuario_id</code> 1–500, cortado en <b>chunks</b>; cada chunk pertenece a un <b>shard</b>. Clic en un chunk para moverlo: cambia de shard, no de rango.</div>
      <div class="ksstrip">${['MinKey, 125', '125, 250', '250, 375', '375, MaxKey'].map((r, i) => `<button class="ksc" data-i="${i}"><b>Chunk ${i + 1}</b><span>[ ${r} )</span></button>`).join('')}<i class="ksm"></i></div>
      <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path/><path/><path/><path/></svg>
      <div class="ksshards">${[1, 2].map(s => `<div class="kss" data-s="${s}"><b>shard${s}set</b> <span></span></div>`).join('')}</div>
      <input type="range" min="1" max="500" value="310" aria-label="usuario_id"><div class="cap"></div></div>
    ${cmdBox('pr1-sharding.js (lo esencial)', `sh.enableSharding("tienda")
db.pedidos_baja.createIndex({ estado: 1 })                 <span class="c">// índice que EMPIECE por la shard key</span>
db.pedidos_alta.createIndex({ usuario_id: 1, _id: 1 })
sh.shardCollection("tienda.pedidos_baja", { estado: 1 })                <span class="c">// 4 valores → la mala</span>
sh.shardCollection("tienda.pedidos_alta", { usuario_id: 1, _id: 1 })    <span class="c">// 500 usuarios + _id → la buena</span>
sh.splitAt("tienda.pedidos_alta", { usuario_id: 125, _id: MinKey })     <span class="c">// cortar un chunk</span>
sh.moveChunk("tienda.pedidos_alta", { usuario_id: 300, _id: MinKey }, destino)   <span class="c">// moverlo</span>`)}
    <div data-sim="mongo"><div class="sim mtop"><div class="mcap cap"></div><div class="mcom"></div><div class="mcmds"></div><div class="bar"></div></div>
      <div class="sim mbot"><div class="mpanels"></div></div></div>
    ${lookBox('<code>pedidos_baja</code> acaba con <b>el 100 % en un shard</b>; <code>pedidos_alta</code>, con 2 + 2 chunks y ≈ 50/50. Al final, el script intenta mover el chunk de «pendiente» y MongoDB se lo niega.')}
    ${whyBox('Un chunk es un <b>rango de valores de la shard key</b>. Todos los documentos con el mismo valor tienen que vivir en el mismo chunk, así que con 4 estados hay como mucho 4 chunks, y los documentos de «pendiente» (90 %) <b>no se pueden repartir</b>: no hay dónde cortar entre ellos y juntos pesan más que el tamaño máximo de chunk. Con <code>usuario_id</code> (+ <code>_id</code>) hay cientos de puntos de corte.')}
    ${trapBox('Una shard key <b>hasheada</b> no arregla la baja cardinalidad: el mismo valor da el mismo hash (salió en la EC2). La práctica usa dos colecciones porque la shard key de una colección ya fragmentada no se cambia sin más.')}`)}

  ${lstep('p3', 3, 'Cassandra: ONE, QUORUM y ALL con RF = 3', `
    ${cmdBox('pr1-consistencia.cql', `CREATE KEYSPACE IF NOT EXISTS laboratorio
  WITH replication = {'class': 'NetworkTopologyStrategy', 'dc1': 3};
CREATE TABLE IF NOT EXISTS pedidos (usuario TEXT, id UUID, producto TEXT, total DECIMAL,
  PRIMARY KEY (usuario, id));          <span class="c">-- WHERE usuario = 'Ana' sin ALLOW FILTERING</span>
<span class="k">CONSISTENCY ONE;</span>     INSERT INTO pedidos (...) VALUES ('Ana', uuid(), 'Camiseta', 15.00);
<span class="k">CONSISTENCY QUORUM;</span>  INSERT INTO pedidos (...) VALUES ('Bob', uuid(), 'Pantalón', 30.00);
<span class="k">CONSISTENCY ALL;</span>     INSERT INTO pedidos (...) VALUES ('Carlos', uuid(), 'Zapatos', 50.00);`)}
    <div class="sim" data-sim="cl"><div class="sim-ctrl">${segHTML('op', [['w', 'INSERT'], ['r', 'SELECT']], 'w')}${segHTML('cl', [['1', 'ONE'], ['2', 'QUORUM'], ['3', 'ALL']], '2')}<button class="btn sm pri" data-a="run">▶ Ejecutar</button><span class="lbl">👆 <b>Haz clic en cassandra2 o cassandra3</b> para simular un fallo</span></div>
      <div class="clsim"><div class="fbox cq">💻 cqlsh<small>conectado a cassandra1</small></div>
        <div class="fbox cn" data-n="1">cassandra1<small>rack1 · coordinador y réplica</small><span class="acks"></span></div>
        <div class="ccol">${[2, 3].map(k => `<div class="fbox cn can" data-n="${k}" role="button" tabindex="0" aria-pressed="false">cassandra${k}<small>rack${k} · réplica</small><span class="kill"></span></div>`).join('')}</div></div>
      <pre class="term cout"></pre></div>
    ${lookBox('Con los 3 nodos arriba todo funciona con cualquier nivel. Para un nodo: ONE y QUORUM siguen funcionando, ALL falla con <code>Unavailable</code>. Para dos: solo ONE. Compara INSERT y SELECT con el mismo nivel: el INSERT sale hacia todas las réplicas; el SELECT con ONE no sale de cassandra1.')}
    ${whyBox('Con RF = 3, ONE pide 1 réplica, QUORUM pide <b>⌊3/2⌋+1 = 2</b> y ALL las 3. <b>INSERT:</b> el coordinador envía la escritura a <b>todas</b> las réplicas en paralelo, sea cual sea el nivel; el nivel solo decide cuántas confirmaciones espera antes de responder. <b>SELECT:</b> solo consulta <b>tantas réplicas como exige el nivel</b>. A la más rápida según el snitch (aquí el propio cassandra1, que también es réplica) le pide el dato, y a las demás un <i>digest</i> (un hash) para comparar.')}
    ${trapBox('<code>CONSISTENCY</code> es un comando de <b>cqlsh</b>, no de CQL: fija el nivel de las sentencias siguientes de la sesión.')}`)}

  ${lstep('p4', 4, 'Informe: verificar y documentar', `<div class="tiny t3" style="margin-bottom:8px">Las preguntas del Paso 4. Las de reflexión de la práctica están justo debajo.</div>
    ${[['¿Cuántos slots asigna Redis Cluster por nodo? ¿La distribución fue uniforme?', 'Con 3 maestros se asignan <b>5461, 5462 y 5461</b> slots (0–5460, 5461–10922, 10923–16383); en total 16384. Las 10.000 claves se reparten de forma <b>uniforme en promedio pero no idéntica</b>: ocupan unos miles de slots con 1–4 claves cada uno, y cada nodo recibe ≈ un tercio. Es lo esperable de un hash (CRC16 mod 16384).'],
      ['¿Qué diferencia de rendimiento observaste entre hotspot y keys distribuidas? ¿Cuándo se notaría de verdad?', 'En la prueba local, la diferencia de rendimiento fue <b>pequeña</b> porque un solo cliente escribía de forma secuencial. En el hotspot, <b>todas las escrituras iban al mismo slot y, por tanto, al mismo nodo</b>. Con claves distribuidas, las escrituras se repartían entre varios nodos. La diferencia se notaría de verdad con <b>muchos clientes escribiendo a la vez</b>. El nodo del hotspot se convertiría en el <b>cuello de botella</b>, mientras que varios nodos podrían procesar escrituras en paralelo y atender más operaciones por segundo.'],
      ['¿Por qué la shard key de baja cardinalidad acaba con todos los datos en un solo shard, mientras la de alta se reparte?', 'Los chunks son <b>rangos de valores de la shard key</b> y no se puede cortar dentro de un mismo valor. Con <code>estado</code> (4 valores) hay como mucho 4 chunks, y «pendiente» concentra el 90 %: sus documentos no se pueden dividir entre sí y pesan más que el tamaño máximo de chunk, así que el chunk que los contiene <b>no se puede mover</b> (jumbo). Con <code>{usuario_id, _id}</code> hay cientos de valores distintos: se corta en 125/250/375 y se mueven 2 de los 4 chunks → ≈ 50/50.'],
      ['¿Cuándo usarías ONE vs QUORUM vs ALL en Cassandra? ¿Qué hubiera pasado con QUORUM si un nodo estuviera caído?', '<b>ONE</b>: mínima latencia y máxima disponibilidad cuando un dato algo desactualizado no importa (logs, métricas, likes). <b>QUORUM</b>: el equilibrio por defecto; escribir y leer con QUORUM da W + R = 4 &gt; 3 → lees el último valor. <b>ALL</b>: casi nunca, porque una sola réplica caída bloquea la operación. Con un nodo caído, <b>QUORUM sigue funcionando</b>: necesita 2 réplicas y quedan 2 vivas (ALL fallaría).']]
      .map(([q, a], i) => openQHTML(q, a, 'pr1i' + i)).join('')}`)}`; },
  reflect: [
    ['<b>PR1:</b> Si tuvieras 10 millones de usuarios, ¿qué shard key elegirías en MongoDB? ¿Por qué?', '<code>usuario_id</code> (o compuesta <code>{usuario_id: 1, _id: 1}</code>, como en la PR1): <b>alta cardinalidad</b> (10 M valores) → se puede cortar en muchos chunks y repartir; y las consultas típicas («pedidos de un usuario») van <b>a un solo shard</b> en lugar de a todos. Si los IDs son crecientes y se crean muchos usuarios nuevos a la vez, mejor <b>hashed</b> para no cargar siempre el último chunk. Evitar <code>estado</code> (baja cardinalidad) o <code>fecha</code>/timestamp (monótona → hotspot en el último shard).'],
    ['<b>PR1:</b> ¿Qué pasaría si un nodo de Redis Cluster falla? ¿Se pierden datos?', 'En la PR1 el clúster se monta <b>sin réplicas</b> (3 maestros y nada más), así que no hay ninguna que promover. (En producción lo normal es al menos una réplica por maestro.) Los slots de ese nodo (≈ un tercio de las claves) dejan de estar disponibles y, con la configuración por defecto (<code>cluster-require-full-coverage yes</code>), el clúster deja de aceptar peticiones hasta que el nodo vuelva. Lo que no estuviera persistido en disco se pierde. Con una réplica por maestro, esa réplica se promovería automáticamente (failover).'],
    ['<b>PR1:</b> En Cassandra, si configuras W = 1 y R = 1 con N = 3 réplicas, ¿garantizas consistencia fuerte? ¿Por qué?', '<b>No.</b> W + R = 2 ≤ N = 3: la réplica que confirma la escritura y la que responde la lectura pueden ser distintas, así que puedes leer un valor viejo. Es consistencia <b>eventual</b>. Para fuerte necesitas W + R &gt; N (p. ej. QUORUM + QUORUM = 2 + 2 &gt; 3).'],
    ['<b>PR1:</b> ¿Cuándo elegirías replicación síncrona vs asíncrona?', '<b>Síncrona</b> cuando no puedes perder una escritura confirmada ni leer datos viejos: pagos, saldos, inventario (a cambio de más latencia y menos disponibilidad si una réplica no responde). <b>Asíncrona</b> cuando prima la latencia y se tolera un pequeño desfase o pérdida: catálogos, feeds, métricas, réplicas en otras regiones. En medio, semi-síncrona o <code>w: majority</code>.'],
    ['<b>PR1:</b> ¿Cómo afecta la latencia geográfica a la elección del nivel de consistencia?', 'Si las réplicas están en regiones lejanas, un QUORUM o ALL <b>global</b> obliga a esperar viajes de ida y vuelta entre continentes (decenas o cientos de ms) en cada operación. Por eso en multi-región se suele exigir quórum <b>dentro de la región</b> (Cassandra tiene niveles por datacenter como <code>LOCAL_QUORUM</code>, que no aparecen en las diapositivas) y replicar a las demás regiones de forma asíncrona, aceptando consistencia eventual entre regiones. Es el «Else → Latencia o Consistencia» de PACELC.'],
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
    const bars = (cnt, tot) => { $('.sbars', sl).innerHTML = NAMES.map((n, i) => `<div class="row" style="gap:8px;margin-bottom:6px"><b style="width:70px;color:var(${NCOL[i]})">${n}</b><div class="prog" style="flex:1;margin:0"><i style="width:${tot ? cnt[i] / tot * 100 : 0}%;background:var(${NCOL[i]})"></i></div><span class="tiny" style="width:92px">${cnt[i].toLocaleString('es')} claves</span></div>`).join('')
      + `<div class="tiny t3">slots por nodo: 5461 · 5462 · 5461</div>`; };
    base(); bars([0, 0, 0], 0); $('.sout', sl).textContent = '(resultado del reparto)';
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
    const hcap = () => { const sl0 = keySlot(HOTKEY); $('.cap', hs).innerHTML = hm === 'hot' ? `<code>SET ${HOTKEY}</code> × 10.000. Su slot es <b>${sl0}</b> → siempre <b>${NAMES[nodeOf(sl0)]}</b>.` : '<code>SET sensor:{i}:temperatura</code> para i = 0 … 9.999: cada clave tiene su propio slot.'; };
    onSeg(hs, 'hm', v => { hm = v; hcap(); }); hcap();
    $('[data-a=go]', hs).addEventListener('click', () => {
      if (hb) return; hb = true; const fin = [0, 0, 0];
      if (hm === 'hot') fin[nodeOf(keySlot(HOTKEY))] = 10000; else slotsOf().forEach(s => fin[nodeOf(s)]++);
      const t0 = performance.now(), D = 1400; sfx('whoosh');
      const anim = now => { const p = Math.min(1, (now - t0) / D);
        $$('.n3', nodes).forEach((el, i) => { const v = Math.round(fin[i] * p); $('i', el).style.height = (v / 10000 * 100) + '%'; $('.n3c', el).textContent = v.toLocaleString('es'); el.classList.toggle('hotn', hm === 'hot' && fin[i] > 0); });
        if (p < 1) return requestAnimationFrame(anim);
        hb = false; sfx(hm === 'hot' ? 'bad' : 'ok');
        $('.cap', hs).innerHTML = hm === 'hot' ? '🔥 <b>Hotspot:</b> un nodo hace todo el trabajo y los otros dos miran. Con 100 clientes a la vez, ese nodo limita a todo el sistema.' : '✓ <b>Distribuido:</b> cada nodo recibe ≈ un tercio. Añadir nodos sí reparte la carga.'; };
      requestAnimationFrame(anim);
    });

    /* --- 2 espacio de claves: valor → chunk → shard --- */
    const ks = $('[data-sim=ks]', root), own = [1, 1, 2, 2], LO = [1, 125, 250, 375, 501], ksIn = $('input', ks);
    const drawKS = () => { const id = +ksIn.value, k = LO.findIndex(v => id < v) - 1;
      $$('.ksc', ks).forEach((b, i) => { b.dataset.s = own[i]; b.classList.toggle('on', i === k); });
      $$('path', ks).forEach((p, i) => { const x = 12.5 + 25 * i, to = own[i] * 50 - 25; p.setAttribute('d', `M${x},0 C${x},18 ${to},16 ${to},34`); p.dataset.s = own[i]; p.classList.toggle('on', i === k); });
      $('.ksm', ks).style.left = (k + .06 + (id - LO[k]) / (LO[k + 1] - LO[k]) * .88) * 25 + '%';
      [1, 2].forEach(s => { const c = own.map((o, i) => o === s ? i + 1 : 0).filter(Boolean); $(`.kss[data-s="${s}"] span`, ks).textContent = c.length ? `· chunk${c.length > 1 ? 's' : ''} ${c.join(', ')}` : '· vacío'; });
      $('.cap', ks).innerHTML = `<code>usuario_id: ${id}</code> → <b>chunk ${k + 1}</b> → <b>shard${own[k]}set</b>`; };
    ksIn.addEventListener('input', drawKS);
    $$('.ksc', ks).forEach((b, i) => b.addEventListener('click', () => { own[i] = 3 - own[i]; sfx('pop'); drawKS(); }));
    drawKS();

    /* --- 2 MongoDB shard keys --- */
    const mg = $('[data-sim=mongo]', root);
    const ST = [
      { c: '<b>Semilla.</b> <code>pr1-pedidos.js</code> inserta 1.000 pedidos en <code>tienda.pedidos</code>: 500 usuarios distintos, pero el estado muy desequilibrado (70 % «pendiente»).', seed: true },
      { c: '<b>$out + índice + shardCollection.</b> Copia los mismos pedidos a <code>pedidos_baja</code> y <code>pedidos_alta</code> y fragmenta cada una con su clave. Todo empieza en <b>un único chunk</b> en el shard primario de la BD.',
        b: [{ r: 'MinKey → MaxKey', n: 1000, sh: 1 }], a: [{ r: 'MinKey → MaxKey', n: 1000, sh: 1 }] },
      { c: '<b>+30.000 pedidos</b>, aún más desequilibrados: 90 % «pendiente». Sigue siendo un chunk: desde MongoDB 6.0.3 no hay corte automático, así que el script corta y mueve a mano (y fija chunks de 1 MB para que se note).',
        b: [{ r: 'MinKey → MaxKey', n: 31000, sh: 1 }], a: [{ r: 'MinKey → MaxKey', n: 31000, sh: 1 }] },
      { c: '<b>sh.splitAt.</b> Alta: cortes en <code>usuario_id</code> = 125, 250 y 375 → 4 chunks parecidos. Baja: solo se puede cortar donde cambia el estado (completado, enviado) → 3 chunks, y uno gigante.',
        b: [{ r: 'MinKey → completado', n: 650, sh: 1 }, { r: 'completado → enviado', n: 1300, sh: 1 }, { r: 'enviado → MaxKey', n: 29050, sh: 1 }],
        a: [{ r: 'MinKey → 125', n: 7688, sh: 1 }, { r: '125 → 250', n: 7750, sh: 1 }, { r: '250 → 375', n: 7750, sh: 1 }, { r: '375 → MaxKey', n: 7812, sh: 1 }] },
      { c: '<b>sh.moveChunk.</b> Alta: los chunks de <code>usuario_id</code> 300 y 450 pasan al otro shard. Baja: el script intenta mover el chunk <code>[ enviado, MaxKey )</code>, el que contiene «pendiente», y <b>MongoDB lo rechaza</b>: pesa más que el tamaño máximo de chunk. Se podría cortar en «pendiente» para separar «enviado», pero la parte de «pendiente» seguiría siendo demasiado grande y, como todos sus documentos valen lo mismo, no se puede cortar más.', fx: true,
        b: [{ r: 'MinKey → completado', n: 650, sh: 1 }, { r: 'completado → enviado', n: 1300, sh: 1 }, { r: 'enviado → MaxKey', n: 29050, sh: 1, bad: true }],
        a: [{ r: 'MinKey → 125', n: 7688, sh: 1 }, { r: '125 → 250', n: 7750, sh: 1 }, { r: '250 → 375', n: 7750, sh: 2, mv: true }, { r: '375 → MaxKey', n: 7812, sh: 2, mv: true }] },
      { c: '<b>Resultado</b> (<code>getShardDistribution()</code>). Baja: 100 % de los datos en un shard. Alta: 2 + 2 chunks, ≈ 50/50. ', end: true,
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
        'sh.moveChunk("tienda.pedidos_baja",\n  { estado: "pendiente" }, "shard2set");\n// ✗ error: no se puede mover',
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
      const one = (c, j) => `<div class="chunk ${c.bad ? 'bad' : ''} ${c.mv ? 'mv' : ''}" style="min-height:${Math.round(36 + c.n / tot * 96)}px;--d:${j * .9 + .3}s">${slice && j ? '<i class="blade"></i>' : ''}${chunkBox(c, `${slice === 'baja' && j === 2 ? '<div class="cand">┄ otro corte posible: «pendiente»<br>(el script no lo hace)</div>' : ''}<div class="cfoot"><b>${c.n.toLocaleString('es')} docs</b>${c.bad ? '<em>🚫 no se puede mover</em>' : ''}</div>`)}</div>`;
      return `<div class="mcol"><div class="mh"><b>${title}</b> <code>${key}</code></div><div class="mshards">${[1, 2].map(sh => { const mine = ch.filter(c => c.sh === sh), n = mine.reduce((x, c) => x + c.n, 0), boxes = mine.map(one).join('');
        return `<div class="mshard"><div class="msh">${sh === 1 ? 'shard1set <small>(primary)</small>' : 'shard2set'}</div>${boxes ? (slice ? `<div class="slab ${slice}" style="--end:${(mine.length - 1) * .9 + .5}s">${boxes}</div>` : boxes) : '<div class="tiny t3" style="padding:10px">vacío</div>'}
          <div class="mpct">${tot ? Math.round(n / tot * 1000) / 10 : 0} %</div></div>`; }).join('')}</div></div>`; };
    mg.addEventListener('click', e => { if (!e.target.closest('[data-replay]')) return; const p = $('.mpanels', mg); p.innerHTML = p.innerHTML; sfx('step'); });
    const SEED = [['pendiente', 700], ['enviado', 150], ['completado', 100], ['cancelado', 50]];
    const NOTE = { baja: '4 valores → solo <b>3 cortes posibles</b>. Se corta en <b>completado</b> y <b>enviado</b>.', alta: 'Cada raya = un corte posible (500 usuarios; no se dibujan todas). Se corta en <b>125, 250 y 375</b>.' };
    const note = k => `<div class="cutnote">${NOTE[k]} <button class="btn sm ghost" data-replay>↻ repetir</button></div>`;
    const render = i => { const s = ST[i]; $('.mcap', mg).innerHTML = `<b>Paso ${i + 1}.</b> ${s.c}`;
      const [com, cb, ca] = CMD[i]; $('.mcom', mg).innerHTML = mcmd(com);
      $('.mcmds', mg).innerHTML = cb ? [[cb, 'baja'], [ca, 'alta']].map(([c, k]) => `<div>${mcmd(c)}${i === 3 ? note(k) : ''}</div>`).join('') : '';
      $('.mpanels', mg).innerHTML = s.seed ? `<div class="seedh">${SEED.map(([e, n]) => `<div><span class="mono small">${e}</span><div class="prog" style="margin:0"><i style="width:${n / 7}%"></i></div><b class="small">${n}</b></div>`).join('')}<div class="tiny t3">tienda.pedidos · usuario_id: 1…500 (2 pedidos por usuario)</div></div>`
        : panel('pedidos_baja', '{ estado: 1 }', s.b, i === 3 && 'baja') + panel('pedidos_alta', '{ usuario_id: 1, _id: 1 }', s.a, i === 3 && 'alta')
          + '<div class="mlegend"><b>MinKey</b> = −∞ · <b>MaxKey</b> = +∞ · <b>[</b> incluye el límite · <b>)</b> no lo incluye · estados en orden alfabético.</div>'; };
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
      if (nd && !busy) { const k = +nd.dataset.n; if (k === 1) return toast('Tu cqlsh está conectado a cassandra1: si lo paras, pierdes la sesión.');
        down[k] = !down[k]; nd.classList.toggle('down', down[k]); nd.setAttribute('aria-pressed', down[k]); cs.classList.add('tried'); sfx(down[k] ? 'crash' : 'ok'); out.insertAdjacentHTML('beforeend', `<div class="to ${down[k] ? 'err' : 'ok'}">— cassandra${k} ${down[k] ? 'caído' : 'de vuelta'} —</div>`); return; }
      if (!e.target.closest('[data-a=run]') || busy) return; busy = true;
      const u = USERS[row % 3], stmt = op === 'w' ? `INSERT INTO pedidos (usuario, id, producto, total) VALUES ('${u[0]}', uuid(), '${u[1]}', ${u[2]});` : `SELECT usuario, producto, total FROM pedidos WHERE usuario = '${u[0]}';`;
      termAdd(out, P, `CONSISTENCY ${CLN[cl]};`, `Consistency level set to ${CLN[cl]}.`);
      const alive = [1, 2, 3].filter(k => !down[k]), ack = $('.acks', N(1));
      try {
        await travel(cq, N(1), { label: op === 'w' ? 'INSERT' : 'SELECT', ms: 900, soft: true });
        if (alive.length < cl) { await travel(N(1), cq, { label: '✗', color: 'var(--bad)', sound: 'bad', ms: 850, soft: true });
          termAdd(out, P, stmt, `NoHostAvailable: Unavailable: Error from server: code=1000 [Unavailable exception] message="Cannot achieve consistency level ${CLN[cl]}" info={'consistency': '${CLN[cl]}', 'required_replicas': ${cl}, 'alive_replicas': ${alive.length}}`, 'err');
          return; }
        let acks = 1; ack.textContent = `respuestas ${acks}/${cl}`; let fin;
        const done = new Promise(r => fin = r); if (acks >= cl) fin();
        /* INSERT: a todas las réplicas vivas en paralelo. SELECT: solo las que exige el nivel; cassandra1 (la más cercana) lee el dato en local y pide un digest a las demás */
        const others = alive.filter(k => k !== 1), targets = op === 'w' ? others : others.slice(0, cl - 1);
        if (op === 'r') N(1).animate([{ boxShadow: '0 0 0 0 var(--ok)' }, { boxShadow: '0 0 0 10px transparent' }], { duration: 700 });
        targets.forEach((k, j) => travel(N(1), N(k), { label: op === 'w' ? 'write' : 'digest', delay: j * 220, ms: 850, soft: true, sound: j ? false : 'send' })
          .then(() => travel(N(k), N(1), { label: 'ok', color: 'var(--ok)', ms: 850, soft: true, sound: false })).then(() => { acks++; ack.textContent = `respuestas ${acks}/${cl}`; if (acks >= cl) fin(); }));
        await done; await travel(N(1), cq, { label: 'OK', color: 'var(--ok)', sound: 'ok', ms: 850, soft: true });
        termAdd(out, P, stmt, op === 'w' ? '' : ` usuario | producto | total\n---------+----------+-------\n${u[0].padStart(8)} | ${u[1].padEnd(8)} | ${u[2]}\n\n(1 rows)`, 'ok');
        if (op === 'w') row++;
      } finally { busy = false; setTimeout(() => ack.textContent = '', 1500); }
    });
  }
};

/* ============================== PR2 ============================== */
T6.pr[2] = {
  steps: [['p1', 'Cassandra: niveles'], ['p2', 'Reserva con SETNX'], ['p3', 'Optimista (versión)'], ['p4', 'Soft hold con TTL']],
  body() { return `<div class="one">Pruebas los niveles de consistencia en un Cassandra real de 3 nodos y tres formas de resolver «dos usuarios, un producto»: reserva atómica con <code>SETNX</code>, concurrencia optimista con columna <code>version</code> en MySQL y soft hold con TTL.</div>
  ${labMap(2, this.steps)}
  <div class="tiny t3" style="margin:-4px 0 14px">¿Por qué 3 nodos? Con uno solo, QUORUM y ALL no tienen de dónde sacar réplicas y el experimento no demuestra nada.</div>

  ${lstep('p1', 1, 'Cassandra: ¿puedo leer el valor viejo?', `
    ${cmdBox('CQL', `CREATE KEYSPACE IF NOT EXISTS consistencia_lab
  WITH replication = {'class': 'NetworkTopologyStrategy', 'dc1': 3};
USE consistencia_lab;
CREATE TABLE IF NOT EXISTS inventario (producto_id UUID PRIMARY KEY, stock INT, precio DECIMAL);
<span class="k">CONSISTENCY ONE;</span>    INSERT INTO inventario (producto_id, stock, precio) VALUES (uuid(), 100, 25.00);
<span class="k">CONSISTENCY ONE;</span>    SELECT * FROM inventario;     <span class="c">-- puede leer datos desactualizados</span>
<span class="k">CONSISTENCY QUORUM;</span> SELECT * FROM inventario;     <span class="c">-- 2 de 3 réplicas</span>
<span class="k">CONSISTENCY ALL;</span>    SELECT * FROM inventario;     <span class="c">-- las 3</span>`)}
    <div class="tiny t3">1.3 · Dos terminales: en T1 un UPDATE con QUORUM; en T2, justo después, una lectura con ONE. Aquí puedes exagerar el retraso de la réplica lenta para verlo.</div>
    <div class="sim" data-sim="lag"><div class="sim-ctrl"><button class="btn sm pri" data-a="upd">T1 ▸ UPDATE stock = 99 (QUORUM)</button><span class="lbl">T2 lee con</span>${segHTML('rl', [['1', 'ONE'], ['2', 'QUORUM']], '1')}<button class="btn sm" data-a="read">T2 ▸ SELECT</button><button class="btn sm ghost" data-a="reset">⟲</button></div>
      <div class="row" style="margin:6px 0"><span class="lbl">Retraso de la réplica lenta</span><input type="range" min="0" max="4000" step="250" value="2500" data-k="lag" style="flex:1;max-width:260px"><b class="lagv mono small"></b></div>
      <div class="reps3"></div><div class="grid2"><pre class="term t1"></pre><pre class="term t2"></pre></div><div class="verdict"></div></div>
    ${lookBox('Con los 3 nodos en el mismo portátil casi nunca verás el valor viejo: todas las réplicas reciben la escritura en milisegundos. Pero <b>no está garantizado</b>.')}
    ${whyBox('El coordinador manda el UPDATE a las 3 réplicas y responde a T1 cuando confirman 2 (QUORUM). Si T2 lee con ONE puede tocarle la tercera. <b>QUORUM + ONE = 2 + 1 = 3, que no es &gt; 3</b>: no hay solape garantizado. Con QUORUM + QUORUM (4 &gt; 3), siempre.')}`)}

  ${lstep('p2', 2, 'Reserva atómica con SETNX (bloqueo pesimista)', `
    <div class="sim" data-sim="setnx">${tsimHTML([{ id: 't1', title: 'Terminal 1 · usuario 12345', cmds: ['SETNX reserva:producto:42 usuario:12345', 'DEL reserva:producto:42', 'GET reserva:producto:42'] }, { id: 't2', title: 'Terminal 2 · usuario 67890', cmds: ['SETNX reserva:producto:42 usuario:67890', 'GET reserva:producto:42'] }])}</div>
    ${whyBox('<code>SETNX</code> = «SET if Not eXists», y es <b>atómico</b> (Redis ejecuta un comando cada vez): de dos peticiones simultáneas solo una obtiene <code>1</code>. Quien recibe <code>0</code> sabe que otro tiene la reserva. Se libera con <code>DEL</code>.')}
`)}

  ${lstep('p3', 3, 'Concurrencia optimista con versión (MySQL)', `
    <div class="tiny t3" style="margin-bottom:8px">Tabla <code>productos</code> con columna <code>version</code>; la fila id = 1 empieza con stock = 10 y version = 1. Dos sesiones de MySQL a la vez.</div>
    <div class="sim" data-sim="opt">${tsimHTML([{ id: 't1', title: 'Terminal 1', cmds: ['SELECT id, stock, version FROM productos WHERE id = 1;', 'UPDATE productos SET stock = 9, version = 2 WHERE id = 1 AND version = 1;'] },
      { id: 't2', title: 'Terminal 2', cmds: ['SELECT id, stock, version FROM productos WHERE id = 1;', 'UPDATE productos SET stock = 8, version = 2 WHERE id = 1 AND version = 1;', 'UPDATE productos SET stock = 8, version = 3 WHERE id = 1 AND version = 2;'] }])}</div>
    ${whyBox('La condición <code>WHERE version = 1</code> compara la versión que <b>leíste</b> con la que hay <b>ahora</b>. Si otro escribió primero, tu UPDATE afecta a <b>0 filas</b>: no hay bloqueos, solo validación al escribir. Toca releer y reintentar.')}
    ${trapBox('«0 rows affected» <b>no es un error</b> de MySQL: la aplicación tiene que mirar las filas afectadas y reaccionar (en una API, típicamente <code>409 Conflict</code> y reintento).')}`)}

  ${lstep('p4', 4, 'Soft hold con TTL (Booking / Airbnb)', `
    <div class="sim" data-sim="hold">${tsimHTML([{ id: 't1', title: 'redis-cli', cmds: ['SETNX reserva:habitacion:42 usuario:12345', 'EXPIRE reserva:habitacion:42 900', 'TTL reserva:habitacion:42', 'DEL reserva:habitacion:42', 'SETNX reserva:habitacion:42 usuario:67890', 'EXPIRE reserva:habitacion:42 5', 'GET reserva:habitacion:42'] }])}</div>
    ${lookBox('<code>TTL</code> ≈ 900 tras el EXPIRE; tras el <code>DEL</code> (el usuario pagó), <code>-2</code>. Con <code>EXPIRE … 5</code>, espera 6 s: la clave desaparece sola.')}
    ${whyBox('La reserva es exclusiva (<code>SETNX</code>) y <b>caduca sola</b> si el usuario no paga: nadie bloquea el inventario indefinidamente ni hace falta un proceso que limpie.')}
    ${trapBox('<code>TTL</code> devuelve <b>-2</b> si la clave no existe y <b>-1</b> si existe pero no caduca. <code>SETNX</code> + <code>EXPIRE</code> son dos comandos: si el cliente cae entre ambos, la reserva no caduca nunca. En una sola orden atómica: <code>SET reserva:habitacion:42 usuario:12345 NX EX 900</code>.')}`)}`; },
  reflect: [
    ['<b>PR2:</b> ¿En qué escenario usarías consistencia ALL en Cassandra? ¿Cuál es el coste?', 'Cuando es más grave leer o confirmar un dato incompleto que no responder: p. ej. una escritura crítica que debe estar en <b>todas</b> las réplicas antes de seguir, o una lectura de verificación. Coste: <b>latencia</b> (esperas a la réplica más lenta) y <b>disponibilidad</b>: con una sola réplica caída la operación falla. Por eso se usa poco; QUORUM + QUORUM ya da consistencia fuerte.'],
    ['<b>PR2:</b> ¿Qué diferencias hay entre el bloqueo pesimista y el optimista? ¿Cuándo usarías cada uno?', '<b>Pesimista</b>: bloqueas antes de operar (<code>SELECT … FOR UPDATE</code>, <code>SETNX</code>); los demás esperan o fallan. Nunca hay conflicto, pero baja el throughput y hay riesgo de deadlocks. Para <b>alta contención</b> y datos críticos (saldo, Bizum). <b>Optimista</b>: no bloqueas; al escribir compruebas la versión y, si cambió, reintentas. Barato si los conflictos son <b>raros</b> (Ticketmaster, edición de perfiles); con mucha contención, los reintentos se disparan.'],
    ['<b>PR2:</b> ¿Por qué Redis SETNX es ideal para reservas temporales como en Booking/Airbnb?', 'Porque es <b>atómico</b> (solo un usuario consigue la clave), <b>muy rápido</b> (en memoria, &lt; 1 ms) y se combina con un <b>TTL</b>: si el usuario no paga, la reserva se libera sola, sin procesos de limpieza ni inventario bloqueado. Mejor aún con <code>SET … NX EX</code> en una sola orden.'],
    ['<b>PR2:</b> ¿Qué pasaría si usas consistencia ONE para datos financieros?', 'Con ONE basta una réplica: una lectura puede devolver un <b>saldo viejo</b> (otra réplica tiene la escritura nueva) y una escritura confirmada puede <b>perderse</b> si esa única réplica cae antes de propagarla. Podrías aprobar un pago con un saldo que ya no existe (doble gasto). Para dinero: QUORUM/QUORUM como mínimo o, mejor, una BD ACID.'],
    ['<b>PR2:</b> ¿Cómo se combina el Soft Hold con un sistema de pago asíncrono?', 'Al reservar: <code>SET … NX EX 900</code> → el usuario tiene 15 min. Se lanza el pago; la pasarela responde <b>más tarde</b> (webhook/evento). Si llega «pago OK» <b>antes</b> de que caduque: se confirma la reserva en la BD transaccional (ACID) y se hace <code>DEL</code> del hold. Si no llega o falla: el TTL libera la habitación sola. Hay que cubrir el caso «pago confirmado tras caducar» (comprobar disponibilidad al confirmar y, si ya no hay, reembolsar) y hacer la confirmación <b>idempotente</b>, porque el webhook puede llegar repetido.'],
    ...OLD_REFLECT[2]
  ],
  mount(root) {
    /* --- 1.3 replica lag --- */
    const lg = $('[data-sim=lag]', root); let lag = 2500, rl = 1, val = [100, 100, 100], pend = null, written = false;
    const draw = () => { $('.reps3', lg).innerHTML = val.map((v, i) => `<div class="rep ${v === 99 ? 'new' : ''} ${pend && i === 2 && val[2] !== 99 ? 'lagging' : ''}" data-r="${i}"><b>réplica ${i + 1}</b><span class="mono">stock = ${v}</span></div>`).join(''); $('.lagv', lg).textContent = lag + ' ms'; };
    const reset = () => { clearTimeout(pend); pend = null; val = [100, 100, 100]; written = false; $$('.term', lg).forEach(t => t.innerHTML = ''); const v = $('.verdict', lg); v.className = 'verdict'; v.innerHTML = 'Pulsa T1 y, justo después, T2.'; draw(); };
    $('[data-k=lag]', lg).addEventListener('input', e => { lag = +e.target.value; draw(); sfx('tick'); });
    onSeg(lg, 'rl', v => rl = +v);
    lg.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'reset') return reset();
      if (a === 'upd') { clearTimeout(pend); val = [100, 100, 100]; draw(); termAdd($('.t1', lg), 'cqlsh>', 'CONSISTENCY QUORUM; UPDATE inventario SET stock = 99 WHERE producto_id = …;', null);
        const R = $$('.rep', lg); sfx('send');
        await Promise.all([0, 1].map(i => travel($('.t1', lg), R[i], { label: 'stock=99', ms: 850, soft: true, sound: false }).then(() => { val[i] = 99; draw(); })));
        written = true; termAdd($('.t1', lg), '', '', '(OK: 2 de 3 réplicas han confirmado)', 'ok'); sfx('ok');
        pend = setTimeout(() => { val[2] = 99; pend = null; draw(); sfx('pop'); }, lag); draw(); return; }
      if (a === 'read') { const R = $$('.rep', lg); const pick = shuffle([0, 1, 2]).slice(0, rl);
        await Promise.all(pick.map((i, k) => travel($('.t2', lg), R[i], { label: '?', color: 'var(--s2)', ms: 850, soft: true, delay: k * 180, sound: k ? false : 'send' })));
        const got = Math.min(...pick.map(i => val[i])) === 99 || rl > 1 && pick.some(i => val[i] === 99) ? 99 : 100;
        termAdd($('.t2', lg), 'cqlsh>', `CONSISTENCY ${rl === 1 ? 'ONE' : 'QUORUM'}; SELECT stock FROM inventario;`, ` stock\n-------\n    ${got}\n\n(1 rows)   ← réplica${pick.length > 1 ? 's' : ''} ${pick.map(i => i + 1).join(' y ')}`, got === 99 ? 'ok' : 'err');
        const v = $('.verdict', lg);
        if (!written) { v.className = 'verdict'; v.innerHTML = 'Todavía no has escrito nada: todas las réplicas tienen 100.'; }
        else if (got === 100) { v.className = 'verdict bad'; v.innerHTML = '⚠ <b>Valor viejo (100).</b> Te tocó la réplica que aún no tiene el UPDATE. QUORUM (2) + ONE (1) = 3, no &gt; 3.'; sfx('bad'); }
        else { v.className = 'verdict ok'; v.innerHTML = rl > 1 ? '✓ <b>99.</b> Con QUORUM lees 2 réplicas: al menos una tiene el UPDATE (2 + 2 &gt; 3) y gana el timestamp más reciente.' : '✓ <b>99</b>, esta vez. Con ONE depende de qué réplica responda: repite mientras la réplica 3 sigue atrasada.'; sfx('ok'); } } });
    reset();

    /* --- 2 SETNX --- */
    tsimMount($('[data-sim=setnx]', root), { prompt: '127.0.0.1:6379>', init: () => ({ v: null }),
      cap: 'Ejecuta en orden: T1 reserva, T2 lo intenta, T1 libera, T2 reserva.',
      view: s => `<div class="keycard ${s.v ? '' : 'gone'}"><div class="ttlring" style="--p:${s.v ? 100 : 0}%"><span>${s.v ? '🔒' : '∅'}</span></div><div><code>reserva:producto:42</code><div class="mono small">${s.v ? esc(s.v) : '(no existe: libre)'}</div></div></div>`,
      run(s, c) { const [cm, , v] = c.split(' ');
        if (cm === 'SETNX') { if (s.v) return { out: '(integer) 0', cls: 'err', sfx: 'bad', msg: `<b>0</b>: ya está reservado por <code>${s.v}</code>. Nada cambia.` }; s.v = v; return { out: '(integer) 1', cls: 'ok', sfx: 'lock', flash: 'var(--ok)', msg: `<b>1</b>: reserva conseguida por <code>${v}</code>.` }; }
        if (cm === 'DEL') { const had = !!s.v; s.v = null; return { out: `(integer) ${had ? 1 : 0}`, sfx: 'pop', msg: had ? 'Reserva liberada: ahora otro puede reservar.' : 'No había nada que borrar.' }; }
        return { out: s.v ? `"${s.v}"` : '(nil)' }; } });

    /* --- 3 optimistic --- */
    tsimMount($('[data-sim=opt]', root), { prompt: 'mysql>', init: () => ({ stock: 10, version: 1 }),
      cap: 'Las dos terminales leen <b>version = 1</b>. Luego escriben las dos con <code>WHERE version = 1</code>.',
      view: s => `<div class="mono small">productos</div><pre class="mtbl">${mysqlTable(['id', 'stock', 'version'], [[1, s.stock, s.version]]).split('\n').slice(0, -1).join('\n')}</pre>`,
      run(s, c, t) {
        if (c.startsWith('SELECT')) return { out: mysqlTable(['id', 'stock', 'version'], [[1, s.stock, s.version]]), msg: `${t.toUpperCase()} lee <b>version = ${s.version}</b>.` };
        const m = c.match(/stock = (\d+), version = (\d+) WHERE id = 1 AND version = (\d+)/); const [, ns, nv, cond] = m.map(Number);
        if (s.version === cond) { s.stock = ns; s.version = nv; return { out: qok(1), cls: 'ok', sfx: 'ok', flash: 'var(--ok)', msg: `✓ 1 fila afectada: la versión seguía siendo ${cond}. Ahora stock = ${ns}, version = ${nv}.` }; }
        return { out: qok(0).replace('Rows matched: 0  Changed: 0', 'Rows matched: 0  Changed: 0'), cls: 'err', sfx: 'bad', flash: 'var(--bad)', msg: `✗ <b>0 filas</b>: la versión ya es ${s.version}, no ${cond}. Conflicto detectado: relee (SELECT) y reintenta con <code>WHERE version = ${s.version}</code>.` }; } });

    /* --- 4 soft hold --- */
    const hd = $('[data-sim=hold]', root);
    const sim = tsimMount(hd, { prompt: '127.0.0.1:6379>', init: () => ({ keys: {}, exp: {}, tot: {} }),
      cap: 'Sigue el orden del enunciado: reservar, poner TTL, mirarlo, confirmar (DEL)… y luego la demo de 5 s.',
      view: s => { redisExpire(s); const k = 'reserva:habitacion:42'; return ttlCard(k, s.keys[k], redisTTL(s, k), s.tot[k]); },
      run(s, c) { redisExpire(s); const [cm, k, v] = c.split(' ');
        if (cm === 'SETNX') { if (k in s.keys) return { out: '(integer) 0', cls: 'err', sfx: 'bad', msg: 'Ya existe: la habitación está retenida por otro.' }; s.keys[k] = v; s.exp[k] = null; return { out: '(integer) 1', cls: 'ok', sfx: 'lock', msg: `Hold creado para <code>${v}</code>… pero todavía <b>sin caducidad</b> (TTL = -1).` }; }
        if (cm === 'EXPIRE') { if (!(k in s.keys)) return { out: '(integer) 0', cls: 'err', msg: 'EXPIRE sobre una clave que no existe devuelve 0.' }; s.exp[k] = Date.now() + +v * 1000; s.tot[k] = +v; return { out: '(integer) 1', cls: 'ok', sfx: 'tick', msg: `Caduca en ${v} s${+v === 900 ? ' (15 min)' : ''}.` }; }
        if (cm === 'TTL') { const t = redisTTL(s, k); return { out: `(integer) ${t}`, msg: t === -2 ? '<b>-2</b>: la clave no existe.' : t === -1 ? '<b>-1</b>: existe pero no caduca.' : `Quedan <b>${t} s</b>.` }; }
        if (cm === 'DEL') { const had = k in s.keys; delete s.keys[k]; delete s.exp[k]; return { out: `(integer) ${had ? 1 : 0}`, sfx: 'pop', msg: had ? 'El usuario pagó: hold borrado.' : 'No había hold.' }; }
        return { out: k in s.keys ? `"${s.keys[k]}"` : '(nil)', msg: k in s.keys ? '' : '(nil): Redis la ha borrado sola al agotarse el TTL, sin que nadie hiciera DEL.' }; } });
    let had = false; keepRedrawing(hd, () => { const s = sim.s, k = 'reserva:habitacion:42'; const before = k in s.keys; sim.draw(); if (had && before && !(k in s.keys)) sfx('pop'); had = k in s.keys; });
  }
};

/* ============================== PR3 ============================== */
T6.pr[3] = {
  steps: [['p1', 'Selección por componente'], ['p2', 'Operaciones'], ['p3', 'Arquitectura completa']],
  body() { return `<div class="one">Una práctica de <b>selección y diseño</b>: eliges la BD de cada componente de un e-commerce, ejecutas sus operaciones típicas en Redis y MySQL, y diseñas la arquitectura completa con su sincronización. MongoDB y Cassandra solo se diseñan, no se ejecutan.</div>
  ${labMap(3, this.steps)}

  ${lstep('p1', 1, 'Selección de tecnología por componente', `
    <div class="tiny t3" style="margin-bottom:8px">Primero decide tú (componente → BD → una frase), aplicando las <a href="#/s/3/poliglota">8 preguntas de T6.3</a>. Después compara con la tabla.</div>
    ${dragSortHTML([['Catálogo de productos (búsqueda por múltiples criterios)', 'MongoDB'], ['Carrito de compras (temporal, alta concurrencia)', 'Redis'], ['Pedidos y pagos (transacciones críticas)', 'MySQL'], ['Contadores (vistas, likes, estadísticas)', 'Redis'], ['Recomendaciones e historial (análisis de comportamiento)', 'Cassandra']], ['MongoDB', 'Redis', 'MySQL', 'Cassandra'], 'Arrastra cada componente a su base de datos')}
    <details class="refdet"><summary>Tabla de referencia del enunciado (mírala después)</summary><div class="tbl"><table><tr><th>Componente</th><th>Tecnología</th><th>Justificación</th></tr>
      <tr><td>Catálogo</td><td>MongoDB</td><td>Datos jerárquicos, búsqueda integrada, esquema flexible</td></tr>
      <tr><td>Carrito</td><td>Redis</td><td>Latencia &lt;1 ms, TTL, alta concurrencia, datos temporales</td></tr>
      <tr><td>Pedidos/Pagos</td><td>MySQL</td><td>Transacciones ACID, integridad referencial, historial</td></tr>
      <tr><td>Contadores</td><td>Redis</td><td>INCR atómico, latencia sub-milisegundo</td></tr>
      <tr><td>Recomendaciones e historial</td><td>Cassandra</td><td>Escritura masiva (historial de pedidos y acciones), alta disponibilidad, time-series</td></tr></table></div>
      <div class="tiny t3">«Tu decisión —no la tabla— es lo que se evalúa»: si eliges otra cosa, justifícala.</div></details>`)}

  ${lstep('p2', 2, 'Operaciones representativas', `
    <h4 class="small muted">a · Catálogo en MongoDB (referencia: no se ejecuta)</h4>
    <div class="grid2" style="align-items:start"><pre>db.productos.insertOne({
  nombre: "Camiseta UC3M", precio: 15.00,
  categorias: ["ropa", "accesorios"],
  attributes: { talla: ["S","M","L","XL"],
                color: ["azul","blanco"] },
  stock: 150 })
db.productos.find({ precio: { $lte: 20 },
                    categorias: "ropa" })
            .sort({ precio: 1 })</pre>
      <div class="kc"><h5>Por qué MongoDB</h5><p>Cada categoría tiene <b>atributos distintos</b> (tallas, colores…): esquema flexible, sin columnas vacías. <code>categorias: "ropa"</code> encaja si el array <b>contiene</b> «ropa»; se combina con el filtro de precio y se ordena.</p></div></div>

    <h4 class="small muted" style="margin-top:14px">b · Carrito en Redis</h4>
    <div class="sim" data-sim="cart">${tsimHTML([{ id: 't1', title: 'redis-cli', cmds: [`HSET carrito:usuario:12345 producto:42 '{"nombre":"Camiseta","cantidad":2,"precio":15.00}'`, 'EXPIRE carrito:usuario:12345 1800', 'HGETALL carrito:usuario:12345', 'TTL carrito:usuario:12345', 'HDEL carrito:usuario:12345 producto:42'] }])}</div>

    <h4 class="small muted" style="margin-top:14px">c · Pedido en MySQL con transacción ACID</h4>
    <div class="sim" data-sim="tx"><div class="sim-ctrl"><span class="lbl">Stock del producto 42</span>${segHTML('sk', [['150', '150 (sembrado)'], ['1', '1 (¿y si no hay?)']], '150')}</div>
      <div class="txbtns"></div><div class="grid2" style="align-items:start"><pre class="term txo"></pre><div class="txstate"></div></div><div class="verdict"></div></div>

    <h4 class="small muted" style="margin-top:14px">d · Contadores en Redis</h4>
    <div class="sim" data-sim="cnt">${tsimHTML([{ id: 't1', title: 'redis-cli', cmds: ['INCR views:producto:42', 'INCR likes:producto:42', 'INCRBY web:visits:2026-08-25 1', 'GET views:producto:42'] }])}</div>
    ${trapBox('En la transacción, si <code>UPDATE … WHERE id = 42 AND stock &gt;= 2</code> afecta a <b>0 filas</b>, MySQL <b>no aborta</b>: el COMMIT confirmaría el pedido y el pago sin descontar stock. La aplicación tiene que comprobar las filas afectadas y hacer <b>ROLLBACK</b>. Pruébalo con stock = 1.')}`)}

  ${lstep('p3', 3, 'Arquitectura completa y sincronización', `
    <div class="sim" data-sim="arch3"><div class="sim-ctrl"><button class="btn sm pri" data-a="order">🛒 Nuevo pedido</button><button class="btn sm" data-a="cass">💀 Tumbar Cassandra</button><span class="lbl">Sincronizar con</span>${segHTML('sync', [['cdc', 'CDC (log de MySQL)'], ['dual', 'La app escribe en los dos']], 'cdc')}<button class="btn sm ghost" data-a="reset">⟲</button></div>
      <div class="a3"><div class="fbox on a3app">Aplicación web</div><div class="fbox on a3gw"><b>Data Gateway</b></div>
        <div class="a3dbs"><div class="fbox" data-d="redis">Redis<small>caché · carrito · contadores</small></div><div class="fbox" data-d="mongo">MongoDB<small>catálogo · búsqueda</small></div><div class="fbox" data-d="mysql">MySQL<small>pedidos · pagos</small></div><div class="fbox" data-d="cass">Cassandra<small>recomendaciones · historial</small></div></div>
        <div class="fbox a3cdc">CDC / Kafka<small>binlog de MySQL → historial</small><span class="qbadge"></span></div></div>
      <div class="grid3" style="margin-top:10px"><div class="stat"><span class="tiny">pedidos en MySQL</span><span class="big-num c1">0</span></div><div class="stat"><span class="tiny">pedidos en el historial (Cassandra)</span><span class="big-num c2">0</span></div><div class="stat"><span class="tiny">cambios esperando en el log</span><span class="big-num c3">0</span></div></div>
      <div class="cap"></div></div>
    <div class="tiny t3" style="margin:6px 0">La flecha CDC/Kafka es conceptual: en el curso no se usa Kafka. Lo que hay que saber justificar es por qué hace falta esa sincronización y qué pasa sin ella.</div>
    ${[['<b>Misión 1.</b> Dibuja tu arquitectura y justifica cada componente.', 'Aplicación → <b>Data Gateway</b> (punto de entrada único que enruta: el cliente no sabe en qué BD está cada dato) → <b>Redis</b> (carrito con TTL y contadores con INCR: &lt; 1 ms, datos temporales), <b>MongoDB</b> (catálogo con atributos variables y búsqueda por varios criterios), <b>MySQL</b> (pedidos y pagos: ACID e integridad referencial, la <b>fuente de verdad</b>) y <b>Cassandra</b> (historial y recomendaciones: escritura masiva, alta disponibilidad, time-series). Flecha <b>CDC</b> MySQL → Cassandra. Cada elección responde a una de las 8 preguntas: ¿ACID? → MySQL; ¿latencia &lt; 1 ms? → Redis; ¿escritura masiva? → Cassandra; ¿jerárquico/esquema flexible? → MongoDB.'],
      ['<b>Misión 2.</b> ¿Cómo sincronizas MySQL con el historial de Cassandra? Defiende tu opción.', '<b>CDC</b>: un conector lee el <b>binlog</b> de MySQL y publica cada cambio (p. ej. en Kafka) para que se escriba en Cassandra. La aplicación escribe <b>una sola vez</b> (en MySQL); con <b>doble escritura</b> desde la app, si una de las dos falla los datos divergen y no hay transacción entre dos BDs (2PC sería lento y bloqueante). Retraso aceptable: segundos, porque el historial y las recomendaciones toleran consistencia eventual.'],
      ['<b>Misión 3.</b> ¿Qué le pasa a la sincronización si Cassandra cae una hora? ¿Se pierden pedidos? ¿Dónde queda el sistema «verdadero»?', '<b>No se pierden pedidos</b>: se siguen guardando en <b>MySQL, que es la fuente de verdad</b> (ACID). Los cambios quedan en el binlog / en Kafka y el consumidor los aplica en Cassandra cuando vuelve: el historial va con retraso durante esa hora (consistencia eventual) y luego se pone al día. Condición: que la retención del log/Kafka cubra la caída. Con doble escritura en la app, en cambio, los pedidos de esa hora faltarían en el historial salvo que haya reintentos.']]
      .map(([q, a], i) => openQHTML(q, a, 'pr3m' + i)).join('')}`)}`; },
  reflect: [
    ['<b>PR3:</b> ¿Por qué no usarías MySQL para el carrito de compras?', 'El carrito es <b>temporal</b>, muy cambiante y con mucha concurrencia: en MySQL cada cambio es una escritura en disco con transacción e índices, y habría que borrar a mano los carritos abandonados. No necesita ACID ni integridad referencial. Redis lo resuelve con un <b>hash por usuario</b>, latencia &lt; 1 ms y <b>TTL</b> (el carrito abandonado caduca solo). Cuando se compra, el pedido sí pasa a MySQL.'],
    ['<b>PR3:</b> ¿Cómo sincronizarías los cambios de MySQL con el historial de Cassandra en tiempo real, sin que la aplicación los escriba dos veces?', 'Con <b>CDC</b>: Debezium (u otro conector) lee el <b>binlog</b> de MySQL sin lanzar consultas, publica cada cambio como evento en Kafka y un consumidor lo escribe en Cassandra. Latencia de ms a segundos, carga mínima en MySQL y una sola escritura desde la aplicación.'],
    ['<b>PR3:</b> ¿Qué patrón de concurrencia usarías para el stock de productos? ¿Por qué?', 'Una <b>actualización atómica condicional</b> (mixta): <code>UPDATE productos SET stock = stock - 2 WHERE id = 42 AND stock &gt;= 2</code> dentro de la transacción, comprobando las filas afectadas (0 → sin stock → ROLLBACK). Nunca vende de más y no necesita bloquear antes. Con contención muy alta sobre un producto (Black Friday), pesimista (<code>SELECT … FOR UPDATE</code>); si los conflictos son raros, optimista con versión. Para retener stock mientras se paga, soft hold en Redis.'],
    ['<b>PR3:</b> ¿Qué tipo de IDs usarías para cada componente? ¿Snowflake, UUID v7 o Redis INCR?', '<b>Pedidos y pagos</b>: Snowflake o UUID v7 (únicos sin coordinar, <b>ordenables por tiempo</b> → buenos para índices; Snowflake es más compacto, 64 bits). <b>Historial en Cassandra</b>: UUID v7 / TimeUUID (ordenable para clustering por tiempo). <b>Catálogo</b>: el ObjectId de MongoDB (también lleva timestamp). <b>Números visibles y correlativos</b> (nº de pedido para el cliente, facturas): Redis <code>INCR</code>/<code>INCRBY</code> por lotes. Evitar AUTO_INCREMENT si se reparte entre nodos.'],
    ['<b>PR3:</b> ¿Cómo manejarías un fallo en Redis sin perder el carrito de un usuario?', 'Redis en memoria puede perder datos si cae: activar <b>persistencia</b> (AOF/RDB) y <b>replicación</b> con failover (Sentinel o Redis Cluster con réplicas). Además, degradar con elegancia: si Redis no responde, guardar el carrito en el <b>cliente</b> (cookie/localStorage) o en una BD de respaldo y reconstruirlo al volver. Lo crítico (el pedido) ya va a MySQL al pagar.'],
    ...OLD_REFLECT[3]
  ],
  mount(root) {
    /* --- carrito --- */
    const ca = $('[data-sim=cart]', root);
    const cart = tsimMount(ca, { prompt: '127.0.0.1:6379>', init: () => ({ h: {}, exp: null }),
      cap: 'Un <b>hash</b> por usuario: cada campo es un producto. El TTL es de todo el carrito.',
      view: s => { if (s.exp && s.exp <= Date.now()) { s.h = {}; s.exp = null; } const ex = Object.keys(s.h).length > 0, ttl = !ex ? -2 : s.exp ? Math.round((s.exp - Date.now()) / 1000) : -1;
        return `<div class="keycard ${ex ? '' : 'gone'}"><div class="ttlring" style="--p:${ttl > 0 ? ttl / 18 : ttl === -1 ? 100 : 0}%"><span>${ttl === -2 ? '∅' : ttl === -1 ? '∞' : ttl + ' s'}</span></div><div><code>carrito:usuario:12345</code> <span class="tiny t3">(hash)</span>${ex ? Object.entries(s.h).map(([f, v]) => `<div class="mono small">${f} → ${esc(v)}</div>`).join('') : '<div class="mono small">(vacío / no existe)</div>'}</div></div>`; },
      run(s, c) { const p = c.split(' ');
        if (p[0] === 'HSET') { const nw = !(p[2] in s.h); s.h[p[2]] = c.slice(c.indexOf("'") + 1, -1); return { out: `(integer) ${nw ? 1 : 0}`, cls: 'ok', sfx: 'pop', msg: nw ? 'Producto añadido (1 = campo nuevo).' : 'Campo actualizado (0 = ya existía).' }; }
        if (p[0] === 'EXPIRE') { if (!Object.keys(s.h).length) return { out: '(integer) 0', cls: 'err', msg: 'El carrito no existe.' }; s.exp = Date.now() + 1800e3; return { out: '(integer) 1', cls: 'ok', sfx: 'tick', msg: 'Todo el carrito caduca en 30 min si el usuario no vuelve.' }; }
        if (p[0] === 'HGETALL') { const e = Object.entries(s.h); return { out: e.length ? e.flatMap(([f, v], i) => [`${2 * i + 1}) "${f}"`, `${2 * i + 2}) "${v.replace(/"/g, '\\"')}"`]).join('\n') : '(empty array)' }; }
        if (p[0] === 'TTL') { const ex = Object.keys(s.h).length; return { out: `(integer) ${!ex ? -2 : s.exp ? Math.round((s.exp - Date.now()) / 1000) : -1}` }; }
        const had = p[2] in s.h; delete s.h[p[2]]; if (!Object.keys(s.h).length) s.exp = null; return { out: `(integer) ${had ? 1 : 0}`, sfx: 'pop', msg: had ? 'Producto quitado. Sin campos, Redis borra la clave entera.' : 'No estaba en el carrito.' }; } });
    keepRedrawing(ca, cart.draw, 1000);

    /* --- transacción --- */
    const tx = $('[data-sim=tx]', root); let sk0 = 150, st, step;
    const STEPS = [['BEGIN;'], ['INSERT INTO pedidos (usuario_id, fecha, total) VALUES (12345, NOW(), 30.00);'], ['UPDATE productos SET stock = stock - 2 WHERE id = 42 AND stock >= 2;'], ["INSERT INTO pagos (pedido_id, monto, estado) VALUES (LAST_INSERT_ID(), 30.00, 'completado');"], ['COMMIT;'], ['ROLLBACK;']];
    const initTx = () => { st = { c: { stock: sk0, ped: 3, pag: 2 }, w: null, affected: null }; step = 0; $('.txo', tx).innerHTML = ''; const v = $('.verdict', tx); v.className = 'verdict'; v.innerHTML = ''; drawTx(); };
    const drawTx = () => { const w = st.w || st.c;
      $('.txbtns', tx).innerHTML = STEPS.map(([c], i) => `<button class="cmdbtn ${i === 5 ? 'rb' : ''}" data-x="${i}" ${(i === 5 ? !st.w : i !== step) ? 'disabled' : ''}>${esc(c)}</button>`).join('') + '<button class="btn sm ghost" data-x="r">⟲</button>';
      const pend = (a, b) => st.w && a !== b ? ' class="pend"' : '';
      $('.txstate', tx).innerHTML = `<div class="tiny t3">${st.w ? '🟡 dentro de la transacción (los demás aún no lo ven)' : '🟢 datos confirmados'}</div>
        <table class="mini"><tr><th colspan="2">productos (id = 42)</th></tr><tr><td>stock</td><td${pend(w.stock, st.c.stock)}>${w.stock}</td></tr></table>
        <table class="mini"><tr><th>pedidos</th><th>pagos</th></tr><tr><td${pend(w.ped, st.c.ped)}>${w.ped} filas</td><td${pend(w.pag, st.c.pag)}>${w.pag} filas</td></tr></table>`; };
    onSeg(tx, 'sk', v => { sk0 = +v; initTx(); });
    tx.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'r') return initTx();
      const i = +b.dataset.x, o = $('.txo', tx), v = $('.verdict', tx); let out = '';
      if (i === 0) { st.w = { ...st.c }; out = 'Query OK, 0 rows affected (0.00 sec)'; }
      else if (i === 1) { st.w.ped++; out = qok(1).split('\n')[0]; }
      else if (i === 2) { const ok = st.w.stock >= 2; if (ok) st.w.stock -= 2; st.affected = ok ? 1 : 0; out = qok(st.affected); if (!ok) { v.className = 'verdict mid'; v.innerHTML = '⚠ <b>0 filas afectadas</b>: no hay stock suficiente, pero <b>la transacción sigue abierta</b>. ¿COMMIT o ROLLBACK?'; sfx('bad'); } }
      else if (i === 3) { st.w.pag++; out = qok(1).split('\n')[0]; }
      else if (i === 4) { st.c = st.w; st.w = null; out = 'Query OK, 0 rows affected (0.01 sec)';
        if (st.affected === 0) { v.className = 'verdict bad'; v.innerHTML = '✗ <b>Inconsistente:</b> se ha confirmado un pedido y un pago <b>sin descontar stock</b>. La app debía comprobar las filas afectadas y hacer ROLLBACK.'; sfx('bad'); }
        else { v.className = 'verdict ok'; v.innerHTML = '✓ COMMIT: pedido, stock (150 → 148) y pago se confirman <b>a la vez</b>. Si algo hubiera fallado antes, ROLLBACK lo deshace todo (atomicidad).'; sfx('win'); } }
      else { st.w = null; out = 'Query OK, 0 rows affected (0.00 sec)'; v.className = 'verdict ok'; v.innerHTML = '↩ ROLLBACK: no queda <b>nada</b> del pedido ni del pago. Todo o nada.'; sfx('whoosh'); }
      termAdd(o, 'mysql>', STEPS[i][0], out, i === 2 && st.affected === 0 ? 'err' : ''); if (i < 2 || i === 3) sfx('click');
      step = i >= 4 ? 99 : i + 1; drawTx(); });
    initTx();

    /* --- contadores --- */
    tsimMount($('[data-sim=cnt]', root), { prompt: '127.0.0.1:6379>', init: () => ({ v: {} }),
      cap: '<code>INCR</code> es atómico: aunque mil clientes lo ejecuten a la vez, ninguno pierde un incremento.',
      view: s => `<div class="cnts">${[['views:producto:42', '👁 vistas'], ['likes:producto:42', '❤ likes'], ['web:visits:2026-08-25', '🌐 visitas web']].map(([k, l]) => `<div class="stat"><span class="tiny">${l}</span><span class="big-num">${s.v[k] || 0}</span><span class="tiny mono">${k}</span></div>`).join('')}</div>`,
      run(s, c) { const [cm, k, n] = c.split(' ');
        if (cm === 'GET') return { out: k in s.v ? `"${s.v[k]}"` : '(nil)', msg: 'GET devuelve el contador como string.' };
        s.v[k] = (s.v[k] || 0) + (cm === 'INCRBY' ? +n : 1); return { out: `(integer) ${s.v[k]}`, cls: 'ok', sfx: 'pop', msg: s.v[k] === 1 ? 'La primera vez devuelve 1 (la clave no existía: Redis parte de 0).' : `Va por ${s.v[k]}.` }; } });

    /* --- arquitectura --- */
    const ar = $('[data-sim=arch3]', root); let mode = 'cdc', cdown = false, c1 = 0, c2 = 0, q = 0, lost = 0, busy = false;
    const B = sel => $(sel, ar), D = d => $(`[data-d=${d}]`, ar);
    const upd = () => { $('.c1', ar).textContent = c1; $('.c2', ar).textContent = c2; $('.c3', ar).textContent = q; $('.qbadge', ar).textContent = q ? q + ' en cola' : '';
      D('cass').classList.toggle('down', cdown); B('.a3cdc').classList.toggle('hide', mode !== 'cdc'); $('[data-a=cass]', ar).textContent = cdown ? '🩹 Cassandra vuelve' : '💀 Tumbar Cassandra'; };
    const cap = h => $('.cap', ar).innerHTML = h;
    const reset = () => { cdown = false; c1 = c2 = q = lost = 0; upd(); cap(mode === 'cdc' ? 'La app escribe el pedido <b>solo en MySQL</b>; CDC copia el cambio del binlog al historial.' : 'La app escribe el pedido en MySQL <b>y además</b> en Cassandra.'); };
    onSeg(ar, 'sync', v => { mode = v; reset(); });
    ar.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a || busy) return;
      if (a === 'reset') return reset();
      if (a === 'cass') { cdown = !cdown; upd(); sfx(cdown ? 'crash' : 'ok');
        if (!cdown && mode === 'cdc' && q) { busy = true; cap(`Cassandra ha vuelto: el consumidor aplica los <b>${q}</b> cambios pendientes del log.`);
          while (q) { await travel(B('.a3cdc'), D('cass'), { label: 'Δ', ms: 380, sound: 'tick' }); q--; c2++; upd(); }
          busy = false; sfx('win'); cap('✓ Historial al día: ningún pedido perdido. Fue <b>consistencia eventual</b>: con retraso, pero completo.'); }
        else cap(cdown ? '💀 Cassandra caída. Haz pedidos y mira qué pasa con el historial.' : 'Cassandra vuelve.'); return; }
      busy = true;
      try {
        await travel(B('.a3app'), B('.a3gw'), { label: 'POST /pedido', ms: 450 });
        await travel(B('.a3gw'), D('mysql'), { label: 'INSERT', ms: 450 }); c1++; upd(); sfx('ok');
        if (mode === 'cdc') { await travel(D('mysql'), B('.a3cdc'), { label: 'binlog', ms: 450, sound: 'tick' });
          if (cdown) { q++; upd(); cap(`MySQL (fuente de verdad) tiene el pedido. Cassandra está caída: el cambio <b>espera en el log</b> (${q} en cola).`); }
          else { await travel(B('.a3cdc'), D('cass'), { label: 'Δ', ms: 450 }); c2++; upd(); cap('✓ Una sola escritura de la app; el historial se actualiza por CDC en segundos.'); } }
        else { if (cdown) { await travel(B('.a3gw'), D('cass'), { label: 'INSERT', color: 'var(--bad)', ms: 450, sound: 'bad' }); lost++;
            cap(`✗ La segunda escritura falla: el historial ha perdido <b>${lost}</b> pedido(s). MySQL y Cassandra <b>divergen</b> y la app tendría que reintentar por su cuenta.`); }
          else { await travel(B('.a3gw'), D('cass'), { label: 'INSERT', ms: 450 }); c2++; upd(); cap('Funciona… mientras las dos BDs respondan. Son dos escrituras sin transacción común.'); } }
      } finally { busy = false; }
    });
    reset();
  }
};

/* ---------- lab cross-references shown at the top of each station ---------- */
T6.labRefs = {
  particionado: [['PR1 · Paso 1', '#/s/1/pr-p1', 'slots y hotspots en Redis Cluster'], ['PR1 · Paso 2', '#/s/1/pr-p2', 'shard keys en MongoDB']],
  anillo: [['PR1 · Paso 1', '#/s/1/pr-p1', 'Redis Cluster usa 16384 slots fijos']],
  replicacion: [['PR1 · Paso 3', '#/s/1/pr-p3', 'RF = 3 en Cassandra']],
  quorum: [['PR1 · Paso 3', '#/s/1/pr-p3', 'ONE / QUORUM / ALL con un nodo caído'], ['PR2 · Paso 1', '#/s/2/pr-p1', 'leer el valor viejo']],
  niveles: [['PR2 · Paso 1', '#/s/2/pr-p1', 'consistencia en Cassandra']],
  concurrencia: [['PR2 · Paso 2', '#/s/2/pr-p2', 'SETNX'], ['PR2 · Paso 3', '#/s/2/pr-p3', 'versión en MySQL'], ['PR2 · Paso 4', '#/s/2/pr-p4', 'soft hold con TTL']],
  acid: [['PR3 · Paso 2', '#/s/3/pr-p2', 'transacción del pedido']],
  ids: [['PR3 · Paso 2', '#/s/3/pr-p2', 'contadores con INCR']],
  sqlnosql: [['PR3 · Paso 2', '#/s/3/pr-p2', 'catálogo en MongoDB']],
  poliglota: [['PR3 · Paso 1', '#/s/3/pr-p1', 'selección por componente'], ['PR3 · Paso 3', '#/s/3/pr-p3', 'arquitectura completa']],
  cdc: [['PR3 · Paso 3', '#/s/3/pr-p3', 'MySQL → historial en Cassandra']],
  cqrs: [['PR3 · Paso 3', '#/s/3/pr-p3', 'arquitectura completa']],
  gateway: [['PR3 · Paso 3', '#/s/3/pr-p3', 'Data Gateway']]
};
