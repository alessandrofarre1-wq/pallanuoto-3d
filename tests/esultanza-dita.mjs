// Dita delle esultanze (v1.06). Ale: «le mani nelle esultanze sono flosce oppure hanno delle posizioni innaturali».
// Le clip del pacchetto v12 hanno due soli stati delle dita (tese a ventaglio come nella posa di riposo, oppure un pugno con il
// pollice dritto lungo il polso) e la mano che non fa il gesto resta a ventaglio; esultanza-registrata.js (MANI_ESULTANZA) dà
// forme naturali con i tempi della clip. Per ognuna delle sette esultanze, destro e mancino, nei due sensi del campo, per 3,6 s dal
// gol (il primo piano e il primo giro di ogni clip, con il raccordo quando ricomincia), fotogramma per fotogramma a 60 Hz:
// - quando la mano della clip è chiusa: pugno vero (medio, anulare, mignolo e indice piegati) con il pollice chiuso davanti alle
//   dita, dentro la larghezza della mano, non dritto lungo il polso;
// - quando la clip indica (indice aperto, le altre chiuse): indice dritto, le altre a pugno;
// - quando la mano è aperta: rilassata (piegata poco, dita non a ventaglio), piatta nello schiaffo all'acqua;
// - la mano sinistra fa il pugno nel «doppio pugno» e indica nel Bolt (nella clip resta a ventaglio);
// - nessuna nocca piegata all'indietro, nessuno scatto tra due fotogrammi;
// - il mancino fa le stesse forme allo specchio (sua mano sinistra = mano destra del destro).
// Uso: node tests/esultanza-dita.mjs [--prima=<rev>] [--salva=f.json]
//   --prima: misura soltanto, con src/grafica/esultanza-registrata.js della revisione data (le dita della clip)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3);
const before=arg('prima'),modulo=path.join(root,'src/grafica/esultanza-registrata.js');
const old=before?execFileSync('git',['show',before+':src/grafica/esultanza-registrata.js'],{cwd:root,encoding:'utf8'}):null;
const sorgente={name:'sorgente-esultanze',resolveId:id=>id==='/@sorgente-esultanze'?id:null,
  load:id=>id==='/@sorgente-esultanze'?"export * as THREE from 'three';export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';":null};
const plugins=[sorgente,...(before?[{name:'prima-dita',enforce:'pre',load:id=>id===modulo?old:null}]:[])];
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins});
await server.listen();let browser;
// soglie in gradi (somma delle pieghe delle tre nocche di un dito, verso il palmo) e in lunghezze della mano (dal polso alla nocca
// del medio); stato della clip: chiusura della seconda nocca, chiusa sopra 0,9, aperta sotto 0,1 (in mezzo il passaggio)
const SOGLIE={pugno:200,indiceDritto:20,rilassataMax:110,palaMax:20,indietro:-3,ventaglio:20,scatto:35,specchio:0.5,
  pollice:{davanti:0.15,dentro:0.1,avanti:0.5}};
const SEGUE_DESTRA=['celebrate_double_fist_pump','celebrate_bolt_to_di_world'];
try{
 browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{let n=74;window.__rnd=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return(n+.5)/4294967296;};window.requestAnimationFrame=()=>1;});
 await page.goto(server.resolvedUrls.local[0]);
 await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
 const result=await page.evaluate(async()=>{
  const [S,P,W,E,{THREE,GLTFLoader}]=await Promise.all([import('/src/stato.js'),import('/src/grafica/pose.js'),import('/src/grafica/scena.js'),import('/src/grafica/esultanza-registrata.js'),import('/@sorgente-esultanze')]);
  W.renderer.render=()=>{};
  const gltf=await new GLTFLoader().loadAsync('/dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb');
  const src=gltf.scene,mixer=new THREE.AnimationMixer(src),V=()=>new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),q=new THREE.Quaternion();
  const DITA=['Thumb','Index','Middle','Ring','Pinky'],gradi=r=>r*180/Math.PI;
  const ossoDi=(radice,nome)=>{const o=radice.getObjectByName(nome);if(!o)throw new Error('osso mancante '+nome);return o;};
  const pos=o=>o.getWorldPosition(V()),asse=o=>Y.clone().applyQuaternion(o.getWorldQuaternion(q)).normalize();
  // mano del gioco nel suo sistema: verso le nocche (A), verso il palmo (Pm), verso il pollice (L), uguale per le due mani allo
  // specchio. Per ogni osso delle dita la direzione in questo sistema; per indice, medio, anulare e mignolo la piega di ogni nocca
  // nel piano delle dita (A, Pm: positiva verso il palmo, misurata attorno a L, senza il punto morto di un dito che punta il
  // palmo); il ventaglio tra indice e mignolo nel piano del palmo; i punti del pollice e delle nocche in lunghezze della mano
  const misura=(radice,lato)=>{
   const pre=lato==='D'?'rightHand':'leftHand',h=pos(ossoDi(radice,lato==='D'?'hand_r':'hand_l')),p1=n=>pos(ossoDi(radice,pre+n+'1'));
   const A=p1('Middle').sub(h),lung=A.length();A.normalize();
   const Pm=V().crossVectors(p1('Index').sub(p1('Pinky')),A).multiplyScalar(lato==='D'?1:-1);Pm.addScaledVector(A,-Pm.dot(A)).normalize();
   const L=V().crossVectors(A,Pm).multiplyScalar(lato==='D'?1:-1);
   const loc=v=>[v.dot(A),v.dot(Pm),v.dot(L)],theta=v=>Math.atan2(v.dot(Pm),v.dot(A));
   const piega={},dirs={};
   for(const d of DITA){
    const ossa=[1,2,3].map(k=>asse(ossoDi(radice,pre+d+k)));
    dirs[d]=ossa.map(v=>loc(v).map(x=>+x.toFixed(5)));
    if(d==='Thumb')continue;
    const catena=[p1(d).sub(h).normalize(),...ossa];
    piega[d]=[0,1,2].map(k=>{let x=gradi(theta(catena[k+1])-theta(catena[k]));while(x>180)x-=360;while(x<=-180)x+=360;return +x.toFixed(3);});
   }
   const sulPalmo=v=>{const w=[v[0],v[2]],n=Math.hypot(...w);return [w[0]/n,w[1]/n];},a=sulPalmo(dirs.Index[0]),b=sulPalmo(dirs.Pinky[0]);
   const ventaglio=gradi(Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]))));
   const punto=o=>loc(pos(o).sub(h)).map(x=>+(x/lung).toFixed(4));
   return {piega,dirs,ventaglio,pollice:punto(ossoDi(radice,pre+'Thumb3')),indice:punto(ossoDi(radice,pre+'Index1'))};
  };
  // stato della mano nella clip originale del pacchetto: chiusura della seconda nocca (0 aperta, 1 pugno), dita e indice
  const chiusura=(lato)=>{
   const pre=lato==='D'?'rightHand':'leftHand',k=n=>{
    const a=ossoDi(src,pre+n+'1').getWorldQuaternion(new THREE.Quaternion()),b=ossoDi(src,pre+n+'2').getWorldQuaternion(new THREE.Quaternion());
    return Math.max(0,Math.min(1,(gradi(2*Math.acos(Math.min(1,Math.abs(a.dot(b)))))-14)/86));
   };
   return {altre:(k('Middle')+k('Ring')+k('Pinky'))/3,indice:k('Index')};
  };
  const records=[];
  const esultanze=gltf.animations.filter(a=>a.name.startsWith('celebrate'));
  for(const [indice,clip] of esultanze.entries()){
   const nome=clip.name;
   mixer.stopAllAction();mixer.clipAction(clip).reset().play();
   for(const mano of ['D','S'])for(const dir of [1,-1]){
    window.__esultanza=nome;S.teams[0].dir=dir;const p=S.teams[0].players[4];
    for(const x of S.allPlayers)x.mesh.g.visible=false;
    Object.assign(p,{x:0,z:0,fx:dir,fz:0,vx:0,vz:0,act:null,charging:false,excluded:false,oriz:0,phase:0,J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,mano});p.mesh.g.visible=true;
    Object.assign(S.game,{state:'stop',time:100,timer:2.6,penalty:null});
    Object.assign(S.ball,{holder:null,state:'flight',inRete:true,shooter:p,tiroReplay:{uid:p.uid,numero:p.num}});
    const C=p.mesh.corpo,es=C.esultanzaRegistrata;
    if(es)Object.assign(es,{attivo:false,clip:-1,gol:null,peso:0,daPeso:0,eta:0});
    for(let f=0;f<216;f++){
     S.game.time+=1/60;S.game.timer-=1/60;P.updateRig(p,1/60,S.game.time);
     const te=2.6-S.game.timer,t=te-E.ESULTANZA_REGISTRATA.ritardo;
     p.mesh.g.updateWorldMatrix(true,true);
     // tempo nella clip come nel gioco: dopo la fine ricomincia (raccordo di «giro» secondi)
     const Pd=clip.duration-E.ESULTANZA_REGISTRATA.giro;
     // stato della clip stabile per ±0,15 s (le dita estratte per il gioco sono ammorbidite su 5 fotogrammi): chiusura minima e
     // massima nei tre istanti
     const stato={D:{min:{altre:1,indice:1},max:{altre:0,indice:0}},S:{min:{altre:1,indice:1},max:{altre:0,indice:0}}};
     for(const dt of [-0.15,0,0.15]){
      const tt=Math.max(0,t+dt),uu=tt-Math.floor(tt/Pd)*Pd;
      mixer.setTime(Math.min(uu,clip.duration-1e-3));src.updateMatrixWorld(true);
      for(const lato of ['D','S']){const c=chiusura(lato);for(const k of ['altre','indice']){stato[lato].min[k]=Math.min(stato[lato].min[k],c[k]);stato[lato].max[k]=Math.max(stato[lato].max[k],c[k]);}}
     }
     records.push({indice,nome,mano,dir,f,te:+te.toFixed(3),peso:+(es?.peso??0).toFixed(4),
      clip:stato,gioco:{D:misura(C.radice,'D'),S:misura(C.radice,'S')}});
    }
   }
  }
  window.__esultanza=null;
  return {records,esultanze:esultanze.map(a=>a.name)};
 });
 assert.deepEqual(errors,[]);
 const R=result.records,somma=a=>a[0]+a[1]+a[2],aspettative=[],problemi=[];
 const angolo=(a,b)=>Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/Math.hypot(...a)/Math.hypot(...b))))*180/Math.PI;
 // stato atteso di una mano del gioco: quella della clip dalla stessa parte (mancino: la parte opposta, allo specchio); la sinistra
 // del destro (la destra del mancino) segue la mano del gesto nel doppio pugno e nel Bolt
 const atteso=(r,lato)=>{
  // La nuova battuta in acqua tiene entrambe le mani aperte a pala per il colpo e l'appoggio.
  if(r.nome==='celebrate_water_slap')return 'pala';
  const gesto=r.mano==='S'?'S':'D',clipLato=lato===gesto?'D':'S';
  const c=clipLato==='S'&&SEGUE_DESTRA.includes(r.nome)?r.clip.D:r.clip[clipLato];
  if(c.min.altre>=0.9)return c.min.indice>=0.9?'pugno':c.max.indice<=0.1?'indica':null;
  return c.max.altre<=0.1&&c.max.indice<=0.1?'aperta':null;
 };
 const conta={pugno:0,indica:0,aperta:0,pala:0},peggio={pugno:1e9,indiceDritto:0,rilassata:0,pala:0,indietro:0,ventaglio:0,scatto:0,specchio:0,
  polliceDavanti:1e9,polliceFuori:-1e9,polliceAvanti:1e9};
 const prec=new Map(),dove={},medie={};
 for(const r of R){
  const piena=r.peso>=0.999;
  for(const lato of ['D','S']){
   const g=r.gioco[lato],stato=piena?atteso(r,lato):null,id=r.indice+r.mano+r.dir+lato;
   // nocche mai piegate all'indietro (indice, medio, anulare, mignolo)
   for(const d of Object.keys(g.piega))for(const a of g.piega[d])peggio.indietro=Math.min(peggio.indietro,a);
   // scatti: nessun osso delle dita, pollice compreso, gira più di SOGLIE.scatto gradi in un fotogramma (60 Hz) rispetto alla mano
   const p=prec.get(id);
   if(p&&r.f===p.f+1)for(const d of Object.keys(g.dirs))for(let k=0;k<3;k++){
    const s=angolo(g.dirs[d][k],p.g.dirs[d][k]);
    if(s>peggio.scatto){peggio.scatto=s;dove.scatto=`${r.nome} ${r.mano} dir${r.dir} ${lato} ${d}${k+1} ${r.te} s peso ${r.peso}`;}
    if(s>SOGLIE.scatto)problemi.push(`scatto ${s.toFixed(1)}° ${r.nome} ${r.mano} dir${r.dir} ${lato} ${d}${k+1} ${r.te} s`);
   }
   prec.set(id,{f:r.f,g});
   if(!stato)continue;
   conta[stato]++;
   // forma media di ogni stato: piega di ogni nocca per dito
   const m=medie[stato]||(medie[stato]={n:0});m.n++;
   for(const d of Object.keys(g.piega)){const v=m[d]||(m[d]=[0,0,0]);for(let k=0;k<3;k++)v[k]+=g.piega[d][k];}
   const pg=g.piega,altre=['Middle','Ring','Pinky'].map(d=>somma(pg[d]));
   if(stato==='pugno'||stato==='indica'){
    peggio.pugno=Math.min(peggio.pugno,...altre,...(stato==='pugno'?[somma(pg.Index)]:[]));
    // pollice chiuso: la sua seconda nocca davanti al palmo, dentro la larghezza della mano, non lungo il polso
    const [a,pm,l]=g.pollice;
    peggio.polliceDavanti=Math.min(peggio.polliceDavanti,pm);peggio.polliceFuori=Math.max(peggio.polliceFuori,l-g.indice[2]);
    peggio.polliceAvanti=Math.min(peggio.polliceAvanti,a);
    if(stato==='indica')peggio.indiceDritto=Math.max(peggio.indiceDritto,somma(pg.Index));
   }else{
    const tutte=['Index',...['Middle','Ring','Pinky']].map(d=>somma(pg[d]));
    const k=stato==='pala'?'pala':'rilassata',x=Math.max(...tutte);
    if(x>peggio[k]){peggio[k]=x;dove[k]=`${r.nome} ${r.mano} dir${r.dir} ${lato} ${r.te} s ${JSON.stringify(pg)} clip ${JSON.stringify(r.clip)}`;}
    peggio.ventaglio=Math.max(peggio.ventaglio,g.ventaglio);
   }
   aspettative.push({id,stato});
  }
 }
 // mancino allo specchio: la sua mano sinistra fa quello che fa la destra del destro (e viceversa), stesso senso del campo e istante
 const chiave=r=>r.indice+'|'+r.dir+'|'+r.f,destro=new Map(R.filter(r=>r.mano==='D').map(r=>[chiave(r),r]));
 for(const r of R.filter(x=>x.mano==='S')){
  const d=destro.get(chiave(r));if(!d||r.peso<0.999||d.peso<0.999)continue;
  for(const [mia,sua] of [['S','D'],['D','S']])for(const dito of Object.keys(r.gioco[mia].dirs))for(let k=0;k<3;k++){
   const x=angolo(r.gioco[mia].dirs[dito][k],d.gioco[sua].dirs[dito][k]);
   if(x>peggio.specchio){peggio.specchio=x;dove.specchio=`${r.nome} dir${r.dir} ${mia} ${dito}${k+1} ${r.te} s peso ${r.peso}`;}
  }
 }
 const fmt=x=>+x.toFixed(3);
 const forme=Object.fromEntries(Object.entries(medie).map(([k,m])=>[k,Object.fromEntries(Object.entries(m).filter(([d])=>d!=='n').map(([d,v])=>[d,v.map(x=>+(x/m.n).toFixed(1))]))]));
 const sintesi={campioni:R.length,stati:conta,pugnoMinGradi:fmt(peggio.pugno),indiceDrittoMaxGradi:fmt(peggio.indiceDritto),rilassataMaxGradi:fmt(peggio.rilassata),
  palaMaxGradi:fmt(peggio.pala),indietroMinGradi:fmt(peggio.indietro),ventaglioMaxGradi:fmt(peggio.ventaglio),scattoMaxGradi:fmt(peggio.scatto),specchioMaxGradi:fmt(peggio.specchio),
  pollice:{davantiMin:fmt(peggio.polliceDavanti),oltreIndiceMax:fmt(peggio.polliceFuori),avantiMin:fmt(peggio.polliceAvanti)},dove,forme};
 const report={before:before||null,...sintesi};
 if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify({...report,problemi:problemi.slice(0,50)},null,2)+'\n');
 console.log(JSON.stringify(report));
 if(!before){
  for(const k of Object.keys(conta))assert.ok(conta[k]>=200,`forma «${k}» misurata in almeno 200 fotogrammi: ${conta[k]}`);
  // il doppio pugno e il Bolt chiudono e fanno indicare anche la mano sinistra
  for(const [nome,stato] of [['celebrate_double_fist_pump','pugno'],['celebrate_bolt_to_di_world','indica']])for(const mano of ['D','S']){
   const lato=mano==='D'?'S':'D';
   assert.ok(aspettative.filter(a=>a.id.startsWith(result.esultanze.indexOf(nome)+mano)&&a.id.endsWith(lato)&&a.stato===stato).length>=100,`${nome}: anche l'altra mano (${lato}, ${mano==='D'?'destro':'mancino'}) fa «${stato}»`);
  }
  assert.deepEqual(problemi.slice(0,5),[],'nessuno scatto delle dita tra due fotogrammi');
  assert.ok(peggio.pugno>=SOGLIE.pugno,`pugno chiuso: ogni dito piegato almeno ${SOGLIE.pugno}°, ${sintesi.pugnoMinGradi}`);
  assert.ok(peggio.indiceDritto<=SOGLIE.indiceDritto,`indice dritto quando indica: ${sintesi.indiceDrittoMaxGradi}°`);
  assert.ok(peggio.rilassata<=SOGLIE.rilassataMax,`mano aperta rilassata, non un pugno: ${sintesi.rilassataMaxGradi}°`);
  assert.ok(peggio.pala<=SOGLIE.palaMax,`mano piatta nello schiaffo: ${sintesi.palaMaxGradi}°`);
  assert.ok(peggio.indietro>=SOGLIE.indietro,`nessuna nocca piegata all'indietro: ${sintesi.indietroMinGradi}°`);
  assert.ok(peggio.ventaglio<=SOGLIE.ventaglio,`mano aperta con le dita non a ventaglio (indice-mignolo): ${sintesi.ventaglioMaxGradi}°`);
  assert.ok(peggio.specchio<=SOGLIE.specchio,`mancino allo specchio del destro: ${sintesi.specchioMaxGradi}°`);
  assert.ok(peggio.polliceDavanti>=SOGLIE.pollice.davanti,`pollice chiuso davanti alle dita: ${sintesi.pollice.davantiMin}`);
  assert.ok(peggio.polliceFuori<=SOGLIE.pollice.dentro,`pollice chiuso dentro la larghezza della mano: ${sintesi.pollice.oltreIndiceMax}`);
  assert.ok(peggio.polliceAvanti>=SOGLIE.pollice.avanti,`pollice chiuso verso le nocche, non lungo il polso: ${sintesi.pollice.avantiMin}`);
 }
 console.log(before?'MISURA baseline dita esultanze':'PASS dita esultanze: pugni chiusi con il pollice davanti, indice dritto quando indica, mani aperte rilassate (piatte nello schiaffo), altra mano nel doppio pugno e nel Bolt, nessuna nocca all\'indietro o scatto, mancino allo specchio');
}finally{await browser?.close();await server.close();}
