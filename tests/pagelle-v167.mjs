// Pagelle e migliore in acqua (v1.67). Prima i numeri: il voto, la scelta del migliore e della sua azione per gli highlights. Poi nel gioco
// vero una partita intera del computer: il tabellino di ogni giocatore torna con il tabellone, la schermata finale mostra il migliore e
// la pagina «Pagelle» sta nello schermo del telefono. Uso: node tests/pagelle-v167.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
// Le costanti del gioco leggono il caso da window: qui basta una finestra vuota
globalThis.window??={__rnd:()=>.5};
const { VOTO, punteggioPartita, votoPartita, votoTesto }=await import('../src/voto.js');
const { candidatiMigliore, pagelle, riassunto }=await import('../src/pagelle.js');
const { game, teams }=await import('../src/stato.js');
const { aggiungiHighlight, avanzaHighlights, azzeraHighlights, chiudiHighlights, elencoHighlights, richiediHighlights, sequenzaHighlights }=await import('../src/highlights.js');
const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);

// ---------- voto ----------
const base={ minuti:12 };
assert.equal(votoPartita(base,0,4),6);assert.equal(votoTesto(8.5),'8,5');assert.equal(votoTesto(null),'s.v.');
for(const k of ['gol','assist','recuperi','muri','conquistate'])assert.ok(punteggioPartita({...base,[k]:1},0,4)>6,`${k} alza il voto`);
for(const k of ['falli','perse','falliAttacco','tiri'])assert.ok(punteggioPartita({...base,[k]:1},0,4)<6,`${k} abbassa il voto`);
assert.ok(punteggioPartita({...base,parate:1},0,0)>6&&punteggioPartita({...base,subiti:1},0,0)<6,'portiere: parate e gol subiti');
assert.equal(votoPartita({...base,gol:20},1,1),VOTO.massimo);assert.equal(votoPartita({...base,falli:3,perse:20},-1,1),VOTO.minimo);
// lo stesso ritmo vale quasi lo stesso voto: tre gol nei tempi da 3 minuti come sei o sette in quelli da 8
{ const corta=punteggioPartita({...base,gol:3,durata:180},0,4),lunga=punteggioPartita({...base,gol:6,durata:480},0,4);
  assert.ok(Math.abs(corta-lunga)<.4,`${corta} e ${lunga}`); }

// ---------- squadre, migliore e sua azione ----------
{
  const scheda=(num,ruolo,dati={},tab=null)=>({ id:`g${num}-${ruolo}`,num,nome:`N${num}`,ruolo,gol:0,tiriP:0,pf:0,minuti:8,tab,...dati });
  const A=[scheda(1,0,{},{parate:6,subiti:4}),scheda(4,4,{gol:3,tiriP:4}),scheda(9,1,{gol:1,tiriP:2},{conquistate:2}),scheda(12,3,{minuti:.2}),scheda(7,2,{minuti:0})];
  const B=[scheda(1,0,{},{parate:3,subiti:5}),scheda(4,4,{gol:3,tiriP:4}),scheda(6,5,{gol:1},{assist:1})];
  for(const [t,rosa,sigla,score] of [[teams[0],A,'ITA',5],[teams[1],B,'HUN',4]]){ Object.assign(t,{rosa,short:sigla,codice:sigla,name:sigla,score,players:[] }); }
  // chi è ancora in acqua ha i falli gravi sul corpo, non ancora sulla scheda
  teams[0].players.push({scheda:A[2],pf:2});
  const p=pagelle(null),r=(k,n)=>p.squadre[k].righe.find(x=>x.num===n);
  assert.equal(p.squadre[0].righe.length,4,'chi non è entrato in acqua non ha una riga');
  assert.equal(r(0,12).voto,null,'pochi secondi senza azioni: s.v.');assert.equal(p.squadre[0].righe.at(-1).num,12);
  assert.equal(r(0,9).prestazione.falli,2);
  assert.deepEqual([p.migliore.sigla,p.migliore.num],['ITA',4],'a pari numeri è della squadra che ha vinto');
  assert.ok(p.migliore.voto>=Math.max(...p.squadre.flatMap(s=>s.righe).map(x=>x.voto||0)));
  assert.equal(riassunto(p.migliore),'3 gol');
  assert.deepEqual([...new Set(pagelle({terminati:true,vincitore:1}).squadre.map(s=>s.esito))],[-1,1],'la serie di rigori decide chi ha vinto');
  assert.equal(candidatiMigliore().length,3);

  // Highlights: l'ultima azione della partita è la più bella del migliore, un gol o una parata; le altre restano in ordine di gara
  azzeraHighlights();game.period=1;
  const azione=(tipo,squadra,numero,periodo,extra={})=>{ const h=aggiungiHighlight({fatti:{tipo,periodo,secondi:60,scarto:3,distanza:5,velocita:20,firma:'GOL',...extra},info:{},clip:{valida:true}});
    if(h)h.fascia={squadra,numero};return h; };
  const primo=azione('gol','ITA',4,1),bello=azione('gol','ITA',4,1,{palombella:true});azione('palo','ITA',4,1,{distanza:9});azione('gol','HUN',4,2);azione('gol','HUN',6,3);azione('gol','ITA',9,3,{distanza:9});azione('gol','HUN',6,4,{distanza:8});
  game.state='over';assert.ok(richiediHighlights('partita',4,p.migliore));
  while(!avanzaHighlights(.1))assert.ok(true);
  let s=sequenzaHighlights();
  assert.equal(s.premio.num,4);assert.equal(s.azioni.at(-1),bello,'chiude la sua azione più bella');assert.ok(s.azioni.length<=5);
  assert.deepEqual(s.azioni.slice(0,-1).map(a=>a.ordine),s.azioni.slice(0,-1).map(a=>a.ordine).sort((a,b)=>a-b));
  assert.equal(s.azioni.filter(a=>a===bello).length,1);
  chiudiHighlights();assert.ok(elencoHighlights().includes(bello),'dopo ogni tempo l’azione dei migliori resta da parte');
  // senza una sua azione il filmato è quello di sempre
  assert.ok(richiediHighlights('partita',4,{sigla:'ITA',num:99,voto:8}));while(!avanzaHighlights(.1))assert.ok(true);
  s=sequenzaHighlights();assert.equal(s.premio,null);assert.ok(primo);chiudiHighlights();azzeraHighlights();game.state='menu';
}

// ---------- partita vera ----------
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:foto?2:1});
  const page=await context.newPage(), errors=[];
  page.setDefaultTimeout(180000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{ if(m.type()==='error')errors.push(m.text()); });
  await page.addInitScript(()=>{
    let seed=41;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__frame=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(()=>{ const H=window.__pallanuoto;H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','120');
    H.game.autoplay=true;for(const t of H.teams)t.human=false;document.getElementById('goBtn').click(); });
  for(let i=0;i<80&&!await page.evaluate(()=>{ for(let i=0;i<900&&window.__pallanuoto.game.state!=='over';i++)window.__frame();return window.__pallanuoto.game.state==='over'; });i++);
  const e=await page.evaluate(async()=>{ const H=window.__pallanuoto,[P,S]=await Promise.all(['pagelle','statistiche'].map(n=>import(`/src/${n}.js`)));
    return {stato:H.game.state,score:H.teams.map(t=>t.score),rigori:!!H.game.rigoriFinali,stat:S.stat.squadre.map(s=>({parate:s.parate,recuperi:s.palleRubate+s.intercetti,espulsioni:s.espulsioni+s.rigori,tiri:s.tiri})),pagelle:P.pagelle()}; });
  assert.equal(e.stato,'over');
  const somma=(k,v)=>e.pagelle.squadre[k].righe.reduce((s,r)=>s+r.prestazione[v],0);
  for(const k of [0,1]){
    assert.equal(somma(k,'gol'),e.score[k],'i gol dei giocatori sono quelli del tabellone');
    assert.equal(somma(k,'subiti'),e.score[1-k],'gol subiti dal portiere');assert.equal(somma(k,'parate'),e.stat[k].parate);
    assert.equal(somma(k,'tiri'),e.stat[k].tiri);assert.ok(somma(k,'recuperi')>=e.stat[k].recuperi);
    assert.ok(somma(k,'assist')<=e.score[k]);assert.ok(somma(k,'conquistate')<=e.stat[1-k].espulsioni+e.stat[k].tiri);
    assert.ok(Math.abs(somma(k,'minuti')-7*8)<5,`sette in acqua per otto minuti, più gli istanti a cronometro fermo: ${somma(k,'minuti')}`);
    for(const r of e.pagelle.squadre[k].righe)if(r.voto!=null)assert.equal(r.voto,votoPartita(r.prestazione,Math.sign(e.score[k]-e.score[1-k]),r.ruolo),r.nome);
  }
  assert.ok(somma(0,'assist')+somma(1,'assist')>0&&somma(0,'recuperi')+somma(1,'recuperi')>0);
  // la schermata finale arriva con un timer vero
  await page.waitForFunction(()=>document.getElementById('menu').dataset.vista==='fine',null,{polling:100,timeout:60000});
  const m=e.pagelle.migliore,misure=[[844,390,'orizzontale'],[667,375,'piccolo'],[390,844,'verticale'],[320,568,'verticale-piccolo'],[1180,820,'tablet']];
  // le entrate animate delle schermate usano il tempo vero
  const fermo=()=>page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)).then(()=>0));
  const scatta=async n=>{ if(foto){ fs.mkdirSync(foto,{recursive:true});await page.screenshot({path:path.join(foto,`${n}.png`),timeout:60000}); } };
  for(const [width,height,nome] of misure){
    await page.setViewportSize({width,height});await page.evaluate(()=>{ window.__frame();window.__frame(); });await fermo();
    const testo=await page.locator('#final').innerText();
    assert.match(testo,/MIGLIORE IN ACQUA/i);assert.ok(testo.includes(`#${m.num} ${m.nome}`)&&testo.includes(votoTesto(m.voto)),testo);
    const f=await page.evaluate(()=>{ const V=document.getElementById('vFine'),b=[...V.querySelectorAll('button')].map(x=>x.getBoundingClientRect()),r=V.querySelector('.pg-migliore').getBoundingClientRect();
      return {largo:V.scrollWidth>V.clientWidth+1,alto:Math.max(V.scrollHeight-V.clientHeight,r.bottom-innerHeight,...b.map(x=>x.bottom-innerHeight)),tocco:Math.min(...b.map(x=>x.height)),fuori:r.left<0||r.right>innerWidth}; });
    await scatta(`fine-${nome}`);
    assert.ok(!f.largo&&!f.fuori,`${nome}: schermata finale nella larghezza`);assert.ok(f.tocco>=36,`${nome}: bottoni alti ${f.tocco}`);
    if(width>height)assert.ok(f.alto<=1,`${nome}: la schermata finale sta tutta nello schermo (${f.alto} px in più)`);
    await page.locator('#vFine [data-va="pagelle"]').click();
    assert.equal(await page.locator('#menu').getAttribute('data-vista'),'pagelle');await fermo();
    const p=await page.evaluate(()=>{ const B=document.getElementById('pagelleBox'),t=[...B.querySelectorAll('table')];
      return {righe:t.map(x=>x.querySelectorAll('tbody tr').length),largo:document.documentElement.scrollWidth>innerWidth||t.some(x=>x.getBoundingClientRect().right>innerWidth+1),nomi:[...B.querySelectorAll('tbody th')].map(x=>x.clientWidth),
        primo:B.querySelectorAll('.pg-primo').length,affiancate:Math.abs(t[0].getBoundingClientRect().top-t[1].getBoundingClientRect().top)<2}; });
    await scatta(`pagelle-${nome}`);
    assert.deepEqual(p.righe,e.pagelle.squadre.map(s=>s.righe.length));assert.equal(p.primo,1);assert.ok(!p.largo,`${nome}: tabelle nella larghezza`);
    assert.ok(Math.min(...p.nomi)>=60,`${nome}: i nomi si leggono (${Math.min(...p.nomi)} px)`);assert.equal(p.affiancate,width>height);
    await page.locator('#vPagelle [data-indietro]').click();
    assert.equal(await page.locator('#menu').getAttribute('data-vista'),'fine');
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS pagelle: ITA ${e.score.join('-')} HUN, migliore ${m.sigla} #${m.num} ${m.nome} con ${votoTesto(m.voto)} (${riassunto(m)}); ${e.pagelle.classifica.length} voti da ${Math.min(...e.pagelle.classifica.map(r=>r.voto))} a ${m.voto}`);
}finally{ await browser?.close();await server.close(); }
