// ================= LE SFIDE DEL TRAINING CENTER IN CAMPO (v1.71, le altre nove v1.72) =================
// Ogni sfida è il gioco vero: stesse regole, stessi avversari, stessi comandi della partita. Qui si mettono gli atleti al posto di
// partenza, si dà la palla e poi si guarda soltanto com'è finita (gol, palla persa, tempo scaduto); dopo l'esito si ricomincia da capo.
// - Rigori e In porta usano la serie finale dei tornei (rigoriFinali.js) con una squadra sola che tira.
// - Le altre di tecnica: pochi atleti davanti alla porta (game.sfida.fermi sono gli altri). Con un tiro o una ripresa del gioco il
//   tentativo finisce. In Contrasto si difende: conta non far tirare.
// - v1.76 (Ale: «ma nelle sfide perché ogni volta metti tutti i giocatori se ne servono molti di meno?»): chi non serve non è in acqua
//   (fuoriDallAcqua). Restano tutti solo dove si gioca davvero sei contro sei o sei contro cinque.
// - Tattica: con i cronometri veri. In Uomo in meno e Rientro la palla è degli avversari (S.difendi): il tentativo è
//   riuscito quando la palla cambia squadra o finisce il tempo.
// Fuori dal training center game.sfida è null e niente di questo file si attiva. Posti e tempi: ALLENAMENTO (taratura.js); elenco,
// stelle e record: allenamento.js.
import { trovaSfida, valoreGol, valoreRigore } from './allenamento.js';
import { sirena, whistle } from './audio.js';
import { azzeraGara } from './azzera-gara.js';
import { difensoreCentro } from './centroboa.js';
import { SHOT_CLOCK, clamp, dist } from './costanti.js';
import { annuncia, svuota } from './cronaca.js';
import { chiudiEmergenza } from './emergenza-boa.js';
import { centroAttacco, occupanteAttacco } from './entrate.js';
import { tiroInCorsoAllaSirena } from './fisica.js';
import { aggiornaGiocoFermo } from './gioco-fermo.js';
import { CONTRO, aiShoot, manUp, markTarget, passaAZona } from './ia.js';
import { puntoPozzetto } from './pozzetto.js';
import { deadBall, giveBall, preparaAllontanamento, riallineaRiferimenti, schieraTimeout } from './regole.js';
import { interrompiReplay } from './replay.js';
import { chiudiArcade } from './rigore-arcade.js';
import { creaSerieAllenamento } from './rigoriFinali.js';
import { schemaSquadra } from './schemi.js';
import { allPlayers, ball, game, goalX, other, setCtrl, teams } from './stato.js';
import { annullaAzione } from './statistiche.js';
import { ALLENAMENTO as A } from './taratura.js';
import { liberatoDalloSchema } from './tiri.js';
import { postiUomoDi } from './uomo-in-piu.js';

let allaFine=()=>{};
/** allenamento-vista.js: che cosa mostrare quando la sfida è finita (riceve la sfida con i punti). */
export const quandoFinisce=f=>{ allaFine=f; };

const inCampo=t=>t.players.filter(p=>!p.isGK);
const migliori=t=>inCampo(t).sort((a,b)=>b.st.sht-a.st.sht||a.num-b.num).slice(0,A.tiratori);
// posti: metri dalla porta di chi difende e lato, visti da chi attacca (t)
function metti(p,[metri,lato],versoPorta=true,t=teams[0]){
  const x=goalX(t)-t.dir*metri, fx=versoPorta?t.dir:-t.dir;
  Object.assign(p,{ x, z:lato*t.dir, vx:0, vz:0, fx, fz:0, lagX:x, lagZ:lato*t.dir });
}
const portieri=(t=teams[0],fuori=.7,lato=0)=>{ metti(t.players[0],[24.3,0],true,t); metti(other(t).players[0],[fuori,lato],false,t); };
// Chi non serve in questa sfida: non si vede, non si muove e per il gioco è come chi sta uscendo per un cambio (uscendo): nessuno lo
// marca, gli passa la palla o lo sceglie con CAMBIA. Il punto lontano, e dietro l'azione di chi attacca (t), lo tiene fuori anche da
// distanze, contatti e conti su chi è davanti alla palla.
function fuoriDallAcqua(chi,t){
  for(const p of chi) Object.assign(p,{ assente:true, uscendo:true, x:goalX(t)-t.dir*20, z:-40-2*p.i-p.team.idx, vx:0, vz:0, oriz:0 });
}
const tuttiInAcqua=()=>{ for(const p of allPlayers) if(p.assente) Object.assign(p,{ assente:false, uscendo:false }); };
// Tecnica: in acqua solo chi gioca e il portiere della porta attaccata (t attacca)
function soltanto(S,t,...giocano){
  const via=allPlayers.filter(p=>!giocano.includes(p)&&p!==other(t).players[0]);
  tuttiInAcqua(); fuoriDallAcqua(via,t); S.fermi=new Set(via); S.difesa=2;
}
// Tattica a uomini pari: come alla ripresa di un time-out (schieraTimeout), ma con la palla già sul perimetro e il portiere in porta.
// La difesa resta quella del tentativo, in pressing (2), a zona (1) o a M (3).
function schierati(S,posto,difesa){
  const [t,o]=teams; S.difesa=o.defPlay=difesa; schieraTimeout(t); metti(t.players[0],[24.3,0]); t.players[0].freeThrow=false;
  return occupanteAttacco(t,posto);
}
const annunciaZona=S=>{ if(S.difesa===1) passaAZona(teams[1],1,true); };
// Il due contro uno (o tre contro due) che arriva dalla metà vasca, per chi attacca (t). Restituisce chi ha la palla e chi difende.
function ripartenza(t,k){
  const C=A.controfuga, tre=k%2===1, scena=tre?C.tre:C.due; portieri(t);
  // chi porta palla: ogni volta un altro; davanti le ali e i mezzi, che sono i più veloci
  const ordine=[2,3,4,5,6,1], giro=ordine.map((_,i)=>t.players[ordine[(i+k)%ordine.length]]), dif=[1,6,4,5,2,3].map(i=>other(t).players[i]);
  const attacca=giro.slice(0,scena.att.length), difende=dif.slice(0,scena.dif.length+C.insegue.length);
  scena.att.forEach((q,i)=>metti(giro[i],q,true,t));
  [...scena.dif,...C.insegue].forEach((q,i)=>metti(dif[i],q,i>=scena.dif.length,t));
  fuoriDallAcqua(allPlayers.filter(p=>!p.isGK&&!attacca.includes(p)&&!difende.includes(p)),t);
  return { palla:giro[0], dif, tre };
}
const inFuga=t=>{ t.contro={ t0:game.time, fino:game.time+CONTRO.durata, schema:'base' }; };
// 18 secondi in sei contro cinque per chi attacca (t); quale posto manca cambia ogni volta. Restituisce chi ha la palla.
function superiorita(S,t,k){
  const U=A.uomo, o=other(t), e=o.players[U.espulsi[k%U.espulsi.length]]; portieri(t);
  Object.assign(e,{ excluded:true, exclUntil:game.time+S.secondi, alPozzetto:true, puoRientrare:false, ...puntoPozzetto(o) });
  const posti=schemaSquadra(t).superiorita;
  for(const p of inCampo(t)) metti(p,postiUomoDi(t,p,posti,game.time)[p.i-1],true,t);
  S.schiera=o;
  return t.players[U.palla[k%U.palla.length]];
}
const espulsiDi=t=>t.players.filter(p=>p.excluded);
const tempiEspulsi=(S,t)=>{ for(const p of espulsiDi(t)) p.exclUntil=game.time+S.secondi; };
// tutti da capo: energia, falli, gesti, consegne. Il tempo di gioco va avanti, così nessun conto lasciato a metà vale ancora.
function sgombra(){
  tuttiInAcqua();
  chiudiArcade(); interrompiReplay(); annullaAzione(); svuota();      // anche la scritta «GOL!» del tentativo di prima
  azzeraGara();
  for(const t of teams){ t.timeouts=0; chiudiEmergenza(t); }
  for(const p of allPlayers) if(p.tentativoPortiere) p.tentativoPortiere.attiva=false;
  Object.assign(ball,{ tentativoPortiere:null, parataDaRegistrare:null, holder:null, state:'dead', vx:0, vy:0, vz:0 });
  Object.assign(game,{ time:game.time+10, tagli:(game.tagli||0)+1, penalty:null, penT:0, rigoreDifferito:null, rimessaLaterale:null, fermoFallo:null, after:null, menuTempi:null,
    cambiLiberi:false, scattando:false, possTeam:null, shot:SHOT_CLOCK });
  aggiornaGiocoFermo(0,true);
}
// Le scene in campo. Ognuna restituisce chi ha la palla; «via» sistema i tempi al fischio.
const SCENE={
  finta:{
    prepara(S,k){
      const F=A.finta, s=migliori(teams[0])[k%A.tiratori]; portieri(); soltanto(S,teams[0],s); metti(s,F.posti[k%F.posti.length]); S.pali=true;
      return s;
    },
  },
  // v1.84: uno contro uno verso la porta, con l'avversario davanti
  dribbling:{
    prepara(S,k){
      const [t,o]=teams, D=A.dribbling, s=migliori(t)[k%A.tiratori], d=o.players[D.chi[k%D.chi.length]], z=D.corsie[k%D.corsie.length]; portieri(); soltanto(S,t,s,d);
      metti(s,[D.metri,z]); metti(d,[D.metri-D.avanti,z*.8],false);
      return s;
    },
  },
  // PASSA a chi è solo dall'altra parte e TIRO mentre la palla arriva: il portiere deve attraversare la porta
  volo:{
    prepara(S,k){
      const V=A.volo, L=migliori(teams[0]), s=L[k%A.tiratori], m=L[(k+1)%A.tiratori], lato=k%2?-1:1; portieri(); soltanto(S,teams[0],s,m);
      const [chi,dove]=V.posti[k%V.posti.length]; metti(m,[chi[0],chi[1]*lato]); metti(s,[dove[0],dove[1]*lato]); S.pali=true;
      return m;
    },
  },
  // solo verso la porta: il portiere esce per chiudere, o rientra da fuori, e si può scavalcare
  palombella:{
    prepara(S,k){
      const P=A.palombella, s=migliori(teams[0])[k%A.tiratori]; portieri(teams[0],P.fuori[k%P.fuori.length]); soltanto(S,teams[0],s); metti(s,P.posti[k%P.posti.length]);
      return s;
    },
  },
  // tiro libero subito fuori dai 6 metri: al fischio si alza e si tira in un solo movimento, prima che il portiere torni a posto
  alza:{
    prepara(S,k){
      const s=migliori(teams[0])[k%A.tiratori], d=teams[1].players[6], [m,z]=A.alza.posti[k%A.alza.posti.length]; portieri(teams[0],.6,A.alza.portiere[k%A.alza.portiere.length]); soltanto(S,teams[0],s,d);
      metti(s,[m,z]); metti(d,[m-.95,z*.86],false); S.pali=true; S.autore=d;
      return s;
    },
    via(S){ const h=ball.holder; Object.assign(h,{ freeThrow:true, autobattuta:null, falloDa:S.autore, falloT:game.time }); preparaAllontanamento(S.autore,h); S.mira=game.time+A.alza.mira; },
  },
  boa:{
    prepara(S,k){
      const [t]=teams, b=centroAttacco(t), d=difensoreCentro(b), [m,z,spalla]=A.boa.posti[k%A.boa.posti.length]; portieri(); soltanto(S,teams[0],b,d);
      metti(b,[m,z],false); metti(d,[m-.85,z+spalla],false);
      return b;
    },
  },
  contrasto:{
    prepara(S,k){
      const [t,o]=teams, C=A.contrasto, a=migliori(o)[k%A.tiratori], d=t.players[C.chi[k%C.chi.length]], [m,z]=C.posti[k%C.posti.length]; portieri(o); soltanto(S,o,a,d);
      metti(a,[m,z],true,o); metti(d,[m-1.6,z*.8],false,o); S.mio=d;
      return a;
    },
  },
  // v1.76: l'avversario scende da solo con la palla e chi difende gli nuota accanto, una volta da una parte e una dall'altra
  fianco:{
    prepara(S,k){
      const [t,o]=teams, F=A.fianco, a=migliori(o)[k%A.tiratori], d=t.players[F.chi[k%F.chi.length]], z=F.corsie[k%F.corsie.length], lato=k%2?-1:1; portieri(o); soltanto(S,o,a,d);
      metti(a,[F.metri,z],true,o); metti(d,[F.metri+F.dietro,z+lato*F.lato],true,o); S.mio=d; a.stamina=F.fiato;
      return a;
    },
  },
  uomo:{
    prepara:(S,k)=>superiorita(S,teams[0],k),
    via:S=>tempiEspulsi(S,teams[1]),
    finita:()=>!manUp(teams[0]),
  },
  meno:{
    prepara:(S,k)=>superiorita(S,teams[1],k),
    via:S=>tempiEspulsi(S,teams[0]),
    finita:()=>!manUp(teams[1]),
  },
  controfuga:{
    prepara(S,k){ const { palla, tre }=ripartenza(teams[0],k); S.dettaglio=tre?'3 contro 2':'2 contro 1'; return palla; },
    via:()=>inFuga(teams[0]),
  },
  rientro:{
    prepara(S,k){ const { palla, dif, tre }=ripartenza(teams[1],k); S.dettaglio=tre?'2 contro 3':'1 contro 2'; S.mio=dif[0]; return palla; },
    via:()=>inFuga(teams[1]),
  },
  // a uomini pari, con le chiamate pronte subito (in partita arrivano dopo 5,5 s, chiamate-attacco.js) e ogni volta tre schemi nuovi
  schemi:{
    prepara(S,k){ teams[0].rotazioneChiamate=S.giro||null; return schierati(S,A.schemi.palla[k%A.schemi.palla.length],A.schemi.difesa[k%A.schemi.difesa.length]); },
    via(S){ game.possT=game.time-A.schemi.anticipo; annunciaZona(S); },
  },
  centro:{
    prepara:(S,k)=>schierati(S,A.centro.palla[k%A.centro.palla.length],A.centro.difesa[k%A.centro.difesa.length]),
    via:annunciaZona,
  },
  // v1.83: la zona a M dall'inizio, con le chiamate pronte subito: c'è sempre «Doppio centroboa» (lettura-difesa.js)
  emme:{
    prepara:(S,k)=>schierati(S,A.emme.palla[k%A.emme.palla.length],3),
    via(){ game.possT=game.time-A.schemi.anticipo; passaAZona(teams[1],3,true); },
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
  game.sfida={ id, tentativo:0, totale:s.tentativi, punti:0, esiti:[], fase:'prepara', fermi:null, dettaglio:'', secondi:A[id]?.secondi||0, difendi:!!s.difendi, osserva };
  teams[0].score=teams[1].score=0;
  sgombra();
  if(id==='rigori'||id==='porta'){
    const tira=teams[id==='rigori'?0:1]; portieri(tira); metti(migliori(tira)[0],[5,0],true,tira);
    soltanto(game.sfida,tira,migliori(tira)[0]); riallineaRiferimenti();
    Object.assign(game,{ period:1, clock:0, state:'play', rigoriFinali:creaSerieAllenamento(migliori(tira),tira.idx,s.tentativi) });
    annuncia('info',s.nome,{ dettaglio:s.obiettivo, durata:2.4 });
  }else prossimo();
  return true;
}
function prossimo(){
  const S=game.sfida; if(!S) return;
  if(S.tentativo>=S.totale){ concludi(); return; }
  const s=trovaSfida(S.id), scena=SCENE[S.id], k=S.tentativo++;
  sgombra(); Object.assign(S,{ fase:'prepara', fermi:null, difesa:0, pali:false, schiera:null, mio:null, dettaglio:'', tiro:null, revisione:ball.revisioneTiro, gesto:null, schema:false, dallaBoa:false, espulsi:0, mira:0 });
  Object.assign(game,{ period:S.id==='ultimo'?4:1, clock:S.id==='ultimo'?A.ultimo.secondi:180 });
  const h=scena.prepara(S,k);
  if(ball.holder!==h){ Object.assign(ball,{ x:h.x, z:h.z }); giveBall(h,true); }
  riallineaRiferimenti();
  if(S.schiera){ for(const p of inCampo(S.schiera)) if(!p.excluded){ const q=markTarget(p); Object.assign(p,{ x:q.x, z:clamp(q.z,-9,9), fx:S.schiera.dir, fz:0 }); } riallineaRiferimenti(); }
  ball.raccordoPresa=null; setCtrl(S.difendi?S.mio||inCampo(teams[0]).filter(p=>!p.excluded).sort((a,b)=>dist(a,h)-dist(b,h))[0]:h);
  S.score=teams.map(t=>t.score); game.shot=S.secondi;
  annuncia('info',k?`${s.nome} · ${k+1} di ${S.totale}`:s.nome,{ dettaglio:S.dettaglio||(k?'':s.obiettivo), durata:k?1.2:2.4 });
  deadBall(A.attesa[k?1:0],()=>{
    whistle(.4); Object.assign(S,{ fase:'gioco', t0:game.time, fine:game.time+S.secondi });
    game.possT=game.time; scena.via?.(S);
  });
}
// Com'è finito il tentativo. Il risultato lo scrive il gioco; qui si chiude, si segna il pallino e si prepara il prossimo.
const SCRITTE={ tempo:'Tempo scaduto', persa:'Palla persa', battuta:'Hai nuotato', tiro:'Ha tirato', fallo:'Fallo', subito:'Gol subito', rubata:'Palla rubata!', recuperata:'Palla recuperata!', fermato:'Fermato!', resistito:'Avete resistito!', espulsione:'Espulsione guadagnata!' };
const PERCHE={ controfuga:'la difesa è rientrata', battuta:'dopo la battuta si può solo passare' };
function chiudiTentativo(punti,motivo){
  const S=game.sfida; S.ultimoMotivo=motivo;
  S.punti+=punti; S.esiti.push(punti); S.fase='esito';
  interrompiReplay(); game.cambiLiberi=false; game.rigoreDifferito=null;
  if(motivo==='tempo'){ if(S.id==='ultimo'){ whistle(.9); sirena(true); } else whistle(.5); }
  // il gol, fatto o subito, lo annuncia già la partita con i punti che vale (regole.js, esitoGolSfida)
  if(motivo!=='gol'&&motivo!=='subito'){
    const testo=motivo==='tempo'&&S.id==='ultimo'?'Sirena':motivo==='persa'&&S.tiro!=null?'Niente gol':SCRITTE[motivo];
    const dettaglio=punti?valeva(S,punti):PERCHE[motivo==='tempo'?S.id:motivo]||'';
    annuncia('info',testo,{ dettaglio, durata:1.3 });
  }
  game.penalty=null; chiudiArcade();
  deadBall(A.esito,prossimo);
}
const valeva=(S,punti)=>trovaSfida(S.id).punti?`${punti} ${punti===1?'punto':'punti'}`:`${S.punti} su ${S.totale}`;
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
    // davanti alla porta c'è solo chi tira questo rigore
    if(serie.tiro&&S.tira!==serie.tiro.num){ S.tira=serie.tiro.num; const t=teams[serie.tiro.squadra]; soltanto(S,t,t.players.find(p=>!p.isGK&&p.num===S.tira)); }
    S.esiti=serie.tentativi.map(r=>valoreRigore(S.id,r)); S.punti=S.esiti.reduce((a,b)=>a+b,0); S.tentativo=S.esiti.length+(serie.fase==='tiro'?1:0);
    if(serie.terminati&&serie.fase==='attesa'&&serie.attesa<=0) concludi();
    return;
  }
  if(S.fase!=='gioco') return;
  const [t,o]=teams;
  if(S.difendi?difesa(S,t,o):attacco(S,t,o)) return;
  if(game.state!=='play') return;
  // il rigore si tira con calma; un'espulsione guadagnata dà ancora qualche secondo, come in partita
  if(game.penalty||game.rigoreDifferito) S.fine=Math.max(S.fine,game.time+3);
  const nuovi=espulsiDi(S.difendi?t:o).length;
  if(nuovi>S.espulsi&&(S.id==='controfuga'||S.id==='rientro')) S.fine=Math.max(S.fine,game.time+8);
  S.espulsi=nuovi;
  const scena=SCENE[S.id], finita=scena.finita?scena.finita():game.time>=S.fine;
  if(finita&&!game.penalty&&!tiroInCorsoAllaSirena()){ chiudiTentativo(+S.difendi,S.difendi?S.fermi?'fermato':'resistito':'tempo'); return; }
  // il cronometro dell'azione segna il tempo del tentativo
  const chi=S.id==='uomo'?o:S.id==='meno'?t:null, resta=chi?Math.max(...espulsiDi(chi).map(p=>p.exclUntil-game.time),0):S.fine-game.time;
  if(S.id!=='ultimo'&&!ball.afterShot) game.shot=Math.max(.02,Number.isFinite(resta)?resta:S.secondi);
}
// La palla è nostra: si finisce con un gol, con la palla persa o con il tempo. True se il tentativo si è chiuso.
function attacco(S,t,o){
  guarda(S,t);
  if(t.score>S.score[0]){ chiudiTentativo(valoreGol(S,o.players[0]),'gol'); return true; }
  // boa: un'espulsione o un rigore guadagnati valgono già un punto, come in partita sono metà del suo lavoro
  if((S.id==='boa'||S.id==='centro'||S.id==='emme')&&(espulsiDi(o).length||game.penalty||game.rigoreDifferito)){ chiudiTentativo(1,'espulsione'); return true; }
  if(game.possTeam===o||game.rimessaLaterale?.squadra===o){ chiudiTentativo(0,'persa'); return true; }
  if(!S.fermi) return false;
  // da soli davanti al portiere un tiro non entrato chiude il tentativo: niente angolo, e poco tempo per la respinta
  if(S.tiro!=null&&(game.state==='stop'||game.time-S.tiro>A.respinta)){ chiudiTentativo(0,'persa'); return true; }
  // chi nuota prima di tirare ha battuto il fallo: da lì deve passare, e il tiro libero è andato
  if(S.id==='alza'&&ball.holder?.autobattuta){ chiudiTentativo(0,'battuta'); return true; }
  // dopo il fallo semplice sulla boa la lotta riprende da dov'era: non c'è nessuno a cui battere il fallo
  if(S.id==='boa'&&ball.holder?.freeThrow) ball.holder.freeThrow=false;
  return false;
}
// Che cosa si è fatto in questo tentativo: serve a dire quanto vale il gol (allenamento.js, valoreGol).
function guarda(S,t){
  const h=ball.holder, nostro=ball.shooter?.team===t, tiro=ball.state==='flight'&&ball.kind==='shot'&&nostro;
  if(tiro){ S.tiro=game.time; if(S.revisione!==ball.revisioneTiro){ S.revisione=ball.revisioneTiro; S.gesto={ volo:!!ball.shooter.act?.primaIntenzione, lob:!!ball.lob, metri:Math.hypot(goalX(t)-ball.shooter.x,ball.shooter.z) }; } }
  else if(h?.team===t) S.tiro=null;
  if(S.id==='emme'&&h?.team===t) S.libero=liberatoDalloSchema(h);
  if(S.id==='schemi'){
    S.giro=t.rotazioneChiamate;
    if(h?.team===t) S.libero=liberatoDalloSchema(h);
    else if(ball.state==='flight'&&ball.kind==='pass'&&nostro&&S.libero&&ball.target===S.libero) S.schema=true;
  }
  if(S.id==='centro'&&h&&h===centroAttacco(t)) S.dallaBoa=true;
  if(S.id==='dribbling'&&h?.team===t&&h.scarto?.tipo==='dribbling'&&h.scarto.t0>=S.t0&&h.scarto.deciso&&h.scarto.riesce) S.saltato=true;
}
// La palla è degli avversari: si finisce con un gol subito, con la palla recuperata o con il tempo.
function difesa(S,t,o){
  const h=ball.holder, tiro=ball.state==='flight'&&ball.kind==='shot'&&ball.shooter?.team===o;
  if(o.score>S.score[1]){ chiudiTentativo(0,'subito'); return true; }
  if(S.id==='contrasto'||S.id==='fianco'){
    if(h?.team===t){ chiudiTentativo(2,'rubata'); return true; }
    if(espulsiDi(t).length||game.penalty||game.rigoreDifferito||h?.freeThrow){ chiudiTentativo(0,'fallo'); return true; }
    if(tiro){ chiudiTentativo(0,'tiro'); return true; }
    // l'attaccante è solo: appena ha un attimo senza pressione carica e tira. Un contrasto in tempo ferma anche il tiro in carica
    if(game.state==='play'&&h&&(!h.act||h.act.done)&&(S.id!=='fianco'||Math.abs(goalX(o)-h.x)<A.fianco.tira)&&game.time-Math.max(S.t0+A.contrasto.studia,h.pressatoUntil||0)>A.contrasto.respiro) aiShoot(h,.7,false);
    return false;
  }
  if(game.penalty||game.rigoreDifferito) return false;
  if(h?.team===t||game.rimessaLaterale?.squadra===t){ chiudiTentativo(1,'recuperata'); return true; }
  return false;
}
/** Si lascia il training center (o si torna a una partita vera). */
export function lasciaSfida(){
  if(!game.sfida) return;
  chiudiArcade(); interrompiReplay(); tuttiInAcqua();
  Object.assign(game,{ sfida:null, rigoriFinali:null, penalty:null, rigoreDifferito:null, after:null, rimessaLaterale:null, fermoFallo:null });
}
/** Per il disegno in campo (hud.js): i pallini dei tentativi. */
export function statoSfida(){
  const S=game.sfida; if(!S||S.fase==='finita') return null;
  return { id:S.id, nome:trovaSfida(S.id).nome, tentativo:S.tentativo, totale:S.totale, esiti:S.esiti, punti:S.punti };
}
