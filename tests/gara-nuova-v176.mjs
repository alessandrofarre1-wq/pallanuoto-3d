// v1.76: una gara nuova comincia davvero da capo. Il cronometro riparte da zero, quindi un tempo rimasto dalla gara prima vale ancora per
// minuti: chi aveva sbagliato un dirottamento nuotava piano, il portiere restava «in uscita», il computer non faceva cambi. Si gioca una
// partita del computer, si ricomincia e si guarda che nessun atleta, squadra, palla o lotta tenga un tempo di prima.
// Se la prova è rossa dopo una modifica: aggiungere il campo nuovo a RICORDI in src/azzera-gara.js. Uso: npm run gara-nuova
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:320,height:180}}),errori=[];page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=5;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,G=H.game,St=await import('/src/stato.js'),{azzeraGara}=await import('/src/azzera-gara.js');
    H.senzaDisegno=H.senzaCorpi=true;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();
    G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    // dati degli atleti e colori, angolo della bracciata e contatore dei tiri: non sono tempi
    const FISSI=['s','st','scheda','ovr','phase','color','costume','profiloCostume','calottina','forza','revisioneTiro'];
    const alto=v=>typeof v==='number'&&v>20;
    const resti=()=>{ const out=new Set(),scan=(o,n)=>{ for(const k in o){ const v=o[k];if(FISSI.includes(k)) continue;
        if(alto(v)) out.add(n+'.'+k);else if(v&&typeof v==='object'&&!Array.isArray(v)&&!('isGK' in v)&&!v.players&&!v.isObject3D&&Object.keys(v).length<40) for(const q in v) if(alto(v[q])) out.add(`${n}.${k}.${q}`); } };
      for(const p of H.allPlayers) scan(p,'atleta');for(const t of H.teams) scan(t,'squadra');scan(H.ball,'palla');scan(St.fight,'lotta');return [...out]; };
    // Un ricordo vale anche se nell'ultimo istante non c'era: si tiene l'ultimo visto durante la gara e lo si rimette prima di ricominciare
    // (la palla toccata dal portiere restava solo se la gara finiva subito dopo una parata).
    const visti=new Map(),proprietari=()=>[...H.allPlayers,...H.teams,H.ball,St.fight],oggettoSemplice=v=>v&&typeof v==='object'&&!Array.isArray(v)&&!('isGK' in v)&&!v.players&&!v.isObject3D&&Object.keys(v).length<40;
    const annota=()=>{ for(const o of proprietari()) for(const k in o) if(!FISSI.includes(k)){ const v=o[k];
        if(oggettoSemplice(v)?Object.values(v).some(alto):alto(v)) visti.set(o,Object.assign(visti.get(o)||{},{[k]:v})); } };
    for(let i=0;i<60*600&&G.time<300;i++){ window.__passo();if(i%20===0) annota(); }
    for(const [o,campi] of visti) for(const k in campi) if(o[k]==null) o[k]=campi[k];
    const tempo=G.time,prima=resti();azzeraGara();return {tempo,prima,dopo:resti()};
  });
  assert.ok(r.tempo>=300,'giocati cinque minuti: '+r.tempo);assert.ok(r.prima.length>15,'in partita i tempi ci sono: '+r.prima.length);
  assert.deepEqual(r.dopo,[],'nessun tempo della gara prima');assert.deepEqual(errori,[]);
  console.log(`OK gara nuova v1.76: ${r.prima.length} tempi in partita, nessuno dopo`);
}finally{ await browser.close();await server.close(); }
