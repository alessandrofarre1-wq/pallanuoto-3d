// Percorre tutte le presentazioni registrate come una serie di rivincite. Il
// repertorio di partenza è l'indice fal, indipendente dal selettore del gioco.
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'vite';
import { LEGGENDE } from '../src/dati/leggende.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
import { rispostaAllaDomanda } from '../src/telecronaca/regia.js';
import { memoriaEpisodi, selezionaSchede } from '../src/telecronaca/storico.js';

const dati = async nome => JSON.parse(await readFile(new URL('../src/'+nome+'.json',import.meta.url)));
const [editoriale, storico, studio, nazionali, club] = await Promise.all([
  'telecronaca/dati/schede-storiche','telecronaca/dati/audio-storico','telecronaca/dati/audio-pregara','dati/squadre','dati/club',
].map(dati));
const al = new Date().toISOString().slice(0,10);
const schede = new Map(editoriale.schede.map(s=>[s.id,s]));
const risposte = new Map(storico.clips.map(c=>[c.id,c]));
const domande = studio.clips.filter(q=>rispostaAllaDomanda(q));
const servizi = studio.clips.filter(c => c.phase === 'servizio');
for (const c of [...studio.clips, ...storico.clips]) {
  assert.doesNotMatch(c.text, /\b(?:chied(?:ilo|etelo)|basta\s+chiedere\s+a)\b/iu, c.id + ' deve raccontare il fatto direttamente');
}
const aperture = studio.clips.filter(c => c.phase === 'incontroIntero');
const saluti = studio.clips.filter(c => c.variant === 'benvenuto' || ['pregara_saluto_standard_02','pregara_saluto_standard_03'].includes(c.id));
assert.ok(saluti.length>=2);
for (const apertura of aperture) {
  const teams=apertura.variant.split('|').reverse().map(codice=>({codice}));
  assert.equal(teams.length,2);
  const archivio={clips:[apertura,...saluti]};
  const prima=creaScalettaPregara({teams},archivio).cues.find(c=>c.apertura);
  assert.deepEqual(prima.parti.map(c=>c.id),[apertura.id]);
  const rivincita=creaScalettaPregara({teams:teams.reverse(),ultimoSaluto:apertura.id},archivio).cues.find(c=>c.apertura);
  assert.ok(saluti.includes(rivincita.parti[0]));
  assert.equal((await stat(new URL('../public/'+apertura.url,import.meta.url))).size,apertura.bytes);
}
const fontiDirette = new Map();
const chiaveFonte = (s,f) => [s.ambito || 'nazionale',s.episodio,s.competizione,s.data,f].join('|');
for (const s of schede.values()) {
  if (!s.episodio || s.squadre.length!==2) continue;
  for (const f of s.fonti) {
    const k=chiaveFonte(s,f);
    if (!fontiDirette.has(k)) fontiDirette.set(k,new Set());
    fontiDirette.get(k).add([...s.squadre].sort().join('|'));
  }
}
function coppiaDocumentata(s) {
  if (s.squadre.length===2) return [...s.squadre].sort().join('|');
  const gare = new Set(s.fonti.flatMap(f=>[...(fontiDirette.get(chiaveFonte(s,f)) || [])]).filter(g=>g.split('|').includes(s.squadre[0])));
  return gare.size===1 ? [...gare][0] : null;
}
// Voci storiche anteriori alla regia a due squadre: storia societaria,
// preliminare con più avversari o una formazione d'epoca assente dal gioco.
const vecchieSenzaAvversaria = new Set([
  'storico_a1_sav_1981_promozione','storico_cl_pan_preliminare','storico_leggenda_rn09_porto',
  'storico_leggenda_pr07_felugo','storico_leggenda_pb11_mandic','storico_leggenda_ps05_supplementari','storico_leggenda_pe88_portieri',
]);
const coppie = new Map(), isolate=[], successive=[], idDomanda=new Set();
// La biblioteca precedente è intatta. Verifichiamo la corrispondenza delle
// sue voci a parte: la presenza di due MP3 non li autorizza al prepartita.
for (const q of domande) {
  const id=rispostaAllaDomanda(q),s=schede.get(id),r=risposte.get(id);
  assert.ok(s && r && r.text===s.testo && q.speaker==='play_by_play' && r.speaker==='analyst','Corrispondenza delle voci: '+id);
  assert.ok(!idDomanda.has(id),'Due domande sulla stessa risposta: '+id);
  idDomanda.add(id);
  for (const c of [q,r]) assert.equal((await stat(new URL('../public/'+c.url,import.meta.url))).size,c.bytes);
  if (s.data>=al || (s.disponibileDal || s.pubblicato)>al) { successive.push(id); continue; }
  const coppia=coppiaDocumentata(s);
  if (!coppia) {
    isolate.push(id);
    assert.ok(vecchieSenzaAvversaria.has(id) && q.phase==='dossier' && !s.soloInDialogo,'Manca la coppia documentata per '+id);
    continue;
  }
}

for (const s of servizi) {
  schede.set(s.id,s);
  if (s.data >= al || s.pubblicato > al) { successive.push(s.id); continue; }
  const coppia = [...s.squadre].sort().join('|');
  if (!coppie.has(coppia)) coppie.set(coppia,[]);
  coppie.get(coppia).push(s);
}
function identitaRichieste(s) {
  return [...(s.duello || []).map(p => p.squadra + ':' + p.id),...(s.giocatore ? [s.giocatore] : [])];
}

// Per i servizi scritti direttamente sugli articoli controlla anche quando
// devono restare fuori dalla scaletta. Le rose arrivano dal menu convocazioni.
function verificaLimitiServizio(presa, teams) {
  const archivio = {clips:[presa]};
  const udibile = (squadre, data, indice=archivio) =>
    creaScalettaPregara({teams:squadre, al:data},indice).cues.some(c=>c.episodio?.id===presa.id);
  assert.ok(udibile([...teams].reverse(),al), 'Anche a campi invertiti: '+presa.id);
  assert.ok(!udibile(teams,presa.data), 'La gara documentata deve essersi già conclusa: '+presa.id);
  const domani = new Date(Date.parse(al)+86400000).toISOString().slice(0,10);
  assert.ok(!udibile(teams,al,{clips:[{...presa,pubblicato:domani}]}), 'Articolo non ancora pubblicato: '+presa.id);
  assert.ok(!udibile([teams[0],{codice:'altra-avversaria'}],al), 'Squadra avversaria estranea: '+presa.id);
  for (const protagonista of presa.duello || []) {
    const parziali = teams.map(t=>t.codice!==protagonista.squadra ? t :
      {...t, rosa:t.rosa.filter(g=>g.id!==protagonista.id)});
    assert.ok(!udibile(parziali,al),'Duello senza '+protagonista.nome+': '+presa.id);
  }
}

const server=await createServer({logLevel:'error',server:{watch:null,hmr:false}});
try {
  const {rosa,tutti,liste,listaValida}=await server.ssrLoadModule('/src/dati/rose.js');
  const base={schedeStoriche:editoriale,audioStorico:storico,nazionali:nazionali.squadre.map(s=>s.codice),club:club.club.map(s=>s.codice),leggende:LEGGENDE};
  const diBase=new Set(), conConvocazione=new Set(), conteggi=[];
  const rivinciteAutomatiche={altroIncontro:0,pausa:0},senzaServizioAutomatico=[];
  const idInRosa = (rosa,id) => rosa.some(g=>g.id===id);
  function roseDaProvare(codice,episodi) {
    const automatica=rosa(codice);
    const pool=tutti(codice), mancanti=new Map();
    for (const identity of episodi.flatMap(identitaRichieste)) {
      if (!identity.startsWith(codice+':')) continue;
      const id=identity.slice(codice.length+1),g=pool.find(g=>g.id===id);
      assert.ok(g,'Il convocabile '+identity+' deve esistere');
      if (!idInRosa(automatica,id)) mancanti.set(id,g);
    }
    const rose=[automatica];
    while (mancanti.size) {
      const manuale=automatica.slice(), aggiunti=new Set();
      for (const [id,g] of mancanti) {
        const posto=manuale.findIndex(altro=>!aggiunti.has(altro.id) && (altro.ruolo===0)===(g.ruolo===0));
        if (posto<0) continue;
        manuale[posto]=g; aggiunti.add(id); mancanti.delete(id);
      }
      assert.ok(aggiunti.size && listaValida(manuale),'Lista manuale realmente schierabile per '+codice);
      liste[codice]=manuale.map(g=>g.id);
      try {
        const scelta=rosa(codice);
        assert.deepEqual(new Set(scelta.map(g=>g.id)),new Set(liste[codice]));
        rose.push(scelta);
      } finally { delete liste[codice]; }
    }
    return rose;
  }
  for (const [coppia,episodi] of coppie) {
    const codici=coppia.split('|');
    const opzioni=codici.map(c=>roseDaProvare(c,episodi));
    const raggiunte=new Set(), competizioni=[...new Set(episodi.map(s=>s.competizione))];
    const formazioni=opzioni[0].flatMap(casa=>opzioni[1].map(ospite=>[casa,ospite]));
    for (const [giro,formazione] of formazioni.entries()) {
      const teams=codici.map((codice,i)=>({codice,rosa:formazione[i]}));
      const identita=new Set(teams.flatMap(t=>t.rosa.map(g=>t.codice+':'+g.id)));
      const attese=new Set(episodi.filter(s=>identitaRichieste(s).every(id=>identita.has(id))).map(s=>s.id));
      if (!giro && !attese.size) senzaServizioAutomatico.push(coppia);
      const selezione=selezionaSchede({...base,teams,al}), audio=new Map(selezione.clips.map(c=>[c.id,c]));
      const archivio={clips:studio.clips,storiche:selezione.storiche.map(s=>({...s,clip:audio.get(s.id)}))};
      const memoria=memoriaEpisodi(), udite=new Set();
      for (let turno=0;turno<=attese.size;turno++) {
        const piano=creaScalettaPregara({teams,al,competizione:competizioni[turno%competizioni.length],variante:turno,ultimoDialogo:memoria.ultimoDialogo(codici),episodiRecenti:memoria.recenti},archivio);
        const episodiInVoce=piano.cues.filter(c=>c.episodio);
        assert.ok(episodiInVoce.length<=1,'Un solo tema per partita');
        const voce=episodiInVoce[0];
        if (attese.size===1 && turno===1) {
          const [unica]=attese;
          assert.equal(piano.alternativaDopo,unica);
          assert.ok(!piano.cues.some(c=>c.parti.some(p=>p.id===unica || p.phase==='incontroIntero')));
          if (voce) {
            assert.equal(voce.parti.length,1);
            assert.ok(!voce.episodio.storia.soloTabellino && !voce.episodio.storia.soloInDialogo);
            assert.notEqual(voce.episodio.storia.data,schede.get(unica).data);
            memoria.ascoltata(voce.episodio,true);
            if (!giro) rivinciteAutomatiche.altroIncontro++;
          } else {
            const benvenuto=piano.cues.find(c=>c.saluto).parti[0];
            memoria.alternativaAscoltata(codici,unica,benvenuto.id);
            if (!giro) rivinciteAutomatiche.pausa++;
          }
          const terza=creaScalettaPregara({teams,al,ultimoDialogo:memoria.ultimoDialogo(codici)},archivio);
          assert.equal(terza.cues.find(c=>c.episodio)?.episodio.id,unica);
          break;
        }
        if (voce?.parti.length===1 && voce.parti[0].phase!=='servizio') break;
        if (!voce) break;
        const id=voce.episodio.id, [q]=voce.parti;
        assert.equal(voce.parti.length,1);
        if (udite.has(id)) { assert.equal(id,udite.values().next().value,'Il ciclo riparte dalla prima: '+coppia); break; }
        assert.equal(q.phase,'servizio');
        assert.equal(q.id,id);
        assert.ok(attese.has(id),'Scambio estraneo a formazione o confronto: '+id);
        const durata=q.duration;
        assert.ok(Math.abs(durata-voce.durata)<.001);
        assert.ok(durata+.1<=voce.entro-Math.max(voce.da,piano.cues.find(c=>c.apertura)?.entro || 0),'Finestra audio troppo stretta per '+id);
        if (!raggiunte.has(id) && !q.origine) verificaLimitiServizio(q,teams);
        udite.add(id); raggiunte.add(id); memoria.ascoltata(voce.episodio,true);
        (giro===0?diBase:conConvocazione).add(id);
      }
      assert.deepEqual([...attese].filter(id=>!udite.has(id)),[],'Dialoghi mai scelti per '+coppia);
    }
    assert.equal(raggiunte.size,episodi.length,'Tutte le voci dopo le convocazioni per '+coppia);
    conteggi.push([coppia,raggiunte.size]);
  }
  const soloConRosa=[...conConvocazione].filter(id=>!diBase.has(id));
  assert.equal(servizi.length,diBase.size+soloConRosa.length+servizi.filter(c=>successive.includes(c.id)).length);
  assert.deepEqual(senzaServizioAutomatico, [], 'Ogni confronto documentato deve avere una presa intera anche con le rose di serie');
  console.log('Rotazione completa',JSON.stringify({al,domandeArchiviateVerificate:domande.length,rivinciteAutomatiche,senzaServizioAutomatico,aperture:aperture.length,servizi:servizi.length,coppie:coppie.size,conListeAutomatiche:diBase.size,
    soloConConvocazione:soloConRosa.length,atletiDaConvocare:new Set(soloConRosa.flatMap(id=>identitaRichieste(schede.get(id)))).size,
    esempiConvocazione:soloConRosa.slice(0,4).map(id=>({id,convocati:identitaRichieste(schede.get(id))})),totaleRaggiunte:diBase.size+soloConRosa.length,conAlmenoOtto:conteggi.filter(([,n])=>n>=8).length,
    confrontiPiuRicchi:conteggi.sort((a,b)=>b[1]-a[1]).slice(0,5),senzaDuelloDocumentato:isolate,future:successive}));
} finally { await server.close(); }
