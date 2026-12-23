/* The training content: exercises, footwork drills, tests, reaction calls and sources.
   impact: 0 none, 1 low, 2 medium, 3 high. contacts: foot contacts per rep. sided: reps are for each side.
   room: what a move needs indoors. 'still' makes no thud, 'hop' leaves the floor a little, 'head' is a full jump with
   the hands on the hips, 'up' is a full jump with the arms overhead. No room at all means it needs a court or a field.
   Pictures: fig = moving athlete, field = top-down drill in yards, feet = footprints. */
(function (root, make) {
  const api = make();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.JFC = root.JFC || {}).library = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SPORTS = {
    bball: { name: 'Basketball', short: 'Hoops', target: { name: 'Rim', cm: 304.8 } },
    afb: { name: 'American football', short: 'Football', target: { name: 'Crossbar', cm: 304.8 } },
    soc: { name: 'Soccer', short: 'Soccer', target: { name: 'Crossbar', cm: 243.84 } },
    ult: { name: 'Ultimate', short: 'Ultimate', target: null },
  };

  /* ---------- poses ---------- */
  const f = (d, e, p, w) => ({ d, e, p, w });
  const TALL = { t: 1, n: [0, 0, 0], a: [4, 14] };
  const REACH_TOES = { t: -2, n: [-1, -1, 46], a: [156, 172], b: [170, 182] };
  const LOAD = { t: 44, n: [70, -31, 0], a: [-62, -40] };
  const BRAKE = { t: 36, n: [57, -30, 0], a: [-46, -20] };
  const APEX = { t: -1, n: [3, -12, 50], a: [158, 172], b: [172, 182] };
  const LAND = { t: 34, n: [55, -29, 0], a: [28, 58] };
  const V = { jump: [-52, 166, 104, 176], stand: [-52, 124, 104, 134], wide: [-92, 134, 184, 144], floor: [-62, 74, 124, 82] };
  // Load, leave the floor, float, land.
  const leap = (air, o = {}) => [f(420, 'io', { ...TALL, ...o.from }, 260), f(420, 'io', { ...LOAD, ...o.load }, o.pause || 0), f(150, 'in', { t: 4, n: [-2, -3, 44], a: [150, 165], ...o.go }), f(300, 'up', { ...APEX, air, ...o.top }), f(290, 'dn', { t: 8, n: [14, -10, 26], a: [70, 100], ...o.fall }), f(150, 'out', { ...LAND, ...o.land }, 480)];
  const HIPS = p => ({ ...p, a: [-44 - p.t, 40 - p.t] }); // hands on the hips, whatever the lean
  const rep = (top, bottom, down = 1600, up = 650, hold = 150) => [f(up, 'io', top, 350), f(down, 'io', bottom, hold)];

  const EX = {
    /* ===== jumps and landings ===== */
    snap: {
      name: 'Snap down and stick', group: 'land', impact: 1, contacts: 1,
      how: 'Stand on your toes with arms high. Drop into a quarter squat as fast as you can and freeze for two seconds.',
      cues: ['Throw the arms down, sit the hips back', 'Land quietly on the whole foot', 'Knees stay over the middle toes'],
      miss: 'Sinking down slowly. Beat gravity to the bottom.', why: 'Every jump and every cut begins with a hard stop. This is how you learn the brakes.',
      fig: { v: V.stand, key: 1, frames: [f(620, 'io', REACH_TOES, 420), f(170, 'in', BRAKE, 1300)] },
    },
    drop: {
      name: 'Drop landings', group: 'land', impact: 2, contacts: 1, eq: 'step',
      how: 'Step off a 12 in (30 cm) step, land on two feet and hold still for two seconds.',
      cues: ['Step off, do not jump off', 'Hips back, chest over the knees', 'Make the landing silent'],
      miss: 'Letting the knees fall in. If they do, use a lower step.', why: 'Builds the strength to absorb a landing before you ask for a rebound.',
      fig: { v: [-58, 146, 116, 158], key: 3, props: [['box', -54, 0, 34, 30]], frames: [f(0, '', { ...TALL, air: 30, x: -36 }, 420), f(420, 'io', { t: 4, n: [4, -10, 0], f: [38, 6, 10], air: 30, x: -30, a: [20, 50] }), f(330, 'dn', { t: 12, n: [16, -10, 24], a: [60, 90], x: 6, air: 1 }), f(170, 'out', { ...LAND, x: 6 }, 1100)] },
    },
    pogo: {
      name: 'Pogo hops', group: 'spring', impact: 1, contacts: 1,
      how: 'Bounce on the balls of your feet with nearly straight legs, as if the floor were hot.',
      cues: ['Stiff ankles, toes up in the air', 'Heels never touch down', 'Quick off the floor beats high'],
      miss: 'Bending the knees to get more height.', why: 'Trains the ankle spring that turns run-up speed into height.',
      fig: { v: V.stand, key: 1, frames: [f(190, 'dn', { t: 4, n: [12, -10, 14], a: [14, 62] }, 60), f(190, 'up', { t: 1, n: [2, -3, 40], a: [22, 78], air: 15 })] },
    },
    line: {
      name: 'Line hops', group: 'spring', impact: 1, contacts: 1,
      how: 'Two feet together, hop side to side over a line. Then front to back.',
      cues: ['Small and quick', 'Hips stay still, feet move under them', 'Stay on the balls of your feet'],
      miss: 'Jumping high. Speed is the point.', why: 'Light, fast feet for slides, closeouts and marking.',
      fig: { v: [-52, 122, 104, 138], front: true, key: 0, props: [['line', 0]], frames: [f(110, 'dn', { t: 2, n: [-8, -7, 0], f: [6, -1, 0], a: [34, -22], b: [-34, 22], x: 15 }, 50), f(110, 'up', { t: 0, n: [-4, -4, 20], f: [4, 2, 20], a: [36, -16], b: [-36, 16], x: 0, air: 8 }), f(110, 'dn', { t: -2, n: [-6, 1, 0], f: [8, 7, 0], a: [34, -22], b: [-34, 22], x: -7 }, 50), f(110, 'up', { t: 0, n: [-4, -4, 20], f: [4, 2, 20], a: [36, -16], b: [-36, 16], x: 4, air: 8 })] },
    },
    slpogo: {
      name: 'One-leg pogo hops', group: 'spring', impact: 2, contacts: 1, sided: true,
      how: 'The same hot-floor bounce on one leg. Hold a wall with one finger if balance gets in the way.',
      cues: ['Stiff ankle', 'Hips level', 'Stop the set when it gets slow'],
      miss: 'Sinking into the hip on every hop.', why: 'One-foot jumps and hard cuts load a single ankle. So does this.',
      fig: { v: V.stand, key: 1, frames: [f(200, 'dn', { t: 5, n: [14, -11, 14], f: [34, -58, 20], a: [14, 62] }, 70), f(200, 'up', { t: 2, n: [2, -3, 40], f: [38, -52, 20], a: [26, 80], air: 12 })] },
    },
    skip: {
      name: 'Power skips', group: 'spring', impact: 2, contacts: 1, unit: 'each leg', sided: true,
      how: 'Skip for height. Drive one knee and the opposite arm up on every step.',
      cues: ['Push the floor away to a straight leg', 'Knee to hip height', 'Go up, not forward'],
      miss: 'Rushing down the court. Hang in the air instead.', why: 'Rehearses a one-foot takeoff at half the cost.',
      fig: { v: [-52, 134, 104, 146], key: 1, frames: [
        f(230, 'dn', { t: 6, n: [14, -12, 0], f: [-6, -58, 40], a: [20, 60], b: [-20, 20], pin: 'h' }), f(280, 'up', { t: 0, n: [-6, -8, 52], f: [92, -4, 10], a: [118, 168], b: [-38, 8], air: 22, pin: 'h' }),
        f(260, 'dn', { t: 6, f: [14, -12, 0], n: [-6, -58, 40], b: [20, 60], a: [-20, 20], pin: 'h' }), f(280, 'up', { t: 0, f: [-6, -8, 52], n: [92, -4, 10], b: [118, 168], a: [-38, 8], air: 22, pin: 'h' })] },
    },
    tuck: {
      name: 'Tuck jumps', group: 'spring', impact: 2, contacts: 1,
      how: 'Jump, pull the knees up fast, land and go again straight away.',
      cues: ['Knees come up, chest stays tall', 'Feet snap back down to the floor', 'Short stop, then up again'],
      miss: 'Folding the chest down to meet the knees.', why: 'Quick knee lift and quick rebound in one move.',
      fig: { v: [-52, 158, 104, 170], key: 2, frames: [f(240, 'dn', { t: 10, n: [20, -16, 24], a: [60, 95] }), f(170, 'out', { t: 22, n: [44, -26, 0], a: [-20, 10] }, 40), f(300, 'up', { t: 10, n: [112, -18, 16], a: [66, 102], air: 42 })] },
    },
    hurdle: {
      name: 'Rebound hops', group: 'spring', impact: 2, contacts: 1,
      how: 'Line up five low cones or shoes. Hop over each on two feet with as little time on the floor as you can.',
      cues: ['Land on stiff ankles', 'Hands stay in front', 'Look ahead, not down'],
      miss: 'Raising the height until the hops turn slow.', why: 'Teaches your legs to give back the energy of a landing.',
      fig: { v: [-86, 136, 172, 148], key: 1, props: [['cone', -38, 15], ['cone', 0, 15], ['cone', 38, 15]], frames: [
        f(0, '', { t: 12, n: [26, -22, 6], a: [10, 60], x: -57, pin: 'h' }, 120), f(210, 'up', { t: 6, n: [72, -30, 16], a: [70, 110], x: -38, air: 26, pin: 'h' }), f(210, 'dn', { t: 12, n: [26, -22, 6], a: [10, 60], x: -19, pin: 'h' }, 70),
        f(210, 'up', { t: 6, n: [72, -30, 16], a: [70, 110], x: 0, air: 26, pin: 'h' }), f(210, 'dn', { t: 12, n: [26, -22, 6], a: [10, 60], x: 19, pin: 'h' }, 70), f(210, 'up', { t: 6, n: [72, -30, 16], a: [70, 110], x: 38, air: 26, pin: 'h' }), f(210, 'dn', { t: 26, n: [46, -28, 0], a: [10, 60], x: 57, pin: 'h' }, 420)] },
    },
    skater: {
      name: 'Skater jumps', group: 'land', impact: 2, contacts: 1, sided: true,
      how: 'Leap sideways off one foot and land on the other. Hold each landing for a beat.',
      cues: ['Push off the inside edge of the foot', 'Land with the knee bent, hips low', 'Freeze before the next one'],
      miss: 'Tipping over the outside of the landing foot.', why: 'Sideways push and sideways brakes. Defense lives here.',
      fig: { v: [-68, 122, 136, 132], front: true, key: 0, frames: [
        f(260, 'dn', { t: 13, n: [20, -26, 0], f: [-6, -66, 20], a: [58, 34], b: [-64, -34], x: 34, pin: 'n' }, 460), f(260, 'up', { t: -4, n: [26, 14, 20], f: [-22, -10, 20], a: [50, 40], b: [-50, -40], x: 0, air: 13, pin: 'h' }),
        f(260, 'dn', { t: -13, f: [-20, 26, 0], n: [6, 66, 20], b: [-58, -34], a: [64, 34], x: -34, pin: 'f' }, 460), f(260, 'up', { t: 4, n: [22, 10, 20], f: [-26, -14, 20], a: [50, 40], b: [-50, -40], x: 0, air: 13, pin: 'h' })] },
    },
    psj: {
      name: 'Pause squat jumps', group: 'power', impact: 1, contacts: 1,
      how: 'Sit into a half squat, hold for two seconds, then jump straight up.',
      cues: ['No dip before you go', 'Push the whole foot into the floor', 'Finish with straight hips and knees'],
      miss: 'Sneaking in a bounce at the bottom.', why: 'Takes the bounce away, so pure leg power has to do the job.',
      fig: { v: V.jump, key: 1, props: [['vanes', 58, 96, 160]], frames: leap(30, { pause: 1100, load: { t: 40, n: [78, -32, 0], a: [20, 60] } }) },
    },
    cmj: {
      name: 'Max jumps', group: 'power', impact: 2, contacts: 1,
      how: 'Dip fast, swing the arms and jump as high as you can. Rest fully between reps.',
      cues: ['Arms back as you dip, up as you go', 'Fast down, faster up', 'Reach for something above you'],
      miss: 'Rushing the rests. Tired jumps teach low jumps.', why: 'Jumping high is a skill. Practice it at full effort.',
      fig: { v: [-52, 176, 104, 186], key: 3, props: [['vanes', 58, 103, 170]], frames: leap(40) },
    },
    broad: {
      name: 'Broad jumps', group: 'power', impact: 2, contacts: 1,
      how: 'Jump forward as far as you can off two feet and stick the landing.',
      cues: ['Hips back, then throw them forward', 'Pull the heels through', 'Land soft and hold'],
      miss: 'Falling forward out of the landing.', why: 'Trains the hips, the biggest engine you have.',
      fig: { v: V.wide, key: 2, frames: [f(0, '', { ...TALL, x: -70 }, 260), f(420, 'io', { ...LOAD, x: -70 }), f(170, 'in', { t: 40, n: [-18, -34, 46], a: [120, 140], x: -62, pin: 't' }), f(280, 'up', { t: 26, n: [54, -26, 20], a: [118, 134], x: -14, air: 22, pin: 'h' }), f(260, 'dn', { t: 38, n: [84, 8, -12], a: [60, 80], x: 14, pin: 'h' }), f(170, 'out', { ...LAND, t: 46, n: [84, -30, 0], x: 42 }, 520)] },
    },
    box: {
      name: 'Box jumps', group: 'power', impact: 1, contacts: 1, eq: 'step',
      how: 'Jump onto a sturdy box or step, stand tall, then step back down.',
      cues: ['Land in the same shape you left in', 'Quiet feet on the box', 'Always step down'],
      miss: 'Choosing a box so high that you land folded in half.', why: 'Full effort up with almost no landing cost.',
      fig: { v: [-66, 168, 132, 180], key: 4, props: [['box', 12, 0, 46, 36]], frames: [f(0, '', { ...TALL, x: -34 }, 300), f(400, 'io', { ...LOAD, x: -34 }), f(150, 'in', { t: 8, n: [-6, -10, 44], a: [146, 160], x: -34 }), f(290, 'up', { t: 12, n: [76, -28, 16], a: [110, 130], x: 10, air: 50 }), f(170, 'dn', { ...LAND, x: 30, air: 36 }, 260), f(420, 'io', { ...TALL, x: 30, air: 36 }, 500)] },
    },
    depth: {
      name: 'Depth jumps', group: 'spring', impact: 3, contacts: 2, eq: 'step',
      how: 'Step off a 12 in (30 cm) step, touch the floor and jump as high as you can right away.',
      cues: ['Step off, do not jump off', 'Touch and go', 'Punch up through the ceiling'],
      miss: 'A long, deep landing. If your heels slam, lower the step.', why: 'The strongest dose of spring in the plan. A little goes a long way.',
      fig: { v: [-58, 172, 116, 184], key: 4, props: [['box', -54, 0, 34, 30]], frames: [f(0, '', { ...TALL, air: 30, x: -36 }, 360), f(380, 'io', { t: 4, n: [4, -10, 0], f: [38, 6, 10], air: 30, x: -30, a: [-10, 20] }), f(310, 'dn', { t: 12, n: [16, -12, 20], a: [-40, -20], x: 8, air: 0 }), f(130, 'out', { t: 26, n: [44, -26, 0], a: [-50, -30], x: 8 }), f(330, 'up', { ...APEX, x: 8, air: 40 }), f(300, 'dn', { t: 10, n: [16, -10, 24], a: [70, 100], x: 8 }), f(150, 'out', { ...LAND, x: 8 }, 420)] },
    },
    pen: {
      name: 'Last two steps', group: 'approach', impact: 1, contacts: 1, sided: true,
      how: 'Walk, then jog, through the last two steps of a run-up: a long low step, then a quick one. Stop before you jump.',
      cues: ['Long second-to-last step, hips drop', 'Last foot slaps down fast', 'Both arms are back as you plant'],
      miss: 'Stutter steps that kill your speed.', why: 'This is where run-up speed turns into height.',
      fig: { v: V.wide, key: 1, frames: [f(0, '', { t: 8, n: [-20, -52, 40], f: [22, -8, 0], a: [30, 80], b: [-34, 20], x: -58, pin: 'h' }, 120), f(420, 'io', { t: 2, n: [44, 14, -14], f: [-30, -52, 44], a: [-36, 0], b: [-10, 40], x: -14, pin: 'h' }, 60), f(230, 'out', { t: 30, n: [48, -22, 0], f: [66, -10, 0], a: [-64, -44], b: [-58, -38], x: 16, pin: 'h' }, 900)] },
    },
    appr: {
      name: 'Run-up jumps', group: 'approach', impact: 3, contacts: 2,
      how: 'Three or four steps in, plant two feet and reach as high as you can. Rest fully between reps.',
      cues: ['Build speed, do not coast', 'Long step, quick step, up', 'Reach with one hand at the very top'],
      miss: 'Slowing down before the plant.', why: 'This is the jump you use in games.',
      fig: { v: [-92, 178, 184, 190], key: 4, frames: [f(0, '', { t: 10, n: [-20, -56, 40], f: [26, -8, 0], a: [34, 84], b: [-38, 20], x: -66, pin: 'h' }, 60), f(330, 'io', { t: 4, n: [44, 14, -14], f: [-30, -56, 44], a: [-36, 0], b: [-10, 40], x: -18, pin: 'h' }), f(170, 'out', { t: 30, n: [48, -24, 0], f: [66, -12, 0], a: [-64, -44], b: [-58, -38], x: 10, pin: 'h' }, 40), f(150, 'in', { t: 2, n: [-4, -4, 44], f: [6, -6, 40], a: [150, 165], b: [120, 150], x: 20, pin: 'h' }), f(320, 'up', { t: -3, n: [0, -14, 50], f: [12, -26, 46], a: [174, 180], b: [60, 90], x: 28, air: 46, pin: 'h' }), f(310, 'dn', { t: 8, n: [16, -10, 24], a: [90, 110], b: [50, 80], x: 36, pin: 'h' }), f(150, 'out', { ...LAND, x: 34, pin: 'h' }, 460)] },
    },
    one: {
      name: 'One-foot run-up jumps', group: 'approach', impact: 3, contacts: 2, sided: true,
      how: 'Run in like a layup, plant one foot flat and drive the other knee up.',
      cues: ['Plant slightly ahead of your hips', 'Knee and opposite arm punch up together', 'Stay tall through the plant'],
      miss: 'Planting far out in front and stopping yourself.', why: 'Layups, headers and running catches all leave from one foot.',
      fig: { v: [-92, 172, 184, 184], key: 2, frames: [f(0, '', { t: 12, f: [-22, -58, 40], n: [30, -8, 0], a: [-40, 20], b: [36, 86], x: -64, pin: 'h' }, 60), f(330, 'io', { t: -4, n: [28, 8, -8], f: [-14, -72, 40], a: [-30, 10], b: [0, 50], x: -10, pin: 'h' }), f(330, 'up', { t: 0, n: [-10, -10, 52], f: [96, -2, 10], a: [172, 178], b: [70, 130], x: 24, air: 40, pin: 'h' }), f(320, 'dn', { t: 8, n: [16, -10, 24], f: [26, -20, 10], a: [90, 110], b: [50, 80], x: 46, pin: 'h' }), f(150, 'out', { ...LAND, x: 46, pin: 'h' }, 460)] },
    },
    bound: {
      name: 'Bounding', group: 'spring', impact: 3, contacts: 1, sided: true,
      how: 'Run in giant strides, floating between steps. About five per leg.',
      cues: ['Drive the front knee', 'Strike under your hips, flat foot', 'Hang between strides'],
      miss: 'Reaching with the heel to steal distance.', why: 'Heavy spring for one-foot jumpers and sprinters.',
      fig: { v: [-92, 136, 184, 148], key: 1, frames: [f(0, '', { t: 12, n: [-4, -22, 20], f: [40, -50, 10], a: [30, 80], b: [-30, 20], x: -66, pin: 'h' }), f(330, 'up', { t: 8, n: [-46, -58, 50], f: [82, -10, 0], a: [86, 140], b: [-56, -10], x: -32, air: 20, pin: 'h' }), f(320, 'dn', { t: 10, f: [16, -10, 0], n: [-10, -70, 40], a: [10, 50], b: [10, 50], x: -4, pin: 'h' }), f(130, 'lin', { t: 12, f: [-8, -22, 24], n: [44, -50, 10], b: [30, 80], a: [-30, 20], x: 4, pin: 'h' }), f(330, 'up', { t: 8, f: [-46, -58, 50], n: [82, -10, 0], b: [86, 140], a: [-56, -10], x: 34, air: 20, pin: 'h' }), f(300, 'dn', { t: 16, n: [30, -18, 0], f: [-10, -60, 40], a: [10, 50], b: [20, 60], x: 58, pin: 'h' }, 300)] },
    },
    loadj: {
      name: 'Light loaded jumps', group: 'power', impact: 2, contacts: 1, eq: 'db',
      how: 'Hold light dumbbells at your sides and jump. Together they should weigh about a tenth of your body weight.',
      cues: ['Arms stay long', 'Quick quarter dip', 'Reset between reps'],
      miss: 'Going heavy. If the jump turns slow, drop the weight.', why: 'Bridges the gap between strong legs and high jumps.',
      fig: { v: [-52, 146, 104, 158], key: 3, kit: 'bell', frames: leap(24, { load: { t: 38, n: [64, -30, 0], a: [2, 4] }, go: { a: [2, 4] }, top: { a: [2, 4], b: [2, 4] }, fall: { a: [2, 4] }, land: { a: [2, 4] }, from: { a: [2, 4] } }) },
    },

    /* ===== strength ===== */
    squat: {
      name: 'Squat', group: 'legs', lift: true, impact: 0,
      variants: { none: { name: 'Slow squat', kit: null }, db: { name: 'Goblet squat', kit: 'bell' }, gym: { name: 'Barbell squat', kit: 'bar' } },
      how: 'Sit between your heels as deep as you can with a flat back. Three seconds down, then drive up.',
      cues: ['Whole foot heavy on the floor', 'Knees follow the toes', 'Push up fast, every rep'],
      miss: 'Heels lifting. Turn the toes out a little or raise the heels on a thin plate.', why: 'More leg force means more height. Strength is the ceiling for power.',
      fig: { v: V.stand, key: 1, frames: rep({ t: 2, n: [2, -2, 0], a: [70, 76] }, { t: 36, n: [94, -36, 0], a: [78, 84] }) },
      figs: { bell: { v: V.stand, key: 1, kit: 'bell', frames: rep({ t: 2, n: [2, -2, 0], a: [18, 128] }, { t: 32, n: [94, -36, 0], a: [34, 134] }) }, bar: { v: V.stand, key: 1, kit: 'bar', frames: rep({ t: 4, n: [2, -2, 0], a: [-34, 146] }, { t: 40, n: [88, -33, 0], a: [-10, 168] }) } },
    },
    split: {
      name: 'Split squat', group: 'legs', lift: true, impact: 0, sided: true, bell: true,
      how: 'Long stance, back heel up. Drop the back knee toward the floor, then push through the front foot.',
      cues: ['Straight down, not forward', 'Front heel stays heavy', 'Hips square'],
      miss: 'Bouncing off the back leg.', why: 'One-leg strength for plants and cuts.',
      fig: { v: V.stand, key: 1, frames: rep({ t: 3, n: [30, 15, 0], f: [0, 0, 46], lock: [-37, 5], a: [4, 12] }, { t: 6, n: [86, -8, 0], f: [0, 0, 56], lock: [-37, 5], a: [4, 12] }) },
    },
    rfess: {
      name: 'Rear-foot raised split squat', group: 'legs', lift: true, impact: 0, sided: true, bell: true, eq: 'bench',
      how: 'Back foot on a chair or bench. Lower until the front thigh is level, then drive up.',
      cues: ['Front foot far enough out', 'Lean the chest slightly forward', 'Push the floor away'],
      miss: 'Standing too close, so the front heel lifts.', why: 'The best single-leg strength builder you can do without a rack.',
      fig: { v: [-66, 124, 124, 134], key: 1, props: [['bench', -58, 0, 24, 17]], frames: rep({ t: 6, n: [24, 6, 0], f: [0, 0, 90], lock: [-41, 20], a: [4, 12] }, { t: 18, n: [84, -14, 0], f: [0, 0, 90], lock: [-41, 20], a: [2, 8] }) },
    },
    slsq: {
      name: 'One-leg squat to a chair', group: 'legs', lift: true, impact: 0, sided: true, eq: 'bench',
      how: 'Stand on one leg in front of a chair. Lower slowly, touch it lightly, stand back up.',
      cues: ['Arms forward for balance', 'Touch, do not sit', 'Knee over the middle toes'],
      miss: 'Dropping the last few inches. Use a higher seat.', why: 'Heavy leg work with no weights at all.',
      fig: { v: [-62, 124, 116, 134], key: 1, props: [['bench', -48, 0, 26, 27]], frames: rep({ t: 3, n: [2, -3, 0], f: [28, 6, 0], a: [66, 74] }, { t: 40, n: [86, -30, 0], f: [92, 68, -20], a: [80, 86] }) },
    },
    stepup: {
      name: 'High step-up', group: 'legs', lift: true, impact: 0, sided: true, bell: true, eq: 'step',
      how: 'Whole foot on a knee-high step. Stand up without pushing off the bottom foot.',
      cues: ['Lean over the top foot', 'Drive the free knee up', 'Three seconds back down'],
      miss: 'Hopping off the floor leg.', why: 'Strength in the exact shape of a one-foot takeoff.',
      fig: { v: [-50, 142, 100, 152], key: 1, props: [['box', -11, 0, 34, 20]], frames: rep({ t: 2, n: [0, 0, 0], f: [84, -12, 10], a: [-24, 20], b: [40, 100], py: 23.4 }, { t: 22, n: [84, -12, 0], f: [-10, -16, 18], a: [30, 70], b: [-20, 20], py: 23.4 }, 1500, 800) },
    },
    hinge: {
      name: 'Hip hinge', group: 'back', lift: true, impact: 0,
      variants: { none: { name: 'One-leg hip hinge', sided: true, kit: null }, db: { name: 'Dumbbell Romanian deadlift', kit: 'bell' }, gym: { name: 'Romanian deadlift', kit: 'plate' } },
      how: 'Soft knees. Push the hips straight back until the hamstrings are tight, then snap them forward.',
      cues: ['Flat back from head to hips', 'Weight close to the legs', 'Hips move, knees barely do'],
      miss: 'Turning it into a squat, or rounding the back to reach lower.', why: 'Hamstrings and glutes drive takeoffs and protect you in sprints.',
      fig: { v: V.stand, key: 1, frames: rep({ t: 3, n: [3, -4, 0], f: [-2, -10, 10], a: [4, 10] }, { t: 78, n: [14, -16, 0], f: [-72, -80, 60], a: [4, 4] }) },
      figs: { bell: { v: V.stand, key: 1, kit: 'bell', frames: rep({ t: 2, n: [2, -3, 0], a: [6, 8] }, { t: 74, n: [26, -14, 0], a: [2, 0] }) }, plate: { v: V.stand, key: 1, kit: 'plate', frames: rep({ t: 2, n: [2, -3, 0], a: [6, 8] }, { t: 74, n: [26, -14, 0], a: [2, 0] }) } },
    },
    bridge: {
      name: 'One-leg hip bridge', group: 'back', impact: 0, sided: true,
      how: 'On your back, one foot down, the other leg in the air. Lift the hips and hold for a second.',
      cues: ['Push through the heel', 'Ribs down', 'Hips stay level'],
      miss: 'Arching the lower back to get higher.', why: 'Practices finishing the push with your glutes.',
      fig: { v: V.floor, key: 1, frames: rep({ t: -92, hd: -92, n: [128, 4, 0], f: [146, 146, -40], a: [84, 86], pin: 's', x: -34 }, { t: -114, hd: -96, n: [106, -4, 0], f: [122, 122, -40], a: [84, 86], pin: 's', x: -34 }, 700, 700, 700) },
    },
    nordic: {
      name: 'Nordic lowers', group: 'back', impact: 0, eq: 'anchor',
      how: 'Kneel with your heels held down by a partner or a sofa. Lower your body as slowly as you can, catch with your hands.',
      cues: ['Straight line from knee to shoulder', 'Fight it all the way down', 'Push back up with your hands'],
      miss: 'Bending at the hips to make it easier.', why: 'Builds the braking strength hamstrings need at top speed.',
      fig: { v: [-58, 118, 128, 128], key: 1, props: [['box', -38, 7, 15, 9], ['pad', -30, 0, 38]], frames: [f(700, 'io', { t: 1, n: [-1, -90, 180], a: [20, 70], pin: 'k' }, 300), f(2600, 'lin', { t: 48, hd: 44, n: [-48, -90, 180], a: [66, 110], pin: 'k' }), f(420, 'dn', { t: 74, hd: 66, n: [-74, -90, 180], a: [46, 84], pin: 'k' }, 300)] },
    },
    slide: {
      name: 'Sliding leg curls', group: 'back', impact: 0,
      how: 'On your back, heels on a towel or socks on a smooth floor. Lift the hips, slide the feet out slowly, then pull them back.',
      cues: ['Hips stay high', 'Four seconds out', 'Ribs down'],
      miss: 'Letting the hips drop as the legs go long.', why: 'Hamstring strength with nothing but a towel.',
      fig: { v: V.floor, key: 0, frames: rep({ t: -112, hd: -96, n: [110, -10, -20], a: [84, 86], pin: 's', x: -34 }, { t: -100, hd: -94, n: [84, 74, -60], a: [84, 86], pin: 's', x: -34 }, 1900, 900) },
    },
    calf: {
      name: 'One-leg calf raise', group: 'calf', lift: true, impact: 0, sided: true, bell: true, eq: 'step',
      how: 'Ball of the foot on a step. Lower the heel for three seconds, then rise as high as you can.',
      cues: ['Straight knee', 'Pause at the top', 'Press through the big toe'],
      miss: 'Short, bouncy reps.', why: 'Calves and Achilles take several times your body weight in a jump.',
      fig: { v: V.stand, key: 0, props: [['box', 2, 0, 24, 12]], frames: rep({ t: 2, n: [0, 0, 46], f: [16, -70, 30], a: [40, 60], pin: 't', x: 8, py: 14.6 }, { t: 4, n: [2, 2, -20], f: [16, -70, 30], a: [40, 60], pin: 't', x: 8, py: 14.6 }) },
    },
    soleus: {
      name: 'Bent-knee calf raise', group: 'calf', lift: true, impact: 0, sided: true, bell: true,
      how: 'Lean on a wall with one knee bent. Lift and lower the heel without changing the knee.',
      cues: ['Knee stays forward', 'Slow both ways', 'Full height every rep'],
      miss: 'Straightening the knee to help.', why: 'With the knee bent the deep calf does the work, just as it does when you land and cut.',
      fig: { v: V.stand, key: 0, props: [['wall', 40, 0, 6, 118]], frames: rep({ t: 12, n: [36, -28, 40], f: [10, -74, 30], a: [82, 96], pin: 't', x: 4 }, { t: 12, n: [38, -34, 0], f: [10, -74, 30], a: [82, 96], pin: 't', x: 4 }) },
    },
    tib: {
      name: 'Toe raises at a wall', group: 'calf', impact: 0,
      how: 'Lean your back on a wall, feet a step out. Pull your toes up as high as they go, lower slowly.',
      cues: ['Straight knees', 'Hips on the wall', 'Slow on the way down'],
      miss: 'Rushing. The burn is the point.', why: 'Strong shins take the brakes on every hard stop.',
      fig: { v: V.stand, key: 0, props: [['wall', -20, 0, 6, 122]], frames: rep({ t: -4, n: [22, 22, -34], a: [6, 14], x: 12 }, { t: -4, n: [22, 22, 0], a: [6, 14], x: 12 }, 1100, 500) },
    },
    iso: {
      name: 'Wall sit hold', group: 'hold', impact: 0, hold: true,
      how: 'Back on a wall, thighs level with the floor, and hold. Shift your weight to one leg to make it harder.',
      cues: ['Knees over ankles', 'Push through the whole foot', 'Breathe'],
      miss: 'Letting the hips creep up as it gets hard.', why: 'Steady holds load the knee tendon with no impact, and can take the edge off knee pain.',
      fig: { v: V.stand, key: 0, props: [['wall', -36, 0, 6, 118]], frames: [f(0, '', { t: 0, n: [88, 0, 0], a: [-3, 10], x: -1 }, 1000)] },
    },
    calfiso: {
      name: 'Calf raise hold', group: 'hold', impact: 0, hold: true, sided: true,
      how: 'Rise onto the ball of one foot and hold still. Use a wall for balance only.',
      cues: ['High heel', 'Straight knee', 'Do not sink'],
      miss: 'Slowly losing height.', why: 'Loads the Achilles with no impact, so it can settle while it gets stronger.',
      fig: { v: V.stand, key: 0, props: [['wall', 40, 0, 6, 118]], frames: [f(0, '', { t: 2, n: [0, 0, 44], f: [16, -70, 30], a: [86, 92], pin: 't', x: 8 }, 1000)] },
    },
    cope: {
      name: 'Raised-leg side plank', group: 'core', impact: 0, sided: true, hold: true, eq: 'bench',
      how: 'Side plank with your top leg on a chair or bench. Lift the bottom leg to meet it and hold.',
      cues: ['Straight line, ear to ankle', 'Squeeze the top leg down', 'Start with the knee on the bench if it is too hard'],
      miss: 'Letting the hips sag.', why: 'Groin strength for slides, cuts and long plants.',
      fig: { v: [-70, 88, 140, 96], key: 0, props: [['bench', -66, 0, 26, 24]], frames: rep({ t: 84, hd: 84, n: [-86, -86, 160], f: [-62, -84, 160], a: [0, 88], b: [176, 178], pin: 'h', x: -4 }, { t: 84, hd: 84, n: [-86, -86, 160], f: [-46, -76, 160], a: [0, 88], b: [176, 178], pin: 'h', x: -4 }, 900, 900, 200) },
    },
    sidepl: {
      name: 'Side plank', group: 'core', impact: 0, sided: true, hold: true,
      how: 'Forearm under your shoulder, body in a straight line. Hold.',
      cues: ['Hips high', 'Push the floor away', 'Eyes forward'],
      miss: 'Rolling the chest toward the floor.', why: 'A stiff trunk passes leg power to the floor instead of leaking it.',
      fig: { v: [-66, 84, 132, 92], key: 0, frames: [f(0, '', { t: 72, hd: 72, n: [-72, -72, 150], f: [-68, -72, 150], a: [2, 88], b: [176, 178], pin: 'h', x: -4 }, 1000)] },
    },
    deadbug: {
      name: 'Dead bug', group: 'core', impact: 0, sided: true,
      how: 'On your back, arms and knees up. Reach one arm back and the opposite leg out, then swap.',
      cues: ['Lower back pressed to the floor', 'Move slowly', 'Breathe out as you reach'],
      miss: 'The back arching off the floor.', why: 'Keeps the trunk still while the legs work hard.',
      fig: { v: [-84, 80, 144, 90], key: 1, frames: [f(900, 'io', { t: -90, hd: -90, n: [178, 92, -60], f: [178, 92, -60], a: [178, 180], b: [178, 180], pin: 'h', x: -4 }, 200), f(1000, 'io', { t: -90, hd: -90, n: [98, 94, -60], f: [178, 92, -60], a: [178, 180], b: [262, 264], pin: 'h', x: -4 }, 300), f(900, 'io', { t: -90, hd: -90, n: [178, 92, -60], f: [178, 92, -60], a: [178, 180], b: [178, 180], pin: 'h', x: -4 }, 200), f(1000, 'io', { t: -90, hd: -90, n: [178, 92, -60], f: [98, 94, -60], a: [262, 264], b: [178, 180], pin: 'h', x: -4 }, 300)] },
    },
    ankle: {
      name: 'Knee-to-wall rocks', group: 'mob', impact: 0, sided: true,
      how: 'Front foot a hand-width from a wall. Rock the knee to touch the wall with the heel flat, then back off.',
      cues: ['Heel glued down', 'Knee over the little toes', 'Slide the foot back as it gets easier'],
      miss: 'Letting the heel pop up to reach the wall.', why: 'Ankles that bend let you load deeper and land softer.',
      fig: { v: V.stand, key: 1, props: [['wall', 19, 0, 6, 122]], frames: rep({ t: 6, n: [40, 6, 0], f: [0, 0, 30], lock: [-34, 3], a: [44, 82] }, { t: 8, n: [66, -36, 0], f: [0, 0, 40], lock: [-34, 5], a: [6, 62] }, 900, 900, 500) },
    },
    /* ===== recovery ===== */
    easy: {
      name: 'Easy walk or spin', group: 'rec', impact: 0, timed: true,
      how: 'Walk, bike or swim at a pace where you could hold a conversation.',
      cues: ['Breathe through your nose', 'Stay loose', 'Finish fresher than you started'],
      miss: 'Turning it into a workout.', why: 'Gentle movement loosens stiff legs without adding load.',
      fig: { v: V.stand, key: 0, frames: [f(520, 'lin', { t: 3, n: [22, 4, -8], f: [-18, -26, 26], a: [-20, 4], b: [22, 40], pin: 'h' }), f(520, 'lin', { t: 3, n: [2, -4, 0], f: [16, -40, 10], a: [2, 14], b: [4, 16], pin: 'h' }), f(520, 'lin', { t: 3, f: [22, 4, -8], n: [-18, -26, 26], b: [-20, 4], a: [22, 40], pin: 'h' }), f(520, 'lin', { t: 3, f: [2, -4, 0], n: [16, -40, 10], b: [2, 14], a: [4, 16], pin: 'h' })] },
    },
    mob: {
      name: 'Half-kneeling hip opener', group: 'rec', impact: 0, sided: true, timed: true,
      how: 'Kneel on one knee, squeeze that glute and shift forward until the front of the hip opens. Reach up and breathe.',
      cues: ['Tuck the tailbone under', 'Squeeze the back glute', 'Slow breaths'],
      miss: 'Arching the back to feel more stretch.', why: 'Opens the front of the hip so you can push all the way through.',
      fig: { v: V.stand, key: 1, props: [['pad', -34, 0, 24]], frames: rep({ t: -2, n: [84, 0, 0], f: [-10, -84, 60], a: [20, 60], x: 14 }, { t: -6, n: [82, -16, 0], f: [-30, -86, 60], a: [168, 176], x: 14 }, 1400, 1400, 900) },
    },
    breath: {
      name: 'Slow breathing', group: 'rec', impact: 0, timed: true,
      how: 'Lie down with your knees up. In through the nose for 4 seconds, out for 6.',
      cues: ['Belly rises first', 'Jaw and shoulders loose', 'Longer out than in'],
      miss: 'Forcing big breaths.', why: 'Slows your heart down after training.',
      fig: { v: V.floor, key: 0, frames: [f(0, '', { t: -90, hd: -90, n: [142, 12, 0], a: [70, 118], pin: 'h', x: -2 }, 1000)] },
    },

    /* ===== jumps that fit in a living room ===== */
    hipjump: {
      name: 'Hands-on-hips jumps', group: 'power', impact: 2, contacts: 1,
      how: 'Hands on your hips, and they stay there. Dip fast and jump straight up as high as you can.',
      cues: ['Fast dip, faster up', 'Chest tall, eyes on the wall', 'Land softly where you took off'],
      miss: 'Drifting forward. Pick a spot on the floor and land on it.', why: 'Full effort from the legs, with no hands to hit the ceiling.',
      fig: { v: V.jump, key: 3, frames: leap(30, { from: HIPS({ t: 1 }), load: HIPS({ t: 38, n: [70, -31, 0] }), go: HIPS({ t: 4 }), top: { ...HIPS({ t: 0 }), b: HIPS({ t: 0 }).a }, fall: HIPS({ t: 8 }), land: HIPS({ t: 32 }) }) },
    },
    toes: {
      name: 'Fast squat to your toes', group: 'power', impact: 0, fast: true,
      how: 'Dip into a half squat, then stand up as fast as you can and finish high on your toes. Your feet never leave the floor.',
      cues: ['Easy down, fast up', 'Finish tall: hips, knees and ankles straight', 'Hold the top for one second'],
      miss: 'Standing up at normal speed. Only the fast ones count.', why: 'The push of a jump without the landing, for low ceilings and people downstairs.',
      fig: { v: V.stand, key: 1, frames: [f(700, 'io', { t: 36, n: [68, -32, 0], a: [20, 60] }, 250), f(200, 'in', { t: -1, n: [0, -1, 46], a: [56, 104] }, 1000), f(420, 'io', { t: 1, n: [0, 0, 0], a: [6, 18] }, 260)] },
    },
    twice: {
      name: 'Jump, land, jump', group: 'spring', impact: 2, contacts: 2,
      how: 'Make a small jump. The moment you land, go straight back up as high as you can. That is one rep.',
      cues: ['First one small, second one big', 'Short stop on the floor', 'Stick the last landing'],
      miss: 'Sinking deep before the second jump.', why: 'The quick rebound of jumping off a step, with no step to jump off.',
      fig: { v: V.jump, key: 4, frames: [f(380, 'io', HIPS({ t: 1, n: [0, 0, 0] }), 260), f(240, 'io', HIPS({ t: 18, n: [34, -20, 0] })), f(210, 'up', HIPS({ t: 0, n: [2, -6, 46], air: 10 })), f(210, 'dn', HIPS({ t: 10, n: [18, -14, 14] })), f(120, 'out', HIPS({ t: 24, n: [44, -26, 0] })), f(310, 'up', HIPS({ t: 0, n: [2, -10, 50], air: 32 })), f(300, 'dn', HIPS({ t: 8, n: [14, -10, 26] })), f(150, 'out', HIPS({ t: 32, n: [55, -29, 0] }), 520)] },
    },
    stepj: {
      name: 'One-step jumps', group: 'approach', impact: 2, contacts: 2, sided: true,
      how: 'Start one long step back. Step in low, bring the other foot through fast and jump straight up off both.',
      cues: ['Long low step, quick second foot', 'Both feet plant under your hips', 'Go up, not forward'],
      miss: 'Floating forward. All the speed goes up.', why: 'The last two steps of a run-up jump, in about six feet (2 m) of floor.',
      fig: { v: [-72, 166, 144, 176], key: 3, frames: [f(0, '', { t: 3, n: [0, 0, 0], a: [6, 18], x: -36, pin: 'h' }, 300), f(360, 'io', { t: 8, n: [40, 4, -8], f: [-34, -46, 40], a: [-30, 0], x: -10, pin: 'h' }), f(190, 'out', { ...HIPS({ t: 30 }), n: [58, -26, 0], f: [44, -30, 0], x: 10, pin: 'h' }, 40), f(320, 'up', { ...HIPS({ t: 0 }), n: [2, -10, 50], f: [6, -16, 48], air: 32, x: 18, pin: 'h' }), f(300, 'dn', { ...HIPS({ t: 8 }), n: [14, -10, 26], x: 20, pin: 'h' }), f(150, 'out', { ...HIPS({ t: 32 }), n: [55, -29, 0], x: 18, pin: 'h' }, 520)] },
    },

    /* ===== posture ===== */
    chintuck: {
      name: 'Chin tucks', group: 'posture', impact: 0,
      how: 'Stand with your back to a wall, or sit tall. Slide your chin straight back, as if making a double chin. Hold for three seconds, then let go.',
      cues: ['Eyes stay level', 'Slide back, do not nod', 'Long neck, loose shoulders'],
      miss: 'Tipping the head back or looking down.', why: 'Works the small muscles at the front of the neck that hold your head over your shoulders.',
      fig: { v: [-44, 122, 88, 66], key: 1, props: [['wall', -14, 0, 6, 140]], frames: [f(700, 'io', { t: 1, hd: 34, n: [2, -2, 0], a: [4, 12] }, 500), f(700, 'io', { t: -1, hd: 0, n: [2, -2, 0], a: [2, 10] }, 1400)] },
    },
    angel: {
      name: 'Wall angels', group: 'posture', impact: 0,
      how: 'Back, hips and head on a wall, elbows bent like a goalpost. Slide your arms up and down with nothing coming off the wall.',
      cues: ['Ribs down, lower back close to the wall', 'Elbows and wrists stay near the wall', 'Stop where the arms want to peel off'],
      miss: 'Arching the back to get the arms higher.', why: 'Frees the shoulders and upper back, so you can reach straight up.',
      fig: { v: [-56, 146, 112, 156], front: true, key: 0, props: [['wall', -46, 0, 92, 142]], frames: rep({ t: 0, n: [6, 1, 0], f: [-6, -1, 0], a: [152, 172], b: [-152, -172] }, { t: 0, n: [6, 1, 0], f: [-6, -1, 0], a: [66, 172], b: [-66, -172] }, 1500, 1500, 300) },
    },
    bow: {
      name: 'Chair chest opener', group: 'posture', impact: 0, hold: true,
      how: 'Hands on a counter or the back of a sturdy chair. Walk your feet back, push the hips away and let your chest sink between your arms.',
      cues: ['Long arms, soft knees', 'Sink the chest, not the lower back', 'Sink a little more as you breathe out'],
      miss: 'Hanging into the lower back.', why: 'Loosens the upper back and shoulders after hours of sitting.',
      fig: { v: [-62, 104, 124, 114], key: 0, props: [['box', 44, 0, 5, 54], ['box', 44, 26, 28, 5], ['box', 67, 0, 5, 26]], frames: rep({ t: 74, hd: 72, n: [-6, -10, 0], a: [94, 90], b: [94, 90], x: -28 }, { t: 82, hd: 78, n: [-6, -10, 0], a: [104, 96], b: [104, 96], x: -28 }, 1500, 1500, 900) },
    },
    door: {
      name: 'Doorway chest stretch', group: 'posture', impact: 0, hold: true,
      how: 'Forearms on a door frame, elbows just below shoulder height. Take a small step through until you feel the front of your chest.',
      cues: ['Small step, no forcing', 'Ribs down', 'Shoulders away from the ears'],
      miss: 'Arching the lower back instead of opening the chest.', why: 'Opens the front of the shoulders, so the upper back can hold them in place.',
      fig: { v: V.stand, key: 1, props: [['wall', -14, 0, 6, 122]], frames: rep({ t: 0, n: [10, 2, 0], f: [-12, -18, 12], a: [-28, 172], x: 0, pin: 'n' }, { t: 9, n: [22, -8, 0], f: [-14, -26, 22], a: [-72, 176], x: 6, pin: 'n' }, 1500, 1500, 900) },
    },
    cobra: {
      name: 'Face-down chest lift', group: 'posture', impact: 0,
      how: 'Lie face down, arms by your sides, thumbs out. Squeeze the shoulder blades and lift your chest an inch or two (3 to 5 cm). Hold for three seconds.',
      cues: ['Look at the floor, long neck', 'Shoulder blades back and down', 'Toes stay on the floor'],
      miss: 'Cranking up with the lower back. Keep it small.', why: 'Builds the upper-back muscles that keep you tall when you are tired.',
      fig: { v: [-82, 66, 164, 76], key: 0, frames: rep({ t: 76, hd: 82, n: [-90, -90, 160], a: [-76, -78], pin: 'h', x: 4 }, { t: 89, hd: 89, n: [-90, -90, 160], a: [-88, -89], pin: 'h', x: 4 }, 900, 900, 400) },
    },
    row: {
      name: 'Backpack row', group: 'posture', impact: 0,
      variants: { none: { name: 'Backpack row', kit: 'bag' }, db: { name: 'Dumbbell row', kit: 'bell' }, gym: { name: 'Dumbbell row', kit: 'bell' } },
      how: 'Hinge forward with a flat back. Pull the weight to your ribs, pause, and lower it slowly. A backpack full of books works.',
      cues: ['Elbows go back, not out', 'Pause with the shoulder blades together', 'Back stays flat and still'],
      miss: 'Jerking the weight up with the back.', why: 'Strong upper-back muscles, the part jumping never trains.',
      fig: { v: V.stand, key: 0, kit: 'bag', frames: rep({ t: 62, hd: 56, n: [34, -18, 0], a: [-76, 20] }, { t: 62, hd: 56, n: [34, -18, 0], a: [2, 2] }, 1300, 700, 200) },
      figs: { bell: { v: V.stand, key: 0, kit: 'bell', frames: rep({ t: 62, hd: 56, n: [34, -18, 0], a: [-76, 20] }, { t: 62, hd: 56, n: [34, -18, 0], a: [2, 2] }, 1300, 700, 200) } },
    },
    birddog: {
      name: 'Bird dog', group: 'posture', impact: 0, sided: true,
      how: 'On hands and knees. Reach one arm forward and the opposite leg back, hold for three seconds, then come back.',
      cues: ['Hips level, like a table', 'Reach long, not high', 'Slow in, slow out'],
      miss: 'Tipping the hips open to lift the leg.', why: 'Teaches the back to stay still while the arms and legs move, which is what a jump asks of it.',
      fig: { v: [-78, 82, 156, 92], key: 1, frames: rep({ t: 76, hd: 72, n: [0, -90, 180], f: [0, -90, 180], a: [-14, 14], b: [-14, 14], pin: 'h', x: -10 }, { t: 76, hd: 76, n: [-88, -90, 100], f: [0, -90, 180], a: [-14, 14], b: [92, 92], pin: 'h', x: -10 }, 1100, 1100, 900) },
    },

    /* ===== rhythm: footprints, one shoe length = 1 ===== */
    r_inout: {
      name: 'In, in, out, out', group: 'rhythm', impact: 1, how: 'Two feet in the box, two feet out, one box forward each time. Tape, chalk or a ladder all work.',
      cues: ['Balls of the feet', 'Eyes up after the first pass', 'Arms keep running'], miss: 'Looking down the whole way.', why: 'Sets the beat your feet will use for everything else today.',
      feet: { tv: [-2.3, -3.6, 4.6, 4.6], view: [-3, -6.5, 6, 7.6], grid: 'M-1.05 .55H1.05M-1.05 -1.45H1.05M-1.05 -3.45H1.05M-1.05 -5.45H1.05M-1.05 .55V-5.45M1.05 .55V-5.45', steps: [['L', -.42, -.45], ['R', .42, -.45], ['L', -1.65, -.9, -8], ['R', 1.65, -.9, 8], ['L', -.42, -2.45], ['R', .42, -2.45], ['L', -1.65, -2.9, -8], ['R', 1.65, -2.9, 8], ['L', -.42, -4.45], ['R', .42, -4.45], ['L', -1.65, -4.9, -8], ['R', 1.65, -4.9, 8]] },
    },
    r_icky: {
      name: 'Icky shuffle', group: 'rhythm', impact: 1, how: 'In, in, out, switching sides as you climb. Three beats a box.',
      cues: ['Say it: in, in, out', 'Push off the outside foot', 'Hips stay low and level'], miss: 'Hopping. Keep it a quick step.', why: 'The outside-foot push here is the start of every cut.',
      feet: { tv: [-2.3, -3.6, 4.6, 4.6], view: [-3, -6.5, 6, 7.6], grid: 'M-1.05 .55H1.05M-1.05 -1.45H1.05M-1.05 -3.45H1.05M-1.05 -5.45H1.05M-1.05 .55V-5.45M1.05 .55V-5.45', steps: [['R', .42, -.35], ['L', -.42, -.6], ['R', 1.7, -1, 10], ['L', -.42, -2.35], ['R', .42, -2.6], ['L', -1.7, -3, -10], ['R', .42, -4.35], ['L', -.42, -4.6], ['R', 1.7, -5, 10]] },
    },
    r_lat: {
      name: 'Side in, in, back, back', group: 'rhythm', impact: 1, how: 'Face forward and travel sideways. Lead foot in, trail foot in, then both back out. Go both ways.',
      cues: ['Chest faces forward', 'Never click your heels', 'Same height the whole way'], miss: 'Bringing the feet together so you have to stand up.', why: 'Sideways rhythm for guarding, marking and jockeying.',
      feet: { tv: [0, -2, 4.4, 4.4], view: [-.7, -2.2, 8.6, 4.5], grid: 'M0 -1.5H7M0 .15H7M0 -1.5V.15M2.33 -1.5V.15M4.67 -1.5V.15M7 -1.5V.15', steps: [['R', 1.6, -.68], ['L', .72, -.68], ['R', 2.5, 1.05], ['L', 1.6, 1.05], ['R', 3.94, -.68], ['L', 3.06, -.68], ['R', 4.85, 1.05], ['L', 3.95, 1.05], ['R', 6.28, -.68], ['L', 5.4, -.68], ['R', 7.1, 1.05], ['L', 6.25, 1.05]] },
    },
    r_hip: {
      name: 'Hip turns', group: 'rhythm', impact: 1, how: 'Travel sideways, crossing one foot in front, then behind. Shoulders stay square, hips swivel.',
      cues: ['Turn from the hips, not the chest', 'Stay on the balls of the feet', 'Small steps, fast hips'], miss: 'Spinning the whole body.', why: 'Loose hips let you turn and run without losing a step.',
      feet: { tv: [-.2, -2, 4, 4], view: [-1, -2.2, 8.6, 4.5], grid: 'M-.6 0H7.4', steps: [['R', .5, 0, 0], ['L', 1.45, -.85, 28], ['R', 2.4, 0, 0], ['L', 3.2, .85, -24], ['R', 4.2, 0, 0], ['L', 5.15, -.85, 28], ['R', 6.1, 0, 0], ['L', 6.9, .85, -24]] },
    },
    r_cross: {
      name: 'Crossover start', group: 'rhythm', impact: 1, sided: true, how: 'From a ready stance, cross the far foot over and turn into a sprint. Three steps, then reset.',
      cues: ['Push off the near foot as you cross', 'Stay low through the turn', 'First step covers ground, not height'], miss: 'Taking a false step backward first.', why: 'The quickest way to chase someone who has gone past your shoulder.',
      feet: { tv: [-1.3, -2.5, 4.4, 4.4], view: [-1.6, -2.3, 8.6, 4.5], grid: 'M-1.1 1H1.7', labels: [[.3, 1.6, 'Ready stance'], [4.6, 1.6, 'Go']], steps: [['L', -.45, .1, -6, 0], ['R', 1.05, .1, 6, 0], ['L', 2.4, -.65, 58, 1], ['R', 4.1, -.1, 78, 2], ['L', 5.8, -.6, 86, 3]] },
    },

    /* ===== footwork on the spot: a shoe is about a foot long, so these are drawn at living room size ===== */
    r_vee: {
      name: 'V step', group: 'rhythm', impact: 1, how: 'Out, out, in, in. Step wide in front with one foot, then the other, and bring each one back. Swap the lead foot each set.',
      cues: ['Say it: out, out, in, in', 'Balls of the feet, hips low', 'Let the arms run'], miss: 'Landing flat and heavy.', why: 'Quick feet under steady hips, on a space the size of a doormat.',
      feet: { tv: [-2.6, -2.9, 5.2, 5.2], view: [-3.6, -3, 7.2, 5.4], grid: 'M-.5 1.1L-2.1 -2.5M.5 1.1L2.1 -2.5', steps: [['L', -1.6, -1.5, -14], ['R', 1.6, -1.5, 14], ['L', -.45, .9], ['R', .45, .9]] },
    },
    r_turn: {
      name: 'Quarter-turn hops', group: 'rhythm', impact: 1, how: 'Small two-foot hops in the middle of the floor. Turn to face each wall in turn, then go back the other way.',
      cues: ['Hips and feet turn together', 'Small and quiet', 'Land ready to go again'], miss: 'Winding up with the shoulders first.', why: 'Loose hips and quick feet for turning with someone.',
      feet: { tv: [-3, -3, 6, 6], view: [-4.2, -3.1, 8.4, 6.2], grid: 'M0 -.7V.7M-.7 0H.7', labels: [], steps: [['L', -.45, -1.75, 0, 0], ['R', .45, -1.75, 0, 0], ['L', 1.75, -.45, 90, 1], ['R', 1.75, .45, 90, 1], ['L', .45, 1.75, 180, 2], ['R', -.45, 1.75, 180, 2], ['L', -1.75, .45, 270, 3], ['R', -1.75, -.45, 270, 3]] },
    },
    c_stick: {
      name: 'One-step cut and stick', group: 'cut', impact: 2, sided: true, how: 'From a ready stance, take one hard step out at an angle and plant. Freeze for two seconds, then push back to the start.',
      cues: ['Foot lands flat, outside your hip', 'Knee over the middle toes', 'Freeze before you push back'], miss: 'Letting the knee fall in as you plant.', why: 'A cut is one hard plant. This is that plant without the run-up.',
      feet: { tv: [-1.6, -2.9, 5, 5], view: [-2.6, -2.9, 7.4, 5.4], grid: 'M1 .1L2.3 -.9', labels: [[-.05, 1.6, 'Ready'], [2.9, -2, 'Plant and hold']], steps: [['L', -.7, .4, -6, 0], ['R', .6, .4, 6, 0], ['R', 2.9, -1.1, 16, 1]] },
    },
    c_drop: {
      name: 'Drop step and stick', group: 'cut', impact: 1, sided: true, how: 'From a ready stance, open one hip and step back at an angle, as if someone is going past you. Sink, hold for a second and come back.',
      cues: ['Open the hip, never cross the feet', 'Stay low through the turn', 'Eyes stay up'], miss: 'Standing up as you turn.', why: 'The first move when someone drives at you or runs deep.',
      feet: { tv: [-1.7, -1.9, 5.2, 5.2], view: [-2.8, -1.9, 7.6, 5.6], grid: 'M1 .1L2.4 1.5', labels: [[-.05, -1.1, 'Ready'], [3, 3.1, 'Sink and hold']], steps: [['L', -.7, 0, -6, 0], ['R', .6, 0, 6, 0], ['R', 2.8, 1.9, 118, 1], ['L', 1, 1.7, 100, 2]] },
    },
    c_slide: {
      name: 'Short slide and stop', group: 'cut', impact: 1, sided: true, how: 'Stay low, slide two quick steps to one side, stop dead, then slide back.',
      cues: ['Hips low and level', 'Never click your heels', 'Stop on a flat foot'], miss: 'Bobbing up between steps.', why: 'Guarding, marking and jockeying, in the floor you have.',
      feet: { tv: [-1.8, -2.6, 5.2, 5.2], view: [-2, -2.2, 7.6, 4.6], grid: 'M-1.6 1H5.2', labels: [[-.5, 1.8, 'Ready'], [3.4, 1.8, 'Stop']], steps: [['L', -1.2, 0, 0, 0], ['R', .2, 0, 0, 0], ['R', 2, -.35, 0, 1], ['L', .8, -.35, 0, 2], ['R', 4, 0, 0, 3], ['L', 2.8, 0, 0, 4]] },
    },

    /* ===== cuts and stops ===== */
    f_brake: {
      name: 'Sprint and stop', group: 'cut', impact: 2, how: 'Sprint 10 yards, then stop dead inside three steps. Hold the stop for a second.',
      cues: ['Drop the hips as you brake', 'Feet flat, wide and staggered', 'Chest up at the stop'], miss: 'Braking on your toes with the hips high.', why: 'You can only cut as fast as you can stop.',
      field: { s: 'floor', view: [0, 0, 15, 9], still: .62, start: [1.6, 4.5, 90], cones: [[1.6, 2.6], [10, 2.6], [12.6, 2.6]], marks: [['box', 10, 3.1, 2.6, 2.8]], labels: [[5.8, 7.4, 'sprint 10 yd'], [11.3, 7.4, 'stop in 3 steps']], path: [{ m: 'run', to: [10, 4.5] }, { m: 'run', to: [12, 4.5], v: 2.9, plant: 'R' }, { m: 'wait', ms: 700 }] },
    },
    f_sg: {
      name: 'Shuffle to sprint', group: 'cut', impact: 1, sided: true, how: 'Shuffle 5 yards, then turn the hips and sprint 5 more the same way.',
      cues: ['Push from the trail leg', 'Stay low as you turn', 'No pause between the two'], miss: 'Standing up to start the sprint.', why: 'The moment a slide stops being fast enough.',
      field: { s: 'floor', view: [0, 0, 15, 9], still: .3, start: [2, 4.5, 0], cones: [[2, 6.6], [7, 6.6], [13, 6.6]], labels: [[4.5, 8, 'shuffle'], [10, 8, 'sprint']], path: [{ m: 'shuffle', to: [7, 4.5], face: 0, plant: 'L' }, { m: 'run', to: [13, 4.5] }] },
    },
    f_45: {
      name: '45-degree cut', group: 'cut', impact: 2, sided: true, how: 'Run at a cone, plant the outside foot and burst off at an angle.',
      cues: ['Plant wide, outside your hip', 'Chest points where you are going', 'Push, do not reach'], miss: 'Slowing to a jog before the cone.', why: 'The everyday cut in all of your sports.',
      field: { s: 'floor', view: [0, 0, 14, 10.5], still: .55, start: [5, 9.3, 0], cones: [[5.9, 4], [10.4, 1.2]], labels: [[2.6, 5.1, 'left foot'], [2.6, 5.8, 'plants']], path: [{ m: 'run', to: [5, 4.7], plant: 'L' }, { m: 'run', to: [9, 1.1] }] },
    },
    f_90: {
      name: '90-degree cut', group: 'cut', impact: 2, sided: true, how: 'Sprint 5 yards, take two short braking steps, plant and leave at a right angle.',
      cues: ['Brake on the step before the plant', 'Drop the hips into the turn', 'First step out is flat and long'], miss: 'Trying to do it all on one foot.', why: 'Sharp cuts are won on the step before the turn.',
      field: { s: 'floor', view: [0, 0, 14, 10.5], still: .5, start: [3, 9.3, 0], cones: [[2, 2.6], [12, 4.6]], marks: [['box', 2.1, 3.4, 1.8, 2]], labels: [[5.4, 5.7, 'brake here', 'start']], path: [{ m: 'run', to: [3, 5.4] }, { m: 'run', to: [3, 3.6], v: 3.2, plant: 'L' }, { m: 'run', to: [11.4, 3.4] }] },
    },
    f_505: {
      name: 'Turn and go back', group: 'cut', impact: 2, sided: true, how: 'Sprint 10 yards, plant, turn all the way around and sprint 5 back.',
      cues: ['Last three steps get lower and shorter', 'Plant foot turned in, knee over it', 'Look back before you turn'], miss: 'Rounding the turn into a U.', why: 'The hardest stop you will practice, and the heart of your shuttle test.',
      field: { s: 'floor', view: [0, 0, 15, 9], still: .45, start: [1.6, 3.7, 90], cones: [[1.6, 6.8], [7.2, 6.8], [12.4, 6.8]], labels: [[6.4, 2.4, '10 yd out'], [9.8, 8.1, '5 yd back']], path: [{ m: 'run', to: [10.2, 3.7] }, { m: 'run', to: [12, 4.2], v: 3, plant: 'R' }, { m: 'run', to: [6.8, 5.2] }] },
    },
    f_t: {
      name: 'T drill', group: 'cut', impact: 2, how: 'Sprint 10 yards up, shuffle 5 left, 10 right, 5 back to the middle, then backpedal home.',
      cues: ['Touch each cone low', 'Never cross your feet on the shuffle', 'Stay low to backpedal'], miss: 'Standing up at each change.', why: 'Every gear you use on defense in one run.',
      field: { s: 'floor', view: [0, 0, 16, 12], still: .34, start: [7.4, 11, 0], cones: [[8, 11.5], [8, 1.1], [2.4, 1.1], [13.6, 1.1]], path: [{ m: 'run', to: [7.4, 2.5] }, { m: 'shuffle', to: [2.6, 2.5], face: 0, plant: 'L' }, { m: 'shuffle', to: [13.4, 3.3], face: 0, plant: 'R' }, { m: 'shuffle', to: [8.6, 4.1], face: 0 }, { m: 'back', to: [8.6, 11] }] },
    },
    f_L: {
      name: 'L drill', group: 'cut', impact: 2, how: 'Out and back to the first cone, then around it, loop the far cone and come home.',
      cues: ['Lean into the curve', 'Tight to every cone', 'Inside arm stays short'], miss: 'Swinging wide on the loop.', why: 'Teaches you to hold speed through a bend.',
      field: { s: 'floor', view: [0, 0, 14, 10.5], still: .52, start: [3.4, 9.5, 0], cones: [[4, 9.7], [4, 4.7], [9.4, 4.7]], path: [{ m: 'run', to: [3.2, 5], plant: 'L' }, { m: 'run', to: [2.6, 9.2], plant: 'R' }, { m: 'curve', to: [4.4, 3.4], c: [2.2, 3.6] }, { m: 'run', to: [8.6, 6] }, { m: 'curve', to: [9.8, 3.5], c: [11.6, 6] }, { m: 'curve', to: [5, 3.9], c: [7.6, 2.6] }, { m: 'curve', to: [5, 9.4], c: [3.6, 6] }] },
    },
    f_box: {
      name: 'Box drill', group: 'cut', impact: 1, how: 'A 5-yard square: sprint up, shuffle across, backpedal down, shuffle home. Then go the other way.',
      cues: ['Sharp corners', 'Face the same way the whole time', 'Low hips on the backpedal'], miss: 'Rounding the corners.', why: 'Four movements, four changes, no equipment.',
      field: { s: 'floor', view: [0, 0, 14, 10.5], still: .32, start: [4.4, 8.4, 0], cones: [[3.8, 9], [3.8, 1.8], [10.2, 1.8], [10.2, 9]], path: [{ m: 'run', to: [4.4, 2.6], plant: 'L' }, { m: 'shuffle', to: [9.6, 2.6], face: 0, plant: 'R' }, { m: 'back', to: [9.6, 8.4], plant: 'R' }, { m: 'shuffle', to: [5.2, 8.4], face: 0 }] },
    },

    /* ===== basketball ===== */
    b_close: {
      name: 'Closeout', group: 'sport', sport: 'bball', impact: 2, sided: true, how: 'Sprint from the paint to a shooter, chop your steps, high hand, then slide to cut off the drive.',
      cues: ['Sprint the first two thirds', 'Short choppy steps, hips low', 'Slide on their first move'], miss: 'Flying past with your weight up.', why: 'Every kick-out pass asks for one.',
      field: { s: 'court', view: [0, 0, 16.67, 12.5], still: .42, start: [7.6, 4.4, 230], marks: [['foe', 2.3, 8.7, 50], ['ball', 3.3, 8.1]], path: [{ m: 'run', to: [4.9, 6.6] }, { m: 'run', to: [3.9, 7.3], v: 2.4, plant: 'L' }, { m: 'wait', ms: 260 }, { m: 'shuffle', to: [2.9, 3.4], face: 215 }] },
    },
    b_zig: {
      name: 'Zigzag slides', group: 'sport', sport: 'bball', impact: 1, how: 'Slide on a diagonal, drop-step at each corner and slide the other way, down the length of the court.',
      cues: ['Swing the back elbow to open the hips', 'Head stays level', 'Push, do not hop'], miss: 'Letting the feet come together.', why: 'Stay in front of the ball without fouling.',
      field: { s: 'court', view: [0, 0, 16.67, 15.67], still: .4, start: [2, 14.6, 180], cones: [[6.4, 11.4], [2, 8.4], [6.4, 5.4], [2, 2.4]], path: [{ m: 'shuffle', to: [5.8, 11.6], face: 200, plant: 'R' }, { m: 'shuffle', to: [2.6, 8.5], face: 160, plant: 'L' }, { m: 'shuffle', to: [5.8, 5.5], face: 200, plant: 'R' }, { m: 'shuffle', to: [2.6, 2.6], face: 160 }] },
    },
    b_lane: {
      name: 'Lane slides', group: 'sport', sport: 'bball', impact: 1, how: 'Slide side to side across the paint and touch each line. Count touches in 20 seconds.',
      cues: ['Wide base, low hips', 'Hands out', 'Push from the trail leg'], miss: 'Standing up when you get tired.', why: 'A simple count you can beat every week.',
      field: { s: 'court', view: [1.7, 0, 13.27, 9.95], still: .3, start: [6.4, 5.3, 180], path: [{ m: 'shuffle', to: [10.3, 5.1], face: 180, plant: 'L' }, { m: 'shuffle', to: [6.4, 3.9], face: 180, plant: 'R' }] },
    },
    b_hop: {
      name: 'Catch, plant, rise', group: 'sport', sport: 'bball', impact: 2, sided: true, how: 'Curl to the elbow, catch, land on two feet or one-two, and go straight up into a shot.',
      cues: ['Hips turn to the rim in the air', 'Feet down before you rise', 'Same jump every time'], miss: 'Drifting sideways on the shot.', why: 'Turns speed into a balanced jump.',
      field: { s: 'court', view: [0, 0, 16.67, 12.5], still: .6, start: [14.4, 5.2, 180], marks: [['mate', 5.4, 10.2, 70], ['ball', 6.4, 9.8]], path: [{ m: 'curve', to: [10.9, 7.2], c: [14, 9.4], plant: 'R' }, { m: 'wait', ms: 260, face: 335 }, { m: 'wait', ms: 620, jump: 1 }] },
    },
    b_euro: {
      name: 'Euro step', group: 'sport', sport: 'bball', impact: 2, sided: true, how: 'Drive at the defender, long step one way, long step the other, finish off one foot.',
      cues: ['First step sells it', 'Second step covers ground sideways', 'Keep the ball away from the reach'], miss: 'Two short steps in the same line.', why: 'Sideways push into a one-foot jump at speed.',
      field: { s: 'court', view: [1.7, 0, 13.27, 9.95], still: .55, start: [12.8, 8.8, 320], marks: [['foe', 9.5, 3.7, 150]], path: [{ m: 'run', to: [11.1, 5.4] }, { m: 'run', to: [11.1, 4], plant: 'R' }, { m: 'run', to: [8.7, 2.9], plant: 'L' }, { m: 'wait', ms: 620, jump: 1, face: 340 }] },
    },
    b_reb: {
      name: 'Box out, go twice', group: 'sport', sport: 'bball', impact: 3, contacts: 2, how: 'Turn, seal an imaginary opponent, jump for the ball, land and jump again at once.',
      cues: ['Feel them with your back', 'Two hands at the top', 'Second jump starts as you touch down'], miss: 'A long gather before the second jump.', why: 'A quick second jump wins loose rebounds.',
      field: { s: 'court', view: [1.7, 0, 13.27, 9.95], still: .5, start: [6.6, 5, 180], marks: [['foe', 6.4, 6.6, 10], ['ball', 9.6, 2.7]], path: [{ m: 'wait', ms: 350, face: 180 }, { m: 'wait', ms: 350, face: 0 }, { m: 'run', to: [8.9, 3.4], plant: 'R' }, { m: 'wait', ms: 560, jump: 1 }, { m: 'wait', ms: 560, jump: 1 }] },
    },
    b_drop: {
      name: 'Drop step finish', group: 'sport', sport: 'bball', impact: 2, sided: true, how: 'Back to the rim on the block. Swing one foot toward the baseline, square up, jump off two feet.',
      cues: ['Low before you turn', 'Big step, chest to the rim', 'Power up off both feet'], miss: 'Turning on your toes and floating away.', why: 'Hip turn and two-foot power in a tight space.',
      field: { s: 'court', view: [3.4, 0, 9.87, 7.4], still: .6, start: [11.3, 3.6, 140], marks: [['foe', 10.2, 3.1, 120]], path: [{ m: 'wait', ms: 350 }, { m: 'curve', to: [9.7, 1.7], c: [11.4, 1.5], v: 3.4, plant: 'L' }, { m: 'wait', ms: 620, jump: 1, face: 280 }] },
    },

    /* ===== American football ===== */
    a_w: {
      name: 'Backpedal and break', group: 'sport', sport: 'afb', impact: 2, how: 'Backpedal on an angle, plant, drive forward. Repeat to draw a zigzag.',
      cues: ['Chest over toes in the backpedal', 'Plant under your hips, not behind', 'Break downhill, no extra steps'], miss: 'Sitting back on the heels.', why: 'Defensive backs live on this change of gear.',
      field: { s: 'turf', view: [0, 0, 16, 12], still: .3, start: [1.6, 10, 180], cones: [[1.6, 11.2], [4.4, 2.4], [7.4, 11.2], [10.2, 2.4], [13.2, 11.2]], path: [{ m: 'back', to: [4.4, 3.6], face: 180, plant: 'R' }, { m: 'run', to: [7.4, 10], plant: 'L' }, { m: 'back', to: [10.2, 3.6], face: 180, plant: 'R' }, { m: 'run', to: [13.2, 10] }] },
    },
    a_slant: {
      name: 'Slant break', group: 'sport', sport: 'afb', impact: 2, sided: true, how: 'Three hard steps upfield, plant the outside foot, break in at 45 degrees.',
      cues: ['Three steps look like a go route', 'Sink on the third', 'Snap the head and hands around'], miss: 'Leaning in before the plant and tipping it off.', why: 'Separation comes from the plant, not the run.',
      field: { s: 'turf', view: [0, 0, 16, 12], still: .5, start: [3.6, 11, 0], marks: [['foe', 3.8, 4.6, 180], ['ball', 12.6, 3.4]], path: [{ m: 'run', to: [3.6, 7.4], plant: 'L' }, { m: 'run', to: [11.4, 3.4] }] },
    },
    a_out: {
      name: '10-yard out', group: 'sport', sport: 'afb', impact: 2, sided: true, how: 'Sprint 10 yards, sink, plant the inside foot and break flat to the sideline.',
      cues: ['Drop the hips over two steps', 'Break flat or come back slightly', 'Eyes to the ball right away'], miss: 'Drifting upfield out of the break.', why: 'Full-speed braking on a deadline.',
      field: { s: 'turf', view: [0, 0, 20, 15], still: .5, start: [6, 13.6, 0], cones: [[4.6, 3.4]], marks: [['ball', 17.6, 4.8]], path: [{ m: 'run', to: [6, 5.6] }, { m: 'run', to: [6, 3.6], v: 3.4, plant: 'L' }, { m: 'run', to: [16, 4.2] }] },
    },
    a_hip: {
      name: 'Open the hips and run', group: 'sport', sport: 'afb', impact: 1, sided: true, how: 'Backpedal 5 yards, open the hips and sprint to run with a deep route.',
      cues: ['Throw the elbow to turn the hips', 'First step gains depth', 'Stay low as you turn'], miss: 'Spinning in place.', why: 'The half second that decides deep coverage.',
      field: { s: 'turf', view: [0, 0, 16, 12], still: .3, start: [6, 10.6, 180], marks: [['foe', 7.8, 11, 0]], path: [{ m: 'back', to: [6, 6], face: 180, plant: 'L' }, { m: 'curve', to: [9.6, 1], c: [6.3, 3.6] }] },
    },
    a_high: {
      name: 'High-point catch', group: 'sport', sport: 'afb', impact: 3, contacts: 2, how: 'Run under an imaginary deep ball, time the jump and catch it at full stretch.',
      cues: ['Small steps to time it', 'Go up before it comes down', 'Arms late, hands strong'], miss: 'Waiting underneath it.', why: 'Your run-up jump, with a job to do.',
      field: { s: 'turf', view: [0, 0, 16, 12], still: .62, start: [3.6, 11, 0], marks: [['foe', 10.2, 4.4, 20], ['ball', 8.9, 2]], path: [{ m: 'curve', to: [7.8, 3.2], c: [3.6, 5] }, { m: 'wait', ms: 120, face: 180 }, { m: 'wait', ms: 700, jump: 1 }] },
    },

    /* ===== soccer ===== */
    s_jock: {
      name: 'Jockey and step in', group: 'sport', sport: 'soc', impact: 1, how: 'Side-on, retreat at an angle, switch sides, then step in to win the ball.',
      cues: ['Half-turned, never square', 'Small steps, low hips', 'Step in on their heavy touch'], miss: 'Standing flat, so one touch beats you.', why: 'Slows an attacker without diving in.',
      field: { s: 'pitch', view: [0, 0, 16, 12], still: .3, start: [7, 9, 200], marks: [['foe', 7.8, 11, 0], ['ball', 7.8, 9.9]], path: [{ m: 'shuffle', to: [5, 6.4], face: 160, plant: 'L' }, { m: 'shuffle', to: [9, 3.6], face: 200, plant: 'R' }, { m: 'run', to: [8.2, 6.2], plant: 'R' }] },
    },
    s_curve: {
      name: 'Curved sprint', group: 'sport', sport: 'soc', impact: 1, sided: true, how: 'Sprint a long arc around cones and lean into it. Go both ways.',
      cues: ['Whole body leans, not just the shoulders', 'Outside foot pushes', 'Eyes up the arc'], miss: 'Running a set of straight lines.', why: 'Runs in behind bend. Practice holding speed while you lean.',
      field: { s: 'pitch', view: [0, 0, 16, 12], still: .45, start: [2, 11, 0], cones: [[4, 6.4], [6.6, 4.2], [10, 3.2]], path: [{ m: 'curve', to: [14, 2], c: [2.4, 2] }] },
    },
    s_inout: {
      name: 'Check away, then show', group: 'sport', sport: 'soc', impact: 2, sided: true, how: 'Jog away from the ball, plant hard and sprint back to receive it.',
      cues: ['Make the first run believable', 'Plant, then two explosive steps', 'Open your body as you arrive'], miss: 'One speed the whole way.', why: 'Makes the yard you need to turn.',
      field: { s: 'pitch', view: [0, 0, 16, 12], still: .55, start: [9, 6.4, 40], marks: [['mate', 2.6, 10.6, 50], ['ball', 3.6, 10], ['foe', 10.6, 6, 220]], path: [{ m: 'jog', to: [12.4, 2.6], plant: 'R' }, { m: 'run', to: [6.4, 9.2], c: [10.6, 5.6] }] },
    },
    s_head: {
      name: 'Run-up header', group: 'sport', sport: 'soc', impact: 3, contacts: 2, how: 'Curve in, take off from one foot and head an imaginary cross at the top of the jump. No ball needed.',
      cues: ['Last step is long and fast', 'Drive the free knee', 'Meet it, do not wait for it'], miss: 'Jumping early and heading it on the way down.', why: 'A one-foot run-up jump with timing.',
      field: { s: 'pitch', goal: true, view: [1, -1.2, 16, 12], still: .62, start: [13.4, 9.6, 320], marks: [['mate', 3.4, 7.4, 70], ['ball', 8.8, 4]], path: [{ m: 'curve', to: [9.8, 4.8], c: [12.8, 6] }, { m: 'wait', ms: 700, jump: 1, face: 340 }] },
    },

    /* ===== ultimate ===== */
    u_under: {
      name: 'Deep, then under', group: 'sport', sport: 'ult', impact: 2, sided: true, how: 'Sell a deep cut for five hard steps, plant and sprint back under for the disc.',
      cues: ['Sprint the fake', 'Plant with the hips low', 'Run through the catch'], miss: 'A lazy fake. If it is not fast, nobody bites.', why: 'The basic cut of every stack offense.',
      field: { s: 'field', side: 'M19 0V15', view: [0, 0, 20, 15], still: .55, start: [9.4, 6.6, 0], marks: [['mate', 9.4, 13.6, 0], ['ball', 10.5, 13], ['foe', 11, 6, 200], ['mate', 9.4, 8.4, 180], ['mate', 9.4, 10, 180]], labels: [[16.6, 11.6, 'open side']], path: [{ m: 'run', to: [11.8, 1.6], plant: 'R' }, { m: 'run', to: [15.8, 10] }] },
    },
    u_clear: {
      name: 'Cut, then clear', group: 'sport', sport: 'ult', impact: 2, how: 'Cut under, get looked off, then turn and clear hard to the back of the stack.',
      cues: ['Clear at full speed', 'Turn away from the thrower', 'Leave the lane, do not cross it'], miss: 'Jogging out and clogging the lane.', why: 'Repeat sprints with a sharp turn in the middle.',
      field: { s: 'field', side: 'M19 0V15', view: [0, 0, 20, 15], still: .55, start: [9.4, 5.4, 0], marks: [['mate', 9.4, 13.6, 0], ['ball', 10.5, 13], ['mate', 9.4, 7.4, 180], ['mate', 9.4, 9.2, 180]], path: [{ m: 'run', to: [15.6, 9.6], plant: 'R' }, { m: 'curve', to: [15.4, 2.4], c: [18.4, 6] }, { m: 'curve', to: [10.2, 2.6], c: [12.6, .6] }] },
    },
    u_mark: {
      name: 'Mark shuffle', group: 'sport', sport: 'ult', impact: 1, how: 'An arm’s length off a thrower, shuffle to take away the around, recover, take away the inside.',
      cues: ['Move your feet before your hands', 'Weight on the balls of your feet', 'Small steps, wide arms'], miss: 'Lunging with one leg and getting stuck.', why: 'Good marks are won with feet, not reach.',
      field: { s: 'field', view: [0, 0, 12, 9], still: .3, start: [6, 4, 180], marks: [['foe', 6, 6.4, 0], ['ball', 7.1, 5.8]], labels: [[2.4, 7.4, 'around'], [9.8, 7.4, 'inside']], path: [{ m: 'shuffle', to: [3.6, 4.9], c: [4.6, 4], face: 150, plant: 'R' }, { m: 'shuffle', to: [8.4, 4.9], c: [6, 2.6], face: 210, plant: 'L' }, { m: 'shuffle', to: [6.4, 4], c: [7.4, 4], face: 180 }] },
    },
    u_upline: {
      name: 'Up-line cut', group: 'sport', sport: 'ult', impact: 2, sided: true, how: 'Step back as if for a reset, plant, then sprint past the thrower up the sideline.',
      cues: ['Freeze the defender with the first step', 'Explode off the back foot', 'Catch it and get your head up'], miss: 'Rounding the cut so the defender recovers.', why: 'The handler cut that breaks defenses.',
      field: { s: 'field', side: 'M1 0V15', view: [0, 0, 20, 15], still: .55, start: [9.6, 10.6, 270], marks: [['mate', 4.6, 11.4, 0], ['ball', 5.7, 10.8], ['foe', 9, 9, 180]], path: [{ m: 'run', to: [11.8, 12], plant: 'R' }, { m: 'curve', to: [3, 4], c: [4.6, 9] }] },
    },
    u_sky: {
      name: 'Read and sky', group: 'sport', sport: 'ult', impact: 3, contacts: 2, how: 'Run under a floating disc, slow your feet, time the jump and take it as high as you can reach.',
      cues: ['Get under it, then attack it', 'Two quick steps into the jump', 'Catch at the top, not on the way down'], miss: 'Drifting under it and jumping late.', why: 'Your best jump, at the moment it matters.',
      field: { s: 'field', view: [0, 0, 16, 12], still: .62, start: [3, 10.6, 30], marks: [['foe', 10.8, 5, 330], ['ball', 9.2, 2.6]], path: [{ m: 'curve', to: [8.4, 4], c: [4, 5] }, { m: 'wait', ms: 150, face: 180 }, { m: 'wait', ms: 700, jump: 1 }] },
    },

    /* ===== reaction and testing ===== */
    react: {
      name: 'Reaction calls', group: 'react', impact: 1, how: 'Ready stance. The screen flashes and calls a move. Go, then get back to the middle before the next one.',
      cues: ['Feet alive between calls', 'Move on the call, not before', 'Return to the same spot'], miss: 'Guessing. Wait for it.', why: 'Games never tell you which way to cut in advance.',
      field: { s: 'floor', view: [0, 0, 14, 10.5], still: .2, start: [7, 5.25, 0], labels: [[2, 5.4, 'left'], [12, 5.4, 'right'], [7, 1.2, 'up'], [7, 10, 'back']], path: [{ m: 'shuffle', to: [3.6, 5.25], face: 0, plant: 'L' }, { m: 'shuffle', to: [7, 5.25], face: 0 }, { m: 'run', to: [7, 2.2], plant: 'R' }, { m: 'back', to: [7, 5.25] }, { m: 'shuffle', to: [10.4, 5.25], face: 0, plant: 'R' }, { m: 'shuffle', to: [7, 5.25], face: 0 }, { m: 'back', to: [7, 8.4] }] },
    },
    shut: {
      name: 'Shuttle runs', group: 'cut', impact: 2, sided: true, how: 'From the middle line, sprint 5 yards right, 10 left, 5 back through the middle. Touch each line.',
      cues: ['First step crosses over', 'Touch with the hand on the turn side', 'Run through the finish'], miss: 'Stopping at the middle line.', why: 'The same run you get timed on.',
      field: { s: 'floor', view: [0, 0, 15, 9], still: .3, start: [7.5, 4, 90], cones: [[2.5, 1.8], [7.5, 1.8], [12.5, 1.8], [2.5, 7.4], [7.5, 7.4], [12.5, 7.4]], labels: [[5, 8.6, '5 yd'], [10, 8.6, '5 yd']], path: [{ m: 'run', to: [12.1, 3.5], plant: 'R' }, { m: 'run', to: [2.9, 4.6], plant: 'L' }, { m: 'run', to: [8.6, 5.8] }] },
    },
    warm: {
      name: 'Warm-up', group: 'warm', impact: 1, how: 'Seven minutes, from easy to quick. Finish with three jumps that build up.',
      cues: [], miss: '', why: 'In soccer trials, a proper warm-up routine cut injuries by about 30%.',
      fig: null,
      // [what, how much, skip it when this is sore ('all' for any soreness), what to do instead]
      steps: [['Easy jog or skips', '2 min', '', 'Easy walk or spin'], ['Knee-to-wall rocks', '10 each side', 'ankle'], ['Leg swings, front and side', '10 each way', 'hip'], ['Squat, then reach overhead', '8'], ['Lunge with a turn', '5 each side', 'knee'], ['Shuffle and backpedal', '2 trips each'], ['Three jumps: 60%, 75%, 90%', '3', 'all']],
      // Indoors: the same idea without the running. The last column stands in when it has to be quiet, and '' drops the row.
      room: [['March, then jog on the spot', '2 min', '', 'March on the spot', 'March on the spot'], ['Knee-to-wall rocks', '10 each side', 'ankle'], ['Leg swings, one hand on a wall', '10 each way', 'hip'], ['Squat, then reach overhead', '8'], ['Lunge with a turn', '5 each side', 'knee'], ['Two side steps each way, low hips', '10'], ['Low hops, then three jumps that build up', '10 and 3', 'all', '', '']],
    },
  };
  // Everything that can be done on about 6 by 6 feet (2 by 2 m) of floor, and what it asks of the ceiling and the neighbours.
  const ROOM = {
    up: ['cmj'], head: ['psj', 'hipjump', 'twice', 'stepj', 'loadj'], hop: ['snap', 'pogo', 'line', 'slpogo', 'skater', 'r_inout', 'r_vee', 'r_turn'],
    still: ['toes', 'c_stick', 'c_drop', 'c_slide', 'react', 'squat', 'split', 'rfess', 'slsq', 'hinge', 'bridge', 'nordic', 'slide', 'calf', 'soleus', 'tib', 'iso', 'calfiso', 'cope', 'sidepl', 'deadbug', 'ankle', 'mob', 'breath', 'easy', 'chintuck', 'angel', 'bow', 'door', 'cobra', 'row', 'birddog'],
  };
  EX.warm.fig = EX.skip.fig;
  for (const [need, ids] of Object.entries(ROOM)) for (const id of ids) EX[id].room = need;
  for (const [id, e] of Object.entries(EX)) { e.id = id; e.contacts = e.contacts || 0; e.impact = e.impact || 0; }

  // The version of a lift that fits the kit someone has.
  function pick(id, eq = 'none') {
    const e = EX[id]; if (!e) return null;
    const v = e.variants && e.variants[eq] ? e.variants[eq] : null, kit = v ? v.kit : e.bell && eq !== 'none' ? 'bell' : null;
    return { ...e, name: v ? v.name : e.name, sided: v && v.sided != null ? v.sided : e.sided, fig: kit && e.figs && e.figs[kit] ? e.figs[kit] : kit && e.fig ? { ...e.fig, kit } : e.fig, loaded: !!(e.lift && (kit || eq !== 'none')) };
  }

  const GROUPS = {
    rhythm: 'Rhythm', cut: 'Stops and cuts', sport: 'Sport footwork', react: 'Reaction', land: 'Landing', spring: 'Spring', power: 'Power', approach: 'Run-up',
    legs: 'Leg strength', back: 'Hips and hamstrings', calf: 'Calves and shins', core: 'Core', hold: 'Tendon holds', posture: 'Posture', mob: 'Mobility', rec: 'Recovery', warm: 'Warm-up',
  };

  /* ---------- reaction calls: what the screen shows and says ---------- */
  const CALLS = {
    any: [['left', 'Left'], ['right', 'Right'], ['up', 'Forward'], ['down', 'Back'], ['jump', 'Jump']],
    bball: [['left', 'Slide left'], ['right', 'Slide right'], ['up', 'Close out'], ['down', 'Drop'], ['jump', 'Board']],
    afb: [['left', 'Break left'], ['right', 'Break right'], ['up', 'Drive'], ['down', 'Turn and run'], ['jump', 'Ball']],
    soc: [['left', 'Left'], ['right', 'Right'], ['up', 'Press'], ['down', 'Drop'], ['jump', 'Header']],
    ult: [['left', 'Around'], ['right', 'Inside'], ['up', 'Under'], ['down', 'Deep'], ['jump', 'Sky']],
  };

  /* ---------- tests ---------- */
  const TESTS = {
    jump: {
      name: 'Standing jump', unit: 'len', trials: 3, core: true, pic: 'cmj', better: 'up', methods: ['video', 'wall', 'manual'], area: 'Jump',
      blurb: 'Straight up, no steps. Your main number.',
      how: ['Warm up first. Take a minute between jumps.', 'Dip and swing your arms, no steps. Land with straight legs, the same way you left.', 'Do three. The coach tracks the average, because one lucky jump hides real progress.'],
    },
    appr: {
      name: 'Run-up jump', unit: 'len', trials: 3, core: true, pic: 'appr', better: 'up', methods: ['wall', 'video', 'manual'], area: 'Jump',
      blurb: 'Three or four steps, then up. The one you use in games.',
      how: ['Pick a run-up of three or four steps and keep it the same every time.', 'Touch as high as you can on a wall, backboard or tree.', 'Do three with a full rest between.'],
    },
    shuttle: {
      name: '5-10-5 shuttle', unit: 's', trials: 4, core: true, pic: 'shut', better: 'down', methods: ['watch', 'video', 'manual'], area: 'Footwork',
      blurb: 'Two hard turns in 20 yards. Your main footwork number.',
      how: ['Three lines, 5 yards apart. Start on the middle one.', 'Sprint 5 to one side, touch the line, 10 the other way, touch, then 5 back through the middle.', 'Do two starting right and two starting left, with two minutes between.'],
    },
    hop: {
      name: 'One-leg hop', unit: 'dist', sided: true, trials: 3, core: true, pic: 'slpogo', better: 'up', area: 'Footwork',
      blurb: 'How far each leg hops. Shows any left and right gap.',
      how: ['Stand on one leg, toes on a line. Hop forward as far as you can.', 'Land on the same leg and hold still for two seconds, or it does not count.', 'Measure from the line to your heel. Three each side.'],
    },
    rsi: {
      name: 'Bounce', unit: 'rsi', trials: 3, pic: 'depth', better: 'up', methods: ['video'], area: 'Jump',
      blurb: 'How fast you turn a landing into a jump.',
      how: ['Film from the side at floor height. Step off a 12 in (30 cm) step.', 'Touch the floor and jump as high as you can, as fast as you can.', 'Mark three moments: first touch, leaving the floor, landing.'],
    },
    broad: {
      name: 'Broad jump', unit: 'dist', trials: 3, pic: 'broad', better: 'up', area: 'Jump',
      blurb: 'All you need is a tape measure.',
      how: ['Toes on a line. Swing your arms and jump as far forward as you can.', 'Stick the landing on two feet.', 'Measure from the line to the nearest heel.'],
    },
    ankle: {
      name: 'Knee to wall', unit: 'small', sided: true, trials: 1, pic: 'ankle', better: 'up', area: 'Footwork',
      label: 'Big toe to wall', blurb: 'How far your ankles bend. Stiff ankles cost you height and balance.',
      how: ['Face a wall in socks. Touch the wall with your knee while the heel stays flat.', 'Slide the foot back until you can only just touch it.', 'Measure from your big toe to the wall. Do both sides.'],
    },
    ear: {
      name: 'Ear to wall', unit: 'small', trials: 3, pic: 'chintuck', better: 'down', area: 'Posture',
      label: 'Ear to wall', blurb: 'How far your head sits in front of your back. Smaller is taller.',
      how: ['Stand tall, heels, hips and upper back on a wall. Look straight ahead with your chin level.', 'Hold a ruler flat out from the wall beside your ear. Pinch it at the small flap in front of the ear hole.', 'Read it and do three. Stand the way you naturally stand tall, without forcing the chin back.'],
    },
    hrr: {
      name: 'Heart rate recovery', unit: 'bpm', trials: 1, pic: 'easy', better: 'up', area: 'Health',
      blurb: 'How many beats your heart drops in one minute after hard work.',
      how: ['Go hard for three minutes: line hops, stairs or shuttles.', 'Stop and read your heart rate right away, from a watch or by tapping your pulse.', 'Stand still for 60 seconds and read it again. Use the same effort each time.'],
    },
  };

  const SOURCES = [
    ['Jump training works', 'Across 26 studies, jump training raised standing jump height by about 7 to 9%.', 'Markovic 2007', 'https://pubmed.ncbi.nlm.nih.gov/17347316/'],
    ['How much to do', 'Programs over 10 weeks, with more than 20 sessions and 50 jumps a session, gave the best odds of larger gains.', 'de Villarreal 2009, 56 studies', 'https://pubmed.ncbi.nlm.nih.gov/19197203/'],
    ['Lifting plus jumping', 'Mixing strength with jumps gives similar short-term power and more strength than jumps alone.', 'Wang 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9889940/'],
    ['Phone video measures jumps', 'Jump height from phone video matched lab equipment closely across 21 studies.', 'Gençoğlu 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10656545'],
    ['Film at 240 frames', 'Height error was about 0.7% at 240 frames a second and 1.4% at 120.', 'Pueo 2023', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10108745/'],
    ['Average three jumps', 'The smallest change you can trust was 5% using the average of three jumps, and 10% using the best one.', 'Venegas-Carro 2022, 17 adults', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9696873'],
    ['Stop before you speed up', 'Braking skill comes first in change-of-direction training.', 'McBurnie 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8761154'],
    ['The pain rule', 'Pain up to 5 out of 10 is allowed in tendon rehab if it settles by the next morning.', 'Sprague 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7905015'],
    ['Holds for sore knees', 'Heavy steady holds eased knee tendon pain for at least 45 minutes.', 'Rio 2015', 'https://pubmed.ncbi.nlm.nih.gov/25979840/'],
    ['Left and right balance', '93% of uninjured people hop at least 85% as far on one leg as the other, and 81% top 90%.', 'Davies 2020, review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7018781'],
    ['Sleep and speed', 'Eleven Stanford basketball players slept about 8.5 hours a night. Sprints got 0.7 s faster over 282 feet and free throws rose 9%.', 'Mah 2011', 'https://pubmed.ncbi.nlm.nih.gov/21731144/'],
    ['HRV', 'A 7-day average against your own range is the usual way to read it. The edge from training by HRV is small.', 'Australian Institute of Sport', 'https://www.ais.gov.au/__data/assets/pdf_file/0013/1130260/HRV-BPG_FINAL.pdf'],
    ['Training load', 'Effort out of 10 times minutes is a well-tested way to add up training.', 'Haddad 2017', 'https://www.frontiersin.org/articles/10.3389/fnins.2017.00612/full'],
    ['Warming up', 'The FIFA 11+ warm-up cut soccer injuries by about 30%.', 'Sadigursky 2017', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5704377'],
    ['Run-up jumps', 'NBA combine guards who were drafted jumped 76.5 cm standing and 91.9 cm with a run-up.', 'NBA combine 2000 to 2018', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6820507/'],
    ['Ankle range', 'Healthy young adults averaged about 10 cm on the knee-to-wall test.', 'Small study, 20 people', 'https://pubmed.ncbi.nlm.nih.gov/28108266/'],
    ['Posture can change', 'Exercise programs moved forward heads, rounded shoulders and rounded upper backs toward upright. Programs in the review ran as long as an hour, three to five days a week, so expect slower change from short sessions.', 'Review, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10832142'],
    ['No perfect posture', 'There is no single correct posture, and little proof that sitting or standing a certain way prevents back pain.', 'Slater 2019', 'https://pubmed.ncbi.nlm.nih.gov/31366294/'],
    ['Hips, trunk and jumping', 'Eight weeks of hip and stomach strength, twice a week, came with a more level pelvis and higher jumps. It was a small study of 19 people.', 'J Sports Med Phys Fitness 2023', 'https://dx.doi.org/10.23736/s0022-4707.23.15171-1'],
    ['Ear to wall', 'In 63 healthy adults aged 18 to 34, the same tester got close to the same number each time.', 'Shipe 2013', 'https://informahealthcare.com/doi/full/10.3109/09593985.2012.727528'],
  ];

  return { SPORTS, EX, pick, GROUPS, CALLS, TESTS, SOURCES };
});
