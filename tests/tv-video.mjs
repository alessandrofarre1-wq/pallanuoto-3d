// Due browser e un collegamento WebRTC locale: solo il telefono esegue il gioco.
// Sulla TV WebGL è spento. Contiamo fotogrammi decodificati ed energia audio ricevuta.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {setTimeout as aspetta} from 'node:timers/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=fileURLToPath(new URL('../',import.meta.url));
const vite=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
const aperti=[];
async function misuraQuando(leggi,accetta,etichetta,massimo=20000){
  const scadenza=Date.now()+massimo;
  let ultimo;
  do{
    ultimo=await leggi();
    if(accetta(ultimo))return ultimo;
    await aspetta(150);
  }while(Date.now()<scadenza);
  assert.fail(etichetta+' · ultimo valore '+JSON.stringify(ultimo));
}
try{
  await vite.listen();
  const base='http://127.0.0.1:'+vite.httpServer.address().port;
  async function paginaVuota(browser,opzioni={}){
    const page=await browser.newPage({viewport:{width:640,height:360},...opzioni});
    page.setDefaultTimeout(75000);
    await page.route('**/prova-schermo',route=>route.fulfill({contentType:'text/html',body:
      '<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}main,iframe{border:0;width:100vw;height:100vh}</style><main></main>'}));
    await page.goto(base+'/prova-schermo');
    return page;
  }
  async function dispositivo(args,opzioni){
    const browser=await chromium.launch({args});
    aperti.push(browser);
    const page=await paginaVuota(browser,opzioni);
    await page.evaluate(async()=>{
      window.mod=await import('/src/tv/video.js');
      window.pc=new RTCPeerConnection({iceServers:[]});
      // Scambiamo offerte complete di candidati sull'host locale.
      window.descrizione=async function(tipo){
        await window.pc.setLocalDescription(tipo==='offerta'?await window.pc.createOffer():await window.pc.createAnswer());
        if(window.pc.iceGatheringState!=='complete'){
          await new Promise(resolve=>window.pc.addEventListener('icegatheringstatechange',()=>{
            if(window.pc.iceGatheringState==='complete')resolve();
          }));
        }
        return window.pc.localDescription.toJSON();
      };
    });
    return page;
  }
  const telefono=await dispositivo(['--use-angle=swiftshader','--enable-unsafe-swiftshader'],{hasTouch:true});
  const tv=await dispositivo(['--disable-webgl']);
  await tv.setViewportSize({width:1280,height:720});
  assert.equal(await tv.evaluate(()=>document.createElement('canvas').getContext('webgl2')),null);
  await tv.evaluate(()=>{
    const pannello=document.querySelector('main');
    window.pc.ondatachannel=({channel})=>{channel.onmessage=e=>window.mod.aggiornaVideo(pannello,JSON.parse(e.data));};
    window.pc.ontrack=({streams})=>{if(!window.ricezione)window.ricezione=window.mod.riceviVideo(pannello,streams[0]);};
    window.rileva=async function(){
      const valori=[...(await window.pc.getStats()).values()].filter(s=>s.type==='inbound-rtp');
      return {video:valori.find(x=>x.kind==='video')?.framesDecoded||0,energia:valori.find(x=>x.kind==='audio')?.totalAudioEnergy||0};
    };
  });
  const offerta=await telefono.evaluate(async()=>{
    const iframe=document.createElement('iframe');iframe.src='./?schermo=telefono';iframe.allow='autoplay; gamepad';
    document.querySelector('main').append(iframe);
    window.audioTelefono=window.mod.gestisciAudioTVLocale(iframe);
    window.canale=window.pc.createDataChannel('stato');
    let ultimo;
    window.canale.onopen=()=>window.canale.send(JSON.stringify(ultimo));
    window.mandata=await window.mod.creaTrasmissione(iframe,stato=>{
      ultimo=stato;
      if(window.canale.readyState==='open')window.canale.send(JSON.stringify(stato));
    });
    for(const t of window.mandata.stream.getTracks())window.pc.addTrack(t,window.mandata.stream);
    return window.descrizione('offerta');
  });
  console.log('Tracce create prima del tocco');
  const risposta=await tv.evaluate(async offerta=>{await window.pc.setRemoteDescription(offerta);return window.descrizione('risposta');},offerta);
  await telefono.evaluate(risposta=>window.pc.setRemoteDescription(risposta),risposta);
  await tv.getByText('Scegli la partita sul telefono.',{exact:false}).waitFor();
  console.log('Collegamento WebRTC e menu TV');
  const gioco=telefono.frames().find(f=>f.parentFrame());
  await gioco.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000});
  // Il pad è collegato al telefono. Solo il canale dati può portare alla TV
  // i menu, che sono DOM e quindi assenti dai fotogrammi della vasca.
  await gioco.evaluate(()=>{
    const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    window.premiSulTelefono=async(i)=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      await frame();
      Object.assign(pad.buttons[i],{pressed:true,value:1});await frame();
      Object.assign(pad.buttons[i],{pressed:false,value:0});await frame();
    };
  });
  const premi=i=>gioco.evaluate(i=>window.premiSulTelefono(i),i);
  const menu=tv.locator('.tv-diretta-menu'),selezione=menu.locator('.tv-menu-scelta');
  const selezionato=testo=>selezione.getByText(testo,{exact:true}).waitFor();
  await selezionato('Partita singola');
  await premi(0);
  await menu.getByRole('heading',{name:'Nuova partita'}).waitFor();
  const nomi=await gioco.locator('.cs-nome').allTextContents();
  assert.equal(await menu.locator('.tv-menu-squadre').textContent(),nomi.join(' – '));
  await premi(0);
  await menu.getByRole('heading',{name:'Impostazioni partita'}).waitFor();
  await gioco.locator('#selLen').focus();
  await selezionato('Durata di ogni tempo');
  const prossimoValore=await menu.locator('.tv-menu-destra .tv-menu-testo').textContent();
  await premi(15);
  await menu.locator('.tv-menu-valore').getByText(prossimoValore,{exact:true}).waitFor();
  assert.equal(await gioco.locator('#selLen option:checked').textContent(),prossimoValore);
  // Ripristina la durata originale usata per la partita.
  await premi(14);
  await gioco.locator('#giocaConPregara').focus();
  await selezionato('Gioca');await premi(0);
  await selezionato('Salta il prepartita');
  assert.equal(await menu.evaluate(e=>e.classList.contains('tv-menu-compatto')),true);
  // Se Chromium ha già autorizzato l'audio, riproduce il caso di un telefono
  // che richiede un primo tocco. Il pulsante pubblicato usa il contesto già negoziato.
  await gioco.evaluate(async()=>{const c=window.__pallanuoto.audioTVLocale.contesto();if(c.state==='running')await c.suspend();});
  await gioco.getByRole('button',{name:'Tocca per attivare l’audio sulla TV'}).tap();
  await gioco.waitForFunction(()=>window.__pallanuoto.audioTVLocale.contesto().state==='running'&&!document.querySelector('.tv-audio-locale'));
  await premi(0);
  await gioco.waitForFunction(()=>window.__pallanuoto.game.state!=='pregara');
  await menu.waitFor({state:'hidden'});
  await gioco.evaluate(async()=>{window.mix=await import('/src/audio.js');await window.mix.caricaEffetti();});
  const energia=()=>tv.evaluate(async()=>(await window.rileva()).energia);
  await misuraQuando(()=>tv.evaluate(async()=>document.querySelector('video')?.videoWidth>0&&(await window.rileva()).video),n=>n>=2,'fotogrammi WebRTC',120000);
  const immagine=await misuraQuando(()=>tv.evaluate(()=>{
    const video=document.querySelector('video'),canvas=document.createElement('canvas');
    canvas.width=80;canvas.height=45;
    const c=canvas.getContext('2d');c.drawImage(video,0,0,80,45);
    const pixels=c.getImageData(0,0,80,45).data,toni=new Set();
    let acqua=0;
    for(let i=0;i<pixels.length;i+=4){
      const [r,g,b]=pixels.subarray(i,i+3);
      toni.add((r+2*g+b)>>5);
      if(g>55&&b>65&&g-r>10&&b-r>12)acqua++;
    }
    return {toni:toni.size,acqua:acqua/(pixels.length/4),larghezza:video.videoWidth,altezza:video.videoHeight};
  }),d=>d.toni>=8&&d.acqua>.12,'immagine della vasca decodificata durante la partita',30000);
  console.log('La TV decodifica i fotogrammi');
  const avvia=tv.locator('.tv-diretta-audio');
  const audioTVBloccato=await avvia.isVisible();
  if(audioTVBloccato)await avvia.click();
  await tv.waitForFunction(()=>!document.querySelector('video').muted&&!document.querySelector('video').paused);
  await gioco.evaluate(()=>{window.__pallanuoto.pausa();});
  await menu.getByRole('heading',{name:'Pausa'}).waitFor();
  await selezionato('Riprendi');
  const direzione=await menu.locator('.tv-menu-vicino:visible').first().evaluate(e=>{
    const dir=['su','giu','sinistra','destra'].find(d=>e.classList.contains('tv-menu-'+d));
    return {tasto:{su:12,giu:13,sinistra:14,destra:15}[dir],voce:e.querySelector('.tv-menu-testo').textContent};
  });
  await premi(direzione.tasto);
  await selezionato(direzione.voce);
  assert.equal(await gioco.locator('[data-tv-fuoco]').evaluate(el=>el.querySelector('b')?.textContent||el.textContent.trim()),direzione.voce);
  if(process.env.TV_SCREENSHOT)await tv.screenshot({path:process.env.TV_SCREENSHOT});
  // Start chiude la pausa; la selezione sparisce dalla vasca.
  await premi(9);
  await menu.waitFor({state:'hidden'});
  await gioco.evaluate(()=>window.__pallanuoto.pausa());
  await selezionato('Riprendi');
  console.log('Gamepad del telefono: scelta squadre, durata, prepartita, pausa e ripresa visibili sulla TV');
  const e0=await energia();
  await gioco.evaluate(()=>window.mix.whistle());
  await misuraQuando(energia,e=>e>e0+.0001,'audio del fischio');
  await aspetta(1000);  // il campione dura 470 ms, più il buffer del televisore
  const e1=await energia();console.log('Fischio ricevuto',e1-e0);
  // Un solo campione reale dell'archivio e la factory/mixer usati da avvio.js.
  // L'evento che lo avvia è il gol reale: il test misura la sua trasmissione
  // indipendentemente da quali altre migliaia di frasi siano già in IndexedDB.
  const frase=await gioco.evaluate(async()=>{
    window.mix.abilitaEffetti(false);
    const [{createCommentaryAudio},catalogo]=await Promise.all([
      import('/src/telecronaca/audio.js'),import('/src/telecronaca/dati/audio-v123.json')
    ]);
    const clip=catalogo.default.clips.find(c=>c.id==='goal_471'&&c.event==='goal');
    const voce=createCommentaryAudio({...window.mix.mixerTelecronaca,manifest:{clips:[clip]},rotatingCache:true});
    const stato=await voce.prepare();
    if(stato.cachedClips!==1)throw Error('Registrazione del gol assente: '+clip.url);
    const h=window.__pallanuoto,p=h.teams[0].players[1];
    let annuncio,scadenza;
    const finita=new Promise((resolve,reject)=>{
      scadenza=setTimeout(()=>reject(Error('Il gol non ha completato la registrazione')),20000);
      annuncio=tipo=>{if(tipo==='gol')voce.play(clip,{onEnd:resolve,onError:reject});};
    });
    h.cronaca.ascoltatori.push(annuncio);
    try{
      h.pausa();
      h.teams[0].score=2;h.teams[1].score=2;
      Object.assign(h.game,{state:'play',clock:81,period:2,scattando:false,penalty:null});
      h.regole.giveBall(p);h.__setCtrl(p);h.prova.doShoot(p,1);h.regole.goalScored(p.team);
      await finita;
      return {testo:clip.text,riproduzioni:voce.getMetrics().played};
    }finally{
      clearTimeout(scadenza);
      h.cronaca.ascoltatori.splice(h.cronaca.ascoltatori.indexOf(annuncio),1);
      voce.dispose();
    }
  });
  assert.equal(frase.riproduzioni,1,'la registrazione del gol è partita una sola volta');
  await tv.getByText('3 – 2',{exact:true}).waitFor();
  await tv.getByText('Italia',{exact:true}).waitFor();
  await tv.waitForFunction(()=>/2° tempo · 1:/.test(document.querySelector('.tv-diretta-tempo').textContent));
  await misuraQuando(energia,e=>e>e1+.001,'audio della voce con gli effetti spenti',25000);
  console.log('Voce della partita ricevuta');
  const dati=await tv.evaluate(()=>window.rileva());
  await tv.evaluate(()=>window.ricezione.chiudi());
  assert.equal(await tv.locator('video').count(),0);
  assert.deepEqual(await telefono.evaluate(()=>{
    window.audioTelefono.chiudi();window.mandata.chiudi();window.mandata.chiudi();return window.mandata.stream.getTracks().map(t=>t.readyState);
  }),['ended','ended']);
  // Un nuovo documento TV parte dal menu senza alcun gesto reale nel gioco.
  // Il comando remoto avvia la partita anche dove il browser sospende l'audio.
  await telefono.close();
  const paginaLocale=await paginaVuota(aperti[0]);
  await paginaLocale.evaluate(async()=>{
    window.mod=await import('/src/tv/video.js');
    const f=document.createElement('iframe');f.src='./?schermo=tv';f.allow='autoplay';
    document.querySelector('main').append(f);
    window.audioLocale=window.mod.gestisciAudioTVLocale(f);
  });
  const locale=paginaLocale.frames().find(f=>f.parentFrame());
  await locale.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000});
  await locale.evaluate(()=>document.getElementById('goBtn').click());
  const iniziale=await locale.evaluate(()=>window.__pallanuoto.audioTVLocale.contesto().state);
  // Dove Chromium permette già il suono, riproduce qui una sospensione del contesto.
  if(iniziale==='running')await locale.evaluate(()=>window.__pallanuoto.audioTVLocale.contesto().suspend());
  const sblocca=locale.getByRole('button',{name:'Attiva l’audio sulla TV'});
  await sblocca.waitFor();await sblocca.press('Enter');
  await locale.waitForFunction(()=>window.__pallanuoto.audioTVLocale.contesto().state==='running'&&!document.querySelector('.tv-audio-locale'));
  await paginaLocale.evaluate(()=>window.audioLocale.chiudi());
  console.log('Audio nativo sbloccato con OK, stato iniziale',iniziale);
  console.log('PASS TV senza WebGL2',JSON.stringify({...dati,...immagine,audioTVBloccato,frase:frase.testo,energiaFischio:e1-e0,energiaVoce:dati.energia-e1}));
}finally{
  await Promise.all(aperti.map(b=>b.close()));
  await vite.close();
}
