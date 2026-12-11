import assert from 'node:assert/strict';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { createCommentaryAudio } from '../src/telecronaca/audio.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';

let cases=0;
const test=async(name,fn)=>{await fn();cases++;console.log('PASS '+name);};
const phrase=(id,extra={})=>({id,event:'pass',speaker:'play_by_play',text:id,family:'pass',requiredFacts:[],...extra});
function fixture(phrases,seed=1){
  let time=0,finish;
  const spoken=[];
  const engine=createCommentaryEngine({phrases,clock:()=>time,config:{seed,seedPerMatch:true,minGapMs:0,analystGapMs:0,maxPerMinute:0,phraseCooldownMs:0,familyCooldownMs:0,analystRatio:0},
    output:{canPlay:()=>true,play(u,c){spoken.push(u);finish=c.onEnd;return {stop(){c.onEnd();}};}}});
  let matchId;
  return {engine,spoken,reset(id){matchId=id;engine.reset(id);engine.setContext({matchId,phase:'live',score:[0,0],period:1});},
    call(id,extra={}){time+=1000;engine.push({id,type:'pass',time,ttl:3000,...extra});finish?.();return spoken.at(-1);}};
}
await test('varianti valide ruotano senza esaurirsi in una sequenza fissa',()=>{
  const run=seed=>{const f=fixture(Array.from({length:8},(_,i)=>phrase('p'+i)),seed);f.reset('gara');for(let i=0;i<24;i++)f.call('e'+i);return f.spoken.map(u=>u.phraseId);};
  const a=run(1);for(let i=0;i<24;i+=8)assert.equal(new Set(a.slice(i,i+8)).size,8);
  assert.deepEqual(run(1),a);assert.notDeepEqual(run(2),a);
});
await test('stessa configurazione riproducibile, nuova partita con sequenza privata diversa',()=>{
  const previous=Math.random;Math.random=()=>{throw Error('RNG globale vietato');};
  try{
    const f=fixture(Array.from({length:9},(_,i)=>phrase('p'+i)),42);
    f.reset('gara-1');for(let i=0;i<9;i++)f.call('e'+i);const first=f.spoken.map(u=>u.phraseId);
    f.reset('gara-2');for(let i=0;i<9;i++)f.call('e'+i);assert.notDeepEqual(f.spoken.slice(9).map(u=>u.phraseId),first);
    f.reset('gara-1');for(let i=0;i<9;i++)f.call('e'+i);assert.deepEqual(f.spoken.slice(18).map(u=>u.phraseId),first);
  }finally{Math.random=previous;}
});
await test('rilevanza premia una lettura tecnica soltanto con il fatto verificato',()=>{
  const f=fixture([phrase('generica'),phrase('specifica',{relevance:2,requiredFacts:['pass.perimeterReception']})]);f.reset('gara');
  assert.equal(f.call('a').phraseId,'generica');
  assert.equal(f.call('b',{facts:['pass.perimeterReception']}).phraseId,'specifica');
});
await test('la scelta di Orus nel replay resta stabile mentre attende il silenzio',()=>{
  const run=(seed,idle)=>{
    let time=0;const spoken=[];
    const phrases=[phrase('gol',{event:'goal'}),phrase('replay-a',{event:'replay'}),phrase('replay-b',{event:'replay',speaker:'analyst'})];
    const engine=createCommentaryEngine({phrases,clock:()=>time,config:{seed,replayAnalystChance:.5,analystRatio:.3,minGapMs:1000,analystGapMs:1000,maxPerMinute:0,phraseCooldownMs:0,familyCooldownMs:0},
      output:{canPlay:()=>true,play(u,c){spoken.push(u);c.onEnd();return {stop(){}};}}});
    engine.reset('gara');engine.setContext({matchId:'gara',phase:'pause',score:[1,0]});engine.push({id:'g',type:'goal',chainId:'azione'});
    time=1;engine.setContext({phase:'replay',replay:{id:7,phase:'replay'},replayChainId:'azione'});engine.push({id:'r',type:'replay',replayId:7,chainId:'azione'});
    time=500;for(let i=0;i<idle;i++)engine.pump();time=1500;engine.pump();return spoken.at(-1).speaker;
  };
  for(let seed=1;seed<=20;seed++)assert.equal(run(seed,1),run(seed,100));
});
await test('preload per convocati comprende panchina e rimuove i cognomi della rosa precedente',()=>{
  const teams=[{codice:'ITA',rosa:[{id:'uno',nome:'Di Fulvio'},{id:'due',nome:'Del Lungo'}]}];
  const names={clips:[{id:'n1',text:'Di Fulvio.',speaker:'play_by_play',url:'./audio/uno.mp3',subjectId:'ITA:uno'},
    {id:'n2',text:'Del Lungo.',speaker:'play_by_play',url:'./audio/due.mp3',subjectId:'ITA:due'},
    {id:'n3',text:'Nagy.',speaker:'play_by_play',url:'./audio/tre.mp3',subjectId:'HUN:tre'}]};
  const base=phrase('base');const manifest={clips:[{phraseId:'base',speaker:base.speaker,text:base.text,url:'./audio/base.mp3'}]};
  const first=catalogoPartita({catalog:{phrases:[base,phrase('senza-audio')]},manifest,nomi:names,teams});
  assert.equal(first.manifest.clips.length,3);assert.equal(first.phrases.length,7);
  assert.ok(first.phrases.some(p=>p.subject?.id==='ITA:due'));assert.ok(!first.phrases.some(p=>p.subject?.id==='HUN:tre'));
  const next=catalogoPartita({catalog:{phrases:[base]},manifest,nomi:names,teams:[{codice:'HUN',rosa:[{id:'tre',nome:'Nagy'}]}]});
  assert.equal(next.manifest.clips.length,2);assert.ok(next.phrases.every(p=>!p.subject||p.subject.id==='HUN:tre'));assert.notEqual(first.rosterKey,next.rosterKey);
});
await test('scheda audio96kHz: decode offline24kHz, tetto cache rispettato e una sola uscita',async()=>{
  const previous=globalThis.OfflineAudioContext;let decodes=0;
  globalThis.OfflineAudioContext=class{
    constructor(channels,length,rate){assert.equal(channels,1);assert.equal(length,1);assert.equal(rate,24000);this.sampleRate=rate;}
    async decodeAudioData(){decodes++;return {length:24000,numberOfChannels:1,sampleRate:24000,duration:1};}
  };
  try{
    const audio=createCommentaryAudio({getContext:()=>({state:'running',sampleRate:96000,decodeAudioData(){throw Error('decode sulla scheda96k');}}),
      manifest:{clips:[{id:'a',text:'Di Fulvio.',speaker:'play_by_play',url:'./audio/a.mp3'}]},maxDecodedBytes:100000,
      fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)})});
    const result=await audio.prepare();assert.equal(decodes,1);assert.equal(result.cachedClips,1);assert.equal(result.decodedBytes,96000);assert.equal(result.decodeSampleRate,24000);assert.ok(result.decodedBytes<=result.maxDecodedBytes);audio.dispose();assert.equal(audio.getMetrics().decodedBytes,0);
  }finally{if(previous===undefined)delete globalThis.OfflineAudioContext;else globalThis.OfflineAudioContext=previous;}
});
console.log(`Telecronaca varietà e cache: ${cases} prove superate.`);
