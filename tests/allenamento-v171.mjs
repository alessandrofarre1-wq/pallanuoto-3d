// Training center (v1.71): sei sfide, tecnica e tattica, con tre stelle e il record. Prima i conti (stelle, record, salvataggi rovinati,
// serie di rigori con una squadra sola). Poi nel gioco vero: ogni sfida parte dalla scena giusta e finisce per gol, palla persa o tempo;
// fra un tentativo e l'altro si ricomincia davvero da capo; stelle e record restano dopo il ricaricamento; uscendo tornano difficoltà,
// arbitro e partita di sempre. Uso: node tests/allenamento-v171.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { GRUPPI, SFIDE, aggiungiProva, mancaAllaProssima, provaVuota, risultato, salvatoValido, stelleDi, stelleTotali, trovaSfida } from '../src/allenamento.js';
import { creaSerieAllenamento, preparaRigoreFinale, registraRigoreFinale } from '../src/rigoriFinali.js';
import { ALLENAMENTO } from '../src/taratura.js';
const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);if(foto)fs.mkdirSync(foto,{recursive:true});

// ---------- conti ----------
assert.deepEqual(GRUPPI.map(([g])=>SFIDE.filter(s=>s.gruppo===g).length),[10,8],'dieci sfide di tecnica e otto di tattica (v1.71: tre e tre; v1.76: Palla a fianco; v1.83: Contro la zona M; v1.84: Dribbling)');
for(const s of SFIDE){
  assert.ok(s.stelle.length===3&&s.stelle[0]>0&&s.stelle[0]<s.stelle[1]&&s.stelle[1]<s.stelle[2]&&s.stelle[2]<=s.massimo,`${s.id}: tre soglie crescenti e raggiungibili`);
  assert.deepEqual([0,s.stelle[0]-1,s.stelle[0],s.stelle[1],s.stelle[2],s.massimo].map(p=>stelleDi(s,p)),[0,0,1,2,3,3]);
  assert.equal(mancaAllaProssima(s,s.stelle[1]-1),1);assert.equal(mancaAllaProssima(s,s.massimo),0);
}
assert.equal(risultato(trovaSfida('rigori'),7),'7 su 10');assert.equal(risultato(trovaSfida('finta'),1),'1 punto su 20');
let v=provaVuota(),r=aggiungiProva(v,{id:'rigori',punti:0,quando:'a'});
assert.deepEqual([r.record,r.prima,r.stelle,r.salvato.sfide.rigori.volte],[false,null,0,1],'zero non è un record');assert.deepEqual(v,provaVuota(),'il salvataggio di prima non si tocca');
r=aggiungiProva(r.salvato,{id:'rigori',punti:7,quando:'b'});assert.deepEqual([r.record,r.prima,r.stelle,r.manca],[true,0,2,2]);
r=aggiungiProva(r.salvato,{id:'rigori',punti:7,quando:'c'});assert.equal(r.record,false,'eguagliare non è un record');
r=aggiungiProva(r.salvato,{id:'rigori',punti:3,quando:'d'});assert.deepEqual(r.salvato.sfide.rigori,{record:7,volte:4,quando:'b'},'una prova peggiore non tocca il record');
assert.equal(stelleTotali(r.salvato),2);assert.deepEqual(salvatoValido(JSON.parse(JSON.stringify(r.salvato))),r.salvato);
for(const x of [null,'x',{versione:9},{versione:1,sfide:3},{versione:1,sfide:{rigori:{record:99,volte:1},altro:{record:1,volte:1},porta:{record:-1,volte:1}}}])assert.deepEqual(salvatoValido(x),provaVuota());
const serie=creaSerieAllenamento([3,9,5].map(num=>({num})),1,4),numeri=[];
for(let i=0;i<4;i++){ const t=preparaRigoreFinale(serie);assert.equal(t.squadra,1,'tira sempre la stessa squadra');numeri.push(t.num);assert.equal(serie.terminati,false);registraRigoreFinale(serie,i%2===0,'x'); }
assert.deepEqual([numeri,serie.terminati,serie.vincitore,serie.gol,serie.battuti],[[3,9,5,3],true,null,[0,2],[0,4]]);assert.equal(preparaRigoreFinale(serie),null);

// ---------- nel gioco ----------
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:foto?2:1})).newPage(),errori=[];
  page.setDefaultTimeout(60000);page.on('pageerror',e=>errori.push(e.message));page.on('console',m=>{ if(m.type()==='error')errori.push(m.text()); });
  await page.addInitScript(()=>{
    let seed=41;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{ for(let i=0;i<n;i++){window.__now+=1000/60;window.__raf(window.__now);} };
    // avanti finché la condizione è vera (al massimo «max» passi): restituisce i passi fatti
    window.__finche=(f,max=1500)=>{ let n=0;while(!f()&&n<max){window.__passi(1);n++;} if(n>=max)throw new Error('mai successo: '+f);return n; };
  });
  const apri=async()=>{ await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
    await page.addStyleTag({content:'#menu *,.vista{animation:none!important;transition:none!important}'});
    await page.evaluate(()=>{ const H=window.__pallanuoto;window.__disegna=H.renderer.render.bind(H.renderer);H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{}; }); };
  const vista=()=>page.locator('#menu').getAttribute('data-vista');
  const scatto=async nome=>{ if(!foto)return;const campo=await page.locator('#menu').evaluate(e=>getComputedStyle(e).display==='none');
    if(campo)await page.evaluate(()=>{ const H=window.__pallanuoto,c=H.renderer.domElement;H.senzaCorpi=H.senzaDisegno=false;H.renderer.render=window.__disegna;window.__passi(1);H.__ridisegna();
      const i=new Image();i.id='fotoProva';i.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';i.src=c.toDataURL('image/jpeg',.92);c.after(i);H.senzaCorpi=H.senzaDisegno=true;H.renderer.render=()=>{};return i.decode(); });
    await page.screenshot({path:path.join(foto,nome+'.png')});await page.evaluate(()=>document.getElementById('fotoProva')?.remove()); };
  await apri();

  // Dalla home con un dito; in orizzontale tre per riga (v1.84: diciotto, l'elenco scorre), in verticale una. Bersagli da dito.
  await scatto('home');await page.locator('#vHome [data-va="allenamento"]').tap();assert.equal(await vista(),'allenamento');await page.evaluate(()=>window.__passi(2));
  assert.equal(await page.locator('.sf-sfida').count(),18);await scatto('scelta');
  for(const [width,height] of [[844,390],[667,320],[393,852]]){
    await page.setViewportSize({width,height});
    const box=await page.locator('.sf-sfida').evaluateAll(l=>l.map(e=>{const b=e.getBoundingClientRect();return {x:b.x,r:b.right,h:b.height,b:b.bottom,fuori:e.scrollWidth>e.clientWidth+1};}));
    assert.ok(box.every(b=>b.x>=0&&b.r<=width&&b.h>=44&&!b.fuori),`${width}×${height}: sfide larghe come lo schermo`);
    assert.equal(new Set(box.map(b=>Math.round(b.x))).size,width>height?3:1);if(width===844)assert.ok(box.slice(0,8).every(b=>b.b<=height),'orizzontale: tutta la tecnica nello schermo');
    await page.locator('.sf-sfida').last().scrollIntoViewIfNeeded();const ultima=await page.locator('.sf-sfida').last().boundingBox();assert.ok(ultima.y+ultima.height<=height+1,'si arriva fino all’ultima');await page.locator('.sf-sfida').first().scrollIntoViewIfNeeded();
  }
  await scatto('scelta-verticale');await page.setViewportSize({width:844,height:390});
  // le impostazioni scelte prima devono tornare all'uscita
  await page.evaluate(()=>{ for(const [id,v] of [['selDiff','2'],['selArb','0']]){ const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true})); } });
  const numeri=()=>page.evaluate(async()=>{ const c=await import('/src/costanti.js');return [c.DIFF_I,c.ARBITRO]; });
  const avvia=id=>page.evaluate(id=>{ document.querySelector(`.sf-sfida[data-sfida="${id}"]`).click();window.__finche(()=>window.__pallanuoto.game.sfida.fase==='gioco'||window.__pallanuoto.arcade.stato());window.__passi(5); },id);
  const S=()=>page.evaluate(()=>{ const {game:G,ball:B,teams:[t,o],ctrl}=window.__pallanuoto,s=G.sfida,meta=p=>t.dir*(t.dir*12.5-p.x);
    return {stato:G.state,...s,schiera:null,mio:null,autore:null,giro:null,libero:null,fermi:s.fermi?.size,resta:s.fine-G.time,shot:G.shot,clock:G.clock,periodo:G.period,palla:B.holder?{i:B.holder.i,nostra:B.holder.team===t,gk:!!B.holder.isGK,mio:B.holder===ctrl,m:meta(B.holder)}:null,
      punteggio:[t.score,o.score],espulsi:o.players.filter(p=>p.excluded).length,davanti:o.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo&&meta(p)<meta(B.holder||B)-1).length,
      compagni:t.players.filter(p=>!p.isGK&&meta(p)<meta(B.holder||B)+1).length,falli:[...t.players,...o.players].some(p=>p.pf||p.act),contro:!!t.contro,
      pallini:[...document.querySelectorAll('#sfidaPallini i')].map(e=>e.className).join('|')}; });
  // gol, palla persa, tempo: si provocano con gli strumenti della partita
  const segna=()=>page.evaluate(()=>{ const H=window.__pallanuoto,[t]=H.teams,B=H.ball;B.shooter=B.holder||t.players[3];B.holder=null;B.state='flight';H.regole.goalScored(t);window.__passi(2); });
  const perdi=()=>page.evaluate(()=>{ const H=window.__pallanuoto;H.regole.giveBall(H.teams[1].players[3]);window.__passi(2); });
  const prossimo=()=>page.evaluate(()=>{ const G=window.__pallanuoto.game,n=G.sfida.tentativo;window.__finche(()=>G.sfida.fase==='finita'||G.sfida.tentativo>n&&G.sfida.fase==='gioco',900);window.__passi(5); });
  const esci=async()=>{ await page.keyboard.press('KeyP');await page.evaluate(()=>window.__passi(3));assert.equal(await vista(),'pausa');
    const voci=await page.locator('#vPausa button:visible').allInnerTexts();
    assert.deepEqual(voci.map(t=>t.replace(/[^\p{L} ]/gu,' ').trim()),['Riprendi','Tattica','Comandi','Opzioni','Esci dalla sfida'],'in pausa solo quello che serve');
    await page.locator('#esciPartita').click();assert.equal(await vista(),'allenamento','uscendo si torna alle sfide'); };

  // --- Finta e tiro ---
  await avvia('finta');assert.deepEqual(await numeri(),[1,1],'difficoltà e arbitro uguali per tutti');let s=await S();
  assert.ok(s.fermi===12&&s.palla.mio&&s.palla.m>4.5&&s.palla.m<6.5&&s.davanti===0,JSON.stringify(s));assert.ok(s.shot<=ALLENAMENTO.finta.secondi&&s.shot>7,'il cronometro segna il tempo del tentativo');
  // v1.76 (Ale: «perché ogni volta metti tutti i giocatori se ne servono molti di meno?»): in acqua solo chi tira e il portiere da battere
  const inAcqua=()=>page.evaluate(()=>window.__pallanuoto.allPlayers.filter(p=>p.mesh.g.visible).map(p=>[p.team.idx,p.isGK]));
  await page.evaluate(()=>window.__passi(60));assert.deepEqual(await inAcqua(),[[0,false],[1,true]].map(([t,g])=>[t,g]),'solo chi tira e il portiere');
  assert.ok(await page.evaluate(()=>window.__pallanuoto.allPlayers.every(p=>p.mesh.g.visible||p.assente&&Math.abs(p.z)>30)),'gli altri non sono in vasca');
  assert.ok(await page.evaluate(()=>['tac','chiamateAttacco','tCambi'].every(id=>!document.getElementById(id)?.offsetParent)&&!document.querySelector('.tb[data-b="to"]')?.offsetParent&&!document.getElementById('score').offsetParent),'niente schemi, cambi, time-out né punteggio');
  await segna();s=await S();assert.deepEqual([s.fase,s.punti,s.esiti],['esito',1,[1]],'gol senza finta: un punto');
  assert.match(await page.locator('#cronaca').innerText(),/GOL!.*1 punto/s);await scatto('gol');
  await prossimo();s=await S();assert.deepEqual([s.tentativo,s.fase,s.falli,s.punteggio],[2,'gioco',false,[1,0]]);assert.doesNotMatch(await page.locator('#cronaca').innerText(),/GOL!/,'la scritta non copre il tentativo dopo');
  await page.evaluate(()=>{ const {teams,game}=window.__pallanuoto;teams[1].players[0].abboccaT=game.time; });await segna();s=await S();assert.deepEqual([s.punti,s.esiti],[3,[1,2]],'portiere che ha abboccato: due punti');
  await prossimo();s=await S();assert.equal(s.pallini.split('|').length,10);assert.deepEqual(s.pallini.split('|').slice(0,4),['preso','preso doppio','adesso',''],'un pallino per tentativo');await scatto('finta');
  await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',600));s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[1,2,0],'tempo'],'otto secondi e poi si passa oltre');
  await scatto('tempo');await esci();assert.deepEqual(await numeri(),[2,0],'uscendo tornano difficoltà e arbitro scelti');
  assert.deepEqual(await page.evaluate(()=>[window.__pallanuoto.game.sfida,localStorage.getItem('pallanuoto-allenamento-v1'),document.body.dataset.sfida]),[null,null,undefined],'una prova lasciata a metà non conta');

  // --- Uomo in più: sei contro cinque veri, con il cronometro dell'espulso ---
  await avvia('uomo');s=await S();await scatto('uomo');
  assert.ok(s.espulsi===1&&s.palla.mio&&s.shot>17&&s.shot<=18,JSON.stringify(s));assert.match(await page.locator('#hud').innerText(),/6 c 5/);
  assert.ok(await page.evaluate(()=>{ const [t,o]=window.__pallanuoto.teams;return o.players.filter(p=>!p.isGK&&!p.excluded).every(p=>t.dir*p.x>4); }),'difesa già davanti alla porta');
  await perdi();s=await S();assert.deepEqual([s.fase,s.punti,s.ultimoMotivo],['esito',0,'persa']);await prossimo();
  s=await S();assert.deepEqual([s.tentativo,s.espulsi],[2,1],'ogni volta un solo espulso, quello nuovo');
  const passi=await page.evaluate(()=>{ const H=window.__pallanuoto;return window.__finche(()=>{ if(H.game.sfida.fase==='gioco'&&(H.ball.holder?.team!==H.teams[0]||H.ball.holdTime>.5))H.regole.giveBall(H.teams[0].players[H.ball.holder?.i===4?5:4]);return H.game.sfida.fase==='esito'; },1300); });      // la palla gira: nessun altro fallo grave allunga i 18 secondi
  s=await S();assert.ok(s.ultimoMotivo==='tempo'&&Math.abs(passi/60-18)<1.2,`fine quando rientra l'espulso: ${passi/60} s`);await esci();

  // --- Controfuga: due contro uno, poi tre contro due ---
  await avvia('controfuga');s=await S();await scatto('controfuga');assert.deepEqual([s.dettaglio,s.davanti,s.compagni,s.contro,s.palla.mio],['2 contro 1',1,2,true,true]);
  await segna();assert.equal((await S()).punti,1);await prossimo();s=await S();assert.deepEqual([s.dettaglio,s.davanti,s.compagni],['3 contro 2',2,3]);await esci();

  // --- Ultimo attacco: quarto tempo, 9-10, venti secondi, palla al portiere a metà campo ---
  await avvia('ultimo');s=await S();await scatto('ultimo');assert.deepEqual([s.punteggio,s.periodo,s.palla.gk,s.palla.mio],[[9,10],4,true,true]);assert.ok(s.clock>19&&s.clock<=20&&Math.abs(s.palla.m-12.5)<2);
  assert.ok(await page.evaluate(()=>!!document.getElementById('score').offsetParent&&document.getElementById('hud').classList.contains('finale')),'tabellone del finale in bilico');
  await segna();s=await S();assert.deepEqual([s.punteggio,s.punti],[[10,10],1]);assert.match(await page.locator('#cronaca').innerText(),/pareggio/);await prossimo();assert.deepEqual((await S()).punteggio,[9,10],'si ricomincia dallo stesso punteggio');
  // la sirena chiude il tentativo, non il tempo di gioco; poi si finisce la sfida e arrivano stelle e record
  await page.evaluate(()=>{ window.__pallanuoto.game.clock=.5; });await page.evaluate(()=>{ const H=window.__pallanuoto;H.regole.giveBall(H.teams[0].players[3]);window.__passi(40); });s=await S();assert.deepEqual([s.fase,s.ultimoMotivo,s.stato],['esito','tempo','stop']);
  await prossimo();await segna();await prossimo();await perdi();await prossimo();await segna();
  await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='finita',300));await page.waitForFunction(()=>document.getElementById('menu').dataset.vista==='sfida',null,{polling:100});await page.evaluate(()=>window.__passi(2));
  const esito=()=>page.locator('#esitoSfida').innerText();await scatto('esito');
  assert.match(await esito(),/3 su 5/);assert.match(await esito(),/Nuovo record/);assert.deepEqual(await page.locator('#esitoSfida .sf-stelle small').allInnerTexts(),['1','2','3'],'sotto ogni stella il punteggio che serve');assert.equal(await page.locator('#esitoSfida .presa').count(),3);
  const centri=await page.locator('#esitoSfida>*').evaluateAll(l=>l.map(e=>{ const g=document.createRange();g.selectNodeContents(e);const b=g.getBoundingClientRect();return b.x+b.width/2; }));assert.ok(Math.max(...centri)-Math.min(...centri)<8,`esito tutto in colonna: ${centri.map(Math.round)}`);
  assert.deepEqual(await page.evaluate(()=>[window.__pallanuoto.highlights.elenco().length,localStorage.getItem('pallanuoto-record-v1')]),[0,null],'niente highlights né record di partita');

  // Riprova riparte subito dalla stessa sfida, da zero
  await page.locator('#riprovaSfida').tap();await page.evaluate(()=>window.__passi(3));s=await S();assert.deepEqual([s.id,s.tentativo,s.punti,s.esiti],['ultimo',1,0,[]]);await esci();
  assert.match(await page.locator('.sf-sfida[data-sfida="ultimo"]').innerText(),/3 su 5/);

  // --- Rigori: dieci tiri di cinque tiratori; In porta: conta quello che non entra ---
  for(const id of ['rigori','porta']){
    await avvia(id);
    const f=await page.evaluate(id=>{ const H=window.__pallanuoto,G=H.game,tiratori=new Set();let n=0,visti=0;
      const tasto=(c,giu)=>window.dispatchEvent(new KeyboardEvent(giu?'keydown':'keyup',{code:c,key:c,bubbles:true}));
      while(G.sfida.fase!=='finita'&&n++<12000){ const A=G.arcade;if(A){ tiratori.add(A.s.num);if(A.ruolo!==(id==='rigori'?'tiro':'parata')||A.gk.team!==H.teams[id==='rigori'?1:0])throw new Error('ruolo sbagliato'); }
        const su=A?.fase==='mira',k=visti%2;tasto('ArrowRight',su&&k&&G.penT<.5);tasto('KeyK',id==='rigori'?su&&k&&G.penT>.7&&G.penT<1.6:su&&A.s.charging&&A.tenuto>.8);window.__passi(1);visti=G.sfida.esiti.length; }
      for(const c of ['ArrowRight','KeyK'])tasto(c,false);
      return {tiratori:tiratori.size,esiti:G.sfida.esiti,punti:G.sfida.punti,passi:n}; },id);
    assert.equal(f.esiti.length,10,`${id}: dieci rigori`);assert.equal(f.tiratori,5,'cinque tiratori, due tiri l’uno');assert.equal(f.punti,f.esiti.reduce((a,b)=>a+b,0));
    if(id==='rigori')assert.ok(f.esiti.every((x,i)=>i%2||x===0)&&f.punti>0,'chi non tira entro sette secondi non segna: '+f.esiti);
    await page.waitForFunction(()=>document.getElementById('menu').dataset.vista==='sfida',null,{polling:100});assert.ok((await esito()).includes(risultato(trovaSfida(id),f.punti)),'il risultato, in porta a punti (v2.31)');await scatto(`esito-${id}`);await page.locator('#altreSfide').tap();
  }

  // Tutto resta dopo il ricaricamento, e la partita dopo è quella di sempre
  const salvato=await page.evaluate(()=>JSON.parse(localStorage.getItem('pallanuoto-allenamento-v1')));assert.deepEqual([salvato.sfide.ultimo.record,salvato.sfide.ultimo.volte],[3,1]);
  await apri();await page.locator('#vHome [data-va="allenamento"]').tap();assert.match(await page.locator('.sf-sfida[data-sfida="ultimo"]').innerText(),/3 su 5/);assert.match(await page.locator('#allenamentoBox').innerText(),new RegExp(`${stelleTotali(salvatoValido(salvato))} / 54`));
  await avvia('controfuga');await esci();await page.locator('#vAllenamento [data-home]').tap();
  assert.deepEqual(await page.evaluate(()=>{ const H=window.__pallanuoto;H.scegliSquadre('ITA','ESP');document.getElementById('goBtn').click();window.__passi(400);
    return [H.game.sfida,H.game.period,H.teams.map(t=>t.score+t.timeouts),document.getElementById('sfidaPallini').hidden,!!document.getElementById('score').offsetParent,H.game.state,H.allPlayers.filter(p=>p.excluded).length]; }),[null,1,[2,2],true,true,'play',0],'la partita vera riparte pulita');
  assert.deepEqual(errori,[]);
  console.log('OK training center v1.71: sei sfide, stelle, record e ritorno alla partita');
}finally{ await browser?.close();await server.close(); }
