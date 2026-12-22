// v1.06 (Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare e questa cosa non va
// bene»): giro del busto disegnato prima del rilascio, nel tiro diretto (computer, tiro al volo, rigore del computer) e nella tenuta
// di TIRO. Scene ferme vicino alla porta, con e senza un avversario a 1 m (palla protetta), due versi, mano destra e sinistra; si
// misurano sulle ossa del modello la linea delle spalle e quella delle anche rispetto al fronte del giocatore, dall'inizio del gesto
// al rilascio. Prima della v1.06 la carica ripercorreva in 0,12-0,3 s tutto il prefisso registrato (5,9 s): spalle fino a 2.900°/s.
// Controlla anche che p.J e p.ballW restino quelli della posa fisica (solo disegno) e che la palla parta.
// Uso: node tests/rotazione-tiro.mjs [--prima=<rev>] (il modulo tiro-plask-vista.js di quella revisione, per il confronto)
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const prima=arg('prima'), file=path.join(root,'src/grafica/tiro-plask-vista.js');
const vecchio=prima?execFileSync('git',['show',prima+':src/grafica/tiro-plask-vista.js'],{cwd:root,encoding:'utf8'}):null;
// Soglie (gradi, gradi al secondo, su tre fotogrammi a 60 Hz): fino alla fine della carica le spalle girano poco e piano. Il giro del tiro vero
// (busto che passa dalla carica all'accompagnamento) viene con la frusta e resta fuori da questa misura. Prima della v1.06 nelle stesse
// scene: spalle 146-153° fino a 2.600°/s, anche fino a 214° (con l'avversario vicino tornavano indietro di 94° in un fotogramma). Resta
// il caricamento del tiro rapido del computer, circa 38° nei 0,12 s della sua carica (fino a circa 730°/s per due o tre fotogrammi):
// è il tempo del gioco, non del disegno. Nel tiro al volo da disteso il corpo si alza e carica insieme: fino a circa 51°.
const SOGLIE={ velocita:800, escursione:55, anche:25 };
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:vecchio?[{name:'tiro-plask-prima',enforce:'pre',load:id=>id===file?vecchio:null}]:[]});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{let s=106;window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};window.requestAnimationFrame=()=>1;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  r=await page.evaluate(async()=>{
    const [S,P,A,R,F]=await Promise.all(['stato','grafica/pose','tiri','regole','fisica'].map(n=>import('/src/'+n+'.js')));
    const {VIS}=await import('/src/costanti.js');
    const {passoGesto}=await import('/src/ritmo.js');      // v1.57: le giunture seguono l'orologio del gesto
    const H=window.__pallanuoto; H.renderer.render=()=>{};
    const dt=1/60, giro=a=>Math.atan2(Math.sin(a),Math.cos(a)), deg=a=>a*180/Math.PI;
    const casi=[]; let numero=0;
    const scene=[
      {nome:'tiro computer',kind:'shot',wind:.12},{nome:'tiro computer lento',kind:'shot',wind:.22},
      {nome:'torsione computer',kind:'torsione',wind:.15},{nome:'tiro al volo disteso',kind:'shot',alVolo:true,oriz:.6},
      {nome:'rigore computer',kind:'shot',wind:.3,rigore:true},{nome:'tenuta di TIRO',kind:'shot',wind:0,tenuta:.7},
    ];
    for(const sc of scene)for(const vicino of sc.rigore?[false]:[false,true])for(const dir of [1,-1])for(const mano of ['D','S']){
      const t=S.teams[0],o=S.teams[1]; t.dir=dir; o.dir=-dir;
      Object.assign(S.game,{state:'play',time:200+ ++numero*10,possT:1,possTeam:t,penalty:null,rigoriFinali:null,autoplay:false}); S.fight.active=false;
      for(const q of S.allPlayers) Object.assign(q,{x:-8+q.i,z:q.team.idx?8:-8,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,
        J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,
        stunUntil:0,contactT:0,turnedUntil:0,pesca:null,pescaDi:null,ricevutoPassaggio:false,fintaPronto:0,fakeUntil:0});
      // tiratore a 4,5 m dalla porta, un po' di lato; l'avversario a 1 m, dalla parte della porta e verso il centro
      const p=t.players[4], gx=12.5*dir; Object.assign(p,{x:gx-dir*4.2,z:1.6*dir,mano,fx:dir,fz:0});
      if(sc.rigore) Object.assign(p,{x:gx-dir*5,z:0});
      const d=o.players[3]; Object.assign(d,vicino?{x:p.x+dir*0.8,z:p.z-0.6*dir,fx:-dir,fz:0}:{x:p.x+dir*6,z:-6});
      Object.assign(S.ball,{state:'held',holder:p,lastTeam:t,kind:null,target:null,daTiro:false,inRete:false,holdTime:.5,x:p.x,y:.8,z:p.z,flightT:0,intercept:new Set()});
      R.giveBall(p); if(sc.rigore) S.game.penalty=p;
      const ossa=p.mesh.corpo.ossa;
      const misura=()=>{ p.mesh.g.updateWorldMatrix(true,true);
        const v=o=>{ const e=o.matrixWorld.elements; return [e[12],e[14]]; }, f=Math.atan2(p.fz,p.fx);
        const sd=v(ossa.bracD), ss=v(ossa.bracS), cd=v(ossa.cosciaD), cs=v(ossa.cosciaS);
        return { s:giro(Math.atan2(sd[1]-ss[1],sd[0]-ss[0])-Math.PI/2-f), h:giro(Math.atan2(cd[1]-cs[1],cd[0]-cs[0])-Math.PI/2-f) }; };
      let supFisica=0;
      // come tests/gesti-v070.mjs: prima il tempo e il gesto, poi la posa fisica attesa (senza consumare le memorie) e il disegno
      const passo=(atti)=>{
        if(sc.oriz) p.oriz=sc.oriz;
        S.game.time+=dt; if(atti) A.updateActs(dt);
        const memoria={phase:p.phase,orizPrec:p.orizPrec,parataIn:p.parataIn,dorsoK:p.dorsoK};
        const T=P.computePose(p,dt,S.game.time); Object.assign(p,memoria);
        const atteso={}, k=1-Math.exp(-dt*passoGesto(p)*(p.act?34:16));
        for(const key of P.JK) atteso[key]=p.J?T[key].map((x,i)=>p.J[key][i]+(x-p.J[key][i])*k):T[key].slice();
        P.updateRig(p,dt,S.game.time);
        for(const key of P.JK) for(let j=0;j<3;j++) supFisica=Math.max(supFisica,Math.abs(p.J[key][j]-atteso[key][j]));
        const mh=mano==='S'?p.J.hL:p.J.hR;
        if(T.ballHand&&p.ballW){ const l=[mh[0]+.02,mh[1]+.13,mh[2]],w=[p.x+VIS*(l[0]*p.fx-l[2]*p.fz),VIS*l[1],p.z+VIS*(l[0]*p.fz+l[2]*p.fx)];
          for(let j=0;j<3;j++) supFisica=Math.max(supFisica,Math.abs(p.ballW[j]-w[j])); }
        return misura();
      };
      // palla tenuta (con l'avversario vicino: protetta), poi la carica del giocatore o il gesto diretto. Si misura dagli ultimi
      // 10 fotogrammi prima del gesto alla fine della carica (act.t < act.wind): la frusta, il giro vero del tiro, resta fuori.
      const serie=[];
      for(let n=0;n<40;n++){ const m=passo(false); if(n>=30&&!sc.tenuta) serie.push(m); }
      if(sc.tenuta) for(let n=0,N=Math.round(sc.tenuta/dt);n<N;n++){ p.charging=true; p.chargeT+=dt; const m=passo(false); if(n>=N-10) serie.push(m); }
      if(sc.tenuta){ p.charging=false; }
      const ok=sc.alVolo?A.avviaTiroAlVolo(p,.8,0):A.startAct(p,sc.kind,sc.wind,()=>A.doShoot(p,.8,false,0))!==false;
      const act=p.act; let rilascio=null;
      for(let n=0;n<60&&rilascio===null;n++){ const m=passo(true); if(act&&act.t<=act.wind+1e-9) serie.push(m); if(act?.done) rilascio=n; }
      const srotola=a=>{ const o=[a[0]]; for(let i=1;i<a.length;i++) o.push(o[i-1]+giro(a[i]-a[i-1])); return o; };
      const s=srotola(serie.map(x=>x.s)), h=srotola(serie.map(x=>x.h));
      let vs=0; for(let i=3;i<s.length;i++) vs=Math.max(vs,Math.abs(s[i]-s[i-3])/(3*dt));
      casi.push({ traccia:serie.map((x,i)=>[i,+deg(s[i]).toFixed(1),+deg(h[i]).toFixed(1)]),
        nome:sc.nome, disteso:!!sc.oriz, vicino, dir, mano, ok, partita:S.ball.state==='flight'||S.ball.daTiro===true||S.ball.holder!==p, rilascio,
        velocita:deg(vs), escursione:deg(Math.max(...s)-Math.min(...s)), anche:deg(Math.max(...h)-Math.min(...h)), supFisica });
      S.game.penalty=null;
    }
    // GIRO DI TUTTO IL CORPO (fisica, v1.06 GIRO_TIRO): tiratore di fianco, di tre quarti o di spalle alla porta (come dopo aver
    // protetto la palla), tiro del computer, di polso, in torsione e tenuta di TIRO. Si misura il fronte del giocatore (p.fx, p.fz):
    // velocità massima del giro e scarto dal bersaglio al rilascio. Prima della v1.06 nel gesto girava fino a 917°/s (16 rad/s).
    const giri=[];
    for(const [kind,wind] of [['shot',.12],['polso',.04],['torsione',.15],['tenuta',0]])for(const ango of [Math.PI/2,Math.PI*3/4,Math.PI-.05])for(const dir of [1,-1])for(const mano of ['D','S']){
      const t=S.teams[0],o=S.teams[1]; t.dir=dir; o.dir=-dir;
      Object.assign(S.game,{state:'play',time:2000+ ++numero*10,possT:1,possTeam:t,penalty:null,rigoriFinali:null,autoplay:false}); S.fight.active=false;
      for(const q of S.allPlayers) Object.assign(q,{x:-8+q.i,z:q.team.idx?8:-8,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,
        J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,
        stunUntil:0,contactT:0,turnedUntil:0,pesca:null,pescaDi:null,ricevutoPassaggio:false,fintaPronto:0,fakeUntil:0,autobattuta:null,pressatoDa:null});
      const p=t.players[4], gx=12.5*dir; Object.assign(p,{x:gx-dir*3,z:.5*dir,mano});
      Object.assign(S.ball,{state:'held',holder:p,lastTeam:t,kind:null,target:null,daTiro:false,inRete:false,holdTime:.5,x:p.x,y:.8,z:p.z,flightT:0,intercept:new Set()});
      R.giveBall(p);
      const a0=Math.atan2(-p.z,gx-p.x)+ango*(mano==='S'?-1:1); p.fx=Math.cos(a0); p.fz=Math.sin(a0);
      const fronte=()=>Math.atan2(p.fz,p.fx);
      let vmax=0, scarto=null, prec=fronte(), partito=false;
      const passo=(atti)=>{ S.game.time+=dt; if(atti) A.updateActs(dt); H.prova.movePlayer(p,0,0,false,dt); P.updateRig(p,dt,S.game.time);
        const f=fronte(); vmax=Math.max(vmax,Math.abs(giro(f-prec))/dt); prec=f; };
      if(kind==='tenuta'){ for(let n=0;n<42;n++){ p.charging=true; p.chargeT+=dt; passo(false); } p.charging=false; }
      const ok=A.startAct(p,kind==='tenuta'?'shot':kind,wind,()=>{ const am=p.act?.aim||[gx,0]; scarto=Math.abs(giro(fronte()-Math.atan2(am[1]-p.z,am[0]-p.x))); A.doShoot(p,.8,false,0); });
      const act=p.act;
      for(let n=0;n<120&&!act?.done;n++) passo(true);
      partito=S.ball.state==='flight'||S.ball.holder!==p;
      giri.push({ kind, ango:deg(ango), dir, mano, ok:ok!==false, partito, vmax:deg(vmax), scarto:scarto===null?null:deg(scarto), carica:act?.wind??null });
    }
    // v1.07: da nuoto resta inerzia in una direzione diversa dalla mira. Il
    // raccordo del fronte alla velocità non deve scavalcare GIRO_TIRO: prima
    // usava ancora16rad/s dopo il primo clamp a6. Copriamo anche i due gesti
    // che possono partire distesi e la carica tenuta dal giocatore.
    const giriNuoto=[];
    for(const [kind,wind] of [['shot',.12],['polso',.04],['colonnello',.08],['schizzo',.08],['tenuta',0]])for(const ango of [Math.PI/2,Math.PI])for(const dir of [1,-1])for(const mano of ['D','S']){
      const t=S.teams[0],o=S.teams[1];t.dir=dir;o.dir=-dir;
      Object.assign(S.game,{state:'play',time:4000+ ++numero*10,possT:1,possTeam:t,penalty:null,rigoriFinali:null,autoplay:false});S.fight.active=false;
      for(const q of S.allPlayers)Object.assign(q,{x:-8+q.i,z:q.team.idx?8:-8,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,
        J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,
        stunUntil:0,contactT:0,turnedUntil:0,pesca:null,pescaDi:null,ricevutoPassaggio:false,fintaPronto:0,fakeUntil:0,autobattuta:null,pressatoDa:null,perno:false,stamina:1});
      const p=t.players[4],gx=12.5*dir,a0=(dir>0?0:Math.PI)+ango*(mano==='S'?-1:1),ux=Math.cos(a0),uz=Math.sin(a0);
      Object.assign(p,{x:gx-dir*3,z:0,mano,fx:dir,fz:0,vx:ux*1.6,vz:uz*1.6,oriz:1,orizPrec:1});
      Object.assign(S.ball,{state:'held',holder:p,lastTeam:t,kind:null,target:null,daTiro:false,inRete:false,holdTime:.5,x:p.x,y:.8,z:p.z,flightT:0,intercept:new Set()});
      R.giveBall(p);
      let vmax=0,passiDistesi=0,campioni=0,finito=true;
      const passo=atti=>{
        S.game.time+=dt;if(atti)A.updateActs(dt);
        const limita=p.charging||p.act&&!p.act.done&&p.act.kind!=='pass'&&p.act.kind!=='fake',prima=Math.atan2(p.fz,p.fx);
        H.prova.movePlayer(p,ux,uz,false,dt);P.updateRig(p,dt,S.game.time);
        if(limita){
          campioni++;vmax=Math.max(vmax,Math.abs(giro(Math.atan2(p.fz,p.fx)-prima))/dt);
          if(p.oriz>.5&&Math.hypot(p.vx,p.vz)>.3)passiDistesi++;
        }
        finito=finito&&[p.x,p.z,p.fx,p.fz,p.vx,p.vz].every(Number.isFinite);
      };
      if(kind==='tenuta'){
        for(let n=0;n<42;n++){p.charging=true;p.chargeT+=dt;passo(false);}
        p.charging=false;
      }
      const ok=A.startAct(p,kind==='tenuta'?'shot':kind,wind,()=>A.doShoot(p,.8,false,0));
      const act=p.act;
      for(let n=0;n<120&&!act?.done;n++)passo(true);
      giriNuoto.push({kind,ango:deg(ango),dir,mano,ok:ok!==false,partito:!!act?.done&&(S.ball.state==='flight'||S.ball.holder!==p),
        vmax:deg(vmax),passiDistesi,campioni,finito});
    }
    // La stessa richiesta di tiro di prima prende due strade sul bordo dei
    // due metri. Il gesto non può eludere una pressione che impedisce il tiro.
    const prime=[];
    for(const dir of [1,-1])for(const mano of ['D','S'])for(const metri of [2.1,2.4,7.15]){
      const t=S.teams[0],p=t.players[4];t.dir=dir;S.teams[1].dir=-dir;
      Object.assign(S.game,{penalty:null,state:'play',time:++numero*20+6500,possTeam:t});
      Object.assign(p,{x:dir*(12.5-metri),z:0,fx:dir,fz:0,oriz:0,act:null,mano,freeThrow:false,pressatoUntil:0,charging:false});
      R.giveBall(p);S.ball.raccordoPresa={x:p.x,y:.82,z:p.z,t:S.game.time};
      const avvio=A.avviaTiroAlVolo(p,.68),gesto=p.act;
      p.act=null;p.pressatoUntil=S.game.time+1;
      const bloccato=!A.avviaTiroAlVolo(p,.68)&&!p.act;
      prime.push({metri,dir,mano,avvio,bloccato,kind:gesto?.kind,presa:gesto?.primaIntenzione,carica:gesto?.wind});
    }
    const prese=[];
    for(const dir of [1,-1])for(const mano of ['D','S']){
      const t=S.teams[0],p=t.players[4],c=t.players[3];t.dir=dir;S.teams[1].dir=-dir;
      Object.assign(S.game,{penalty:null,state:'play',time:++numero*20+6500,clock:50,shot:7,possTeam:t});
      for(const q of S.allPlayers) Object.assign(q,{x:-10*dir,z:7+q.i*.11,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,
        oriz:0,orizPrec:0,excluded:false,uscendo:false,pressatoUntil:0,freeThrow:false,ballW:null,ballVistaW:null,pesca:null});
      const lato=mano==='S'?-1:1;
      Object.assign(p,{x:dir*5.35,z:.3,mano,voloPronto:true,scivolaAI:false});
      Object.assign(c,{x:p.x-1.2*dir,z:p.z-4*lato*dir});
      R.giveBall(c);P.updateRig(c,dt,S.game.time);A.doPass(c,p);
      let distanza=Infinity,avanti=Infinity;
      for(let f=0;f<60&&S.ball.state==='flight';f++){
        S.game.time+=dt;F.movePlayer(p,0,0,false,dt);
        const vx=S.ball.vx,vz=S.ball.vz;F.updateBall(dt);P.updateRig(p,dt,S.game.time);
        if(S.ball.holder!==p)continue;
        const rp=S.ball.raccordoPresa,cp=p.ballVistaW;
        distanza=Math.hypot(rp.x-cp[0],rp.y-cp[1],rp.z-cp[2]);
        avanti=((p.x+.09*p.fx-.13*p.fz*lato-rp.x)*vx+(p.z+.09*p.fz+.13*p.fx*lato-rp.z)*vz)/Math.hypot(vx,vz);
      }
      prese.push({dir,mano,arrivata:S.ball.holder===p,distanza,avanti});
    }
    return {casi,giri,giriNuoto,prime,prese};
  });
  assert.deepEqual(errori,[]);
}finally{ await browser.close(); await server.close(); }
const {giri,giriNuoto,prime,prese}=r; r=r.casi;
for(const p of prese){
  assert.ok(p.arrivata,`ricezione di prima dal lato opposto, ${p.mano} porta ${p.dir}`);
  assert.ok(p.avanti<=.16,`la palla deve arrivare al lato della presa, ${p.avanti} m`);
  assert.ok(p.distanza<.34,`la mano disegnata incontra il passaggio, ${p.distanza} m`);
}
console.log(`Quattro ricezioni esterne dal lato opposto: distanza massima palma–palla al contatto ${Math.max(...prese.map(p=>p.distanza)).toFixed(2)} m.`);
for(const p of prime){
  const vicino=p.metri<2.2;
  assert.ok(p.avvio&&p.bloccato,'prima intenzione consentita soltanto senza pressione');
  assert.equal(p.presa,vicino?'deviazione':'sopraSpalla');
  assert.equal(p.kind,vicino?'polso':'shot');
  assert.ok(vicino?p.carica<.06:p.carica>=.12,`tempo di presa a ${p.metri} m`);
}
console.log(`Prima intenzione da 2,1, 2,4 e 7,15 m: ${prime.length} scenari, due mani e due porte.`);
const peggio={};
for(const c of r){ const k=c.nome; const w=peggio[k]||(peggio[k]={velocita:0,escursione:0,anche:0,casi:0}); w.casi++;
  for(const m of ['velocita','escursione','anche']) w[m]=Math.max(w[m],c[m]); }
console.log(`Giro prima del rilascio (peggiore per scena, ${r.length} casi)${prima?' con tiro-plask-vista.js di '+prima:''}:`);
for(const [k,w] of Object.entries(peggio)) console.log(`  ${k.padEnd(22)} ${w.casi} casi · spalle ${w.escursione.toFixed(0)}° fino a ${w.velocita.toFixed(0)}°/s · anche ${w.anche.toFixed(0)}°`);
if(arg('traccia')) for(const c of r) if(`${c.nome}${c.vicino?' vicino':''} ${c.dir} ${c.mano}`===arg('traccia')) console.log(JSON.stringify(c.traccia));
if(process.argv.includes('--dettagli')) for(const c of r) console.log(`    ${c.nome}${c.vicino?' vicino':''} ${c.dir} ${c.mano}: ok ${c.ok} partita ${c.partita} rilascio ${c.rilascio} · spalle ${c.escursione.toFixed(0)}° ${c.velocita.toFixed(0)}°/s · anche ${c.anche.toFixed(0)}° · fisica ${c.supFisica.toExponential(1)}`);
for(const c of r){
  const nome=`${c.nome}${c.vicino?' con avversario a 1 m':''} verso ${c.dir} mano ${c.mano}`;
  assert.ok(c.ok&&c.rilascio!==null&&c.partita,'il tiro parte: '+nome);
  // la posa fisica attesa si ricostruisce esatta solo da dritti: da distesi updateRig aggiorna prima la curva del corpo (p.curva) e
  // la ricostruzione non la vede; lì il «solo disegno» lo dimostra il confronto della partita (aspetto --confronta)
  if(!c.disteso) assert.ok(c.supFisica<1e-10,'p.J e p.ballW della posa fisica: '+nome+' '+c.supFisica);
  if(prima) continue;
  assert.ok(c.velocita<=SOGLIE.velocita,`spalle oltre ${SOGLIE.velocita}°/s prima del rilascio: ${nome} ${c.velocita.toFixed(0)}`);
  assert.ok(c.escursione<=SOGLIE.escursione,`spalle girate di più di ${SOGLIE.escursione}° prima del rilascio: ${nome} ${c.escursione.toFixed(0)}`);
  assert.ok(c.anche<=SOGLIE.anche,`anche girate di più di ${SOGLIE.anche}° prima del rilascio: ${nome} ${c.anche.toFixed(0)}`);
}
// Giro di tutto il corpo nel tiro (fisica, GIRO_TIRO): mai oltre la velocità naturale, al rilascio rivolto al bersaglio
const GIRO_MAX=6*180/Math.PI+1, SCARTO_MAX=35;
console.log(`Giro del corpo nel tiro (${giri.length} casi, di fianco, di tre quarti e di spalle alla porta):`);
for(const k of ['shot','polso','torsione','tenuta']){ const l=giri.filter(g=>g.kind===k);
  console.log(`  ${k.padEnd(9)} fino a ${Math.max(...l.map(g=>g.vmax)).toFixed(0)}°/s · scarto al rilascio fino a ${Math.max(...l.map(g=>g.scarto??0)).toFixed(0)}° · carica ${Math.min(...l.map(g=>g.carica)).toFixed(2)}-${Math.max(...l.map(g=>g.carica)).toFixed(2)} s`); }
for(const g of giri){
  const nome=`${g.kind} girato di ${g.ango.toFixed(0)}° verso ${g.dir} mano ${g.mano}`;
  assert.ok(g.ok&&g.partito&&g.scarto!==null,'il tiro parte: '+nome);
  assert.ok(g.vmax<=GIRO_MAX,`corpo oltre ${GIRO_MAX.toFixed(0)}°/s nel tiro: ${nome} ${g.vmax.toFixed(0)}`);
  assert.ok(g.scarto<=SCARTO_MAX,`al rilascio il corpo non guarda il bersaglio: ${nome} ${g.scarto.toFixed(0)}°`);
}
for(const g of giriNuoto){
  const nome=`${g.kind} da nuoto con velocità a${g.ango.toFixed(0)}° dalla mira verso ${g.dir} mano ${g.mano}`;
  assert.ok(g.ok&&g.partito&&g.finito,'il tiro da nuoto parte con stato finito: '+nome);
  assert.ok(g.campioni>0&&g.passiDistesi>0,'la scena esercita il raccordo del fronte da disteso: '+nome);
  assert.ok(g.vmax<=GIRO_MAX,`corpo oltre ${GIRO_MAX.toFixed(0)}°/s nel tiro da nuoto: ${nome} ${g.vmax.toFixed(0)}`);
}
console.log(`Giro da nuoto (${giriNuoto.length} casi): fino a${Math.max(...giriNuoto.map(g=>g.vmax)).toFixed(0)}°/s durante tiro/carica`);
console.log(prima?'(confronto: soglie non applicate)':`PASS rotazione prima del tiro: ${r.length} casi, spalle ≤ ${SOGLIE.velocita}°/s e ≤ ${SOGLIE.escursione}°, anche ≤ ${SOGLIE.anche}°, p.J e p.ballW invariati; giro del corpo ${giri.length} casi ≤ ${GIRO_MAX.toFixed(0)}°/s, al rilascio entro ${SCARTO_MAX}°; ${giriNuoto.length} tiri/cariche da nuoto ≤ ${GIRO_MAX.toFixed(0)}°/s`);
