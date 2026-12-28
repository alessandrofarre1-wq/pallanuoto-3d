import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

// Sessione con il solo parent locale. Le frecce e i tasti percorrono il menu
// pubblicato e arrivano allo stesso update della partita di un pad USB.
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try {
  const errori=[];
  let page,gioco;
  async function apri(schermo){
    page=await browser.newPage({viewport:schermo==='telefono'?{width:852,height:393}:{width:980,height:550},deviceScaleFactor:schermo==='telefono'?3:1,hasTouch:schermo==='telefono'});
    page.on('pageerror',e=>errori.push(e.message));
    await page.route('**/host-prova-tv',r=>r.fulfill({contentType:'text/html',body:`<style>body{margin:0}iframe{width:100%;height:100%;position:fixed;inset:0;border:0}</style>
      <iframe src="./index.html?schermo=${schermo}&telecronaca=0"></iframe><script>
      const gioco=document.querySelector('iframe');
      window.stati=[];addEventListener('message',e=>{if(e.source===gioco.contentWindow&&e.data.tipo==='stato')stati.push(e.data)});
      window.manda=(ix=[],assi=[0,0,0,0])=>gioco.contentWindow.postMessage({waterpoloTV:1,tipo:'pad',tasti:Array.from({length:17},(_,i)=>Number(ix.includes(i))),assi},location.origin);
      </script>`}));
    await page.addInitScript(()=>{
      if(parent===window)return;
      const attese=new Map();let id=0,tempo=performance.now();
      window.requestAnimationFrame=cb=>{attese.set(++id,cb);return id;};
      window.cancelAnimationFrame=i=>attese.delete(i);
      window.passoTV=(n=1,hz=60)=>{for(let i=0;i<n;i++){
        const giro=[...attese.values()];attese.clear();tempo+=1000/hz;for(const cb of giro)cb(tempo);
      }};
      window.padLocale=null;
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.padLocale?[window.padLocale]:[]});
    });
    await page.goto(new URL('host-prova-tv',server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.stati?.length>0,null,{timeout:120000});
    gioco=page.frames().find(f=>f!==page.mainFrame());
    await gioco.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:50});
    await gioco.evaluate(()=>{
      const H=window.__pallanuoto;
      H.senzaDisegno=true;H.senzaCorpi=true;H.renderer.render=()=>{};
    });
  }
  await apri('tv');
  const passi=n=>gioco.evaluate(n=>window.passoTV(n),n);
  async function manda(tasti=[],assi=[0,0,0,0],rilascia=false){
    await page.evaluate(async({tasti,assi,rilascia})=>{
      window.manda(tasti,assi);if(rilascia)window.manda([]);
      await new Promise(fine=>setTimeout(fine,15));
    },{tasti,assi,rilascia});
  }
  async function tocca(i){await manda([i],undefined,true);await passi(2);}
  const fase=()=>gioco.evaluate(()=>window.__pallanuoto.game.state);
  const fuoco=()=>gioco.evaluate(()=>document.activeElement.dataset.sq||document.activeElement.id||document.activeElement.textContent.trim());
  const vista=()=>gioco.evaluate(()=>document.querySelector('#menu').dataset.vista);
  assert.equal(await vista(),'home');
  const bordoVisibile=()=>gioco.evaluate(()=>{
    const e=document.activeElement,cs=getComputedStyle(e);
    return e.matches('[data-tv-fuoco]') && document.querySelectorAll('[data-tv-fuoco]').length===1 && cs.outlineStyle==='solid' && parseInt(cs.outlineWidth)>=4;
  });
  assert.match(await fuoco(),/Partita singola/);assert.ok(await bordoVisibile());
  // Un iframe fratello con la stessa origin non rappresenta il telefono associato.
  await page.evaluate(async()=>{
    const fratello=document.createElement('iframe');fratello.hidden=true;
    fratello.srcdoc='<script>parent.document.querySelector("iframe").contentWindow.postMessage({waterpoloTV:1,tipo:"pad",assi:[0,0,0,0],tasti:[1,...Array(16).fill(0)]},parent.location.origin)<\/script>';
    const pronto=new Promise(f=>{fratello.onload=f;});document.body.append(fratello);await pronto;
  });
  await passi(2);assert.equal(await vista(),'home');
  await tocca(0);assert.equal(await vista(),'squadre');
  async function confermaColPad(selettore){
    await gioco.locator(selettore).focus();await passi(1);await tocca(0);
  }
  await confermaColPad('#btStrategieSquadre');
  await confermaColPad('#tatticaPrima [data-apri="schemaModifica"]');
  const selettoreRuolo='#schemaPiscina [data-schema-ruolo="2"]',ruolo=gioco.locator(selettoreRuolo);
  await ruolo.focus();await passi(1);
  const etichette=await ruolo.evaluate(async e=>{
    const {leggiMenuVideo}=await import('/src/tv/menu-video.js');
    const titolo=e.querySelector('title'),aria=e.getAttribute('aria-label'),nome=titolo.textContent;
    e.removeAttribute('aria-label');
    const daTitolo=leggiMenuVideo(document).scelta;
    titolo.textContent='';
    const daTesto=leggiMenuVideo(document).scelta;
    titolo.textContent=nome;e.setAttribute('aria-label',aria);
    return {daTitolo,daTesto,nome,numero:e.querySelector('text').textContent};
  });
  assert.equal(etichette.daTitolo,etichette.nome);assert.equal(etichette.daTesto,etichette.numero);
  await tocca(0);assert.equal(await ruolo.getAttribute('aria-pressed'),'true');
  await confermaColPad('#tatticaPrima [data-scheda-tattica="difesa"]');
  await confermaColPad('#tatticaPrima .tp-carta[data-schema="2"]');
  await confermaColPad('#tatticaPrima [data-apri="aiuti"]');
  const aiuto='#tatticaPrima [data-aiuto="1"]',marcava=await gioco.locator(aiuto).getAttribute('aria-pressed');
  await confermaColPad(aiuto);assert.notEqual(await gioco.locator(aiuto).getAttribute('aria-pressed'),marcava);
  await confermaColPad('#schemaSalva');assert.equal(await vista(),'squadre');
  const nomiSquadre=()=>gioco.evaluate(()=>[...document.querySelectorAll('.card-sq .cs-nome')].map(e=>e.textContent));
  const prima=await nomiSquadre();
  // Nel riquadro delle nazionali e nelle due schede si entra dalla croce, senza mouse.
  let scelta=false;
  for(const indice of [12,12,12,12,15,15,13,13,15,14,12,12]){
    await tocca(indice);
    scelta=await gioco.evaluate(()=>document.activeElement.matches('.card-sq [data-scorri], #elencoSq [data-sq]:not(.on):not(.altra)'));
    if(scelta)break;
  }
  assert.ok(scelta,'Il controller deve poter raggiungere la scelta della squadra');
  await tocca(0);
  assert.notDeepEqual(await nomiSquadre(),prima);
  await tocca(1);assert.equal(await vista(),'home');
  await tocca(0);await tocca(0);assert.equal(await vista(),'impostazioni');
  await manda([0]);await passi(3);assert.equal(await fase(),'pregara');
  await manda([0]);await passi(4);assert.equal(await fase(),'pregara','OK ancora tenuto non salta il prepartita appena aperto');
  await manda();await passi(2);await tocca(0);await passi(300);assert.equal(await fase(),'play');
  const posizione=()=>gioco.evaluate(()=>[window.__pallanuoto.ctrl.x,window.__pallanuoto.ctrl.z]);
  const partenza=await posizione();
  await manda([],[1,0,0,0]);await passi(12);
  assert.ok(await gioco.evaluate(()=>window.__pallanuoto.inp.schermoX>.9));
  const arrivo=await posizione();assert.ok(Math.hypot(arrivo[0]-partenza[0],arrivo[1]-partenza[1])>.025);
  await manda([2]);await passi(2);assert.ok(await gioco.evaluate(()=>window.__pallanuoto.inp.shoot));
  await new Promise(f=>setTimeout(f,710));await passi(2);
  assert.equal(await fase(),'play','La sola latenza del canale libera i comandi');
  assert.equal(await gioco.evaluate(()=>!!window.__pallanuoto.inp.shoot),false);
  await manda([2]);await passi(2);
  assert.equal(await gioco.evaluate(()=>!!window.__pallanuoto.inp.shoot),false,'Un pulsante rimasto premuto non si riattiva dopo il timeout');
  await manda();await passi(1);await manda([2],undefined,true);
  await passi(1);assert.ok(await gioco.evaluate(()=>window.__pallanuoto.inp.shoot),'Tocco completo tra due fotogrammi');
  await passi(1);assert.equal(await gioco.evaluate(()=>!!window.__pallanuoto.inp.shoot),false);
  await tocca(9);assert.equal(await vista(),'pausa');assert.equal(await fase(),'paused');assert.ok(await bordoVisibile());
  await tocca(0);assert.equal(await fase(),'play');
  await tocca(10);assert.equal(await vista(),'tattiche');await tocca(0);assert.equal(await fase(),'play');
  await page.evaluate(async()=>{
    document.querySelector('iframe').contentWindow.postMessage({waterpoloTV:1,tipo:'scollega'},location.origin);
    await new Promise(f=>setTimeout(f,15));
  });
  await passi(2);assert.equal(await fase(),'paused','La chiusura esplicita della sessione mette in pausa la partita');
  await tocca(0);assert.equal(await fase(),'play');
  // Controller collegato direttamente al televisore, senza pacchetti dal telefono.
  await gioco.evaluate(()=>{
    window.padLocale={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false})),connected:true,mapping:'standard'};
    window.padLocale.buttons[9].pressed=true;window.passoTV(4);
  });
  assert.equal(await fase(),'paused');
  await gioco.evaluate(()=>{
    window.padLocale.buttons[9].pressed=false;window.passoTV(2);
    window.padLocale.buttons[0].pressed=true;window.passoTV(4);
  });
  assert.equal(await fase(),'play');
  assert.equal(await gioco.evaluate(()=>!!window.__pallanuoto.inp.pass),false,'A usato per riprendere non diventa un passaggio');
  // Secondo dispositivo: il telefono disegna la partita e alterna il dito con
  // il pad fisico locale e con quello collegato al televisore.
  await page.context().close();
  await apri('telefono');
  const touch=await page.context().newCDPSession(page);
  const usaFocusTV=()=>gioco.evaluate(()=>document.documentElement.classList.contains('controllo-tv'));
  assert.ok(await gioco.evaluate(()=>document.body.matches('.touch:not(.senza-tasti)')));
  await manda();await passi(2);assert.equal(await usaFocusTV(),false);
  await gioco.evaluate(()=>{
    window.padLocale={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false})),connected:true,mapping:'standard'};
    window.passoTV(2);
  });
  assert.ok(await usaFocusTV());assert.ok(await bordoVisibile());
  assert.ok(await gioco.evaluate(()=>document.body.matches('.touch.usa-pad.senza-tasti')));
  const primaVoce=await fuoco();
  await gioco.evaluate(()=>{window.padLocale.buttons[13].pressed=true;window.passoTV(3);});
  assert.notEqual(await fuoco(),primaVoce);assert.ok(await bordoVisibile());
  async function dito(tipo,p){await touch.send('Input.dispatchTouchEvent',{type:tipo,touchPoints:p?[{x:p.x,y:p.y}]:[]});}
  const centro=async selettore=>{const r=await gioco.locator(selettore).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
  const partitaSingola=await centro('#vHome .m-cta');await dito('touchStart',partitaSingola);await dito('touchEnd');await passi(4);
  assert.equal(await vista(),'squadre');assert.equal(await usaFocusTV(),false,'La croce ancora premuta non riprende il focus del dito');
  assert.equal(await gioco.locator('[data-tv-fuoco]').count(),0);
  await gioco.evaluate(()=>{window.padLocale.buttons[13].pressed=false;window.passoTV(1);window.padLocale.buttons[13].pressed=true;window.passoTV(1);});
  assert.ok(await bordoVisibile(),'Una nuova pressione fisica riprende il menu sul telefono');
  await gioco.evaluate(()=>{window.padLocale=null;window.passoTV(1);});
  assert.equal(await usaFocusTV(),false);assert.ok(await gioco.evaluate(()=>document.body.matches('.touch:not(.senza-tasti)')));
  const bottone=await centro('#vSquadre .m-cta');await dito('touchStart',bottone);await dito('touchEnd');await passi(2);
  assert.equal(await vista(),'impostazioni');assert.equal(await usaFocusTV(),false);
  await tocca(0);await tocca(0);await passi(300);assert.equal(await fase(),'play');
  await manda();await passi(2);
  assert.ok(await gioco.evaluate(()=>document.body.classList.contains('usa-pad')),'Il pad remoto mantiene i suggerimenti da controller in partita');
  const vasca=await centro('body > canvas');await dito('touchStart',vasca);await dito('touchEnd');await passi(2);
  assert.equal(await usaFocusTV(),false);assert.ok(await gioco.evaluate(()=>document.body.matches('.touch:not(.senza-tasti)')));
  const joystick=await centro('#joy');
  await dito('touchStart',joystick);await dito('touchMove',{x:joystick.x+40,y:joystick.y});await passi(2);
  assert.ok(await gioco.evaluate(()=>window.__pallanuoto.inp.schermoX>.4));
  await new Promise(f=>setTimeout(f,710));await passi(2);
  assert.ok(await gioco.evaluate(()=>window.__pallanuoto.inp.schermoX>.4),'Il pad TV inattivo lascia continuare la nuotata con il dito');
  await dito('touchEnd');await passi(2);assert.equal(await gioco.evaluate(()=>window.__pallanuoto.inp.schermoX),0);
  // 120 aggiornamenti come su un display ProMotion. Intercettiamo solo la draw
  // finale per contare il lavoro inviato alla GPU senza misurare gli FPS del PC.
  const carico=await gioco.evaluate(()=>{
    const h=window.__pallanuoto;
    h.senzaDisegno=false;
    let disegni=0,catture=0,letture=0;
    h.renderer.render=()=>{++disegni;};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{++letture;return [];}});
    window.passoTV(120,120);
    const locale=disegni;
    disegni=letture=0;
    const chiudi=h.avviaFotogrammiTV({requestFrame(){++catture;}});
    window.passoTV(120,120);
    chiudi();
    return {locale,disegni,catture,letture};
  });
  assert.equal(carico.locale,120);
  assert.equal(carico.disegni,30);
  assert.equal(carico.catture,30);
  assert.ok(carico.letture>=120,'la lettura del pad continua anche nei passi senza disegno');
  console.log('Disegni della vasca in un secondo a 120 Hz simulati:',carico);
  assert.deepEqual(errori,[]);
  console.log('Controller TV: selezione della squadra, prepartita, nuoto, tocco tra fotogrammi, pausa, tattica, timeout, riconnessione, focus evidenziato, pad locale e ritorno al touch durante lo streaming verificati.');
}finally{await browser.close();await server.close();}
