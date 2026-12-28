// Integrazione WebGL: asset caricati dal gioco, eventi veri di fallo/espulsione,
// notifiche dei segnali restanti, pausa e ritorno all'attesa. Non taratura IA.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {NodeIO} from '@gltf-transform/core';
import {chromium} from 'playwright';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// Il primo piano deve mantenere anche il dettaglio del modello che gioca in acqua.
const io=new NodeIO();
const [campo,panchina]=await Promise.all(['src/grafica/modelli/pallanuotista.glb','public/modelli/panchina-atleta.glb'].map(f=>io.read(path.join(root,f))));
const originale=campo.getRoot().listMeshes()[0].listPrimitives()[0];
const riserva=panchina.getRoot().listMeshes().find(m=>m.getName()==='atleta_vicino').listPrimitives()[0];
assert.deepEqual(riserva.getIndices().getArray(),originale.getIndices().getArray(),'Triangoli del pallanuotista in primo piano');
for(const k of ['TEXCOORD_0','_BOCCA','_ZONA','_NUMERO']){
  assert.deepEqual(riserva.getAttribute(k).getArray(),originale.getAttribute(k).getArray(),k+' del pallanuotista in primo piano');
}
const veste=panchina.getRoot().listMeshes().find(m=>m.getName()==='veste_vicina').listPrimitives()[0].getMaterial();
assert.ok(veste.getBaseColorTexture()&&veste.getNormalTexture()&&veste.getMetallicRoughnessTexture(),
  'Albedo, rilievo e rugosità del tessuto Fal presenti in primo piano');
const out=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);
if(out)fs.mkdirSync(out,{recursive:true});
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({executablePath:fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const pg=await browser.newPage({viewport:{width:1000,height:600}}),errori=[];
 pg.on('pageerror',e=>errori.push(e.message));pg.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
 await pg.addInitScript(()=>{window.requestAnimationFrame=()=>1;});await pg.goto(server.resolvedUrls.local[0]);
 await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:60000,polling:100});
 await pg.evaluate(()=>{document.getElementById('menu').style.display='none';const H=window.__pallanuoto;H.game.state='play';H.game.time=30;H.game.possT=30;H.game.possTeam=H.teams[0];H.vista={pos:[3,1.7,-9.6],look:[0,1.3,-13.55],fov:42};});
 const risultati=[];
 for(const [evento,clip] of [['fallo','signal_foul'],['espulsione','signal_exclusion'],['rigore','signal_penalty'],['giallo','signal_card_yellow'],['inizio','signal_goal_start'],['gol','signal_goal_start']]){
  const r=await pg.evaluate(async evento=>{
   const H=window.__pallanuoto,{render}=await import('/src/grafica/render.js');
   H.replay.interrompiReplay();H.game.state='play';const c=H.teams[0].players[2],d=H.teams[1].players[2];
   c.x=0;c.z=0;d.x=1;d.z=0;d.excluded=false;H.regole.giveBall(c);
   if(evento==='fallo')H.regole.foul(d,c);
   else if(evento==='espulsione')H.regole.exclude(d,c,'scena integrazione');
   else if(evento==='rigore')H.cronaca.annuncia('rigore','Rigore per '+c.team.short,{p:c});
   else if(evento==='giallo')H.cronaca.annuncia('info','Cartellino giallo',{squadra:c.team});
   else if(evento==='inizio')H.cronaca.annuncia('ripresa','Via!',{});
   else H.cronaca.annuncia('gol','Gol',{p:c,squadra:c.team});
   const prima=JSON.stringify([H.game.time,H.game.clock,H.game.state,H.allPlayers.map(p=>[p.x,p.z,p.stamina])]);
   const disegna=H.renderer.render;H.renderer.render=()=>{};
   for(let i=0;i<36;i++)render(1/60,1000+i*1000/60);
   H.renderer.render=disegna;render(0,1600);
   const foto=H.renderer.domElement.toDataURL('image/png'),durante=H.ambiente();
   const dopo=JSON.stringify([H.game.time,H.game.clock,H.game.state,H.allPlayers.map(p=>[p.x,p.z,p.stamina])]);
   H.renderer.render=()=>{};H.game.state='paused';const ferma=H.ambiente();render(.2,2000);const pausa=H.ambiente();
   H.game.state='stop';for(let i=0;i<150;i++)render(1/60,2100+i*1000/60);
   H.renderer.render=disegna;
   return {durante,pausaFerma:JSON.stringify(ferma)===JSON.stringify(pausa),fisicaInvariata:prima===dopo,dopo:H.ambiente(),foto};
  },evento);
  assert.equal(r.durante.arbitro.clip,clip,evento);assert.equal(r.pausaFerma,true,'pausa '+evento);assert.equal(r.fisicaInvariata,true,'solo grafica '+evento);
  assert.equal(r.dopo.arbitro.clip,'idle_watch','fine segnale '+evento);
  assert.equal(r.durante.arbitro.y,.3);assert.equal(r.durante.arbitro.z,-13.55);assert.equal(r.durante.arbitro.ossa,23);
  if(evento==='gol')assert.equal(r.durante.folla.evento,3);if(evento==='inizio')assert.equal(r.durante.folla.evento,4);
  if(out)fs.writeFileSync(path.join(out,evento+'.png'),Buffer.from(r.foto.split(',')[1],'base64'));delete r.foto;risultati.push({evento,...r});
 }
 // Riserve della rosa e accappatoi nazionali nelle due direzioni di attacco.
 const panche=await pg.evaluate(async salvaFoto=>{
  const H=window.__pallanuoto,{scene}=await import('/src/grafica/scena.js');
  const {applicaSquadre}=await import('/src/giocatori.js'),{infoGolInDiretta}=await import('/src/replay.js');
  const {preparaReazionePanchina,disegnaReazionePanchina}=await import('/src/grafica/panchina-replay.js');
  const {preparaPubblico}=await import('/src/grafica/ambiente-animato.js'),{stimacostoScena}=await import('/src/grafica/limiti-disegno.js');
  const {aggiornaSeduti}=await import('/src/grafica/riserve-panchina.js');
  const {chiediCambio,aggiornaPanchina}=await import('/src/panchina.js');
  applicaSquadre('ITA','CRO');
  // Vestire una riserva aggiunge soltanto l'indumento. A ogni fotogramma
  // il corpo, dal collo alle dita, deve deformarsi esattamente come in costume.
  for(const vista of ['primo piano','campo']){
    const corpo=scene.getObjectByName('Riserve 0 '+vista+' costume').geometry;
    const vestito=scene.getObjectByName('Riserve 0 '+vista).geometry;
    const stessaSuperficie=(a,b)=>a.itemSize===b.itemSize&&a.count<=b.count&&a.array.every((n,i)=>n===b.array[i]);
    const verifica=(ok,dettaglio)=>{if(!ok)throw Error('Atleta in accappatoio, '+vista+': '+dettaglio);};
    for(const [k,a] of Object.entries(corpo.attributes)){
      if(!a.isInstancedBufferAttribute)verifica(stessaSuperficie(a,vestito.attributes[k]),k+' del corpo');
    }
    for(const [k,pose] of Object.entries(corpo.morphAttributes)){
      verifica(pose.length===vestito.morphAttributes[k].length,'numero di pose '+k);
      pose.forEach((a,i)=>verifica(stessaSuperficie(a,vestito.morphAttributes[k][i]),k+' nella posa '+i));
    }
    verifica(stessaSuperficie(corpo.index,vestito.index),'triangoli del pallanuotista');
    const aggiunti=vestito.index.array.subarray(corpo.index.count);
    verifica(aggiunti.length>0&&aggiunti.every(i=>i>=corpo.attributes.position.count),'soltanto stoffa oltre il corpo originale');
  }
  let riservaPerCambio;
  const risultati=[];
  for(const [idx,direzione] of [[0,1],[1,-1],[0,-1]]){
   // Invertiamo le porte con una nuova rosa e il secondo portiere sul
   // primo posto disponibile, così si vede anche la sua calotta rossa.
   if(idx===0&&direzione===-1){
     applicaSquadre('ITA','CRO');
     const rosa=H.teams[0].rosa,riserva=rosa.find(g=>!g.inAcqua&&g.ruolo===0);
     if(!riserva)throw Error('Manca il secondo portiere della rosa');
     rosa.splice(rosa.indexOf(riserva),1);rosa.unshift(riserva);
   }
   const t=H.teams[idx],altra=H.teams[1-idx];H.replay.interrompiReplay();
   Object.assign(H.game,{period:4,clock:19,state:'play'});t.dir=direzione;altra.dir=-direzione;t.score=altra.score=9;
   H.ball.shooter=t.players[2];H.regole.goalScored(t);
   const info=infoGolInDiretta(),ripresa=preparaReazionePanchina(info);
   if(!ripresa)throw Error('Manca la panchina per il gol del '+t.short);
   const posizioni=()=>[...H.camera.position.toArray(),...H.camera.quaternion.toArray(),H.camera.fov].join();
   const prima=posizioni(),r={codice:t.short,dir:t.dir,atteso:t.short==='ITA'?0x1374bd:t.costume,bandiera:t.profiloCostume.rettangolo,
    sbagliata:preparaReazionePanchina({...info,squadra:altra.short})===null};
   if(!risultati.length){
    // Quasi un fotogramma ogni 50 ms della regia. I pesi letti dal vero
    // lotto per ogni numero includono chi applaude e chi rimane seduto.
    r.reazioni=[];
    for(let frame=0;frame<=27;frame++){
     disegnaReazionePanchina(ripresa,frame/27,()=>{
      preparaPubblico(H.camera,600,stimacostoScena(scene,H.camera));
      const forme=new Map();
      for(const suffisso of ['',' costume']){
       const mesh=scene.getObjectByName('Riserve '+idx+' primo piano'+suffisso);
       const numeri=mesh.geometry.attributes.tonoNumero;
       for(let i=0;i<mesh.count;i++){
        const m={morphTargetInfluences:new Array(mesh.geometry.morphAttributes.position.length).fill(0)};
        mesh.getMorphAt(i,m);forme.set(Math.abs(numeri.getW(i)),m.morphTargetInfluences);
       }
      }
      r.reazioni.push(ripresa.evento.posti.map(g=>forme.get(g.num)));
     });
    }
   }
   disegnaReazionePanchina(ripresa,.77,()=>{
    preparaPubblico(H.camera,600,stimacostoScena(scene,H.camera));H.renderer.info.reset();H.renderer.render(scene,H.camera);
    const batch=scene.getObjectByName('Riserve '+idx+' primo piano');
    const costume=scene.getObjectByName('Riserve '+idx+' primo piano costume');
    const {uniforms}=H.renderer.properties.get(batch.material);
    const {triangles,calls}=H.renderer.info.render,pose=[],numeriDisegnati=[];
    for(const gruppo of [batch,costume]){
      if(!gruppo?.visible)continue;
      const valori=gruppo.geometry.getAttribute('tonoNumero'),u=H.renderer.properties.get(gruppo.material).uniforms;
      const m={morphTargetInfluences:new Array(gruppo.geometry.morphAttributes.position.length).fill(0)};
      for(let i=0;i<gruppo.count;i++){
        gruppo.getMorphAt(i,m);pose.push([...m.morphTargetInfluences]);
        const numero=valori.getW(i);
        if(idx===0 && numero>0){
          // Confrontiamo i valori realmente consegnati al lotto, inclusa
          // la tinta dell'arcata che può differire dalla barba.
          riservaPerCambio={numero,fisico:[...u.fisici.value.slice(3*i,3*i+3)],
            tinta:[...u.tinteSopracciglia.value.slice(3*i,3*i+3)]};
        }
        numeriDisegnati.push({numero:Math.abs(numero),portiere:numero<0,colore:(numero<0?u.calottaPortierePanca:u.calottaPanca).value.getHex()});
      }
    }
    const panca=H.ambiente().panchina,atleti=panca.atleti[idx];
    const persone=atleti.map(a=>{
      const g=ripresa.evento.posti[a.posto];
      return {numero:a.numero,atteso:g.num,portiere:a.portiere,ruolo:g.ruolo,abito:a.abito,dettaglio:a.dettaglio,
        calotta:a.coloreCalotta,calottaAttesa:g.ruolo===0?0xd62828:t.calottina.cal};
    });
    Object.assign(r,{triangles,calls,pose,persone,numeriDisegnati,selezionata:panca.squadra,
     colore:uniforms.tessutoPanca.value.getHex(),toppa:uniforms.toppaPanca.value.toArray(),
     x:batch.instanceMatrix.array[12],posti:pose.length,accappatoi:batch.count,costumi:costume?.count??0,
     riserve:ripresa.evento.posti.filter(Boolean).every(g=>t.rosa.includes(g)&&!g.inAcqua),
     foto:salvaFoto?H.renderer.domElement.toDataURL('image/png'):null});
   });
   r.ripristino=prima===posizioni()&&H.ambiente().panchina.squadra===null;
   risultati.push(r);
  }
  const t=H.teams[0],g=t.rosa.find(g=>g.num===riservaPerCambio.numero),p=t.players.find(p=>!p.isGK);
  if(!chiediCambio(t,p,g,true))throw Error('Cambio della riserva appena inquadrata');
  aggiornaPanchina(0,true);
  const coerente=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-6);
  if(p.scheda!==g||!coerente(riservaPerCambio.fisico,p.mesh.corpo.u.uFisicoAtleta.value.toArray())||
    !coerente(riservaPerCambio.tinta,p.mesh.corpo.u.uTintaSopracciglia.value.toArray()))
    throw Error('Tinta delle sopracciglia o corporatura cambiate passando dalla panchina al campo');
  const posti=Array(5).fill(null);aggiornaSeduti(posti,t);
  const iniziali=posti.slice();t.cambio={entra:iniziali[0]};aggiornaSeduti(posti,t,{visibile:true,num:iniziali[1].num});
  return {risultati,cambio:!posti.includes(iniziali[0])&&!posti.includes(iniziali[1])&&iniziali.slice(2).every((g,i)=>posti[i+2]===g)};
 },!!out);
 assert.ok(panche.cambio,'cambio volante, riserve e sedie occupate');
 assert.ok(panche.risultati.some(r=>r.numeriDisegnati.some(g=>g.portiere)),'secondo portiere inquadrato con la calotta rossa');
 const gesti=panche.risultati[0].reazioni;
 const pugno=gesti.map(p=>p[1]),seduto=gesti.map(p=>p[4]);
 assert.ok(pugno.every(p=>p.length===5&&p[0]===0&&p[1]===0),'chi alza il pugno non batte le mani');
 assert.ok(pugno[0][3]>.15&&pugno[0][2]===0,'la mano si chiude mentre il compagno si leva');
 const apice=pugno.findIndex(p=>p[2]>.99);
 assert.ok(apice>0&&apice<pugno.length/2,'slancio fino alla tempia nella prima metà della ripresa');
 assert.ok(pugno.slice(apice+2).every((p,i)=>p[2]<=pugno[apice+i+1][2]),'il pugno scende in un solo gesto');
 assert.ok(pugno.at(-1)[3]>.75,'il gomito ritorna al fianco entro la fine della ripresa');
 assert.ok(seduto.every(p=>p.slice(0,4).every(n=>n===0)),'resta a sedere per tutta la ripresa');
 assert.ok(Math.max(...seduto.map(p=>p[4]))>.9&&seduto.at(-1)[4]<.75,'partecipa da seduto e poi si rilassa');
 const contatti=[0,2,3].map(posto=>gesti.findIndex(p=>p[posto][1]>.95));
 assert.ok(contatti.every(i=>i>0)&&new Set(contatti).size===3,'ciascuno dei tre compagni applaude in un momento distinto');
 const centro=gesti.at(-1)[2];
 assert.ok(centro[0]+centro[1]<.8&&centro[4]>.1,'il compagno centrale comincia a risedersi');
 for(const r of panche.risultati){
  assert.ok(r.sbagliata&&r.ripristino&&r.riserve);assert.equal(r.selezionata,r.codice);
  assert.equal(r.colore,r.atteso);assert.deepEqual(r.toppa,r.bandiera);assert.equal(Math.sign(r.x),-r.dir);
  assert.ok(r.accappatoi>0&&r.costumi>0,'la ripresa mostra atleti con e senza accappatoio');
  assert.ok(r.persone.length>=r.posti,'ogni primo piano usa una riserva della rosa');
  assert.equal(new Set(r.persone.map(p=>p.numero)).size,r.persone.length,'nessuna calotta duplicata');
  for(const p of r.persone){
    assert.equal(p.numero,p.atteso,'numero del riservista sul posto ripreso');
    assert.equal(p.portiere,p.ruolo===0);assert.equal(p.calotta,p.calottaAttesa,'calotta da gara');
    assert.ok(['costume','accappatoio'].includes(p.abito));
  }
  for(const g of r.numeriDisegnati){
    const p=r.persone.find(p=>p.numero===g.numero&&p.dettaglio==='vicina');
    assert.ok(p,'numero letto dalla mesh realmente in primo piano');assert.equal(g.portiere,p.portiere);assert.equal(g.colore,p.calottaAttesa);
  }
  assert.ok(r.posti>=3&&new Set(r.pose.map(p=>p.join())).size>=3,'reazioni sfalsate');assert.ok(r.calls<100&&r.triangles<150000,'limiti GPU');
  if(out)fs.writeFileSync(path.join(out,'panchina-'+r.codice+'-'+r.dir+'.png'),Buffer.from(r.foto.split(',')[1],'base64'));
  delete r.foto;console.log('Panchina',r.codice,'direzione',r.dir,r.posti,'riserve,',r.calls,'draw call,',r.triangles,'triangoli');
 }
 assert.deepEqual(errori,[],'nessun errore GLB/shader/JavaScript');
 if(out)fs.writeFileSync(path.join(out,'misure.json'),JSON.stringify({risultati,panche,errori},null,2)+'\n');
 console.log('PASS ambiente animato:6segnali in WebGL,2da regole vere, pausa, ritorno idle, fisica immutata; errori0.');
}finally{await browser.close();await server.close();}
