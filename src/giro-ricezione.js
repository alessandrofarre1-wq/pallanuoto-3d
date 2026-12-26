// GIRO CON LA PALLA (v2.03, dai video di Ale del 26/12; Ale: «di solito è un movimento che viene fatto da chi riceve o dal portiere o dal compagno per
// andare in controfuga - aumenta la precisione del passaggio perché se il giocatore non si gira rischia di non vederla»). Chi nuota verso la porta e
// riceve alla mano un passaggio lungo che gli arriva da dietro si alza subito, si gira verso la palla, la prende davanti a sé, finisce il giro dalla
// stessa parte e riparte a nuoto. Si decide una volta sola, al lancio, e si ricorda su chi riceve (p.giroPresa): il gioco legge i due tempi
// (alzarsi prima, ripartire dopo), il disegno legge il verso (grafica/giro-vista.js). Il fronte del gioco non cambia: è la figura disegnata che gira.
import { game, ball, goalX } from './stato.js';
import { GIRO_RICEZIONE } from './taratura.js';

// p sta per passare alla mano a m con un volo di circa «volo» secondi: m farebbe il giro? Dà il verso (1 verso la sua destra, -1 verso la sinistra) o 0.
export function giroPossibile(p,m,volo){
  const G=GIRO_RICEZIONE;
  if(m.isGK||m.excluded||m.uscendo||m.freeThrow||game.state!=='play') return 0;
  if(volo<G.volo||(m.oriz||0)<G.disteso||(m.vx||0)*m.team.dir<G.nuota) return 0;      // un volo corto non lascia il tempo; conta solo chi sta nuotando verso la porta
  if(Math.abs(goalX(m.team)-m.x)<G.lontano) return 0;                                 // vicino alla porta il gioco lo gira già verso la porta, per tirare
  if(!m.team.contro&&game.time-(game.possT||0)>G.eta) return 0;                        // solo in ripartenza
  if(Math.min(game.shot,game.clock)<volo+G.dopo+G.fretta) return 0;                    // a tempo quasi scaduto non c'è il tempo di girarsi: la prende come sempre
  const dx=p.x-m.x, dz=p.z-m.z, verso=Math.atan2(-dx*m.fz+dz*m.fx,dx*m.fx+dz*m.fz);    // dove sta chi passa rispetto al fronte di chi riceve (rad, come versoLocale nel disegno)
  if(Math.abs(verso)<G.dietro) return 0;
  // gira dalla parte da cui arriva la palla; se è proprio dietro, dalla parte del braccio che prende
  return Math.abs(verso)>G.proprioDietro?(m.mano==='S'?-1:1):Math.sign(verso);
}
// Chiamata da doPass dopo il lancio, con il verso deciso prima di mirare (giroPossibile): la palla è partita, m farà il giro. Senza verso lo dimentica.
export function avviaGiro(m,verso,volo){
  m.giroPresa=verso&&!ball.sullAcqua?{ verso, t0:game.time, arrivo:game.time+volo, fino:null }:null;
}
// la palla di quel passaggio, mirata per il giro, sta ancora volando verso di lui (anche se il giro è stato annullato: la mira resta quella)
export const miraDaGiro=p=>!!p.giroPresa&&p.giroPresa.fino===null&&ball.state==='flight'&&ball.kind==='pass'&&ball.target===p&&!ball.sullAcqua;
// la palla sta volando e lui si sta girando verso di lei
export const giroInVolo=p=>miraDaGiro(p)&&!p.giroPresa.annullato;
// ha preso la palla e sta finendo il giro: resta dritto, poi riparte a nuoto. Passaggio e tiro aspettano la fine del giro: il computer in aiCarrier (ia.js),
// chi gioca in humanControl (controllo.js), dove PASSA e PALOMB. toccati intanto partono appena finito
export const giroDopo=p=>!!p.giroPresa&&p.giroPresa.fino!==null&&game.time<p.giroPresa.fino&&ball.holder===p;
// Chi gioca chiede il tiro al volo mentre la palla arriva (controllo.js). Subito dopo il lancio (TIRO toccato dopo PASSA) il giro si annulla e chi riceve
// prende la palla come sempre, rivolto alla porta; più tardi sta già girando di spalle alla porta e il tiro al volo non si arma: dà false.
export function annullaGiro(p){
  const g=p.giroPresa; if(!g||g.fino!==null||g.annullato) return true;
  if(game.time-g.t0>GIRO_RICEZIONE.volante) return false;
  g.annullato=true; return true;
}
// alla presa (giveBall): da qui «dopo» secondi per finire il giro
export function giroAllaPresa(p,daPassaggio){
  const g=p.giroPresa; if(!g) return;
  if(daPassaggio&&g.fino===null&&!g.annullato) g.fino=game.time+GIRO_RICEZIONE.dopo; else p.giroPresa=null;
}
// a ogni passo del gioco: il giro finisce quando la palla non è più sua (presa mancata, intercetto), quando fa un gesto o a tempo scaduto
export function aggiornaGiro(p){
  const g=p.giroPresa; if(!g) return;
  if(g.fino===null?!miraDaGiro(p):(game.time>=g.fino||ball.holder!==p||!!p.act||!!p.charging)) p.giroPresa=null;
}
