const categorie = [
  { campo:'gol', righe:'marcatori', posti:2 },
  { campo:'parate', righe:'portieri', posti:1 },
];

function nomeCanonico(nome) {
  return (nome || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
}

function prestazioniSeparabili(gara, campo, righe, casa) {
  if (gara.rigoriCasa == null && gara.rigoriOspite == null) return true;
  if (campo === 'gol') {
    return righe.reduce((n,r) => n + r.gol,0) === (casa ? gara.golCasa : gara.golOspite);
  }
  return righe.reduce((n,r) => n + r.tiriInPorta - r.parate,0) === (casa ? gara.golOspite : gara.golCasa);
}

function confronto(a,b) {
  return b.totale - a.totale || Number(b.predefinito) - Number(a.predefinito)
    || b.gare - a.gare || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function rapportoProtagonisti({ elenco, teams, rosa, archivio, attive, registrazioni, al, squadra }) {
  const partite = archivio.filter(g => g.data < al && (!g.pubblicato || g.pubblicato < al)
    && teams.has(g.casa) && teams.has(g.ospite) && (!squadra || [g.casa,g.ospite].includes(squadra)));
  const squadre = elenco.filter(s => !squadra || s.codice === squadra);
  if (!squadre.length) throw Error('Nessuna squadra corrente con questo codice.');
  const clip = new Map(registrazioni.map(c => [c.id,c]));
  const posizioni = [], perSquadra = [];
  const conDati = {gol:0,parate:0};
  for (const {codice,nome} of squadre) {
    const giocatori = new Map(teams.get(codice).rosa.filter(p => !p.senzaNome).map(p => [p.id,p]));
    const predefiniti = new Set(rosa(codice).map(p => p.id));
    const riga = [nome];
    for (const categoria of categorie) {
      const {campo,posti} = categoria, graduatoria = new Map();
      for (const gara of partite) {
        const casa = gara.casa === codice;
        if (!casa && gara.ospite !== codice) continue;
        const righe = (gara[categoria.righe] || []).filter(r => r.squadra === codice);
        if (!prestazioniSeparabili(gara,campo,righe,casa)) continue;
        for (const r of righe) {
          const p = giocatori.get(r.id);
          if (!p || (campo === 'parate' && p.ruolo !== 0) || !Number.isSafeInteger(r[campo]) || r[campo] <= 0) continue;
          const nome = nomeCanonico(r.nome);
          if (!nome || ![p.nomeIntero,p.nomeCompleto].some(n => nomeCanonico(n) === nome)) continue;
          if (!graduatoria.has(p.id)) {
            const letture = attive.get(codice+':'+p.id);
            graduatoria.set(p.id,{id:p.id,nome:p.nomeIntero || p.nomeCompleto,predefinito:predefiniti.has(p.id),
              totale:0,gare:0,lettura:letture?.size ? clip.get(letture.values().next().value) : null});
          }
          const prestazione = graduatoria.get(p.id);
          prestazione.totale += r[campo];
          prestazione.gare++;
        }
      }
      const primi = [...graduatoria.values()].sort(confronto).slice(0,posti);
      conDati[campo] += primi.length;
      for (const p of primi) {
        posizioni.push(p);
        const url = p.lettura?.url.replace(/^\.?\//,'');
        const nome = url ? '['+p.nome+'](../../../public/'+url+')' : p.nome+' · senza lettura';
        riga.push(nome+' ('+p.totale+')'+(p.predefinito ? '' : ' · rosa estesa'));
      }
      for (let i=primi.length; i<posti; i++) riga.push('Dato non disponibile');
    }
    perSquadra.push('| '+riga.join(' | ')+' |');
  }
  const conLettura = posizioni.filter(p => p.lettura);
  const individui = lista => new Set(lista.map(p => p.id)).size;
  return [
    '# I protagonisti delle rose correnti', '',
    'Su '+(squadre.length*3)+' posizioni squadra-ruolo, '+posizioni.length+' hanno dati individuali verificabili in '+partite.length+' referti ('+conDati.gol+' posizioni per gol e '+conDati.parate+' per parate). '
      +conLettura.length+' di queste posizioni hanno almeno una battuta personale integrale utilizzabile contro un’avversaria identificata. '
      +posizioni.filter(p => p.predefinito).length+' posizioni appartengono alle convocazioni predefinite.', '',
    'Le posizioni documentate corrispondono a '+individui(posizioni)+' persone distinte, di cui '+individui(conLettura)
      +' con almeno un racconto integrale. Un atleta presente in nazionale e nel club conta una volta tra le persone e una volta per ciascuna squadra nella tabella.', '',
    '| Squadra | Primo per gol | Secondo per gol | Primo portiere per parate |',
    '| --- | --- | --- | --- |', ...perSquadra, '',
    '## Come leggere la tabella', '',
    'Il numero tra parentesi somma i gol o le parate nei referti ufficiali disponibili delle stagioni in archivio. Il collegamento sul nome apre una delle battute personali che il gioco può riprodurre. La dicitura «rosa estesa» indica che occorre convocare il giocatore.', '',
    'Si considerano le partite tra due squadre giocabili disputate e pubblicate prima della data del controllo. Squadra, ID e nome del giocatore devono corrispondere al referto. Si classificano i due marcatori e il portiere con il totale più alto. A parità di totale prevalgono la convocazione predefinita, poi il numero di gare con una prestazione positiva e infine l’ID in ordine alfabetico.', '',
    'Si contano i quattro tempi, inclusi i rigori tirati durante il gioco. Per le gare decise ai rigori si verificano separatamente i dati delle due squadre. I gol individuali devono sommare il punteggio dei quattro tempi. Per i portieri la differenza tra tiri in porta e parate deve coincidere con il punteggio avversario. «Dato non disponibile» indica che i referti non permettono di identificare un altro convocabile con una prestazione positiva.', '',
    'Si può rigenerare il rapporto con `node strumenti/copertura-giocatori.mjs --protagonisti`.', '',
  ].join('\n');
}
