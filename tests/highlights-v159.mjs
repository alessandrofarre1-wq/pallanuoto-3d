// Highlights v1.59 nel gioco vero. Prima la parte di soli numeri (compressione senza perdite, punteggi, scelta), poi nel browser un
// tempo giocato dal computer: le azioni si raccolgono da sole, a fine tempo si rivedono a mondo fermo e la scena torna identica,
// Salta apre subito le statistiche, a fine partita si pesca da tutta la gara. Uso: node tests/highlights-v159.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { attendiArchivio } from '../strumenti/confronto-telecronaca/attendi-archivio.mjs';
import { avanzaCompressione, byteCompressione, creaCompressione, espandi } from '../src/grafica/replay-deposito.js';

// Le costanti del gioco leggono il caso da window: qui basta una finestra vuota
globalThis.window??={__rnd:()=>.5};
const { HIGHLIGHTS, aggiungiHighlight, azzeraHighlights, elencoHighlights, meritaHighlight, registraLiberatore, scartoDallaPorta, scegliMigliori, valutaAzione }=await import('../src/highlights.js');

const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);
// ---------- numeri ----------
{
  const L=4000,R=60,dati=new Float32Array(L*(R+3));let s=9;const caso=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<dati.length;i++)dati[i]=i%L%5===0?caso()*7-3:(i%L)*.37;
  dati[L*4+17]=-0;dati[L*9+23]=NaN;
  const righe=Array.from({length:R},(_,i)=>i+2),c=creaCompressione(dati,L,righe);let giri=0;
  while(!avanzaCompressione(c,12))assert.ok(++giri<200);
  const torna=new Float32Array(L*R);espandi(c,torna);
  assert.deepEqual(Buffer.from(torna.buffer),Buffer.from(dati.slice(L*2,L*(R+2)).buffer),'compressione senza perdite, bit per bit');
  assert.ok(byteCompressione(c)<torna.byteLength*.3,'solo ciò che cambia occupa memoria');

  const g={periodo:2,secondi:80,scarto:3},parata=e=>valutaAzione({...g,tipo:'parata',distanza:6,velocita:16,volo:.5,tuffo:.3,laterale:.3,altezza:.3,...e});
  assert.ok(parata({})<HIGHLIGHTS.soglia,'una parata comoda non è un highlight');
  assert.ok(parata({tuffo:1.1,volo:.3,laterale:1.2,velocita:20})>HIGHLIGHTS.soglia+15,'il tuffo all’angolo sì');
  assert.ok(parata({doppia:true})>parata({})&&parata({rigore:true})>=HIGHLIGHTS.soglia,'doppia parata e rigore parato');
  assert.ok(valutaAzione({...g,tipo:'gol',contesto:'decisivo',firma:'GOL'})>valutaAzione({...g,tipo:'gol',firma:'GOL'}),'conta il momento');
  assert.ok(scartoDallaPorta(.5,1.7)<.21&&scartoDallaPorta(.5,1.2)===null&&scartoDallaPorta(.5,2.4)===null&&scartoDallaPorta(1.2,0)>0);
  const a=(tipo,valore,ordine)=>({fatti:{tipo},valore,ordine});
  const tante=[a('gol',90,0),a('gol',60,1),a('parata',70,2),a('gol',80,3),a('palo',65,4),a('gol',75,5),a('parata',55,6)];
  assert.deepEqual(scegliMigliori(tante,HIGHLIGHTS.tempo,HIGHLIGHTS.massimo).map(x=>x.ordine),[0,2,3,4,5],'al massimo cinque, in ordine di gara, con parate e pali');
  assert.deepEqual(scegliMigliori(tante.slice(0,2),HIGHLIGHTS.tempo,5).map(x=>x.ordine),[0,1]);
  let liberate=0;registraLiberatore(()=>liberate++);azzeraHighlights();
  for(let i=0;i<12;i++)aggiungiHighlight({fatti:{...g,tipo:'gol',distanza:4+i%5},info:{},clip:{valida:true}});
  assert.equal(elencoHighlights().length,HIGHLIGHTS.tempo.gol);assert.equal(liberate,12-HIGHLIGHTS.tempo.gol,'le azioni scartate lasciano la memoria');
  assert.equal(meritaHighlight({...g,tipo:'gol',firma:'RIGORE',distanza:5}),false,'un gol meno bello non si copia nemmeno');
  azzeraHighlights();
}
// ---------- gioco ----------
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const page=await context.newPage(), errors=[];
  page.setDefaultTimeout(180000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{ if(m.type()==='error')errors.push(m.text()); });
  await page.addInitScript(()=>{
    localStorage.setItem('waterpolo7-telecronaca-v1',JSON.stringify({enabled:false,volume:.8,frequency:'normale'}));
    // seme 25 dalla v2.77 (prima 23): con il computer che tiene il posto dove si ferma la partita del seme 23 nel primo tempo ha una sola azione da rivedere
    let seed=25;window.__rndUsati=0;window.__rnd=()=>{window.__rndUsati++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__frame=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(async()=>{
    const H=window.__pallanuoto,[W,HL,A]=await Promise.all(['grafica/scena','highlights','grafica/replay'].map(n=>import('/src/'+n+'.js')));
    const real=W.renderer.render,D=window.__hl={H,W,HL,A,gpu:false,G:H.game};
    W.renderer.render=function(...a){ if(D.gpu)return real.apply(this,a); };
    H.replay.forzaRegistrazione=true;H.scegliSquadre('ITA','HUN');H.imposta('len','120');H.game.autoplay=true;for(const t of H.teams)t.human=false;
    document.getElementById('goBtn').click();
    // Il computer gioca; alla sirena la squadra torna di Ale, come in una partita vera. umano=false: partita simulata.
    D.fino=(max,umano,cond)=>{ for(let i=0;i<max;i++){ const f=D.G.state==='over'||D.G.clock<=.05||HL.highlightsInCorso();
      D.G.autoplay=!(f&&umano);H.teams[0].human=f&&umano;window.__frame();if(cond())return true; } return false; };
    // window.__frame disegna: si legge la scena rimessa a posto dopo il replay
    D.mondo=()=>JSON.stringify([H.allPlayers.map(p=>[p.uid,p.num,p.x,p.z,p.vx,p.vz,p.stamina,p.pf]),[H.ball.x,H.ball.y,H.ball.z,H.ball.state],D.G.clock,D.G.time,D.G.shot,D.G.period,D.G.state,H.teams.map(t=>t.score),window.__rndUsati]);
    D.scena=()=>{ const n=[];for(const p of H.allPlayers)p.mesh.g.traverse(o=>n.push(o.position.x,o.position.y,o.position.z,o.quaternion.x,o.quaternion.y,o.quaternion.z,o.quaternion.w,o.visible?1:0));
      n.push(...W.ball3d.position.toArray(),...W.ball3d.quaternion.toArray(),...W.camera.position.toArray(),...W.camera.quaternion.toArray(),W.camera.fov);return JSON.stringify(n); };
  });
  const esegui=(max,umano,cond)=>page.evaluate(([max,umano,cond])=>window.__hl.fino(max,umano,new Function('D','return '+cond).bind(null,window.__hl)),[max,umano,cond]);
  const finche=async(giri,umano,cond,msg)=>{ for(let i=0;i<giri;i++)if(await esegui(600,umano,cond))return;assert.fail(msg); };

  await finche(80,true,'D.HL.highlightsAttivi()','a fine tempo partono gli highlights');
  const partenza=await page.evaluate(()=>{ const D=window.__hl,s=D.HL.sequenzaHighlights(),d=D.A.diagnosticaReplay();
    D.prima=D.mondo();return {inizio:window.__now,tipo:s.tipo,periodo:s.periodo,azioni:s.azioni.map(a=>({tipo:a.fatti.tipo,valore:a.valore,fascia:a.fascia,periodo:a.periodo})),bytes:d.deposito.bytes,textures:d.textures,stato:D.G.state,menu:document.getElementById('menu').style.display}; });
  assert.equal(partenza.tipo,'tempo');assert.equal(partenza.periodo,1);assert.equal(partenza.stato,'countdown');assert.equal(partenza.menu,'none','prima il filmato, poi le statistiche');
  assert.ok(partenza.azioni.length>=2&&partenza.azioni.length<=5);assert.ok(partenza.azioni.every(a=>a.periodo===1));
  assert.ok(partenza.bytes<16*1024*1024,`memoria ${partenza.bytes}`);assert.ok(partenza.textures<=32);
  // Una ripresa per azione, disegnata davvero: soggetto, punteggio e minuto nella fascia, limiti dell'iPhone rispettati
  const viste=new Map();let massimo={calls:0,tri:0},fotogrammi=0;
  while(fotogrammi<1500 && viste.size<partenza.azioni.length){
    const r=await page.evaluate(()=>{ const D=window.__hl;D.gpu=false;D.fino(40,true,()=>{const q=D.HL.sequenzaHighlights();return q&&q.indice===q.azioni.length-1;});if(!D.HL.highlightsAttivi())return null;
      D.gpu=true;D.scenaPrima=D.scena();window.__frame();D.gpu=false;const s=D.HL.sequenzaHighlights();if(!s||s.indice<0)return {attesa:true};
      const I=D.W.renderer.info.render,o=document.getElementById('replayOverlay');
      return {i:s.indice,vista:D.A.ultimaRegiaReplay()?.vista,calls:I.calls,tri:I.triangles,serie:o.dataset.serie,testo:o.innerText,uguale:D.scena()===D.scenaPrima,mondo:D.mondo()===D.prima,barra:o.querySelector('[role=progressbar], #replayProgresso')?.outerHTML.slice(0,200)}; });
    fotogrammi+=41;if(!r)break;if(r.attesa)continue;
    assert.ok(r.mondo,'il mondo è fermo: palla, giocatori, cronometro, punteggio e numeri casuali');assert.ok(r.uguale,'la scena in diretta torna identica dopo ogni fotogramma');
    assert.equal(r.serie,'highlights');const f=partenza.azioni[r.i].fascia;
    assert.ok(r.testo.includes(f.nome)&&r.testo.includes('HIGHLIGHTS')&&r.testo.toUpperCase().includes(f.quando.toUpperCase()),r.testo);
    viste.set(r.i,(viste.get(r.i)||0)+1);massimo={calls:Math.max(massimo.calls,r.calls),tri:Math.max(massimo.tri,r.tri)};
    if(foto){ fs.mkdirSync(foto,{recursive:true});await page.screenshot({path:path.join(foto,`hl-${String(fotogrammi).padStart(4,'0')}.png`),timeout:60000}); }
  }
  assert.equal(viste.size,partenza.azioni.length,'si vedono tutte le azioni scelte');
  assert.ok(massimo.calls<100&&massimo.tri<150000,`limiti iPhone: ${JSON.stringify(massimo)}`);
  // v2.33: quale azione chiude il tempo dipende dalla partita (prima la prova voleva una parata; ora qui è un rigore segnato): si controlla la
  // battuta del suo esito, qualunque sia. Solo un tiro fuori non ne ha una.
  // L'ultima azione è registrata durante una partita vera. Tratteniamo il turno
  // del browser fino alla fine prevista delle immagini: il timer della regia
  // dovrà trovare ancora l'azione a schermo quando potrà avviare l'MP3.
  await page.evaluate(async()=>{
    const {initAudio,getAudioContext}=await import('/src/audio.js');
    initAudio();await getAudioContext().resume();
    await window.__hl.H.telecronaca.setEnabled(true);
  });
  await attendiArchivio(page);
  const finaleVoce=await page.evaluate(async()=>{
    const D=window.__hl,tc=D.H.telecronaca;
    const q=D.HL.sequenzaHighlights(),id=q.id+':'+q.indice,inizio=window.__now;
    const previsto=D.A.ripreseReplay()[0].secondi;
    const suoni=[],originale=AudioBufferSourceNode.prototype.start;
    const tipo=q.azioni.at(-1).fatti.tipo,esiti={gol:['goal','penalty_goal','equalizer','lead_change'],parata:['save','penalty_saved'],palo:['post'],traversa:['crossbar']}[tipo];
    if(!esiti)throw Error('L’ultima azione non ha una battuta da aspettare: '+tipo);
    const idEvento=()=>tc.getDebug().events.findLast(e=>e.context.highlight?.id===id && esiti.includes(e.type))?.id;
    AudioBufferSourceNode.prototype.start=function(...args){
      const attiva=tc.getDebug().engine?.active;
      if(attiva && attiva.eventId===idEvento() && this.buffer){
        const campioni=this.buffer.getChannelData(0);
        let picco=0;
        for(let i=0;i<campioni.length;i+=16)picco=Math.max(picco,Math.abs(campioni[i]));
        const suono={durata:this.buffer.duration,picco,prima:this.context.currentTime,inizioReplay:D.HL.highlightsAttivi()};
        suoni.push(suono);
        this.addEventListener('ended',()=>{suono.dopo=this.context.currentTime;suono.fineReplay=D.HL.highlightsAttivi();},{once:true});
      }
      return originale.apply(this,args);
    };
    try{
      D.fino(Math.ceil((previsto+.10)*60),true,()=>false);
      const evento=idEvento(),inAttesa=D.HL.sequenzaHighlights()===q;
      if(!evento)throw Error('Manca la chiamata dell’ultima azione ('+tipo+'): '+JSON.stringify(tc.getDebug().events.slice(-4)));
      if(!inAttesa)throw Error('Le immagini sono finite mentre il commento dell’ultima azione era ancora in attesa');
      // Riprende la normale alternanza fra disegno, selezione, decodifica e audio.
      // Il buffer e i callback di WebAudio avanzano con il tempo reale.
      const limite=Date.now()+20000;
      let esito,mondoFermo=true;
      while(D.G.state!=='paused' && Date.now()<limite){
        await new Promise(resolve=>setTimeout(resolve,16));
        window.__frame();
        if(D.HL.highlightsAttivi())mondoFermo&&=D.mondo()===D.prima;
        if(!esito)esito=tc.getDebug().engine?.log.find(e=>e.eventId===evento && e.reason==='ended');
      }
      if(!esito || !suoni.length)throw Error('La registrazione del replay non è terminata: '+JSON.stringify({evento,suoni,log:tc.getDebug().engine?.log.slice(-18)}));
      return {tipo,inizio,inAttesa,mondoFermo,suoni,menu:D.G.state,frase:esito.phraseId};
    }finally{
      AudioBufferSourceNode.prototype.start=originale;
      await tc.setEnabled(false);
    }
  });
  assert.equal(finaleVoce.menu,'paused');
  assert.ok(finaleVoce.mondoFermo);
  assert.ok(finaleVoce.suoni.every(s=>s.inizioReplay && s.fineReplay && s.picco>.01 && s.dopo-s.prima>=s.durata-.2),
    'Il suono deve arrivare alla durata del buffer prima delle statistiche: '+JSON.stringify(finaleVoce));
  console.log('Ultima azione fino a fine MP3:',JSON.stringify(finaleVoce));
  const secondi=(finaleVoce.inizio-partenza.inizio)/1000;
  assert.ok(secondi<21,`durata ${secondi.toFixed(1)} s prima della chiusura`);
  await finche(1,true,"D.G.state==='paused'",'poi si aprono le statistiche');
  assert.match(await page.locator('#intervalloTitolo').innerText(),/FINE 1° TEMPO/);
  assert.equal(await page.evaluate(()=>document.body.classList.contains('replay')),false,'la fascia del replay si chiude');

  // Secondo tempo: un tocco su Salta porta subito alle statistiche
  await page.evaluate(()=>document.getElementById('goBtn').click());
  await finche(80,true,'D.HL.sequenzaHighlights()?.indice>=0','highlights del secondo tempo');
  await page.evaluate(()=>{ window.__hl.fino(20,true,()=>false);document.getElementById('replaySalta').click(); });
  assert.ok(await esegui(4,true,"D.G.state==='paused'"),'Salta apre subito le statistiche');
  assert.match(await page.locator('#intervalloTitolo').innerText(),/FINE 2° TEMPO/);

  // Terzo tempo simulato (nessuna persona): nessun filmato, la partita prosegue da sola
  await page.evaluate(()=>{ document.getElementById('goBtn').click();window.__hl.G.clock=Math.min(window.__hl.G.clock,6); });
  await finche(20,false,"D.G.period===4&&D.G.state==='play'",'la partita simulata non si ferma');
  assert.equal(await page.evaluate(()=>window.__hl.HL.highlightsInCorso()),false);
  // Fine partita: il meglio di tutta la gara, poi la schermata finale
  // v1.82: chi è il migliore dipende dalla partita, e può non avere un gol o una parata fra le azioni tenute. Allora la prova gliene intesta
  // una già registrata: il premio si controlla sempre, con qualunque andamento della gara.
  await page.evaluate(async()=>{ window.__hl.G.clock=Math.min(window.__hl.G.clock,4);const {pagelle}=await import('/src/pagelle.js'),D=window.__hl;
    D.intesta=()=>{ const m=pagelle().migliore,L=D.HL.elencoHighlights().filter(a=>a.confermata&&a.clip.valida&&['gol','parata'].includes(a.fatti.tipo));
      if(m&&L.length&&!L.some(a=>a.fascia.squadra===m.sigla&&a.fascia.numero===m.num)) Object.assign(L[0].fascia,{squadra:m.sigla,numero:m.num,nome:m.nome}); return false; }; });
  await finche(20,true,"D.G.state!=='over'&&D.intesta()||D.HL.sequenzaHighlights()?.tipo==='partita'||D.G.rigoriFinali",'highlights della partita');
  const finale=await page.evaluate(()=>{ const s=window.__hl.HL.sequenzaHighlights();return s&&{premio:s.premio,fascia:s.azioni.at(-1).fascia,tipo:s.azioni.at(-1).fatti.tipo,periodi:s.azioni.map(a=>a.periodo),valide:s.azioni.every(a=>a.clip.valida),stato:window.__hl.G.state}; });
  if(finale){
    assert.equal(finale.stato,'over');assert.ok(finale.valide);assert.ok(finale.periodi.some(p=>p<3),'dentro ci sono anche i primi tempi: '+finale.periodi);
    // v1.67: chiude la più bella del migliore in acqua, annunciata nella fascia con il voto; le altre restano in ordine di gara
    const gara=finale.premio?finale.periodi.slice(0,-1):finale.periodi;assert.deepEqual(gara,gara.slice().sort(),'in ordine di gara');
    assert.ok(finale.premio,'il migliore di questa partita ha un’azione da rivedere');
    assert.deepEqual([finale.fascia.squadra,finale.fascia.numero],[finale.premio.sigla,finale.premio.num]);assert.ok(['gol','parata'].includes(finale.tipo));
    await finche(4,true,"D.HL.sequenzaHighlights()?.indice===D.HL.sequenzaHighlights()?.azioni.length-1",'si arriva all’azione del migliore');
    await esegui(50,true,'false');
    const premio=await page.evaluate(()=>{ const D=window.__hl;D.gpu=true;window.__frame();D.gpu=false;const o=document.getElementById('replayOverlay'),b=o.querySelector('.replay-badge').getBoundingClientRect(),p=o.querySelector('.replay-score').getBoundingClientRect(),r=o.querySelector('.replay-ripresa').getBoundingClientRect();
      return {testo:o.innerText,libero:b.right<=p.left&&p.right<=r.left+1,dentro:r.right<=innerWidth}; });
    assert.match(premio.testo,/MIGLIORE IN ACQUA/);assert.match(premio.testo,/VOTO \d/);assert.ok(premio.testo.includes(finale.premio.nome));assert.ok(premio.libero&&premio.dentro,'la fascia non si accavalla');
    if(foto)await page.screenshot({path:path.join(foto,'migliore.png'),timeout:60000});
    await finche(4,true,"!D.HL.highlightsInCorso()",'il filmato finale termina');
  }
  // Tornando al menu o cominciando un'altra partita non resta nulla da parte
  const dopo=await page.evaluate(async()=>{ const M=await import('/src/menu.js');M.newMatch();window.__frame();window.__frame();return {azioni:window.__hl.HL.elencoHighlights().length,deposito:window.__hl.A.diagnosticaReplay().deposito.azioni}; });
  assert.deepEqual(dopo,{azioni:0,deposito:0});
  assert.deepEqual(errors,[]);
  console.log(`PASS highlights: ${partenza.azioni.map(a=>a.tipo).join(', ')} in ${secondi.toFixed(1)} s, ${(partenza.bytes/1048576).toFixed(1)} MB; al massimo ${massimo.calls} oggetti e ${massimo.tri} triangoli; finale ${finale?.periodi.join('-')??'ai rigori'}.`);
}finally{ await browser?.close();await server.close(); }
