// La statistica dell'intervallo aspetta la conclusione effettiva di un MP3.
// Controlliamo anche cronometri, audio spento, pausa esplicita e ripresa.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try {
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  // Il cronometro della vasca lo guida il test. WebAudio e performance.now sono reali.
  await page.addInitScript(()=>{ window.requestAnimationFrame=()=>1; });
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:60000});
  const risultato=await page.evaluate(async()=>{
    const H=window.__pallanuoto;
    const [{update},{createCommentaryAudio},{collegaVoceIntervallo},{default:manifest}]=await Promise.all([
      import('/src/partita.js'),import('/src/telecronaca/audio.js'),import('/src/telecronaca/voce-intervallo.js'),
      import('/src/telecronaca/dati/audio-v123.json')]);
    H.scegliSquadre('ITA','HUN');
    document.getElementById('goBtn').click();
    const ctx=new AudioContext();
    const clip=manifest.clips.find(c=>c.id==='w7v123_v123_tecnica_intervallo_06');
    const audio=createCommentaryAudio({manifest:{clips:[clip]},getContext:()=>ctx});
    await ctx.resume(); await audio.prepare();
    collegaVoceIntervallo(audio.catturaVoceInOnda);
    function allaSirena(periodo){
      Object.assign(H.game,{state:'play',clock:.001,period:periodo,scattando:false,penalty:null,rigoreDifferito:null,autoplay:false});
      H.teams[0].human=true;
      H.regole.giveBall(H.teams[0].players[2]);
      update(1/60);
    }
    function finoAlMenu(){
      for(let f=0;f<210 && H.game.state!=='paused';f++)update(1/60);
      return {stato:H.game.state,periodo:H.game.period,clock:H.game.clock};
    }
    const detta={speaker:clip.speaker,text:clip.text};
    if(audio.canPlay(detta)!==true) throw Error('MP3 non pronto');
    allaSirena(1);
    const inizio=ctx.currentTime;
    const conclusa=new Promise((resolve,reject)=>audio.play(detta,{onEnd:resolve,onError:reject}));
    const attesa=finoAlMenu();
    const menuNascosto=document.getElementById('menu').style.display==='none';
    const fine=await conclusa;
    const durata=ctx.currentTime-inizio;
    const dopo=finoAlMenu();
    const intervallo=document.getElementById('menu').dataset.vista==='intervallo' && H.game.motivoPausa?.tipo==='tempo';
    H.pausa(); audio.setVolume(0); allaSirena(2);
    const muto=finoAlMenu();
    H.pausa(); audio.setVolume(1); allaSirena(3);
    audio.play(detta);
    const primaDellaPausa=finoAlMenu();
    H.pausa();
    const manuale=H.game.state;
    audio.dispose(); await ctx.close();
    return {attesa,menuNascosto,fine,durata,dopo,intervallo,muto,primaDellaPausa,manuale};
  });
  assert.deepEqual(errori,[]);
  assert.deepEqual(risultato.attesa,{stato:'stop',periodo:1,clock:0});
  assert.equal(risultato.menuNascosto,true);
  assert.equal(risultato.fine.reason,'ended');
  assert.ok(risultato.durata>=4,JSON.stringify(risultato));
  assert.equal(risultato.dopo.stato,'paused');assert.equal(risultato.dopo.periodo,2);
  assert.equal(risultato.intervallo,true);
  assert.equal(risultato.muto.stato,'paused');assert.equal(risultato.muto.periodo,3);
  assert.equal(risultato.primaDellaPausa.stato,'stop');assert.equal(risultato.manuale,'paused');
  console.log('Intervallo dopo la voce, WebAudio su Chromium:',JSON.stringify(risultato));
} finally { await browser.close(); await server.close(); }
