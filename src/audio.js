// ================= AUDIO =================
// v1.66: solo registrazioni vere, in public/audio/effetti (fonti e licenze in LICENZA.txt). Nessun suono costruito dal programma:
// se un file manca o non si è ancora caricato c'è silenzio, mai un sostituto finto.
export let actx=null;
let effettiAttivi=true;
export function abilitaEffetti(attivi){ effettiAttivi=attivi; if(attivi) caricaEffetti(); else fermaTribuna(); }
const puoSuonare=()=>effettiAttivi&&actx?.state==='running'&&!globalThis.document?.hidden;
// Le registrazioni e il loro volume. I file hanno tutti lo stesso picco (-3 dB): qui si decide quanto pesa ciascuno in partita.
const VOLUME={
  'fischio-corto':.24, fischio:.24, 'fischio-lungo':.24, sirena:.24,
  acqua:.5, mano:.34, palo:.5, esultanza:.6, applauso:.3,
};
const registrazioni=new Map();
let caricamento=null;
// L'MP3 può cominciare con qualche centesimo di silenzio, diverso da un telefono all'altro: si parte dal primo suono vero,
// altrimenti il colpo sulla palla arriverebbe in ritardo.
function inizioDelSuono(buffer){
  const dati=buffer.getChannelData(0);
  let picco=0;
  for(const x of dati)picco=Math.max(picco,Math.abs(x));
  const primo=dati.findIndex(x=>Math.abs(x)>picco*.02);
  return Math.max(0,primo/buffer.sampleRate-.002);
}
// Circa 120 KB in tutto, una volta sola. Un file non arrivato si riprova alla partita dopo.
export function caricaEffetti(){
  if(!effettiAttivi||!actx?.decodeAudioData)return Promise.resolve();
  return caricamento||=Promise.all(Object.keys(VOLUME).filter(nome=>!registrazioni.has(nome)).map(async nome=>{
    const r=await fetch(`./audio/effetti/${nome}.mp3`);
    if(!r.ok)throw Error(`effetto ${nome}: ${r.status}`);
    const buffer=await actx.decodeAudioData(await r.arrayBuffer());
    registrazioni.set(nome,{buffer,inizio:inizioDelSuono(buffer)});
  }).map(p=>p.catch(e=>console.warn('Effetto sonoro non caricato',e)))).then(()=>{
    if(registrazioni.size<Object.keys(VOLUME).length)caricamento=null;
  });
}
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
// Lo stesso fischio identico ogni volta suona finto: il tono cambia di poco, a giro fisso (niente caso della partita).
const TONI=[1,.985,1.012,.994,1.02];
let giroToni=0;
function suona(nome,{volume=1,tono=1,ritardo=0,diretto=false,salita=0,salta=0}={}){
  const r=registrazioni.get(nome);
  if(!r||!puoSuonare())return null;
  try{
    const fonte=actx.createBufferSource(),livello=actx.createGain();
    fonte.buffer=r.buffer;
    fonte.playbackRate.value=tono*TONI[giroToni++%TONI.length];
    livello.gain.value=VOLUME[nome]*volume;
    if(salita){      // la voce della tribuna che cresce invece di partire di colpo
      const da=actx.currentTime+ritardo;
      livello.gain.setValueAtTime(0,da); livello.gain.linearRampToValueAtTime(VOLUME[nome]*volume,da+salita);
    }
    fonte.connect(livello); livello.connect(diretto?actx.destination:decorativeDestination());
    fonte.onended=()=>{ fonte.disconnect(); livello.disconnect(); };
    fonte.start(actx.currentTime+ritardo,r.inizio+salta);
    return {fonte,livello};
  }catch{ return null; }
}
export function initAudio(){
  try{ if(!actx){ const AC=window.AudioContext||window.webkitAudioContext; if(AC) actx=new AC(); } if(actx&&actx.resume) actx.resume(); }catch(e){}
  caricaEffetti();
}

// Il fischietto dell'arbitro: tre fischi, corto per le riprese, normale per il fallo, lungo per gol, espulsioni e inizio.
export function whistle(len=0.35,ritardo=0){
  suona(len<.3?'fischio-corto':len<.5?'fischio':'fischio-lungo',{ritardo,diretto:true});
}
// v1.56: il controfallo si riconosce anche a orecchio, con due fischi (uno breve e uno più lungo); il fallo semplice ne ha uno solo
export function fischioControfallo(){ whistle(.14); whistle(.34,.34); }
// La tromba del tavolo: tempo d'azione scaduto e fine del tempo.
export function sirena(lunga=false){ suona('sirena',{tono:lunga?.94:1,diretto:true}); }

// Pallone: ogni colpo nasce dall'urto vero e la forza decide il volume.
const forza=(v,minima,piena)=>Math.min(1,Math.max(0,(v-minima)/(piena-minima)));
export function urtoLegno(velocita=20,tipo='palo'){ suona('palo',{volume:.2+.8*forza(velocita,3,22),tono:tipo==='traversa'?.8:.9}); }
export function urtoAcqua(velocita,radente){
  const f=forza(velocita,2,20); if(f>0)suona('acqua',{volume:f,tono:(radente?1.12:.92)+.1*f});
}
export function urtoPortiere(velocita,parte){
  const f=forza(velocita,2,20); if(f>0)suona('mano',{volume:.25+.75*f,tono:parte==='mano'?1.08:.8});
}
// La presa di un passaggio: più piano di una parata.
export function presaPalla(velocita){
  const f=forza(velocita,3,22); if(f>0)suona('mano',{volume:.12+.4*f,tono:1.2});
}

// ---- Tribuna ----
let voci=[];      // reazioni in corso: { fonte, livello, attesa, onda }
function tribuna(nome,opzioni,{attesa=false,onda=false}={}){
  const s=suona(nome,opzioni); if(!s)return null;
  const v={...s,attesa,onda},fine=s.fonte.onended;
  voci.push(v);
  s.fonte.onended=()=>{ voci=voci.filter(x=>x!==v); fine(); };
  return v;
}
function sfuma(v,secondi){
  try{ const t=actx.currentTime; v.livello.gain.setTargetAtTime(0,t,secondi/4); v.fonte.stop(t+secondi); }catch{}
}
function fermaTribuna(){ for(const v of voci)sfuma(v,.12); }
// Il gol: l'esplosione della tribuna, un attimo dopo il fischio. Mai rigiocata nel replay. Più forte nel finale punto a punto (v1.68).
export function boatoGol(volume=1){ chiudiAttesaTribuna(); for(const v of voci)if(v.onda)sfuma(v,.6); tribuna('esultanza',{ritardo:.12,volume}); }
// Applausi per una parata o la fine del tempo; non si sommano fra loro.
export function applauso(volume=1){ if(!voci.some(v=>!v.attesa&&!v.onda))tribuna('applauso',{volume}); }
// Palla in area: qualche battimani dal settore vicino, che si spegne appena l'occasione finisce.
export function apriAttesaTribuna(volume=.45){ if(!voci.some(v=>!v.onda))tribuna('applauso',{volume},{attesa:true}); }
export function chiudiAttesaTribuna(){ for(const v of voci)if(v.attesa)sfuma(v,.25); }
// Finale punto a punto (v1.68): la stessa registrazione del tifo, più piano e in crescita, a ondate. Al massimo due insieme; ogni
// ondata comincia da un altro punto della registrazione, così non si riconosce la ripetizione.
const PARTENZE=[0,1.1,.5,1.6];
let giroOnde=0;
export function ondataTribuna(volume){
  if(voci.filter(v=>v.onda).length>=2)return;
  tribuna('esultanza',{volume,salita:.7,salta:PARTENZE[giroOnde++%PARTENZE.length]},{onda:true});
}
