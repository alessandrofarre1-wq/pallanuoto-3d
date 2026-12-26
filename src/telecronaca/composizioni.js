// Ogni pezzo è una registrazione intera. Le coppie hanno un ordine editoriale:
// una seconda informazione, oppure il nome del protagonista esattamente legato al gesto.
// Le liste per ID distinguono anche il soggetto sottinteso («riceve» / «serve»).
import { isGoalEvent } from './regia.js';

const elenchi = new Map();
function elenco(ruolo, prefisso, suffissi) {
  for (const suffisso of suffissi.split(' ')) {
    const id = prefisso + suffisso;
    if (!elenchi.has(id)) elenchi.set(id, []);
    elenchi.get(id).push(ruolo);
  }
}
const azione = 'w7v123_v123_azione_';
const contesto = 'w7v123_v123_contesto_';

// La ricezione è avvenuta. Prima il nome se è il soggetto della seconda battuta,
// dopo se è il complemento che identifica chi ha ricevuto. Mai il nome del passatore.
elenco('riceve', 'w7v104_pass_play_by_play_', '007');
elenco('riceve', azione + 'pass_ricezione_', '01 06');
elenco('riceve', azione + 'pass_centro_', '01 07 09 17');
elenco('riceve', azione + 'pass_perimetro_', '03 08');
elenco('riceve', azione + 'pass_lungo_', '02 13');
elenco('destinazione', 'w7v104_pass_play_by_play_', '002 003 004 006 008');
elenco('destinazione', 'w7v122_pass_', 'generico_01 generico_04 generico_05 circolazione_03 circolazione_04 cambio_lato_02 cambio_lato_04 lungo_01 lungo_03');
elenco('destinazione', azione + 'pass_circolazione_', '09 12');
elenco('destinazione', 'w7v121_pass_', 'long_center return');
elenco('destinazione', 'w7v122_pass_', 'cambio_lato_01 cambio_lato_03 cambio_lato_05 centro_01 centro_02 centro_04 perimetro_02 lungo_04 scarico_01 scarico_02');
elenco('destinazione', azione + 'pass_cambio_lato_', '01 02 06 10 11 12 13 14 19');
elenco('destinazione', azione + 'pass_lungo_', '01 03 06 07 12 18');
elenco('destinazione', azione + 'pass_centro_', '03 08 10 13 14 15 19');
elenco('destinazione', azione + 'pass_lungo_centro_', '02 03 06');
elenco('destinazione', azione + 'pass_ritorno_esterno_', '03 06');
elenco('destinazione', azione + 'pass_ritorno_esterno_lungo_', '01 06');

// Le nuove chiamate distinguono chi riceve da chi ha fatto viaggiare la palla.
// «Riceve sull'arco» segue il nome, «Scarico sul perimetro» può precederlo.
elenco('riceve', 'diretta207_', '01_2');
elenco('destinazione', 'diretta207_', '02_1 02_4 03_1 03_2 04_1 04_3 06_2 06_3');
elenco('percorso', 'diretta207_', '02_1 02_2 05_1 05_2 05_3 05_4');
elenco('zona', 'diretta207_', '01_1 01_2 01_3 03_1 03_2 03_3 03_4');
elenco('lunghezza', 'diretta207_', '06_1 06_3');
elenco('altraSponda', 'diretta207_', '02_4');

// Due particolari indipendenti del passaggio: percorso/circolazione e punto di arrivo.
elenco('percorso', 'w7v104_pass_play_by_play_', '003 005 006');
elenco('percorso', 'w7v122_pass_', 'cambio_lato_02 cambio_lato_03 circolazione_03 circolazione_04');
elenco('percorso', azione + 'pass_cambio_lato_', '02 10 19');
elenco('percorso', azione + 'pass_circolazione_', '09');
elenco('zona', 'w7v104_pass_play_by_play_', '004 007 008');
elenco('zona', 'w7v122_pass_', 'centro_01 centro_02 centro_04 perimetro_02');
elenco('zona', azione + 'pass_centro_', '01 04 06 07 09 12 14 16 17 19');
elenco('zona', azione + 'pass_perimetro_', '01 03 08 10');
elenco('controllo', azione + 'pass_ricezione_', '01 06');

// Nel passaggio lungo e trasversale, l'ampiezza e la sponda sono due fatti distinti.
elenco('lunghezza', 'w7v104_pass_play_by_play_', '006');
elenco('lunghezza', azione + 'pass_lungo_', '06 18');
elenco('altraSponda', 'w7v122_pass_cambio_lato_', '01 04 05');
elenco('altraSponda', azione + 'pass_cambio_lato_', '01 02 05 10 11 13 15 20');

// «La beduina!», «La rovesciata!» ecc. possono seguire un'indicazione di distanza.
// Una seconda chiamata dello stesso tiro («Tira! Cerca la porta!») invece suona doppia.
elenco('origine', 'w7v121_shot_', 'close distance');
elenco('origine', 'w7v122_shot_', 'ravvicinato_03 lontano_02');
elenco('gestoBreve', 'w7v121_shot_', 'polso beduina sciarpa colonnello schizzo rovesciata lob');

// Aperture di parata e conseguenza effettivamente osservata (presa oppure deviazione).
elenco('dopoParata', 'w7v122_save_', 'respinta_05 respinta_06 presa_03');
elenco('dopoParata', azione + 'save_respinta_', '03 05 15');
elenco('dopoParata', azione + 'save_presa_', '04 08');
elenco('vantaggioSalvo', contesto + 'parata_finale_avanti_un_gol_', '02 03 07');

// Nei tempi morti cambia la seconda informazione: destinazione del sanzionato,
// scarto alla pausa, squadra che ha chiesto il minuto. I vincoli restano quelli
// di entrambe le registrazioni, anche quando si entra dall'ultima frase.
elenco('espulsione', 'w7v122_espulsione_', '01 03 04 05 06');
elenco('espulsione', contesto + 'espulsione_', '03 06');
elenco('pozzetto', contesto + 'espulsione_', '02 04 07');
elenco('pozzetto', contesto + 'espulsione_avanti_due_', '02 05');
elenco('controfallo', '', 'offensive_foul_556');
elenco('controfallo', contesto + 'fallo_offensivo_', '05 10');
elenco('controfallo', 'w7v122_fallo_attacco_', '03 04 06');
elenco('controfallo', contesto + 'fallo_offensivo_quarto_', '01 03 05');
elenco('possessoPerso', 'w7v122_fallo_attacco_', '05');
elenco('controfalloBreve', contesto + 'fallo_offensivo_quarto_', '01 05');
elenco('controfalloBreve', contesto + 'fallo_offensivo_', '10');
elenco('perditaAlFischio', contesto + 'fallo_offensivo_', '02');
elenco('fischioFinale', 'w7v122_fallo_finale_stretto_', '02 04');
elenco('ripresaFallo', 'w7v104_ordinary_foul_play_by_play_', '003');
elenco('rigore', '', 'penalty_awarded_132');
elenco('rigore', 'w7v122_rigore_assegnato_', '01 04 05 06');
elenco('rigore', contesto + 'rigore_assegnato_', '01 04 07 08');
elenco('scartoAlRigore', contesto + 'rigore_assegnato_due_gol_', '03');
elenco('scartoAlRigore', contesto + 'rigore_finale_un_gol_', '03');
elenco('cinqueMetri', '', 'penalty_awarded_131');
elenco('cinqueMetri', 'w7v122_rigore_assegnato_', '02 03');
elenco('margineRigore', contesto + 'rigore_assegnato_due_gol_', '08');
elenco('margineRigore', contesto + 'rigore_finale_un_gol_', '05');
elenco('tempoFinito', '', 'period_end_562');
elenco('tempoFinito', contesto + 'fine_periodo_', '02 03 06 07');
elenco('scartoAllaPausa', contesto + 'fine_periodo_un_gol_', '02 04 08');
elenco('scartoAllaPausa', contesto + 'fine_periodo_due_gol_', '02 05');
elenco('panchina', 'w7v102_timeout_', 'pause_001 request_001');
elenco('panchina', contesto + 'timeout_', '02 03 05 08');
elenco('scartoAlTimeout', 'w7v122_timeout_finale_stretto_', '03');
elenco('scartoAlTimeout', contesto + 'timeout_finale_un_gol_', '01 03 06 08 09');
elenco('scartoAlTimeout', contesto + 'timeout_finale_avanti_due_', '04 06 09');

// Frasi che aggiungono il punteggio senza annunciare di nuovo «È dentro!».
elenco('tabellone', azione + 'goal_pareggio_', '01 02 06 16');
elenco('tabellone', azione + 'goal_vantaggio_', '01 03 06 12 14 22');
elenco('tabellone', azione + 'goal_ritardo_ridotto_', '02 05 08 09 13 17 18');
elenco('tabellone', azione + 'goal_massimo_vantaggio_', '02 06 07 12 14');
elenco('tabellone', azione + 'goal_serie_reti_', '01 06 08 09 12 13');
elenco('tabellone', 'w7v122_goal_', 'vantaggio_05 parziale_03');
elenco('tabellone', 'w7v122_', 'pareggio_finale_gol_03 vantaggio_finale_gol_01 vantaggio_finale_gol_04 inseguimento_finale_02');

const gesti = new Set(['shot:polso', 'shot:torsione', 'shot:beduina', 'shot:sciarpa', 'shot:colonnello',
  'shot:schizzo', 'shot:rovesciata', 'shot:palombella', 'shot:generico', 'shot:ravvicinato', 'shot:lontano', 'shot:destro', 'shot:mancino']);
// Il richiamo di gol deve reggere da solo se viene saltato il replay.
elenco('rete', '', 'goal_471 w7v121_goal_bounce w7v121_goal_left');
elenco('rete', 'w7v122_goal_', 'sinistra_01 sinistra_02 superiorita_02 rimbalzo_01 rimbalzo_02');
elenco('rete', azione + 'goal_confermato_', '02 04 07 09 14 15 22 24 25 28 29');
elenco('rete', azione + 'goal_rimbalzo_', '01 02 03 04 06 07 08 09 10');
elenco('rete', azione + 'goal_superiorita_', '01 02 03 04 05 07 09');
const gestoRivisto = new Set(['replay-polso-breve', 'replay-torsione', 'replay-beduina-spalle', 'replay-sciarpa-spalle',
  'replay-colonnello-nuotata', 'replay-schizzo-superficie', 'replay-rovesciata-spalle', 'replay-palombella-altezza']);
const posizioniReplay = new Set(['w7v121_replay_keeper_position', 'w7v122_replay_posizione_01',
  'w7v123_v123_tecnica_portiere_spostato_01', 'w7v123_v123_tecnica_portiere_spostato_02']);
const traiettoria = new Set(['replay-rimbalzo', 'replay-tocco-portiere', 'replay-tocco-difensore']);
const contestoGol = new Set(['goal:pareggio', 'goal:vantaggio', 'goal:riduce', 'goal:massimo', 'goal:parziale',
  'replay-tre-gol', 'replay-quattro-gol', 'replay-cinque-gol', 'goal:superiorita']);

function ruoli(p) {
  if (p.matchEligible === false || p.mode === 'disabled') return [];
  if (p.kind === 'player_name') {
    if (p.event === 'pass' && p.subject?.role === 'receiver') return ['ricevitore'];
    if (p.event === 'shot' && p.subject?.role === 'shooter') return ['tiratore'];
    if (p.event === 'goal' && p.delivery === 'gol' && p.subject?.role === 'shooter') return ['marcatore'];
    return [];
  }
  const gruppi = [...elenchi.get(p.id) || []];
  if (p.speaker === 'play_by_play') {
    if (p.requiredFacts?.includes('goal.confirmed') && isGoalEvent({ type: p.event })) gruppi.push('annuncioGol');
    if ((p.event === 'shot' || p.event === 'shot_beduina' || p.event === 'shot_lob') && gesti.has(p.semanticGroup)) gruppi.push('tiro');
    if (p.event === 'save' && p.semanticGroup === 'save:generica' && !gruppi.includes('vantaggioSalvo')) gruppi.push('intervento');
    if (p.event === 'save' && ['save:presa', 'save:respinta'].includes(p.semanticGroup)) gruppi.push('tecnicaParata');
  }
  if (p.speaker === 'analyst' && p.event === 'replay') {
    if (gestoRivisto.has(p.semanticGroup)) {
      gruppi.push('gestoReplay');
      if (!p.requiredFacts.some(v => v === 'shot.actualCloseRangeOrigin' || v === 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold')) gruppi.push('soloGestoReplay');
    }
    if (p.semanticGroup === 'replay-distanza-breve') gruppi.push('distanzaReplay');
    if (posizioniReplay.has(p.id)) gruppi.push('posizioneReplay');
    if (traiettoria.has(p.semanticGroup)) gruppi.push('voloReplay');
    if (contestoGol.has(p.semanticGroup)) gruppi.push('punteggioReplay');
  }
  return gruppi;
}

const sequenze = [
  ['percorso', 'zona'], ['percorso', 'controllo'], ['lunghezza', 'altraSponda'], ['ricevitore', 'riceve'], ['destinazione', 'ricevitore'],
  ['origine', 'gestoBreve'], ['tiratore', 'tiro'], ['intervento', 'dopoParata'], ['tecnicaParata', 'vantaggioSalvo'], ['rete', 'tabellone'], ['annuncioGol', 'marcatore'],
  ['espulsione', 'pozzetto'], ['controfallo', 'possessoPerso'], ['controfalloBreve', 'perditaAlFischio'], ['fischioFinale', 'ripresaFallo'],
  ['rigore', 'scartoAlRigore'], ['cinqueMetri', 'margineRigore'], ['tempoFinito', 'scartoAllaPausa'], ['panchina', 'scartoAlTimeout'],
  ['soloGestoReplay', 'distanzaReplay'], ['gestoReplay', 'posizioneReplay'],
  ['gestoReplay', 'voloReplay'], ['gestoReplay', 'punteggioReplay'], ['voloReplay', 'punteggioReplay'],
];

// Il testo serve solo a scartare giunzioni che suonano come una ripetizione.
// La verità di ogni affermazione resta esclusivamente nelle guardie dell'evento.
const paroleSensibili = new Map();
for (const parole of [
  'arbitro arbitrale arbitrali', 'giocatore giocatori', 'portiere portieri', 'difensore difensori',
  'palla pallone', 'gol goal', 'rete reti', 'squadra squadre', 'compagno compagni',
  'fischio fischia fischiato', 'tiro tiri tira', 'conclusione conclude concludere',
  'espulsione espulso espelle', 'vantaggio', 'pareggio pareggia', 'parata para parato',
  'periodo periodi', 'timeout', 'pausa', 'possesso', 'rimbalzo rimbalza',
]) {
  const forme = parole.split(' ');
  for (const forma of forme) paroleSensibili.set(forma, forme[0]);
}
function profiloSonoro(p) {
  if (p.kind === 'player_name') return null;
  const parole = p.text.toLowerCase().match(/[a-zàèéìòù]+/g) || [];
  return { incipit: parole.slice(0, 2).join(' '), sensibili: parole.map(v => paroleSensibili.get(v)).filter(Boolean) };
}
function eco(a, b) {
  return a && b && (a.incipit === b.incipit || a.sensibili.some(v => b.sensibili.includes(v)));
}

// L'indice cresce con le registrazioni della partita, mai col numero di coppie.
// Per il collaudo l'iteratore elenca gli stessi abbinamenti selezionabili in diretta.
export function indiceComposizioni(frasi) {
  const perRuolo = new Map(), perFrase = new Map(), profili = new Map();
  for (const p of frasi) {
    const gruppi = ruoli(p);
    if (!gruppi.length) continue;
    perFrase.set(p.id, gruppi);
    profili.set(p.id, profiloSonoro(p));
    for (const gruppo of gruppi) {
      if (!perRuolo.has(gruppo)) perRuolo.set(gruppo, []);
      perRuolo.get(gruppo).push(p);
    }
  }
  return function* alternative(phrase) {
    const gruppi = perFrase.get(phrase.id);
    if (!gruppi) return;
    for (const [prima, dopo] of sequenze) {
      const apre = gruppi.includes(prima);
      if (!apre && !gruppi.includes(dopo)) continue;
      for (const altra of perRuolo.get(apre ? dopo : prima) || []) {
        if (altra.speaker !== phrase.speaker || eco(profili.get(phrase.id), profili.get(altra.id))) continue;
        yield apre ? [phrase, altra] : [altra, phrase];
      }
    }
  };
}

// `accetta` verifica la seconda parte sullo stesso evento congelato usato per la
// prima, inclusi identità, memoria delle clip e durata effettiva dei due MP3.
const maiUsata = () => 0;
export function creaCompositore(frasi) {
  const alternative = indiceComposizioni(frasi);
  return ({ phrase, accetta, random, usi = maiUsata, usiCoppia = maiUsata }) => {
    const perTema = new Map();
    let minimoCoppia = Infinity, minimoPezzo = Infinity;
    for (const coppia of alternative(phrase)) {
      const altra = coppia[0] === phrase ? coppia[1] : coppia[0];
      if (!accetta(altra)) continue;
      const n = usiCoppia(coppia), m = usi(altra);
      if (n > minimoCoppia || n === minimoCoppia && m > minimoPezzo) continue;
      if (n < minimoCoppia || m < minimoPezzo) {
        perTema.clear();
        minimoCoppia = n;
        minimoPezzo = m;
      }
      const tema = altra.semanticGroup || altra.family;
      if (!perTema.has(tema)) perTema.set(tema, []);
      perTema.get(tema).push(coppia);
    }
    if (!perTema.size) return null;
    // Una famiglia con venti registrazioni non deve coprirne una con due.
    const temi = [...perTema.values()];
    const opzioni = temi[Math.floor(random() * temi.length)];
    return opzioni[Math.floor(random() * opzioni.length)];
  };
}
