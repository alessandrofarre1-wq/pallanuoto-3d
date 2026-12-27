// Dati reali del calendario e playback di clip locali sul canale della diretta.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { DURATA_PREGARA, momentoPregara } from '../src/pregara.js';
import { creaVociPregara } from '../src/telecronaca/voci-pregara.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
const manifest = JSON.parse(await readFile(new URL('../src/telecronaca/dati/audio-pregara.json', import.meta.url)));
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
const consentite = new Set(['dossier','saluto','squadra','competizione','mercato','precedente','referto','punteggio','risultati','pronostico','classifica','calendario']);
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
const [saluto, nomiClub] = piano.cues;
assert.deepEqual(nomiClub.parti.map(c => c.teamCode || c.variant), ['PRO','BRE','a1']);
const nazionali = creaScalettaPregara({ teams: [{ short: 'ITA' }, { short: 'HUN' }] }, manifest);
assert.deepEqual(nazionali.cues.find(c => c.id === 'incontro').parti.map(c=>c.teamCode), ['ITA','HUN']);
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
const apertura = [], riscalda = [];
let ora = 0, pronto = false, termina, stop = 0;
const regia = creaVociPregara({
  piano, clock: () => ora * 1000, onCue: c => apertura.push(c.id),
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
ora = 2.4 + saluto.durata; termina(); avanza(ora + .25);
assert.deepEqual(apertura, ['saluto', 'incontro']); assert.equal(stop, 0);
regia.chiudi(); avanza(26); assert.equal(stop, 1);
assert.deepEqual(apertura, ['saluto', 'incontro']);
const trova = tipo => piano.fatti.find(f => f.tipo === tipo);
const forma = piano.cartelli.find(c => c.fatto.tipo === 'forma').fatto;
assert.equal(forma.gare, 1, 'Il campione confronta lo stesso numero di gare per entrambe');
assert.deepEqual(forma.righe, [{ codice:'PRO', fatti:11, subiti:3 }, { codice:'BRE', fatti:5, subiti:6 }]);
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
assert.ok(!piano.cartelli.some(c=>['pronostico','reparti'].includes(c.fatto.tipo) || 'valutazioni' in c.fatto));
assert.ok(piano.cues.some(c=>c.id==='pronostico'));
const soliValori = creaScalettaPregara({teams:[{codice:'PRO'},{codice:'BRE'}],valutazioni:[78,81]},manifest);
assert.deepEqual(soliValori.cartelli,[]);
assert.ok(soliValori.cues.some(c=>c.id==='pronostico'));
assert.equal(trova('pronostico').favorita, 'PRO');
assert.equal(trova('giocatore').identity, identita);
assert.equal(trova('trasferimento').da, 'SAV');
assert.ok(trova('indiscrezione').testo.startsWith('Indiscrezione'));
assert.equal(piano.fatti.some(f => f.id === 'c2'), false);
assert.deepEqual(piano.fatti.find(f => f.id === 'c1').reti, [4, 5]);
assert.equal(piano.fatti.find(f => f.id === 'c1').esito, 'sconfitta');
const recente = piano.cues.find(c => c.id === 'risultato');
assert.equal(recente.fatto.id, 'a2');
assert.deepEqual(recente.parti.slice(0,2).map(p=>p.teamCode),['PRO','SAV']);
assert.equal(recente.parti[2].variant, 'recente');
assert.deepEqual(recente.parti.slice(3).map(p => [p.voice, p.value]), [['Orus', 11], ['Orus', 3]]);
assert.deepEqual([recente.fatto.golCasa, recente.fatto.golOspite], [11, 3]);
const scontro = piano.cues.find(c => c.id === 'incrocio');
assert.equal(scontro.parti[2].variant, 'incrocio');
assert.deepEqual(scontro.parti.slice(0, 2).map(p => p.teamCode), [scontro.fatto.casa, scontro.fatto.ospite]);
assert.deepEqual(scontro.parti.slice(3).map(p => p.value), [scontro.fatto.golCasa, scontro.fatto.golOspite]);
assert.deepEqual(creaScalettaPregara(dati).cartelli, piano.cartelli);
assert.equal(trova('calendario').id, 'a4');
assert.deepEqual(piano.cues.find(c=>c.id==='calendario').parti.slice(1).map(c=>c.teamCode || c.variant), ['PRO','SAV','a1']);
const ritorno = creaScalettaPregara({ ...dati, carriera: { ...carriera, storico: [] } }, manifest);
const serie = ritorno.cues.find(c => c.id === 'altraCompetizione');
assert.equal(serie.fatto.id, 'c1');
assert.equal(serie.parti[2].variant, 'serie');
assert.deepEqual(serie.parti.slice(3).map(c => [c.voice, c.value]), [['Orus', 5], ['Orus', 4]]);
assert.deepEqual([serie.fatto.golCasa, serie.fatto.golOspite, serie.fatto.rigoriCasa, serie.fatto.rigoriOspite], [10, 10, 5, 4]);
assert.equal(creaScalettaPregara({ ...dati, valutazioni: [76, 75] }).fatti.find(f => f.tipo === 'pronostico').favorita, null);
assert.ok(!creaScalettaPregara({ teams }).fatti.some(f => f.tipo === 'risultato'));
for (const cambi of [{ stato: 'confermato' }, { fonti: [] }, { identity: 'PRO:altro' }, { data: '2028-01-01' }, { scadenza: '2026-12-30' }]) {
  const x = creaScalettaPregara({ ...dati, rumors: [{ ...indiscrezione, ...cambi }] });
  assert.ok(!x.fatti.some(f => f.tipo === 'indiscrezione'));
}
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  await server.listen();
  const { tutti } = await server.ssrLoadModule('/src/dati/rose.js');
  const reali = manifest.clips.filter(c => c.variant === 'notiziaConfermata');
  assert.ok(reali.length);
  for (const notizia of reali) {
    const atleta = tutti(notizia.teamCode).find(g => notizia.subjectIds.includes(notizia.teamCode + ':' + g.id));
    assert.ok(atleta);
    const ospiti = { codice: 'FTC', rosa: [], players: [] };
    const club = { codice: notizia.teamCode, rosa: [atleta], players: [] };
    const notiziaCon = extra => creaScalettaPregara({ teams: [club, ospiti], al: '2026-10-01', ...extra }, manifest).cues.some(c => c.parti.includes(notizia));
    assert.ok(notiziaCon({}));
    const muto = creaScalettaPregara({ teams: [club, ospiti], al: '2026-10-01' });
    assert.ok(muto.fatti.some(f => f.tipo === 'trasferimento'));
    assert.equal(muto.cues.length, 0);
    assert.ok(!notiziaCon({ stagione: '2027-28' }));
    assert.ok(!notiziaCon({ al: '2027-07-01' }));
    assert.ok(!notiziaCon({ teams: [{ ...club, rosa: [] }, ospiti] }));
  }
  const { rosa } = await server.ssrLoadModule('/src/dati/rose.js');
  assert.deepEqual(tabellino(nazioni.map(t=>({...t,rosa:rosa(t.codice)}))),marcatori,'Entrambi i marcatori sono tra i convocati predefiniti');
  const { LEGGENDE } = await import('../src/dati/leggende.js');
  const { selezionaSchede } = await import('../src/telecronaca/storico.js');
  const db = async f => JSON.parse(await readFile(new URL('../src/'+f+'.json', import.meta.url)));
  const base = { schedeStoriche: await db('telecronaca/dati/schede-storiche'), audioStorico: await db('telecronaca/dati/audio-storico'),
    nazionali:(await db('dati/squadre')).squadre.map(s=>s.codice), club:(await db('dati/club')).club.map(c=>c.codice), leggende:LEGGENDE };
  const domandeRegistrate = manifest.clips.filter(c=>c.phase==='dossier' && c.variant==='domanda');
  for(const domanda of domandeRegistrate) assert.ok(base.audioStorico.clips.some(c=>c.id===domanda.scheda));
  const ok = new Set(base.schedeStoriche.schede.map(c=>c.id));
  for (const [a,b,tipo] of [['ITA','HUN','mondiali'],['PRO','SAV','a1'],['PRO','FTC','champions'],['RN09','PR07',null]]) {
    const teams = [a,b].map(codice=>({codice,rosa:rosa(codice)}));
    const selezione = selezionaSchede({...base, teams,al:'2026-12-27'});
    const perId = new Map(selezione.clips.map(c=>[c.id,c]));
    const storiche = selezione.storiche.map(s=>({...s,clip:perId.get(s.id)}));
    const archivio = {clips:manifest.clips,storiche}, d={teams,competizione:tipo,al:'2026-12-27'};
    const scelte = prova => prova.cues.filter(c=>c.episodio);
    const prima = scelte(creaScalettaPregara(d,archivio));
    assert.ok(prima.length >= 4);
    assert.deepEqual(new Set(prima.flatMap(c=>c.fatto.squadre)),new Set([a,b]));
    assert.equal(new Set(prima.map(c=>c.episodio.family)).size,prima.length,'Ogni risposta propone un episodio distinto');
    assert.ok(prima.every(c=>ok.has(c.fatto.id) && c.parti.at(-1).id===c.fatto.id && c.parti.at(-1).text===c.fatto.testo));
    assert.ok(prima.every(c => c.parti.length === 1 && c.parti[0].id === c.fatto.id),
      'Il cronista apre direttamente con la registrazione del fatto verificato');
    const scena = /riscaldamento|si tuffano|si stringe il cerchio|prima dello sprint|si danno il cinque|le mani si incontrano/i;
    assert.ok(prima.every(c=>c.parti.every(a=>!scena.test(a.text))));
    const storia = prima[0], emesse = [];
    const regiaFredda = creaVociPregara({ piano: { cues: [storia] }, audio: {
      canPlay: () => 'clip-not-ready', preparaClip: async () => {}, warm: async () => {},
      play: p => { emesse.push(p.id); }, stop: () => {},
    } });
    regiaFredda.aggiorna(momentoPregara(storia.da + .01));
    regiaFredda.aggiorna(momentoPregara(storia.entro + .01));
    regiaFredda.chiudi();
    assert.deepEqual(emesse, [], 'Finché il fatto non è pronto il cronista lascia libero il canale');
    const nuova = scelte(creaScalettaPregara({...d,variante:1,episodiRecenti:prima.map(c=>c.episodio.family)},archivio));
    assert.ok(nuova.some(c=>!prima.some(p=>p.episodio.family===c.episodio.family)));
    const ritornata = creaScalettaPregara({...d,storieLocali:()=>storiche.filter(s=>s.storia.giocatore),
      teams:teams.map(t=>({...t,rosa:[]}))},archivio);
    assert.ok(!scelte(ritornata).length,'Una storia personale richiede un convocato verificato');
  }
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'telecronaca-demo.html');
  const esito = await page.evaluate(async ({ piano }) => {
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
    const cue = piano.cues.find(c => c.id === 'risultato');
    const referto = creaVociPregara({ piano: { cues: [cue] }, audio });
    await referto.pronto;
    referto.aggiorna({ fase: 'acqua', secondi: 19 });
    const limiteAudio = ctx.currentTime + cue.durata + 5, bloccato = performance.now() + 45000;
    while (referto.getDebug().attiva && ctx.currentTime < limiteAudio && performance.now() < bloccato) await new Promise(resolve => setTimeout(resolve, 20));
    const completa = !referto.getDebug().attiva;
    referto.chiudi(); audio.dispose();
    const offline = createCommentaryAudio({ getContext: () => ctx, manifest: { clips: [] },
      rotatingCache: true, fetcher: () => { throw Error('offline'); } });
    await offline.prepare();
    const daDisco = await offline.preparaClip(cue.parti[0]), richiesteOffline = offline.getMetrics().downloads;
    offline.dispose(); await ctx.close();
    return { chiamate, emesse: emesse.slice(0, primaDelReferto), duck: duckIniziale, attiva, pausa, fine,
      completa, daDisco, richiesteOffline, tabellino: emesse.slice(primaDelReferto) };
  }, { piano });
  assert.equal(esito.daDisco, true); assert.equal(esito.richiesteOffline, 0);
  assert.equal(esito.completa, true, 'Referto incompleto: ' + JSON.stringify(esito.tabellino));
  assert.deepEqual(esito.tabellino, recente.parti.map(p => p.id));
  assert.deepEqual(esito.chiamate, ['saluto', 'incontro']);
  assert.equal(esito.attiva.activeSources, 1); assert.equal(esito.attiva.volume, .55);
  assert.equal(esito.pausa.activeSources, 0); assert.equal(esito.fine.activeSources, 0);
  assert.deepEqual(esito.duck, [true, false, true, false]);
  assert.ok(esito.fine.peakReservedDecodedBytes <= 24 * 1024 * 1024);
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
    torneo:{ tipo:'a1',partite:[gara('1','PRO','BRE',1,0,10),gara('2','PRO','TRI',2,0,13),gara('3','BRE','SAV',3,12,11),incontro] } };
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
      if(tipo==='forma')assert.match(m.contesto,/Serie A1 · Ultime 2 gare/);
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
  console.log('Pregara: referti, rigori, carriera, mercato e due ingressi MP3 sul canale condiviso verificati.', esito.emesse);
} finally { await browser?.close(); await server.close(); }
