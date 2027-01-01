// Dati reali del calendario e playback di clip locali sul canale della diretta.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { DURATA_PREGARA, momentoPregara } from '../src/pregara.js';
import { creaVociPregara } from '../src/telecronaca/voci-pregara.js';
import { dossierPregara } from '../src/telecronaca/dossier-pregara.js';
import { memoriaEpisodi } from '../src/telecronaca/storico.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
const interoManifest = JSON.parse(await readFile(new URL('../src/telecronaca/dati/audio-pregara.json', import.meta.url)));
const manifest = {clips:interoManifest.clips.filter(c => !['servizio','incontroIntero'].includes(c.phase))};
const atleta = { id: 'mio', nome: 'Test', nomeIntero: 'Marco Test', carriera: true, ovr: 75 };
const teams = [{ codice: 'PRO', name: 'Pro Recco', rosa: [atleta], players: [{ scheda: atleta }] }, { codice: 'BRE', name: 'Brescia', rosa: [] }];
const gara = (id, casa, ospite, turno, golCasa = null, golOspite = null) => ({ id, casa, ospite, turno, golCasa, golOspite });
const oggi = gara('a3', 'BRE', 'PRO', 5);
const campionato = { tipo: 'a1', partite: [gara('a1', 'BRE', 'PRO', 1, 5, 6), gara('a2', 'PRO', 'SAV', 4, 11, 3), oggi] };
campionato.partite.push(gara('a4', 'PRO', 'SAV', 6));
const coppa = { tipo: 'champions', partite: [{ ...gara('c1', 'FTC', 'PRO', 3, 10, 10), rigoriCasa: 5, rigoriOspite: 4 },
  gara('c2', 'PRO', 'FTC', 9, 20, 2)] };
const carriera = { club: 'PRO', anno: 2027, stagione: 2, storico: [{ anno: 2026, stagione: 1, club: 'SAV' }], atleta, competizioni: { a1: campionato, champions: coppa } };
const dati = { teams, carriera, partita: oggi, competizione: 'a1', al: '2027-01-01', valutazioni: [81, 75], settimana: (_, p) => p.turno };
const identita = 'PRO:mio', indiscrezione = { stato: 'indiscrezione', data: '2026-12-29', scadenza: '2027-02-01',
  da: 'PRO', a: 'BRE', identity: identita, fonti: ['https://esempio.test/mercato'] };
const prima = JSON.stringify(dati);
const piano = creaScalettaPregara({ ...dati, rumors: [indiscrezione] }, manifest);
assert.equal(JSON.stringify(dati), prima);
const consentite = new Set(['dossier','saluto','incontroIntero','servizio','cronacaPrecedente','classifica']);
for (const frequenza of ['discreta','normale','vivace']) {
  for (let variante = 0; variante < 5; variante++) {
    const p = creaScalettaPregara({ ...dati, variante }, manifest);
    assert.ok(p.cues.every(c => c.saluto || c.fatto?.fonte), 'Ogni intervento oltre al saluto ha un fatto');
    assert.ok(p.cues.filter(c => !c.soloVivace || frequenza === 'vivace').every(c => c.parti.every(a => consentite.has(a.phase))));
    assert.ok(p.cues.every(c => momentoPregara(c.da)?.fase === c.scena && c.entro <= DURATA_PREGARA));
  }
}
// Su un accoppiamento sconosciuto resta il solo benvenuto. Non si aggiungono
// storie di club vicini né commenti sulla scena per occupare il tempo.
const vuota = creaScalettaPregara({ teams:[{short:'P1'}, {short:'P2'}] }, manifest);
assert.deepEqual(vuota.cues.map(c => c.id), ['saluto']);
// Il passaggio alla partita dipende dal mixer anche quando il buffer reale
// dura più della stima del catalogo. Con un saluto solo basta il suo ended.
{
  let ora = 0, termina;
  const regia = creaVociPregara({piano:vuota,clock:()=>ora*1000,audio:{
    canPlay:()=>true, preparaClip:async()=>{}, durationMs:()=>2000,
    play(_clip,cb){termina=cb.onEnd;}, stop(){}
  }});
  assert.equal(regia.aggiorna({secondi:ora}),'in-onda');
  ora=1.1;
  assert.equal(regia.aggiorna({secondi:ora}),'raccordo');
  ora=8;
  assert.equal(regia.aggiorna({secondi:ora}),'raccordo','La stima scaduta non tronca la voce');
  termina({reason:'ended'});
  assert.equal(regia.aggiorna({secondi:ora}),'finita');
  regia.chiudi();
}
const [saluto] = piano.cues;
assert.equal(saluto.parti.length,1);
const annuncio = {...saluto.parti[0],phase:'incontroIntero',variant:'HUN|ITA',id:'annuncio-insieme',text:'Italia e Ungheria raggiungono il bordo vasca.'};
const nazionali = creaScalettaPregara({teams:[{short:'ITA'}, {short:'HUN'}]}, {clips:[annuncio,...manifest.clips]});
assert.deepEqual(nazionali.cues.filter(c=>c.apertura).map(c=>c.parti.map(p=>p.id)),[[annuncio.id]]);
const stessaGara = {teams:[{short:'HUN'},{short:'ITA'}],variante:4};
const saluti = {clips:[annuncio,...manifest.clips]}, ricordo = memoriaEpisodi();
const treSaluti = Array.from({length:3}, () => {
  const cue = creaScalettaPregara({...stessaGara,ultimoSaluto:ricordo.ultimoSaluto(['ITA','HUN'])},saluti).cues.find(c=>c.apertura);
  let fine;
  const regia = creaVociPregara({piano:{cues:[cue]},audio:{canPlay:()=>true,preparaClip:async()=>{},play(_p,cb){fine=cb.onEnd;},stop(){}},
    onSaluto:ricordo.salutoAscoltato});
  regia.aggiorna(momentoPregara(0));fine({reason:'ended'});regia.chiudi();
  return cue.parti[0].id;
});
assert.equal(treSaluti[0],annuncio.id);
assert.notEqual(treSaluti[1],annuncio.id);
assert.equal(treSaluti[2],annuncio.id);
// La classifica è quella prima della contesa. Lo scarto si legge solamente
// se le due righe si riferiscono a squadre che hanno già giocato.
const classifica = [{ codice: 'PRO', posizione: 1, punti: 10, giocate: 4 }, { codice: 'BRE', posizione: 3, punti: 9, giocate: 4 }];
for (const [punti, variante] of [[10, 'pari'], [9, 'unPunto'], [5, 'primato']]) {
  const righe = [classifica[0], { ...classifica[1], punti }];
  const info = { ...dati, classifica: righe };
  const letto = creaScalettaPregara(info, manifest).cues.find(c => c.id === 'classifica');
  assert.deepEqual(letto.parti.map(c => c.variant), [variante]);
  assert.equal(letto.scena, momentoPregara(letto.da).fase);
  assert.deepEqual(letto.fatto.righe, righe);
  assert.deepEqual(creaScalettaPregara(info).fatti.find(f => f.tipo === 'classifica').righe, righe);
}
for (const righe of [[{ ...classifica[0], giocate: 0 }, classifica[1]], classifica.slice().reverse(), null]) {
  assert.ok(!creaScalettaPregara({ ...dati, classifica: righe }, manifest).fatti.some(f => f.tipo === 'classifica'));
}
const pianoClassifica = creaScalettaPregara({...dati,classifica},manifest);
const apertura = [], riscalda = [];
let ora = 0, pronto = false, termina, stop = 0;
const regia = creaVociPregara({
  piano:pianoClassifica, clock: () => ora * 1000, onCue: c => apertura.push(c.id),
  audio: {
    canPlay: p => p === saluto.parti[0] && !pronto ? 'clip-not-ready' : true,
    preparaClip: async () => {}, warm: async p => riscalda.push(p.id),
    play: (_, { onEnd }) => { termina = () => onEnd({ reason: 'ended' }); },
    stop: () => { stop++; },
  },
});
const avanza = secondi => { ora = secondi; regia.aggiorna(momentoPregara(ora)); };
avanza(1.1); assert.deepEqual(apertura, []); assert.deepEqual(riscalda, [saluto.parti[0].id]);
pronto = true; avanza(2.4); avanza(6); assert.deepEqual(apertura, ['saluto']);
ora = 2.4 + saluto.durata; termina(); avanza(Math.max(5,ora + .25));
assert.deepEqual(apertura, ['saluto', 'classifica']); assert.equal(stop, 0);
regia.chiudi(); avanza(26); assert.equal(stop, 1);
assert.deepEqual(apertura, ['saluto', 'classifica']);
const forma = piano.cartelli.find(c => c.fatto.tipo === 'forma').fatto;
assert.equal(forma.gare, 1, 'Conta soltanto la gara diretta conclusa');
assert.deepEqual(forma.righe, [{ codice:'PRO', fatti:6, subiti:5 }, { codice:'BRE', fatti:5, subiti:6 }]);
const primaGara = gara('ultima', 'PRO', 'BRE', 12);
const torneo = { tipo:'a1', partite:Array.from({ length:6 }, (_, i) => ({
  ...gara('g'+i, 'PRO', 'BRE', i+1, i, i), rigoriCasa:5, rigoriOspite:4,
})).concat(primaGara, gara('futura', 'PRO', 'BRE', 13, 30, 0)) };
const ultimeCinque = creaScalettaPregara({ teams, partita:primaGara, torneo }).fatti.find(f => f.tipo === 'forma');
assert.equal(ultimeCinque.gare, 5);
assert.ok(ultimeCinque.righe.every(r => r.fatti === 3 && r.subiti === 3), 'Ultime cinque in questa gara, esclusi i tiri di rigore e i risultati futuri');
const tabellino = (teams,al='2026-07-01') => creaScalettaPregara({teams,al}).cartelli.find(c=>c.fatto.tipo==='marcatori')?.fatto;
const roseFonte = JSON.parse(await readFile(new URL('../src/dati/rose-db.json',import.meta.url))).tutti;
const nazioni = ['ITA','HUN'].map(codice=>({codice,rosa:roseFonte[codice]}));
const marcatori = tabellino(nazioni);
assert.equal(marcatori.torneo,'Mondiali di Singapore 2025');
assert.match(marcatori.fonte,/^https:\/\/resources\.fina\.org\/.+2025_Singapore_WP_Report_F\.pdf#page=30$/);
assert.deepEqual(marcatori.righe,[{codice:'ITA',nome:'Lorenzo Bruni',gol:10},{codice:'HUN',nome:'Krisztian Manhercz',gol:14}]);
assert.deepEqual(tabellino([...nazioni].reverse()).righe,[...marcatori.righe].reverse());
assert.equal(tabellino(nazioni,'2025-07-01'),undefined,'La partita precede il torneo documentato');
for (const [i,t] of nazioni.entries()) {
  const senza = [...nazioni], nome = marcatori.righe[i].nome;
  senza[i]={...t,rosa:t.rosa.filter(p=>p.nomeIntero!==nome)};
  senza[i].rosa.push({id:'omonimo',nome,nomeIntero:nome});
  assert.equal(tabellino(senza),undefined,'Il nome uguale di un altro convocato non basta');
  assert.equal(tabellino(nazioni.map((v,lato)=>lato===i?{...v,codice:'PRO'}:v)),undefined,'I gol della nazionale non appartengono al club');
}
const escluse=new Set(['pronostico','trasferimento','indiscrezione','calendario']);
for(const elemento of [...piano.fatti,...piano.cartelli.map(c=>c.fatto),...piano.cues.map(c=>c.fatto).filter(Boolean)]){
  assert.ok(!escluse.has(elemento.tipo),'Contenuto estraneo nel prepartita: '+elemento.tipo);
  if(elemento.tipo==='risultato')assert.deepEqual([elemento.casa,elemento.ospite].sort(),['BRE','PRO']);
}
assert.ok(!piano.fatti.some(f=>['a2','a4','c1','c2'].includes(f.id)),'Scartate partite di Recco contro Savona e Ferencváros');
assert.deepEqual(creaScalettaPregara(dati).cartelli,piano.cartelli,'Voce disattivata, stesse informazioni');
const scontro=piano.fatti.find(f=>f.id==='a1');
assert.deepEqual([scontro.casa,scontro.ospite,scontro.golCasa,scontro.golOspite],['BRE','PRO',5,6]);
assert.ok(!piano.cues.some(c=>c.fatto?.tipo==='risultato'),'Il punteggio salvato resta nel cartello.');
const nazionale=(a,b,al,competizione)=>creaScalettaPregara({teams:[{codice:a},{codice:b}],competizione,al},manifest).fatti.find(f=>f.tipo==='risultato');
const ultimoGrecia=nazionale('GRE','ITA','2026-01-26','europei');
assert.equal(ultimoGrecia.id,'europei-2026-01-25-ITA-GRE');
assert.deepEqual([ultimoGrecia.casa,ultimoGrecia.ospite,ultimoGrecia.golCasa,ultimoGrecia.golOspite],['ITA','GRE',5,12]);
assert.ok(ultimoGrecia.fonte.some(url=>url.includes('microplustimingservices.com/')));
const primaDelBronzo=nazionale('ITA','GRE','2026-01-25','europei');
assert.equal(primaDelBronzo.id,'europei-2026-01-19-GRE-ITA');
assert.deepEqual([primaDelBronzo.golCasa,primaDelBronzo.golOspite],[15,13]);
const serbia=nazionale('SRB','ITA','2025-07-26','mondiali');
assert.equal(serbia.id,'mondiali-2025-07-14-ITA-SRB');
assert.deepEqual([serbia.golCasa,serbia.golOspite,serbia.rigoriCasa,serbia.rigoriOspite],[13,13,4,3]);
const aiRigori={...gara('dcr','PRO','BRE',4,10,10),rigoriCasa:4,rigoriOspite:5};
const coppaDiretta={...coppa,partite:[aiRigori,...coppa.partite]};
const ritorno=creaScalettaPregara({...dati,carriera:{...carriera,competizioni:{a1:campionato,champions:coppaDiretta}}},manifest);
const shootout=ritorno.fatti.find(f=>f.id==='dcr');
assert.equal(shootout.competizione,'champions');
assert.deepEqual([shootout.golCasa,shootout.golOspite,shootout.rigoriCasa,shootout.rigoriOspite],[10,10,4,5]);
const pari=creaScalettaPregara({...dati,carriera:null,torneo:{tipo:'a1',partite:[gara('pareggio','BRE','PRO',1,7,7),oggi]}},manifest).fatti.find(f=>f.id==='pareggio');
assert.deepEqual([pari.golCasa,pari.golOspite,pari.rigori],[7,7,false]);
const senzaStoria={...dati,teams:[{codice:'RN09'},{codice:'PR07'}],valutazioni:[60,97],carriera:null,
  partita:gara('ora','RN09','PR07',4),torneo:{tipo:'a1',partite:[
    gara('contro-terzi','RN09','BRE',2,14,9), gara('ora','RN09','PR07',4), gara('futura','PR07','RN09',5,12,10)
  ]}};
const senza=creaScalettaPregara(senzaStoria,manifest);
assert.deepEqual(senza.cues.map(c=>c.id),['saluto']);
assert.ok(!senza.fatti.some(f=>['forma','risultato',...escluse].includes(f.tipo)));
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, watch:null, hmr:false } });
let browser;
try {
  await server.listen();
  // Un tesseramento verificato resta un fatto di mercato, anche se il giocatore è convocato.
  const {tutti}=await server.ssrLoadModule('/src/dati/rose.js');
  // Nuovo formato: un file contiene entrambi i turni. La convocazione e
  // la data del salvataggio decidono anche dopo un trasferimento o una rinomina.
  const servizio = interoManifest.clips.find(c => c.phase === 'servizio' && c.duello?.some(p=>p.id.startsWith('club-')));
  assert.ok(servizio);
  const squadreServizio = servizio.squadre.map(codice => ({codice,rosa:tutti(codice)}));
  const giornoDopo = new Date(Date.parse(servizio.pubblicato) + 86400000).toISOString().slice(0,10);
  const baseServizio = {teams:squadreServizio,al:giornoDopo,competizione:servizio.competizione};
  const archivioServizio = {clips:[...manifest.clips,servizio]};
  const trovaServizio = dati => creaScalettaPregara(dati,archivioServizio).cues.find(c=>c.episodio?.id===servizio.id);
  const scelto = trovaServizio(baseServizio);
  assert.deepEqual(scelto.parti,[servizio]);
  assert.deepEqual(scelto.fatto.duello,servizio.duello);
  assert.equal(trovaServizio({...baseServizio,al:servizio.data}),undefined);
  assert.equal(trovaServizio({...baseServizio,carriera:{anno:2028,stagione:12}}),undefined);
  for (const p of servizio.duello) {
    const mancanti=squadreServizio.map(t => ({...t,rosa:t.rosa.filter(g=>t.codice!==p.squadra || g.id!==p.id)}));
    assert.equal(trovaServizio({...baseServizio,teams:mancanti}),undefined);
    if (p.id.startsWith('club-')) {
      const cambiati=squadreServizio.map(t => ({...t,rosa:t.rosa.map(g=>g.id!==p.id ? g
        : {...g,nomeIntero:'Convocato diverso',nomeCompleto:'Convocato diverso'})}));
      assert.equal(trovaServizio({...baseServizio,teams:cambiati}),undefined);
    }
  }
  assert.equal(trovaServizio({...baseServizio,teams:[squadreServizio[0],{codice:'XXXX'}]}),undefined);
  const originale = {id:'referto-di-verifica',text:'Un tabellino.',fonti:servizio.fonti,
    family:'storia:partita-verificata',storia:{squadre:servizio.squadre,data:servizio.data,soloTabellino:true}};
  const adattato = {...servizio, origine:originale.id};
  const raggiunto = creaScalettaPregara(baseServizio,{clips:[adattato],storiche:[originale]}).cues.find(c=>c.episodio);
  assert.equal(raggiunto.parti[0].id,servizio.id,'Un servizio riscritto sul referto statistico conserva la sua fonte');
  assert.equal(raggiunto.episodio.family,originale.family);
  assert.ok(!creaScalettaPregara(baseServizio,{clips:[adattato],storiche:[]}).cues.some(c=>c.episodio));
  for (const fine of ['skip','errore','ended']) {
    const m=memoriaEpisodi(),contatti=[]; let uscita;
    const regia = creaVociPregara({piano:{cues:[scelto]},audio:{
      canPlay:()=>true, preparaClip:async()=>{}, stop(){},play(_p,cb){uscita=cb;}
    },onEpisodio:(s,d)=>{contatti.push(s.id);m.ascoltata(s,d);}});
    regia.aggiorna(momentoPregara(scelto.da));
    assert.equal(m.ultimoDialogo(servizio.squadre),undefined);
    if (fine==='skip') { regia.chiudi();uscita.onEnd({reason:'stop'}); }
    else if (fine==='errore') uscita.onError();
    else uscita.onEnd({reason:'ended'});
    assert.deepEqual(contatti,fine==='ended'?[servizio.id]:[]);
    assert.equal(m.ultimoDialogo(servizio.squadre),fine==='ended'?servizio.id:undefined);
    regia.chiudi();
  }
  const notizia=manifest.clips.find(c=>c.variant==='notiziaConfermata');
  assert.ok(notizia);
  const tesserato=tutti(notizia.teamCode).find(g=>notizia.subjectIds.includes(notizia.teamCode+':'+g.id));
  assert.ok(tesserato);
  const mercato={teams:[{codice:notizia.teamCode,rosa:[tesserato]},{codice:'FTC',rosa:[]}],al:'2026-10-01'};
  for(const archivio of [manifest,{}]){
    const p=creaScalettaPregara(mercato,archivio);
    assert.ok(!p.fatti.some(f=>escluse.has(f.tipo)));
    assert.ok(!p.cues.some(c=>c.parti.some(clip=>clip.phase==='mercato')));
  }
  const { rosa } = await server.ssrLoadModule('/src/dati/rose.js');
  assert.deepEqual(tabellino(nazioni.map(t=>({...t,rosa:rosa(t.codice)}))),marcatori,'Entrambi i marcatori sono tra i convocati predefiniti');
  const { LEGGENDE } = await import('../src/dati/leggende.js');
  const { selezionaSchede, schedaStoricaAmmessa, creaProposteStoriche } = await import('../src/telecronaca/storico.js');
  const db = async f => JSON.parse(await readFile(new URL('../src/'+f+'.json', import.meta.url)));
  const base = { schedeStoriche: await db('telecronaca/dati/schede-storiche'), audioStorico: await db('telecronaca/dati/audio-storico'),
    nazionali:(await db('dati/squadre')).squadre.map(s=>s.codice), club:(await db('dati/club')).club.map(c=>c.codice), leggende:LEGGENDE };
  const episodi=(a,b)=>{
    const teams=[a,b].map(codice=>({codice,rosa:rosa(codice)})), al='2026-12-27';
    const selezione=selezionaSchede({...base,teams,al}), audio=new Map(selezione.clips.map(c=>[c.id,c]));
    const storiche=selezione.storiche.map(s=>({...s,clip:audio.get(s.id)}));
    return {dati:{teams,al},archivio:{clips:manifest.clips,storiche}};
  };
  const estrai=p=>p.cues.filter(c=>c.episodio);
  for(const [a,b] of [['ITA','HUN'],['PRO','SAV'],['PRO','FTC'],['RN09','PR07']]){
    const {dati,archivio}=episodi(a,b),p=creaScalettaPregara(dati,archivio);
    if(a==='RN09'){
      assert.deepEqual(p.cues.map(c=>c.id),['saluto']);
      continue;
    }
    const scelte=estrai(p);assert.ok(scelte.length>0,a+'-'+b);
    assert.equal(new Set(scelte.map(c=>c.episodio.family)).size,scelte.length);
    for(const c of scelte){
      assert.deepEqual([...c.fatto.squadre].sort(),[a,b].sort(),'Entrambe le squadre nella stessa fonte');
      assert.ok(c.fatto.data<=dati.al && c.parti.at(-1).id===c.fatto.id);
      assert.equal(c.parti.at(-1).text,c.fatto.testo);
      assert.equal(c.parti.length,1);
      assert.doesNotMatch(c.fatto.testo,/riscaldamento|si tuffano|si stringe il cerchio|si danno il cinque|le mani si incontrano/i);
    }
  }
  const parigi=episodi('ITA','HUN'), idParigi='storico_ita_hun_parigi';
  const storico=creaScalettaPregara({...parigi.dati,storieLocali:()=>parigi.archivio.storiche.filter(s=>s.id===idParigi)},parigi.archivio);
  const voceVera=estrai(storico).find(c=>c.fatto.id===idParigi);assert.ok(voceVera);
  assert.deepEqual(voceVera.parti.map(p=>p.id),[idParigi]);
  const derby = episodi('PRO','SAV');
  const obbligatorie = derby.archivio.storiche.filter(s => s.storia.soloInDialogo);
  assert.ok(obbligatorie.length >= 2 && obbligatorie.every(s => s.matchEligible === false));
  const autonome = derby.archivio.storiche.filter(s => s.matchEligible && !s.storia.giocatore && s.storia.squadre.length === 2);
  assert.ok(autonome.length);
  const contesto = {matchId:'derby',historyWindow:'quiet',playedSeconds:20,teams:derby.dati.teams};
  assert.ok(obbligatorie.every(s => !schedaStoricaAmmessa(s,contesto,[],0)));
  const evento = creaProposteStoriche([...obbligatorie,...autonome])(contesto,1000);
  assert.deepEqual(evento.facts,autonome.map(s => 'history.card:'+s.id));
  const tabellini = derby.archivio.storiche.filter(s => s.storia.soloTabellino && s.matchEligible);
  assert.ok(tabellini.length);
  const soleRepliche = {...derby.archivio,storiche:[...obbligatorie,...tabellini]};
  assert.deepEqual(estrai(creaScalettaPregara(derby.dati,soleRepliche)),[],'Anche con tutte le domande incise, le risposte dialogiche rimangono fuori');
  const dialogo = scelto;
  // Quando manca un'altra cronaca, si torna alla presa soltanto dopo un
  // turno alternativo effettivamente ascoltato, anche ricaricando il gioco.
  const rivincita = creaScalettaPregara({...baseServizio,ultimoDialogo:servizio.id},archivioServizio);
  assert.deepEqual(estrai(rivincita),[]);
  assert.equal(rivincita.alternativaDopo,servizio.id);
  assert.ok(rivincita.cues.every(c=>c.apertura || c.id==='classifica'));
  const kvRivincita=new Map(),storageR={getItem:k=>kvRivincita.get(k),setItem:(k,v)=>kvRivincita.set(k,v)};
  const memoriaR=memoriaEpisodi(storageR);memoriaR.ascoltata(scelto.episodio,true);
  for (const motivo of ['stop','ended']) {
    let fine;
    const regia = creaVociPregara({piano:rivincita,audio:{canPlay:()=>true,preparaClip:async()=>{},play(_c,cb){fine=cb.onEnd;},stop(){}},
      onAlternativa:memoriaR.alternativaAscoltata,onSaluto:memoriaR.salutoAscoltato});
    regia.aggiorna(momentoPregara(0));fine({reason:motivo});regia.chiudi();
    const m=memoriaEpisodi(storageR);
    const successiva=creaScalettaPregara({...baseServizio,ultimoDialogo:m.ultimoDialogo(servizio.squadre)},archivioServizio);
    assert.deepEqual(estrai(successiva).map(c=>c.episodio.id),motivo==='ended'?[servizio.id]:[]);
  }
  const rispostaAutonoma = {...voceVera.episodio,storia:{squadre:servizio.squadre,data:'2020-03-01',genere:'intervista'},
    clip:voceVera.parti[0]};
  const alternative={...archivioServizio,storiche:[rispostaAutonoma]};
  const scegliAlternativa = s => creaScalettaPregara({...baseServizio,ultimoDialogo:servizio.id},
    {...alternative,storiche:[s]}).cues.find(c=>c.episodio);
  assert.equal(scegliAlternativa(rispostaAutonoma).parti[0],voceVera.parti[0]);
  for(const modifica of [{data:servizio.data},{soloInDialogo:true},{soloTabellino:true}]){
    assert.equal(scegliAlternativa({...rispostaAutonoma,storia:{...rispostaAutonoma.storia,...modifica}}),undefined);
  }
  const memoriaPrecedente=new Map([['waterpolo7-telecronaca-ultimo-dialogo',JSON.stringify({[[...servizio.squadre].sort().join('|')]:'vecchia-risposta'})]]);
  const migrata=memoriaEpisodi({getItem:k=>memoriaPrecedente.get(k)});
  const daVecchiaPartita=creaScalettaPregara({...baseServizio,ultimoDialogo:migrata.ultimoDialogo(servizio.squadre),
    ultimoSaluto:migrata.ultimoSaluto(servizio.squadre)},archivioServizio);
  assert.equal(estrai(daVecchiaPartita)[0].episodio.id,servizio.id);
  assert.ok(daVecchiaPartita.cues.some(c=>c.apertura));
  const recenti = Array.from({length:67},(_,i)=>({...scelto.episodio,id:'servizio-'+i,family:'storia:'+i,
    storia:{...scelto.episodio.storia,genere:i%2?'intervista':'duello',competizione:i%3?'a1':'champions'}}));
  const suonati = [], kv=new Map(),storage={getItem:k=>kv.get(k),setItem:(k,v)=>kv.set(k,v)};
  for(let giro=0;giro<=recenti.length;giro++){
    const m=memoriaEpisodi(storage), precedente=m.ultimoDialogo(servizio.squadre);
    const s=dossierPregara(recenti,{codici:servizio.squadre,competizione:giro%2?'a1':'champions',
      recenti:m.recenti,ultimoDialogo:precedente});
    m.ascoltata(s);assert.equal(m.ultimoDialogo(servizio.squadre),precedente);
    m.ascoltata(s,true);suonati.push(s.id);
    assert.equal(m.ultimoDialogo([...servizio.squadre].reverse()),s.id);
  }
  assert.equal(new Set(suonati.slice(0,-1)).size,recenti.length);
  assert.equal(suonati.at(-1),suonati[0]);
  // L’intervista deve cominciare a scaricarsi mentre il benvenuto è ancora bloccato.
  const richieste=[],blocco={};
  const prefila=creaVociPregara({piano:{cues:[saluto,dialogo]},audio:{
    supportsCompositions:true,canPlay:()=>false,play(){},stop(){},
    async preparaClip(c, opzioni) {
      assert.equal(opzioni.pregara,true);
      richieste.push(c.id);
      if (c.id===saluto.parti[0].id) await new Promise(resolve=>{blocco.lascia=resolve;});
    },
  }});
  await Promise.resolve();
  assert.ok(blocco.lascia && dialogo.parti.every(c=>richieste.includes(c.id)));
  blocco.lascia(); await prefila.pronto; prefila.chiudi();
  // Entrambe le prime richieste falliscono. Il ritento del saluto rimane in
  // sospeso mentre torna la rete. Il servizio non perde il proprio turno.
  const tentativiLenti=new Map(), prontaLenta=new Set(), detteLente=[];
  let rilasciaSaluto;
  const salutoId=saluto.parti[0].id, servizioId=dialogo.parti[0].id;
  const reteLenta=creaVociPregara({piano:{cues:[saluto,dialogo]},audio:{
    canPlay:c=>prontaLenta.has(c.id) || 'not-ready',
    async preparaClip(c) {
      const n=(tentativiLenti.get(c.id) || 0)+1;tentativiLenti.set(c.id,n);
      if (n===1) return false;
      if (c.id===salutoId) await new Promise(resolve=>{rilasciaSaluto=resolve;});
      prontaLenta.add(c.id);return true;
    },
    play(c){detteLente.push(c.id);},stop(){}
  }});
  await reteLenta.pronto;
  reteLenta.aggiorna(momentoPregara(1));
  reteLenta.aggiorna(momentoPregara(dialogo.da+.1));await Promise.resolve();
  assert.equal(tentativiLenti.get(servizioId),2);
  reteLenta.aggiorna(momentoPregara(10.1));
  assert.deepEqual(detteLente,[servizioId]);
  rilasciaSaluto();await Promise.resolve();
  reteLenta.aggiorna(momentoPregara(28));reteLenta.chiudi();
  assert.deepEqual(detteLente,[servizioId],'Nessun benvenuto fuori ordine');
  let lettureDisco=0;
  const statoDisco=creaVociPregara({piano:{cues:[dialogo]},audio:{
    canPlay:()=>lettureDisco===1?'local-read-failed':true,
    async preparaClip(){lettureDisco++;return true;},play(){},stop(){}
  }});
  await statoDisco.pronto;
  statoDisco.aggiorna(momentoPregara(dialogo.da));await Promise.resolve();
  assert.equal(lettureDisco,2,'Un file eliminato dal disco dopo un precarico riuscito si recupera');
  statoDisco.chiudi();
  const emesse=[];
  const regiaFredda=creaVociPregara({piano:{cues:[voceVera]},audio:{
    canPlay:()=>'clip-not-ready',preparaClip:async()=>{},warm:async()=>{},play:p=>emesse.push(p.id),stop:()=>{},
  }});
  regiaFredda.aggiorna(momentoPregara(voceVera.da+.01));regiaFredda.aggiorna(momentoPregara(voceVera.entro+.01));regiaFredda.chiudi();
  assert.deepEqual(emesse,[]);
  // Un primo download lento può scadere prima di scrivere il file in cache.
  // Durante la finestra si riprova una sola volta, la fine del caricamento non parla da sé.
  const solaRisposta = {...voceVera, parti:[voceVera.parti.at(-1)], durata:voceVera.parti.at(-1).duration};
  for (const esito of ['pronta', 'scaduta', 'chiusa', 'ancora assente']) {
    let tentativi = 0, pronta = false, sblocca, segnale;
    const letture = [];
    const regia = creaVociPregara({ piano: { cues: [solaRisposta] }, audio: {
      canPlay: () => pronta || 'not-ready',
      async preparaClip(p, {signal}) {
        assert.equal(p.id, idParigi);
        if (++tentativi === 1) return false;
        segnale = signal;
        await new Promise(resolve => { sblocca = resolve; });
        pronta = !signal.aborted && esito !== 'ancora assente';
        return pronta;
      },
      play(p) { letture.push(p.id); }, stop() {},
    } });
    await regia.pronto;
    regia.aggiorna(momentoPregara(voceVera.da - .1));
    assert.equal(tentativi, 1, 'Nessun ritento prima della finestra');
    const inFinestra = momentoPregara(voceVera.da + .1);
    regia.aggiorna(inFinestra); regia.aggiorna(inFinestra);
    assert.equal(tentativi, 2, 'Una sola richiesta durante il ritento');
    if (esito === 'chiusa') { regia.chiudi(); assert.ok(segnale.aborted); }
    sblocca(); await Promise.resolve();
    assert.deepEqual(letture, []);
    const adesso = esito === 'scaduta' ? momentoPregara(voceVera.entro + .1) : inFinestra;
    regia.aggiorna(adesso); regia.aggiorna(adesso);
    assert.deepEqual(letture, esito === 'pronta' ? [idParigi] : []);
    assert.equal(tentativi, 2);
    regia.chiudi();
  }
  const grecia=episodi('ITA','GRE'),bruni=grecia.archivio.storiche.find(s=>s.id==='storico_ita_bruni_singapore');
  assert.ok(bruni?.clip);
  const conBruni=(d,scheda)=>estrai(creaScalettaPregara({...d,storieLocali:()=>[scheda]},grecia.archivio));
  assert.deepEqual([...conBruni(grecia.dati,bruni)[0].fatto.squadre].sort(),['GRE','ITA']);
  assert.deepEqual(conBruni(parigi.dati,bruni),[],'Le reti di Bruni alla Grecia non appartengono a Italia–Ungheria');
  assert.deepEqual(conBruni({...grecia.dati,teams:grecia.dati.teams.map(t=>({...t,rosa:[]}))},bruni),[]);
  assert.deepEqual(conBruni({...grecia.dati,al:'2024-01-01'},bruni),[]);
  const schedaBruni=base.schedeStoriche.schede.find(s=>s.id===bruni.id);
  const direttoGrecia=base.schedeStoriche.schede.find(s=>s.squadre.length===2&&s.squadre.includes('ITA')&&s.squadre.includes('GRE')&&s.episodio===schedaBruni.episodio);
  assert.ok(direttoGrecia);
  for(const modifica of [{data:'2025-01-01'},{episodio:'altra-partita'},{fonti:['https://esempio.test/altro-referto']}]){
    const selezione=selezionaSchede({...base,...grecia.dati,schedeStoriche:{schede:[direttoGrecia,{...schedaBruni,...modifica}]}});
    const diversa=selezione.storiche.find(s=>s.id===bruni.id);
    assert.ok(diversa);
    assert.deepEqual(conBruni(grecia.dati,diversa),[],'Un episodio personale privo di riscontro nel referto diretto resta fuori');
  }
  const squadreFin=['ORT','DEA'].map(codice=>({codice,rosa:rosa(codice)}));
  const {catalogoPartita}=await import('../src/telecronaca/catalogo-partita.js');
  const vociNomi = { nomi: await db('telecronaca/dati/nomi-audio-v121'), nomiInterpretati: await db('telecronaca/dati/nomi-interpretati') };
  function pianoChampions(casa, ospite, al) {
    const teams = [casa, ospite].map(codice => ({ codice, rosa: rosa(codice) }));
    const selezione = catalogoPartita({ ...base, ...vociNomi, teams, al });
    const clips = new Map(selezione.manifest.clips.map(c => [c.id, c]));
    const nomi = new Map(selezione.phrases.filter(p => p.kind === 'player_name' && p.event === 'pass' && (!p.delivery || p.delivery === 'ricezione'))
      .map(p => [p.subject.id, clips.get(p.clipId)]));
    const storiche = selezione.storiche.map(s => ({ ...s, clip: clips.get(s.id) }));
    return creaScalettaPregara({ teams, al, competizione: 'champions' }, { ...manifest, nomi, storiche });
  }
  const idIntervista = 'ed_int_pro_oly_malta_sukno';
  const intervistaNelPiano = (p, id) => p.cues.find(c => c.episodio?.id === id);
  const garaMalta = pianoChampions('PRO', 'OLY', '2026-06-12');
  const intervistaSukno = intervistaNelPiano(garaMalta, idIntervista);
  assert.equal(intervistaSukno?.episodio.storia.genere, 'intervista', 'L’intervista esce dalla selezione completa della gara');
  assert.equal(intervistaSukno.parti[0].codec, 'mp3');
  assert.ok(!intervistaNelPiano(pianoChampions('PRO', 'BAR', '2026-06-12'), idIntervista), 'Il tecnico parlava dell’Olympiacos');
  assert.ok(!intervistaNelPiano(pianoChampions('PRO', 'OLY', '2026-06-11'), idIntervista), 'Le dichiarazioni di Sukno devono essere già pubbliche');
  // Qui il giorno della verifica cade dopo il fischio finale e prima della pubblicazione.
  const idNyeki = 'ed_int_ftc_oly_malta_nyeki';
  assert.ok(!intervistaNelPiano(pianoChampions('FTC', 'OLY', '2026-06-14'), idNyeki));
  assert.ok(intervistaNelPiano(pianoChampions('FTC', 'OLY', '2026-06-15'), idNyeki));
  const catalogo=catalogoPartita({teams:squadreFin,...vociNomi});
  const perId=new Map(catalogo.manifest.clips.map(c=>[c.id,c]));
  const nomi=new Map(catalogo.phrases.filter(p=>p.kind==='player_name'&&p.event==='pass'&&(!p.delivery||p.delivery==='ricezione'))
    .map(p=>[p.subject.id,perId.get(p.clipId)]));
  const refertoFin={teams:squadreFin,al:'2026-10-04',competizione:'a1'};
  const senzaPresa={...manifest,nomi,clips:manifest.clips.filter(c=>c.phase!=='cronacaPrecedente')};
  const partitaFin=creaScalettaPregara({...refertoFin,variante:1},senzaPresa);
  const interoFin=creaScalettaPregara({...refertoFin,variante:0},{...manifest,nomi}).cues.find(c=>c.id==='incrocio');
  assert.deepEqual(interoFin.parti.map(p=>[p.phase,p.variant]),[['cronacaPrecedente','fin-65653']]);
  assert.deepEqual(partitaFin.cues.map(c=>c.id),['saluto'],'In mancanza della presa intera la classifica marcatori resta visiva');
  const precedenteFin=partitaFin.fatti.find(f=>f.id==='fin-65653');
  assert.equal(precedenteFin.data,'2026-10-03');
  assert.ok(precedenteFin.fonte.some(url=>url.includes('federnuoto.it/')&&url.includes('65653')));
  assert.deepEqual([precedenteFin.casa,precedenteFin.ospite,precedenteFin.golCasa,precedenteFin.golOspite],['ORT','DEA',14,12]);
  const retiUfficiali=new Map(precedenteFin.marcatori.filter(m=>m.id).map(m=>[m.squadra+':'+m.id,m.gol]));
  assert.deepEqual(['ORT:euro2026_GEO_11','ORT:club-ORT-16','DEA:p_4fd0e5ad402bf04b'].map(id=>retiUfficiali.get(id)),[5,5,3]);
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'telecronaca-demo.html');
  const esito = await page.evaluate(async ({ piano, storico, interoFin }) => {
    const [{ createCommentaryAudio }, { creaVociPregara }] = await Promise.all([
      import('/src/telecronaca/audio.js'), import('/src/telecronaca/voci-pregara.js'),
    ]);
    const ctx = new AudioContext(); await ctx.resume();
    const duck = [], emesse = [], chiamate = [];
    const audio = createCommentaryAudio({ getContext: () => ctx, manifest: { clips: [] }, rotatingCache: true, volume: .55,
      duck: value => duck.push(value), onDebug: e => { if (e.type === 'play-start') emesse.push(e.clipId); } });
    await audio.prepare();
    const voci = creaVociPregara({ piano, audio, onCue: c => chiamate.push(c.id) });
    await voci.pronto;
    const t = (fase, secondi) => voci.aggiorna({ fase, secondi });
    t('tribuna', 0); t('tribuna', .1);
    const attiva = audio.getMetrics();
    voci.pausa(); const pausa = audio.getMetrics();
    t('ingresso', 6.01); voci.chiudi(); t('linea', 65);
    const fine = audio.getMetrics(), primaDelReferto = emesse.length, duckIniziale = [...duck];
    const cue = storico;
    const referto = creaVociPregara({ piano: { cues: [cue] }, audio });
    await referto.pronto;
    referto.aggiorna({fase:cue.scena, secondi:cue.da+.01});
    const limiteAudio = ctx.currentTime + cue.durata + 5, bloccato = performance.now() + 45000;
    while (referto.getDebug().attiva && ctx.currentTime < limiteAudio && performance.now() < bloccato) await new Promise(resolve => setTimeout(resolve, 20));
    const completa = !referto.getDebug().attiva;
    referto.chiudi();
    const storicoEmesso=emesse.slice(primaDelReferto);
    const inizioIntera=emesse.length,integrale=creaVociPregara({piano:{cues:[interoFin]},audio});
    await integrale.pronto;integrale.aggiorna({fase:interoFin.scena,secondi:interoFin.da+.01});
    const limiteIntera=performance.now()+45000;
    while(integrale.getDebug().attiva&&performance.now()<limiteIntera)await new Promise(r=>setTimeout(r,25));
    if(integrale.getDebug().attiva)throw Error('Registrazione intera incompleta');
    const audioIntero=emesse.slice(inizioIntera);integrale.chiudi();audio.dispose();
    const offline = createCommentaryAudio({ getContext: () => ctx, manifest: { clips: [] },
      rotatingCache: true, fetcher: () => { throw Error('offline'); } });
    await offline.prepare();
    const daDisco = await offline.preparaClip(cue.parti[0]), richiesteOffline = offline.getMetrics().downloads;
    offline.dispose(); await ctx.close();
    return { chiamate, emesse: emesse.slice(0, primaDelReferto), duck: duckIniziale, attiva, pausa, fine,
      completa, daDisco, richiesteOffline, tabellino:storicoEmesso,audioIntero };
  }, {piano:pianoClassifica,storico:voceVera,interoFin});
  assert.equal(esito.daDisco, true); assert.equal(esito.richiesteOffline, 0);
  assert.equal(esito.completa, true, 'Referto incompleto: ' + JSON.stringify(esito.tabellino));
  assert.equal(voceVera.parti.length,1,'Il racconto autonomo usa una sola incisione');
  assert.deepEqual(esito.tabellino,voceVera.parti.map(p=>p.id),'Il racconto autonomo arriva intero al mixer');
  assert.deepEqual(esito.audioIntero,interoFin.parti.map(p=>p.id),'Intero referto FIN ascoltato dalla registrazione dedicata');
  assert.deepEqual(esito.chiamate, ['saluto', 'classifica']);
  assert.equal(esito.attiva.activeSources, 1); assert.equal(esito.attiva.volume, .55);
  assert.equal(esito.pausa.activeSources, 0); assert.equal(esito.fine.activeSources, 0);
  assert.deepEqual(esito.duck, [true, false, true, false]);
  assert.ok(esito.fine.peakReservedDecodedBytes <= 24 * 1024 * 1024);
  // Il cronometro, i cambi d’inquadratura e tutte le altre battute restano attivi.
  // Misuriamo il segnale prima dell’uscita Web Audio per distinguere una clip muta.
  const durataRispostaSukno = intervistaSukno.parti.find(p => p.id === idIntervista).duration;
  const intervistaUdita = await page.evaluate(async ({ piano, id, durata }) => {
    const [{ createCommentaryAudio }, { creaVociPregara }, { momentoPregara }] = await Promise.all([
      import('/src/telecronaca/audio.js'), import('/src/telecronaca/voci-pregara.js'), import('/src/pregara-tempi.js'),
    ]);
    const ctx = new AudioContext();
    await ctx.resume();
    const analisi = ctx.createAnalyser();
    analisi.fftSize = 2048;
    analisi.connect(ctx.destination);
    const onda = new Float32Array(analisi.fftSize), fasi = new Set(), emesse = [];
    let inizio, fine, motivo, vocePrimaMeta = false, voceUltimoQuarto = false;
    const audio = createCommentaryAudio({ getContext: () => ctx, getOutput: () => analisi, rotatingCache: true,
      onDebug(e) {
        if (e.clipId !== id) return;
        if (e.type === 'play-start') inizio = ctx.currentTime;
        if (e.type === 'play-end') { fine = ctx.currentTime; motivo = e.reason; }
      } });
    const regia = creaVociPregara({ piano, audio, onCue: c => emesse.push(c.id) });
    try {
      await audio.prepare();
      await regia.pronto;
      const zero = ctx.currentTime, limite = performance.now() + 45000;
      while (fine == null && performance.now() < limite) {
        const m = momentoPregara(ctx.currentTime - zero);
        if (!m) break;
        regia.aggiorna(m);
        if (inizio != null && fine == null) {
          fasi.add(m.fase);
          analisi.getFloatTimeDomainData(onda);
          if (onda.some(x => Math.abs(x) > .005)) {
            const parlato = ctx.currentTime - inizio;
            if (parlato > .1 && parlato < durata / 2) vocePrimaMeta = true;
            if (parlato > durata * .75) voceUltimoQuarto = true;
          }
        }
        await new Promise(resolve => setTimeout(resolve, 30));
      }
      return { motivo, durata: fine - inizio, fasi: [...fasi], emesse, vocePrimaMeta, voceUltimoQuarto };
    } finally { regia.chiudi(); audio.dispose(); analisi.disconnect(); await ctx.close(); }
  }, { piano: garaMalta, id: idIntervista, durata: durataRispostaSukno });
  assert.equal(intervistaUdita.motivo, 'ended', JSON.stringify(intervistaUdita));
  assert.ok(intervistaUdita.durata >= durataRispostaSukno - .3);
  assert.ok(intervistaUdita.vocePrimaMeta && intervistaUdita.voceUltimoQuarto, 'Voce udibile nella prima metà e nell’ultimo quarto');
  assert.ok(intervistaUdita.fasi.length > 1, 'La telecronaca attraversa il cambio di camera');
  assert.equal(intervistaUdita.emesse[0], 'saluto');
  assert.ok(intervistaUdita.emesse.includes(intervistaSukno.id));
  // L'overlay di produzione si può osservare da solo, anche a voce spenta.
  const grafica = await browser.newPage();
  const urlGrafica = server.resolvedUrls.local[0] + 'test-infografiche';
  await grafica.route(urlGrafica, route => route.fulfill({ contentType:'text/html', body:
    '<!doctype html><html lang="it"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<link rel="stylesheet" href="/src/stile.css"><link rel="stylesheet" href="/src/pregara.css">'+
    '<body class="pregara"><section id="pregaraTV"><div id="pregaraGrafica" hidden></div></section></body></html>' }));
  await grafica.goto(urlGrafica);
  const conRosa = (codice, name) => {
    const convocati = rosa(codice);
    return { codice, name, rosa:convocati, players:convocati.slice(0,7).map((scheda,i)=>({scheda,i})) };
  };
  const singola = { teams:[conRosa('ITA','Italia'),conRosa('HUN','Ungheria')], al:'2026-12-27' };
  const incontro = gara('oggi','PRO','BRE',4);
  const mod = { teams:[conRosa('PRO','Pro Recco'),conRosa('BRE','AN Brescia')], partita:incontro,
    torneo:{ tipo:'a1',partite:[gara('1','PRO','BRE',1,0,10),gara('2','BRE','PRO',2,13,0),gara('3','BRE','SAV',3,12,11),incontro] } };
  const foto=process.argv.find(s=>s.startsWith('--foto-infografiche='))?.slice('--foto-infografiche='.length);
  for (const [width,height] of [[640,360],[667,375],[844,390],[1280,800]]) {
    await grafica.setViewportSize({width,height});
    for (const [tipo,d] of [['forma',mod],['marcatori',singola]]) {
      const piano = creaScalettaPregara(d);
      const spazio = piano.cartelli.find(c=>c.fatto.tipo===tipo), fatto=spazio.fatto;
      const istante = momentoPregara((spazio.da+spazio.entro)*.5);
      await grafica.evaluate(async ({d,piano,istante})=>{
        const [{ disegnaCartelloPregara },{ bandiera }]=await Promise.all([
          import('/src/pregara-cartelli.js'),import('/src/dati/bandiere.js'),
        ]);
        disegnaCartelloPregara({dati:{...d,stemma:bandiera},piano},istante);
      },{d,piano,istante});
      const box = grafica.locator('#pregaraGrafica');
      assert.equal(await box.getAttribute('data-tipo'),tipo);
      await box.evaluate(el => Promise.all(el.getAnimations({subtree:true}).map(a => a.finished)));
      const val = tipo==='forma' ? fatto.righe.map(r=>[r.fatti,r.subiti]) : fatto.righe.map(r=>[r.gol]);
      const scala = Math.max(1,...val.flat());
      const nomi = d.teams.map(t=>t.name);
      for (const nome of nomi) assert.equal(await box.getByRole('columnheader',{name:nome,exact:true}).count(),1);
      assert.equal(await box.locator('.ptv-emblema[aria-hidden="true"] svg').count(),2);
      if(tipo==='marcatori') {
        for(const [lato,r] of fatto.righe.entries()){
          assert.ok(d.teams[lato].rosa.some(g=>[g.nomeIntero,g.nome].includes(r.nome)), 'Marcatore convocato per questa gara');
          assert.equal(await box.getByRole('columnheader',{name:r.nome,exact:true}).count(),1);
        }
      }
      assert.doesNotMatch(await box.innerText(),/valutazioni|scala 100|valori delle formazioni/i);
      const labels = tipo==='forma'?['Segnati','Subiti']:['Gol'];
      const misuraCartello = el=>{
        const tavola=el.querySelector('table'), r=el.getBoundingClientRect();
        const celle=Array.from(tavola.tBodies[0].rows,row=>[row.cells[0],row.cells[2]].map(c=>{
          const traccia=c.querySelector('.ptv-traccia'), barra=traccia.firstElementChild;
          return {testo:c.textContent, titoli:c.headers.split(' ').map(id=>{
            const th=document.getElementById(id); return (th.querySelector('.ptv-nome') || th).textContent;
          }),
            p:barra.getBoundingClientRect().width/traccia.getBoundingClientRect().width, nascosta:traccia.getAttribute('aria-hidden')};
        }));
        const celleFuori = Array.from(el.querySelectorAll('th,td')).filter(n=>n.scrollWidth>n.clientWidth+1)
          .map(n=>n.textContent + ' (' + n.scrollWidth + ' su ' + n.clientWidth + ' px)');
        return {celle, celleFuori, contesto:tavola.caption.innerText, squadre:Array.from(tavola.tHead.querySelectorAll('.ptv-nome'),n=>n.textContent),
          intero:r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
            Array.from(el.querySelectorAll('.ptv-stagione')).every(n=>n.getClientRects().length===1) &&
            celleFuori.length===0 && el.scrollWidth<=el.clientWidth+1};
      };
      const m = await box.evaluate(misuraCartello);
      assert.deepEqual(m.squadre,nomi);assert.ok(m.intero,'Cartello o cella fuori quadro '+width+' '+tipo+' '+m.celleFuori.join(', '));
      if(tipo==='forma'){assert.match(m.contesto,/Serie A1/);assert.match(m.contesto,/2/);assert.match(m.contesto,/dirett|precedent|scontr/i);}
      else assert.ok(m.contesto.includes(fatto.torneo) && /\b20\d{2}\b/.test(fatto.torneo));
      assert.equal(m.celle.length,labels.length);
      for(const [i,riga] of m.celle.entries()) for(const [lato,cella] of riga.entries()) {
        const v=val[lato][i];
        assert.deepEqual(cella.titoli,tipo==='forma' ? [nomi[lato],labels[i]] : [nomi[lato],fatto.righe[lato].nome,labels[i]]);
        assert.equal(cella.testo,v.toLocaleString('it-IT',{maximumFractionDigits:1}));
        assert.equal(cella.nascosta,'true');
        assert.ok(Math.abs(cella.p-v/scala)<.001, 'Barra fuori scala '+tipo+' '+v);
        if(v===0)assert.equal(cella.p,0);
      }
      if(width===640) {
        await box.evaluate(el=>{el.style.fontFamily='"DejaVu Sans", sans-serif';});
        const ampia = await box.evaluate(misuraCartello);
        assert.ok(ampia.intero, 'Cartello fuori quadro con DejaVu Sans: '+ampia.celleFuori.join(', '));
        await box.evaluate(el=>{el.style.removeProperty('font-family');});
      }
      if(width===667 && tipo==='forma') {
        await box.evaluate(el=>{el.style.fontFamily='monospace';});
        const larghe = await box.evaluate(misuraCartello);
        assert.ok(larghe.intero,'Media decimale fuori quadro con cifre larghe: '+larghe.celleFuori.join(', '));
        await box.evaluate(el=>{el.style.removeProperty('font-family');});
      }
      if(foto)await box.screenshot({path:foto+'/'+tipo+'-'+width+'.png'});
    }
  }
  // Campiona l'animazione del browser agli estremi e a metà, senza dipendere
  // dalla cadenza dei fotogrammi della macchina che esegue il test.
  for (const [tipo,d] of [['forma',mod],['marcatori',singola]]) {
    const fatto = creaScalettaPregara(d).cartelli.find(c => c.fatto.tipo === tipo).fatto;
    for (const ridotto of [false,true]) {
      await grafica.emulateMedia({reducedMotion:ridotto ? 'reduce' : 'no-preference'});
      await grafica.evaluate(async ({d,fatto,ridotto}) => {
        const { disegnaCartelloPregara } = await import('/src/pregara-cartelli.js');
        const { momentoPregara } = await import('/src/pregara-tempi.js');
        const voce = 'Questa frase appartiene soltanto ai cronisti.';
        const risultato = {tipo:'risultato',casa:d.teams[0].codice,ospite:d.teams[1].codice,golCasa:8,golOspite:7};
        const stato = {dati:d,piano:{cues:[{da:6,entro:14,parti:[{text:voce}]}],cartelli:[
          {da:6,entro:9,fatto:{...fatto,testo:voce}},
          {da:9,entro:12,fatto:{...fatto,testo:voce}},
          {da:13,entro:14,fatto:risultato},
        ]}};
        const box = document.getElementById('pregaraGrafica');
        const verifica = (condizione, motivo) => {
          if (!condizione) throw new Error(fatto.tipo + ' · ' + (ridotto ? 'movimento ridotto' : 'animato') + ' · ' + motivo);
        };
        const mostra = tempo => {
          disegnaCartelloPregara(stato,momentoPregara(tempo));
          verifica(!document.body.textContent.includes(voce),'La voce è apparsa nella grafica');
        };
        const misura = (animazione, leggi) => {
          verifica(animazione,'Animazione assente');
          animazione.pause();
          const {delay,duration} = animazione.effect.getTiming();
          return [0,.5,1].map(t => {
            animazione.currentTime = delay + duration * t;
            return leggi();
          });
        };
        const pannello = () => box.querySelector('.ptv-pannello-confronto');
        const animazioni = () => box.getAnimations({subtree:true});
        mostra(6);
        const prima = pannello();
        const barra = [...box.querySelectorAll('.ptv-barra')].find(el => el.offsetWidth > 2);
        const larghezza = () => barra.getBoundingClientRect().width;
        const ingresso = prima.getAnimations()[0];
        if (ridotto) {
          verifica(!animazioni().length && getComputedStyle(prima).opacity === '1','Il confronto deve apparire subito');
          verifica(Math.abs(larghezza()-barra.offsetWidth)<1,'Barra incompleta con movimento ridotto');
        } else {
          const [da,meta,a] = misura(ingresso,() => Number(getComputedStyle(prima).opacity));
          verifica(da===0 && meta>da && meta<a && a===1,'Ingresso del pannello');
          const [inizio,durante,fine] = misura(barra.getAnimations()[0],larghezza);
          verifica(inizio===0 && durante>0 && durante<fine && Math.abs(fine-barra.offsetWidth)<1,'Crescita della barra');
        }
        mostra(8.73);
        verifica(pannello()===prima && prima.getAnimations()[0]===ingresso && !box.hasAttribute('data-uscita'),'Il cartello riparte o esce in anticipo');
        mostra(8.75);
        verifica(box.hasAttribute('data-uscita') && !box.hidden,'Manca la fase di uscita');
        if (ridotto) verifica(!animazioni().length && getComputedStyle(prima).opacity==='1','Uscita con movimento ridotto');
        else {
          const [da,meta,a] = misura(prima.getAnimations()[0],() => Number(getComputedStyle(prima).opacity));
          verifica(da===1 && meta<da && meta>a && a===0,'Uscita del pannello');
        }
        mostra(9);
        verifica(pannello()!==prima && !box.hasAttribute('data-uscita'),'La scheda successiva eredita lo stato della precedente');
        if (!ridotto) {
          const corrente = pannello(), nuovo = corrente.getAnimations()[0];
          verifica(nuovo!==ingresso && misura(nuovo,() => Number(getComputedStyle(corrente).opacity))[0]===0,'Il nuovo confronto dello stesso tipo deve riaprire la grafica');
        }
        mostra(12);
        verifica(box.hidden && !box.hasChildNodes() && !animazioni().length && !box.hasAttribute('data-uscita'),'Cartello ancora presente alla scadenza');
        mostra(13.8);
        verifica(box.dataset.tipo==='risultato' && !box.hasAttribute('data-uscita') && !animazioni().length,'Animazione applicata anche al risultato');
      },{d,fatto,ridotto});
    }
  }
  await grafica.evaluate(async () => {
    const {disegnaCartelloPregara}=await import('/src/pregara-cartelli.js');
    for(const tipo of ['pronostico','reparti']){
      const fatto={tipo,valutazioni:[88,74]}, stato={dati:{},piano:{cartelli:[{fatto,da:12,entro:14}]}};
      disegnaCartelloPregara(stato,{fase:'secco',secondi:13,progresso:.4});
      const box=document.getElementById('pregaraGrafica');
      if(!box.hidden || box.textContent)throw Error('Valutazione tecnica riapparsa a video: '+tipo);
    }
  });
  await grafica.close();
  console.log('Pregara: precedenti, marcatori e intervista di Sukno udibile durante il cambio di camera.', esito.emesse, intervistaUdita);
} finally { await browser?.close(); await server.close(); }
