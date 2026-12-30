// Percorre tutte le presentazioni registrate come una serie di rivincite. Il
// repertorio di partenza è l'indice fal, indipendente dal selettore del gioco.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { LEGGENDE } from '../src/dati/leggende.js';
import { creaScalettaPregara, pausaPartiPregara } from '../src/telecronaca/pregara.js';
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
for (const q of domande) {
  const id=rispostaAllaDomanda(q),s=schede.get(id),r=risposte.get(id);
  assert.ok(s && r && r.text===s.testo && q.speaker==='play_by_play' && r.speaker==='analyst','Corrispondenza delle voci: '+id);
  assert.ok(!idDomanda.has(id),'Due domande sulla stessa risposta: '+id);
  idDomanda.add(id);
  if (s.data>=al || (s.disponibileDal || s.pubblicato)>al) { successive.push(id); continue; }
  const coppia=coppiaDocumentata(s);
  if (!coppia) {
    isolate.push(id);
    assert.ok(vecchieSenzaAvversaria.has(id) && q.phase==='dossier' && !s.soloInDialogo,'Manca la coppia documentata per '+id);
    continue;
  }
  if (!coppie.has(coppia)) coppie.set(coppia,[]);
  coppie.get(coppia).push(s);
}

const server=await createServer({logLevel:'error',server:{watch:null,hmr:false}});
try {
  const {rosa,tutti,liste,listaValida}=await server.ssrLoadModule('/src/dati/rose.js');
  const base={schedeStoriche:editoriale,audioStorico:storico,nazionali:nazionali.squadre.map(s=>s.codice),club:club.club.map(s=>s.codice),leggende:LEGGENDE};
  const diBase=new Set(), conConvocazione=new Set(), conteggi=[];
  const idInRosa = (rosa,id) => rosa.some(g=>g.id===id);
  function roseDaProvare(codice,episodi) {
    const automatica=rosa(codice);
    const pool=tutti(codice), mancanti=new Map();
    for (const s of episodi) {
      if (!s.giocatore?.startsWith(codice+':')) continue;
      const id=s.giocatore.slice(codice.length+1),g=pool.find(g=>g.id===id);
      assert.ok(g,'Il convocabile '+s.giocatore+' deve esistere per '+s.id);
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
    for (let giro=0;giro<Math.max(...opzioni.map(o=>o.length));giro++) {
      const teams=codici.map((codice,i)=>({codice,rosa:opzioni[i][giro] || opzioni[i][0]}));
      const identita=new Set(teams.flatMap(t=>t.rosa.map(g=>t.codice+':'+g.id)));
      const attese=new Set(episodi.filter(s=>!s.giocatore || identita.has(s.giocatore)).map(s=>s.id));
      const selezione=selezionaSchede({...base,teams,al}), audio=new Map(selezione.clips.map(c=>[c.id,c]));
      const archivio={clips:studio.clips,storiche:selezione.storiche.map(s=>({...s,clip:audio.get(s.id)}))};
      const memoria=memoriaEpisodi(), udite=new Set();
      for (let turno=0;turno<=attese.size;turno++) {
        const piano=creaScalettaPregara({teams,al,competizione:competizioni[turno%competizioni.length],variante:turno,ultimoDialogo:memoria.ultimoDialogo(codici),episodiRecenti:memoria.recenti},archivio);
        const voce=piano.cues.find(c=>c.episodio && c.parti.length===2 && rispostaAllaDomanda(c.parti[0])===c.episodio.id);
        if (!voce) break;
        const id=voce.episodio.id, [q,r]=voce.parti;
        if (udite.has(id)) { assert.equal(id,udite.values().next().value,'Il ciclo riparte dalla prima: '+coppia); break; }
        assert.equal(r.id,id);
        assert.ok(attese.has(id),'Scambio estraneo a formazione o confronto: '+id);
        const durata=q.duration+pausaPartiPregara(q,r)+r.duration;
        assert.ok(Math.abs(durata-voce.durata)<.001);
        assert.ok(durata+.1<=voce.entro-Math.max(voce.da,piano.cues.find(c=>c.id==='incontro')?.entro || 0),'Finestra audio troppo stretta per '+id);
        udite.add(id); raggiunte.add(id); memoria.ascoltata(voce.episodio,true);
        (giro===0?diBase:conConvocazione).add(id);
      }
      assert.deepEqual([...attese].filter(id=>!udite.has(id)),[],'Dialoghi mai scelti per '+coppia);
    }
    assert.equal(raggiunte.size,episodi.length,'Tutte le voci dopo le convocazioni per '+coppia);
    conteggi.push([coppia,raggiunte.size]);
  }
  const soloConRosa=[...conConvocazione].filter(id=>!diBase.has(id));
  assert.equal(domande.length,diBase.size+soloConRosa.length+isolate.length+successive.length);
  console.log('Rotazione completa',JSON.stringify({al,domande:domande.length,coppie:coppie.size,conListeAutomatiche:diBase.size,
    soloConConvocazione:soloConRosa.length,atletiDaConvocare:new Set(soloConRosa.map(id=>schede.get(id).giocatore)).size,
    esempiConvocazione:soloConRosa.slice(0,4).map(id=>({id,giocatore:schede.get(id).giocatore})),totaleRaggiunte:diBase.size+soloConRosa.length,conAlmenoOtto:conteggi.filter(([,n])=>n>=8).length,
    confrontiPiuRicchi:conteggi.sort((a,b)=>b[1]-a[1]).slice(0,5),senzaDuelloDocumentato:isolate,future:successive}));
} finally { await server.close(); }
