// Highlights v1.59, la voce: regia di produzione, catalogo registrato e durate vere. Nessun browser e nessun audio suonato.
// Una serie di cinque azioni come a fine tempo: la voce chiama il tiro prima che si veda l'esito, commenta l'esito giusto, non
// ripete una frase, non parla di un'azione già passata e tace quando si salta.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { REGIA, FAMIGLIE, FREQUENZE } from '../src/telecronaca/avvio.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { snapshotMatch, snapshotPlayer } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';

const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const database=json('../src/dati/rose-db.json').tutti;
const squadre=['ITA','HUN'].map((codice,idx)=>{
  const t={codice,short:codice,name:codice,idx,dir:idx?-1:1,score:3+idx,rosa:database[codice].slice(0,14)};
  t.players=t.rosa.slice(0,7).map((g,i)=>({uid:`${idx}-${i}`,num:g.num,name:g.nome,scheda:g,team:t,isGK:i===0,mano:g.mano||'D',x:0,z:0,fx:1,fz:0}));
  return t;
});
const scelto=catalogoPartita({catalog:json('../src/telecronaca/dati/frasi-audio-v123.json'),manifest:json('../src/telecronaca/dati/audio-v123.json'),
  nomi:json('../src/telecronaca/dati/nomi-audio-v121.json'),teams:squadre});
const frasi=applicaCurazione(scelto.phrases), perId=new Map(frasi.map(f=>[f.id,f]));
const chiave=v=>JSON.stringify([v.speaker,v.text]), clip=new Map(scelto.manifest.clips.map(c=>[chiave(c),c]));

const tiro=(extra={})=>({revision:1,releaseKey:'k',type:'shot',penalty:false,distance:6.5,variant:null,lob:false,skip:false,bounced:false,
  goalkeeperDisplacement:.1,goalkeeperTouch:false,defenderTouch:false,...extra});
const A=i=>snapshotPlayer(squadre[0].players[i]), B=i=>snapshotPlayer(squadre[1].players[i]);
const AZIONI=[
  {tipo:'gol',tiratore:A(3),portiere:null,tiro:tiro(),fatti:{tipo:'gol',contesto:'gol',scartoDopo:2}},
  {tipo:'parata',tiratore:B(4),portiere:A(0),tiro:tiro({distance:5.4}),fatti:{tipo:'parata',trattenuta:false}},
  {tipo:'gol',tiratore:B(2),portiere:null,tiro:tiro({type:'polso',distance:3.4}),fatti:{tipo:'gol',contesto:'pareggio',scartoDopo:0}},
  {tipo:'traversa',tiratore:A(5),portiere:null,tiro:tiro({distance:8.6}),fatti:{tipo:'traversa'}},
  {tipo:'quasi',tiratore:A(2),portiere:null,tiro:tiro(),fatti:{tipo:'quasi'}},
];
const ATTESO={gol:['goal','equalizer','lead_change','penalty_goal'],parata:['save','penalty_saved'],palo:['post'],traversa:['crossbar'],quasi:[]};
// Tempi misurati sulle riprese vere: rilascio dopo circa un secondo, esito poco dopo, tre secondi in tutto
const RILASCIO=1150, ESITO=1900, DURATA=2950, SIGLA=300;

function prova(seme,salta=Infinity){
  let ora=1000,attiva=null,indice=-1;
  const game={state:'countdown',period:2,clock:180,time:300,shot:28,possTeam:squadre[0]},ball={state:'held',x:0,z:0};
  const dette=[],eventi=[],scarti=[];
  const engine=createCommentaryEngine({phrases:frasi,clock:()=>ora,onDebug:e=>scarti.push(e.reason),
    config:{autoPump:false,familyCooldownMs:FAMIGLIE,seed:seme,seedPerMatch:true,...REGIA,replayAnalystChance:.85,nameShare:.4,...FREQUENZE.normale},
    output:{canPlay:u=>clip.has(chiave(u))||'missing-clip',durationMs:u=>clip.get(chiave(u)).duration*1000,
      play(u,cb){
        assert.equal(attiva,null,'una sola voce per volta');
        const d={t:ora,fine:ora+clip.get(chiave(u)).duration*1000,evento:u.sourceEvent,id:u.phraseId,testo:u.text,voce:u.speaker,azione:indice};
        assert.ok(perId.get(u.phraseId).requiredFacts.every(f=>u.sourceEvent.facts.includes(f)),'solo fatti della stessa azione');
        dette.push(d);attiva={d,cb};
        return {stop(){ d.interrotta=ora;attiva=null; }};
      }}});
  const adapter=createCommentaryAdapter({now:()=>ora,onContext:c=>{ engine.setContext(c);engine.setPaused(c.phase==='menu'||c.state==='paused'); },
    onEvent:e=>{ eventi.push(e);engine.push(e); },
    readState:()=>snapshotMatch({game,ball,teams:squadre,stat:null,halfLength:12.5,
      highlight:indice>=0&&game.state!=='paused'?{id:`1:${indice}`}:null})});
  adapter.poll();
  const inizio=ora+500,fine=inizio+SIGLA+AZIONI.length*DURATA,fatto=new Set();
  for(;ora<fine+3000;ora+=1000/60){
    if(attiva&&ora>=attiva.d.fine){ const {cb}=attiva;attiva=null;cb.onEnd(); }
    const t=ora-inizio-SIGLA,k=Math.floor(t/DURATA);
    if(ora-inizio>=salta||k>=AZIONI.length){ if(indice>=0){ indice=-1;game.state='paused'; } }
    else if(k>=0){
      indice=k;const a=AZIONI[k],u=t-k*DURATA;
      for(const [momento,quando] of [['tiro',RILASCIO-550],['esito',ESITO-50]]){
        const nome=k+momento;if(u<quando||fatto.has(nome))continue;fatto.add(nome);
        emettiSegnale('highlight',{id:`1:${k}`,momento,...a,anticipo:Math.max(0,ESITO-u)});
        engine.pump();
      }
    }
    if(Math.floor(ora/250)!==Math.floor((ora-1000/60)/250)){ adapter.poll();engine.pump(); }
  }
  adapter.dispose();engine.dispose();
  return {dette,eventi,inizio,fine};
}

// Il segnale della telecamera arriva nel frame prima del pump. Un esito
// dell’ultima azione rimane identificabile anche in attesa di un MP3 freddo.
{
  let ora=0,pronto=false,finisciDecodifica,partita;
  const game={state:'countdown',period:2,clock:180,time:300,shot:28,possTeam:squadre[0]};
  const snapshot=()=>snapshotMatch({game,ball:{state:'held',x:0,z:0},teams:squadre,highlight:{id:'4:2'}});
  const engine=createCommentaryEngine({phrases:frasi,clock:()=>ora,config:{...REGIA,autoPump:false},
    output:{canPlay:u=>clip.has(chiave(u))?(pronto||'clip-not-ready'):'missing-clip',
      durationMs:u=>clip.get(chiave(u))?.duration*1000,
      warm:()=>new Promise(resolve=>{finisciDecodifica=resolve;}),
      play(u,cb){partita={u,cb};return {stop(){partita=null;}};}}});
  const adapter=createCommentaryAdapter({now:()=>ora,onContext:c=>engine.setContext(c),
    onEvent:e=>engine.push(e),readState:snapshot});
  const esito=()=>emettiSegnale('highlight',{id:'4:2',momento:'esito',...AZIONI[0],ultimo:true});
  esito();
  assert.ok(engine.highlightInAttesa('4:2'));
  assert.equal(engine.highlightInAttesa('4:1'),false);
  engine.pump();
  ora+=2200;
  assert.ok(engine.highlightInAttesa('4:2'),'il decode può impiegare più del TTL di un replay intermedio');
  assert.equal(partita,undefined);
  pronto=true;finisciDecodifica(true);await Promise.resolve();
  engine.pump();
  assert.equal(engine.highlightInAttesa('4:2'),false);
  assert.equal(partita.u.sourceEvent.highlight,'4:2');
  partita.cb.onEnd();
  ora+=100;esito();assert.ok(engine.highlightInAttesa('4:2'));
  ora+=5100;assert.equal(engine.highlightInAttesa('4:2'),false,'nessuna attesa permanente sul caricamento guasto');
  ora+=100;esito();engine.skipReplay();assert.equal(engine.highlightInAttesa('4:2'),false);
  adapter.dispose();engine.dispose();
}

let chiamate=0,esiti=0,attesi=0;
for(let seme=1;seme<=24;seme++){
  const {dette,eventi,inizio,fine}=prova(seme), testi=new Set();
  assert.ok(eventi.every(e=>e.highlight),'solo eventi degli highlights a gara ferma');
  for(const d of dette){
    const k=+d.evento.highlight.split(':')[1], a=AZIONI[k];
    assert.equal(d.azione,k,'la frase parte mentre si vede la sua azione: '+d.testo);
    assert.ok(d.t>=inizio&&d.t<fine,'nessuna frase dopo la fine');
    assert.ok(!testi.has(d.testo),'nessuna frase ripetuta: '+d.testo);testi.add(d.testo);
    const u=d.t-inizio-SIGLA-k*DURATA;
    if(d.evento.type==='shot'){
      assert.ok(d.fine-d.t+u<=ESITO+400,`${d.testo}: finisce prima dell'esito`);chiamate++;
    }else{
      assert.ok(ATTESO[a.tipo].includes(d.evento.type),`${a.tipo}: ${d.evento.type}`);
      if (a.tipo === 'traversa') assert.match(d.testo, /\btraversa\b/iu);
      assert.ok(u>=ESITO-60,'l’esito non si anticipa');esiti++;
    }
  }
  attesi+=AZIONI.filter(a=>ATTESO[a.tipo].length).length;
  if(seme===1)for(const d of dette)console.log(`  ${((d.t-inizio)/1000).toFixed(1)}s ${d.voce==='analyst'?'B':'A'} [${d.evento.type}] ${d.testo}`);
}
assert.ok(esiti/attesi>=.9,`gli esiti si commentano: ${esiti}/${attesi}`);
assert.ok(chiamate>=24*2,'il tiro viene chiamato: '+chiamate);
// Salta apre il menu: la voce si ferma e non riparte
for(let seme=1;seme<=6;seme++){
  const {dette,inizio}=prova(seme,4200);
  assert.ok(dette.every(d=>d.t<inizio+4200),'nessuna frase dopo Salta');
  const ultima=dette.at(-1);assert.ok(ultima.fine<=inizio+4300||ultima.interrotta<=inizio+4600,'la frase in corso si ferma');
}
console.log(`PASS voce highlights: 24 serie, esiti ${esiti}/${attesi}, tiri chiamati ${chiamate}.`);
