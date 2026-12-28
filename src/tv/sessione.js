import { Peer } from 'peerjs';
import { regolaInvioVideo } from './qualita-diretta.js';
import { osservaRicezione, preferisciDiretta } from './riproduzione.js';

const alfabeto = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const metadati = { gioco:'waterpolo7', versione:1 };
const attesaMs = 18000;

export const generaCodice = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alfabeto[n % 32]).join('');
export const normalizzaCodice = testo => String(testo).toUpperCase().replace(/[\s-]/g, '');
export const codiceValido = testo => /^[2-9A-HJ-NP-Z]{8}$/.test(testo);
export const codiceLeggibile = testo => testo.slice(0, 4) + ' ' + testo.slice(4);

function serverSegnale() {
  const indirizzo = import.meta.env.VITE_TV_SEGNALE;
  if (!indirizzo) return {};
  const url = new URL(indirizzo);
  const secure = url.protocol === 'https:';
  return { host:url.hostname, port:Number(url.port || (secure ? 443 : 80)), path:url.pathname, secure };
}
export function collegaSessione({ codice, televisore, pronta, collegato, scollegato, messaggio, filmato, errore, misureVideo }) {
  const idTV = 'wp7-tv-' + codice.toLowerCase();
  const opzioni = serverSegnale();
  const peer = televisore ? new Peer(idTV, opzioni) : new Peer(opzioni);
  let canale, chiamata, controlloVideo, ricezione, chiusa = false, tentativo;
  let attesa = setTimeout(() => errore('rete'), attesaMs);

  function chiudiRicezione() {
    ricezione?.chiudi();
    ricezione = null;
    misureVideo?.(null);
  }
  function chiudiChiamata() {
    chiudiRicezione();
    controlloVideo?.chiudi();
    controlloVideo = null;
    const precedente = chiamata;
    chiamata = null;
    precedente?.close();
  }
  function riceviCanale(connessione) {
    if (chiusa || canale || connessione.label !== 'controller' ||
        connessione.metadata?.gioco !== metadati.gioco || connessione.metadata?.versione !== metadati.versione) {
      connessione.on('open', () => connessione.close());
      return;
    }
    canale = connessione;
    clearTimeout(attesa);
    attesa = setTimeout(() => {
      if (canale === connessione && !connessione.open) {
        connessione.close();
        termina();
      }
    }, attesaMs);
    function termina() {
      if (chiusa || canale !== connessione) return;
      clearTimeout(attesa);
      canale = null;
      chiudiChiamata();
      scollegato();
    }
    connessione.on('data', dato => {
      if (canale !== connessione || !dato || typeof dato !== 'object') return;
      if (dato.tipo === 'pressione-video') {
        if (!televisore) controlloVideo?.segnalaRicezione(dato.livello);
      } else messaggio(dato);
    });
    connessione.on('open', () => {
      clearTimeout(attesa);
      if (!chiusa && canale === connessione) collegato();
    });
    connessione.on('error', termina);
    connessione.on('close', termina);
  }
  peer.on('open', () => {
    if (chiusa) return;
    clearTimeout(attesa);
    pronta();
    if (!televisore && !canale) {
      riceviCanale(peer.connect(idTV, { label:'controller', metadata:metadati, reliable:true, serialization:'json' }));
    }
  });
  peer.on('connection', connessione => {
    if (televisore) riceviCanale(connessione);
    else connessione.close();
  });
  peer.on('call', entrante => {
    if (!televisore || !canale?.open || entrante.peer !== canale.peer || entrante.metadata?.gioco !== metadati.gioco) {
      entrante.close();
      return;
    }
    chiudiChiamata();
    chiamata = entrante;
    chiamata.on('stream', stream => {
      if (chiamata !== entrante) return;
      preferisciDiretta(entrante.peerConnection);
      ricezione ??= osservaRicezione(entrante.peerConnection, (livello, misure) => {
        if (chiamata !== entrante || !canale?.open) return;
        misureVideo?.(misure);
        canale.send({tipo:'pressione-video',livello});
      });
      filmato(stream);
    });
    chiamata.on('close', () => { if (chiamata === entrante) chiudiRicezione(); });
    chiamata.on('error', () => { if (chiamata === entrante) errore('video'); });
    chiamata.answer();
  });
  peer.on('disconnected', () => {
    // Il punto d’incontro può cadere mentre la connessione tra i due dispositivi funziona ancora.
    if (chiusa) return;
    clearTimeout(tentativo);
    tentativo = setTimeout(() => {
      if (!chiusa && peer.disconnected && !peer.destroyed) peer.reconnect();
    }, 1800);
  });
  peer.on('error', e => { if (!chiusa && !canale?.open) errore(e.type || 'rete'); });
  return {
    invia(dato) { if (canale?.open) canale.send(dato); },
    trasmetti(stream) {
      if (televisore || !canale?.open) throw new Error('Il televisore si è scollegato.');
      chiudiChiamata();
      chiamata = peer.call(canale.peer, stream, { metadata:metadati });
      if (!chiamata) throw new Error('Il browser del telefono non riesce a inviare il video.');
      const uscente = chiamata;
      controlloVideo = regolaInvioVideo(uscente.peerConnection);
      uscente.on('close', () => {
        if (chiamata !== uscente) return;
        controlloVideo?.chiudi();
        controlloVideo = null;
        chiamata = null;
      });
      uscente.on('error', () => { if (!chiusa && chiamata === uscente) errore('video'); });
    },
    chiudi() {
      chiusa = true;
      clearTimeout(attesa);
      clearTimeout(tentativo);
      chiudiChiamata();
      canale?.close();
      peer.destroy();
    }
  };
}
