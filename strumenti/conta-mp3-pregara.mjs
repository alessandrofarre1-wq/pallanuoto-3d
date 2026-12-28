// Le formazioni e il calendario simulato esercitano le scalette effettive.
// Nessun risultato o rumor di test viene installato nel gioco.
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
import referti from '../src/telecronaca/dati/precedenti-documentati.json' with { type: 'json' };

export function fileAttivabiliPregara({ categorie, manifest, nomi, al }) {
  const archivio = { clips: manifest.clips, nomi };
  const usati = new Set();
  function registra(dati) {
    for (const cue of creaScalettaPregara({ al, ...dati }, archivio).cues) {
      for (const parte of cue.parti) if (parte.phase) usati.add(parte.url);
    }
  }
  const gara = (id, casa, ospite, turno, golCasa = null, golOspite = null) =>
    ({ id, casa, ospite, turno, golCasa, golOspite });
  for (const [ambito, rose] of Object.entries(categorie)) {
    const eventi = ambito === 'nazionali' ? ['europei','mondiali','olimpiadi'] : ['champions','a1'];
    for (let i = 0; i < rose.length; i++) {
      const teams = [rose[i], rose[(i+1) % rose.length]];
      const [a,b] = teams.map(t => t.codice), c = rose[(i+2) % rose.length].codice;
      for (const competizione of eventi) {
        const oggi = gara('oggi', a, b, 5);
        for (let variante = 0; variante < 8; variante++) {
          const precedente = gara('precedente', b, a, 2, 9, 6);
          const recente = gara('recente', a, c, 4, 8, 7);
          const altra = gara('altra', b, c, 3, 10, 4);
          if (variante === 1) Object.assign(precedente, { golCasa:8, golOspite:8, rigoriCasa:5, rigoriOspite:4 });
          if (variante === 2) Object.assign(recente, { golCasa:8, golOspite:8, rigoriCasa:5, rigoriOspite:4 });
          const altroTipo = competizione === 'champions' ? 'a1' : 'champions';
          const competizioni = {
            [competizione]: { tipo:competizione, partite:[precedente, recente, oggi, gara('prossima',a,c,6)] },
            [altroTipo]: { tipo:altroTipo, partite:[altra] },
          };
          const dati = { teams, competizione, variante, partita:oggi, carriera:{ competizioni },
            settimana:(_,g) => g.turno,
            classifica:[{codice:a,posizione:1,punti:12,giocate:5},{codice:b,posizione:2,punti:12-variante,giocate:5}] };
          registra(dati);
        }
      }
    }
  }
  const club = categorie.club;
  const teams = [club.find(t => t.codice === 'PRO'),club.find(t => t.codice === 'BRE')];
  const [a,b] = teams.map(t=>t.codice), oggi = gara('oggi',a,b,3);
  const valori = [...new Set(manifest.clips.filter(c=>c.phase==='punteggio').map(c=>c.value))].sort((a,b)=>a-b);
  for (const [i,v] of valori.entries()) {
    registra({ teams, competizione:'a1', partita:oggi,
      torneo:{tipo:'a1',partite:[gara('referto',b,a,1,v,valori[(i+1)%valori.length]),oggi]} });
  }
  // Il giorno successivo a ciascun referto identifica una vera finestra in
  // cui la regia può raccontare quella gara e un suo marcatore convocato.
  const rose = new Map(Object.values(categorie).flat().map(t => [t.codice,t]));
  for (const r of referti) {
    const data = new Date((r.pubblicato > r.data ? r.pubblicato : r.data) + 'T00:00:00Z');
    data.setUTCDate(data.getUTCDate() + 1);
    const giorno = data.toISOString().slice(0,10);
    const teams = [rose.get(r.casa),rose.get(r.ospite)];
    if (giorno > al || teams.some(t => !t)) continue;
    for (let variante = 0; variante < Math.max(1,r.marcatori?.length || 0); variante++)
      registra({teams, al:giorno, variante, competizione:r.competizione});
  }
  return usati;
}
