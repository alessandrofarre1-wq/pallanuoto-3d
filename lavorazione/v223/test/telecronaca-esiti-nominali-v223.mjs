import assert from 'node:assert/strict';
import { creaFrasiNomi } from '../src/telecronaca/nomi.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { REGIA } from '../src/telecronaca/avvio.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { resolvePhrase, selectPhrase } from '../src/telecronaca/selettore.js';

const subject='ITA:bruni';
const teams=[{codice:'ITA',rosa:[{id:'bruni',nome:'Bruni'}]}];
const clips=[
  ['esclusione_nominale','Deve uscire Bruni!'],
  ['fuori_nominale','Bruni non trova la porta!'],
  ['legno_nominale','Legno sul tiro di Bruni!']
].map(([delivery,text])=>({id:delivery,speaker:'play_by_play',event:'player_name',text,delivery,
  subjectIds:[subject],url:'./audio/'+delivery+'.mp3'}));
const nomi=applicaCurazione(creaFrasiNomi({ manifest:{clips}, teams }));
const eventi={
  exclusion:['actor','sanzione:espulso'],second_personal_foul:['actor','sanzione:espulso'],
  shot_wide:['shooter','tiro:fuori:tiratore'],post:['shooter','tiro:legno:tiratore'],crossbar:['shooter','tiro:legno:tiratore'],
};
assert.equal(nomi.length,5);
for(const [type,[role,semanticGroup]] of Object.entries(eventi)){
  const p=nomi.find(n=>n.event===type);
  assert.equal(p.kind,'azione_con_nome');
  assert.equal(p.semanticGroup,semanticGroup);
  assert.equal(p.subject.role,role);
  const event={type,subjectIds:{[role]:subject},facts:p.requiredFacts,context:{phase:'live',state:'play',shotClock:28}};
  assert.ok(resolvePhrase(p,event).ok);
  for(const falso of [
    {...event,subjectIds:{[role]:'ITA:altro'}},
    {...event,subjectIds:role==='shooter'?{actor:subject}:{receiver:subject}},
    {...event,type:'ordinary_foul'},{...event,type:'third_personal_foul'},
    ...p.requiredFacts.map(f=>({...event,facts:p.requiredFacts.filter(x=>x!==f)})),
  ]) assert.equal(resolvePhrase(p,falso).ok,false);
  const tecnica={id:'anonima-'+type,event:type,text:'Chiamata tecnica.',speaker:p.speaker,mode:'guarded',
    requiredFacts:p.requiredFacts,family:'tecnica',editorialTier:'preferred',editorialValue:9,editorialKind:'outcome',
    matchEligible:true,semanticGroup:'gesto-'+type};
  const mem=createMemory({seed:17}),sentite=new Set();
  for(let i=0;i<12;i++){
    const scelta=selectPhrase({phrases:[p,tecnica],event,memory:mem,now:i*150000,config:REGIA,speaker:'play_by_play'});
    assert.ok(scelta);
    sentite.add(scelta.phrase.id);
    mem.record({...scelta.phrase,phraseId:scelta.phrase.id,eventType:type,subjectId:scelta.phrase.subject?.id},i*150000);
  }
  assert.deepEqual(sentite,new Set([p.id,tecnica.id]),'ruotano sia il soggetto sia il racconto tecnico di '+type);
}
console.log('PASS uscita temporanea, tiro fuori e legno con soggetto verificato, guardie e rotazione di voce.');
