// The motor-pool vehicles inside the real games, in a real browser. One picture each.
// Run: npm run build:casino && ONLY=truth,paseo CHROME_PATH=... node deploy/test-motor-pool-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync, writeFileSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
const out = process.argv[2] || 'car-shots', only = (process.env.ONLY || 'truth,truth-train,paseo,she-devil,kc-3d,bullet-train,gate70').split(','); mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino'}); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port, T = {timeout: 240000};
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']}); let failed = false; const res = {};
const PATH = {truth: '/truth-ave?quality=low&sky=day', 'truth-train': '/truth-ave?quality=low&sky=day', gate70: '/casino-floor/gate70.html', 'kc-3d': '/kc-3d?sky=day'};
for (const g of only) {
  const page = await (await browser.newContext({viewport: {width: 1100, height: 640}})).newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/shader|WebGLProgram|THREE.*error/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort());
  let i = 0; const shot = () => page.screenshot({path: `${out}/${g}${i++ || ''}.png`, timeout: 120000});
  try {
    await page.goto(origin + (PATH[g] || `/${g}?sky=day`), {waitUntil: 'domcontentloaded'});
    if (g.startsWith('truth')) {
      await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, T); await page.click('#btn-start'); await page.waitForFunction(() => TruthAve.state.phase === 'running' && TruthAve.core.tick > 120, null, T); await page.waitForTimeout(6000);
      res[g + ' fleet'] = await page.evaluate(() => JSON.stringify([...(TruthAve.traffic?.fleet || [])].map(([k, p]) => [k, p.used])));
      await page.evaluate(() => { TruthAve.police.heat = 3; }); await page.waitForTimeout(9000);
      // a second camera beside the traffic, the bus, a cruiser, a motorcycle and the freight train
      for (const what of ['sedan', 'pickup', 'coupe', 'bus', 'police', 'bike', 'train']) {
        const url = await page.evaluate(async (w) => {
          const A = TruthAve, C = A.camera.clone(), V = A.camera.position.constructor, at = new V(), f = new V(0, 0, 1), M = new (A.camera.matrix.constructor)(); let L = 5; 
          if (w === 'train') { const tr = A.traffic.train; Object.assign(tr, {on: true, dir: 1, x: 60}); A.traffic.updateTrain(0.016, 0, 0); const {TRAIN} = await import('/casino-floor/truth-ave-traffic.js'); at.set(52, 1.5, TRAIN.z); f.set(1, 0, 0); L = 22; }
          else if (w === 'bus') { const v = A.transit.vehicles.find((q) => q.r.kind === 'bus'); at.copy(v.mesh.position); f.set(0, 0, 1).applyEuler(v.mesh.userData.v.rotation); L = 12; }
          else if (w === 'police' || w === 'bike') { const c = w === 'bike' ? A.vehicles.cars.find((q) => q.kind === 'bike') : A.police.units[0]?.car; if (!c) return null; const m = c.mesh || c; at.copy(m.position); f.set(0, 0, 1).applyQuaternion(m.quaternion); L = w === 'bike' ? 2.4 : 5; }
          else { const c = A.traffic.cars.find((q) => q.on && q.look === w); if (!c) return null; at.set((c.c.minX + c.c.maxX) / 2, 0, (c.c.minZ + c.c.maxZ) / 2); f.set(Math.sign(c.c.vx) || 0, 0, Math.sign(c.c.vz) || 0); if (!f.lengthSq()) f.z = 1; }
          C.position.copy(at).addScaledVector(f, L * 0.95).add(new V(f.z, 0, -f.x).multiplyScalar(L * 0.75)); C.position.y = 1.9; C.lookAt(at.x, 0.8, at.z); C.updateMatrixWorld(); A.renderer.render(A.scene, C); return A.renderer.domElement.toDataURL('image/jpeg', 0.9);
        }, what).catch((e) => 'x' + e.message.slice(0, 200));
        if (url?.startsWith('data')) writeFileSync(`${out}/truth-${what}.jpg`, Buffer.from(url.split(',')[1], 'base64')); else res['truth ' + what] = url;
      }
    } else if (g === 'paseo') { await page.waitForFunction(() => window.Paseo, null, T); await page.waitForTimeout(4000); await page.evaluate(() => Paseo.start?.()); await page.waitForTimeout(12000); }
    else if (g === 'she-devil') { await page.waitForFunction(() => window.SheDevil, null, T); for (const m of [0, 1, 2, 3]) { await page.evaluate((k) => { SheDevil.startMission(k); }, m); await page.waitForTimeout(2500); await page.evaluate(() => { [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.textContent.trim() === 'GO').pop()?.click(); }); await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas:not([id*=map])')) e.style.opacity = 0; }); await page.keyboard.down('KeyW'); await page.waitForTimeout(8000); await page.keyboard.up('KeyW'); await shot(); } }
    else if (g === 'gate70') { await page.waitForFunction(() => window.GATE70, null, T); await page.waitForTimeout(3000); await page.evaluate(() => { GATE70.start(); }); await page.waitForTimeout(9000); }
    else await page.waitForTimeout(20000);
    await shot(); res[g] = errors.length ? 'FAIL ' + errors[0] : 'ok'; if (errors.length) failed = true;
  } catch (e) { failed = true; res[g] = 'FAIL ' + String(e.message).slice(0, 200) + ' | ' + (errors[0] || ''); await page.screenshot({path: `${out}/${g}-fail.png`, timeout: 60000}).catch(() => {}); }
  await page.context().close();
}
console.log(JSON.stringify(res, null, 1)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
