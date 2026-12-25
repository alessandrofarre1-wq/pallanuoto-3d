// Pose controllate del rig originale: attraversamento del lato palla, cambio del
// difensore più vicino e fischio. Non sono partite simulate né prove del viso.
// --root=checkout --diagnosi per il prima; --confronta=json verifica J/ballW invariati.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3);
const root=path.resolve(arg('root')||'.');
const cacheDir=fs.mkdtempSync(path.join(tmpdir(),'pallanuoto-protezione-'));
const server=await createServer({root,configLoader:'runner',cacheDir,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:844,height:390}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};});
 await page.goto(server.resolvedUrls.local[0]);
 await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:60000,polling:100});
 if(arg('foto'))await page.evaluate(()=>{window.__fotoV096=true;});
 const result=await page.evaluate(async()=>{
  const H=window.__pallanuoto,{updateRig}=await import('/src/grafica/pose.js'),{render}=await import('/src/grafica/render.js');
  const scenes=[],foto=[];
  let scene=0;
  // v1.90: come nel video gira il corpo intero, non solo il petto: la rotazione del busto si misura nel sistema del giocatore. Il limite di
  // 3,1 rad/s è quello della v1.88 misurata nello stesso modo (3,05); prima si misurava rispetto all’osso sotto (2,2)
  const nelGiocatore=(o,g)=>{const q=g.getWorldQuaternion(o.quaternion.clone()).invert();return q.multiply(o.getWorldQuaternion(o.quaternion.clone()));};
  const qdist=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((v,x,i)=>v+x*b[i],0))));
  for(const fps of [30,60,120])for(const mano of ['D','S'])for(const dir of [1,-1])for(const tipo of ['passa-fianco','scambio-vicino','fischio']){
   const dt=1/fps,N=2*fps,time=100+scene++*10, t=H.teams[0],other=H.teams[1],p=t.players[4],d=other.players[4],d2=other.players[5];
   H.replay.interrompiReplay();Object.assign(H.game,{state:'play',time,period:1,possTeam:t,possT:time,penalty:null,autoplay:false,clock:180,shot:28});
   H.fight.active=false;t.dir=dir;other.dir=-dir;
   for(const q of H.allPlayers)Object.assign(q,{x:-9*dir,z:8,fx:q.team.dir,fz:0,vx:0,vz:0,act:null,charging:false,oriz:0,orizPrec:0,phase:0,contactT:0,cut:null,excluded:false,uscendo:false,giuntiVista:null,bracciaVista:null,spina:null,J:null,palmi:null,mano:q===p?mano:q.mano,pesca:null});
   Object.assign(p,{x:5*dir,z:0,fx:dir,fz:0});H.regole.giveBall(p);H.__setCtrl(p);
   const hand=mano==='D'?1:-1;
   const place=i=>{
    if(tipo==='fischio'){d.x=p.x+dir*1.35;d.z=dir*.25*hand;d2.z=8;}
    else if(tipo==='passa-fianco'){
     const a=Math.PI/2*hand+(i/N-.5)*.45;
     d.x=p.x+dir*1.25*Math.cos(a);d.z=dir*1.25*Math.sin(a);d2.z=8;
    }else{
     const x=(i/N-.5)*.3;
     d.x=p.x+dir*.1;d.z=dir*(1.35+x);
     d2.x=p.x+dir*.1;d2.z=-dir*(1.35-x);
    }
   };
   const sample=()=>{p.mesh.g.updateWorldMatrix(true,true);const C=p.mesh.corpo,O=C.ossa,s=mano==='D'?'D':'S';return {spalle:[O.bracD.quaternion.toArray(),O.bracS.quaternion.toArray()],torace:nelGiocatore(C.schiena.at(-1),p.mesh.g).toArray(),ball:p.ballVistaW?.slice(),mano:O['mano'+s].getWorldPosition(p.mesh.g.position.clone()).toArray(),shoulders:[p.giuntiVista.sR.slice(),p.giuntiVista.sL.slice()],fisica:{J:structuredClone(p.J),ballW:p.ballW?.slice()}};};
   place(0);for(let n=0;n<fps*1.5;n++){H.game.time+=dt;updateRig(p,dt,H.game.time);}
   const iniziale=sample();
   let last=iniziale,maxTorace=0,maxSpalle=0,maxPalla=0,maxJ=0,frameMax=0;
   const frames=[];
   for(let i=0;i<=N;i++){
    place(i);
    H.game.state=tipo==='fischio'&&i>=fps&&i<fps*1.5?'stop':'play';
    if(H.game.state==='play')H.game.time+=dt;
    const renderTime=time+1.5+(i+1)*dt;
    updateRig(p,dt,renderTime);const s=sample();
    const tors=qdist(s.torace,last.torace);if(tors>maxTorace){maxTorace=tors;frameMax=i;}
    for(let j=0;j<2;j++){maxSpalle=Math.max(maxSpalle,qdist(s.spalle[j],last.spalle[j]));maxJ=Math.max(maxJ,Math.hypot(...s.shoulders[j].map((x,k)=>x-last.shoulders[j][k])));}
    if(s.ball&&last.ball)maxPalla=Math.max(maxPalla,Math.hypot(...s.ball.map((x,k)=>x-last.ball[k])));
    frames.push({i,torace:s.torace,ball:s.ball,shoulders:s.shoulders,fisica:s.fisica});last=s;
    if(fps===60&&mano==='D'&&dir===1&&tipo==='passa-fianco'&&[59,60,66,90].includes(i)&&window.__fotoV096){
     for(const q of H.allPlayers)q.mesh.g.visible=[p,d].includes(q);
     H.vista={pos:[p.x+2.5,1.4,3.7],look:[p.x,.25,p.z],fov:40};
     render(0,renderTime*1000);foto.push({i,png:H.renderer.domElement.toDataURL('image/png')});
    }
   }
   // Il corpo deve anche finire il movimento, non soltanto muoversi piano.
   // Si ferma il difensore e si confronta la posa assestata con quella iniziale.
   for(let i=0;i<fps*1.5;i++){H.game.time+=dt;updateRig(p,dt,time+1.5+(N+2+i)*dt);}
   const ferma=sample(),escursione=qdist(iniziale.torace,ferma.torace);
   scenes.push({fps,mano,dir,tipo,maxTorace,maxSpalle,maxPalla,maxJ,frameMax,frames,
     toraceAssestato:ferma.torace,escursione});
  }
  return {scenes,foto};
 });
 for(const s of result.scenes){
  s.fisicaSHA256=createHash('sha256').update(JSON.stringify(s.frames.map(f=>f.fisica))).digest('hex');
  s.frames=s.frames.filter(f=>[0,s.fps-1,s.fps,s.fps+6,s.fps*1.5,s.fps*2].includes(f.i)).map(({fisica,...f})=>f);
  s.ok=s.maxTorace*s.fps<3.1&&s.maxSpalle*s.fps<12&&s.maxPalla*s.fps<3.5&&s.maxJ*s.fps<2&&(s.tipo==='fischio'?s.escursione<.1:      // il busto accompagna le gambe di circa 5 gradi, come nel video
    s.escursione>.1);
 }
 result.errori=errors;
 result.foto=result.foto.map(f=>{
  const file=`protezione-${f.i}.png`;
  fs.mkdirSync(arg('foto'),{recursive:true});fs.writeFileSync(path.join(arg('foto'),file),Buffer.from(f.png.split(',')[1],'base64'));
  return {frame:f.i,file};
 });
 if(arg('confronta')){
  const prima=JSON.parse(fs.readFileSync(arg('confronta'),'utf8'));
  result.fisicaInvariata=result.scenes.every((s,i)=>s.fisicaSHA256===prima.scenes[i].fisicaSHA256);
  const angolo=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((v,x,i)=>v+x*b[i],0))));
  result.maxErrorePosaAssestata=Math.max(...result.scenes.map((s,i)=>angolo(s.toraceAssestato,prima.scenes[i].toraceAssestato)));
  assert.ok(result.maxErrorePosaAssestata<.02,'La posa finale deve conservare la protezione originale');
  assert.ok(result.fisicaInvariata,'Giunture fisiche e ballW devono coincidere col prima, frame per frame');
 }
 if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({scene:result.scenes.length,conformi:result.scenes.filter(s=>s.ok).length,
  maxToraceRadS:Math.max(...result.scenes.map(s=>s.maxTorace*s.fps)),
  maxBraccioRadS:Math.max(...result.scenes.map(s=>s.maxSpalle*s.fps)),
  maxPallaMetriS:Math.max(...result.scenes.map(s=>s.maxPalla*s.fps)),
  fisicaInvariata:result.fisicaInvariata,errori:errors}));
 if(!process.argv.includes('--diagnosi')){assert.equal(errors.length,0);assert.ok(result.scenes.every(s=>s.ok),'Nessuno scatto di busto, braccia o palla in protezione');}
}finally{await browser.close();await server.close();fs.rmSync(cacheDir,{recursive:true,force:true});}
