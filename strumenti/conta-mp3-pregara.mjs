// Le formazioni e il calendario simulato esercitano le scalette effettive.
// Nessun risultato o rumor di test viene installato nel gioco.
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
import { notizieMercato } from '../src/telecronaca/dati/mercato-pregara.js';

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
            settimana:(_,g) => g.turno, valutazioni:[80,variante%2?80:76],
            classifica:[{codice:a,posizione:1,punti:12,giocate:5},{codice:b,posizione:2,punti:12-variante,giocate:5}] };
          registra(dati);
          registra({ ...dati, valutazioni:[80,80] });
          registra({ ...dati, al:'2024-01-01' });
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
  const player=teams[0].rosa.find(p=>nomi.has(a+':'+p.id));
  const conAtleta=[{...teams[0], rosa:[{...player, carriera:true}]}, teams[1]];
  for(let variante=0;variante<4;variante++) {
    registra({ teams:conAtleta, variante, carriera:{ anno:2026,stagione:2,club:a,atleta:player,
      storico:[{ anno:2025,stagione:1,club:b }] } });
    registra({ teams:conAtleta, variante, rumors:[{stato:'indiscrezione',da:a,a:b,identity:a+':'+player.id,
      data:al,scadenza:al,fonti:['https://example.test/fixture']}] });
  }
  for(const n of notizieMercato) {
    const t=club.find(t=>t.codice===n.teamCode);
    if (!t) continue;
    for(let variante=0;variante<8;variante++) registra({teams:[t,club.find(s=>s!==t)],al:n.data,variante,stagione:n.stagione});
  }
  return usati;
}
