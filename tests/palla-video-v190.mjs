// v1.90, la catena copiata dal video di Ale (aspetta → prende → tiene → passa → aspetta): nel gioco vero, nel browser, il corpo è quello letto nel video, il polso
// si piega solo all'indietro (Ale: «attenzione al polso»), il ginocchio dietro è piegato (Ale: «la gamba non è dritta ma piegata»), gambe
// sott'acqua, palla dalla parte opposta all'avversario, mancino allo specchio, niente scatti entrando e uscendo dal passaggio e dal tiro.
// v1.92: chi va verso la porta con la palla in mano ha la forbice di gambe e la palla che va e viene del quarto video; di lato no.
// Solo disegno: la posizione vera della palla è identica senza la posa del video. Uso: npm run palla-video
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import dati from '../src/grafica/dati/palla-video.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),gradi=x=>x*180/Math.PI;

// --- Dati: ossa, quaternioni e giro delle gambe che si chiude
const crudi=Buffer.from(dati.packed,'base64'),Q=new Int16Array(crudi.buffer,crudi.byteOffset,crudi.length/2),n=dati.ossa.length;
const fra=(a,b)=>{let d=0;for(let i=0;i<4;i++)d+=Q[a+i]*Q[b+i];return gradi(2*Math.acos(Math.min(1,Math.abs(d)/32767**2)));};
assert.equal(n,20);assert.deepEqual(dati.clips.map(c=>c.nome),['fronte','protetta','aspetta','prende','passa','avanza','alza','marca','raccoglie','alta','parte','pressa','affondo','ritorno','duemani','salta','sposta']);assert.equal(Q.length,dati.clips.reduce((s,c)=>s+c.frames,0)*n*4);
for(let i=0;i<Q.length;i+=4)assert.ok(Math.abs(Math.hypot(Q[i],Q[i+1],Q[i+2],Q[i+3])/32767-1)<.001,'rotazione valida');
for(const c of dati.clips){assert.equal(c.orma.length,c.frames*6);let passo=0,chiude=0;
  for(let k=0;k<n;k++){const o=f=>((c.offset+f)*n+k)*4;for(let f=1;f<c.frames;f++)passo=Math.max(passo,fra(o(f),o(f-1)));chiude=Math.max(chiude,fra(o(0),o(c.frames-1)));}
  assert.ok(passo<55,`${c.nome}: nessun osso gira più di 55° fra due fotogrammi del video, ${passo.toFixed(0)}°`);
  if(!['prende','passa','alza','raccoglie','alta','parte','affondo','ritorno','salta'].includes(c.nome))assert.ok(chiude<=passo*1.1,`${c.nome}: il giro delle gambe si chiude, ${chiude.toFixed(0)}° contro ${passo.toFixed(0)}°`);}

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errori=[];
try{
  const apri=async()=>{const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});return page;};
  // --- La partita non cambia: la stessa gara con e senza la posa del video, fotogramma per fotogramma
  const gara=async video=>{const page=await apri(),r=await page.evaluate(video=>{const H=window.__pallanuoto,B=H.ball;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();H.game.autoplay=true;for(const t of H.teams)t.human=false;
    let posa=0;const W=[];for(let f=0;f<2200;f++){if(!video)for(const p of H.allPlayers)p.mesh.corpo.pallaVideo=null;window.__passo();H.replay.interrompiReplay();const h=B.holder;if(h?.mesh.corpo.pallaVideo?.peso>.5)posa++;
      W.push([B.x,B.y,B.z,...(h?.ballW||[]),...H.allPlayers.flatMap(p=>[p.x,p.z,p.fx,p.fz])].join(' '));}return {posa,W};},video);await page.close();return r;};
  const [con,senza]=await Promise.all([gara(true),gara(false)]);assert.ok(con.posa>150,'nella gara la posa del video si vede: '+con.posa);assert.equal(senza.posa,0);
  assert.equal(con.W.findIndex((x,i)=>x!==senza.W[i]),-1,'la partita è identica con e senza la posa del video');console.log(`gara identica in ${con.W.length} fotogrammi, posa del video in ${con.posa}`);

  const page=await apri(),r=await page.evaluate(async()=>{ const H=window.__pallanuoto,St=await import('/src/stato.js'),Tiri=await import('/src/tiri.js'),{default:D}=await import('/src/grafica/dati/palla-video.js'),{correzione}=await import('/src/grafica/giunture-possibili.js');
    H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();H.game.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<240;i++)window.__passo();
    H.game.autoplay=false;const A=H.teams[0],N=H.teams[1],B=H.ball,g=H.game,d=A.dir,gx=12.5*d,c=A.players[4],e=A.players[5],m=N.players[5],G=c.mesh.g,C=c.mesh.corpo,s=C.pallaVideo,O=C.ossa,V=G.position.constructor,q=G.quaternion.constructor;
    const I=new Int16Array(Uint8Array.from(atob(D.packed),x=>x.charCodeAt(0)).buffer),n=D.ossa.length,altro=D.ossa.map(x=>D.ossa.indexOf(x.replace(/_l$|_r$/,y=>y==='_l'?'_r':'_l')));
    // v1.99: fra due fotogrammi del video il gioco non va più in linea retta ma su una curva che passa per gli stessi fotogrammi (Catmull-Rom sui quattro
    // vicini); qui la stessa curva è rifatta dai dati, senza usare il codice del gioco. giro: il movimento ricomincia da capo
    const leggi=(clip,f,osso,specchio,giro=true)=>{const k=D.clips.find(x=>x.nome===clip),z=specchio?altro[osso]:osso,F=k.frames,ix=h=>giro?((h%F)+F)%F:Math.max(0,Math.min(F-1,h));f=giro?((f%F)+F)%F:Math.max(0,Math.min(F-1,f));
      const i=Math.min(giro?F-1:F-2,Math.floor(f)),u=f-i,l=h=>{const o=((k.offset+ix(h))*n+z)*4;return [I[o],I[o+1],I[o+2],I[o+3]];},P=[l(i-1),l(i),l(i+1),l(i+2)],W=[(-u*u*u+2*u*u-u)/2,(3*u*u*u-5*u*u+2)/2,(-3*u*u*u+4*u*u+u)/2,(u*u*u-u*u)/2],x=new q(0,0,0,0);
      P.forEach((p,j)=>{const v=(p[0]*P[1][0]+p[1]*P[1][1]+p[2]*P[1][2]+p[3]*P[1][3]<0?-1:1)*W[j];x.x+=v*p[0];x.y+=v*p[1];x.z+=v*p[2];x.w+=v*p[3];});x.normalize();return specchio?new q(-x.x,-x.y,x.z,x.w):x;};
    const pos=o=>o.getWorldPosition(new V()),grado=x=>x*180/Math.PI,piega=(a,b,c)=>grado(pos(b).sub(pos(a)).angleTo(pos(c).sub(pos(b))));
    // LA CATENA: chi passa e chi riceve, dal gesto fino all'attesa. Ordine dei movimenti, corpo letto nel video, palla sul palmo alla presa,
    // mani e piedi senza scatti
    const catena=(E,f,mano)=>{ const K=E.catena??={passa:[],prende:[],posa:0,presa:9,salto:0,ultimo:null},r=e.mesh.corpo.pallaVideo;
      for(const [k,x] of [['passa',s],['prende',r]]){const v=x.peso>.5?x.stato:null;if(K[k].at(-1)!==v)K[k].push(v);}
      if(s.stato==='passa'&&s.peso===1&&s.gambe===1&&s.mix===1&&!(c.oriz>0)){K.pieni=(K.pieni||0)+1;const giro=new q().setFromAxisAngle(new V(0,1,0),-s.psi),base=G.getWorldQuaternion(new q()).invert();
        for(const nodo of s.nodi){if(/head|neck|clavicle|arm|hand/.test(nodo.nome))continue;const vero=nodo.osso.getWorldQuaternion(new q()).premultiply(base).multiply(nodo.riposo.clone().invert()),x=D.clips.find(k=>k.nome==='passa');
          K.posa=Math.max(K.posa,grado(vero.angleTo(s.f>=x.frames-1?leggi('passa',x.frames-1,nodo.index,mano==='S',false):leggi('passa',s.f,nodo.index,mano==='S',false).premultiply(giro.clone())))-correzione(nodo.osso));}}
      const g2=e.mesh.g,o2=e.mesh.corpo.ossa;g2.updateWorldMatrix(true,true);const b=pos(o2.bacino),via=g2.getWorldQuaternion(new q()).invert(),dal={},acqua={};for(const o of ['manoD','manoS','piedeD','piedeS']){acqua[o]=pos(o2[o]).sub(b);dal[o]=acqua[o].clone().applyQuaternion(via);}
      // uno scatto si vede sia rispetto al giocatore sia nell'acqua: se il gioco gira il giocatore e la figura resta ferma verso la palla (v1.95) conta l'acqua
      if(K.ultimo)for(const o in dal){const L=Math.min(dal[o].distanceTo(K.ultimo[o]),acqua[o].distanceTo(K.acqua[o]));if(L>K.salto){K.salto=L;K.quando=`${o} ${f} ${r.stato}`;}}K.ultimo=dal;K.acqua=acqua;
      if(B.holder===e&&K.presa===9&&e.ballVistaW)K.presa=pos(e.mesh.corpo.prese[e.mano==='S'?'S':'D']).distanceTo(new V(...e.ballVistaW)); };
    // avversario: davanti, dalla parte della palla, dall'altra, dietro; oppure nessuno. gesto: passaggio o tiro al fotogramma 100
    const caso=(nome,mano,dove,gesto)=>{ H.replay.interrompiReplay();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time});H.fight.active=false;A.contro=N.contro=null;
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,sta:1,ricevutoPassaggio:null});
      const X=gx-d*6.5,lato=mano==='S'?-1:1,z={davanti:[1.19,0],palla:[0,1.19],libera:[0,-1.19],dietro:[-1.19,0]}[dove],E={nome,posa:0,polsoLato:0,polso:[99,-99],ginocchio:[180,0],sotto:-9,salto:0,frusta:0,strappo:0,passo:null,palla:9,mano:0,testa:0,pieno:0};let prima=null;c.mano=mano;
      const via=(f=0)=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==m&&p!==e){p.x=-d*(4+(i%6)*1.4);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}
        const va=dove==='avanza'?[f>=40&&f<100?.55:0,0]:dove==='di lato'?[0,f>=40?.55:0]:[0,0];Object.assign(c,{x:X-d*1.2*(dove==='avanza')+d*va[0]*Math.max(0,f-40)/60,z:0,vx:va[0]*d,vz:va[1]});Object.assign(e,gesto==='passa'?{x:X+d*3,z:4.4,vx:0,vz:0}:{x:X+d*1.5,z:5,vx:0,vz:0});Object.assign(m,z?{x:X+d*z[0],z:d*z[1]*lato,vx:0,vz:0}:{x:X+d*9,z:8,vx:0,vz:0});c.decideT=e.decideT=m.decideT=9;};
      Object.assign(c,{fx:d,fz:0});via();H.regole.giveBall(c);A.human=true;St.setCtrl(c);
      for(let f=0;f<(/^passa/.test(gesto)?230:gesto?150:130);f++){ via(f);g.shot=25;if(g.state!=='play'&&f<100)g.state='play';St.setCtrl(c);if(!gesto||f<100)Object.assign(c,{fx:d,fz:0});
        if(f===100&&/^passa/.test(gesto))Tiri.startAct(c,'pass',.12,()=>Tiri.doPass(c,e),[e.x,e.z]);if(f===100&&gesto==='tira')Tiri.startAct(c,'shot',.2,()=>Tiri.doShoot(c,.9,false,1),[gx,1]);
        window.__passo();H.replay.interrompiReplay();G.updateWorldMatrix(true,true);
        if(f<20)continue;
        // continuità: mani e piedi rispetto al corpo, in un fotogramma fino al rilascio (il giocatore che si gira è del gioco). Nel tiro la mano
        // che tira ha la sua misura: dalla v2.20 allo stacco ha la velocità massima (STACCO_TIRO), quindi conta che acceleri senza strappi
        const b=pos(O.bacino),dal={},gira=G.getWorldQuaternion(new q()).invert();for(const o of ['manoD','manoS','piedeD','piedeS','testa']){dal[o]=pos(O[o]).sub(b).applyQuaternion(gira);const L=prima&&f<=122?dal[o].distanceTo(prima[o]):0;
          if(gesto==='tira'&&o==='mano'+mano&&c.act?.kind==='shot'){E.frusta=Math.max(E.frusta,L);if(E.passo!=null)E.strappo=Math.max(E.strappo,Math.abs(L-E.passo));E.passo=L;}
          else if(L>E.salto){E.salto=L;E.quando=`${o} ${f}`;}}prima=dal;
        if(/^passa/.test(gesto)&&f>=100)catena(E,f,mano);
        E.avanti=Math.max(E.avanti??0,s.avanti);if(f>=125)E.fermo=s.avanti;if(s.peso<1||s.gambe<1||f<60||gesto&&f>=100||dove==='avanza'&&f>=100)continue;E.pieno++;
        const S=mano==='S',giro=new q().setFromAxisAngle(new V(0,1,0),-s.psi),base=G.getWorldQuaternion(new q()).invert(),k=z?1:0,va=dove==='avanza';
        for(const nodo of s.nodi){if(/head|neck/.test(nodo.nome)||dove==='di lato'&&nodo.nome.endsWith(S?'_r':'_l')&&/arm|hand/.test(nodo.nome))continue;/* di lato la mano libera rema */const vero=nodo.osso.getWorldQuaternion(new q()).premultiply(base).multiply(nodo.riposo.clone().invert()),i=nodo.index;
          const clip=(va?leggi('avanza',(s.fase+.37)*D.clips.find(x=>x.nome==='avanza').frames,i,S):k?leggi('protetta',(s.fase-.35)*D.clips[1].frames,i,S):leggi('fronte',s.fase*D.clips[0].frames,i,S)).premultiply(giro),giusta=correzione(nodo.osso),a=grado(vero.angleTo(clip))-giusta;E.corretta=Math.max(E.corretta??0,giusta);if(a>E.posa){E.posa=a;E.osso=nodo.nome;}}
        // polso della mano che tiene la palla: quanto si piega di lato e quanto all'indietro
        const M=S?'S':'D',av=pos(O['mano'+M]).sub(pos(O['avam'+M])).normalize(),dito=pos(C.radice.getObjectByName((S?'left':'right')+'HandMiddle1')).sub(pos(O['mano'+M])).normalize(),pal=C.normaliPrese[M].clone().applyQuaternion(C.prese[M].getWorldQuaternion(new q())).normalize();
        pal.addScaledVector(dito,-pal.dot(dito)).normalize();const fianco=new V().crossVectors(pal,dito);E.polsoLato=Math.max(E.polsoLato,Math.abs(grado(Math.asin(av.dot(fianco)))));const ind=grado(Math.atan2(av.dot(pal),av.dot(dito)));E.polso=[Math.min(E.polso[0],ind),Math.max(E.polso[1],ind)];
        const w=new V(...c.ballVistaW);E.sopra=Math.min(E.sopra??9,w.y-pos(C.prese[M]).y);E.mano=Math.max(E.mano,w.distanceTo(pos(C.prese[M])));
        // gamba dietro (dalla parte della palla), testa dritta, gambe sott'acqua, palla più lontana dall'avversario della testa
        const P=M,gin=piega(O['cos'+P]||O['coscia'+P]||O['gamba'+P].parent,O['gamba'+P],O['piede'+P]);E.ginocchio=[Math.min(E.ginocchio[0],gin),Math.max(E.ginocchio[1],gin)];
        for(const o of ['gambaD','gambaS','piedeD','piedeS'])E.sotto=Math.max(E.sotto,pos(O[o]).y);
        const T=s.nodi.find(x=>x.nome==='head'),t=T.osso.getWorldQuaternion(new q()).premultiply(base).multiply(T.riposo.clone().invert());E.testa=Math.max(E.testa,grado(new V(0,1,0).applyQuaternion(t).angleTo(new V(0,1,0))));
        if(z){const h=pos(O.testa);E.palla=Math.min(E.palla,Math.hypot(w.x-m.x,w.z-m.z)-Math.hypot(h.x-m.x,h.z-m.z));} }
      E.lasciata=B.holder!==c;return E; };
    const out=[];for(const mano of ['D','S']){for(const dove of [null,'davanti','palla','libera','dietro'])out.push(caso(`${mano} ${dove||'libero'}`,mano,dove));for(const gesto of ['passa','passa sull’acqua','tira'])out.push(caso(`${mano} ${gesto}`,mano,'davanti',gesto));}
    // in fondo (v1.92): i casi della catena partono dallo stesso punto della nuotata di prima. L'alzata dal nuoto del gioco, a seconda della gambata, sposta
    // già da sola il piede fino a 21 cm in un fotogramma: si toglie con il movimento «arriva a nuoto, si alza e prende»
    for(const mano of ['D','S'])for(const dove of ['avanza','di lato'])out.push(caso(`${mano} ${dove}`,mano,dove));
    for(const mano of ['D','S'])out.push(caso(`${mano} avanza e passa`,mano,'avanza','passa'));
    return out; });
  const t=(x,k=0)=>(+x).toFixed(k);
  for(const o of r){ console.log(`${o.nome}: posa ${t(o.posa,1)}° (${o.osso}), polso di lato ${t(o.polsoLato)}° indietro ${o.polso.map(x=>t(x)).join('-')}°, ginocchio ${o.ginocchio.map(x=>t(x)).join('-')}°, gambe ${t(o.sotto*100)} cm, testa ${t(o.testa,1)}°, palla ${t(o.palla*100)} cm oltre la testa, ${t(o.sopra*100)} cm sopra il palmo, salto ${t(o.salto*100)} cm (${o.quando}), fotogrammi ${o.pieno}`);
    assert.ok(o.pieno>=30,o.nome+': la posa del video si vede');
    // v2.86: dove il video porta una giuntura oltre il limite di una persona (la mano che non ha la palla girata oltre l'avambraccio, lo stinco oltre l'anca;
    // un braccio dentro il corpo) il disegno si ferma al limite: l'osso può scostarsi dal video dei gradi che il passo dichiara di averlo girato
    // (giunture-possibili.js, `correzione`), e mai di tanto: sono ritocchi, non un'altra posa
    assert.ok(o.posa<1,o.nome+': il corpo è quello letto nel video');
    assert.ok((o.corretta??0)<25,o.nome+`: i limiti delle giunture ritoccano il video di poco (${t(o.corretta??0,1)}°)`);
    assert.ok(o.polsoLato<12&&o.polso[0]>35&&o.polso[1]<80,o.nome+': il polso si piega solo all’indietro');
    assert.ok(o.sopra>.05&&o.mano<.16,o.nome+': la mano sta sotto la palla');
    assert.ok(o.ginocchio[0]>80,o.nome+': il ginocchio dalla parte della palla resta piegato');
    assert.ok(o.sotto<-.15,o.nome+': ginocchia e piedi sott’acqua');
    assert.ok(o.testa<5,o.nome+': testa dritta');
    if(/avanza/.test(o.nome))assert.ok(o.avanti===1&&(o.catena||o.fermo===0),o.nome+': il movimento del video arriva tutto e finisce quando si ferma');else assert.equal(o.avanti,0,o.nome+': chi non va avanti non lo fa');
    if(!/avanza|di lato$/.test(o.nome))assert.ok(o.palla>(/palla$/.test(o.nome)?-.05:.35),o.nome+': la palla sta dalla parte opposta all’avversario');
    assert.ok(o.salto<.18,o.nome+': niente scatti');
    assert.ok(o.frusta<.24&&o.strappo<.08,`${o.nome}: la mano che tira accelera senza strappi (${t(o.frusta*100)} cm per fotogramma, variazione ${t(o.strappo*100)} cm)`);
    if(/passa|tira/.test(o.nome))assert.ok(o.lasciata,o.nome+': la palla parte');
    if(o.catena){ const k=o.catena,basso=/acqua/.test(o.nome),ordine=k.prende.filter((x,i)=>i||x);
      console.log(`  la catena: chi passa ${k.passa.map(x=>x||'nuota').join(' → ')}, chi riceve ${ordine.map(x=>x||'nuota').join(' → ')}; corpo di chi passa a ${t(k.posa,1)}° dal video in ${k.pieni} fotogrammi, palla a ${t(k.presa*100)} cm dal palmo alla presa, salto ${t(k.salto*100)} cm (${k.quando})`);
      assert.equal(k.passa[0],'passa',o.nome+': chi passa fa il passaggio del video');assert.ok(k.pieni>=15&&k.posa<1,o.nome+': il corpo di chi passa è quello letto nel video');
      if(basso){assert.deepEqual(ordine.filter(x=>x!=='aspetta'),['raccoglie','tiene'],o.nome+': la palla sull’acqua si raccoglie e si alza senza interruzioni');assert.ok(k.presa<.16,o.nome+': la mano è sulla palla quando la prende');}
      // v2.77: chi riceve può essere già fermo al suo posto ad aspettare la palla (prima, in questa scena, nuotava sul posto verso un posto lontano)
      else{assert.deepEqual(ordine.filter(x=>x!=='aspetta'),['prende','tiene'],o.nome+': dalla presa al possesso senza interruzioni');assert.ok(k.presa<.16,o.nome+': la mano tocca la palla quando la prende');}
      assert.ok(k.salto<.2,o.nome+': mani e piedi di chi riceve senza scatti'); }
  }
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
console.log('PASS palla in mano copiata dal video');
