// Turns the icon drawing into PNGs. Reads [[name, size, svg], ...] from standard input.
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
  for (const [name, size, svg] of JSON.parse(fs.readFileSync(0, 'utf8'))) { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `)}</body>`); await p.screenshot({ path: `${out}/${name}` }); }
  await b.close(); })();
