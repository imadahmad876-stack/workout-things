/* The gym wall: the athlete, their marks and the thing they want to reach, all drawn to one true scale. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState, useEffect, useRef } = root.htmPreact, E = J.engine, F = J.figure;
  const FLOOR = 34; // cm of floor drawn below the feet

  // Fingertip height of a pose, in drawing units.
  const tip = (pose, arm) => F.solve({ ...pose, arm }).wn[1] + 3.2;
  const STANDING = { t: 0, n: [0, 0, 0], a: [178, 180], b: [6, 16] };
  const AT_TOP = { t: -2, n: [2, -14, 50], f: [14, -30, 46], a: [177, 180], b: [-24, 6] };
  const armFor = (height, reach) => { const need = reach / (height / 100), base = tip(STANDING, 1); return E.clamp(1 + (need - base) / (F.L.up + F.L.fore), 0.7, 1.5); };

  // One real-speed jump: dip, leave, float for as long as the height takes, land.
  const HOP = [[0, STANDING], [260, { t: 40, n: [64, -30, 0], a: [-58, -36], b: [-50, -30] }], [120, { t: 4, n: [-2, -3, 44], a: [150, 168], b: [20, 40] }]];

  function Target({ t, xr, top, vw }) {
    if (!t) return null; const y = -t.cm;
    if (t.name === 'Rim') return html`<g class="hoop"><path class="arm" d=${`M${vw} ${y - 40}H${xr - 4}`} /><rect class="board" x=${xr - 9} y=${y - 91} width="6" height="106" /><path class="net" d=${[0, 1, 2, 3, 4].map(i => `M${xr - 69 + i * 11.4} ${y}L${xr - 62 + i * 8} ${y + 20}L${xr - 60 + i * 7} ${y + 42}`).join('') + `M${xr - 64} ${y + 12}H${xr - 28}M${xr - 62} ${y + 26}H${xr - 30}`} /><path class="ring" d=${`M${xr - 70} ${y}H${xr - 9}`} /></g>`;
    if (t.cm > 260) return html`<g class="posts"><path d=${`M${xr - 66} ${-top - 40}V${y}H${vw}`} /></g>`;
    return html`<g class="posts"><path class="mesh" d=${[1, 2, 3, 4, 5, 6].map(i => `M${xr - 66 + i * 22} ${y}V0`).join('') + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `M${xr - 66} ${y + i * 22}H${vw}`).join('')} /><path d=${`M${xr - 66} 0V${y}H${vw}`} /></g>`;
  }

  /* height, reach: cm. jump, goal, first: jump heights in cm, or null. target: { name, cm } or null for a flying disc. */
  function Wall({ height = 175, reach = 229, jump, goal, first, target, units = 'in', children, tall, label, still, bare }) {
    const ref = useRef(null), [W, H] = J.ui.useSize(ref), [t, setT] = useState(null), raf = useRef(0);
    const s = height / 100, arm = armFor(height, reach), touch = jump != null ? reach + jump : null, goalAt = goal != null && jump != null ? reach + goal : null;
    const top = Math.max(338, (goalAt || 0) + 34, (touch || reach) + 34, tall || 0), k = H ? H / (top + FLOOR) : 1, vw = H ? W / k : 400, wide = W > 620;
    const xr = wide ? Math.min(vw - 62, vw * 0.5 + 190) : vw - 14, ax = target ? xr - (target.name === 'Rim' ? 82 : 102) : wide ? vw * 0.5 + 90 : vw * 0.74, left = 16 / k;
    useEffect(() => () => cancelAnimationFrame(raf.current), []);

    let pose = touch != null ? { ...AT_TOP, arm } : { ...STANDING, arm }, lift = touch != null ? touch - tip(AT_TOP, arm) * s : 0;
    if (t != null) { // playing: work out where the body is right now
      const flight = E.cmToFlight(Math.max(jump || 12, 8)) * 1000, rise = touch - tip(AT_TOP, arm) * s;
      let r = t, done = false; lift = 0;
      for (let i = 1; i < HOP.length && !done; i++) { const [d, p] = HOP[i]; if (r < d) { const a = F.full(HOP[i - 1][1]), b = F.full(p), m = r / d; pose = { arm }; for (const key of ['t', 'n', 'f', 'a', 'b', 'hd']) pose[key] = Array.isArray(a[key]) ? a[key].map((v, j) => v + (b[key][j] - v) * m) : a[key] + (b[key] - a[key]) * m; done = true; } else r -= d; }
      if (!done) { const m = Math.min(1, r / (flight / 2)), a = F.full(HOP[2][1]), b = F.full(AT_TOP), e = 1 - (1 - m) ** 2; pose = { arm }; for (const key of ['t', 'n', 'f', 'a', 'b', 'hd']) pose[key] = Array.isArray(a[key]) ? a[key].map((v, j) => v + (b[key][j] - v) * m) : a[key] + (b[key] - a[key]) * m; lift = rise * e; }
    }
    const hop = () => { if (jump == null || F.still()) return; cancelAnimationFrame(raf.current); const t0 = performance.now(), end = 380 + E.cmToFlight(Math.max(jump, 8)) * 500; const go = now => { const d = now - t0; if (d < end) { setT(d); raf.current = requestAnimationFrame(go); } else setT(null); }; raf.current = requestAnimationFrame(go); };
    const marks = []; const inch = units === 'in', step = inch ? 30.48 : 50;
    for (let y = step; y < top - 4; y += step) if (y > 60) marks.push([y, inch ? `${Math.round(y / 30.48)} ft` : `${(y / 100).toFixed(1)} m`]);
    const px = v => v / k, show = cm => inch ? E.len(cm, 'in', 'reach') : `${(cm / 100).toFixed(2)} m`;
    // Two marks this close together would print on top of each other, so their labels sit on opposite sides.
    const under = touch != null ? (top - Math.min(touch, goalAt || touch)) * k + 36 : (top - reach) * k + 18, need = touch != null ? (top + FLOOR) * 322 / touch : (top + FLOOR) * 248 / reach; // short screens keep the words above the floor
    const room = Math.round((ax - 14 * s) * k - 20); // how wide the words can be before they reach the athlete
    const lineL = wide ? Math.max(vw * 0.36, ax - 230) : left, lineR = ax + 26;
    return html`<div class="wall" ref=${ref} style=${W && !wide && !bare ? `min-height:${Math.round(need)}px` : ''}>
      ${H > 0 && html`<svg viewBox=${`0 ${-top} ${vw} ${top + FLOOR}`} width=${W} height=${H} role="img" aria-label=${label || ''}>
        <g class="rule">${marks.map(([y]) => html`<path d=${`M0 ${-y}H${vw}`} />`)}</g>
        ${wide && marks.filter(([y]) => y + px(24) < top).map(([y, m]) => html`<text class="rule-t" x=${vw - px(12)} y=${-y - px(5)} text-anchor="end" style=${`font-size:${px(13)}px`}>${m}</text>`)}
        <rect class="floor" x="0" y="0" width=${vw} height=${FLOOR + 2} /><g class="plank"><path d=${`M0 ${FLOOR * 0.36}H${vw}M0 ${FLOOR * 0.72}H${vw}`} /></g><path class="court" d=${`M0 0H${vw}`} />
        <${Target} t=${target} xr=${xr} top=${top} vw=${vw} />
        ${!target && html`<g class="disc" transform=${`translate(${ax + 12} ${-((goalAt || touch || reach + 40) + 5)}) rotate(-9)`}><ellipse rx="15" ry="4.4" /><path d="M-15 0A15 4.400 0 0 0 15 0" /></g>`}
        <ellipse class="shade" cx=${ax} cy=${FLOOR * 0.2} rx=${30 - Math.min(14, lift / 6)} ry="4.500" />
        ${goalAt != null && !bare && html`<g class="goal-line"><path d=${`M${lineL} ${-goalAt}H${lineR}`} stroke-dasharray=${`${px(9)} ${px(6)}`} stroke-width=${px(3)} /><text x=${lineL} y=${-goalAt - px(8)} style=${`font-size:${px(15)}px`}>Goal ${show(goalAt)}</text></g>`}
        ${touch != null && !bare && html`<g class="now-line"><path d=${`M${lineL} ${-touch}H${lineR}`} stroke-width=${px(2.5)} /><text x=${lineL} y=${-touch + px(18)} style=${`font-size:${px(15)}px`}>Now ${show(touch)}</text></g>`}
        ${touch == null && html`<g class="now-line"><path d=${`M${lineL} ${-reach}H${ax + 24}`} stroke-width=${px(2.5)} /><text x=${lineL} y=${-reach - px(8)} style=${`font-size:${px(15)}px`}>Standing reach ${show(reach)}</text></g>`}
        <g class="hopper" transform=${`translate(${ax - F.solve(pose).wn[0] * s} ${-lift}) scale(${s})`} onClick=${hop}><rect x="-26" y="-140" width="60" height="142" fill="transparent" /><${F.Athlete} pose=${{ o: 1, ...pose }} /></g>
      </svg>`}
      <div class="wall-in" style=${wide || bare || !H ? '' : `top:${Math.round(under)}px;width:auto;max-width:${room}px`}>${children}</div>
      ${jump != null && !still && html`<button class="replay" onClick=${hop} aria-label="Play this jump at real speed"><${J.ui.Icon} n="play" size=${18} fill=${true} /></button>`}
    </div>`;
  }
  J.wall = { Wall };
})(window);
