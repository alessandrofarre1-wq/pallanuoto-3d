import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { verificaIncarnatoInVasca } from './barba-pelle-webgl.mjs';
import { PROPORZIONI } from '../src/grafica/forma-atleta.js';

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
    const numero=attore.corpo.ossa.testa.children.find(o=>o.material?.map===attore.corpo.texNum);
    const ciocche=[];
    for(const angolo of [0,-.80]){
      camera.position.copy(centro).addScaledVector(lato,.88*Math.cos(angolo)).addScaledVector(avanti,.88*Math.sin(angolo));
      camera.lookAt(centro);camera.updateMatrixWorld();
      numero.visible=false;
      const zoneCuffia=disegna(zone);
      numero.visible=true;
      const foto=taglio=>{
        window.corpo.aggiornaColori(attore,colori,2,{...profilo,hairStyle:taglio});
        return disegna(materiale);
      };
      const corto=foto('corto'), medio=foto('medio_mosso'), lungo=foto('lungo_mosso');
      let visibili=0,punte=0,guscio=0;
      for(let i=0;i<corto.length;i+=4){
        const differisce=(a,b)=>Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=12;
        if(differisce(lungo,corto)){
          visibili++;
          if(zoneCuffia[i+1]===255||zoneCuffia[i+2]===255) guscio++;
        }
        if(differisce(lungo,medio)) punte++;
      }
      ciocche.push({angolo,visibili,punte,guscio});
    }
    numero.visible=false;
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
    const {misuraBarbaEPelle,misuraPeluria,misuraIncarnatoInVasca}=await import('/tests/barba-pelle-webgl.mjs');
    const peliEPelle=misuraBarbaEPelle(T,disegna,(beardStyle,skinTone)=>{
      window.corpo.aggiornaColori(attore,colori,2,{...profilo,beardStyle,skinTone,hairColor:'nero'});
      return disegna(materiale);
    });
    // Dimensione di una testa nel campo medio del prepartita sul telefono.
    // Si riduce anche il buffer WebGL, perché il filtro delle iridi sceglie
    // il dettaglio in base ai pixel davvero disegnati prima del ridimensionamento CSS.
    const piccolo=document.createElement('canvas');
    piccolo.width=80; piccolo.height=56;
    const ridotto=piccolo.getContext('2d',{willReadFrequently:true});
    renderer.setSize(120,84);
    function voltoSulTelefono(occhi,arcata,pelle) {
      const p=profiloVisivo({id:'prova-arcata',aspetto:{capelli:'nero',barba:'nessuna',sopracciglia:arcata}},'ITA');
      window.corpo.aggiornaColori(attore,colori,2,{...profilo,skinTone:pelle,eyeColor:occhi,tintaSopracciglia:p.tintaSopracciglia,sopracciglia:[0,0]});
      renderer.render(scena,camera);
      ridotto.drawImage(renderer.domElement,0,0,piccolo.width,piccolo.height);
      return ridotto.getImageData(0,0,piccolo.width,piccolo.height).data;
    }
    function contrasto(prima,dopo,cromatico) {
      const lati=[{pixel:0,picco:0},{pixel:0,picco:0}];
      for(let i=0;i<prima.length;i+=4){
        const r=dopo[i]-prima[i],g=dopo[i+1]-prima[i+1],b=dopo[i+2]-prima[i+2];
        const scarto=cromatico?Math.max(Math.abs(r-g),Math.abs(g-b),Math.abs(r-b)):Math.max(Math.abs(r),Math.abs(g),Math.abs(b));
        const lato=lati[Number((i/4)%piccolo.width>=piccolo.width/2)];
        if(scarto>=12) lato.pixel++;
        lato.picco=Math.max(lato.picco,scarto);
      }
      return lati;
    }
    // v2.70: con una posizione sola il picco di un'iride di due pixel dipende da dove cadono i pixel (da 33 a 67 con lo stesso volto).
    // Si spostano i pixel di un quarto alla volta, in sedici posizioni, e conta la media.
    const telefono=[],POSIZIONI=16;
    for(const pelle of [1,5]){
      const somme={};
      for(let q=0;q<POSIZIONI;q++){
        camera.setViewOffset(120,84,(q%4)*.375,Math.floor(q/4)*.375,120,84);
        const base=voltoSulTelefono('marroni','nero',pelle);
        const azzurri=voltoSulTelefono('azzurri','nero',pelle);
        const verdi=voltoSulTelefono('verdi','nero',pelle);
        const castano=voltoSulTelefono('marroni','castano',pelle);
        const biondo=voltoSulTelefono('marroni','biondo',pelle);
        for(const [nome,lati] of Object.entries({
          marroneAzzurro:contrasto(base,azzurri,true), verdeAzzurro:contrasto(verdi,azzurri,true),
          neroCastano:contrasto(base,castano,false), castanoBiondo:contrasto(castano,biondo,false)
        })) lati.forEach((l,k)=>{ const t=(somme[nome]??=[{pixel:0,picco:0},{pixel:0,picco:0}])[k]; t.pixel+=l.pixel/POSIZIONI; t.picco+=l.picco/POSIZIONI; });
      }
      telefono.push({pelle,...somme});
    }
    camera.clearViewOffset();
    renderer.setSize(larghezza,altezza);
    const bacino=sullaTesta(0,.92,.07);
    camera.position.copy(bacino).addScaledVector(avanti,4.35);
    camera.lookAt(bacino);camera.updateMatrixWorld();
    const peluria=misuraPeluria(T,disegna,bodyHair=>{
      window.corpo.aggiornaColori(attore,colori,2,{...profilo,bodyHair,variantePeluria:4,beardStyle:'nessuna',hairColor:'nero'});
      return disegna(materiale);
    });
    area.dispose();
    corpo.material=materiale;
    const {verificaFormaAtleta}=await import('/tests/forma-atleta-webgl.mjs');
    const forma=verificaFormaAtleta(T,renderer,attore.corpo);
    const {verificaGomiti}=await import('/tests/gomito-atleta-webgl.mjs');
    const gomiti=await verificaGomiti(T,renderer,attore.corpo);
    const petto=sullaTesta(0,1.29,.08);
    camera.position.copy(petto).addScaledVector(avanti,2.3);camera.lookAt(petto);camera.updateMatrixWorld();
    const incarnato=await misuraIncarnatoInVasca(T,renderer,scena,avanti,disegna,skinTone=>{
      window.corpo.aggiornaColori(attore,colori,2,{...profilo,skinTone,sfumaturaPelle:[0,0,0],
        forma:[0,0,0,0],fisico:[0,0,0],bodyHair:'glabro',beardStyle:'nessuna'});
      return disegna(materiale);
    });
    renderer.dispose();
    return {incarnato,calotta:misure,forma,gomiti,archi,tinteArchi,coloriOcchi,telefono,peliEPelle,peluria,ciocche};
  });
  console.log('Integrità e forme sul modello HD',misure.forma);
  console.log('Gomiti del giocatore HD',JSON.stringify(misure.gomiti));
  console.log('Sopracciglia e iridi sul volto',misure.archi,misure.tinteArchi,misure.coloriOcchi);
  console.log('Ciocche al bordo della calotta',JSON.stringify(misure.ciocche));
  for(const c of misure.ciocche) assert.ok(c.visibili>50 && c.punte>30 && c.guscio===0,'Lunghezza visibile dietro i paraorecchi: '+JSON.stringify(c));
  console.log('Distribuzione della peluria',JSON.stringify(misure.peluria));
  console.log('Barba e carnagione sul modello',JSON.stringify(misure.peliEPelle));
  console.log('Incarnati sul bordo vasca',JSON.stringify(misure.incarnato));
  verificaIncarnatoInVasca(misure.incarnato);
  console.log('Colore alla scala del telefono',JSON.stringify(misure.telefono));
  const peli=misure.peluria.misure;
  assert.ok(misure.peluria.campioni.every(n=>n>30),'La sonda deve leggere tutte le parti del corpo');
  for(const zone of Object.values(peli)) assert.equal(zone.protetti,0,'Peli visibili sul volto, sul costume, sulle mani o sui piedi');
  assert.ok(peli.petto.petto>75 && peli.petto.addome===0 && peli.petto.braccio===0);
  assert.ok(peli.petto_addome.addome>30 && peli.petto_addome.coscia===0);
  assert.ok(peli.arti.petto===0 && peli.arti.braccio>65 && peli.arti.coscia>100);
  assert.ok(Object.entries(peli.diffusa).filter(([nome])=>nome!=='protetti').every(([,n])=>n>30));
  const {campioni,barba,carnagioni}=misure.peliEPelle;
  assert.ok(campioni.every(n=>n>40),'Le finestre della sonda devono contenere pixel del volto HD');
  for(const zone of Object.values(barba)) assert.ok(zone.labbra===0 && zone.zigomo===0,'Peli visibili sul labbro o sullo zigomo');
  assert.ok(barba.baffi.baffo>.65 && barba.baffi.mento===0 && barba.baffi.guancia===0,'Contorno dei baffi');
  assert.ok(barba.pizzetto.mento>.6 && barba.pizzetto.guancia===0,'Contorno del pizzetto');
  assert.ok(barba.barba_piena.guancia>.55 && barba.barba_piena.mento>.65,'La barba piena deve coprire guance e mento');
  assert.ok(carnagioni.slice(1).every((v,i)=>carnagioni[i]-v>12),'Gli incarnati devono distinguersi sullo zigomo sotto la stessa luce');
  // Ogni lato deve conservare sia superficie leggibile sia differenza di tinta.
  // Una sola pupilla brillante o un cambio di sola luminosità negli occhi fallisce.
  // v2.63: la testa è disegnata più piccola (PROPORZIONI.testa), quindi alla stessa distanza occupa meno pixel in proporzione all'area. La differenza di tinta richiesta non cambia.
  // v2.70, verde e azzurro: 53,5 sulla media è la stessa quota (86%) del 56 sulla posizione singola, misurate tutte e due con la testa intera (62,2 e 65).
  const areaTesta=PROPORZIONI.testa**2;
  for(const t of misure.telefono){
    for(const [tinte,minPixel,minPicco] of [
      ['marroneAzzurro',12,75],['verdeAzzurro',11,53.5],['neroCastano',17,32],['castanoBiondo',22,48]
    ]) for(const lato of t[tinte]){
      assert.ok(lato.pixel>=minPixel*areaTesta && lato.picco>=minPicco,
        `Il volto sul telefono deve distinguere ${tinte} su entrambi i lati con carnagione ${t.pelle}: ${JSON.stringify(lato)}`);
    }
  }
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
