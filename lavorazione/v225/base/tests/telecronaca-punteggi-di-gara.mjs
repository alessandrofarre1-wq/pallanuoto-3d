import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creaCompositore, indiceComposizioni } from '../src/telecronaca/composizioni.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { resolvePhrase, selectPhrase } from '../src/telecronaca/selettore.js';

const {phrases,clips} = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/punteggi-di-gara.json', import.meta.url)));
assert.equal(phrases.length, 1210);
const registrazioni = new Map(clips.map(c => [c.id, c]));
const autentiche = applicaCurazione(phrases);
const punteggi = new Set();
const mem = createMemory({seed:11});
const config = {naturalEditorial:true, rotateDecisiveCalls:true,composeCalls:true};
for (const frase of autentiche) {
  const score = frase.requiredFacts.find(f => f.startsWith('score.afterForScorer.'));
  assert.ok(score && frase.requiredFacts.includes('goal.confirmed'));
  const [a,b] = score.slice('score.afterForScorer.'.length).split('-').map(Number);
  punteggi.add(score);
  const e = {type:frase.event, facts:frase.requiredFacts, context:{score:[a,b], phase:'live', state:'play'}};
  assert.equal(registrazioni.get(frase.id)?.text, frase.text);
  assert.equal(selectPhrase({phrases:[frase], event:e, memory:mem, now:0, config, speaker:'play_by_play'})?.phrase.id, frase.id);
  for (const fatto of frase.requiredFacts) {
    assert.equal(resolvePhrase(frase, {...e,facts:e.facts.filter(f => f!==fatto)}).ok, false, frase.id+' / '+fatto);
  }
  if (a !== b) {
    const invertito = 'score.afterForScorer.' + b + '-' + a;
    assert.equal(resolvePhrase(frase, {...e,facts:e.facts.map(f => f === score ? invertito : f)}).ok, false, frase.id);
  }
}
assert.equal(punteggi.size, 242);
const singola = autentiche.find(p => p.requiredFacts.includes('shot.bounceObserved'));
const [fatto] = singola.requiredFacts.filter(f => f.startsWith('score.afterForScorer.'));
const tabellone = {...singola,id:'tabellone-prova',text:'È questo il nuovo risultato.',requiredFacts:['goal.confirmed',fatto],semanticGroup:'gol:tabellone'};
const e = {type:singola.event,facts:singola.requiredFacts};
const insieme = [singola,tabellone];
assert.equal(creaCompositore(insieme)({phrase:singola,event:e,accetta:()=>true,random:()=>0}), null, 'seconda lettura dello stesso punteggio');
assert.deepEqual([...indiceComposizioni(insieme)(singola)], []);

const cataloghiPrima = ['frasi-audio-v123','diretta207','bordovasca','azioni-live218','diretta-estesa218','raccordi218','azioni-decisive'];
const eventiGol = new Set(autentiche.map(p => p.event));
const precedenti = cataloghiPrima.flatMap(nome => {
  const d = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url)));
  return d.phrases.filter(p => eventiGol.has(p.event));
});
const tutte = applicaCurazione([...precedenti, ...phrases]);
const nuoveSentite = new Set(), precedentiSentite = new Set();
for (const [i,r] of autentiche.entries()) {
  if (i % 23 !== 0) continue;
  const [a,b] = r.requiredFacts.find(f => f.startsWith('score.afterForScorer.')).slice('score.afterForScorer.'.length).split('-').map(Number);
  const event = {type:r.event, alternativeTypes:r.event==='goal'?[]:['goal'], facts:r.requiredFacts,
    context:{score:[a,b], phase:'live', state:'play', shotClock:23}};
  for (let seed=1;seed<=4;seed++) {
    const scelta = selectPhrase({phrases:tutte,event,memory:createMemory({seed:16497*seed+i}),now:0,config,speaker:'play_by_play'});
    assert.ok(scelta);
    (registrazioni.has(scelta.phrase.id)?nuoveSentite:precedentiSentite).add(scelta.phrase.id);
  }
}
assert.ok(nuoveSentite.size>=5 && precedentiSentite.size>=5, 'Nuove letture di punteggio e vecchie letture sul gol in concorrenza');

const nuova=phrases.find(p=>p.id==='tab223_01_00_1');
const secca={...nuova,id:'tabellone-alternativo',text:'Uno a zero!',semanticGroup:'gol:tabellone',requiredFacts:['goal.confirmed','score.afterForScorer.1-0']};
const heard=new Set();
for(let seed=1;seed<=60;seed++){
  const engine=createCommentaryEngine({phrases:applicaCurazione([nuova,secca]),clock:()=>1000,
    output:{canPlay:()=>true,durationMs:()=>950,play:u=>{heard.add(u.phraseId);return {stop(){}};}},
    config:{naturalEditorial:true,rotateDecisiveCalls:true,composeCalls:true,seed:seed*16497}});
  const context={matchId:'prova',phase:'live',state:'play',period:1,score:[1,0]};
  engine.reset(context.matchId);engine.setContext(context);
  engine.push({id:'goal',matchId:'prova',type:'lead_change',facts:nuova.requiredFacts,context,period:1,time:1000,priority:100,ttl:9000});
  engine.dispose();
}
assert.deepEqual([...heard].sort(),[secca.id,nuova.id].sort(),'il player può sia leggere il tabellone sia pronunciare la nuova incisione per intero');

console.log('1210 prese autonome: risultato dal punto di vista del marcatore, dettaglio effettivo e singola enunciazione.');
