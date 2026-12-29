// v1.98, il duello al centro si muove come nei quattro video di Ale sul difensore centrale: il marcatore è disteso di fianco con la testa vicina al centroboa, il
// braccio alto con la mano verso la palla e quello di sotto su di lui; per cambiare lato passa a nuoto girandogli al largo; il centroboa sta seduto a gambe larghe che
// si danno il cambio. In una partita vera del computer: i due hanno il movimento, la mano alta guarda la palla, i corpi quasi non si compenetrano (prima l'81% dei
// momenti), nessun braccio dietro la schiena, collo e ginocchia entro quello che fa una persona, piedi sott'acqua, niente scatti. Dalla v2.18 la partita di prova
// dura il doppio (220 s), così ci sono sia il cambio di lato con le anche (da davanti) sia quello con il salto (da dietro). Solo disegno. Uso: npm run duello-video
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
  await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),G=H.game,F=St.fight,V=H.allPlayers[0].mesh.g.position.constructor,Q=H.allPlayers[0].mesh.g.quaternion.constructor;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const GROSSI={testa:.105,busto:.135,bracD:.05,bracS:.05,avamD:.038,avamS:.038,cosciaD:.075,cosciaS:.075,gambaD:.05,gambaS:.05},gr=x=>x*180/Math.PI;
    const pezzi=p=>{const O=p.mesh.corpo.ossa,w=k=>O[k].getWorldPosition(new V()),t=w('testa'),o={testa:[t.clone().add(new V(0,.07,0)),t.clone().add(new V(0,.17,0))],busto:[w('bacino'),w('bracD').add(w('bracS')).multiplyScalar(.5)]};
      for(const l of ['D','S']){o['brac'+l]=[w('brac'+l),w('avam'+l)];o['avam'+l]=[w('avam'+l),w('mano'+l)];o['coscia'+l]=[w('coscia'+l),w('gamba'+l)];o['gamba'+l]=[w('gamba'+l),w('piede'+l)];}return o;};
    const dist=([p1,q1],[p2,q2])=>{const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2),a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r),c=d1.dot(r),b=d1.dot(d2),den=a*e-b*b,cl=x=>Math.max(0,Math.min(1,x));
      let s=den>1e-9?cl((b*f-c*e)/den):0,t=(b*s+f)/e;if(t<0){t=0;s=cl(-c/a);}else if(t>1){t=1;s=cl((b-c)/a);}return p1.clone().addScaledVector(d1,s).distanceTo(p2.clone().addScaledVector(d2,t));};
    let lotta=0,insieme=0,misti=0,dentro=0,ultimo=-9,cambi=0,anche=0,era=null,alto=-9,sopra=9,ginocchia=[-9,-9],scambi=0,primaGin=0,testaPrima=null;const mira=[],palmo=[],su=[],disteso=[],testaVicina=[],schiena=[],collo=[],ginocchio=[],mani=[],piedi=[],visti=new Map(),nuovo=()=>({cosce:[],gomito:[],testa:[],dietro:[],scatto:[],spalle:[],mani:[],dentro:0,n:0,volte:0,fuori:0,gravi:0,peggio:0,incrocio:0}),DUE={anche:nuovo(),salto:nuovo()};
    // v2.31: se in 220 s il salto non si è ancora visto per intero si va avanti (al massimo 11 minuti). v2.33: da lì in poi lo provoca la prova, perché in una
    // partita ci sono da zero a tre salti ogni 5 minuti: con il marcatore finito dietro, chi ha la palla la passa al compagno dall'altra parte (un passaggio vero)
    const {startAct,doPass}=await import('/src/tiri.js'),{CARICHE}=await import('/src/taratura.js');
    const parte=(b,d,x,z,lato)=>{const bx=x-b.x,bz=z-b.z,l=Math.hypot(bx,bz)||1,a=Math.atan2(d.z-b.z,d.x-b.x)-Math.atan2(bz/l,bx/l-.8*b.team.dir);return {davanti:Math.cos(a),fianco:Math.sin(a)*lato};};
    const provoca=(b,d)=>{const h=H.ball.holder,s=d.mesh.corpo.duello;if(!h||h===b||h.isGK||h.team!==b.team||h.act||h.charging||s.stato!=='fianco'||s.mix<1||parte(b,d,H.ball.x,H.ball.z,s.lato).davanti>.1)return;
      const m=h.team.players.find(q=>q!==h&&q!==b&&!q.isGK&&!q.excluded&&parte(b,d,q.x,q.z,s.lato).fianco<-.5&&parte(b,d,q.x,q.z,s.lato).davanti<.1);if(m)startAct(h,'pass',CARICHE.passaggio,()=>doPass(h,m),[m.x,m.z]);};
    for(let i=0;i<60*220||(DUE.salto.n<40||era==='salto')&&i<60*660;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||!F.active){era=null;visti.clear();continue;}const salto=i!==ultimo+1;ultimo=i;
      const b=F.boa,d=F.def,B=b?.mesh?.corpo,M=d?.mesh?.corpo;if(!B||!M)continue;if(i>60*220&&DUE.salto.n<40)provoca(b,d);const sb=B.duello,sd=M.duello;
      if(sd.stato==='cambio'&&era!=='cambio')cambi++;if(DUE[sd.stato]&&era!==sd.stato)DUE[sd.stato].volte++;era=sd.stato;
      if((d.lottaVivaW||0)<.6)continue;
      b.mesh.g.updateWorldMatrix(true,true);d.mesh.g.updateWorldMatrix(true,true);const pb=pezzi(b),pd=pezzi(d);
      // le spinte: mani e piedi senza scatti
      for(const [p,s,P] of [[b,sb,pb],[d,sd,pd]]){const q=[P.avamD[1],P.avamS[1],P.gambaD[1],P.gambaS[1]],m=visti.get(p);if(m&&!salto&&s.peso===1&&m.pieno&&m.num===p.num){const w=q.map((x,k)=>x.distanceTo(m.q[k])*60);mani.push(Math.max(w[0],w[1]));piedi.push(Math.max(w[2],w[3]));}visti.set(p,{q,num:p.num,pieno:s.peso===1});}
      if(!d.act&&!b.act&&!b.charging){lotta++;if(sd.stato&&sb.stato)insieme++;}
      if(sd.peso<1||sb.peso<1)continue;
      misti++;let max=0;for(const [k,x] of Object.entries(pd))for(const [h,y] of Object.entries(pb))max=Math.max(max,(GROSSI[k]+GROSSI[h])*1.1-dist(x,y));if(max>.03)dentro++;
      alto=Math.max(alto,pd.gambaD[1].y,pd.gambaS[1].y,pb.gambaD[1].y,pb.gambaS[1].y);
      const lontano=(v,p)=>Math.hypot(v.x-p.x,v.z-p.z),centro=pb.testa[0];sopra=Math.min(sopra,lontano(pd.busto[0],centro));
      for(const [p,P,C] of [[d,pd,M],[b,pb,B]]){const dir=k=>P[k][1].clone().sub(P[k][0]).normalize(),avanti=dir('busto').cross(P.bracD[0].clone().sub(P.bracS[0]).normalize()).normalize(),nt=C.duello.nodi.find(x=>x.nome==='head');
        for(const l of ['D','S']){if(p!==H.ball.holder)schiena.push(-gr(Math.asin(dir('brac'+l).dot(avanti))));ginocchio.push(gr(dir('coscia'+l).angleTo(dir('gamba'+l))));}
        collo.push(gr(new V(1,0,0).applyQuaternion(C.ossa.testa.getWorldQuaternion(new Q()).multiply(nt.riposo.clone().invert())).angleTo(avanti)));}
      // v1.99, il cambio di lato con le anche, e v2.18, quello con il salto: le regole d'oro di Ale misurate sul corpo disegnato (niente spaccata, braccio mai
      // accartocciato né dietro la schiena, testa fuori dall'acqua e senza scatti, corpi che non si compenetrano); nel salto anche quanto escono le spalle e le due mani
      if(DUE[sd.stato]){const A=DUE[sd.stato],Fg=fuoriGiunture(misuraGiunture(leggiCorpo(M)));if(Fg.length)A.fuori++;if(Fg.some(f=>f.oltre>20))A.gravi++;for(const f of Fg){if(f.quale==='gambeIncrociate')A.incrocio++;else A.peggio=Math.max(A.peggio,f.oltre);}
        const dir=k=>pd[k][1].clone().sub(pd[k][0]).normalize(),avanti=dir('busto').cross(pd.bracD[0].clone().sub(pd.bracS[0]).normalize()).normalize(),t=pd.testa[0];
        A.n++;A.spalle.push(pd.busto[1].y);A.mani.push(Math.min(pd.avamD[1].y,pd.avamS[1].y));A.cosce.push(gr(dir('cosciaD').angleTo(dir('cosciaS'))));A.testa.push(t.y);if(max>.03)A.dentro++;
        for(const l of ['D','S']){A.gomito.push(gr(dir('brac'+l).angleTo(dir('avam'+l))));A.dietro.push(-gr(Math.asin(dir('brac'+l).dot(avanti))));}
        if(testaPrima&&testaPrima.i===i-1&&testaPrima.v)A.scatto.push(t.clone().sub(testaPrima.t).multiplyScalar(60).sub(testaPrima.v).length());
        testaPrima={i,t:t.clone(),v:testaPrima&&testaPrima.i===i-1?t.clone().sub(testaPrima.t).multiplyScalar(60):null};}
      if(sd.stato==='fianco'&&sd.mira===1){
        const l=sd.alto,spalla=pd['brac'+l][0],mano=pd['avam'+l][1],palla=new V(H.ball.x,Math.max(0,H.ball.y)*1.1,H.ball.z),a=mano.clone().sub(spalla),v=palla.clone().sub(spalla);
        mira.push(Math.abs(gr(Math.atan2(a.x*v.z-a.z*v.x,a.x*v.x+a.z*v.z))));su.push(mano.y);palmo.push(M.normaliPrese[l].clone().applyQuaternion(M.prese[l].getWorldQuaternion(new Q())).dot(palla.sub(mano).normalize()));
        disteso.push(lontano(pd.busto[0],pd.busto[1])/pd.busto[0].distanceTo(pd.busto[1]));testaVicina.push(lontano(pd.busto[0],centro)-lontano(pd.testa[0],centro));
      }
      const g=Math.sign(pb.cosciaD[1].y-pb.cosciaS[1].y);if(Math.abs(pb.cosciaD[1].y-pb.cosciaS[1].y)>.08&&g!==primaGin){scambi++;primaGin=g;}
    }
    const el=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:NaN;
    const due=Object.fromEntries(Object.entries(DUE).flatMap(([k,A])=>[[k,A.volte],[k+'Fot',A.n],[k+'Cosce',el(A.cosce,1)],[k+'Gomito',el(A.gomito,1)],[k+'Dietro',el(A.dietro,1)],[k+'Testa',el(A.testa,0)],[k+'Scatto',el(A.scatto,1)],[k+'Dentro',A.dentro/(A.n||1)],[k+'Spalle',el(A.spalle,1)],[k+'Mani',el(A.mani,1)],[k+'Fuori',A.fuori/(A.n||1)],[k+'Gravi',A.gravi/(A.n||1)],[k+'Peggio',A.peggio],[k+'Incrocio',A.incrocio/(A.n||1)]]));
    return {lotta,insieme:insieme/lotta,cambi,...due,misti,dentro:dentro/misti,mira50:el(mira,.5),mira90:el(mira,.9),palmo50:el(palmo,.5),su10:el(su,.1),disteso:el(disteso,.1),testaVicina:el(testaVicina,.1),sopra,schiena95:el(schiena,.95),collo95:el(collo,.95),ginocchio:el(ginocchio,1),alto,scambi:scambi/(misti/60),mani99:el(mani,.99),piedi99:el(piedi,.99)};
  });
  console.log('OK '+Object.entries(r).map(([k,v])=>`${k} ${(+v).toFixed(3)}`).join(' · '));
  assert.ok(r.lotta>500&&r.insieme>.9,`nella lotta i due hanno il movimento dei video: ${(r.insieme*100).toFixed(0)}% di ${r.lotta}`);
  assert.ok(r.cambi+r.anche+r.salto>=3,`il marcatore cambia lato: ${r.cambi} volte a nuoto, ${r.anche} con le anche, ${r.salto} con il salto`);
  // v1.99: davanti al centroboa il cambio di lato si fa con le anche, e il corpo resta naturale (regole d'oro di Ale del 26/12)
  assert.ok(r.anche>=1&&r.ancheFot>=30,`il marcatore passa con le anche: ${r.anche} volte, ${r.ancheFot} fotogrammi`);
  assert.ok(r.ancheCosce<140&&r.ancheGomito<135&&r.ancheDietro<55,`passando con le anche niente spaccata né braccio accartocciato o dietro la schiena: cosce ${r.ancheCosce.toFixed(0)}, gomito ${r.ancheGomito.toFixed(0)}, braccio dietro ${r.ancheDietro.toFixed(0)} gradi`);
  assert.ok(r.ancheTesta>-.03&&r.ancheScatto<2.5,`passando con le anche la testa resta fuori dall'acqua e non scatta: ${r.ancheTesta.toFixed(2)} m, ${r.ancheScatto.toFixed(1)} m/s da un fotogramma all'altro`);
  assert.ok(r.ancheDentro<.25,`passando con le anche i due corpi non si compenetrano: ${(r.ancheDentro*100).toFixed(0)}% dei momenti oltre 3 cm`);
  // v2.18: finito dietro al centroboa, se un passaggio porta la palla dall'altra parte cambia lato con il salto del video per tornare ad anticipare (Ale, 27/12):
  // esce dall'acqua con le spalle e con le due mani, e le regole d'oro valgono anche qui
  assert.ok(r.salto>=1&&r.saltoFot>=40,`da dietro il marcatore passa con il salto: ${r.salto} volte, ${r.saltoFot} fotogrammi`);
  assert.ok(r.saltoSpalle>.15&&r.saltoMani>.03,`nel salto esce dall'acqua: spalle a ${r.saltoSpalle.toFixed(2)} m, tutte e due le mani sopra ${r.saltoMani.toFixed(2)} m`);
  assert.ok(r.saltoCosce<140&&r.saltoGomito<135&&r.saltoDietro<55,`nel salto niente spaccata né braccio accartocciato o dietro la schiena: cosce ${r.saltoCosce.toFixed(0)}, gomito ${r.saltoGomito.toFixed(0)}, braccio dietro ${r.saltoDietro.toFixed(0)} gradi`);
  assert.ok(r.saltoTesta>-.03&&r.saltoScatto<1.5,`nel salto la testa resta fuori dall'acqua e non scatta: ${r.saltoTesta.toFixed(2)} m, ${r.saltoScatto.toFixed(1)} m/s da un fotogramma all'altro`);
  // la guida delle giunture (src/grafica/giunture.js): nel salto nessuna giuntura va oltre quello che può fare una persona, se non di poco e per poco (il primo
  // fotogramma parte dalla posa distesa di prima)
  assert.ok(r.saltoGravi<.05&&r.saltoFuori<.2,`nel salto le giunture restano quelle di una persona: ${(r.saltoFuori*100).toFixed(0)}% dei momenti con una giuntura oltre il limite, ${(r.saltoGravi*100).toFixed(0)}% oltre di più di 20 gradi (al massimo ${r.saltoPeggio.toFixed(0)})`);
  // Ale, 27/12, sul lancio: «Queste gambe incrociate hanno poco senso»
  assert.ok(r.saltoIncrocio<.02,`nel salto le gambe non si incrociano: ${(r.saltoIncrocio*100).toFixed(0)}% dei momenti con una gamba oltre l'altra di più di 5 cm`);
  // v2.58: da 0,2 a 0,4 come per il resto del duello: di salti in una partita ce n'è uno (mezzo secondo). In otto partite 0 · 2 · 5 · 8 · 9 · 14 · 20 · 37%
  assert.ok(r.saltoDentro<.4,`nel salto i due corpi non si compenetrano: ${(r.saltoDentro*100).toFixed(0)}% dei momenti oltre 3 cm`);
  assert.ok(r.sopra>.3,`nel cambio di lato gira al largo, il bacino non passa sopra il centroboa: ${r.sopra.toFixed(2)} m`);
  // v2.65: da 0,8 a 0,6 (il busto da 37 a 53 gradi dal pelo dell'acqua): la posizione di base è riletta dal video, busto a circa 45 gradi con la testa fuori. Prima, a pancia sotto, 0,9
  assert.ok(r.disteso>.6&&r.testaVicina>.1,`il marcatore è disteso, testa verso il centroboa e gambe lontane: ${r.disteso.toFixed(2)}, ${r.testaVicina.toFixed(2)} m`);
  assert.ok(r.mira50<15&&r.mira90<60,`il braccio alto punta la palla: ${r.mira50.toFixed(0)} gradi di solito, ${r.mira90.toFixed(0)} nei casi peggiori`);
  assert.ok(r.palmo50>.75&&r.su10>.12,`palmo verso la palla e mano fuori dall'acqua: ${r.palmo50.toFixed(2)}, ${r.su10.toFixed(2)} m`);
  assert.ok(r.dentro<.4,`i corpi quasi non si compenetrano: ${(r.dentro*100).toFixed(0)}% dei momenti oltre 3 cm (prima 81%)`);
  assert.ok(r.schiena95<55,`le braccia non vanno dietro la schiena: ${r.schiena95.toFixed(0)} gradi`);
  assert.ok(r.collo95<85&&r.ginocchio<125,`collo e ginocchia naturali: ${r.collo95.toFixed(0)} e ${r.ginocchio.toFixed(0)} gradi`);
  assert.ok(r.scambi>.5,`le gambe del centroboa si danno il cambio: ${r.scambi.toFixed(2)} volte al secondo`);
  assert.ok(r.alto<-.08,`i piedi restano sott'acqua: ${r.alto.toFixed(2)} m`);
  assert.ok(r.mani99<13&&r.piedi99<12,`niente scatti: mani ${r.mani99.toFixed(1)}, piedi ${r.piedi99.toFixed(1)} m/s`);
  assert.deepEqual(errori,[]);
}finally{ await browser.close();await server.close(); }
