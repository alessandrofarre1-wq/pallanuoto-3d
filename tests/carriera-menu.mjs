// Carriera nel menu (v1.44): creazione dell'atleta, centro carriera, gara con l'atleta titolare nella sua nazionale, fine partita con
// voto ed esperienza, ritorno al centro carriera; l'atleta non resta tra i giocatori della partita singola. Il risultato si impone a
// fine quarto tempo (come tests/tornei-menu.mjs): qui si prova il percorso, la logica è in tests/carriera.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
if(!process.argv.includes('--no-build')) await build({logLevel:'warn'});
const server=await preview({preview:{host:'127.0.0.1',port:4394}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const foto=process.argv.includes('--foto'), out='tests/screenshot/carriera';
if(foto)fs.mkdirSync(out,{recursive:true});
try{
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  await context.addInitScript(()=>{
    performance.now=()=>0;window.__f=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__step=n=>{const R=window.__pallanuoto.renderer,draw=R.render;R.render=()=>{};try{for(let i=0;i<n;i++)window.__raf(++window.__f*1000/60);}finally{R.render=draw;}};
  });
  const page=await context.newPage(),errori=[];
  page.on('pageerror',e=>{errori.push(e.message);console.error(e.stack);});
  const scatta=async nome=>{if(foto){await page.evaluate(()=>{window.__raf(++window.__f*1000/60);});await page.screenshot({path:`${out}/${nome}.png`,timeout:120000});}};
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  await page.locator('#vHome [data-va="carriera"]').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'carriera');
  assert.equal(await page.locator('#carrieraForm').count(),1,'senza carriera si crea l’atleta');
  await page.fill('#carNome','Mario');await page.fill('#carCognome','Rossi');
  await page.selectOption('#carRuolo','4');await page.selectOption('#carMano','S');await page.selectOption('#carNumero','7');await page.selectOption('#carNazionale','ITA');
  await scatta('creazione');
  await page.locator('#carrieraForm button[type=submit]').click();
  assert.equal(await page.locator('#carrieraGioca').count(),1,'centro carriera con la prossima gara');
  const testo=await page.locator('#carrieraContenuto').textContent();
  assert.match(testo,/STAGIONE 1 · 18 ANNI · MEZZO DESTRO/);assert.match(testo,/Mario Rossi/);assert.match(testo,/GIORNATA 1 DI 5/);
  const salvata=await page.evaluate(()=>JSON.parse(localStorage.getItem('pallanuoto-carriera')));
  assert.equal(salvata.atleta.cognome,'Rossi');assert.equal(salvata.partite.length,15);
  await scatta('centro');
  await page.locator('#carrieraGioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'impostazioni');
  await page.locator('#goBtn').click();
  const inAcqua=await page.evaluate(id=>{
    const H=window.__pallanuoto,p=H.teams[0].players.find(q=>q.scheda?.id===id);
    return { codice:H.teams[0].codice, titolare:!!p, posto:p?.i, num:p?.num, mano:p?.mano, torneo:H.game.torneoMatch, nome:p?.name };
  },salvata.atleta.id);
  assert.equal(inAcqua.codice,'ITA','la nazionale dell’atleta');
  assert.ok(inAcqua.titolare,'l’atleta è titolare');
  assert.equal(inAcqua.posto,4,'nel posto del suo ruolo (mezzo destro)');
  assert.equal(inAcqua.nome,'Rossi');assert.equal(inAcqua.mano,'S');assert.equal(inAcqua.torneo,null,'niente rigori finali: in stagione si può pareggiare');
  const fine=await page.evaluate(id=>{
    const H=window.__pallanuoto;
    H.game.state='play';H.game.period=4;H.game.clock=.001;H.game.shot=28;H.game.time=120;
    H.teams[0].score=12;H.teams[1].score=8;
    for(const p of H.allPlayers){p.act=null;p.excluded=false;p.pf=0;p.x=p.team.idx?11:-11;p.z=8;}
    const g=H.teams[0].rosa.find(x=>x.id===id);g.gol=2;g.tiriP=3;g.minuti=24;g.pf=0;
    const p=H.teams[0].players[6];p.x=p.z=0;H.regole.giveBall(p);H.__setCtrl(p);
    window.__step(1);
    return {stato:H.game.state,ancora:H.rose.tutti('ITA').some(x=>x.id===id)};
  },salvata.atleta.id);
  assert.equal(fine.stato,'over');
  assert.equal(fine.ancora,false,'finita la gara l’atleta lascia i disponibili della nazionale');
  await page.waitForFunction(()=>document.getElementById('menu').dataset.vista==='fine',null,{timeout:10000,polling:100});
  const finale=await page.locator('#final').textContent();
  assert.match(finale,/CARRIERA · GIORNATA 1/);assert.match(finale,/Voto 8 · \+\d+ esperienza/);
  await scatta('fine');
  const dopo=await page.evaluate(()=>JSON.parse(localStorage.getItem('pallanuoto-carriera')));
  const mia=dopo.partite.find(p=>p.prestazione);
  assert.ok(mia&&mia.voto===8&&mia.prestazione.gol===2,'gara registrata con voto e gol');
  assert.ok(dopo.atleta.xp>0||dopo.atleta.livello>1,'esperienza guadagnata');
  assert.ok(dopo.partite.filter(p=>p.giornata===1).every(p=>p.golCasa!=null),'le altre partite della giornata simulate');
  await page.locator('#rigioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'carriera');
  assert.match(await page.locator('#carrieraContenuto').textContent(),/GIORNATA 2 DI 5/);
  await scatta('dopo');
  // la partita singola dopo la carriera torna con i giocatori veri (liste e formazioni di prima)
  await page.locator('#vCarriera [data-home]').click();
  await page.locator('#vHome [data-va="squadre"]').click();
  const singola=await page.evaluate(id=>window.__pallanuoto.teams.every(t=>t.rosa.every(g=>g.id!==id)),salvata.atleta.id);
  assert.ok(singola,'nessun atleta della carriera nella partita singola');
  assert.deepEqual(errori,[]);
  console.log('PASS carriera nel menu: creazione, centro carriera, gara da titolare, voto 8 e esperienza, ritorno, partita singola pulita');
}finally{await browser.close();await server.close();}
