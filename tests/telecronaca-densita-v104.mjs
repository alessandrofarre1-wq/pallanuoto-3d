// Una sola sequenza CPU reale, quattro regie osservative sullo stesso flusso.
// Durate MP3 misurate; uscita temporizzata, senza simulare la sintesi vocale. v1.89: tre minuti di gioco e non due, perché nei primi due i
// soli tiri erano due, tutti e due gol subito, e la voce dice il gol.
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
    window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
    // v2.26: con il tiro caricato la partita del seme 41 aveva tre soli tiri, due sul palo (e la voce racconta il palo): seme 5, quattro tiri, prima e dopo.
    // Su sei semi i tiri raccontati sono gli stessi: 16 su 25 nella v2.25, 18 su 30 nella v2.26
    let seed=5;window.__rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    window.__frame=0;performance.now=()=>window.__frame*1000/60;window.requestAnimationFrame=f=>{window.__raf=f;return 1;};
  });
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:60000,polling:100});
  const result=await page.evaluate(async()=>{
    const [{createCommentaryEngine},{createCommentaryAdapter},{snapshotMatch},{FREQUENZE,FAMIGLIE},replay,{HL,PERIOD_LEN},old,newer,oldAudio,newAudio,expandedCatalog,expandedAudio,richCatalog,richAudio,names,{catalogoPartita}]=await Promise.all([
      import('/src/telecronaca/engine.js'),import('/src/telecronaca/adapter.js'),import('/src/telecronaca/contesto.js'),import('/src/telecronaca/avvio.js'),import('/src/replay.js'),import('/src/costanti.js'),
      import('/src/telecronaca/dati/frasi-audio-v102.json'),import('/src/telecronaca/dati/frasi-audio-v104.json'),import('/src/telecronaca/dati/audio-v102.json'),import('/src/telecronaca/dati/audio-v104.json'),
      import('/src/telecronaca/dati/frasi-audio-v121.json'),import('/src/telecronaca/dati/audio-v121.json'),import('/src/telecronaca/dati/frasi-audio-v122.json'),import('/src/telecronaca/dati/audio-v122.json'),import('/src/telecronaca/dati/nomi-audio-v121.json'),import('/src/telecronaca/catalogo-partita.js')]);
    const H=window.__pallanuoto,clock=()=>performance.now();
    H.scegliSquadre('ITA','HUN');
    function observer(catalog,audio,config){
      // I cognomi hanno ID editoriali distinti per evento/identità ma una sola
      // registrazione intera: l'uscita reale risolve voce e testo esatti.
      const key=u=>JSON.stringify([u.speaker,u.text]);
      const clips=new Map(audio.clips.map(c=>[key(c),c])),phrases=new Map(catalog.phrases.map(p=>[p.id,p])),calls=[],missing=[];
      let active=null,peak=0,overlaps=0;
      const output={canPlay:u=>{const found=clips.has(key(u));if(!found)missing.push({phraseId:u.phraseId,text:u.text});return found;},play(u,cb){
        if(active){overlaps++;throw Error('voci sovrapposte');}
        const phrase=phrases.get(u.phraseId),role=phrase?.subject?.role??null;
        const item={time:clock(),eventId:u.eventId,phraseId:u.phraseId,text:u.text,speaker:u.speaker,event:u.sourceEvent.type,
          phraseEvent:phrase?.event,sourceTypes:[u.sourceEvent.type,...u.sourceEvent.alternativeTypes],duration:clips.get(key(u)).duration,
          playedMs:0,chainId:u.chainId,kind:u.kind??null,subjectId:u.subjectId??null,subjectRole:role,
          frozenSubjectId:role?u.sourceEvent.subjectIds?.[role]??null:null,
          identityFrozen:Object.isFrozen(u.sourceEvent.subjectIds),facts:u.sourceEvent.facts,requiredFacts:phrase?.requiredFacts??[],
          phase:u.sourceEvent.context.phase,evenStrength:u.sourceEvent.context.teams?.[0]?.players.filter(p=>!p.isGK&&!p.excluded).length
            ===u.sourceEvent.context.teams?.[1]?.players.filter(p=>!p.isGK&&!p.excluded).length,
          expiresAt:u.expiresAt,status:'playing'};
        calls.push(item);const record={cb,item,end:clock()+item.duration*1000};active=record;peak=Math.max(peak,1);
        return{stop(){if(active===record){record.item.playedMs=Math.min(record.item.duration*1000,clock()-record.item.time);record.item.status='interrupted';active=null;}}};
      }};
      const engine=createCommentaryEngine({phrases:catalog.phrases,clock,output,config:{autoPump:false,seed:41,...config}});
      return{engine,finish(){if(active&&clock()>=active.end){const a=active;active=null;a.item.playedMs=a.item.duration*1000;a.item.status='completed';a.cb.onEnd();}},summary(){
        const analyst=calls.filter(c=>c.speaker==='analyst'),named=calls.filter(c=>c.kind==='player_name');
        return{calls,peak,overlaps,missing,spoken:calls.length,callsPerMinute:calls.length/3,
          speechSeconds:calls.reduce((n,c)=>n+c.playedMs/1000,0),uniqueTexts:new Set(calls.map(c=>c.text)).size,
          nameCalls:named.length,namesHeard:[...new Map(named.map(c=>[c.subjectId,{subjectId:c.subjectId,text:c.text}])).values()],
          completed:calls.filter(c=>c.status==='completed').length,interrupted:calls.filter(c=>c.status==='interrupted').length,
          analystCalls:analyst.length,analystShare:calls.length?analyst.length/calls.length:0,
          analystLiveEvenStrength:analyst.filter(c=>c.phase==='live'&&c.evenStrength).length,
          expiredStarts:calls.filter(c=>c.time>=c.expiresAt).length,
          byEvent:Object.fromEntries([...new Set(calls.map(c=>c.event))].map(e=>[e,calls.filter(c=>c.event===e).length]))};}};
    }
    const a=observer(old.default,oldAudio.default,{minGapMs:1400,analystGapMs:2800,maxPerMinute:12}),b=observer(newer.default,newAudio.default,{...FREQUENZE.normale,familyCooldownMs:FAMIGLIE});
    const selected=catalogoPartita({catalog:expandedCatalog.default,manifest:expandedAudio.default,nomi:names.default,teams:H.teams});
    const c=observer({phrases:selected.phrases},selected.manifest,{...FREQUENZE.normale,familyCooldownMs:FAMIGLIE,
      seedPerMatch:true,replayAnalystChance:0.85,nameShare:0.4});
    const richer=catalogoPartita({catalog:richCatalog.default,manifest:richAudio.default,nomi:names.default,teams:H.teams});
    const d=observer({phrases:richer.phrases},richer.manifest,{...FREQUENZE.normale,familyCooldownMs:FAMIGLIE,
      seedPerMatch:true,replayAnalystChance:0.85,nameShare:0.4});
    const observers=[a,b,c,d],events=[];let matchId;
    const adapter=createCommentaryAdapter({now:clock,readState:()=>snapshotMatch({game:H.game,ball:H.ball,teams:H.teams,stat:H.v046.statPartita,halfLength:HL,periodLength:PERIOD_LEN,replay:replay.osservaReplay(),generation:replay.generazioneReplay}),subscribeAnnouncements:f=>{H.cronaca.ascoltatori.push(f);return()=>{H.cronaca.ascoltatori.splice(H.cronaca.ascoltatori.indexOf(f),1);};},onContext:c=>{
      for(const o of observers){if(c.matchId!==matchId)o.engine.reset(c.matchId);o.engine.setContext(c);o.engine.setPaused(c.phase==='menu'||c.state==='paused');}matchId=c.matchId;
    },onEvent:e=>{events.push({time:e.time,type:e.type,quiet:e.context.quietAnalysisAllowed});for(const o of observers)o.engine.push(e);}});
    H.game.autoplay=true;H.teams.forEach(t=>{t.human=false;});document.getElementById('goBtn').click();adapter.poll();
    const render=H.renderer.render;H.renderer.render=()=>{};H.senzaCorpi=true;H.senzaDisegno=true;
    try{for(let i=0;i<10800;i++){window.__raf(++window.__frame*1000/60);if(i%15===0){for(const o of observers)o.finish();adapter.poll();for(const o of observers)o.engine.pump();}}}
    finally{H.renderer.render=render;adapter.dispose();for(const o of observers)o.engine.dispose();}
    return{seconds:180,method:'Stessa sequenza CPU180s,quattro regie parallele,seed privato41,clock deterministico,durate reali MP3,uscita temporizzata; nessun ascolto umano o misura FPS iPhone',
      events,previous:a.summary(),current:b.summary(),expanded:{...c.summary(),manifestClips:selected.manifest.clips.length,
        namedSubjects:new Set(selected.phrases.filter(p=>p.kind==='player_name').map(p=>p.subject.id)).size},
      repertoire:{...d.summary(),manifestClips:richer.manifest.clips.length,
        namedSubjects:new Set(richer.phrases.filter(p=>p.kind==='player_name').map(p=>p.subject.id)).size},score:H.teams.map(t=>t.score)};
  });
  assert.deepEqual(errors,[]);assert.ok(result.events.some(e=>e.type==='pass'));
  assert.ok(result.current.spoken>result.previous.spoken,'più chiamate sulla stessa azione reale');
  // L'adapter classifica anche beduina e palombella come tiri al rilascio.
  // Una parata o il successivo gol appartenenti alla stessa azione non bastano.
  const tiroRaccontato=result.current.calls.some(c=>c.sourceTypes.includes('shot')
    && c.facts.includes('shot.actualRelease') && c.sourceTypes.includes(c.phraseEvent)
    && c.speaker==='play_by_play' && c.playedMs>0 && c.time<c.expiresAt);
  assert.ok(result.current.byEvent.pass>0&&tiroRaccontato,'copertura di passaggi e tiri reali');
  assert.equal(result.current.peak,1);
  for(const [label,output,expectedClips] of [['v121',result.expanded,118],['v122',result.repertoire,418]]){
    assert.equal(output.peak,1,label);assert.equal(output.overlaps,0,label);
    assert.equal(output.expiredStarts,0,label);assert.deepEqual(output.missing,[],label);
    assert.equal(output.manifestClips,expectedClips,label);assert.equal(output.namedSubjects,28,label);
    const named=output.calls.filter(c=>c.kind==='player_name');
    assert.ok(named.length>0,`${label}: un cognome segue naturalmente una vera azione della sequenza CPU`);
    for(const call of named){
      assert.ok(['pass','shot','save'].includes(call.phraseEvent));assert.ok(call.sourceTypes.includes(call.phraseEvent));
      assert.equal(call.subjectRole,{pass:'receiver',shot:'shooter',save:'goalkeeper'}[call.phraseEvent]);
      assert.ok(call.subjectId);assert.equal(call.subjectId,call.frozenSubjectId);assert.equal(call.identityFrozen,true);
    }
    for(const call of output.calls){
      assert.ok(call.sourceTypes.includes(call.phraseEvent),`${label}: evento esatto o fallback dichiarato`);
      assert.ok(call.requiredFacts.every(fact=>call.facts.includes(fact)),`${label}: identità e fatti richiesti appartengono alla stessa azione`);
      assert.ok(!/[{}]/.test(call.text),`${label}: nessuna variabile irrisolta`);
    }
  }
  assert.ok(result.repertoire.calls.some(c=>c.phraseId.startsWith('w7v122_')), 'la sequenza reale usa le nuove registrazioni');
  const path=process.argv.find(a=>a.startsWith('--salva='))?.slice(8);if(path)fs.writeFileSync(path,JSON.stringify(result,null,2)+'\n');
  const compact=({calls,...summary})=>summary;
  console.log('PASS densità180s CPU,uscita temporizzata:',JSON.stringify({previous:compact(result.previous),current:compact(result.current),expanded:compact(result.expanded),repertoire:compact(result.repertoire),score:result.score}));
}finally{await browser.close();await server.close();}
