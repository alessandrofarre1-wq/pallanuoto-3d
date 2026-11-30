// Fotogrammi del gioco e del fischio, con HUD touch e budget effettivo.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(arg('root')||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
const out=path.resolve(arg('foto')||'/tmp/pubblico-partita');fs.mkdirSync(out,{recursive:true});
const s=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await s.listen();
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const viewport={width:Number(arg('width')||844),height:Number(arg('height')||390)};
 const p=await browser.newPage({viewport,isMobile:true,hasTouch:true}),errori=[];
 p.on('pageerror',e=>errori.push(e.message));p.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
 await p.addInitScript(()=>{
  let seed=33;window.__rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  performance.now=()=>0;window.requestAnimationFrame=cb=>(window.__raf=cb,1);window.__frame=0;
  window.__step=n=>{const H=window.__pallanuoto,draw=H.renderer.render;H.renderer.render=()=>{};for(let i=0;i<n;i++){window.__frame++;window.__raf(window.__frame*1000/60);}H.renderer.render=draw;};
 });
 await p.goto(s.resolvedUrls.local[0]);await p.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:60000,polling:100});
 await p.evaluate(()=>{const H=window.__pallanuoto;H.scegliSquadre('ITA','USA');H.game.autoplay=true;for(const t of H.teams)t.human=false;document.getElementById('goBtn').click();window.__step(1500);H.game.autoplay=false;H.teams[0].human=true;H.__setCtrl(H.teams[0].players[4]);});
 const dati=[];
 for(const scena of ['azione','fischio','ripresa']){
  const r=await p.evaluate(async scena=>{
   const H=window.__pallanuoto,{render}=await import('/src/grafica/render.js'),T=await import('/node_modules/three/build/three.module.js'),{updateHUD}=await import('/src/hud.js');
   H.replay.interrompiReplay();H.game.autoplay=false;H.game.state='play';H.game.after=null;
   const disegna=H.renderer.render;H.renderer.render=()=>{};
   if(scena==='azione')for(let i=0;i<300;i++)render(1/60,30000+i*1000/60);
   if(scena==='fischio'){
    const c=H.teams[0].players[4],d=H.teams[1].players[4];c.x=0;c.z=0;d.x=.8;d.z=0;c.excluded=d.excluded=false;
    H.regole.giveBall(c);H.regole.foul(d,c);
    for(let i=0;i<72;i++)render(1/60,36000+i*1000/60);
   }
   if(scena==='ripresa')for(let i=0;i<240;i++)render(1/60,38000+i*1000/60);
   H.renderer.render=disegna;render(0,43000);updateHUD();
   const di=H.ambiente(),r=di.arbitro,proietta=v=>{const p=new T.Vector3(...v).project(H.camera);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,z:p.z};};
   const testa=proietta([r.x,2.1,r.z]),palla=proietta([H.ball3d.position.x,H.ball3d.position.y,H.ball3d.position.z]);
   let fuori=0,maxEccesso=0,corpi=0;
   for(const g of H.allPlayers){let mesh;g.mesh.g.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});if(!mesh)continue;corpi++;mesh.skeleton.update();mesh.updateMatrixWorld(true);
    if(mesh.boundingSphere){const bound=mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld),v=new T.Vector3();for(let i=0;i<mesh.geometry.attributes.position.count;i+=7){mesh.getVertexPosition(i,v);mesh.localToWorld(v);const e=v.distanceTo(bound.center)-bound.radius;if(e>1e-5){fuori++;maxEccesso=Math.max(maxEccesso,e);}}}
   }
   return {png:H.renderer.domElement.toDataURL('image/png'),gpu:{calls:H.renderer.info.render.calls,tri:H.renderer.info.render.triangles},ambiente:di,testa,palla,corpi,bounds:{fuori,maxEccesso}};
  },scena);
  fs.writeFileSync(path.join(out,scena+'-campo.png'),Buffer.from(r.png.split(',')[1],'base64'));
  await p.evaluate(png=>{const H=window.__pallanuoto,img=document.createElement('img');img.id='fermoPubblico';img.src=png;img.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';H.renderer.domElement.style.visibility='hidden';document.body.prepend(img);},r.png);
  await p.screenshot({path:path.join(out,scena+'.png')});
  await p.evaluate(()=>{document.getElementById('fermoPubblico').remove();window.__pallanuoto.renderer.domElement.style.visibility='';});
  delete r.png;dati.push({scena,...r});
  assert.ok(r.gpu.calls<100&&r.gpu.tri<150000,'budget iPhone '+scena+JSON.stringify(r.gpu));assert.equal(r.corpi,14);assert.equal(r.bounds.fuori,0);
 }
 assert.deepEqual(errori,[]);fs.writeFileSync(path.join(out,'misure.json'),JSON.stringify({dati,errori},null,2)+'\n');console.log(JSON.stringify({dati,errori}));
}finally{await browser.close();await s.close();}
