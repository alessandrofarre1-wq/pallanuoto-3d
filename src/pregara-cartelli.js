// Un solo cartello alla volta. I volti e i palmi del cinque, l'apertura del
// cerchio e la linea di fondo restano visibili fino alla contesa.
function elemento(tag, classe, testo) {
  const nodo = document.createElement(tag);
  if (classe) nodo.className = classe;
  if (testo != null) nodo.textContent = testo;
  return nodo;
}

function intestazione(sopra, titolo) {
  return [elemento('div', 'ptv-occhiello', sopra), elemento('strong', 'ptv-titolo', titolo)];
}

function emblema(dati, squadra) {
  const nodo = elemento('span', 'ptv-stemma');
  nodo.setAttribute('aria-hidden', 'true');
  // bandiera() usa solo i disegni di nazionali e club inclusi nel gioco.
  if (dati.stemma) nodo.innerHTML = dati.stemma(squadra.codice, 'ptv-bandiera');
  return nodo;
}

function apertura(dati) {
  const contesto = [dati.etichetta, dati.nomeImpianto].filter(Boolean).join(' · ');
  const righe = dati.teams.map(t => {
    const riga = elemento('div', 'ptv-squadra');
    riga.append(emblema(dati, t), elemento('strong', '', t.name));
    const posto = dati.classifica?.find(r => r.codice === t.codice);
    if (posto) riga.append(elemento('small', 'ptv-classifica', posto.posizione + 'ª · ' + posto.punti + ' pt'));
    return riga;
  });
  return [elemento('div', 'ptv-occhiello', contesto), ...righe];
}

function formazione(dati, lato) {
  const squadra = dati.teams[lato];
  const riga = elemento('div', 'ptv-intestazione');
  const nomi = elemento('div');
  nomi.append(...intestazione('I sette titolari', squadra.name));
  riga.append(emblema(dati, squadra), nomi);
  const lista = elemento('ul');
  lista.id = 'pregaraFormazione';
  for (const p of squadra.players) {
    const voce = elemento('li');
    const ruolo = p.isGK || p.scheda.ruolo === 0 ? 'Portiere' : '';
    voce.append(elemento('b', 'ptv-numero', p.num), elemento('span', '', p.scheda.nome));
    if (p.scheda.capitano || ruolo) {
      const sigla = elemento('abbr', 'ptv-sigla', p.scheda.capitano ? 'C' : 'P');
      sigla.title = p.scheda.capitano ? 'Capitano' : ruolo;
      voce.append(sigla);
    }
    lista.append(voce);
  }
  const allenatore = dati.allenatore?.(squadra.codice);
  return allenatore ? [riga, lista, elemento('small', 'ptv-dettaglio', 'Allenatore · ' + allenatore)] : [riga, lista];
}

const titoliNotizie = {
  classifica: 'Classifica prima della gara', archivio: 'Dall’archivio', calendario: 'Prossima partita', trasferimento: 'Mercato',
  indiscrezione: 'Indiscrezione di mercato', protagonisti: 'Giocatori da seguire',
};

function notizia(dati, fatto) {
  const nome = codice => dati.teams.find(t => t.codice === codice)?.name || dati.nomeSquadra?.(codice) || codice;
  if (fatto.tipo === 'risultato' && Number.isInteger(fatto.golCasa) && Number.isInteger(fatto.golOspite)) {
    const punteggio = elemento('div', 'ptv-risultato');
    punteggio.append(elemento('span', '', nome(fatto.casa)),
      elemento('b', '', fatto.golCasa + '–' + fatto.golOspite), elemento('span', '', nome(fatto.ospite)));
    const sopra = fatto.diretto ? 'Scontro diretto precedente' : 'Risultato precedente';
    const dettagli = [elemento('div', 'ptv-occhiello', sopra), punteggio];
    if (fatto.rigori) dettagli.push(elemento('small', 'ptv-dettaglio', 'Ai rigori · ' + fatto.rigoriCasa + '–' + fatto.rigoriOspite));
    return dettagli;
  }
  if (fatto.tipo === 'giocatore') {
    const squadra = dati.teams.find(t => t.codice === fatto.squadra);
    const p = squadra?.players.find(g => fatto.identity === squadra.codice + ':' + g.scheda.id);
    const dettagli = [squadra?.name, dati.ruoli?.[p?.scheda.ruolo]].filter(Boolean).join(' · ');
    const cartello = intestazione(dettagli || 'Giocatore da seguire', fatto.nome);
    if (p) cartello[1].prepend(elemento('b', 'ptv-calotta', p.num));
    return cartello;
  }
  if (fatto.tipo === 'classifica') {
    const lista = elemento('div', 'ptv-tabella');
    for (const r of fatto.righe) {
      lista.append(elemento('b', 'ptv-numero', r.posizione + 'ª'), elemento('strong', '', nome(r.codice)),
        elemento('span', '', r.punti + ' pt'), elemento('small', '', r.giocate + (r.giocate === 1 ? ' gara' : ' gare')));
    }
    return [elemento('div', 'ptv-occhiello', titoliNotizie.classifica), lista];
  }
  if (fatto.tipo === 'pronostico') {
    const squadre = dati.teams.map((t, i) => t.name + ' ' + fatto.valutazioni[i]);
    return [elemento('div', 'ptv-occhiello', 'Valori delle formazioni'),
      elemento('strong', 'ptv-titolo', squadre.join('  /  ')),
      elemento('small', 'ptv-dettaglio', fatto.favorita ? nome(fatto.favorita) + ' favorita' : 'Confronto equilibrato')];
  }
  return [elemento('div', 'ptv-occhiello', titoliNotizie[fatto.tipo] || 'Prima del fischio'),
    elemento('p', 'ptv-testo', fatto.testo)];
}

export function disegnaCartelloPregara(stato, istante) {
  const { fase, progresso, secondi } = istante;
  const lato = progresso < .5 ? 0 : 1;
  let chiave = null, contenuto;
  if (fase === 'tribuna') {
    chiave = 'apertura'; contenuto = apertura;
  } else if (fase === 'presentazione') {
    chiave = 'formazione' + lato; contenuto = formazione;
  } else if (fase !== 'cinque' && fase !== 'linea' && (fase !== 'cerchio' || progresso < .55)) {
    const fatto = secondi < stato.notizia?.entro ? stato.notizia.fatto :
      stato.piano?.cartelli?.find(f => secondi >= f.da && secondi < f.entro)?.fatto;
    if (fatto) { chiave = fatto; contenuto = notizia; }
  }
  if (chiave === stato.grafica) return;
  const box = document.getElementById('pregaraGrafica');
  stato.grafica = chiave;
  box.hidden = !contenuto;
  if (!contenuto) return;
  box.dataset.tipo = typeof chiave === 'string' ? chiave : chiave.tipo;
  box.replaceChildren(...contenuto(stato.dati, typeof chiave === 'string' ? lato : chiave));
}
