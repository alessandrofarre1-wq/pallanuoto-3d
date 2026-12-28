// Due dispositivi con WebGL2 e un collegamento WebRTC reale: per impostazione
// iniziale disegna il telefono. Il renderer TV è una scelta esplicita nella lobby.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const pubblico = process.argv.includes('--segnale-pubblico');
let segnale, vite, browser;
function attendi(frame, fn, arg) {
  return frame.waitForFunction(fn, arg, { timeout:45000, polling:80 });
}
try {
  let indirizzo;
  if (!pubblico) {
    segnale = spawn(process.execPath, ['--input-type=module','-e',
      "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:0},server=>process.send(server.address().port));"],
    { cwd:root, stdio:['ignore','ignore','inherit','ipc'] });
    const [porta] = await once(segnale, 'message');
    indirizzo = 'http://127.0.0.1:' + porta;
  }
  vite = await createServer({ root, logLevel:'error', server:{ host:'127.0.0.1', port:0, hmr:false, watch:null },
    define:{ 'import.meta.env.VITE_TV_SEGNALE':JSON.stringify(indirizzo || '') } });
  await vite.listen();
  const base = 'http://127.0.0.1:' + vite.httpServer.address().port;
  browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'] });

  async function coppia(video) {
    const schermo = await browser.newContext({ viewport:{width:800,height:450} });
    const mobile = await browser.newContext({ viewport:{width:844,height:390}, isMobile:true, hasTouch:true });
    let gioco, tv, telefono;
    try {
      await schermo.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        window.contestiTV = 0;
        HTMLCanvasElement.prototype.getContext = function(tipo,...args) {
          if (tipo.includes('webgl')) ++window.contestiTV;
          return get.call(this,tipo,...args);
        };
      });
      tv = await schermo.newPage();
      telefono = await mobile.newPage();
      console.log(video ? 'Abbinamento con la TV che riceve il video' : 'Abbinamento con la TV che esegue il gioco');
      tv.setDefaultTimeout(20000);
      telefono.setDefaultTimeout(20000);
      const errori = [];
      tv.on('pageerror', e => errori.push(e.message));
      telefono.on('pageerror', e => errori.push(e.message));
      await tv.goto(base + '/tv.html');
      await attendi(tv, () => document.querySelector('#stato').textContent === 'In attesa del telefono.');
      const codice = (await tv.locator('#codice').innerText()).replace(/\s/g, '');
      assert.equal(await tv.locator('#grafica-abbinata').inputValue(), 'telefono');
      assert.equal(await tv.evaluate(() => window.contestiTV), 0);
      console.log('Codice attivo sul server di abbinamento');
      assert.match(codice,/^[2-9A-HJ-NP-Z]{8}$/);
      assert.ok(await tv.locator('#qr').evaluate(c => c.getContext('2d').getImageData(0,0,c.width,c.height).data.includes(0)));
      if (video) {
        await telefono.goto(base + '/tv.html');
        await telefono.locator('#codice-tv').fill(codice);
        await telefono.getByRole('button',{name:'Collega il telefono'}).click();
      } else {
        await tv.locator('#grafica-abbinata').selectOption('tv');
        assert.equal(await tv.locator('#grafica-abbinata').inputValue(), 'tv');
        await telefono.goto(base + '/tv.html#pad=' + codice);
      }
      const disegna = video ? telefono : tv;
      await disegna.locator('#partita-tv iframe').waitFor({timeout:35000});
      gioco = await (await disegna.locator('#partita-tv iframe').elementHandle()).contentFrame();
      await gioco.waitForFunction(() => window.__pallanuoto?.modelloPronto, null, {timeout:120000});
      console.log('Modello caricato sul dispositivo che disegna la vasca');
      if (video) {
        await tv.locator('#video-tv video').waitFor({state:'attached'});
        await gioco.locator('#vHome [data-va=squadre]').tap();
        await gioco.locator('#vSquadre .m-cta').tap();
        await gioco.locator('#goBtn').tap();
        await attendi(gioco, () => ['pregara','countdown','play','stop'].includes(window.__pallanuoto.game.state));
        const salta = gioco.locator('#pregaraSalta');
        if (await salta.isVisible()) await salta.tap();
        await attendi(tv, () => document.querySelector('video')?.readyState >= 2 && document.querySelector('video').videoWidth > 0);
        const tracce = await tv.locator('video').evaluate(v => v.srcObject.getTracks().map(t => t.kind).sort());
        assert.deepEqual(tracce, ['audio','video']);
        await attendi(tv, () => document.querySelector('video').currentTime > .1);
        assert.equal(await tv.locator('iframe').count(),0);
        await tv.locator('.tv-diretta-tabellone').waitFor();
        assert.equal(await tv.evaluate(() => window.contestiTV),0,'la TV decodifica il video senza aprire contesti 3D');
        const misure = tv.locator('#misure-video');
        assert.ok(await misure.isHidden());
        await tv.locator('#esci-tv').click();
        await misure.waitFor({timeout:45000});
        assert.match(await misure.locator('[data-misura=fps] dd').innerText(), /^\d+(?:,\d)? fps$/);
        const letture = await misure.locator('[data-misura]:visible').allInnerTexts();
        console.log('Misure mostrate sulla TV', letture.map(t => t.replace(/\s+/g,' ')).join(', '));
        await tv.locator('#riprova').click();
        assert.ok(await misure.isHidden());
        await telefono.close();
        await attendi(tv, () => document.querySelector('#stato').textContent.includes('Telefono scollegato'));
        assert.ok(await tv.locator('#qr').isVisible());
        assert.equal(await tv.locator('#grafica-abbinata').inputValue(), 'telefono');
        assert.equal((await tv.locator('#codice').innerText()).replace(/\s/g,''), codice);
        console.log('TV con WebGL2 disponibile: codice manuale, audio/video dal telefono e zero contesti 3D sul televisore.');
      } else {
        assert.equal(await telefono.locator('iframe').count(),0);
        await gioco.evaluate(() => {
          // Il primo disegno è già avvenuto. Qui misuriamo menu, simulazione e input.
          const g = window.__pallanuoto;
          g.senzaDisegno = g.senzaCorpi = true;
          g.renderer.render = () => {};
        });
        const ok = telefono.getByRole('button',{name:'Conferma sulla TV'});
        for (const vista of ['squadre','impostazioni']) {
          await ok.tap();
          await attendi(gioco, v => document.querySelector('#menu').dataset.vista === v, vista);
        }
        console.log('Squadre e impostazioni selezionate dal telefono');
        await ok.tap();
        await attendi(gioco, () => window.__pallanuoto.game.state === 'pregara');
        await attendi(gioco, () => document.activeElement?.id === 'pregaraSalta');
        await telefono.waitForTimeout(300);
        await ok.tap();
        await attendi(gioco, () => ['countdown','play','stop'].includes(window.__pallanuoto.game.state));
        console.log('Prepartita concluso dal telefono');
        await attendi(gioco, () => ['play','stop'].includes(window.__pallanuoto.game.state));
        console.log('Partita avviata');
        const tiri = await gioco.evaluate(() => {
          const g = window.__pallanuoto;
          const squadra = g.teams.find(t => t.human);
          const giocatore = squadra.players[4];
          Object.assign(giocatore, {x:4*squadra.dir,z:.5,fx:squadra.dir,fz:0,stunUntil:0,act:null,freeThrow:false});
          g.regole.giveBall(giocatore);
          g.__setCtrl(giocatore);
          return g.ball.revisioneTiro || 0;
        });
        const tiro = telefono.locator('[data-mano="tiro"]').filter({hasText:'Tiro'});
        await tiro.tap();
        await attendi(gioco, prima => (window.__pallanuoto.ball.revisioneTiro || 0) > prima,tiri);
        await telefono.close();
        await attendi(tv, () => document.querySelector('#stato').textContent.includes('Telefono scollegato'));
        await attendi(gioco, () => window.__pallanuoto.game.state === 'paused');
        await tv.locator('#pad-locale').click();
        assert.ok(await tv.locator('#partita-tv iframe').isVisible());
        // Il frame originale contiene ancora la stessa partita in pausa.
        assert.equal(await gioco.evaluate(() => window.__pallanuoto.game.state), 'paused');
        console.log('Grafica TV su richiesta, menu, prepartita, tiro e passaggio al gamepad locale dopo lo scollegamento.');
      }
      assert.deepEqual(errori,[]);
    } catch (e) {
      console.error(e.message);
      if (gioco) console.error('Stato del gioco', await gioco.evaluate(() => ({
        fase:window.__pallanuoto?.game.state, vista:document.querySelector('#menu')?.dataset.vista,
        focus:document.activeElement?.id, nascosta:document.hidden
      })).catch(() => null));
      throw e;
    } finally { await mobile.close(); await schermo.close(); }
  }
  const soloRicezione = process.argv.includes('--solo-ricezione');
  if (!soloRicezione) await coppia(false);
  if (!pubblico || soloRicezione) await coppia(true);
} finally {
  await browser?.close();
  await vite?.close();
  segnale?.kill();
}
