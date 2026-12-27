// Focused River Run regression, invoked from the existing local graphics gate.
// No production requests, accounts, awards or external media. Virtual frame clock
// and SwiftShader are unsuitable for real-world FPS or input-latency claims.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { PNG } from 'pngjs';

const profiles = [
  { name: 'desktop', width: 1280, height: 720, dpr: 2, mobile: false },
  { name: 'portrait', width: 390, height: 844, dpr: 3, mobile: true },
];

// Restore exactly the previous two renderer statements, not a different build.
// At the Dec 24 base this restoration was checked byte-for-byte against main.
function restoreBefore(source) {
  const start = source.indexOf('// A DPR cap alone');
  const end = source.indexOf("addEventListener('resize', resize);", start);
  assert.ok(start >= 0 && end > start, 'budget marker not found');
  const before = source.slice(0, start) + "const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };\n" + source.slice(end);
  const marker = 'renderer.shadowMap.enabled = true; renderer.outputColorSpace';
  assert.equal(before.split(marker).length, 2, 'previous DPR initialization marker');
  return before.replace(marker, 'renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ' + marker);
}

async function buffer(page, version) {
  const d = await page.evaluate(() => {
    const c = document.querySelector('#stage canvas');
    const r = c.getBoundingClientRect(), gl = c.getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return { w: c.width, h: c.height, cssW: r.width, cssH: r.height,
      innerW: innerWidth, innerH: innerHeight, dpr: devicePixelRatio,
      coarse: matchMedia('(pointer: coarse)').matches,
      actualW: gl?.drawingBufferWidth, actualH: gl?.drawingBufferHeight,
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER),
      ua: navigator.userAgent, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches };
  });
  const native = Math.min(d.dpr, 1.75);
  const ratio = version === 'before' ? native : Math.min(native, d.coarse ? 1 : 1.75,
    Math.sqrt((d.coarse ? 921600 : 2073600) / (d.innerW * d.innerH)));
  assert.equal(d.cssW, d.innerW, 'canvas CSS width');
  assert.equal(d.cssH, d.innerH, 'canvas CSS height');
  assert.ok(Math.abs(d.w - Math.floor(d.innerW * ratio)) <= 1 && Math.abs(d.h - Math.floor(d.innerH * ratio)) <= 1, 'buffer ratio ' + JSON.stringify(d));
  assert.equal(d.actualW, d.w, 'GL drawing buffer width');
  assert.equal(d.actualH, d.h, 'GL drawing buffer height');
  assert.ok(d.reducedMotion, 'reduced-motion fixture');
  return d;
}
async function state(page) {
  return page.evaluate(() => {
    const { boat, st } = window.RiverRun;
    return { phase: st.phase, view: st.view, throttle: boat.throttle, speed: boat.mph, x: boat.x, z: boat.z, fuel: boat.fuel, cash: st.cash,
      hud: !document.querySelector('#rr-hud').hidden, menu: !document.querySelector('#rr-menu').hidden };
  });
}
async function snapshot(page, results, name) {
  const shot = await page.screenshot({ timeout: 120000, caret: 'hide', scale: 'css' });
  const png = PNG.sync.read(shot), colors = new Set();
  for (let i = 0; i < png.data.length; i += 4 * 97) colors.add([png.data[i] >> 3, png.data[i+1] >> 3, png.data[i+2] >> 3].join(','));
  assert.ok(colors.size > 8, 'blank image');
  await writeFile(resolve(results, name + '.png'), shot);
  return { width: png.width, height: png.height, colors: colors.size, sha256: createHash('sha256').update(shot).digest('hex') };
}

async function clickCenter(page, selector, mobile) {
  const target = await page.locator(selector).evaluate(el => {
    const r = el.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
    return {x,y,w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(x,y))};
  });
  assert.ok(target.hit && target.w > 0 && target.h > 0, 'obscured UI ' + selector + ' ' + JSON.stringify(target));
  if (mobile) await page.touchscreen.tap(target.x,target.y);
  else await page.mouse.click(target.x,target.y);
}
async function scenario({browser, origin, determinism, results, beforeSource, profile, version, until}) {
  const context = await browser.newContext({ viewport: {width: profile.width, height: profile.height},
    deviceScaleFactor: profile.dpr, isMobile: profile.mobile, hasTouch: profile.mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'en-US', timezoneId: 'America/Chicago' });
  try {
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-06-15T17:00:00Z'));
    await page.addInitScript(determinism);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin && url.protocol !== 'blob:' && url.protocol !== 'data:') return route.abort();
      if (url.pathname.startsWith('/api/')) return route.abort();
      if (version === 'before' && url.pathname === '/casino-floor/riverboat.js') return route.fulfill({ contentType: 'text/javascript', body: beforeSource });
      return route.continue();
    });
    const response = await page.goto(origin + '/casino-floor/river-run.html?sky=day&wx=clear', { waitUntil: 'load', timeout: 120000 });
    assert.ok(response?.ok(), 'local route load');
    await until(page, () => !!window.RiverRun && !!document.querySelector('#stage canvas'));
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.evaluate(() => window.__step(2));
    const initial = await buffer(page, version);
    assert.equal(initial.coarse, profile.mobile, 'fixture pointer type');
    await clickCenter(page,'#rr-go',profile.mobile);
    await until(page, () => window.RiverRun.st.phase === 'run');
    const start = await state(page);
    assert.ok(start.hud && !start.menu, 'launch HUD');
    const step = n => page.evaluate(n => window.__step(n), n);
    let touchSize;
    if (profile.mobile) {
      const target = await page.locator('[data-t="gas"]').evaluate(el => {
        const r = el.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
        return {x,y,w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(x,y))};
      });
      assert.ok(target.hit && target.w >= 44 && target.h >= 44, 'touch throttle not usable ' + JSON.stringify(target));
      touchSize = [target.w,target.h];
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:target.x,y:target.y}]});
      await step(5);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      await page.keyboard.down('w'); await step(5); await page.keyboard.up('w');
    }
    const moved = await state(page);
    assert.ok(moved.throttle > start.throttle, 'throttle input did not respond');
    if (profile.mobile) await clickCenter(page,'[data-k="KeyV"]',true);
    else await page.keyboard.press('v');
    await step(1);
    const after = await state(page);
    assert.notEqual(after.view, start.view, 'camera switch did not respond');
    const screenshot = await snapshot(page,results,'river-budget-'+profile.name+'-'+version);
    let rotated;
    if (profile.mobile) {
      await page.setViewportSize({width:844,height:390});
      await page.waitForTimeout(250);
      await step(1);
      rotated = await buffer(page,version);
      assert.equal(rotated.innerW,844);
      assert.equal(rotated.innerH,390);
    }
    assert.deepEqual(errors, [], 'page errors');
    return {initial, rotated, start, moved, after, touchSize, screenshot};
  } finally { await context.close(); }
}

export async function runRiverBudgetProbe({ browser, origin, determinism, results, repo, until }) {
  await import('../../../deploy/test-river-render-budget.mjs');
  const source = await readFile(resolve(repo,'axiom0-casino/floor/riverboat.js'),'utf8');
  const beforeSource = restoreBefore(source);
  console.log('river-budget-fixture', JSON.stringify({cpu:cpus()[0]?.model ?? 'unknown', method:'SwiftShader, fixed virtual 30 Hz, no actual FPS measurement', beforeSource: createHash('sha256').update(beforeSource).digest('hex'),candidateSource:createHash('sha256').update(source).digest('hex')}));
  for (const profile of profiles) {
    const before = await scenario({browser,origin,determinism,results,beforeSource,profile,version:'before',until});
    const candidate = await scenario({browser,origin,determinism,results,beforeSource,profile,version:'candidate',until});
    assert.deepEqual(candidate.start,before.start,'initial game state');
    assert.deepEqual(candidate.moved,before.moved,'throttle game state');
    assert.deepEqual(candidate.after,before.after,'camera game state');
    assert.ok(candidate.initial.w*candidate.initial.h < before.initial.w*before.initial.h,'expected pixel area reduction');
    console.log('pass river-budget-'+profile.name,JSON.stringify({before,candidate}));
  }
}
