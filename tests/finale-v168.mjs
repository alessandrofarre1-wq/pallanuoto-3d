// Finale punto a punto (v1.68): ultimo minuto con il risultato in bilico. Prima le regole (quando comincia, il ritmo della tribuna, le frasi
// scelte dalla telecronaca), poi nel gioco vero il tabellone e il pubblico. Uso: node tests/finale-v168.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { FINALE_TESO, TIFO_FINALE, creaTifoFinale, finaleTeso, golDaFinale } from '../src/finale.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { REGIA, FAMIGLIE, FREQUENZE } from '../src/telecronaca/avvio.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);
const squadre=(a,b)=>[{score:a,idx:0},{score:b,idx:1}], gara=(o={})=>({state:'play',period:4,clock:40,rigoriFinali:null,possTeam:null,...o});

// ---------- quando ----------
assert.ok(finaleTeso(gara(),squadre(7,7))&&finaleTeso(gara({clock:60}),squadre(7,8))&&finaleTeso(gara({state:'stop'}),squadre(8,7)));
for(const [g,s,perche] of [[gara({clock:60.1}),[7,7],'manca più di un minuto'],[gara({period:3}),[7,7],'non è l’ultimo tempo'],[gara(),[9,7],'due reti di scarto'],
  [gara({rigoriFinali:{}}),[7,7],'serie di rigori'],[gara({state:'over'}),[7,7],'partita finita'],[gara({state:'menu'}),[7,7],'menu']])assert.equal(finaleTeso(g,squadre(...s)),false,perche);
{ const [a,b]=squadre(8,7);
  assert.ok(golDaFinale(gara(),a,b),'sorpasso');a.score=9;assert.ok(golDaFinale(gara(),a,b),'il +2 che chiude la partita in bilico');
  a.score=10;assert.ok(!golDaFinale(gara(),a,b));a.score=8;assert.ok(!golDaFinale(gara({clock:90}),a,b)); }

// ---------- la tribuna: una ondata a ogni attacco, sempre più forte e più fitta ----------
{
  const s=squadre(7,7),onde=[],g=gara({clock:75,possTeam:s[0]}),tifo=creaTifoFinale((forza,t,ultimi)=>onde.push({forza,t,ultimi,clock:g.clock}));
  for(;g.clock>0;g.clock-=1/60){ g.possTeam=g.clock>45?s[0]:s[1]; g.state=g.clock<30&&g.clock>28?'stop':'play'; tifo.osserva(g,s); }
  assert.ok(onde[0].clock<=60&&onde[0].clock>59.9,'comincia con l’ultimo minuto');
  assert.ok(onde.some(o=>o.t===s[1]&&o.clock>44.9&&o.clock<=45),'nuovo attacco, nuova ondata');
  assert.ok(onde.every((o,i)=>!i||o.forza>onde[i-1].forza),'la forza cresce');
  assert.ok(onde[0].forza<.4&&onde.at(-1).forza>.75);assert.ok(!onde.some(o=>o.clock<30&&o.clock>28),'a gioco fermo non parte');
  const passi=l=>l.slice(1).map((o,i)=>l[i].clock-o.clock), fine=onde.filter(o=>o.ultimi);
  assert.ok(passi(onde).every(p=>p>=TIFO_FINALE.pausa-.02&&p<=TIFO_FINALE.passo+2.1));assert.ok(fine.length>=3&&fine[0].clock<=FINALE_TESO.ultimi);
  assert.ok(tifo.acceso());s[0].score=9;tifo.osserva(g,s);assert.equal(tifo.acceso(),false,'a +2 si spegne');
}

// ---------- telecronaca: le registrazioni già fatte per il finale stretto, e un ritmo più serrato ----------
const frasi=applicaCurazione(JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v123.json',import.meta.url),'utf8')).phrases);
const tarda=new Set(frasi.filter(p=>p.requiredFacts?.includes('late_game')).map(p=>p.id));
const FATTI={
  save:['shot.goalkeeperContactConfirmed','contact.playerIsGoalkeeper','shot.finalOutcomeResolved','shot.finalOutcomeNoGoal','score.teamLeading','save.heldConfirmed'],
  ordinary_foul:['foul.ordinaryConfirmed'],
  pass:['pass.receptionConfirmed','pass.sameSequenceIdentity','pass.perimeterReception','pass.circulationEstablished'],
};
// Durata vera di ogni registrazione, una voce alla volta, un fatto ogni 2 s per un minuto: serrato come un finale combattuto.
const durate=new Map(JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/audio-v123.json',import.meta.url),'utf8')).clips.map(c=>[c.phraseId,c.duration*1000]));
function voce(teso,seed,frequenza='normale'){
  let ora=0,attiva=null;const dette=[],fatti=['late_game','period.isFinalRegulation','final_period','one_goal_gap'];
  const motore=createCommentaryEngine({phrases:frasi,clock:()=>ora,config:{autoPump:false,familyCooldownMs:FAMIGLIE,seed,...REGIA,nameShare:.4,...FREQUENZE[frequenza]},
    output:{canPlay:u=>durate.has(u.phraseId),durationMs:u=>durate.get(u.phraseId),
      play(u,o){ assert.equal(attiva,null);const mia=attiva={fine:ora+durate.get(u.phraseId),o};dette.push({ora,id:u.phraseId,tipo:u.eventType,testo:u.text});return {stop(){ if(attiva===mia)attiva=null; }}; }}});
  const contesto={matchId:'m',phase:'live',state:'play',period:4,clock:50,shotClock:20,score:[7,8],possession:0,tightFinish:teso,ball:{state:'held',holder:{identity:'a'}}};
  const tipi=['pass','pass','ordinary_foul','pass','pass','save'];
  motore.reset('m');motore.setContext(contesto);
  for(let n=0;n<600;n++,ora+=100){
    if(attiva&&ora>=attiva.fine){ const {o}=attiva;attiva=null;o.onEnd(); }
    if(n%20===0){ const type=tipi[(n/20)%tipi.length];motore.push({id:`e${n}`,type,ttl:3500,facts:[...fatti,...FATTI[type]],context:contesto}); }
    motore.pump();
  }
  return dette;
}
{
  const quota=l=>{ const f=l.filter(d=>d.tipo!=='pass');return f.filter(d=>tarda.has(d.id)).length/f.length; };      // falli e parate
  for(const f of Object.keys(FREQUENZE)){
    const normale=[1,2,3].flatMap(s=>voce(false,s,f)),teso=[1,2,3].flatMap(s=>voce(true,s,f));
    assert.ok(quota(teso)>quota(normale)+.4,`${f}: frasi da finale stretto ${quota(normale)} → ${quota(teso)}`);
    assert.ok(teso.length>normale.length*1.1,`${f}: la voce incalza, ${normale.length} → ${teso.length}`);
    console.log(`telecronaca ${f}: ${normale.length/3|0} → ${teso.length/3|0} frasi al minuto, da finale stretto ${Math.round(quota(normale)*100)}% → ${Math.round(quota(teso)*100)}%`);
  }
}

// ---------- nel gioco ----------
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:foto?2:1});
  const page=await context.newPage(), errors=[];
  page.setDefaultTimeout(180000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{ if(m.type()==='error')errors.push(m.text()); });
  await page.addInitScript(()=>{
    let seed=41;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__frame=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(async()=>{ const H=window.__pallanuoto;window.__A=await import('/src/grafica/ambiente-animato.js');window.__C=await import('/src/cronaca.js');
    window.__disegna=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.game.autoplay=true;document.getElementById('goBtn').click();
    window.__detti=[];window.__C.ascoltatori.push((tipo,testo)=>window.__detti.push(testo)); });
  await page.waitForFunction(()=>window.__A.ambientePronto,null,{polling:100,timeout:60000});
  const passa=n=>page.evaluate(n=>{ for(let i=0;i<n;i++)window.__frame(); },n);
  await passa(300);
  // il tabellone si aggiorna ogni 0,05 s: cinque fotogrammi bastano. Punteggio e cronometro messi a mano: qui si prova la vista, non la partita
  const porta=(clock,a,b)=>page.evaluate(([clock,a,b])=>{ const H=window.__pallanuoto;H.game.period=4;H.game.clock=clock;H.teams[0].score=a;H.teams[1].score=b;for(let i=0;i<5;i++)window.__frame(); },[clock,a,b]);
  const vista=()=>page.evaluate(()=>{ const h=document.getElementById('hud'),c=document.getElementById('clock'),r=x=>x.getBoundingClientRect(),p=document.getElementById('player');
    return { finale:h.classList.contains('finale'),ultimi:h.classList.contains('ultimi'),testo:c.textContent,grande:parseFloat(getComputedStyle(c).fontSize),largo:r(h).width,destra:r(h).right,
      giocatore:p.hidden?innerWidth:r(p).left,resta:h.style.getPropertyValue('--resta'),evento:window.__A.diagnosiAmbiente().folla.evento,detti:window.__detti.filter(t=>t.startsWith('Ultimo minuto')),clock:window.__pallanuoto.game.clock }; });
  const scatta=async n=>{ if(!foto)return; fs.mkdirSync(foto,{recursive:true});
    await page.evaluate(()=>{ const H=window.__pallanuoto;H.renderer.render=window.__disegna;window.__frame();window.__ridisegna?.();H.renderer.render=()=>{}; });
    await page.screenshot({path:path.join(foto,`${n}.png`),timeout:60000}); };
  await porta(75,7,7);let v=await vista();
  assert.ok(!v.finale&&v.testo==='1:15',JSON.stringify(v));const normale=v;await scatta('0-normale');
  await porta(60,9,7);v=await vista();assert.ok(!v.finale&&!v.detti.length,'due reti di scarto: tabellone di sempre');
  await porta(59,7,7);v=await vista();
  assert.ok(v.finale&&!v.ultimi&&v.testo==='0:59',JSON.stringify(v));assert.ok(v.grande>normale.grande+3);
  assert.deepEqual(v.detti,['Ultimo minuto · parità']);assert.ok(Math.abs(v.resta-59/60)<.01);
  assert.equal(v.evento,2,'la tribuna batte le mani e alza i pugni');await passa(30);await scatta('1-ultimo-minuto');
  await porta(9.5,7,8);v=await vista();
  assert.ok(v.ultimi&&/^9\.[345]$/.test(v.testo),v.testo);await passa(50);v=await vista();await scatta('2-ultimi-secondi');
  assert.equal(v.evento,4,'negli ultimi secondi tutta la tribuna');assert.equal(v.detti.length,1,'l’avviso compare una volta sola');
  // lo spazio: il tabellone più largo non arriva al pannello del giocatore su nessuno schermo
  for(const [width,height] of [[844,390],[667,375],[568,320],[1180,820]]){
    await page.setViewportSize({width,height});await porta(9.5,7,8);await page.evaluate(()=>{ window.__pallanuoto.teams[0].score=17;window.__pallanuoto.teams[1].score=18;for(let i=0;i<5;i++)window.__frame(); });
    v=await vista();assert.ok(v.ultimi&&v.destra<=v.giocatore+.5,`${width}×${height}: tabellone fino a ${v.destra}, giocatore da ${v.giocatore}`);await scatta(`3-${width}`);
  }
  await page.setViewportSize({width:844,height:390});
  // il gol che decide e il fischio finale
  await porta(5,9,7);v=await vista();assert.ok(!v.finale&&!/\./.test(v.testo),'a +2 torna il tabellone di sempre');
  await porta(2,8,7);await page.evaluate(()=>{ const H=window.__pallanuoto;for(let i=0;i<1200&&H.game.state!=='over';i++){ H.game.clock=Math.min(H.game.clock,.05);window.__frame(); } for(let i=0;i<5;i++)window.__frame(); });
  v=await vista();assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'over');
  assert.equal(v.finale,false);assert.ok([2,3].includes(v.evento),`la tribuna saluta il fischio finale (${v.evento})`);
  assert.deepEqual(errors,[]);
  console.log(`PASS finale punto a punto: tabellone da ${Math.round(normale.largo)} a ${Math.round(v.largo||0)} px`);
}finally{ await browser?.close();await server.close(); }
