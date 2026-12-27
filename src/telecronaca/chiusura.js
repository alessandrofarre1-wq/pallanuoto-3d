// Posizione di uscita nel PCM già decodificato della registrazione corrente.
// Una battuta ordinaria arriva sempre alla fine. Per un evento rapido si cerca
// una pausa sostenuta; solo un esito decisivo autorizza la dissolvenza di ripiego.
export const PRECEDENZA = Object.freeze({ fine: 0, azione: 1, gol: 2 });
const LIMITE = Object.freeze({ azione: .70, gol: .48 });
const BLOCCO = .01, PAUSA = 8;

export function fineRegistrazione(buffer, da, precedenza) {
  const fine = buffer.duration, limite = LIMITE[precedenza];
  // Anche un cognome breve con un attacco e una coda di respiro
  // mantiene l’ultima sillaba prima di chiamare il gol seguente.
  if (!limite || fine - da <= limite || precedenza === 'gol' && fine <= 1 && fine - da <= .58) return { modo: 'intera', posizione: fine };
  // Un silenzio tra verbo e complemento può sembrare un punto al rilevatore.
  // Una chiamata breve già ben avviata si può completare. Il gol può ancora
  // interrompere la coda più lunga concessa a tiro, legno o sanzione.
  const residuo = fine - da;
  if (fine <= 1.90 && (precedenza === 'azione' && da >= .10 && residuo <= 1.26
      || precedenza === 'gol' && da >= .24 && residuo <= 1.06)) {
    return { modo: 'intera', posizione: fine };
  }
  const ultimo = Math.min(fine, da + limite);
  // Per un gol aspettiamo una vera pausa fino al limite; sul parlato
  // continuo la dissolvenza parte prima, lasciando tempo all'attacco di voce.
  const limiteSfumata = Math.min(ultimo, da + .39);
  let ripiego = limiteSfumata;
  if (typeof buffer.getChannelData === 'function' && buffer.sampleRate > 0) {
    // Tutte le voci del manifest sono mono, con livello di sonorità normalizzato.
    const dati = buffer.getChannelData(0), frequenza = buffer.sampleRate;
    const passo = Math.max(1, Math.round(frequenza * BLOCCO));
    const max = Math.min(dati.length, Math.floor((ultimo + .04) * frequenza));
    let quieti = 0, minimo = Infinity;
    for (let i = Math.max(0, Math.ceil(da * frequenza)); i + passo <= max; i += passo) {
      let energia = 0, picco = 0;
      for (let j = i; j < i + passo; j++) {
        const valore = dati[j];
        energia += valore * valore;
        picco = Math.max(picco, Math.abs(valore));
      }
      const media = energia / passo, centro = (i + passo * .5) / frequenza;
      quieti = media <= 0.000063 && picco <= .025 ? quieti + 1 : 0;
      if (quieti >= PAUSA) return { modo: 'pausa', posizione: Math.min(ultimo, centro - .035) };
      if (centro >= limiteSfumata - .12 && centro <= limiteSfumata && media < minimo) { minimo = media; ripiego = centro; }
    }
  }
  return precedenza === 'gol' ? { modo: 'sfumata', posizione: ripiego } : { modo: 'intera', posizione: fine };
}
