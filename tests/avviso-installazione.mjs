// La pagina contiene il markup, i fogli di stile e il controller reali. Qui il
// tempo del browser e la navigazione sono controllati, senza inizializzare WebGL.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function verificaAvvisoMobile(browser, root) {
  const origine = 'https://installazione.test';
  const memoria = 'waterpolo7-avviso-installazione';
  // Questa fixture copre il timer del solo avviso, indipendentemente da video e motore.
  const html = (await readFile(join(root,'index.html'),'utf8')).replace(
    /<script type="module" src="\.\/src\/(?:apertura|avvio-gioco)\.js"><\/script>/g, '');
  async function pagina(userAgent, piattaforma, viewport, opzioni={}) {
    const contesto = await browser.newContext({userAgent, viewport, isMobile:true, hasTouch:true});
    const pg = await contesto.newPage();
    const base = opzioni.base || '/';
    await pg.route(origine+'/**', async r => {
      const indirizzo = new URL(r.request().url()).pathname;
      if (indirizzo === base) return r.fulfill({contentType:'text/html',body:html});
      const percorso = '/' + indirizzo.slice(base.length);
      if (percorso === '/src/installazione.js' || percorso.endsWith('.css')) {
        return r.fulfill({contentType:percorso.endsWith('.css')?'text/css':'text/javascript',body:await readFile(join(root,percorso))});
      }
      return r.fulfill({status:204});
    });
    await pg.addInitScript(({piattaforma, opzioni, memoria}) => {
      Object.defineProperty(navigator,'platform',{value:piattaforma});
      Object.defineProperty(navigator,'maxTouchPoints',{value:5});
      // I casi senza API riproducono anche i browser Android che non la offrono.
      Object.defineProperty(navigator,'getInstalledRelatedApps',{value:opzioni.verifica ? () => {
        window.chiamateVerifica = (window.chiamateVerifica || 0) + 1;
        const url = document.querySelector('link[rel="manifest"]').href;
        if (opzioni.verifica === 'mia') return Promise.resolve([{platform:'webapp',url}]);
        if (opzioni.verifica === 'altre') return Promise.resolve([
          {platform:'webapp',url:location.origin + '/altra-app/manifest.webmanifest'},
          {platform:'webapp',url:url.replace(location.host,'altro.test')}, {platform:'play',url}
        ]);
        if (opzioni.verifica === 'errore') return Promise.reject(Error('API non concessa'));
        return new Promise(r => { window.confermaApp = () => r([{platform:'webapp',url}]); });
      } : undefined});
      if (opzioni.standalone) Object.defineProperty(navigator,'standalone',{value:true});
      if (opzioni.nota) localStorage.setItem(memoria,'installata');
      window.vistaDiProva = vista => {
        document.querySelectorAll('#menu>.vista').forEach(el => el.classList.toggle('on',el.id.toLowerCase() === 'v'+vista));
        document.getElementById('menu').dataset.vista = vista;
      };
      document.addEventListener('DOMContentLoaded',() => window.vistaDiProva('home'),{once:true});
    },{piattaforma,opzioni,memoria});
    await pg.clock.install({time:new Date('2026-01-01T10:00:00Z')});
    await pg.clock.pauseAt(new Date('2026-01-01T10:00:01Z'));
    await pg.goto(origine+base);
    return pg;
  }
  const android = 'Mozilla/5.0 (Linux; Android 13; SM-T970) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
  const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1';
  const ritratto = {width:390,height:844}, orizzontale = {width:844,height:390}, tablet = {width:1400,height:876};
  const aperto = pg => pg.locator('#pwaDialogo').evaluate(d => d.open);
  const clic = (pg,id) => pg.locator('#'+id).click({force:true});

  // Allo scadere dei dieci secondi il film può ancora occupare la Home.
  const duranteFilm = await pagina(android,'Linux',tablet);
  try {
    await duranteFilm.evaluate(() => {
      document.body.classList.add('film-in-apertura');
      document.getElementById('aperturaFilm').showModal();
    });
    await duranteFilm.clock.fastForward(10000);
    assert.equal(await aperto(duranteFilm),false,'l’avviso aspetta che finisca il film');
    await duranteFilm.evaluate(() => {
      document.getElementById('aperturaFilm').close();
      document.body.classList.remove('film-in-apertura');
    });
    assert.equal(await aperto(duranteFilm),true,'alla chiusura del film sono già trascorsi i dieci secondi');
  } finally { await duranteFilm.context().close(); }

  const ios = await pagina(phone,'iPhone',ritratto);
  try {
    await ios.clock.fastForward(9999);
    assert.equal(await aperto(ios),false);
    await ios.evaluate(() => window.vistaDiProva('comandi'));
    await ios.clock.fastForward(1);
    assert.equal(await aperto(ios),false,'la guida comandi resta leggibile');
    await ios.evaluate(() => {
      document.getElementById('menu').style.display = 'none';
      document.body.classList.add('gioco');
      window.vistaDiProva('home');
    });
    assert.equal(await aperto(ios),false,'il menu invisibile non interrompe la partita');
    await ios.evaluate(() => {
      document.getElementById('menu').style.display = '';
      document.body.classList.remove('gioco');
      document.querySelector('#vHome [data-va="squadre"]').focus();
    });
    assert.equal(await aperto(ios),true);
    assert.equal(await ios.evaluate(() => document.activeElement.id),'pwaCome');
    await ios.keyboard.press('Shift+Tab');
    assert.equal(await ios.evaluate(() => document.activeElement.id),'pwaChiudi');
    await clic(ios,'pwaCome');
    assert.deepEqual(await ios.locator('#pwaPassaggi section:visible').getAttribute('data-pwa-sistema'),'ios');
    assert.equal(await ios.locator('#pwaCome').isVisible(),false);
    await ios.setViewportSize(orizzontale);
    const box = await ios.locator('#pwaDialogo').boundingBox(), x = await ios.locator('#pwaChiudi').boundingBox();
    assert.ok(box.y>=0 && box.y+box.height<=orizzontale.height && x.width>=44 && x.height>=44);
    await ios.keyboard.press('Escape');
    assert.equal(await aperto(ios),false);
    assert.equal(await ios.evaluate(() => document.activeElement.dataset.va),'squadre');
    await ios.reload();
    await ios.clock.fastForward(10001);
    assert.equal(await aperto(ios),false,'la chiusura dura oltre la sessione');
    await ios.evaluate(() => window.vistaDiProva('info'));
    await clic(ios,'pwaApriGuida');
    assert.equal(await ios.locator('#pwaPassaggi').isVisible(),true);
    await clic(ios,'pwaChiudi');
    assert.equal(await ios.evaluate(() => document.activeElement.id),'pwaApriGuida');
  } finally { await ios.context().close(); }

  for (const [ua,piattaforma,guida] of [[mac,'MacIntel','ios'],[android,'Linux armv8l','android'],[android+' SamsungBrowser/24.0','Linux armv8l','samsung']]) {
    const pg = await pagina(ua,piattaforma,tablet);
    try {
      await pg.clock.fastForward(10000);
      assert.equal(await aperto(pg),true);
      await clic(pg,'pwaCome');
      assert.equal(await pg.locator('#pwaPassaggi section:visible').getAttribute('data-pwa-sistema'),guida);
      if (guida === 'android') {
        await pg.evaluate(() => {
          window.apertureNative = 0;
          const evento = new Event('beforeinstallprompt',{cancelable:true});
          evento.prompt = async () => { window.apertureNative++; };
          evento.userChoice = Promise.resolve({outcome:'accepted'});
          window.dispatchEvent(evento);
        });
        assert.equal(await pg.evaluate(() => window.apertureNative),0);
        await clic(pg,'pwaInstallaGuida');
        assert.equal(await pg.evaluate(() => window.apertureNative),1);
        await pg.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
        assert.equal(await aperto(pg),false);
        assert.equal(await pg.evaluate(k => localStorage.getItem(k),memoria),'installata');
      } else {
        await clic(pg,'pwaChiudi');
        assert.equal(await pg.evaluate(k => localStorage.getItem(k),memoria),'chiuso');
      }
    } finally { await pg.context().close(); }
  }
  for (const [ua,piattaforma,opzioni] of [[android,'Linux',{nota:true}],[phone,'iPhone',{standalone:true}],['Mozilla/5.0 (Windows NT 10.0; Win64; x64)','Win32',{}]]) {
    const pg = await pagina(ua,piattaforma,tablet,opzioni);
    try {
      await pg.clock.fastForward(20000);
      assert.equal(await aperto(pg),false,'app installata o desktop touch');
      if (opzioni.nota) {
        await pg.evaluate(() => window.vistaDiProva('info'));
        await clic(pg,'pwaApriGuida');
        assert.equal(await pg.locator('#pwaPassaggi').isVisible(),true);
      }
    } finally { await pg.context().close(); }
  }
  for (const base of ['/','/pallanuoto-3d/']) {
    const pg = await pagina(android,'Linux',tablet,{verifica:'mia',base});
    try {
      await pg.clock.fastForward(11000);
      assert.equal(await pg.evaluate(() => window.chiamateVerifica),1);
      assert.equal(await pg.evaluate(k => localStorage.getItem(k),memoria),'installata');
      assert.equal(await aperto(pg),false,'WebAPK precedente riconosciuta a '+base);
      await pg.evaluate(() => window.vistaDiProva('info'));
      await clic(pg,'pwaApriGuida');
      assert.equal(await pg.locator('#pwaPassaggi').isVisible(),true);
    } finally { await pg.context().close(); }
  }
  for (const verifica of ['altre','errore']) {
    const pg = await pagina(android,'Linux',tablet,{verifica,base:'/pallanuoto-3d/'});
    try {
      await pg.clock.fastForward(10000);
      assert.equal(await aperto(pg),true,verifica);
      assert.equal(await pg.evaluate(k => localStorage.getItem(k),memoria),null);
      // Un'altra scheda dello stesso sito chiude l'avviso su entrambe.
      await pg.evaluate(() => {
        window.preferenzaAltraScheda = new Promise(r =>
          window.addEventListener('storage',e => r([e.key,e.newValue]),{once:true}));
      });
      const altra = await pg.context().newPage();
      await altra.route(origine+'/**',r => r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
      await altra.goto(origine+'/altra-scheda');
      await altra.evaluate(k => localStorage.setItem(k,'chiuso'),memoria);
      await pg.bringToFront();
      await pg.clock.runFor(50);
      assert.deepEqual(await pg.evaluate(() => window.preferenzaAltraScheda),[memoria,'chiuso']);
      assert.equal(await aperto(pg),false);
      await altra.close();
    } finally { await pg.context().close(); }
  }
  for (const confermaInTempo of [true,false]) {
    const pg = await pagina(android,'Linux',tablet,{verifica:'sospesa'});
    try {
      // Conta anche un'apertura chiusa subito nello stesso turno, invisibile al solo controllo finale.
      await pg.evaluate(() => {
        window.apertureInvito = 0;
        const d=document.getElementById('pwaDialogo');
        const mostra=d.showModal.bind(d);
        d.showModal=()=>{ window.apertureInvito++; mostra(); };
      });
      await pg.clock.fastForward(10000);
      assert.equal(await aperto(pg),false);
      if (confermaInTempo) {
        await pg.evaluate(() => window.confermaApp());
        await pg.clock.fastForward(1000);
        assert.equal(await pg.evaluate(() => window.apertureInvito),0);
      } else {
        await pg.clock.fastForward(1000);
        assert.equal(await aperto(pg),true,'il browser bloccato non nasconde la guida');
        await pg.evaluate(() => window.confermaApp());
        assert.equal(await aperto(pg),false,'risultato tardivo sulla sola proposta automatica');
      }
    } finally { await pg.context().close(); }
  }
  console.log('PASS avviso mobile: 10 secondi, attesa della Home, partita e comandi, iPadOS desktop, Android e Samsung tablet, X/Escape, focus, riapertura, memoria fra schede, rilevamento WebAPK a entrambi i prefissi, risposte lente/estranee/rifiutate e proposta nativa su richiesta.');
}
