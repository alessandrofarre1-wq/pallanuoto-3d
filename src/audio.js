// ================= AUDIO =================
export let actx=null;
// La telecronaca usa lo stesso contesto sbloccato dal gesto Gioca. Il bus degli
// effetti decorativi nasce solo quando una voce comincia: funzionalità spenta,
// percorso originale e nessun nodo aggiuntivo. Fischi e sirena restano diretti.
let decorativeBus=null,decorativeContext=null;
export const getAudioContext=()=>actx;
export function duckDecorative(active){
  if(!actx)return;
  try{
    if(decorativeContext!==actx){
      decorativeBus?.disconnect(); decorativeBus=null; decorativeContext=actx;
    }
    if(!decorativeBus){
      if(!active)return;
      decorativeBus=actx.createGain(); decorativeBus.gain.value=1;
      decorativeBus.connect(actx.destination);
    }
    const t=actx.currentTime;
    decorativeBus.gain.cancelScheduledValues(t);
    decorativeBus.gain.setTargetAtTime(active?0.45:1,t,0.04);
  }catch(e){}
}
const decorativeDestination=()=>decorativeContext===actx&&decorativeBus||actx.destination;
export function whistle(len=0.35){
  if(!actx) return;
  try{
    const o=actx.createOscillator(), g=actx.createGain(), lfo=actx.createOscillator(), lg=actx.createGain();
    o.type='square'; o.frequency.value=2800; lfo.frequency.value=28; lg.gain.value=160;
    lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(actx.destination);
    const t=actx.currentTime; g.gain.setValueAtTime(0.035,t); g.gain.exponentialRampToValueAtTime(0.0005,t+len);
    o.start(t); lfo.start(t); o.stop(t+len); lfo.stop(t+len);
  }catch(e){}
}
export function initAudio(){
  try{ if(!actx){ const AC=window.AudioContext||window.webkitAudioContext; if(AC) actx=new AC(); } if(actx&&actx.resume) actx.resume(); }catch(e){}
}
// segnale breve: gli ultimi 5 secondi dell'azione (uno al secondo, più acuto alla fine) e la sirena allo scadere
export function bip(freq=880,len=0.09,vol=0.05){
  if(!actx) return;
  try{
    const o=actx.createOscillator(), g=actx.createGain(); o.type='sine'; o.frequency.value=freq; o.connect(g); g.connect(actx.destination);
    const t=actx.currentTime; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0005,t+len); o.start(t); o.stop(t+len);
  }catch(e){}
}

// Accento breve delle azioni firma. Solo al gol reale, mai rigiocato nel replay;
// sintetizzato sul dispositivo, senza file remoti o numeri casuali della partita.
export function accentoGol(firma='GOL'){
  if(!actx) return;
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
  if(!actx)return;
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
