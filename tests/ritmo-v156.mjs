// Ritmo e controfalli v1.56 (Ale: «il ritmo e la velocità del gioco mi sembrano troppo bassi»; «non si capiscono molto bene i controfallo»).
// 1. in un secondo vero passano SPEED secondi di gioco, con un solo aggiornamento per fotogramma a 60 fps (niente lavoro in più);
// 2. dal gol alla fine del replay il tempo è quello vero, poi la partita torna al suo ritmo;
// 3. il dito si misura in secondi veri: SPRINT a tocchi e «alza e tira» tenuto troppo a lungo;
// 4. un controfallo mostra il riquadro rosso con chi, perché e a chi va la palla, e sul campo prima chi l'ha fatto e poi chi batte.
// Uso: node tests/ritmo-v156.mjs [--no-build]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.window??={};      // costanti.js legge window.__rnd
const {SPEED}=await import('../src/costanti.js'),{ALZA_TIRA,RIGORE_TIRO}=await import('../src/taratura.js'),{TIRO_COMANDO}=await import('../src/tiro-comando.js');
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(!process.argv.includes('--no-build')) await build({root:ROOT,logLevel:'warn'});
const server=await preview({root:ROOT,logLevel:'warn',preview:{port:4478,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  assert.ok(SPEED>1&&SPEED<=1.5,'ritmo più veloce del tempo vero, senza esagerare '+SPEED);
  // il rilascio dopo la carica piena lascia al dito almeno un quarto di secondo vero prima del controfallo
  assert.ok((ALZA_TIRA.tenuta-TIRO_COMANDO.carica)/SPEED>=.25,'alza e tira: tempo per rilasciare '+(ALZA_TIRA.tenuta-TIRO_COMANDO.carica)/SPEED);
  assert.ok(RIGORE_TIRO.fermo/SPEED>=.5-1e-9,'rigore: mezzo secondo vero a braccio carico '+RIGORE_TIRO.fermo/SPEED);
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true}), errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    let a=33; window.__rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
    window.__t=0; performance.now=()=>window.__t; window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{for(let i=0;i<n;i++){window.__t+=1000/60;window.__raf(window.__t);}};
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  // 1. ritmo della partita
  const ritmo=await page.evaluate(()=>{
    const H=window.__pallanuoto; H.scegliSquadre('ITA','HUN'); document.getElementById('goBtn').click(); H.game.autoplay=true; H.renderer.render=()=>{};
    let i=0; while(H.game.state!=='play'&&i++<900) window.__passi(1);
    while(!H.ball.holder&&i++<1800) window.__passi(1);
    const t0=H.game.time,c0=H.game.clock; let scatti=0,prima=t0,massimo=0;
    for(let k=0;k<60&&H.game.state==='play';k++){ window.__passi(1); if(H.game.time>prima) scatti++; massimo=Math.max(massimo,H.game.time-prima); prima=H.game.time; }
    return {tempo:H.game.time-t0,orologio:c0-H.game.clock,scatti,massimo,stato:H.game.state};
  });
  assert.equal(ritmo.stato,'play','un secondo di gioco effettivo');
  assert.ok(Math.abs(ritmo.tempo-SPEED)<.03&&Math.abs(ritmo.orologio-SPEED)<.03,'in un secondo vero passano SPEED secondi di gioco '+JSON.stringify(ritmo));
  console.log(`PASS ritmo: ${ritmo.tempo.toFixed(2)} s di gioco in 1 s vero, passo ${(ritmo.massimo*1000).toFixed(1)} ms`);
  // 3. sprint: tre tocchi al secondo del dito tengono lo scatto acceso senza buchi
  const sprint=await page.evaluate(async()=>{
    const H=window.__pallanuoto; H.game.autoplay=false; let acceso=0,tot=0;
    for(let k=0;k<120;k++){ if(k%20===0) dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS'})); if(k%20===6) dispatchEvent(new KeyboardEvent('keyup',{code:'KeyS'}));
      window.__passi(1); if(H.game.state==='play'&&k>50){ tot++; if(H.inp.sprint||(H.ctrl?.stamina??1)<.06) acceso++; } }
    H.game.autoplay=true; return {acceso,tot};
  });
  assert.ok(sprint.tot>=40&&sprint.acceso===sprint.tot,'sprint a tocchi senza buchi '+JSON.stringify(sprint));
  // 4. controfallo del centroboa: riquadro e segni sul campo
  const vedi=()=>page.evaluate(()=>{ const c=document.getElementById('cronaca'),segno=k=>{const e=document.querySelector('.segno-campo.'+k),r=e?.getBoundingClientRect();
      return e?.classList.contains('on')?{testo:e.textContent,x:r.x+r.width/2,y:r.bottom,dentro:r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight}:null;};
    const H=window.__pallanuoto,r=H.game.rimessaLaterale,pt=p=>{const v=H.camera.position.clone().set(p.x,1.05,p.z).project(H.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];};
    return {stato:H.game.state,visibile:c.classList.contains('vis'),rosso:c.classList.contains('controfallo'),testo:c.innerText.replace(/\s+/g,' '),html:c.textContent,colpa:segno('colpa'),palla:segno('palla'),
      autore:r&&pt(r.fermi[0]),batte:r?.battitore&&pt(r.battitore),squadra:r?.squadra.short};});
  await page.evaluate(()=>{ const H=window.__pallanuoto; let i=0; while((H.game.state!=='play'||!H.ball.holder)&&i++<1200) window.__passi(1);
    const t=H.game.possTeam,b=H.prova.centroAttacco(t); window.__chi=b; t.simulazioni=0; H.v046.simulazione(b); window.__passi(12); });
  const fischio=await vedi();
  assert.ok(fischio.stato==='stop'&&fischio.visibile&&fischio.rosso&&/controfallo/i.test(fischio.testo),'riquadro rosso CONTROFALLO '+JSON.stringify(fischio));
  assert.match(fischio.html,/il centroboa ha simulato un fallo/,'il motivo è scritto');
  assert.ok(fischio.html.includes('Palla '+fischio.squadra)&&fischio.testo.includes('Palla '+fischio.squadra),'a chi va la palla, visibile anche nella riga compatta '+fischio.testo);
  assert.ok(fischio.colpa?.testo==='CONTROFALLO'&&!fischio.palla&&fischio.colpa.dentro,'al fischio un solo segno, su chi ha fatto controfallo '+JSON.stringify(fischio));
  assert.ok(Math.abs(fischio.colpa.x-fischio.autore[0])<12&&Math.abs(fischio.colpa.y-fischio.autore[1])<14||fischio.autore[0]<60||fischio.autore[0]>784,'il segno rosso è sopra l’autore '+JSON.stringify(fischio));
  await page.evaluate(()=>window.__passi(66));
  const batte=await vedi();
  assert.ok(batte.stato!=='stop'||batte.palla?.testo.includes('PALLA '+batte.squadra)&&!batte.colpa&&batte.palla.dentro,'poi il segno su chi batte '+JSON.stringify(batte));
  assert.equal(batte.stato,'stop','la battuta arriva dopo i due segni');
  assert.ok(batte.visibile,'il riquadro resta finché la palla è ferma');
  const ripresa=await page.evaluate(()=>{ const H=window.__pallanuoto; let i=0; while(H.game.state==='stop'&&i++<600) window.__passi(1); window.__passi(1);
    return {stato:H.game.state,segni:document.querySelectorAll('.segno-campo.on').length,possesso:H.game.possTeam.short}; });
  assert.deepEqual(ripresa,{stato:'play',segni:0,possesso:batte.squadra},'alla ripresa i segni spariscono e la palla è della squadra indicata');
  // il fallo semplice resta com'era: nessun riquadro rosso, nessun segno
  const semplice=await page.evaluate(()=>{ window.__pallanuoto.cronaca.svuota(); window.__pallanuoto.cronaca.annuncia('fallo','Fallo',{p:window.__chi,dettaglio:'tiro libero'}); return document.getElementById('cronaca').className; });
  assert.ok(!/controfallo/.test(semplice),'il fallo semplice è diverso '+semplice);
  console.log(`PASS controfallo: «${fischio.testo}», poi «${batte.palla.testo}»`);
  // 2. gol: esultanza e replay al tempo vero
  const gol=await page.evaluate(()=>{ const H=window.__pallanuoto; let i=0; while((H.game.state!=='play'||!H.ball.holder||H.ball.holder.isGK)&&i++<1200) window.__passi(1);
    H.ball.shooter=H.ball.holder; H.regole.goalScored(H.ball.holder.team); window.__passi(1); const t0=H.game.timer,t1=H.game.time; window.__passi(30);
    return {stato:H.game.state,fermo:t0-H.game.timer,replay:!!H.replay.osservaReplay()}; });
  assert.ok(gol.stato==='stop'&&gol.replay&&Math.abs(gol.fermo-.5)<.02,'dopo il gol mezzo secondo vero vale mezzo secondo '+JSON.stringify(gol));
  console.log('PASS esultanza e replay al tempo vero');
  assert.deepEqual(errori,[],'nessun errore JavaScript');
}finally{ await browser.close(); await new Promise(r=>server.httpServer.close(r)); }
