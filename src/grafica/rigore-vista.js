// IL RIGORE COME NEI VIDEO DI ALE (v2.74). «Dovrebbe stare in diagonale con il braccio disteso in acqua, pronto per raccogliere la sfera. La spalla del
// braccio che non tira deve essere di fronte alla porta. Quando l'arbitro fischia il giocatore si alza fino al costume caricando di gambe e fa ruotare
// il busto e le spalle chiudendo il movimento di tiro.» Prima aspettava con le spalle parallele alla porta e restava in alto finché il dito non si alzava.
// Tempi e posizioni letti fotogramma per fotogramma in due rigori veri: 0,82 s da quando il corpo comincia a salire a quando la palla parte; per metà
// salita la mano resta sull'acqua sopra la palla, a braccio teso; poi la raccoglie, la porta alta dietro la testa e il busto si gira verso la porta.
// Chi tira di sinistro fa lo stesso gesto allo specchio (`lato`).
// Solo disegno: p.J, p.ballW e il lancio restano quelli del gioco.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { game } from '../stato.js';
import { SPEED } from '../costanti.js';
import { RITMO_GESTI } from '../ritmo.js';
import { ALZA_TIRA, RIGORE_ARCADE as RA } from '../taratura.js';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from './dimensioni-palla.js';
import { alzaNormale, gomitoGuida, mondo } from './tiro-plask-vista.js';
import { GIUNTURE, giraSchiena, misuraAvambraccio } from './giunture.js';

const limita=x=>Math.max(0,Math.min(1,x)), morbida=x=>{ x=limita(x); return x*x*(3-2*x); };
const GRADI=Math.PI/180;

// Ogni riga: secondi veri dallo stacco della palla (0 = lascia la mano), poi i valori letti nei due video. ATTESA e CARICA sono le due pose in acqua.
// [avanti, su, in fuori]: avanti = verso la porta; in fuori = dalla parte del braccio che tira, per braccio e gamba liberi dalla loro parte.
// spalle: quota della metà delle spalle (m dal pelo dell'acqua) e quanto stanno avanti; giro del bacino e delle spalle (gradi, 0 = petto alla porta,
// + = spalla libera verso la porta, - = spalla che tira verso la porta); quanto il busto pende verso la porta; spalla che tira più alta (+) o più bassa (-);
// quanto pende il bacino: dallo stacco in poi tutto il corpo si butta in avanti e le gambe restano dietro (Ale: «si inclina in avanti, tu lo lasci dritto»)
const CORPO={ attesa:[-.05,.20,60,79,28,-13,24], carica:[-.12,.20,63,82,31,-13,26], tempi:[
  [-.82,-.12,.20,63,82,31,-13,26],
  [-.76,-.08,.21,63,83,28,-13,24],
  [-.645,.05,.24,63,84,22,-13,19],
  [-.58,.14,.26,63,84,18,-12,15],
  [-.48,.28,.27,62,84,13,-11,11],
  [-.385,.37,.26,61,84,8,-11,7],
  [-.328,.405,.25,60,83,5,-12,4],
  [-.285,.43,.24,58,82,2,-12,2],
  [-.24,.45,.23,55,80,1,-12,1],
  [-.19,.465,.23,47,75,2,-9,2],
  [-.155,.47,.24,38,67,4,-5,4],
  [-.125,.47,.26,22,48,7,3,8],
  [-.10,.465,.285,6,27,10,10,12],
  [-.075,.44,.31,-9,4,13,16,17],
  [-.045,.41,.34,-22,-23,16,22,23],
  [0,.38,.39,-34,-45,20,28,30],
  [.03,.35,.42,-39,-54,22,28,33],
  [.065,.31,.45,-44,-62,24,25,36],
  [.095,.28,.475,-47,-67,25,22,38],
  [.175,.18,.52,-51,-74,28,17,42],
  [.32,.02,.56,-51,-76,33,14,47],
  [.60,-.05,.50,-46,-68,28,6,40]] };
// IL BRACCIO CHE TIRA (Ale: «copia esattamente la posizione del braccio del tiro»): da che parte vanno il braccio (spalla-gomito) e poi l'avambraccio
// (gomito-polso), letti separatamente in ogni fotogramma. «In acqua» 1 = il polso sta dove la palla galleggia
const BRACCIO={ attesa:[-.72,-.30,.62,-.76,-.12,.64,1], carica:[-.74,-.32,.60,-.78,-.12,.61,1], tempi:[
  [-.82,-.74,-.32,.60,-.78,-.12,.61,1],
  [-.645,-.72,-.42,.56,-.77,-.16,.62,1],
  [-0.43,-0.66,-0.61,0.45,-0.77,-0.24,0.59,.5],
  [-0.385,-0.58,-0.63,0.52,-0.7,-0.38,0.6,.5],
  [-0.328,-0.57,-0.62,0.54,-0.75,-0.33,0.57,.5],
  [-0.285,-0.57,-0.62,0.54,-0.81,-0.29,0.51,.4],
  [-0.24,-0.61,-0.56,0.56,-0.94,-0.08,0.34,.15],
  [-0.215,-0.67,-0.51,0.54,-0.93,0.08,0.35,0],
  [-0.19,-0.71,-0.49,0.5,-0.87,0.35,0.35,0],
  [-0.17,-0.81,-0.36,0.46,-0.72,0.61,0.33,0],
  [-0.155,-0.85,-0.31,0.43,-0.67,0.69,0.27,0],
  [-0.14,-0.89,-0.2,0.41,-0.54,0.81,0.24,0],
  [-0.125,-0.89,0.1,0.44,-0.55,0.8,0.22,0],
  [-0.1,-0.75,0.37,0.55,-0.55,0.79,0.28,0],
  [-0.075,-0.29,0.61,0.74,-0.54,0.72,0.44,0],
  [-0.06,-0.02,0.65,0.76,-0.32,0.80,0.51,0],
  [-0.045,0.38,0.66,0.64,-0.21,0.95,0.25,0],
  [-0.005,0.68,0.56,0.47,0.3,0.94,0.17,0],
  [0.012,0.76,0.5,0.41,0.75,0.66,0.09,0],
  [0.03,0.83,0.45,0.33,0.94,0.35,-0.02,0],
  [0.048,0.98,0.08,0.17,0.95,-0.19,-0.26,0],
  [0.065,0.97,-0.25,-0.04,0.5,-0.67,-0.54,0],
  [0.08,0.74,-0.5,-0.44,0.19,-0.74,-0.64,0],
  [0.13,0.17,-0.75,-0.64,-0.28,-0.72,-0.63,0],
  [0.175,0.07,-0.83,-0.55,-0.06,-0.8,-0.6,0],
  [.22,.08,-.86,-.50,.05,-.86,-.50,0],
  [.32,.14,-.88,-.42,.25,-.88,-.36,0],
  [.60,.42,-.80,.10,.62,-.74,-.05,0]] };
// LA MANO sull'avambraccio, in gradi: quanto il palmo è girato attorno all'avambraccio (180 = guarda giù mentre il braccio è disteso indietro, 90 = in
// fuori, 0 = verso la porta) e quanto il polso è chiuso (+) o aperto all'indietro (-). Ale: «la mano è sopra la palla, non sotto» e «devi chiudere il polso»:
// la mano sta sopra la palla e la tira fuori tenendola dall'alto, gira in fuori mentre il braccio sale, allo stacco è dietro la palla; subito dopo il polso si
// chiude e la mano cade in giù
const POLSO={ attesa:[180,-8], carica:[180,-8], tempi:[
  [-.82,180,-8],[-.43,180,-14],[-.328,180,-18],[-.285,178,-18],[-.24,172,-14],[-.20,165,-8],[-.17,155,-5],[-.15,142,-8],[-.133,124,-15],[-.116,104,-25],[-.10,84,-35],
  [-.083,64,-43],[-.066,45,-47],[-.05,28,-40],[-.033,14,-26],[-.016,4,-8],[0,0,14],[.016,0,40],[.033,0,66],[.05,0,80],[.067,0,77],[.095,0,54],[.13,0,32],[.20,0,14],[.32,0,5],[.60,0,-8]] };
// IL BRACCIO LIBERO, allo stesso modo («copia anche il braccio di appoggio»). Disteso verso la porta, si piega davanti al viso, si allunga in avanti, spinge
// l'acqua in giù e si chiude a pugno sulla pancia con il gomito sotto la spalla; mentre si ricade si apre di fianco
const LIBERA={ attesa:[.97,-.25,0,.99,.02,-.05], carica:[.72,-.68,.10,.05,.85,-.52], tempi:[
  [-.82,.72,-.68,.10,.05,.85,-.52],
  [-.76,.85,-.50,.10,.68,.58,-.45],
  [-.645,.96,-.28,0,.99,.08,-.03],
  [-.58,.76,-.60,.20,.85,.0,-.52],
  [-.50,.52,-.80,.28,.25,.05,-.96],
  [-0.43,0.65,-0.72,0.23,-0.19,0.49,-0.85],
  [-0.4,0.71,-0.69,0.17,-0.14,0.47,-0.87],
  [-0.385,0.84,-0.53,0.09,-0.27,0.46,-0.84],
  [-0.357,0.89,-0.44,0.08,-0.17,0.5,-0.85],
  [-0.328,0.98,-0.2,0.04,0,0.58,-0.81],
  [-0.306,0.99,-0.11,-0.03,0.66,0.41,-0.63],
  [-0.285,1,-0.03,-0.08,0.9,0.12,-0.41],
  [-0.262,1,-0.06,-0.07,0.98,-0.12,-0.18],
  [-0.24,0.98,-0.21,-0.04,0.95,-0.31,-0.05],
  [-0.215,0.97,-0.23,-0.01,0.95,-0.32,0.01],
  [-0.19,0.91,-0.39,0.1,0.89,-0.44,0.08],
  [-0.17,0.74,-0.62,0.25,0.74,-0.66,0.14],
  [-0.15,0.48,-0.72,0.45,0.68,-0.71,0.18],
  [-0.13,0.05,-0.80,0.60,0.74,-0.65,0.17],
  [-0.112,-0.20,-0.75,0.63,0.81,-0.57,0.08],
  [-0.1,-0.19,-0.76,0.62,0.85,-0.52,0.01],
  [-0.075,-0.09,-0.87,0.48,0.97,-0.25,-0.06],
  [-0.045,0,-0.94,0.35,0.99,0.03,-0.13],
  [-0.005,-0.04,-0.94,0.33,0.99,-0.04,-0.11],
  [0.03,-0.04,-0.94,0.35,0.99,-0.07,-0.11],
  [0.065,-0.05,-0.91,0.41,0.94,-0.32,-0.1],
  [0.095,-0.1,-0.87,0.49,0.81,-0.58,-0.05],
  [.13,-.24,-.84,.49,.60,-.79,.08],
  [.20,-.35,-.78,.52,.32,-.85,.42],
  [.32,-.35,-.70,.62,.25,-.72,.65],
  [.60,-.10,-.75,.65,.60,-.55,.58]] };
// gambe: caviglia dalla sua anca, in lunghezze di gamba. LIBERA = quella dalla parte del braccio libero, davanti; TIRA = l'altra, distesa dietro. Mentre
// aspetta girano come sott'acqua nel secondo video (un giro in `giro` secondi)
const GAMBE_ATTESA={ giro:.95, libera:[[-.05,-.56,.12],[.02,-.58,.12],[.26,-.74,.14],[.30,-.62,.14],[.24,-.48,.14]], tira:[[-.54,-.43,.18],[-.38,-.42,.32],[-.31,-.30,.45],[-.36,-.16,.44],[-.46,-.32,.28]] };
const GAMBA_LIBERA={ attesa:[.1,-.5,.12], carica:[.1,-.5,.12], tempi:[
  [-.82,.12,-.50,.12],[-.70,.05,-.46,.12],[-.58,.10,-.55,.12],[-.48,.38,-.66,.12],[-.378,.56,-.64,.12],[-.328,.28,-.84,.10],[-.245,.04,-.92,.08],[-.178,.0,-.92,.08],
  [-.125,-.04,-.92,.08],[-.085,-.17,-.88,.10],[-.02,-.58,-.68,.13],[.03,-.75,-.54,.15],[.10,-.80,-.47,.16],[.20,-.80,-.46,.16],[.32,-.78,-.46,.16],[.60,-.35,-.55,.16]] };
const GAMBA_TIRA={ attesa:[-.45,-.35,.35], carica:[-.45,-.35,.35], tempi:[
  [-.82,-.46,-.36,.34],[-.75,-.80,-.36,.24],[-.645,-.84,-.42,.20],[-.58,-.62,-.44,.28],[-.48,-.46,-.40,.38],[-.378,-.52,-.34,.36],[-.328,-.76,-.42,.22],[-.245,-.80,-.48,.14],
  [-.178,-.76,-.54,.10],[-.125,-.65,-.61,.08],[-.085,-.50,-.72,.09],[-.02,-.12,-.89,.10],[.03,.0,-.90,.10],[.10,-.03,-.89,.12],[.20,-.22,-.83,.14],[.32,-.42,-.72,.16],[.60,-.10,-.56,.18]] };

// L'acqua che si alza nei due video: [quando, che cosa, m davanti all'atleta (null = dov'è la palla), forza]. Mano libera
// che spinge, fianchi che escono, palla raccolta, mano che ricade, busto
export const ACQUA_RIGORE=[[-.40,'palla',.5,.5],[-.33,'costume',-.12,.9],[-.24,'palla',null,.8],[.13,'palla',.75,.5],[.19,'ricaduta',.3,.7]];

// Curva senza strappi né rimbalzi: passa per ogni riga, ferma dove il verso cambia.
const pendenza=(a,b,k)=>(b[k]-a[k])/(b[0]-a[0]);
function prepara(C){
  const R=C.tempi, n=R[0].length;
  C.tangenti=R.map((r,i)=>Array.from({length:n-1},(_,j)=>{ const k=j+1;
    if(!i||i===R.length-1)return 0;
    const a=pendenza(R[i-1],r,k), b=pendenza(r,R[i+1],k); return a*b>0?2*a*b/(a+b):0; }));
  C.out=Array(n-1).fill(0); return C;
}
[CORPO,BRACCIO,POLSO,LIBERA,GAMBA_LIBERA,GAMBA_TIRA].forEach(prepara);
// valori al secondo t; carica 0-1 = quanto si è raccolto prima di partire: chi alza il dito presto parte da lì
function valori(C,t,carica){
  const R=C.tempi, out=C.out, c=morbida(carica), da=R[0][0];
  let i=0; while(i<R.length-2&&t>R[i+1][0])i++;
  const a=R[i], b=R[i+1], d=b[0]-a[0], x=limita((t-a[0])/d), x2=x*x, x3=x2*x, resta=1-morbida((t-da)/.35);
  for(let j=0;j<out.length;j++){
    const k=j+1, v=(2*x3-3*x2+1)*a[k]+(x3-2*x2+x)*d*C.tangenti[i][j]+(3*x2-2*x3)*b[k]+(x3-x2)*d*C.tangenti[i+1][j];
    out[j]=v+(C.attesa[j]-C.carica[j])*(1-c)*resta;
  }
  return out;
}

// A che punto è il gesto. t: secondi veri dallo stacco (−SALITA = ancora fermo in acqua); carica: quanto si è raccolto mentre tiene TIRO.
const PREMUTA=.07, SALITA=RA.salita/SPEED, RACCOGLIE=.40, ENTRA=.35, ESCE={ da:.42, calma:.45, fretta:.2 }, COLLO=70;
// ALZA E TIRA (v2.78, Ale: il movimento del rigore «è uguale a quello dell'alza e tira normale»): lo stesso gesto da quando la mano raccoglie la palla.
// `da` = secondi veri prima dello stacco da cui comincia (nel rigore lì la mano è ancora sull'acqua e il corpo sta salendo); `entra` = secondi veri in
// cui il corpo passa dalla posa che aveva al gesto; `frusta` = secondi di gesto fra braccio carico e stacco, mentre chi gioca tiene TIRO (tiri.js)
// Con un avversario davanti non gli si finisce addosso (regola di Ale: i corpi non si compenetrano): a meno di `vicino[1]` metri ci si porta meno avanti,
// fino a `poco` a `vicino[0]`; la mano che ha tirato si ferma a `mano` metri da lui (mai a meno di `manoMin` da sé), arrivandoci piano (`morbido`); se lui
// intanto si avvicina lo si segue, al più a `stringe` metri al secondo perché niente cambi di colpo; il braccio libero invece di allungarsi
// verso di lui si appoggia sull'acqua di fianco (APPOGGIO, come le righe di LIBERA) fino a `appoggio` secondi dallo stacco, quando spinge in giù.
// Stanchi si sale meno (`su`, con il fiato di ALZA_TIRA.stacco.fiato). `cala`: chi gioca e resta a braccio carico non sta fermo lassù, cala piano
// (m al secondo, fino a m).
const ALZA={ da:.45, entra:.3, frusta:.18, vicino:[1,1.8], poco:.2, mano:.15, manoMin:.35, stringe:1.5, morbido:.12, appoggio:[-.17,-.10], su:[.78,1], cala:[.14,.10] }, APPOGGIO=[.15,-.85,.5,.6,-.3,.75];
function fase(p,dt,davanti){
  const A=game.arcade?.s===p?game.arcade:null, a=p.act?.caricaRigore!=null?p.act:null, tira=game.penalty===p;
  const z=!a&&!tira?alzaNormale(p):null, za=z&&z!==true?z:null;
  let s=p.rigoreV;
  if(s&&!!s.alza!==!!z&&(z||tira||a))s=p.rigoreV=null;      // dall'uno all'altro gesto si ricomincia
  if(z){
    if(!s){ const d=davanti?davanti(p):9, [f0,f1]=ALZA_TIRA.stacco.fiato;
      s=p.rigoreV={ t:-ALZA.da, carica:1, peso:0, partito:true, eta:0, alza:true, davanti:d, stretto:1-limita((d-ALZA.vicino[0])/(ALZA.vicino[1]-ALZA.vicino[0])),
        su:ALZA.su[0]+(ALZA.su[1]-ALZA.su[0])*morbida(((p.stamina??1)-f0)/(f1-f0)), cala:0 }; }
    const vero=dt/SPEED; s.eta+=vero;
    if(!za&&(p.chargeT||0)>=ALZA_TIRA.carica)s.cala=Math.min(ALZA.cala[1],s.cala+ALZA.cala[0]*vero);
    // l'orologio è quello del gesto del gioco: 0 quando la palla lascia la mano. Chi gioca e tiene TIRO arriva a braccio carico e aspetta lì
    s.t=Math.max(s.t,za?(za.t-za.wind-za.frusta)/((za.passo||1)*SPEED):-(Math.max(0,ALZA_TIRA.carica-(p.chargeT||0))+ALZA.frusta)/RITMO_GESTI);
    if(za)s.atto=true;
    s.peso=Math.min(1,s.peso+vero/ALZA.entra); s.w=morbida(s.peso);
    return s;
  }
  if(!s){ if(!tira&&!a)return null; s=p.rigoreV={ t:-SALITA, carica:0, peso:0, partito:false, eta:0 }; }
  // un altro rigore appena dopo il primo ricomincia dall'attesa
  if(tira&&!a&&s.partito&&A?.via==null){ s=p.rigoreV={ t:-SALITA, carica:0, peso:s.w||0, partito:false, eta:0 }; }
  const vero=dt/SPEED; s.eta+=vero;
  if(a){
    const passo=(a.passo||1)*SPEED, durata=(a.wind+a.frusta)/passo, manca=(a.t-a.wind-a.frusta)/passo;
    // senza dito (partita simulata) il gesto intero sta nel tempo del tiro: parte prima e scorre un po' più svelto
    s.t=Math.max(s.t,A||s.partito&&!s.simulato?manca:manca<0?manca*SALITA/Math.max(durata,1e-3):manca); s.simulato||=!s.partito; s.partito=true;
  } else if(tira&&A?.via!=null){ s.partito=true; s.t=Math.max(s.t,(A.tenuto-A.via-RA.salita)/SPEED); }
  else if(tira){ if(A?A.inizio:game.penT>.9*SPEED)s.carica=Math.min(1,s.carica+vero/RACCOGLIE); }
  else if(s.alza&&!s.atto)s.uscita=(s.uscita||0)+vero/ESCE.fretta;      // alza e tira lasciato prima di tirare (controfallo): si torna giù senza finire il gesto
  else if(s.partito)s.t+=vero;
  else { s.peso-=vero/ENTRA; if(!(s.peso>0)){ p.rigoreV=null; return null; } }      // rigore annullato prima di cominciare
  if(tira||a)s.peso=Math.min(1,s.peso+vero/ENTRA);
  // si torna alla posa di gioco solo a gesto finito: prima la posa sotto cambia di colpo e il corpo farebbe uno scatto
  const altro=p.excluded||p.act&&!a||Math.hypot(p.vx||0,p.vz||0)>1.2;
  if(!a&&s.partito&&s.t>(altro?.16:ESCE.da))s.uscita=(s.uscita||0)+vero/(altro?ESCE.fretta:ESCE.calma);
  if(s.uscita>=1){ p.rigoreV=null; return null; }
  s.w=morbida(s.peso)*(1-morbida(s.uscita||0));
  return s;
}

// Nello strato delle giunture basta dire che è un rigore: braccia e busto li mette `gestoRigore` sulle ossa, dopo muoviCorpo.
export function posaRigore(V,T){
  T.gestoRigore=true; T.ballDavanti=0; T.testaGiro=0; T.torsioneVista=0;
  return V;
}

const SU=new Vector3(0,1,0), PETTO=new Vector3(0,0,1), avanti=new Vector3(), fuori=new Vector3(), traverso=new Vector3(), S0=new Vector3(), E0=new Vector3(), H0=new Vector3(), meta=new Vector3(), dir=new Vector3(), polo=new Vector3(),
  gomito=new Vector3(), normale=new Vector3(), dita=new Vector3(), palmo=new Vector3(), v1=new Vector3(), v2=new Vector3(), v3=new Vector3();
const q0=new Quaternion(), q1=new Quaternion(), q2=new Quaternion(), q3=new Quaternion(), qBacino=new Quaternion(), qPetto=new Quaternion(), qTesta=new Quaternion(), qMano=new Quaternion();
const punto=v=>[v.x,v.y,v.z], nelMondo=(o,v,lato)=>o.set(0,v[1],0).addScaledVector(avanti,v[0]).addScaledVector(fuori,v[2]*lato);
// ogni osso ha X verso la sinistra dell'atleta, Y in su, Z in avanti: di fronte alla porta, poi una spalla più alta dell'altra, il giro e quanto pende verso la porta
function dritto(giro,pende,fianco,out){
  v1.copy(SU).cross(avanti); const m=mBase.elements; m[0]=v1.x;m[1]=0;m[2]=v1.z;m[4]=0;m[5]=1;m[6]=0;m[8]=avanti.x;m[9]=0;m[10]=avanti.z;
  return out.setFromRotationMatrix(mBase).premultiply(q1.setFromAxisAngle(SU,giro)).premultiply(q1.setFromAxisAngle(traverso,pende)).multiply(q1.setFromAxisAngle(PETTO,fianco));
}
const gira=(osso,asse,angolo)=>{ if(Math.abs(angolo)<1e-5)return; osso.getWorldQuaternion(q0); mondo(osso,q0.premultiply(q1.setFromAxisAngle(asse,angolo))); };
const punta=(osso,da,a)=>{ osso.getWorldQuaternion(q0); mondo(osso,q0.premultiply(q1.setFromUnitVectors(da,a))); };
// rotazione che porta dita e palmo della mano (come sono nell'osso) dove devono guardare
const base=(lungo,palmo,out)=>{ v1.copy(lungo).normalize(); v2.copy(palmo).addScaledVector(v1,-palmo.dot(v1)).normalize(); v3.crossVectors(v1,v2);
  const m=mBase.elements; m[0]=v1.x;m[1]=v1.y;m[2]=v1.z;m[4]=v2.x;m[5]=v2.y;m[6]=v2.z;m[8]=v3.x;m[9]=v3.y;m[10]=v3.z; return out.setFromRotationMatrix(mBase); };
const qA=new Quaternion(), qB=new Quaternion();
const mBase=new Matrix4();

const eccesso=(L,q)=>{ const m=misuraAvambraccio(L,punto(S0),punto(gomito),punto(H0),[q.x,q.y,q.z,q.w]); return (Math.abs(m.gira)-GIUNTURE.avambraccio.gira)*morbida((m.gomito-14)/14); };
// Un braccio: `via` = direzione del braccio e poi dell'avambraccio; `polso` = [giro, chiuso] come in POLSO, oppure il palmo guarda verso `verso`. Con `acqua` il polso si alza o si abbassa finché la palla che
// tiene galleggia; `su` = quanto spostarlo (m). Le lunghezze sono quelle dell'atleta del gioco, le direzioni quelle del video.
// fin=[x,z,metri]: la mano non va più avanti di così dal punto (x,z), e ci arriva piano
function metti(C,L,via,lato,polso,verso,acqua,su,V,premuta=PREMUTA,fin=null){
  const O=C.ossa, brac=O['brac'+L], avam=O['avam'+L], mano=O['mano'+L], P=V[L];
  brac.getWorldPosition(S0); avam.getWorldPosition(E0); mano.getWorldPosition(H0);
  const L1=S0.distanceTo(E0), L2=E0.distanceTo(H0);
  nelMondo(polo,via.slice(0,3),lato).normalize(); nelMondo(meta,via.slice(3,6),lato).normalize().multiplyScalar(L2).addScaledVector(polo,L1).add(S0); meta.y+=su;
  if(fin){ const f=(meta.x-fin[0])*avanti.x+(meta.z-fin[1])*avanti.z, da=fin[2]-ALZA.morbido; if(f>da)meta.addScaledVector(avanti,da+ALZA.morbido*(1-Math.exp(-(f-da)/ALZA.morbido))-f); }
  if(verso)normale.copy(verso).normalize();
  // due passi: la palla dipende da come è girata la mano, e la mano da dove va l'avambraccio
  for(let giro=0;giro<3;giro++){
    dir.copy(meta).sub(S0); const d=Math.max(Math.abs(L1-L2)+.01,Math.min(dir.length(),(L1+L2)*.995)); dir.normalize();
    const av=(L1*L1-L2*L2+d*d)/(2*d), alto=Math.sqrt(Math.max(0,L1*L1-av*av));
    nelMondo(polo,via.slice(0,3),lato); polo.addScaledVector(dir,-polo.dot(dir)); if(polo.lengthSq()<1e-6)polo.set(0,-1,0); polo.normalize();
    gomito.copy(S0).addScaledVector(dir,av).addScaledVector(polo,alto); H0.copy(S0).addScaledVector(dir,d);
    C.pettoRigore.getWorldQuaternion(qPetto);
    gomitoGuida([qPetto.x,qPetto.y,qPetto.z,qPetto.w],L,S0,H0,dir,gomito,GIUNTURE.spalla.gira-10,16,10,!!polso);
    if(polso){ // dietro il palmo c'è la porta quando il braccio è in alto, il fondo quando è davanti: da lì gira in fuori di polso[0]
      dir.copy(H0).sub(gomito).normalize(); v1.crossVectors(traverso,dir).normalize().multiplyScalar(-1); if(v1.lengthSq()<.5)v1.copy(avanti);
      v3.crossVectors(v1,dir); if(v3.dot(fuori)<0)v3.multiplyScalar(-1);
      const g=polso[0]*GRADI, c=polso[1]*GRADI; normale.copy(v1).multiplyScalar(Math.cos(g)).addScaledVector(v3,Math.sin(g)).multiplyScalar(Math.cos(c)).addScaledVector(dir,-Math.sin(c)); }
    // le dita seguono l'avambraccio, per quanto il palmo lo permette
    dita.copy(H0).sub(gomito).normalize(); v1.copy(dita); dita.addScaledVector(normale,-dita.dot(normale)); if(dita.lengthSq()<1e-4)dita.copy(v1); dita.normalize();
    base(dita,normale,qA); base(P.lungo,P.normale,qB); qMano.copy(qA).multiply(qB.invert());
    // il palmo non gira più di quanto l'avambraccio può: quel che avanza si toglie girando attorno all'avambraccio
    v2.copy(H0).sub(gomito).normalize();
    const oltre=eccesso(L,qMano); if(oltre>0){ v3.copy(normale); q0.copy(qMano); const g=oltre*GRADI; q1.setFromAxisAngle(v2,g); qMano.premultiply(q1); normale.applyQuaternion(q1);
      if(eccesso(L,qMano)>oltre*.5){ q1.setFromAxisAngle(v2,-g); qMano.copy(q0).premultiply(q1); normale.copy(v3).applyQuaternion(q1); } }
    if(!(acqua>0))break;
    v1.copy(P.presa).applyQuaternion(qMano).multiplyScalar(P.scala).addScaledVector(normale,P.staccata).add(H0);      // il centro della palla nel palmo
    meta.y+=(quotaGalleggiamentoVistaPalla-premuta-v1.y)*acqua;
  }
  v1.copy(E0).sub(S0).normalize(); v2.copy(gomito).sub(S0).normalize(); punta(brac,v1.clone(),v2.clone());
  avam.getWorldPosition(E0); mano.getWorldPosition(v1); v1.sub(E0).normalize(); v2.copy(H0).sub(E0).normalize(); punta(avam,v1.clone(),v2.clone());
  // l'avambraccio si gira su se stesso quanto serve perché il polso si pieghi solo avanti e indietro, dentro la guida delle giunture
  dir.copy(v2.copy(H0).sub(E0).normalize());
  mano.quaternion.copy(P.neutra); mano.getWorldQuaternion(q2);
  v1.copy(P.normale).applyQuaternion(q2); v1.addScaledVector(dir,-v1.dot(dir)); v3.copy(normale).addScaledVector(dir,-normale.dot(dir));
  const forte=limita((v3.length()-.15)/.25);
  if(v1.lengthSq()>1e-6&&forte>0){ v1.normalize(); v3.normalize(); gira(avam,dir,Math.atan2(polo.crossVectors(v1,v3).dot(dir),v1.dot(v3))*forte); }
  { const m=misuraAvambraccio(L,punto(S0),punto(E0),punto(H0),[qMano.x,qMano.y,qMano.z,qMano.w]); P.gira=m.gira; }
  mondo(mano,qMano);
  return dir;
}
// Una gamba: la caviglia dove dice il video, il ginocchio davanti e in fuori come nella bicicletta (sul bacino), il piede segue lo stinco.
const anca=new Vector3(), cav=new Vector3(), ginocchio=new Vector3(), a1=new Vector3(), a2=new Vector3(), a3=new Vector3();
function gamba(C,L,tabella,attesa,s,t,fermo,verso){
  const O=C.ossa, coscia=O['coscia'+L], sotto=O['gamba'+L], piede=O['piede'+L]; if(!coscia||!sotto||!piede)return;
  coscia.getWorldPosition(anca); sotto.getWorldPosition(a1); piede.getWorldPosition(a2);
  const L1=anca.distanceTo(a1), L2=a1.distanceTo(a2), v=valori(tabella,t,s.carica); let [f,u,r]=v;
  if(fermo>0){ // il giro della bicicletta, passando per le cinque posizioni viste sott'acqua
    const n=attesa.length, x=(s.eta/GAMBE_ATTESA.giro%1)*n, i=Math.floor(x), k=morbida(x-i), a=attesa[i%n], b=attesa[(i+1)%n];
    f+=(a[0]+(b[0]-a[0])*k-f)*fermo; u+=(a[1]+(b[1]-a[1])*k-u)*fermo; r+=(a[2]+(b[2]-a[2])*k-r)*fermo; }
  nelMondo(cav,[f,u,r],verso).multiplyScalar(L1+L2);
  const d=Math.max(Math.abs(L1-L2)+.02,Math.min(cav.length(),(L1+L2)*.985)); cav.normalize();
  const av=(L1*L1-L2*L2+d*d)/(2*d), alto=Math.sqrt(Math.max(0,L1*L1-av*av)), fianco=L==='S'?1:-1;
  a3.set(fianco*.75,.15,.65).applyQuaternion(qBacino); a3.addScaledVector(cav,-a3.dot(cav)); if(a3.lengthSq()<1e-5)a3.copy(avanti); a3.normalize();
  ginocchio.copy(anca).addScaledVector(cav,av).addScaledVector(a3,alto); cav.multiplyScalar(d).add(anca);
  a1.sub(anca).normalize(); a2.copy(ginocchio).sub(anca).normalize(); punta(coscia,a1.clone(),a2.clone());
  // la coscia gira su se stessa finché lo stinco può piegarsi solo all'indietro
  const asse=a2.clone(); sotto.getWorldPosition(a1); piede.getWorldPosition(v1); v1.sub(a1); v2.copy(cav).sub(ginocchio);
  v1.addScaledVector(asse,-v1.dot(asse)); v2.addScaledVector(asse,-v2.dot(asse)); const forte=limita((Math.min(v1.length(),v2.length())/L2-.12)/.2);
  if(forte>0){ v1.normalize(); v2.normalize(); gira(coscia,asse,Math.atan2(v3.crossVectors(v1,v2).dot(asse),v1.dot(v2))*forte); }
  sotto.getWorldPosition(a1); piede.getWorldPosition(a2); a2.sub(a1).normalize(); a3.copy(cav).sub(a1).normalize(); punta(sotto,a2.clone(),a3.clone());
}
function misure(C){
  if(C.rigoreMani)return C.rigoreMani;
  const V=C.rigoreMani={};
  for(const L of ['D','S']){
    const c=C.tiroRegistrato?.polsi?.[L], mano=C.ossa['mano'+L], presa=C.prese[L]; if(!c)return C.rigoreMani=null;
    const medio=mano.getObjectByName((L==='D'?'rightHand':'leftHand')+'Middle1');
    V[L]={ neutra:c.neutra, normale:c.normale.clone().normalize(), lungo:medio.position.clone().normalize(), presa:presa.position.clone(), scala:1, staccata:0 };
  }
  C.pettoRigore=C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1];
  return V;
}

// le ossa che il gesto muove; clavicole e piedi non li muove, ma nell'alza e tira anche loro partono da com'erano
const ossaGesto=C=>{ const O=C.ossa; return C.rigoreOssa||(C.rigoreOssa=[...new Set([O.bacino,...C.schiena,O.collo,O.testa,O.bracD,O.avamD,O.manoD,O.bracS,O.avamS,O.manoS,O.cosciaD,O.gambaD,O.cosciaS,O.gambaS,
  O.bracD?.parent,O.bracS?.parent,O.piedeD,O.piedeS].filter(o=>o?.isBone))]); };
// ALZA E TIRA: prima che il fotogramma rifaccia il corpo si ricorda com'era nell'ultimo. Il gesto parte da lì: la posa di sotto, appena comincia, cambia
// di colpo (non è più quella di chi tiene la palla) e il corpo farebbe uno scatto. Va chiamata prima di muoviCorpo.
export function preparaAlza(R,p){
  const C=R.corpo; if(!C?.schiena?.length||p.rigoreV?.alza||!alzaNormale(p))return;
  const ossa=ossaGesto(C), D=C.alzaDa||(C.alzaDa={ q:ossa.map(()=>new Quaternion()), p:new Vector3() });
  ossa.forEach((o,i)=>D.q[i].copy(o.quaternion)); D.p.copy(C.ossa.bacino.position);
}
// Il gesto sulle ossa, dopo che muoviCorpo ha messo il corpo com'era. dt: secondi di gioco.
// davanti(p): metri dall'avversario che sta davanti (pose.js), per l'alza e tira
export function gestoRigore(R,p,T,dt,davanti){
  const C=R.corpo, s=C&&fase(p,dt,davanti);
  if(s?.alza&&davanti){ const d=davanti(p);      // l'avversario che si avvicina durante il gesto: gli si lascia il posto per gradi
    if(d<s.davanti){ s.davanti=Math.max(d,s.davanti-ALZA.stringe*dt/SPEED); s.stretto=Math.max(s.stretto,1-limita((s.davanti-ALZA.vicino[0])/(ALZA.vicino[1]-ALZA.vicino[0]))); } }
  if(!s||!(s.w>1e-3))return false;
  const V=misure(C); if(!V||!C.schiena?.length)return false;
  const O=C.ossa, manco=p.mano==='S', lato=manco?-1:1, L=manco?'S':'D', M=manco?'D':'S', w=s.w, t=s.t, tiene=!!T.ballHand;
  const ossa=ossaGesto(C), prima=C.rigorePrima||(C.rigorePrima=ossa.map(()=>new Quaternion()));
  ossa.forEach((o,i)=>prima[i].copy(o.quaternion)); const pos0=(C.rigorePos||(C.rigorePos=new Vector3())).copy(O.bacino.position);
  if(s.alza&&C.alzaDa&&!(s.uscita>0)){ ossa.forEach((o,i)=>prima[i].copy(C.alzaDa.q[i])); pos0.copy(C.alzaDa.p); }      // l'alza e tira entra dalla posa che il corpo aveva
  avanti.set(p.fx,0,p.fz); if(!(avanti.lengthSq()>1e-6))avanti.set(1,0,0); avanti.normalize();
  // allo stacco il gioco lo gira di colpo verso il punto scelto: il corpo ci arriva in un paio di decimi
  { const f=s.fronte||(s.fronte=[avanti.x,avanti.z]), q=1-Math.exp(-dt/SPEED/.12); f[0]+=(avanti.x-f[0])*q; f[1]+=(avanti.z-f[1])*q; avanti.set(f[0],0,f[1]).normalize(); }
  fuori.set(-avanti.z,0,avanti.x).multiplyScalar(lato);
  traverso.set(-avanti.z,0,avanti.x);
  // quel che fa capire dove tira (rigore-arcade.js, mostraIntenzione): busto più o meno ruotato, corpo un po' dalla parte del tiro, mano più bassa o più alta
  const A=game.arcade?.s===p?game.arcade.vista:null; if(A){ s.indizio=s.indizio||{}; Object.assign(s.indizio,A); }
  const I=s.indizio, k=(I?.k||0)*(1-morbida(t/.12)), torce=k*((I?.torsione??.5)-.5)*30*(1-morbida((t+.16)/.16)), alto=k*(I?.alto||0), verso=k*(I?.lato||0);
  O.testa.getWorldQuaternion(qTesta);
  // IL CORPO: il bacino gira tutto (gambe comprese), il busto aggiunge la sua parte
  let [spalle,avantiSpalle,giroB,giroP,pende,fianco,pendeB]=valori(CORPO,t,s.carica);
  if(s.alza){ spalle=spalle*s.su-s.cala; avantiSpalle*=1-s.stretto*(1-ALZA.poco); }
  const fin=s.alza&&s.davanti<9?[p.x,p.z,Math.max(ALZA.manoMin,s.davanti-ALZA.mano)]:null;
  // mentre aspetta la bicicletta lo tiene su e lui dondola appena: mai immobile
  const fermo=1-morbida((t+SALITA)/.2), onda=Math.sin(s.eta*6.6)*fermo, onda2=Math.sin(s.eta*3.7+1)*fermo;
  dritto(-lato*(giroB+2.5*onda2)*GRADI,-pendeB*GRADI,0,qBacino); dritto(-lato*(giroP+torce+3*onda2)*GRADI,-(pende+1.5*onda)*GRADI,-lato*(fianco+1.5*onda)*GRADI,qPetto);
  mondo(O.bacino,qBacino);
  C.schiena.forEach((o,i)=>mondo(o,q3.copy(qBacino).slerp(qPetto,(i+1)/C.schiena.length)));
  // il corpo si appende alle spalle: sono loro che nei video si leggono sempre, anche quando il bacino è sott'acqua
  O.bacino.getWorldPosition(v1); O.bracD.getWorldPosition(v2); O.bracS.getWorldPosition(v3); v2.add(v3).multiplyScalar(.5).sub(v1);
  v1.set(p.x,spalle+.012*onda-v2.y,p.z).addScaledVector(avanti,avantiSpalle-v2.dot(avanti)).addScaledVector(traverso,.05*verso);
  O.bacino.parent.worldToLocal(v1); O.bacino.position.copy(v1);
  // la testa guarda sempre la porta; il collo non gira più di quanto può
  const oltre=giroP-Math.max(-COLLO,Math.min(COLLO,giroP));
  mondo(O.testa,q0.copy(qTesta).premultiply(q1.setFromAxisAngle(SU,-lato*oltre*GRADI)).premultiply(q2.setFromAxisAngle(traverso,-pende*.3*GRADI)));
  // LE GAMBE
  gamba(C,M,GAMBA_LIBERA,GAMBE_ATTESA.libera,s,t,fermo,-1); gamba(C,L,GAMBA_TIRA,GAMBE_ATTESA.tira,s,t,fermo,1);
  // LE BRACCIA
  { const presa=C.prese[L], mano=O['mano'+L], P=V[L]; P.scala=mano.getWorldScale(v1).x; P.staccata=raggioVistaPalla-(C.distanzeSuperficiePrese?.[L]||0)*Math.abs(presa.getWorldScale(v1).x); }
  { const b=valori(BRACCIO,t,s.carica), acqua=b[6]; s.acqua=tiene?acqua:0;
    metti(C,L,b,1,valori(POLSO,t,s.carica),null,acqua,-.035*(alto+k)*(1-acqua)*(1-morbida((t+.25)/.13)),V,PREMUTA+.04*alto,fin); }      // mano bassa = tiro alto: in acqua la palla è più premuta (più a galla per quello basso), fuori la mano sale meno
  { const lib=valori(LIBERA,t,s.carica);
    // con l'avversario addosso il braccio libero non si allunga verso di lui: si appoggia sull'acqua di fianco finché non spinge in giù
    if(s.alza&&s.stretto>0){ const k=s.stretto*(1-morbida((t-ALZA.appoggio[0])/(ALZA.appoggio[1]-ALZA.appoggio[0]))); for(let j=0;j<6;j++)lib[j]+=(APPOGGIO[j]-lib[j])*k; }
    metti(C,M,lib,-1,null,palmo.set(0,-1,0).addScaledVector(fuori,.25),0,.018*onda,V); }
  if(w<1)ossa.forEach((o,i)=>o.quaternion.copy(q0.copy(prima[i]).slerp(o.quaternion,w)));
  if(w<1)O.bacino.position.copy(v1.copy(pos0).lerp(O.bacino.position,w));
  // finché galleggia, la palla non gira con la mano (presa-palla.js)
  p.acquaRigore=tiene&&s.acqua>.5?true:null; T.sostegnoRigore=p.acquaRigore?1:0;
  // la schiena non si avvita oltre la guida
  O.bacino.getWorldQuaternion(q0); C.pettoRigore.getWorldQuaternion(q1); s.schiena=giraSchiena([q0.x,q0.y,q0.z,q0.w],[q1.x,q1.y,q1.z,q1.w]);
  return true;
}
