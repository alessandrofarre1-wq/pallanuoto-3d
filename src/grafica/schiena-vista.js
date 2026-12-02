// BEDUINA E SCIARPA (v0.99, Ale: «entrambi i movimenti sono totalmente scoordinati e innaturali. Il braccio, il polso e la mano si
// muovono in modo innaturale»). Solo disegno: le giunture del gioco (THROW in pose.js), p.ballW, i tempi del gesto e il punto di
// rilascio restano quelli di prima; qui si decide soltanto come il braccio disegnato arriva a quel punto e come ne esce.
//
// Misura prima (strumento nello scratchpad, centroboa di spalle con il difensore dietro, gesto del computer con 0,16 s di carica):
// - avambraccio e palmo ruotavano di circa 120° in un solo fotogramma tre volte per gesto (all'avvio, a metà frusta e prima del
//   rilascio: 5000-7500 gradi al secondo), perché il palmo era chiesto in direzioni fisse, a volte parallele all'avambraccio;
// - beduina: la palla veniva tirata al petto e poi «schioccata» sopra la spalla; alla fine il braccio tornava davanti a 13 m/s;
// - sciarpa: mano e avambraccio passavano DENTRO la testa per circa 0,2 s (gomito chiuso a 48°, braccio piegato davanti al viso).
//
// Riferimenti (nel rapporto della versione): tesi del Politecnico di Torino sul tiro (beduina: «la afferra e si porta in avanti con il
// busto... rotazione esterna del busto e della spalla, portando il braccio indietro. La palla segue una traiettoria curvilinea»;
// sciarpa: «rotazione interna del busto e della spalla... braccio destro verso sinistra e facendo leva con il braccio sinistro...
// flessione del polso per indirizzare e lanciare la palla verso la porta») e la tabella delle fasi del tiro di schiena citata nella
// stessa tesi (palla davanti con la mano sopra; caricamento con rotazione interna e flessione laterale del busto, palla alzata di lato
// mentre il braccio si apre; accelerazione con rotazione esterna della spalla e traiettoria curva).
//
// Come funziona: una sola linea del tempo, dalla palla presa (0) al rilascio (1) e alla chiusura (fino a 2). Il gesto del computer
// e il tocco breve la percorrono in tutto il tempo che il gioco concede fino al rilascio (carica + frusta); con TIRO tenuto il braccio
// si ferma caricato (CARICA) e la frusta riparte da lì. Le pose chiave sono nel sistema del BUSTO (avanti, su, destra rispetto alla
// spalla del braccio che tira, unità del corpo), così il braccio segue la rotazione del busto invece di girare da solo; la posa di
// rilascio si ricava da THROW (stessa mano del gioco). Il palmo nasce dalla rotazione naturale dell'avambraccio (palmoDaGomito) e
// corpo.js non lascia mai saltare l'avambraccio da un estremo all'altro (ROT_VEL).
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=k=>{ const u=clamp(k); return u*u*(3-2*u); };
// chiavi: u (0 presa, 1 rilascio, 1+c chiusura), mano (busto), giro del busto (rad, + = spalla del braccio che tira in avanti),
// gomito (verso cui si piega, busto), testa (giro della testa, rad: − verso destra), pron = rotazione dell'avambraccio (gradi:
// 0 palmo supinato, verso l'interno del gomito; −105 molto pronato; il braccio umano non va oltre), polso (rad, + = verso il palmo),
// avanti (busto in avanti, unità del corpo), scarto (solo nel rilascio: spostamento della mano disegnata dal punto del gioco).
// Nella chiave di rilascio mano e giro sono null: li dà THROW (R e tw1). Il palmo non si chiede più come direzione fissa (era la
// causa dei salti): nasce dalla posizione del gomito e dalla pronazione, quindi resta sempre dentro i movimenti possibili.
// Gomiti e pronazioni scelti con una ricerca a tavolino (palmo verso il moto della mano e verso la porta, gomito e braccio lontani
// dalla testa, gomito che non cambia lato di colpo): nella beduina il gomito alto davanti, con l'avambraccio che scende verso la
// palla di lato e poi sale indietro (palmo verso la porta); nella sciarpa il gomito basso davanti e il palmo che spinge la palla
// nel verso della spazzata. Le ultime chiavi tornano alla remata di base (la posa del braccio senza palla).
export const SCHIENA_VISTA=Object.freeze({
  carica:0.5,
  beduina:[
    { u:0,    mano:[0.40,-0.08,0.06], giro:0,     gomito:[-0.17,-0.51,0.85], pron:-105, polso:0.15,  avanti:0 },
    { u:0.22, mano:[0.40,-0.04,0.02], giro:0.25,  gomito:[-0.25,0.26,0.93],  pron:-105, polso:0,     avanti:0.03 },
    { u:0.5,  mano:[0.30,0.04,0.30],  giro:0.40,  gomito:[0.35,0.71,0.61],   pron:-105, polso:-0.25, avanti:0.05 },
    { u:0.72, mano:[0.12,0.22,0.46],  giro:-0.15, gomito:[0.35,0.71,0.61],   pron:-105, polso:-0.2,  avanti:0.02 },
    { u:0.87, mano:[0.04,0.36,0.46],  giro:-0.65, gomito:[-0.4,0.87,0.3],    pron:-105, polso:0.1,   avanti:-0.01 },
    { u:1,    mano:null,              giro:null,  gomito:[-0.68,0.71,0.18],  pron:-105, polso:0.55,  avanti:-0.03 },
    { u:1.3,  mano:[-0.08,0.38,0.42], giro:-1.10, gomito:[-0.5,0.6,0.6],     pron:-85,  polso:0.6,   avanti:-0.03 },
    { u:1.62, mano:[-0.04,0.05,0.48], giro:-0.70, gomito:[-0.5,0,0.87],      pron:-85,  polso:0.35,  avanti:-0.01 },
    { u:2,    mano:[0.16,-0.13,0.40], giro:0,     gomito:[0,-1,0.8],         pron:-105, polso:0.18,  avanti:0 },
  ],
  sciarpa:[
    { u:0,    mano:[0.40,-0.08,0.06], giro:0,     gomito:[-0.17,-0.51,0.85], pron:-105, polso:0.15,  avanti:0 },
    { u:0.22, mano:[0.40,-0.05,0.20], giro:-0.15, gomito:[-0.22,-0.5,0.84],  pron:-70,  polso:0,     avanti:0.02 },
    { u:0.5,  mano:[0.38,0.02,0.36],  giro:-0.40, gomito:[-0.22,-0.5,0.84],  pron:0,    polso:-0.25, avanti:0.03 },
    { u:0.72, mano:[0.52,0.10,0.04],  giro:0.10,  gomito:[-0.22,-0.5,0.84],  pron:0,    polso:-0.25, avanti:0.02 },
    { u:0.87, mano:[0.42,0.22,-0.20], giro:0.55,  gomito:[-0.22,-0.5,0.84],  pron:-35,  polso:0,     avanti:0,     testa:-0.15 },
    // rilascio: la mano disegnata sta 10 cm più avanti e a sinistra del punto del gioco (il braccio gira attorno alla testa senza
    // toccarla); la palla disegnata raggiunge quella vera nei primi centesimi di volo (raccordoVista di tiri.js, già esistente)
    { u:1,    mano:null,              giro:null,  gomito:[0.82,-0.41,-0.41], pron:-85,  polso:0.55,  avanti:-0.02, testa:-0.35, scarto:[0.07,-0.03,-0.06] },
    { u:1.3,  mano:[0.26,0.18,-0.56], giro:1.05,  gomito:[0.30,-0.81,0.51],  pron:-100, polso:0.6,   avanti:-0.02, testa:-0.35 },
    { u:1.62, mano:[0.30,0.0,-0.32],  giro:0.70,  gomito:[0.1,-0.8,0.6],     pron:-100, polso:0.35,  avanti:0,     testa:-0.1 },
    { u:2,    mano:[0.32,-0.12,0.05], giro:0,     gomito:[0,-1,0.8],         pron:-105, polso:0.18,  avanti:0 },
  ],
});
export const gestoSchiena=kind=>kind==='beduina'||kind==='sciarpa';
// busto → giocatore (giro θ attorno alla verticale: la spalla destra va in (sin θ, cos θ)) e ritorno
const dalBusto=(v,th)=>{ const c=Math.cos(th), s=Math.sin(th); return [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; };
const alBusto=(v,th)=>{ const c=Math.cos(th), s=Math.sin(th); return [v[0]*c-v[2]*s, v[1], v[0]*s+v[2]*c]; };
const norma=v=>{ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
// chiavi complete per un gesto (la posa di rilascio viene da THROW), una volta sola
const cache=new Map();
function chiavi(kind,th){
  const c=cache.get(kind); if(c&&c.th===th) return c.k;
  const k=SCHIENA_VISTA[kind].map(x=>({ ...x, gomito:norma(x.gomito), pron:x.pron*Math.PI/180, testa:x.testa||0,
    ...(x.u===1?{ mano:alBusto(th.R,th.tw1).map((v,i)=>v+(x.scarto?.[i]||0)), giro:th.tw1 }:{}) }));
  cache.set(kind,{th,k}); return k;
}
// interpolazione cubica di Hermite con tangenti alle differenze finite (C1, anche con chiavi non equidistanti)
function hermite(K,u,f){
  const n=K.length; if(u<=K[0].u) return K[0][f]; if(u>=K[n-1].u) return K[n-1][f];
  let i=0; while(i<n-2&&u>K[i+1].u) i++;
  const a=K[i], b=K[i+1], h=b.u-a.u, t=(u-a.u)/h, t2=t*t, t3=t2*t;
  const tan=j=>{ const p=K[Math.max(0,j-1)], q=K[Math.min(n-1,j+1)], d=q.u-p.u||1;
    return typeof K[j][f]==='number' ? (q[f]-p[f])/d : K[j][f].map((_,x)=>(q[f][x]-p[f][x])/d); };
  const ma=tan(i), mb=tan(i+1), h00=2*t3-3*t2+1, h10=t3-2*t2+t, h01=-2*t3+3*t2, h11=t3-t2;
  if(typeof a[f]==='number') return h00*a[f]+h10*h*ma+h01*b[f]+h11*h*mb;
  return a[f].map((_,x)=>h00*a[f][x]+h10*h*ma[x]+h01*b[f][x]+h11*h*mb[x]);
}
// fase del gesto per questo giocatore: 0..1 fino al rilascio, poi 1..2 nella chiusura
const fasi=new WeakMap();
export function faseSchiena(p,a,tempo){
  let m=fasi.get(p); if(!m){ m={ act:null, s0:0, s:0, t:-9 }; fasi.set(p,m); }
  if(a){
    // dopo TIRO tenuto (gesto senza carica: il braccio è già alzato dalla tenuta e dalle finte) la frusta parte dalla posa caricata;
    // il tocco breve e il computer partono dalla palla presa (o da dove era arrivata una carica appena interrotta)
    if(m.act!==a){ m.act=a; m.s0=a.wind<0.02?Math.max(SCHIENA_VISTA.carica,m.s):tempo-m.t<0.12?m.s:0; }
    const tot=Math.max(0.05,a.wind+a.frusta), s=m.s0+(1-m.s0)*clamp(a.t/tot);
    m.s=Math.min(s,1); m.t=tempo;
    return a.t<tot?m.s:1+clamp((a.t-tot)/(a.recupero??0.36));
  }
  m.act=null; m.s=SCHIENA_VISTA.carica*ease(clamp((p.chargeT||0)/0.5)); m.t=tempo;
  return m.s;
}
// posa disegnata del braccio che tira (destro: il mancino la riceve specchiata da pose.js). off = mano rispetto alla spalla girata,
// hint = verso del gomito, n = palmo (sistema del giocatore); twist = giro del busto; flex = piega del polso; avanti = busto in avanti
export function posaSchiena(kind,th,u){
  const K=chiavi(kind,th), g=hermite(K,u,'giro');
  return { twist:g, off:dalBusto(hermite(K,u,'mano'),g), hint:dalBusto(norma(hermite(K,u,'gomito')),g),
    pron:hermite(K,u,'pron'), flex:hermite(K,u,'polso'), avanti:hermite(K,u,'avanti'), testa:hermite(K,u,'testa') };
}
// palmo anatomico (sistema del destro): dal gomito dell'IK, il palmo supinato guarda l'interno del gomito; la pronazione lo ruota
// attorno all'avambraccio (negativa per il destro, come in corpo.js). Così corpo.js non deve mai ruotare l'avambraccio oltre il
// suo limite e non può saltare da un estremo all'altro.
export function palmoDaGomito(S,E,H,pron){
  const su=norma([E[0]-S[0],E[1]-S[1],E[2]-S[2]]), giu=norma([H[0]-E[0],H[1]-E[1],H[2]-E[2]]);
  const d=su[0]*giu[0]+su[1]*giu[1]+su[2]*giu[2], n0=norma([-(su[0]-giu[0]*d),-(su[1]-giu[1]*d),-(su[2]-giu[2]*d)]);
  const c=Math.cos(pron), s=Math.sin(pron), x=[giu[1]*n0[2]-giu[2]*n0[1],giu[2]*n0[0]-giu[0]*n0[2],giu[0]*n0[1]-giu[1]*n0[0]];
  return norma([n0[0]*c+x[0]*s, n0[1]*c+x[1]*s, n0[2]*c+x[2]*s]);
}
