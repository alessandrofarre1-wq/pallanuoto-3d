import QRCode from 'qrcode';
import { collegaSessione, generaCodice, normalizzaCodice, codiceValido, codiceLeggibile } from './sessione.js';
import { inviaPadLocale } from './pad-video.js';
import { televisoreRiconosciuto } from './dispositivo.js';
import { avviaController } from './controller.js';
import { creaTrasmissione, riceviVideo, aggiornaVideo, chiudiVideo, gestisciAudioTVLocale } from './video.js';

const el = id => document.getElementById(id);
const invito = el('tv-lobby');
const partita = el('partita-tv');
const video = el('video-tv');
const comandi = el('controller-tv');
const opzioni = el('esci-tv');
const stato = el('stato');
const graficaAbbinata = el('grafica-abbinata');
const smartTV = televisoreRiconosciuto(navigator.userAgent);
let webglLocale;
let tv = false, graficaSulTelefono = false, collegata = false;
let sessione, frame, controller, trasmissione, avvioVideo, ultimoStato, audioLocale, verificaGioco, padVideo;
let codice, generazione = 0, prossimoTentativo;
let dettagliVisibili = false, misureCorrenti;
const dettagli = el('misure-video');
function mostraMisure() {
  let presenti = false;
  for (const riga of dettagli.children) {
    const chiave = riga.dataset.misura, valore = misureCorrenti?.[chiave];
    riga.hidden = !Number.isFinite(valore);
    if (!riga.hidden) {
      const testo = chiave === 'fps' ? valore.toLocaleString('it-IT', {maximumFractionDigits:1}) + ' fps'
        : valore < 1 ? '<1 ms' : Math.round(valore) + ' ms';
      riga.querySelector('dd').textContent = testo;
      presenti = true;
    }
  }
  dettagli.hidden = !presenti;
}

function mostra(area) {
  dettagliVisibili = false;
  dettagli.hidden = true;
  for (const sezione of [invito, partita, video, comandi]) sezione.hidden = sezione !== area;
  opzioni.hidden = area === invito;
}
function pannello(titolo, istruzione, testo, elementi = []) {
  mostra(invito);
  el('riprova').textContent = 'Riprova';
  el('titolo').textContent = titolo;
  el('istruzione').textContent = istruzione;
  stato.textContent = testo;
  for (const id of ['pad-locale','riprova','scollega','scelta-grafica','invito-qr','inserisci','scelte-telefono'])
    el(id).hidden = !elementi.includes(id);
}
function mandaAlGioco(messaggio) {
  frame?.contentWindow?.postMessage({ ...messaggio, waterpoloTV: 1 }, location.origin);
}
function chiudiControlli() {
  misureCorrenti = null;
  clearTimeout(verificaGioco);
  audioLocale?.chiudi();
  audioLocale = null;
  padVideo?.chiudi();
  padVideo = null;
  controller?.chiudi();
  controller = null;
  avvioVideo?.abort();
  avvioVideo = null;
  trasmissione?.chiudi();
  trasmissione = null;
  chiudiVideo(video);
}
function reset() {
  ++generazione;
  collegata = false;
  mandaAlGioco({ tipo:'scollega' });
  chiudiControlli();
  sessione?.chiudi();
  sessione = null;
  frame?.remove();
  frame = null;
  ultimoStato = null;
}
function puoDisegnare() {
  const tela = document.createElement('canvas');
  try {
    const gl = tela.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}
// Anche i televisori lenti possono esporre WebGL2. La prova serve soltanto
// quando chi gioca chiede esplicitamente di eseguire il motore sul televisore.
function verificaGraficaLocale() {
  webglLocale ??= puoDisegnare();
  if (!webglLocale) {
    graficaAbbinata.value = 'telefono';
    graficaAbbinata.querySelector('[value=tv]').disabled = true;
    el('pad-locale').hidden = true;
    stato.textContent = typeof RTCPeerConnection === 'function'
      ? 'La grafica 3D del televisore non è disponibile. Collega il telefono con il QR o il codice.'
      : 'Questo browser non supporta la grafica 3D né il collegamento al telefono.';
  }
  return webglLocale;
}
function creaGioco(dispositivo) {
  if (frame) return frame;
  frame = document.createElement('iframe');
  frame.title = 'WATERPOLO 7';
  frame.allow = 'autoplay; fullscreen; gamepad';
  const url = new URL('./index.html', location.href);
  url.searchParams.set('schermo', dispositivo);
  frame.src = url.href;
  partita.append(frame);
  return frame;
}
function avviaTV() {
  if (graficaSulTelefono) {
    mostra(video);
    padVideo ??= inviaPadLocale(dato => sessione?.invia(dato));
    aggiornaVideo(video, {tipo:'video-stato', fase:'attesa'});
  } else {
    mostra(partita);
    const gioco = creaGioco('tv');
    gioco.focus();
    audioLocale ??= gestisciAudioTVLocale(gioco);
    clearTimeout(verificaGioco);
    verificaGioco = setTimeout(() => {
      if (frame !== gioco || gioco.contentWindow?.__pallanuoto?.renderer) return;
      if (!collegata) { mostraErrore('La TV non è riuscita ad aprire la vasca. Riprova con la grafica del telefono.'); return; }
      chiudiControlli();
      gioco.remove();
      frame = null;
      ultimoStato = null;
      graficaSulTelefono = true;
      avviaTV();
    }, 35000);
  }
  sessione?.invia({ tipo:'modo', modo:graficaSulTelefono ? 'video' : 'nativo' });
  if (ultimoStato && !graficaSulTelefono) sessione?.invia(ultimoStato);
}
async function avviaTelefono(modo) {
  if (modo === 'nativo') {
    mostra(comandi);
    if (!controller) controller = avviaController(comandi, dato => sessione?.invia(dato));
    if (ultimoStato) controller.aggiorna(ultimoStato);
    return;
  }
  if (modo !== 'video' || avvioVideo) return;
  controller?.chiudi();
  controller = null;
  avvioVideo = new AbortController();
  const { signal } = avvioVideo;
  mostra(partita);
  try {
    const gioco = creaGioco('telefono');
    gioco.focus();
    audioLocale ??= gestisciAudioTVLocale(gioco, {signal});
    const diretta = await creaTrasmissione(gioco, dato => sessione?.invia(dato), { signal });
    if (signal.aborted) { diretta.chiudi(); return; }
    trasmissione = diretta;
    sessione.trasmetti(diretta.stream);
  } catch (e) {
    if (signal.aborted) return;
    sessione?.invia({tipo:'errore-video'});
    mostraErrore(e.message);
  }
}
function mostraErrore(testo) {
  reset();
  const azioni = ['riprova'];
  if (!tv) azioni.push('inserisci');
  else if (webglLocale !== false) azioni.push('pad-locale');
  pannello('Collegamento interrotto', testo, '', azioni);
  prossimoTentativo = () => tv ? invita() : collegaTelefono(codice);
}
function creaSessione() {
  if (typeof RTCPeerConnection !== 'function') {
    mostraErrore('Questo browser non supporta il collegamento al telefono tramite WebRTC.');
    return;
  }
  const corrente = generazione;
  const attiva = fn => (...args) => { if (corrente === generazione) fn(...args); };
  sessione = collegaSessione({
    codice, televisore:tv,
    pronta:attiva(() => { stato.textContent = tv ? 'In attesa del telefono.' : 'Collegamento alla TV…'; }),
    collegato:attiva(() => { collegata = true; if (tv) avviaTV(); }),
    scollegato:attiva(() => {
      collegata = false;
      mandaAlGioco({tipo:'scollega'});
      chiudiControlli();
      if (tv) {
        pannelloTV(frame ? 'Telefono scollegato. Per riprendere la partita, inquadra di nuovo il QR.'
          : 'Telefono scollegato. Inquadra di nuovo il QR per collegarti.');
      } else {
        mostraErrore('La TV si è scollegata. Verifica che la pagina sia ancora aperta.');
      }
    }),
    errore:attiva(tipo => {
      if (tipo === 'unavailable-id' && tv) { invita(); return; }
      const testo = tipo === 'peer-unavailable' ? 'Codice scaduto o TV scollegata. Controlla il codice sulla TV.'
        : tipo === 'video' ? 'La trasmissione video si è interrotta.'
        : 'Il collegamento non si è aperto. Verifica la connessione a Internet e riprova sulla stessa rete Wi-Fi.';
      mostraErrore(testo);
    }),
    messaggio:attiva(dato => {
      if (tv) {
        if (dato.tipo === 'pad' && invito.hidden && !graficaSulTelefono) mandaAlGioco(dato);
        if (dato.tipo === 'sospendi' && !graficaSulTelefono) mandaAlGioco({tipo:'scollega'});
        if (dato.tipo === 'video-stato' && graficaSulTelefono) aggiornaVideo(video, dato);
        if (dato.tipo === 'errore-video' && graficaSulTelefono) mostraErrore('Il telefono non è riuscito a trasmettere il gioco.');
      } else if (dato.tipo === 'pad' && avvioVideo) {
        mandaAlGioco(dato);
      } else if (dato.tipo === 'modo') {
        void avviaTelefono(dato.modo);
      } else if (dato.tipo === 'stato') {
        ultimoStato = dato;
        controller?.aggiorna(dato);
      }
    }),
    misureVideo:attiva(misure => {
      misureCorrenti = misure;
      if (dettagliVisibili) mostraMisure();
    }),
    filmato:attiva(stream => { if (tv && graficaSulTelefono) riceviVideo(video, stream); })
  });
}
function pannelloTV(testo) {
  const istruzione = graficaSulTelefono
    ? 'Inquadra il QR. Il telefono esegue il gioco e lo trasmette alla TV. Puoi giocare con il touch o con un gamepad.'
    : 'Inquadra il QR. La TV esegue il gioco e il telefono controlla la partita con il touch o con un gamepad.';
  const azioni = ['invito-qr'];
  // Un gioco locale in pausa si può riprendere anche dopo aver perso il telefono.
  if (!frame) azioni.push('scelta-grafica');
  if (webglLocale !== false) azioni.push('pad-locale');
  graficaAbbinata.value = graficaSulTelefono ? 'telefono' : 'tv';
  pannello('Gioca sulla TV', istruzione, testo, azioni);
}
function invita() {
  reset();
  tv = true;
  codice = generaCodice();
  graficaSulTelefono = true;
  el('torna').href = smartTV || !el('torna').dataset.dalGioco ? './tv.html?home=1' : './?gioco=1';
  pannelloTV('Apertura del collegamento…');
  el('codice').textContent = codiceLeggibile(codice);
  const url = new URL(location.pathname, location.origin);
  url.hash = 'pad=' + codice;
  el('qr').hidden = false;
  QRCode.toCanvas(el('qr'), url.href, {width:320, margin:4}).catch(() => {
    el('qr').hidden = true;
    stato.textContent = 'Sul telefono scegli Gioca sulla TV e inserisci il codice.';
  });
  creaSessione();
}
function collegaTelefono(scelto) {
  reset();
  tv = false;
  codice = scelto;
  pannello('Collega il telefono', 'TV ' + codiceLeggibile(codice), 'Apertura del collegamento…', ['inserisci']);
  el('codice-tv').value = codiceLeggibile(codice);
  creaSessione();
}
function scegliTelefono() {
  el('torna').href = './?gioco=1';
  reset();
  tv = false;
  pannello('Gioca sulla TV', 'Apri WATERPOLO 7 sulla TV e scegli Gioca sulla TV. Inquadra il QR oppure inserisci il codice qui.', '', ['inserisci','scelte-telefono']);
}
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin ||
      e.data?.waterpoloTV !== 1 || e.data.tipo !== 'stato') return;
  ultimoStato = e.data;
  if (tv && collegata) sessione.invia(e.data);
});
el('inserisci').onsubmit = e => {
  e.preventDefault();
  const scelto = normalizzaCodice(el('codice-tv').value);
  if (!codiceValido(scelto)) { stato.textContent = 'Inserisci gli otto caratteri mostrati sulla TV.'; return; }
  location.hash = 'pad=' + scelto;
  collegaTelefono(scelto);
};
el('come-tv').onclick = invita;
el('pad-locale').onclick = () => {
  if (!verificaGraficaLocale()) return;
  // Se il telefono si scollega durante una gara, il gamepad può riprendere dallo stesso punto.
  ++generazione;
  collegata = false;
  chiudiControlli();
  sessione?.chiudi();
  sessione = null;
  graficaSulTelefono = false;
  avviaTV();
};
graficaAbbinata.onchange = () => {
  if (graficaAbbinata.value === 'tv' && !verificaGraficaLocale()) return;
  graficaSulTelefono = graficaAbbinata.value === 'telefono';
  pannelloTV(stato.textContent);
};
el('riprova').onclick = () => prossimoTentativo?.();
opzioni.onclick = () => {
  const direttaMobile = !tv && !!avvioVideo;
  mandaAlGioco({tipo:'scollega'});
  if (!tv && !direttaMobile) {
    controller?.chiudi();
    controller = null;
    sessione?.invia({tipo:'sospendi'});
  }
  pannello('Collegamento', tv && !collegata ? 'Gamepad collegato alla TV.' : 'Telefono e TV collegati.', '', ['riprova','scollega']);
  dettagliVisibili = tv && graficaSulTelefono && collegata;
  if (dettagliVisibili) mostraMisure();
  el('riprova').textContent = 'Torna alla partita';
  prossimoTentativo = () => {
    if (tv) {
      if (graficaSulTelefono) mostra(video);
      else { mostra(partita); frame?.focus(); }
    } else if (direttaMobile) {
      mostra(partita);
      frame?.focus();
    } else {
      void avviaTelefono('nativo');
    }
  };
};
el('scollega').onclick = () => {
  if (tv) { invita(); return; }
  history.replaceState(null, '', location.pathname + location.search);
  scegliTelefono();
};
addEventListener('pagehide', reset);
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
const richiesto = new URLSearchParams(location.hash.slice(1)).get('pad');
if (richiesto && codiceValido(normalizzaCodice(richiesto))) collegaTelefono(normalizzaCodice(richiesto));
else if (richiesto || matchMedia('(pointer:coarse)').matches && !smartTV) scegliTelefono();
else invita();
