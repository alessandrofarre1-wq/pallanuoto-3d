import './video.css';
import {leggiMenuVideo,montaMenuVideo} from './menu-video.js';
import stileTV from './video.css?url';
import {FPS_DIRETTA} from './cadenza.js';

const testi={
  attesa:'Collegamento alla partita…',
  menu:'Scegli la partita sul telefono. La diretta inizierà qui.',
  pausa:'Partita in pausa sul telefono',
  intervallo:'Intervallo',
  fine:'Risultato finale',
};
const intero=n=>Number.isFinite(n)?Math.max(0,Math.ceil(n)):0;
const statoVuoto=()=>({tipo:'video-stato',fase:'attesa',squadre:[],punteggio:[],periodo:0,tempo:0});

function statoPartita(gioco){
  const {game,teams}=gioco;
  let fase='gioco';
  if(game.state==='menu')fase='menu';
  else if(game.state==='pregara')fase='pregara';
  else if(game.state==='paused')fase=game.motivoPausa?.tipo==='tempo'?'intervallo':'pausa';
  else if(game.state==='over'&&!gioco.highlights?.inCorso())fase='fine';
  const stato={tipo:'video-stato',fase,squadre:teams.map(t=>t.name),punteggio:teams.map(t=>intero(t.score)),
    periodo:intero(game.period),tempo:intero(game.clock)};
  if(fase==='intervallo'){stato.periodo=Math.max(1,stato.periodo-1);stato.tempo=0;}
  if(game.rigoriFinali)stato.rigori=game.rigoriFinali.gol.map(intero);
  return stato;
}

function attendiGioco(frame,signal){
  return new Promise((resolve,reject)=>{
    const fine=Date.now()+60000;
    let timer;
    function termina(fn,valore){
      clearTimeout(timer);
      signal?.removeEventListener('abort',annulla);
      fn(valore);
    }
    function annulla(){termina(reject,new DOMException('Collegamento annullato','AbortError'));}
    function verifica(){
      if(signal?.aborted)return annulla();
      let gioco;
      try{gioco=frame.contentWindow?.__pallanuoto;}
      catch{return termina(reject,Error('Apri il gioco e il collegamento TV dallo stesso indirizzo sul telefono.'));}
      if(gioco?.renderer?.domElement&&gioco.apriAudioTV)return termina(resolve,gioco);
      if(Date.now()>=fine||!frame.isConnected)return termina(reject,Error('Il gioco non si è aperto sul telefono. Verifica che la vasca si carichi e riprova il collegamento TV.'));
      timer=setTimeout(verifica,100);
    }
    signal?.addEventListener('abort',annulla,{once:true});
    verifica();
  });
}

// Il gamepad non genera tocchi sul telefono. Il sistema può revocare il
// blocco quando l'app passa in secondo piano o entra in risparmio energetico.
function mantieniSchermoAcceso(doc){
  const api=doc.defaultView.navigator.wakeLock;
  if(!api?.request)return;
  let sentinella,inAttesa=false,chiusa=false,cambiVisibilita=0;
  function cambiaVisibilita(){cambiVisibilita++;void acquisisci();}
  async function acquisisci(){
    if(chiusa||doc.visibilityState!=='visible'||inAttesa||(sentinella&&!sentinella.released))return;
    inAttesa=true;
    const prima=cambiVisibilita;
    try{
      const nuova=await api.request('screen');
      if(chiusa)await nuova.release();
      else sentinella=nuova;
    }catch{/* La partita continua anche se il browser nega il blocco. */}
    finally{
      inAttesa=false;
      if(cambiVisibilita!==prima)void acquisisci();
    }
  }
  doc.addEventListener('visibilitychange',cambiaVisibilita);
  void acquisisci();
  return ()=>{
    chiusa=true;
    doc.removeEventListener('visibilitychange',cambiaVisibilita);
    if(sentinella&&!sentinella.released)void sentinella.release().catch(()=>{});
  };
}

export async function creaTrasmissione(frame,inviaStato,{signal}={}){
  if(typeof RTCPeerConnection!=='function')throw Error('Per trasmettere serve WebRTC. Apri il collegamento sul telefono in Safari o Chrome aggiornato.');
  inviaStato(statoVuoto());
  const gioco=await attendiGioco(frame,signal), canvas=gioco.renderer.domElement;
  if(typeof canvas.captureStream!=='function')throw Error('Questo browser non può trasmettere la vasca. Aggiorna il browser del telefono o usa una TV con WebGL2.');
  let stream,audio,timer,rilasciaSchermo,fineCadenza,chiusa=false,ultimo='';
  const origine=frame.contentWindow,doc=frame.contentDocument;
  const avvisoRotazione=doc.getElementById('ruota'),verticale=origine.matchMedia('(orientation:portrait)');
  const eventiMenu=['focusin','input','change','pointerdown'];
  let pianificato=false;
  function chiudi(){
    if(chiusa)return;
    chiusa=true;
    clearInterval(timer);
    fineCadenza?.();
    rilasciaSchermo?.();
    signal?.removeEventListener('abort',chiudi);
    origine.removeEventListener('pagehide',chiudi);
    origine.removeEventListener('resize',pianifica);
    for(const evento of eventiMenu)doc.removeEventListener(evento,pianifica,true);
    for(const traccia of stream?.getVideoTracks()||[])traccia.stop();
    audio?.chiudi();
  }
  function pianifica(){
    if(pianificato)return;
    pianificato=true;
    queueMicrotask(()=>{pianificato=false;aggiorna();});
  }
  function aggiorna(){
    if(chiusa)return;
    const stato=statoPartita(gioco);
    if(verticale.matches&&avvisoRotazione?.getClientRects().length)stato.ruota=true;
    else stato.menu=leggiMenuVideo(doc);
    const firma=JSON.stringify(stato);
    if(firma!==ultimo){inviaStato(stato);ultimo=firma;}
  }
  try{
    if(signal?.aborted)throw new DOMException('Collegamento annullato','AbortError');
    try{stream=canvas.captureStream(FPS_DIRETTA);}
    catch{throw Error('La vasca non può essere condivisa da questo browser. Riapri il gioco in Safari o Chrome aggiornato sul telefono.');}
    if(!stream.getVideoTracks().length)throw Error('La vasca non produce una traccia video. Riapri il gioco sul telefono e riprova.');
    fineCadenza=gioco.avviaFotogrammiTV?.(stream.getVideoTracks()[0]);
    audio=gioco.apriAudioTV();
    stream.addTrack(audio.traccia);
    signal?.addEventListener('abort',chiudi,{once:true});
    origine.addEventListener('pagehide',chiudi,{once:true});
    origine.addEventListener('resize',pianifica);
    rilasciaSchermo=mantieniSchermoAcceso(frame.ownerDocument);
    for(const evento of eventiMenu)doc.addEventListener(evento,pianifica,true);
    aggiorna();
    timer=setInterval(aggiorna,250);
    return {stream,chiudi};
  }catch(e){chiudi();throw e;}
}

const lettori=new WeakMap();
function monta(elemento){
  if(lettori.has(elemento))return lettori.get(elemento);
  const crea=(tag,classe)=>{
    const el=elemento.ownerDocument.createElement(tag);
    el.className=classe;
    return el;
  };
  const pannello=crea('div','tv-diretta'), video=crea('video','tv-diretta-vasca');
  video.playsInline=true;
  video.autoplay=true;
  const tabellone=crea('div','tv-diretta-tabellone'), gara=crea('div','tv-diretta-gara');
  for(const classe of ['casa','gol','ospiti'])gara.append(crea('span','tv-diretta-'+classe));
  const tempo=crea('span','tv-diretta-tempo'), stato=crea('div','tv-diretta-stato');
  stato.setAttribute('role','status');
  stato.textContent=testi.attesa;
  tabellone.hidden=true;
  tabellone.append(gara,tempo);
  const bottone=crea('button','tv-diretta-audio');
  bottone.type='button';bottone.hidden=true;
  const navigazione=montaMenuVideo(crea);
  pannello.append(video,tabellone,stato,navigazione.menu,bottone);
  elemento.append(pannello);
  const lettore={pannello,video,tabellone,gara,tempo,stato,bottone,navigazione,versione:0};
  lettori.set(elemento,lettore);
  return lettore;
}

export function aggiornaVideo(elemento,dati){
  if(dati?.tipo!=='video-stato')return;
  const {tabellone,gara,tempo,stato,navigazione}=monta(elemento);
  navigazione.aggiorna(dati.ruota?null:dati.menu);
  stato.textContent=dati.ruota?'Ruota il telefono in orizzontale':testi[dati.fase]||'';
  stato.hidden=!stato.textContent||!navigazione.menu.hidden;
  tabellone.hidden=['attesa','menu'].includes(dati.fase);
  if(tabellone.hidden)return;
  const squadre=Array.isArray(dati.squadre)?dati.squadre:[], punteggio=dati.punteggio||[];
  gara.children[0].textContent=String(squadre[0]||'Casa');
  gara.children[1].textContent=intero(punteggio[0])+' – '+intero(punteggio[1]);
  gara.children[2].textContent=String(squadre[1]||'Ospiti');
  const secondi=intero(dati.tempo);
  tempo.textContent=dati.fase==='pregara'?'Prepartita':Array.isArray(dati.rigori)?
    'Rigori '+intero(dati.rigori[0])+' – '+intero(dati.rigori[1]):
    intero(dati.periodo)+'° tempo · '+Math.floor(secondi/60)+':'+String(secondi%60).padStart(2,'0');
}

export function riceviVideo(elemento,stream){
  const lettore=monta(elemento),{video,bottone}=lettore;
  if(video.srcObject===stream)return lettore.ricezione;
  const versione=++lettore.versione;
  for(const vecchia of video.srcObject?.getTracks()||[]){
    if(!stream.getTracks().includes(vecchia))vecchia.stop();
  }
  const corrente=()=>lettore.versione===versione;
  video.srcObject=stream;
  video.muted=false;
  bottone.hidden=true;
  async function riproduci(){
    try{
      await video.play();
      if(corrente())bottone.hidden=true;
    }catch{
      if(!corrente())return;
      video.muted=true;
      bottone.textContent='Attiva l’audio';
      bottone.hidden=false;
      bottone.focus();
      try{await video.play();}
      catch{if(corrente())bottone.textContent='Avvia la diretta';}
    }
  }
  bottone.onclick=()=>{video.muted=false;void riproduci();};
  void riproduci();
  lettore.ricezione={chiudi(){if(corrente())chiudiVideo(elemento);}};
  return lettore.ricezione;
}

export function chiudiVideo(elemento){
  const lettore=lettori.get(elemento);
  if(!lettore)return;
  lettore.versione++;
  lettore.video.pause();
  for(const traccia of lettore.video.srcObject?.getTracks()||[])traccia.stop();
  lettore.video.srcObject=null;
  lettore.bottone.onclick=null;
  lettore.pannello.remove();
  lettori.delete(elemento);
}

// Un comando ricevuto via rete non vale come gesto per Web Audio. Il pulsante
// vive nel documento che possiede il contesto, anche sui browser TV più severi.
export function gestisciAudioTVLocale(frame,{signal}={}){
  const interruzione=new AbortController();
  let timer,bottone,stile,origine;
  function chiudi(){
    interruzione.abort();
    clearInterval(timer);
    bottone?.remove();stile?.remove();
    origine?.removeEventListener('pagehide',chiudi);
    signal?.removeEventListener('abort',chiudi);
  }
  async function installa(){
    let gioco;
    try{gioco=await attendiGioco(frame,interruzione.signal);}
    catch{chiudi();return;}
    if(interruzione.signal.aborted)return;
    origine=frame.contentWindow;
    const doc=frame.contentDocument, audio=gioco.audioTVLocale;
    const sulTelefono=new URLSearchParams(origine.location.search).get('schermo')==='telefono';
    if(!audio||!(origine.AudioContext||origine.webkitAudioContext))return;
    origine.addEventListener('pagehide',chiudi,{once:true});
    function aggiorna(){
      if(!frame.isConnected){chiudi();return;}
      const richiesto=doc.getElementById('selEffetti')?.checked ||
        (doc.getElementById('tcAttiva')?.checked&&Number(doc.getElementById('tcVolume')?.value)>0);
      if(!richiesto||gioco.game.state==='menu'||audio.contesto()?.state==='running'){
        bottone?.remove();bottone=null;
        return;
      }
      if(bottone)return;
      if(!stile){
        stile=doc.createElement('link');stile.rel='stylesheet';stile.href=stileTV;
        doc.head.append(stile);
      }
      bottone=doc.createElement('button');bottone.type='button';
      bottone.className='tv-diretta-audio tv-audio-locale';
      bottone.textContent=sulTelefono?'Tocca per attivare l’audio sulla TV':'Attiva l’audio sulla TV';
      bottone.onclick=()=>{audio.attiva();aggiorna();};
      doc.body.append(bottone);
      if(!sulTelefono)bottone.focus();
    }
    aggiorna();timer=setInterval(aggiorna,500);
  }
  if(!signal?.aborted){
    signal?.addEventListener('abort',chiudi,{once:true});
    void installa();
  }
  return {chiudi};
}
