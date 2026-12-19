// Il cronometro decide quanto si può costruire, non la riuscita del gesto.
import { clamp } from './costanti.js';
import { game, goalX, other } from './stato.js';
import { azioneAperta } from './statistiche.js';
import { COSTRUZIONE, FINALE as F, RITMO_ATTACCO as R } from './taratura.js';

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
    m={azione,possT:game.possT,periodo:game.period,tempo:game.time,passaggi:[]};memorie.set(t,m);
  }
  m.tempo=game.time; return m;
}
export function registraCircolazione(p,q,spazio){
  const m=memoria(p.team);
  m.passaggi.push({da:p,a:q,t:game.time,x:p.x,z:p.z,spazio});
  if(m.passaggi.length>6)m.passaggi.shift();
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
