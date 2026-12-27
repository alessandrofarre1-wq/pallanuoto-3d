import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch, snapshotPlayer } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { dettagliDiEsito } from '../src/telecronaca/letture-esito.js';
import { eligiblePhrase, selectPhrase } from '../src/telecronaca/selettore.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { indiceComposizioni, golDiSoloPunteggio } from '../src/telecronaca/composizioni.js';

const teams = ['ITA', 'HUN'].map((codice, idx) => ({idx, codice, dir: idx ? -1 : 1, score: 0, players: []}));
for (const team of teams) team.players = Array.from({length:7}, (_, i) => ({
  uid: team.idx * 20 + i, team, num: i + 1, name: team.codice + (i + 1), scheda:{id:i}, isGK: !i,
  x:10, z:.5, pf:0, excluded:false, stamina:1,
}));
const [att, dif] = teams, attaccante = att.players[3], marcatore = dif.players[2];
const game = {state:'play', period:1, shot:24, time:0, clock:180, possTeam:att};
const ball = {state:'held', holder:attaccante, kind:null, revisioneTiro:1};
const stat = {squadre: [{superiorita:0},{superiorita:0}]};
let ascolta, evento;
const errori = [];
const adapter = createCommentaryAdapter({
  readState: () => snapshotMatch({game,ball,teams,stat,generation:1,periodLength:180,halfLength:12.5,halfWidth:10}),
  subscribeAnnouncements: f => { ascolta=f; return () => {}; }, onEvent:e => {evento=e;}, onDebug:e=>errori.push(e),
});
function notifica(tipo, titolo, p, extra={}, dettaglio='') {
  ascolta(tipo, titolo, {titolo,p,squadra:p.team,extra,dettaglio});
}
function ha(...fatti) {
  for (const fatto of fatti) assert.ok(evento.facts.includes(fatto), evento.type + ' senza ' + fatto);
}
function escludi(simultanea=false) {
  marcatore.excluded=true;
  game.possTeam=att; ball.holder=attaccante;
  stat.squadre[0].superiorita++;
  notifica('espulsione','Espulsione',marcatore,{origine:'centro',simultanea});
}
function rientra(causa) {
  marcatore.excluded=false;
  notifica('info','Rientro',marcatore,{},causa);
}
try {
  attaccante.freeThrow=true;
  notifica('fallo','Fallo',marcatore,{battitoreUid:attaccante.uid});
  ha('foul.insideSix','foul.centralLane');
  notifica('fallo','Fallo',marcatore,{battitoreUid:555});
  assert.ok(!evento.facts.some(f => f.startsWith('foul.') && f !== 'foul.ordinaryConfirmed'));
  notifica('fallo','Fallo in attacco',attaccante,{breve:'blocco irregolare'});
  ha('foul.illegalScreen','possession.awardedToOpponent');
  notifica('fallo','Fallo in attacco',attaccante,{breve:'testo sconosciuto'});
  assert.ok(!evento.facts.includes('foul.illegalScreen'));

  escludi(); ha('sanction.sixAgainstFive','sanction.firstPowerPlay','sanction.atCenter');
  rientra('fine espulsione'); ha('reentry.powerPlayExpiredScoreless','reentry.backToFullStrength');
  escludi(); ha('sanction.secondPowerPlay');
  ball.holder=dif.players[0];game.possTeam=dif;marcatore.excluded=false;
  emettiSegnale('reentry_after_recovery',{player:snapshotPlayer(marcatore)});
  ha('reentry.powerPlayLostPossession','reentry.possessionRegained','reentry.backToEven');
  assert.ok(!evento.facts.includes('reentry.powerPlayExpiredScoreless'));
  escludi(); ha('sanction.thirdPowerPlay');
  att.score++; rientra('fine espulsione');
  assert.ok(!evento.facts.includes('reentry.powerPlayExpiredScoreless'));
  escludi(true);assert.ok(!evento.facts.includes('sanction.sixAgainstFive'));
  dif.players[5].excluded=true;
  rientra('fine espulsione');
  assert.ok(!evento.facts.includes('reentry.backToEven'));
  assert.ok(!evento.facts.includes('reentry.powerPlayExpiredScoreless'));
  assert.deepEqual(errori,[]);
} finally { adapter.dispose(); }

// Se il solo fatto che distingue un tiro è la mano destra, si può
// riconoscere il vero tiratore. Una beduina conserva la precedenza.
const battutaTiro = {event:'shot',speaker:'play_by_play',editorialTier:'preferred',
  editorialValue:8,mode:'guarded',requiredFacts:['shot.actualRelease']};
const destro = {...battutaTiro,id:'destro',text:'Va con la destra!',requiredFacts:['shot.rightHandedAtRelease']};
const nomeTiratore = {...battutaTiro,id:'tiratore',text:'Bruni!',kind:'player_name',subject:{role:'shooter',id:'ITA:6'}};
const beduina = {...battutaTiro,id:'beduina',text:'La beduina!',requiredFacts:['shot.gesture.beduina']};
const semplice = {...battutaTiro,id:'prova',text:'Ci prova!'};
const eventoTiro = {type:'shot',facts:['shot.actualRelease','shot.rightHandedAtRelease'],subjectIds:{shooter:'ITA:6'}};
const scegliTiro = (e,candidati,mem=createMemory()) => selectPhrase({phrases:candidati,event:e,memory:mem,now:180000,
  config:{naturalEditorial:true,rotateDecisiveCalls:true,phraseCooldownMs:0},speaker:'play_by_play'})?.phrase;
assert.equal(scegliTiro(eventoTiro,[destro,nomeTiratore,semplice]),nomeTiratore);
assert.equal(scegliTiro({...eventoTiro,facts:[...eventoTiro.facts,'shot.gesture.beduina']},[destro,nomeTiratore,beduina]),beduina);
const giaDestro=createMemory();
giaDestro.record({id:'s0',eventType:'shot',phraseId:destro.id,text:destro.text,speaker:'play_by_play'},1000);
assert.equal(scegliTiro(eventoTiro,[destro,semplice],giaDestro),semplice);
assert.equal(scegliTiro(eventoTiro,[destro],giaDestro),destro);

// Anche come prima parte di una frase composta la spiegazione della
// regola si conta una volta. E il possesso in più appartiene alla stessa
// azione anche quando i segnali di passaggio, tiro e gol hanno ID diversi.
const falloSei={...battutaTiro,id:'sei',event:'ordinary_foul',text:'Fallo fuori dai sei. Può tirare direttamente.',requiredFacts:['foul.outsideSix']};
const falloSemplice={...falloSei,id:'fischio',text:'Può battere, c’è fallo.',requiredFacts:['foul.ordinaryConfirmed'],editorialValue:7};
const fischio={type:'ordinary_foul',facts:['foul.ordinaryConfirmed','foul.outsideSix']};
const dopoFallo=createMemory();
assert.equal(scegliTiro(fischio,[falloSei,falloSemplice],dopoFallo),falloSei);
dopoFallo.record({id:'f',eventType:'ordinary_foul',phraseId:'sei',text:falloSei.text,speaker:'play_by_play',
  parts:[{phraseId:'sei',text:falloSei.text,speaker:'play_by_play'}]},1000);
assert.equal(scegliTiro(fischio,[falloSei,falloSemplice],dopoFallo),falloSemplice);
const uomoInPiu={...semplice,id:'superiorita',text:'Tiro in superiorità!',requiredFacts:['shot.attackingNumericalAdvantage']};
const inPiu={...eventoTiro,facts:[...eventoTiro.facts,'shot.attackingNumericalAdvantage']};
const dopoEspulsione=createMemory();
dopoEspulsione.record({id:'e',eventType:'exclusion',phraseId:'sei-cinque',text:'Sono in sei contro cinque!',speaker:'play_by_play'},176000);
assert.equal(scegliTiro(inPiu,[semplice,uomoInPiu],dopoEspulsione),semplice);
assert.equal(eligiblePhrase(uomoInPiu,inPiu,dopoEspulsione,180000,{rotateDecisiveCalls:true},dopoEspulsione.getHistory(),true).ok,false);

const leggi = nome => JSON.parse(readFileSync(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url)));
const originali = [leggi('raccordi218'),leggi('diretta-estesa218'),leggi('azioni-decisive')];
const possibili = dettagliDiEsito(originali.flatMap(v=>v.phrases));
const risorse = new Map(originali.flatMap(v=>v.clips.map(c=>[c.phraseId,c])));
for (const p of possibili) {
  const clip=risorse.get(p.clipId);
  assert.equal(clip.text,p.text);
  assert.equal(clip.speaker,p.speaker);
  assert.ok(clip.duration>0);
  assert.notEqual(p.id,p.clipId);
}
assert.equal(new Set(possibili.map(p=>p.id)).size,possibili.length);
const esclusioni = [...originali.at(-1).phrases,...possibili];
const primaSuperiorita = esclusioni.find(p=>p.id==='vasca221_exclusion_09');
assert.ok(primaSuperiorita);
assert.ok(![...indiceComposizioni(esclusioni)(primaSuperiorita)].some(
  coppia=>coppia.some(p=>p.clipId==='esito218_020')));
const memoria=createMemory();
const lunga=originali[0].phrases.find(p=>p.id==='raccordo218_155');
const coda=possibili.find(p=>p.clipId===lunga.id && p.event==='save');
const senzaProva={type:'save',facts:coda.requiredFacts.filter(f=>!f.includes('AboveConfigured'))};
assert.equal(eligiblePhrase(coda,senzaProva,memoria,0,{},[],true).ok,false);
const conProva={...senzaProva,facts:coda.requiredFacts};
assert.equal(eligiblePhrase(coda,conProva,memoria,0,{},[],true).ok,true);
assert.equal(eligiblePhrase(coda,conProva,memoria,0,{},[]).ok,false);

// A cache parziale una coda decodificata non deve far sparire l’unica
// apertura utilizzabile. La seconda clip parte solo dopo un esito compatibile.
const tiro = {id:'tiro',event:'shot',text:'Adesso tira!',requiredFacts:['shot.actualRelease'],speaker:'play_by_play',
  editorialTier:'preferred',editorialValue:8,mode:'guarded'};
const contesto = {matchId:'prova',phase:'live',state:'play',period:1,clock:80,shotClock:18,score:[0,0],
  ball:{state:'flight',kind:'shot',shot:{revision:1}}};
let partita;
const engine = createCommentaryEngine({phrases:[tiro,lunga],clock:()=>0,
  output:{canPlay:()=>true,durationMs:u=>u.phraseId===tiro.id?1500:700,play:u=>{partita=u;return{stop(){}};}},
  config:{autoPump:false,naturalEditorial:true,analystRatio:0}});
engine.setContext(contesto);
engine.push({id:'s',type:'shot',context:contesto,ttl:1300,shot:{revision:1},facts:lunga.requiredFacts});
engine.pump();
assert.equal(partita?.phraseId,tiro.id);
engine.dispose();

const rete={...tiro,id:'rete',event:'goal',text:'Ha segnato!',requiredFacts:['goal.confirmed']};
assert.equal(golDiSoloPunteggio(rete),false);
// Il contatto avviene a 300 ms, la chiamata da 900 ms deve riuscire a
// finire. Con un’apertura lunga o saltando il replay, il gol prende subito
// il microfono. I tempi riguardano il player: la simulazione prosegue.
for (const [durataTiro, salta, deveFinire] of [[900,false,true],[1700,false,false],[900,true,false]]) {
  let ora=0;
  const chiamate=[];
  const motore=createCommentaryEngine({phrases:[tiro,rete],clock:()=>ora,
    output:{supportsCompositions:true,canPlay:()=>true,durationMs:u=>u.phraseId==='tiro'?durataTiro:1000,
      play(u,cb){const chiamata={u,cb,ferma:false};chiamate.push(chiamata);return{stop(){chiamata.ferma=true;}};}},
    config:{autoPump:false,naturalEditorial:true,rotateDecisiveCalls:true,composeCalls:true,analystRatio:0,urgentGapMs:0}});
  motore.setContext(contesto);
  motore.push({id:'s',type:'shot',chainId:'tiro',ttl:1600,shot:{revision:1},facts:tiro.requiredFacts,context:contesto});motore.pump();
  ora=300;
  const dopo={...contesto,state:'goal',phase:'pause',score:[1,0],ball:{state:'dead'}};
  motore.setContext(dopo);motore.push({id:'g',type:'goal',chainId:'tiro',ttl:4500,facts:rete.requiredFacts,context:dopo});
  if (salta) motore.skipReplay();
  motore.pump();
  assert.equal(chiamate[0].ferma,!deveFinire);
  if (deveFinire) {
    assert.equal(chiamate.length,1);ora=durataTiro;chiamate[0].cb.onEnd();motore.pump();
  }
  assert.equal(chiamate[1]?.u.phraseId,'rete');
  motore.dispose();
}

const nominale={...rete,kind:'azione_con_nome',id:'rete-nome',text:'Gol di Bruni!',subject:{role:'shooter',id:'ITA:6'},delivery:'rete_nominale'};
const cognome={...rete,id:'cognome',text:'Bruni!',kind:'player_name',subject:nominale.subject,delivery:'gol'};
assert.ok(![...indiceComposizioni([rete,nominale,cognome])(nominale)].some(c=>c.includes(cognome)));
const gol={type:'goal',facts:rete.requiredFacts,subjectIds:{shooter:'ITA:6'}};
const impostazioni={naturalEditorial:true,rotateDecisiveCalls:true,phraseCooldownMs:0};
function scegli(e) {
  return selectPhrase({phrases:[rete,nominale,cognome],event:e,memory:memoria,now:30000,
    config:impostazioni,speaker:'play_by_play'})?.phrase;
}
assert.equal(scegli(gol),nominale);
assert.equal(scegli({...gol,subjectIds:{shooter:'altro'}}),rete);
memoria.record({id:'prima',eventType:'goal',phraseId:nominale.id,text:nominale.text,
  speaker:nominale.speaker,kind:nominale.kind,subjectId:'ITA:6'},0);
assert.equal(scegli(gol),rete);
console.log('PASS tiri, gol nominali, falli e rientri verificati; %d utilizzi di incisioni controllati',possibili.length);
