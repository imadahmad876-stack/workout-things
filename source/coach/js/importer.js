/* Health files. Everything is read on this device; only daily summaries are saved, and only after you say so. */
(function (root) {
  'use strict';
  const J = root.JFC, E = J.engine;

  // Finds the health data inside an Apple Health zip without unpacking the whole thing into memory.
  async function findXml(file) {
    const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), tail = Math.max(0, file.size - 66000), end = await view(tail, file.size);
    let at = -1; for (let i = end.byteLength - 22; i >= 0; i--) if (end.getUint32(i, true) === 0x06054b50) { at = i; break; }
    if (at < 0) throw new Error('not-zip');
    let count = end.getUint16(at + 10, true), size = end.getUint32(at + 12, true), start = end.getUint32(at + 16, true);
    if ((start === 0xffffffff || count === 0xffff || size === 0xffffffff) && at >= 20 && end.getUint32(at - 20, true) === 0x07064b50) { // very large zips keep these numbers in a second record
      const z = await view(Number(end.getBigUint64(at - 12, true)), Number(end.getBigUint64(at - 12, true)) + 56); count = Number(z.getBigUint64(32, true)); size = Number(z.getBigUint64(40, true)); start = Number(z.getBigUint64(48, true));
    }
    const dir = await view(start, start + size), text = new TextDecoder(); let i = 0, best = null;
    for (let n = 0; n < count && i + 46 <= dir.byteLength && dir.getUint32(i, true) === 0x02014b50; n++) {
      const method = dir.getUint16(i + 10, true), nl = dir.getUint16(i + 28, true), xl = dir.getUint16(i + 30, true), cl = dir.getUint16(i + 32, true); let packed = dir.getUint32(i + 20, true), full = dir.getUint32(i + 24, true), offset = dir.getUint32(i + 42, true);
      const name = text.decode(new Uint8Array(dir.buffer, dir.byteOffset + i + 46, nl));
      for (let x = i + 46 + nl; x + 4 <= i + 46 + nl + xl; x += 4 + dir.getUint16(x + 2, true)) if (dir.getUint16(x, true) === 1) { let y = x + 4; if (full === 0xffffffff) { full = Number(dir.getBigUint64(y, true)); y += 8; } if (packed === 0xffffffff) { packed = Number(dir.getBigUint64(y, true)); y += 8; } if (offset === 0xffffffff) offset = Number(dir.getBigUint64(y, true)); }
      // The main file's name changes with the phone's language, so take the biggest XML that is not the clinical copy.
      if (/\.xml$/i.test(name) && !/cda/i.test(name) && (!best || full > best.full)) best = { method, packed, full, offset };
      i += 46 + nl + xl + cl;
    }
    if (!best) throw new Error('no-health'); const h = await view(best.offset, best.offset + 30), from = best.offset + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    return { blob: file.slice(from, from + best.packed), packed: best.method === 8 };
  }

  async function read(file, { onProgress = () => {}, since } = {}) {
    const name = file.name.toLowerCase(), head = new Uint8Array(await file.slice(0, 4).arrayBuffer()), zip = head[0] === 0x50 && head[1] === 0x4b;
    if (!zip && !/\.xml$/.test(name)) { if (file.size > 40e6) throw new Error('too-big'); const r = E.readCsv(await file.text()); return { ...r, kind: 'csv' }; }
    if (zip && !root.DecompressionStream) throw new Error('old-browser');
    const src = zip ? await findXml(file) : { blob: file, packed: false }, total = src.blob.size || 1; let seen = 0;
    const count = new TransformStream({ transform(c, out) { seen += c.byteLength; out.enqueue(c); } });
    let s = src.blob.stream().pipeThrough(count); if (src.packed) s = s.pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = s.getReader(), text = new TextDecoder(), H = E.healthReader(since); let shown = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; H.eat(text.decode(value, { stream: true })); const now = performance.now(); if (now - shown > 120) { shown = now; onProgress(Math.min(1, seen / total)); await new Promise(r => setTimeout(r)); } }
    H.eat(text.decode()); return { ...H.done(), kind: 'apple' };
  }
  const WORDS = { 'not-zip': 'That zip looks damaged. Export it again and pick the new file.', 'no-health': 'There is no health data in that zip. Pick the file named export.zip from the Health app.', 'too-big': 'That file is too big to be a daily summary. Look for a CSV with one row per day.', 'old-browser': 'This browser can’t open zips. Unzip it first, then pick export.xml.' };
  const why = e => WORDS[e && e.message] || 'That file could not be read. Try exporting it again.';
  const count = days => { const n = { sleep: 0, rhr: 0, hrv: 0, kg: 0, vo2: 0, hrr: 0 }; for (const d of Object.values(days)) for (const k in n) if (d[k] != null) n[k]++; return n; };

  // Everything in one table, one row per day, for a spreadsheet or another app.
  function csv(S) {
    const q = v => v == null ? '' : /[",\n]/.test(String(v)) || /^[=+\-@]/.test(String(v)) && isNaN(v) ? `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : v, T = ['jump', 'appr', 'broad', 'rsi', 'shuttle', 'hrr'], loads = E.loadByDay(S.log);
    const dates = [...new Set([...Object.keys(S.days), ...S.log.map(e => e.date), ...S.tests.map(t => t.date)])].sort(), r2 = v => v == null ? '' : E.round(v, 2);
    const head = ['date', 'sleep_h', 'resting_hr_bpm', 'hrv_ms', 'soreness_0_10', 'energy_1_5', 'pain_0_10', 'pain_where', 'weight_kg', 'vo2max', 'steps', 'workout_kcal', 'eaten_kcal', 'standing_jump_cm', 'runup_jump_cm', 'broad_jump_cm', 'bounce_score', 'shuttle_s', 'hr_recovery_bpm', 'hop_left_cm', 'hop_right_cm', 'ankle_left_cm', 'ankle_right_cm', 'training_load', 'game_load', 'landings', 'notes'];
    const rows = dates.map(d => { const v = S.days[d] || {}, on = id => { const h = E.history(S.tests.filter(t => t.date === d), id); return h[h.length - 1] || {}; }, l = loads[d] || {}, hop = on('hop'), ank = on('ankle');
      return [d, v.sleep, v.rhr, v.hrv, v.sore, v.energy, v.pain, v.pain ? v.where : '', v.kg, v.vo2, v.steps, v.kcal, v.ate, ...T.map(id => r2(on(id).v)), r2(hop.L), r2(hop.R), r2(ank.L), r2(ank.R), l.train, l.play, l.contacts, S.log.filter(e => e.date === d && e.note).map(e => e.note).join(' | ')].map(q).join(','); });
    return [head.join(','), ...rows].join('\n') + '\n';
  }
  J.importer = { read, why, count, csv, findXml };
})(window);
