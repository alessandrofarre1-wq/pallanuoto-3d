// Un live interattivo chiede il buffer più corto. Il browser resta libero di
// ampliarlo in base a rete, decoder e sincronizzazione fra audio e immagine.
export function preferisciDiretta(connessione){
  for(const ricevitore of connessione?.getReceivers?.()||[]){
    for(const proprieta of ['jitterBufferTarget','playoutDelayHint']){
      if(!(proprieta in ricevitore))continue;
      try{
        if(ricevitore[proprieta]!==0)ricevitore[proprieta]=0;
        break;
      }catch{/* Alcuni decoder espongono la proprietà in sola lettura. */}
    }
  }
}

function delta(ora,prima,chiave){
  const attuale=ora[chiave],precedente=prima[chiave];
  return Number.isFinite(attuale)&&Number.isFinite(precedente)&&attuale>=precedente?attuale-precedente:null;
}

export function campionaRicezione(stats,prima,ultimoBuffer){
  const video=[...stats.values()].find(s=>s.type==='inbound-rtp'&&(s.kind||s.mediaType)==='video');
  if(!video||!prima||video.id!==prima.id||video.timestamp<=prima.timestamp)return {video};
  const ricevuti=delta(video,prima,'framesReceived'),decodificati=delta(video,prima,'framesDecoded'),scartati=delta(video,prima,'framesDropped');
  if(!(ricevuti>0||decodificati>0||scartati>0))return {video};
  const ms=video.timestamp-prima.timestamp;
  const fps=decodificati!==null?decodificati*1000/ms:Number.isFinite(video.framesPerSecond)?video.framesPerSecond:null;
  const secondi=delta(video,prima,'jitterBufferDelay'),emessi=delta(video,prima,'jitterBufferEmittedCount');
  const bufferMs=emessi>0&&secondi!==null?1000*secondi/emessi:null;
  const trasporto=stats.get(video.transportId);
  const coppia=stats.get(trasporto?.selectedCandidatePairId)||[...stats.values()].find(s=>s.type==='candidate-pair'&&s.nominated&&s.state==='succeeded');
  const rttMs=Number.isFinite(coppia?.currentRoundTripTime)&&coppia.currentRoundTripTime>=0?coppia.currentRoundTripTime*1000:null;

  // Un menu fermo o un telefono che produce pochi frame non sono indizi di
  // decoder lento. Usiamo il lavoro per frame e gli scarti con un campione attivo.
  const secondiDecode=delta(video,prima,'totalDecodeTime');
  const totali=Math.max(ricevuti||0,(decodificati||0)+(scartati||0));
  const quotaDecode=totali>=4&&decodificati>=2&&secondiDecode!==null?secondiDecode*1000*totali/(decodificati*ms):0;
  const quotaScarti=totali>=6&&scartati>=2?scartati/totali:0;
  const arretrato=ricevuti>=6&&decodificati!==null?(ricevuti-decodificati-(scartati||0))/ricevuti:0;
  const crescita=bufferMs!=null&&ultimoBuffer!=null?bufferMs-ultimoBuffer:0;
  const bufferAlto=emessi>=4&&bufferMs>160&&(crescita>35||ultimoBuffer>160);
  const bufferInAumento=emessi>=4&&bufferMs>90&&crescita>15;
  const livello=quotaDecode>.9||quotaScarti>.22||arretrato>.5||bufferAlto?2:
    quotaDecode>.7||quotaScarti>.07||arretrato>.25||bufferInAumento?1:0;
  return {video,misure:{fps,bufferMs,rttMs},livello};
}

export function osservaRicezione(pc,invia){
  let chiusa=false,timer,prima,ultimoBuffer;
  async function leggi(){
    if(chiusa||typeof pc?.getStats!=='function')return;
    try{
      const stats=await pc.getStats();
      if(chiusa)return;
      const campione=campionaRicezione(stats,prima,ultimoBuffer);
      prima=campione.video;
      ultimoBuffer=campione.misure?.bufferMs;
      if(campione.misure){
        invia(campione.livello,campione.misure);
      }
    }catch{/* La disponibilità delle statistiche dipende dal browser. */}
    if(!chiusa)timer=setTimeout(leggi,1500);
  }
  void leggi();
  return {chiudi(){chiusa=true;clearTimeout(timer);}};
}
