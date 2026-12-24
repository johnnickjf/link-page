const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const dir = '/tmp/w/html', out = '/tmp/w/png';
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const post of fs.readdirSync(dir).sort()) {
    fs.mkdirSync(path.join(out, post), { recursive: true });
    for (const f of fs.readdirSync(path.join(dir, post)).filter(f => f.endsWith('.html')).sort()) {
      await p.goto('file://' + path.join(dir, post, f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(out, post, f.replace('.html', '.png')) });
    }
  }
  await b.close();
})();
