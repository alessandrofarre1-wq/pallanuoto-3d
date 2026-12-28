// Effetti di partita. Le sorgenti e la lavorazione dei campioni sono in public/audio/effetti/LICENZA.txt.
export let actx=null;
let effettiAttivi=true;
const puoSuonare=()=>effettiAttivi&&actx?.state==='running'&&!globalThis.document?.hidden;
const VOLUME={
  'fischio-corto':.43, fischio:.40, 'fischio-lungo':.37, tabellone:.43,
  acqua:.48, rimbalzo:.47, tuffo:.48, montante:.53, parata:.59, presa:.31, 'presa-2':.31,
  'bracciata-1':.32, 'bracciata-2':.32, 'bracciata-3':.32, 'bracciata-4':.36, 'bracciata-5':.37, 'pubblico-fondo':.26,
  gol:.69, esultanza:.58, applauso:.74, tensione:.48, incitamento:.89,
};
const registrazioni=new Map(), attive=new Set();
const SUONI_DI_FONDO=new Set(['pubblico-fondo','tensione','incitamento','applauso','esultanza','gol','tuffo','bracciata-1','bracciata-2','bracciata-3','bracciata-4','bracciata-5']);
let caricamento=null, busAmbiente=null, busPalla=null, voceAttiva=false;
export const getAudioContext=()=>actx;
let uscita=null;
const trasmissioni=new Set();
function preparaContesto(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!actx&&AC)actx=new AC();
  return actx;
}
export function uscitaAudio(){
  if(!uscita){
    uscita=actx.createGain();
    uscita.connect(actx.destination);
  }
  return uscita;
}
// La traccia esiste anche prima del primo tocco. initAudio sblocca poi lo stesso
// contesto: non serve rinegoziare la chiamata e la gara mantiene il suo mixer.
export function apriAudioTV(){
  const ctx=preparaContesto();
  if(!ctx?.createMediaStreamDestination)throw Error('Questo browser non può trasmettere il suono. Aggiorna il browser del telefono o prova un altro dispositivo.');
  const destinazione=ctx.createMediaStreamDestination(), [traccia]=destinazione.stream.getAudioTracks();
  if(!traccia)throw Error('La traccia audio del telefono non è disponibile. Riapri il collegamento in Safari o Chrome aggiornato.');
  const master=uscitaAudio();
  master.connect(destinazione);
  if(!trasmissioni.size)master.disconnect(ctx.destination);
  trasmissioni.add(destinazione);
  return {traccia,chiudi(){
    if(!trasmissioni.delete(destinazione))return;
    master.disconnect(destinazione);
    traccia.stop();
    if(!trasmissioni.size)master.connect(ctx.destination);
  }};
}
function inizioDelSuono(buffer){
  const dati=buffer.getChannelData(0);
  let picco=0;
  for(const x of dati)picco=Math.max(picco,Math.abs(x));
  const primo=dati.findIndex(x=>Math.abs(x)>picco*.02);
  return Math.max(0,primo/buffer.sampleRate-.002);
}
export function caricaEffetti(){
  if(!effettiAttivi||!actx?.decodeAudioData)return Promise.resolve();
  return caricamento||=Promise.all(Object.keys(VOLUME).filter(nome=>!registrazioni.has(nome)).map(async nome=>{
    try{
      const r=await fetch(`./audio/effetti/${nome}.mp3`);
      if(!r.ok)throw Error(`effetto ${nome}: ${r.status}`);
      const buffer=await actx.decodeAudioData(await r.arrayBuffer());
      registrazioni.set(nome,{buffer,inizio:inizioDelSuono(buffer)});
    }catch(e){console.warn('Effetto sonoro non caricato',e);}
  })).then(()=>{if(registrazioni.size<Object.keys(VOLUME).length)caricamento=null;});
}
function nuovoBus(volumeDuranteLaVoce){
  const bus=actx.createGain();
  bus.gain.value=voceAttiva?volumeDuranteLaVoce:1;
  bus.connect(uscitaAudio());
  return bus;
}
function canaleEffetto(nome){
  if(SUONI_DI_FONDO.has(nome))return busAmbiente??=nuovoBus(.15);
  return busPalla??=nuovoBus(.48);
}
function sfumaDuranteLaVoce(bus,volume,attiva){
  if(!bus)return;
  const gain=bus.gain,t=actx.currentTime;
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
  else {gain.cancelScheduledValues(t);gain.setValueAtTime(gain.value,t);}
  // Una breve attesa al rilascio evita che le gradinate risalgano fra due interventi vicini.
  gain.setTargetAtTime(attiva?volume:1,t+(attiva?0:.10),attiva ? .017 : .20);
}
export function duckDecorative(attiva){
  voceAttiva=attiva;
  sfumaDuranteLaVoce(busAmbiente,.15,attiva);
  sfumaDuranteLaVoce(busPalla,.48,attiva);
}
// Le voci registrate e gli effetti confluiscono nella stessa uscita anche quando
// la destinazione cambia a frase già iniziata.
export const mixerTelecronaca=Object.freeze({getContext:getAudioContext,getOutput:uscitaAudio,duck:duckDecorative});
const TONI=[1,.986,1.012,.994,1.018];
let giroToni=0;
function suona(nome,{volume=1,tono=1,ritardo=0,diretto=false,salita=0,salta=0,pan=0,loop=false}={}){
  const r=registrazioni.get(nome);
  if(!r||!puoSuonare())return null;
  const fonte=actx.createBufferSource(),livello=actx.createGain();
  const stereo=pan&&actx.createStereoPanner?actx.createStereoPanner():null;
  const suono={fonte,livello},dest=diretto?uscitaAudio():canaleEffetto(nome);
  fonte.buffer=r.buffer; fonte.loop=loop;
  fonte.playbackRate.value=loop?1:tono*TONI[giroToni++%TONI.length];
  const da=actx.currentTime+ritardo,ampiezza=VOLUME[nome]*volume;
  livello.gain.value=ampiezza;
  if(salita){livello.gain.setValueAtTime(0,da);livello.gain.linearRampToValueAtTime(ampiezza,da+salita);}
  fonte.connect(livello);
  if(stereo){stereo.pan.value=pan;livello.connect(stereo);stereo.connect(dest);}
  else livello.connect(dest);
  fonte.onended=()=>{
    attive.delete(suono);fonte.disconnect();livello.disconnect();stereo?.disconnect();
  };
  fonte.start(da,loop?0:Math.min(r.inizio+salta,r.buffer.duration*.85));
  attive.add(suono);
  return suono;
}
function sfuma(v,secondi){
  if(!v||v.inChiusura)return;
  v.inChiusura=true;
  const t=actx.currentTime,g=v.livello.gain;
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
  else {g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);}
  g.setTargetAtTime(0,t,secondi/4);
  v.fonte.stop(t+secondi);
}
export function initAudio(){
  try{preparaContesto()?.resume?.()?.catch(()=>{});}
  catch{return;}
  caricaEffetti();
}
export function abilitaEffetti(attivi){
  effettiAttivi=attivi;
  if(attivi)caricaEffetti();else sospendiScenaSonora();
}

export function whistle(len=.35,ritardo=0){
  suona(len<.3?'fischio-corto':len<.5?'fischio':'fischio-lungo',{ritardo,diretto:true});
}
export function fischioControfallo(){whistle(.14);whistle(.34,.34);}
export function sirena(lunga=false){suona('tabellone',{tono:lunga ? .94 : 1,diretto:true});}

const forza=(v,minima,piena)=>Math.min(1,Math.max(0,(v-minima)/(piena-minima)));
export function urtoLegno(velocita=20,tipo='palo'){
  suona('montante',{volume:.2+.8*forza(velocita,3,22),tono:tipo==='traversa' ? .94 : 1});
}
export function urtoAcqua(velocita,radente){
  const f=forza(velocita,2,20);
  if(f>0)suona(radente?'rimbalzo':'acqua',{volume:f,tono:.95+.07*f});
}
export function urtoPortiere(velocita,parte){
  const f=forza(velocita,2,20);
  if(f>0)suona('parata',{volume:.25+.75*f,tono:parte==='mano'?1:.86});
}
let numeroPresa=0;
export function presaPalla(velocita){
  const f=forza(velocita,3,22);
  if(f>0&&puoSuonare())suona(numeroPresa++%2?'presa-2':'presa',{volume:.27+.65*f});
}

// Il microfono segue l'azione inquadrata. Fra più mani che entrano nello
// stesso fotogramma, conserva il contatto più udibile per il fotogramma seguente.
const colpiLeggeri = ['bracciata-1','bracciata-3','bracciata-2'];
const colpiForti = ['bracciata-4','bracciata-5'];
let fondo = null, livelloFondo = 0, bracciate = false, inPregara = false;
let palla = null, destra = null, ampiezzaQuadro = 1;
let contatto = null, prossimoColpo = 0, indiceLeggero = 0, indiceForte = 0;
const APERTI=new Set(['mare','sella','su-siccu','stadio','stadio-roma','sciorba']);
export function sospendiScenaSonora(){
  for(const voce of attive)sfuma(voce,.09);
  fondo=null;livelloFondo=0;bracciate=false;inPregara=false;contatto=null;prossimoColpo=0;
}
export function aggiornaScenaSonora(stato,impianto,posizionePalla,matriceCamera){
  if(!puoSuonare()||!stato){if(fondo||bracciate||attive.size)sospendiScenaSonora();return;}
  const cambiaScena = inPregara !== (stato==='pregara');
  inPregara=stato==='pregara';bracciate=stato==='play';palla=posizionePalla;destra=matriceCamera;
  const altezza=matriceCamera?.[13] ?? 6;
  ampiezzaQuadro=1/(1+.075*Math.max(0,altezza-5));
  if(!cambiaScena && (bracciate || inPregara) && contatto) riproduciBracciata(contatto);
  contatto=null;
  if(stato==='over'){sfuma(fondo,.65);fondo=null;livelloFondo=0;return;}
  const volume=APERTI.has(impianto) ? .68 : 1;
  if(!fondo)fondo=suona('pubblico-fondo',{volume,loop:true,salita:.75});
  else if(livelloFondo!==volume){
    fondo.livello.gain.setTargetAtTime(VOLUME['pubblico-fondo']*volume,actx.currentTime,.25);
  }
  livelloFondo=volume;
}
export function bracciataInAcqua(x,z,intensita){
  if(!bracciate || !palla || !puoSuonare() || actx.currentTime < prossimoColpo || intensita < .28) return;
  const dx=x-palla.x, dz=z-palla.z, distanza=Math.hypot(dx,dz);
  if(distanza>=5.5) return;
  const forzaMano = Math.min(1,intensita);
  const volume = (.18 + .82*forzaMano*forzaMano) * (1-distanza/5.5) * ampiezzaQuadro;
  if(volume < .09 || volume <= (contatto?.volume ?? 0)) return;
  const pan = destra ? Math.max(-.55,Math.min(.55,(dx*destra[0]+dz*destra[2])*.14)) : 0;
  contatto = {volume,pan,forte:forzaMano >= .82};
}
export function acquaInquadrata(tipo, volume, pan){
  if(!inPregara || !puoSuonare()) return;
  if(tipo==='tuffo') {
    suona('tuffo',{volume,pan});
  } else if(actx.currentTime >= prossimoColpo && volume > (contatto?.volume ?? 0)) {
    contatto = {volume,pan,forte:false};
  }
}
function riproduciBracciata({volume,pan,forte}){
  const varianti = forte ? colpiForti : colpiLeggeri;
  const indice = forte ? indiceForte : indiceLeggero;
  if(!suona(varianti[indice % varianti.length], {volume,pan})) return;
  if(forte) indiceForte++; else indiceLeggero++;
  // La nuotata decisa ha recuperi più corti. I rientri restano legati alle mani.
  prossimoColpo=actx.currentTime+(forte ? .27 : .39);
}

// Il crescendo al centro lascia spazio alla voce delle gradinate nel finale.
// Sul gol si spengono entrambi prima del boato.
let reazione=null,attesa=null,onda=null,numeroGol=0;
function presente(v){return v&&attive.has(v)&&!v.inChiusura;}
export function chiudiAttesaTribuna(){sfuma(attesa,.23);attesa=null;}
export function boatoGol(volume=1){
  chiudiAttesaTribuna();sfuma(onda,.24);sfuma(reazione,.25);
  reazione=suona(numeroGol++%3===2?'esultanza':'gol',{ritardo:.12,volume});
}
export function applauso(volume=1){
  if(presente(reazione))return;
  chiudiAttesaTribuna();sfuma(onda,.24);reazione=suona('applauso',{volume});
}
export function apriAttesaTribuna(volume=.45){
  if(!presente(reazione)&&!presente(attesa)&&!presente(onda))attesa=suona('tensione',{volume,salita:.26});
}
export function ondataTribuna(volume,finale=false){
  if(presente(onda)||presente(reazione)&&!finale)return;
  chiudiAttesaTribuna();
  onda=suona('incitamento',{volume:finale?volume*.72:.48+.60*volume,ritardo:finale ? .65 : 0,salita:.7});
}
