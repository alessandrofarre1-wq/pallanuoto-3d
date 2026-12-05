// Integrazione con moduli reali, fisica della palla e formazione del gioco.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:4393}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results={shots:[],numerical:[]};
try{
  for(const dir of [1,-1])for(const metadata of [-1,1]){
    const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=47;window.__rnd=()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
      window.requestAnimationFrame=f=>{window.__raf=f;return 1;};
    });
    await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:60000,polling:100});
    const result=await page.evaluate(async({dir,metadata})=>{
      const S=await import('/src/stato.js'),F=await import('/src/fisica.js');
      const H=window.__pallanuoto,{ball,game,teams,allPlayers}=S;
      H.replay.interrompiReplay();Object.assign(game,{state:'play',time:10,period:1,clock:180,shot:28,possTeam:teams[0],penalty:null,after:null});
      teams[0].dir=dir;teams[1].dir=-dir;teams.forEach(t=>{t.human=false;});
      for(const p of allPlayers)Object.assign(p,{x:-dir*5,z:8,vx:0,vz:0,fx:dir,fz:0,excluded:false,uscendo:false,stunUntil:0,act:null,charging:false,stamina:1,oriz:0,tentativoPortiere:null});
      const shooter=teams[0].players[2],gk=teams[1].players[0];
      Object.assign(shooter,{x:7*dir,z:.3*dir});Object.assign(gk,{x:11.8*dir,z:0,fx:-dir,fz:0});
      Object.assign(ball,{state:'flight',kind:'shot',daTiro:true,shooter,holder:null,target:null,
        x:7*dir,y:1.1,z:.3*dir,vx:20*dir,vy:-.3,vz:2.4*dir,wx:0,wy:0,wz:0,
        flightT:0,revisioneTiro:991,costoTentativoPortiere:false,tentativoPortiere:null,
        rigore:false,distTiro:5.5,angoloTiro:1,shotPower:.8,tipoTiro:'perimetro',
        crossZ:metadata*1.49,crossY:metadata*10,tx:metadata*99,ty:metadata*99,tz:metadata*99,
        gkZ0:0,gkVz0:0,gkFuoriPosto:0,pickupCD:0,inRete:false,parataDaRegistrare:null});
      const frames=[];
      for(let i=0;i<6;i++){
        game.time+=1/120;F.updateBall(1/120);
        const t=ball.tentativoPortiere;
        frames.push({waiting:!!t?.inAttesaLettura,finite:!!t?.sfere.every(s=>s.centro.every(Number.isFinite)&&Number.isFinite(s.raggio)),volo:ball.flightT});
      }
      const t=ball.tentativoPortiere;
      return{dir,metadata,players:allPlayers.length,frames,attempt:{target:t?.bersaglio,reaction:t?.reazione,probability:t?.probabilita,success:t?.riuscita},ball:[ball.x,ball.y,ball.z,ball.vx,ball.vy,ball.vz]};
    },{dir,metadata});
    assert.deepEqual(errors,[]);assert.equal(result.players,14);
    assert.ok(result.frames[0].waiting,'la fisica inizia con una sagoma senza lettura');
    assert.ok(result.frames.every(f=>f.finite),'sagoma fisica finita durante tutta l’acquisizione');
    assert.equal(result.frames.at(-1).waiting,false,'la palla visibile viene letta dal motore reale');
    assert.ok(result.attempt.target.every(Number.isFinite));results.shots.push(result);
    await page.close();
  }
  for(const dir of [1,-1]){
    const variants=results.shots.filter(s=>s.dir===dir);
    assert.deepEqual(variants[0].attempt,variants[1].attempt,'metadata finali diversi non cambiano la lettura reale');
    assert.deepEqual(variants[0].ball,variants[1].ball,'la prova confronta la stessa traiettoria fisica');
  }
  const page=await browser.newPage({viewport:{width:844,height:390}});
  await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.__raf=f;return 1;};});
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:60000,polling:100});
  results.numerical=await page.evaluate(async()=>{
    const S=await import('/src/stato.js'),A=await import('/src/ia.js'),T=await import('/src/statistiche.js');
    const H=window.__pallanuoto,{teams,game,ball}=S;H.replay.interrompiReplay();
    Object.assign(game,{state:'play',autoplay:false,clock:150,shot:22,time:10,possTeam:teams[0],possT:9,penalty:null});
    S.setCtrl(teams[0].players[4]);
    const out=[];
    for(const [a,b] of [[0,0],[1,1],[2,2],[0,1],[0,2],[1,2]]){
      for(const t of teams){t.accoppiamenti=null;for(const p of t.players)p.excluded=!p.isGK&&p.i>6-(t.idx?b:a);}
      const [t,o]=teams,shooter=t.players[2];ball.holder=shooter;ball.state='held';ball.kind=null;
      const before={pose:teams.flatMap(t=>t.players.map(p=>[p.x,p.z])),clock:game.clock,shot:game.shot,ctrl:S.ctrl.uid};
      const targets=t.players.filter(p=>!p.isGK&&!p.excluded&&p!==S.ctrl).map(p=>A.markTarget(p));
      const attack=t.players.filter(p=>!p.isGK&&!p.excluded).map(p=>A.attackTarget(p));
      T.apriAzione(t);
      out.push({a,b,up:A.manUp(t),down:A.manDown(t),otherUp:A.manUp(o),full:A.paritaPiena(t),
        type:T.tipoDiTiro(shooter,ball),action:T.azioneAperta().tipo,
        finite:[...targets,...attack].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)),before,
        after:{pose:teams.flatMap(t=>t.players.map(p=>[p.x,p.z])),clock:game.clock,shot:game.shot,ctrl:S.ctrl.uid}});
    }
    return out;
  });
  for(const r of results.numerical){
    assert.equal(r.up,r.b>r.a);assert.equal(r.down,r.a>r.b);assert.equal(r.otherUp,r.a>r.b);
    assert.equal(r.full,r.a===0&&r.b===0);assert.equal(r.action,r.b>r.a?'superiorita':'parita');
    assert.equal(r.type==='superiorita',r.b>r.a);assert.equal(r.finite,true);assert.deepEqual(r.before,r.after);
  }
  await page.close();
  const out=process.argv.find(a=>a.startsWith('--salva='))?.slice(8);if(out)fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
  console.log('PASS integrazione v1.06:4tiri fisici senza metadata nascosti,14corpi e6situazioni numeriche reali,controllo/cronometri/coordinate invariati');
}finally{await browser.close();await server.close();}
