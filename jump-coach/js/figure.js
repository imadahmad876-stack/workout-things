/* Pictures: a jointed pictogram athlete, top-down field diagrams and footprint patterns.
   Everything is drawn from the data in library.js, so a drill and its picture cannot drift apart. */
(function (root) {
  'use strict';
  const J = root.JFC = root.JFC || {};
  const { html, useState, useEffect, useRef, useMemo } = root.htmPreact;
  const RAD = Math.PI / 180;

  /* ---------- playing animations only when they can be seen ---------- */
  const still = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function useClock(play, ref) {
    const [t, set] = useState(0);
    useEffect(() => {
      if (!play || still()) { set(0); return; }
      let raf = 0, t0 = null, seen = true, acc = 0;
      const io = root.IntersectionObserver ? new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }) : null;
      if (io && ref.current) io.observe(ref.current);
      const tick = now => { if (t0 != null && seen) { acc += Math.min(64, now - t0); set(acc); } t0 = now; raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      return () => { cancelAnimationFrame(raf); io && io.disconnect(); };
    }, [play]);
    return t;
  }

  /* ---------- the athlete ----------
     Side view, facing right. Limb angles run from straight down, positive forward. The torso runs from straight up.
     The lowest part of the body always rests on the ground, plus `air` when jumping. */
  const L = { torso: 29, thigh: 24, shank: 23.5, foot: 8.5, up: 19, fore: 22, neck: 14, head: 6.8 };
  const STAND = 100; // drawn height of a standing athlete
  const down = (o, a, l) => [o[0] + Math.sin(a * RAD) * l, o[1] - Math.cos(a * RAD) * l];
  const upw = (o, a, l) => [o[0] + Math.sin(a * RAD) * l, o[1] + Math.cos(a * RAD) * l];

  // Two-bone reach: puts the ankle on a fixed spot and finds the knee, so planted feet never slide.
  function legTo(hip, ankle) {
    const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.min(Math.hypot(dx, dy), L.thigh + L.shank - 0.01);
    const base = Math.atan2(dx, -dy), k = Math.acos((L.thigh ** 2 + d ** 2 - L.shank ** 2) / (2 * L.thigh * d));
    const th = base + k, knee = [hip[0] + Math.sin(th) * L.thigh, hip[1] - Math.cos(th) * L.thigh];
    return [th / RAD, Math.atan2(ankle[0] - knee[0], knee[1] - ankle[1]) / RAD];
  }

  function solve(p, front) {
    const n = p.n || [0, 0, 0], a = p.a || [6, 16], b = p.b || a, hip = [0, 0], q = {};
    let f = p.f || n;
    const sh = upw(hip, p.t || 0, L.torso), side = front ? 1 : 0;
    const hipN = [4.6 * side, 0], hipF = [-4.6 * side, 0];
    const shN = [sh[0] + 8.5 * side, sh[1] - side], shF = [sh[0] - 8.5 * side, sh[1] - side];
    q.hip = hip; q.sh = sh; q.hipN = hipN; q.hipF = hipF; q.shN = shN; q.shF = shF;
    const hd = p.hd != null ? p.hd : (p.t || 0) * 0.5;
    q.head = upw(sh, hd, L.neck);
    q.kn = down(hipN, n[0], L.thigh); q.an = down(q.kn, n[1], L.shank);
    if (p.lock) { // far foot planted at a fixed offset from the near foot
      const [th, sk] = legTo(hipF, [q.an[0] + p.lock[0], q.an[1] + p.lock[1]]); f = [th, sk, f[2] || 0];
    }
    q.kf = down(hipF, f[0], L.thigh); q.af = down(q.kf, f[1], L.shank);
    const toe = (o, ang, s) => [o[0] + Math.cos((ang || 0) * RAD) * L.foot * s, o[1] - Math.sin((ang || 0) * RAD) * L.foot * s];
    q.tn = front ? [q.an[0] + 2.6, q.an[1] - 1.6 - (n[2] || 0) / 18] : toe(q.an, n[2], 1);
    q.tf = front ? [q.af[0] - 2.6, q.af[1] - 1.6 - (f[2] || 0) / 18] : toe(q.af, f[2], 1);
    const arm = p.arm || 1; q.en = down(shN, a[0], L.up * arm); q.wn = down(q.en, a[1], L.fore * arm);
    q.ef = down(shF, b[0], L.up); q.wf = down(q.ef, b[1], L.fore);
    const low = Math.min(...[[q.an, 3.4], [q.af, 3.4], [q.tn, 2.6], [q.tf, 2.6], [q.kn, 4.3], [q.kf, 4.3], [q.hip, 5.6], [q.sh, 5.6], [q.en, 3], [q.ef, 3], [q.wn, 3], [q.wf, 3], [q.head, 6.7]].map(([j, r]) => j[1] - r));
    const pin = { n: q.an, f: q.af, k: q.kn, h: q.hip, s: q.sh, t: q.tn, w: q.wn }[p.pin || 'n'];
    const dx = (p.x || 0) - pin[0], dy = p.py != null ? p.py - pin[1] : (p.air || 0) - low;
    for (const k in q) q[k] = [q[k][0] + dx, q[k][1] + dy];
    return q;
  }

  const EASE = { io: t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, up: t => 1 - (1 - t) ** 2, dn: t => t * t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, lin: t => t };
  const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + ((b[i] ?? v) - v) * k) : a + (b - a) * k;
  const full = p => ({ t: 0, n: [0, 0, 0], f: p.n || [0, 0, 0], a: [6, 16], b: p.a || [6, 16], air: 0, x: 0, o: 1, load: 0, ...p, hd: p.hd != null ? p.hd : (p.t || 0) * 0.5 });
  /* Frames: { d: ms to get here, e: easing, w: ms to wait here, p: pose }. d: 0 on the first frame means "start again". */
  function poseAt(frames, ms) {
    const total = frames.reduce((s, f) => s + (f.d || 0) + (f.w || 0), 0) || 1;
    let t = ms % total, prev = frames[frames.length - 1];
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (i > 0 || f.d) {
        if (t < f.d) {
          const A = full(prev.p), B = full(f.p), k = EASE[f.e || 'io'](t / f.d), out = { pin: B.pin, lock: A.lock && B.lock ? mix(A.lock, B.lock, k) : B.lock, py: A.py != null && B.py != null ? mix(A.py, B.py, k) : undefined };
          for (const key of ['t', 'n', 'f', 'a', 'b', 'air', 'hd', 'o', 'load']) out[key] = mix(A[key], B[key], k);
          out.x = mix(A.x, B.x, f.e === 'up' || f.e === 'dn' ? t / f.d : k);
          return out;
        }
        t -= f.d;
      }
      if (t < (f.w || 0)) return full(f.p);
      t -= f.w || 0; prev = f;
    }
    return full(frames[frames.length - 1].p);
  }

  const seg = (a, b) => `M${a[0].toFixed(2)} ${(-a[1]).toFixed(2)}L${b[0].toFixed(2)} ${(-b[1]).toFixed(2)}`;
  const chain = (...p) => 'M' + p.map(q => `${q[0].toFixed(2)} ${(-q[1]).toFixed(2)}`).join('L');
  function Athlete({ pose, front, kit, opacity }) {
    const q = solve(pose, front), far = front ? 'fig' : 'fig far';
    const torso = front
      ? html`<path class="fig fill" d=${`M${q.shF[0]} ${-q.shF[1]}L${q.shN[0]} ${-q.shN[1]}L${q.hipN[0] + .6} ${-q.hipN[1]}L${q.hipF[0] - .6} ${-q.hipF[1]}Z`} stroke-width="7" />`
      : html`<path class="fig" d=${seg(q.hip, q.sh)} stroke-width="12" />`;
    return html`<g opacity=${opacity ?? pose.o ?? 1} fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path class=${far} d=${chain(q.shF, q.ef, q.wf)} stroke-width="6.4" />
      <path class=${far} d=${chain(q.kf, q.af, q.tf)} stroke-width="6.6" /><path class=${far} d=${seg(q.hipF, q.kf)} stroke-width="8.8" />
      ${torso}
      <circle class="fig fill" cx=${q.head[0]} cy=${-q.head[1]} r=${L.head} stroke="none" />
      <path class="fig" d=${chain(q.kn, q.an, q.tn)} stroke-width="6.8" /><path class="fig" d=${seg(q.hipN, q.kn)} stroke-width="9.2" />
      ${kit === 'bar' && html`<circle class="kit" cx=${q.sh[0] - 3} cy=${-q.sh[1] - 1} r="10.5" />`}
      ${!front && html`<path class="fig-gap" d=${chain(q.shN, q.en, q.wn)} stroke-width="9.6" />`}
      <path class="fig" d=${chain(q.shN, q.en, q.wn)} stroke-width="6.6" />
      ${kit === 'bell' && html`<rect class="kit" x=${q.wn[0] - 7.5} y=${-q.wn[1] - 4} width="15" height="8" rx="3" />`}
      ${kit === 'bag' && html`<rect class="kit" x=${q.wn[0] - 8} y=${-q.wn[1]} width="16" height="19" rx="5" />`}
      ${kit === 'plate' && html`<circle class="kit" cx=${q.wn[0]} cy=${-q.wn[1]} r="10.5" />`}
    </g>`;
  }

  function Prop({ p }) {
    const [k, x, y, w, h] = p;
    if (k === 'box' || k === 'bench') return html`<rect class="prop" x=${x} y=${-(y + h)} width=${w} height=${h} rx="2" />`;
    if (k === 'wall') return html`<rect class="prop" x=${x} y=${-y - (h || 130)} width=${w || 5} height=${h || 130} />`;
    if (k === 'cone') return html`<path class="prop hot" d=${`M${x - 5} 0L${x} ${-y}L${x + 5} 0Z`} />`;
    if (k === 'line') return html`<path class="prop-line" d=${`M${x} 0V14`} />`;
    if (k === 'vanes') { const v = []; for (let i = y; i <= w; i += 7) v.push(`M${x} ${-i}h-17`); return html`<path class="vane-pole" d=${`M${x} 0V${-w - 4}`} /><path class="vane" d=${v.join('')} />`; }
    if (k === 'pad') return html`<rect class="prop" x=${x} y=${-2.4} width=${w} height="2.4" rx="1.2" />`;
    if (k === 'goal') return html`<path class="prop-dash" d=${`M${x} ${-y}H${w}`} />`;
    return null;
  }
  // A square around the still pose, standing on the ground, for small tiles.
  const tilePose = fig => { const p = full(fig.frames[fig.key ?? 0].p); return (fig.props || []).some(k => k[0] === 'box' || k[0] === 'cone') ? p : { ...p, air: Math.min(p.air, 13) }; };
  function tileBox(fig) {
    const q = solve(tilePose(fig), fig.front), xs = Object.values(q).map(j => j[0]), top = Math.max(q.head[1] + 7, ...Object.values(q).map(j => j[1])) + 8;
    const a = Math.min(...xs) - 9, b = Math.max(...xs) + 9, side = Math.max(b - a, top + 9);
    return [(a + b) / 2 - side / 2, side - 9, side, side];
  }
  // The picture's edges, pushed out where a raised hand or a long step would leave a 4:3 frame. Worked out once per figure.
  const REACH = { head: 6.7, wn: 3.3, wf: 3.3, en: 3.3, ef: 3.3, an: 3.4, af: 3.4, tn: 3.4, tf: 3.4, kn: 4.6, kf: 4.6 }, edges = new WeakMap();
  function frameBox(fig) {
    if (edges.has(fig)) return edges.get(fig);
    const v = fig.v || [-45, 128, 90, 138], total = fig.frames.reduce((s, f) => s + (f.d || 0) + (f.w || 0), 0), poses = [full(fig.frames[fig.key ?? 0].p)]; let top = v[1], a = 1e9, b = -1e9;
    for (let t = 0; t < total; t += 30) poses.push(poseAt(fig.frames, t));
    for (const p of poses) if (p.o > 0.3) { const q = solve(p, fig.front); for (const k in REACH) if (q[k]) { top = Math.max(top, q[k][1] + REACH[k] + 3); a = Math.min(a, q[k][0] - REACH[k] - 2); b = Math.max(b, q[k][0] + REACH[k] + 2); } }
    const h = v[3] + top - v[1], mid = v[0] + v[2] / 2, half = Math.max(v[2], h * 4 / 3) / 2, x0 = a < mid - half ? a : v[0], x1 = b > mid + half ? b : v[0] + v[2], box = [x0, top, x1 - x0, h];
    edges.set(fig, box); return box;
  }
  // Moving figure. `fig` = { v: [x, y, w, h] view box with y up from the ground, front, kit, props, frames, key }
  function Move({ fig, play, label, tile }) {
    const ref = useRef(null), t = useClock(play, ref), v = tile ? tileBox(fig) : frameBox(fig);
    const pose = play && t ? poseAt(fig.frames, t) : tile ? tilePose(fig) : full(fig.frames[fig.key ?? 0].p);
    return html`<svg ref=${ref} class="move" viewBox=${`${v[0]} ${-v[1]} ${v[2]} ${v[3]}`} role="img" aria-label=${label || ''} preserveAspectRatio="xMidYMax meet">
      <rect class="ground" x="-400" y="0" width="800" height="60" />
      ${(fig.props || []).filter(p => !tile || p[0] !== 'vanes').map((p, i) => html`<${Prop} key=${i} p=${p} />`)}
      <${Athlete} pose=${pose} front=${fig.front} kit=${fig.kit} />
    </svg>`;
  }

  /* ---------- top-down field diagrams, drawn in yards ---------- */
  const SPEED = { run: 6.2, jog: 3.6, shuffle: 3.6, back: 3.8, curve: 5.4 };
  function compile(d) {
    let [x, y, face] = d.start, t = 0; const segs = [];
    for (const s of d.path) {
      if (s.m === 'wait') { segs.push({ ...s, t0: t, t1: t += s.ms || 300, x, y, face }); continue; }
      const [tx, ty] = s.to, c = s.c || [(x + tx) / 2, (y + ty) / 2], pts = [];
      for (let i = 0; i <= 24; i++) { const k = i / 24, u = 1 - k; pts.push([u * u * x + 2 * u * k * c[0] + k * k * tx, u * u * y + 2 * u * k * c[1] + k * k * ty]); }
      let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const ms = len / (s.v || SPEED[s.m] || 5) * 1000 * 1.15; // slightly under game speed, so it can be followed
      segs.push({ ...s, from: [x, y], c, pts, cum, len, t0: t, t1: t += ms, curved: !!s.c });
      if (s.plant) { segs.push({ m: 'wait', plantAt: 1, x: tx, y: ty, t0: t, t1: t += 200 }); }
      [x, y] = [tx, ty];
    }
    return { segs, total: t + 900, end: [x, y] };
  }
  const heading = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]) / RAD; // 0 = up the page
  function runnerAt(d, c, ms) {
    const t = Math.min(ms % c.total, c.total - 901); let face = d.start[2] || 0, at = [d.start[0], d.start[1]], jump = 0;
    for (const s of c.segs) {
      if (s.m === 'wait') { if (t >= s.t0) { at = [s.x, s.y]; if (s.jump && t < s.t1) jump = Math.sin(Math.PI * (t - s.t0) / (s.t1 - s.t0)); if (s.face != null) face = s.face; } continue; }
      if (t < s.t0) break;
      const L0 = Math.min(1, (t - s.t0) / (s.t1 - s.t0)) * s.len; let i = 1; while (i < s.cum.length - 1 && s.cum[i] < L0) i++;
      const k = (L0 - s.cum[i - 1]) / ((s.cum[i] - s.cum[i - 1]) || 1), A = s.pts[i - 1], B = s.pts[i];
      at = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
      face = s.face != null ? s.face : s.m === 'back' ? heading(B, A) : heading(A, B);
      if (t < s.t1) break;
    }
    return { at, face, jump };
  }
  const Runner = ({ at, face, jump = 0, size = 1 }) => html`<g transform=${`translate(${at[0]} ${at[1]}) rotate(${face}) scale(${size * (1 + jump * 0.45)})`}>
    <path class="runner-nose" d="M-.42 -.62L0 -1.18L.42 -.62Z" /><rect class="runner" x="-.86" y="-.36" width="1.72" height=".78" rx=".39" /><circle class="runner-head" cx="0" cy="-.02" r=".36" /></g>`;

  const arrow = (a, b, s = 0.62) => { const h = Math.atan2(b[1] - a[1], b[0] - a[0]), p = (r, o) => `${b[0] + Math.cos(h + o) * r} ${b[1] + Math.sin(h + o) * r}`; return `M${p(s * .55, 0)}L${p(s, 2.5)}L${p(s, -2.5)}Z`; };
  function Route({ s, last }) {
    const cut = s.pts, n = cut.length, d = s.curved ? `M${s.from}Q${s.c} ${s.to}` : `M${s.from}L${s.to}`;
    const ticks = []; if (s.m === 'shuffle') for (let l = 0.45; l < s.len - 0.3; l += 0.62) { let i = 1; while (s.cum[i] < l) i++; const A = cut[i - 1], B = cut[i], k = (l - s.cum[i - 1]) / (s.cum[i] - s.cum[i - 1]), x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k, h = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.PI / 2; ticks.push(`M${x + Math.cos(h) * .3} ${y + Math.sin(h) * .3}L${x - Math.cos(h) * .3} ${y - Math.sin(h) * .3}`); }
    return html`<g><path class="route-case" d=${d} /><path class=${'route ' + s.m} d=${d} />${ticks.length > 0 && html`<path class="route tick" d=${ticks.join('')} />`}<path class="route-tip" d=${arrow(cut[n - 3], cut[n - 1])} /></g>`;
  }

  /* Half court at true size: 50 ft wide, 47 ft deep, hoop 5.25 ft off the baseline, arc 23.75 ft. The hoop is at the top. */
  const Court = () => html`<g class="lines"><rect class="paint" x="5.67" y="0" width="5.33" height="6.33" />
    <rect x="0" y="0" width="16.67" height="15.67" /><rect x="5.67" y="0" width="5.33" height="6.33" /><path d="M6.33 6.33A2 2 0 0 0 10.33 6.33" /><path class="dash" d="M6.33 6.33A2 2 0 0 1 10.33 6.33" />
    <path d="M1 0V4.72A7.92 7.92 0 0 0 15.67 4.72V0" /><path d="M7 1.75A1.33 1.33 0 0 0 9.66 1.75" /><path d="M7.33 1.33H9.33" /><circle class="rim" cx="8.33" cy="1.75" r=".26" />
    <path d="M6.33 15.67A2 2 0 0 1 10.33 15.67" /></g>`;
  function Ground({ d }) {
    const [x, y, w, h] = d.view, g = [];
    if (d.s === 'court') return html`<rect class="wood" x=${x} y=${y} width=${w} height=${h} /><${Court} />`;
    if (d.s === 'turf') { // American football: a line every 5 yards, hash marks every yard
      for (let i = Math.ceil(y); i <= y + h; i++) g.push(i % 5 === 0 ? `M${x} ${i}H${x + w}` : `M${x + w * .3} ${i}h.6M${x + w * .7} ${i}h-.6`);
      return html`<rect class="turf" x=${x} y=${y} width=${w} height=${h} /><path class="lines faint" d=${g.join('')} />`;
    }
    if (d.s === 'pitch') { // soccer: mown stripes
      for (let i = Math.floor(y / 3) * 3; i < y + h; i += 6) g.push(html`<rect class="mown" x=${x} y=${i} width=${w} height="3" />`);
      return html`<rect class="turf" x=${x} y=${y} width=${w} height=${h} />${g}${d.goal && html`<g class="lines"><path d="M3.5 0V5.5H16.5V0M-9 0H30" /><path class="net" d="M6 0V-1H14V0" /></g>`}`;
    }
    if (d.s === 'field') return html`<rect class="turf" x=${x} y=${y} width=${w} height=${h} />${d.side && html`<path class="lines" d=${d.side} />`}`;
    for (let i = Math.ceil(y); i <= y + h; i++) g.push(`M${x} ${i}H${x + w}`);
    for (let i = Math.ceil(x); i <= x + w; i++) g.push(`M${i} ${y}V${y + h}`);
    return html`<rect class="mat" x=${x} y=${y} width=${w} height=${h} /><path class="mat-grid" d=${g.join('')} />`;
  }
  // Shows more floor around a drill instead of cropping it, when the picture has to fit a fixed shape.
  const roomy = ([x, y, w, h], ratio) => w / h > ratio ? [x, y - (w / ratio - h) / 2, w, w / ratio] : [x - (h * ratio - w) / 2, y, h * ratio, h];
  function Field({ d: d0, play, label, ratio }) {
    const d = useMemo(() => ratio ? { ...d0, view: roomy(d0.view, ratio) } : d0, [d0, ratio]), ref = useRef(null), t = useClock(play, ref), c = useMemo(() => compile(d), [d]), v = d.view;
    const r = runnerAt(d, c, play && t ? t : d.still ? c.total * d.still : 0), size = Math.max(0.8, v[2] / 15);
    return html`<svg ref=${ref} class="field" viewBox=${v.join(' ')} role="img" aria-label=${label || ''} preserveAspectRatio="xMidYMid slice">
      <${Ground} d=${d} />
      ${(d.marks || []).map(m => m[0] === 'box' ? html`<rect class="mark" x=${m[1]} y=${m[2]} width=${m[3]} height=${m[4]} />` : m[0] === 'ball' ? html`<circle class="ball" cx=${m[1]} cy=${m[2]} r=".34" />` : m[0] === 'foe' ? html`<g class="foe" transform=${`translate(${m[1]} ${m[2]}) rotate(${m[3] || 0})`}><rect x="-.86" y="-.36" width="1.72" height=".78" rx=".39" /><circle cx="0" cy="-.02" r=".36" /></g>` : m[0] === 'mate' ? html`<g class="mate" transform=${`translate(${m[1]} ${m[2]}) rotate(${m[3] || 0})`}><rect x="-.86" y="-.36" width="1.72" height=".78" rx=".39" /><circle cx="0" cy="-.02" r=".36" /></g>` : null)}
      ${c.segs.filter(s => s.pts).map((s, i) => html`<${Route} key=${i} s=${s} />`)}
      ${(d.cones || []).map(([x, y]) => html`<g transform=${`translate(${x} ${y})`}><circle class="cone" r=".36" /><circle class="cone-top" r=".13" /></g>`)}
      ${c.segs.filter(s => s.jump).map(s => html`<circle class="jump-ring" cx=${s.x} cy=${s.y} r=${1.1 * size} />`)}
      <circle class="start-ring" cx=${d.start[0]} cy=${d.start[1]} r=${size} />
      <${Runner} ...${r} size=${size} />
      ${(d.labels || []).map(([x, y, text, anchor]) => html`<text class="field-label" x=${x} y=${y} text-anchor=${anchor || 'middle'} style=${`font-size:${v[2] / 21}px`}>${text}</text>`)}
    </svg>`;
  }

  /* ---------- footprints ---------- */
  const SHOE = 'M.02 -.5C.17 -.5 .22 -.35 .2 -.19C.18 -.05 .12 .03 .13 .14C.15 .31 .13 .5 .01 .5C-.12 .5 -.14 .32 -.12 .16C-.1 .02 -.19 -.08 -.19 -.25C-.19 -.41 -.12 -.5 .02 -.5Z';
  function Feet({ d, play, beat, bpm = 120, label, tile }) {
    const ref = useRef(null), t = useClock(play && beat == null, ref), n = d.steps.length, beats = Math.max(...d.steps.map((s, i) => s[4] ?? i)) + 1;
    const now = beat != null ? beat % beats : play && t ? Math.floor(t / (60000 / bpm)) % (beats + 1) : beats;
    const v = tile && d.tv || d.view, still0 = now >= beats, trail = 3;
    return html`<svg ref=${ref} class="feet" viewBox=${v.join(' ')} role="img" aria-label=${label || ''} preserveAspectRatio="xMidYMid meet">
      <path class="lane" d=${d.grid} />
      ${d.steps.map(([foot, x, y, rot = 0, b], i) => {
        const k = b ?? i, age = now - k, on = still0 || (age >= 0 && age < trail), hot = !still0 && age === 0;
        return html`<g key=${i} transform=${`translate(${x} ${y}) rotate(${rot}) scale(${foot === 'L' ? -1 : 1} 1)`} class=${`shoe ${foot === 'L' ? 'left' : 'right'}${hot ? ' hot' : ''}`} opacity=${still0 ? 1 : on ? 1 - age * 0.27 : 0.16}>
          <path d=${SHOE} /><text transform=${`scale(${foot === 'L' ? -1 : 1} 1) rotate(${-rot})`} y=".1" style="font-size:.32px" text-anchor="middle">${k + 1}</text></g>`;
      })}
      ${(d.labels || []).map(([x, y, text, anchor]) => html`<text class="feet-label" x=${x} y=${y} text-anchor=${anchor || 'middle'} style="font-size:.36px">${text}</text>`)}
    </svg>`;
  }

  // One component for any library entry: picks the right kind of picture.
  function Pic({ ex, play, beat, bpm, tile, ratio }) {
    const label = `${ex.name}: ${ex.how || ''}`;
    if (ex.fig) return html`<div class=${'pic pic-fig' + (ex.fig.front ? ' front' : '')}><${Move} fig=${ex.fig} play=${play} label=${label} tile=${tile} /></div>`;
    if (ex.field) return html`<div class=${'pic pic-field'} style=${`aspect-ratio:${ratio || (tile ? 1 : `${ex.field.view[2]}/${ex.field.view[3]}`)}`}><${Field} d=${ex.field} play=${play} label=${label} ratio=${ratio || (tile ? 1 : null)} /></div>`;
    if (ex.feet) return html`<div class="pic pic-feet"><${Feet} d=${ex.feet} play=${play} beat=${beat} bpm=${bpm} label=${label} tile=${tile} /></div>`;
    return null;
  }
  const Thumb = ({ ex }) => html`<div class="thumb" aria-hidden="true"><${Pic} ex=${ex} tile=${true} /></div>`;

  J.figure = { frameBox, solve, poseAt, full, Athlete, Move, Field, Feet, Pic, Thumb, STAND, L, still, useClock, compile, Runner, Court };
})(window);
