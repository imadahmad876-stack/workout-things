/* Training at home: the living room version of the plan, and the short posture sessions. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState } = root.htmPreact, E = J.engine, P = J.plan, { EX, pick } = J.library;
  const { Icon, Sheet, Choice, Note } = J.ui, { LenInput } = J.measure, { Thumb } = J.figure;

  /* ---------- where today's training happens ----------
     A choice made on the day wins over the usual place, and is forgotten by the next morning. */
  J.placeNow = p => { const d = J.draft.get('place'); return (d && d.day === E.iso() ? d.place : p && p.place) || 'out'; };
  J.setPlace = place => { J.draft.set('place', { day: E.iso(), place }); J.store.poke(); };
  const PLACES = [['out', 'Court, field or gym'], ['home', 'Living room']];
  function Where({ p, bare }) {
    const place = J.placeNow(p);
    return html`<div class="where"><${Choice} small bare=${bare} label="Where are you training?" options=${PLACES} value=${place} onChange=${J.setPlace} />${place === 'home' && html`<button class="link" onClick=${() => J.open('room', { back: J.sheet() })}>Ceiling, noise and how it works</button>`}</div>`;
  }

  /* ---------- what fits in the room ---------- */
  const usual = units => units === 'cm' ? 240 : E.round(96 * E.IN, 1), okCeiling = v => v != null && v >= 190 && v <= 1500;
  // The four questions, used in the setup form and in the living room sheet.
  function RoomFields({ f, up, units, error }) {
    return html`<${LenInput} label="Ceiling height" hint="most are 8 to 9 ft (240 to 275 cm)" kind="reach" units=${units} value=${f.ceiling} onChange=${v => up({ ceiling: v })} error=${error} id="f-ceiling" />
      <${Choice} label="Can you make some noise?" cls="stacked" options=${[[false, 'Yes', 'Hops and jumps are fine'], [true, 'Keep it quiet', 'Nothing that thuds']]} value=${!!f.quiet} onChange=${v => up({ quiet: v })} />
      <${Choice} small label="What do you have at home?" options=${[['none', 'Just space'], ['db', 'Dumbbells']]} value=${f.homeEq} onChange=${v => up({ homeEq: v })} />`;
  }
  const roomOf = (p, jump) => P.roomOf(p, jump ? { v: jump.now.v, method: jump.now.method } : null);
  function Verdict({ room, units }) {
    const len = v => E.len(Math.abs(v), units), near = room.guess ? ' That uses a typical jump for your level until you measure yours.' : '';
    if (room.mode === 'quiet') return html`<${Note} tone="flat" title="Quiet sessions">No jumps or hops. You get fast squats to your toes, slow strength, holds and careful footwork.</${Note}>`;
    if (room.mode === 'full') return html`<${Note} tone="good" title="Full jumps fit">There is room above your hands even at the top of a jump.${near}</${Note}>`;
    if (room.mode === 'hips') return html`<${Note} tone="good" title="Full jumps fit, hands on hips">Your hands would hit the ceiling, but your head stays about ${len(room.gap)} clear.${near}</${Note}>`;
    return html`<${Note} tone="watch" title="Too low for full jumps">${room.gap < 0 ? 'At the top of a full jump your head would hit the ceiling.' : `At the top of a full jump your head would be only ${len(room.gap)} from the ceiling.`} You get low hops, fast squats to your toes and strength instead.${near}</${Note}>`;
  }
  function Room({ onClose }) {
    const { p, jump, units } = J.views.usePlan(), [f, set] = useState({ ceiling: p.ceiling ?? usual(units), quiet: !!p.quiet, homeEq: p.homeEq || (p.eq === 'db' ? 'db' : 'none') }), up = x => set({ ...f, ...x }), ok = okCeiling(f.ceiling);
    return html`<${Sheet} title="Living room training" wide onClose=${onClose} foot=${html`<span></span><button class="btn main" disabled=${!ok} onClick=${() => { J.store.saveProfile(f); J.toast('Saved. Living room sessions now fit that.'); onClose(); }}>Save</button>`}>
      <p class="lead">You need about 6 by 6 feet (2 by 2 m) of clear floor, a wall and a sturdy chair.</p>
      <div class="form"><${RoomFields} f=${f} up=${up} units=${units} error=${ok ? '' : 'Enter your ceiling height.'} /></div>
      ${ok && html`<${Verdict} room=${roomOf({ ...p, ...f }, jump)} units=${units} />`}
      <h3>How it works</h3>
      <ul class="facts"><li><${Icon} n="check" /><span>Each session keeps its place in your plan, so it counts the same. Running, long jumps and field drills are swapped for moves on the spot.</span></li>
        <li><${Icon} n="check" /><span>It trains landing, spring, leg strength, balance and the first step of a cut.</span></li>
        <li><${Icon} n="warn" /><span>It can’t replace sprints, hard cuts at speed or a full run-up. When you can, do one session a week with more room.</span></li>
        <li><${Icon} n="warn" /><span>Move tables and loose rugs. Wear shoes or go barefoot, never socks. Stay out from under lights and fans.</span></li></ul>
      <p class="foot">No study we found tests a living room jump plan by itself. This uses the same kinds of training as the full plan, made smaller.</p>
    </${Sheet}>`;
  }

  /* ---------- posture ---------- */
  function postureNow({ S, p, st, pain, today }) {
    const n = P.postureDone(S.log).length, week = st.week ? st.week.start : E.addDays(today, -6);
    return { s: P.posture(p, { n, week: st.n, pain }), other: P.posture(p, { n: n + 1, week: st.n, pain }), count: P.postureDone(S.log, week, today).length, today: P.postureDone(S.log, today, today).length > 0, stop: pain.level === 'stop' };
  }
  const short = s => s.name.replace(/^Posture: (.)/, (_, c) => c.toUpperCase());
  function PostureCard({ D }) {
    const N = postureNow(D), { s } = N, goal = P.POSTURE_GOAL, tally = `${N.count} of ${goal} this week`;
    return html`<div><div class="head"><h2>Posture</h2><button class="btn" onClick=${() => J.open('posture')}>How it works</button></div>
      <div class="mini"><${Thumb} ex=${pick(s.items[0].id, s.items[0].eq)} /><div><b>${N.today ? 'Done for today' : short(s)}</b><span>${N.stop ? `Pain is ${D.pain.pain}/10. Leave this until it settles.` : N.today ? `${tally}. Next: ${short(s).toLowerCase()}` : `${s.mins} minutes, any day. ${tally}`}</span></div>${!N.stop && !N.today && html`<button class="btn main" onClick=${() => J.start(s)}>Start</button>`}</div></div>`;
  }
  function Posture({ onClose }) {
    const D = J.views.usePlan(), N = postureNow(D), both = [N.s, N.other].sort((a, b) => b.open - a.open), ear = E.history(D.S.tests, 'ear'), last = ear[ear.length - 1];
    return html`<${Sheet} title="Posture" wide onClose=${onClose}>
      <p class="lead">Two short sessions that take turns. Do about three a week, on any day, at home. They add to your jump plan and never replace it.</p>
      ${N.stop && html`<${Note} tone="stop" title=${`Pain is ${D.pain.pain}/10 today`}>Leave posture work until it settles.</${Note}>`}
      ${N.s.changes.map(c => html`<p class="changed"><${Icon} n="edit" size=${20} />${c}</p>`)}
      <div class="routines">${both.map(s => html`<section><div class="head"><div><h3>${short(s)}</h3><p>${s.open ? 'Loosen the chest, upper back and hips.' : 'Strengthen the muscles that keep you tall.'} ${s.mins} minutes.</p></div>${!N.stop && html`<button class=${'btn' + (s === N.s ? ' main' : '')} onClick=${() => J.start(s)}>Start</button>`}</div><${J.session.SessionList} s=${s} /></section>`)}</div>
      <h3>What to expect</h3>
      <ul class="facts"><li><${Icon} n="check" /><span>Exercise can bring a forward head and rounded shoulders closer to upright. In studies that took weeks to months, often with longer sessions than these, so give it time.</span></li>
        <li><${Icon} n="check" /><span>Stronger hips and trunk may also help you jump. The evidence for that is small, so count it as a bonus.</span></li>
        <li><${Icon} n="warn" /><span>There is no one perfect posture, and this is not a treatment for back or neck pain. Changing position often helps more than sitting stiffly.</span></li></ul>
      <div class="entry"><h3>Want a number for it?</h3><p>Ear to wall takes two minutes and a ruler. Measure once a month and compare only with yourself.</p><button class="btn" onClick=${() => J.open('test', { id: 'ear' })}><${Icon} n="test" />${last ? `Measure again, last ${J.measure.fmtTest('ear', last.v, D.units)}` : 'Measure ear to wall'}</button></div>
      <p class="foot"><button class="link" onClick=${() => J.open('sources')}>Where this comes from</button></p>
    </${Sheet}>`;
  }

  J.indoors = { Where, RoomFields, Verdict, Room, Posture, PostureCard, postureNow, roomOf, usual, okCeiling };
})(window);
