import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

// Esercita il componente del telefono con touch multiplo reale di Chromium e un gamepad standard controllabile.
const root = fileURLToPath(new URL('../', import.meta.url));
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
let browser;
try {
  await server.listen(); browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await page.route('**/controllo-tv-test', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}main{height:100dvh}</style>
    <main></main><script type="module">
      import {avviaController} from '/src/tv/controller.js';
      window.messaggi = []; window.gp = null;
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.gp]});
      window.pad = avviaController(document.querySelector('main'), p=>window.messaggi.push(p));
    </script>` }));
  await page.goto(server.resolvedUrls.local[0] + 'controllo-tv-test');
  await page.waitForFunction(() => window.pad);
  const cdp = await page.context().newCDPSession(page);
  const ultimo = () => page.evaluate(() => window.messaggi.at(-1));
  const imposta = s => page.evaluate(s => window.pad.aggiorna(s), s);
  const netto = p => p.assi.every(v => !v) && p.tasti.every(v => !v);
  const punto = async (selector, id) => {
    const r = await page.locator(selector).boundingBox(); assert.ok(r, selector);
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, id };
  };
  const dito = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function verificaTasto(selector, indice) {
    await page.evaluate(() => { window.messaggi = []; }); await page.locator(selector).tap();
    assert.ok(await page.evaluate(i => window.messaggi.some(p => p.tasti[i] === 1), indice), selector);
    assert.ok(netto(await ultimo()));
  }
  await verificaTasto('.tvp-croce [aria-label="Su"]', 12);
  await verificaTasto('.tvp-conferma', 0); await verificaTasto('.tvp-indietro', 1);
  await imposta({ menu: false, possesso: true, chiamate: ['Incrocio', 'Entrata', 'Giro', 'Blocco'] });
  let leva = await punto('[data-levetta]', 1); const tiro = await punto('.tvp-griglia [data-mano="tiro"]', 2);
  await dito('touchStart', [leva]); leva = { ...leva, x: leva.x + 70, y: leva.y - 20 };
  await dito('touchMove', [leva]); await dito('touchStart', [leva, tiro]);
  let p = await ultimo(); assert.ok(p.assi[0] > .8 && p.assi[1] < -.1 && p.tasti[2] === 1);
  assert.ok(Math.hypot(p.assi[0], p.assi[1]) <= 1.00001);
  await page.waitForFunction(() => window.messaggi.filter(p => p.tasti[2] === 1).length >= 2);
  await dito('touchEnd', []); assert.ok(netto(await ultimo()));
  const passa = await punto('[data-mano="passa"]', 2);
  await page.evaluate(() => { window.messaggi = []; });
  await dito('touchStart', [tiro]); await dito('touchMove', [passa]); await dito('touchEnd', []);
  assert.ok(await page.evaluate(() => window.messaggi.some(p => p.tasti[2] && p.tasti[0])), 'scorrendo da tiro a passa si scarica la palla');
  assert.ok(netto(await ultimo()));
  await verificaTasto('.tvp-sprint', 7); await verificaTasto('.tvp-precisione', 5);
  await page.locator('[data-apri]').tap(); assert.equal(await page.locator('[data-schema="0"]').textContent(), 'Incrocio');
  await verificaTasto('[data-schema="0"]', 12); assert.ok(await page.locator('.tvp-pannello').isHidden());
  await page.locator('[data-apri]').tap(); await verificaTasto('.tvp-pannello [data-pad="10"]', 10);
  await page.locator('[data-apri]').tap(); await verificaTasto('.tvp-pannello [data-pad="8"]', 8);
  await page.locator('[data-apri]').tap(); await verificaTasto('.tvp-pannello [data-pad="6"]', 6);
  await imposta({ possesso: false, uscitaPortiere: true }); await verificaTasto('[data-mano="passa"]', 0);
  assert.equal(await page.locator('[data-mano="passa"]').textContent(), 'Contrasta');
  await verificaTasto('[data-mano="tiro"]', 4); await verificaTasto('[data-mano="speciale"]', 3);
  await verificaTasto('[data-mano="comando"]', 1); await verificaTasto('.tvp-pausa', 9);
  await imposta({ rigore: 'parata' }); leva = await punto('[data-levetta]', 1);
  await dito('touchStart', [leva]); await dito('touchMove', [{ ...leva, y: leva.y - 55 }]);
  p = await ultimo(); assert.equal(p.assi[1], 0); assert.ok(p.assi[3] < -.8);
  await dito('touchEnd', []); await verificaTasto('[data-mano="rigore"]', 2);
  await imposta({ rigore: 'tiro' }); leva = await punto('[data-levetta]', 1);
  await dito('touchStart', [leva]); await dito('touchMove', [{ ...leva, x: leva.x - 55 }]);
  p = await ultimo(); assert.ok(p.assi[0] < -.8); assert.equal(p.assi[2], 0);
  await dito('touchCancel', []); assert.ok(netto(await ultimo()));
  await page.evaluate(() => {
    window.gp = { index: 0, id: 'Backbone', mapping: 'standard', connected: true,
      axes: [.4,-.3,.19,-.87], buttons: Array.from({ length: 17 }, (_,i) => ({ value: i === 7 ? .73 : 0, pressed: i === 7 })) };
  });
  await page.waitForFunction(() => window.messaggi.at(-1).tasti[7] === .73);
  assert.deepEqual((await ultimo()).assi,[.4,-.3,.19,-.87]);
  await imposta({ rigore: null, possesso: true });
  await page.evaluate(() => { window.gp.axes.fill(0); window.gp.buttons[7]={value:0,pressed:false}; });
  await page.waitForFunction(() => window.messaggi.at(-1).tasti[7] === 0);
  await page.waitForTimeout(70);
  await page.evaluate(() => { window.gp.buttons[7]={value:.73,pressed:true}; window.gp.axes[0]=.8; });
  await page.waitForSelector('.tvp-sprint.tvp-pad-premuto');
  assert.equal(await page.locator('.tvp-sprint').evaluate(b=>getComputedStyle(b).outlineStyle),'solid');
  assert.ok(await page.locator('[data-levetta]').evaluate(b=>b.classList.contains('tvp-leva-pad')));
  await page.evaluate(() => window.dispatchEvent(new Event('blur'))); assert.ok(netto(await ultimo()));
  assert.equal(await page.locator('.tvp-pad-premuto').count(),0);
  await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(170); assert.ok(netto(await ultimo()));
  await page.evaluate(() => { window.gp.axes.fill(0); window.gp.buttons[7] = { value: 0, pressed: false }; });
  await page.waitForTimeout(120); await page.evaluate(() => { window.gp.buttons[7] = { value: .65, pressed: true }; });
  await page.waitForFunction(() => window.messaggi.at(-1).tasti[7] === .65);
  await page.evaluate(() => window.dispatchEvent(new Event('orientationchange'))); assert.ok(netto(await ultimo()));
  await imposta({ menu: true, rigore: null });
  await page.evaluate(() => { window.gp.buttons[0]={value:1,pressed:true}; window.gp.axes[0]=-1; });
  await page.waitForSelector('.tvp-conferma.tvp-pad-premuto');
  await page.waitForSelector('.tvp-croce [aria-label="Sinistra"].tvp-pad-premuto');
  await page.evaluate(() => { window.gp=null;window.dispatchEvent(new Event('gamepaddisconnected')); }); assert.ok(netto(await ultimo()));
  await imposta({ menu:false, rigore:null, possesso:true });
  for(const [width,height] of [[844,390],[390,844],[568,320]]){
    await page.setViewportSize({width,height});
    for(const s of ['[data-levetta]','.tvp-griglia [data-mano="tiro"]','[data-apri]','.tvp-precisione']){
      const r=await page.locator(s).boundingBox();assert.ok(r && r.x>=0 && r.y>=0 && r.x+r.width<=width+.5 && r.y+r.height<=height+.5,`${s} fuori da ${width}×${height}`);
    }
  }
  assert.ok(await page.evaluate(() => window.messaggi.every(p => Object.keys(p).sort().join() === 'assi,tasti,tipo' && p.assi.length===4 && p.tasti.length===17)));
  await page.evaluate(()=>window.pad.chiudi()); assert.ok(netto(await ultimo()));
  const n=await page.evaluate(()=>window.messaggi.length);await page.waitForTimeout(180);assert.equal(await page.evaluate(()=>window.messaggi.length),n);
  console.log('Controller TV: touch simultaneo, tenuta e rilascio, menu, schemi, rigori, Backbone simulato con tasti e levetta evidenziati, sospensione e tre formati verificati.');
} finally { await browser?.close(); await server.close(); }
