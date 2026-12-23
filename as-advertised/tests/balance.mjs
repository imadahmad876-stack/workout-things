// Bots of different skill play many runs, one worker each. Run after changing numbers in js/sim.js: node as-advertised/tests/balance.mjs
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import assert from 'node:assert';
import { Sim, LANES, TUNE } from '../js/sim.js';
import { start, MILESTONES } from '../js/milestones.js';
import { Bot } from '../js/bot.js';
Object.assign(TUNE, JSON.parse(process.env.TUNE || '{}')); // try numbers without editing: TUNE='{"grow":2}' node ...
const still = x => () => ({ aim: () => x });
const who = { 'troop lane only': still(LANES.troops), 'enemy lane only': still(LANES.enemy), 'power lane only': still(LANES.power),
  'slow player': () => new Bot(0.9, 0.35), 'average player': () => new Bot(0.5, 0.15), 'sharp player': () => new Bot(0.15),
  'average, early kit': () => new Bot(0.5, 0.15), 'average, best kit': () => new Bot(0.5, 0.15) };
const LEGENDS = MILESTONES.filter(m => m.legend).map(m => m.id);
for (const id of LEGENDS) who['average, ' + id] = () => new Bot(0.5, 0.15);
const kits = { ...Object.fromEntries(LEGENDS.map(id => ['average, ' + id, [id]])), 'average, early kit': ['boss1'], 'average, best kit': ['stage10', 'kills2', 'clean'] };
const RUNS = 10, MAX_STAGE = 22, mid = a => a.sort((p, q) => p - q)[a.length >> 1];
if (!isMainThread) {
  const runs = [], marks = {};
  for (let seed = 1; seed <= RUNS; seed++) {
    const s = new Sim(start(kits[workerData] || []), seed * 7919), b = who[workerData]();
    while (!s.over && s.stage < MAX_STAGE && s.time < 1300) {
      for (const e of s.step(1 / 40, b.aim(s, 1 / 40))) if (e.type === 'stage') (marks[e.stage] ??= []).push([s.troops, s.dps]);
      assert(Number.isFinite(s.x + s.troops + s.dps) && s.troops >= 0);
    }
    runs.push([s.stage, s.time]);
  }
  const st = runs.map(r => r[0]);
  parentPort.postMessage({ stage: mid([...st]), line: `${workerData.padEnd(18)} stage ${mid([...st])} (${Math.min(...st)}-${Math.max(...st)}), ${Math.round(mid(runs.map(r => r[1])))}s | ` + Object.entries(marks).map(([k, v]) => `${k}:${mid(v.map(a => a[0]))}t/${Math.round(mid(v.map(a => a[1])))}`).join(' ') });
} else {
  const result = {};
  await Promise.all(Object.keys(who).map(n => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: n }).on('message', m => { result[n] = m.stage; console.log(m.line); ok(); }).on('error', no))));
  for (const lazy of ['troop lane only', 'enemy lane only', 'power lane only']) assert(result[lazy] < result['average player'], `${lazy} should do worse than moving around`);
  assert(result['sharp player'] >= result['slow player'], 'skill should pay');
  assert(result['average, best kit'] >= result['average player'], 'bonuses should help');
  for (const id of LEGENDS) assert(result['average, ' + id] > result['average player'], id + ' should feel powerful');
  console.log('Balance holds.');
}
