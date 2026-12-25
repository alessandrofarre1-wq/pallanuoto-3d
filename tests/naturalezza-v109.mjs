// v1.09 (consegna di Codex, punto 1 «movimenti e orientamento»: giri della protezione, raccordi nuoto/verticale, preparazione e
// passaggio; «servono sequenze vere, non soltanto un limite numerico»: le sequenze di partita sono in strumenti/sequenza-naturalezza.mjs).
// Tre cambi di posa che il disegno faceva in uno o due fotogrammi, in scene ferme nei due versi e con le due mani:
//  1) DORSO: chi arretra seduto sul dorso riceve la palla, parte a nuotare o si trova addosso l'avversario che l'ha
//     appena presa; a ogni fotogramma si misura l'inclinazione dell'asse bacino–testa del modello (DORSO_VISTA);
//  2) PALLA DAVANTI ALLA TESTA: chi nuota con la palla davanti passa o tira; si misura la palla disegnata nel sistema del giocatore
//     durante la carica: quanto si sposta in un fotogramma e quanto cambia di colpo la sua velocità (PESCA, DAVANTI_VISTA); poi un
//     passaggio interrotto prima del rilascio, un secondo di nuoto e un nuovo passaggio (pesca rimasta in memoria);
//  3) PALLA PROTETTA → GESTO: con l'avversario vicino in otto posizioni attorno il busto è girato a proteggere la palla, poi parte il
//     tiro del computer, la tenuta di TIRO o il passaggio; si misura la linea delle spalle dai dieci fotogrammi prima del gesto alla
//     fine della carica (residuoProtezioneVista).
// In tutte le scene p.J e p.ballW restano quelli della posa fisica (solo disegno) e il gesto parte.
// Uso: node tests/naturalezza-v109.mjs [--prima=<rev>] [--dettagli] (con --prima: pose.js, gesto-vista.js e tiro-plask-vista.js di
// quella revisione, misure senza soglie, per il confronto)
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { GESTO } from '../src/ritmo.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const prima=arg('prima'), dettagli=process.argv.includes('--dettagli');
const sostituiti=prima?Object.fromEntries(['src/grafica/pose.js','src/grafica/gesto-vista.js','src/grafica/tiro-plask-vista.js'].map(f=>
  [path.join(root,f),execFileSync('git',['show',prima+':'+f],{cwd:root,encoding:'utf8'})])):{};
// Soglie (gradi per fotogramma a 60 Hz, metri per fotogramma, gradi al secondo su tre fotogrammi). Prima della v1.09 nelle stesse
// scene: SOGLIE_PRIMA nel rapporto docs/versioni/v109-corpo-naturale.md.
// La carica del passaggio dal nuoto (0,18 s nel gioco) e quella del passaggio con la palla protetta (0,08 s) restano corte: sono il
// tempo del gioco, non del disegno; le soglie del passaggio sono quindi più larghe di quelle del tiro (palla nell'ultimo fotogramma
// della carica 22,5-25,2 cm secondo il momento della bracciata in cui parte il passaggio, 37,6 cm prima della v1.09).
const SOGLIE={ inclinazione:8, scatto:3, palla:{passaggio:0.27,tiro:0.20}, sbalzo:{passaggio:0.17,tiro:0.08},
  // tiro: 900°/s di orologio del gesto. Dalla v1.57 nei tiri quell'orologio corre GESTO volte più della partita, quindi in secondi di
  // gioco il limite è 900 × GESTO: sullo schermo sono gli stessi 1170°/s veri della v1.56 (900 × 1,3)
  spalle:{tiro:Math.round(900*GESTO),tenuta:250,passaggio:1450} };
const tipo=c=>/passaggio$/.test(c.nome)?'passaggio':/tenuta/.test(c.nome)?'tenuta':'tiro';
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:prima?[{name:'naturalezza-prima',enforce:'pre',load:id=>sostituiti[id.split('?')[0]]??null}]:[]});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{let s=108;window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};window.requestAnimationFrame=()=>1;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  r=await page.evaluate(async()=>{
    const [S,P,A,R]=await Promise.all(['stato','grafica/pose','tiri','regole'].map(n=>import('/src/'+n+'.js')));
    const {VIS}=await import('/src/costanti.js');
    const {passoGesto}=await import('/src/ritmo.js');      // v1.57: le giunture seguono l'orologio del gesto
    const H=window.__pallanuoto; H.renderer.render=()=>{};
    const dt=1/60, giro=a=>Math.atan2(Math.sin(a),Math.cos(a)), deg=a=>a*180/Math.PI;
    let numero=0;
    const prepara=dir=>{
      const t=S.teams[0],o=S.teams[1]; t.dir=dir; o.dir=-dir;
      Object.assign(S.game,{state:'play',time:3000+ ++numero*10,possT:1,possTeam:t,penalty:null,rigoriFinali:null,autoplay:false}); S.fight.active=false;
      for(const q of S.allPlayers) Object.assign(q,{x:-8+q.i,z:q.team.idx?8:-8,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,
        J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,
        stunUntil:0,contactT:0,turnedUntil:0,pesca:null,pescaDi:null,ricevutoPassaggio:false,fintaPronto:0,fakeUntil:0,autobattuta:null,pressatoDa:null,perno:false,
        stamina:1,dorsoK:0,dorsoVista:undefined,davantiPalla:undefined,davantiVista:0,cut:null,copreLungo:null});
      return {t,o};
    };
    const tieni=(p,team)=>{ Object.assign(S.ball,{state:'held',holder:p,lastTeam:team,kind:null,target:null,daTiro:false,inRete:false,holdTime:.5,
      x:p.x,y:.8,z:p.z,flightT:0,intercept:new Set()}); S.game.possTeam=team; R.giveBall(p); };
    // un fotogramma: prima il tempo e il gesto, poi la posa fisica attesa (senza consumare le memorie di computePose) e il disegno;
    // come tests/rotazione-tiro.mjs, così si controlla che il disegno non tocchi p.J e p.ballW
    const fotogramma=(p,atti,mossa)=>{
      S.game.time+=dt; if(atti) A.updateActs(dt);
      if(mossa) H.prova.movePlayer(p,mossa[0],mossa[1],false,dt);
      const memoria={phase:p.phase,orizPrec:p.orizPrec,parataIn:p.parataIn,dorsoK:p.dorsoK,dorsoVista:p.dorsoVista};
      const T=P.computePose(p,dt,S.game.time); Object.assign(p,memoria);
      const atteso={}, k=1-Math.exp(-dt*passoGesto(p)*(p.act?34:16));
      for(const key of P.JK) atteso[key]=p.J?T[key].map((x,i)=>p.J[key][i]+(x-p.J[key][i])*k):T[key].slice();
      P.updateRig(p,dt,S.game.time);
      let fisica=0;
      if(!(p.oriz>0.02)) for(const key of P.JK) for(let j=0;j<3;j++) fisica=Math.max(fisica,Math.abs(p.J[key][j]-atteso[key][j]));
      const mh=p.mano==='S'?p.J.hL:p.J.hR;
      if(T.ballHand&&!(T.ballDavanti>0)&&p.ballW){ const l=[mh[0]+.02,mh[1]+.13,mh[2]],w=[p.x+VIS*(l[0]*p.fx-l[2]*p.fz),VIS*l[1],p.z+VIS*(l[0]*p.fz+l[2]*p.fx)];
        for(let j=0;j<3;j++) fisica=Math.max(fisica,Math.abs(p.ballW[j]-w[j])); }
      p.mesh.g.updateWorldMatrix(true,true);
      const O=p.mesh.corpo.ossa, V=H.ball3d.position.constructor, loc=o=>{ const v=new V(); o.getWorldPosition(v); p.mesh.g.worldToLocal(v); return v; };
      const te=loc(O.testa), ba=loc(O.bacino), ax=te.x-ba.x, ay=te.y-ba.y;
      const w=o=>{ const e=o.matrixWorld.elements; return [e[12],e[14]]; }, sd=w(O.bracD), ss=w(O.bracS);
      const b=p.ballVistaW, bx=b?b[0]-p.x:0, bz=b?b[2]-p.z:0;
      return { fisica, incl:deg(Math.atan2(ax,ay)), spalle:giro(Math.atan2(sd[1]-ss[1],sd[0]-ss[0])-Math.PI/2-Math.atan2(p.fz,p.fx)),
        palla:b?[bx*p.fx+bz*p.fz,b[1],-bx*p.fz+bz*p.fx]:null, oriz:p.oriz||0, dorso:p.dorsoK||0 };
    };
    const maxPasso=(l,f)=>{ let m=0; for(let i=1;i<l.length;i++) m=Math.max(m,f(l[i],l[i-1])); return m; };
    const srotola=a=>{ const o=[a[0]]; for(let i=1;i<a.length;i++) o.push(o[i-1]+giro(a[i]-a[i-1])); return o; };

    // 1) DORSO: il terzo uomo del perimetro arretra piano, il compagno con la palla è a 6 m; dopo 1,5 s seduto sul dorso cambia qualcosa
    // (v1.90: chi aspetta fermo sta come nel video, dritto con le mani avanti; sul dorso resta chi arretra)
    const dorso=[];
    for(const uscita of ['presa','nuoto','marcatura'])for(const dir of [1,-1])for(const mano of ['D','S']){
      const {t,o}=prepara(dir), p=t.players[4], h=t.players[1];
      Object.assign(p,{x:dir*3,z:4*dir,mano,fx:dir,fz:0}); Object.assign(h,{x:dir*3,z:-2*dir});
      tieni(h,t);
      let fisica=0, prima=null; const serie=[];
      for(let n=0;n<90;n++){ Object.assign(p,{vx:-.23*dir,vz:0,x:p.x-.23*dir*dt}); const m=fotogramma(p,false,null); fisica=Math.max(fisica,m.fisica); if(n===88) serie.push(m); if(n===89) prima=m; }
      if(uscita==='presa') tieni(p,t);
      if(uscita==='marcatura'){ const a=o.players[2]; Object.assign(a,{x:p.x+dir*1.2,z:p.z,fx:-dir,fz:0}); tieni(a,o); }
      serie.push(prima);
      for(let n=0;n<45;n++){ const m=fotogramma(p,false,uscita==='nuoto'?[dir,0]:[0,0]); fisica=Math.max(fisica,m.fisica); serie.push(m); }
      const v=serie.slice(1).map((m,i)=>m.incl-serie[i].incl);
      dorso.push({ nome:`dorso → ${uscita}`, dir, mano, dorsoK:prima.dorso, inclPrima:prima.incl, inclDopo:serie.at(-1).incl, fisica,
        salto:Math.max(...v.map(Math.abs)), scatto:maxPasso(v,(a,b)=>Math.abs(a-b)), traccia:serie.map(m=>+m.incl.toFixed(1)) });
    }

    // 2) PALLA DAVANTI ALLA TESTA: un secondo di nuoto con la palla, poi il passaggio del computer (al compagno avanti di lato) o il tiro
    const davanti=[];
    for(const kind of ['pass','shot'])for(const dir of [1,-1])for(const mano of ['D','S']){
      const {t}=prepara(dir), p=t.players[4], m=t.players[2], gx=12.5*dir;
      Object.assign(p,{x:gx-dir*11,z:1.5*dir,mano,fx:dir,fz:0}); Object.assign(m,{x:gx-dir*6,z:-3*dir});
      tieni(p,t);
      let fisica=0; const serie=[];
      for(let n=0;n<60;n++){ const q=fotogramma(p,false,[dir,0]); fisica=Math.max(fisica,q.fisica); }
      const orizInizio=p.oriz;
      const ok=A.startAct(p,kind,kind==='pass'?.08:.12,()=>kind==='pass'?A.doPass(p,m):A.doShoot(p,.8,false,0),kind==='pass'?[m.x,m.z]:undefined)!==false;
      const act=p.act; let partito=false;
      for(let n=0;n<90&&act&&!act.done;n++){ const q=fotogramma(p,true,[0,0]); fisica=Math.max(fisica,q.fisica);
        if(act.t<=act.wind+1e-9&&q.palla) serie.push(q.palla); }
      partito=!!act?.done&&S.ball.holder!==p;
      const passi=serie.map((v,i)=>i?Math.hypot(v[0]-serie[i-1][0],v[1]-serie[i-1][1],v[2]-serie[i-1][2]):0);
      const sbalzi=serie.map((v,i)=>i>1?Math.hypot(...[0,1,2].map(j=>v[j]-2*serie[i-1][j]+serie[i-2][j])):0);
      davanti.push({ nome:`palla davanti → ${kind==='pass'?'passaggio':'tiro'}`, dir, mano, ok, partito, orizInizio, fisica, fotogrammi:serie.length,
        passo:Math.max(...passi), sbalzo:Math.max(...sbalzi), traccia:passi.map(x=>+(x*100).toFixed(1)) });
      S.game.penalty=null;
    }

    // 2b) GESTO INTERROTTO (sonda in partita: dopo un fallo fischiato durante la carica il disegno teneva la palla nella mano mentre il
    // giocatore nuotava e al passaggio dopo la palla saltava di mezzo metro): chi nuota con la palla comincia un passaggio, il gesto si
    // interrompe prima del rilascio (all'inizio della pesca o quando la mano ha quasi raccolto la palla), nuota ancora un secondo e passa
    // (disteso come nella scena 2: la carica del passaggio dipende da quanto è disteso, è il tempo del gioco); si misura la palla
    // disegnata dall'interruzione alla fine della seconda carica
    const interrotto=[];
    for(const quando of [.5,1.2])for(const dir of [1,-1])for(const mano of ['D','S']){
      const {t}=prepara(dir), p=t.players[4], m=t.players[2], gx=12.5*dir;
      Object.assign(p,{x:gx-dir*13,z:1.5*dir,mano,fx:dir,fz:0}); Object.assign(m,{x:gx-dir*6,z:-3*dir});
      tieni(p,t);
      let fisica=0; const serie=[];
      for(let n=0;n<60;n++){ const q=fotogramma(p,false,[dir,0]); fisica=Math.max(fisica,q.fisica); }
      A.startAct(p,'pass',.08,()=>A.doPass(p,m),[m.x,m.z]);
      const durata=Math.min(.32,.8*Math.max(.05,p.act.wind));
      for(let n=0;n<60&&p.act&&p.act.t<quando*durata;n++){ const q=fotogramma(p,true,[0,0]); fisica=Math.max(fisica,q.fisica); }
      p.act=null;      // come al fischio (gioco-fermo.js) o quando il computer rinuncia al passaggio (ia.js)
      for(let n=0;n<60;n++){ const q=fotogramma(p,false,[dir,0]); fisica=Math.max(fisica,q.fisica); if(q.palla) serie.push(q.palla); }
      const orizInizio=p.oriz;
      const ok=A.startAct(p,'pass',.08,()=>A.doPass(p,m),[m.x,m.z])!==false, act=p.act;
      for(let n=0;n<90&&act&&!act.done;n++){ const q=fotogramma(p,true,[0,0]); fisica=Math.max(fisica,q.fisica);
        if(act.t<=act.wind+1e-9&&q.palla) serie.push(q.palla); }
      const passi=serie.map((v,i)=>i?Math.hypot(v[0]-serie[i-1][0],v[1]-serie[i-1][1],v[2]-serie[i-1][2]):0);
      const sbalzi=serie.map((v,i)=>i>1?Math.hypot(...[0,1,2].map(j=>v[j]-2*serie[i-1][j]+serie[i-2][j])):0);
      interrotto.push({ nome:`gesto interrotto a ${quando} della pesca → nuoto → passaggio`, dir, mano, ok, partito:!!act?.done&&S.ball.holder!==p,
        oriz:orizInizio, fisica, fotogrammi:serie.length, passo:Math.max(...passi), sbalzo:Math.max(...sbalzi), traccia:passi.map(x=>+(x*100).toFixed(1)) });
    }

    // 3) PALLA PROTETTA → GESTO: tiratore a 4,5 m dalla porta, avversario a 1 m in otto posizioni attorno (0° = verso la porta)
    const protetta=[];
    for(const [kind,wind] of [['shot',.12],['shot',.22],['tenuta',0],['pass',.08]])for(let k=0;k<8;k++)for(const dir of [1,-1])for(const mano of ['D','S']){
      const {t,o}=prepara(dir), p=t.players[4], m=t.players[2], d=o.players[3], gx=12.5*dir, ang=k*Math.PI/4;
      Object.assign(p,{x:gx-dir*4.2,z:1.6*dir,mano,fx:dir,fz:0}); Object.assign(m,{x:gx-dir*7,z:-3.5*dir});
      Object.assign(d,{x:p.x+dir*Math.cos(ang),z:p.z+Math.sin(ang),fx:-dir,fz:0});
      tieni(p,t);
      let fisica=0; const serie=[];
      for(let n=0;n<40;n++){ const q=fotogramma(p,false,null); fisica=Math.max(fisica,q.fisica); if(n>=30) serie.push(q.spalle); }
      const protezione=deg(Math.abs(serie.at(-1)));
      if(kind==='tenuta') for(let n=0;n<42;n++){ p.charging=true; p.chargeT+=dt; const q=fotogramma(p,false,null); fisica=Math.max(fisica,q.fisica); serie.push(q.spalle); }
      if(kind==='tenuta') p.charging=false;
      const ok=A.startAct(p,kind==='tenuta'?'shot':kind,wind,()=>kind==='pass'?A.doPass(p,m):A.doShoot(p,.8,false,0),kind==='pass'?[m.x,m.z]:undefined)!==false;
      const act=p.act; let rilascio=null;
      for(let n=0;n<90&&act&&rilascio===null;n++){ const q=fotogramma(p,true,null); fisica=Math.max(fisica,q.fisica);
        if(act.t<=act.wind+1e-9) serie.push(q.spalle); if(act.done) rilascio=n; }
      const s=srotola(serie); let vs=0; for(let i=3;i<s.length;i++) vs=Math.max(vs,Math.abs(s[i]-s[i-3])/(3*dt));
      protetta.push({ nome:`palla protetta → ${kind==='tenuta'?'tenuta di TIRO':kind==='pass'?'passaggio':'tiro computer '+wind}`, avversario:k*45, dir, mano,
        ok, partito:rilascio!==null&&S.ball.holder!==p, protezione, fisica, velocita:deg(vs), traccia:s.map(x=>+deg(x).toFixed(1)) });
      S.game.penalty=null;
    }
    return {dorso,davanti,interrotto,protetta};
  });
  assert.deepEqual(errori,[]);
}finally{ await browser.close(); await server.close(); }

const nome=c=>`${c.nome}${c.avversario!==undefined?' avversario a '+c.avversario+'°':''} verso ${c.dir} mano ${c.mano}`;
const peggiore=(l,chiave)=>l.reduce((a,c)=>c[chiave]>a[chiave]?c:a);
const intestazione=prima?` (pose.js, gesto-vista.js e tiro-plask-vista.js di ${prima}: confronto, soglie non applicate)`:'';
console.log(`Naturalezza v1.09${intestazione}`);
for(const u of ['presa','nuoto','marcatura']){ const l=r.dorso.filter(c=>c.nome.endsWith(u)), w=peggiore(l,'salto'), z=peggiore(l,'scatto');
  console.log(`  dorso → ${u.padEnd(9)} ${l.length} casi · inclinazione dal dorso ${Math.min(...l.map(c=>c.inclPrima)).toFixed(0)}° · fino a ${w.salto.toFixed(1)}° in un fotogramma · velocità cambiata di colpo fino a ${z.scatto.toFixed(1)}° (${nome(z)})`); }
for(const k of ['passaggio','tiro']){ const l=r.davanti.filter(c=>c.nome.endsWith(k)), w=peggiore(l,'passo'), z=peggiore(l,'sbalzo');
  console.log(`  palla davanti → ${k.padEnd(9)} ${l.length} casi · palla fino a ${(w.passo*100).toFixed(1)} cm in un fotogramma · sbalzo fino a ${(z.sbalzo*100).toFixed(1)} cm`); }
for(const k of [...new Set(r.interrotto.map(c=>c.nome))]){ const l=r.interrotto.filter(c=>c.nome===k), w=peggiore(l,'passo'), z=peggiore(l,'sbalzo');
  console.log(`  ${k} ${l.length} casi · palla fino a ${(w.passo*100).toFixed(1)} cm in un fotogramma · sbalzo fino a ${(z.sbalzo*100).toFixed(1)} cm (${nome(w)})`); }
for(const k of [...new Set(r.protetta.map(c=>c.nome))]){ const l=r.protetta.filter(c=>c.nome===k), w=peggiore(l,'velocita');
  console.log(`  ${k.padEnd(36)} ${l.length} casi · protezione fino a ${Math.max(...l.map(c=>c.protezione)).toFixed(0)}° · spalle fino a ${w.velocita.toFixed(0)}°/s (${nome(w)})`); }
if(dettagli){
  for(const c of r.dorso) console.log(`    ${nome(c)}: dorso ${c.dorsoK.toFixed(2)} incl ${c.inclPrima.toFixed(0)}°→${c.inclDopo.toFixed(0)}° salto ${c.salto.toFixed(1)}° scatto ${c.scatto.toFixed(1)}° fisica ${c.fisica.toExponential(1)} ${JSON.stringify(c.traccia.slice(0,24))}`);
  for(const c of r.davanti) console.log(`    ${nome(c)}: ok ${c.ok} partito ${c.partito} disteso ${c.orizInizio.toFixed(2)} fotogrammi ${c.fotogrammi} passo ${(c.passo*100).toFixed(1)} cm sbalzo ${(c.sbalzo*100).toFixed(1)} cm ${JSON.stringify(c.traccia)}`);
  for(const c of r.interrotto) console.log(`    ${nome(c)}: ok ${c.ok} partito ${c.partito} disteso ${c.oriz.toFixed(2)} fotogrammi ${c.fotogrammi} passo ${(c.passo*100).toFixed(1)} cm sbalzo ${(c.sbalzo*100).toFixed(1)} cm ${JSON.stringify(c.traccia)}`);
  for(const c of r.protetta) console.log(`    ${nome(c)}: ok ${c.ok} partito ${c.partito} protezione ${c.protezione.toFixed(0)}° spalle ${c.velocita.toFixed(0)}°/s fisica ${c.fisica.toExponential(1)} ${JSON.stringify(c.traccia)}`);
}
for(const c of r.dorso){
  assert.ok(c.dorsoK>0.9&&c.inclPrima<-15,'la scena parte dal dorso: '+nome(c)+` ${c.dorsoK.toFixed(2)} ${c.inclPrima.toFixed(0)}°`);
  assert.ok(c.inclDopo>c.inclPrima+15,'il corpo esce dal dorso: '+nome(c)+` ${c.inclDopo.toFixed(0)}°`);
  assert.ok(c.fisica<1e-10,'p.J e p.ballW della posa fisica: '+nome(c)+' '+c.fisica);
  if(prima) continue;
  assert.ok(c.salto<=SOGLIE.inclinazione,`inclinazione oltre ${SOGLIE.inclinazione}° in un fotogramma: ${nome(c)} ${c.salto.toFixed(1)}°`);
  assert.ok(c.scatto<=SOGLIE.scatto,`velocità dell'inclinazione cambiata di colpo, oltre ${SOGLIE.scatto}° da un fotogramma all'altro: ${nome(c)} ${c.scatto.toFixed(1)}°`);
}
for(const c of r.davanti){
  assert.ok(c.ok&&c.partito&&c.orizInizio>0.8&&c.fotogrammi>=5,'il gesto parte dal nuoto con la palla davanti: '+nome(c)+` ${c.orizInizio.toFixed(2)} ${c.fotogrammi}`);
  assert.ok(c.fisica<1e-10,'p.J e p.ballW della posa fisica: '+nome(c)+' '+c.fisica);
  if(prima) continue;
  const sp=SOGLIE.palla[tipo(c)], sb=SOGLIE.sbalzo[tipo(c)];
  assert.ok(c.passo<=sp,`palla disegnata oltre ${sp*100} cm in un fotogramma: ${nome(c)} ${(c.passo*100).toFixed(1)}`);
  assert.ok(c.sbalzo<=sb,`velocità della palla disegnata cambiata di colpo, oltre ${sb*100} cm: ${nome(c)} ${(c.sbalzo*100).toFixed(1)} cm`);
}
for(const c of r.interrotto){
  assert.ok(c.ok&&c.partito&&c.oriz>0.8&&c.fotogrammi>=65,'dopo l\'interruzione il giocatore nuota e passa: '+nome(c)+` ${c.oriz.toFixed(2)} ${c.fotogrammi}`);
  assert.ok(c.fisica<1e-10,'p.J e p.ballW della posa fisica: '+nome(c)+' '+c.fisica);
  if(prima) continue;
  assert.ok(c.passo<=SOGLIE.palla.passaggio,`palla disegnata oltre ${SOGLIE.palla.passaggio*100} cm in un fotogramma: ${nome(c)} ${(c.passo*100).toFixed(1)}`);
  assert.ok(c.sbalzo<=SOGLIE.sbalzo.passaggio,`velocità della palla disegnata cambiata di colpo, oltre ${SOGLIE.sbalzo.passaggio*100} cm: ${nome(c)} ${(c.sbalzo*100).toFixed(1)} cm`);
}
for(const c of r.protetta){
  assert.ok(c.ok&&c.partito,'il gesto parte: '+nome(c));
  assert.ok(c.fisica<1e-10,'p.J e p.ballW della posa fisica: '+nome(c)+' '+c.fisica);
  const sv=SOGLIE.spalle[tipo(c)];
  if(!prima) assert.ok(c.velocita<=sv,`spalle oltre ${sv}°/s tra palla protetta e gesto: ${nome(c)} ${c.velocita.toFixed(0)}`);
}
const protetteVere=r.protetta.filter(c=>c.protezione>30).length;
assert.ok(protetteVere>=r.protetta.length/3,`le scene esercitano la protezione: ${protetteVere}/${r.protetta.length} con il busto girato oltre 30°`);
console.log(prima?'(confronto: soglie non applicate)':`PASS naturalezza v1.09: dorso ${r.dorso.length} casi ≤ ${SOGLIE.inclinazione}°/fotogramma, palla davanti ${r.davanti.length} casi ≤ ${SOGLIE.palla.tiro*100}/${SOGLIE.palla.passaggio*100} cm (tiro/passaggio) e sbalzo ≤ ${SOGLIE.sbalzo.tiro*100}/${SOGLIE.sbalzo.passaggio*100} cm, gesto interrotto ${r.interrotto.length} casi entro le soglie del passaggio, palla protetta ${r.protetta.length} casi (${protetteVere} girati oltre 30°) ≤ ${SOGLIE.spalle.tiro}/${SOGLIE.spalle.tenuta}/${SOGLIE.spalle.passaggio}°/s (tiro/tenuta/passaggio), p.J e p.ballW invariati`);
