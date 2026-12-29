import { emettiSegnale } from './telecronaca/segnali.js';
// Regia del replay: osserva il gol, senza cambiare tiri, probabilità o cronometri.
import { ball, game, teams } from './stato.js';
import { firmaDelGol, rilascioDelMarcatore } from './replay-firme.js';

// Il fermo regolamentare resta 2,6 s. Quando sono disponibili le immagini,
// la durata prevista di 7 s lascia posto alla durata effettiva del montaggio.
export const TEMPI_REPLAY=Object.freeze({gol:0.6,diretta:2.4,clip:7.0,attesaGol:2.6});
let sessione=null, progressivo=0, salto=false;
// v2.47 (Ale 9/12: «Va bene tutto»): quanto replay dopo un gol lo sceglie chi gioca, in Opzioni. completo: le tre riprese e a volte la panchina; breve: una ripresa sola, dalla linea
// di tiro; spento: solo l'esultanza dal vivo. Gli highlights di fine tempo restano in tutti e tre i casi.
const MISURE_REPLAY=['completo','breve','spento'];
let misura=MISURE_REPLAY[0];
export const misuraReplay=()=>misura;
export function impostaMisuraReplay(v){ misura=MISURE_REPLAY.includes(v)?v:MISURE_REPLAY[0]; }
export let generazioneReplay=0;

export function registraTiroReplay(p,{tipo,distanza,rigore=false}={}){
  ball.tiroReplay=Object.freeze({uid:p.uid,numero:p.num,nome:p.name,squadra:p.team.short,
    dir:p.team.dir,tipo:tipo||'shot',distanza,rigore,tiroX:p.x,tiroZ:p.z});
}

// Il punteggio è già aggiornato da goalScored. Un +1 nel finale è un vantaggio, anche se resta tempo per pareggiare.
const ULTIMI_SECONDI = 30;
function contestoDelGol(scarto, finaleStretto) {
  if (scarto === 0) return 'pareggio';
  if (scarto === 1 && finaleStretto) return 'decisivo';
  if (scarto >= 4) return 'ampioVantaggio';
  return 'ordinario';
}

export function datiGolReplay(t,motivoLiberatoria=null){
  const s=ball.shooter,tiro=ball.tiroReplay;
  const secondi=game.clock, avversaria=teams[1-t.idx], finaleStretto=game.period===4 && secondi<=ULTIMI_SECONDI;
  const contestoGol=contestoDelGol(t.score-avversaria.score,finaleStretto);
  const reagiscePortiere=finaleStretto && (contestoGol==='decisivo' || contestoGol==='pareggio');
  const gk=reagiscePortiere && t.players.find(p=>p.isGK && !p.excluded && !p.uscendo);
  const portiere=gk ? Object.freeze({uid:gk.uid,numero:gk.num,nome:gk.name,squadra:t.short}) : null;
  const valido=rilascioDelMarcatore(ball,t);
  return Object.freeze({squadra:t.short,avversaria:avversaria.short,secondi,contestoGol,emozioneGol:motivoLiberatoria?'liberatoria':null,motivoLiberatoria,
    portiere,numeroGol:t.score+avversaria.score,
    finePeriodo:game.clock<=0,periodo:game.period,casa:teams[0].short,ospite:teams[1].short,punteggio:`${teams[0].score} – ${teams[1].score}`,
    uid:valido?tiro.uid:s?.team===t?s.uid:null,
    numero:valido?tiro.numero:s?.team===t?s.num:null,
    nome:valido?tiro.nome:s?.team===t?s.name:'',
    firma:firmaDelGol(ball,t),
    dir:t.dir,tiroX:valido?tiro.tiroX:ball.x-t.dir*4,tiroZ:valido?tiro.tiroZ:ball.z,
    xGol:ball.x,zGol:ball.z});
}

export function segnalaGolReplay(info,riprendi){
  sessione={id:++progressivo,info,riprendi,consumato:false,attiva:false,eta:0,azione:TEMPI_REPLAY.clip,panchina:0}; salto=false;
}

// La maglia può passare a una riserva durante il fermo. L'uid da solo identifica il posto in acqua.
export function stessaIdentitaGol(p, identita) {
  return !!identita && p.uid===identita.uid && p.num===identita.numero &&
    p.name===identita.nome && p.team.short===identita.squadra;
}

// Un solo primo piano dal vivo. Sul pareggio a dieci secondi o meno si cerca la reazione del proprio portiere.
export function soggettoEsultanza(info, marcatore, portiere) {
  const pariAlloScadere = info.periodo===4 && info.secondi<=10 && info.contestoGol==='pareggio';
  return pariAlloScadere ? portiere || marcatore : marcatore || portiere;
}

// Solo durante il fermo di questo preciso gol. Il risultato fotografato al gol sopravvive anche nel replay.
export function infoGolInDiretta() {
  if (game.state!=='stop' || !sessione || sessione.consumato || sessione.riprendi!==game.after) return null;
  return sessione.info;
}

export function avanzaTempoReplay(dt){
  if(sessione&&!sessione.consumato&&!['menu','paused'].includes(game.state)) sessione.eta+=dt;
}

export function statoReplay(){
  if(!sessione||sessione.consumato) return null;
  if(game.state==='paused') return null;
  const normale=game.after===sessione.riprendi&&game.state==='stop';
  const sirena=sessione.info.finePeriodo&&['stop','countdown','over'].includes(game.state);
  if(game.rigoriFinali||(!normale&&!sirena)){
    sessione=null; salto=false; return null;
  }
  const eta=sessione.eta, diretta=eta<TEMPI_REPLAY.diretta;
  // esultanza: la parte della diretta in cui la regia mostra il marcatore (e si può già saltare tutto)
  const tempoClip=Math.max(0,eta-TEMPI_REPLAY.diretta);
  const totale=sessione.azione+sessione.panchina;
  return {id:sessione.id,info:sessione.info,eta,fase:diretta?'diretta':'replay',esultanza:diretta&&eta>=TEMPI_REPLAY.gol,
    durataClip:totale,progresso:totale>0?Math.min(1,tempoClip/totale):0,
    progressoAzione:sessione.azione>0?Math.min(1,tempoClip/sessione.azione):0,
    reazionePanchina:sessione.panchina>0&&tempoClip>=sessione.azione?Math.min(1,(tempoClip-sessione.azione)/sessione.panchina):null};
}

// Lettura senza effetti collaterali per gli osservatori: statoReplay(), usato
// dalla regia, può eliminare una sessione diventata invalida. La telecronaca
// deve soltanto sapere se le immagini sono realmente in riproduzione.
export function osservaReplay(){
  if(!sessione||sessione.consumato||game.state==='paused')return null;
  const normale=game.after===sessione.riprendi&&game.state==='stop';
  const sirena=sessione.info.finePeriodo&&['stop','countdown','over'].includes(game.state);
  if(game.rigoriFinali||(!normale&&!sirena))return null;
  const eta=sessione.eta,diretta=eta<TEMPI_REPLAY.diretta;
  return {id:sessione.id,fase:diretta?'diretta':'replay',esultanza:diretta&&eta>=TEMPI_REPLAY.gol,
    remainingMs:Math.max(0,(TEMPI_REPLAY.diretta+sessione.azione+sessione.panchina-eta)*1000)};
}

export function interrompiReplay(){ if(sessione) sessione.consumato=true; salto=false; }
export function richiediSaltoReplay(){
  const s=statoReplay();
  if(!salto&&s&&(s.fase==='replay'||s.esultanza)){salto=true;emettiSegnale('user_replay_skip');}
}
export function impostaDurataReplay(azione,panchina){
  if(sessione&&!sessione.consumato){ sessione.azione=azione; sessione.panchina=panchina; }
}
export function attivaRiproduzioneReplay(){
  if(sessione&&!sessione.consumato) sessione.attiva=true;
}
// Il tempo aggiuntivo appartiene soltanto al filmato: nessun recupero, cambio,
// esclusione o cronometro avanza durante la sua riproduzione.
export function trattieniMondoReplay(){ return !!sessione?.attiva&&statoReplay()?.fase==='replay'; }

// Salta solo il resto dell'attesa del gol: la callback originale prepara la
// rimessa UNA volta e rimangono gli 1,2 s di ripresa. Recupero e cambi avanzano
// degli stessi secondi non giocati; nessun comando premuto viene conservato.
// Durante l'esultanza il mondo non è fermo: si salta comunque solo l'attesa rimasta.
export function eseguiSaltoReplay(avanza){
  const automatico=sessione?.attiva&&sessione.eta>=TEMPI_REPLAY.diretta+sessione.azione+sessione.panchina;
  if(!salto&&!automatico) return 0;
  salto=false;
  const s=sessione;
  if(!s||s.consumato) return 0;
  s.consumato=true;
  if(game.state!=='stop'||game.after!==s.riprendi) return 0;
  let tempo=0;
  for(let i=0;i<180&&game.state==='stop'&&game.after===s.riprendi;i++){
    const dt=Math.min(1/60,Math.max(0,game.timer));
    if(!dt) break;
    avanza(dt); tempo+=dt;
  }
  return tempo;
}

export function azzeraReplay(){ sessione=null; salto=false; ball.tiroReplay=null; generazioneReplay++; }
