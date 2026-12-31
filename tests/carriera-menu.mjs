// Carriera nel menu (v1.44; v1.48 nel club): creazione dell'atleta con nazionale e club, centro carriera della stagione 2026-27, gara di
// Serie A1 nel club con la piscina di casa, partendo dalla panchina ed entrando al suo tempo (v2.66), pareggio deciso ai rigori, voto ed esperienza, ritorno al centro carriera, gara
// simulata, fine stagione simulando e cambio di club, partita singola pulita, carriera della v1.44 che continua nel club. Risultato e
// rigori si impongono (come tests/tornei-menu.mjs): qui si prova il percorso, la logica è in tests/carriera.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { IMPIANTO_CLUB } from '../src/dati/impianti.js';
if(!process.argv.includes('--no-build')) await build({logLevel:'warn'});
const server=await preview({preview:{host:'127.0.0.1',port:4394}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const foto=process.argv.includes('--foto'), out=process.argv.find(a=>a.startsWith('--cartella='))?.slice(11)||'tests/screenshot/carriera';
if(foto)fs.mkdirSync(out,{recursive:true});
const attendi={timeout:60000,polling:100};
try{
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  await context.addInitScript(()=>{
    Date.now=()=>1790000000000;      // il seme della carriera viene dall'ora: fisso, così gli infortuni sono sempre gli stessi
    performance.now=()=>0;window.__f=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__step=n=>{const R=window.__pallanuoto.renderer,draw=R.render;R.render=()=>{};try{for(let i=0;i<n;i++)window.__raf(++window.__f*1000/60);}finally{R.render=draw;}};
  });
  const page=await context.newPage(),errori=[];
  // Ogni ricaricamento nel browser di prova ricompila il modello e i materiali via SwiftShader.
  page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',e=>{errori.push(e.message);console.error(e.stack);});
  page.on('dialog',d=>d.accept());
  const scatta=async nome=>{if(foto){await page.evaluate(()=>{window.__raf(++window.__f*1000/60);});await page.screenshot({path:`${out}/${nome}.png`,timeout:120000,fullPage:true});}};
  const contenuto=()=>page.locator('#carrieraContenuto').textContent();
  const salvata=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pallanuoto-carriera')));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,attendi);
  await page.locator('#vHome [data-va="carriera"]').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'carriera');
  assert.equal(await page.locator('#carrieraForm').count(),1,'senza carriera si crea l’atleta');
  assert.equal(await page.locator('#carClub option').count(),14,'si sceglie fra i 14 club della Serie A1');
  await page.fill('#carNome','Mario');await page.fill('#carCognome','Rossi');
  await page.selectOption('#carRuolo','4');await page.selectOption('#carMano','S');await page.selectOption('#carNumero','7');
  await page.selectOption('#carNazionale','ITA');await page.selectOption('#carClub','BRE');
  await page.fill('#carEta','27');
  await page.getByRole('tab',{name:'Corpo',exact:true}).click();
  await page.locator('#carDefinizione').press('End');
  await page.getByRole('tab',{name:'Tatuaggi',exact:true}).click();
  await page.selectOption('#carPosizioneTatuaggio','schiena');
  await page.selectOption('#carTatuaggio','bussola');
  await page.selectOption('#carPosizioneTatuaggio','braccio_destro');
  await page.selectOption('#carTatuaggio','ancora');
  // v2.66: accanto a club e nazionale si legge subito se si giocherà
  await page.getByRole('tab',{name:'Profilo',exact:true}).click();
  const posto=k=>page.locator(`[data-posto="${k}"]`).textContent();
  assert.equal(await posto('club'),'In panchina');assert.equal(await posto('nazionale'),'Non convocato');
  await page.selectOption('#carClub','LAZ');assert.equal(await posto('club'),'Titolare');await page.selectOption('#carClub','BRE');
  await page.waitForFunction(()=>document.querySelector('#atletaScena canvas') && !document.querySelector('#atletaScena [role=status]'),null,attendi);
  await scatta('creazione');
  await page.locator('#carrieraForm button[type=submit]').click({timeout:90000});
  assert.equal(await page.locator('#carrieraGioca').count(),1,'centro carriera con la prossima gara');
  let testo=await contenuto();
  assert.match(testo,/STAGIONE 2026-27 · 27 ANNI · POSIZIONE 2/);assert.match(testo,/Mario Rossi/);assert.match(testo,/SERIE A1 · GIORNATA 1 DI 26/);
  assert.match(testo,/Serie A1.*Champions League.*Mondiali/s,'la stagione: A1, Champions e Mondiali con la nazionale');
  const prima=await salvata();
  assert.equal(prima.versione,2);assert.equal(prima.club,'BRE');assert.equal(prima.atleta.cognome,'Rossi');
  assert.equal(prima.atleta.aspetto.tatuaggio,'ancora');
  assert.equal(prima.atleta.aspetto.posizioneTatuaggio,'braccio_destro');
  assert.deepEqual(prima.atleta.aspetto.tatuaggi,{braccio_destro:'ancora',schiena:'bussola'});
  assert.equal(prima.atleta.aspetto.definizione,100);
  const presenza=await page.locator('#carrieraPresenza').textContent(), entra=Number(presenza.match(/#7 · In panchina · entri nel ([23])° tempo/)?.[1]);
  assert.ok(entra,`in panchina: ${presenza}`);assert.equal(await page.locator('#carrieraPosto div.tu').count(),1,'il suo posto fra i compagni di ruolo');
  const g1=prima.competizioni.a1.partite.find(p=>p.turno===1&&(p.casa==='BRE'||p.ospite==='BRE'));
  await scatta('centro');
  // gara 1 di A1: nel club, dalla panchina e poi nel suo ruolo, nella piscina della squadra di casa
  await page.locator('#carrieraGioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'impostazioni');
  assert.match(await page.locator('#vImpostazioni h2').textContent(),/Carriera · 2026-27 · Serie A1 · giornata 1 di 26/);
  assert.equal(await page.locator('#selPiscina').inputValue(),IMPIANTO_CLUB[g1.casa],'piscina della squadra di casa');
  assert.ok(await page.locator('#selPiscina').isDisabled());
  await page.locator('#goBtn').click();
  const fuori=await page.evaluate(({id,entra})=>{
    const H=window.__pallanuoto,g=H.teams[0].rosa.find(x=>x.id===id),prima={ inRosa:!!g, inAcqua:g?.inAcqua };
    H.game.autoplay=true;H.game.state='play';H.game.period=entra-1;H.game.clock=.001;H.game.shot=28;
    const q=H.teams[0].players[6];q.x=q.z=0;H.regole.giveBall(q);window.__step(240);H.game.autoplay=false;
    return {...prima,periodo:H.game.period};
  },{id:prima.atleta.id,entra});
  assert.deepEqual(fuori,{inRosa:true,inAcqua:false,periodo:entra},'parte dalla panchina');
  const inAcqua=await page.evaluate(id=>{
    const H=window.__pallanuoto,p=H.teams[0].players.find(q=>q.scheda?.id===id);
    const corpo=p?.mesh.corpo;
    return { calottina:corpo?.num, inchiostro:corpo?.u.uTatuaggio.value, definizione:corpo?.u.uFisicoAtleta.value.z,
      costume:corpo?.costume.codice, codice:H.teams[0].codice, avversario:H.teams[1].codice, titolare:!!p, posto:p?.i, num:p?.num, mano:p?.mano, torneo:H.game.torneoMatch, nome:p?.name, piscina:H.impianti.attuale() };
  },prima.atleta.id);
  assert.equal(inAcqua.codice,'BRE','il club dell’atleta');
  assert.equal(inAcqua.avversario,g1.casa==='BRE'?g1.ospite:g1.casa);
  assert.ok(inAcqua.titolare,`l’atleta entra nel ${entra}° tempo`);
  assert.equal(inAcqua.posto,4,'nel posto del suo ruolo (mezzo destro)');
  assert.equal(inAcqua.num,7);assert.equal(inAcqua.calottina,7,'numero assegnato alla calottina del modello in acqua');
  assert.equal(inAcqua.costume,'BRE');assert.equal(inAcqua.definizione,1,'la geometria in acqua riceve la definizione scelta');
  // L'uniforme del materiale in acqua ha una cifra in base 8 per ciascuna delle cinque sedi.
  assert.equal(inAcqua.inchiostro,3*8 + 2*8**4,'il corpo in acqua disegna sia l’ancora sul braccio destro sia la bussola sulla schiena');
  assert.equal(inAcqua.nome,'Rossi');assert.equal(inAcqua.mano,'S');
  assert.equal(inAcqua.torneo?.carriera,true,'gara di competizione: sul pareggio i rigori');
  assert.equal(inAcqua.piscina,IMPIANTO_CLUB[g1.casa]);
  // pareggio alla sirena: parte la serie dei rigori; la serie si chiude 4-3 per il club
  const serie=await page.evaluate(id=>{
    const H=window.__pallanuoto;
    H.game.state='play';H.game.period=4;H.game.clock=.001;H.game.shot=28;H.game.time=120;
    H.teams[0].score=9;H.teams[1].score=9;
    for(const p of H.allPlayers){p.act=null;p.excluded=false;p.pf=0;p.x=p.team.idx?11:-11;p.z=8;}
    const g=H.teams[0].rosa.find(x=>x.id===id);g.gol=2;g.tiriP=3;g.minuti=24;g.pf=0;
    const p=H.teams[0].players[6];p.x=p.z=0;H.regole.giveBall(p);H.__setCtrl(p);
    window.__step(1);
    const s=H.game.rigoriFinali;
    return {rigori:!!s,stato:H.game.state};
  },prima.atleta.id);
  assert.ok(serie.rigori,`pareggio: serie dei rigori (stato ${serie.stato})`);
  const fine=await page.evaluate(id=>{
    const H=window.__pallanuoto;
    Object.assign(H.game.rigoriFinali,{fase:'attesa',attesa:.001,terminati:true,vincitore:0,gol:[4,3]});
    window.__step(2);
    return {stato:H.game.state,ancora:H.rose.tutti('BRE').some(x=>x.id===id)};
  },prima.atleta.id);
  assert.equal(fine.stato,'over');
  assert.equal(fine.ancora,false,'finita la gara l’atleta lascia i disponibili del club');
  await page.waitForFunction(()=>document.getElementById('menu').dataset.vista==='fine',null,attendi);
  const finale=await page.locator('#final').textContent();
  assert.match(finale,/CARRIERA · SERIE A1 · GIORNATA 1 DI 26/);assert.match(finale,/Rigori: 4 – 3/);assert.match(finale,/Voto 8 · \+\d+ esperienza/);
  await scatta('fine');
  const dopo=await salvata(), mia=dopo.competizioni.a1.partite.find(p=>p.id===g1.id);
  assert.ok(mia.voto===8&&mia.prestazione.gol===2,'gara registrata con voto e gol');
  const casa=g1.casa==='BRE';
  assert.deepEqual([mia.golCasa,mia.golOspite,mia.rigoriCasa,mia.rigoriOspite],[9,9,casa?4:3,casa?3:4],'pareggio e rigori dal lato giusto');
  assert.ok(dopo.atleta.xp>0||dopo.atleta.livello>1,'esperienza guadagnata');
  assert.ok(dopo.competizioni.a1.partite.filter(p=>p.turno===1).every(p=>p.golCasa!=null),'le altre partite della giornata simulate');
  await page.locator('#rigioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'carriera');
  assert.match(await contenuto(),/SERIE A1 · GIORNATA 2 DI 26/);
  // v2.79: le notizie arrivano con la gara e sono in chiaro: dove comincia l'atleta, il primo gol, il voto alto
  const notizie=await page.locator('#carrieraNotizie > .calendario-riga.nuova').allTextContents();
  assert.equal(await page.locator('#carrieraNotizie h3').textContent(),'Notizie');
  assert.equal(notizie.length,3);assert.equal(await page.locator('#carrieraNotizie > .calendario-riga').count(),3);
  for(const fatto of ['In panchina','Primo gol in carriera','voto 8']) assert.ok(notizie.some(n=>n.startsWith('Serie A1 · giornata 1')&&n.endsWith(fatto)),`${fatto}: ${notizie.join(' | ')}`);
  assert.equal(await page.locator('#carrieraNotizie details').count(),0,'tre in vista: niente elenco da aprire');
  // L'editor dopo la riapertura opera sulla stessa carriera, senza ricreare gare o azzerare il voto.
  await page.reload();
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,attendi);
  await page.locator('#vHome [data-va="carriera"]').click();
  await page.locator('#carrieraPersonalizza').click();
  await page.getByRole('tab',{name:'Tatuaggi',exact:true}).click();
  assert.equal(await page.inputValue('#carTatuaggio'),'ancora');assert.equal(await page.inputValue('#carPosizioneTatuaggio'),'braccio_destro');
  await page.selectOption('#carTatuaggio','fulmine');
  await page.locator('#atletaAnnulla').click();
  assert.deepEqual(await salvata(),dopo,'annullando rimane tutto il salvataggio della gara');
  await page.locator('#carrieraPersonalizza').click();
  await page.getByRole('tab',{name:'Tatuaggi',exact:true}).click();
  assert.equal(await page.inputValue('#carTatuaggio'),'ancora','la bozza annullata non riappare');
  await page.selectOption('#carTatuaggio','nessuno');
  await page.selectOption('#carPosizioneTatuaggio','schiena');
  assert.equal(await page.inputValue('#carTatuaggio'),'bussola','il secondo motivo è indipendente');
  await page.selectOption('#carTatuaggio','onda');
  await page.getByRole('tab',{name:'Corpo',exact:true}).click();
  await page.locator('#carDefinizione').press('Home');
  await page.locator('#carrieraForm button[type=submit]').click({timeout:90000});
  const attesa=structuredClone(dopo);
  Object.assign(attesa.atleta.aspetto,{tatuaggi:{schiena:'onda'},tatuaggio:'onda',posizioneTatuaggio:'schiena',definizione:-100});
  assert.deepEqual(await salvata(),attesa,'solo le tre scelte cambiano nel salvataggio');
  // simulata: niente voto, si passa alla prima gara di Champions
  await page.locator('#carrieraSimula').click();
  testo=await contenuto();
  assert.match(testo,/Simulata: Serie A1 · giornata 2 di 26/);assert.match(testo,/CHAMPIONS LEAGUE · PRIMA FASE A GIRONI · GIRONE [A-D], GIORNATA 1/);
  assert.equal((await salvata()).competizioni.a1.partite.find(p=>p.turno===2&&(p.casa==='BRE'||p.ospite==='BRE')).voto,null);
  await scatta('dopo');
  // la stagione fino alla fine simulando, poi il cambio di club
  let salti=0;
  for(let i=0;i<70&&await page.locator('#carrieraSimula,#carrieraSalta').count();i++){ salti+=await page.locator('#carrieraSalta').count();await page.locator('#carrieraSimula,#carrieraSalta').click(); }
  assert.ok(salti>=1,'ai Mondiali non è convocato: un tasto porta avanti');
  assert.match(await contenuto(),/Mondiali\s*Non convocato/);assert.match(await contenuto(),/· non convocato/);
  assert.equal(await page.locator('#carrieraMercato').count(),1,'stagione finita: si sceglie il club');
  // v2.79: a stagione finita le notizie dicono chi ha vinto; in vista le ultime, le altre nell'elenco che si apre
  const inVista=await page.locator('#carrieraNotizie > .calendario-riga').count(), tutte=Number((await page.locator('#carrieraNotizie summary span').textContent()));
  assert.ok(inVista>=3&&inVista<=6&&tutte>inVista&&tutte<=120,`notizie in vista ${inVista}, in tutto ${tutte}`);
  assert.equal(await page.locator('#carrieraNotizie details .calendario-riga').count(),tutte);
  assert.match(await page.locator('#carrieraNotizie details').textContent(),/Serie A1.{0,40}Scudetto/s);assert.match(await page.locator('#carrieraNotizie details').textContent(),/Mondiali\s*Italia\s*Non convocato/);
  assert.ok(await page.locator('#carrieraNotizie summary').evaluate(e=>e.getBoundingClientRect().height>=44),'l’elenco si apre con un tasto da 44');
  // v2.68: si resta (contratto fino al 2028) oppure si accetta un'offerta, con posto, anni, stipendio e quanto paga il club nuovo
  assert.match(await page.locator('[data-offerta="BRE"]').textContent(),/Contratto fino al 2028/);assert.match(await page.locator('#carrieraStagione').textContent(),/Resta · AN Brescia/);
  const nuovo=await page.locator('[data-offerta]:not([data-offerta="BRE"])').first().getAttribute('data-offerta'), nomeNuovo=await page.locator(`[data-offerta="${nuovo}"] b`).textContent();
  assert.match(await page.locator(`[data-offerta="${nuovo}"]`).textContent(),/(Titolare|In panchina)[\s\S]*2 anni · [\d.]+ € l’anno[\s\S]*Paga [\d.]+ € per averti/);
  assert.match(await contenuto(),/STAGIONE 2026-27 CONCLUSA/);
  await page.locator(`[data-offerta="${nuovo}"]`).click();assert.ok((await page.locator('#carrieraStagione').textContent()).includes(`Firma · ${nomeNuovo}`));
  await scatta('mercato');
  await page.locator('#carrieraStagione').click();
  testo=await contenuto();
  assert.match(testo,/STAGIONE 2027-28 · 28 ANNI/);assert.ok((await page.locator('.carriera-squadre').textContent()).includes(nomeNuovo));
  assert.match(await page.locator('#carrieraContratto').textContent(),/Contratto fino al 2029 · [\d.]+ € l’anno/);assert.equal(await page.locator('#carrieraPreziosi div').count(),6,'i cinque più preziosi e lui');
  assert.match(testo,/Europei/,'2027-28: gli Europei di gennaio');assert.match(testo,/Olimpiadi/,'e le Olimpiadi d’estate');
  assert.match(testo,/Stagioni passate/);
  // v2.79: la stagione nuova si apre con la notizia del passaggio e la cifra pagata
  assert.equal(await page.locator('#carrieraNotizie > .calendario-riga.nuova').count(),1);
  assert.match(await page.locator('#carrieraNotizie').textContent(),new RegExp(`Mercato\\s*BRE AN Brescia › ${nuovo} ${nomeNuovo}\\s*[\\d.]+ €`));
  const seconda=await salvata();
  assert.equal(seconda.club,nuovo);assert.equal(seconda.trasferimenti.length,1);assert.ok(seconda.trasferimenti[0].cartellino>0);assert.equal(seconda.storico.length,1);assert.equal(seconda.storico[0].club,'BRE');
  // la partita singola dopo la carriera torna con i giocatori veri (liste e formazioni di prima)
  await page.locator('#vCarriera [data-home]').click();
  await page.locator('#vHome [data-va="squadre"]').click();
  const singola=await page.evaluate(id=>window.__pallanuoto.teams.every(t=>t.rosa.every(g=>g.id!==id)),prima.atleta.id);
  assert.ok(singola,'nessun atleta della carriera nella partita singola');
  // una carriera della v1.44 (solo nazionale) continua nel club scelto
  await page.evaluate(a=>localStorage.setItem('pallanuoto-carriera',JSON.stringify({ versione:1, seed:9, nazionale:'HUN', stagione:2, statoStagione:'finita',
    atleta:{ ...a, ruolo:0, livello:4, xp:30 }, partite:[], storico:[{ stagione:1, eta:18, nazionale:'HUN', posto:2, partite:5, gol:0, parate:40, voto:6.5, raggiunti:2, obiettivi:3, valutazione:58 }] })),seconda.atleta);
  await page.reload();
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,attendi);
  await page.locator('#vHome [data-va="carriera"]').click();
  assert.equal(await page.locator('#carrieraConverti').count(),1,'la carriera della v1.44 chiede il club');
  await page.selectOption('#carClub','PRO');
  await scatta('conversione');
  await page.locator('#carrieraConverti button[type=submit]').click();
  testo=await contenuto();
  assert.match(testo,/STAGIONE 2026-27/);assert.match(testo,/2° posto con la nazionale/);assert.match(testo,/Livello 4/);
  const convertita=await salvata();
  assert.equal(convertita.versione,2);assert.equal(convertita.club,'PRO');assert.equal(convertita.stagione,3);
  assert.deepEqual(errori,[]);
  console.log('PASS carriera nel menu: anteprima 3D, tatuaggio e definizione sul corpo in gara, ricaricamento e modifica conservano la carriera, gara di A1 dalla panchina nella piscina di casa, pareggio ai rigori con voto 8, gara simulata, stagione finita e cambio di club, partita singola pulita, carriera v1.44 nel club');
}finally{await browser.close();await server.close();}
