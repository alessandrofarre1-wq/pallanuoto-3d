import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const [repo, preparati, staging] = process.argv.slice(2).map(p=>resolve(p));
const read = p => JSON.parse(readFileSync(p,'utf8'));
const dir = join(repo,'src/telecronaca/dati');
const {measureMp3Frames}=await import(pathToFileURL(join(repo,'strumenti/assembla-telecronaca-v123.mjs')));
const metadata = pack => read(join(preparati,'cataloghi',pack+'.json')).clips;
const sorgenti = pack => read(join(staging,'produzione/v223',pack+'.json'));
const etichette = read(join(staging,'lavorazione/v223/fatti-per-i-fischi.json'));
const released = read(join(dir,'frasi-audio-v123.json')).phrases;
const shape = a=>'[\n'+a.map(x=>'    '+JSON.stringify(x)).join(',\n')+'\n  ]';
function write(pack,clips,phrases) {
  const prop = phrases?'  "phrases": '+shape(phrases)+',\n':'';
  writeFileSync(join(dir,pack+'.json'),'{\n  "model": "google/gemini-3.8-flash-tts",\n'+prop+'  "clips": '+shape(clips)+'\n}\n');
}
function verifica(c) {
  const bytes=readFileSync(join(repo,'public',c.url));
  assert.equal(bytes.length,c.bytes,c.id);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256,c.id);
  const misura=measureMp3Frames(bytes,c.id);
  assert.equal(misura.channels,1); assert.equal(misura.sampleRate,24000); assert.ok(misura.duration>.1);
  assert.ok(c.source?.requestId && c.source?.sha256,c.id);
  const {requiredFacts,semanticGroup,group,supersedes,...clip}=c;
  return {...clip,speaker:c.voice==='Orus'?'analyst':'play_by_play',duration:misura.duration};
}
function phrase(c, match) {
  const base= released.filter(p=>p.event===match.event && p.speaker===c.speaker && p.mode!=='disabled' && p.requiredFacts.length)
    .sort((a,b)=>a.requiredFacts.length-b.requiredFacts.length)[0];
  const facts=new Set(match.requiredFacts);
  if(match.event==='exclusion') for(const f of ['sanction.notPermanentExit','sanction.personalFoulCountBelowThree']) facts.add(f);
  if(match.event==='replay')facts.add('goal.confirmed');
  if(match.event==='save'&&c.speaker==='analyst')facts.add('save.heldConfirmed');
  const family=c.speaker==='analyst'?(match.event==='save'?'analisi:parata':'analisi:gol'):(base?.family||'esito:'+match.event);
  return {id:c.id,event:match.event,speaker:c.speaker,intensity:c.speaker==='analyst'?'low':(base?.intensity||'medium'),
    text:c.text,variables:[],family,requiredFacts:[...facts],bindings:{},mode:'guarded',cooldownMs:45000,
    semanticGroup:match.semanticGroup,curazione:{matchEligible:true,editorialTier:'preferred',editorialValue:facts.size>2?9:7,
    editorialKind:c.speaker==='analyst'?'analysis':'action',editorialReason:'fatto-osservato-in-partita'}};
}
for(const pack of ['gol-in-diretta','tiri-e-parate']) {
  const rows=sorgenti(pack),schedule=new Map((rows.records||rows).map(r=>[r.requestId,r]));
  const clips=metadata(pack).map(verifica);
  write(pack,clips,clips.map(c=>phrase(c,schedule.get(c.source.requestId))));
}
const pack='falli-e-superiorita',old=metadata(pack).map(verifica);
const archive=old.filter(c=>etichette[c.id].uncertain);
const ready=old.filter(c=>!etichette[c.id].uncertain).map(c=>({...c,event:etichette[c.id].event}));
const fixes=metadata('riletture').map(verifica);
const corretti=new Map(read(join(staging,'lavorazione/v225/sorgenti/riletture.json')).map(r=>[r.requestId,r]));
assert.equal(archive.length,65);assert.equal(corretti.size,65);
for(const c of archive)assert.ok([...corretti.values()].some(r=>r.supersedes===c.source.requestId),c.id);
write('fischi-archiviati',archive);
write(pack,[...ready,...fixes],[...ready.map(c=>phrase(c,etichette[c.id])),...fixes.map(c=>phrase(c,corretti.get(c.source.requestId)))]);
for(const [target,inputs] of [['esclusioni-con-nome',['esclusioni-con-nome']],['esiti-del-tiratore',['tiri-fuori-con-nome','esiti-del-tiratore','esiti-del-tiratore-ultimi']],['portieri-in-diretta',['portieri-in-diretta']]]){
  const clips=inputs.flatMap(p=>metadata(p).map(verifica));
  for (const c of clips)assert.ok(c.speaker==='play_by_play' && c.subjectIds.length && c.spokenName && c.delivery.endsWith('_nominale'),c.id);
  assert.equal(clips.length,new Set(clips.map(c=>c.id)).size,target);write(target,clips);
}
