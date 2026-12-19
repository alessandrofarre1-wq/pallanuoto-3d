// Il cronometro decide quanto si può costruire, non la riuscita del gesto.
import { clamp } from './costanti.js';
import { game, goalX, other } from './stato.js';
import { azioneAperta } from './statistiche.js';
import { COSTRUZIONE, FINALE as F, GIRO_PALLA as G, RITMO_ATTACCO as R } from './taratura.js';

export function pianoAttacco(t, g=game, avversario=other(t)){
  const tempo=Math.max(0,Math.min(g.shot,g.clock)), scarto=t.score-avversario.score;
  const finale=g.period>=4&&g.clock<=F.da&&Math.abs(scarto)<=2;
  const recupera=finale&&scarto<0, pari=finale&&scarto===0;
  // Per due gol occorrono almeno due attacchi e un possesso avversario: non
  // spendere tutti i secondi nella prima circolazione. Il rischio resta reale.
  const reti=recupera?-scarto:0, eta=Math.max(0,g.time-g.possT);
  const clockAlRecupero=g.clock+eta;
  const budget=recupera?clamp((clockAlRecupero-(reti-1)*F.recuperoAvversario)/(2*reti-1),F.minimo,F.massimo):Infinity;
  const residuo=recupera?Math.max(0,budget-eta):Infinity;
  return { tempo, scarto, finale, recupera, pari, budget, eta,
    chiusura:Math.min(tempo,residuo),
    costruzione:recupera?Math.min(COSTRUZIONE.secondi,Math.max(2,budget-F.prepara)):pari?F.pariCostruzione:COSTRUZIONE.secondi };
}

const memorie=new WeakMap();
function memoria(t){
  const azione=azioneAperta(); let m=memorie.get(t);
  if(!m||m.azione!==azione||m.possT!==game.possT||m.periodo!==game.period||game.time<m.tempo){
    m={azione,possT:game.possT,periodo:game.period,tempo:game.time,passaggi:[],giro:0,cambi:0,lato:0};memorie.set(t,m);
  }
  m.tempo=game.time; return m;
}
export function registraCircolazione(p,q,spazio){
  const m=memoria(p.team);
  m.passaggi.push({da:p,a:q,t:game.time,x:p.x,z:p.z,spazio});
  if(m.passaggi.length>6)m.passaggi.shift();
  // v1.41 (GIRO_PALLA): ad attacco schierato si contano i passaggi tra giocatori di movimento e i cambi di lato della palla (anche in
  // due passaggi, 2 → 3 → 4): la palla che passa da una metà all'altra sposta la difesa e il portiere
  if(p.team.contro||p.isGK||q.isGK)return;
  m.giro++;
  const lato=z=>Math.abs(z)>G.lato?Math.sign(z):0;
  if(!m.lato)m.lato=lato(p.z);
  const arrivo=lato(q.z);
  if(arrivo&&m.lato&&arrivo!==m.lato)m.cambi++;
  if(arrivo)m.lato=arrivo;
}
// GIRO_PALLA (v1.41, Ale 19/12: «attacco più paziente però ci deve essere circolazione di palla ... il punto è far circolare la palla per
// aprire gli spazi»): in parità, ad attacco schierato, la palla al centro (fuori dalle occasioni chiare) arriva dopo il giro. Il giro è
// compiuto con G.passaggi passaggi e G.cambi cambi di lato dalla fine della transizione, dopo G.secondi d'azione o con il possesso agli
// ultimi G.chiusura secondi. In transizione, in superiorità e fuori dalla parità piena non c'è giro da fare.
// fineGiro: secondi d'azione a cui il giro è stato compiuto (0 se non c'è giro da fare, null finché è in corso). Vale per il
// computer: la squadra di Ale decide da sé quando servire il centro e conserva i tempi della lotta di prima.
export function fineGiro(t){
  const az=azioneAperta();
  if(!az||az.t!==t||az.tipo!=='parita'||t.contro||t.human&&!game.autoplay)return 0;
  const m=memoria(t);
  if(m.fineGiro==null&&(m.giro>=G.passaggi&&m.cambi>=G.cambi||game.time-az.t0>=G.secondi||pianoAttacco(t).chiusura<=G.chiusura))
    m.fineGiro=game.time-az.t0;
  return m.fineGiro??null;
}
export const giroCompiuto=t=>fineGiro(t)!=null;
// Durante il giro la palla continua nel verso in cui sta girando (dal 2 al 3, poi al 4) o cambia lato: G.verso punti nella scelta del
// passaggio del computer (tiri.js bestPassTarget). Prima la palla tornava indietro o restava dallo stesso lato: 0,8 cambi di lato per
// azione (sonda, 6 partite).
export function premioGiro(p,q){
  const t=p.team;
  if(giroCompiuto(t)||p.isGK||q.isGK)return 0;
  const lato=z=>Math.abs(z)>G.lato?Math.sign(z):0;
  if(lato(p.z)&&lato(q.z)&&lato(p.z)!==lato(q.z))return G.verso;
  const ultimo=memoria(t).passaggi.at(-1);
  if(!ultimo||ultimo.a!==p)return 0;
  const verso=Math.sign(p.z-ultimo.z), dz=q.z-p.z;
  return verso&&Math.sign(dz)===verso&&Math.abs(dz)>G.lato?G.verso:0;
}
export function penalitaRitorno(p,q,{interno=false,palese=false,taglio=false,occasione=false,press=99,spazio}={}){
  // Una marcatura vicina non equivale a un contrasto in corso: nel pressing
  // tutti erano vicini, quindi l'eccezione spegneva sempre l'anti-ritorno.
  if(interno||palese||taglio||occasione||press<R.pressione&&p.pressatoUntil>game.time)return 0;
  const v=memoria(p.team).passaggi, ultimo=v.at(-1);
  if(!ultimo||ultimo.da!==q||ultimo.a!==p||game.time-ultimo.t>R.ritorno)return 0;
  // Il compagno può essersi liberato o avanzato dopo il passaggio: il dai e vai
  // e lo scarico per uscire da un contrasto restano scelte possibili.
  const prima=Math.hypot(goalX(p.team)-ultimo.x,ultimo.z), ora=Math.hypot(goalX(p.team)-q.x,q.z);
  const siMuove=Math.hypot(q.x-ultimo.x,q.z-ultimo.z)>R.progresso;
  if(prima-ora>R.progresso||siMuove&&(p.team.contro||spazio-ultimo.spazio>R.progresso))return 0;
  const ripetuti=v.slice(-4).filter(e=>e.da===p&&e.a===q||e.da===q&&e.a===p).length;
  return ripetuti>=2?R.penalitaRipetuto:R.penalitaRitorno;
}
