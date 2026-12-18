// Traiettoria della mano nel riferimento del tiratore, metri del modello dalla
// spalla dominante. Il gomito viene risolto a lunghezza costante in pose.js.
// arco e laterale danno profondità e direzione alla traiettoria fra i due estremi.
import { impulsoFinta } from '../finta-movimento.js';

const gesti = {
  larga:     { punta:[.34,.47,.12], arco:.095, laterale:.26, torace:.20 },
  raffica:   { punta:[.16,.55,.09], arco:.025, laterale:.16, torace:.065 },
  polso:     { punta:[.22,.48,.12], arco:.045, laterale:.14, torace:.065 },
  mezza:     { punta:[.15,.56,.11], arco:.050, laterale:.15, torace:.08 },
  bomba:     { punta:[.27,.46,.17], arco:.16,  laterale:.18, torace:.20 },
  spalla:    { punta:[.13,.53,.12], arco:.035, laterale:.11, torace:.24 },
  dietro:    { punta:[.36,.45,.10], arco:.12,  laterale:0,   torace:.12 },
  polsoTeso: { punta:[.02,.60,.08], arco:0,    laterale:0,   torace:0 }
};
const ease = u => u*u*(3-2*u);
export function gestoFintaVista(stile, forma, atto, carica) {
  // La mista alterna due meccaniche complete, non due dimensioni dello stesso arco.
  const tipo = stile === 'mista' ? (forma.piegato ? 'raffica' : 'larga') : stile;
  const g = gesti[tipo] || gesti.larga;
  const fase = impulsoFinta(atto);
  // Spalla e sguardo possono ingannare prima che la mano lasci la tempia.
  // Nella carica dietro la testa l'accenno avanza più tardi e frena davanti.
  const x = tipo === 'dietro' || tipo === 'spalla' ? fase*fase : fase;
  const arco = 4*x*(1-x);
  const ampiezza = forma.largo;
  let punta = g.punta;
  if (forma.piegato && tipo !== 'polsoTeso') {
    // Con il braccio raccolto il gomito resta fuori e il palmo è vicino
    // alla tempia. Il segnale della spalla precede lo spostamento della mano.
    const distanza = tipo === 'spalla' ? .085 : tipo === 'raffica' ? .19 : .15;
    punta = [carica[0]+distanza*(.75+.5*ampiezza), carica[1]+.045, carica[2]+.025];
    const scala = Math.min(1, .40/Math.hypot(...punta));
    punta = punta.map(v => v*scala);
  } else if (tipo !== 'polsoTeso') {
    // Anche la variante stretta col braccio disteso conserva la lunghezza:
    // punta verso l'alto, mentre quella ampia porta la palla verso la porta.
    const avanti = g.punta[0]*(.45+.70*ampiezza);
    punta = [avanti, Math.sqrt(Math.max(.04,.58**2-avanti**2-g.punta[2]**2)),g.punta[2]];
  }
  const verso = forma.verso;
  const mano = carica.map((v,i) => v+(punta[i]-v)*x);
  mano[1] += g.arco*arco;
  // La palla attraversa il piano della testa lungo un arco alto. Il gomito
  // resta all'esterno anche nei cambi di direzione del mancino.
  mano[2] += verso*g.laterale*(.08+ampiezza)*x;
  if (tipo === 'dietro') mano[0] -= .10*arco;
  if (tipo === 'spalla') mano[0] -= .05*arco;
  const polso = tipo === 'polso' ? ease(x)*.12 : 0;
  const anticipoSpalla = tipo === 'spalla' ? fase*(2-fase) : fase;
  const torace = g.torace*anticipoSpalla*(verso ? -verso : 1);
  return { mano, fase, torace, polso, sguardo: tipo === 'spalla' ? torace*.65 : 0 };
}
