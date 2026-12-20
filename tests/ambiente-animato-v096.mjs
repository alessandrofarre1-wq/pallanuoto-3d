// Integrazione WebGL: asset caricati dal gioco, eventi veri di fallo/espulsione,
// notifiche dei segnali restanti, pausa e ritorno all'attesa. Non taratura IA.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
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
  applicaSquadre('ITA','CRO');
  const risultati=[];
  for(const [idx,direzione] of [[0,1],[1,-1],[0,-1]]){
   const t=H.teams[idx],altra=H.teams[1-idx];H.replay.interrompiReplay();
   Object.assign(H.game,{period:4,clock:19,state:'play'});t.dir=direzione;altra.dir=-direzione;t.score=altra.score=9;
   H.ball.shooter=t.players[2];H.regole.goalScored(t);
   const info=infoGolInDiretta(),ripresa=preparaReazionePanchina(info);
   if(!ripresa)throw Error('Manca la panchina per il gol del '+t.short);
   const posizioni=()=>[...H.camera.position.toArray(),...H.camera.quaternion.toArray(),H.camera.fov].join();
   const prima=posizioni(),r={codice:t.short,dir:t.dir,atteso:t.short==='ITA'?0x1374bd:t.costume,bandiera:t.profiloCostume.rettangolo,
    sbagliata:preparaReazionePanchina({...info,squadra:altra.short})===null};
   disegnaReazionePanchina(ripresa,.77,()=>{
    preparaPubblico(H.camera,600,stimacostoScena(scene,H.camera));H.renderer.info.reset();H.renderer.render(scene,H.camera);
    const batch=scene.getObjectByName('Riserve '+idx+' primo piano'),{uniforms}=H.renderer.properties.get(batch.material);
    const {triangles,calls}=H.renderer.info.render,m={morphTargetInfluences:[0,0,0]},pose=[];
    for(let i=0;i<batch.count;i++){batch.getMorphAt(i,m);pose.push([...m.morphTargetInfluences]);}
    Object.assign(r,{triangles,calls,pose,selezionata:H.ambiente().panchina.squadra,
     colore:uniforms.tessutoPanca.value.getHex(),toppa:uniforms.toppaPanca.value.toArray(),
     x:batch.instanceMatrix.array[12],posti:batch.count,riserve:ripresa.evento.posti.filter(Boolean).every(g=>t.rosa.includes(g)&&!g.inAcqua),
     foto:salvaFoto?H.renderer.domElement.toDataURL('image/png'):null});
   });
   r.ripristino=prima===posizioni()&&H.ambiente().panchina.squadra===null;
   risultati.push(r);
  }
  const t=H.teams[0],posti=Array(5).fill(null);aggiornaSeduti(posti,t);
  const iniziali=posti.slice();t.cambio={entra:iniziali[0]};aggiornaSeduti(posti,t,{visibile:true,num:iniziali[1].num});
  return {risultati,cambio:!posti.includes(iniziali[0])&&!posti.includes(iniziali[1])&&iniziali.slice(2).every((g,i)=>posti[i+2]===g)};
 },!!out);
 assert.ok(panche.cambio,'cambio volante, riserve e sedie occupate');
 for(const r of panche.risultati){
  assert.ok(r.sbagliata&&r.ripristino&&r.riserve);assert.equal(r.selezionata,r.codice);
  assert.equal(r.colore,r.atteso);assert.deepEqual(r.toppa,r.bandiera);assert.equal(Math.sign(r.x),-r.dir);
  assert.ok(r.posti>=3&&new Set(r.pose.map(p=>p.join())).size>=3,'reazioni sfalsate');assert.ok(r.calls<100&&r.triangles<150000,'limiti GPU');
  if(out)fs.writeFileSync(path.join(out,'panchina-'+r.codice+'-'+r.dir+'.png'),Buffer.from(r.foto.split(',')[1],'base64'));
  delete r.foto;console.log('Panchina',r.codice,'direzione',r.dir,r.posti,'riserve,',r.calls,'draw call,',r.triangles,'triangoli');
 }
 assert.deepEqual(errori,[],'nessun errore GLB/shader/JavaScript');
 if(out)fs.writeFileSync(path.join(out,'misure.json'),JSON.stringify({risultati,panche,errori},null,2)+'\n');
 console.log('PASS ambiente animato:6segnali in WebGL,2da regole vere, pausa, ritorno idle, fisica immutata; errori0.');
}finally{await browser.close();await server.close();}
