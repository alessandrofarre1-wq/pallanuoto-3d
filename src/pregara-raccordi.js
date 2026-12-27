// Un solo rendering 3D per fotogramma. Conserviamo l'ultimo quadro prima del
// cambio di camera mentre il nuovo piano comincia già a muoversi.
const dissolvenze = { ingresso: .38, secco: .26, tuffo: .20, acqua: .27, cinque: .24, rientro: .22, cerchio: .42 };
const curva = x => { const t = Math.max(0, Math.min(1, x)); return t*t*(3-2*t); };

export function raccordiPregara() {
  const fermo = document.getElementById('pregaraRaccordo');
  const scuro = document.getElementById('pregaraVelatura');
  const ridotto = window.matchMedia('(prefers-reduced-motion: reduce)');
  let destinazione = null;
  return {
    aggiorna(istante, durata, prossimo, sorgente) {
      const { fase, indice, progresso } = istante;
      const t = progresso*durata;
      const mix = destinazione === fase ? 1-curva(t/dissolvenze[fase]) : 0;
      fermo.hidden = ridotto.matches || mix <= 0;
      if (!fermo.hidden) fermo.style.opacity = String(mix);
      const nero = fase === 'acqua' ? curva((t-durata+.24)/.24)
        : fase === 'presentazione' ? 1-curva(t/.30) : 0;
      scuro.hidden = ridotto.matches || nero <= 0;
      if (!scuro.hidden) scuro.style.opacity = String(nero);
      if (prossimo?.indice !== indice+1 || !dissolvenze[prossimo.fase] || ridotto.matches || !sorgente?.width) return;
      const scala = Math.min(1, 960/sorgente.width);
      fermo.width = Math.max(1, Math.round(sorgente.width*scala));
      fermo.height = Math.max(1, Math.round(sorgente.height*scala));
      const ctx = fermo.getContext('2d');
      if (ctx) {
        ctx.drawImage(sorgente, 0, 0, fermo.width, fermo.height);
        destinazione = prossimo.fase;
      }
    },
    chiudi() {
      fermo.hidden = scuro.hidden = true;
      fermo.width = fermo.height = 1;
    },
  };
}
