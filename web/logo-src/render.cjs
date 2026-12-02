// Render logo.html to a transparent PNG (and the game's logo.webp): node logo-src/render.cjs [font] [out.png]
const { chromium } = require('playwright');
(async () => {
  const font = process.argv[2] || 'Lilita One', out = process.argv[3] || 'logo.png';
  const b = await chromium.launch(); const page = await b.newPage({ deviceScaleFactor: 1 });
  await page.goto('http://localhost:8765/logo-src/logo.html?font=' + encodeURIComponent(font));
  await page.waitForSelector('body[data-ready="1"]');
  await (await page.$('#logo')).screenshot({ path: out, omitBackground: true });
  await b.close();
})();
