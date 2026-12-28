import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();
  await page.route('**/cuffia.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
  await page.goto(new URL('cuffia.html',server.resolvedUrls.local[0]).href);
  await page.evaluate(async()=>{window.corpo=await import('/src/grafica/corpo.js');});
  await page.waitForFunction(()=>window.corpo.modelloPronto,null,{timeout:60000});
  const misure=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js');
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
    const larghezza=400,altezza=280;
    renderer.setSize(larghezza,altezza);
    const scena=new T.Scene(),camera=new T.PerspectiveCamera(26,larghezza/altezza,.01,8);
    scena.add(new T.HemisphereLight(0xfffaf3,0xe5f1ff,2.4));
    const attore={g:new T.Group(),vecchi:[]},colori={codice:'HUN',calottina:0x0b2a6f,costume:0x9f1731,testo:'#fff'};
    scena.add(attore.g);window.corpo.attaccaCorpo(attore,colori,2,2);
    const corpo=attore.corpo.maglia,materiale=corpo.material;
    scena.traverse(n=>{if(n.isMesh && n!==corpo)n.visible=false;});
    scena.updateMatrixWorld(true);corpo.skeleton.update();

    // Le classi vengono dall'immagine originale sul GLB, indipendentemente
    // dal materiale del gioco. Le coordinate sono nella posa di riposo e
    // seguono la pelle sullo scheletro. Si scarta il numero stampato a 1,73 m.
    const zone=new T.MeshBasicMaterial({map:materiale.map,toneMapped:false});
    zone.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 riposo;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nriposo=position;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 riposo;')
        .replace('#include <dithering_fragment>',`
          vec3 texel=texture2D(map,vMapUv).rgb;
          vec2 uvGuscio=(riposo.zy-vec2(-.050,1.622))/vec2(.073,.068);
          bool fianco=dot(uvGuscio,uvGuscio)<1.22 && abs(riposo.x+.004)>.083;
          bool fascia=riposo.y>1.515 && riposo.y<1.713;
          bool neutro=abs(texel.r-texel.b)<.08*texel.r && abs(texel.g-texel.b)<.08*texel.g;
          bool stoffa=texel.b>1.8*max(texel.r,texel.g);
          gl_FragColor=vec4(0.,0.,0.,1.);
          if(fascia && stoffa)gl_FragColor.r=1.;
          if(fianco && neutro && texel.g>.38)gl_FragColor.g=1.;
          if(fianco && neutro && texel.g<.21)gl_FragColor.b=1.;
        `);
    };
    const posa=corpo.geometry.getAttribute('position'),p=new T.Vector3(),q=new T.Vector3();
    function sullaTesta(x,y,z){
      q.set(x,y,z);let distanza=Infinity,vertice=0;
      for(let i=0;i<posa.count;i++){
        const d=p.fromBufferAttribute(posa,i).distanceToSquared(q);if(d<distanza){distanza=d;vertice=i;}
      }
      return corpo.localToWorld(corpo.applyBoneTransform(vertice,p.fromBufferAttribute(posa,vertice))).clone();
    }
    const a=sullaTesta(.125,1.623,-.055),b=sullaTesta(-.13,1.623,-.055);
    const centro=a.clone().lerp(b,.5),lato=a.clone().sub(b).normalize(),avanti=lato.clone().cross(new T.Vector3(0,1,0)).normalize();
    const tela=document.createElement('canvas');tela.width=larghezza;tela.height=altezza;
    const ctx=tela.getContext('2d',{willReadFrequently:true});
    function disegna(mat,tinta){
      corpo.material=mat;
      if(tinta!==undefined)window.corpo.aggiornaColori(attore,{...colori,calottina:tinta},2);
      renderer.render(scena,camera);ctx.drawImage(renderer.domElement,0,0);
      return ctx.getImageData(0,0,larghezza,altezza).data;
    }
    const misure=[];
    for(const segno of [-1,1])for(const angolo of [0,.55]){
      camera.position.copy(centro).addScaledVector(lato,segno*.79*Math.cos(angolo)).addScaledVector(avanti,.79*Math.sin(angolo));
      camera.position.y+=.038;camera.lookAt(centro);camera.updateMatrixWorld();
      const indice=disegna(zone),blu=disegna(materiale,0x0b2a6f),rosso=disegna(materiale,0xd62828),bianco=disegna(materiale,0xfbfafa);
      let tessuto=0,ricolorato=0,guscio=0,invaso=0,luce=0,forature=0,ombra=0;
      for(let i=0;i<indice.length;i+=4){
        const scarto=(v,w)=>Math.max(Math.abs(v[i]-w[i]),Math.abs(v[i+1]-w[i+1]),Math.abs(v[i+2]-w[i+2]));
        const luminanza=.21*blu[i]+.72*blu[i+1]+.07*blu[i+2];
        if(indice[i]===255){tessuto++;if(Math.min(scarto(rosso,blu),scarto(bianco,blu))>30)ricolorato++;}
        if(indice[i+1]===255){guscio++;luce+=luminanza;if(Math.max(scarto(rosso,blu),scarto(bianco,blu))>22)invaso++;}
        if(indice[i+2]===255){forature++;ombra+=luminanza;}
      }
      misure.push({segno,angolo,tessuto,ricolorato,guscio,invaso,forature,chiaro:luce/guscio,scuro:ombra/forature});
    }
    const {profiloVisivo}=await import('/src/aspetto.js');
    const profilo={...profiloVisivo({id:'prova-arcata',aspetto:{capelli:'nero',barba:'nessuna'}},'ITA'),bodyBuild:'atletico',heightScale:1};
    const area=new T.MeshBasicMaterial({toneMapped:false});
    area.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 bindSonda;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nbindSonda=position;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 bindSonda;')
        .replace('#include <dithering_fragment>',`float lato=abs(bindSonda.x+.004);
          bool arcata=bindSonda.z>.025 && bindSonda.y>1.655 && bindSonda.y<1.695 && lato>.005 && lato<.082;
          vec2 r=vec2((abs(bindSonda.x+.0045)-.0388)/.0125,(bindSonda.y-1.6468)/.0118);
          bool davanti=bindSonda.z>.047;
          gl_FragColor=vec4(arcata?1.:0.,(davanti&&dot(r,r)<1.17)?1.:0.,(davanti&&dot(r,r)<.12)?1.:0.,1.);`);
    };
    camera.position.copy(centro).addScaledVector(avanti,.85);
    camera.position.y+=.030;camera.lookAt(centro);camera.updateMatrixWorld();
    window.corpo.aggiornaColori(attore,colori,2,{...profilo,sopracciglia:[-1,-1]});
    const indiceArcata=disegna(area),sottili=disegna(materiale);
    window.corpo.aggiornaColori(attore,colori,2,{...profilo,sopracciglia:[1,1]});
    const folte=disegna(materiale);
    function differenze(prima,dopo,canale){
      let dentro=0,fuori=0,pupilla=0;
      for(let i=0;i<prima.length;i+=4){
        const scarto=Math.max(Math.abs(dopo[i]-prima[i]),Math.abs(dopo[i+1]-prima[i+1]),Math.abs(dopo[i+2]-prima[i+2]));
        if(scarto<8)continue;
        if(indiceArcata[i+canale]===255)dentro++;else fuori++;
        if(indiceArcata[i+2]===255)pupilla++;
      }
      return {dentro,fuori,pupilla};
    }
    const archi=differenze(sottili,folte,0),coloriOcchi={},fotogrammiCapelli=[];
    for(const capelli of ['nero','castano','biondo']){
      const pigmento=profiloVisivo({id:'prova-arcata',aspetto:{capelli,sopracciglia:capelli}},'ITA').tintaSopracciglia;
      const p={...profilo,tintaSopracciglia:pigmento,sopracciglia:[.7,.3]};
      window.corpo.aggiornaColori(attore,colori,2,{...p,eyeColor:'marroni'});
      const marroni=disegna(materiale);fotogrammiCapelli.push(marroni);
      window.corpo.aggiornaColori(attore,colori,2,{...p,eyeColor:'azzurri'});
      coloriOcchi[capelli]=differenze(marroni,disegna(materiale),1);
    }
    const tinteArchi=[differenze(fotogrammiCapelli[0],fotogrammiCapelli[1],0),differenze(fotogrammiCapelli[1],fotogrammiCapelli[2],0)];
    area.dispose();
    corpo.material=materiale;
    const {verificaFormaAtleta}=await import('/tests/forma-atleta-webgl.mjs');
    const forma=verificaFormaAtleta(T,renderer,attore.corpo);
    const {verificaGomiti}=await import('/tests/gomito-atleta-webgl.mjs');
    const gomiti=await verificaGomiti(T,renderer,attore.corpo);
    renderer.dispose();
    return {calotta:misure,forma,gomiti,archi,tinteArchi,coloriOcchi};
  });
  console.log('Integrità e forme sul modello HD',misure.forma);
  console.log('Gomiti del giocatore HD',JSON.stringify(misure.gomiti));
  console.log('Sopracciglia e iridi sul volto',misure.archi,misure.tinteArchi,misure.coloriOcchi);
  for(const m of [misure.archi,...misure.tinteArchi])
    assert.ok(m.dentro>80&&m.fuori===0,'Densità, arco e pigmento devono distinguere le sopracciglia senza coprire gli occhi');
  for(const m of Object.values(misure.coloriOcchi))
    assert.ok(m.dentro>60&&m.fuori===0&&m.pupilla===0,'Solo l’iride deve cambiare colore, preservando la pupilla');
  for(const m of misure.calotta){
    console.log(JSON.stringify(m));
    assert.ok(m.tessuto>500 && m.ricolorato/m.tessuto>.96,'Il colore di squadra deve arrivare al bordo del tessuto');
    assert.ok(m.guscio>500 && m.invaso/m.guscio<.012,'La tinta della calottina copre il paraorecchio');
    assert.ok(m.forature>25 && m.chiaro-m.scuro>28,'Le perforazioni devono restare leggibili');
  }
} finally {await browser.close();await server.close();}
