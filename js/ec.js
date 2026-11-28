'use strict';
/* ===== Simulacro con el formato de la EC2 (Modelo A, 27/11/2026): A test · B V/F justificada · C diseño =====
   Preguntas ORIGINALES de entrenamiento basadas en T6 y en las prácticas PR1–PR3; no son preguntas oficiales. */

T6.ec = {
  /* Parte A: [enunciado, [a, b, c, d], índice correcto, explicación] */
  A: [
    ['Un Redis Cluster tiene 3 maestros. ¿Cuántos hash slots reparte en total?', ['1024', '4096', '16384', 'Depende del número de nodos'], 2, 'Siempre 16384 slots; con 3 maestros, 5461 / 5462 / 5461.'],
    ['¿Cómo decide Redis Cluster en qué slot va una clave?', ['Hash consistente MD5 sobre un anillo', 'CRC16(clave) mod 16384', 'Por orden alfabético de la clave', 'Round-robin entre los nodos'], 1, 'CRC16 de la clave (o de su hash tag {…}) módulo 16384.'],
    ['Un Redis Cluster de 3 maestros <b>sin réplicas</b> pierde uno de ellos. ¿Qué ocurre con sus slots?', ['Otro maestro los asume automáticamente', 'Quedan sin servicio: no hay réplica que promover', 'Se redistribuyen solos entre los nodos vivos', 'Redis pasa a modo standalone'], 1, 'Sin réplicas no hay failover posible para esos slots.'],
    ['Un script hace 10.000 <code>SET sensor:1:temperatura</code> sobre un Redis Cluster de 3 nodos. ¿Dónde se escriben?', ['Se reparten entre los tres nodos', 'Todas en el mismo slot y, por tanto, en el mismo nodo', 'En el nodo menos cargado en cada momento', 'En los tres nodos, por replicación'], 1, 'La misma clave tiene siempre el mismo slot: es un hotspot.'],
    ['En la PR1, <code>pedidos_baja</code> se fragmenta con <code>{estado: 1}</code> (4 valores, 90 % «pendiente»). ¿Qué ocurre?', ['Cada shard recibe un 25 % de los datos', 'El chunk de «pendiente» no se puede cortar ni mover y los datos se concentran en un shard', 'MongoDB cambia la shard key automáticamente', 'mongos reparte los documentos por round-robin'], 1, 'Todos los documentos con el mismo valor deben estar en el mismo chunk.'],
    ['Antes de fragmentar una colección que ya tiene datos, MongoDB exige…', ['Un índice que empiece por la shard key', 'Vaciar la colección', 'Desactivar el balanceador', 'Un replica set de cinco miembros'], 0, 'El script de la PR1 crea el índice antes de sh.shardCollection.'],
    ['¿Qué componente de un clúster MongoDB fragmentado guarda qué chunk está en qué shard?', ['mongos', 'Los config servers', 'El primario de cada shard', 'El driver de la aplicación'], 1, 'Los config servers guardan los metadatos; mongos los consulta para enrutar.'],
    ['¿Para qué sirven <code>sh.splitAt</code> y <code>sh.moveChunk</code>?', ['Para cambiar la shard key', 'Para cortar un chunk en un valor y moverlo a otro shard', 'Para crear índices', 'Para replicar un shard'], 1, 'Cortar y mover chunks: lo que hace el balanceador, a mano.'],
    ['Keyspace con <code>{\'class\': \'NetworkTopologyStrategy\', \'dc1\': 3}</code>. Con <code>CONSISTENCY QUORUM</code>, ¿cuántas réplicas deben responder?', ['1', '2', '3', 'Depende del número de nodos del clúster'], 1, '⌊3/2⌋+1 = 2.'],
    ['RF = 3 y un nodo caído. ¿Qué operación falla?', ['INSERT con ONE', 'SELECT con QUORUM', 'INSERT con ALL', 'Ninguna'], 2, 'ALL necesita las 3 réplicas; QUORUM se conforma con las 2 vivas.'],
    ['<code>CONSISTENCY QUORUM;</code> en cqlsh es…', ['Una sentencia CQL que se guarda en la tabla', 'Un comando del cliente cqlsh que fija el nivel de las sentencias siguientes', 'Una opción del keyspace', 'Una propiedad de la tabla'], 1, 'No es CQL: es un comando de cqlsh (en un driver se fija por sentencia).'],
    ['Tabla con <code>PRIMARY KEY (usuario, id)</code>. ¿Qué consulta funciona sin ALLOW FILTERING?', ["WHERE producto = 'Camiseta'", "WHERE usuario = 'Ana'", 'WHERE total > 20', 'WHERE id = ? (sin usuario)'], 1, 'Se filtra por la clave de partición completa.'],
    ['RF = 3. Escribes con QUORUM y lees inmediatamente con ONE. ¿Qué garantiza Cassandra?', ['Que siempre lees el último valor', 'Nada: puedes leer el valor viejo porque 2 + 1 no es mayor que 3', 'Que la lectura falla hasta que se propague', 'Que convierte la lectura en QUORUM'], 1, 'W + R = 3 = N: no hay solape garantizado.'],
    ['<code>SETNX reserva:producto:42 usuario:67890</code> devuelve <code>(integer) 0</code>. Significa que…', ['Hay un error de sintaxis', 'La clave ya existía: otro usuario tiene la reserva', 'Se ha creado la clave con valor 0', 'La clave ha caducado'], 1, '1 = creada; 0 = ya existía, no se toca.'],
    ['Concurrencia optimista: <code>UPDATE productos SET stock = 8, version = 2 WHERE id = 1 AND version = 1</code> afecta a 0 filas. ¿Qué haces?', ['Nada: la escritura se hizo', 'Releer la fila y reintentar con la versión actual', 'Bloquear la tabla entera', 'Reiniciar MySQL'], 1, 'Otro proceso escribió antes: conflicto detectado.'],
    ['Tras <code>DEL reserva:habitacion:42</code>, <code>TTL reserva:habitacion:42</code> devuelve…', ['0', '-1', '-2', '900'], 2, '-2: no existe. -1: existe sin caducidad.'],
    ['¿Por qué SETNX + TTL encaja con el soft hold de Booking/Airbnb?', ['Bloquea la fila en MySQL', 'La reserva es exclusiva y se libera sola si no se paga', 'Garantiza ACID entre Redis y MySQL', 'Replica la reserva en todas las regiones'], 1, 'Exclusión atómica + caducidad automática.'],
    ['¿Qué riesgo tiene ejecutar <code>SETNX</code> y <code>EXPIRE</code> como dos comandos?', ['Ninguno', 'Si el cliente cae entre los dos, la reserva no caduca nunca', 'EXPIRE borra la clave al instante', 'SETNX ignora las claves con TTL'], 1, 'Se evita con una sola orden: SET clave valor NX EX 900.'],
    ['En la PR3, ¿qué BD se recomienda para el carrito de compras?', ['MySQL, por su integridad referencial', 'Redis: latencia < 1 ms, TTL y datos temporales', 'Cassandra, por su escritura masiva', 'MongoDB, por su esquema flexible'], 1, 'Datos temporales con mucha concurrencia y caducidad.'],
    ['En la PR3, ¿qué BD guarda pedidos y pagos?', ['Redis', 'MongoDB', 'MySQL', 'Cassandra'], 2, 'Necesitan transacciones ACID e integridad referencial.'],
    ['<code>HSET carrito:usuario:12345 producto:42 \'{…}\'</code> seguido de <code>EXPIRE carrito:usuario:12345 1800</code>. ¿Qué se consigue?', ['Una lista en la que cada producto caduca a los 30 min', 'Un hash por usuario (campo = producto) y todo el carrito caduca a los 30 min', 'Un set que caduca en 1800 ms', 'Un string que no caduca'], 1, 'El TTL es de la clave entera, no de cada campo.'],
    ['En la transacción de la PR3, <code>UPDATE productos SET stock = stock - 2 WHERE id = 42 AND stock &gt;= 2</code> afecta a 0 filas y luego se ejecuta COMMIT. ¿Qué pasa?', ['MySQL hace ROLLBACK automáticamente', 'Se confirman el pedido y el pago sin descontar stock: la app debía hacer ROLLBACK', 'El COMMIT falla', 'El stock queda negativo'], 1, 'Afectar a 0 filas no es un error.'],
    ['Quieres que cada pedido de MySQL aparezca en el historial de Cassandra sin que la aplicación escriba dos veces. ¿Qué usas?', ['2PC entre las dos BDs', 'CDC: leer el binlog de MySQL y propagar cada cambio', 'Un ETL nocturno', 'Replicación síncrona de MySQL a Cassandra'], 1, 'Change Data Capture, típicamente con Debezium y Kafka.'],
    ['Contador de vistas de un producto muy visitado:', ['Un UPDATE en MySQL por cada vista', 'INCR en Redis', 'Un documento MongoDB con $push por vista', 'Una tabla Cassandra con ALL'], 1, 'Atómico y sub-milisegundo.'],
    ['En la arquitectura de la PR3 con CDC, Cassandra cae una hora. ¿Qué pasa con los pedidos?', ['Se pierden los de esa hora', 'Siguen en MySQL (fuente de verdad); los cambios esperan en el log y se aplican al volver', 'La tienda deja de vender', 'Se guardan en Redis'], 1, 'Consistencia eventual del historial, sin pérdida (si la retención del log cubre la caída).'],
    ['<code>db.productos.find({ precio: { $lte: 20 }, categorias: "ropa" })</code>, con <code>categorias</code> como array. ¿Qué devuelve?', ['Solo productos cuya única categoría es «ropa»', 'Productos con «ropa» entre sus categorías y precio ≤ 20', 'Un error: hace falta $in', 'Todos los productos de precio ≤ 20'], 1, 'Igualdad sobre un array = «contiene».'],
    ['Durante una partición de red, un sistema CP…', ['Responde siempre, aunque sea con datos viejos', 'Rechaza o bloquea operaciones para no devolver datos inconsistentes', 'Ignora la partición', 'Pasa a ser CA'], 1, 'Sacrifica disponibilidad.'],
    ['Vectores <code>{A:2, B:1}</code> y <code>{A:1, B:2}</code>:', ['El primero causó el segundo', 'El segundo causó el primero', 'Son concurrentes: hay conflicto', 'Son iguales'], 2, 'Ninguno es ≤ el otro en todos los componentes.'],
    ['En Raft, un candidato pasa a líder cuando…', ['Su timeout expira', 'Recibe votos de la mayoría', 'Tiene el log más largo', 'Lo elige el cliente'], 1, 'Mayoría de votos en su term.'],
    ['Con N = 5 réplicas, ¿qué combinación garantiza lecturas consistentes?', ['W = 2, R = 2', 'W = 3, R = 3', 'W = 1, R = 4', 'W = 2, R = 3'], 1, '3 + 3 = 6 > 5. (1 + 4 = 5 y 2 + 3 = 5 no superan N.)'],
    ['En un Snowflake ID de 64 bits, ¿cuántos bits ocupa el timestamp?', ['32', '41', '48', '64'], 1, '1 signo + 41 timestamp + 10 worker + 12 secuencia.'],
    ['Con hash consistente (sin vnodes), añadir un nodo mueve…', ['Todas las claves', 'Solo las claves del tramo que pasa a cubrir el nuevo nodo', 'La mitad de las claves', 'Ninguna clave'], 1, 'Frente a hash % N, que mueve casi todas.'],
    ['¿Qué evita el split-brain en un clúster de 5 nodos partido en 2 + 3?', ['Que el lado de 2 elija su propio líder', 'Exigir quórum de mayoría (3) para elegir líder y escribir', 'Replicación asíncrona', 'Aumentar el timeout'], 1, 'Solo el lado con mayoría puede actuar.'],
    ['Con CQRS, un usuario crea un pedido y no lo ve al instante en «mis pedidos». ¿Por qué?', ['Falló el COMMIT', 'Retraso eventual entre el modelo de escritura y el de lectura', 'Es un bug del índice', 'Por el 2PC'], 1, 'El modelo de lectura converge en segundos.'],
    ['Una shard key con <code>timestamp</code> creciente y particionado por rango provoca…', ['Reparto perfecto', 'Hotspot en el último shard (todas las inserciones nuevas van ahí)', 'Que no se pueda consultar por fecha', 'Doble escritura'], 1, 'Monótona creciente → siempre el último rango.']
  ],
  /* Parte B: [afirmación, verdadera?, justificación] */
  B: [
    ['En un Redis Cluster de 3 nodos, 10.000 escrituras sobre la misma clave se reparten entre los tres nodos porque CRC16 distribuye de forma uniforme.', false, 'La misma clave da siempre el mismo slot y, por tanto, el mismo nodo. CRC16 reparte claves <b>distintas</b>, no escrituras sobre una sola.'],
    ['Con RF = 3, si un nodo de Cassandra está caído, las escrituras con QUORUM siguen funcionando.', true, 'QUORUM con RF = 3 necesita 2 réplicas y quedan 2 vivas. ALL sí fallaría.'],
    ['Si escribes con QUORUM y lees con ONE (RF = 3), la lectura devuelve siempre el último valor escrito.', false, 'W + R = 2 + 1 = 3, que no es mayor que N = 3: la réplica leída puede no tener aún la escritura.'],
    ['Aplicar hash a una shard key de 4 valores posibles reparte los documentos de forma equilibrada entre muchos shards.', false, 'Mismo valor → mismo hash: siguen existiendo solo 4 valores de clave. El hash no aumenta la cardinalidad.'],
    ['En la PR1, el chunk de «pendiente» de <code>pedidos_baja</code> no se puede mover porque todos sus documentos tienen el mismo valor de shard key y supera el tamaño máximo de chunk.', true, 'No se puede cortar dentro de un mismo valor y, al superar el tamaño máximo, tampoco se puede mover (chunk jumbo).'],
    ['<code>CONSISTENCY ONE;</code> es una sentencia CQL que queda guardada en la definición de la tabla.', false, 'Es un comando del cliente cqlsh: fija el nivel de las sentencias siguientes de esa sesión; no modifica la tabla.'],
    ['En concurrencia optimista, si <code>UPDATE … WHERE id = 1 AND version = 1</code> afecta a 0 filas, otro proceso modificó la fila antes y hay que releer y reintentar.', true, 'La versión ya no es 1: la condición detecta el conflicto sin bloqueos. Se relee la versión actual y se reintenta.'],
    ['Tras <code>SETNX reserva:habitacion:42 usuario:12345</code> y <code>EXPIRE reserva:habitacion:42 900</code>, si el usuario no paga hay que borrar la reserva manualmente con DEL.', false, 'Redis la borra sola al agotarse el TTL (900 s). DEL solo se usa al confirmar el pago.'],
    ['<code>TTL</code> devuelve -2 cuando la clave existe pero no tiene caducidad.', false, '-2 indica que la clave no existe; -1, que existe sin caducidad.'],
    ['En la transacción de la PR3, si el UPDATE del stock afecta a 0 filas, MySQL deshace automáticamente el INSERT del pedido.', false, 'Afectar a 0 filas no es un error: si se hace COMMIT, el pedido y el pago se confirman. La aplicación debe comprobarlo y hacer ROLLBACK.'],
    ['En la arquitectura de la PR3 con CDC, si Cassandra cae una hora se pierden los pedidos de esa hora.', false, 'Los pedidos se guardan en MySQL, la fuente de verdad. Los cambios esperan en el log/Kafka y se aplican cuando Cassandra vuelve.'],
    ['Redis es la mejor opción para los pedidos y pagos de la tienda porque es la BD más rápida.', false, 'Pedidos y pagos necesitan transacciones ACID e integridad referencial → MySQL. La velocidad no es el criterio aquí.'],
    ['Con N = 3 réplicas, W = 1 y R = 1 garantizan consistencia fuerte.', false, '1 + 1 = 2 ≤ 3: la réplica que escribe y la que lee pueden no coincidir. Consistencia eventual.'],
    ['Con <code>NetworkTopologyStrategy {\'dc1\': 3}</code> en un clúster de 3 nodos, cada nodo guarda una réplica de todas las particiones.', true, 'RF = 3 con 3 nodos en el mismo DC: cada partición está en los tres.'],
    ['Una shard key compuesta como <code>{usuario_id: 1, _id: 1}</code> aumenta la cardinalidad y permite cortar chunks dentro de un mismo usuario.', true, 'Añadir _id hace única cada combinación, así que se puede cortar incluso entre documentos del mismo usuario.'],
    ['Un sistema AP, durante una partición, puede devolver datos desactualizados.', true, 'Prioriza responder (disponibilidad) sobre la consistencia; converge al repararse la red.']
  ],
  /* Parte C: diseño con rúbrica */
  C: [
    { t: 'Arquitectura políglota de un marketplace', q: 'Un marketplace tiene: catálogo con atributos que cambian según la categoría, carrito de compras, pedidos y pagos, contadores de vistas por producto e historial de navegación (millones de eventos al día).<br>a) Elija una BD para cada componente y justifíquela en una frase. (1,25 puntos)<br>b) ¿Cómo mantendría el historial sincronizado con los pedidos sin que la aplicación escriba dos veces? ¿Qué pasa si la BD del historial cae una hora? (0,75 puntos)<br>c) ¿Cómo evitaría vender más unidades de las que hay en stock? (0,5 puntos)',
      a: '<b>a)</b> Catálogo → <b>MongoDB</b> (esquema flexible, atributos variables, búsqueda por varios criterios). Carrito → <b>Redis</b> (hash por usuario, TTL, &lt; 1 ms). Pedidos y pagos → <b>MySQL/PostgreSQL</b> (ACID, integridad referencial). Contadores → <b>Redis</b> (<code>INCR</code> atómico). Historial → <b>Cassandra</b> (escritura masiva, alta disponibilidad, time-series).<br><b>b)</b> <b>CDC</b>: leer el binlog de MySQL (Debezium → Kafka) y escribir en Cassandra. Si Cassandra cae, los pedidos siguen en MySQL (fuente de verdad) y los cambios esperan en el log; al volver se aplican → el historial va con retraso pero no pierde nada.<br><b>c)</b> <code>UPDATE productos SET stock = stock - n WHERE id = ? AND stock &gt;= n</code> dentro de la transacción del pedido, comprobando filas afectadas (0 → ROLLBACK). Alternativas válidas: pesimista con <code>SELECT … FOR UPDATE</code> u optimista con versión.',
      r: [['Una BD adecuada por componente (5 × 0,15)', .75], ['Justificación de cada elección', .5], ['CDC (o mecanismo equivalente) bien explicado', .4], ['Caída: MySQL fuente de verdad, cambios en el log, sin pérdida', .35], ['Mecanismo de stock correcto', .3], ['Comprobar filas afectadas / ROLLBACK', .2]] },
    { t: 'Sharding y quórums de una aplicación de pedidos', q: 'Una aplicación de pedidos tiene 10 millones de usuarios. La consulta principal es «pedidos de un usuario».<br>a) Proponga una shard key para MongoDB y explique por qué no usaría <code>estado</code> ni <code>fecha</code>. (1 punto)<br>b) Los pedidos se replican en Cassandra con RF = 3. Elija niveles de escritura y lectura para que una lectura vea siempre la última escritura. ¿Siguen funcionando si cae un nodo? (1 punto)<br>c) En Redis Cluster, un contador global <code>visitas:total</code> recibe millones de INCR. ¿Qué problema hay? (0,5 puntos)',
      a: '<b>a)</b> <code>usuario_id</code> (o <code>{usuario_id: 1, _id: 1}</code>): alta cardinalidad → muchos chunks repartibles; la consulta por usuario va a <b>un solo shard</b>. <code>estado</code>: pocos valores → chunks que no se pueden cortar (todo en un shard, como en la PR1). <code>fecha</code>: monótona creciente → hotspot en el último shard (con rango).<br><b>b)</b> QUORUM + QUORUM: W + R = 2 + 2 = 4 &gt; 3 → siempre hay una réplica en común. Con un nodo caído siguen funcionando (quedan 2 réplicas = QUORUM). ALL fallaría.<br><b>c)</b> Es un <b>hotspot</b>: una sola clave → un solo slot → un solo nodo recibe todos los INCR, por muchos nodos que tenga el clúster. Se puede repartir en varias claves (p. ej. <code>visitas:total:{0..9}</code>) y sumarlas al leer.',
      r: [['Shard key de alta cardinalidad alineada con la consulta', .4], ['Por qué no estado (cardinalidad) y no fecha (hotspot)', .6], ['QUORUM + QUORUM con W + R > N', .6], ['Con un nodo caído: siguen funcionando (2 de 3)', .4], ['Hotspot: misma clave → mismo slot → mismo nodo', .35], ['Una mitigación razonable', .15]] },
    { t: 'Concurrencia en la venta de entradas', q: 'Una ticketera vende 50.000 entradas para un concierto con 500.000 personas en cola.<br>a) ¿Bloqueo pesimista u optimista para descontar entradas? Justifique. (0,75 puntos)<br>b) Al elegir asiento, el usuario tiene 10 minutos para pagar. Diseñe la retención con Redis: comandos y qué ocurre si no paga. (1 punto)<br>c) El usuario pulsa «Pagar» dos veces por un timeout. ¿Cómo evita cobrar dos veces? (0,75 puntos)',
      a: '<b>a)</b> <b>Optimista</b> (versión o UPDATE condicional): con tanta gente, bloquear filas haría colas y bajaría el throughput; los conflictos se detectan al escribir (0 filas → reintento). Es el ejemplo de Ticketmaster en las diapositivas.<br><b>b)</b> <b>Soft hold</b>: <code>SET reserva:asiento:{id} usuario:{u} NX EX 600</code> (o <code>SETNX</code> + <code>EXPIRE 600</code>). Si devuelve OK/1, el asiento es suyo 10 min; si devuelve nil/0, otro lo tiene. Si paga → se confirma en la BD transaccional y <code>DEL</code>. Si no paga → el TTL lo libera solo.<br><b>c)</b> <b>Idempotencia</b>: cada intento de pago lleva un <code>requestId</code> único; el servidor guarda los ya procesados y, si llega repetido, devuelve el resultado anterior sin volver a cobrar.',
      r: [['Optimista, con justificación de contención/throughput', .75], ['Comando con NX y caducidad (EX 600 o EXPIRE)', .5], ['Qué pasa si paga (DEL/confirmar) y si no (TTL)', .5], ['Idempotencia con requestId', .5], ['Guardar y comprobar IDs procesados', .25]] }
  ]
};

/* ---------- Simulacro (formato EC) + test rápido ---------- */
function ecPoolA() {
  const own = T6.ec.A.map(([q, o, a, why]) => ({ q, o, a, why, ec: true }));
  return [...shuffle(own).slice(0, 11), ...shuffle(questionPool()).slice(0, 4)];
}
function mountSim(box) {
  box.innerHTML = `<div class="row" style="margin-bottom:10px">${segHTML('mode', [['ec', 'Formato EC (A + B + C)'], ['quick', 'Test rápido']], 'ec')}</div><div class="simwrap"></div>`;
  const wrap = $('.simwrap', box);
  onSeg(box, 'mode', v => v === 'ec' ? ecIntro(wrap) : quickSim(wrap)); ecIntro(wrap);
}

function ecIntro(w) {
  w.innerHTML = `<div class="card ecintro"><h2>Simulacro EC3 · entrenamiento</h2>
    <p class="small">Mismo formato que la EC2 (Modelo A). Preguntas <b>originales</b> sobre T6 y las prácticas PR1–PR3, no oficiales. Sin apuntes y sin IA, como en el examen.</p>
    <div class="grid3"><div class="kc"><h5>A · Test (3 p)</h5><p>15 preguntas, una correcta. +0,20 acierto · −0,10 error · hasta 3 en blanco sin penalizar.</p></div>
    <div class="kc"><h5>B · V/F justificada (4,5 p)</h5><p>3 afirmaciones × 1,5. Si la justificación falta o es incorrecta, 0.</p></div>
    <div class="kc"><h5>C · Diseño (2,5 p)</h5><p>Un caso con esquema y explicación breve. Te corriges con la rúbrica.</p></div></div>
    <div class="row" style="margin-top:12px"><span class="small">Cronómetro</span>${segHTML('t', [['0', 'sin límite'], ['30', '30 min'], ['45', '45 min'], ['60', '60 min']], '0')}<button class="btn pri" data-go>Empezar</button></div>
    <div class="tiny t3" style="margin-top:6px">La duración de la EC3 no está confirmada: elige la que quieras.</div></div>`;
  let t = 0; onSeg(w, 't', v => t = +v);
  $('[data-go]', w).addEventListener('click', () => { sfx('whoosh'); ecRun(w, t); });
}

function ecRun(w, mins) {
  const A = ecPoolA(), B = shuffle(T6.ec.B).slice(0, 3), C = T6.ec.C[Math.floor(Math.random() * T6.ec.C.length)];
  w.innerHTML = `<div class="simhead ec"><span class="timer">${mins ? mins + ':00' : '0:00'}</span><span class="small muted">A ${A.length} · B 3 · C 1</span><button class="btn pri" data-fin>Entregar y corregir</button></div>
    <h2 class="ecpart">Parte A · Test <span class="tiny">3 puntos</span></h2>
    ${A.map((q, i) => { const ord = shuffle(q.o.map((_, k) => k)); return `<div class="qz ecq" data-i="${i}"><div class="q">${i + 1}. ${q.q}</div><div class="opts">${ord.map((k, j) => `<label class="opt"><input type="radio" name="ea${i}" value="${k}"> <b>${'abcd'[j]})</b> <span>${q.o[k]}</span></label>`).join('')}</div>
      <button class="btn sm ghost blank" data-blank="${i}">dejar en blanco</button><div class="why">${q.why || ''}</div></div>`; }).join('')}
    <h2 class="ecpart">Parte B · Verdadero o falso con justificación <span class="tiny">4,5 puntos</span></h2>
    ${B.map(([s], i) => `<div class="card ecb" data-b="${i}"><div class="q"><b>${i + 1}.</b> (1,5 puntos) ${s}</div>
      <div class="row vf">${['V', 'F'].map(x => `<label class="opt"><input type="radio" name="eb${i}" value="${x}"> ${x === 'V' ? 'Verdadero' : 'Falso'}</label>`).join('')}</div>
      <textarea placeholder="Justificación (1 o 2 frases)…"></textarea><div class="model"></div></div>`).join('')}
    <h2 class="ecpart">Parte C · Diseño y conceptos <span class="tiny">2,5 puntos</span></h2>
    <div class="card ecc"><div class="q"><b>1. ${C.t}.</b> ${C.q}</div><textarea style="min-height:220px" placeholder="Esquema + explicación breve. No hace falta código."></textarea><div class="model"></div></div>
    <div class="ecscore"></div>`;
  let timer = null, sec = mins * 60, el = 0;
  timer = setInterval(() => { const tm = $('.timer', w); if (!tm) return clearInterval(timer);
    if (mins) { sec--; tm.textContent = `${Math.floor(Math.max(sec, 0) / 60)}:${String(Math.max(sec, 0) % 60).padStart(2, '0')}`; if (sec === 300) { toast('Quedan 5 minutos'); sfx('tick'); } if (sec <= 0) { toast('Tiempo'); finish(); } }
    else { el++; tm.textContent = `${Math.floor(el / 60)}:${String(el % 60).padStart(2, '0')}`; } }, 1000);
  w.addEventListener('click', e => { const b = e.target.closest('[data-blank]'); if (!b) return; $$(`input[name=ea${b.dataset.blank}]`, w).forEach(x => x.checked = false); sfx('tick'); });
  let done = false;
  const finish = () => {
    if (done) return; done = true; clearInterval(timer);
    let ok = 0, bad = 0, blank = 0;
    A.forEach((q, i) => { const box = $(`.ecq[data-i="${i}"]`, w), sel = $('input:checked', box);
      if (!sel) blank++; else if (+sel.value === q.a) ok++; else bad++;
      $$('label', box).forEach(l => { const v = +$('input', l).value; if (v === q.a) l.classList.add('right'); else if (sel && +sel.value === v) l.classList.add('wrong'); $('input', l).disabled = true; });
      $('.blank', box).remove(); const why = $('.why', box); why.innerHTML = (!sel ? '○ en blanco · ' : +sel.value === q.a ? '✓ ' : '✗ ') + why.innerHTML; why.classList.add('show', sel && +sel.value === q.a ? 'r' : 'w'); });
    const sA = Math.max(0, Math.round((0.2 * ok - 0.1 * bad - 0.1 * Math.max(0, blank - 3)) * 100) / 100);
    B.forEach(([, v, j], i) => { const c = $(`.ecb[data-b="${i}"]`, w), sel = $('input:checked', c), right = sel && (sel.value === 'V') === v;
      $$('input', c).forEach(x => x.disabled = true);
      const m = $('.model', c); m.classList.add('show');
      m.innerHTML = `<b>${v ? 'Verdadero' : 'Falso'}.</b> ${j}<div class="row selfm" style="margin-top:8px">${right ? `<span class="small">Has marcado bien. ¿Tu justificación dice lo mismo?</span><button class="btn sm" data-sb="${i}" data-v="1.5">Sí · 1,5</button><button class="btn sm ghost" data-sb="${i}" data-v="0">No · 0</button>` : `<span class="small" style="color:var(--bad)">${sel ? 'Opción incorrecta' : 'En blanco'} → 0 puntos</span>`}</div>`;
      c.dataset.pts = right ? '' : '0'; });
    const mc = $('.ecc .model', w); mc.classList.add('show');
    mc.innerHTML = `<h4 style="margin-top:0">Respuesta modelo</h4>${C.a}<h4>Rúbrica de autocorrección</h4>${C.r.map(([d, p], i) => `<label class="rub"><input type="checkbox" data-rp="${p}"> ${d} <b>(${String(p).replace('.', ',')})</b></label>`).join('')}`;
    const total = () => { const pB = $$('.ecb', w).reduce((x, c) => x + (+c.dataset.pts || 0), 0), pend = $$('.ecb', w).filter(c => c.dataset.pts === '').length;
      const pC = Math.round($$('[data-rp]', w).filter(x => x.checked).reduce((x, c) => x + +c.dataset.rp, 0) * 100) / 100;
      const f = n => n.toFixed(2).replace('.', ',');
      $('.ecscore', w).innerHTML = `<div class="card ectotal"><h2>${f(sA + pB + pC)} / 10</h2><div class="grid3"><div class="stat"><span class="tiny">Parte A</span><span class="big-num">${f(sA)}</span><span class="tiny">${ok} ✓ · ${bad} ✗ · ${blank} en blanco</span></div>
        <div class="stat"><span class="tiny">Parte B</span><span class="big-num">${f(pB)}</span><span class="tiny">${pend ? pend + ' por autocorregir' : 'corregida'}</span></div><div class="stat"><span class="tiny">Parte C</span><span class="big-num">${f(pC)}</span><span class="tiny">marca la rúbrica</span></div></div></div>`;
      const top = $('.ectop', w); if (top) top.innerHTML = $('.ecscore', w).innerHTML; };
    w.addEventListener('click', e => { const sb = e.target.closest('[data-sb]'); if (!sb) return; const c = $(`.ecb[data-b="${sb.dataset.sb}"]`, w); c.dataset.pts = sb.dataset.v; $$('[data-sb]', c).forEach(x => x.classList.toggle('on', x === sb)); sfx(+sb.dataset.v ? 'ok' : 'bad'); total(); });
    w.addEventListener('change', e => { if (e.target.matches('[data-rp]')) { sfx('tick'); total(); } });
    $('[data-fin]', w).disabled = true; w.insertAdjacentHTML('afterbegin', '<div class="ectop"></div>'); total();
    sfx(sA >= 2 ? 'win' : 'pop'); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  $('[data-fin]', w).addEventListener('click', () => { if (confirm('¿Entregar el simulacro?')) finish(); });
}

function quickSim(box) {
  box.innerHTML = `<div class="row"><span class="small">Preguntas</span>${segHTML('n', [['10', '10'], ['15', '15'], ['25', '25']], '15')}<span class="small">Tiempo</span>${segHTML('t', [['0', 'sin límite'], ['15', '15 min'], ['30', '30 min']], '15')}<button class="btn pri" data-go>Empezar</button></div><div class="simbody"></div>`;
  let n = 15, t = 15, timer = null; onSeg(box, 'n', v => n = +v); onSeg(box, 't', v => t = +v);
  $('[data-go]', box).addEventListener('click', () => {
    clearInterval(timer); const pool = [...questionPool(), ...T6.ec.A.map(([q, o, a, why]) => ({ q, o, a, why }))]; const qs = shuffle(pool).slice(0, n); const sb = $('.simbody', box);
    sb.innerHTML = `<div class="simhead"><span class="timer">${t ? t + ':00' : ''}</span><button class="btn pri" data-fin>Corregir</button></div>` +
      qs.map((q, i) => { const ord = shuffle(q.o.map((_, k) => k)); return `<div class="qz" data-i="${i}"><div class="q">${i + 1}. ${q.q}</div><div class="opts">${ord.map(k => `<label class="opt" style="display:flex;gap:8px;align-items:center"><input type="radio" name="sq${i}" value="${k}"> <span>${q.o[k]}</span></label>`).join('')}</div><div class="why">${q.why || ''}</div></div>`; }).join('');
    const end = () => { clearInterval(timer); let ok = 0; const bad = new Set();
      qs.forEach((q, i) => { const el = $(`[data-i="${i}"]`, sb); const sel = $('input:checked', el); const good = sel && +sel.value === q.a; ok += good ? 1 : 0;
        if (!good && q.st) bad.add(q.st);
        $$('label', el).forEach(l => { const v = +$('input', l).value; if (v === q.a) l.classList.add('right'); else if (sel && +sel.value === v) l.classList.add('wrong'); $('input', l).disabled = true; });
        const wy = $('.why', el); wy.innerHTML = (good ? '✓ ' : '✗ ') + wy.innerHTML; wy.classList.add('show', good ? 'r' : 'w'); });
      $('[data-fin]', sb).disabled = true; sfx(ok / n >= .7 ? 'win' : 'pop');
      sb.insertAdjacentHTML('afterbegin', `<div class="card" style="margin-top:12px"><h2>${ok}/${n}</h2>${bad.size ? `<p class="small">Repasa: ${[...bad].map(s => `<a href="${stLink(s)}">${stName(s)}</a>`).join(' · ')}</p>` : ''}</div>`);
      window.scrollTo({ top: 0, behavior: 'smooth' }); };
    $('[data-fin]', sb).addEventListener('click', end);
    if (t) { let s = t * 60; timer = setInterval(() => { s--; const el = $('.timer', sb); if (!el) return clearInterval(timer); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s <= 0) { toast('Tiempo'); end(); } }, 1000); }
  });
}
