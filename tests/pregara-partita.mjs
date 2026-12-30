import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { DURATA_PREGARA, FASI_PREGARA } from '../src/pregara.js';
import { raggioVistaPalla } from '../src/grafica/dimensioni-palla.js';
import { GW, GH } from '../src/costanti.js';

import { GOL_PREGARA } from '../src/grafica/pregara-esercizi.js';


const foto = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
if (foto) mkdirSync(foto, { recursive: true });
const server = await preview({ logLevel:'error', preview:{ host:'127.0.0.1', port:4193 } });
const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport:{ width:844, height:390 }, isMobile:true, hasTouch:true });
  const errors = [], audio = [], cdp = foto && await page.context().newCDPSession(page);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error' && /shader|WebGLProgram/i.test(m.text())) errors.push(m.text()); });
  page.on('request', r => { if (r.url().includes('/audio/telecronaca/')) audio.push(r.url()); });
  page.on('dialog', d => d.accept());
  await page.addInitScript(() => {
    let ora = 0, prossimo;
    performance.now = () => ora;
    window.requestAnimationFrame = fn => { prossimo = fn; return 1; };
    window.avanzaImmaginiPregara = (n, disegna=false, passoMs=100) => {
      const H = window.__pallanuoto, render = H.renderer.render;
      if (!disegna) H.renderer.render = () => {};
      try { for (let i=0;i<n;i++) { ora+=passoMs; prossimo(ora); } }
      finally { H.renderer.render=render; }
    };
  });
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:90000});
  const saltaIntro=page.locator('#aperturaSalta');
  if(await saltaIntro.isVisible())await saltaIntro.click({force:true});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:90000});
  const clic = s => page.locator(s).click({force:true});
  async function impostazioni() {
    await clic('#vHome [data-va="squadre"]');
    await clic('#vSquadre .m-cta');
  }
  async function esci() {
    await page.evaluate(()=>window.__pallanuoto.pausa());
    await clic('#esciPartita');
  }
  async function verificaCameraAlVia(visuale='tv') {
    const prova=await page.evaluate(visuale=>{
      const {game,ball,camera}=window.__pallanuoto;
      const punto=camera.position.clone(),altro=punto.clone();
      // Larghezza visibile in pixel di un metro nel punto della contesa.
      const scala=()=>(altro.set(.5,.11,0).project(camera).x-altro.set(-.5,.11,0).project(camera).x)*innerWidth/2;
      // Il primo disegno del countdown applica l'inquadratura della partita.
      window.avanzaImmaginiPregara(1,false,1000/60);
      const riferimento=punto.set(0,.11,0).project(camera).clone(),fov=camera.fov;
      const larga=scala();
      let scartoPx=0,scartoFov=0,via=false,presa=0,fotogrammaPresa=-1;
      for(let i=0;i<1000;i++){
        window.avanzaImmaginiPregara(1,false,1000/60);
        punto.set(0,.11,0).project(camera);
        scartoPx=Math.max(scartoPx,Math.hypot((punto.x-riferimento.x)*innerWidth/2,(punto.y-riferimento.y)*innerHeight/2));
        scartoFov=Math.max(scartoFov,Math.abs(camera.fov-fov));
        if(game.state==='play'&&game.scattando&&document.querySelector('#cronaca .tx b')?.textContent==='Via!')via=true;
        if(fotogrammaPresa<0&&ball.holder&&game.possTeam&&!game.scattando){
          fotogrammaPresa=i;
          presa=scala();
        }
        if(fotogrammaPresa>=0&&(visuale==='tv'||i-fotogrammaPresa===150))break;
      }
      return {via,scartoPx,scartoFov,larghezzaAlVia:larga,larghezzaAllaPresa:presa,larghezzaDopo:scala()};
    },visuale);
    assert.ok(prova.via&&prova.larghezzaAllaPresa>0,'Attraversa il fischio di apertura e arriva alla prima presa effettiva');
    if(visuale==='regia'){
      assert.ok(prova.larghezzaAllaPresa>prova.larghezzaAlVia*1.2&&prova.larghezzaDopo<prova.larghezzaAllaPresa*.9,
        `La Regia dinamica stringe sui due nuotatori e riapre alla conquista: ${JSON.stringify(prova)}`);
    }else{
      assert.ok(prova.scartoPx<.1&&prova.scartoFov<.001,
        `Dal conto alla rovescia alla prima presa il centro si sposta di ${prova.scartoPx} px e il campo visivo di ${prova.scartoFov}°`);
    }
  }
  await impostazioni();
  await clic('#giocaConPregara');
  await page.waitForFunction(()=>{
    window.avanzaImmaginiPregara(1);
    return window.__pallanuoto.pregara.stato()?.secondi>0;
  },null,{polling:80,timeout:90000});
  const partita = () => page.evaluate(()=>{
    const H=window.__pallanuoto;
    return { punteggio:H.teams.map(t=>t.score), tempo:[H.game.time,H.game.period,H.game.clock,H.game.shot,H.game.timer],
      atleti:H.allPlayers.map(p=>[p.scheda.id,p.num,p.x,p.z,p.stamina]), palla:[H.ball.x,H.ball.y,H.ball.z,H.ball.state] };
  });
  await page.waitForFunction(()=>{
    window.avanzaImmaginiPregara(1,true);
    return window.__pallanuoto.ambiente().folla?.tifoserie?.length===2;
  },null,{polling:100,timeout:60000});
  assert.deepEqual(await page.evaluate(()=>window.__pallanuoto.ambiente().folla.tifoserie.map(f=>f.codice)),['ITA','HUN']);
  const prima=await partita(), misure=[];
  let inizio=0;
  for (const [indice, fase] of FASI_PREGARA.entries()) {
    if(indice>0 && fase.fase!=='linea'){
      const transizione=await page.evaluate(inizio=>{
        const H=window.__pallanuoto;
        while(H.pregara.stato().secondi<inizio-.14)window.avanzaImmaginiPregara(1);
        // Il fotogramma uscente viene dal vero WebGL come nella partita.
        while(H.pregara.stato().secondi<inizio+.14)window.avanzaImmaginiPregara(1,true);
        const foto=document.getElementById('pregaraRaccordo'), velo=document.getElementById('pregaraVelatura');
        const attivo=foto.hidden?velo:foto;
        const pixel=foto.hidden?null:foto.getContext('2d').getImageData(foto.width>>1,foto.height>>1,1,1).data;
        return {id:attivo.id,visibile:!attivo.hidden,opacita:+attivo.style.opacity,pixel:pixel?Array.from(pixel):null};
      },inizio);
      assert.equal(transizione.id,['tuffo','presentazione','cinque','rientro','cerchio'].includes(fase.fase)?'pregaraVelatura':'pregaraRaccordo');
      assert.ok(transizione.visibile && transizione.opacita>0 && transizione.opacita<1);
      if(transizione.pixel)assert.ok(transizione.pixel[3]>0 && transizione.pixel.slice(0,3).some(c=>c>0));
    }
    const target=inizio+fase.durata*.5;
    const dato=await page.evaluate(target=>{
      const H=window.__pallanuoto;
      for(let i=0;H.pregara.stato()?.secondi<target&&i<640;i++)window.avanzaImmaginiPregara(1);
      window.avanzaImmaginiPregara(1,true);
      const fase=H.pregara.stato()?.fase, info=H.renderer.info.render;
      let root=H.ball3d; while(root.parent)root=root.parent;
      const attori=root.getObjectByName('Pregara').children.filter(o=>o.userData.pregaraNumero&&o.visible);
      if(fase==='acqua'||fase==='cerchio'){
        const menischi=root.getObjectByName('Contatti d’acqua · pregara'),scie=root.getObjectByName('Scie e impatti · pregara');
        if(!menischi?.visible || menischi.material!==H.effetti.contatti.material || scie?.material!==H.effetti.schiuma.material)
          throw Error('Spalle e scie devono seguire la superficie animata della vasca');
        if(fase==='acqua' && !scie.count)throw Error('Mancano le increspature nello scatto e nel palleggio');
        const busti=attori.map(g=>{
          const bacino=g.getObjectByName('pelvis').getWorldPosition(H.camera.position.clone());
          const testa=g.getObjectByName('head').getWorldPosition(H.camera.position.clone());
          return {bacino,asse:testa.sub(bacino)};
        });
        const m=menischi.instanceMatrix.array,punto=H.camera.position.clone(),scarto=punto.clone();
        for(let i=0;i<menischi.count;i++){
          const k=16*i;
          punto.set(m[k+12],0,m[k+14]);
          const tocca=busti.some(({bacino,asse})=>{
            scarto.subVectors(punto,bacino);
            const fra=Math.max(0,Math.min(1,scarto.dot(asse)/asse.lengthSq()));
            return scarto.addScaledVector(asse,-fra).length()<.13;
          });
          if(Math.abs(m[k+13]-.016)>.002 || !tocca)
            throw Error('Un contatto affiora lontano dal busto o dalla superficie');
        }
      }
      let primiPiani=0;
      const panca=root.getObjectByName('Riserve 0 primo piano');
      const vestiti=attori.filter(o=>{
        const abito=o.getObjectByName('Accappatoio di rappresentanza');
        if(!abito?.visible)return false;
        const corpo=abito.parent.children.find(m=>m!==abito&&m.isSkinnedMesh);
        if(!corpo || abito.skeleton!==corpo.skeleton)throw Error('La veste deve usare le ossa del giocatore');
        if(corpo.geometry.userData.altaDefinizione && abito.geometry.index.count/3===2884){
          if(!panca || abito.material.map!==panca.material.map || abito.material.normalMap!==panca.material.normalMap ||
            abito.material.roughnessMap!==panca.material.roughnessMap || abito.material.map.image.width<1024)
            throw Error('Nel primo piano devono esserci le stesse mappe Rodin della panchina');
          primiPiani++;
        }
        return true;
      });
      if(['rientro','cerchio','linea'].includes(fase)){
        const titolari=new Set(H.teams.flatMap(t=>t.players.map(p=>'Pregara · '+(p.scheda.nome||p.num))));
        if(!root.getObjectByName('Panchine delle nazionali')?.visible || attori.some(g=>!titolari.has(g.name)))
          throw Error('Riserve e titolari si sovrappongono tra rientro e contesa');
      }
      const grafica=document.getElementById('pregaraGrafica'), rett=grafica.getBoundingClientRect();
      if(!grafica.hidden){
        if(rett.left<0 || rett.right>innerWidth || rett.top<0 || rett.bottom>innerHeight || grafica.scrollWidth>grafica.clientWidth+1)
          throw Error('Cartello fuori dal campo visibile '+fase);
      }
      return {fase,stato:H.game.state,chiamate:info.calls,triangoli:info.triangles,
        visibili:attori.length,accappatoi:vestiti.length,primiPiani,
        cartello:grafica.hidden ? null : grafica.dataset.tipo,testo:grafica.hidden ? '' : grafica.textContent,
        saltoVisibile:!document.getElementById('pregaraTV').hidden,
        nomi:fase==='presentazione'?document.querySelectorAll('#pregaraFormazione li').length:0};
    },target);
    assert.equal(dato.stato,'pregara');
    assert.equal(dato.fase,fase.fase);
    assert.ok(dato.saltoVisibile&&dato.chiamate>0&&dato.triangoli>0);
    if(fase.fase==='tribuna'){
      assert.equal(dato.cartello,'apertura');
      const squadre=await page.evaluate(()=>window.__pallanuoto.teams.map(t=>t.name));
      for(const nome of squadre)assert.ok(dato.testo.includes(nome));
    }
    if(fase.fase==='ingresso' || fase.fase==='secco')assert.ok(dato.cartello && dato.testo,'scheda della gara leggibile anche a telecronaca spenta');
    if(['tuffo','acqua','cinque','linea'].includes(fase.fase))assert.equal(dato.cartello,null);
    assert.ok(!/valutazioni di gioco|scala 100|valori delle formazioni/i.test(dato.testo),'Solo informazioni sportive nei cartelli');
    if(fase.fase==='secco'){
      assert.equal(dato.cartello,'marcatori','I marcatori delle due nazionali vengono da una competizione documentata');
      assert.ok(dato.testo.includes('2025') || dato.testo.includes('2026'));
    }
    if(['ingresso','presentazione','cinque'].includes(fase.fase)){
      assert.ok(dato.visibili>0);
      assert.equal(dato.accappatoi,dato.visibili,'Tutti i convocati in quadro vestono l’accappatoio in '+fase.fase);
    }
    if(fase.fase==='presentazione')assert.equal(dato.nomi,7);
    if(fase.fase==='cinque'||fase.fase==='presentazione')assert.ok(dato.primiPiani>0,'corpo HD con veste da primo piano durante '+fase.fase);
    assert.ok(dato.chiamate<100 && dato.triangoli<150000,'budget mobile in '+fase.fase);
    if(['tuffo','rientro','acqua','cerchio','linea'].includes(fase.fase))assert.equal(dato.accappatoi,0);
    assert.ok(await page.locator('#pregaraRaccordo').isHidden() && await page.locator('#pregaraVelatura').isHidden());
    misure.push(dato);
    if(foto) {
      const scatto=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:85,fromSurface:true});
      writeFileSync(join(foto,String(indice+1).padStart(2,'0')+'-'+fase.fase+'.jpg'),Buffer.from(scatto.data,'base64'));
    }
    if(fase.fase==='acqua'){
      const volo=await page.evaluate(({inizio,gol,raggio,GW,GH})=>{
        const H=window.__pallanuoto;
        let root=H.ball3d;while(root.parent)root=root.parent;
        const palloni=root.getObjectByName('Palloni delle stazioni di riscaldamento');
        const matrice=palloni.matrix.clone(),p=H.camera.position.clone(),risultato={urto:null,prima:null,dopo:null,ricaduta:null,fermo:null,tiroVisibile:true};
        const momenti={prima:gol.contatto-.05,urto:gol.contatto,dopo:gol.contatto+.05,ricaduta:gol.acqua+.04,fermo:2.6};
        while(H.pregara.stato().secondi<inizio+gol.rilascio+2.7){
          const eta=H.pregara.stato().secondi-inizio-gol.rilascio;
          window.avanzaImmaginiPregara(1,false,eta>-.11&&eta<gol.rete+.08?5:50);
          if(eta>=0&&eta<gol.acqua&&!document.getElementById('pregaraGrafica').hidden)risultato.tiroVisibile=false;
          palloni.getMatrixAt(1,matrice);p.setFromMatrixPosition(matrice);
          for(const [fase,t] of Object.entries(momenti)){
            const scarto=Math.abs(eta-t);
            if(!risultato[fase]||scarto<risultato[fase].scarto){
              const davanti=Math.max(0,Math.abs(Math.abs(p.x)-gol.lineaPorta)-.04);
              risultato[fase]={x:Math.abs(p.x),y:p.y,z:p.z,scarto,
                dalPalo:Math.hypot(davanti,GW+p.z)-raggio,dallaTraversa:Math.hypot(davanti,GH-p.y)-raggio};
            }
          }
        }
        return risultato;
      },{inizio,gol:GOL_PREGARA,raggio:raggioVistaPalla,GW,GH});
      assert.ok(Math.max(Math.abs(volo.urto.dalPalo), Math.abs(volo.urto.dallaTraversa))<.035,'Il pallone disegnato tocca l’incrocio');
      assert.ok(volo.prima.z>volo.urto.z&&volo.dopo.z>volo.urto.z&&volo.dopo.y<volo.urto.y,'Deviazione del pallone verso la rete');
      assert.ok(volo.dopo.x>GOL_PREGARA.lineaPorta&&volo.ricaduta.x>volo.dopo.x,'Ingresso del pallone nella porta reale');
      assert.ok(volo.ricaduta.y<.15&&volo.fermo.y<.15&&Math.abs(volo.ricaduta.x-volo.fermo.x)<.015&&Math.abs(volo.ricaduta.z-volo.fermo.z)<.015,'Palla ferma in rete fino alla chiusura del piano');
      assert.ok(volo.tiroVisibile,'Il cartello lascia vedere tiro e gol');
    }
    inizio+=fase.durata;
  }
  assert.equal(inizio,DURATA_PREGARA);
  assert.deepEqual(await partita(),prima,'La preparazione lascia fermi il punteggio, la formazione e il cronometro');
  const ultimaCamera=await page.evaluate(()=>{
    const H=window.__pallanuoto,render=H.renderer.render;
    let ultimo;
    // Fotogramma realmente presentato, prima che la scena cinematografica
    // restituisca la camera al ciclo di disegno del conto alla rovescia.
    H.renderer.render=(scena,cam)=>{
      const visibili=scena.getObjectByName('Pregara').children.filter(g=>g.userData.pregaraNumero&&g.visible);
      ultimo={pos:cam.position.toArray(),rot:cam.quaternion.toArray(),fov:cam.fov,
        atleti:visibili.map(g=>({nome:g.name,numero:g.userData.pregaraNumero,x:g.position.x,z:g.position.z}))};
    };
    try{for(let i=0;H.pregara.stato()&&i<70;i++)window.avanzaImmaginiPregara(1,true);}
    finally{H.renderer.render=render;}
    return ultimo;
  });
  assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'countdown');
  assert.deepEqual(await partita(),prima);
  assert.ok(ultimaCamera.atleti.length>=7,'Il campo largo include i titolari prima del passaggio alla partita');
  const primaCamera=await page.evaluate(visibili=>{
    window.avanzaImmaginiPregara(1);
    const H=window.__pallanuoto, cam=H.camera;
    for(const g of visibili){
      const presente=H.allPlayers.some(p=>p.mesh.g.visible && g.numero===p.num &&
        g.nome==='Pregara · '+(p.scheda.nome||p.num) && Math.hypot(g.x-p.mesh.g.position.x,g.z-p.mesh.g.position.z)<.025);
      if(!presente)throw Error('La calotta cambia posizione al conto alla rovescia: '+g.nome);
    }
    return {pos:cam.position.toArray(),rot:cam.quaternion.toArray(),fov:cam.fov};
  },ultimaCamera.atleti);
  const distanza=Math.hypot(...primaCamera.pos.map((v,i)=>v-ultimaCamera.pos[i]));
  const angolo=2*Math.acos(Math.min(1,Math.abs(primaCamera.rot.reduce((s,v,i)=>s+v*ultimaCamera.rot[i],0))));
  assert.ok(distanza<.1&&angolo<.01&&Math.abs(primaCamera.fov-ultimaCamera.fov)<.08,
    `Al passaggio alla contesa la camera è saltata di ${distanza.toFixed(2)} m e ${angolo.toFixed(3)} rad`);
  await verificaCameraAlVia();
  await esci(); await impostazioni();
  await page.evaluate(()=>window.__pallanuoto.imposta('visuale','regia'));
  await clic('#giocaConPregara'); await clic('#pregaraSalta');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'countdown');
  await verificaCameraAlVia('regia');
  await esci(); await impostazioni();
  await page.evaluate(()=>{
    window.__pallanuoto.imposta('visuale','tv');
    window.__pallanuoto.scegliSquadre('RN09','CNA');
  });
  await clic('#goBtn');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'countdown');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.pregara.stato()),null);
  assert.deepEqual(await page.evaluate(()=>window.__pallanuoto.teams.map(t=>t.codice)),['RN09','CNA']);
  await verificaCameraAlVia();
  assert.deepEqual(errors,[]);
  assert.deepEqual(audio,[],'Con telecronaca spenta la presentazione non scarica voci');
  if(foto)writeFileSync(join(foto,'misure.json'),JSON.stringify(misure,null,2)+'\n');
  console.log('PASS prepartita: dieci fasi, rose, cronometri, salto e avvio diretto.',JSON.stringify(misure));
} finally { await browser.close(); await server.httpServer.close(); }
