// Campagne maschili: formula Singapore 2025 / Belgrado 2026, regole gara WA 2026.
// Lo stato contiene solo dati JSON. Le funzioni lo aggiornano sul posto; consultare
// la prossima gara è idempotente e non risimula mai un risultato già registrato.
import dati from './dati/squadre.json';
import CLUB from './dati/club.json';

// Le fasce della competizione contengono le candidate disponibili; quelle del
// singolo torneo (t.fasce) contengono le quattro estratte per ciascuna fascia.
const definisci=(nome,fasce)=>({ nome,fasce,codici:fasce.flat(),numeroPartecipanti:16 });
// La forza già presente nel database serve soltanto a ordinare le fasce: non
// cambia le valutazioni. Nei Mondiali ogni nazionale disponibile è eleggibile.
const ordineMondiali=[...dati.squadre].sort((a,b)=>b.forza-a.forza).map(s=>s.codice);
export const COMPETIZIONI={
  mondiali:definisci('Mondiali',Array.from({length:4},(_,i)=>ordineMondiali.slice(i*6,i*6+6))),
  europei:definisci('Europei',[
    ['ESP','CRO','ITA','HUN'], ['GRE','MNE','SRB','ROU'],
    ['NED','SVK','GEO','FRA'], ['SLO','TUR','MLT','ISR'],
  ]),
};
// COMPETIZIONI DEI CLUB (v1.46, Ale 20/12: «creiamo altre due competizioni ... il campionato italiano di A1 e ... la Champions
// League»; formato vero). Serie A1 2026-27 (Wikipedia, norme FIN): 14 squadre, andata e ritorno, niente pareggi (rigori: 3 punti la
// vittoria, 2 ai rigori, 1 la sconfitta ai rigori); play-off scudetto per le prime 8 come nel 2025-26 (1-8, 4-5, 2-7, 3-6): quarti e
// semifinali al meglio delle 3 gare, finale al meglio delle 5. Champions League 2026-27 (European Aquatics): i 16 club e i quattro gironi
// veri, andata e ritorno con rigori sul pareggio (stessi punti); le prime due ai gironi dei quarti (due gironi da 4, andata e ritorno:
// due prime e due seconde per girone, mai due squadre dello stesso girone), le prime due alla Final Four (semifinali, finale, terzo posto).
const clubA1=CLUB.club.filter(c=>c.competizioni.a1).map(c=>c.codice);
const gironiCL=Object.fromEntries(['A','B','C','D'].map(g=>[g,CLUB.club.filter(c=>c.competizioni.champions===g).map(c=>c.codice)]));
COMPETIZIONI.a1={ nome:'Serie A1', club:true, formato:'campionato', fasce:[clubA1], codici:[...clubA1], numeroPartecipanti:clubA1.length };
COMPETIZIONI.champions={ nome:'Champions League', club:true, formato:'champions', gironi:gironiCL, fasce:Object.values(gironiCL), codici:Object.values(gironiCL).flat(), numeroPartecipanti:16 };
// OLIMPIADI (v1.48, solo nella carriera; Ale: «il mondiale o gli europei o le olimpiadi … dipende dall'anno»). Formula di Parigi 2024,
// confermata per Los Angeles 2028: 12 nazionali in due gironi da 6 (sola andata), le prime 4 ai quarti incrociati (A1-B4, B2-A3, B1-A4,
// A2-B3), semifinali, finale e bronzo; le quinte e le seste giocano per i posti dal 9 al 12, chi perde i quarti per quelli dal 5 all'8.
// Partecipanti: la nazionale ospitante (USA nel 2028, Australia nel 2032: OSPITI_OLIMPIADI; {ospite} in creaTorneo), quella
// dell'atleta e le altre più forti del ranking (squadre.json, «forza»).
export const OSPITI_OLIMPIADI=Object.freeze({ 2028:'USA', 2032:'AUS' });
COMPETIZIONI.olimpiadi={ nome:'Olimpiadi', formato:'olimpiadi', soloCarriera:true, ospite:'USA', fasce:[[...ordineMondiali]], codici:[...ordineMondiali], numeroPartecipanti:12 };
const nazioneClub=Object.fromEntries(CLUB.club.map(c=>[c.codice,c.nazione]));
const NOMI_FASI=Object.freeze({campionato:'Stagione regolare',playoff_quarti:'Quarti scudetto',playoff_semifinali:'Semifinali scudetto',playoff_finale:'Finale scudetto',quarti_gironi:'Gironi dei quarti',gironi:'Prima fase a gironi',prima_fase:'Prima fase a gironi',seconda_fase:'Seconda fase a gironi',seconda:'Seconda fase a gironi',spareggi:'Spareggi',quarti:'Quarti di finale',semifinali:'Semifinali',finale:'Finale',bronzo:'Finale per il bronzo',concluso:'Torneo concluso',terminato:'Torneo concluso'});
export const nomeFase=f=>NOMI_FASI[f]||String(f||'Gironi').replaceAll('_',' ');
// Serie: quante vittorie servono e chi gioca in casa a ogni gara (true = la meglio classificata in stagione regolare)
export const SERIE=Object.freeze({
  playoff_quarti:{ vince:2, casaMigliore:[false,true,true] },
  playoff_semifinali:{ vince:2, casaMigliore:[true,false,true] },
  playoff_finale:{ vince:3, casaMigliore:[true,true,false,false,true] },
});
const forza=Object.fromEntries([...dati.squadre.map(s=>[s.codice,s.forza]),...CLUB.club.map(c=>[c.codice,c.forza])]);
const completata=p=>Number.isInteger(p.golCasa)&&Number.isInteger(p.golOspite);
const propria=(t,p)=>p.casa===t.nazionale||p.ospite===t.nazionale;
const vincitrice=p=>p.golCasa===p.golOspite
  ? (p.rigoriCasa>p.rigoriOspite?p.casa:p.ospite)
  : (p.golCasa>p.golOspite?p.casa:p.ospite);
const perdente=p=>vincitrice(p)===p.casa?p.ospite:p.casa;
const hash=s=>{ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; };
function casuale(t){
  // Mulberry32 indipendente dal caso della partita: salvare rng conserva il seguito.
  t.rng=(t.rng+0x6D2B79F5)>>>0;
  let x=t.rng; x=Math.imul(x^(x>>>15),x|1); x^=x+Math.imul(x^(x>>>7),x|61);
  return ((x^(x>>>14))>>>0)/4294967296;
}
function mescola(t,elementi){
  const a=[...elementi];
  for(let i=a.length-1;i>0;i--){ const j=Math.floor(casuale(t)*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}
function aggiungi(t,casa,ospite,fase,girone=null,turno=1){
  const p={id:`${t.tipo}-${t.partite.length+1}`,casa,ospite,fase,girone,turno,
    golCasa:null,golOspite:null,rigoriCasa:null,rigoriOspite:null};
  t.partite.push(p); return p;
}
function gruppo(t,codice,codici){
  t.gruppi[codice]=[...codici];
  // Una moneta salvata, mai un nuovo lancio aprendo o ricaricando la classifica.
  t.sorteggiParita[codice]=mescola(t,codici);
}
function calendarioGirone(t,codice,fase='gironi',ritorno=false){
  const q=t.gruppi[codice], turni=[ [[0,3],[1,2]], [[0,2],[3,1]], [[0,1],[2,3]] ];
  for(const [turno,coppie] of turni.entries()){
    for(const [a,b] of coppie) aggiungi(t,q[a],q[b],fase,codice,turno+1);
  }
  // girone all'italiana con il ritorno: stesse giornate a campi invertiti (Champions League)
  if(ritorno) for(const [turno,coppie] of turni.entries()){
    for(const [a,b] of coppie) aggiungi(t,q[b],q[a],fase,codice,turno+4);
  }
}
// girone da 6 di sola andata (Olimpiadi): metodo del cerchio, 5 giornate da 3 partite
function calendarioSei(t,codice){
  const giro=[...t.gruppi[codice]], n=giro.length;
  for(let g=0;g<n-1;g++){
    for(let i=0;i<n/2;i++){ const a=giro[i],b=giro[n-1-i]; aggiungi(t,(g+i)%2?b:a,(g+i)%2?a:b,'gironi',codice,g+1); }
    giro.splice(1,0,giro.pop());
  }
}
// Sorteggio della Champions con partecipanti diversi da quelli veri (carriera, dalla seconda stagione): quattro fasce da 4 per forza,
// una squadra per fascia in ogni girone, due club della stessa nazione mai nello stesso girone quando si può evitare.
function sorteggioChampions(t,partecipanti){
  const ordinati=[...partecipanti].sort((a,b)=>(forza[b]??0)-(forza[a]??0)), fasce=[0,1,2,3].map(i=>ordinati.slice(i*4,i*4+4));
  let gironi=null;
  for(let prova=0;prova<60;prova++){
    const g=[[],[],[],[]];
    for(const f of fasce) mescola(t,f).forEach((k,i)=>g[i].push(k));
    gironi=g;
    if(g.every(q=>new Set(q.map(k=>nazioneClub[k])).size===q.length)) break;
  }
  return Object.fromEntries(['A','B','C','D'].map((k,i)=>[k,gironi[i]]));
}
// campionato a 14 squadre: metodo del cerchio, 13 giornate di andata e 13 di ritorno a campi invertiti
function calendarioCampionato(t,codice){
  const q=mescola(t,t.gruppi[codice]), n=q.length, giornate=[];
  const giro=[...q];
  for(let g=0;g<n-1;g++){
    const coppie=[];
    for(let i=0;i<n/2;i++){ const a=giro[i],b=giro[n-1-i]; coppie.push((g+i)%2?[b,a]:[a,b]); }
    giornate.push(coppie); giro.splice(1,0,giro.pop());
  }
  giornate.forEach((c,g)=>c.forEach(([a,b])=>aggiungi(t,a,b,'campionato',codice,g+1)));
  giornate.forEach((c,g)=>c.forEach(([a,b])=>aggiungi(t,b,a,'campionato',codice,g+n)));
}

/** Crea e salva sorteggio per fasce, calendario e sequenza casuale autonoma. Con {partecipanti} la Champions si sorteggia da capo
 *  (carriera, dalla seconda stagione). */
export function creaTorneo(tipo,nazionale,seme=Date.now(),{partecipanti=null,ospite}={}){
  const c=COMPETIZIONI[tipo];
  if(!c) throw new Error('Competizione sconosciuta');
  if(!(partecipanti||c.codici).includes(nazionale)) throw new Error('Nazionale non ammessa alla competizione');
  const seed=typeof seme==='number'&&Number.isFinite(seme)?seme>>>0:hash(seme);
  const t={versione:1,tipo,nazionale,seed,rng:seed,fase:'gironi',faseAttiva:'gironi',
    stato:'in_corso',eliminatoDalTitolo:false,gruppi:{},partite:[],sorteggiParita:{},
    piazzamenti:{},piazzamento:null,medaglia:null,campione:null};
  if(c.formato==='campionato'){
    Object.assign(t,{ fase:'campionato', faseAttiva:'campionato', partecipanti:[...c.codici], fasce:[[...c.codici]], serie:[] });
    gruppo(t,'A1',c.codici); calendarioCampionato(t,'A1'); return t;
  }
  if(c.formato==='champions'){
    const gironi=partecipanti?sorteggioChampions(t,partecipanti):c.gironi;
    Object.assign(t,{ partecipanti:Object.values(gironi).flat(), fasce:Object.values(gironi).map(g=>[...g]) });
    for(const [g,q] of Object.entries(gironi)){ gruppo(t,g,q); calendarioGirone(t,g,'gironi',true); }
    return t;
  }
  if(c.formato==='olimpiadi'){
    const scelte=[...new Set([ospite===undefined?c.ospite:ospite,nazionale,...ordineMondiali].filter(Boolean))].slice(0,c.numeroPartecipanti).sort((a,b)=>(forza[b]??0)-(forza[a]??0));
    const A=[],B=[];
    for(let i=0;i<scelte.length;i+=2){
      const coppia=casuale(t)<0.5?[scelte[i],scelte[i+1]]:[scelte[i+1],scelte[i]];
      if((i/2)%2){ A.push(coppia[1]); B.push(coppia[0]); } else { A.push(coppia[0]); B.push(coppia[1]); }
    }
    Object.assign(t,{ partecipanti:[...A,...B], fasce:[A,B] });
    gruppo(t,'A',A); gruppo(t,'B',B); calendarioSei(t,'A'); calendarioSei(t,'B');
    return t;
  }
  const estrazioni=c.fasce.map(f=>{
    const estratte=mescola(t,f);
    if(f.length===4) return estratte;
    // Campione uniforme della fascia condizionato alla presenza della propria
    // nazionale; il secondo mescolamento ne sorteggia anche il girone.
    return f.includes(nazionale)
      ? mescola(t,[nazionale,...estratte.filter(c=>c!==nazionale).slice(0,3)])
      : estratte.slice(0,4);
  });
  t.fasce=estrazioni.map(f=>[...f]);
  t.partecipanti=estrazioni.flat();
  for(const [i,g] of ['A','B','C','D'].entries()) gruppo(t,g,estrazioni.map(f=>f[i]));
  for(const g of ['A','B','C','D']) calendarioGirone(t,g);
  return t;
}

function punti(p,codice){
  if(!completata(p)) return 0;
  const v=vincitrice(p)===codice;
  return p.golCasa===p.golOspite?(v?2:1):(v?3:0);
}
function riepilogo(codici,partite){
  const righe=Object.fromEntries(codici.map(codice=>[codice,{codice,punti:0,giocate:0,
    vinte:0,perse:0,golFatti:0,golSubiti:0,differenzaReti:0}]));
  for(const p of partite){
    if(!completata(p)) continue;
    for(const [c,gf,gs] of [[p.casa,p.golCasa,p.golOspite],[p.ospite,p.golOspite,p.golCasa]]){
      const r=righe[c]; if(!r) continue;
      r.giocate++; r.punti+=punti(p,c); r.golFatti+=gf; r.golSubiti+=gs;
      if(vincitrice(p)===c) r.vinte++; else r.perse++;
      r.differenzaReti=r.golFatti-r.golSubiti;
    }
  }
  return righe;
}
function separa(righe,valore){
  const ordinate=[...righe].sort((a,b)=>valore(b)-valore(a)), gruppi=[];
  for(const r of ordinate){
    const ultimo=gruppi.at(-1);
    if(ultimo&&valore(ultimo[0])===valore(r)) ultimo.push(r); else gruppi.push([r]);
  }
  return gruppi;
}
function criterio(blocchi,valore){ return blocchi.flatMap(b=>separa(b,valore)); }
function sciogliParita(t,g,righe,partite){
  if(righe.length<2) return righe;
  const codici=righe.map(r=>r.codice);
  const diretti=partite.filter(p=>codici.includes(p.casa)&&codici.includes(p.ospite));
  const mini=riepilogo(codici,diretti);
  const monete=t.sorteggiParita?.[g]||[...t.gruppi[g]].sort((a,b)=>hash(`${t.seed}:${g}:${a}`)-hash(`${t.seed}:${g}:${b}`));
  const moneta=b=>[...b].sort((a,b)=>monete.indexOf(a.codice)-monete.indexOf(b.codice));
  let blocchi=separa(righe,r=>mini[r.codice].punti);
  if(righe.length===2){
    // WA Appendix 8 §1.3.3: niente differenza reti generale per due squadre.
    blocchi=criterio(blocchi,r=>mini[r.codice].differenzaReti);
    return blocchi.flatMap(moneta);
  }
  // §1.3.4: non si torna al criterio a due se una parità a tre si riduce a due.
  blocchi=criterio(blocchi,r=>r.differenzaReti);
  blocchi=criterio(blocchi,r=>r.golFatti);
  const ordinate=[];
  for(const blocco of blocchi){
    let restanti=[blocco],i=0;
    while(restanti.length){
      // Le posizioni appena risolte diventano a loro volta riferimenti: p.es.
      // dopo la prima, una seconda squadra può essere determinata mentre la
      // terza e la quarta restano pari (§1.3.4.4.4).
      while(restanti[0]?.length===1) ordinate.push(...restanti.shift());
      if(!restanti.length) break;
      const ref=ordinate[i];
      if(!ref){ ordinate.push(...moneta(restanti.shift())); continue; }
      const contro=riepilogo(codici,partite.filter(p=>p.casa===ref.codice||p.ospite===ref.codice));
      restanti=criterio(restanti,r=>contro[r.codice].punti);
      if(i===0){
        restanti=criterio(restanti,r=>contro[r.codice].differenzaReti);
        restanti=criterio(restanti,r=>contro[r.codice].golFatti);
      }
      i++;
    }
  }
  return ordinate;
}

/** Classifica WA 2026, Appendix 8; i rigori non aumentano gol o differenza reti. */
export function classificaGirone(t,codice){
  const q=t.gruppi[codice]; if(!q) return [];
  const ids=t.riportate?.[codice]||[];
  const partite=t.partite.filter(p=>p.girone===codice||ids.includes(p.id));
  const righe=Object.values(riepilogo(q,partite));
  return separa(righe,r=>r.punti).flatMap(b=>sciogliParita(t,codice,b,partite))
    .map((r,i)=>({...r,posizione:i+1}));
}

// Il cartello di apertura usa soltanto i referti già disponibili prima della
// gara scelta, anche nei salvataggi che contengono risultati simulati in avanti.
export function classificaPregara(torneo, id, codici) {
  const indice = torneo?.partite?.findIndex(p => p.id === id) ?? -1;
  if (indice < 0) return null;
  const gara = torneo.partite[indice];
  if (!torneo.gruppi?.[gara.girone] || codici.length !== 2 ||
      ![gara.casa,gara.ospite].every(c => codici.includes(c))) return null;
  const precedenti = torneo.partite.slice(0,indice).filter(p =>
    (p.girone !== gara.girone || p.turno <= gara.turno) &&
    Number.isInteger(p.golCasa) && p.golCasa >= 0 && Number.isInteger(p.golOspite) && p.golOspite >= 0 &&
    (p.golCasa !== p.golOspite || Number.isInteger(p.rigoriCasa) && Number.isInteger(p.rigoriOspite) && p.rigoriCasa !== p.rigoriOspite)
  );
  const tabella = classificaGirone({...torneo,partite:precedenti},gara.girone);
  const squadre = codici.map(c => tabella.find(r => r.codice === c));
  return squadre.every(r => r?.giocate > 0) ? squadre : null;
}

function poisson(t,media){
  const limite=Math.exp(-media); let k=0,p=1;
  do{ k++; p*=casuale(t); }while(p>limite);
  return k-1;
}
function simula(t,p){
  if(completata(p)) return;
  const scarto=((forza[p.casa]??65)-(forza[p.ospite]??65))/5;
  // Attorno a 12 gol per squadra, scarto da forza + giornata condivisa.
  const ritmo=0.8+casuale(t)*0.4;
  p.golCasa=poisson(t,Math.max(3,12+scarto)*ritmo);
  p.golOspite=poisson(t,Math.max(3,12-scarto)*ritmo);
  if(p.golCasa===p.golOspite){
    p.rigoriCasa=0; p.rigoriOspite=0;
    const a=0.76+Math.max(-0.08,Math.min(0.08,scarto*0.015));
    const b=1.52-a;
    for(let i=0;i<5;i++){
      if(casuale(t)<a) p.rigoriCasa++;
      if(casuale(t)<b) p.rigoriOspite++;
      if(Math.abs(p.rigoriCasa-p.rigoriOspite)>4-i) return;
    }
    while(p.rigoriCasa===p.rigoriOspite){
      if(casuale(t)<a) p.rigoriCasa++;
      if(casuale(t)<b) p.rigoriOspite++;
    }
  }
}
function piazza(t,codice,posizione){ t.piazzamenti[codice]=posizione; }
function piazzamentoDue(t,casa,ospite,posto){
  const p=aggiungi(t,casa,ospite,'piazzamenti',null,posto);
  simula(t,p); piazza(t,vincitrice(p),posto); piazza(t,perdente(p),posto+1);
}
function piazzamentoQuattro(t,q,posto){
  const a=aggiungi(t,q[0],q[1],'piazzamenti',null,posto);
  const b=aggiungi(t,q[2],q[3],'piazzamenti',null,posto);
  simula(t,a); simula(t,b);
  piazzamentoDue(t,vincitrice(a),vincitrice(b),posto);
  piazzamentoDue(t,perdente(a),perdente(b),posto+2);
}
function impostaFase(t,fase){ t.faseAttiva=fase; t.fase=fase; }
// posti assegnati dalla classifica (punti, differenza reti, gol fatti) a chi esce da una fase a gironi
function piazzaPer(t,righe,da){
  [...righe].sort((a,b)=>b.punti-a.punti||b.differenzaReti-a.differenzaReti||b.golFatti-a.golFatti).forEach((r,i)=>piazza(t,r.codice,da+i));
}
function vittorieSerie(t,s,codice){ return s.partite.map(id=>t.partite.find(p=>p.id===id)).filter(p=>completata(p)&&vincitrice(p)===codice).length; }
function vincitriceSerie(t,s){ const v=SERIE[s.fase].vince; return vittorieSerie(t,s,s.a)>=v?s.a:vittorieSerie(t,s,s.b)>=v?s.b:null; }
function garaSerie(t,s){
  const n=s.partite.length, migliore=SERIE[s.fase].casaMigliore[n];
  const p=aggiungi(t,migliore?s.a:s.b,migliore?s.b:s.a,s.fase,null,n+1); p.serie=s.id; s.partite.push(p.id);
}
function apriSerie(t,fase,coppie){
  for(const [a,b] of coppie){ const s={ id:`${fase}-${t.serie.length+1}`, fase, a, b, partite:[] }; t.serie.push(s); garaSerie(t,s); }
  impostaFase(t,fase);
}
// a fase finita: le serie ancora aperte giocano la gara successiva; se sono tutte decise si restituiscono vincitrici e perdenti
function avanzaSerie(t,fase){
  const S=t.serie.filter(s=>s.fase===fase), aperte=S.filter(s=>!vincitriceSerie(t,s));
  if(aperte.length){ aperte.forEach(s=>garaSerie(t,s)); return null; }
  const v=S.map(s=>vincitriceSerie(t,s)), perse=S.map((s,i)=>v[i]===s.a?s.b:s.a);
  if(perse.includes(t.nazionale)) fuori(t);
  return { v, perse };
}
function transizioneClub(t){
  const fase=t.faseAttiva, regolare=()=>t.classificaRegolare;
  if(fase==='campionato'){
    const c=classificaGirone(t,'A1').map(r=>r.codice); t.classificaRegolare=c;
    c.slice(8).forEach((k,i)=>piazza(t,k,9+i));
    if(!c.slice(0,8).includes(t.nazionale)) fuori(t);
    apriSerie(t,'playoff_quarti',[[c[0],c[7]],[c[3],c[4]],[c[1],c[6]],[c[2],c[5]]]); return;
  }
  const meglio=(a,b)=>regolare().indexOf(a)<regolare().indexOf(b)?[a,b]:[b,a];
  if(fase==='playoff_quarti'){
    const r=avanzaSerie(t,fase); if(!r) return;
    [...r.perse].sort((a,b)=>regolare().indexOf(a)-regolare().indexOf(b)).forEach((k,i)=>piazza(t,k,5+i));
    apriSerie(t,'playoff_semifinali',[meglio(r.v[0],r.v[1]),meglio(r.v[2],r.v[3])]); return;
  }
  if(fase==='playoff_semifinali'){
    const r=avanzaSerie(t,fase); if(!r) return;
    [...r.perse].sort((a,b)=>regolare().indexOf(a)-regolare().indexOf(b)).forEach((k,i)=>piazza(t,k,3+i));
    apriSerie(t,'playoff_finale',[meglio(r.v[0],r.v[1])]); return;
  }
  if(fase==='playoff_finale'){
    const r=avanzaSerie(t,fase); if(!r) return;
    piazza(t,r.v[0],1); piazza(t,r.perse[0],2); concludi(t,r.v[0]);
    return;
  }
  if(fase==='gironi'){
    const c=Object.fromEntries(['A','B','C','D'].map(g=>[g,classificaGirone(t,g)]));
    const codici=g=>c[g].map(r=>r.codice);
    piazzaPer(t,Object.values(c).map(q=>q[2]),9); piazzaPer(t,Object.values(c).map(q=>q[3]),13);
    if(Object.values(c).some(q=>q.slice(2).some(r=>r.codice===t.nazionale))) fuori(t);
    gruppo(t,'E',[codici('A')[0],codici('B')[1],codici('C')[0],codici('D')[1]]);
    gruppo(t,'F',[codici('B')[0],codici('A')[1],codici('D')[0],codici('C')[1]]);
    calendarioGirone(t,'E','quarti_gironi',true); calendarioGirone(t,'F','quarti_gironi',true);
    impostaFase(t,'quarti_gironi'); return;
  }
  if(fase==='quarti_gironi'){
    const e=classificaGirone(t,'E'),f=classificaGirone(t,'F');
    piazzaPer(t,[e[2],f[2]],5); piazzaPer(t,[e[3],f[3]],7);
    if([...e.slice(2),...f.slice(2)].some(r=>r.codice===t.nazionale)) fuori(t);
    aggiungi(t,e[0].codice,f[1].codice,'semifinali'); aggiungi(t,f[0].codice,e[1].codice,'semifinali');
    impostaFase(t,'semifinali'); return;
  }
  return transizione(t,true);
}
function concludi(t,campione){
  t.campione=campione; t.piazzamento=t.piazzamenti[t.nazionale];
  t.medaglia=({1:'oro',2:'argento',3:'bronzo'})[t.piazzamento]||null;
  t.stato=t.piazzamento===1?'campione':t.piazzamento<=3?'concluso':'eliminato';
  impostaFase(t,'concluso');
}
function fasePartite(t){
  return t.partite.filter(p=>t.faseAttiva==='finali'
    ? p.fase==='finale'||p.fase==='bronzo' : p.fase===t.faseAttiva);
}
function fuori(t){ t.eliminatoDalTitolo=true; }
function secondaFase(t,classifiche){
  t.riportate={};
  for(const [dest,a,b] of [['E','A','C'],['F','B','D']]){
    const qa=classifiche[a].slice(0,3),qb=classifiche[b].slice(0,3),q=[...qa,...qb];
    gruppo(t,dest,q);
    t.riportate[dest]=t.partite.filter(p=>[a,b].includes(p.girone)&&q.includes(p.casa)&&q.includes(p.ospite)).map(p=>p.id);
    for(let turno=0;turno<3;turno++) for(let i=0;i<3;i++)
      aggiungi(t,qa[i],qb[(i+turno)%3],'seconda_fase',dest,turno+1);
  }
  impostaFase(t,'seconda_fase');
}
function transizione(t,daiClub=false){
  if(!daiClub&&COMPETIZIONI[t.tipo]?.club) return transizioneClub(t);
  const fase=t.faseAttiva,ps=fasePartite(t);
  if(fase==='gironi'&&t.tipo==='olimpiadi'){
    const a=classificaGirone(t,'A').map(r=>r.codice),b=classificaGirone(t,'B').map(r=>r.codice);
    piazzamentoQuattro(t,[a[4],b[5],b[4],a[5]],9);
    if([...a.slice(4),...b.slice(4)].includes(t.nazionale)) fuori(t);
    for(const [x,y] of [[a[0],b[3]],[b[1],a[2]],[b[0],a[3]],[a[1],b[2]]]) aggiungi(t,x,y,'quarti');
    impostaFase(t,'quarti'); return;
  }
  if(fase==='gironi'){
    const c=Object.fromEntries(['A','B','C','D'].map(g=>[g,classificaGirone(t,g).map(r=>r.codice)]));
    piazzamentoQuattro(t,[c.A[3],c.B[3],c.C[3],c.D[3]],13);
    if(Object.values(c).some(q=>q[3]===t.nazionale)) fuori(t);
    if(t.tipo==='europei'){ secondaFase(t,c); return; }
    t.primeGironi=Object.fromEntries(Object.entries(c).map(([g,q])=>[g,q[0]]));
    for(const [a,b] of [[c.A[1],c.B[2]],[c.A[2],c.B[1]],[c.C[1],c.D[2]],[c.C[2],c.D[1]]])
      aggiungi(t,a,b,'spareggi');
    impostaFase(t,'spareggi'); return;
  }
  if(fase==='spareggi'){
    const v=ps.map(vincitrice),perse=ps.map(perdente),p=t.primeGironi;
    // Singapore 2025: perdenti 27–29 e 28–30, non 27–28 / 29–30.
    piazzamentoQuattro(t,[perse[0],perse[2],perse[1],perse[3]],9);
    if(perse.includes(t.nazionale)) fuori(t);
    for(const [a,b] of [[p.A,v[2]],[p.B,v[3]],[p.C,v[0]],[p.D,v[1]]]) aggiungi(t,a,b,'quarti');
    impostaFase(t,'quarti'); return;
  }
  if(fase==='quarti'){
    const v=ps.map(vincitrice),perse=ps.map(perdente);
    piazzamentoQuattro(t,perse,5);
    if(perse.includes(t.nazionale)) fuori(t);
    aggiungi(t,v[0],v[1],'semifinali'); aggiungi(t,v[2],v[3],'semifinali');
    impostaFase(t,'semifinali'); return;
  }
  if(fase==='seconda_fase'){
    const e=classificaGirone(t,'E').map(r=>r.codice),f=classificaGirone(t,'F').map(r=>r.codice);
    for(let i=2;i<6;i++) piazzamentoDue(t,e[i],f[i],i*2+1);
    if([...e.slice(2),...f.slice(2)].includes(t.nazionale)) fuori(t);
    aggiungi(t,e[0],f[1],'semifinali'); aggiungi(t,f[0],e[1],'semifinali');
    impostaFase(t,'semifinali'); return;
  }
  if(fase==='semifinali'){
    const v=ps.map(vincitrice),perse=ps.map(perdente);
    aggiungi(t,v[0],v[1],'finale'); aggiungi(t,perse[0],perse[1],'bronzo');
    if(perse.includes(t.nazionale)) fuori(t);
    impostaFase(t,'finali'); return;
  }
  if(fase==='finali'){
    const finale=ps.find(p=>p.fase==='finale'),bronzo=ps.find(p=>p.fase==='bronzo');
    piazza(t,vincitrice(finale),1); piazza(t,perdente(finale),2);
    piazza(t,vincitrice(bronzo),3); piazza(t,perdente(bronzo),4);
    concludi(t,vincitrice(finale));
  }
}
function avanza(t){
  // v1.46: con le serie dei play-off (fino a 13 gare in tre turni) servono più passaggi
  for(let sicurezza=0;sicurezza<60;sicurezza++){
    if(t.faseAttiva==='concluso') return null;
    const ps=fasePartite(t);
    // Solo il bronzo resta giocabile dopo una sconfitta in semifinale.
    const prossima=ps.find(p=>!completata(p)&&propria(t,p)&&(!t.eliminatoDalTitolo||p.fase==='bronzo'));
    if(prossima){
      for(const p of ps) if(p.turno<prossima.turno&&!propria(t,p)) simula(t,p);
      t.fase=prossima.fase; return prossima;
    }
    for(const p of ps) simula(t,p);
    transizione(t);
  }
  throw new Error('Il torneo non riesce ad avanzare');
}

/** Restituisce esclusivamente una gara della nazionale scelta, oppure null. */
export function prossimaPartita(t){ return avanza(t); }

function risultatoValido(r){
  const intero=v=>Number.isSafeInteger(v)&&v>=0&&v<=999;
  if(!intero(r.golCasa)||!intero(r.golOspite)) throw new Error('Risultato non valido');
  const pareggio=r.golCasa===r.golOspite;
  if(pareggio&&(!intero(r.rigoriCasa)||!intero(r.rigoriOspite)||r.rigoriCasa===r.rigoriOspite))
    throw new Error('Il pareggio richiede una serie di rigori conclusa');
  if(!pareggio&&(r.rigoriCasa!=null||r.rigoriOspite!=null)) throw new Error('Rigori non previsti senza pareggio');
  return {golCasa:r.golCasa,golOspite:r.golOspite,rigoriCasa:pareggio?r.rigoriCasa:null,rigoriOspite:pareggio?r.rigoriOspite:null};
}
/** Registra una sola volta la gara giocata e consolida la giornata/il turno. */
export function registraPartita(t,id,risultato){
  const r=risultatoValido(risultato),p=t.partite.find(p=>p.id===id);
  if(!p||!propria(t,p)) throw new Error('La gara non appartiene alla tua nazionale');
  if(completata(p)){
    if(Object.keys(r).every(k=>p[k]===r[k])) return t;
    throw new Error('Risultato già registrato');
  }
  if(prossimaPartita(t)?.id!==id) throw new Error('La gara non è la prossima del torneo');
  Object.assign(p,r); avanza(t); return t;
}

/** Simula la prossima gara della propria squadra (carriera: «Simula») e fa avanzare il torneo; restituisce la gara simulata. */
export function simulaProssima(t){
  const p=prossimaPartita(t); if(!p) return null;
  simula(t,p); p.simulata=true; avanza(t); return p;
}

/** Alternativa al pulsante Gioca per il bronzo; non abbandona né risorteggia. */
export function simulaBronzo(t){
  const p=prossimaPartita(t);
  if(!p||p.fase!=='bronzo') throw new Error('Non è prevista una finale per il bronzo');
  simula(t,p); avanza(t); return t;
}
