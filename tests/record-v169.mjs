// Record personali (v1.69). Prima i conti: serie di vittorie, gol e parate in una partita, marcatori, rivincite, salvataggi rovinati. Poi
// nel gioco vero: la schermata finale mostra le novità, la Bacheca ha la sezione Record, tutto resta dopo il ricaricamento e il tasto
// Rivincita prepara la partita contro chi ti ha battuto. Uso: node tests/record-v169.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { RECORD, aggiungiPartita, classificaMarcatori, recordValidi, recordVuoti } from '../src/record.js';
const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);

// ---------- conti ----------
const atleta=(id,gol=0,parate=0,ruolo=4)=>({id,nome:id.toUpperCase(),ruolo,gol,parate});
const gara=(fatti,subiti,avversaria,atleti=[],extra={})=>({mia:'ITA',avversaria,fatti,subiti,esito:Math.sign(fatti-subiti),tempo:180,quando:'2026-12-23T12:00:00Z',atleti,...extra});
let r=recordVuoti(), n;
const gioca=(...a)=>{ const prima=structuredClone(r),x=aggiungiPartita(r,gara(...a)); assert.deepEqual(r,prima,'il conto vecchio non si tocca'); r=x.record; n=x.novita; return n.map(v=>v.tipo); };
assert.deepEqual(gioca(10,8,'HUN',[atleta('a',4),atleta('b',2),atleta('p',0,9,0)]),[],'la prima partita non annuncia record');
assert.deepEqual([r.gol.quanti,r.gol.nome,r.parate.quanti,r.scarto.quanti,r.serie],[4,'A',9,2,1]);
assert.deepEqual(gioca(9,8,'HUN',[atleta('a',4),atleta('b',5),atleta('p',0,9,0)]),['gol'],'eguagliare non è un record');
assert.deepEqual([n[0].quanti,n[0].prima,n[0].nome],[5,4,'B']);
assert.deepEqual(classificaMarcatori(r).map(m=>[m.id,m.gol,m.gare]),[['a',8,2],['b',7,2]],'chi non ha segnato non è un marcatore');
assert.deepEqual(gioca(8,7,'SRB',[atleta('b',3)]),['serie','marcatore']);assert.deepEqual([n[0].quanti,n[0].record,n[1].quanti],[3,true,10]);
// due sconfitte con la stessa squadra restano una sola rivincita; il pareggio non la chiude, la vittoria sì
assert.deepEqual(gioca(7,9,'ESP'),[]);assert.deepEqual([r.serie,r.serieMigliore],[0,3]);gioca(6,9,'ESP');gioca(8,8,'ESP');
assert.deepEqual(r.rivincite.map(x=>[x.avversaria,x.volte,x.fatti,x.subiti]),[['ESP',2,6,9]]);
assert.deepEqual(gioca(12,9,'ESP'),['rivincita','scarto']);assert.deepEqual([n[0].volte,r.rivincite.length],[2,0]);
// ai rigori vince chi vince la serie, anche se il punteggio è pari
gioca(9,9,'GRE',[],{esito:-1,rigori:true});assert.deepEqual([r.perse,r.rivincite[0].rigori,r.serie],[3,true,0]);
gioca(9,9,'GRE',[],{esito:1,rigori:true});assert.deepEqual([r.vinte,r.rivincite.length,r.serie],[5,0,1]);
assert.equal(r.gare,r.vinte+r.pari+r.perse);
// una serie già più corta del record si dice senza chiamarla record
gioca(5,4,'HUN');gioca(5,4,'HUN');gioca(5,4,'HUN');assert.deepEqual([r.serieMigliore,n[0].record],[4,true]);gioca(4,5,'HUN');
gioca(5,4,'HUN');gioca(5,4,'SRB');gioca(5,4,'SRB');assert.deepEqual([n[0].tipo,n[0].quanti,n[0].record],['serie',3,false]);
// il salvataggio non cresce senza fine, e uno rovinato riparte da zero
for(let i=0;i<80;i++)gioca(3,4,`X${i}`,[atleta(`g${i}`,i%7)]);
assert.equal(r.rivincite.length,RECORD.rivincite);assert.equal(Object.keys(r.marcatori).length,RECORD.marcatori);assert.ok(r.marcatori.a&&r.marcatori.b);
assert.deepEqual(recordValidi(JSON.parse(JSON.stringify(r))),r);
for(const v of [null,{},'x',{versione:9},{versione:1,marcatori:{},rivincite:3},{...recordVuoti(),gare:'3'}])assert.deepEqual(recordValidi(v),recordVuoti());

// ---------- nel gioco ----------
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:foto?2:1})).newPage(),errors=[];
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{ if(m.type()==='error')errors.push(m.text()); });
  await page.addInitScript(()=>{
    let seed=41;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__frame=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  });
  const apri=async()=>{ await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
    await page.evaluate(()=>{ const H=window.__pallanuoto;H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{}; }); };
  await apri();
  const vista=()=>page.locator('#menu').getAttribute('data-vista');
  const fermo=()=>page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)).then(()=>0));
  const scatta=async nome=>{ if(foto){ fs.mkdirSync(foto,{recursive:true});await page.screenshot({path:path.join(foto,`${nome}.png`),timeout:60000}); } };
  // una partita portata in fondo con questo risultato: i gol sono dei primi due di movimento, le parate del portiere
  const partita=async(gol,subiti,parate=3,squadre=null)=>{
    await page.evaluate(([gol,subiti,parate,squadre])=>{ const H=window.__pallanuoto,G=H.game;
      if(squadre)H.scegliSquadre(...squadre);G.autoplay=true;H.newMatch?.()??document.getElementById('goBtn').click();
      for(let i=0;i<30;i++)window.__frame();
      const [a,b]=H.teams,s=a.players.filter(p=>!p.isGK).map(p=>p.scheda),k=a.players.find(p=>p.isGK).scheda;
      s[0].gol=Math.ceil(gol*.6);s[1].gol=gol-s[0].gol;k.tab={...(k.tab||{}),parate};a.score=gol;b.score=subiti;G.period=4;G.clock=.05;
      for(let i=0;i<4000&&G.state!=='over';i++)window.__frame();
    },[gol,subiti,parate,squadre]);
    assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'over');
    await page.waitForFunction(()=>{ window.__frame();const M=document.getElementById('menu');return M.dataset.vista==='fine'&&getComputedStyle(M).display!=='none'; },null,{polling:50,timeout:60000});
  };
  // prima di giocare: la Bacheca parte dai trofei e i record sono vuoti
  await page.locator('#vHome [data-va="bacheca"]').click();assert.ok(await page.locator('#bachecaTrofei').isVisible());
  await page.locator('[data-bacheca="record"]').click();assert.match(await page.locator('#bachecaRecord').innerText(),/dopo la prima partita/);
  await page.locator('#vBacheca [data-indietro]').click();assert.equal(await vista(),'home');

  await partita(7,9,3,['ITA','HUN']);
  assert.equal(await page.locator('#rigioca b').innerText(),'Rivincita');assert.equal(await page.locator('.rc-novita').count(),0,'prima partita: niente da battere');
  await page.locator('#rigioca').click();
  await partita(10,8,6);
  const testo=await page.locator('.rc-novita').innerText();
  assert.match(testo,/Rivincita!/);assert.match(testo,/Ungheria ti aveva battuto 9-7/);assert.match(testo,/Record di gol/);
  assert.equal(await page.locator('.rc-novita span').count(),RECORD.novita,'al massimo due novità');assert.equal(await page.locator('#rigioca b').innerText(),'Rigioca');
  const misure=[[844,390,'orizzontale'],[667,375,'piccolo'],[568,320,'minimo'],[390,844,'verticale'],[320,568,'verticale-piccolo'],[1180,820,'tablet']];
  for(const [width,height,nome] of misure){
    await page.setViewportSize({width,height});await page.evaluate(()=>{ window.__frame();window.__frame(); });await fermo();
    const f=await page.evaluate(()=>{ const V=document.getElementById('vFine'),R=[...V.querySelectorAll('button')].map(x=>x.getBoundingClientRect()),r=V.querySelector('.rc-novita').getBoundingClientRect();
      return {largo:V.scrollWidth>V.clientWidth+1,alto:Math.max(V.scrollHeight-V.clientHeight,...R.map(x=>x.bottom-innerHeight)),tocco:Math.min(...R.map(x=>x.height)),fuori:r.left<0||r.right>innerWidth}; });
    await scatta(`fine-${nome}`);
    assert.ok(!f.largo&&!f.fuori,`${nome}: schermata finale nella larghezza`);assert.ok(f.tocco>=36,`${nome}: bottoni alti ${f.tocco}`);
    if(width>height&&height>=375)assert.ok(f.alto<=1,`${nome}: la schermata finale sta tutta nello schermo (${f.alto} px in più)`);
  }
  await page.setViewportSize({width:844,height:390});
  await partita(6,8,2,['ITA','ESP']);await partita(5,8,2,['BRE','PRO']);

  // la sezione Record resta dopo il ricaricamento
  const salvato=await page.evaluate(()=>localStorage.getItem('pallanuoto-record-v1'));
  await apri();assert.equal(await page.evaluate(()=>localStorage.getItem('pallanuoto-record-v1')),salvato);
  await page.locator('#vHome [data-va="bacheca"]').click();
  assert.ok(await page.locator('#bachecaRecord').isVisible(),'senza trofei si apre sui record');
  const s=JSON.parse(salvato);assert.deepEqual([s.gare,s.vinte,s.perse,s.rivincite.length],[4,1,3,2]);
  for(const [width,height,nome] of misure){
    await page.setViewportSize({width,height});await fermo();
    const p=await page.evaluate(()=>{ const B=document.getElementById('bachecaRecord');
      return {testo:B.innerText,largo:document.documentElement.scrollWidth>innerWidth||[...B.querySelectorAll('*')].some(x=>x.getBoundingClientRect().right>innerWidth+1),tocco:Math.min(...[...B.querySelectorAll('button')].map(x=>x.getBoundingClientRect().height)),
        tagliati:[...B.querySelectorAll('b,em')].filter(x=>x.scrollWidth>x.clientWidth+1).length}; });
    await scatta(`record-${nome}`);
    assert.ok(!p.largo,`${nome}: sezione Record nella larghezza`);assert.equal(p.tagliati,0);assert.ok(p.tocco>=44);
    assert.match(p.testo,/Gol in una partita/);assert.match(p.testo,/Spagna/);assert.match(p.testo,/Pro Recco/);
  }
  await page.setViewportSize({width:844,height:390});
  await page.locator('[data-rivincita="ESP"]').click();assert.equal(await vista(),'impostazioni');
  assert.match(await page.locator('#vImpostazioni h2').innerText(),/Rivincita con Spagna/i);
  assert.deepEqual(await page.evaluate(()=>window.__pallanuoto.teams.map(t=>t.codice)),['ITA','ESP']);
  await scatta('rivincita');
  // la rivincita vinta toglie la squadra dall'elenco; la partita veloce dopo torna al titolo di sempre
  await partita(9,8,2);await page.locator('.rc-novita').click();
  assert.equal(await vista(),'bacheca');assert.equal(await page.locator('[data-rivincita]').count(),1);
  await page.locator('#vBacheca [data-indietro]').click();assert.equal(await vista(),'fine');
  assert.deepEqual(errors,[]);
  console.log(`PASS record personali: ${s.gare+1} partite, ${JSON.stringify(s.gol.nome)} ${s.gol.quanti} gol, salvataggio di ${salvato.length} caratteri`);
}finally{ await browser?.close();await server.close(); }
