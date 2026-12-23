// Draws the game: a WebGL scene for the world and a flat canvas on top for numbers and labels.
import * as THREE from '../vendor/three.module.min.js';
import { LANES, SHOWN, slot, WEAPONS } from './sim.js';

const P = Math.PI, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(), tint = new THREE.Color();
const box = (...a) => new THREE.BoxGeometry(...a), ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h), tube = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
// Joins simple shapes into one coloured shape: [geometry, colour, x, y, z, rotX, rotY, rotZ, sx, sy, sz]
function build(parts) {
  const pos = [], nor = [], col = [];
  for (const [g, c, x = 0, y = 0, z = 0, a = 0, b = 0, d = 0, sx = 1, sy = 1, sz = 1] of parts) {
    const n = g.toNonIndexed(); n.applyMatrix4(m4.compose(v3.set(x, y, z), q.setFromEuler(eu.set(a, b, d)), one.set(sx, sy, sz)));
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); tint.set(c); for (let i = 0; i < n.attributes.position.count; i++) col.push(tint.r, tint.g, tint.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const paint = () => new THREE.MeshLambertMaterial({ vertexColors: true });

const BLUE = '#1f7bff', DEEP = '#0f4fc4', SKIN = '#ffc793', STEEL = '#39424f';
const soldier = (BLUE, HAT, BRIM) => build([[tube(0.17, 0.21, 0.42), BLUE, 0, 0.5], [box(0.28, 0.3, 0.14), '#12408f', 0, 0.54, 0.2], [ball(0.17), SKIN, 0, 0.86], [ball(0.2, 12, 6), HAT, 0, 0.92, 0, 0, 0, 0, 1, 0.8, 1], [tube(0.24, 0.24, 0.04), BRIM, 0, 0.87],
  [box(0.1, 0.1, 0.34), BLUE, 0.2, 0.6, -0.14], [box(0.1, 0.1, 0.28), BLUE, -0.15, 0.58, -0.18, 0, -0.5]]);
const guns = [
  build([[box(0.07, 0.1, 0.62), STEEL, 0.12, 0.6, -0.42]]),
  build([[box(0.08, 0.12, 0.46), '#2c333d', 0.12, 0.6, -0.36], [box(0.05, 0.2, 0.07), '#ffb21c', 0.12, 0.48, -0.36]]),
  build([[tube(0.06, 0.06, 0.66, 8), '#7a4a26', 0.12, 0.6, -0.42, P / 2], [box(0.1, 0.09, 0.2), STEEL, 0.12, 0.58, -0.55]]),
  build([[tube(0.1, 0.1, 0.62, 6), '#8d99a8', 0.12, 0.6, -0.46, P / 2], [tube(0.13, 0.13, 0.12, 10), '#ff8a1c', 0.12, 0.6, -0.3, P / 2]]),
  build([[tube(0.11, 0.11, 0.85, 8), '#3e7d4d', 0.16, 0.78, -0.25, P / 2], [cone(0.1, 0.2), '#ff4632', 0.16, 0.78, -0.75, -P / 2]]),
  build([[box(0.12, 0.14, 0.6), '#f2f5fa', 0.12, 0.6, -0.4], [box(0.05, 0.05, 0.66), '#28f0ff', 0.12, 0.69, -0.42]]),
];
const leg = c => build([[box(0.13, 0.34, 0.15), c, 0, -0.15], [box(0.14, 0.09, 0.22), '#20242c', 0, -0.3, -0.03]]);
const RED = '#e8322e', DARK = '#a3161c';
const mob = build([[tube(0.17, 0.24, 0.44), RED, 0, 0.5], [ball(0.24), RED, 0, 0.9, 0.03], [cone(0.07, 0.22), '#fff0d0', -0.17, 1.13, 0, 0, 0, 0.45], [cone(0.07, 0.22), '#fff0d0', 0.17, 1.13, 0, 0, 0, -0.45],
  [ball(0.07, 6, 5), '#ffffff', -0.09, 0.95, 0.22], [ball(0.07, 6, 5), '#ffffff', 0.09, 0.95, 0.22], [ball(0.035, 5, 4), '#111111', -0.08, 0.94, 0.28], [ball(0.035, 5, 4), '#111111', 0.08, 0.94, 0.28], [box(0.18, 0.05, 0.04), '#5b0a10', 0, 0.8, 0.24],
  [box(0.1, 0.1, 0.42), DARK, -0.24, 0.62, 0.2], [box(0.1, 0.1, 0.42), DARK, 0.24, 0.62, 0.2]]);
const LOOKS = [ // the three bosses: skin, dark, horn
  ['#8c46d8', '#5b2499', '#ffe9b8'], ['#2fa84f', '#176b34', '#fff3c4'], ['#ff7a1c', '#a83c0c', '#ececf2']];
const THEMES = [
  { sky: '#8fdcff', side: '#1aa7d8', road: '#6d7584', prop: 'palm' }, { sky: '#ffd9a0', side: '#e9b264', road: '#8a7566', prop: 'cactus' },
  { sky: '#dff1ff', side: '#f4faff', road: '#71809a', prop: 'pine' }, { sky: '#4b2a63', side: '#7d2f45', road: '#5b4b69', prop: 'crystal' }];
const PROPS = {
  palm: [[tube(2.1, 2.6, 0.7), '#f7dd9a', 0, 0.1], [tube(0.16, 0.26, 3.2, 7), '#9a6a3a', 0, 2, 0, 0, 0, 0.12], ...[0, 1, 2, 3, 4, 5].map(i => [ball(1, 6, 4), i % 2 ? '#2fae4e' : '#46c95f', Math.cos(i * 1.05) * 0.95 - 0.2, 3.45, Math.sin(i * 1.05) * 0.95, 0, -i * 1.05, -0.35, 1.1, 0.12, 0.34])],
  cactus: [[tube(0.4, 0.45, 2.8, 8), '#3f9a4d', 0, 1.4], [ball(0.4), '#3f9a4d', 0, 2.8], [tube(0.22, 0.22, 0.9, 7), '#52b05f', 0.7, 1.5, 0, 0, 0, P / 2], [tube(0.22, 0.22, 1, 7), '#52b05f', 1.1, 1.95], [ball(0.8, 6, 5), '#c98343', -1.5, 0.1, 0.6]],
  pine: [[tube(0.2, 0.25, 0.8, 6), '#7a5236', 0, 0.4], [cone(1.3, 1.7), '#2d7d63', 0, 1.5], [cone(1, 1.5), '#3a9276', 0, 2.5], [cone(0.65, 1.3), '#f4faff', 0, 3.4]],
  crystal: [[cone(0.6, 3.4, 5), '#ff5f8a', 0, 1.6, 0, 0, 0, 0.12], [cone(0.45, 2.2, 5), '#ffa04d', 0.8, 1, 0.2, 0, 0, -0.35], [cone(0.4, 1.8, 5), '#c14dff', -0.7, 0.8, 0.2, 0, 0, 0.4]],
};
const POWER_LOOK = { weapon: '#ffb01c', damage: '#ff5436', rate: '#ff8a1c', drone: '#1fb5ff', strike: '#e8322e', freeze: '#49d3ff', shield: '#38cf6a' };
const ICON = { // drawn in a 24 by 24 box
  weapon: 'M2 9h15V7h3v2h2v3h-9l-1 3H9l-1 5H4l1-6H2z', damage: 'M12 1l3 6 7-1-4 6 4 6-7-1-3 6-3-6-7 1 4-6-4-6 7 1z', rate: 'M13 1L4 14h6l-2 9 11-14h-7z',
  drone: 'M2 5h7v2H7l2 3h6l2-3h-2V5h7v2h-3l-2 5v4h-3l-2 3-2-3H7v-4L5 7H2z', strike: 'M10 1h4v2l2 2v9l-4 7-4-7V5l2-2zM5 2h3v3H5zM16 2h3v3h-3z',
  freeze: 'M11 1h2v7l6-4 1 2-6 4 6 4-1 2-6-4v7h-2v-7l-6 4-1-2 6-4-6-4 1-2 6 4z', shield: 'M12 1l9 4v7c0 5-4 9-9 11-5-2-9-6-9-11V5z' };
const PATHS = {};

export class View {
  constructor(gl, flat) {
    this.gl = gl; this.flat = flat; this.ctx = flat.getContext('2d');
    this.r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(48, 1, 1, 160); this.scene.fog = new THREE.Fog('#fff', 48, 100);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#7d86a8', 2.1); const sun = new THREE.DirectionalLight('#fff3dc', 2.2); sun.position.set(-6, 12, 7); this.scene.add(this.hemi, sun);
    this.quality = Math.min(2, devicePixelRatio || 1); this.shake = 0; this.flash = 0; this.bits = []; this.texts = []; this.men = []; this.parts = {}; this.time = 0; this.scroll = 0; this.zaps = []; this.booms = [];
    this.makeRoad(); this.makeCrowd(); this.gatePool = []; this.cratePool = []; this.makeBosses(); this.makeDrones(); this.makeLegends(); this.theme(1); this.size();
  }
  inst(name, geo, n, mat = paint()) { const o = new THREE.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.count = 0; o.setColorAt(0, tint.set('#fff')); this.scene.add(o); return this.parts[name] = o; }
  put(o, x, y, z, s = 1, a = 0, b = 0, c = 0, sx = 1, sy = 1, sz = 1, color) {
    if (o.count >= o.instanceMatrix.count) return; m4.compose(v3.set(x, y, z), q.setFromEuler(eu.set(a, b, c)), one.set(s * sx, s * sy, s * sz)); o.setMatrixAt(o.count, m4); if (color !== undefined) o.setColorAt(o.count, tint.setScalar(1).multiplyScalar(color)); o.count++;
  }
  makeRoad() {
    const slab = (w, h, d, x, y, c) => { const m = new THREE.Mesh(box(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, -48); this.scene.add(m); return m; };
    this.side = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial()); this.side.rotation.x = -P / 2; this.side.position.set(0, -1.6, -60); this.scene.add(this.side);
    slab(11, 1.4, 130, 0, -0.75, '#4a5060'); this.lanes = [slab(3.15, 0.1, 130, LANES.troops, -0.05, '#3f7fd6'), slab(3.15, 0.1, 130, 0, -0.05, '#6d7584'), slab(3.15, 0.1, 130, LANES.power, -0.05, '#d79a34')];
    for (const x of [-5.15, 5.15]) slab(0.36, 0.7, 130, x, 0.2, '#f3f5fa'); for (const x of [-1.65, 1.65]) slab(0.12, 0.16, 130, x, 0.05, '#ffffff');
    this.inst('marks', build([[box(0.9, 0.02, 0.22), '#ffffff', -0.32, 0.012, 0, 0, 0.7], [box(0.9, 0.02, 0.22), '#ffffff', 0.32, 0.012, 0, 0, -0.7]]), 60, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.2 }));
    this.inst('posts', build([[box(0.6, 1.2, 0.6), '#ffffff', 0, 0.4], [ball(0.32), '#ffd23e', 0, 1.2]]), 30);
    for (const [k, g] of Object.entries(PROPS)) this.inst(k, build(g), 26);
  }
  makeCrowd() {
    this.inst('shade', new THREE.CircleGeometry(0.34, 12).rotateX(-P / 2), 420, new THREE.MeshBasicMaterial({ color: '#0a1024', transparent: true, opacity: 0.28, depthWrite: false }));
    this.inst('men', soldier(BLUE, '#58b0ff', '#e8f3ff'), SHOWN); this.inst('gold', soldier(BLUE, '#ffc21c', '#fff3c0'), SHOWN); this.inst('turned', soldier('#c02a5e', '#ff6a8c', '#ffe1e8'), SHOWN); guns.forEach((g, i) => this.inst('gun' + i, g, SHOWN)); this.inst('menLegs', leg('#17388a'), SHOWN * 2);
    this.inst('mob', mob, 320); this.inst('mobLegs', leg('#7c1016'), 640);
    this.inst('shots', box(0.11, 0.11, 0.9), 520, new THREE.MeshBasicMaterial({ color: '#fff' })); this.inst('bits', box(0.2, 0.2, 0.2), 360, new THREE.MeshLambertMaterial());
    this.inst('balls', ball(1, 12, 9), 40, new THREE.MeshBasicMaterial({ color: '#ffb340', transparent: true, opacity: 0.75, depthWrite: false }));
    this.inst('rocks', new THREE.DodecahedronGeometry(0.85), 6, new THREE.MeshLambertMaterial({ color: '#8b7f78' }));
    this.ring = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.7, 32).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#ff2a1c', transparent: true })), f = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#ff2a1c', transparent: true, opacity: 0.35 })); m.add(f); m.fill = f; m.position.y = 0.06; this.scene.add(m); return m; });
    this.dome = new THREE.Mesh(ball(1, 24, 14), new THREE.MeshLambertMaterial({ color: '#58f08c', transparent: true, opacity: 0.28, depthWrite: false })); this.scene.add(this.dome);
  }
  makeBosses() {
    this.bosses = LOOKS.map(([a, b, h], i) => {
      const g = new THREE.Group(), add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, paint()); m.position.set(x, y, z); g.add(m); return m; };
      const face = [[ball(0.16, 8, 6), '#fff', -0.24, 2.75, 0.52], [ball(0.16, 8, 6), '#fff', 0.24, 2.75, 0.52], [ball(0.08, 6, 5), '#111', -0.21, 2.73, 0.65], [ball(0.08, 6, 5), '#111', 0.21, 2.73, 0.65], [box(0.4, 0.09, 0.1), b, -0.25, 2.95, 0.56, 0, 0, -0.35], [box(0.4, 0.09, 0.1), b, 0.25, 2.95, 0.56, 0, 0, 0.35], [box(0.6, 0.13, 0.1), '#3a0a14', 0, 2.38, 0.56], [cone(0.07, 0.2, 5), '#fff', -0.2, 2.47, 0.6], [cone(0.07, 0.2, 5), '#fff', 0.2, 2.47, 0.6]];
      const horns = i === 0 ? [[cone(0.16, 0.7), h, -0.5, 3.2, 0, 0, 0, 0.6], [cone(0.16, 0.7), h, 0.5, 3.2, 0, 0, 0, -0.6]] : i === 1 ? [-0.4, 0, 0.4].map(x => [cone(0.17, 0.5 + (x ? 0 : 0.2), 6), '#ffd23e', x, 3.3, 0]) : [[cone(0.24, 1.1), h, -0.62, 2.9, 0.4, 1.1, 0, 0.35], [cone(0.24, 1.1), h, 0.62, 2.9, 0.4, 1.1, 0, -0.35]];
      g.body = add(build([[ball(1, 14, 10), a, 0, 1.55, 0, 0, 0, 0, 1, 0.95, 0.8], [ball(0.75, 12, 8), i === 1 ? '#a9ecb0' : '#ffe0b8', 0, 1.45, 0.24, 0, 0, 0, 1, 0.9, 0.85], [ball(0.62, 12, 9), a, 0, 2.65], [tube(1, 0.9, 0.22, 14), b, 0, 0.98, 0, 0, 0, 0, 0.95, 1, 0.8], ...face, ...horns]), 0, 0, 0);
      g.arms = [-1, 1].map(s => add(build([[ball(0.36), a], [tube(0.22, 0.28, 1), a, s * 0.12, -0.5], [ball(0.36), b, s * 0.16, -1.08], ...(s > 0 && i !== 1 ? [[tube(0.3, 0.14, 1.5, 8), i ? '#8d99a8' : '#7a4a26', 0.16, -1.1, 0.75, P / 2]] : [])]), s * 1.02, 2.05, 0));
      g.legs = [-1, 1].map(s => add(build([[tube(0.3, 0.26, 0.8), b, 0, -0.35], [box(0.5, 0.22, 0.75), '#2a2230', 0, -0.72, 0.1]]), s * 0.42, 0.85, 0));
      g.visible = false; this.scene.add(g); return g;
    });
    this.bossShade = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#0a1024', transparent: true, opacity: 0.3, depthWrite: false })); this.bossShade.position.y = 0.03; this.scene.add(this.bossShade);
  }
  makeDrones() {
    const g = build([[ball(0.28), '#e9f1fb', 0, 0, 0, 0, 0, 0, 1, 0.7, 1], [ball(0.13, 8, 6), '#1fb5ff', 0, -0.03, -0.22], [box(1, 0.06, 0.08), STEEL], [tube(0.3, 0.3, 0.03, 12), '#8fd8ff', -0.5, 0.08], [tube(0.3, 0.3, 0.03, 12), '#8fd8ff', 0.5, 0.08]]);
    this.drones = [0, 1, 2].map(() => { const m = new THREE.Mesh(g, paint()); this.scene.add(m); return m; });
    const line = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36), 3)); this.beam = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: '#7fe9ff' })); this.beam.frustumCulled = false; this.scene.add(this.beam);
  }
  makeLegends() {
    const mesh = (parts, on) => { const m = new THREE.Mesh(build(parts), paint()); (on || this.scene).add(m); return m; }, GOLD = '#ffc21c', part = (parts, on, x, y, z) => { const m = mesh(parts, on); m.position.set(x, y, z); return m; };
    const tank = this.tank = new THREE.Group(); this.scene.add(tank);
    mesh([[box(1.15, 0.42, 1.9), BLUE, 0, 0.52], [box(0.34, 0.5, 2.1), '#2b3340', -0.6, 0.27], [box(0.34, 0.5, 2.1), '#2b3340', 0.6, 0.27], [box(1.2, 0.08, 0.3), GOLD, 0, 0.75, 0.7]], tank);
    tank.top = part([[tube(0.42, 0.5, 0.4, 12), '#58b0ff'], [tube(0.12, 0.14, 1.5, 10), '#39424f', 0, 0.05, -1, P / 2], [tube(0.17, 0.17, 0.2, 10), GOLD, 0, 0.05, -1.72, P / 2], [tube(0.2, 0.2, 0.1, 10), GOLD, 0, 0.24, 0.1]], tank, 0, 0.95, 0.1); this.tankX = 0;
    const t = this.robot = new THREE.Group(); this.scene.add(t); t.scale.setScalar(1.35);
    mesh([[box(1.7, 1.2, 1), BLUE, 0, 2.35], [box(1.1, 0.5, 0.8), '#39424f', 0, 1.6], [box(0.72, 0.6, 0.66), '#58b0ff', 0, 3.25], [box(0.8, 0.14, 0.74), GOLD, 0, 3.5], [box(0.5, 0.12, 0.05), '#7ff4ff', 0, 3.22, -0.35], [box(0.9, 0.8, 0.36), '#e8f3ff', 0, 2.4, 0.62], [tube(0.16, 0.22, 0.3), '#ff8a1c', -0.25, 1.95, 0.7], [tube(0.16, 0.22, 0.3), '#ff8a1c', 0.25, 1.95, 0.7], [cone(0.09, 0.5), GOLD, 0, 3.8]], t);
    t.arms = [-1, 1].map(s => part([[ball(0.42), GOLD], [box(0.36, 0.9, 0.4), '#39424f', 0, -0.55], [box(0.62, 0.6, 0.66), '#58b0ff', 0, -1.2]], t, s * 1.15, 2.75, 0)); t.legs = [-1, 1].map(s => part([[box(0.45, 1.1, 0.5), '#39424f', 0, -0.5], [box(0.62, 0.35, 0.95), BLUE, 0, -1.2, -0.1]], t, s * 0.45, 1.38, 0));
    this.pit = new THREE.Group(); this.scene.add(this.pit); const flat = (geo, color, o, y) => { const m = new THREE.Mesh(geo.rotateX(-P / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })); m.position.y = y; this.pit.add(m); return m; };
    this.pit.core = new THREE.Mesh(ball(0.8, 20, 14), new THREE.MeshBasicMaterial({ color: '#0a0218' })); this.pit.core.position.y = 1; this.pit.add(this.pit.core); this.pit.arms = [[1, 1.5, '#ff7ad9', 0.9, 4.6], [1.7, 2.1, '#a44dff', 0.75, 4.2], [2.4, 3.1, '#5a2bd6', 0.5, 3.6]].map(([a, b, c, o, arc]) => flat(new THREE.RingGeometry(a, b, 40, 1, 0, arc), c, o, 1));
    this.pull = mesh([[new THREE.TorusGeometry(0.42, 0.17, 8, 16, P), '#ec3128', 0, 0, 0], [tube(0.17, 0.17, 0.34), '#ec3128', -0.42, -0.17], [tube(0.17, 0.17, 0.34), '#ec3128', 0.42, -0.17], [tube(0.175, 0.175, 0.2), '#f3f5fa', -0.42, -0.42], [tube(0.175, 0.175, 0.2), '#f3f5fa', 0.42, -0.42]]);
  }
  drawLegends(s, dt) {
    const T = this.time, tank = this.tank, t = this.robot, b = s.titan, h = s.hole;
    tank.visible = s.legend === 'tank'; if (tank.visible) { const to = s.x + (s.x > 0.4 ? -2.15 : 2.15); this.tankX += (to - this.tankX) * (1 - Math.exp(-7 * dt)); this.kick = Math.max(0, (this.kick || 0) - dt * 4); tank.position.set(this.tankX, Math.abs(Math.sin(T * 16)) * 0.03, 0.9); tank.top.rotation.y = this.aim || 0; tank.top.position.z = 0.1 + this.kick * 0.3; }
    t.visible = !!b; if (b) { const up = b.down ? Math.max(0, 1 - b.down) : 1; this.fallen = (this.fallen ?? 1) + (up - (this.fallen ?? 1)) * (1 - Math.exp(-7 * dt)); t.position.set(b.x, 0.1, b.z); t.rotation.x = (1 - this.fallen) * 1.45; const w = Math.sin(T * 3) * 0.12, hit = Math.max(0, b.punch) / 0.8; t.arms[0].rotation.x = this.left ? hit * 1.9 : w; t.arms[1].rotation.x = this.left ? -w : hit * 1.9; for (const m of t.children) { m.material.emissive.set(b.down ? '#000' : '#fff'); m.material.emissiveIntensity = b.flash * 0.2; m.material.color.set(b.down ? '#7d8698' : '#fff'); } }
    this.pit.visible = !!h; if (h) { const k = Math.min(1, h.t * 3) * (h.t > h.T - 0.3 ? Math.max(0.05, (h.T - h.t) / 0.3) : 1); this.pit.position.set(h.x, 0, h.z); this.pit.scale.setScalar(k * 1.1); this.pit.arms.forEach((m, i) => m.rotation.y = T * (7 - i * 1.6)); if (Math.random() < 0.6) { const a = Math.random() * 7; this.bits.length < 330 && this.bits.push({ x: Math.cos(a) * 4, y: 1.4, z: h.z + Math.sin(a) * 6, vx: -Math.cos(a) * 9, vy: 3, vz: -Math.sin(a) * 13, c: new THREE.Color('#c98bff'), t: 0.42, s: 0.8 }); } }
    this.pull.visible = s.legend === 'magnet'; if (this.pull.visible) { this.pull.position.set(s.x, 2.5 + Math.sin(T * 3) * 0.12, 2.8); this.pull.rotation.set(-0.5, Math.sin(T * 2) * 0.5, P); this.pull.scale.setScalar(1.25); }
  }
  makeGate() {
    const g = new THREE.Group(), side = c => { const o = new THREE.Group(), post = new THREE.Mesh(build([[box(0.18, 2.3, 0.18), '#ffffff', -1.45, 1.15], [box(0.18, 2.3, 0.18), '#ffffff', 1.45, 1.15], [box(3.1, 0.26, 0.24), c, 0, 2.3]]), paint()), pane = new THREE.Mesh(box(2.75, 2.1, 0.06), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false })); pane.position.y = 1.1; o.add(post, pane); o.pane = pane; g.add(o); return o; };
    g.good = side('#1f8bff'); g.bad = side('#f0312a'); this.scene.add(g); return g;
  }
  makeCrate() {
    const g = new THREE.Group(); g.box = new THREE.Mesh(build([[box(2.3, 1.9, 1.7), '#b97a3c', 0, 0.95], ...[-0.72, 0, 0.72].map(x => [box(0.66, 1.92, 1.72), '#cf9150', x, 0.95]), [box(2.4, 0.26, 1.8), '#5d6675', 0, 0.18], [box(2.4, 0.26, 1.8), '#5d6675', 0, 1.75], [box(0.24, 1.95, 1.8), '#5d6675', -1.1, 0.95], [box(0.24, 1.95, 1.8), '#5d6675', 1.1, 0.95]]), paint());
    g.glow = new THREE.Mesh(tube(0.75, 0.95, 0.14, 20), new THREE.MeshBasicMaterial()); g.glow.position.y = 1.95; g.add(g.box, g.glow); this.scene.add(g); return g;
  }
  theme(stage) {
    const t = this.look = THEMES[(stage - 1) % THEMES.length]; this.scene.background = new THREE.Color(t.sky); this.scene.fog.color.set(t.sky); this.side.material.color.set(t.side); this.lanes[1].material.color.set(t.road); for (const k in PROPS) this.parts[k].visible = k === t.prop;
  }
  size() {
    const w = this.w = this.gl.clientWidth || innerWidth, h = this.h = this.gl.clientHeight || innerHeight; if (!w || !h) return;
    this.r.setPixelRatio(this.quality); this.r.setSize(w, h, false); this.dpr = Math.min(2, devicePixelRatio || 1); this.flat.width = w * this.dpr; this.flat.height = h * this.dpr;
    const c = this.cam; c.aspect = w / h; c.updateProjectionMatrix(); const up = 0.66; let d = 13; // step back until the whole road fits across the screen
    for (; d < 60; d += 0.25) { c.position.set(0, Math.sin(up) * d, Math.cos(up) * d - 7.6); c.lookAt(0, 0, -7.6); c.updateMatrixWorld(); if (v3.set(5.35, 0, 1.5).project(c).x < 1 && v3.set(0, 0, 4.6).project(c).y > -0.9) break; }
    this.home = c.position.clone(); this.scene.fog.near = d + 28; this.scene.fog.far = d + 66;
  }
  at(x, y, z) { v3.set(x, y, z).project(this.cam); return [(v3.x + 1) / 2 * this.w, (1 - v3.y) / 2 * this.h, this.h / (2 * Math.tan(this.cam.fov * P / 360)) / v3.set(x, y, z).distanceTo(this.cam.position)]; }
  burst(x, y, z, color, n, power = 4) { for (let i = 0; i < n && this.bits.length < 340; i++) { const a = Math.random() * P * 2, s = Math.random() * power; this.bits.push({ x, y, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * power, vz: Math.sin(a) * s, c: new THREE.Color(color), t: 0.5 + Math.random() * 0.4, s: 0.6 + Math.random() }); } }
  say(text, x, y, z, color, size = 0.9) { if (this.texts.length > 24) this.texts.shift(); this.texts.push({ text, x, y, z, color, size, t: 0 }); }
  react(events, s) {
    for (const e of events) switch (e.type) {
      case 'hit': if (Math.random() < 0.3) this.burst(e.x, 0.8, e.z, '#ffe27a', 1, 2); break;
      case 'kill': this.burst(e.x, 0.6, e.z, RED, e.kind === 'brute' ? 14 : 5); break;
      case 'boom': if (this.booms.length < 20) this.booms.push({ x: e.x, z: e.z, r: 1.3, t: 0 }); break;
      case 'gain': this.say('+' + e.n, e.x, 1.8, Math.min(e.z, -1), '#5fd0ff', 1.5); this.burst(s.x, 1, 0, '#6fc3ff', 14); break;
      case 'lost': { const t = this.texts.find(t => t.lost && t.t < 0.45); if (t) { t.lost += e.n; t.text = '-' + t.lost; t.t = Math.min(t.t, 0.12); } else { this.say('-' + e.n, e.x, 1.8, 0, '#ff5a48', 1.05); this.texts.at(-1).lost = e.n; } } this.burst(e.x, 0.6, 0, BLUE, Math.min(12, 2 + e.n)); this.shake = Math.max(this.shake, Math.min(0.5, 0.08 + e.n * 0.015)); break;
      case 'block': if (!this.texts.some(t => t.text === 'Blocked' && t.t < 0.5)) this.say('Blocked', e.x, 1.8, 0, '#6dff9d', 0.8); break;
      case 'unlock': this.burst(e.x, 1, e.z, '#cf9150', 26, 6); this.burst(e.x, 1.5, e.z, POWER_LOOK[e.power], 16, 6); this.shake = Math.max(this.shake, 0.25); if (e.power === 'strike') { this.flash = 0.7; this.shake = 0.8; for (let i = 0; i < 12; i++) this.booms.push({ x: (Math.random() - 0.5) * 3, z: -3 - i * 3.2, r: 2.2, t: -i * 0.03 }); } break;
      case 'rock': case 'slam': case 'crash': this.shake = 0.5; this.burst(e.x, 0.3, e.z, '#a79a90', 18, 5); break;
      case 'bosskill': this.shake = 1; this.flash = 0.5; this.burst(e.x, 1.6, e.z, LOOKS[(s.stage + 1) % 3][0], 70, 9); this.booms.push({ x: e.x, z: e.z, r: 4, t: 0 }); break;
      case 'chance': this.flash = 0.6; this.say('+15', s.x, 1.8, -1, '#6dff9d', 1.6); this.burst(s.x, 1, 0, '#6dff9d', 30, 7); break;
      case 'shell': { this.kick = 1; this.aim = Math.atan2(this.tankX - e.x, 0.9 - e.z); this.booms.push({ x: e.x, z: e.z, r: 3, t: 0 }); this.burst(e.x, 0.5, e.z, '#ffb340', 16, 7); this.shake = Math.max(this.shake, 0.18); break; }
      case 'punch': this.left = !this.left; this.burst(e.x, 1, e.z, '#7ff4ff', 10, 6); this.booms.push({ x: e.x, z: e.z, r: 1.6, t: 0 }); this.shake = Math.max(this.shake, 0.12); break;
      case 'fall': this.shake = 0.7; this.burst(e.x, 1, e.z, '#58b0ff', 30, 6); this.say('Titan down', e.x, 4, e.z, '#ff8a7a', 1); break;
      case 'rise': this.burst(e.x, 1, e.z, '#7ff4ff', 24, 6); this.say('Titan up', e.x, 5, e.z, '#7ff4ff', 1); break;
      case 'implode': this.shake = 0.7; this.flash = 0.25; this.burst(e.x, 1, e.z, '#c98bff', 60, 11); this.booms.push({ x: e.x, z: e.z, r: 4, t: 0 }); break;
      case 'zap': this.zaps.push({ x: e.x, z: e.z, t: 0.09 }); break;
      case 'stage': this.theme(e.stage); break;
    }
  }
  reset() { this.men = []; this.bits = []; this.texts = []; this.booms = []; this.zaps = []; this.fallen = 1; }
  draw(s, dt, o = {}) {
    this.time += dt; if (dt) this.scroll += dt * 5.4; const { parts: p } = this, T = this.time;
    for (const k in p) p[k].count = 0;
    for (let i = 0; i < 45; i++) this.put(p.marks, [LANES.troops, 0, LANES.power][i % 3], 0, 8 - (((i / 3 | 0) * 6 - this.scroll) % 90 + 90) % 90, 1);
    for (let i = 0; i < 24; i++) this.put(p.posts, i % 2 ? 5.15 : -5.15, 0, 9 - (((i >> 1) * 8 - this.scroll) % 96 + 96) % 96);
    for (let i = 0; i < 26; i++) this.put(p[this.look.prop], (i % 2 ? 1 : -1) * (9.5 + (i * 7.3) % 9), -1.6, 10 - (((i >> 1) * 8.4 + (i * 3.7) % 4 - this.scroll) % 109 + 109) % 109, 0.9 + (i * 0.37) % 0.6, 0, i);

    // the squad: each soldier runs to their own place, so the crowd flows
    const n = Math.min(s.troops, SHOWN), ease = 1 - Math.exp(-14 * dt); while (this.men.length < n) this.men.push({ x: s.x + (Math.random() - 0.5) * 2, z: 2 + Math.random() * 3, s: 0.2 }); this.men.length = n;
    for (let i = 0; i < n; i++) {
      const m = this.men[i], at = slot(i, n), sx = at[0] + Math.sin(i * 12.9) * 0.07, sz = at[1] + Math.cos(i * 78.2) * 0.1; m.x += (s.x + sx - m.x) * ease; m.z += (sz - m.z) * ease; m.s += (1 - m.s) * ease; const run = T * 11 + i * 1.7, lean = Math.max(-0.3, Math.min(0.3, (m.x - s.x - sx) * 0.4)), y = Math.abs(Math.sin(run)) * 0.07;
      this.put(s.legend === 'turncoats' && i % 3 === 1 ? p.turned : s.legend ? p.gold : p.men, m.x, y, m.z, m.s, 0, 0, lean); this.put(p['gun' + s.weapon], m.x, y, m.z + Math.random() * 0.05, m.s, 0, 0, lean); this.put(p.menLegs, m.x - 0.1, 0.33 + y, m.z, m.s, Math.sin(run) * 0.8); this.put(p.menLegs, m.x + 0.1, 0.33 + y, m.z, m.s, -Math.sin(run) * 0.8); this.put(p.shade, m.x + 0.08, 0.02, m.z, m.s);
    }
    const cold = s.freeze > 0; p.mob.material.color.set(cold ? '#8fd6ff' : '#fff'); p.mob.material.emissive.set(cold ? '#1c5f9a' : '#000');
    for (const e of s.enemies) {
      if (e.boss) continue; const k = e.kind === 'brute' ? 1.95 : e.kind === 'runner' ? 0.85 : 1.05, w = Math.sin(e.phase), glow = 1 + e.flash * 1.6, y = Math.abs(w) * 0.08 * k;
      this.put(p.mob, e.x, y, e.z, k, e.kind === 'runner' ? 0.35 : 0.08, 0, w * 0.1, 1, 1, 1, glow); this.put(p.mobLegs, e.x - 0.11 * k, 0.33 * k + y, e.z, k, w * 0.9, P, 0, 1, 1, 1, glow); this.put(p.mobLegs, e.x + 0.11 * k, 0.33 * k + y, e.z, k, -w * 0.9, P, 0, 1, 1, 1, glow); this.put(p.shade, e.x + 0.08, 0.02, e.z, k);
    }
    const shotColor = ['#ffe45c', '#ffe45c', '#ffc04a', '#fff07a', '#ff8a3c', '#4df3ff'][s.weapon]; p.shots.material.color.set(shotColor);
    for (const b of s.bullets) this.put(p.shots, b.x, 0.62, b.z, 1, 0, -b.vx / 46, 0, b.splash ? 2 : 1, b.splash ? 2 : 1, b.pierce ? 2.2 : 1);

    for (const [list, pool, make] of [[s.gates, this.gatePool, 'makeGate'], [s.crates, this.cratePool, 'makeCrate']]) { while (pool.length < list.length) pool.push(this[make]()); pool.forEach((g, i) => g.visible = i < list.length); }
    s.gates.forEach((g, i) => { const m = this.gatePool[i]; m.position.set(LANES.troops, 0, g.z); m.scale.setScalar(1 + g.flash * 0.03); m.good.visible = g.value > 0; m.bad.visible = g.value <= 0; (g.value > 0 ? m.good : m.bad).pane.material.opacity = 0.5 + g.flash * 0.2; });
    s.crates.forEach((c, i) => { const m = this.cratePool[i], j = c.flash * 0.05; m.position.set(LANES.power + (Math.random() - 0.5) * j, 0, c.z); m.scale.setScalar(1 + c.flash * 0.035); m.box.material.emissive.setScalar(c.flash * 0.12); m.glow.material.color.set(POWER_LOOK[c.power]); });

    this.bosses.forEach((g, i) => {
      const b = s.boss; g.visible = !!b && b.look === i; if (!g.visible) return; const w = Math.sin(b.phase * (b.dash > 0 ? 16 : 5));
      g.position.set(b.x, Math.abs(w) * 0.1, b.z); g.scale.setScalar(1.25); g.rotation.set(b.dash > 0 ? 0.35 : 0, 0, w * 0.05); g.legs[0].rotation.x = w * 0.6; g.legs[1].rotation.x = -w * 0.6; g.arms[0].rotation.x = -w * 0.5; g.arms[1].rotation.x = b.swing > 0 ? -2.6 * Math.sin(b.swing * P) : w * 0.5;
      for (const m of g.children) { m.material.emissive.set(cold ? '#1c5f9a' : '#fff'); if (!cold) m.material.emissiveIntensity = b.flash * 0.25; else m.material.emissiveIntensity = 1; }
    });
    this.bossShade.visible = !!s.boss; if (s.boss) this.bossShade.position.set(s.boss.x, 0.03, s.boss.z);
    this.ring.forEach((m, i) => { const r = s.rocks[i]; m.visible = !!r; if (r) { m.position.x = r.x; m.position.z = r.z; const f = r.t / r.T; m.fill.scale.setScalar(Math.max(0.01, f)); this.put(p.rocks, r.fx + (r.x - r.fx) * f, 2.5 + Math.sin(f * P) * 7 - f * 2, r.fz + (r.z - r.fz) * f, 1, T * 5, T * 3); } });

    this.zaps = this.zaps.filter(z => (z.t -= dt) > 0); const line = this.beam.geometry.attributes.position, at = i => [s.x + Math.cos(T * 1.6 + i * 2.1) * 2.3, 2.5 + Math.sin(T * 3 + i) * 0.15, 0.6 + Math.sin(T * 1.6 + i * 2.1) * 1.2];
    this.drones.forEach((d, i) => { d.visible = i < s.drones; if (!d.visible) return; d.position.set(...at(i)); d.rotation.z = Math.sin(T * 2 + i) * 0.15; }); let v = 0;
    for (const z of this.zaps) for (let i = 0; i < s.drones && v < 12; i++) { line.setXYZ(v++, ...at(i)); line.setXYZ(v++, z.x, 0.8, z.z); } this.beam.geometry.setDrawRange(0, v); line.needsUpdate = true;
    this.drawLegends(s, dt);
    this.dome.visible = s.shield > 0; if (s.shield > 0) { const r = 1.3 + Math.sqrt(n) * 0.18; this.dome.position.set(s.x, 0, Math.sqrt(n) * 0.15); this.dome.scale.set(r, 1.9, r + Math.sqrt(n) * 0.1); }

    this.booms = this.booms.filter(b => (b.t += dt) < 0.32); for (const b of this.booms) if (b.t > 0) this.put(p.balls, b.x, 0.6, b.z, b.r * Math.sin(b.t / 0.32 * P));
    this.bits = this.bits.filter(b => (b.t -= dt) > 0); for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= 18 * dt; if (b.y < 0.1) { b.y = 0.1; b.vy *= -0.4; } const i = p.bits.count; this.put(p.bits, b.x, b.y, b.z, b.s * Math.min(1, b.t * 3), b.t * 9, b.t * 7); if (i < p.bits.count) p.bits.setColorAt(i, b.c); }
    for (const k in p) { p[k].instanceMatrix.needsUpdate = true; if (p[k].instanceColor && (k === 'mob' || k === 'mobLegs' || k === 'bits')) p[k].instanceColor.needsUpdate = true; }

    this.shake = Math.max(0, this.shake - dt * 1.8); const k = o.calm ? 0 : this.shake; this.cam.position.set(this.home.x + (Math.random() - 0.5) * k, this.home.y + (Math.random() - 0.5) * k, this.home.z);
    this.r.render(this.scene, this.cam); this.labels(s, dt, o);
  }
  text(t, x, y, px, fill = '#fff', line = '#14203c', w = 0.2) { const c = this.ctx; c.font = `${px}px "Lilita One", "Arial Black", sans-serif`; c.lineWidth = px * w; c.strokeStyle = line; c.strokeText(t, x, y); c.fillStyle = fill; c.fillText(t, x, y); }
  icon(name, x, y, r) {
    const c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = POWER_LOOK[name]; c.fill(); c.lineWidth = r * 0.16; c.strokeStyle = '#fff'; c.stroke();
    c.save(); c.translate(x, y); c.scale(r / 17, r / 17); c.translate(-12, -12); c.fillStyle = '#fff'; c.fill(PATHS[name] ??= new Path2D(ICON[name])); c.restore();
  }
  labels(s, dt, o) {
    const c = this.ctx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (o.bare) return;
    if (o.names > 0) { c.globalAlpha = Math.min(1, o.names); for (const [x, t, f] of [[LANES.troops, 'Recruit', '#8fd4ff'], [0, 'Fight', '#ff9a90'], [LANES.power, 'Power up', '#ffd76a']]) { const [a, b, k] = this.at(x, 0, -6); this.text(t, a, b, k * 0.72, f); } c.globalAlpha = 1; }
    for (const g of [...s.gates].sort((a, b) => a.z - b.z)) { const [x, y, k] = this.at(LANES.troops, 1.15, g.z); this.text((g.value > 0 ? '+' : '') + g.value, x, y, k * (1.15 + g.flash * 0.12), '#fff', g.value > 0 ? '#0a3d94' : '#7c0c0c'); }
    for (const b of s.crates) { const [x, y, k] = this.at(LANES.power, 0.95, b.z + 0.9), n = Math.ceil(b.hp); this.text(n > 9999 ? (n / 1000).toFixed(1) + 'k' : n, x, y, k * (0.95 + b.flash * 0.1)); const [ix, iy, ik] = this.at(LANES.power, 2.75, b.z); this.icon(b.power, ix, iy, ik * 0.62); if (b.power === 'weapon' && b.z > -46) this.text(WEAPONS[Math.min(5, s.weapon + 1)].name, ix, iy - ik * 0.95, ik * 0.5, '#ffe08a'); }
    for (const e of s.enemies) if (e.kind === 'brute' && !e.boss && e.hp < e.max && e.z > -45) { const [x, y, k] = this.at(e.x, 2.6, e.z), w = k * 1.4; c.fillStyle = '#14203c'; c.fillRect(x - w / 2 - 2, y - 2, w + 4, 8); c.fillStyle = '#ff4a3c'; c.fillRect(x - w / 2, y, w * Math.max(0, e.hp / e.max), 4); }
    if (s.titan && !s.titan.down) { const [x, y, k] = this.at(s.titan.x, 5.7, s.titan.z), w = k * 2; c.fillStyle = '#14203c'; c.fillRect(x - w / 2 - 2, y - 2, w + 4, 10); c.fillStyle = '#4df3ff'; c.fillRect(x - w / 2, y, w * s.titan.hp, 6); }
    if (s.troops > 0) { const [x, y] = this.at(s.x, 1.9, -0.4), t = String(s.troops); c.font = '26px "Lilita One", "Arial Black", sans-serif'; const w = c.measureText(t).width + 26; c.fillStyle = '#0f4fc4'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 18, w, 34, 17) : c.rect(x - w / 2, y - 18, w, 34); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillText(t, x, y); }
    this.texts = this.texts.filter(t => (t.t += dt) < 0.9); for (const t of this.texts) { const [x, y, k] = this.at(t.x, t.y + t.t * 2, t.z), pop = Math.min(1, t.t * 9); c.globalAlpha = Math.min(1, (0.9 - t.t) * 3); this.text(t.text, Math.max(40, Math.min(this.w - 40, x)), y, k * t.size * pop + 1, t.color); } c.globalAlpha = 1;
    if (this.flash > 0) { this.flash -= dt * 1.6; if (!o.calm) { c.fillStyle = `rgba(255,255,255,${Math.max(0, this.flash)})`; c.fillRect(0, 0, this.w, this.h); } }
  }
}
