import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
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
  async function screenshot(name) {
    if (!process.env.NIKAH_QA_DIR) return;
    await mkdir(process.env.NIKAH_QA_DIR, {recursive:true});
    const {data} = await call('Page.captureScreenshot', {format:'png'});
    await writeFile(join(process.env.NIKAH_QA_DIR, name+'.png'), Buffer.from(data,'base64'));
  }
  async function activate(selector, mobile) {
    const rect = await evaluate(`(() => {
      const el=document.querySelector(${JSON.stringify(selector)});
      el.scrollIntoView({block:'center',behavior:'instant'});
      const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};
    })()`);
    const x=rect.x+rect.w/2,y=rect.y+rect.h/2;
    if (mobile) {
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
    }
  }
  async function scratchWithTouch(selector, checkRepaint = false) {
    const box = await evaluate(`(() => {
      const el=document.querySelector(${JSON.stringify(selector)});
      el.scrollIntoView({block:'center',behavior:'instant'});
      const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};
    })()`);
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.w*.08,y:box.y+box.h*.12}]});
    if (checkRepaint) {
      assert.equal(await evaluate(`(() => {
        const c=document.querySelector(${JSON.stringify(selector)});
        const alpha=()=>c.getContext('2d').getImageData(56,54,1,1).data[3];
        const before=alpha();
        document.querySelectorAll('nav button')[1].click();
        document.querySelectorAll('nav button')[0].click();
        return before === 0 && alpha() === 0;
      })()`),true,'Scratch marks survive language repaint');
    }
    for (let row=0;row<5;row++) {
      for (let step=0;step<=7;step++) {
        const x=box.x+box.w*(row%2 ? .92-step*.12 : .08+step*.12);
        const y=box.y+box.h*(.12+row*.19);
        await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
      }
    }
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await call('Runtime.enable');
  await call('Page.enable');
  for (const width of [320, 375, 390, 768, 1440]) {
    const mobile = width < 600;
    await call('Emulation.setCPUThrottlingRate', {rate:width === 390 ? 4 : 1});
    await call('Emulation.setDeviceMetricsOverride', {width, height: mobile ? 800 : 900, deviceScaleFactor:1, mobile});
    await call('Emulation.setTouchEmulationEnabled', {enabled:mobile});
    await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion', value:'no-preference'}]});
    await call('Page.navigate', {url:base + '/?width=' + width});
    await until(() => evaluate(`location.search === '?width=${width}' && !!window.heartIntro && document.readyState === 'complete'`), 'initial page');
    assert.equal(await evaluate(`document.documentElement.classList.contains('intro-active') && !document.querySelector('#openHeart').disabled && document.querySelector('#invitation').hidden`), true, 'Heart waits for activation');
    if (width === 390) await screenshot('390-heart');
    if (width === 320) {
      // Stay on the first screen beyond the old slow-load watchdog.
      await wait(9000);
      assert.equal(await evaluate(`document.documentElement.classList.contains('intro-active') && !document.documentElement.classList.contains('intro-opening')`), true, 'Heart must not open automatically');
    }
    const rect = await evaluate(`(() => {const r=document.querySelector('#openHeart').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= width && rect.y + rect.h <= (mobile ? 800 : 900), 'Heart fits at ' + width);
    if (mobile) {
      await call('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:rect.x+rect.w/2,y:rect.y+rect.h/2}]});
      await call('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
      await call('Input.dispatchMouseEvent', {type:'mousePressed',x:rect.x+rect.w/2,y:rect.y+rect.h/2,button:'left',clickCount:1});
      await call('Input.dispatchMouseEvent', {type:'mouseReleased',x:rect.x+rect.w/2,y:rect.y+rect.h/2,button:'left',clickCount:1});
    }
    await until(() => evaluate(`document.documentElement.classList.contains('intro-opening')`), '3D opening');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.heart-door.left')).animationName`), 'heart-left');
    if (width === 390 && process.env.NIKAH_QA_DIR) {
      await wait(350);
      await screenshot('390-heart-opening');
    }
    await until(() => evaluate(`!document.documentElement.classList.contains('intro-active') && !document.querySelector('#wrap').hidden`), 'sealed gift');
    if (width === 320 || width === 390) await wait(2800);
    assert.equal(await evaluate(`(() => {
      const stage=document.querySelector('#stage'),seal=document.querySelector('#seal img');
      return !stage.classList.contains('opening') && document.querySelector('#invitation').hidden &&
        getComputedStyle(seal).transform==='none' && getComputedStyle(document.querySelector('#env')).transform==='none';
    })()`),true,'Gift stays closed and front-facing until tapped');
    const sealSize=await evaluate(`(() => {
      const s=document.querySelector('#seal img').getBoundingClientRect();
      const e=document.querySelector('#env').getBoundingClientRect();
      return {width:s.width,height:s.height,ratio:s.width/s.height,
        relative:s.width/e.width,dx:s.x+s.width/2-e.x-e.width/2,dy:s.y+s.height/2-e.y-e.height/2};
    })()`);
    assert.ok(Math.abs(sealSize.ratio-1)<.02 && sealSize.relative>.15 && sealSize.relative<.3 &&
      Math.abs(sealSize.dx)<2 && Math.abs(sealSize.dy)<2,
      'Seal keeps its natural proportions at '+width+' '+JSON.stringify(sealSize));
    if (width === 390) await screenshot('390-sealed-gift');
    await activate('#env',mobile);
    await until(() => evaluate(`document.querySelector('#stage').classList.contains('opening') || document.querySelector('#wrap').hidden`), 'gift opening after tap');
    if (width === 390) await screenshot('390-gift-opening');
    await until(() => evaluate(`!document.documentElement.classList.contains('intro-active') && !document.querySelector('#stage').classList.contains('opening') && document.querySelector('#wrap').hidden && !document.querySelector('#invitation').hidden`), 'invitation card');
    if (width === 390) await screenshot('390-first-foil');
    assert.equal(await evaluate(`!document.querySelector('canvas').done && !document.querySelector('#skip').hidden && document.querySelector('#details').hidden`), true, 'First foil waits for scratch');
    assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth && document.querySelector('#heartIntro img').naturalWidth > 0`), true);
    if (width === 320 || width === 390) {
      // Scratch with real touch events, covering the foil in alternating rows.
      await scratchWithTouch('#invitation canvas', width === 390);
    } else await evaluate(`document.querySelector('#skip').click()`);
    await until(() => evaluate(`document.querySelector('#invitation canvas').done && !document.querySelector('#details').hidden`), 'first reveal');
    if (width === 390) await screenshot('390-first-revealed');
    assert.equal(await evaluate(`!document.querySelector('.date canvas').done && !document.querySelector('#skipDate').hidden`), true, 'Date foil remains available');
    await evaluate(`document.querySelector('.date').scrollIntoView({block:'center',behavior:'instant'})`);
    if (width === 390) await screenshot('390-date-foil');
    if (width === 320 || width === 390) await scratchWithTouch('.date canvas');
    else await evaluate(`document.querySelector('#skipDate').click()`);
    await until(() => evaluate(`document.querySelector('.date canvas').done`), 'date scratch');
    assert.equal(await evaluate(`document.querySelector('.date canvas').done && !document.querySelector('#counter').hidden`), true);
    if (width === 390) await screenshot('390-date-revealed');
    if (width === 390 || width === 1440) {
      await evaluate(`document.querySelector('.journey #scene').scrollIntoView({block:'center',behavior:'instant'})`);
      const pose = `document.querySelector('#scene #him').getAttribute('transform')`;
      await until(() => evaluate(`${pose} !== 'translate(0 0)'`), 'Our life together entrance');
      await until(() => evaluate(`${pose} === 'translate(0 0)'`), 'Our life together complete');
      const scrollLight = progress => evaluate(`(async () => {
        const section=document.querySelector('.journey');
        const top=section.getBoundingClientRect().top+scrollY;
        scrollTo({top:top+(section.offsetHeight-innerHeight)*${progress},behavior:'instant'});
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        return document.querySelector('rect[fill="url(#journeySheen)"]').getAttribute('transform');
      })()`);
      const first = await scrollLight(.15);
      await wait(100);
      const last = await scrollLight(.8);
      assert.notEqual(first,last,'Our life together follows scroll');
      if (width === 390) await screenshot('390-our-life-together');
    }
    for (const selector of ['#invitation article','.date .scratch','.journey #scene','.familyBook','.portraitPrint','.venueRelief','#ending .credit']) {
      const fit = await evaluate(`(() => {const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'center',behavior:'instant'});const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,scroll:document.documentElement.scrollWidth,viewport:innerWidth}})()`);
      assert.ok(fit.width > 0 && fit.left >= -2 && fit.right <= fit.viewport+2 && fit.scroll <= fit.viewport, selector+' fits at '+width+' '+JSON.stringify(fit));
    }
    assert.equal(await evaluate(`/^tel:\\+91[6-9]\\d{9}$/.test(document.querySelector('#galleryPhone').getAttribute('href'))`), true, 'Gallery phone link');
    await evaluate(`window.heartIntro.replay()`);
    assert.equal(await evaluate(`document.documentElement.classList.contains('intro-active') && document.querySelector('#invitation').hidden && !document.querySelector('canvas').done`), true, 'Replay resets foils');
    console.log(width + 'px heart, scratch, date and layout verified');
  }
  await call('Emulation.setCPUThrottlingRate', {rate:1});
  await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await call('Page.navigate',{url:base+'/?test=reduced'});
  await until(() => evaluate(`location.search === '?test=reduced' && typeof window.heartIntro?.replay === 'function' && document.readyState === 'complete'`),'reduced motion');
  assert.equal(await evaluate(`document.documentElement.classList.contains('intro-active')`),true);
  await evaluate(`document.querySelector('#openHeart').click()`);
  assert.equal(await evaluate(`!document.documentElement.classList.contains('intro-active') && !document.querySelector('#wrap').hidden && document.querySelector('#invitation').hidden`),true,'Reduced motion keeps gift sealed');
  await evaluate(`document.querySelector('#env').click()`);
  assert.equal(await evaluate(`!document.documentElement.classList.contains('intro-active') && !document.querySelector('#invitation').hidden`),true);
  await call('Network.enable');
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  await call('Network.setBlockedURLs',{urls:['*heart-enamel.webp*']});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await call('Page.navigate',{url:base+'/?test=missing'});
  await until(() => evaluate(`location.search === '?test=missing' && typeof window.heartIntro?.replay === 'function' && document.querySelector('#heartIntro').classList.contains('heart-image-fallback')`),'fallback heart');
  assert.equal(await evaluate(`document.documentElement.classList.contains('intro-active')`),true);
  await evaluate(`document.querySelector('#openHeart').click()`);
  await until(() => evaluate(`!document.documentElement.classList.contains('intro-active') && !document.querySelector('#wrap').hidden && document.querySelector('#invitation').hidden`),'fallback sealed gift');
  await evaluate(`document.querySelector('#env').click()`);
  await until(() => evaluate(`!document.querySelector('#invitation').hidden && document.querySelector('#wrap').hidden`),'fallback opening');
  await call('Network.setBlockedURLs',{urls:['*heart-intro.js*']});
  await call('Page.navigate',{url:base+'/?test=script-fallback'});
  await until(() => evaluate(`location.search === '?test=script-fallback' && document.readyState === 'complete' && !document.documentElement.classList.contains('intro-active')`),'script fallback');
  assert.equal(await evaluate(`!document.querySelector('#wrap').hidden && document.querySelector('#invitation').hidden`),true,'Script fallback keeps gift sealed');
  await call('Network.setBlockedURLs',{urls:[]});
  await call('Page.navigate',{url:base+'/?test=skip'});
  await until(() => evaluate(`location.search === '?test=skip' && typeof window.heartIntro?.replay === 'function'`),'skip intro');
  await evaluate(`document.querySelector('#skipIntro').click()`);
  assert.equal(await evaluate(`!document.querySelector('#wrap').hidden && document.querySelector('#invitation').hidden`),true,'Skip intro leaves gift sealed');
  await call('Page.navigate',{url:base+'/?test=deep-link#details'});
  await until(() => evaluate(`location.search === '?test=deep-link' && !document.querySelector('#details').hidden && document.querySelector('#invitation canvas').done`),'direct section link');
  assert.deepEqual(errors, [], 'Unexpected browser errors');
  console.log('Reduced motion and missing-image fallback verified');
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
