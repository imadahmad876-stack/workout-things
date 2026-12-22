/* Charts, drawn as plain SVG at their real pixel size. One axis each. Every chart also has a table view. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState, useRef } = root.htmPreact, E = J.engine, U = () => J.ui;
  const LEFT = 46, TOP = 16, BOT = 26;

  function ticks(lo, hi, n = 4) {
    const span = hi - lo || 1, raw = span / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n + 0.5) || mag * 10, out = [];
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(E.round(v, 6)); return out;
  }
  // Feet and inches need their own steps: 3, 6 and 12 inches rather than 5 and 10.
  function footTicks(lo, hi, n = 4) { const step = [1, 2, 3, 6, 12, 24, 48].find(s => (hi - lo) / s <= n + 0.5) || 96, out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-6; v += step) out.push(v); return out; }
  const feetText = v => `${Math.floor(v / 12)}′${E.round(v % 12, 0)}″`;
  function dateTicks(x0, x1, w) {
    const days = E.diffDays(x0, x1) || 1, most = Math.max(2, Math.floor(w / 74)), step = [1, 2, 7, 14, 28, 56, 91, 182].find(s => days / s <= most) || 365, out = [];
    for (let d = days % step; d <= days; d += step) out.push(E.addDays(x0, d)); return out;
  }

  /* series: [{ name, color, pts: [{ d, v }], dots, line, faint }]  band: [{ d, lo, hi }] or { lo, hi, label }  refs: [{ v, label }] */
  function Plot({ series, band, refs = [], x0, x1, fmt = v => v, h = 200, label, axis = v => v, feet }) {
    const box = useRef(null), [W] = U().useSize(box), [at, setAt] = useState(null);
    const all = series.flatMap(s => s.pts), vals = all.map(p => p.v).concat(refs.map(r => r.v), Array.isArray(band) ? band.flatMap(b => [b.lo, b.hi]) : band ? [band.lo, band.hi] : []);
    const dates = [...new Set(series.filter(s => s.pts.length).flatMap(s => s.pts.map(p => p.d)))].sort();
    if (!all.length) return null;
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.12; lo -= pad; hi += pad;
    const R = series.some(s => s.end !== false && s.line !== false) ? 58 : 14, w = Math.max(80, W - LEFT - R), ih = h - TOP - BOT, span = Math.max(1, E.diffDays(x0, x1));
    const X = d => LEFT + E.diffDays(x0, d) / span * w, Y = v => TOP + (hi - v) / (hi - lo) * ih, inside = p => p.d >= x0 && p.d <= x1;
    const near = px => dates.filter(d => d >= x0 && d <= x1).reduce((b, d) => b == null || Math.abs(X(d) - px) < Math.abs(X(b) - px) ? d : b, null);
    const move = e => { const r = box.current.getBoundingClientRect(); setAt(near(e.clientX - r.left)); };
    const keys = e => { const list = dates.filter(d => d >= x0 && d <= x1), i = at ? list.indexOf(at) : list.length; const j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: list.length - 1 }[e.key]; if (j == null) { if (e.key === 'Escape') setAt(null); return; } e.preventDefault(); setAt(list[E.clamp(j, 0, list.length - 1)]); };
    // Labels at the end of each line, nudged apart so they never print on top of each other.
    const ends = series.filter(s => s.end !== false && s.line !== false && s.pts.some(inside)).map(s => { const p = s.pts.filter(inside).pop(); return { s, p, y: Y(p.v) }; }).sort((a, b) => a.y - b.y);
    ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 17) e.y = ends[i - 1].y + 17; });
    const tip = at && series.map(s => ({ s, p: s.pts.find(p => p.d === at) })).filter(x => x.p), tx = at ? X(at) : 0;
    const rows = feet ? footTicks(lo, hi) : ticks(lo, hi, 4), bars = rows.map(Y);
    // Words inside the plot go to the first spot where no line, dot or gridline runs through them.
    const strokes = W > 0 ? series.flatMap(s => { const q = s.pts.filter(inside).map(p => [X(p.d), Y(p.v)]); return q.map((b, i) => [q[Math.max(0, i - 1)], b]); }) : [];
    const cost = (words, right, y) => { const wd = words.length * 7 + 8, x = right ? LEFT + w - 6 - wd : LEFT; let n = bars.some(b => b > y - 13 && b < y + 5) ? 1 : 0; for (const [a, b] of strokes) for (let i = 0; i <= 24; i++) { const px = a[0] + (b[0] - a[0]) * i / 24, py = a[1] + (b[1] - a[1]) * i / 24; if (px > x - 5 && px < x + wd + 5 && py > y - 18 && py < y + 9) return 10 + n; } return n; };
    const place = (words, spots) => spots.reduce((best, sp) => { const c = cost(words, ...sp); return c < best.c ? { c, right: sp[0], y: sp[1] } : best; }, { c: 99 });
    const inBand = () => { const y1 = Y(band.lo), y0 = Y(band.hi), ys = []; for (let y = y1 - 7; y > y0 + 13; y -= 5) ys.push(y); if (!ys.length) ys.push(y1 - 7); return place(band.label, ys.flatMap(y => [[true, y], [false, y]])); };
    const bl = band && !Array.isArray(band) && band.label && inBand();
    return html`<div class="plot" ref=${box} style=${`height:${h}px`} tabindex="0" role="group" aria-label=${`${label}. Use the arrow keys to read each point.`} onKeyDown=${keys} onPointerMove=${move} onPointerDown=${move} onPointerLeave=${() => setAt(null)} onBlur=${() => setAt(null)}>
      ${W > 0 && html`<svg width=${W} height=${h} aria-hidden="true">
        ${band && !Array.isArray(band) && html`<rect class="band" x=${LEFT} width=${w} y=${Y(band.hi)} height=${Math.max(1, Y(band.lo) - Y(band.hi))} />${band.label && html`<text class="tick" x=${bl.right ? LEFT + w - 6 : LEFT + 6} y=${bl.y} text-anchor=${bl.right ? 'end' : 'start'}>${band.label}</text>`}`}
        ${Array.isArray(band) && band.length > 1 && html`<path class="band" d=${'M' + band.filter(inside).map(b => `${X(b.d)} ${Y(b.hi)}`).join('L') + 'L' + band.filter(inside).reverse().map(b => `${X(b.d)} ${Y(b.lo)}`).join('L') + 'Z'} />`}
        ${rows.map(v => html`<g key=${v}><path class="grid" d=${`M${LEFT} ${Math.round(Y(v)) + .5}H${LEFT + w}`} /><text class="tick" x=${LEFT - 8} y=${Y(v) + 4.5} text-anchor="end">${feet ? feetText(v) : axis(v)}</text></g>`)}
        ${dateTicks(x0, x1, w).map((d, i, a) => html`<text key=${d} class="tick" x=${X(d)} y=${h - 6} text-anchor=${i === 0 && X(d) < LEFT + 20 ? 'start' : i === a.length - 1 && X(d) > LEFT + w - 20 ? 'end' : 'middle'}>${U().shortDate(d)}</text>`)}
        ${refs.map(r => { const y = Y(r.v), at = place(r.label, [[false, y - 6], [false, y + 16], [true, y - 6], [true, y + 16]]); return html`<g><path class="ref" d=${`M${LEFT} ${y}H${LEFT + w}`} /><text class="ref-t" x=${at.right ? LEFT + w - 4 : LEFT + 4} y=${at.y} text-anchor=${at.right ? 'end' : 'start'}>${r.label}</text></g>`; })}
        ${tip && html`<path class="cross" d=${`M${tx} ${TOP - 6}V${h - BOT}`} />`}
        ${series.map(s => { const pts = s.pts.filter(inside); return html`<g key=${s.name} style=${`--c:var(${s.color})`}>
          ${s.line !== false && pts.length > 1 && html`<path class=${'line' + (s.dash ? ' dash' : '')} d=${'M' + pts.map(p => `${X(p.d).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('L')} />`}
          ${s.dots && pts.map(p => html`<circle class=${s.faint ? 'dot faint' : 'dot'} cx=${X(p.d)} cy=${Y(p.v)} r=${s.faint ? 2.6 : at === p.d ? 6 : 4.5} />`)}</g>`; })}
        ${ends.map(e => html`<text class="end" x=${LEFT + w + 8} y=${e.y + 4.5}>${fmt(e.p.v)}</text>`)}
      </svg>`}
      ${tip && tip.length > 0 && html`<div class="tip" style=${`left:${E.clamp(tx, 74, W - 74)}px`}><b>${U().shortDate(at)}</b>${tip.map(({ s, p }) => html`<div><i style=${`background:var(${s.color})`}></i>${s.name}<span>${fmt(p.v)}</span></div>`)}</div>`}
    </div>`;
  }

  // Weekly stacked bars. rows: [{ label, parts: [a, b], mark }]
  function Stack({ rows, names, colors, h = 190, fmt = v => v, label }) {
    const box = useRef(null), [W] = U().useSize(box), [at, setAt] = useState(null), hi = Math.max(1, ...rows.map(r => r.parts.reduce((a, b) => a + b, 0))) * 1.08, w = Math.max(60, W - LEFT - 10), ih = h - TOP - BOT, slot = w / rows.length, bw = Math.min(26, slot * 0.66), Y = v => TOP + (1 - v / hi) * ih, every = Math.ceil(46 / slot);
    const pick = e => { const r = box.current.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - LEFT) / slot); setAt(i >= 0 && i < rows.length ? i : null); };
    const keys = e => { const j = { ArrowLeft: (at ?? rows.length) - 1, ArrowRight: (at ?? -1) + 1 }[e.key]; if (j == null) return; e.preventDefault(); setAt(E.clamp(j, 0, rows.length - 1)); };
    return html`<div class="plot" ref=${box} style=${`height:${h}px`} tabindex="0" role="group" aria-label=${`${label}. Use the arrow keys to read each week.`} onKeyDown=${keys} onPointerMove=${pick} onPointerDown=${pick} onPointerLeave=${() => setAt(null)} onBlur=${() => setAt(null)}>
      ${W > 0 && html`<svg width=${W} height=${h} aria-hidden="true">${ticks(0, hi, 3).map(v => html`<g><path class="grid" d=${`M${LEFT} ${Math.round(Y(v)) + .5}H${LEFT + w}`} /><text class="tick" x=${LEFT - 8} y=${Y(v) + 4.5} text-anchor="end">${v >= 1000 ? E.round(v / 1000, 1) + 'k' : v}</text></g>`)}
        ${rows.map((r, i) => { const x = LEFT + slot * i + (slot - bw) / 2; let sum = 0; const live = r.parts.map((v, j) => [v, j]).filter(p => p[0] > 0); return html`<g key=${i} opacity=${at == null || at === i ? 1 : 0.45}>
          ${live.map(([v, j], n) => { const y1 = Y(sum), y0 = Y(sum += v), top = n === live.length - 1, hh = Math.max(1, y1 - y0 - (n ? 2 : 0)), rr = top ? Math.min(4, hh, bw / 2) : 0; return html`<path fill=${`var(${colors[j]})`} d=${`M${x} ${y0 + hh}V${y0 + rr}Q${x} ${y0} ${x + rr} ${y0}H${x + bw - rr}Q${x + bw} ${y0} ${x + bw} ${y0 + rr}V${y0 + hh}Z`} />`; })}
          ${i % every === 0 && html`<text class="tick" x=${x + bw / 2} y=${h - 6} text-anchor="middle">${r.label}</text>`}</g>`; })}</svg>`}
      ${at != null && html`<div class="tip" style=${`left:${E.clamp(LEFT + slot * (at + .5), 80, W - 80)}px`}><b>${rows[at].title || rows[at].label}</b>${names.map((n, j) => html`<div><i style=${`background:var(${colors[j]})`}></i>${n}<span>${fmt(rows[at].parts[j])}</span></div>`)}</div>`}
    </div>`;
  }

  // Left against right, as two bars on one scale.
  function Sides({ L, R, fmt, max }) {
    const hi = max || Math.max(L, R), row = (name, v, c) => html`<div class="side"><span>${name}</span><div class="track"><i style=${`width:${E.clamp(v / hi * 100, 2, 100)}%;background:var(${c})`}></i></div><b>${fmt(v)}</b></div>`;
    return html`<div class="sides">${row('Left', L, '--c2')}${row('Right', R, '--c1')}</div>`;
  }

  /* The frame every chart sits in: a finding as its title, a legend when there are two series, and a table. */
  function Card({ title, sub, legend, table, children, tone, foot }) {
    const [asTable, flip] = useState(false);
    return html`<section class="chart"><header><div><h3>${title}</h3>${sub && html`<p>${sub}</p>`}</div>${table && table.rows.length > 0 && html`<button class="round" aria-pressed=${asTable} onClick=${() => flip(!asTable)} aria-label=${asTable ? 'Show chart' : 'Show as a table'}><${U().Icon} n=${asTable ? 'progress' : 'table'} /></button>`}</header>
      ${!asTable && legend && html`<ul class="legend">${legend.map(([n, c, kind]) => html`<li><i class=${kind || 'dotkey'} style=${`--c:var(${c})`}></i>${n}</li>`)}</ul>`}
      ${asTable ? html`<div class="scroll-table"><table><thead><tr>${table.head.map(h => html`<th>${h}</th>`)}</tr></thead><tbody>${[...table.rows].reverse().map(r => html`<tr>${r.map(c => html`<td>${c}</td>`)}</tr>`)}</tbody></table></div>` : children}
      ${foot && html`<p class="foot">${foot}</p>`}</section>`;
  }
  J.charts = { Plot, Stack, Sides, Card, ticks, footTicks, dateTicks };
})(window);
