// node strumenti/confronto-volti.mjs <checkout> <cartella risultati>
// Per il dopo, --riferimento=<misure.json del prima> mantiene uguali il volto, la posa e la tinta della pelle.
// Con --pelle-barba esamina anche le schede della Romania e i tagli sul volto in tre quarti.
// Con --fisici affianca tre atleti romeni in costume sul bordo alla stessa distanza dalla lente.
// Con --piscina=scandone ripete la prova con la luce della vasca di Napoli.
// Fotogramma della regia della presentazione. Un materiale alla volta, camera e tempo fermi.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const [checkout, destinazione] = process.argv.slice(2);
assert.ok(checkout && destinazione, 'Indicare il checkout da misurare e la cartella dei risultati');
const root = resolve(checkout), dir = resolve(destinazione);
const pelleBarba=process.argv.includes('--pelle-barba'), fisici=process.argv.includes('--fisici');
const piscina=process.argv.find(arg=>arg.startsWith('--piscina='))?.slice(10);
const ref=process.argv.find(arg=>arg.startsWith('--riferimento='))?.slice(14);
const riferimento=ref?JSON.parse(await readFile(resolve(ref),'utf8')):null;
await mkdir(dir, {recursive:true});
const server = await createServer({root, logLevel:'error', server:{host:'127.0.0.1', port:0, watch:null, hmr:false}});
await server.listen();
let browser;
try {
  browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page = await browser.newPage({viewport:{width:844,height:390}, isMobile:true, hasTouch:true, deviceScaleFactor:2});
  const errori=[];
  page.on('pageerror', e=>errori.push(e.message));
  page.on('console', m=>{ if(m.type()==='error' && /shader|WebGLProgram/i.test(m.text())) errori.push(m.text()); });
  await page.addInitScript(({romania,piscina})=>{
    if(piscina)localStorage.setItem('pallanuoto-piscina',piscina);
    if(romania) localStorage.setItem('pallanuoto-squadre','ROU,ITA');
    let ora=0, successivo, seme=319890;
    Math.random=()=>{ seme=(Math.imul(seme,1664525)+1013904223)>>>0; return seme/4294967296; };
    performance.now=()=>ora;
    window.requestAnimationFrame=fn=>{successivo=fn; return 1;};
    window.avanza=()=>{
      const r=window.__pallanuoto.renderer, originale=r.render;
      r.render=()=>{};
      try { ora+=100; successivo(ora); } finally { r.render=originale; }
    };
  },{romania:pelleBarba||fisici,piscina});
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__pallanuoto.ambiente()?.pronto,null,{polling:100,timeout:120000});
  await page.evaluate(()=>{
    for(const id of ['#vHome [data-va="squadre"]','#vSquadre .m-cta','#giocaConPregara']) document.querySelector(id).click();
  });
  await page.waitForFunction(()=>{window.avanza(); return window.__pallanuoto.pregara.stato()?.secondi>0;},null,{polling:100,timeout:90000});
  const leggiProfili=()=>window.__pallanuoto.teams.map(t=>t.rosa.map(g=>g.profilo));
  const profiliInGara=await page.evaluate(leggiProfili);
  const fotografa=async({pelleBarba,riferimento,fisici})=>{
    const H=window.__pallanuoto;
    while(H.pregara.stato().secondi<32.5)window.avanza();
    let scena=H.ball3d;
    while(scena.parent)scena=scena.parent;
    const {camera,renderer}=H;
    renderer.render(scena,camera);
    const w=innerWidth, h=innerHeight;
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    const ctx=c.getContext('2d',{willReadFrequently:true}), immagini={}, differenze={};
    function scatta() {
      renderer.render(scena,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
    }
    // La lente mantiene prospettiva e luce. Lo scissor limita il lavoro ai pixel della prova.
    function ritratto(a,zoom=4.2,rw=196,rh=203,sopra=71){
      const rx=w/2-rw/2, ry=h/2-sopra;
      camera.setViewOffset(w,h,a.x-w/(2*zoom),a.y-h/(2*zoom),w/zoom,h/zoom);
      renderer.setScissor(rx-2,h-ry-rh-2,rw+4,rh+4);
      renderer.setScissorTest(true);
      scatta();
      renderer.setScissorTest(false);
      camera.clearViewOffset();
      return salvaRitaglio(ctx.getImageData(rx,ry,rw,rh));
    }
    if(fisici){
      const {tutti}=await import('/src/dati/rose.js');
      const {animaFigurante}=await import('/src/grafica/pregara-animazioni.js');
      const {dettaglioInquadratura}=await import('/src/grafica/pregara-accappatoio.js');
      const {quotaBordo,SEMILARGHEZZA_VASCA}=await import('/src/grafica/profilo-bordo.js');
      const pre=scena.getObjectByName('Pregara'), ombre=pre.getObjectByName('Ombre a bordo vasca · pregara');
      for(const o of pre.children)o.visible=o===ombre;
      const nomi=['Prioteasa','Oanta','Vancsik'], t=H.teams[0], rosa=tutti('ROU');
      const z=14.15, suolo=quotaBordo(z-SEMILARGHEZZA_VASCA), giocatori=[];
      camera.fov=50; camera.position.set(-5,1.40,16.82); camera.lookAt(-5,1.34,z);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      for(const [i,nome] of nomi.entries()){
        const g=rosa.find(s=>s.nome===nome), rig=t.players[i+1].mesh;
        if(!g?.altezza || !g?.peso)throw Error('Scheda incompleta '+nome);
        H.costumi.colora(rig,t,false,g.num,g);
        rig.g.visible=true;
        const x=-5+(i-1)*1.25;
        const persona={mesh:rig,team:t,scheda:g,i:0,x,z,fx:0,fz:1,secco:true,tuffo:null,gesto:'attesa',mano:g.mano,quota:suolo,saluto:0};
        dettaglioInquadratura(persona,2,Infinity);
        for(let passo=0;passo<16;passo++)animaFigurante(persona,2,1/60);
        ombre.setMatrixAt(i,rig.g.matrix.clone().makeScale(.59,1,.78).setPosition(x+.06,suolo+.012,z));
        const pianta=camera.position.clone().set(x,suolo,z).project(camera);
        const testa=rig.corpo.ossa.testa.getWorldPosition(camera.position.clone()).project(camera);
        giocatori.push({nome:g.nomeIntero||g.nomeCompleto||nome,ruolo:g.ruolo,ruoloVero:g.ruoloVero,
          altezza:g.altezza,peso:g.peso,scala:g.profilo.heightScale,x:Math.round((pianta.x+1)*w/2),
          suoloPx:Math.round((1-pianta.y)*h/2),testaPx:Math.round((1-testa.y)*h/2)});
      }
      ombre.count=giocatori.length; ombre.instanceMatrix.needsUpdate=true;
      scatta();
      immagini.fisici=c.toDataURL('image/png').split(',')[1];
      const centrale=rosa.find(g=>g.nome===nomi[1]), rig=t.players[2].mesh;
      function proietta(y){
        const ndc=camera.position.clone().set(-5,y,z+.08).project(camera);
        return {x:(1+ndc.x)*w/2,y:(1-ndc.y)*h/2};
      }
      for(const stile of ['glabro','petto','diffusa']){
        H.costumi.colora(rig,t,false,centrale.num,{...centrale,profilo:{...centrale.profilo,bodyHair:stile,variantePeluria:4}});
        immagini['torace-'+stile]=ritratto(proietta(suolo+1.26),1.85,224,180,90);
        immagini['arti-'+stile]=ritratto(proietta(suolo+.60),1.6,210,210,105);
      }
      // Anche il secondo portiere può avere un dettaglio documentato pur restando fuori
      // dal primo quadro dei titolari: usa la medesima vestizione di un normale cambio.
      const portiere=rosa.find(g=>g.nome==='Dragusin');
      H.costumi.colora(rig,t,true,portiere.num,portiere);
      const persona={mesh:rig,team:t,scheda:portiere,i:0,x:-5,z,fx:0,fz:1,secco:true,tuffo:null,gesto:'attesa',mano:portiere.mano,quota:suolo,saluto:0};
      for(let passo=0;passo<16;passo++)animaFigurante(persona,2,1/60);
      immagini.portiere=ritratto(puntiViso(rig.g));
      return {immagini,nome:'Romania',viewport:[w,h],raster:[renderer.domElement.width,renderer.domElement.height],
        giocatori,portiere:{nome:portiere.nomeIntero,barba:portiere.profilo.beardStyle,fonte:portiere.profilo.sourceMetadata.beardStyle}};
    }
    function puntiViso(gruppo) {
      let corpo;
      gruppo.traverse(o=>{ if(o.isSkinnedMesh&&o.geometry.attributes._bocca&&o.geometry.attributes._zona)corpo=o; });
      const p=corpo.geometry.attributes.position, v=camera.position.clone();
      // Proietta il centro delle due iridi dalla posa di riposo con le ossa del fotogramma.
      function superficie(x,y,z){
        let indice=0, minimo=Infinity;
        for(let i=0;i<p.count;i++){
          const d=(p.getX(i)-x)**2+(p.getY(i)-y)**2+(p.getZ(i)-z)**2;
          if(d<minimo){minimo=d; indice=i;}
        }
        return corpo.localToWorld(corpo.applyBoneTransform(indice,v.fromBufferAttribute(p,indice))).clone();
      }
      const occhi=[-.045,.037].map(x=>superficie(x,1.644,.089));
      const punti=occhi.map(q=>{
        const ndc=q.clone().project(camera);
        return [(ndc.x+1)*w/2,(1-ndc.y)*h/2];
      });
      const centro=occhi[0].clone().lerp(occhi[1],.5);
      const nuca=superficie(-.004,1.644,-.139);
      const naso=centro.clone().sub(nuca),sguardo=camera.position.clone().sub(centro);
      naso.y=sguardo.y=0;
      const angolo=Math.round(naso.angleTo(sguardo)*180/Math.PI);
      return {corpo,punti,angolo,x:(punti[0][0]+punti[1][0])/2,y:(punti[0][1]+punti[1][1])/2};
    }
    const attori=scena.getObjectByName('Pregara').children.filter(o=>o.userData.pregaraNumero&&o.visible)
      .map(o=>({nome:o.name,...puntiViso(o)}));
    const inQuadro=attori.filter(a=>a.y>=20&&a.y<=h-60&&a.x>80&&a.x<w-80);
    // Per vedere dove la barba gira sotto la mandibola, scegli un vero tre quarti tra i saluti in scena.
    const distanza=a=>pelleBarba?Math.abs(a.angolo-35):Math.abs(a.x-w*.57);
    const attore=inQuadro.sort((a,b)=>distanza(a)-distanza(b))[0];
    if(!attore) throw Error('Nessun volto nella presentazione');
    const {x,y,punti,corpo,nome}=attore, u=renderer.properties.get(corpo.material).uniforms;
    const irideInGara=u.uIride.value.clone(), arcataInGara=u.uTintaSopracciglia.value.clone();
    const cartello=document.getElementById('pregaraGrafica').getBoundingClientRect();
    if(x>=cartello.left&&x<=cartello.right&&y>=cartello.top&&y<=cartello.bottom) throw Error('Il cartello copre gli occhi');
    const {valoriDisegno,profiloVisivo}=await import('/src/aspetto.js');
    const campioni=[['scuro','marroni','nero'],['verdi','verdi','nero'],['azzurri','azzurri','nero'],
      ['castane','marroni','castano'],['bionde','marroni','biondo'],['medio','verdi','castano'],['chiaro','azzurri','biondo']];
    const rett=[Math.round(x)-38,Math.round(y)-38,76,88];
    scatta();
    immagini.partita=c.toDataURL('image/webp',.94).split(',')[1];
    function impostaColori(occhi,sopracciglia) {
      const p=valoriDisegno(profiloVisivo({id:'stesso-volto',aspetto:{occhi,sopracciglia}},'ITA'));
      u.uIride.value.fromArray(p.iride);
      u.uTintaSopracciglia.value.fromArray(p.tintaSopracciglia);
    }
    function salvaRitaglio(pixel) {
      const area=document.createElement('canvas');
      area.width=pixel.width; area.height=pixel.height;
      area.getContext('2d').putImageData(pixel,0,0);
      return area.toDataURL('image/png').split(',')[1];
    }
    if(pelleBarba){
      const naturale={tono:u.uTono.value.clone(),capelli:u.uCapelli.value.clone(),barba:u.uBarba.value};
      const stili=['nessuna','barba_leggera','barba_corta','barba_piena','baffi','pizzetto'];
      const carnagioni=['molto chiara','chiara','olivastra','ambrata','scura','molto scura'];
      const campione=(pelle,barba)=>valoriDisegno(profiloVisivo({id:'stesso-volto',aspetto:{pelle,capelli:'castano_scuro',barba}},'ROU'));
      function applica(p){
        u.uTono.value.fromArray(p.tono);
        u.uCapelli.value.fromArray(p.capelli);
        u.uBarba.value=p.barba;
      }
      for(const stile of stili){
        applica(campione('olivastra',stile));
        immagini['barba-'+stile]=ritratto(attore);
      }
      for(const pelle of carnagioni){
        applica(campione(pelle,'nessuna'));
        immagini['pelle-'+pelle.replaceAll(' ','-')]=ritratto(attore);
      }
      u.uTono.value.copy(naturale.tono);
      u.uCapelli.value.copy(naturale.capelli);
      u.uBarba.value=naturale.barba;
      const rosa=H.teams[0].rosa;
      const leggibile=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
      const titoli=[];
      const conScheda=attori.map(a=>[a,rosa.find(g=>a.nome==='Pregara · '+g.nome)]).filter(([,g])=>g);
      const diversi=new Set();
      conScheda.sort(([a,g],[b,h])=>Number(leggibile(h.nome).includes('dragusin'))-Number(leggibile(g.nome).includes('dragusin')) || Math.abs(a.x-w/2)-Math.abs(b.x-w/2));
      for(const [a,g] of conScheda){
        if(titoli.length===3 || diversi.has(g.profilo.beardStyle))continue;
        diversi.add(g.profilo.beardStyle);
        const file='rosa-'+titoli.length;
        immagini[file]=ritratto(a);
        titoli.push({file,nome:g.nomeIntero||g.nomeCompleto||g.nome,numero:g.num,barba:g.profilo.beardStyle,fonte:g.profilo.sourceMetadata.beardStyle});
      }
      renderer.render(scena,camera);
      return {immagini,nome,angolo:attore.angolo,viewport:[w,h],raster:[renderer.domElement.width,renderer.domElement.height],ritratti:titoli,
        nomiVisibili:conScheda.map(([,g])=>g.nome),stili,carnagioni};
    }
    const tonoInGara=u.uTono.value.clone();
    if(riferimento){
      if(riferimento.nome!==nome || punti.some((occhio,i)=>occhio.some((v,j)=>Math.abs(v-riferimento.occhi[i][j])>.1))) throw Error('Il volto o la posa sono cambiati');
      u.uTono.value.fromArray(riferimento.tono);
    }
    const tono=u.uTono.value.toArray();
    let scuro;
    for(const [id,occhi,sopracciglia] of campioni){
      impostaColori(occhi,sopracciglia);
      scatta();
      const pixel=ctx.getImageData(...rett), {data}=pixel;
      if(!scuro) scuro=data.slice();
      const delta=[];
      for(let j=0;j<data.length;j+=4){
        delta.push(Math.max(...[0,1,2].map(k=>Math.abs(data[j+k]-scuro[j+k]))));
      }
      delta.sort((a,b)=>b-a);
      differenze[id]={pixel12:delta.filter(v=>v>=12).length, massimo:delta[0], media8:+(delta.slice(0,8).reduce((a,b)=>a+b)/8).toFixed(1)};
      immagini[id]=salvaRitaglio(pixel);
    }
    // Ricalcola a quattro volte la risoluzione locale per ispezionare i peli. Le misure sopra
    // vengono soltanto dal quadro originale a dimensione telefono.
    camera.setViewOffset(w,h,x-w/8,y-h/8,w/4,h/4);
    for(const [id,occhi,sopracciglia] of campioni.filter(([k])=>['scuro','medio','chiaro'].includes(k))){
      impostaColori(occhi,sopracciglia);
      scatta();
      immagini['dettaglio-'+id]=salvaRitaglio(ctx.getImageData(w/2-110,h/2-77,220,170));
    }
    camera.clearViewOffset();
    u.uTono.value.copy(tonoInGara);
    u.uIride.value.copy(irideInGara);
    u.uTintaSopracciglia.value.copy(arcataInGara);
    renderer.render(scena,camera);
    return {nome,tono,secondi:H.pregara.stato().secondi,viewport:[w,h],raster:[renderer.domElement.width,renderer.domElement.height],
      occhi:punti,rett,attori:attori.map(({nome,x,y})=>({nome,x,y})),differenze,immagini};
  };
  const modi=[...(pelleBarba?['pelle-barba']:[]),...(fisici?['fisici']:[])];
  if(!modi.length)modi.push('occhi');
  for(const modo of modi){
    const uscita=modi.length===1?dir:join(dir,modo);
    await mkdir(uscita,{recursive:true});
    const {immagini,...dati}=await page.evaluate(fotografa,{pelleBarba:modo==='pelle-barba',fisici:modo==='fisici',riferimento});
    if(!pelleBarba&&!fisici) await page.screenshot({path:join(uscita,'interfaccia.png'),scale:'css'});
    assert.deepEqual(errori,[]);
    dati.piscina=await page.evaluate(()=>window.__pallanuoto.impianti.attuale());
    if(piscina) assert.equal(dati.piscina,piscina,'La prova deve usare la luce dell’impianto scelto');
    assert.deepEqual(await page.evaluate(leggiProfili),profiliInGara,'I campioni devono restare esterni ai profili delle rose');
    assert.deepEqual(dati.viewport,[844,390]);
    if(modo==='fisici'){
      assert.ok(dati.giocatori[0].testaPx>dati.giocatori[2].testaPx && new Set(dati.giocatori.map(g=>g.suoloPx)).size===1,'La statura è leggibile sullo stesso piano');
      assert.ok(immagini['arti-petto']===immagini['arti-glabro'] && immagini['arti-diffusa']!==immagini['arti-glabro'],'Solo la peluria diffusa deve raggiungere le gambe');
      assert.ok(immagini['torace-petto']!==immagini['torace-glabro'],'Il petto deve avere una trama distinguibile');
    }
    else if(modo==='pelle-barba') assert.ok(dati.ritratti.length>=2,'Almeno due schede di rosa in scena');
    else assert.ok(dati.differenze.azzurri.pixel12>0 && dati.differenze.bionde.pixel12>0, 'Entrambi i pigmenti devono cambiare pixel del quadro nativo');
    for(const [id,base64] of Object.entries(immagini))await writeFile(join(uscita,id+(id==='partita'?'.webp':'.png')),Buffer.from(base64,'base64'));
    await writeFile(join(uscita,'misure.json'),JSON.stringify(dati,null,2)+'\n');
    console.log(dati.nome,dati.viewport,dati.raster,dati.giocatori??dati.ritratti??dati.differenze);
  }
} finally {
  await browser?.close();
  await server.close();
}
