import { infograficaForma, infograficaMarcatori } from './pregara-infografica.js';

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
  const incontro = elemento('div', 'ptv-incontro');
  incontro.append(...righe);
  return [elemento('div', 'ptv-occhiello', contesto), incontro];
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

function schedaGara(dati, fatto) {
  if (fatto.tipo === 'forma') return infograficaForma(dati, fatto);
  if (fatto.tipo === 'marcatori') return infograficaMarcatori(dati, fatto);
  const nome = codice => dati.teams.find(t => t.codice === codice)?.name || dati.nomeSquadra?.(codice) || codice;
  if (fatto.tipo === 'risultato' && Number.isInteger(fatto.golCasa) && Number.isInteger(fatto.golOspite)) {
    const punteggio = elemento('div', 'ptv-risultato');
    punteggio.append(elemento('span', '', nome(fatto.casa)),
      elemento('b', '', fatto.golCasa + '–' + fatto.golOspite), elemento('span', '', nome(fatto.ospite)));
    const sopra = fatto.diretto ? 'Scontro diretto precedente' : 'Risultato precedente';
    const dettagli = [elemento('div', 'ptv-occhiello', sopra), punteggio];
    if (fatto.data && fatto.stagione) {
      const giorno = new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'UTC'}).format(new Date(fatto.data+'T00:00:00Z'));
      dettagli.push(elemento('small','ptv-dettaglio',[fatto.competizione,fatto.stagione,giorno].filter(Boolean).join(' · ')));
    }
    if (fatto.rigori) dettagli.push(elemento('small', 'ptv-dettaglio', 'Ai rigori · ' + fatto.rigoriCasa + '–' + fatto.rigoriOspite));
    return dettagli;
  }
  if (fatto.tipo === 'giocatore') {
    const squadra = dati.teams.find(t => t.codice === fatto.squadra);
    const p = squadra?.players?.find(g => fatto.identity === squadra.codice + ':' + g.scheda?.id);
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
    return [elemento('div', 'ptv-occhiello', 'Classifica prima della gara'), lista];
  }
  if (fatto.tipo === 'calendario') {
    const righe = [fatto.casa, fatto.ospite].map(codice => {
      const riga = elemento('div', 'ptv-squadra');
      riga.append(elemento('strong', '', nome(codice)));
      return riga;
    });
    return [elemento('div', 'ptv-occhiello', 'Prossima partita · ' + fatto.competizione), ...righe];
  }
  return [];
}

export function disegnaCartelloPregara(stato, istante) {
  const { fase, progresso, secondi } = istante;
  const lato = progresso < .5 ? 0 : 1;
  let chiave = null, contenuto, confronto = false, inUscita = false;
  if (fase === 'tribuna') {
    chiave = 'apertura'; contenuto = apertura;
  } else if (fase === 'presentazione') {
    chiave = 'formazione' + lato; contenuto = formazione;
  } else if (fase !== 'cinque' && fase !== 'linea' && (fase !== 'cerchio' || progresso < .55)) {
    const spazio = stato.piano?.cartelli?.find(f => secondi >= f.da && secondi < f.entro);
    if (spazio) {
      chiave = spazio.fatto;
      contenuto = schedaGara;
      confronto = chiave.tipo === 'forma' || chiave.tipo === 'marcatori';
      inUscita = confronto && spazio.entro - secondi <= .26;
    }
  }
  if (chiave === stato.grafica && inUscita === stato.inUscita) return;
  const box = document.getElementById('pregaraGrafica');
  if (inUscita) box.dataset.uscita = '';
  else delete box.dataset.uscita;
  stato.inUscita = inUscita;
  if (chiave === stato.grafica) return;
  stato.grafica = chiave;
  const nodi = contenuto?.(stato.dati, typeof chiave === 'string' ? lato : chiave) || [];
  if (confronto && nodi.length) {
    const pannello = elemento('div', 'ptv-pannello-confronto');
    pannello.append(...nodi);
    box.replaceChildren(pannello);
  } else box.replaceChildren(...nodi);
  box.hidden = !nodi.length;
  if (box.hidden) { delete box.dataset.tipo; return; }
  box.dataset.tipo = typeof chiave === 'string' ? chiave : chiave.tipo;
}
