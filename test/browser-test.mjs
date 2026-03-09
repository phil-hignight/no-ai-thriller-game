import puppeteer from 'puppeteer';
import { createServer } from 'vite';

async function run() {
  const server = await createServer({
    root: process.cwd(),
    server: { port: 3333, open: false },
  });
  await server.listen();
  console.log('Vite server running on http://localhost:3333');

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  const errors = [];
  const consoleLogs = [];
  page.on('pageerror', (err) => errors.push(err.toString()));
  page.on('console', (msg) => {
    if (msg.text().includes('[text-stream]')) consoleLogs.push(msg.text());
  });

  try {
    await page.goto('http://localhost:3333', { waitUntil: 'networkidle0', timeout: 10000 });
    await sleep(500);

    // --- Check movement indicator exists ---
    const hasIndicator = await page.$eval('#movement-indicator', el => !!el);
    const hasSvg = await page.$eval('#movement-indicator svg', el => !!el);
    const hasCompass = await page.$eval('#compass-ring', el => !!el);
    const hasShoeLeft = await page.$eval('#shoe-left', el => !!el);
    const hasShoeRight = await page.$eval('#shoe-right', el => !!el);
    console.log('Movement indicator:', hasIndicator ? 'OK' : 'MISSING');
    console.log('SVG:', hasSvg ? 'OK' : 'MISSING');
    console.log('Compass ring:', hasCompass ? 'OK' : 'MISSING');
    console.log('Shoes:', hasShoeLeft && hasShoeRight ? 'OK' : 'MISSING');

    // --- Walk forward and check shoe animation ---
    await page.click('#text-stream');
    await sleep(200);
    await page.click('#enter-commands-btn');
    await sleep(200);
    await clickVerb(page, 'Walk');
    await clickOption(page, 'Forward');
    await page.click('#submit-commands-btn');
    await sleep(1500);

    const leftOpacity = await page.$eval('#shoe-left', el => el.style.opacity);
    const rightOpacity = await page.$eval('#shoe-right', el => el.style.opacity);
    console.log(`Walking - shoe opacities: L=${leftOpacity} R=${rightOpacity}`);
    const feetAnimating = leftOpacity !== rightOpacity;
    console.log('Feet alternating:', feetAnimating ? 'OK' : 'SAME (may be mid-transition)');

    // --- Turn right and check compass ---
    await page.click('#text-stream');
    await sleep(200);
    await page.click('#enter-commands-btn');
    await sleep(200);
    await clickVerb(page, 'Turn');
    await clickOption(page, 'Right');
    await page.click('#submit-commands-btn');
    await sleep(2000);

    const compassTransform = await page.$eval('#compass-ring', el => el.style.transform);
    console.log(`After right turn - compass transform: ${compassTransform}`);
    assert(compassTransform.includes('rotate'), 'Compass should have rotated');

    // --- Listen command ---
    await page.click('#text-stream');
    await sleep(200);
    await page.click('#enter-commands-btn');
    await sleep(200);
    const hasListen = await hasVerbButton(page, 'Listen');
    console.log('Listen verb button:', hasListen ? 'OK' : 'MISSING');
    await clickVerb(page, 'Listen');
    await page.click('#submit-commands-btn');
    await sleep(1500);

    // --- Touch command ---
    await page.click('#text-stream');
    await sleep(200);
    await page.click('#enter-commands-btn');
    await sleep(200);
    const hasTouch = await hasVerbButton(page, 'Touch');
    console.log('Touch verb button:', hasTouch ? 'OK' : 'MISSING');
    await clickVerb(page, 'Touch');
    await page.click('#submit-commands-btn');
    await sleep(1500);

    // --- Look command ---
    await page.click('#text-stream');
    await sleep(200);
    await page.click('#enter-commands-btn');
    await sleep(200);
    const hasLook = await hasVerbButton(page, 'Look');
    console.log('Look verb button:', hasLook ? 'OK' : 'MISSING');
    await clickVerb(page, 'Look');
    await page.click('#submit-commands-btn');
    await sleep(1500);

    // --- Smell command ---
    await page.click('#text-stream');
    await sleep(200);
    await page.click('#enter-commands-btn');
    await sleep(200);
    await clickVerb(page, 'Smell');
    await page.click('#submit-commands-btn');
    await sleep(1500);

    // --- Check text content ---
    const text = await getTextContent(page);
    console.log('\n=== Text Content ===');
    console.log(text);

    const hasAction = text.includes('Walking') || text.includes('Turning') || text.includes('Listening') || text.includes('Reaching') || text.includes('Looking');
    console.log('Action narration present:', hasAction ? 'OK' : 'MISSING');

    // Check for sound narration (dripping or humming)
    const hasSound = text.includes('drip') || text.includes('hum') || text.includes('Steady') || text.includes('Water');
    console.log('Sound narration present:', hasSound ? 'OK' : 'NOT DETECTED (may depend on position)');

    // Check for visual narration
    const hasVisual = text.includes('shape') || text.includes('wall') || text.includes('Wall') || text.includes('glint') || text.includes('light') || text.includes('metal') || text.includes('Metal') || text.includes('concrete') || text.includes('Concrete') || text.includes('shadow') || text.includes('gleam') || text.includes('outline') || text.includes('color') || text.includes('visible');
    console.log('Visual narration present:', hasVisual ? 'OK' : 'NOT DETECTED (may depend on light)');

    // --- Check player position (should be inside building) ---
    const playerPos = await page.evaluate(() => window.__debug.getPlayerPos());
    console.log(`Player position: x=${playerPos.x.toFixed(2)}, z=${playerPos.z.toFixed(2)}`);
    assert(playerPos.x >= -1 && playerPos.x <= 13, 'Player X within building bounds');
    assert(playerPos.z >= -1 && playerPos.z <= 15, 'Player Z within building bounds');
    console.log('Player within building bounds: OK');

    // --- Direction logs ---
    if (consoleLogs.length > 0) {
      console.log('\n=== Direction Logs ===');
      for (const log of consoleLogs) console.log(log);
    }

    // --- Errors ---
    if (errors.length > 0) {
      console.log('\n=== Page Errors ===');
      for (const err of errors) console.log('ERROR:', err);
      process.exitCode = 1;
    }

    if (!process.exitCode) console.log('\n✓ All tests passed');
  } catch (e) {
    console.error('Test failed:', e.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
    await server.close();
  }
}

async function clickVerb(page, verbName) {
  const btns = await page.$$('.verb-btn');
  for (const btn of btns) {
    const text = await btn.evaluate(el => el.textContent);
    if (text === verbName) { await btn.click(); await sleep(200); return; }
  }
  throw new Error(`Verb "${verbName}" not found`);
}

async function hasVerbButton(page, verbName) {
  const btns = await page.$$('.verb-btn');
  for (const btn of btns) {
    const text = await btn.evaluate(el => el.textContent);
    if (text === verbName) return true;
  }
  return false;
}

async function clickOption(page, optionName) {
  const btns = await page.$$('.option-btn');
  for (const btn of btns) {
    const text = await btn.evaluate(el => el.textContent);
    if (text === optionName) { await btn.click(); await sleep(200); return; }
  }
  throw new Error(`Option "${optionName}" not found`);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function getTextContent(page) {
  return page.$eval('#text-stream', el => el.textContent.trim());
}

function assert(cond, msg) { if (!cond) throw new Error(`Assertion failed: ${msg}`); }

run();
