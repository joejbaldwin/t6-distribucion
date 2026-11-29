'use strict';
/* ===== Looping mini-infographics (inline SVG + SMIL) shown inside concept cards ===== */
const Anim = (() => {
  /* animate `attr` through [[time 0..1, value], …]; the first and last times must be 0 and 1 */
  const tl = (attr, dur, frames, extra = '') =>
    `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" keyTimes="${frames.map(f => f[0]).join(';')}" values="${frames.map(f => f[1]).join(';')}" ${extra}/>`;
  /* visible only between a and b (fractions of the loop) */
  const show = (dur, a, b = 1) => tl('opacity', dur, [[0, a > 0 ? 0 : 1], ...(a > 0 ? [[a, 1]] : []), ...(b < 1 ? [[b, 0]] : []), [1, b < 1 ? 0 : 1]], 'calcMode="discrete"');
  /* soft fade in at a, fade out at the end of the loop */
  const fade = (dur, a, b = .96) => tl('opacity', dur, [[0, 0], [a, 0], [+(a + .03).toFixed(3), 1], [b - .02, 1], [b, 0], [1, 0]]);
  const txt = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="11" ${o}>${s}</text>`;
  const wrap = (label, inner) => `<svg class="anim" viewBox="0 0 260 150" role="img" aria-label="${label}">${inner}</svg>`;

  /* one machine gets bigger; cost explodes; then it hits the ceiling */
  function scaleUp() {
    const D = 14, T = [0, .22, .44, .66, 1];
    /* hold each size, then grow quickly into the next one */
    const steps = v => [[0, v[0]], [.18, v[0]], [.22, v[1]], [.40, v[1]], [.44, v[2]], [.62, v[2]], [.66, v[3]], [.95, v[3]], [1, v[0]]];
    const TOP = [96, 74, 52, 30];
    let s = `<line x1="14" y1="27" x2="124" y2="27" stroke="var(--bad)" stroke-width="2" stroke-dasharray="5 4"/>` +
      txt(69, 20, 'physical limit', 'text-anchor="middle" style="fill:var(--bad)"');
    s += `<rect x="34" width="70" rx="8" class="nd" style="stroke:var(--acc)" y="96" height="38">${tl('y', D, steps(TOP))}${tl('height', D, steps(TOP.map(y => 134 - y)))}</rect>`;
    /* RAM sticks stack up inside the case */
    [114, 92, 70, 48].forEach((y, i) => {
      s += `<g>${show(D, T[i], i ? .96 : 1)}<rect x="43" y="${y}" width="52" height="12" rx="3" fill="var(--acc)"/>`;
      for (let k = 0; k < 5; k++) s += `<rect x="${48 + k * 9}" y="${y + 3}" width="6" height="6" rx="1" fill="var(--panel)"/>`;
      s += '</g>';
    });
    /* flash when it cannot grow any further */
    s += `<rect x="31" y="27" width="76" height="110" rx="10" fill="none" stroke="var(--bad)" stroke-width="3" opacity="0">${tl('opacity', D, [[0, 0], [.66, 0], [.72, 1], [.92, 1], [.96, 0], [1, 0]])}</rect>`;
    ['16 GB RAM', '32 GB RAM', '64 GB RAM', 'MAXED OUT! no room'].forEach((l, i) => {
      s += `<g>${show(D, T[i], T[i + 1])}${txt(69, 148, l, `text-anchor="middle" font-weight="700" ${i === 3 ? 'style="fill:var(--bad)"' : ''}`)}</g>`;
    });
    /* cost bars: each step costs far more than the previous one */
    s += `<line x1="146" y1="134" x2="250" y2="134" class="ln"/>` + txt(198, 148, 'cost', 'text-anchor="middle" class="t2"');
    [[8, '$'], [20, '$$'], [46, '$$$$'], [92, '$$$$$$$']].forEach(([h, money], i) => {
      const x = 150 + i * 25, a = T[i];
      const grow = (lo, hi) => i ? [[0, lo], [+(a - .04).toFixed(2), lo], [a, hi], [.95, hi], [1, lo]] : [[0, hi], [1, hi]];
      s += `<rect x="${x}" width="20" rx="3" fill="var(--warn)" y="${134 - h}" height="${h}">${tl('y', D, grow(134, 134 - h))}${tl('height', D, grow(0, h))}</rect>`;
      s += `<g>${show(D, a, T[i + 1])}${txt(198, 22, money, 'text-anchor="middle" font-weight="800" style="font-size:18px;fill:var(--warn)"')}</g>`;
    });
    return wrap('Animation: a single server gains RAM, the cost soars and it hits a physical limit', s);
  }

  /* many small cheap nodes keep arriving; cost grows evenly, complexity grows too */
  function scaleOut() {
    const D = 14, N = 30;
    const col = i => 11 + (i % 10) * 24.4, row = i => 30 + Math.floor(i / 10) * 27;
    /* 3 nodes to start; the rest arrive one by one between 12% and 74% of the loop */
    const at = i => i < 3 ? 0 : +(.12 + (i - 3) / (N - 4) * .62).toFixed(3);
    let s = '';
    /* network links appear as the cluster grows: more to coordinate */
    for (let i = 1; i < N; i++) {
      const j = i % 10 ? i - 1 : i - 10;
      s += `<line x1="${col(i) + 9}" y1="${row(i) + 10}" x2="${col(j) + 9}" y2="${row(j) + 10}" class="ln">${fade(D, at(i))}</line>`;
      if (i >= 11 && i % 3 === 2) s += `<line x1="${col(i) + 9}" y1="${row(i) + 10}" x2="${col(i - 11) + 9}" y2="${row(i - 11) + 10}" class="ln">${fade(D, at(i))}</line>`;
    }
    for (let i = 0; i < N; i++) {
      const a = at(i), x = col(i), y = row(i);
      s += `<g>${a ? fade(D, a) : ''}
        <rect x="${x}" y="${y}" width="18" height="21" rx="4" fill="var(--panel)" stroke="var(--acc)" stroke-width="1.8">${a ? tl('fill', D, [[0, 'var(--accl)'], [+(a + .03).toFixed(3), 'var(--accl)'], [+(a + .1).toFixed(3), 'var(--panel)'], [1, 'var(--panel)']]) : ''}</rect>
        <path d="M${x + 4},${y + 7}h10 M${x + 4},${y + 12}h10" stroke="var(--acc)" stroke-width="1.6"/><circle cx="${x + 5}" cy="${y + 17}" r="1.5" fill="var(--ok)"/></g>`;
    }
    /* the counter ticks with every arriving node; one more $ for every three nodes or so */
    for (let n = 3; n <= N; n++) {
      const a = at(n - 1), b = n === N ? .96 : at(n);
      s += `<g opacity="0">${show(D, a, b)}${txt(11, 18, `${n} nodes`, 'font-weight="700" style="font-size:14px"')}${txt(249, 18, '$'.repeat(Math.ceil(n / 3)), 'text-anchor="end" font-weight="800" style="font-size:14px;fill:var(--warn)"')}</g>`;
    }
    s += `<g opacity="0">${show(D, .96)}${txt(11, 18, '3 nodes', 'font-weight="700" style="font-size:14px"')}${txt(249, 18, '$', 'text-anchor="end" font-weight="800" style="font-size:14px;fill:var(--warn)"')}</g>`;
    const meter = (y, label, colr, frames) => txt(11, y + 8, label, 'class="t2"') +
      `<rect x="88" y="${y}" width="161" height="9" rx="4.5" fill="var(--panel2)"/><rect x="88" y="${y}" height="9" rx="4.5" fill="${colr}" width="16">${tl('width', D, frames)}</rect>`;
    /* cost: straight line with node count.  complexity: high */
    s += meter(117, 'linear cost', 'var(--warn)', [[0, 11], [.12, 11], [.74, 110], [.95, 110], [1, 11]]);
    s += meter(135, 'complexity', 'var(--bad)', [[0, 14], [.12, 14], [.74, 161], [.95, 161], [1, 14]]);
    return wrap('Animation: cheap nodes are added from 3 to 30; the cost grows linearly and the complexity rises', s);
  }

  /* three independent nodes, each with private CPU + RAM + disk; only the network joins them */
  function sharedNothing() {
    const D = 6;
    let s = `<path d="M43,118V134H217V118 M130,118V134" class="ln"/>` + txt(130, 148, 'only the network is shared', 'text-anchor="middle" class="t2"');
    /* node-to-node messages on the network */
    [['M43,118V134H130V118', '0s'], ['M217,118V134H130V118', `${D / 2}s`]].forEach(([p, b]) =>
      s += `<circle r="4" fill="var(--blue)" opacity="0"><set attributeName="opacity" to="1" begin="${b}"/><animateMotion path="${p}" dur="${D}s" begin="${b}" repeatCount="indefinite"/></circle>`);
    [0, 1, 2].forEach(n => {
      const x = 5 + n * 87, cx = x + 38, off = [0, .33, .66][n];
      /* each node has its own request stream, out of step with the others */
      const beg = `begin="-${(off * D).toFixed(2)}s"`;
      s += `<circle cx="${cx}" r="4.5" fill="var(--acc)">${tl('cy', D, [[0, 4], [.25, 27], [1, 27]], beg)}${tl('opacity', D, [[0, 1], [.27, 0], [1, 0]], beg + ' calcMode="discrete"')}</circle>`;
      s += `<rect x="${x}" y="28" width="76" height="90" rx="9" class="nd" style="stroke:var(--acc)"/>` + txt(cx, 41, `Node ${n + 1}`, 'text-anchor="middle" font-weight="700"');
      ['CPU', 'RAM', 'Disk'].forEach((part, k) => {
        const y = 47 + k * 23, a = +(.25 + k * .2).toFixed(2);
        s += `<rect x="${x + 8}" y="${y}" width="60" height="19" rx="5" fill="var(--panel2)" stroke="var(--line2)"/>
          <rect x="${x + 8}" y="${y}" width="60" height="19" rx="5" fill="var(--accl)" stroke="var(--acc)" stroke-width="2" opacity="0">${tl('opacity', D, [[0, 0], [+(a - .05).toFixed(2), 0], [+(a + .05).toFixed(2), 1], [+(a + .15).toFixed(2), 1], [+(a + .25).toFixed(2), 0], [1, 0]], beg)}</rect>` +
          txt(cx, y + 13.5, part, 'text-anchor="middle"');
      });
    });
    return wrap('Animation: three nodes process requests in parallel, each with its own CPU, RAM and disk, joined only by the network', s);
  }

  /* ---- replication topologies (Redis · MongoDB · Cassandra) ---- */
  const T = 8;
  const box = (cx, cy, label, fill = 'var(--panel)', col = 'var(--line2)', w = 64) =>
    `<rect x="${cx - w / 2}" y="${cy - 12}" width="${w}" height="24" rx="7" fill="${fill}" stroke="${col}" stroke-width="2.5"/>` + txt(cx, cy + 4, label, 'text-anchor="middle" font-weight="700"');
  const link = (x1, y1, x2, y2, col = 'var(--line2)', w = 2, dash = '5 4') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
  /* a packet travelling from p to q between fractions a and b of the loop */
  const dot = (p, q, a, b, col = 'var(--acc)') => `<circle r="5" cx="${p[0]}" cy="${p[1]}" fill="${col}" opacity="0">${show(T, a, b)}` +
    ['cx', 'cy'].map((k, i) => tl(k, T, [[0, p[i]], [a, p[i]], [b, q[i]], [1, q[i]]])).join('') + '</circle>';
  const during = (a, b, inner) => `<g opacity="0">${fade(T, a, b)}${inner}</g>`;
  const topo = (label, inner) => wrap(label, inner).replace('<svg ', '<svg data-still="6.2" ');

  /* one primary writes, answers at once, replicas catch up later; an external Sentinel watches */
  function redisTopo() {
    let s = link(130, 66, 62, 108) + link(130, 66, 198, 108) + link(159, 52, 205, 28, 'var(--ink3)', 1.5, '2 4');
    s += box(214, 18, 'Sentinel', 'var(--panel2)', 'var(--line2)') + txt(214, 43, 'external monitor', 'text-anchor="middle" class="t2"');
    s += box(130, 66, 'Primary', 'var(--accl)', 'var(--acc)') + box(62, 120, 'Replica') + box(198, 120, 'Replica');
    s += txt(8, 50, 'write', 'class="t2"') + dot([8, 62], [96, 62], .04, .18, 'var(--blue)') + dot([96, 72], [8, 72], .22, .34, 'var(--ok)');
    s += during(.22, .46, txt(40, 90, 'OK now', 'text-anchor="middle" font-weight="800" style="fill:var(--ok)"'));
    /* replication happens afterwards, and not at the same moment on each replica */
    s += dot([130, 80], [62, 106], .40, .58) + dot([130, 80], [198, 106], .54, .76);
    s += during(.40, .80, txt(130, 108, 'async', 'text-anchor="middle" font-weight="800" style="fill:var(--acc)"'));
    [[130, 40, .19], [62, 147, .58], [198, 147, .76]].forEach(([x, y, at]) => {
      s += `<g>${show(T, 0, at)}${txt(x, y, 'x=4', 'text-anchor="middle" class="t2"')}</g><g opacity="0">${show(T, at)}${txt(x, y, 'x=5', 'text-anchor="middle" font-weight="800"')}</g>`;
    });
    return topo('Redis animation: the primary receives the write, replies OK and copies it to the replicas afterwards; Sentinel monitors', s);
  }

  /* replica set: writes go to the primary; if it dies the members elect a new one */
  function mongoTopo() {
    let s = `<rect x="20" y="22" width="220" height="124" rx="16" fill="none" stroke="var(--acc)" stroke-width="1.5" stroke-dasharray="3 4"/>` + txt(236, 15, 'Replica Set', 'text-anchor="end" font-weight="700" style="fill:var(--acc)"');
    s += link(130, 50, 68, 116) + link(130, 50, 192, 116) + link(68, 116, 192, 116);
    s += box(130, 50, 'Primary', 'var(--accl)', 'var(--acc)', 76) + box(68, 116, 'Replica') + box(192, 116, 'Replica');
    s += dot([4, 50], [88, 50], .04, .16, 'var(--blue)') + dot([130, 64], [68, 102], .18, .34) + dot([130, 64], [192, 102], .18, .34);
    /* the primary dies */
    s += during(.42, .96, link(130, 50, 68, 116, 'var(--bad)', 4, 'none') + link(130, 50, 192, 116, 'var(--bad)', 4, 'none') + box(130, 50, '💀 Primary', 'var(--badl)', 'var(--bad)', 76));
    s += dot([104, 116], [156, 116], .50, .62, 'var(--warn)') + dot([156, 116], [104, 116], .54, .66, 'var(--warn)');
    s += during(.50, .68, txt(130, 138, 'internal election', 'text-anchor="middle" font-weight="800" style="fill:var(--warn)"'));
    /* promotion */
    s += during(.68, .96, `<line x1="112" y1="66" x2="84" y2="96" stroke="var(--ok)" stroke-width="4"/><path d="M78,103 L82,90 L91,99z" fill="var(--ok)"/>` +
      box(68, 116, '👑 Primary', 'var(--okl)', 'var(--ok)', 80) + txt(130, 138, 'new leader', 'text-anchor="middle" font-weight="800" style="fill:var(--ok)"'));
    s += dot([2, 116], [28, 116], .78, .90, 'var(--blue)');
    return topo('MongoDB animation: a replica set with one primary; when it goes down, the replicas elect and promote a new primary', s);
  }

  /* peer-to-peer: no primary, any node can take the request and coordinate it */
  function cassandraTopo() {
    const P = [[130, 24], [181, 61], [162, 118], [98, 118], [79, 61]];
    const node = (i, fill, col, w) => `<circle cx="${P[i][0]}" cy="${P[i][1]}" r="15" fill="${fill}" stroke="${col}" stroke-width="${w}"/>` + txt(P[i][0], P[i][1] + 4, `N${i + 1}`, 'text-anchor="middle" font-weight="700"');
    let s = '';
    P.forEach((p, i) => P.forEach((q, j) => { if (j > i) s += link(...p, ...q, 'var(--line2)', 1.2, 'none'); }));
    P.forEach((_, i) => s += node(i, 'var(--panel)', 'var(--acc)', 2));
    /* three requests in turn, each landing on a different node */
    [[0, [40, 14], .02], [2, [236, 132], .35], [4, [14, 82], .68]].forEach(([c, from, a]) => {
      const edge = [P[c][0] + (from[0] - P[c][0]) * .2, P[c][1] + (from[1] - P[c][1]) * .2];
      s += dot(from, edge, a, a + .09, 'var(--blue)') + during(a + .09, a + .30, node(c, 'var(--accl)', 'var(--acc)', 4));
      [1, 2].forEach(k => s += dot(P[c], P[(c + k) % 5], a + .12, a + .26));
    });
    return topo('Cassandra animation: five equal nodes; each request enters through a different node, which coordinates and replicates it', s) ;
  }

  /* respect the OS "reduce motion" setting: freeze each drawing on a representative frame */
  function mount(root) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('svg.anim', root).forEach(v => { v.pauseAnimations(); v.setCurrentTime(+v.dataset.still || 11.7); });
  }

  return { scaleUp, scaleOut, sharedNothing, redisTopo, mongoTopo, cassandraTopo, mount, h: { tl, show, fade, txt, wrap } };
})();
