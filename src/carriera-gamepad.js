// La geometria dei controlli segue anche le colonne che cambiano sul telefono.
function vicino(origine, elementi, direzione) {
  const r = origine.getBoundingClientRect();
  const orizzontale = direzione === 'sinistra' || direzione === 'destra';
  const segno = direzione === 'sinistra' || direzione === 'su' ? -1 : 1;
  let migliore = null, costoMinimo = Infinity;
  for (const elemento of elementi) {
    if (elemento === origine) continue;
    const t = elemento.getBoundingClientRect();
    const dx = (t.left + t.right - r.left - r.right) / 2;
    const dy = (t.top + t.bottom - r.top - r.bottom) / 2;
    const avanti = segno * (orizzontale ? dx : dy);
    if (avanti < 3) continue;
    const allineato = orizzontale ? r.top < t.bottom && t.top < r.bottom : r.left < t.right && t.left < r.right;
    const costo = avanti + Math.abs(orizzontale ? dy : dx) * (allineato ? 0.5 : 2.6);
    if (costo < costoMinimo) { migliore = elemento; costoMinimo = costo; }
  }
  return migliore;
}

function leggiPad() {
  try { return Array.from(navigator.getGamepads?.() || []).find(pad => pad?.connected); }
  catch { return null; } // La Gamepad API può essere bloccata dalla pagina che ospita il gioco.
}

function comandoPad(pad) {
  if (pad.buttons[0]?.pressed) return 'attiva';
  if (pad.buttons[1]?.pressed) return 'indietro';
  if (pad.buttons[12]?.pressed || pad.axes[1] < -.6) return 'su';
  if (pad.buttons[13]?.pressed || pad.axes[1] > .6) return 'giu';
  if (pad.buttons[14]?.pressed || pad.axes[0] < -.6) return 'sinistra';
  if (pad.buttons[15]?.pressed || pad.axes[0] > .6) return 'destra';
  return '';
}

export function attivaPadCarriera(vista) {
  const eventi = new AbortController();
  const opzioni = {signal:eventi.signal};
  let frame = null, precedente = '', ripetiDa = 0, select = null;

  function fineScelta() {
    select?.removeAttribute('data-pad-edit');
    select = null;
  }

  function naviga(cmd) {
    const oggi = vista.querySelector('#car-tab-oggi');
    if (!oggi || !vista.classList.contains('on')) return;
    const dialogo = document.querySelector('dialog[open]');
    if (dialogo && !vista.contains(dialogo)) return;
    const area = dialogo || vista;
    vista.classList.add('car-usa-pad');
    if (select && (!area.contains(select) || select !== document.activeElement)) fineScelta();
    if (select) {
      if (cmd === 'indietro' || cmd === 'attiva') { fineScelta(); return; }
      const passo = cmd === 'su' || cmd === 'sinistra' ? -1 : 1;
      for (let i = select.selectedIndex + passo; i >= 0 && i < select.length; i += passo) {
        if (select.options[i].disabled) continue;
        select.selectedIndex = i;
        select.dispatchEvent(new Event('change', {bubbles:true}));
        break;
      }
      return;
    }
    if (cmd === 'indietro') {
      if (dialogo) dialogo.close();
      else if (oggi.getAttribute('aria-selected') === 'true') vista.querySelector('[data-home]')?.click();
      else { oggi.click(); oggi.focus(); }
      return;
    }

    const elementi = [...area.querySelectorAll('button:enabled, select:enabled, input:enabled, summary, a[href]')]
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
    const attivo = document.activeElement;
    if (!elementi.includes(attivo)) {
      (area.querySelector('[role=tab][aria-selected=true]') || elementi[0])?.focus();
      return;
    }
    if (cmd === 'attiva') {
      if (attivo.tagName === 'SELECT') {
        select = attivo;
        select.dataset.padEdit = 'true';
      } else attivo.click();
      return;
    }
    const seguente = vicino(attivo, elementi, cmd);
    if (seguente) {
      seguente.focus();
      if (seguente.matches('[role=tab]')) seguente.click();
    }
  }

  function ferma() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    precedente = '';
    fineScelta();
  }

  function ciclo(ora) {
    frame = null;
    if (document.hidden || eventi.signal.aborted) return;
    const pad = leggiPad();
    if (!pad) { ferma(); return; }
    const cmd = comandoPad(pad);
    const nuovo = precedente !== cmd;
    if (cmd && (nuovo || (cmd !== 'attiva' && cmd !== 'indietro' && ora >= ripetiDa))) {
      naviga(cmd);
      ripetiDa = ora + (nuovo ? 360 : 155);
    }
    precedente = cmd;
    if (!eventi.signal.aborted) frame = requestAnimationFrame(ciclo);
  }

  function avvia() {
    if (!document.hidden && frame === null && leggiPad()) frame = requestAnimationFrame(ciclo);
  }
  function puntatore() { vista.classList.remove('car-usa-pad'); fineScelta(); }
  window.addEventListener('gamepadconnected', avvia, opzioni);
  window.addEventListener('gamepaddisconnected', () => { if (!leggiPad()) { ferma(); puntatore(); } }, opzioni);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ferma(); else avvia(); }, opzioni);
  vista.addEventListener('pointerdown', puntatore, opzioni);
  // Un tasto ancora premuto mentre si torna dal menu non deve attivare un'altra scheda.
  const pad = leggiPad();
  if (pad) precedente = comandoPad(pad);
  avvia();
  return () => { eventi.abort(); ferma(); puntatore(); };
}
