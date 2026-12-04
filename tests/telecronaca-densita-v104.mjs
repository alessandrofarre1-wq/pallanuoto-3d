// Una sola sequenza CPU reale, due regie osservative sullo stesso flusso.
// Durate MP3 misurate; uscita temporizzata, senza simulare la sintesi vocale.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:4392}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    let seed=41;window.__rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    window.__frame=0;performance.now=()=>window.__frame*1000/60;window.requestAnimationFrame=f=>{window.__raf=f;return 1;};
  });
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:60000,polling:100});
  const result=await page.evaluate(async()=>{
    const [{createCommentaryEngine},{createCommentaryAdapter},{snapshotMatch},{FREQUENZE,FAMIGLIE},replay,{HL,PERIOD_LEN},old,newer,oldAudio,newAudio]=await Promise.all([
      import('/src/telecronaca/engine.js'),import('/src/telecronaca/adapter.js'),import('/src/telecronaca/contesto.js'),import('/src/telecronaca/avvio.js'),import('/src/replay.js'),import('/src/costanti.js'),
      import('/src/telecronaca/dati/frasi-audio-v102.json'),import('/src/telecronaca/dati/frasi-audio-v104.json'),import('/src/telecronaca/dati/audio-v102.json'),import('/src/telecronaca/dati/audio-v104.json')]);
    const H=window.__pallanuoto,clock=()=>performance.now();
    function observer(catalog,audio,config){
      const clips=new Map(audio.clips.map(c=>[c.phraseId,c])),calls=[];let active=null,peak=0;
      const output={canPlay:u=>clips.has(u.phraseId),play(u,cb){if(active)throw Error('voci sovrapposte');const item={time:clock(),text:u.text,speaker:u.speaker,event:u.sourceEvent.type,duration:clips.get(u.phraseId).duration,playedMs:0,chainId:u.chainId};calls.push(item);active={cb,item,end:clock()+item.duration*1000};peak=1;return{stop(){if(active){active.item.playedMs=clock()-active.item.time;active=null;}}};}};
      const engine=createCommentaryEngine({phrases:catalog.phrases,clock,output,config:{autoPump:false,...config}});
      return{engine,finish(){if(active&&clock()>=active.end){const a=active;active=null;a.item.playedMs=a.item.duration*1000;a.cb.onEnd();}},summary(){return{calls,peak,spoken: calls.length,callsPerMinute:calls.length/2,speechSeconds:calls.reduce((n,c)=>n+c.playedMs/1000,0),byEvent:Object.fromEntries([...new Set(calls.map(c=>c.event))].map(e=>[e,calls.filter(c=>c.event===e).length]))};}};
    }
    const a=observer(old.default,oldAudio.default,{minGapMs:1400,analystGapMs:2800,maxPerMinute:12}),b=observer(newer.default,newAudio.default,{...FREQUENZE.normale,familyCooldownMs:FAMIGLIE});
    const observers=[a,b],events=[];let matchId;
    const adapter=createCommentaryAdapter({now:clock,readState:()=>snapshotMatch({game:H.game,ball:H.ball,teams:H.teams,stat:H.v046.statPartita,halfLength:HL,periodLength:PERIOD_LEN,replay:replay.osservaReplay(),generation:replay.generazioneReplay}),subscribeAnnouncements:f=>{H.cronaca.ascoltatori.push(f);return()=>{H.cronaca.ascoltatori.splice(H.cronaca.ascoltatori.indexOf(f),1);};},onContext:c=>{
      for(const o of observers){if(c.matchId!==matchId)o.engine.reset(c.matchId);o.engine.setContext(c);o.engine.setPaused(c.phase==='menu'||c.state==='paused');}matchId=c.matchId;
    },onEvent:e=>{events.push({time:e.time,type:e.type,quiet:e.context.quietAnalysisAllowed});for(const o of observers)o.engine.push(e);}});
    H.scegliSquadre('ITA','HUN');H.game.autoplay=true;H.teams.forEach(t=>{t.human=false;});document.getElementById('goBtn').click();adapter.poll();
    const render=H.renderer.render;H.renderer.render=()=>{};
    try{for(let i=0;i<7200;i++){window.__raf(++window.__frame*1000/60);if(i%15===0){for(const o of observers)o.finish();adapter.poll();for(const o of observers)o.engine.pump();}}}
    finally{H.renderer.render=render;adapter.dispose();for(const o of observers)o.engine.dispose();}
    return{seconds:120,method:'Stessa sequenza CPU,regie parallele,clock deterministico,durate reali MP3,uscita temporizzata; nessun ascolto umano',events,previous:a.summary(),current:b.summary(),score:H.teams.map(t=>t.score)};
  });
  assert.deepEqual(errors,[]);assert.ok(result.events.some(e=>e.type==='pass'));
  assert.ok(result.current.spoken>result.previous.spoken,'più chiamate sulla stessa azione reale');
  assert.ok(result.current.byEvent.pass>0&&result.current.byEvent.shot>0,'copertura di passaggi e tiri reali');
  assert.equal(result.current.peak,1);
  const path=process.argv.find(a=>a.startsWith('--salva='))?.slice(8);if(path)fs.writeFileSync(path,JSON.stringify(result,null,2)+'\n');
  console.log('PASS densità120s reali:',JSON.stringify({previous:result.previous,current:result.current,score:result.score}));
}finally{await browser.close();await server.close();}
