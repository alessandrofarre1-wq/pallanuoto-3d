// SCHEDA TATTICA (v1.81, Ale: «alleggerisci le schermate Tattica, Opzioni e Comandi ma stai attento al copy. Quello che vedo è che quando
// diventi sintetico scrivi cose che non hanno senso»). La stessa scheda prima della gara e in pausa: tre domande (come attacchiamo, come
// difendiamo, che cosa facciamo se il centroboa avversario passa davanti), a sinistra i nomi, a destra la lavagna e la spiegazione della sola
// scelta toccata. Un tocco sceglie. I nomi vengono da Ale e dal manuale FIN; ogni frase dice che cosa fa la squadra in acqua (ia.js,
// zona-mista.js, zona-emme.js, emergenza-boa.js): se cambia il gioco va cambiata anche qui.
import { FORM, MARK } from './costanti.js';
import { copiaSchema, numeroPosizione } from './schemi.js';
import { perimetroUomo } from './uomo-in-piu.js';
import { goalX } from './stato.js';
import { ZONE, marcatoreDavanti, quotaTorna } from './zona-mista.js';
import { ZONA_EMME as Z, ZONA_MISTA } from './taratura.js';

export const PIANI=['arco','entrata','incrocio','boa','falso-centro'];
const DIFESE=[
  ['A uomo','Ognuno resta fra il suo avversario e la porta.'],
  ['Zona','Alcuni difensori tornano sul centroboa, gli altri restano in pressing. Chi tira da fuori ha più spazio.'],
  ['Pressing','Ognuno addosso al suo avversario, e il difensore centrale davanti al centroboa.'],
  ['Zona M','Due difensori chiudono il centroboa, uno dietro e uno davanti. Il 3 avversario resta libero di tirare.']
];
const ORDINE_DIFESE=[2,0,1,3];
// le zone del manuale FIN: il numero dice chi «ritorna a zona»
const ZONE_TESTI=[
  ['La sceglie il gioco',n=>n?`Il gioco sceglie in base a chi tira meglio: adesso la ${n}.`:'Il gioco sceglie in base a chi tira meglio.'],
  ['Zona 1',()=>'Torna chi marca l’1, il 2 e il 3.'],
  ['Zona 2',()=>'Torna solo chi marca il 2.'],
  ['Zona 3',()=>'Torna chi marca il 2, il 3 e il 4.'],
  ['Zona 4',()=>'Torna chi marca il 3 e il 4.']
];
// v1.17 (spunto C di Ale): la difesa del tasto che compare in campo quando il centroboa avversario passa davanti al marcatore
const EMERGENZE=[
  [3,'Zona M','Chi marca il 3 torna davanti al centroboa.'],
  [1,'Rientro','La squadra passa a zona.']
];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const X=z=>120+z*12, Y=d=>13+d*13;
const DISTACCO=13.6;      // in unità del disegno: raggio dell'avversario, del difensore e un filo d'acqua
let sequenza=0;

function pallina(d,z,n,classe='tp-giocatore',raggio=7.4){
  return `<g transform="translate(${X(z)} ${Y(d)})"><circle r="${raggio}" class="${classe}"/>${n?`<text text-anchor="middle" dominant-baseline="central"${classe==='tp-avversario'?' class="tp-numero-avversario"':''}>${n}</text>`:''}</g>`;
}
// Zona M con la palla al 2, come in zona-emme.js: difensore centrale dietro al centroboa, chi marca il 3 davanti sulla linea del passaggio, chi
// marca il 4 a metà fra il 3 e il 4, chi marca l'1 e il 5 un po' più stretto verso il palo.
function postoM(i,vicino){
  const [bd,bz]=FORM[1],[pd,pz]=FORM[4],n=Math.hypot(pd-bd,pz-bz),verso=([d,z],m)=>{ const px=z>0?1.5:-1.5,l=Math.hypot(d,z-px); return [d-d/l*m,z+(px-z)/l*m]; };
  if(i===6) return [bd-Z.dietro,bz];
  if(i===1) return [bd+(pd-bd)/n*Z.davanti,bz+(pz-bz)/n*Z.davanti];
  if(i===4) return [(FORM[5][0]+FORM[6][0])/2,(FORM[5][1]+FORM[6][1])/2];
  if(i===3) return verso(FORM[2],Z.ala.stretto);
  if(i===2) return verso(FORM[3],Z.ala.stretto+Z.ala.debole);
  return vicino;
}
// La lavagna. In attacco i numeri sono i posti dei compagni; in difesa sono quelli degli avversari, perché le frasi dicono «chi marca il 2».
export function lavagna({schema,difesa=null,zona=0,superiorita=false,team=null,faseSup=null,precedente=null,aiuti=null}){
  const id=`tp-freccia-${++sequenza}`,posti=faseSup?.posti||(superiorita?schema.superiorita:schema.attacco);
  let disegno='',frecce='',aiutanti='';
  const freccia=(a,b,colore='oro')=>`<path d="M${X(a[1])} ${Y(a[0])}L${X(b[1])} ${Y(b[0])}" class="tp-freccia ${colore}" marker-end="url(#${id})"/>`;
  if(difesa===null){
    const catena=(superiorita?perimetroUomo(posti):[2,4,6,5,3]).map(n=>`${X(posti[n-1][1])},${Y(posti[n-1][0])}`).join(' ');
    disegno+=`<polyline points="${catena}" class="tp-appoggi"/>`;
    if(superiorita&&precedente) for(let i=0;i<6;i++) if(Math.hypot(posti[i][0]-precedente[i][0],posti[i][1]-precedente[i][1])>.1) frecce+=freccia(precedente[i],posti[i]);
    if(faseSup?.palla){ const p=posti[faseSup.palla-1]; disegno+=`<circle cx="${X(p[1])+9}" cy="${Y(p[0])-6}" r="3.8" class="tp-palla"/>`; }
    if(schema.id==='incrocio'&&!superiorita) for(const i of [4,5]) frecce+=freccia(FORM[i],posti[i-1]);
    if(schema.entrata&&!superiorita){
      const origine=posti[schema.entrata-1],cut=team?.players?.[schema.entrata]?.cut;
      const dest=cut?[Math.abs(goalX(team)-cut.x),cut.z*team.dir]:[2.6,Math.sign(origine[1]||1)*1.7];
      frecce+=freccia(origine,dest);
    }else if(schema.id==='boa'&&!superiorita) frecce+=freccia(posti[3],posti[0]);
    for(let i=0;i<6;i++) disegno+=pallina(posti[i][0],posti[i][1],numeroPosizione(i+1,superiorita));
  }else{
    // Situazione di lettura comune a tutte le difese: palla al 2. Distanze verso porta uguali a quelle di markTarget (MARK, ia.js).
    // v1.75, zona: chi torna e dove (stesse quote di zona-mista.js), con la palla al 2
    const torna=difesa===1?ZONE[zona]||ZONE[1]:[],davanti=difesa===1?marcatoreDavanti(zona||1,2):difesa===2;
    for(let i=1;i<=6;i++){
      const [d,z]=FORM[MARK[i]],l=Math.hypot(d,z),conPalla=MARK[i]===4,numero=numeroPosizione(MARK[i]);
      const gap=conPalla?.85:difesa===1?(torna.includes(numero)?ZONA_MISTA.fuori:.8):difesa===2?.8:1;
      let target=[d-d/l*gap,z-z/l*gap];
      if(difesa===3) target=postoM(i,target);
      else if(i===6){
        const dx=davanti?FORM[4][0]-d:-d,dz=davanti?FORM[4][1]-z:-z,n=Math.hypot(dx,dz)||1;
        target=[d+dx/n*.96,z+dz/n*.96];
      }else if(!conPalla&&torna.includes(numero)){
        const [bd,bz]=FORM[1],linea=!davanti&&numero===3,p=FORM[4],n=Math.hypot(p[0]-bd,p[1]-bz),k=quotaTorna(numero,2);
        target=linea?[bd+(p[0]-bd)/n*ZONA_MISTA.linea,bz+(p[1]-bz)/n*ZONA_MISTA.linea]:[d+(bd-d)*k,z+(bz-z)*k];
      }
      if(difesa===3&&numero===3||difesa===1&&!conPalla&&torna.includes(numero)) frecce+=freccia([d-d/l*.8,z-z/l*.8],target);
      frecce+=`<path d="M${X(z)} ${Y(d)}L${X(target[1])} ${Y(target[0])}" class="tp-marcatura"/>`;
      // sul disegno chi marca sta appena fuori dal cerchio dell'avversario, altrimenti ne copre il numero
      const px=X(target[1])-X(z),py=Y(target[0])-Y(d),lungo=Math.hypot(px,py)||1,fuori=Math.max(1,DISTACCO/lungo);
      const qui=[d+py*fuori/13,z+px*fuori/12];
      // «Chi aiuta»: si toccano i difensori; quelli accesi hanno la freccia verso il centroboa
      if(aiuti&&i!==6){
        const on=aiuti.includes(i),qx=X(qui[1]),qy=Y(qui[0]),bx=X(FORM[1][1])-qx,by=Y(FORM[1][0])-qy,n=Math.hypot(bx,by)||1,t=(n-14)/n;
        if(on) frecce+=`<path d="M${qx} ${qy}L${qx+bx*t} ${qy+by*t}" class="tp-freccia aiuta" marker-end="url(#${id})"/>`;
        aiutanti+=`<g class="tp-aiuto${on?' on':''}" data-aiuto="${i}" role="button" tabindex="0" aria-pressed="${on}" aria-label="Chi marca il ${numero}"><circle cx="${(X(z)+qx)/2}" cy="${(Y(d)+qy)/2}" r="19" class="tocco"/><circle cx="${qx}" cy="${qy}" r="7.4"/></g>`;
      }else disegno+=pallina(...qui,null,'tp-giocatore',5.4);
    }
    for(let i=1;i<=6;i++) disegno+=pallina(FORM[i][0],FORM[i][1],numeroPosizione(i),'tp-avversario');
    disegno+=`<circle cx="${X(FORM[4][1])+9}" cy="${Y(FORM[4][0])-6}" r="3.8" class="tp-palla"/>`;
  }
  // la vasca finisce poco sotto l'ultimo giocatore: niente acqua vuota
  const fondo=Math.max(118,...(difesa===null?posti:FORM.slice(1)).map(p=>Y(p[0])+16));
  return `<svg viewBox="0 0 240 ${fondo+4}" role="img" aria-label="${difesa===null?'La tua squadra in attacco, con la porta avversaria in alto':'La tua squadra in difesa, con la tua porta in alto e la palla al 2 avversario'}"><defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#ffdb92"/></marker></defs><rect x="5" y="6" width="230" height="${fondo-6}" rx="3" class="tp-acqua"/><path d="M102 7V2H138V7" class="tp-porta"/><path d="M5 39H235M5 91H235" class="tp-linee"/>${frecce}${disegno}${aiutanti}</svg>`;
}

const voce=(tipo,valore,nome,attiva)=>`<button type="button" class="tp-carta${attiva?' on':''}" data-tattica="${tipo}" data-schema="${valore}" aria-pressed="${attiva}"><b>${esc(nome)}</b><i aria-hidden="true"></i></button>`;
const spiega=(titolo,testo)=>`<h3>${esc(titolo)}</h3>${testo?`<p>${esc(testo)}</p>`:''}`;
const sceltaZona=s=>`<div class="tp-zone"><h4>Quale zona</h4><div class="seg" role="group" aria-label="Quale zona">${ZONE_TESTI.map(([nome],i)=>`<button type="button" data-tattica="zona" data-schema="${i}" class="${s.zona===i?'on':''}" aria-pressed="${s.zona===i}" aria-label="${nome}">${i||'Automatica'}</button>`).join('')}</div><p>${esc(ZONE_TESTI[s.zona][1](s.zonaDelGioco))}</p></div>`;

// s: { scheda, schema (il piano in uso), piani:[[valore,schema,attivo]], uomo (null o { voci, testo, disegno, titolo }), difesa, zona,
//      zonaDelGioco, emergenza, team, altro (altre voci sotto la spiegazione: solo prima della gara) }
function pagina(s){
  if(s.scheda==='attacco'){
    if(s.uomo) return { voci:s.uomo.voci.map(v=>voce('uomo',v.valore,v.nome,v.attiva)).join(''), disegno:s.uomo.disegno, sotto:s.uomo.sotto, testo:s.uomo.testo };
    const attivo=s.piani.find(p=>p[2])||[null,s.schema,true];
    return { voci:s.piani.map(([valore,p,on])=>voce('attacco',valore,p.nome,on)).join(''), disegno:lavagna({schema:attivo[1],team:s.team||null}), testo:spiega(attivo[1].nome,attivo[1].descrizione) };
  }
  const zona=s.zona||s.zonaDelGioco||3;
  if(s.scheda==='difesa') return { voci:ORDINE_DIFESE.map(i=>voce('difesa',i,DIFESE[i][0],s.difesa===i)).join(''),
    disegno:lavagna({schema:s.schema,difesa:s.difesa,zona:s.difesa===1?zona:0,aiuti:s.aiuti||null}), testo:spiega(...DIFESE[s.difesa])+(s.difesa===1?sceltaZona(s):'') };
  const e=EMERGENZE.find(([i])=>i===s.emergenza)||EMERGENZE[0];
  return { sopra:quando(e[1]),
    voci:EMERGENZE.map(([i,nome])=>voce('emergenza',i,nome,i===e[0])).join(''), disegno:lavagna({schema:s.schema,difesa:e[0],zona:e[0]===1?zona:0}),
    testo:spiega(e[1],e[2])+(e[0]===1?sceltaZona(s):'') };
}
// Quando serve questa scelta (v1.81): il centroboa avversario passa fra il nostro difensore e la porta, compare il tasto, la squadra fa così.
const quando=nome=>`<div class="tp-quando" role="img" aria-label="Se il centroboa avversario passa davanti al tuo difensore compare il tasto ${esc(nome)}"><svg viewBox="0 0 96 64" aria-hidden="true"><path d="M30 7V2H66V7" class="tp-porta"/><path d="M4 7H92" class="tp-linee"/><path d="M39 55C20 46 21 28 36 22" class="tp-freccia"/><path d="M32 18 40 20 34 27Z" fill="#ffdb92"/><circle cx="48" cy="56" r="7" class="tp-ombra"/><circle cx="48" cy="38" r="7" class="tp-giocatore"/><circle cx="48" cy="20" r="8" class="tp-avversario"/><text x="48" y="20.5" text-anchor="middle" dominant-baseline="central">6</text></svg><i>›</i><span class="tp-tasto"><small>Centroboa davanti</small><b>${esc(nome)}</b></span></div>`;
export const SCHEDE_TATTICA=[['attacco','Attacco'],['difesa','Difesa'],['centroboa','Centroboa davanti']];
export function disegnaTattica(box,s){
  const p=pagina(s);
  box.innerHTML=`<div class="tp-scheda" data-scheda="${s.scheda}">
    <div class="seg tp-schede" role="tablist" aria-label="Che cosa scegliere">${SCHEDE_TATTICA.map(([id,nome])=>`<button type="button" role="tab" data-scheda-tattica="${id}" class="${id===s.scheda?'on':''}" aria-selected="${id===s.scheda}">${nome}</button>`).join('')}</div>
    ${p.sopra||''}
    <div class="tp-corpo"><div class="tp-voci">${p.voci}</div>
      <figure class="tp-lavagna">${p.sotto?`<figcaption>${esc(p.sotto)}</figcaption>`:''}${p.disegno}</figure>
      <div class="tp-lato"><div class="tp-spiega" aria-live="polite">${p.testo}</div>${s.altro||''}</div></div></div>`;
}
// i piani da proporre: quelli pronti e, se c'è, quello fatto da Ale (uguale prima della gara e in pausa)
export function pianiProposti(schema,personale){
  const pronti=PIANI.map((id,i)=>[i,copiaSchema(id),schema.id===id]);
  if(personale) pronti.unshift(['personale',personale,schema.id==='personale']);
  else if(!PIANI.includes(schema.id)) pronti.unshift(['personale',schema,true]);
  return pronti;
}
export const pianoScelto=(valore,personale)=>valore==='personale'?personale:copiaSchema(PIANI[+valore]||PIANI[0]);
export { spiega };
