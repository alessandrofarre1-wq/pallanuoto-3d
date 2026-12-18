// Presentazione visuale del gol (v1.00, Ale: «prima farei l'esultanza e poi farei partire i replay con una regia accattivante»):
// la rete in diretta, poi l'esultanza dal vivo in primo piano (il mondo continua soltanto nella pausa regolamentare del gol) e
// infine il replay a mondo fermo, tre riprese dello stesso gesto con un lampo a ogni stacco. La sigla con il logo copre il
// passaggio dall'esultanza al replay e quello dal replay alla ripresa del gioco.
import { game } from './stato.js';
import { resetInput } from './input.js';
import { attivaRiproduzioneReplay, generazioneReplay, interrompiReplay, richiediSaltoReplay, statoReplay, TEMPI_REPLAY } from './replay.js';
import { aggiornaReplay, indicaAutoreGol, lampoReplay, mostraReplay, nascondiReplay, registraSalto, siglaReplay } from './replay-ui.js';
import { azzeraArchivioReplay, disegnaClipReplay, preparaClipReplay, registraFotogrammaReplay, ripreseReplay, svuotaArchivioReplay, ultimaRegiaReplay } from './grafica/replay.js';
import { disegnaEsultanza, preparaAltaDefinizione, preparaEsultanza } from './grafica/esultanza-vista.js';

// secondi tra l'avvio della sigla e lo stacco che copre (a metà animazione la banda copre tutto lo schermo)
export const SIGLA_REPLAY=0.3;
let generazione=-1, ultimoCampione=null, corrente=null;
registraSalto(richiediSaltoReplay);

export function chiudiPresentazioneReplay(){
  if(corrente?.mostrata||document.body.classList.contains('replay')){ nascondiReplay(); resetInput(); }
  if(corrente) corrente.mostrata=false;
  document.body.classList.remove('replay-attesa-fine');
}

// Per le prove: cosa sta mostrando la regia del gol in questo momento
export function statoPresentazioneReplay(){
  return corrente?{id:corrente.id,clip:!!corrente.clip,esultanza:!!corrente.esultanza,primoPiano:corrente.primoPiano,altaDefinizione:!!corrente.esultanza?.hd,portiere:!!corrente.esultanza?.p.isGK,
    replay:corrente.replay,passo:corrente.passo,mostrata:corrente.mostrata,sigle:corrente.sigle}:null;
}

export function presentaReplay(draw,now){
  if(generazione!==generazioneReplay){
    azzeraArchivioReplay(); generazione=generazioneReplay; ultimoCampione=null; corrente=null;
    chiudiPresentazioneReplay(); preparaAltaDefinizione();
  }
  if(['menu','paused'].includes(game.state)||document.hidden){
    interrompiReplay(); chiudiPresentazioneReplay(); return false;
  }
  const s=statoReplay();
  if(!s||(s.fase==='diretta'&&!s.esultanza)){
    chiudiPresentazioneReplay();
    document.body.classList.toggle('replay-attesa-fine',!!s&&game.state==='over');
    return false;
  }
  if(corrente?.id!==s.id){
    // Una volta sola, allo stacco dell'esultanza: la clip si fissa adesso (l'archivio continuerebbe a scorrere e perderebbe
    // l'inizio dell'azione) e si sceglie il primo piano. Senza archivio recente (prove senza disegno) niente replay.
    const clip=ultimoCampione!==null&&now-ultimoCampione<=120&&preparaClipReplay(s.info);
    corrente={id:s.id,clip,esultanza:null,primoPiano:false,mostrata:false,replay:false,passo:-1,sigle:0};
    resetInput(); mostraReplay(s.info,'gol'); corrente.mostrata=true;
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
    if(corrente.primoPiano){ indicaAutoreGol(s.info,false); lampoReplay(); }
    corrente.esultanza=null; corrente.primoPiano=false;
    return false;
  }
  if(!corrente.clip){ interrompiReplay(); chiudiPresentazioneReplay(); return false; }
  if(!corrente.replay){
    corrente.replay=true; corrente.primoPiano=false; attivaRiproduzioneReplay(); resetInput();
    mostraReplay(s.info,'replay',ripreseReplay());
  }
  if(!(corrente.sigle&2)&&s.eta>=TEMPI_REPLAY.diretta+TEMPI_REPLAY.clip-SIGLA_REPLAY){ corrente.sigle|=2; siglaReplay(); }
  if(disegnaClipReplay(s.progresso,s.info,draw)){
    const r=ultimaRegiaReplay();
    if(r&&r.passo!==corrente.passo){ if(corrente.passo>=0) lampoReplay(); corrente.passo=r.passo; }
    aggiornaReplay(s.progresso,r);
    return true;
  }
  interrompiReplay(); chiudiPresentazioneReplay(); return false;
}

export function registraDirettaReplay(dt,now,disegnato){
  if(!disegnato||!(['play','stop'].includes(game.state)||(game.state==='over'&&statoReplay()?.fase==='diretta'))||game.rigoriFinali) return;
  // Le simulazioni senza GPU non sono filmati: un buco non deve unire due azioni (la clip già fissata resta).
  if(ultimoCampione!==null&&(now-ultimoCampione>120||now<ultimoCampione)) svuotaArchivioReplay();
  ultimoCampione=now;
  registraFotogrammaReplay(dt);
}
