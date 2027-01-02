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
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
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
  const scatta=async nome=>{if(foto) await page.screenshot({path:`${out}/${nome}.png`,timeout:120000,fullPage:true});};
  const contenuto=()=>page.locator('#carrieraContenuto').innerText();
  const salvata=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pallanuoto-carriera')));
  const tab=nome=>page.getByRole('tab',{name:nome,exact:true});
  const tasto=nome=>page.getByRole('button',{name:nome,exact:true});
  const dialogo=page.locator('#carrieraDialogo');
  const pannello=page.getByRole('tabpanel');
  const chiudi=()=>dialogo.getByRole('button',{name:'Chiudi',exact:true}).click();
  async function apriDalMenu(){
    await page.locator('#vHome [data-va="carriera"]').click();
    await page.locator('#vCarriera.vista.on').waitFor({timeout:60000});
    // Il clic viene accolto anche mentre il motore si avvia. Prima dei gesti successivi
    // aspetta la geometria già richiesta: la compilazione software può occupare il thread di Chromium.
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  }
  await page.goto(server.resolvedUrls.local[0]);
  await apriDalMenu();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'carriera');
  assert.equal(await page.locator('#carrieraForm').count(),1,'senza carriera si crea l’atleta');
  assert.equal(await page.locator('#carClub option').count(),14,'si sceglie fra i 14 club della Serie A1');
  // La prima compilazione WebGL dell’anteprima avviene anche sul browser software della CI.
  await page.waitForFunction(()=>document.querySelector('#atletaScena canvas') && !document.querySelector('#atletaScena [role=status]'),null,attendi);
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
  await scatta('creazione');
  await page.locator('#carrieraForm button[type=submit]').click({timeout:90000});
  assert.equal(await page.locator('#carrieraGioca').count(),1,'centro carriera con la prossima gara');
  let testo=await contenuto();
  assert.match(await page.locator('#carrieraProfilo').innerText(),/Mario Rossi/);assert.match(testo,/Serie A1 · giornata 1 di 26/i);
  assert.deepEqual(await page.getByRole('tab').allTextContents(),['Oggi','Crescita','Stagione','Mercato']);
  const prima=await salvata();
  assert.equal(prima.versione,2);assert.equal(prima.club,'BRE');assert.equal(prima.atleta.cognome,'Rossi');
  assert.equal(prima.atleta.aspetto.tatuaggio,'ancora');
  assert.equal(prima.atleta.aspetto.posizioneTatuaggio,'braccio_destro');
  assert.deepEqual(prima.atleta.aspetto.tatuaggi,{braccio_destro:'ancora',schiena:'bussola'});
  assert.equal(prima.atleta.aspetto.definizione,100);
  await tasto('Profilo atleta').click();
  assert.match(await dialogo.innerText(),/Posizione 2 · 27 anni/i);
  await dialogo.getByRole('button',{name:'Nuova carriera'}).click();
  assert.equal(await page.locator('#carrieraForm').count(),1);
  await tasto('Torna alla carriera').click();
  assert.deepEqual(await salvata(),prima,'uscire dalla nuova creazione preserva la carriera in corso');
  await tab('Oggi').press('ArrowRight');
  assert.equal(await tab('Crescita').getAttribute('aria-selected'),'true');
  assert.equal(prima.atleta.puntiCrescita,0,'alla creazione il saldo è zero');
  assert.equal(await tasto('Aggiungi un punto a Passaggio').count(),0,'a saldo zero il controllo di spesa è nascosto');
  await tab('Stagione').click();
  assert.ok(await pannello.locator('svg[aria-label="BRE"]').count()>0,'stemma del club nel calendario');
  await tasto('Classifica').click();
  assert.ok(await pannello.locator('tbody svg').count()>0,'stemmi anche nella classifica paginata');
  await tasto('Archivio stagionale').click();
  assert.match(await dialogo.innerText(),/Serie A1.*Champions League.*Mondiali/s,'la stagione del club e della nazionale');
  await chiudi();
  await tab('Mercato').click();
  assert.equal(await tasto('Confronta le offerte').count(),0,'durante la stagione nessuna offerta estiva');

  // Riapri il salvataggio a un punto dal livello: il premio arriverà dal vero fischio finale.
  await page.evaluate(()=>{const c=JSON.parse(localStorage.getItem('pallanuoto-carriera'));c.atleta.xp=499;localStorage.setItem('pallanuoto-carriera',JSON.stringify(c));});
  await page.reload();await apriDalMenu();
  assert.doesNotMatch(await contenuto(),/entri nel|ingresso nel/i,'Oggi non promette il tempo del cambio');
  await tasto('Convocazione').click();
  assert.match(await dialogo.innerText(),/In panchina/i);
  assert.equal(await dialogo.locator('#carrieraPosto div.tu').count(),1,'il suo posto fra i compagni di ruolo');
  await chiudi();
  const g1=prima.competizioni.a1.partite.find(p=>p.turno===1&&(p.casa==='BRE'||p.ospite==='BRE'));
  await scatta('centro');
  if(foto){
    await page.setViewportSize({width:393,height:852});
    await scatta('oggi-verticale');
    await page.setViewportSize({width:844,height:390});
  }
  // gara 1 di A1: nel club, dalla panchina e poi nel suo ruolo, nella piscina della squadra di casa
  await page.locator('#carrieraGioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'impostazioni');
  assert.match(await page.locator('#vImpostazioni h2').textContent(),/Carriera · 2026-27 · Serie A1 · giornata 1 di 26/);
  assert.equal(await page.locator('#selPiscina').inputValue(),IMPIANTO_CLUB[g1.casa],'piscina della squadra di casa');
  assert.ok(await page.locator('#selPiscina').isDisabled());
  await page.locator('#goBtn').click();
  const entra=await page.evaluate(id=>window.__pallanuoto.teams[0].rosa.find(g=>g.id===id).dalTempo,prima.atleta.id);
  assert.ok([2,3].includes(entra),'il cambio del giocatore è programmato in partita');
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
  assert.equal(dopo.atleta.livello,2);
  assert.equal(dopo.atleta.xp,499+mia.xp-500);
  assert.equal(dopo.atleta.puntiCrescita,2,'il livello guadagnato in partita dà due punti');
  assert.deepEqual(dopo.atleta.s,prima.atleta.s,'la destinazione dei punti spetta al giocatore');
  assert.ok(dopo.competizioni.a1.partite.filter(p=>p.turno===1).every(p=>p.golCasa!=null),'le altre partite della giornata simulate');
  await page.locator('#rigioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'carriera');
  assert.match(await contenuto(),/Serie A1 · giornata 2 di 26/i);
  // v2.79: le notizie arrivano con la gara e sono in chiaro: dove comincia l'atleta, il primo gol, il voto alto
  await tasto('Notizie').click();
  const notizie=await page.locator('#carrieraNotizie > .calendario-riga.nuova').allTextContents();
  assert.equal(await page.getByRole('dialog',{name:'Notizie',exact:true}).count(),1);
  assert.equal(notizie.length,3);assert.equal(await page.locator('#carrieraNotizie > .calendario-riga').count(),3);
  for(const fatto of ['In panchina','Primo gol in carriera','voto 8']) assert.ok(notizie.some(n=>n.startsWith('Serie A1 · giornata 1')&&n.endsWith(fatto)),`${fatto}: ${notizie.join(' | ')}`);
  assert.equal(await page.locator('#carrieraNotizie details').count(),0,'tre in vista: niente elenco da aprire');
  await chiudi();
  await tab('Crescita').click();
  await tasto('Aggiungi un punto a Passaggio').click();
  await tasto('Togli un punto da Passaggio').click();
  assert.equal(await page.locator('.cr-saldo-numero').innerText(),'2','la bozza è reversibile');
  await tasto('Aggiungi un punto a Passaggio').click();
  await tasto('Tattica').click();
  await tasto('Aggiungi un punto a Difesa').click();
  assert.deepEqual((await salvata()).atleta,dopo.atleta,'la bozza non modifica il salvataggio');
  await tasto('Conferma').click();
  const cresciuta=await salvata();
  const prevista=structuredClone(dopo);
  prevista.atleta.puntiCrescita=0;
  prevista.atleta.ultimaCrescita={pas:1,dif:1};
  prevista.atleta.s.pas++;prevista.atleta.s.dif++;
  assert.deepEqual(cresciuta,prevista,'solo le due abilità scelte cambiano');
  await scatta('crescita');
  await page.reload();await apriDalMenu();
  await tab('Crescita').click();
  assert.deepEqual(await salvata(),cresciuta,'ricaricare preserva la partita, i punti spesi e l’aspetto configurato');
  assert.equal(await tasto('Aggiungi un punto a Passaggio').count(),0,'a saldo zero il controllo di spesa è nascosto');
  await tab('Oggi').click();
  // simulata: niente voto, si passa alla prima gara di Champions
  await page.locator('#carrieraSimula').click();
  testo=await contenuto();
  assert.match(testo,/Simulata: Serie A1 · giornata 2 di 26/);assert.match(testo,/Champions League · Prima fase a gironi · girone [A-D], giornata 1/i);
  assert.equal((await salvata()).competizioni.a1.partite.find(p=>p.turno===2&&(p.casa==='BRE'||p.ospite==='BRE')).voto,null);
  await scatta('dopo');
  // la stagione fino alla fine simulando, poi il cambio di club
  let salti=0;
  for(let i=0;i<70&&await page.locator('#carrieraSimula,#carrieraSalta').count();i++){ salti+=await page.locator('#carrieraSalta').count();await page.locator('#carrieraSimula,#carrieraSalta').click(); }
  assert.ok(salti>=1,'ai Mondiali non è convocato: un tasto porta avanti');
  assert.match(await contenuto(),/Stagione (?:2026-27 )?conclusa/i);
  await tasto('Notizie').click();
  const listaNotizie=dialogo.locator('#carrieraNotizie');
  const inVista=await listaNotizie.locator(':scope > .calendario-riga').count();
  const tutte=Number(await listaNotizie.locator('summary span').textContent());
  assert.ok(inVista>=3&&inVista<=6&&tutte>inVista&&tutte<=120,`notizie in vista ${inVista}, in tutto ${tutte}`);
  assert.equal(await listaNotizie.locator('details .calendario-riga').count(),tutte);
  assert.match(await listaNotizie.locator('details').textContent(),/Serie A1.{0,40}Scudetto/s);
  assert.match(await listaNotizie.locator('details').textContent(),/Mondiali\s*Italia\s*Non convocato/);
  assert.ok(await listaNotizie.locator('summary').evaluate(e=>e.getBoundingClientRect().height>=44));
  await chiudi();
  await tab('Stagione').click();
  await page.getByLabel('Settimana del calendario').selectOption({label:'Settimana 1'});
  assert.match(await pannello.innerText(),/9–9 \(\d–\d rig\.\)/);
  assert.match(await pannello.innerText(),/voto 8/i);
  await tasto('Archivio stagionale').click();assert.match(await dialogo.innerText(),/Mondiali[\s\S]*Non convocato/);await chiudi();

  // Stessa cornice per i pannelli e per entrambe le modali, anche passando da un club all'altro.
  async function misura(locator){
    const r=await locator.boundingBox();assert.ok(r);
    return r;
  }
  async function dimensioniCarriera(width,height){
    await page.setViewportSize({width,height});
    await tab('Oggi').click();
    const attesa=await misura(pannello);
    for(const nome of ['Crescita','Stagione','Mercato']){
      await tab(nome).click();assert.deepEqual(await misura(pannello),attesa,`cornice ${nome} ${width}×${height}`);
    }
    await tasto('Valori in Serie A1').click();
    assert.deepEqual(await misura(dialogo),attesa);
    assert.equal(await dialogo.locator('#carrieraPreziosi tbody tr').count(),6);
    await chiudi();
    await tasto('Confronta le offerte').click();
    assert.deepEqual(await misura(dialogo),attesa);
    const primaSquadra=dialogo.getByRole('combobox',{name:'Prima squadra',exact:true});
    const secondaSquadra=dialogo.getByRole('combobox',{name:'Seconda squadra',exact:true});
    assert.equal(await primaSquadra.count(),1);
    assert.equal(await secondaSquadra.count(),1);
    const opzioni=await secondaSquadra.locator('option:not(:disabled)').evaluateAll(opzioni=>opzioni.map(o=>o.value));
    assert.ok(opzioni.length>=2,'almeno due offerte diverse da confrontare');
    let righeAttese, almenoUnNomeACapo=false, almenoUnNomeSuUnaRiga=false;
    for(const valore of opzioni){
      await secondaSquadra.selectOption(valore);
      const nome=await secondaSquadra.locator('option:checked').innerText();
      const cella=dialogo.getByRole('columnheader',{name:nome,exact:true});
      const righeNome=await cella.getByText(nome,{exact:true}).evaluate(el=>{
        const intervallo=document.createRange();intervallo.selectNodeContents(el);
        return new Set([...intervallo.getClientRects()].map(r=>r.top)).size;
      });
      if(righeNome>1) almenoUnNomeACapo=true;
      if(righeNome===1) almenoUnNomeSuUnaRiga=true;
      const righe=await dialogo.locator('table tr').evaluateAll(rs=>rs.map(r=>{const b=r.getBoundingClientRect();return [b.y,b.height];}));
      assert.equal(righe.length,6,'nomi e cinque condizioni');
      if(righeAttese) assert.deepEqual(righe,righeAttese,'nessuno spostamento cambiando squadra');
      righeAttese=righe;
    }
    if(width<height) assert.ok(almenoUnNomeACapo && almenoUnNomeSuUnaRiga,'la prova confronta nomi di squadra su una e più righe');
    await scatta('confronto-'+width);
    await chiudi();
    console.log(`Carriera ${width}×${height}: schede e finestre ${attesa.width}×${attesa.height} CSS px, confronto stabile per ${opzioni.length} offerte.`);
  }
  await dimensioniCarriera(393,852);
  await dimensioniCarriera(852,393);
  assert.equal(await page.locator('#carrieraMercato').count(),1,'stagione finita: si sceglie il club');
  const resta=page.locator('[data-offerta="BRE"]');
  assert.match(await resta.innerText(),/Contratto fino al 2028/i);
  assert.match(await page.locator('#carrieraStagione').textContent(),/Resta · AN Brescia/);
  const nuovaOfferta=page.locator('[data-offerta]:not([data-offerta="BRE"])').first();
  const nuovo=await nuovaOfferta.getAttribute('data-offerta');
  assert.match(await nuovaOfferta.innerText(),/(Titolare|In panchina)[\s\S]*2 anni · [\d.]+ € l’anno[\s\S]*Paga [\d.]+ € per averti/);
  await nuovaOfferta.click();
  const firma=page.locator('#carrieraStagione');
  const etichettaFirma=await firma.innerText();assert.match(etichettaFirma,/Firma · /);
  const nomeNuovo=etichettaFirma.split(' · ').at(-1).trim();
  assert.ok(nomeNuovo.length>0&&nomeNuovo!=='AN Brescia');
  await scatta('mercato');
  await firma.click();
  assert.equal(await tab('Oggi').getAttribute('aria-selected'),'true');
  await tab('Stagione').click();
  await tasto('Archivio stagionale').click();
  assert.match(await dialogo.innerText(),/Europei/);assert.match(await dialogo.innerText(),/Olimpiadi/);
  assert.match(await dialogo.innerText(),/Stagioni passate/);await chiudi();
  await tab('Mercato').click();
  assert.match(await pannello.innerText(),/2029/);assert.ok((await pannello.innerText()).includes(nomeNuovo));
  await tab('Oggi').click();
  await tasto('Notizie').click();
  assert.equal(await listaNotizie.locator(':scope > .calendario-riga.nuova').count(),1);
  assert.match(await listaNotizie.textContent(),new RegExp(`Mercato\\s*BRE AN Brescia › ${nuovo} ${nomeNuovo}\\s*[\\d.]+ €`));
  await chiudi();
  const seconda=await salvata();
  assert.equal(seconda.anno,2027);assert.equal(seconda.atleta.eta,28);assert.equal(seconda.club,nuovo);assert.equal(seconda.trasferimenti.length,1);assert.ok(seconda.trasferimenti[0].cartellino>0);assert.equal(seconda.storico.length,1);assert.equal(seconda.storico[0].club,'BRE');
  // la partita singola dopo la carriera torna con i giocatori veri (liste e formazioni di prima)
  await page.locator('#vCarriera [data-home]').click();
  await page.locator('#vHome [data-va="squadre"]').click();
  const singola=await page.evaluate(id=>window.__pallanuoto.teams.every(t=>t.rosa.every(g=>g.id!==id)),prima.atleta.id);
  assert.ok(singola,'nessun atleta della carriera nella partita singola');
  // una carriera della v1.44 (solo nazionale) continua nel club scelto
  const atletaV1={...seconda.atleta};delete atletaV1.puntiCrescita;delete atletaV1.ultimaCrescita;
  await page.evaluate(a=>localStorage.setItem('pallanuoto-carriera',JSON.stringify({ versione:1, seed:9, nazionale:'HUN', stagione:2, statoStagione:'finita',
    atleta:{ ...a, ruolo:0, livello:4, xp:30 }, partite:[], storico:[{ stagione:1, eta:18, nazionale:'HUN', posto:2, partite:5, gol:0, parate:40, voto:6.5, raggiunti:2, obiettivi:3, valutazione:58 }] })),atletaV1);
  await page.reload();await apriDalMenu();
  assert.equal(await page.locator('#carrieraConverti').count(),1,'la carriera della v1.44 chiede il club');
  await page.selectOption('#carClub','PRO');
  await scatta('conversione');
  await page.locator('#carrieraConverti button[type=submit]').click();
  await tab('Stagione').click();await tasto('Archivio stagionale').click();
  assert.match(await dialogo.innerText(),/Ungheria[^\n]*Stagione 1[\s\S]*2° posto · 40 parate/);await chiudi();
  await tab('Crescita').click();assert.match(await contenuto(),/Livello 4/);
  const convertita=await salvata();
  assert.equal(convertita.atleta.puntiCrescita,0);assert.equal(convertita.versione,2);assert.equal(convertita.club,'PRO');assert.equal(convertita.stagione,3);
  assert.deepEqual(errori,[]);
  console.log('PASS carriera nel menu: anteprima 3D, tatuaggio e definizione sul corpo in gara, i due punti guadagnati e assegnati restano al ricaricamento, gara di A1 dalla panchina nella piscina di casa, pareggio ai rigori con voto 8, gara simulata, stagione finita e cambio di club, partita singola pulita, carriera v1.44 nel club');
}finally{await browser.close();await server.close();}
