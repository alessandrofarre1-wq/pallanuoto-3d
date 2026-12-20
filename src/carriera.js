// CARRIERA DEL GIOCATORE (v1.44, Ale 20/12: «se volessi progettare un percorso di carriera nel gioco ... cominciamo a mettere su una
// versione base e poi ci costruiamo sopra»; scelte: carriera da giocatore, con le nazionali di oggi, e nella base l'atleta da creare,
// la stagione con calendario e classifica, la crescita delle statistiche, il voto della partita e gli obiettivi).
// Lo stato contiene solo dati JSON e si salva come i tornei. Le partite delle altre squadre si simulano con un caso proprio della
// carriera (salvato nello stato), mai con quello della partita. I numeri sono in CARRIERA (stime per il gioco, senza fonte numerica).
import dati from './dati/squadre.json';
import { CHIAVE, ovr } from './dati/rose.js';

export const CARRIERA=Object.freeze({
  squadre:6,                 // la propria nazionale e 5 avversarie vicine per forza; girone all'italiana di sola andata (5 giornate)
  punti:Object.freeze({ vittoria:3, pareggio:1, sconfitta:0 }),
  eta:18,                    // età del primo anno
  // statistiche di partenza: le tre chiave del ruolo (CHIAVE in dati/rose.js) più alte, le altre basse (valutazione circa 56)
  partenza:Object.freeze({ chiave:62, resistenza:58, disciplina:60, altre:50 }),
  livello:100,               // punti esperienza per salire di livello
  crescita:2,                // punti statistica a ogni livello, sulle statistiche chiave del ruolo a turno
  massimo:99,
  // voto della partita (da 4 a 10, a mezzi punti): 6 di base, gol e tiri, falli gravi, risultato; per il portiere parate e gol subiti
  voto:Object.freeze({ base:6, gol:0.7, tiroSbagliato:0.05, falloGrave:0.5, vittoria:0.4, sconfitta:0.3, parata:0.12, subito:0.15, minuti:2 }),
  // esperienza: dal voto (sopra il 5), dai gol o dalle parate, dalla vittoria; bonus per ogni obiettivo di stagione raggiunto
  esperienza:Object.freeze({ voto:25, gol:8, parata:2, vittoria:10, obiettivo:40 }),
});

const STAT=['vel','res','pot','pre','pas','vis','dif','dis','frz','rif','pos','usc','rig'];
const forza=Object.fromEntries(dati.squadre.map(s=>[s.codice,s.forza]));
const hash=s=>{ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; };
function casuale(c){
  c.rng=(c.rng+0x6D2B79F5)>>>0;
  let x=c.rng; x=Math.imul(x^(x>>>15),x|1); x^=x+Math.imul(x^(x>>>7),x|61);
  return ((x^(x>>>14))>>>0)/4294967296;
}
const completata=p=>Number.isInteger(p.golCasa)&&Number.isInteger(p.golOspite);
const propria=(c,p)=>p.casa===c.nazionale||p.ospite===c.nazionale;

export function statistichePartenza(ruolo){
  const P=CARRIERA.partenza, s=Object.fromEntries(STAT.map(k=>[k,P.altre]));
  s.res=P.resistenza; s.dis=P.disciplina;
  for(const k of CHIAVE[ruolo]) s[k]=P.chiave;
  return s;
}

// le 5 avversarie: le nazionali più vicine per forza (alla pari si sceglie a caso, ma una volta sola: il calendario è salvato)
function scegliSquadre(c){
  const f=forza[c.nazionale]??50;
  const altre=dati.squadre.map(s=>s.codice).filter(k=>k!==c.nazionale)
    .map(k=>({k,d:Math.abs((forza[k]??50)-f)+casuale(c)*4})).sort((a,b)=>a.d-b.d).slice(0,CARRIERA.squadre-1).map(x=>x.k);
  return [c.nazionale,...altre];
}
// girone all'italiana (metodo del cerchio): in ogni giornata tutte le squadre giocano una volta
function calendario(c){
  const S=[...c.squadre], n=S.length, partite=[];
  for(let g=0;g<n-1;g++){
    for(let i=0;i<n/2;i++){
      const a=S[i], b=S[n-1-i], casa=(g+i)%2?b:a, ospite=casa===a?b:a;
      partite.push({ id:`s${c.stagione}-g${g+1}-${i+1}`, giornata:g+1, casa, ospite, golCasa:null, golOspite:null });
    }
    S.splice(1,0,S.pop());
  }
  return partite;
}
function obiettivi(c){
  const r=c.atleta.ruolo;
  return [
    r===0 ? { id:'parate', testo:'Fai almeno 30 parate', soglia:30 } : { id:'gol', testo:`Segna almeno ${r===1?4:5} gol`, soglia:r===1?4:5 },
    { id:'voto', testo:'Chiudi con un voto medio di almeno 6,5', soglia:6.5 },
    { id:'posto', testo:'Arriva tra le prime 3', soglia:3 },
  ];
}
function apriStagione(c){
  c.squadre=scegliSquadre(c); c.partite=calendario(c); c.obiettivi=obiettivi(c);
  c.statoStagione='in_corso'; c.esitoStagione=null;
}

/** Crea la carriera: l'atleta (nome, cognome, ruolo 0-6, mano D/S, numero, nazionale) e la prima stagione. */
export function creaCarriera({nome,cognome,ruolo,mano,numero,nazionale},seme=Date.now()){
  if(!forza[nazionale]&&forza[nazionale]!==0) throw new Error('Nazionale sconosciuta');
  const r=Math.max(0,Math.min(6,ruolo|0)), seed=typeof seme==='number'&&Number.isFinite(seme)?seme>>>0:hash(seme);
  const n=String(nome||'').trim().slice(0,18)||'Nuovo', k=String(cognome||'').trim().slice(0,18)||'Atleta';
  const c={ versione:1, seed, rng:seed, nazionale, stagione:1,
    atleta:{ id:`carriera-${seed.toString(36)}`, nome:n, cognome:k, ruolo:r, mano:mano==='S'?'S':'D',
      num:Math.max(1,Math.min(15,numero|0||(r===0?13:9))), eta:CARRIERA.eta, s:statistichePartenza(r), xp:0, livello:1 },
    storico:[] };
  apriStagione(c);
  return c;
}

export const valutazione=c=>ovr(c.atleta.s,c.atleta.ruolo);

/** La scheda dell'atleta nel formato delle rose (dati/rose.js), per metterlo nella lista della sua nazionale. */
export function schedaAtleta(c){
  const a=c.atleta;
  return { id:a.id, num:a.num, numDb:a.num, nome:a.cognome, nomeIntero:`${a.nome} ${a.cognome}`, nomeCompleto:`${a.cognome.toUpperCase()} ${a.nome}`,
    ruolo:a.ruolo, ruoli:[a.ruolo], mano:a.mano, s:{...a.s}, ovr:valutazione(c), carriera:true, inRosa13:true, convocazioni:['wc2026_finals'] };
}

function poisson(c,media){ const L=Math.exp(-media); let k=0,p=1; do{ k++; p*=casuale(c); }while(p>L); return k-1; }
function simula(c,p){
  // stessa idea dei tornei: gol attesi dalla differenza di forza
  const d=((forza[p.casa]??50)-(forza[p.ospite]??50))/10;
  p.golCasa=poisson(c,Math.max(3,9+d)); p.golOspite=poisson(c,Math.max(3,9-d)); p.simulata=true;
}
// si simulano le partite delle altre squadre delle giornate già raggiunte (mai una partita già registrata)
function avanza(c){
  const m=c.partite.find(p=>propria(c,p)&&!completata(p));
  const fino=m?m.giornata:Infinity;
  for(const p of c.partite) if(!completata(p)&&!propria(c,p)&&p.giornata<=fino) simula(c,p);
  return m||null;
}
export function prossimaPartita(c){ return c.statoStagione==='in_corso'?avanza(c):null; }

export function classifica(c){
  const R=Object.fromEntries(c.squadre.map(k=>[k,{ codice:k, g:0, v:0, n:0, p:0, gf:0, gs:0, punti:0 }]));
  for(const p of c.partite){
    if(!completata(p)) continue;
    const a=R[p.casa], b=R[p.ospite], P=CARRIERA.punti;
    a.g++; b.g++; a.gf+=p.golCasa; a.gs+=p.golOspite; b.gf+=p.golOspite; b.gs+=p.golCasa;
    if(p.golCasa>p.golOspite){ a.v++; b.p++; a.punti+=P.vittoria; b.punti+=P.sconfitta; }
    else if(p.golCasa<p.golOspite){ b.v++; a.p++; b.punti+=P.vittoria; a.punti+=P.sconfitta; }
    else { a.n++; b.n++; a.punti+=P.pareggio; b.punti+=P.pareggio; }
  }
  return Object.values(R).sort((x,y)=>y.punti-x.punti||(y.gf-y.gs)-(x.gf-x.gs)||y.gf-x.gf||(forza[y.codice]??0)-(forza[x.codice]??0));
}

/** Voto della partita da 4 a 10 (a mezzi punti), null se l'atleta non è entrato in acqua. */
export function votoPartita(prest,esito,ruolo){
  const V=CARRIERA.voto;
  if(!prest||!((prest.minuti||0)>=V.minuti/60||prest.gol||prest.tiri||prest.parate)) return null;
  let v=V.base;
  if(ruolo===0) v+=V.parata*(prest.parate||0)-V.subito*(prest.subiti||0);
  else v+=V.gol*(prest.gol||0)-V.tiroSbagliato*Math.max(0,(prest.tiri||0)-(prest.gol||0));
  v-=V.falloGrave*(prest.falli||0);
  if(esito>0) v+=V.vittoria; else if(esito<0) v-=V.sconfitta;
  return Math.max(4,Math.min(10,Math.round(v*2)/2));
}
function cresci(c,punti,crescite){
  const a=c.atleta, chiave=CHIAVE[a.ruolo];
  for(let i=0;i<punti;i++){
    const k=chiave[(a.giroCrescita=(a.giroCrescita||0)+1)%chiave.length];
    if(a.s[k]>=CARRIERA.massimo) continue;
    const prima=a.s[k]; a.s[k]++;
    const g=crescite.find(x=>x.stat===k); if(g) g.a=a.s[k]; else crescite.push({ stat:k, da:prima, a:a.s[k] });
  }
}
function guadagna(c,xp,crescite){
  const a=c.atleta; a.xp+=xp;
  while(a.xp>=CARRIERA.livello){ a.xp-=CARRIERA.livello; a.livello++; cresci(c,CARRIERA.crescita,crescite); }
}
const mediaVoti=c=>{ const v=c.partite.filter(p=>p.voto!=null).map(p=>p.voto); return v.length?v.reduce((x,y)=>x+y,0)/v.length:null; };
export function totaliStagione(c){
  const mie=c.partite.filter(p=>propria(c,p)&&completata(p));
  const somma=k=>mie.reduce((s,p)=>s+(p.prestazione?.[k]||0),0);
  return { partite:mie.length, giocate:mie.filter(p=>p.voto!=null).length, gol:somma('gol'), tiri:somma('tiri'), parate:somma('parate'), voto:mediaVoti(c) };
}
export function progressoObiettivo(c,o){
  const T=totaliStagione(c);
  if(o.id==='gol') return { valore:T.gol, ok:T.gol>=o.soglia };
  if(o.id==='parate') return { valore:T.parate, ok:T.parate>=o.soglia };
  if(o.id==='voto') return { valore:T.voto, ok:T.voto!=null&&T.voto>=o.soglia };
  const posto=classifica(c).findIndex(r=>r.codice===c.nazionale)+1;
  return { valore:posto, ok:c.statoStagione==='finita'&&posto<=o.soglia };
}

/** Registra la gara della propria nazionale: risultato e prestazione dell'atleta (gol, tiri, falli, minuti, parate, subiti).
 *  Restituisce il resoconto: voto, esperienza guadagnata, statistiche cresciute e, all'ultima giornata, l'esito della stagione. */
export function registraGara(c,id,{golCasa,golOspite,prestazione}){
  const p=c.partite.find(x=>x.id===id);
  if(!p||!propria(c,p)||completata(p)) throw new Error('Partita non disponibile');
  if(!Number.isInteger(golCasa)||!Number.isInteger(golOspite)||golCasa<0||golOspite<0) throw new Error('Risultato non valido');
  p.golCasa=golCasa; p.golOspite=golOspite;
  const inCasa=p.casa===c.nazionale, nostri=inCasa?golCasa:golOspite, loro=inCasa?golOspite:golCasa, esito=Math.sign(nostri-loro);
  const pr={ gol:prestazione?.gol|0, tiri:prestazione?.tiri|0, falli:prestazione?.falli|0, minuti:+(prestazione?.minuti||0), parate:prestazione?.parate|0, subiti:prestazione?.subiti|0 };
  p.prestazione=pr; p.voto=votoPartita(pr,esito,c.atleta.ruolo);
  const E=CARRIERA.esperienza, crescite=[];
  const xp=p.voto==null?0:Math.max(0,Math.round((p.voto-5)*E.voto))+(c.atleta.ruolo===0?E.parata*pr.parate:E.gol*pr.gol)+(esito>0?E.vittoria:0);
  p.xp=xp; guadagna(c,xp,crescite);
  const resoconto={ voto:p.voto, xp, crescite, livello:c.atleta.livello, stagione:null };
  if(!c.partite.some(x=>propria(c,x)&&!completata(x))){
    for(const x of c.partite) if(!completata(x)) simula(c,x);
    c.statoStagione='finita';
    const posto=classifica(c).findIndex(r=>r.codice===c.nazionale)+1, raggiunti=c.obiettivi.filter(o=>progressoObiettivo(c,o).ok).map(o=>o.id);
    const bonus=raggiunti.length*E.obiettivo; guadagna(c,bonus,crescite);
    const T=totaliStagione(c);
    c.esitoStagione={ posto, raggiunti, bonus };
    c.storico.push({ stagione:c.stagione, eta:c.atleta.eta, nazionale:c.nazionale, posto, partite:T.partite, gol:T.gol, parate:T.parate, voto:T.voto, raggiunti:raggiunti.length, obiettivi:c.obiettivi.length, valutazione:valutazione(c) });
    resoconto.stagione=c.esitoStagione; resoconto.livello=c.atleta.livello;
  }
  return resoconto;
}

/** Passa alla stagione successiva (solo a stagione finita): un anno in più, nuovo calendario e nuovi obiettivi. */
export function nuovaStagione(c){
  if(c.statoStagione!=='finita') throw new Error('La stagione non è finita');
  c.stagione++; c.atleta.eta++; apriStagione(c);
  return c;
}
