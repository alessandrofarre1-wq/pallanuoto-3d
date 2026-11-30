// Stesse camere e arena ferma, per confrontare soltanto la finitura dei materiali.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(arg('root')||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
const out=path.resolve(arg('foto')||'/tmp/arena-finiture');fs.mkdirSync(out,{recursive:true});
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const pg=await browser.newPage({viewport:{width:1000,height:600}}),errori=[];
 pg.on('pageerror',e=>errori.push(e.message));pg.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
 await pg.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
 await pg.goto(server.resolvedUrls.local[0]);await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:60000,polling:100});
 const scene=[{nome:'bordo',pos:[8,2.34,11.3],look:[7,.34,12.7],fov:42},{nome:'panchina',pos:[10.6,3.17,-15.7],look:[9.6,.7,-14.3],fov:45},{nome:'tribuna',pos:[7,3.5,-16],look:[8.23,2.7,-21],fov:48}];
 if(process.argv.includes('--tridimensionale'))scene.push({nome:'tribuna-lato',pos:[13,3.4,-19],look:[8.23,2.7,-21],fov:48});
 const dati=[];
 for(const s of scene){const r=await pg.evaluate(async s=>{
  const H=window.__pallanuoto,{render}=await import('/src/grafica/render.js');
  document.getElementById('menu').style.display='none';H.game.state='menu';H.__setCtrl(null);H.ball3d.visible=false;
  for(const p of H.allPlayers)p.mesh.g.visible=false;
  H.vista=s;H.renderer.info.reset();render(0,0);
  return {png:H.renderer.domElement.toDataURL('image/png'),calls:H.renderer.info.render.calls,tri:H.renderer.info.render.triangles,ambiente:H.ambiente?.()};
 },s);fs.writeFileSync(path.join(out,s.nome+'.png'),Buffer.from(r.png.split(',')[1],'base64'));delete r.png;dati.push({nome:s.nome,...r});}
 assert.deepEqual(errori,[],'shader WebGL senza errori');fs.writeFileSync(path.join(out,'misure.json'),JSON.stringify({scene:dati,errori,nota:'Arena isolata; non budget della partita con14corpi'},null,2)+'\n');
 console.log(JSON.stringify({scene:dati,errori}));
}finally{await browser.close();await server.close();}
