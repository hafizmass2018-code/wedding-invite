import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

// Optional integration test. Set CHROME_PATH if Chrome is installed elsewhere.
const chrome = [process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
assert.ok(chrome, 'Set CHROME_PATH to a Chrome or Chromium executable.');

async function until(read, label, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { const result = await read(); if (result) return result; } catch {}
    await wait(60);
  }
  throw new Error('Timed out waiting for ' + label);
}
const port = await new Promise((done, fail) => {
  const socket = createServer().once('error', fail);
  socket.listen(0, '127.0.0.1', () => {
    const number = socket.address().port;
    socket.close(() => done(number));
  });
});
const base = `http://127.0.0.1:${port}`;
const profile = await mkdtemp(join(tmpdir(), 'nikah-browser-'));
const server = spawn(process.execPath, ['server.mjs', '--port', String(port)], { windowsHide: true });
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { windowsHide: true });
let browserLog = '';
browser.stderr.on('data', chunk => { browserLog = (browserLog + chunk).slice(-4000); });
browser.on('error', error => { browserLog += error.message; });
let socket;
try {
  await until(async () => (await fetch(base)).ok, 'local server');
  const debugPort = await until(async () => Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]), 'browser');
  const tabs = await until(async () => {
    const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    return list.find(tab => tab.type === 'page');
  }, 'browser tab');
  socket = new WebSocket(tabs.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let id = 0;
  const pending = new Map(), errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    message.error ? request.reject(new Error(message.error.message)) : request.resolve(message.result);
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id;
    pending.set(key, { resolve, reject });
    socket.send(JSON.stringify({ id: key, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await call('Runtime.enable');
  await call('Page.enable');
  for (const mode of ['desktop', 'mobile', 'reduced motion']) {
    const mobile = mode === 'mobile';
    await call('Emulation.setDeviceMetricsOverride', {
      width: mobile ? 390 : 1280, height: mobile ? 844 : 800, deviceScaleFactor: 1, mobile
    });
    await call('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await call('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-reduced-motion', value: mode === 'reduced motion' ? 'reduce' : 'no-preference' }
    ] });
    await call('Page.navigate', { url: base + '/?test=' + encodeURIComponent(mode) });
    await until(() => evaluate(`document.readyState === 'complete' && !!document.querySelector('#scene #him')`), 'scene');
    await evaluate(`document.querySelector('#env').click()`);
    await until(() => evaluate(`!document.querySelector('#stage').classList.contains('opening') && !document.querySelector('#invitation').hidden`), 'invitation');
    await evaluate(`document.querySelector('#skip').click()`);
    await until(() => evaluate(`!document.querySelector('#details').hidden`), 'details');
    await evaluate(`document.querySelector('#scene').scrollIntoView({block:'center',behavior:'instant'})`);
    const pose = `document.querySelector('#scene #him').getAttribute('transform')`;
    if (mode !== 'reduced motion') {
      await until(() => evaluate(`${pose} !== 'translate(0 0)'`), 'animated pose');
      await until(() => evaluate(`${pose} === 'translate(0 0)'`), 'completed reveal');
    } else {
      await wait(300);
      assert.equal(await evaluate(pose), 'translate(0 0)');
    }
    if (process.env.JOURNEY_SCREENSHOT_DIR) {
      const shot = await call('Page.captureScreenshot', { format: 'png' });
      await writeFile(join(process.env.JOURNEY_SCREENSHOT_DIR, mode.replaceAll(' ', '-') + '.png'), Buffer.from(shot.data, 'base64'));
    }
    if (mode !== 'reduced motion') {
      const scrollToProgress = async progress => evaluate(`(async () => {
        const section = document.querySelector('.journey');
        const top = section.getBoundingClientRect().top + scrollY;
        scrollTo({top: top + (section.offsetHeight - innerHeight) * ${progress}, behavior: 'instant'});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        return document.querySelector('rect[fill="url(#journeySheen)"]').getAttribute('transform');
      })()`);
      assert.notEqual(await scrollToProgress(.15), await scrollToProgress(.8), 'Scroll should move the light');
    }
    assert.deepEqual(errors, [], 'Unexpected browser errors in ' + mode);
    console.log(mode + ' journey verified');
  }
} catch (error) {
  if (browserLog) console.error(browserLog);
  throw error;
} finally {
  socket?.close();
  browser.kill();
  server.kill();
  // Only remove the unique temporary profile created by this test.
  const actual = await realpath(profile);
  if (dirname(actual) === resolve(await realpath(tmpdir())) && actual.startsWith(join(resolve(await realpath(tmpdir())), 'nikah-browser-'))) {
    await rm(actual, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
  }
}
