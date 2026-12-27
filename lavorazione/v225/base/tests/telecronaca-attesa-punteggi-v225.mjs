import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creaAttesaPunteggi } from '../src/telecronaca/attesa-punteggi.js';
import { createCommentaryAudio } from '../src/telecronaca/audio.js';

const dati = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/punteggi-di-gara.json',import.meta.url),'utf8'));
const perId = new Map(dati.phrases.map(p => [p.id, p.requiredFacts.find(f => f.startsWith('score.afterForScorer.')).slice('score.afterForScorer.'.length)]));
const perRisultato = stato => dati.clips.filter(c => perId.get(c.id)===stato);
const disco = new Map(), richieste = [], getStatistics = () => ({bytes:[...disco.values()].reduce((s,b)=>s+b.byteLength,0),clips:disco.size});
let aperture=0;
const archivio = {async open(){aperture++;return getStatistics();},stats:getStatistics,
  async get(id){return disco.get(id)?.slice(0)??null;},async put(id,bytes){disco.set(id,bytes.slice(0));return true;}};
const fileBase={id:'base',phraseId:'base',speaker:'play_by_play',event:'goal',text:'È gol!',url:'./base.mp3',duration:1,bytes:64};
const manifest={clips:[fileBase,...dati.clips]};
const contestoAudio = {state:'running',sampleRate:24000,async decodeAudioData(){return {length:240,numberOfChannels:1,duration:.01};}};
const perFile = new Map(manifest.clips.map(c => [c.id,c]));
function apri(){
  const attesa=creaAttesaPunteggi(manifest,dati.phrases);
  const audio=createCommentaryAudio({manifest,rotatingCache:true,encodedStore:archivio,
    getContext:()=>contestoAudio,differitiPerPunteggio:attesa.ids,fetcher:async url=>{
      const id=url.split('/').pop().replace(/\.mp3$/,'');
      richieste.push(id);
      return {ok:true,arrayBuffer:async()=>new ArrayBuffer(perFile.get(id).bytes)};
    }});
  return {attesa,audio};
}
const attendi=async attesa=>{
  for(let i=0;i<2000&&attesa.inAttesa();i++) await new Promise(resolve=>setTimeout(resolve,1));
  assert.equal(attesa.inAttesa(),0);
};
const partita=(a,b,id='A')=>({matchId:id,phase:'live',score:[a,b],regulationScoreKnown:true});
const ids=stati=>stati.flatMap(s=>perRisultato(s).map(c=>c.id)).sort();
const prima=apri();
await prima.audio.prepare();
assert.equal(prima.attesa.ids.size,1210);
assert.deepEqual(richieste,['base']);
const avanzo=async (stato, attesi, online=true) => {
  const partenza=richieste.length;
  prima.attesa.aggiorna(stato,prima.audio,online);
  await attendi(prima.attesa);
  assert.deepEqual(richieste.slice(partenza).sort(),ids(attesi));
};
await avanzo(partita(0,0),['1-0']);
await avanzo(partita(1,0),['2-0','1-1']);
await avanzo(partita(1,1),['2-1']);
const parita=perRisultato('1-1')[0];
assert.equal(prima.audio.canPlay(parita),'clip-not-ready');
assert.equal(await prima.audio.warm(parita),true);
assert.equal(prima.audio.canPlay(parita),true);
await avanzo(partita(1,1),[]);
assert.equal(prima.audio.canPlay(parita),true,'il cambio di punteggio lascia intatta la presa in uso');
assert.equal(prima.audio.getMetrics().persistentClips,21);
assert.equal(prima.audio.getMetrics().manifestClips,1211);
assert.equal(prima.audio.getMetrics().scheduledClips,21);
assert.equal(prima.audio.getMetrics().complete,true);
await avanzo({...partita(11,10),shootout:{}},[]);
await avanzo({...partita(11,10),regulationScoreKnown:false},[]);
await avanzo({...partita(11,10),phase:'menu'},[]);
await avanzo(partita(1,2),[],false); // 2-2 e 3-1 mancano sul disco.
assert.equal(prima.audio.getMetrics().complete,true,'offline non programma download irrealizzabili');
await avanzo(partita(1,2),['2-2','3-1']);
prima.attesa.dispose();prima.audio.dispose();

const seconda=apri(), n=richieste.length;
await seconda.audio.prepare();
seconda.attesa.aggiorna(partita(0,0,'B'),seconda.audio,false);
await attendi(seconda.attesa);
assert.equal(seconda.audio.getMetrics().persistentClips,6);
assert.equal(seconda.audio.getMetrics().scheduledClips,6);
assert.equal(seconda.audio.canPlay(perRisultato('1-0')[0]),'clip-not-ready');
assert.equal(seconda.audio.canPlay(perRisultato('3-1')[0]),'not-ready');
assert.equal(aperture,2,'una apertura del disco per player');
assert.equal(richieste.length,n,'la seconda rosa legge le cinque varianti dal disco offline');
seconda.attesa.aggiorna(partita(6,5,'B'),seconda.audio,true);
seconda.attesa.aggiorna(partita(0,0,'C'),seconda.audio,true);
await attendi(seconda.attesa);
assert.equal(richieste.length,n,'un reset prima del trasferimento annulla le richieste della vecchia partita');
seconda.attesa.dispose();
seconda.attesa.aggiorna(partita(4,3,'D'),seconda.audio,true);
await attendi(seconda.attesa);
assert.equal(richieste.length,n);
seconda.audio.dispose();
console.log('PASS punteggi progressivi, gol in entrambe le direzioni, cache, ripresa offline, reset e dispose.');
