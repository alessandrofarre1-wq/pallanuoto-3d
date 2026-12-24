// Difesa di emergenza sul centroboa (v1.17, spunto C di Ale: «al massimo lasciamo un tasto che compare per tornare a zona M o un
// rientro (che viene scelto nella sezione tattica) se il difensore di boa è in difficoltà (quindi quando la boa riesce a passare
// davanti)»). In campo la difesa non si cambia più; quando il marcatore perde il centroboa compare un tasto con la difesa scelta nella
// scheda Tattica: zona a M (3) o rientro (1, la zona «aiuta e torna»: un compagno rientra sul centro). Sparisce dopo la scelta o
// quando il pericolo finisce; alla difesa successiva si riparte dalla tattica scelta. Finché non si tocca il tasto è solo lettura
// (niente rnd): le partite restano quelle di prima.
import { annuncia } from './cronaca.js';
import { passaAZona } from './ia.js';
import { boaFrontePorta } from './centroboa.js';
import { ball, fight, game } from './stato.js';

// tempi dell'interfaccia, non del bilanciamento: il pericolo deve durare un attimo prima del tasto, che poi resta un po' anche
// se il centroboa perde la posizione per un istante (niente tasto che lampeggia)
const PRONTO=0.3, CALMO=1.2;
export const EMERGENZE=Object.freeze({
  3:{ nome:'Zona M', dettaglio:'chi marca il 3 torna davanti al centroboa' },
  1:{ nome:'Rientro', dettaglio:'la squadra torna a zona sul centroboa' }
});
const stato={ t:null, pericoloDa:-1, calmoDa:-1, offerta:false, possT:-1 };

// il marcatore del centroboa è in difficoltà: il centroboa ha la palla o si è girato verso la porta, oppure il centro è servibile
// quando non dovrebbe: in pressing si è perso l'anticipo, nella zona a M manca il raddoppio davanti. A uomo e a zona il centroboa è
// davanti per scelta: lì conta solo la palla al centro.
export function boaInVantaggio(t){
  if(!fight.active||fight.def?.team!==t||!fight.boa) return false;
  const boa=fight.boa;
  if(boa.girata||fight.stato==='girata'||fight.stato==='fronte'||ball.holder===boa||boaFrontePorta(boa)) return true;
  return (t.defPlay===2||t.defPlay===3)&&fight.ricevibile&&fight.stato!=='anticipo';
}
const sceltaDi=t=>t.emergenza===1?1:3;
// a ogni fotogramma di gioco, per la squadra di Ale
export function aggiornaEmergenza(t){
  if(stato.t!==t||stato.possT!==game.possT){ Object.assign(stato,{t,possT:game.possT,pericoloDa:-1,calmoDa:-1,offerta:false}); }
  const possibile=t?.human&&!game.autoplay&&game.state==='play'&&game.possTeam&&game.possTeam!==t&&!game.penalty&&
    t.difesaBase==null&&t.defPlay!==sceltaDi(t);
  if(!possibile){ stato.offerta=false; stato.pericoloDa=-1; return; }
  if(boaInVantaggio(t)){
    stato.calmoDa=-1;
    if(stato.pericoloDa<0) stato.pericoloDa=game.time;
    if(game.time-stato.pericoloDa>=PRONTO) stato.offerta=true;
  }else{
    stato.pericoloDa=-1;
    if(stato.offerta){ if(stato.calmoDa<0) stato.calmoDa=game.time; if(game.time-stato.calmoDa>=CALMO) stato.offerta=false; }
  }
}
// la difesa che il tasto propone adesso, o null
export function emergenzaOfferta(t){
  return stato.offerta&&stato.t===t&&stato.possT===game.possT&&t.difesaBase==null&&t.defPlay!==sceltaDi(t)&&game.state==='play' ? sceltaDi(t) : null;
}
export function attivaEmergenza(t){
  const q=emergenzaOfferta(t); if(q==null) return false;
  t.difesaBase=t.defPlay; passaAZona(t,q,false); stato.offerta=false;
  annuncia('avviso',`Difesa: ${EMERGENZE[q].nome}`,{dettaglio:EMERGENZE[q].dettaglio,durata:1.6});
  return true;
}
// a ogni cambio di possesso e a ogni inizio di tempo: si torna alla difesa scelta nella scheda Tattica
export function chiudiEmergenza(t){
  if(t.difesaBase==null) return;
  t.defPlay=t.difesaBase; t.difesaBase=null; t.lasciato=null;
}
