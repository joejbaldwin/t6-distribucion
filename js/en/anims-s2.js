'use strict';
/* ===== Session 2: looping mini-infographics (inline SVG + SMIL), same system as anims.js ===== */
const Anim2 = (() => {
  const { tl, txt: T, wrap } = Anim.h;
  const still = (svg, t) => svg.replace('<svg ', `<svg data-still="${t}" `);
  /* visible during the given [a, b] ranges of the loop (fractions 0..1, ascending, non-touching) */
  const on = (D, R) => {
    const f = [[0, R[0][0] === 0 ? 1 : 0]];
    R.forEach(([a, b]) => { if (a > 0) f.push([a, 1]); if (b < 1) f.push([b, 0]); });
    if (f[f.length - 1][0] < 1) f.push([1, f[f.length - 1][1]]);
    return tl('opacity', D, f, 'calcMode="discrete"');
  };
  const vis = (D, R, inner) => `<g>${on(D, R)}${inner}</g>`;
  /* group moving from p to q between a and b; visible during R (default: only while it moves) */
  const mv = (D, p, q, a, b, inner, R = [[a, b]]) => `<g>${on(D, R)}<g transform="translate(${p.join(' ')})"><animateTransform attributeName="transform" type="translate" dur="${D}s" repeatCount="indefinite" keyTimes="0;${a};${b};1" values="${p.join(' ')};${p.join(' ')};${q.join(' ')};${q.join(' ')}"/>${inner}</g></g>`;
  const dot = col => `<circle r="5" fill="${col}"/>`;
  const pill = (l, col, w = 34) => `<rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="9" fill="${col}"/>` + T(0, 4, l, 'text-anchor="middle" font-weight="800" style="font-size:10px;fill:var(--panel)"');
  /* short flashes starting at each time t */
  const pulses = ts => { const f = [[0, 0]]; ts.forEach(t => f.push([t, 0], [+(t + .01).toFixed(3), 1], [+(t + .12).toFixed(3), 0])); f.push([1, 0]); return f; };
  const mid = 'text-anchor="middle"';
  const say = (D, R, y, s, col) => vis(D, R, T(130, y, s, `${mid} ${col ? `font-weight="800" style="fill:${col}"` : 'class="t2"'}`));

  /* ---- 2.1 ---- */
  /* transfer of 100 €: once it commits (both change), once it fails half-way (rollback, nothing changes) */
  function atomic() {
    const D = 12;
    const bar = (cx, fr) => `<rect x="${cx - 22}" width="44" rx="4" fill="var(--acc)" y="${122 - fr[0][1]}" height="${fr[0][1]}">${tl('y', D, fr.map(([t, h]) => [t, 122 - h]))}${tl('height', D, fr)}</rect>`;
    const val = (cx, v, R) => vis(D, R, T(cx, 48, v + ' €', `${mid} font-weight="800" style="font-size:14px"`));
    let s = `<line x1="84" y1="80" x2="176" y2="80" class="ln" stroke-dasharray="4 4"/>`;
    [[49, 'Account 1'], [211, 'Account 2']].forEach(([cx, l]) => s += `<rect x="${cx - 35}" y="28" width="70" height="98" rx="10" class="nd"/>` + T(cx, 20, l, `${mid} font-weight="700"`));
    s += bar(49, [[0, 58], [.17, 58], [.21, 39], [.46, 39], [.5, 58], [.6, 58], [.64, 39], [.78, 39], [.82, 58], [1, 58]]);
    s += bar(211, [[0, 19], [.3, 19], [.34, 39], [.46, 39], [.5, 19], [1, 19]]);
    s += val(49, 300, [[0, .19], [.48, .62], [.8, 1]]) + val(49, 200, [[.19, .48], [.62, .8]]);
    s += val(211, 100, [[0, .32], [.48, 1]]) + val(211, 200, [[.32, .48]]);
    s += mv(D, [92, 80], [168, 80], .2, .32, pill('100 €', 'var(--blue)', 42));
    s += mv(D, [92, 80], [130, 80], .64, .72, pill('100 €', 'var(--blue)', 42));
    s += vis(D, [[.72, .86]], `<path d="M122,72 l16,16 M138,72 l-16,16" stroke="var(--bad)" stroke-width="3.5" stroke-linecap="round"/>` + T(130, 64, 'failure', `${mid} font-weight="800" style="fill:var(--bad)"`));
    s += vis(D, [[.8, .9]], `<rect x="14" y="28" width="70" height="98" rx="10" fill="none" stroke="var(--bad)" stroke-width="3"/>`);
    s += say(D, [[0, .33], [.48, .73]], 146, 'transfer of 100 €');
    s += say(D, [[.33, .48]], 146, 'COMMIT: both changes at once', 'var(--ok)');
    s += say(D, [[.73, 1]], 146, 'fails half-way → ROLLBACK: nothing', 'var(--bad)');
    return still(wrap('Animation: one transfer commits in full; another fails half-way and is undone with ROLLBACK', s), 4.8);
  }

  /* write-ahead log: log first, then OK; after a crash the data is rebuilt from the log */
  function wal() {
    const D = 12, sm = 'style="font-size:10px"';
    let s = `<rect x="4" y="60" width="52" height="30" rx="8" class="nd"/>` + T(30, 79, 'Client', `${mid} font-weight="700" ${sm}`);
    s += `<rect x="70" y="12" width="186" height="120" rx="12" fill="none" stroke="var(--line2)" stroke-width="1.5" stroke-dasharray="4 4"/>` + T(80, 26, 'DB server', `class="t2" ${sm}`);
    s += `<rect x="80" y="34" width="76" height="90" rx="8" fill="var(--bluel)" stroke="var(--blue)" stroke-width="2"/>` + T(118, 48, 'WAL (disk)', `${mid} font-weight="800" style="font-size:10px;fill:var(--blue)"`);
    s += `<rect x="166" y="34" width="80" height="38" rx="8" class="nd"/>` + T(206, 48, 'RAM', `${mid} font-weight="700" ${sm}`);
    s += `<rect x="166" y="86" width="80" height="38" rx="8" class="nd"/>` + T(206, 100, 'Data (disk)', `${mid} font-weight="700" ${sm}`);
    const mono = (x, y, v, col) => T(x, y, v, `${mid} font-weight="700" style="font-family:var(--mono);font-size:11px${col ? ';fill:' + col : ''}"`);
    s += mono(118, 66, 'x=4', 'var(--ink3)') + vis(D, [[.13, 1]], mono(118, 82, 'x=5', 'var(--blue)'));
    s += vis(D, [[0, .16]], mono(206, 64, 'x=4')) + vis(D, [[.16, .36]], mono(206, 64, 'x=5')) + vis(D, [[.36, .7]], mono(206, 64, '(empty)', 'var(--bad)')) + vis(D, [[.7, 1]], mono(206, 64, 'x=5'));
    s += vis(D, [[0, .68]], mono(206, 116, 'x=4')) + vis(D, [[.68, 1]], mono(206, 116, 'x=5', 'var(--ok)'));
    s += mv(D, [40, 75], [118, 82], .04, .13, pill('x=5', 'var(--blue)'));
    s += mv(D, [100, 96], [30, 75], .18, .28, pill('OK', 'var(--ok)', 28));
    s += vis(D, [[.34, .52]], `<rect x="70" y="12" width="186" height="120" rx="12" fill="var(--bad)" fill-opacity=".14" stroke="var(--bad)" stroke-width="3"/>`);
    s += mv(D, [118, 82], [206, 112], .56, .68, pill('x=5', 'var(--acc)'));
    s += say(D, [[.03, .17]], 146, '1 · first it is written to the log');
    s += say(D, [[.17, .32]], 146, '2 · then, OK to the client', 'var(--ok)');
    s += say(D, [[.32, .54]], 146, '3 · crash: the RAM is lost', 'var(--bad)');
    s += say(D, [[.54, .97]], 146, '4 · on restart, replayed from the WAL', 'var(--blue)');
    return still(wrap('Animation: the write goes to the WAL first, then it is acknowledged; after a crash the data is recovered from the WAL', s), 9.6);
  }

  /* BASE: a write spreads replica by replica; meanwhile a read can return the old value */
  function eventual() {
    const D = 10, X = [40, 130, 220], up = [.12, .34, .56];
    let s = `<line x1="62" y1="60" x2="108" y2="60" class="ln"/><line x1="152" y1="60" x2="198" y2="60" class="ln"/>`;
    X.forEach((x, i) => {
      s += `<circle cx="${x}" cy="60" r="22" class="nd"/>` + vis(D, [[up[i], .96]], `<circle cx="${x}" cy="60" r="22" fill="var(--accl)" stroke="var(--acc)" stroke-width="2.5"/>`);
      s += T(x, 30, 'R' + (i + 1), `${mid} class="t2" font-weight="700"`);
      s += vis(D, [[0, up[i]], [.96, 1]], T(x, 65, '30', `${mid} font-weight="800" style="font-size:14px"`));
      s += vis(D, [[up[i], .96]], T(x, 65, '35', `${mid} font-weight="800" style="font-size:14px;fill:var(--acc)"`));
    });
    s += vis(D, [[.02, .14]], T(62, 14, 'write 35', 'class="t2" font-weight="700"'));
    s += mv(D, [40, 4], [40, 36], .04, .12, dot('var(--blue)'));
    s += mv(D, [62, 60], [108, 60], .18, .34, dot('var(--acc)')) + mv(D, [152, 60], [198, 60], .4, .56, dot('var(--acc)'));
    s += `<rect x="40" y="98" width="180" height="8" rx="4" fill="var(--panel2)"/><rect x="40" y="98" height="8" rx="4" width="0" fill="var(--warn)">` +
      tl('width', D, [[0, 0], [.12, 0], [.56, 180], [.96, 180], [1, 0]]) + '</rect>' + vis(D, [[.56, .96]], `<rect x="40" y="98" width="180" height="8" rx="4" fill="var(--ok)"/>`);
    s += vis(D, [[.12, .56]], T(40, 92, 'replication lag window', 'class="t2" font-weight="700"'));
    s += vis(D, [[.56, .96]], T(40, 92, 'all equal: they have converged', 'font-weight="800" style="fill:var(--ok)"'));
    s += say(D, [[.2, .54]], 126, 'read R3 now → 30 (old)', 'var(--warn)');
    s += T(130, 146, 'no guarantee of when they converge', `${mid} class="t2"`);
    return still(wrap('Animation: a write spreads from replica to replica; during the lag window a read can return the old value', s), 7);
  }

  /* ---- 2.2 ---- */
  /* the CAP triangle: P is a given, so the real choice is the CP side or the AP side */
  function capTri() {
    const D = 12, C = [70, 26], A = [18, 122], P = [122, 122];
    const v = (p, l, col) => `<circle cx="${p[0]}" cy="${p[1]}" r="14" fill="var(--panel)" stroke="${col}" stroke-width="2.5"/>` + T(p[0], p[1] + 5, l, `${mid} font-weight="800" style="font-size:14px;fill:${col}"`);
    const edge = (p, q, col, R, dash) => vis(D, R, `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="6" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
    let s = `<path d="M${C} L${A} L${P} Z" class="ln"/>`;
    s += edge(C, P, 'var(--blue)', [[0, .34]]) + edge(A, P, 'var(--s2)', [[.34, .67]]) + edge(C, A, 'var(--ink3)', [[.67, 1]], '2 9');
    s += `<circle cx="${P[0]}" cy="${P[1]}" r="14" fill="none" stroke="var(--bad)" stroke-width="2"><animate attributeName="r" values="14;26" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="2s" repeatCount="indefinite"/></circle>`;
    s += v(C, 'C', 'var(--blue)') + v(A, 'A', 'var(--s2)') + v(P, 'P', 'var(--bad)');
    s += T(P[0], 148, 'P: always', `${mid} font-weight="700" style="font-size:10px;fill:var(--bad)"`);
    const panel = (R, t, col, lines) => vis(D, R, T(150, 44, t, `font-weight="800" style="font-size:18px;fill:${col}"`) +
      lines.map((l, i) => T(150, 66 + i * 15, l, i >= 2 ? 'class="t2" style="font-size:10.5px"' : 'font-weight="700" style="font-size:10.5px"')).join(''));
    s += panel([[0, .34]], 'CP', 'var(--blue)', ['Redis · MongoDB', 'Spanner', 'partition → error', 'not bad data']);
    s += panel([[.34, .67]], 'AP', 'var(--s2)', ['Cassandra', 'DynamoDB', 'partition → replies', 'even if stale']);
    s += panel([[.67, 1]], 'CA', 'var(--ink3)', ['monolithic MySQL', '', 'no network links:', 'not distributed']);
    return still(wrap('Animation: CAP triangle; P is always there, so it alternates between the CP side, the AP side and the non-distributed CA case', s), 2.4);
  }

  /* dots that run down each branch of the PACELC tree (embedded in the existing diagram) */
  function pacelcFlow() {
    const R = [['M180,36 L95,72 L75,100 L48,131', 'var(--s2)', 45], ['M180,36 L95,72 L115,100 L142,131', 'var(--blue)', 145],
      ['M240,36 L325,72 L305,100 L278,131', 'var(--s2)', 275], ['M240,36 L325,72 L345,100 L372,131', 'var(--blue)', 375]];
    return R.map(([d, col, x], k) => { const b = `begin="${k * 2}s" dur="8s" repeatCount="indefinite"`;
      return `<circle r="5.5" fill="${col}" opacity="0"><animateMotion path="${d}" ${b} keyPoints="0;1;1" keyTimes="0;.2;1" calcMode="linear"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.21;.22;1" ${b}/></circle>` +
        `<circle cx="${x}" cy="144" r="11" fill="none" stroke="${col}" stroke-width="2.5" opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.19;.21;.32;1" ${b}/></circle>`; }).join('');
  }

  /* ---- 2.3 ---- */
  /* N = 3: the write set and the read set either overlap (fresh read) or miss each other (stale read) */
  function quorum(ok) {
    const D = 10, X = [50, 130, 210], W = ok ? [0, 1] : [0], Rd = ok ? [1, 2] : [2];
    let s = `<rect x="100" y="6" width="60" height="24" rx="7" class="nd"/>` + T(130, 22, 'Client', `${mid} font-weight="700" style="font-size:10.5px"`);
    X.forEach((x, i) => {
      const w = W.includes(i);
      s += `<rect x="${x - 30}" y="56" width="60" height="34" rx="8" class="nd"/>`;
      if (w) s += vis(D, [[.19, .97]], `<rect x="${x - 30}" y="56" width="60" height="34" rx="8" fill="var(--bluel)" stroke="var(--blue)" stroke-width="2"/>`);
      if (ok && i === 1) s += vis(D, [[.5, .97]], `<rect x="${x - 34}" y="52" width="68" height="42" rx="11" fill="none" stroke="var(--ok)" stroke-width="3"/>`);
      s += T(x, 70, 'R' + (i + 1), `${mid} font-weight="700" style="font-size:10.5px"`);
      s += w ? vis(D, [[0, .19], [.97, 1]], T(x, 84, 'v1', `${mid} class="t2"`)) + vis(D, [[.19, .97]], T(x, 84, 'v2', `${mid} font-weight="800" style="fill:var(--blue)"`))
        : T(x, 84, 'v1', `${mid} class="t2"`);
      if (w) s += mv(D, [130, 30], [x, 56], .06, .18, dot('var(--blue)'));
      if (Rd.includes(i)) s += mv(D, [130, 30], [x, 56], .36, .48, dot('var(--s2)')) + mv(D, [x, 56], [130, 30], .52, .64, pill(w ? 'v2' : 'v1', w ? 'var(--ok)' : 'var(--warn)', 26));
    });
    const br = (idx, y, col, l, right) => { const x1 = X[idx[0]] - 28, x2 = X[idx[idx.length - 1]] + 28;
      return `<path d="M${x1},${y - 4}V${y}H${x2}V${y - 4}" fill="none" stroke="${col}" stroke-width="2.5"/>` + T(right ? x2 + 4 : x1 - 4, y + 4, l, `font-weight="800" style="fill:${col}" ${right ? '' : 'text-anchor="end"'}`); };
    s += br(W, 100, 'var(--blue)', 'W', false) + br(Rd, 111, 'var(--s2)', 'R', true);
    s += say(D, [[.66, .97]], 130, ok ? 'reads v2: the overlap guarantees it' : 'reads v1: old data (stale)', ok ? 'var(--ok)' : 'var(--bad)');
    s += T(130, 147, ok ? 'N=3 · W=2 · R=2 → 4 > 3' : 'N=3 · W=1 · R=1 → 2 ≤ 3', `${mid} font-weight="800" style="fill:var(--${ok ? 'ok' : 'bad'})"`);
    return still(wrap(ok ? 'Animation: with N=3, W=2 and R=2 the read always reaches a replica with v2' : 'Animation: with N=3, W=1 and R=1 the read may query only replicas with v1', s), 8);
  }

  /* ---- 2.4 ---- */
  /* what a read returns over time after one write, for strong / bounded staleness / eventual */
  function timeline() {
    const D = 10, X0 = 130, X1 = 600, XW = 175, xt = x => +((x - X0) / (X1 - X0) * .9).toFixed(3);
    const L = [['Strong', 58, 262, 'syncing', 'var(--bluel)'], ['Bounded staleness', 92, 340, '≤ k writes or t s', 'var(--warnl)'], ['Eventual', 126, 500, 'lag with no fixed bound', 'var(--warnl)']];
    let s = `<line x1="${X0}" y1="146" x2="${X1 + 20}" y2="146" class="ln"/>` + T(X1 + 20, 162, 'time →', 'text-anchor="end" class="t3"');
    s += `<line x1="${XW}" y1="38" x2="${XW}" y2="146" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="4 4"/>` + T(XW + 5, 30, 'write: price 30 → 35', 'font-weight="700" style="font-size:12px"');
    L.forEach(([l, y, sw, note, col]) => {
      s += T(10, y + 4, l, 'font-weight="800" style="font-size:12px"');
      s += `<rect x="${X0}" y="${y - 10}" width="${XW - X0}" height="20" rx="4" fill="var(--panel2)"/>`;
      s += `<rect x="${XW}" y="${y - 10}" width="${sw - XW}" height="20" fill="${col}"/>` + T((XW + sw) / 2, y + 4, note, `${mid} class="t2" style="font-size:10.5px"`);
      s += `<rect x="${sw}" y="${y - 10}" width="${X1 - sw}" height="20" rx="4" fill="var(--okl)"/>`;
    });
    /* playhead with a live readout per lane */
    let ph = `<line x1="${X0}" y1="38" x2="${X0}" y2="146" stroke="var(--acc)" stroke-width="2.5"/><path d="M${X0 - 6},36 h12 l-6,8z" fill="var(--acc)"/>`;
    L.forEach(([, y, sw], i) => {
      const r = (v, col, R) => vis(D, R, T(X0 + 22, y + 4, v, `${mid} font-weight="800" style="font-size:12px;fill:${col}"`));
      ph += `<rect x="${X0 + 5}" y="${y - 9}" width="34" height="18" rx="9" fill="var(--panel)" stroke="var(--acc)" stroke-width="1.5"/>`;
      ph += i ? r('30', 'var(--ink2)', [[0, xt(XW)]]) + r('30', 'var(--warn)', [[xt(XW), xt(sw)]]) : r('30', 'var(--ink2)', [[0, xt(sw)]]);
      ph += r('35', 'var(--ok)', [[xt(sw), 1]]);
    });
    s += `<g><animateTransform attributeName="transform" type="translate" dur="${D}s" repeatCount="indefinite" keyTimes="0;.9;1" values="0 0;${X1 - X0} 0;${X1 - X0} 0"/>${ph}</g>`;
    [['var(--warnl)', 'reads 30 (old)', 140], ['var(--okl)', 'reads 35 (new)', 270], ['var(--bluel)', 'waiting for synchronisation', 400]].forEach(([c, l, x]) =>
      s += `<rect x="${x}" y="160" width="12" height="12" rx="3" fill="${c}" stroke="var(--line2)"/>` + T(x + 17, 170, l, 'class="t2" style="font-size:11.5px"'));
    return `<svg class="anim" data-still="5.5" viewBox="0 0 640 178" role="img" aria-label="Animation: what a read returns over time after a write, with strong, bounded-staleness and eventual consistency">${s}</svg>`;
  }

  /* ---- 2.5 vector clocks ---- */
  const cell = (x, y, inner = '', st = 'class="nd"') => `<rect x="${x - 17}" y="${y - 13}" width="34" height="26" rx="6" ${st}/>` + inner;
  const num = (x, y, v, col) => T(x, y + 5, v, `${mid} font-weight="800" style="font-size:14px${col ? ';fill:' + col : ''}"`);
  const hdr = (xs, y) => ['A', 'B', 'C'].map((l, i) => T(xs[i], y, l, `${mid} class="t2" font-weight="700"`)).join('');
  const flash = (D, ts, x, y, col = 'var(--acc)') => `<rect x="${x - 17}" y="${y - 13}" width="34" height="26" rx="6" fill="${col === 'var(--blue)' ? 'var(--bluel)' : 'var(--accl)'}" stroke="${col}" stroke-width="2.5" opacity="0">${tl('opacity', D, pulses(ts))}</rect>`;

  /* local event: the node bumps only its own slot */
  function vcLocal() {
    const D = 8, xs = [90, 130, 170], y = 64;
    let s = T(130, 22, 'Node A', `${mid} font-weight="800" style="font-size:13px;fill:var(--acc)"`) + hdr(xs, 44);
    xs.forEach(x => s += cell(x, y));
    s += flash(D, [.15, .4, .65], xs[0], y);
    [['0', [[0, .15], [.95, 1]]], ['1', [[.15, .4]]], ['2', [[.4, .65]]], ['3', [[.65, .95]]]].forEach(([v, R]) => s += vis(D, R, num(xs[0], y, v, 'var(--acc)')));
    s += num(xs[1], y, '0', 'var(--ink3)') + num(xs[2], y, '0', 'var(--ink3)');
    s += `<line x1="40" y1="108" x2="220" y2="108" class="ln"/>` + T(226, 112, 't', 'class="t3"');
    [[80, .15], [130, .4], [180, .65]].forEach(([x, a], i) => s += vis(D, [[a, .95]], `<circle cx="${x}" cy="108" r="6" fill="var(--acc)"/>` + T(x, 128, 'e' + (i + 1), `${mid} class="t2" font-weight="700"`)));
    s += T(130, 147, 'local event → +1 in its own slot', `${mid} class="t2"`);
    return still(wrap('Animation: each local event adds 1 only to the node’s own slot', s), 6);
  }

  /* receive: component-wise max with the incoming vector, then +1 on its own slot */
  function vcRecv() {
    const D = 10, xs = [110, 150, 190], y1 = 50, y2 = 100;
    let s = hdr(xs, 24) + T(8, y2 + 4, 'Node B', 'font-weight="800" style="fill:var(--acc)"');
    xs.forEach(x => s += cell(x, y2));
    s += flash(D, [.3], xs[0], y2, 'var(--blue)') + flash(D, [.4], xs[1], y2, 'var(--blue)') + flash(D, [.5], xs[2], y2, 'var(--blue)') + flash(D, [.62], xs[1], y2);
    s += vis(D, [[0, .32], [.95, 1]], num(xs[0], y2, '1')) + vis(D, [[.32, .95]], num(xs[0], y2, '3', 'var(--blue)'));
    s += vis(D, [[0, .62], [.95, 1]], num(xs[1], y2, '2')) + vis(D, [[.62, .95]], num(xs[1], y2, '3', 'var(--acc)'));
    s += num(xs[2], y2, '0');
    s += mv(D, [-130, 0], [0, 0], .04, .16, T(8, y1 + 4, 'message', 'font-weight="800" style="fill:var(--blue)"') +
      xs.map((x, i) => cell(x, y1, num(x, y1, ['3', '0', '0'][i], 'var(--blue)'), 'fill="var(--bluel)" stroke="var(--blue)" stroke-width="2"')).join(''), [[.04, .95]]);
    [.26, .36, .46].forEach((a, i) => s += vis(D, [[a, a + .1]], `<path d="M${xs[i]},65V84 M${xs[i] - 5},78 L${xs[i]},85 L${xs[i] + 5},78" stroke="var(--blue)" stroke-width="2.2" fill="none"/>`));
    s += say(D, [[.04, .26]], 140, '1 · a message arrives with {A:3}');
    s += say(D, [[.26, .36]], 140, 'max(1, 3) = 3', 'var(--blue)') + say(D, [[.36, .46]], 140, 'max(2, 0) = 2', 'var(--blue)') + say(D, [[.46, .58]], 140, 'max(0, 0) = 0', 'var(--blue)');
    s += say(D, [[.58, .95]], 140, '2 · then +1 in its own slot: B = 3', 'var(--acc)');
    return still(wrap('Animation: on receiving a message the node takes the component-wise maximum and then adds 1 to its own slot', s), 8);
  }

  /* compare: all ≤ → happened-before; mixed → concurrent → conflict */
  function vcCompare() {
    const D = 12, xs = [110, 150, 190], y1 = 44, y2 = 104, ym = 74, ok = 'var(--ok)';
    let s = hdr(xs, 20) + T(64, y1 + 5, 'V1', `${mid} font-weight="800" style="font-size:13px"`) + T(64, y2 + 5, 'V2', `${mid} font-weight="800" style="font-size:13px"`);
    xs.forEach(x => s += cell(x, y1) + cell(x, y2));
    const vals = (y, a, b) => xs.map((x, i) => a[i] === b[i] ? num(x, y, a[i]) : vis(D, [[0, .5]], num(x, y, a[i])) + vis(D, [[.5, 1]], num(x, y, b[i]))).join('');
    s += vals(y1, ['1', '1', '0'], ['2', '1', '0']) + vals(y2, ['2', '1', '0'], ['1', '2', '0']);
    const sym = (x, a, b, ch, col) => vis(D, [[a, b]], T(x, ym + 6, ch, `${mid} font-weight="800" style="font-size:17px;fill:${col}"`));
    s += sym(xs[0], .08, .48, '≤', ok) + sym(xs[1], .14, .48, '≤', ok) + sym(xs[2], .2, .48, '≤', ok);
    s += sym(xs[0], .58, .98, '>', 'var(--bad)') + sym(xs[1], .64, .98, '≤', ok) + sym(xs[2], .7, .98, '≤', ok);
    s += vis(D, [[.58, .98]], `<rect x="${xs[0] - 21}" y="${y1 - 17}" width="42" height="${y2 - y1 + 34}" rx="9" fill="none" stroke="var(--bad)" stroke-width="2" stroke-dasharray="4 3"/>`);
    s += say(D, [[.26, .48]], 142, 'all ≤ → V1 caused V2', ok);
    s += say(D, [[.76, .98]], 142, 'neither dominates → conflict', 'var(--bad)');
    return still(wrap('Animation: compare vectors slot by slot; if all are ≤ there is causality, otherwise they are concurrent and there is a conflict', s), 10.5);
  }

  /* ---- 2.6 ---- */
  /* each transaction holds one row and waits for the other's: circular wait */
  function deadlock() {
    const D = 10;
    const box = (x, y, w, h, l, col) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="var(--panel)" stroke="${col}" stroke-width="2.5"/>` + T(x + w / 2, y + h / 2 + 4, l, `${mid} font-weight="800"`);
    const lock = (x, y, col) => `<path d="M${x - 3.5},${y - 1}v-3.5a3.5,3.5 0 0 1 7,0v3.5" stroke="${col}" stroke-width="1.8" fill="none"/><rect x="${x - 5.5}" y="${y - 1}" width="11" height="8.5" rx="1.5" fill="${col}"/>`;
    const arr = (x1, y1, x2, y2, col, dash) => {
      const a = Math.atan2(y2 - y1, x2 - x1), h = 8, p = k => [(x2 - h * Math.cos(a + k)).toFixed(1), (y2 - h * Math.sin(a + k)).toFixed(1)];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.5" ${dash ? 'stroke-dasharray="6 4"' : ''}>${dash ? '<animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite"/>' : ''}</line><path d="M${p(-.45)} L${x2},${y2} L${p(.45)}" fill="none" stroke="${col}" stroke-width="2.5"/>`;
    };
    let s = `<line x1="4" y1="10" x2="22" y2="10" stroke="var(--ink2)" stroke-width="2"/>` + T(26, 14, 'holds', 'class="t2" style="font-size:10px"') +
      `<line x1="4" y1="26" x2="22" y2="26" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="4 3"/>` + T(26, 30, 'waits', 'class="t2" style="font-size:10px"');
    s += box(95, 14, 70, 30, 'Row 1', 'var(--line2)') + box(95, 106, 70, 30, 'Row 2', 'var(--line2)');
    s += box(6, 58, 48, 34, 'T1', 'var(--blue)') + box(206, 58, 48, 34, 'T2', 'var(--s2)');
    s += vis(D, [[.06, .96]], arr(54, 64, 95, 36, 'var(--blue)')) + vis(D, [[.08, .96]], lock(154, 28, 'var(--blue)'));
    s += vis(D, [[.18, .96]], arr(206, 86, 165, 114, 'var(--s2)')) + vis(D, [[.2, .96]], lock(154, 120, 'var(--s2)'));
    s += vis(D, [[.32, .96]], arr(54, 86, 95, 114, 'var(--blue)', 1)) + vis(D, [[.44, .96]], arr(206, 64, 165, 36, 'var(--s2)', 1));
    s += vis(D, [[.56, .96]], `<rect x="6" y="58" width="48" height="34" rx="8" fill="none" stroke="var(--bad)" stroke-width="3"/><rect x="206" y="58" width="48" height="34" rx="8" fill="none" stroke="var(--bad)" stroke-width="3"/>` +
      `<g><animateTransform attributeName="transform" type="rotate" from="0 130 75" to="360 130 75" dur="2.5s" repeatCount="indefinite"/><path d="M146,75 A16,16 0 1 1 130,59" fill="none" stroke="var(--bad)" stroke-width="3"/><path d="M124,53 L130,59 L124,65" fill="none" stroke="var(--bad)" stroke-width="3"/></g>`);
    s += say(D, [[.04, .3]], 150, 'each transaction locks one row');
    s += say(D, [[.3, .54]], 150, '…and waits for the row the other holds');
    s += say(D, [[.54, .97]], 150, 'circular wait: deadlock', 'var(--bad)');
    return still(wrap('Animation: T1 locks row 1 and T2 locks row 2; each waits for the other’s row and they are stuck in a circle', s), 8);
  }

  /* the same request delivered three times: SET leaves the same state, INCR keeps adding */
  function idemSetIncr() {
    const D = 10, arr = [.2, .48, .76];
    const rows = [[44, 'SET x 5', [['5', [[.2, .97]], 'var(--ok)']], 'var(--ok)', 'idempotent'],
      [104, 'INCR x', [['1', [[.2, .48]]], ['2', [[.48, .76]], 'var(--bad)'], ['3', [[.76, .97]], 'var(--bad)']], 'var(--bad)', 'not idempotent']];
    let s = '';
    rows.forEach(([y, cmd, vals, col, verdict]) => {
      s += T(8, y + 4, cmd, 'font-weight="800" style="font-family:var(--mono);font-size:12px"');
      s += `<line x1="76" y1="${y}" x2="190" y2="${y}" class="ln" stroke-dasharray="3 4"/><rect x="194" y="${y - 17}" width="60" height="34" rx="8" class="nd"/>`;
      s += `<rect x="194" y="${y - 17}" width="60" height="34" rx="8" fill="none" stroke="${col}" stroke-width="3" opacity="0">${tl('opacity', D, pulses(arr))}</rect>`;
      arr.forEach(t => s += mv(D, [80, y], [190, y], +(t - .1).toFixed(2), t, dot('var(--blue)')));
      s += vis(D, [[0, .2], [.97, 1]], T(224, y + 5, 'x = 0', `${mid} font-weight="800" style="font-size:13px"`));
      vals.forEach(([v, R, c]) => s += vis(D, R, T(224, y + 5, 'x = ' + v, `${mid} font-weight="800" style="font-size:13px${c ? ';fill:' + c : ''}"`)));
      s += vis(D, [[.5, .97]], T(254, y + 32, verdict, `text-anchor="end" font-weight="800" style="font-size:10.5px;fill:${col}"`));
    });
    [[[.08, .36], '1st request'], [[.36, .64], 'timeout → retry'], [[.64, .97], 'another retry']].forEach(([R, l]) => s += vis(D, [R], T(8, 147, l, 'class="t2" font-weight="700"')));
    return still(wrap('Animation: the same request arrives three times; SET x 5 always leaves x = 5, INCR x adds on every retry', s), 9);
  }

  /* requestId pattern: the server remembers processed IDs and ignores a repeated one */
  function idemReqId() {
    const D = 12, m = c => `font-weight="700" style="font-family:var(--mono);font-size:11px${c ? ';fill:' + c : ''}"`;
    let s = `<rect x="4" y="58" width="48" height="30" rx="8" class="nd"/>` + T(28, 77, 'Client', `${mid} font-weight="700" style="font-size:10px"`);
    s += `<rect x="150" y="14" width="104" height="116" rx="12" class="nd"/>` + T(202, 30, 'Server', `${mid} font-weight="800"`);
    s += T(160, 50, 'processed IDs', 'class="t2" style="font-size:10px"') + `<line x1="160" y1="96" x2="244" y2="96" class="ln"/>`;
    s += vis(D, [[.15, .97]], T(162, 68, 'req-7', m())) + vis(D, [[.75, .97]], T(162, 84, 'req-8', m()));
    s += vis(D, [[.45, .62]], `<rect x="157" y="57" width="52" height="16" rx="4" fill="var(--warnl)" stroke="var(--warn)" stroke-width="2"/>` + T(162, 68, 'req-7', m('var(--warn)')));
    s += T(160, 117, 'cart', 'class="t2" style="font-size:10px"');
    [['0', [[0, .17], [.97, 1]]], ['1', [[.17, .77]]], ['2', [[.77, .97]]]].forEach(([v, R]) => s += vis(D, R, T(234, 118, v, `${mid} font-weight="800" style="font-size:15px;fill:var(--acc)"`)));
    s += mv(D, [74, 73], [126, 73], .05, .15, pill('req-7', 'var(--blue)', 44)) + mv(D, [74, 73], [126, 73], .35, .45, pill('req-7', 'var(--blue)', 44)) + mv(D, [74, 73], [126, 73], .65, .75, pill('req-8', 'var(--blue)', 44));
    s += vis(D, [[.45, .62]], T(100, 100, 'duplicate', `${mid} font-weight="800" style="fill:var(--warn)"`));
    s += say(D, [[.03, .32]], 147, 'new ID → processed and stored');
    s += say(D, [[.32, .63]], 147, 'same ID → ignored', 'var(--warn)');
    s += say(D, [[.63, .97]], 147, 'another new ID → processed');
    return still(wrap('Animation: the server stores the processed requestIds; a retry with the same ID is ignored and the cart is not duplicated', s), 6);
  }

  return { atomic, wal, eventual, capTri, pacelcFlow, quorum, timeline, vcLocal, vcRecv, vcCompare, deadlock, idemSetIncr, idemReqId };
})();
