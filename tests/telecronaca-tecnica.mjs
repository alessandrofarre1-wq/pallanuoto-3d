import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {readFile} from 'node:fs/promises';
import {azioniDecisive} from '../src/telecronaca/dati/voci-di-gara.js';
import {catalogoPartita} from '../src/telecronaca/catalogo-partita.js';
import {applicaCurazione} from '../src/telecronaca/editoriale.js';
import {resolvePhrase} from '../src/telecronaca/selettore.js';

const dati=async file=>JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+file,import.meta.url),'utf8'));
const [catalog,manifest,diretta]=await Promise.all(['frasi-audio-v123.json','audio-v123.json','diretta207.json'].map(dati));
const gara=catalogoPartita({catalog,manifest,diretta,azioniDecisive}), frasi=applicaCurazione(gara.phrases);
const tecniche=frasi.filter(p=>p.id.includes('ed_fed_tecnica_'));
assert.equal(tecniche.length,4,'Tre incisioni: quella sulla boa vale sia su presa che su gol.');
const clipPerId=new Map(gara.manifest.clips.map(c=>[c.phraseId,c]));
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage();
  const ricevuti=new Set();
  page.on('response',r=>{if(r.ok())ricevuti.add(r.url());});
  await page.route('**/banco-tecnica',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Telecronaca</title>'}));
  await page.goto(new URL('/banco-tecnica',server.resolvedUrls.local[0]).href);
  for(const lettura of tecniche){
    const type=lettura.event,facts=lettura.requiredFacts, clipB=clipPerId.get(lettura.clipId||lettura.id);
    assert.ok(clipB);assert.equal(clipB.text,lettura.text);assert.equal(clipB.voice,'Orus');
    for(const mancante of facts){
      assert.equal(resolvePhrase(lettura,{type,facts:facts.filter(f=>f!==mancante)}).ok,false);
    }
    const fattiAzione=type==='goal'?[...facts,'goal.correctScoringTeamAndScorer']:facts;
    const a=frasi.filter(p=>p.speaker==='play_by_play'&&p.event===type
      &&p.raccordo?.posizione!=='dettaglio'&&!p.clipId&&resolvePhrase(p,{type,facts:fattiAzione}).ok)
      .sort((x,y)=>clipPerId.get(x.id).duration-clipPerId.get(y.id).duration)[0];
    assert.ok(a);
    const risultato=await page.evaluate(async({a,b,clips,fattiAzione})=>{
      const [{createCommentaryEngine},{createCommentaryAudio},{REGIA,FREQUENZE},mixer]=await Promise.all([
        import('/src/telecronaca/engine.js'),import('/src/telecronaca/audio.js'),import('/src/telecronaca/avvio.js'),import('/src/audio.js')]);
      mixer.initAudio();const ctx=mixer.getAudioContext();await ctx.resume();
      const analisi=ctx.createAnalyser();mixer.uscitaAudio().connect(analisi);
      const segnale=new Float32Array(analisi.fftSize);let inVoce=false,finita=false,picco=0;
      const aperture=[];
      const uscita=createCommentaryAudio({...mixer.mixerTelecronaca,manifest:{clips},
        onDebug(d){if(d.type==='play-start'){aperture.push(d.clipId);inVoce=d.clipId===clips[1].id;}
          if(d.type==='play-end'&&inVoce&&d.clipId===clips[1].id){finita=true;inVoce=false;}}});
      await uscita.prepare();
      const clock=()=>performance.now(),engine=createCommentaryEngine({phrases:[a,b],output:uscita,clock,
        config:{...REGIA,...FREQUENZE.normale,analystRatio:1,autoPump:false}});
      const presa=b.event==='save', ora=clock(),catena='tiro', contesto={matchId:b.id,phase:presa?'live':'pause',
        state:presa?'play':'stop',score:[2,1],period:1,clock:80,quietAnalysisAllowed:false,quietKeeperOutlet:presa,
        ball:{state:'held',holder:{identity:'X:1'}},...(presa?{}:{replay:{phase:'diretta',id:1,remainingMs:9400}})};
      try{
        engine.setContext(contesto);
        engine.push({type:b.event,id:'esito',chainId:catena,time:ora,ttl:presa?3500:9000,context:contesto,
          facts:fattiAzione,subjectIds:{goalkeeper:'X:1'}});
        while(!finita&&clock()-ora<16000){
          engine.pump();
          if(inVoce){
            analisi.getFloatTimeDomainData(segnale);
            for(const valore of segnale)picco=Math.max(picco,Math.abs(valore));
          }
          await new Promise(resolve=>setTimeout(resolve,25));
        }
        return {aperture,finita,picco,decisioni:engine.getDebug().log.slice(-4).map(({reason,durationMs,remainingMs})=>({reason,durationMs,remainingMs}))};
      }finally{engine.dispose();uscita.dispose();mixer.uscitaAudio().disconnect(analisi);}
    },{a,b:lettura,clips:[clipPerId.get(a.id),clipB],fattiAzione});
    assert.ok(risultato.finita&&risultato.picco>.005,lettura.id+' · '+JSON.stringify(risultato));
    assert.deepEqual(risultato.aperture,[a.id,clipB.id]);
    assert.ok([...ricevuti].some(url=>url.endsWith(clipB.url.slice(1))));
    console.log(lettura.id,'·',lettura.event,'· PCM',risultato.picco.toFixed(3));
  }
}finally{await browser?.close();await server.close();}
