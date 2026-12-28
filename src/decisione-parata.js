import { DUE_MANI, PARATA_PORTIERE as P } from './taratura.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Secondi fra la palla vista e il primo movimento: li decidono i Riflessi (0-1) e la stanchezza.
// «tempi» [minimo, quanto si aggiunge con Riflessi 0] vale solo nel rigore arcade: lì il tuffo parte dal dito (RIGORE_ARCADE.reazione).
export const tempoReazione=(riflessi,stamina,tempi=[P.reazioneMin,P.reazioneRiflessi])=>tempi[0]+tempi[1]*(1-riflessi)+P.reazioneStanchezza*(1-stamina);

// v1.63: quanto un tiro è fuori dalla portata di questo portiere, da 0 (ci arriva) a 1 (imparabile). Angolo, velocità, distanza,
// posizione e Riflessi contano insieme: conta la velocità che servirebbe per arrivare sulla palla dopo aver reagito.
export function imparabilita({riflessi,stamina,tempoVolo,zPalla,yPalla,zPrima}){
  const I=P.imparabile,strada=Math.hypot(Math.max(0,Math.abs(zPalla-zPrima)-I.corpo),Math.max(0,yPalla-I.quota));
  const serve=strada/Math.max(.05,tempoVolo-tempoReazione(riflessi,stamina)),x=clamp((serve-I.da)/(I.a-I.da),0,1);
  return x*x*(3-2*x);
}

// Decide il tentativo, non il possesso della palla: la parata richiede poi
// un contatto effettivo con la sagoma in movimento del portiere.
export function probabilitaTentativo(o){
  const R=o.riflessi, fresco=.8+.2*o.stamina;
  const tempo=clamp((o.tempoVolo-.28)/.3,0,1), d=o.distanzaTiro;
  const facile=(o.tipoTiro==='perimetro'?.12:0)+.3*tempo+Math.max(0,d-7.5)*.2+
    Math.max(0,.6-o.angolo)*.8+.1*o.marcato+(o.daFermo?.1:0)-(o.dopoCambio?.16:0)-
    (o.liberato?.05:0)-(o.tipoTiro==='superiorita'?o.parataSuperiorita:0);
  const lontano=Math.max(0,Math.abs(o.zPalla-o.zPrima)-.7);
  const portata=(.5+.8*R)*fresco+.7*tempo+Math.max(0,d-7.5)*.3;
  if(lontano>=portata||o.yPalla>=1.9)return 0;
  const vicino=clamp((.26-o.tempoVolo)/.26,0,1)*P.vicino;
  let prob=(P.letturaBase-.30*o.forza*(1.25-.5*R)-lontano*(.7-.3*R)-(o.lob?.2:0)-o.finta-
    (o.schizzo?.12:0)-o.sorpresa-vicino+facile)*fresco*o.difficolta*(o.rigore?P.letturaRigore:1);
  if(!o.rigore){
    const contrario=Math.abs(o.vzPrima)>.3&&Math.sign(o.zPalla-o.zPrima)!==Math.sign(o.vzPrima);
    prob-=.15*clamp(o.fuoriPosto-.3,0,1)+(contrario?.12*Math.min(1,Math.abs(o.vzPrima)/1.2):0);
  }
  // Il rigore e la palombella hanno già la loro misura.
  if(o.rigore||o.lob)return clamp(prob,0,1);
  const I=P.imparabile;
  return clamp(prob,0,I.tetto[0]+(I.tetto[1]-I.tetto[0])*R)*(1-(1-I.resta)*imparabilita(o));
}

// v2.31: con le due mani sulla palla un tiro lento resta lì, uno forte viene respinto (DUE_MANI)
export const presaConDueMani=v=>{ const [a,b]=DUE_MANI.velocita,k=clamp((v-a)/(b-a),0,1); return DUE_MANI.presa[0]+(DUE_MANI.presa[1]-DUE_MANI.presa[0])*k; };

// Il portiere che l'ha bloccata con due mani se la porta al petto prima di rimetterla in gioco (ia.js e due-mani-vista.js)
export const trattieneDueMani=(p,ball,time)=>{ const c=ball.contattoPortiere; return ball.holder===p&&!!c?.dueMani&&!!c.presa&&c.chi===p.uid&&time-c.t<DUE_MANI.mostra; };

// Un colpo su torace, testa o braccio è una respinta. Una presa pulita richiede
// la mano sulla palla, velocità compatibile e tempo: anche il polso da vicino
// può essere deviato e non diventa automaticamente una presa.
export function probabilitaPresa({parte,velocita,distanza,tempoVolo}){
  if(parte!=='mano')return 0;
  const k=clamp((velocita-P.velocitaLenta)/(P.velocitaVeloce-P.velocitaLenta),0,1);
  const base=P.presaLenta+(P.presaVeloce-P.presaLenta)*k;
  return distanza<=P.distanzaRavvicinata&&tempoVolo<=P.tempoRavvicinato?Math.min(P.presaRavvicinata,base):base;
}
