// Il tetto è sul lato corto della sorgente. Il browser può sempre scegliere
// un bitrate inferiore in risposta al proprio controllo di congestione.
const profili = [
  {pixel:360, bitrate:600000, fps:30},
  {pixel:540, bitrate:2200000, fps:30},
  {pixel:720, bitrate:3800000, fps:30},
  {pixel:1080, bitrate:6500000, fps:30}
];

function differenza(ora, prima) {
  return Number.isFinite(ora) && Number.isFinite(prima) && ora >= prima ? ora - prima : undefined;
}

function pressione(report, precedente) {
  const campioni = [...report.values()];
  const video = campioni.find(s => s.type === 'outbound-rtp' && (s.kind || s.mediaType) === 'video' && !s.isRemote);
  const remoto = video && (report.get(video.remoteId) || campioni.find(s => s.type === 'remote-inbound-rtp' && s.localId === video.id));
  const riscontro = remoto?.reportsReceived ?? remoto?.timestamp;
  const campione = {video, riscontro};
  const prima = precedente?.video;
  if (!video || !prima || video.id !== prima.id || video.ssrc !== prima.ssrc) return campione;
  const pacchetti = differenza(video.packetsSent, prima.packetsSent);
  const fotogrammi = differenza(video.framesEncoded, prima.framesEncoded);
  // Con la schermata ferma possono uscire pacchetti di servizio o ritrasmessi.
  if (Number.isFinite(fotogrammi) ? fotogrammi < 2 : !(pacchetti >= 5)) return campione;
  campione.attivo = true;

  const trasporto = report.get(video.transportId);
  const percorso = report.get(trasporto?.selectedCandidatePairId) ||
    campioni.find(s => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded');
  const rtt = percorso?.currentRoundTripTime ?? remoto?.roundTripTime;
  const ritrasmessi = differenza(video.retransmittedPacketsSent, prima.retransmittedPacketsSent);
  const attesa = pacchetti > 0 ? differenza(video.totalPacketSendDelay, prima.totalPacketSendDelay) / pacchetti : NaN;
  const codifica = fotogrammi > 0 ? differenza(video.totalEncodeTime, prima.totalEncodeTime) / fotogrammi : NaN;
  const ritrasmissioni = pacchetti > 0 && ritrasmessi !== undefined ? ritrasmessi / pacchetti : NaN;
  const rapportoNuovo = riscontro === undefined || riscontro !== precedente.riscontro;
  const perdita = Math.max(ritrasmissioni || 0, rapportoNuovo ? remoto?.fractionLost || 0 : 0);
  const limite = video.qualityLimitationReason;

  // Secondi per pacchetto/fotogramma; a 30 fps un fotogramma dispone di 33 ms.
  if (attesa > .15 || rtt > .27 || perdita > .10 || codifica > .045) return {...campione, livello:2};
  if (attesa > .045 || rtt > .13 || perdita > .035 || codifica > .029 || (limite === 'cpu' && codifica > .023))
    return {...campione, livello:1};
  const reteMisurata = Number.isFinite(rtt) || Number.isFinite(ritrasmissioni) || Number.isFinite(remoto?.fractionLost);
  if (reteMisurata && !(rtt > .09 || perdita > .012 || attesa > .025 || codifica > .023)) return {...campione, livello:0};
  return campione;
}

// PeerJS aggiunge le tracce prima di restituire la MediaConnection. Si deve
// comunque attendere la risposta SDP: WebKit può rifiutare i parametri prima.
export function regolaInvioVideo(pc) {
  let timer, chiusa = false, inCorso = false, soloBitrate = false, statistichePeer = false;
  let attuale = -1, richiesto = 2, stabilizza = 0, originari, precedenti, dalRicevitore, cattivi = 0, buoni = 0, errori = 0;
  const evento = () => { void campiona(); };
  function chiudi() {
    chiusa = true;
    clearInterval(timer);
    pc?.removeEventListener('signalingstatechange', evento);
    pc?.removeEventListener('connectionstatechange', evento);
  }
  async function applica(sender, indice, lato, nativo) {
    const profilo = profili[indice];
    async function imposta(completo) {
      // Ogni setParameters consuma la transazione di getParameters.
      const parametri = sender.getParameters();
      if (parametri.encodings?.length !== 1) return false;
      const [encoding] = parametri.encodings;
      originari ??= {...encoding};
      if (nativo) {
        const chiavi = completo ? ['maxBitrate','maxFramerate','scaleResolutionDownBy'] : ['maxBitrate'];
        for (const k of chiavi) {
          if (k in originari) encoding[k] = originari[k];
          else delete encoding[k];
        }
      } else {
        encoding.maxBitrate = profilo.bitrate;
        if (completo) {
          encoding.maxFramerate = profilo.fps;
          const v = precedenti?.video;
          // WebRTC può aver già ridotto il formato per la rete: non applicare
          // una seconda riduzione mentre l'uscita è già sotto il nuovo tetto.
          const giaRidotto = indice < attuale && Math.min(v?.frameWidth,v?.frameHeight) <= profilo.pixel;
          if (!giaRidotto) encoding.scaleResolutionDownBy = Math.max(1, lato / profilo.pixel);
        }
      }
      await sender.setParameters(parametri);
      return true;
    }
    try { return await imposta(!soloBitrate); }
    catch (e) {
      if (chiusa || soloBitrate || pc.signalingState !== 'stable' || e.name === 'InvalidStateError') throw e;
      // Alcune versioni di Safari accettano il bitrate ma rifiutano scala o fps.
      const riuscito = await imposta(false);
      if (riuscito) soloBitrate = true;
      return riuscito;
    }
  }
  async function leggiStatistiche(sender) {
    if (!statistichePeer && sender.getStats) {
      try { return await sender.getStats(); }
      catch (e) {
        if (!pc.getStats || !['NotSupportedError','TypeError'].includes(e.name)) throw e;
        statistichePeer = true;
      }
    }
    return pc.getStats(sender.track);
  }
  async function campiona() {
    if (chiusa || inCorso) return;
    if (pc.signalingState === 'closed' || pc.connectionState === 'failed' || pc.connectionState === 'closed') { chiudi(); return; }
    if (pc.signalingState !== 'stable' || !pc.remoteDescription) return;
    const sender = pc.getSenders().find(s => s.track?.kind === 'video');
    if (!sender?.getParameters || !sender.setParameters) { chiudi(); return; }
    inCorso = true;
    try {
      const sorgente = sender.track.getSettings?.() || {};
      const lato = Math.min(sorgente.width, sorgente.height) || 720;
      const massimo = profili.findIndex(p => p.pixel >= Math.min(lato,1080));
      if (attuale < 0 && lato <= 720) {
        // Per una sorgente già adatta alla diretta lascia partire l'encoder con
        // le impostazioni negoziate. La cattura del gioco è limitata a 30 fps.
        attuale = richiesto = massimo;
      }
      if (attuale === richiesto) {
        const report = await leggiStatistiche(sender);
        if (chiusa || pc.signalingState !== 'stable') return;
        const dati = pressione(report, precedenti);
        precedenti = dati;
        // La TV può accumulare ritardo nel decoder anche con una rete sana.
        // Un singolo rapporto della TV vale per un solo intervallo di video attivo.
        let livello = dati.livello;
        if (dati.attivo && dalRicevitore > 0) livello = Math.max(livello || 0, dalRicevitore);
        dalRicevitore = undefined;
        cattivi = livello > 0 ? cattivi + 1 : 0;
        buoni = livello === 0 ? buoni + 1 : 0;
        if (stabilizza > 0) { if (dati.attivo) stabilizza--; }
        else if (livello === 2 || cattivi >= 2) richiesto = Math.max(0, Math.min(massimo,attuale - 1));
        else if (buoni >= 8) richiesto = Math.min(massimo, attuale + 1);
      }
      if (attuale !== richiesto && await applica(sender, richiesto, lato, lato <= 720 && richiesto === massimo) && !chiusa) {
        if (richiesto < attuale) stabilizza = 2;
        attuale = richiesto;
        cattivi = buoni = 0;
      }
      errori = 0;
    } catch {
      // La negoziazione può ricominciare fra due await. Un browser privo
      // delle API opzionali continua con il controllo di congestione WebRTC.
      if (pc.signalingState === 'stable' && ++errori >= 3) chiudi();
    } finally { inCorso = false; }
  }
  if (pc?.getSenders) {
    pc.addEventListener('signalingstatechange', evento);
    pc.addEventListener('connectionstatechange', evento);
    timer = setInterval(evento, 1500);
    evento();
  }
  return {
    chiudi,
    segnalaRicezione(livello) {
      if (!chiusa && [0,1,2].includes(livello)) dalRicevitore = livello;
    }
  };
}
