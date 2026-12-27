// Timeline del dispositivo in Chromium, registrazioni MP3 vere già decodificate.
// Confronta la vecchia interruzione e la regia di partita sul medesimo passaggio.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';

const load=async file=>JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+file,import.meta.url)));
const ids=['w7v122_pass_lungo_01','w7v104_shot_play_by_play_001','goal_471'];
const catalog=await load('frasi-audio-v123.json'),manifest=await load('audio-v123.json');
const names=await load('nomi-audio-v121.json');
const phrases=applicaCurazione(catalog.phrases.filter(p=>ids.includes(p.id)));
const clips=[...manifest.clips.filter(c=>[...ids,'w7v102_goal_score_001'].includes(c.phraseId)), names.clips.find(c=>c.text==='Kovacs.')];
assert.equal(phrases.length,3);assert.equal(clips.length,5);
const daSonda = ['apertura218_096','v218_ps_028_cambio_lato'];
const estesa = await load('diretta-estesa218.json');
for (const id of daSonda) {
  const clip = estesa.clips.find(c => c.id === id);
  assert.ok(clip, id); clips.push(clip);
}

const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]+'telecronaca-demo.html');
  const result=await page.evaluate(async({phrases,clips})=>{
    const [{createCommentaryAudio},{createCommentaryEngine},{REGIA},{fineRegistrazione}]=await Promise.all([
      import('/src/telecronaca/audio.js'),import('/src/telecronaca/engine.js'),import('/src/telecronaca/avvio.js'),import('/src/telecronaca/chiusura.js'),
    ]);
    const ctx=new AudioContext(),sources=[],plans=[];
    let markBoundary;
    await ctx.resume();
    const create=ctx.createBufferSource.bind(ctx);
    let active=0,peak=0;
    ctx.createBufferSource=()=>{
      const node=create(),start=node.start.bind(node);
      const measured={};
      const stop=node.stop.bind(node);
      node.stop=(when=0)=>{measured.nativeStop=when||ctx.currentTime;stop(when);};
      node.addEventListener('ended',()=>{active--;measured.ended=ctx.currentTime;},{once:true});
      node.start=(...args)=>{
        measured.start=ctx.currentTime;measured.duration=node.buffer.duration;measured.buffer=node.buffer;
        sources.push(measured);peak=Math.max(peak,++active);start(...args);
      };
      return node;
    };
    const audio=createCommentaryAudio({manifest:{clips},getContext:()=>ctx,onDebug:e=>{
      if(e.type==='finish-planned'){plans.push(e);markBoundary?.(e);}
    }});
    await audio.prepare();
    const clock=()=>ctx.currentTime*1000;
    const engine=createCommentaryEngine({phrases,clock,output:audio,config:{...REGIA,analystRatio:0},onWake:()=>queueMicrotask(()=>engine.pump())});
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    async function until(fn){
      const start=performance.now();while(!fn()){if(performance.now()-start>6000)throw Error('timeout misurazione');await wait(5);}
    }
    const p=Object.fromEntries(phrases.map(p=>[p.event,p]));
    let serial=0;
    function context(){return {matchId:String(serial),phase:'live',state:'play',period:1,possession:0,score:[0,0]};}
    function reset(naturalEndings=true){
      serial++;engine.reset(String(serial));engine.setPaused(false);engine.configure({naturalEndings});
      engine.setContext(context());
    }
    function emit(type){engine.push({id:type+serial,type,facts:p[type].requiredFacts});}
    async function possesso(natural){
      reset(natural);emit('pass');const voce=sources.at(-1);await wait(190);
      engine.setContext({...context(),possession:1});await until(()=>voce.ended);
      return {playedMs:Math.round(((voce.nativeStop??voce.start+voce.duration)-voce.start)*1000),fullMs:Math.round(voce.duration*1000)};
    }
    const before=await possesso(false),after=await possesso(true);
    async function goalAfter(delay){
      reset();emit('pass');const first=sources.at(-1);
      await until(()=>clock()>=first.start*1000+delay);
      // Un marcatore muto nativo, estraneo alla regia, finisce sul medesimo
      // campione. Sotto carico Chromium può consegnare insieme entrambi gli
      // eventi JS ended molto dopo il termine effettivamente reso dal device.
      const marker=new ConstantSourceNode(ctx,{offset:0});
      let referenceEnd=null,referenceAt=null;
      marker.connect(ctx.destination);
      marker.onended=()=>{referenceEnd=ctx.currentTime;marker.disconnect();};
      marker.start();
      markBoundary=plan=>{referenceAt=first.start+plan.positionMs/1000;marker.stop(referenceAt);};
      const requested=clock();
      engine.setContext({...context(),possession:1,score:[1,0]});emit('goal');
      await until(()=>engine.getDebug().active?.eventType==='goal');
      markBoundary=null;
      const goal=sources.at(-1),plan=plans.at(-1);
      await until(()=>goal.ended && referenceEnd!==null);
      const nativeEnd=first.nativeStop??first.start+first.duration;
      const dispatchMs=Math.max(0,Math.round(1000*Math.min(referenceEnd-referenceAt,first.ended-nativeEnd)));
      const latencyMs=Math.round(goal.start*1000-requested);
      const controllato=fineRegistrazione(first.buffer,delay/1000,'gol');
      return {latencyMs,dispatchMs,regiaMs:latencyMs-dispatchMs,planMs:plan.delayMs,
        limiteSuPcmMs:Math.round(controllato.posizione*1000-delay),mode:plan.mode,
        passMs:Math.round((nativeEnd-first.start)*1000),fullMs:Math.round(first.duration*1000),event:'goal'};
    }
    const lastWords=await goalAfter(1670),urgent=await goalAfter(110);
    // Una pausa interna realmente incisa subito dopo «gol».
    const punctuation=clips.find(c=>c.phraseId==='w7v102_goal_score_001');
    const handle=audio.play(punctuation);const spoken=sources.at(-1);
    await wait(160);handle.finishAtBoundary('gol');await until(()=>spoken.ended);
    const silence=plans.at(-1);
    const nome=audio.play(clips.find(c=>c.text==='Kovacs.')),voce=sources.at(-1);
    await until(()=>ctx.currentTime-voce.start>=.14);nome.finishAtBoundary('gol');
    await until(()=>voce.ended);
    const breve=plans.at(-1);

    // Nel mix della partita queste due frasi si fermavano fra verbo e
    // complemento. Nel browser si ascolta la stessa registrazione per intero,
    // anche se arriva una sanzione o il gol prima dell’ultima parola.
    const dalGioco=[];
    for (const [id, da, precedenza] of [
      ['apertura218_096', .19, 'azione'],
      ['v218_ps_028_cambio_lato', .73, 'gol'],
    ]) {
      const tipo=clips.find(c=>c.id===id);
      const handle=audio.play(tipo), prima=sources.at(-1);
      const esitoSuPcm=fineRegistrazione(prima.buffer,da,precedenza);
      await until(()=>ctx.currentTime-prima.start>=da);
      handle.finishAtBoundary(precedenza);
      await until(()=>prima.ended);
      const fineAudio=prima.nativeStop??(prima.start+prima.duration);
      dalGioco.push({id,modo:esitoSuPcm.modo,perdita:prima.duration-(fineAudio-prima.start),
        ritardo:esitoSuPcm.posizione-da});
    }

    // Il tasto salta le immagini. Seguiamo la registrazione effettiva già
    // partita in diretta, anche se la regia televisiva è passata al replay.
    async function golESalto(salta) {
      reset();emit('goal');const voce=sources.at(-1);
      await until(()=>ctx.currentTime-voce.start>=.18);
      engine.setContext({...context(),phase:'replay',replay:{id:3,phase:'replay',remainingMs:3000}});
      salta();
      await until(()=>voce.ended);
      return {interaMs:Math.round(voce.duration*1000), ascoltataMs:Math.round(((voce.nativeStop??voce.start+voce.duration)-voce.start)*1000)};
    }
    const saltoGol={prima:await golESalto(()=>engine.clear('replay-skipped')),dopo:await golESalto(()=>engine.skipReplay())};
    const immediate={};
    for(const action of ['pause','salta','muto']){
      reset();audio.setVolume(.8);emit('pass');
      await wait(55);const started=clock();
      if(action==='pause')engine.setPaused(true);
      else if(action==='salta')engine.skipReplay();
      else audio.setVolume(0);
      immediate[action]={delayMs:clock()-started,active:audio.getMetrics().activeSources};
      await until(()=>active===0);
    }
    engine.dispose();audio.dispose();await ctx.close();
    return {before,after,lastWords,urgent,silence,breve,dalGioco,saltoGol,immediate,peak};
  },{phrases,clips});
  assert.ok(result.before.playedMs<450);
  assert.ok(Math.abs(result.after.playedMs-result.after.fullMs)<100);
  assert.equal(result.lastWords.mode,'intera');
  assert.ok(Math.abs(result.lastWords.passMs-result.lastWords.fullMs)<100);
  assert.ok(result.lastWords.regiaMs<550, JSON.stringify(result.lastWords));
  assert.ok(result.lastWords.limiteSuPcmMs<=480 && result.lastWords.planMs<=480);
  assert.ok(['pausa','sfumata'].includes(result.urgent.mode));
  assert.ok(result.urgent.regiaMs<550, JSON.stringify(result.urgent));
  assert.ok(result.urgent.limiteSuPcmMs<=480 && result.urgent.planMs<=480);
  assert.equal(result.silence.mode,'pausa');
  assert.ok(result.silence.positionMs>350&&result.silence.positionMs<580);
  assert.equal(result.breve.mode,'intera');assert.ok(result.breve.delayMs<=580);
  assert.ok(result.saltoGol.prima.ascoltataMs<result.saltoGol.prima.interaMs);
  assert.equal(result.saltoGol.dopo.ascoltataMs,result.saltoGol.dopo.interaMs);
  for (const r of result.dalGioco) {
    assert.equal(r.modo,'intera',r.id);assert.ok(Math.abs(r.perdita)<.01,r.id);
    assert.ok(r.ritardo <= (r.id === 'apertura218_096' ? 1.26 : 1.06),r.id);
  }
  assert.equal(result.peak,1);
  for(const stop of Object.values(result.immediate)){assert.equal(stop.active,0);assert.ok(stop.delayMs<25);}
  console.log('PASS fine delle parole e precedenza al gol su Web Audio',JSON.stringify(result));
}finally{await browser?.close();await server.close();}
