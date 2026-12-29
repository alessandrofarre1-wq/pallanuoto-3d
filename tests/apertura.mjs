// Eseguire dopo npm run build. In alternativa --url=… usa una build già servita.
import assert from 'node:assert/strict';
import {chromium, devices} from 'playwright';
import {preview} from 'vite';

const indirizzo = process.argv.find(arg => arg.startsWith('--url='))?.slice(6);
const server = indirizzo ? null : await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
const url = indirizzo || server.resolvedUrls.local[0];
const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});

async function prova(opzioni, verifica, verificaInstallazione=false) {
  const contesto = await browser.newContext({...devices['iPhone 14 Pro'],...opzioni});
  try {
    contesto.setDefaultTimeout(60000);
    if (!verificaInstallazione) {
      await contesto.addInitScript(() => localStorage.setItem('waterpolo7-avviso-installazione','chiuso'));
    }
    const pagina = await contesto.newPage();
    await verifica(pagina);
  } finally { await contesto.close(); }
}
const dialogo = pagina => pagina.locator('#aperturaFilm');
const apri = pagina => pagina.goto(url,{waitUntil:'commit'});
const file = /\/film\/apertura-waterpolo7(?:-30)?\.mp4(?:\?[^#]*)?$/;
const attendiHome = pagina => pagina.locator('#vHome.on [data-va=squadre]').waitFor({timeout:120000});
const attendiDisegno = pagina => pagina.waitForFunction(() => window.__pallanuoto?.renderer.info.render.frame > 0,
  null,{timeout:120000,polling:150});
let edizione;

async function simulaDecoder(pagina, profilo) {
  const risorse = new Set();
  pagina.on('request',richiesta => { if (file.test(richiesta.url())) risorse.add(richiesta.url()); });
  await pagina.addInitScript(profilo => {
    window.__avviiFilm = [];
    document.addEventListener('loadstart',evento => {
      const video = evento.target;
      if (video.matches?.('#aperturaFilm video[src]')) window.__avviiFilm.push(video.src);
    },true);
    const decodingInfo = configurazione => {
      const esito = {
        supported:true, smooth:configurazione.video.framerate <= 30 || profilo !== 'non fluido',
        powerEfficient:profilo !== 'non efficiente'
      };
      if (profilo === 'in attesa') return new Promise(resolve => { window.__concludiProfilo = () => resolve(esito); });
      return Promise.resolve(esito);
    };
    Object.defineProperty(navigator,'mediaCapabilities',{
      configurable:true, value:profilo === 'assente' ? undefined : {decodingInfo}
    });
  },profilo);
  return risorse;
}

async function verificaUnicoFilm(pagina, risorse, fps) {
  const nome = fps === 60 ? 'apertura-waterpolo7.mp4' : 'apertura-waterpolo7-30.mp4';
  const atteso = new URL(`film/${nome}?v=${edizione}`,pagina.url()).href;
  // Le richieste Range sullo stesso MP4 sono legittime. Un secondo avvio dello
  // stesso file o un download, anche parziale, dell'altro film sono regressioni.
  assert.deepEqual([...risorse],[atteso]);
  assert.deepEqual(await pagina.evaluate(() => window.__avviiFilm),[atteso]);
}

const attendiAvvio = pagina => pagina.waitForFunction(() => document.querySelector('#aperturaFilm video').currentTime > 0,
  null,{polling:100});

async function apriPrimaDellaScelta(pagina) {
  const ora = new Date('2026-01-15T12:00:00Z');
  await pagina.clock.install({time:ora});
  await pagina.clock.pauseAt(new Date('2026-01-15T13:00:00Z'));
  await apri(pagina);
  await pagina.waitForLoadState('domcontentloaded');
  assert.equal(await pagina.evaluate(() => typeof window.__concludiProfilo),'function');
  assert.equal(await dialogo(pagina).locator('video').getAttribute('src'),null);
}

async function toccaPrimaDellaScelta(pagina, nome) {
  // L'orologio è fermo: invia il vero gesto touch senza attendere fotogrammi di animazione.
  const riquadro = await pagina.getByRole('button',{name:nome}).boundingBox();
  assert.ok(riquadro,`Il comando «${nome}» deve essere visibile durante la scelta`);
  await pagina.touchscreen.tap(riquadro.x+riquadro.width/2,riquadro.y+riquadro.height/2);
}

try {
  await prova({},async pagina => {
    const risorse = await simulaDecoder(pagina,'fluido');
    // Valore salvato dalla prima edizione nella stessa scheda, prima dell’aggiornamento.
    await pagina.addInitScript(() => {
      if (!sessionStorage.getItem('waterpolo7-apertura-vista')) sessionStorage.setItem('waterpolo7-apertura-vista','1');
    });
    const caricato = pagina.waitForResponse(r => file.test(r.url()) && r.ok());
    await apri(pagina);
    const risposta = await caricato;
    edizione = new URL(risposta.url()).searchParams.get('v');
    assert.match(edizione ?? '', /^[0-9a-f]{16}$/);
    assert.equal(await pagina.evaluate(() => sessionStorage.getItem('waterpolo7-apertura-vista')),edizione);
    await attendiAvvio(pagina);
    const video = dialogo(pagina).locator('video');
    assert.deepEqual(await video.evaluate(v => [v.muted,v.playsInline,getComputedStyle(v).objectFit]),[true,true,'contain']);
    await pagina.evaluate(() => {
      const v = document.querySelector('#aperturaFilm video');
      v.addEventListener('ended',() => {window.__filmFinito = true;},{once:true});
    });
    await pagina.getByRole('button',{name:'Attiva audio'}).tap();
    assert.equal(await video.evaluate(v => v.muted),false);
    await pagina.getByRole('button',{name:'Disattiva audio'}).tap();
    assert.equal(await video.evaluate(v => v.muted),true);
    const durata = await video.evaluate(v => v.duration);
    assert.ok(Number.isFinite(durata) && durata > 0);
    await dialogo(pagina).waitFor({state:'hidden',timeout:Math.ceil(durata*1000)+20000});
    assert.equal(await pagina.evaluate(() => window.__filmFinito),true,'il film deve terminare sul suo ultimo fotogramma');
    await verificaUnicoFilm(pagina,risorse,60);
    await pagina.locator('#pwaDialogo[open]').waitFor({timeout:20000});
    await pagina.locator('#pwaChiudi').click();
    await attendiDisegno(pagina);
    await attendiHome(pagina);
    let richieste = 0;
    pagina.on('request',r => { if (file.test(r.url())) richieste++; });
    await pagina.reload({waitUntil:'domcontentloaded'});
    await attendiHome(pagina);
    assert.equal(richieste,0,'alla riapertura della Home nello stesso tab il film deve restare chiuso');
  },true);

  await prova({viewport:{width:844,height:390}},async pagina => {
    const risorse = await simulaDecoder(pagina,'non fluido');
    await apri(pagina);
    await dialogo(pagina).waitFor();
    await attendiAvvio(pagina);
    await verificaUnicoFilm(pagina,risorse,30);
    assert.equal(await dialogo(pagina).locator('video').evaluate(v => getComputedStyle(v).objectFit),'contain');
    await pagina.keyboard.press('Escape');
    await dialogo(pagina).waitFor({state:'hidden'});
    // Un comando ordinario della Home verifica anche il ripristino dell'input.
    await attendiHome(pagina);
    await pagina.locator('#vHome [data-va=squadre]').click();
    await pagina.locator('#vSquadre.on').waitFor();
  });

  await prova({},async pagina => {
    // La Home deve accettare il primo tocco anche con il modulo del gioco ancora in rete.
    const risorse = await simulaDecoder(pagina,'in attesa');
    let consenti;
    const sblocco = new Promise(resolve => { consenti = resolve; });
    await pagina.route('**/assets/main-*.js',async route => { await sblocco; await route.continue(); });
    const richiesto = pagina.waitForRequest('**/assets/main-*.js');
    await apriPrimaDellaScelta(pagina);
    await toccaPrimaDellaScelta(pagina,'Salta intro');
    assert.equal(await dialogo(pagina).evaluate(el => el.open),false);
    await pagina.evaluate(() => window.__concludiProfilo());
    await pagina.clock.resume();
    await dialogo(pagina).waitFor({state:'hidden'});
    await attendiHome(pagina);
    await richiesto;
    assert.equal(await pagina.locator('#menu').evaluate(el => getComputedStyle(el).position),'fixed');
    assert.equal(await pagina.locator('#vHome').getAttribute('aria-busy'),'true');
    await pagina.locator('#vHome [data-va=carriera]').tap();
    consenti();
    await pagina.locator('#vCarriera.on').waitFor();
    await attendiDisegno(pagina);
    assert.deepEqual([...risorse],[],'la risposta del decoder dopo Salta non deve scaricare il film');
    assert.deepEqual(await pagina.evaluate(() => window.__avviiFilm),[]);
  });

  await prova({},async pagina => {
    const risorse = await simulaDecoder(pagina,'in attesa');
    await apriPrimaDellaScelta(pagina);
    await toccaPrimaDellaScelta(pagina,'Attiva audio');
    const video = dialogo(pagina).locator('video');
    assert.equal(await video.evaluate(v => v.muted),false);
    assert.match(await video.getAttribute('src') ?? '',/\/apertura-waterpolo7-30\.mp4\?v=/);
    await pagina.evaluate(() => window.__concludiProfilo());
    await pagina.clock.resume();
    await attendiAvvio(pagina);
    assert.deepEqual(await video.evaluate(v => [v.muted,v.paused]),[false,false]);
    await verificaUnicoFilm(pagina,risorse,30);
    await pagina.getByRole('button',{name:'Salta intro'}).tap();
  });

  await prova({reducedMotion:'reduce'},async pagina => {
    let richieste = 0;
    await pagina.route(file,route => { richieste++; return route.abort(); });
    await apri(pagina);
    await attendiHome(pagina);
    assert.equal(await dialogo(pagina).evaluate(el => el.open),false);
    assert.equal(richieste,0,'movimento ridotto evita anche lo scaricamento');
    await pagina.locator('#vHome [data-va=comandi]').tap();
    await pagina.locator('#vComandi.on').waitFor();
    await attendiDisegno(pagina);
  });

  await prova({},async pagina => {
    const risorse = await simulaDecoder(pagina,'non efficiente');
    await apri(pagina);
    await dialogo(pagina).waitFor();
    await attendiAvvio(pagina);
    await verificaUnicoFilm(pagina,risorse,30);
    await pagina.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    });
    assert.equal(await dialogo(pagina).evaluate(el => el.open),false,'il rientro nella stessa pagina conserva la Home');
  });

  await prova({},async pagina => {
    // Un tasto fisico tenuto alla chiusura del film non deve scegliere una modalità.
    const risorse = await simulaDecoder(pagina,'assente');
    await pagina.addInitScript(() => {
      const buttons = Array.from({length:17},() => ({pressed:false,value:0}));
      const pad = {index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons};
      Object.defineProperty(navigator,'getGamepads',{value:() => [pad]});
      window.__premiStart = stato => {buttons[9] = {pressed:stato,value:Number(stato)};};
    });
    await apri(pagina);
    await dialogo(pagina).waitFor();
    await attendiAvvio(pagina);
    await verificaUnicoFilm(pagina,risorse,30);
    await pagina.evaluate(async () => {
      window.__premiStart(true);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.__premiStart(false);
    });
    await dialogo(pagina).waitFor({state:'hidden',timeout:3000});
    await attendiHome(pagina);
  });

  for (const guasto of ['errore','attesa']) {
    await prova({},async pagina => {
      const richiesta = pagina.waitForRequest(file);
      await pagina.route(file,route => {
        if (guasto === 'errore') return route.abort();
        // Il server ha ricevuto la richiesta ma non invia il primo fotogramma.
      });
      await apri(pagina);
      await richiesta;
      await dialogo(pagina).waitFor({state:'hidden',timeout:15000});
      assert.equal(await pagina.locator('#menu').evaluate(menu => menu.inert),false);
      await attendiDisegno(pagina);
    });
  }
  console.log('PASS apertura: film a 60/30 fps, scelta durante un gesto, unico download, audio, fine, installazione, ritorno, tastiera, gamepad, movimento ridotto e rete.');
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
}
