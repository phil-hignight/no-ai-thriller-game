import puppeteer from 'puppeteer';
import { createServer } from 'vite';

async function run() {
  const server = await createServer({ root: process.cwd(), server: { port: 3334, open: false } });
  await server.listen();
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  page.on('pageerror', (err) => console.error('PAGE ERROR:', err.toString()));

  await page.goto('http://localhost:3334', { waitUntil: 'networkidle0', timeout: 10000 });
  await sleep(3000);

  // Walk forward a bit, then look
  await issueCommand(page, 'Walk', 'Forward');
  await sleep(3000);
  await issueCommand(page, 'Look');
  await sleep(4000);

  const text = await page.$eval('#text-stream', el => el.textContent.trim());
  console.log('=== Text ===');
  console.log(text);

  const pos = await page.evaluate(() => window.__debug.getPlayerPos());
  console.log(`Position: x=${pos.x.toFixed(2)}, z=${pos.z.toFixed(2)}`);

  await browser.close();
  await server.close();
}

async function issueCommand(page, verb, option) {
  await page.click('#text-stream');
  await sleep(200);
  await page.click('#enter-commands-btn');
  await sleep(200);
  const btns = await page.$$('.verb-btn');
  for (const btn of btns) {
    const t = await btn.evaluate(el => el.textContent);
    if (t === verb) { await btn.click(); await sleep(200); break; }
  }
  if (option) {
    const opts = await page.$$('.option-btn');
    for (const btn of opts) {
      const t = await btn.evaluate(el => el.textContent);
      if (t === option) { await btn.click(); await sleep(200); break; }
    }
  }
  await page.click('#submit-commands-btn');
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
run().catch(e => { console.error(e); process.exit(1); });
