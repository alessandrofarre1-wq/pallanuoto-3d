// ================= LE SFIDE DEL TRAINING CENTER IN CAMPO (v1.71) =================
// Ogni sfida è il gioco vero: stesse regole, stessi avversari, stessi comandi della partita. Qui si mettono gli atleti al posto di
// partenza, si dà la palla e poi si guarda soltanto com'è finita (gol, palla persa, tempo scaduto); dopo l'esito si ricomincia da capo.
// - Rigori e In porta usano la serie finale dei tornei (rigoriFinali.js) con una squadra sola che tira.
// - Finta e tiro: uno contro il portiere, gli altri restano fermi a metà vasca (game.sfida.fermi, partita.js).
// - Uomo in più, Controfuga e Ultimo attacco: tutti in acqua, con i cronometri veri.
// Fuori dal training center game.sfida è null e niente di questo file si attiva. Posti e tempi: ALLENAMENTO (taratura.js); elenco,
// stelle e record: allenamento.js.
import { portiereAbbocca, trovaSfida } from './allenamento.js';
import { sirena, whistle } from './audio.js';
import { azzeraGara } from './azzera-gara.js';
import { SHOT_CLOCK, clamp } from './costanti.js';
import { annuncia, svuota } from './cronaca.js';
import { chiudiEmergenza } from './emergenza-boa.js';
import { tiroInCorsoAllaSirena } from './fisica.js';
import { aggiornaGiocoFermo } from './gioco-fermo.js';
import { CONTRO, manUp, markTarget } from './ia.js';
import { puntoPozzetto } from './pozzetto.js';
import { deadBall, giveBall, riallineaRiferimenti, schieraTimeout } from './regole.js';
import { interrompiReplay } from './replay.js';
import { chiudiArcade } from './rigore-arcade.js';
import { creaSerieAllenamento } from './rigoriFinali.js';
import { schemaSquadra } from './schemi.js';
import { allPlayers, ball, game, goalX, setCtrl, teams } from './stato.js';
import { annullaAzione } from './statistiche.js';
import { ALLENAMENTO as A } from './taratura.js';
import { postiUomoDi } from './uomo-in-piu.js';

let allaFine=()=>{};
/** allenamento-vista.js: che cosa mostrare quando la sfida è finita (riceve la sfida con i punti). */
export const quandoFinisce=f=>{ allaFine=f; };

const inCampo=t=>t.players.filter(p=>!p.isGK);
const migliori=t=>inCampo(t).sort((a,b)=>b.st.sht-a.st.sht||a.num-b.num).slice(0,A.tiratori);
function metti(p,[metri,lato],versoPorta=true){
  const t=teams[0], x=goalX(t)-t.dir*metri, fx=versoPorta?t.dir:-t.dir;
  Object.assign(p,{ x, z:lato*t.dir, vx:0, vz:0, fx, fz:0, lagX:x, lagZ:lato*t.dir });
}
const portieri=()=>{ const [t,o]=teams; metti(t.players[0],[24.3,0]); metti(o.players[0],[.7,0],false); };
// tutti da capo: energia, falli, gesti, consegne. Il tempo di gioco va avanti, così nessun conto lasciato a metà vale ancora.
function sgombra(){
  chiudiArcade(); interrompiReplay(); annullaAzione(); svuota();      // anche la scritta «GOL!» del tentativo di prima
  azzeraGara();
  for(const t of teams){ t.timeouts=0; chiudiEmergenza(t); }
  for(const p of allPlayers) if(p.tentativoPortiere) p.tentativoPortiere.attiva=false;
  Object.assign(ball,{ tentativoPortiere:null, parataDaRegistrare:null, holder:null, state:'dead', vx:0, vy:0, vz:0 });
  Object.assign(game,{ time:game.time+10, tagli:(game.tagli||0)+1, penalty:null, penT:0, rigoreDifferito:null, rimessaLaterale:null, fermoFallo:null, after:null, menuTempi:null,
    cambiLiberi:false, scattando:false, possTeam:null, shot:SHOT_CLOCK });
  aggiornaGiocoFermo(0,true);
}
// Le quattro scene in campo. Ognuna restituisce chi ha la palla; «via» sistema i tempi al fischio.
const SCENE={
  finta:{
    prepara(S,k){
      const [t,o]=teams, F=A.finta, s=migliori(t)[k%A.tiratori]; portieri();
      const coppie=[inCampo(t).filter(p=>p!==s),inCampo(o)];
      coppie.forEach((L,i)=>L.forEach((p,j)=>metti(p,[F.meta,-F.larghezza+2*F.larghezza*j/(L.length-1)+i*.8])));
      metti(s,F.posti[k%F.posti.length]); S.fermi=new Set(coppie.flat());
      return s;
    },
  },
  uomo:{
    prepara(S,k){
      const [t,o]=teams, U=A.uomo, e=o.players[U.espulsi[k%U.espulsi.length]]; portieri();
      Object.assign(e,{ excluded:true, exclUntil:game.time+S.secondi, alPozzetto:true, puoRientrare:false, ...puntoPozzetto(o) });
      const posti=schemaSquadra(t).superiorita;
      for(const p of inCampo(t)) metti(p,postiUomoDi(t,p,posti,game.time)[p.i-1]);
      const h=t.players[U.palla[k%U.palla.length]]; S.difesa=true;
      return h;
    },
    via(S){ for(const p of teams[1].players) if(p.excluded) p.exclUntil=game.time+S.secondi; },
    finita:()=>!manUp(teams[0]),
  },
  controfuga:{
    prepara(S,k){
      const [t,o]=teams, C=A.controfuga, tre=k%2===1, scena=tre?C.tre:C.due; portieri();
      // chi porta palla: ogni volta un altro; davanti le ali e i mezzi, che sono i più veloci
      const ordine=[2,3,4,5,6,1], giro=ordine.map((_,i)=>t.players[ordine[(i+k)%ordine.length]]);
      [...scena.att,...C.segue].slice(0,6).forEach((q,i)=>metti(giro[i],q));
      [...scena.dif,...C.insegue].slice(0,6).forEach((q,i)=>metti(o.players[[1,6,4,5,2,3][i]],q,i>=scena.dif.length));
      S.dettaglio=tre?'3 contro 2':'2 contro 1';
      return giro[0];
    },
    via(){ teams[0].contro={ t0:game.time, fino:game.time+CONTRO.durata, schema:'base' }; },
  },
  ultimo:{
    prepara(){
      const [t,o]=teams; [t.score,o.score]=A.ultimo.punteggio;
      schieraTimeout(t);      // come alla ripresa di un time-out vero: palla al portiere a metà campo, tutti già al loro posto
      return ball.holder;
    },
    via(){ game.clock=A.ultimo.secondi; },
    finita:()=>game.clock<=0,
  },
};

/** Comincia una sfida: le squadre sono già state scelte (menu.js). */
export function avviaSfida(id){
  const s=trovaSfida(id); if(!s) return false;
  Object.assign(game,{ time:60, prevState:null, motivoPausa:null, arcade:null, rigoriFinali:null, torneo:false, torneoMatch:null, contoVisto:0, possT:0 });
  game.sfida={ id, tentativo:0, totale:s.tentativi, punti:0, esiti:[], fase:'prepara', fermi:null, dettaglio:'', secondi:A[id]?.secondi||0, osserva };
  teams[0].score=teams[1].score=0;
  sgombra();
  if(id==='rigori'||id==='porta'){
    const tira=teams[id==='rigori'?0:1]; portieri();
    for(const t of teams) inCampo(t).forEach((p,j)=>metti(p,[13.1,-6+2.4*j+(t.idx?.8:0)]));
    riallineaRiferimenti();
    Object.assign(game,{ period:1, clock:0, state:'play', rigoriFinali:creaSerieAllenamento(migliori(tira),tira.idx,s.tentativi) });
    annuncia('info',s.nome,{ dettaglio:s.obiettivo, durata:2.4 });
  }else prossimo();
  return true;
}
function prossimo(){
  const S=game.sfida; if(!S) return;
  if(S.tentativo>=S.totale){ concludi(); return; }
  const s=trovaSfida(S.id), scena=SCENE[S.id], k=S.tentativo++;
  sgombra(); Object.assign(S,{ fase:'prepara', fermi:null, difesa:false, dettaglio:'', tiro:null });
  Object.assign(game,{ period:S.id==='ultimo'?4:1, clock:S.id==='ultimo'?A.ultimo.secondi:180 });
  const h=scena.prepara(S,k);
  if(ball.holder!==h){ Object.assign(ball,{ x:h.x, z:h.z }); giveBall(h,true); }
  riallineaRiferimenti();
  if(S.difesa) for(const p of inCampo(teams[1])) if(!p.excluded){ const q=markTarget(p); Object.assign(p,{ x:q.x, z:clamp(q.z,-9,9), fx:-teams[0].dir, fz:0 }); }
  if(S.difesa) riallineaRiferimenti();
  ball.raccordoPresa=null; setCtrl(h);
  S.score=teams[0].score; game.shot=S.secondi;
  annuncia('info',k?`${s.nome} · ${k+1} di ${S.totale}`:s.nome,{ dettaglio:S.dettaglio||(k?'':s.obiettivo), durata:k?1.2:2.4 });
  deadBall(A.attesa[k?1:0],()=>{
    whistle(.4); Object.assign(S,{ fase:'gioco', t0:game.time, fine:game.time+S.secondi });
    game.possT=game.time; scena.via?.(S);
  });
}
// Com'è finito il tentativo. Il risultato lo scrive il gioco; qui si chiude, si segna il pallino e si prepara il prossimo.
function chiudiTentativo(riuscito,motivo){
  const S=game.sfida, s=trovaSfida(S.id);
  const punti=riuscito?(s.punti&&portiereAbbocca(S,teams[1].players[0])?2:1):0; S.ultimoMotivo=motivo||'gol';
  S.punti+=punti; S.esiti.push(punti); S.fase='esito';
  interrompiReplay(); game.cambiLiberi=false; game.rigoreDifferito=null;
  if(motivo==='tempo'){ if(S.id==='ultimo'){ whistle(.9); sirena(true); } else whistle(.5); }
  if(!riuscito) annuncia('info',motivo==='tempo'?(S.id==='ultimo'?'Sirena':'Tempo scaduto'):S.tiro!=null?'Niente gol':'Palla persa',{ dettaglio:motivo==='tempo'&&S.id==='controfuga'?'la difesa è rientrata':'', durata:1.3 });
  game.penalty=null; chiudiArcade();
  deadBall(A.esito,prossimo);
}
function concludi(){
  const S=game.sfida;
  S.fase='finita'; game.state='over'; game.rigoriFinali=null; whistle(.7);
  allaFine({ id:S.id, punti:S.punti, esiti:[...S.esiti] });
}
/** Alla fine di ogni passo di gioco (partita.js): solo osservazione, finché il tentativo non è finito. */
function osserva(){
  const S=game.sfida;
  if(!S||S.fase==='finita'||!['play','stop'].includes(game.state)) return;
  const serie=game.rigoriFinali;
  if(serie){
    S.esiti=serie.tentativi.map(r=>+(S.id==='porta'?!r.gol:r.gol)); S.punti=S.esiti.reduce((a,b)=>a+b,0); S.tentativo=S.esiti.length+(serie.fase==='tiro'?1:0);
    if(serie.terminati&&serie.fase==='attesa'&&serie.attesa<=0) concludi();
    return;
  }
  if(S.fase!=='gioco') return;
  const [t,o]=teams;
  if(t.score>S.score){ chiudiTentativo(true); return; }
  if(ball.state==='flight'&&ball.kind==='shot') S.tiro=game.time; else if(ball.holder?.team===t) S.tiro=null;
  // da solo contro il portiere un tiro non entrato chiude il tentativo: niente angolo, e poco tempo per la respinta
  if(S.id==='finta'&&(game.state==='stop'||S.tiro!=null&&game.time-S.tiro>2.2)){ chiudiTentativo(false,'persa'); return; }
  if(game.possTeam===o||game.rimessaLaterale?.squadra===o){ chiudiTentativo(false,'persa'); return; }
  if(game.state!=='play') return;
  // il rigore si tira con calma; un'espulsione guadagnata dà ancora qualche secondo, come in partita
  if(game.penalty||game.rigoreDifferito) S.fine=Math.max(S.fine,game.time+3);
  const espulsi=o.players.filter(p=>p.excluded).length;
  if(S.id==='controfuga'&&espulsi>(S.espulsi||0)) S.fine=Math.max(S.fine,game.time+8);
  S.espulsi=espulsi;
  const finita=SCENE[S.id].finita?SCENE[S.id].finita():game.time>=S.fine;
  if(finita&&!game.penalty&&!tiroInCorsoAllaSirena()){ chiudiTentativo(false,'tempo'); return; }
  // il cronometro dell'azione segna il tempo del tentativo
  const resta=S.id==='uomo'?Math.max(...o.players.filter(p=>p.excluded).map(p=>p.exclUntil-game.time),0):S.fine-game.time;
  if(S.id!=='ultimo'&&!ball.afterShot) game.shot=Math.max(.02,Number.isFinite(resta)?resta:S.secondi);
}
/** Si lascia il training center (o si torna a una partita vera). */
export function lasciaSfida(){
  if(!game.sfida) return;
  chiudiArcade(); interrompiReplay();
  Object.assign(game,{ sfida:null, rigoriFinali:null, penalty:null, rigoreDifferito:null, after:null, rimessaLaterale:null, fermoFallo:null });
}
/** Per il disegno in campo (hud.js): i pallini dei tentativi. */
export function statoSfida(){
  const S=game.sfida; if(!S||S.fase==='finita') return null;
  return { id:S.id, nome:trovaSfida(S.id).nome, tentativo:S.tentativo, totale:S.totale, esiti:S.esiti, punti:S.punti };
}
