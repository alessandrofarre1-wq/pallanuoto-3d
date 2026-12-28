// REGIA DEGLI HIGHLIGHTS (v1.59). Due lavori: durante la partita osserva i tiri e mette da parte le immagini dei gol, delle parate più
// difficili, dei pali e dei tiri fuori di poco; a fine tempo le monta, una ripresa per azione, con la fascia del replay e la voce
// della telecronaca. Legge soltanto: palla, portieri e cronometri non ne risentono.
import { attendiFineBattuta, attendiVoceHighlight } from './telecronaca/voce-intervallo.js';
import { ball, game, teams } from './stato.js';
import { HL } from './costanti.js';
import { ascoltatori } from './cronaca.js';
import { resetInput } from './input.js';
import { emettiSegnale } from './telecronaca/segnali.js';
import { snapshotPlayer, snapshotShot } from './telecronaca/contesto.js';
import { aggiornaReplay, mostraReplay, nascondiReplay, siglaReplay, staccoHighlights } from './replay-ui.js';
import { HIGHLIGHTS, aggiungiHighlight, azzeraHighlights, chiudiHighlights, elencoHighlights, meritaHighlight, registraLiberatore, scartaHighlight, scartoDallaPorta, sequenzaHighlights, valutaAzione } from './highlights.js';
import { votoTesto } from './voto.js';
import { avanzaDepositoReplay, depositaClipReplay, disegnaClipReplay, istanteSchermoReplay, liberaDepositoReplay, preparaClipReplay, richiamaDepositoReplay, ripreseReplay, tempoArchivioReplay, ultimaRegiaReplay } from './grafica/replay.js';

registraLiberatore(a=>liberaDepositoReplay(a.clip));

// ---------- osservazione ----------
// Le immagini si fissano poco dopo l'esito (così si vedono anche la respinta e la reazione), quando l'archivio le contiene ancora.
const DOPO=0.68, STESSA_AZIONE=2.4, DOPPIA=2.6;
const ESITO={ gol:'GOL', parata:'PARATA', doppia:'DOPPIA PARATA', dueMani:'PARATA A DUE MANI', rigore:'RIGORE PARATO', rigoreDueMani:'RIGORE PARATO A DUE MANI', palo:'PALO', traversa:'TRAVERSA', quasi:'FUORI DI POCO' };
let tiroVisto=null, tiro=null, attesa=null, legno=null, confermati=new WeakSet(), ultimaParata=null, prima={x:0,y:0,z:0};

export function azzeraOsservatoreHighlights(){
  azzeraHighlights(); tiroVisto=null; tiro=null; attesa=null; legno=null; ultimaParata=null; confermati=new WeakSet();
}
// Il legno e l'esito della parata li decide la partita: qui si ascoltano gli stessi annunci del tabellone.
ascoltatori.push((tipo,_testo,n)=>{
  if(tipo==='legno') legno=n?.titolo==='Traversa!'?'traversa':'palo';
  else if(tipo==='parata'&&n?.extra?.esitoConfermato&&ball.contattoPortiere){
    const c=ball.contattoPortiere; confermati.add(c);
    if(attesa?.contatto===c) attesa.confermata=true;
    for(const a of elencoHighlights()) if(a.contatto===c) a.confermata=true;
  }
});

// Fotografia della gara nel momento dell'azione: resta giusta anche se poi il punteggio cambia
function gara(){
  return {periodo:game.period,secondi:Math.max(0,game.clock),scarto:teams[0].score-teams[1].score,
    casa:teams[0].short,ospite:teams[1].short,punteggio:`${teams[0].score} – ${teams[1].score}`};
}
const didascalia=(g,p,squadra,esito)=>({squadra,numero:p.num??p.numero,nome:p.name??p.nome,esito,casa:g.casa,ospite:g.ospite,punteggio:g.punteggio,
  quando:`${g.periodo}° tempo ${Math.floor(Math.ceil(g.secondi)/60)}:${String(Math.ceil(g.secondi)%60).padStart(2,'0')}`});

function nuovoTiro(t){
  const r=ball.tiroReplay, chi=ball.shooter, gk=chi&&teams[1-chi.team.idx].players.find(p=>p.isGK&&!p.excluded);
  tiroVisto=r; tiro=null;
  if(!chi||chi.uid!==r.uid||!ball.daTiro) return;
  tiro={replay:r,chi,gk,gkZ:gk?.z??0,t:t-(ball.state==='flight'?ball.flightT||0:0),chiuso:false,contatto:null,
    voce:{tiratore:snapshotPlayer(chi),tiro:snapshotShot(ball)},
    camera:{uid:r.uid,numero:r.numero,nome:r.nome,squadra:r.squadra,dir:r.dir,tiroX:r.tiroX,tiroZ:r.tiroZ}};
}
function esito(tipo,t,extra={}){
  const g=gara(), fatti={tipo,...g,distanza:tiro.replay.distanza,rigore:tiro.replay.rigore,...extra.fatti};
  const p=extra.chi||tiro.chi, sigla=tipo==='parata'?(fatti.rigore?fatti.dueMani?'rigoreDueMani':'rigore':fatti.dueMani?'dueMani':fatti.doppia?'doppia':'parata'):tipo;
  const nuovo={t,fatti,contatto:extra.contatto||null,confermata:tipo!=='parata'||confermati.has(extra.contatto),
    info:{...tiro.camera,esito:t},fascia:didascalia(g,p,p.team.short,ESITO[sigla]),
    voce:{...tiro.voce,portiere:tipo==='parata'?snapshotPlayer(p):null}};
  // Il palo dopo la mano del portiere è ancora la stessa parata: si tiene il momento che vale di più
  if(!attesa||attesa.fatti.tipo!=='parata'||tipo==='parata') attesa=nuovo;
}

function fissa(){
  const a=attesa; attesa=null;
  if(!meritaHighlight(a.fatti)||!preparaClipReplay(a.info)) return;
  const clip=depositaClipReplay();
  if(!clip) return;
  const h=aggiungiHighlight({fatti:a.fatti,info:a.info,clip,confermata:a.confermata});
  if(h) Object.assign(h,{contatto:a.contatto,fascia:a.fascia,voce:a.voce,t:a.t});
}

// Una volta per fotogramma registrato
export function osservaPerHighlights(){
  const t=tempoArchivioReplay();
  avanzaDepositoReplay();
  if(ball.tiroReplay&&ball.tiroReplay!==tiroVisto) nuovoTiro(t);
  if(tiro&&!tiro.chiuso&&!ball.inRete){
    const c=ball.contattoPortiere;
    if(c&&c!==tiro.contatto&&tiro.gk){
      tiro.contatto=c;
      const quando=t-Math.max(0,game.time-c.t), doppia=!!ultimaParata&&ultimaParata.gk===tiro.gk&&quando-ultimaParata.t<DOPPIA;
      const fatti={doppia,velocita:c.velocita,volo:quando-tiro.t,tuffo:Math.abs(c.punto[2]-tiro.gkZ),
        altezza:c.punto[1],laterale:Math.abs(c.punto[2]),dueMani:!!c.dueMani,trattenuta:ball.state==='held'&&ball.holder===tiro.gk};
      esito('parata',quando,{chi:tiro.gk,contatto:c,fatti});
      // v1.82: quanto vale questa parata, per l'esultanza del portiere (grafica/esultanza-portiere.js)
      tiro.gk.grandeParata={t:c.t,contatto:c,valore:valutaAzione({tipo:'parata',...gara(),rigore:tiro.replay.rigore,...fatti})};
      ultimaParata={gk:tiro.gk,t:quando};
    }
    if(legno){ esito(legno,t,{fatti:{velocita:Math.hypot(ball.vx,ball.vy,ball.vz)}}); tiro.legno=true; tiro.chiuso=!!tiro.contatto; }
    // La palla ha appena superato la linea di fondo fuori dai pali, senza deviazioni
    const oltre=ball.x*tiro.replay.dir, era=prima.x*tiro.replay.dir;
    if(era<HL&&oltre>=HL&&oltre-era<3){
      const u=(HL-era)/(oltre-era), scarto=scartoDallaPorta(prima.y+(ball.y-prima.y)*u,prima.z+(ball.z-prima.z)*u);
      tiro.chiuso=true;
      if(scarto!==null&&!tiro.contatto&&!tiro.legno&&!ball.toccoDifesa) esito('quasi',t,{fatti:{scartoPorta:scarto,velocita:Math.hypot(ball.vx,ball.vy,ball.vz)}});
    }
  }
  legno=null; prima.x=ball.x; prima.y=ball.y; prima.z=ball.z;
  if(attesa&&t-attesa.t>=DOPO) fissa();
}

// Chiamata dalla regia del gol appena la sua clip è fissata: le immagini sono le stesse del replay.
export function depositaGolHighlights(info){
  const t=tempoArchivioReplay(), suo=tiro&&tiro.chi.uid===info.uid?tiro:null;
  // Una parata o un palo che finiscono subito in gol si rivedono già nell'azione del gol
  attesa=null;
  for(const a of elencoHighlights()) if(a.fatti.tipo!=='gol'&&a.periodo===info.periodo&&t-a.t<STESSA_AZIONE&&a.info.dir===info.dir) scartaHighlight(a);
  const g=gara(), scarto=(info.squadra===g.casa?1:-1)*g.scarto;
  const fatti={...g,tipo:'gol',periodo:info.periodo,secondi:info.secondi,contesto:info.contestoGol,scartoDopo:scarto,firma:info.firma,
    distanza:suo?.replay.distanza,palombella:!!ball.lob,legno:!!suo?.legno};
  if(!meritaHighlight(fatti)) return;
  const clip=depositaClipReplay();
  if(!clip) return;
  const h=aggiungiHighlight({fatti,info,clip});
  if(h) Object.assign(h,{t,fascia:{...didascalia({...g,periodo:info.periodo,secondi:info.secondi,punteggio:info.punteggio},{num:info.numero,name:info.nome},info.squadra,
    info.firma&&info.firma!=='GOL'?`GOL · ${info.firma}`:ESITO.gol)},voce:{tiratore:suo?.voce.tiratore||null,portiere:null,tiro:snapshotShot(ball)}});
  tiro=null;
}

// ---------- riproduzione ----------
// Un'inquadratura per azione, scelta sul tipo. A fine partita cambia: le stesse azioni sono già passate nell'intervallo.
const VISTE=Object.freeze({
  tempo:Object.freeze({gol:'bordo',parata:'porta',palo:'porta',traversa:'porta',quasi:'bordo'}),
  partita:Object.freeze({gol:'porta',parata:'bordo',palo:'bordo',traversa:'bordo',quasi:'porta'}),
});
let aSchermo=null;

const PREMIO='Migliore in acqua';
const premiata=(q,i)=>!!q.premio&&i===q.azioni.length-1;

function prossima(q){
  while(++q.indice<q.azioni.length){
    const a=q.azioni[q.indice], info={...a.info,vista:VISTE[q.tipo][a.fatti.tipo]};
    if(!a.clip.valida||!richiamaDepositoReplay(a.clip,info)) continue;
    const R=ripreseReplay()[0], e=a.clip.eventi;
    aSchermo={idVoce:`${q.id}:${q.indice}`,inizio:q.eta,durata:R.secondi,info,tagliato:false,tiro:istanteSchermoReplay(e.rilascio),esito:istanteSchermoReplay(e.gol),detto:0};
    // v1.67: l'ultima azione della partita è il premio del migliore in acqua, con il suo voto
    mostraReplay(premiata(q,q.indice)?{...a.fascia,badge:'MIGLIORE IN ACQUA',esito:`${a.fascia.esito} · VOTO ${votoTesto(q.premio.voto)}`}:a.fascia,'highlights',q.azioni.map((_,i)=>({inizio:i/q.azioni.length})));
    return true;
  }
  return false;
}
function fine(){ aSchermo=null; chiudiHighlights(); nascondiReplay(); resetInput(); }

// La voce segue le immagini: chi tira o come tira prima, l'esito quando si vede.
function racconta(q,t){
  const s=aSchermo, a=q.azioni[q.indice];
  const parla=momento=>emettiSegnale('highlight',{id:s.idVoce,momento,ultimo:q.indice===q.azioni.length-1,
    tipo:a.fatti.tipo,fatti:a.fatti,...a.voce,anticipo:Math.max(0,s.esito-t)*1000});
  if(s.detto<1&&t>=s.tiro-0.55){ s.detto=1; parla('tiro'); }
  if(s.detto<2&&t>=s.esito-0.05){ s.detto=2; parla('esito'); }
}

export function presentaHighlights(draw){
  const q=sequenzaHighlights();
  if(!q) return false;
  if(q.salta){ fine(); return false; }
  if(!q.avviata){      // prima immagine: la sigla copre lo stacco dalla diretta
    q.avviata=true; aSchermo=null; resetInput();
    siglaReplay(premiata(q,0)?PREMIO:q.tipo==='partita'?'Highlights della partita':`Highlights ${q.periodo}° tempo`);
  }
  if(!aSchermo){
    if(q.eta<HIGHLIGHTS.sigla) return false;
    if(!prossima(q)){ fine(); return false; }
  }
  let t=q.eta-aSchermo.inizio;
  const ultima=q.indice>=q.azioni.length-1, premio=premiata(q,q.indice+1);      // la sigla annuncia il premio e chiude il filmato
  // L'ultima ripresa continua fino all'ultimo fotogramma. Quando la voce
  // conclude parte la sigla, che copre lo stacco verso le statistiche.
  const alloStacco=t>=aSchermo.durata-(ultima||premio?HIGHLIGHTS.sigla:HIGHLIGHTS.stacco/2);
  if(!aSchermo.tagliato&&alloStacco){
    if(ultima) racconta(q,t);
    // Prima l'esito, anche se cade nell'ultimo fotogramma. L'MP3 può
    // essere pronto al pump successivo o attendere la cache e la decodifica.
    if(!ultima || (aSchermo.detto===2 && !attendiVoceHighlight(aSchermo.idVoce) && !attendiFineBattuta(aSchermo))){
      aSchermo.tagliato=true;
      if(ultima) aSchermo.fine=t+HIGHLIGHTS.sigla;
      if(ultima||premio) siglaReplay(premio?PREMIO:''); else staccoHighlights();
    }
  }
  if(aSchermo.tagliato && t>=(aSchermo.fine??aSchermo.durata) && !(ultima&&attendiFineBattuta(q))){
    if(!prossima(q)){ fine(); return false; } t=0;
  }
  racconta(q,t);
  const k=Math.min(1,t/aSchermo.durata);
  if(!disegnaClipReplay(k,aSchermo.info,draw)){ fine(); return false; }
  aggiornaReplay((q.indice+k)/q.azioni.length,{...ultimaRegiaReplay(),passo:q.indice,riprese:q.azioni.length,etichetta:q.azioni[q.indice].fascia.quando});
  return true;
}
