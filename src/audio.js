// ================= AUDIO =================
export let actx=null;
let effettiAttivi=true;
export function abilitaEffetti(attivi){ effettiAttivi=attivi; if(!attivi) chiudiAttesaTribuna(); }
const puoSuonare=()=>effettiAttivi&&actx?.state==='running'&&!globalThis.document?.hidden;
// La telecronaca usa lo stesso contesto sbloccato dal gesto Gioca. Il bus degli
// effetti decorativi nasce al primo intervento della voce o della tribuna.
// Fischi e sirena restano diretti.
let decorativeBus=null,decorativeContext=null;
export const getAudioContext=()=>actx;
function busDecorativo(){
  if(decorativeContext!==actx){
    decorativeBus?.disconnect(); decorativeBus=null; decorativeContext=actx;
  }
  if(!decorativeBus){
    decorativeBus=actx.createGain(); decorativeBus.gain.value=1;
    decorativeBus.connect(actx.destination);
  }
  return decorativeBus;
}
export function duckDecorative(active){
  if(!actx||!active&&!decorativeBus)return;
  try{
    busDecorativo();
    const t=actx.currentTime;
    decorativeBus.gain.cancelScheduledValues(t);
    decorativeBus.gain.setTargetAtTime(active?0.45:1,t,0.04);
  }catch(e){}
}
const decorativeDestination=()=>decorativeContext===actx&&decorativeBus||actx.destination;
export function whistle(len=0.35,ritardo=0){
  if(!puoSuonare()) return;
  try{
    const o=actx.createOscillator(), g=actx.createGain(), lfo=actx.createOscillator(), lg=actx.createGain();
    o.type='square'; o.frequency.value=2800; lfo.frequency.value=28; lg.gain.value=160;
    lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(actx.destination);
    const t=actx.currentTime+ritardo; g.gain.setValueAtTime(0.035,t); g.gain.exponentialRampToValueAtTime(0.0005,t+len);
    o.start(t); lfo.start(t); o.stop(t+len); lfo.stop(t+len);
  }catch(e){}
}
// v1.56: il controfallo si riconosce anche a orecchio, con due fischi (uno breve e uno più lungo); il fallo semplice ne ha uno solo
export function fischioControfallo(){ whistle(0.14); whistle(0.34,0.2); }
export function initAudio(){
  try{ if(!actx){ const AC=window.AudioContext||window.webkitAudioContext; if(AC) actx=new AC(); } if(actx&&actx.resume) actx.resume(); }catch(e){}
}
// segnale breve: gli ultimi 5 secondi dell'azione (uno al secondo, più acuto alla fine) e la sirena allo scadere
export function bip(freq=880,len=0.09,vol=0.05){
  if(!puoSuonare()) return;
  try{
    const o=actx.createOscillator(), g=actx.createGain(); o.type='sine'; o.frequency.value=freq; o.connect(g); g.connect(actx.destination);
    const t=actx.currentTime; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0005,t+len); o.start(t); o.stop(t+len);
  }catch(e){}
}

// Accento breve delle azioni firma. Solo al gol reale, mai rigiocato nel replay;
// sintetizzato sul dispositivo, senza file remoti o numeri casuali della partita.
export function accentoGol(firma='GOL'){
  if(!puoSuonare()) return;
  try{
    const note=firma==='GOL'?[523.25,783.99]:[523.25,659.25,783.99];
    note.forEach((frequenza,i)=>{
      const o=actx.createOscillator(), g=actx.createGain(), t=actx.currentTime+i*0.085;
      o.type='triangle'; o.frequency.value=frequenza;
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.018,t+0.012);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.18);
      o.connect(g); g.connect(decorativeDestination()); o.start(t); o.stop(t+0.19);
      o.onended=()=>{ o.disconnect(); g.disconnect(); };
    });
  }catch(e){}
}

// Palo/traversa: colpo breve e sordo, due risonanze smorzate del telaio.
// Si chiama dall'urto fisico reale; nessun file audio o caso della partita.
export function urtoLegno(velocita=20,tipo='palo'){
  if(!puoSuonare())return;
  try{
    const volume=Math.min(0.065,Math.max(0.008,velocita*0.0025)),t=actx.currentTime;
    for(const [i,frequenza] of (tipo==='traversa'?[155,310]:[185,370]).entries()){
      const o=actx.createOscillator(),g=actx.createGain();
      o.type='triangle';o.frequency.setValueAtTime(frequenza,t);o.frequency.exponentialRampToValueAtTime(frequenza*0.65,t+0.10);
      g.gain.setValueAtTime(volume/(1+i*2),t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.13-i*0.03);
      o.connect(g);g.connect(decorativeDestination());o.start(t);o.stop(t+0.15);
      o.onended=()=>{o.disconnect();g.disconnect();};
    }
  }catch(e){}
}

// Due impulsi corti mono. L'acqua ha una coda di spruzzo, la palla sul corpo
// un attacco più secco. Si generano una sola volta, senza usare il caso di gioco.
const campioniUrto=new Map();
function campioneUrto(acqua){
  if(campioniUrto.has(acqua))return campioniUrto.get(acqua);
  const frequenza=22050,durata=acqua ? 0.18 : 0.09;
  const buffer=actx.createBuffer(1,Math.ceil(durata*frequenza),frequenza);
  const campioni=buffer.getChannelData(0);
  let seme=4711,basso=0;
  for(let i=0;i<campioni.length;i++){
    const t=i/frequenza;
    seme=(Math.imul(seme,1664525)+1013904223)>>>0;
    const rumore=seme/2147483648-1;
    basso+=.25*(rumore-basso);
    const spruzzo=basso*Math.exp(-t*(acqua?28:115));
    const colpo=Math.sin(2*Math.PI*180*t+3*(1-Math.exp(-90*t)))*Math.exp(-t*(acqua?120:75));
    const attacco=Math.min(1,t/.0015),fine=Math.min(1,(durata-t)/.004);
    campioni[i]=attacco*fine*(spruzzo+(acqua ? 0.24 : 0.58)*colpo);
  }
  campioniUrto.set(acqua,buffer);
  return buffer;
}

function riproduciUrto(acqua,velocita,tono){
  if(!puoSuonare()||!(velocita>2))return;
  try{
    const intensita=Math.min(1,(velocita-2)/18);
    const fonte=actx.createBufferSource(),livello=actx.createGain();
    fonte.buffer=campioneUrto(acqua);
    fonte.playbackRate.value=tono+.13*intensita;
    livello.gain.value=.12*intensita;
    fonte.connect(livello); livello.connect(decorativeDestination());
    fonte.onended=()=>{ fonte.disconnect(); livello.disconnect(); };
    fonte.start();
  }catch{}
}
export function urtoAcqua(velocita,radente){ riproduciUrto(true,velocita,radente?1.17:.90); }
export function urtoPortiere(velocita,parte){ riproduciUrto(false,velocita,parte==='mano'?1.19:.76); }

// Poche mani dal settore vicino, senza cori in loop. Impulsi asciutti con una
// prima riflessione di vasca: un solo buffer mono da circa 36 KB per partita.
let battimani=null,attesaTribuna=null;
function campioneBattimani(){
  if(battimani)return battimani;
  const hz=16000;
  battimani=actx.createBuffer(1,Math.ceil(.56*hz),hz);
  const dati=battimani.getChannelData(0);
  let seme=12017;
  for(const [inizio,ampiezza] of [[.035,.33],[.093,.5],[.169,.42],[.235,.66],[.315,.50],[.392,.62]]){
    const base=Math.round(inizio*hz);
    let lento=0,veloce=0;
    for(let i=0;i<.10*hz;i++){
      seme=(Math.imul(seme,1664525)+1013904223)>>>0;
      const rumore=seme/2147483648-1,t=i/hz;
      lento+=.14*(rumore-lento);veloce+=.75*(rumore-veloce);
      const impulso=(veloce-lento)*Math.min(1,t/.001)*Math.exp(-t*66)*ampiezza;
      dati[base+i]+=impulso;
      dati[base+i+704]+=impulso*.18;
    }
  }
  return battimani;
}
export function apriAttesaTribuna(){
  if(!puoSuonare()||attesaTribuna)return;
  try{
    const fonte=actx.createBufferSource(),livello=actx.createGain();
    fonte.buffer=campioneBattimani();livello.gain.value=.065;
    fonte.connect(livello);livello.connect(busDecorativo());
    attesaTribuna={fonte,livello};
    fonte.onended=()=>{
      if(attesaTribuna?.fonte===fonte)attesaTribuna=null;
      fonte.disconnect();livello.disconnect();
    };
    fonte.start();
  }catch{attesaTribuna=null;}
}
export function chiudiAttesaTribuna(){
  if(!attesaTribuna)return;
  const {fonte,livello}=attesaTribuna;attesaTribuna=null;
  try{
    const t=actx.currentTime;
    livello.gain.setTargetAtTime(0,t,.016);
    fonte.stop(t+.065);
  }catch{}
}
