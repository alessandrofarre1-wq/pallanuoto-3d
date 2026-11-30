// Rasterizza i gesti originali del pacchetto di Ale: una sola texture animata
// per le tribune. Il pacchetto resta l'input, nessun suo script viene eseguito.
// node strumenti/prepara-folla-v096.mjs --pacchetto=/percorso/spectator_crowd
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.resolve(arg('pacchetto')||'/tmp/pallanuoto-crowd-pacchetto/spectator_crowd');
const out=path.join(root,'public/modelli/folla');fs.mkdirSync(out,{recursive:true});
const nomi=['tank_top','coral_tee','kid_jersey','hawaiian_shirt'];
const gesti=['idle_watch','clap','wave_arms','fist_pump','cheer_bounce','cheer_goal','sit_idle','sit_clap','sit_cheer'];
const files=nomi.map(n=>'characters/'+n+'/'+n+'_fan.glb');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{allow:[root,source]}}});await server.listen();
const browser=await chromium.launch({executablePath:fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage(),errori=[];
 p.on('pageerror',e=>errori.push(e.message));p.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
 // La pagina vuota evita di caricare anche la partita durante la preparazione.
 await p.route('**/__folla_bake',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Preparazione folla</title><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>'}));
 await p.goto(server.resolvedUrls.local[0]+'__folla_bake');
 const r=await p.evaluate(async({source,files,nomi,gesti})=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const width=96,height=144,frames=16,cols=32,rows=Math.ceil(files.length*gesti.length*frames/cols);
  const atlas=document.createElement('canvas');atlas.width=cols*width;atlas.height=rows*height;
  const ctx=atlas.getContext('2d'),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(width,height);renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();scene.add(new T.HemisphereLight(0xffffff,0xa3afbd,2));
  const sun=new T.DirectionalLight(0xfff3dc,2);sun.position.set(-3,5,6);scene.add(sun);
  const camera=new T.OrthographicCamera(-.96,.96,2.88,0,.1,30);camera.position.set(0,0,8);camera.lookAt(0,0,0);
  const models=[];
  for(let m=0;m<files.length;m++){
   const gltf=await new GLTFLoader().loadAsync('/@fs'+source+'/'+files[m]);
   scene.add(gltf.scene);const mixer=new T.AnimationMixer(gltf.scene),clips=[];
   for(let g=0;g<gesti.length;g++){
    const clip=gltf.animations.find(c=>c.name===gesti[g]+'_p0');if(!clip)throw Error('Clip mancante '+gesti[g]);
    mixer.stopAllAction();const action=mixer.clipAction(clip);action.reset().play();
    for(let f=0;f<frames;f++){
     mixer.setTime(clip.duration*f/frames);gltf.scene.updateMatrixWorld(true);renderer.render(scene,camera);
     const cell=(m*gesti.length+g)*frames+f;
     ctx.drawImage(renderer.domElement,cell%cols*width,Math.floor(cell/cols)*height);
    }
    clips.push({nome:gesti[g],originale:clip.name,durata:clip.duration});
   }
   scene.remove(gltf.scene);models.push({nome:nomi[m],clips});
  }
  renderer.dispose();return {png:atlas.toDataURL('image/png'),width,height,frames,cols,rows,quad:[1.92,2.88],models};
 },{source,files,nomi,gesti});
 assert.deepEqual(errori,[]);fs.writeFileSync(path.join(out,'pubblico.png'),Buffer.from(r.png.split(',')[1],'base64'));delete r.png;
 r.fonti=files.map(file=>({file,sha256:createHash('sha256').update(fs.readFileSync(path.join(source,file))).digest('hex')}));
 r.nota='9 famiglie di gesti originali,16 fotogrammi per gesto,4 persone; varianti di fase distribuite nel gioco. Impostori per il budget iPhone, non copie 3D.';
 fs.writeFileSync(path.join(out,'pubblico.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
}finally{await browser.close();await server.close();}
