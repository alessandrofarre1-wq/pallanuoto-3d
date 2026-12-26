// Club nel menu (v1.46): home → Club → Serie A1 con la Pro Recco, centro torneo con classifica e giornata, gara con la rosa del club
// (giocatori del database e stimati), stemma sul costume, rigori se pari, risultato registrato e seconda giornata; poi la Champions
// League con il Brescia nel suo girone vero. Il risultato si impone a fine quarto tempo come in tests/tornei-menu.mjs.
// Uso: node tests/club-menu.mjs [--no-build] [--foto=<cartella>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
if(!process.argv.includes('--no-build')) await build({logLevel:'warn'});
const server=await preview({preview:{host:'127.0.0.1',port:4395}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);
if(out)fs.mkdirSync(out,{recursive:true});
try{
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  await context.addInitScript(()=>{
    performance.now=()=>0;window.__f=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__step=n=>{const R=window.__pallanuoto.renderer,draw=R.render;R.render=()=>{};try{for(let i=0;i<n;i++)window.__raf(++window.__f*1000/60);}finally{R.render=draw;}};
  });
  const page=await context.newPage(),errori=[];
  page.on('pageerror',e=>{errori.push(e.message);console.error(e.stack);});
  const scatta=async nome=>{if(out){await page.evaluate(()=>{window.__raf(++window.__f*1000/60);});await page.screenshot({path:`${out}/${nome}.png`,timeout:120000});}};
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  await scatta('home');
  await page.locator('#vHome [data-va="club"]').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'club');
  await scatta('club');
  await page.locator('#vClub [data-competizione="a1"]').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'nazionale');
  assert.equal(await page.locator('#nazionaliTorneo [data-nazionale]').count(),14,'14 club della Serie A1');
  assert.match(await page.locator('#sorteggiaTorneo b').textContent(),/Inizia la stagione/);
  await page.locator('#nazionaliTorneo [data-nazionale="PRO"]').click();
  await scatta('scelta-a1');
  await page.locator('#sorteggiaTorneo').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'torneo');
  const hub=await page.locator('#vTorneo').textContent();
  assert.match(hub,/Serie A1/);assert.match(hub,/STAGIONE REGOLARE/i);assert.match(hub,/GIORNATA 1/);assert.match(hub,/CLASSIFICA/);assert.match(hub,/LA TUA SQUADRA/);
  assert.doesNotMatch(hub,/GIRONE A1/);
  await scatta('centro-a1');
  await page.locator('#torneoGioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'impostazioni');
  await page.locator('#goBtn').click();
  const gara=await page.evaluate(()=>{
    const H=window.__pallanuoto,t=H.teams[0];
    return { codice:t.codice, nome:t.name, club:!!t.profiloCostume.club, rosa:t.rosa.length, daDb:t.rosa.filter(g=>!g.statisticheStimate).length,
      stimati:t.rosa.filter(g=>g.statisticheStimate).length, numeri:new Set(t.rosa.map(g=>g.num)).size, torneo:H.game.torneoMatch?.tipo,
      avversario:H.teams[1].codice, avversarioClub:!!H.teams[1].profiloCostume.club, nomi:t.players.map(p=>p.name) };
  });
  assert.equal(gara.codice,'PRO');assert.equal(gara.nome,'Pro Recco');assert.ok(gara.club&&gara.avversarioClub,'stemmi dei club sui costumi');
  assert.equal(gara.rosa,14);assert.equal(gara.numeri,14,'numeri di calottina diversi');assert.ok(gara.daDb>=10,'Recco con i giocatori del database');
  assert.equal(gara.torneo,'a1','gara di campionato: rigori se pari');
  console.log(`Pro Recco in acqua: ${gara.nomi.join(', ')} · ${gara.daDb} dal database, ${gara.stimati} stimati · contro ${gara.avversario}`);
  await page.evaluate(()=>{ window.__step(30); });
  await scatta('partita');
  const fine=await page.evaluate(()=>{
    const H=window.__pallanuoto;
    H.game.state='play';H.game.period=4;H.game.clock=.001;H.game.shot=28;H.game.time=120;
    H.teams[0].score=12;H.teams[1].score=8;
    for(const p of H.allPlayers){p.act=null;p.excluded=false;p.pf=0;p.x=p.team.idx?11:-11;p.z=8;}
    const p=H.teams[0].players[6];p.x=p.z=0;H.regole.giveBall(p);H.__setCtrl(p);
    window.__step(1);
    return H.game.state;
  });
  assert.equal(fine,'over');
  await page.waitForFunction(()=>document.getElementById('menu').dataset.vista==='fine',null,{timeout:10000,polling:100});
  assert.match(await page.locator('#final').textContent(),/Serie A1/);
  await page.locator('#rigioca').click();
  const dopo=await page.locator('#vTorneo').textContent();
  assert.match(dopo,/GIORNATA 2/,'dopo la prima giornata si passa alla seconda');
  const salvato=await page.evaluate(()=>window.__pallanuoto.tornei.esportaSalvataggi().campagne.a1);
  const mia=salvato.partite.find(p=>p.golCasa!=null&&(p.casa==='PRO'||p.ospite==='PRO'));
  assert.ok(mia&&(mia.casa==='PRO'?mia.golCasa===12:mia.golOspite===12),'risultato della Pro Recco salvato');
  assert.equal(salvato.partite.filter(p=>p.turno===1&&p.golCasa!=null).length,7,'le altre gare della giornata sono simulate');
  // Champions League con il Brescia
  await page.locator('#vTorneo [data-home]').first().click();
  await page.locator('#vHome [data-va="club"]').click();
  await page.locator('#vClub [data-competizione="champions"]').click();
  assert.equal(await page.locator('#nazionaliTorneo [data-nazionale]').count(),16,'16 club della Champions League');
  await page.locator('#nazionaliTorneo [data-nazionale="BRE"]').click();
  await page.locator('#sorteggiaTorneo').click();
  const cl=await page.locator('#vTorneo').textContent();
  assert.match(cl,/Champions League/);assert.match(cl,/GIRONE B/);assert.match(cl,/Pro Recco/);assert.match(cl,/Radnički/);
  await scatta('centro-champions');
  assert.ok(await page.evaluate(()=>window.__pallanuoto.tornei.esportaSalvataggi().campagne.a1),'la stagione di A1 resta salvata');
  // Dalla pagina iniziale una seconda visita apre la partita singola.
  // Le rose storiche e la scelta dell'impianto arrivano fino alla gara.
  await page.reload();
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100});
  await page.locator('#vHome [data-va="squadre"]').click();
  await page.locator('[data-sezione="leggende"]').click();
  const storiche=page.locator('#elencoSq [data-sq]');
  assert.equal(await storiche.count(),5,'campioni di quattro edizioni e Rari Nantes Cagliari');
  await page.locator('[data-sq="RN09"]').click();
  await scatta('leggende-selezione');
  await page.locator('#storiaLeggenda summary').click();
  const storia=await page.locator('#storiaLeggenda').innerText();
  assert.match(storia,/Curreli/);
  assert.match(storia,/2010[–/-](?:20)?11/);
  assert.match(storia,/A2/);
  await page.locator('#storiaLeggenda summary').click();
  await page.locator('#vSquadre [data-va="impostazioni"]').click();
  assert.equal(await page.locator('#selPiscina').inputValue(),'su-siccu','campo della Rari Nantes Cagliari');
  await page.locator('#goBtn').click();
  const storica=await page.evaluate(()=>{
    const H=window.__pallanuoto;
    window.__step(180);
    const t=H.teams[0];
    return {codice:t.codice, avversaria:H.teams[1].codice, piscina:H.impianti.attuale(),
      giocatori:t.players.map(p=>p.scheda.nomeIntero), rosa:t.rosa.map(g=>[g.num,g.nome]),
      portiere:t.players[0].scheda.nomeIntero, costume:t.profiloCostume.codice};
  });
  assert.equal(storica.codice,'RN09');
  assert.equal(storica.piscina,'su-siccu');
  assert.equal(storica.costume,'RN09');
  assert.notEqual(storica.codice,storica.avversaria);
  assert.ok(storica.giocatori.includes('Roberto Angius'));
  assert.ok(storica.giocatori.includes('Alessandro Farre'));
  assert.equal(storica.portiere,'Dimitri Dugin');
  assert.ok(storica.rosa.some(([n,nome])=>n===13&&nome.includes('Stemate')));
  assert.equal(new Set(storica.rosa.map(([n])=>n)).size,storica.rosa.length);
  assert.ok(storica.rosa.every(([,nome])=>!['Panico','Del Giudice'].includes(nome)));
  await scatta('cagliari-su-siccu');
  console.log('PASS Leggende: rosa 2009–10 della Rari Nantes, scheda storica e partita a Su Siccu');
  assert.deepEqual(errori,[],'nessun errore nella pagina');
  console.log('PASS club nel menu: Serie A1 con la Pro Recco (rosa del club, stemmi, giornata registrata e simulata), Champions League con il Brescia nel girone B');
}finally{ await browser.close(); await new Promise(r=>server.httpServer.close(r)); }
