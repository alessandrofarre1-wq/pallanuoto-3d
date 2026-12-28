// Le vedute larghe si possono fondere. Fra due primi piani di atleti
// un breve passaggio per il blu evita di sovrapporre visi, arti e corsie.
const dissolvenze = { ingresso: .30, secco: .25, acqua: .27 };
const velature = { tuffo: .24, presentazione: .30, cinque: .25, rientro: .25, cerchio: .26 };
const versoVelatura = new Set(['secco', 'acqua', 'presentazione', 'cinque', 'rientro']);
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
      const entrata = velature[fase] ? 1-curva(t/velature[fase]) : 0;
      const uscita = versoVelatura.has(fase) ? curva((t-durata+.17)/.17) : 0;
      const nero = Math.max(entrata, uscita);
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
