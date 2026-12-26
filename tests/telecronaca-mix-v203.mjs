// Misura il volume prodotto dal grafo Web Audio mentre entra e sfuma la voce.
// Un segnale di riferimento costante permette di confrontare le ampiezze senza dipendere dalla forma del campione.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});await server.listen();
const browser=await chromium.launch();
try{
  const page=await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]+'telecronaca-demo.html');
  for(const [effetto,atteso] of [['applauso',.15],['presaPalla',.48],['whistle',1]]){
    const misura=await page.evaluate(async nome=>{
      const hz=24000,ctx=new OfflineAudioContext(1,2*hz,hz);
      window.AudioContext=class{
        constructor(){this.destination=ctx.destination;this.state='running';}
        get currentTime(){return ctx.currentTime;}
        createGain(){return ctx.createGain();}
        createBufferSource(){return ctx.createBufferSource();}
        decodeAudioData(){
          const b=ctx.createBuffer(1,3*hz,hz);b.getChannelData(0).fill(.1);return Promise.resolve(b);
        }
      };
      const mixer=await import('/src/audio.js?mix='+nome);
      mixer.initAudio();await mixer.caricaEffetti();mixer[nome](1+12*(nome==='presaPalla'));
      const attiva=ctx.suspend(.25).then(()=>{mixer.duckDecorative(true);return ctx.resume();});
      const chiude=ctx.suspend(.90).then(()=>{mixer.duckDecorative(false);return ctx.resume();});
      const uscita=ctx.startRendering();await Promise.all([attiva,chiude]);const pcm=(await uscita).getChannelData(0);
      const iniziale=pcm[Math.round(.17*hz)];
      return [.40,.92,1.30,1.90].map(t=>pcm[Math.round(t*hz)]/iniziale);
    },effetto);
    const [durante,subito,dopo,finale]=misura;
    assert.ok(Math.abs(durante-atteso)<.01,effetto+' durante la voce');
    assert.ok(Math.abs(subito-atteso)<.01,effetto+' alla fine della battuta');
    assert.ok(finale>.98 && (atteso===1 || durante<dopo && dopo<.98),effetto+' ritorno graduale al volume di partita');
    console.log(effetto,misura.map(v=>v.toFixed(3)).join(' '));
  }
}finally{await browser.close();await server.close();}
