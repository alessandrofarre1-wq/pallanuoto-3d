import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch, snapshotPlayer } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';
import { FREQUENZE, FAMIGLIE } from '../src/telecronaca/avvio.js';
import { createMemory } from '../src/telecronaca/memoria.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const phrases=read('src/telecronaca/dati/frasi-audio-v104.json').phrases;
const manifest=read('src/telecronaca/dati/audio-v104.json');
assert.equal(phrases.length,58); assert.equal(manifest.clips.length,58);
const old=read('src/telecronaca/dati/audio-v102.json');
for(const clip of old.clips)assert.deepEqual(manifest.clips.find(c=>c.id===clip.id),clip,'le26registrazioni precedenti restano identiche');
for(const clip of manifest.clips){
  const phrase=phrases.find(p=>p.id===clip.phraseId);
  assert.equal(phrase.text,clip.text);assert.equal(phrase.speaker,clip.speaker);
  assert.equal(createHash('sha256').update(fs.readFileSync(new URL('../public/'+clip.url.slice(2),import.meta.url))).digest('hex'),clip.sha256);
}
assert.ok(manifest.clips.reduce((n,c)=>n+c.duration,0)*48000*4<24*1024*1024,'precaricamento entro24MiB anche a48kHz mono');

const teams=[0,1].map(idx=>({idx,dir:idx?-1:1,score:0,codice:idx?'HUN':'ITA',players:[]}));
for(const t of teams)t.players=[0,1,2].map(n=>({team:t,scheda:{id:n},num:n+1,isGK:n===0,x:t.idx?-8:1,z:n,stamina:1}));
const game={state:'play',period:1,clock:170,shot:25,time:10,possTeam:teams[0]};
const ball={state:'held',holder:teams[0].players[1],x:1,z:1};
const snap=()=>snapshotMatch({game,ball,teams,stat:{},halfLength:12.5});
assert.equal(snap().quietAnalysisAllowed,true);
ball.holder.x=8;assert.equal(snap().quietAnalysisAllowed,false,'niente analisi vicino alla porta');ball.holder.x=1;
teams[1].players[1].x=2;assert.equal(snap().quietAnalysisAllowed,false,'niente analisi sotto pressione');teams[1].players[1].x=-8;
game.shot=7;assert.equal(snap().quietAnalysisAllowed,false);game.shot=25;
game.period=4;game.clock=100;assert.equal(snap().quietAnalysisAllowed,false,'finale equilibrato riservato alla diretta');game.period=1;game.clock=170;
ball.state='flight';ball.kind='shot';assert.equal(snap().quietAnalysisAllowed,false);ball.state='held';

const events=[];
const adapter=createCommentaryAdapter({readState:snap,onEvent:e=>events.push(e)});
function pass(from,to,revision){
  const shooter=snapshotPlayer(from),receiver=snapshotPlayer(to);
  const count=events.length;
  emettiSegnale('pass_released',{shooter,revision});
  assert.equal(events.length,count,'il lancio non certifica la ricezione');
  ball.holder=to;emettiSegnale('ball_received',{receiver,passRevision:revision});
}
const a=teams[0].players[1],b=teams[0].players[2];a.z=-4;b.z=4;b.x=3;
pass(a,b,1);assert.equal(events.at(-1).facts.includes('pass.circulationEstablished'),false);
assert.ok(events.at(-1).facts.includes('pass.crossedWidth'));assert.ok(events.at(-1).facts.includes('pass.longConfirmed'));
pass(b,a,2);assert.ok(events.at(-1).facts.includes('pass.circulationEstablished'));
game.possTeam=teams[1];ball.holder=teams[1].players[1];adapter.poll();
game.possTeam=teams[0];ball.holder=a;adapter.poll();pass(a,b,3);
assert.equal(events.at(-1).facts.includes('pass.circulationEstablished'),false,'cambio possesso azzera la sequenza');adapter.dispose();

let now=0,active=null,peak=0;const spoken=[];
const output={canPlay:()=>true,play(u,cb){assert.equal(active,null,'una sola voce');active={u,cb};peak=Math.max(peak,1);spoken.push(u);return{stop(){active=null;}};}};
const engine=createCommentaryEngine({phrases,output,clock:()=>now,config:{...FREQUENZE.normale,familyCooldownMs:FAMIGLIE,analystRatio:1}});
const context={matchId:'prova',phase:'live',state:'play',period:1,clock:170,score:[0,0],possession:0,quietAnalysisAllowed:true,ball:{holder:{identity:'ITA:2'}}};
engine.setContext(context);
const passEvent={id:'pass-1',type:'pass',time:0,ttl:1600,context,facts:['pass.receptionConfirmed','pass.sameSequenceIdentity','pass.circulationEstablished']};
engine.push(passEvent);assert.equal(active.u.speaker,'play_by_play');
now=1000;const cb=active.cb;active=null;cb.onEnd();now=2600;engine.pump();
assert.equal(active.u.speaker,'analyst','analisi collegata dopo fine reale+silenzio, oltreTTL del passaggio');
assert.equal(active.u.chainId,spoken[0].chainId);
const shotContext={...context,ball:{state:'flight',kind:'shot',shot:{revision:1}}};
engine.setContext(shotContext);engine.push({id:'shot-1',type:'shot',ttl:1100,context:shotContext,facts:['shot.actualRelease','shot.shooterSnapshot']});
assert.equal(active,null,'il tiro interrompe Orus immediatamente');
now=3400;engine.pump();assert.equal(active.u.speaker,'play_by_play');assert.equal(active.u.sourceEvent.type,'shot');
engine.dispose();assert.equal(peak,1);

now=0;active=null;
const pressure=createCommentaryEngine({phrases,output,clock:()=>now,config:{...FREQUENZE.normale,analystRatio:1}});
pressure.setContext(context);pressure.push(passEvent);now=1000;const end=active.cb;active=null;end.onEnd();now=2600;pressure.pump();
assert.equal(active.u.speaker,'analyst');pressure.setContext({...context,quietAnalysisAllowed:false});
assert.equal(active,null,'la pressione reale chiude la finestra del tecnico');pressure.dispose();

const memory=createMemory(),phrase=phrases.find(p=>p.family==='v104:pass');
memory.record({phraseId:phrase.id,family:phrase.family},0);
assert.equal(memory.canUse(phrase,44999,{familyCooldownMs:FAMIGLIE}).reason,'phrase-cooldown');
assert.equal(memory.canUse(phrase,45000,{familyCooldownMs:FAMIGLIE}).ok,true);
assert.equal(memory.canUse({...phrase,id:'variante'},4999,{familyCooldownMs:FAMIGLIE}).reason,'family-cooldown');
assert.equal(memory.canUse({...phrase,id:'variante'},5000,{familyCooldownMs:FAMIGLIE}).ok,true);

// Non pronunciare una ricezione ormai superata mentre un'altra clip occupava l'uscita.
now=0;active=null;const stale=createCommentaryEngine({phrases,output,clock:()=>now});stale.setContext(context);
stale.push({id:'goal',type:'goal',facts:['goal.confirmed'],context});
stale.push({...passEvent,id:'queued-pass'});stale.setContext({...context,ball:{holder:{identity:'ITA:3'}}});
assert.ok(stale.getDebug().log.some(e=>e.reason==='stale-pass'));stale.dispose();
console.log('PASS continuità:58clip integre,26riusate,cache48kHz,finestre reali,passaggi confermati/reset,dialogo,interruzione tiro,una voce e ricezioni scadute');
