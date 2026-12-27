function nodo(tag, classe, testo) {
  const el = document.createElement(tag);
  el.className = classe;
  if (testo != null) el.textContent = testo;
  return el;
}

const numero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });

function confronto(dati, righe, titolo, contesto, misure, scala) {
  const tavola = nodo('table', 'ptv-confronto');
  const caption = tavola.createCaption();
  const testata = nodo('div', 'ptv-testata');
  testata.append(nodo('strong', 'ptv-titolo', titolo), nodo('span', 'ptv-dettaglio', contesto));
  caption.append(testata);
  // Sei colonne uguali permettono due metà nella testata e tre celle nei dati.
  for (let lato = 0; lato < righe.length; lato++) {
    const colonne = document.createElement('colgroup');
    colonne.span = 3;
    tavola.append(colonne);
  }
  const testa = tavola.createTHead().insertRow();
  for (const [lato, riga] of righe.entries()) {
    const squadra = dati.teams.find(t => (t.codice || t.short) === riga.codice);
    const nome = squadra?.name || riga.codice;
    const cella = nodo('th', 'ptv-identita');
    cella.scope = 'colgroup';
    cella.colSpan = 3;
    cella.id = 'ptv-squadra-' + lato;
    const squadraTV = nodo('div', 'ptv-nome-squadra');
    if (dati.stemma) {
      const emblema = nodo('span', 'ptv-emblema');
      emblema.setAttribute('aria-hidden', 'true');
      emblema.innerHTML = dati.stemma(riga.codice, 'ptv-marchio');
      if (emblema.querySelector('svg')) squadraTV.append(emblema);
    }
    const scritta = nodo('span', 'ptv-nome');
    const stagione = nome.match(/\d{4}[–-]\d{2,4}$/);
    if (stagione) scritta.append(nome.slice(0, stagione.index), nodo('span', 'ptv-stagione', stagione[0]));
    else scritta.textContent = nome;
    squadraTV.append(scritta);
    cella.append(squadraTV);
    testa.append(cella);
  }
  const corpo = tavola.createTBody();
  for (const [i, { etichetta, valori }] of misure.entries()) {
    const riga = corpo.insertRow();
    riga.style.setProperty('--ritardo-riga', i * 35 + 'ms');
    const intestazione = 'ptv-misura-' + i;
    const aggiungiValore = lato => {
      const valore = valori[lato];
      const cella = riga.insertCell();
      cella.colSpan = 2;
      // L’etichetta si trova tra i valori: collega entrambi i lati alla stessa riga.
      cella.headers = 'ptv-squadra-' + lato + ' ' + intestazione;
      const dato = nodo('div', 'ptv-dato');
      const traccia = nodo('span', 'ptv-traccia');
      traccia.setAttribute('aria-hidden', 'true');
      const barra = nodo('span', 'ptv-barra');
      barra.style.width = (valore / scala * 100) + '%';
      traccia.append(barra);
      dato.append(nodo('span', 'ptv-valore', numero.format(valore)), traccia);
      cella.append(dato);
    };
    aggiungiValore(0);
    const cella = nodo('th', '', etichetta);
    cella.colSpan = 2;
    cella.scope = 'row';
    cella.id = intestazione;
    riga.append(cella);
    aggiungiValore(1);
  }
  return [tavola];
}

export function infograficaForma(dati, fatto) {
  const { gare, righe, nomeCompetizione } = fatto;
  const misure = [
    { etichetta: 'Segnati', valori: righe.map(r => r.fatti) },
    { etichetta: 'Subiti', valori: righe.map(r => r.subiti) },
  ];
  const campione = gare === 1 ? 'Ultima gara' : 'Ultime ' + gare + ' gare';
  const massimo = Math.max(1, ...misure.flatMap(m => m.valori));
  return confronto(dati, righe, 'Gol per partita', [nomeCompetizione, campione].filter(Boolean).join(' · '), misure, massimo);
}

export function profiloSquadre(dati, fatto) {
  const etichette = ['Portiere', 'Difensore di boa', 'Centroboa', 'Perimetro'];
  const misure = etichette.map((etichetta, i) => ({ etichetta, valori: fatto.righe.map(r => r.valori[i]) }));
  return confronto(dati, fatto.righe, 'I sette a confronto', 'Valutazioni di gioco · scala 100', misure, 100);
}
