const puppeteer = require('puppeteer-core');
const OUT = process.argv[2] || '/downloads/shots';
const BASE = process.argv[3] || 'http://localhost:4300';
const fs = require('fs');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none']
  });
  const errors = [];
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto(BASE + '/login', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: `${OUT}/01-login.png` });
  await page.click('button[type=submit]');
  await page.waitForFunction(() => location.pathname.includes('dashboard'), { timeout: 20000 });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: `${OUT}/02-dashboard.png` });

  const pages = [['units', '03-units'], ['leases', '04-leases'], ['invoices', '05-invoices'], ['maintenance', '06-maintenance'], ['owners', '07-owners']];
  for (const [route, name] of pages) {
    await page.goto(`${BASE}/${route}`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 900));
    await page.screenshot({ path: `${OUT}/${name}.png` });
  }

  // owner statement modal
  await page.goto(`${BASE}/owners`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('View statement')); if (b) b.click(); });
  await new Promise(r => setTimeout(r, 900));
  await page.screenshot({ path: `${OUT}/08-owner-statement.png` });

  // mobile
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  for (const [route, name] of [['dashboard', 'm1-dashboard'], ['units', 'm2-units'], ['invoices', 'm3-invoices'], ['maintenance', 'm4-maintenance'], ['leases', 'm5-leases']]) {
    await page.goto(`${BASE}/${route}`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: `${OUT}/${name}.png` });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`mobile ${route}: horizontal overflow ${overflow}px`);
  }

  console.log('console errors:', errors.length ? errors.slice(0, 8) : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
