// Ritmo e controfalli v1.56 (Ale: «il ritmo e la velocità del gioco mi sembrano troppo bassi»; «non si capiscono molto bene i controfallo»).
// 1. in un secondo vero passano SPEED secondi di gioco, con un solo aggiornamento per fotogramma a 60 fps (niente lavoro in più);
// 2. dal gol alla fine del replay il tempo è quello vero, poi la partita torna al suo ritmo;
// 3. il dito si misura in secondi veri: SPRINT a tocchi e «alza e tira» tenuto troppo a lungo;
// 4. un controfallo (v1.58, Ale: «non con claim rossi in mezzo allo schermo») è una riga come il fallo, con chi, perché e a chi va la
//    palla, niente sul campo, e il pallone del tabellone passa subito alla squadra che batte;
// 5. v1.57 (Ale: «mi sembra che il ritmo sia troppo frenetico»): la partita va a SPEED, tiro e finte a RITMO_GESTI, il passaggio con la partita.
// Uso: node tests/ritmo-v156.mjs [--no-build]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.window??={};      // costanti.js legge window.__rnd
const {SPEED,RITMO_GESTI}=await import('../src/costanti.js'),{ALZA_TIRA,RIGORE_TIRO}=await import('../src/taratura.js'),{TIRO_COMANDO}=await import('../src/tiro-comando.js');
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(!process.argv.includes('--no-build')) await build({root:ROOT,logLevel:'warn'});
const server=await preview({root:ROOT,logLevel:'warn',preview:{port:4478,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  assert.ok(SPEED>=1&&SPEED<=1.2,'ritmo vicino al tempo vero: a 1,3 era «troppo frenetico» '+SPEED);
  // il rilascio dopo la carica piena lascia al dito almeno un quarto di secondo vero prima del controfallo
  assert.ok((ALZA_TIRA.tenuta-TIRO_COMANDO.carica)/SPEED>=.25,'alza e tira: tempo per rilasciare '+(ALZA_TIRA.tenuta-TIRO_COMANDO.carica)/SPEED);
  assert.ok(Math.abs(ALZA_TIRA.tenuta/SPEED-1.15)<.02,'alza e tira: controfallo dopo 1,15 s veri '+ALZA_TIRA.tenuta/SPEED);
  assert.ok(Math.abs(RIGORE_TIRO.fermo/SPEED-.5)<.01,'rigore: mezzo secondo vero a braccio carico '+RIGORE_TIRO.fermo/SPEED);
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
  // 4. controfallo del centroboa: la stessa riga del fallo e il pallone del tabellone, niente sul campo
  const vedi=()=>page.evaluate(()=>{ const H=window.__pallanuoto,c=document.getElementById('cronaca'),r=c.getBoundingClientRect(),stile=getComputedStyle(c),hud=document.getElementById('hud');
    return {stato:H.game.state,visibile:c.classList.contains('vis'),classi:c.className,testo:c.innerText.replace(/\s+/g,' ').trim(),alto:r.height,largo:r.width,centro:r.y+r.height/2,filo:stile.borderLeftColor,titolo:getComputedStyle(c.querySelector('b')).color,
      sulCampo:document.querySelectorAll('.segno-campo').length,pallone:[...document.querySelectorAll('#hud .poss')].map(e=>getComputedStyle(e).opacity).join(),
      batte:H.game.rimessaLaterale?.squadra.short,possesso:H.game.possTeam?.short,lati:H.teams.map(t=>t.short),tabellone:hud.className};});
  const palloneSu=(v,squadra)=>v.pallone===(v.lati[0]===squadra?'1,0':'0,1');
  await page.evaluate(()=>{ const H=window.__pallanuoto; let i=0; while((H.game.state!=='play'||!H.ball.holder)&&i++<1200) window.__passi(1);
    H.cronaca.svuota(); H.cronaca.annuncia('fallo','Fallo',{p:H.game.possTeam.players[3],dettaglio:'tiro libero'}); window.__passi(6); });
  const semplice=await vedi();
  assert.ok(palloneSu(semplice,semplice.possesso),'il pallone del tabellone sta accanto a chi ha la palla '+JSON.stringify(semplice));
  await page.evaluate(()=>{ const H=window.__pallanuoto; H.cronaca.svuota(); let i=0; while((H.game.state!=='play'||!H.ball.holder)&&i++<1200) window.__passi(1);
    const t=H.game.possTeam,b=H.prova.centroAttacco(t); t.simulazioni=0; H.v046.simulazione(b); window.__passi(12); });
  const fischio=await vedi();
  assert.ok(fischio.stato==='stop'&&fischio.visibile&&/^Controfallo .*#\d+ simulazione palla /.test(fischio.testo),'una riga: controfallo, chi, perché, a chi va la palla '+JSON.stringify(fischio));
  assert.ok(fischio.testo.endsWith('palla '+fischio.batte),'la palla va a chi batte '+JSON.stringify(fischio));
  assert.ok(fischio.sulCampo===0&&fischio.filo===semplice.filo&&fischio.titolo===semplice.titolo&&!/grande|controfallo/.test(fischio.classi),'stesso aspetto del fallo semplice, niente scritte sul campo '+JSON.stringify([semplice,fischio]));
  assert.ok(fischio.alto<=34&&fischio.centro<100,'una riga sola, sotto il tabellone '+JSON.stringify(fischio));
  assert.ok(palloneSu(fischio,fischio.batte)&&fischio.batte!==fischio.possesso,'il pallone del tabellone passa subito a chi batte '+JSON.stringify(fischio));
  const scritto=await page.evaluate(()=>window.__pallanuoto.cronaca.registro.at(-1).dettaglio);
  assert.equal(scritto,'il centroboa ha simulato un fallo','la frase intera resta nel registro');
  const ripresa=await page.evaluate(()=>{ const H=window.__pallanuoto; let i=0; while(H.game.state==='stop'&&i++<600) window.__passi(1); window.__passi(4); return i/60; });
  const dopo=await vedi();
  assert.ok(dopo.stato==='play'&&dopo.possesso===fischio.batte&&palloneSu(dopo,fischio.batte),'alla ripresa la palla è della squadra indicata '+JSON.stringify(dopo));
  console.log(`PASS controfallo: «${fischio.testo}» in ${fischio.largo.toFixed(0)}×${fischio.alto.toFixed(0)} punti, ripresa dopo ${ripresa.toFixed(1)} s`);
  // 5. il gesto corre più della partita: tiro e finta a RITMO_GESTI, passaggio a SPEED
  const gesti=await page.evaluate(()=>{ const H=window.__pallanuoto,G=H.game; H.replay.interrompiReplay();
    const tasto=(tipo,code)=>dispatchEvent(new KeyboardEvent(tipo,{code,bubbles:true}));
    const scena=()=>{ Object.assign(G,{state:'play',after:null,autoplay:false,penalty:null,shot:26,clock:150}); H.fight.active=false;
      const [t,o]=H.teams; t.human=true; o.human=false; let k=0;
      for(const q of H.allPlayers) Object.assign(q,{act:null,excluded:false,uscendo:false,charging:false,chargeT:0,stunUntil:G.time+99,vx:0,vz:0,oriz:0,freeThrow:false,pressatoUntil:0,fakeCount:0,fintaPronto:0});
      for(const q of H.allPlayers) if(!q.isGK){ q.x=-t.dir*(2+.8*k); q.z=(k++%2?1:-1)*6; }
      const h=t.players[3]; Object.assign(h,{x:6.5*t.dir,z:0,fx:t.dir,fz:0,stunUntil:0}); H.regole.giveBall(h); H.__setCtrl(h); H.ball.holdTime=1; G.possT=G.time-9; window.__passi(20); return h; };
    const orologio=(h,n)=>{ const a=h.act,t0=a.t; window.__passi(n); return h.act===a?(a.t-t0)/(n/60):null; };
    const out={}; let h=scena(),i=0;
    tasto('keydown','Space'); while(h.act?.kind!=='fake'&&i++<60) window.__passi(1); out.prima=i/60; out.finta=orologio(h,8);
    while(h.chargeT<.899&&i++<120) window.__passi(1); out.carica=(i+8)/60;
    tasto('keyup','Space'); i=0; while((!h.act||h.act.kind==='fake')&&i++<6) window.__passi(1); out.gesto=h.act?.kind; out.tiro=h.act&&orologio(h,4); i=0; while(H.ball.state!=='flight'&&i++<60) window.__passi(1);
    const x=H.ball.x,y=H.ball.y,z=H.ball.z; window.__passi(3); out.palla=Math.hypot(H.ball.x-x,H.ball.y-y,H.ball.z-z)*20;
    h=scena(); tasto('keydown','KeyD'); window.__passi(3); tasto('keyup','KeyD'); i=0; while(!h.act&&i++<12) window.__passi(1); out.scarico=h.act?.kind; out.passaggio=h.act&&orologio(h,4); return out; });
  const vicino=(v,atteso)=>v!==null&&Math.abs(v-atteso)<.03;
  assert.ok(vicino(gesti.finta,RITMO_GESTI)&&gesti.gesto==='shot'&&vicino(gesti.tiro,RITMO_GESTI),'tiro e finta a RITMO_GESTI '+JSON.stringify(gesti));
  assert.ok(gesti.scarico==='pass'&&vicino(gesti.passaggio,SPEED),'il passaggio va con la partita '+JSON.stringify(gesti));
  assert.ok(gesti.prima<=.25&&gesti.carica<=.75,'prima finta entro un quarto di secondo, carica piena entro 0,75 s '+JSON.stringify(gesti));
  assert.ok(gesti.palla>16&&gesti.palla<27.5,'velocità del tiro sullo schermo da partita vera (m/s) '+JSON.stringify(gesti));
  console.log(`PASS gesti: tiro e finte a ${gesti.tiro.toFixed(2)}, passaggio a ${gesti.passaggio.toFixed(2)}, carica piena in ${gesti.carica.toFixed(2)} s, palla ${(gesti.palla*3.6).toFixed(0)} km/h`);
  // 2. gol: esultanza e replay al tempo vero
  const gol=await page.evaluate(()=>{ const H=window.__pallanuoto; let i=0; while((H.game.state!=='play'||!H.ball.holder||H.ball.holder.isGK)&&i++<1200) window.__passi(1);
    H.ball.shooter=H.ball.holder; H.regole.goalScored(H.ball.holder.team); window.__passi(1); const t0=H.game.timer,t1=H.game.time; window.__passi(30);
    return {stato:H.game.state,fermo:t0-H.game.timer,replay:!!H.replay.osservaReplay()}; });
  assert.ok(gol.stato==='stop'&&gol.replay&&Math.abs(gol.fermo-.5)<.02,'dopo il gol mezzo secondo vero vale mezzo secondo '+JSON.stringify(gol));
  console.log('PASS esultanza e replay al tempo vero');
  assert.deepEqual(errori,[],'nessun errore JavaScript');
}finally{ await browser.close(); await new Promise(r=>server.httpServer.close(r)); }
