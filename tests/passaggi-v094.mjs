// Ale: dalla Pos.1 il tentativo di servire la boa saltava all'ala opposta.
// Mira umana: due bersagli quasi in fila, puntamento lungo distinto e rischio
// reale. Le scelte non devono spostare corpi, scambiare ruoli o toccare la CPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist'),salva=arg('salva');
if(!dist&&!process.argv.includes('--no-build'))await build({root,logLevel:'warn'});
const server=await preview({root,logLevel:'warn',build:{outDir:dist||'dist'},preview:{host:'127.0.0.1',port:4349}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const pg=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5}),errori=[];
  pg.on('pageerror',e=>errori.push(e.message));
  await pg.addInitScript(()=>{
    let ora=0;performance.now=()=>ora;window.__rnd=()=>.5;
    window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__passo=()=>{
      const R=window.__pallanuoto.renderer,disegna=R.render;R.render=()=>{};
      try{ora+=1000/60;window.__raf(ora);}finally{R.render=disegna;}
    };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  const r=await pg.evaluate(()=>{
    const H=window.__pallanuoto,[t,o]=H.teams,G=H.game,B=H.ball,T=H.prova;
    const risultati=[];
    const posizione=(p,d,z,dir)=>Object.assign(p,{x:(12.5-d)*dir,z:z*dir,vx:0,vz:0});
    for(const dir of [1,-1])for(const mano of ['D','S'])for(const libero of [false,true])for(const caso of
      ['boa-vicina','ala-lontana-distinta','punto-lontano-distinto','vicino-non-boa','boa-uscente','boa-esclusa','linea-rischiosa']){
      t.dir=dir;o.dir=-dir;t.human=true;o.human=false;
      Object.assign(G,{state:'play',period:1,time:100,possT:92,possTeam:t,shot:20,autoplay:false,penalty:null});
      for(const p of H.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,cut:null,act:null,mano,freeThrow:false,stunUntil:0});
        posizione(p,p.team===t?11:.5,p.isGK?0:8,dir);
      }
      const h=t.players[2],boa=T.centroAttacco(t),lunga=t.players[3],punto=t.players[6];
      posizione(h,2.6,6,dir);posizione(boa,3.4,0,dir);posizione(lunga,2.6,-6,dir);posizione(punto,8,0,dir);
      h.freeThrow=libero;H.regole.giveBall(h);h.freeThrow=libero;
      B.holdTime=.5;H.__setCtrl(h);
      // Tutti gli altri restano dietro il portatore, fuori dalla direzione
      // puntata. Il difensore lungo la traiettoria non cambia l'intenzione.
      let vicino=boa,atteso=boa,ix=0,iz=-dir;
      if(caso==='ala-lontana-distinta'){
        posizione(boa,4.55,0,dir);atteso=lunga;
      }else if(caso==='punto-lontano-distinto'){
        const dx=punto.x-h.x,dz=punto.z-h.z,L=Math.hypot(dx,dz);ix=dx/L;iz=dz/L;atteso=punto;
      }else if(caso==='vicino-non-boa'){
        vicino=t.players[4];posizione(vicino,3.4,0,dir);posizione(boa,11,8,dir);atteso=vicino;
      }else if(caso==='boa-uscente'){
        boa.uscendo=true;atteso=lunga;
      }else if(caso==='boa-esclusa'){
        boa.excluded=true;atteso=lunga;
      }else if(caso==='linea-rischiosa'){
        const d=o.players[4];Object.assign(d,{x:h.x+(boa.x-h.x)*.65,z:h.z+(boa.z-h.z)*.65});
      }
      const prima=H.allPlayers.map(p=>[p.x,p.z]),controllato=H.ctrl,posto=H.teams.map(q=>q.occupantiAttacco?.slice());
      const scelto=T.humanPassTarget(h,ix,iz);
      risultati.push({dir,mano,libero,caso,scelto:scelto?.i,atteso:atteso.i,giusto:scelto===atteso,
        angoloVicino:Math.acos(Math.max(-1,Math.min(1,((vicino.x-h.x)*ix+(vicino.z-h.z)*iz)/Math.hypot(vicino.x-h.x,vicino.z-h.z))))*180/Math.PI,
        rischio:T.passLaneRisk(h,vicino),controllo:H.ctrl===controllato,
        nessunoSpostamento:prima.every(([x,z],i)=>H.allPlayers[i].x===x&&H.allPlayers[i].z===z),
        posti:H.teams.every((q,j)=>!posto[j]||posto[j].every((p,i)=>q.occupantiAttacco[i]===p))});
    }
    return risultati;
  });
  const schermo=[];
  for(const width of [844,667]){
    await pg.setViewportSize({width,height:390});
    // la fascia dei comandi si rimisura poco dopo il cambio di larghezza e sposta la camera: senza attesa l'esito cambiava da una volta all'altra
    await pg.waitForTimeout(400);
    schermo.push(...await pg.evaluate(()=>{
      const H=window.__pallanuoto,T=H.teams[0],G=H.game;
      H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
      Object.assign(G,{state:'play',after:null,autoplay:false,penalty:null,scattando:false,clock:120,shot:20});
      const F=[null,[2.6,0],[1.7,6.2],[1.7,-6.2],[5.8,4.6],[5.8,-4.6],[7.5,0]],out=[];
      const differenza=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
      for(const dir of [1,-1])for(const hi of [2,3,4,5,6]){
        T.dir=dir;H.teams[1].dir=-dir;T.human=true;H.teams[1].human=false;
        for(const q of H.allPlayers){
          Object.assign(q,{excluded:false,uscendo:false,cut:null,act:null,charging:false,vx:0,vz:0,stunUntil:G.time+99,freeThrow:false});
          if(q.team===T&&!q.isGK){q.x=(12.5-F[q.i][0])*dir;q.z=F[q.i][1]*dir;}
        }
        const h=T.players[hi];H.regole.giveBall(h);G.possT=G.time-10;G.shot=18;H.__setCtrl(h);
        // Camera e ossa vere, nello stesso ordine di aggiornamento del gioco.
        window.__passo();window.__passo();
        const camera=H.camera,e=camera.matrixWorld.elements,L=Math.hypot(e[0],e[2])||1,rx=e[0]/L,rz=e[2]/L;
        const proietta=q=>H.ball3d.position.clone().set(q.x,.2,q.z).project(camera),a=proietta(h);
        const candidati=T.players.filter(q=>q!==h&&!q.isGK).map(m=>{
          const b=proietta(m),sx=(b.x-a.x)*innerWidth,sz=(a.y-b.y)*innerHeight;
          return {m,sx,sz,angolo:Math.atan2(sz,sx)};
        });
        for(const c of candidati)for(const errore of [-7,0,7]){
          const angolo=c.angolo+errore*Math.PI/180,sx=Math.cos(angolo),sz=Math.sin(angolo);
          // Il puntamento nasce dai pixel. La conversione inversa riproduce
          // quella dell'input di produzione, senza cambiare il nuoto.
          const ix=sx*rx-sz*rz,iz=sx*rz+sz*rx;
          const scelto=H.prova.humanPassTarget(h,ix,iz,{camera});
          const spazio=Math.min(...candidati.filter(q=>q!==c).map(q=>differenza(c.angolo,q.angolo)))*180/Math.PI;
          out.push({width:innerWidth,dir,da:hi,verso:c.m.i,errore,spazio,scelto:scelto?.i,giusto:scelto===c.m,
            mondo:H.prova.humanPassTarget(h,ix,iz)?.i});
        }
      }
      return out;
    }));
  }
  const esatti=schermo.filter(x=>x.errore===0),separati=schermo.filter(x=>x.spazio>=22),incerti=schermo.filter(x=>x.errore!==0);
  const riepilogo={esatti:esatti.filter(x=>x.giusto).length,esattiTot:esatti.length,
    separati:separati.filter(x=>x.giusto).length,separatiTot:separati.length,
    errore7:incerti.filter(x=>x.giusto).length,errore7Tot:incerti.length};
  if(salva)fs.writeFileSync(salva,JSON.stringify({casi:r,schermo,riepilogo,errori},null,2)+'\n');
  for(const x of r){
    assert.ok(x.giusto,JSON.stringify(x));
    assert.ok(x.controllo&&x.nessunoSpostamento&&x.posti,'selezione senza mutare controllo/corpi/posti '+JSON.stringify(x));
    if(x.caso==='linea-rischiosa')assert.ok(x.rischio>.5,'il caso espone realmente un rischio di intercetto');
  }
  assert.ok(riepilogo.esatti/riepilogo.esattiTot>=.9,'mira esatta sullo schermo almeno90%: '+JSON.stringify(riepilogo));
  assert.equal(riepilogo.separati,riepilogo.separatiTot,'puntamenti distinti di almeno22° corretti anche con errore ±7°: '+JSON.stringify(riepilogo));
  assert.deepEqual(errori,[]);
  console.log(`PASS mira umana v0.94: ${r.length} casi di profondità e${schermo.length} puntamenti in pixel,844/667,2versi; ${JSON.stringify(riepilogo)}`);
}finally{
  await browser.close();await new Promise(r=>server.httpServer.close(r));
}
