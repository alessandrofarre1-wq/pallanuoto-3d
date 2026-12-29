// Presentazione visuale del gol (v1.00, Ale: «prima farei l'esultanza e poi farei partire i replay con una regia accattivante»):
// la rete in diretta, poi l'esultanza dal vivo in primo piano (il mondo continua soltanto nella pausa regolamentare del gol) e
// infine il replay a mondo fermo, fino a tre riprese del gesto con stacchi netti. La sigla con il logo copre il
// passaggio dall'esultanza al replay e quello dal replay alla ripresa del gioco.
import { game } from './stato.js';
import { resetInput } from './input.js';
import { attivaRiproduzioneReplay, impostaDurataReplay, generazioneReplay, interrompiReplay, misuraReplay, richiediSaltoReplay, statoReplay, TEMPI_REPLAY } from './replay.js';
import { aggiornaReplay, indicaAutoreGol, mostraReplay, nascondiReplay, registraSalto, siglaReplay } from './replay-ui.js';
import { azzeraArchivioReplay, disegnaClipReplay, preparaClipReplay, registraFotogrammaReplay, ripreseReplay, svuotaArchivioReplay, ultimaRegiaReplay } from './grafica/replay.js';
import { disegnaEsultanza, preparaAltaDefinizione, preparaEsultanza } from './grafica/esultanza-vista.js';
import { preparaReazionePanchina, disegnaReazionePanchina } from './grafica/panchina-replay.js';
import { saltaHighlights } from './highlights.js';
import { azzeraOsservatoreHighlights, depositaGolHighlights, osservaPerHighlights } from './highlights-regia.js';

// secondi tra l'avvio della sigla e lo stacco che copre (a metà animazione la banda copre tutto lo schermo)
export const SIGLA_REPLAY=0.3;
const REAZIONE_PANCHINA=1.35;
let generazione=-1, ultimoCampione=null, corrente=null;
// v1.59: lo stesso tasto Salta chiude gli highlights di fine tempo, se sono loro a schermo
registraSalto(()=>{ if(!saltaHighlights()) richiediSaltoReplay(); });

export function chiudiPresentazioneReplay(){
  if(corrente?.mostrata||document.body.classList.contains('replay')){ nascondiReplay(); resetInput(); }
  if(corrente) corrente.mostrata=false;
  document.body.classList.remove('replay-attesa-fine');
}

// Per le prove: cosa sta mostrando la regia del gol in questo momento
export function statoPresentazioneReplay(){
  return corrente?{id:corrente.id,clip:!!corrente.clip,esultanza:!!corrente.esultanza,primoPiano:corrente.primoPiano,altaDefinizione:!!corrente.esultanza?.hd,portiere:!!corrente.esultanza?.p.isGK,
    replay:corrente.replay,panchina:!!corrente.sullaPanchina,reazionePanchina:corrente.panca?(corrente.panca.evento.intensa?'piena':'tranquilla'):null,passo:corrente.passo,mostrata:corrente.mostrata,sigle:corrente.sigle}:null;
}

// Subito dopo la rete è già nota la durata delle immagini disponibili:
// anche la telecronaca può scegliere un intervento che arrivi alla fine.
// v1.55 (Ale: «nei replay la panchina è stata aggiunta? A volte può essere una variazione»): oltre al finale punto a punto (sempre),
// circa un gol su tre chiude con la panchina di chi ha segnato. La scelta viene dal gol stesso (numero del gol, tempo e cronometro),
// così non consuma i numeri casuali della grafica e la stessa partita dà sempre gli stessi replay.
export function panchinaVariata(info){
  let h=Math.imul(info.numeroGol|0,0x9E3779B1)^Math.imul(info.periodo|0,0x85EBCA6B)^Math.imul(Math.round((info.secondi||0)*10),0xC2B2AE35);
  h=Math.imul(h^(h>>>16),0x45D9F3B); h=Math.imul(h^(h>>>16),0x45D9F3B); h^=h>>>16;
  return (h>>>0)%3===0;
}
function montaRiprese(info){
  const riprese=ripreseReplay(), durata=riprese.reduce((somma,r)=>somma+r.secondi,0);
  const decisivo=info.periodo===4&&info.secondi<=30&&['pareggio','decisivo'].includes(info.contestoGol);
  // nella variazione il primo piano usa l'esultanza piena delle riserve, come nel finale (grafica/panchina-replay.js)
  corrente.panca=!corrente.info.vista&&(decisivo||panchinaVariata(info))&&preparaReazionePanchina(info,!decisivo);
  const coda=corrente.panca?REAZIONE_PANCHINA:0, quota=durata/(durata+coda);
  corrente.viste=riprese.map(r=>({...r,inizio:r.inizio*quota,fine:r.fine*quota}));
  if(corrente.panca)corrente.viste.push({inizio:quota,fine:1,etichetta:'Panchina '+info.squadra});
  impostaDurataReplay(durata,coda);
}

export function presentaReplay(draw,now){
  if(generazione!==generazioneReplay){
    azzeraArchivioReplay(); azzeraOsservatoreHighlights(); generazione=generazioneReplay; ultimoCampione=null; corrente=null;
    chiudiPresentazioneReplay(); preparaAltaDefinizione();
  }
  if(['menu','paused'].includes(game.state)||document.hidden){
    interrompiReplay(); chiudiPresentazioneReplay(); return false;
  }
  let s=statoReplay();
  if(!s||(s.fase==='diretta'&&!s.esultanza)){
    chiudiPresentazioneReplay();
    document.body.classList.toggle('replay-attesa-fine',!!s&&game.state==='over');
    return false;
  }
  if(corrente?.id!==s.id){
    // Una volta sola, allo stacco dell'esultanza: la clip si fissa adesso (l'archivio continuerebbe a scorrere e perderebbe
    // l'inizio dell'azione) e si sceglie il primo piano. Senza archivio recente (prove senza disegno) niente replay.
    // v2.47: quello breve è una ripresa sola (vista), come un'azione degli highlights; spento, le immagini servono solo a loro
    const quanto=misuraReplay(), info=quanto==='breve'?{...s.info,vista:'linea'}:s.info;
    const clip=ultimoCampione!==null&&now-ultimoCampione<=120&&preparaClipReplay(info);
    corrente={id:s.id,info,clip:clip&&quanto!=='spento',esultanza:null,primoPiano:false,mostrata:false,replay:false,passo:-1,sigle:0};
    resetInput(); mostraReplay(s.info,'gol'); corrente.mostrata=true;
    if(corrente.clip) montaRiprese(s.info); else impostaDurataReplay(0,0);
    if(clip) depositaGolHighlights(s.info);
    s=statoReplay();
    if(s.fase==='diretta') corrente.esultanza=preparaEsultanza(s.info);
  }
  if(s.fase==='diretta'){
    if(corrente.clip&&!(corrente.sigle&1)&&s.eta>=TEMPI_REPLAY.diretta-SIGLA_REPLAY){ corrente.sigle|=1; siglaReplay(); }
    const k=(s.eta-TEMPI_REPLAY.gol)/(TEMPI_REPLAY.diretta-TEMPI_REPLAY.gol);
    if(corrente.esultanza&&disegnaEsultanza(corrente.esultanza,k,draw)){
      if(!corrente.primoPiano && corrente.esultanza.p.isGK) indicaAutoreGol(s.info,true);
      corrente.primoPiano=true; return true;
    }
    // Il soggetto è uscito durante la ripresa: si torna alla diretta TV.
    if(corrente.primoPiano)indicaAutoreGol(s.info,false);
    corrente.esultanza=null; corrente.primoPiano=false;
    return false;
  }
  if(!corrente.clip){ interrompiReplay(); chiudiPresentazioneReplay(); return false; }
  if(!corrente.replay){
    corrente.replay=true; corrente.primoPiano=false; resetInput();
    attivaRiproduzioneReplay();
    mostraReplay(s.info,'replay',corrente.viste);
  }
  if(!(corrente.sigle&2)&&s.eta>=TEMPI_REPLAY.diretta+s.durataClip-SIGLA_REPLAY){ corrente.sigle|=2; siglaReplay(); }
  if(s.reazionePanchina!==null){
    if(!corrente.sullaPanchina)indicaAutoreGol(s.info,true);
    corrente.sullaPanchina=true; corrente.passo=corrente.viste.length-1;
    aggiornaReplay(s.progresso,{passo:corrente.passo,riprese:corrente.viste.length,etichetta:corrente.viste.at(-1).etichetta});
    if(disegnaReazionePanchina(corrente.panca,s.reazionePanchina,draw))return true;
  }else if(disegnaClipReplay(s.progressoAzione,corrente.info,draw)){
    const r=ultimaRegiaReplay();
    if(r){ corrente.passo=r.passo; r.riprese=corrente.viste.length; }
    aggiornaReplay(s.progresso,r);
    return true;
  }
  interrompiReplay(); chiudiPresentazioneReplay(); return false;
}

export function registraDirettaReplay(dt,now,disegnato){
  if(!disegnato||!(['play','stop'].includes(game.state)||(game.state==='over'&&statoReplay()?.fase==='diretta'))||game.rigoriFinali||game.sfida) return;
  // Le simulazioni senza GPU non sono filmati: un buco non deve unire due azioni (la clip già fissata resta).
  if(ultimoCampione!==null&&(now-ultimoCampione>120||now<ultimoCampione)) svuotaArchivioReplay();
  ultimoCampione=now;
  registraFotogrammaReplay(dt);
  osservaPerHighlights();
}
