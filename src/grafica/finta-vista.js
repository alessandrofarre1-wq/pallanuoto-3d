// Traiettoria della mano nel riferimento del tiratore, metri del modello dalla
// spalla dominante. Il gomito viene risolto a lunghezza costante in pose.js.
// arco e laterale danno profondità e direzione alla traiettoria fra i due estremi.
import { FINTA_MOVIMENTO, impulsoFinta } from '../finta-movimento.js';
import { FINTA_LATO } from '../taratura.js';
import { gestoVarianteVista } from './finta-varianti-vista.js';
import { braccioVerso } from '../muro.js';

const gesti = {
  larga:     { punta:[.38,.47,.12], arco:.095, laterale:.32, torace:.27 },
  raffica:   { punta:[.16,.55,.09], arco:.022, laterale:.11, torace:.045 },
  polso:     { punta:[.22,.48,.12], arco:.045, laterale:.14, torace:.065 },
  mezza:     { punta:[.15,.56,.11], arco:.050, laterale:.15, torace:.08 },
  bomba:     { punta:[.27,.46,.17], arco:.16,  laterale:.18, torace:.20 },
  spalla:    { punta:[.13,.53,.12], arco:.035, laterale:.08, torace:.30 },
  dietro:    { punta:[.36,.45,.10], arco:.12,  laterale:0,   torace:.12 },
  polsoTeso: { punta:[.02,.60,.08], arco:0,    laterale:0,   torace:0 }
};
const ease = u => u*u*(3-2*u);
const aperturaPolso = Math.PI/9;
const cosApertura = Math.cos(aperturaPolso), sinApertura = Math.sin(aperturaPolso);
export function gestoFintaVista(stile, forma, atto, carica) {
  // v2.10: una variante presa dai video (finta-varianti-vista.js) ha la sua strada della mano e muove anche corpo, braccio libero e gambe; parte dalla
  // stessa carica e ci torna, con gli stessi tempi. fase resta quella del gioco: la usano il busto, il gomito e la posa registrata.
  if (forma.variante) {
    const fase = impulsoFinta(atto), avanti = atto.wind+atto.frusta, ferma = atto.ferma||0, ritorno = atto.t > avanti;
    const recupero = Math.max(.05, (atto.recupero??FINTA_MOVIMENTO.recupero)-ferma);
    const u = Math.max(0, Math.min(1, ritorno ? (atto.t-avanti-ferma)/recupero : atto.t/avanti));
    const v = gestoVarianteVista(forma.variante, carica, u, ritorno, avanti+recupero, forma.verso);
    return { mano:v.mano, fase, torace:v.torace, pendenza:v.pendenza, polso:v.palmo, flessione:0, sguardo:0, variante:v };
  }
  // La mista alterna due meccaniche complete, non due dimensioni dello stesso arco.
  const tipo = stile === 'mista' ? (forma.piegato ? 'raffica' : 'larga') : stile;
  const g = gesti[tipo] || gesti.larga;
  const fase = impulsoFinta(atto);
  // Spalla e sguardo possono ingannare prima che la mano lasci la tempia.
  // Nella carica dietro la testa l'accenno avanza più tardi e frena davanti.
  const x = tipo === 'dietro' || tipo === 'spalla' ? fase*fase : fase;
  const arco = 4*x*(1-x);
  const ampiezza = forma.largo;
  const verso = forma.verso;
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
    // Nella larga il gomito trascina la palla in un arco laterale più basso.
    // La lunghezza comprende già lo spostamento verso il palo: aggiungerlo
    // dopo costringeva l'IK ad accorciare l'apertura visibile al culmine.
    const fianco = tipo==='larga' ? .08+verso*(.10+.28*ampiezza) : g.punta[2];
    punta = [avanti, Math.sqrt(Math.max(.02,.58**2-avanti**2-fianco**2)),fianco];
  }
  const mano = carica.map((v,i) => v+(punta[i]-v)*x);
  mano[1] += g.arco*arco;
  // La palla attraversa il piano della testa lungo un arco alto. Il gomito
  // resta all'esterno anche nei cambi di direzione del mancino.
  if(tipo!=='larga'||forma.piegato){
    // La finta a gomito piegato può essere ampia: è la spalla che porta
    // lateralmente l'intero avambraccio, senza distendere il gomito.
    const apertura=forma.piegato&&g.laterale>0?.14*ampiezza*ampiezza:0;
    mano[2]+=verso*(g.laterale*(.08+ampiezza)+apertura)*x;
  }
  if (tipo === 'polsoTeso' && verso) {
    // Col braccio teso di lato il polso può girare tenendo la palla fuori dal
    // profilo della testa. Incliniamo la stessa leva, senza piegare il gomito.
    const verticale = mano[1], esterno = mano[2];
    mano[1] = cosApertura*verticale - sinApertura*esterno;
    mano[2] = sinApertura*verticale + cosApertura*esterno;
  }
  if (tipo === 'dietro') mano[0] -= .16*arco;
  if (tipo === 'spalla') mano[0] -= .05*arco;
  const polso = tipo === 'polso' ? ease(x)*.12 : 0;
  const anticipoSpalla = tipo === 'spalla' ? fase*(2-fase) : fase;
  const torace = g.torace*anticipoSpalla*(verso ? -verso : 1);
  // Col solo polso l'accenno avviene fra mano e avambraccio. L'ampiezza
  // complessiva è 35 gradi, con un'estensione iniziale e il richiamo.
  const flessione=tipo==='polsoTeso'?-.23+.61*fase:0;
  const pendenza=tipo==='larga' ? (.055+.11*ampiezza)*fase : tipo==='bomba' ? .08*fase : 0;
  return { mano, fase, torace, pendenza, polso, flessione, sguardo: tipo === 'spalla' ? torace*.65 : 0 };
}

// La fisica del muro valuta il lato in coordinate di vasca. La sagoma deve
// mostrare la stessa apertura anche quando si attacca verso l'altra porta.
export function muroFintaVista(d, ora, oriz) {
  const segnale = d.fintaLato;
  if (!segnale?.lato || ora >= segnale.fino) return null;
  const u = 1 - (segnale.fino-ora)/FINTA_LATO.durata;
  if (u <= 0 || oriz >= 1) return null;
  const peso = ease(Math.min(1,u/.22))*ease(Math.min(1,(1-u)/.48))*(1-oriz);
  return {
    braccio:braccioVerso(d,segnale.lato,-d.team.dir)==='D'?1:-1,
    avanti:d.fz*segnale.lato, fianco:d.fx*segnale.lato, peso
  };
}
