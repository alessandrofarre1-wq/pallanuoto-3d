// v1.93, si alza dal nuoto come nel quarto video di Ale: chi smette di nuotare lascia una gamba dietro e passa l'altra piegata sotto il corpo. In una partita
// vera del computer si guardano tutte le alzate: quante hanno il movimento, quanto corrono i piedi (prima 15,4 m/s di solito e 21,2 nei casi peggiori),
// gambe sempre sott'acqua, spalle dove le mette il gioco. Chi si prepara a prendere al volo e poi non tira scende poco alla volta (prima 22 cm in un
// fotogramma). Il centroboa in lotta, chi va sul dorso e chi tira tengono i loro gesti. Solo disegno. Uso: npm run alza-video
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[];
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(300000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),G=H.game,B=H.ball,V=H.allPlayers[0].mesh.g.position.constructor;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const OSSA=['piedeD','piedeS','gambaD','gambaS','bacino'],visti=new Map(),alzate=[];let ultimo=-9,alto=-9,diLato=-9,sulCentro=-9,cade=0,forbice=0,spalle=0,distese=0,guardate=0,lontane=0;
    for(let i=0;i<60*110;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play')continue;const salto=i!==ultimo+1;ultimo=i;
      for(const p of H.allPlayers){
        if(p.isGK||p.excluded||!p.mesh.corpo)continue;
        const O=p.mesh.corpo.ossa,L=p.mesh.corpo.pallaVideo.alza,o=p.oriz||0;p.mesh.g.updateWorldMatrix(true,true);const q=OSSA.map(k=>O[k].getWorldPosition(new V()));
        let m=visti.get(p);if(!m||salto||m.num!==p.num||Math.hypot(p.x-m.x,p.z-m.z)>.3){visti.set(p,{o,q,num:p.num,x:p.x,z:p.z,a:null});continue;}
        const d=q.map((v,k)=>v.distanceTo(m.q[k])*60);cade=Math.max(cade,(m.q[4].y-q[4].y)*60);
        if(!m.a&&m.o>.9&&o<=.9)m.a={t:0,max:0,peso:0,atto:p.act?.kind||null};
        if(m.a){const a=m.a;a.t++;a.max=Math.max(a.max,d[0],d[1]);a.peso=Math.max(a.peso,L.peso);
          if(L.peso>.05){const W=p.mesh.corpo.pallaVideo,su=Math.max(q[0].y,q[1].y);if(p.mesh.corpo.duello?.peso>0)sulCentro=Math.max(sulCentro,su);else if(W.disteso>0&&Math.abs(W.vaLato)>.15)diLato=Math.max(diLato,su);else alto=Math.max(alto,su);      // v2.46: chi appena alzato si sposta di lato da disteso ha la gamba quasi in orizzontale, come nel video (v2.45): si conta a parte, come in marca-video. v2.65: anche chi prende la posizione sul centroboa, con il limite di duello-video-v198

            const s=O.bracD.getWorldPosition(new V()).add(O.bracS.getWorldPosition(new V())).multiplyScalar(.5),g=p.mesh.g,J=p.giuntiVista,f=g.localToWorld(new V((J.sL[0]+J.sR[0])/2,(J.sL[1]+J.sR[1])/2,(J.sL[2]+J.sR[2])/2));{const U=p.mesh.corpo.pallaVideo,via=Math.max(0,Math.hypot(s.x-f.x,s.z-f.z)-Math.abs(U.avantiPressa));/* v2.41: chi difende disteso avanza con le spalle per arrivare all'uomo (PRESSA_VIDEO.sporge); se riparte voltandosi gira attorno al bacino, che sta più lontano dalle spalle */if(U.disteso>0)distese=Math.max(distese,via);else spalle=Math.max(spalle,via);guardate++;if(via>.06)lontane++;}}
          // a metà: un piede ancora dietro al bacino quasi alla sua altezza, l'altro ginocchio sceso sotto
          if(a.t===20&&L.peso===1){const su=[0,1].map(k=>q[4].y-q[k].y),gin=[2,3].map(k=>q[4].y-q[k].y);if(Math.min(...su)<.32&&Math.max(...gin)>.24)a.forbice=true;a.meta=true;}
          if(a.t>=42||o>.95&&a.t>3){alzate.push(a);m.a=null;}}
        Object.assign(m,{o,q,x:p.x,z:p.z});
      }
    }
    const el=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))],piedi=alzate.map(a=>a.max),meta=alzate.filter(a=>a.meta);
    return {alzate:alzate.length,col:alzate.filter(a=>a.peso===1).length/alzate.length,tiri:alzate.filter(a=>a.atto==='shot'&&a.peso>0).length,mediana:el(piedi,.5),p90:el(piedi,.9),forbice:meta.filter(a=>a.forbice).length/meta.length,meta:meta.length,alto,diLato,sulCentro,cade,spalle,distese,lontane:lontane/guardate};
  });
  console.log('OK '+Object.entries(r).map(([k,v])=>`${k} ${(+v).toFixed(2)}`).join(' · '));
  assert.ok(r.alzate>120,`in due minuti ci si alza dal nuoto molte volte: ${r.alzate}`);
  assert.ok(r.col>.85,`quasi tutte con il movimento del video: ${(r.col*100).toFixed(0)}%`);
  assert.equal(r.tiri,0,'chi tira mentre si alza tiene il gesto del tiro');
  assert.ok(r.mediana<11.5&&r.p90<17,`i piedi non scattano più: ${r.mediana.toFixed(1)} di solito, ${r.p90.toFixed(1)} m/s nei casi peggiori`);
  assert.ok(r.meta>40&&r.forbice>.75,`a metà una gamba è ancora dietro e l'altra è sotto: ${(r.forbice*100).toFixed(0)}% di ${r.meta}`);
  assert.ok(r.alto<-.2,`i piedi restano sott'acqua: ${r.alto.toFixed(2)} m`);
  assert.ok(r.diLato<-.08,`anche spostandosi di lato da disteso: ${r.diLato.toFixed(2)} m`);
  assert.ok(r.sulCentro>-9&&r.sulCentro<-.08,`anche prendendo la posizione sul centroboa: ${r.sulCentro.toFixed(2)} m`);
  assert.ok(r.cade<6.5,`il corpo non cade in un fotogramma: ${r.cade.toFixed(1)} m/s`);
  // v2.36: chi parte o si ferma di colpo ci arriva in qualche fotogramma, con la velocità che cambia per gradi (corpo-liscio.js)
  assert.ok(r.spalle<.12&&r.distese<.15&&r.lontane<.004,`le spalle restano dove le mette il gioco: al massimo ${(r.spalle*100).toFixed(1)} cm (${(r.distese*100).toFixed(1)} chi difendeva disteso), oltre 6 in ${(r.lontane*1000).toFixed(1)} fotogrammi su mille`);
  assert.deepEqual(errori,[]);console.log('OK SI ALZA DAL NUOTO COME NEL VIDEO');
}finally{await browser.close();await server.close();}
