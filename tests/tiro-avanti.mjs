// v1.49 TIRO IN AVANTI (Ale: «quando un giocatore tira il movimento del corpo non si deve chiudere né a destra né a sinistra, ma al
// massimo il corpo va in avanti») e TIRO AL VOLO A FIONDA («riceve già spostando il braccio dietro la linea delle spalle e poi scarica
// velocemente in porta»). Sul modello disegnato, dal rilascio a 0,8 s dopo, per tiro del computer, tiro di polso, torsione, tenuta di
// TIRO, tiro al volo e rigore (anche tirato da chi aveva già tirato in azione), destri e mancini verso entrambe le porte:
//  - spalle e anche non girano oltre il fronte verso il lato del braccio libero (misura nel mondo, rispetto al fronte al rilascio);
//  - la mano che tira non attraversa il corpo verso l'altra spalla.
// Il rigore (v2.74, richiesta di Ale: «fa ruotare il busto e le spalle chiudendo il movimento di tiro») ha i suoi limiti, `RIGORE`: le spalle chiudono fino a
// portare davanti quella del braccio che tira, come nel suo video, e non oltre. Tutti gli altri tiri restano in avanti.
// Nel tiro al volo ricevuto da un passaggio la mano arretra dietro la linea delle spalle e torna in avanti senza fermarsi.
// Prima della v1.49: torsione con spalle chiuse fino a 52° e mano 39 cm oltre il bacino; a fine rigore busto girato fino a 126°;
// tiro al volo con la mano al massimo 22 cm dietro le spalle, ferma per 4 fotogrammi.
// Opzione: --prima=<rev> usa i file di disegno di quella revisione (per vedere la differenza, senza verifiche).
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const prima=arg('prima');
const sost=prima?['src/grafica/tiro-plask-vista.js','src/grafica/pose.js'].map(f=>[path.join(root,f),execFileSync('git',['show',prima+':'+f],{cwd:root,encoding:'utf8'})]):[];
const SOGLIE={ spalle:6, anche:6, mano:-0.05, voloDietro:-0.35, voloFermo:2 }, RIGORE={ spalle:[55,85], anche:52, mano:-0.3 };
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:sost.length?[{name:'prima',enforce:'pre',load:id=>sost.find(([f])=>f===id)?.[1]??null}]:[]});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const errori=[]; page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{let s=106;window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};window.requestAnimationFrame=()=>1;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:60000});
  r=await page.evaluate(async()=>{
    const [S,P,A,R,F]=await Promise.all(['stato','grafica/pose','tiri','regole','fisica'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto; H.renderer.render=()=>{};
    const dt=1/60, giro=a=>Math.atan2(Math.sin(a),Math.cos(a)), deg=a=>a*180/Math.PI;
    const azzera=(t,dir)=>{ const o=S.teams[1-t.idx]; t.dir=dir; o.dir=-dir; S.fight.active=false;
      for(const q of S.allPlayers) Object.assign(q,{x:-8*dir+q.i*.4,z:q.team===t?-8:8,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,chargeT:0,
        oriz:0,orizPrec:0,phase:0,J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,excluded:false,uscendo:false,
        freeThrow:false,pressatoUntil:0,stunUntil:0,contactT:0,turnedUntil:0,pesca:null,pescaDi:null,ricevutoPassaggio:false,fintaPronto:0,fakeUntil:0,
        autobattuta:null,pressatoDa:null,voloPronto:false,scivolaAI:false}); };
    // ossa nel mondo: linea delle spalle e delle anche rispetto al fronte (positivo = chiude verso il braccio libero), mano rispetto al bacino
    const misura=(p,f0)=>{ p.mesh.g.updateWorldMatrix(true,true); const O=p.mesh.corpo.ossa, lm=p.mano==='S'?-1:1;
      const v=o=>{ const e=o.matrixWorld.elements; return [e[12],e[13],e[14]]; };
      const sd=v(O.bracD), ss=v(O.bracS), cd=v(O.cosciaD), cs=v(O.cosciaS), ba=v(O.bacino), mn=v(lm<0?O.manoS:O.manoD);
      const linea=(d,s)=>-lm*giro(Math.atan2(d[2]-s[2],d[0]-s[0])-Math.PI/2-f0);
      return { spalle:linea(sd,ss), anche:linea(cd,cs), mano:lm*((mn[0]-ba[0])*-p.fz+(mn[2]-ba[2])*p.fx),
        dietro:(mn[0]-(sd[0]+ss[0])/2)*p.fx+(mn[2]-(sd[2]+ss[2])/2)*p.fz }; };
    const scene=[{nome:'computer',kind:'shot',wind:.12},{nome:'polso',kind:'polso',wind:.04},{nome:'torsione',kind:'torsione',wind:.15},
      {nome:'tenuta di TIRO',kind:'shot',wind:0,tenuta:.7},{nome:'al volo',alVolo:true},{nome:'rigore dopo un tiro',kind:'shot',wind:.3,rigore:true}];
    const casi=[]; let numero=0;
    for(const sc of scene)for(const dir of [1,-1])for(const mano of ['D','S']){
      const t=S.teams[0]; azzera(t,dir);
      Object.assign(S.game,{state:'play',time:300+ ++numero*10,possT:1,possTeam:t,penalty:null,rigoriFinali:null,autoplay:false});
      const p=t.players[4], gx=12.5*dir; Object.assign(p,{x:gx-dir*(sc.rigore?5:7),z:sc.rigore?0:1.2*dir,mano,fx:dir,fz:0});
      Object.assign(S.ball,{state:'held',holder:p,lastTeam:t,kind:null,target:null,daTiro:false,inRete:false,holdTime:.5,x:p.x,y:.8,z:p.z,flightT:0,intercept:new Set()});
      R.giveBall(p); if(sc.rigore) S.game.penalty=p;
      const passo=atti=>{ if(S.game.penalty===p&&S.ball.holder!==p) S.game.penalty=null;      // come partita.js quando la palla parte
        S.game.time+=dt; if(atti) A.updateActs(dt); F.movePlayer(p,0,0,false,dt); P.updateRig(p,dt,S.game.time); };
      for(let n=0;n<30;n++) passo(false);
      if(sc.tenuta){ for(let n=0,N=Math.round(sc.tenuta/dt);n<N;n++){ p.charging=true; p.chargeT+=dt; passo(false); } p.charging=false; }
      const ok=sc.alVolo?A.avviaTiroAlVolo(p,.8,0):A.startAct(p,sc.kind,sc.wind,()=>A.doShoot(p,.8,false,0))!==false;
      let f0=null; const dopo=[];
      for(let n=0;n<150&&dopo.length<48;n++){ passo(true); if(S.ball.holder!==p&&f0===null) f0=Math.atan2(p.fz,p.fx); if(f0!==null) dopo.push(misura(p,f0)); }
      S.game.penalty=null;
      casi.push({ nome:sc.nome, dir, mano, ok, rilasciato:f0!==null,
        spalle:deg(Math.max(...dopo.map(x=>x.spalle))), anche:deg(Math.max(...dopo.map(x=>x.anche))), mano:Math.min(...dopo.map(x=>x.mano)) });
    }
    // tiro al volo ricevuto da un passaggio
    const voli=[];
    for(const dir of [1,-1])for(const mano of ['D','S']){
      const t=S.teams[0],p=t.players[4],c=t.players[3]; azzera(t,dir);
      Object.assign(S.game,{penalty:null,state:'play',time:++numero*20+6500,clock:50,shot:7,possTeam:t,autoplay:false});
      const lato=mano==='S'?-1:1;
      Object.assign(p,{x:dir*5,z:1.5*dir,mano,fx:dir,fz:0});
      Object.assign(c,{x:p.x-1.5*dir,z:p.z-5*lato*dir});
      R.giveBall(c); P.updateRig(c,dt,S.game.time); A.doPass(c,p);
      const serie=[]; let presa=null, rilascio=null, avvio=false;
      for(let f=0;f<150;f++){
        S.game.time+=dt; A.updateActs(dt); F.movePlayer(p,0,0,false,dt); F.updateBall(dt);
        if(S.ball.holder===p&&!p.act&&presa===null){ presa=serie.length; avvio=A.avviaTiroAlVolo(p,.62); }
        P.updateRig(p,dt,S.game.time); serie.push(misura(p,Math.atan2(p.fz,p.fx)).dietro);
        if(presa!==null&&S.ball.holder!==p&&rilascio===null) rilascio=serie.length-1;
        if(rilascio!==null) break;
      }
      const gesto=presa!==null&&rilascio!==null?serie.slice(presa,rilascio+1):[], minimo=Math.min(...gesto);
      voli.push({ dir, mano, avvio, rilasciato:rilascio!==null, dietro:minimo, fermo:gesto.filter(x=>x-minimo<.01).length, alRilascio:gesto.at(-1) });
    }
    return {casi,voli};
  });
  assert.deepEqual(errori,[]);
}finally{ await browser.close(); await server.close(); }
const peggio={};
for(const c of r.casi){ const w=peggio[c.nome]||(peggio[c.nome]={spalle:-99,anche:-99,mano:9,casi:0}); w.casi++;
  w.spalle=Math.max(w.spalle,c.spalle); w.anche=Math.max(w.anche,c.anche); w.mano=Math.min(w.mano,c.mano); }
console.log(`Dopo il rilascio (0,8 s, ${r.casi.length} casi; peggiore per tiro${prima?', disegno di '+prima:''}):`);
for(const [k,w] of Object.entries(peggio)) console.log(`  ${k.padEnd(20)} ${w.casi} casi · spalle chiudono ${w.spalle.toFixed(1)}° · anche ${w.anche.toFixed(1)}° · mano ${w.mano.toFixed(2)} m dal bacino verso il suo lato`);
console.log(`Tiro al volo ricevuto (4 casi): mano fino a ${(-Math.min(...r.voli.map(v=>v.dietro))*100).toFixed(0)} cm dietro le spalle, ferma al culmine al più ${Math.max(...r.voli.map(v=>v.fermo))} fotogrammi`);
if(!prima){
  for(const c of r.casi){
    const nome=`${c.nome} verso ${c.dir} mano ${c.mano}`;
    assert.ok(c.ok&&c.rilasciato,'il tiro parte: '+nome);
    if(c.nome.startsWith('rigore')){
      assert.ok(c.spalle>=RIGORE.spalle[0]&&c.spalle<=RIGORE.spalle[1]&&c.anche<=RIGORE.anche&&c.mano>=RIGORE.mano,`nel rigore le spalle chiudono come nel video e non si avvitano: ${nome} ${JSON.stringify(c)}`);
      continue;
    }
    assert.ok(c.spalle<=SOGLIE.spalle,`spalle chiuse di ${c.spalle.toFixed(1)}° dopo il rilascio: ${nome}`);
    assert.ok(c.anche<=SOGLIE.anche,`anche chiuse di ${c.anche.toFixed(1)}° dopo il rilascio: ${nome}`);
    assert.ok(c.mano>=SOGLIE.mano,`la mano attraversa il corpo di ${(-c.mano*100).toFixed(0)} cm: ${nome}`);
  }
  for(const v of r.voli){
    const nome=`verso ${v.dir} mano ${v.mano}`;
    assert.ok(v.avvio&&v.rilasciato,'il tiro al volo parte: '+nome);
    assert.ok(v.dietro<=SOGLIE.voloDietro,`nel tiro al volo la mano arriva solo ${(-v.dietro*100).toFixed(0)} cm dietro le spalle: ${nome}`);
    assert.ok(v.fermo<=SOGLIE.voloFermo,`nel tiro al volo la mano resta ferma ${v.fermo} fotogrammi al culmine: ${nome}`);
    assert.ok(v.alRilascio>0,`al rilascio la mano è davanti alle spalle: ${nome} ${v.alRilascio.toFixed(2)}`);
  }
  console.log(`PASS tiro in avanti: ${r.casi.filter(c=>!c.nome.startsWith('rigore')).length} tiri con spalle e anche entro ${SOGLIE.spalle}° dal fronte e mano dal suo lato; 4 rigori chiusi con le spalle come nel video; 4 tiri al volo a fionda`);
}
