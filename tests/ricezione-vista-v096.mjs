// Ricezione alta da fermo: la mano deve accompagnare la presa e tornare pronta.
// Fixture del rig originale, distinta dalla presa fisica provata dai controlli.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(arg('root')||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const pg=await browser.newPage({viewport:{width:844,height:390}}),errors=[];pg.on('pageerror',e=>errors.push(e.message));
 await pg.addInitScript(()=>{window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};});
 await pg.goto(server.resolvedUrls.local[0]);await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:60000,polling:100});
 if(arg('foto'))await pg.evaluate(()=>{window.__fotoRichiesta=true;});
 const result=await pg.evaluate(async()=>{
  const H=window.__pallanuoto,{updateRig}=await import('/src/grafica/pose.js'),{render}=await import('/src/grafica/render.js'),out=[];
  window.__fotoRicezione=[];
  const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  for(const fps of [30,60,120])for(const mano of ['D','S'])for(const dir of [1,-1])for(const latoArrivo of [1,-1]){
   const dt=1/fps,varianti=[];
   for(const riceve of [false,true]){
    const t=H.teams[0],p=t.players[4],da=t.players[6];t.dir=dir;H.teams[1].dir=-dir;
    H.replay.interrompiReplay();Object.assign(H.game,{state:'play',time:98.5,period:1,clock:180,shot:28,possTeam:t,possT:98.5,penalty:null});H.fight.active=false;
    for(const q of H.allPlayers)Object.assign(q,{x:-9*dir,z:8,fx:q.team.dir,fz:0,vx:0,vz:0,act:null,cut:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,contactT:0,excluded:false,uscendo:false,J:null,palmi:null,giuntiVista:null,bracciaVista:null,spina:null,pesca:null,fintaPronto:0});
    Object.assign(p,{x:5*dir,z:0,fx:-dir,fz:0,mano,scheda:{...p.scheda}});      // di spalle alla porta: chi la guarda prende la palla come nel video (v1.90, tests/palla-video-v190.mjs)
    Object.assign(da,{x:p.x-3*dir,z:latoArrivo*3});
    H.regole.giveBall(p);H.__setCtrl(p);p.ricevutoPassaggio=false;H.ball.raccordoPresa=null;
    for(let n=0;n<fps*1.5;n++){H.game.time+=dt;updateRig(p,dt,H.game.time);}
    p.ricevutoT=H.game.time;p.ricevutoPassaggio=riceve;p.daChi=da;
    const traccia=[];let ultimo=null,maxPasso=0;
    for(let n=0;n<=Math.round(fps*.6);n++){
     if(n)H.game.time+=dt;updateRig(p,dt,H.game.time);
     const h=p.giuntiVista[mano==='D'?'hR':'hL'].slice();
     if(ultimo)maxPasso=Math.max(maxPasso,dist(h,ultimo));ultimo=h;
     traccia.push({h,fisica:{J:structuredClone(p.J),ballW:p.ballW?.slice()}});
     if(window.__fotoRichiesta&&riceve&&fps===60&&mano==='D'&&dir===1&&latoArrivo===1&&[0,3,6,12,24].includes(n)){
      for(const q of H.allPlayers)q.mesh.g.visible=q===p;
      H.vista={pos:[p.x+1.8,1.2,2.7],look:[p.x,.25,0],fov:40};render(0,H.game.time*1000);
      window.__fotoRicezione.push({n,png:H.renderer.domElement.toDataURL('image/png')});
     }
    }
    varianti.push({maxPasso,traccia});
   }
   const [attesa,presa]=varianti,delta=presa.traccia.map((v,i)=>dist(v.h,attesa.traccia[i].h));
   out.push({fps,mano,dir,latoArrivo,picco:Math.max(...delta),finale:delta.at(-1),maxPasso:presa.maxPasso,
    fisica:presa.traccia.map(v=>v.fisica),ok:Math.max(...delta)>.025&&Math.max(...delta)<.16&&delta.at(-1)<.015&&presa.maxPasso*fps<2.8});
  }
  return out;
 });
 for(const r of result){r.fisicaSHA256=createHash('sha256').update(JSON.stringify(r.fisica)).digest('hex');delete r.fisica;}
 // Prima del contatto il mancino deve già offrire la sinistra. Il test di
 // accompagnamento sopra partirebbe troppo tardi per vedere un cambio di mano.
 const invito=await pg.evaluate(async()=>{
  const H=window.__pallanuoto,{updateRig}=await import('/src/grafica/pose.js'),out=[];
  const p=H.teams[0].players[4];
  for(const dir of [1,-1])for(const mano of ['D','S']){
   Object.assign(p,{mano,fx:dir,fz:0,x:0,z:0,oriz:0,J:null,bracciaVista:null,giuntiVista:null,ricevutoPassaggio:false});
   Object.assign(H.ball,{holder:null,kind:'pass',state:'flight',target:p,vx:-7*dir,vz:0,y:.50});
   for(let i=0;i<36;i++){
    H.game.time+=1/60;H.ball.x=(4.4-i*7/60)*dir;H.ball.z=(mano==='D'?1:-1)*dir*.22;
    updateRig(p,1/60,H.game.time);
   }
   const v=p.giuntiVista,dislivello=v.hR[1]-v.hL[1];
   out.push({mano,dir,alta:dislivello*(mano==='D'?1:-1)});
  }
  return out;
 });
 assert.ok(invito.every(p=>p.alta>.1),'il destinatario offre la mano di presa già sul passaggio in volo: '+JSON.stringify(invito));
 // A parità di fase, il verso della remata della mano libera deve cambiare
 // quando si inverte lo scivolamento. Verifica sia chi offre l'appoggio sia
 // chi ha appena ricevuto, misurando nel sistema del corpo.
 const remate=await pg.evaluate(async()=>{
  const H=window.__pallanuoto,{updateRig}=await import('/src/grafica/pose.js');
  const p=H.teams[0].players[4],da=H.teams[0].players[3],prove=[];
  Object.assign(H.game,{state:'play',penalty:null});H.fight.active=false;
  for(const dir of [1,-1])for(const mano of ['D','S'])for(const possesso of [false,true]){
   const sf=mano==='S'?'R':'L',campioni=[];
   for(const lato of [-1,1]){
    Object.assign(da,{x:2*dir,z:2*dir});
    Object.assign(p,{mano,fx:dir,fz:0,x:0,z:0,vx:0,vz:lato*dir,oriz:0,orizPrec:0,phase:0,act:null,
     cut:null,charging:false,chargeT:0,contactT:0,pesca:null,ricevutoPassaggio:false,J:null,bracciaVista:null,
     giuntiVista:null,palmi:null,spina:null,testaGiro:0});
    Object.assign(H.ball,{holder:possesso?p:da,state:'held',kind:null,raccordoPresa:null});
    const esercizio=[];
    for(let i=0;i<80;i++){
     H.game.time=300+i/60;updateRig(p,1/60,H.game.time);
     const v=p.giuntiVista;
     esercizio.push(v['h'+sf][2]-v['s'+sf][2]);
    }
    campioni.push(esercizio);
   }
   const apertura=Math.max(...campioni[0].slice(25).map((v,i)=>Math.abs(v-campioni[1][i+25])));
   prove.push({dir,mano,possesso,apertura});
  }
  return prove;
 });
 assert.ok(remate.every(r=>r.apertura>.12),'la mano libera sposta acqua nel verso dello scivolamento: '+JSON.stringify(remate));
 const foto=await pg.evaluate(()=>window.__fotoRicezione);
 if(arg('foto')){fs.mkdirSync(arg('foto'),{recursive:true});for(const f of foto)fs.writeFileSync(path.join(arg('foto'),'ricezione-'+f.n+'.png'),Buffer.from(f.png.split(',')[1],'base64'));}
 const report={scene:result,invito,remate,errori:errors};
 if(arg('confronta')){const prima=JSON.parse(fs.readFileSync(arg('confronta'),'utf8'));report.fisicaInvariata=result.every((r,i)=>r.fisicaSHA256===prima.scene[i].fisicaSHA256);assert.ok(report.fisicaInvariata,'J/ballW della ricezione devono restare identici');}
 if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({scene:result.length,conformi:result.filter(r=>r.ok).length,piccoMassimo:Math.max(...result.map(r=>r.picco)),passoMax:Math.max(...result.map(r=>r.maxPasso*r.fps)),fisicaInvariata:report.fisicaInvariata,errori:errors}));
 if(!process.argv.includes('--diagnosi')){assert.deepEqual(errors,[]);assert.ok(result.every(r=>r.ok),'accompagnamento visibile, breve e continuo della presa');}
}finally{await browser.close();await server.close();}
