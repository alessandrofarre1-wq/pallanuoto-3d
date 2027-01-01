// v1.97, parte a nuoto come nel primo video di Ale: chi è dritto e comincia a nuotare spinge con una gamba verso il fondo, raccoglie le ginocchia mentre il
// busto va giù in avanti e con la sforbiciata si distende. Prima le gambe passavano da sotto a dietro in un quinto di secondo, già distese. In una partita
// vera del computer si guardano tutte le partenze: quante hanno il movimento, quanto corrono i piedi (prima 12 m/s di solito e 18 nei casi peggiori),
// ginocchia raccolte a metà e gambe lunghe e aperte dopo, nessun braccio piegato al contrario, gambe sempre sott'acqua, spalle dove le mette il gioco. Solo disegno. Uso: npm run parte-video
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
    const H=window.__pallanuoto,St=await import('/src/stato.js'),G=H.game,V=H.allPlayers[0].mesh.g.position.constructor;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const OSSA=['piedeD','piedeS','gambaD','gambaS','cosciaD','cosciaS'],visti=new Map(),assetti=new Map(),mossi=new Map(),partenze=[];let ultimo=-9,alto=-9,altoDuello=-9,spalle=0,distese=0,guardate=0,lontane=0,storti=0,giocati=0;
    const piega=(q,k)=>{const c=q[2+k].clone().sub(q[4+k]),t=q[k].clone().sub(q[2+k]);return c.angleTo(t)*180/Math.PI;};      // 0: gamba dritta
    for(let i=0;i<60*100;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play')continue;const salto=i!==ultimo+1;ultimo=i;
      for(const p of H.allPlayers){
        if(p.isGK||p.excluded||!p.mesh.corpo)continue;
        // mentre passa da dritto a disteso o si rialza: braccio piegato al contrario, la mano dietro la spalla e più su del gomito, il gomito in basso davanti
        if(p.oriz!==assetti.get(p))mossi.set(p,i);assetti.set(p,p.oriz);
        if(i-(mossi.get(p)??-99)<25&&!p.act&&!p.charging&&H.ball.holder!==p){giocati++;
          for(const l of ['D','S']){const [s,g,h]=['brac','avam','mano'].map(k=>p.mesh.g.worldToLocal(p.mesh.corpo.ossa[k+l].getWorldPosition(new V())));if(h.x<s.x-.05&&h.x<g.x-.08&&h.y>g.y+.05&&g.y<s.y-.1)storti++;}}
        const O=p.mesh.corpo.ossa,L=p.mesh.corpo.pallaVideo.alza,o=p.oriz||0;p.mesh.g.updateWorldMatrix(true,true);const q=OSSA.map(k=>O[k].getWorldPosition(new V()));
        let m=visti.get(p);if(!m||salto||m.num!==p.num||Math.hypot(p.x-m.x,p.z-m.z)>.3){visti.set(p,{o,q,num:p.num,x:p.x,z:p.z,a:null,min:o});continue;}
        m.min=Math.min(m.min,o);
        if(!m.a&&m.min<.1&&o>.12&&o>m.o)m.a={t:0,max:0,peso:0,su:false,atto:p.act?.kind||null,raccolte:0,lunghe:180,larghe:0};
        if(m.a){const a=m.a,mio=L.nome==='parte'&&L.peso>0;a.t++;a.max=Math.max(a.max,...[0,1].map(k=>q[k].distanceTo(m.q[k])*60));a.su||=o>.9;
          if(mio){a.peso=Math.max(a.peso,L.peso);if(p.mesh.corpo.duello?.peso>0)altoDuello=Math.max(altoDuello,q[0].y,q[1].y);else alto=Math.max(alto,q[0].y,q[1].y);const g=[piega(q,0),piega(q,1)];
            if(L.f<12)a.raccolte=Math.max(a.raccolte,Math.min(...g));else{a.lunghe=Math.min(a.lunghe,...g);a.larghe=Math.max(a.larghe,q[0].distanceTo(q[1]));}
            const s=O.bracD.getWorldPosition(new V()).add(O.bracS.getWorldPosition(new V())).multiplyScalar(.5),J=p.giuntiVista,f=p.mesh.g.localToWorld(new V((J.sL[0]+J.sR[0])/2,(J.sL[1]+J.sR[1])/2,(J.sL[2]+J.sR[2])/2));{const U=p.mesh.corpo.pallaVideo,via=Math.max(0,Math.hypot(s.x-f.x,s.z-f.z)-Math.abs(U.avantiPressa));/* v2.41: chi difende disteso avanza con le spalle per arrivare all'uomo (PRESSA_VIDEO.sporge); se riparte voltandosi gira attorno al bacino, che sta più lontano dalle spalle */if(U.disteso>0)distese=Math.max(distese,via);else spalle=Math.max(spalle,via);guardate++;if(via>.06)lontane++;}}
          if(a.t>=36||a.su&&o<.5){if(a.su)partenze.push(a);m.a=null;m.min=o;}}
        Object.assign(m,{o,q,x:p.x,z:p.z});
      }
    }
    const el=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))],piedi=partenze.map(a=>a.max),col=partenze.filter(a=>a.peso===1);
    return {partenze:partenze.length,col:col.length/partenze.length,tiri:partenze.filter(a=>a.atto==='shot'&&a.peso>0).length,mediana:el(piedi,.5),p90:el(piedi,.9),raccolte:el(col.map(a=>a.raccolte),.25),lunghe:el(col.map(a=>a.lunghe),.75),larghe:el(col.map(a=>a.larghe),.25),alto,altoDuello,spalle,distese,lontane:lontane/guardate,storti:storti/giocati*1000};
  });
  console.log('OK '+Object.entries(r).map(([k,v])=>`${k} ${(+v).toFixed(2)}`).join(' · '));
  assert.ok(r.partenze>120,`in cento secondi si parte a nuoto molte volte: ${r.partenze}`);
  assert.ok(r.col>.88,`quasi tutte con il movimento del video: ${(r.col*100).toFixed(0)}%`);
  assert.equal(r.tiri,0,'chi tira tiene il gesto del tiro');
  assert.ok(r.mediana<8.5&&r.p90<13.5,`i piedi non scattano più: ${r.mediana.toFixed(1)} di solito, ${r.p90.toFixed(1)} m/s nei casi peggiori`);
  assert.ok(r.raccolte>75,`mentre il busto va giù le ginocchia si raccolgono tutte e due: ${r.raccolte.toFixed(0)} gradi`);
  assert.ok(r.lunghe<20&&r.larghe>.45,`poi la sforbiciata: una gamba lunga (${r.lunghe.toFixed(0)} gradi) e i piedi lontani (${r.larghe.toFixed(2)} m)`);
  // v2.92: chi nuota è più piatto e i piedi battono più vicino al pelo: il più alto a -0,19 m (con il corpo a 42 gradi -0,25, e il limite era -0,2)
  assert.ok(r.alto<-.12,`i piedi restano sott'acqua: ${r.alto.toFixed(2)} m`);
  // v2.07: chi smette di partire mentre è disteso sul centroboa ha le gambe della posa del duello, con una gamba vicina al pelo dell'acqua: lì vale il limite di duello-video
  assert.ok(r.altoDuello<-.08,`anche con la posa del duello addosso: ${r.altoDuello.toFixed(2)} m`);
  // v2.36: chi parte o si ferma di colpo ci arriva in qualche fotogramma, con la velocità che cambia per gradi (corpo-liscio.js)
  assert.ok(r.spalle<.12&&r.distese<.15&&r.lontane<.004,`le spalle restano dove le mette il gioco: al massimo ${(r.spalle*100).toFixed(1)} cm (${(r.distese*100).toFixed(1)} chi difendeva disteso), oltre 6 in ${(r.lontane*1000).toFixed(1)} fotogrammi su mille`);
  // la foto di Ale: chi partiva con un braccio dietro lo piegava al contrario; prima 17 volte ogni mille figure
  assert.ok(r.storti<4,`niente braccio piegato al contrario: ${r.storti.toFixed(1)} ogni mille`);
  assert.deepEqual(errori,[]);console.log('OK PARTE A NUOTO COME NEL VIDEO');
}finally{await browser.close();await server.close();}
