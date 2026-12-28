// Installazione dal browser, indipendente da partita, salvataggi e rendering.
const MEMORIA_AVVISO = 'waterpolo7-avviso-installazione';
const ATTESA_AVVISO_MS = 10000;
const MARGINE_RILEVAMENTO_MS = 750;

function sistemaMobile(nav) {
  // iPadOS può chiedere a Safari i siti desktop e presentarsi come un Macintosh.
  if (/iPad|iPhone|iPod/.test(nav.userAgent) ||
      (/Mac/.test(nav.platform || nav.userAgent) && nav.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(nav.userAgent) || nav.userAgentData?.platform === 'Android') {
    return /SamsungBrowser/i.test(nav.userAgent) ? 'samsung' : 'android';
  }
  return null;
}

export function attivaInstallazione({finestra=window, doc=document, nav=navigator}={}) {
  const trova = id => doc.getElementById(id);
  const guida = trova('pwaGuida'), bottone = trova('pwaInstalla'), stato = trova('pwaStato');
  const dialogo = trova('pwaDialogo'), menu = trova('menu');
  if (!guida || !bottone || !stato || !dialogo || !menu) return () => {};
  const titolo = trova('pwaTitolo'), invito = trova('pwaInvito'), come = trova('pwaCome');
  const passaggi = trova('pwaPassaggi'), installaGuida = trova('pwaInstallaGuida');
  const media = ['standalone', 'fullscreen', 'minimal-ui'].map(m => finestra.matchMedia(`(display-mode: ${m})`));
  const [standalone, schermoIntero, interfacciaMinima] = media;
  const dallaHome = () => nav.standalone === true || standalone.matches || interfacciaMinima.matches;
  const autonoma = () => dallaHome() ||
    (schermoIntero.matches && !doc.fullscreenElement && !doc.webkitFullscreenElement);
  const sistema = sistemaMobile(nav);
  const televisione = finestra.parent && finestra.parent !== finestra &&
    ['tv','telefono'].includes(new URLSearchParams(finestra.location?.search).get('schermo'));
  let proposta = null, installata = false, inCorso = false;
  let attesaFinita = false, memoria = null, provenienza = null, fuoco = null;
  let verificaInCorso = false, timerVerifica;
  try { memoria = finestra.localStorage.getItem(MEMORIA_AVVISO); } catch { /* La preferenza resta nella scheda. */ }
  function ricorda(valore) {
    if (memoria === valore || memoria === 'installata') return;
    memoria = valore;
    osserva.disconnect();
    finestra.clearTimeout(timer);
    finestra.clearTimeout(timerVerifica);
    try { finestra.localStorage.setItem(MEMORIA_AVVISO, valore); } catch { /* Mantieni la scelta in memoria. */ }
  }

  const inHome = () => menu.dataset.vista === 'home' && trova('vHome').classList.contains('on') &&
    menu.getClientRects().length > 0 && !doc.body.matches('.gioco,.pregara,.replay,.replay-attesa-fine');
  function mostraGuida() {
    invito.hidden = come.hidden = true;
    passaggi.hidden = false;
    titolo.textContent = 'Installa WATERPOLO 7';
    for (const sezione of passaggi.querySelectorAll('[data-pwa-sistema]')) {
      sezione.hidden = !!sistema && sezione.dataset.pwaSistema !== sistema;
    }
    titolo.focus({preventScroll:true});
  }
  function apri(da) {
    if (dialogo.open) return;
    provenienza = da;
    fuoco = doc.activeElement;
    // Da un tocco sullo sfondo della Home manca un controllo a cui restituire il focus.
    if (!fuoco || fuoco === doc.body) {
      fuoco = da === 'info' ? trova('pwaApriGuida') : doc.querySelector('#vHome .modalita-home button');
    }
    invito.hidden = come.hidden = false;
    passaggi.hidden = true;
    titolo.textContent = 'Gioca a tutto schermo';
    dialogo.showModal();
    if (da === 'info') mostraGuida();
    else come.focus({preventScroll:true});
  }
  function chiudi(scelta) {
    if (!dialogo.open) return;
    if (scelta) ricorda('chiuso');
    dialogo.close();
    provenienza = null;
    if (fuoco?.isConnected && fuoco.getClientRects().length) fuoco.focus({preventScroll:true});
    fuoco = null;
  }
  function valuta() {
    if (provenienza === 'home' && (!inHome() || autonoma() || installata)) chiudi(false);
    if (televisione || !sistema || memoria || !attesaFinita || verificaInCorso || doc.hidden || autonoma() || installata || !inHome() ||
        doc.querySelector('dialog[open]')) return;
    apri('home');
  }
  function messaggio(testo) {
    stato.textContent = testo;
    trova('pwaEsitoGuida').textContent = testo;
  }
  function aggiorna() {
    const aperta = autonoma();
    // Il solo full screen del browser non dimostra che l'app sia installata.
    if (dallaHome()) ricorda('installata');
    doc.documentElement.classList.toggle('ios-installata', nav.standalone === true);
    guida.hidden = aperta || installata;
    bottone.hidden = installaGuida.hidden = aperta || installata || !proposta;
    bottone.disabled = installaGuida.disabled = inCorso;
    if (aperta || installata) {
      chiudi(false);
      messaggio(aperta ? 'WATERPOLO 7 è aperto come app.' :
        'App installata. Aprila dalla schermata Home per giocare senza le barre del browser.');
    }
    valuta();
  }
  function disponibile(e) { e.preventDefault(); proposta = e; aggiorna(); }
  function completata() { installata = true; ricorda('installata'); proposta = null; aggiorna(); }
  async function installa() {
    if (inCorso || !proposta || autonoma() || installata) return;
    const evento = proposta;
    proposta = null; inCorso = true; aggiorna(); messaggio('');
    try {
      await evento.prompt();
      const scelta = await evento.userChoice;
      if (!installata && !autonoma()) messaggio(scelta?.outcome === 'accepted'
        ? 'Installazione richiesta. Al termine apri WATERPOLO 7 dalla schermata Home.'
        : 'Puoi installare il gioco in seguito dal menu del browser.');
    } catch {
      if (!installata && !autonoma()) messaggio('Per installare il gioco segui le istruzioni per il menu del browser.');
    } finally { inCorso = false; aggiorna(); }
  }

  // Solo gli attributi di navigazione: durante il gioco non osservare i cambiamenti dell'HUD.
  const osserva = new finestra.MutationObserver(valuta);
  if (sistema && !memoria && !autonoma()) {
    osserva.observe(menu, {attributes:true, attributeFilter:['data-vista','style']});
    osserva.observe(trova('vHome'), {attributes:true, attributeFilter:['class']});
    osserva.observe(doc.body, {attributes:true, attributeFilter:['class']});
  }
  const timer = sistema && !memoria && !autonoma() ? finestra.setTimeout(() => {
    attesaFinita = true;
    if (verificaInCorso) timerVerifica = finestra.setTimeout(() => {
      verificaInCorso = false; valuta();
    }, MARGINE_RILEVAMENTO_MS);
    valuta();
  }, ATTESA_AVVISO_MS) : null;
  const eventi = new AbortController();
  // Chrome Android può riconoscere una WebAPK installata prima di questo avviso.
  // Confronta il manifest completo, che cambia con il prefisso di pubblicazione.
  async function cercaInstallazionePrecedente() {
    const manifest = doc.querySelector('link[rel~="manifest"]')?.href;
    if (!sistema || sistema === 'ios' || memoria || autonoma() ||
        typeof nav.getInstalledRelatedApps !== 'function' || !manifest || new URL(manifest).origin !== finestra.location.origin) return;
    verificaInCorso = true;
    try {
      const applicazioni = await nav.getInstalledRelatedApps();
      if (eventi.signal.aborted) return;
      if (Array.isArray(applicazioni) && applicazioni.some(app => app?.platform === 'webapp' && app.url === manifest)) {
        ricorda('installata');
        if (provenienza === 'home' && passaggi.hidden) chiudi(false);
      }
    } catch { /* Il browser può non consentire il rilevamento. Resta la normale guida. */ }
    finally {
      if (!eventi.signal.aborted) {
        verificaInCorso = false; finestra.clearTimeout(timerVerifica); valuta();
      }
    }
  }
  const ascolta = (el, tipo, fn, opzioni={}) => el.addEventListener(tipo, fn, {...opzioni, signal:eventi.signal});
  ascolta(come, 'click', mostraGuida);
  ascolta(trova('pwaApriGuida'), 'click', () => apri('info'));
  ascolta(trova('pwaChiudi'), 'click', () => chiudi(true));
  ascolta(dialogo, 'cancel', e => { e.preventDefault(); chiudi(true); });
  ascolta(dialogo, 'keydown', e => {
    // I tasti del gioco non devono proseguire dalla finestra di installazione.
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); chiudi(true); }
  });
  ascolta(doc, 'visibilitychange', valuta);
  ascolta(doc, 'close', e => { if (e.target !== dialogo) valuta(); }, {capture:true});
  ascolta(finestra, 'storage', e => {
    if (e.key !== MEMORIA_AVVISO || !e.newValue) return;
    memoria = e.newValue;
    osserva.disconnect();
    finestra.clearTimeout(timer);
    finestra.clearTimeout(timerVerifica);
    if (provenienza === 'home') chiudi(false);
  });
  // Dalla schermata Home iOS il disegno usa tutta l'altezza; Safari può scorrere la radice.
  ascolta(finestra, 'scroll', () => {
    if (nav.standalone === true && (finestra.scrollY || finestra.scrollX)) finestra.scrollTo(0,0);
  }, {passive:true});
  ascolta(finestra, 'beforeinstallprompt', disponibile);
  ascolta(finestra, 'appinstalled', completata);
  ascolta(bottone, 'click', installa);
  ascolta(installaGuida, 'click', installa);
  for (const m of media) {
    if (m.addEventListener) m.addEventListener('change', aggiorna);
    else m.addListener?.(aggiorna);
  }
  aggiorna();
  cercaInstallazionePrecedente();
  return () => {
    eventi.abort(); osserva.disconnect(); finestra.clearTimeout(timer); finestra.clearTimeout(timerVerifica); chiudi(false);
    for (const m of media) {
      if (m.removeEventListener) m.removeEventListener('change', aggiorna);
      else m.removeListener?.(aggiorna);
    }
  };
}
if (typeof document !== 'undefined') attivaInstallazione();
