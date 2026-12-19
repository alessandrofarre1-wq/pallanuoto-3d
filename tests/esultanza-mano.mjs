// Regressione della mano rovesciata segnalata da Ale nel primo piano del gol (v0.74: il palmo dell'esultanza calcolata era quasi
// parallelo all'avambraccio alzato).
// Dalla v1.04 il marcatore con il corpo vero esulta con le sette esultanze registrate del pacchetto v12 (esultanza-registrata.js):
// Per sei clip v12 la mano segue la sorgente. Lo schiaffo v1.36 si misura sul contatto palmare con la superficie. Per ogni esultanza, destro e mancino (allo specchio), nei due
// sensi del campo, il palmo (dalle nocche di indice e mignolo e dal dito medio) e la piega del polso del gioco si confrontano, nel
// sistema del busto, con le stesse misure prese sulla clip originale del pacchetto
// (dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb) nello stesso istante della clip: palmo entro 4°,
// polso entro 2°. Il «braccio alzato» (la clip più vicina alla posa calcolata di prima) tiene la mano alzata sopra la testa e il
// polso allineato all'avambraccio (sotto i 15°), come chiedeva la prova della v0.74; il suo palmo guarda dove lo mette la clip
// (in avanti e un po' verso l'interno), non più per forza dritto in avanti come la posa calcolata (prima > 0,8).
// Uso: node tests/esultanza-mano.mjs [--prima=<rev>] [--foto=cartella] [--salva=f.json]
//   --prima: misura soltanto, con src/grafica/pose.js della revisione data; --foto: tre viste della mano alzata del «braccio alzato».
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3);
const before=arg('prima'),old=before?execFileSync('git',['show',before+':src/grafica/pose.js'],{cwd:root,encoding:'utf8'}):null;
// three e il caricatore dei GLB anche per la pagina della prova, con la stessa copia di three del gioco
const sorgente={name:'sorgente-esultanze',resolveId:id=>id==='/@sorgente-esultanze'?id:null,
  load:id=>id==='/@sorgente-esultanze'?"export * as THREE from 'three';export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';":null};
const plugins=[sorgente,...(before?[{name:'prima-mano',enforce:'pre',load:id=>id===path.join(root,'src/grafica/pose.js')?old:null}]:[])];
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins});
await server.listen();let browser;
const TOLLERANZA={palmo:4,polso:2},ALZATA={polso:15};
try{
 browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{let n=74;window.__rnd=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return(n+.5)/4294967296;};window.requestAnimationFrame=()=>1;});
 await page.goto(server.resolvedUrls.local[0]);
 await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
 const result=await page.evaluate(async foto=>{
  const [S,P,W,E,{THREE,GLTFLoader}]=await Promise.all([import('/src/stato.js'),import('/src/grafica/pose.js'),import('/src/grafica/scena.js'),import('/src/grafica/esultanza-registrata.js'),import('/@sorgente-esultanze')]);
  const real=W.renderer.render.bind(W.renderer);W.renderer.render=()=>{};const records=[],images=[],impatti=[];
  const gltf=await new GLTFLoader().loadAsync('/dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb');
  const src=gltf.scene,mixer=new THREE.AnimationMixer(src),V=()=>new THREE.Vector3();
  // stesse misure sui due scheletri: sistema del busto (linea delle spalle, bacino-collo), normale del palmo dalle nocche
  // (verso il palmo per le due mani), piega del polso tra avambraccio e dito medio
  const misura=(get,lato)=>{
   const pos=k=>get(k).getWorldPosition(V());
   const sR=pos('sR'),sL=pos('sL'),R=sR.clone().sub(sL).normalize(),Uv=pos('collo').sub(pos('bacino'));
   const U=Uv.addScaledVector(R,-Uv.dot(R)).normalize(),F=V().crossVectors(R,U);
   const h=pos('mano'+lato),av=pos('avam'+lato),i1=pos('indice'+lato),p1=pos('mignolo'+lato),m1=pos('medio'+lato);
   const palmo=V().crossVectors(i1.clone().sub(p1),m1.clone().sub(h)).normalize().multiplyScalar(lato==='r'?1:-1);
   const asse=m1.clone().sub(h).normalize(),braccio=h.clone().sub(av).normalize();
   return {palmo:[palmo.dot(R),palmo.dot(U),palmo.dot(F)],palmoY:palmo.y,polso:Math.acos(Math.max(-1,Math.min(1,asse.dot(braccio))))*180/Math.PI};
  };
  const nomi={sR:['rightArm','upperarm_r'],sL:['leftArm','upperarm_l'],collo:['neck','neck_01'],bacino:['hips','pelvis'],
   manor:['rightHand','hand_r'],manol:['leftHand','hand_l'],avamr:['rightForeArm','lowerarm_r'],avaml:['leftForeArm','lowerarm_l'],
   indicer:['rightHandIndex1','rightHandIndex1'],indicel:['leftHandIndex1','leftHandIndex1'],mignolor:['rightHandPinky1','rightHandPinky1'],
   mignolol:['leftHandPinky1','leftHandPinky1'],medior:['rightHandMiddle1','rightHandMiddle1'],mediol:['leftHandMiddle1','leftHandMiddle1']};
  const osso=(radice,k,i)=>{const o=radice.getObjectByName(nomi[k][i]);if(!o)throw new Error('osso mancante '+nomi[k][i]);return o;};
  const angolo=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))*180/Math.PI;
  const Vector3=W.camera.position.constructor,Quaternion=W.camera.quaternion.constructor;
  const esultanze=gltf.animations.filter(a=>a.name.startsWith('celebrate'));
  for(const [indice,clip] of esultanze.entries()){
   const nome=clip.name;
   mixer.stopAllAction();mixer.clipAction(clip).reset().play();
   for(const mano of ['D','S'])for(const dir of [1,-1]){
    window.__esultanza=nome;S.teams[0].dir=dir;const p=S.teams[0].players[4];
    for(const q of S.allPlayers)q.mesh.g.visible=false;
    Object.assign(p,{x:0,z:0,fx:dir,fz:0,vx:0,vz:0,act:null,charging:false,excluded:false,oriz:0,phase:0,J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,mano});p.mesh.g.visible=true;
    Object.assign(S.game,{state:'stop',time:100,timer:2.6,penalty:null});
    Object.assign(S.ball,{holder:null,state:'flight',inRete:true,shooter:p,tiroReplay:{uid:p.uid,numero:p.num}});
    const C=p.mesh.corpo,es=C.esultanzaRegistrata,v=new Vector3(),q=new Quaternion(),w=new Vector3();
    if(es)Object.assign(es,{attivo:false,clip:-1,gol:null,peso:0,daPeso:0,eta:0});     // un gol nuovo per ogni caso
    const toccato=new Set();
    const alzata=mano==='S'?'S':'D',lati=mano==='S'?{r:'l',l:'r'}:{r:'r',l:'l'};       // mancino: la clip allo specchio
    // 2,4 s dal gol, la durata del primo piano dal vivo
    for(let f=0;f<144;f++){
     S.game.time+=1/60;S.game.timer-=1/60;P.updateRig(p,1/60,S.game.time);
     const te=2.6-S.game.timer,t=te-E.ESULTANZA_REGISTRATA.ritardo;
     // si confronta la clip piena: dopo l'ingresso e fuori dal raccordo del «braccio alzato» che ricomincia
     if(!(es?.peso>=0.999)||t>clip.duration-E.ESULTANZA_REGISTRATA.giro)continue;
     p.mesh.g.updateWorldMatrix(true,true);mixer.setTime(t);src.updateMatrixWorld(true);
     const r={indice,nome,mano,dir,t:+te.toFixed(3),palmo:0,polso:0};
     for(const lato of ['r','l']){
      const g=misura(k=>osso(C.radice,k,1),lato),c=misura(k=>osso(src,k,0),lati[lato]);
      if(nome==='celebrate_water_slap'){
       const impatto=es.colpiAcqua?.[lato==='r'?0:1];
       if(impatto&&!toccato.has(lato)){
        toccato.add(lato);impatti.push({mano,dir,lato,tempo:impatto.tempo,velocita:impatto.velocita,quota:impatto.y,palmoY:g.palmoY,polso:g.polso});
       }
      }else{
       if(mano==='S')c.palmo[0]*=-1;
       r.palmo=Math.max(r.palmo,angolo(g.palmo,c.palmo));r.polso=Math.max(r.polso,Math.abs(g.polso-c.polso));
      }
     }
     if(indice===0){
      // la mano alzata del «braccio alzato»: polso, altezza e direzione del palmo come li misurava la prova della v0.74
      const L=alzata,b=L==='D'?1:'-1',mn='mano'+L,av='avam'+L;
      const palm=C.normaliPrese[L].clone().applyQuaternion(C.prese[L].getWorldQuaternion(q));
      const finger=C.bracci[b].mano.a.clone().applyQuaternion(C.ossa[mn].getWorldQuaternion(q));
      const forearm=C.ossa[mn].getWorldPosition(v).sub(C.ossa[av].getWorldPosition(w)).normalize();
      Object.assign(r,{palmFront:palm.dot(new Vector3(dir,0,0)),wristBend:Math.acos(Math.max(-1,Math.min(1,finger.dot(forearm))))*180/Math.PI,
       handY:C.ossa[mn].getWorldPosition(v).y,headY:C.ossa.testa.getWorldPosition(w).y});
     }
     records.push(r);
    }
    if(foto&&indice===0&&mano==='D'&&dir===1){
     W.ball3d.visible=false;W.freccia.visible=W.ring.visible=W.passMark.visible=false;
     for(const [name,pos]of [['fronte',[3.1,.9,.05]],['lato',[.1,.9,3.1]],['trequarti',[2.4,.9,1.8]]]){
      W.camera.position.set(...pos);W.camera.lookAt(0,.3,0);W.camera.fov=36;W.camera.updateProjectionMatrix();real(W.scene,W.camera);
      images.push({name,png:W.renderer.domElement.toDataURL('image/png')});
     }
    }
   }
  }
  window.__esultanza=null;
  return {records,images,impatti,esultanze:esultanze.map(a=>a.name)};
 },!!arg('foto'));
 assert.deepEqual(errors,[]);
 const R=result.records,max=(lista,k)=>Math.max(...lista.map(r=>r[k])),alzata=R.filter(r=>r.indice===0);
 const casi=new Set(R.map(r=>r.indice+r.mano+r.dir));
 const sintesi={campioni:R.length,casi:casi.size,palmoMaxGradi:+max(R,'palmo').toFixed(2),polsoMaxGradi:+max(R,'polso').toFixed(2),
  alzata:{campioni:alzata.length,polsoMax:+max(alzata,'wristBend').toFixed(2),palmoAvantiMin:+Math.min(...alzata.map(r=>r.palmFront)).toFixed(3)}};
 if(!before){
  assert.equal(result.esultanze.length,7,'i sette gesti originali da confrontare con il GLB di Ale');
  assert.equal(casi.size,result.esultanze.length*4,'tutte le esultanze, destro e mancino, nei due sensi del campo');
  for(const k of casi)assert.ok(R.filter(r=>r.indice+r.mano+r.dir===k).length>=50,'clip piena per almeno 50 fotogrammi: '+k);
  const registrate=R.filter(r=>r.nome!=='celebrate_water_slap');
  for(const r of registrate){
   assert.ok(r.palmo<=TOLLERANZA.palmo,`palmo come nella clip del pacchetto, non rovesciato: ${r.nome} ${r.mano} dir${r.dir} ${r.t} s, ${r.palmo.toFixed(2)}°`);
   assert.ok(r.polso<=TOLLERANZA.polso,`polso come nella clip del pacchetto: ${r.nome} ${r.mano} dir${r.dir} ${r.t} s, ${r.polso.toFixed(2)}°`);
  }
  // La regia mantiene il nome v12, ma il nuovo schiaffo ha una traiettoria sua.
  // Al posto dell'identità col GLB confrontiamo il palmo con l'acqua vera.
  for(const mano of ['D','S'])for(const dir of [1,-1]){
   const colpi=result.impatti.filter(x=>x.mano===mano&&x.dir===dir);
   assert.deepEqual(colpi.map(x=>x.lato),mano==='D'?['r','l']:['l','r'],'due colpi alternati a partire dalla mano dominante');
   const distacco=colpi[1].tempo-colpi[0].tempo;
   assert.ok(distacco>.30&&distacco<.58,'secondo contatto successivo al primo');
   for(const c of colpi){
    assert.ok(c.palmoY<-.88&&c.polso<36,'al contatto il palmo guarda il fondo e il polso prosegue l’avambraccio: '+JSON.stringify(c));
    assert.ok(Math.abs(c.quota)<=.0151&&c.velocita>1,'impatto autentico sul pelo dell’acqua: '+JSON.stringify(c));
   }
  }
  assert.ok(sintesi.alzata.polsoMax<ALZATA.polso,'polso allineato all’avambraccio nella mano alzata: '+sintesi.alzata.polsoMax);
  assert.ok(alzata.every(r=>r.handY>r.headY),'mano realmente alzata nell’esultanza');
 }
 if(arg('foto')){fs.mkdirSync(arg('foto'),{recursive:true});for(const im of result.images)fs.writeFileSync(path.join(arg('foto'),im.name+'.png'),Buffer.from(im.png.split(',')[1],'base64'));}
 const report={before:before||null,...sintesi,records:R};
 if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({before:report.before,...sintesi}));
 console.log(before?'MISURA baseline mano esultanza':'PASS mano esultanza: palmo e polso fedeli alle sei clip originali, battute alternate con palmo piatto sul pelo dell’acqua, destro e mancino, entrambi i sensi del campo; mano alzata con il polso allineato');
}finally{await browser?.close();await server.close();}
