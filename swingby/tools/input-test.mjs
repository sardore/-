/* 조작 회귀 검사: Playwright Chromium에서 실제 게임 페이지와 입력 핸들러를 검사한다.
 * 준비: npm i -D playwright && npx playwright install chromium
 * 실행: node swingby/tools/input-test.mjs
 * 시스템 Chromium을 쓰려면 CHROMIUM_PATH=/path/to/chromium. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../', import.meta.url);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const url = new URL('.' + req.url, root);
  if (!url.href.startsWith(root.href)) { res.writeHead(404).end(); return; }
  try {
    const data = await readFile(url);
    res.writeHead(200, { 'Content-Type': types[extname(url.pathname)] || 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const page = await browser.newPage({ viewport: { width: 420, height: 756 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => { errors.push(error); console.error(error); });
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0; // Make the charge and ship state deterministic.
    window.AudioContext = window.webkitAudioContext = undefined;
    localStorage.clear();
    localStorage.setItem('swingby_tuto', '3');
    // Synthetic pointer IDs cannot be captured. Keep capture intact for real browser input.
    const capture = HTMLCanvasElement.prototype.setPointerCapture;
    HTMLCanvasElement.prototype.setPointerCapture = function (id) {
      try { capture.call(this, id); }
      catch (error) { if (error.name !== 'NotFoundError') throw error; }
    };
  });
  const url = 'http://127.0.0.1:' + server.address().port + '/index.html';
  const orbit = { held: false, charging: false, charge: 0, mode: 'orb' };
  const free = { ...orbit, mode: 'free' };
  const charged = { ...orbit, held: true, charging: true, charge: 0.5 };
  const read = () => page.evaluate(() => {
    const { held, ship: { charging, charge, mode } } = window.__dbg.G;
    return { held, charging, charge, mode };
  });
  const expect = async (state, message) => assert.deepEqual(await read(), state, message);
  const setup = async () => {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__dbg, null, { polling: 50, timeout: 8000 });
    await page.evaluate(() => { window.__dbg.G.st = 'play'; });
    await expect(orbit, 'fixture starts on an orbit, idle');
  };
  const pointer = (phase, id, x = 160, y = 320) => page.evaluate(({ phase, id, x, y }) => {
    document.getElementById('c').dispatchEvent(new PointerEvent('pointer' + phase, {
      pointerId: id, pointerType: 'touch', isPrimary: id === 1,
      clientX: x, clientY: y, bubbles: true, cancelable: true, buttons: phase === 'down' ? 1 : 0,
    }));
  }, { phase, id, x, y });
  const charge = async () => {
    assert.equal((await read()).charging, true, 'owner started charging');
    // Advance just the charge value, not the game timer or orbit.
    await page.evaluate(() => { window.__dbg.G.ship.charge = 0.5; });
  };
  const mute = () => page.evaluate(() => localStorage.getItem('swingby_mute') === '1');
  const key = (phase, code) => page.evaluate(({ phase, code }) => {
    window.dispatchEvent(new KeyboardEvent('key' + phase, { code, bubbles: true, cancelable: true }));
  }, { phase, code });
  const check = async (name, run) => {
    await setup();
    await run();
    assert.equal(errors.length, 0, errors.map(error => error.stack).join('\n'));
    console.log('PASS ' + name);
  };

  await check('browser touchscreen: mute does not fire', async () => {
    const before = await mute();
    await page.touchscreen.tap(412, 748);
    assert.equal(await mute(), !before);
    await expect(orbit);
  });
  await check('mute during charge: only owner fires', async () => {
    await pointer('down', 1); await charge();
    const before = await mute();
    await pointer('down', 2, 412, 748); await pointer('up', 2, 412, 748);
    assert.equal(await mute(), !before);
    await expect(charged);
    await pointer('up', 1); await expect(free);
  });
  for (const phase of ['up', 'cancel']) {
    await check('second finger ' + phase + ' preserves charge', async () => {
      await pointer('down', 1); await charge();
      await pointer('down', 2); await expect(charged, 'second finger must not reset charge');
      await pointer(phase, 2); await expect(charged, 'second finger must not fire or cancel');
      await pointer('up', 1); await expect(free);
    });
  }
  await check('owner cancellation never fires and allows a fresh charge', async () => {
    await pointer('down', 1); await charge();
    await pointer('cancel', 1); await expect(orbit);
    await pointer('up', 1); await expect(orbit);
    await pointer('down', 2); await charge();
    await pointer('up', 2); await expect(free);
  });
  await check('unmatched Enter release cannot fire a Space charge', async () => {
    await key('down', 'Space'); await charge();
    await key('up', 'Enter'); await expect(charged);
    await key('up', 'Space'); await expect(free);
  });
  await check('window blur cancels without firing', async () => {
    await pointer('down', 1); await charge();
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await pointer('up', 1); await expect(orbit);
  });
} finally {
  try { await browser?.close(); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
