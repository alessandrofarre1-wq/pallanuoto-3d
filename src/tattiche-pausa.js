// Lavagne esplicative della pausa: posizioni dagli schemi e principi di markTarget in ia.js.
import { FORM, MARK } from './costanti.js';
import { caricaSchema, copiaSchema, nomePosizione, numeroPosizione } from './schemi.js';
import { ePalo, perimetroUomo, scelti as sceltiUomo } from './uomo-in-piu.js';
import { game, goalX, other } from './stato.js';
import { pericoloTiro } from './ia.js';
import { ZONE, marcatoreDavanti, quotaTorna, scegliZona } from './zona-mista.js';
import { ZONA_MISTA } from './taratura.js';

const PRESET=['arco','entrata','incrocio','boa'];
const ATTACCHI=[
  ['Arco · appoggi vicini','Due appoggi per lato e centroboa davanti alla porta: per muovere una difesa schierata.'],
  ['Entrata · taglio e copertura','La Pos. 2 entra senza palla quando trova spazio; un compagno resta alto.'],
  ['Incrocio · cambio di lato','Le Pos. 2 e 4 scambiano lato e la Pos. 4 cerca l’entrata.'],
  ['Palla al centroboa · servizio e scarico','Appoggi larghi per servire il centroboa davanti al difensore.']
];
const DIFESE=[
  ['A uomo · proteggi la porta','Ognuno segue il suo avversario; la Pos. 3 marca il centroboa.'],
  ['Zona · aiuta e torna','Alcuni si abbassano sul centroboa e poi escono sul tiro, gli altri restano in pressing. Lascia più spazio fuori.'],
  ['Pressing · vicino al tuo uomo','Marcature strette e anticipo sul centroboa. Rischi le entrate alle spalle.'],
  ['Zona a M · raddoppia il centroboa','Centroboa coperto davanti e dietro, i mezzi fanno la spola. Lascia tirare la Pos. 3 e riparte in contropiede.']
];
// v1.75: le quattro zone del manuale FIN. Il numero dice chi torna verso il centroboa.
const ZONE_TESTI=[
  ['La sceglie il gioco','Lascia più liberi i tiratori meno pericolosi.'],
  ['Zona 1 · tornano 1, 2 e 3','Contro chi non ha un buon tiro da destra. 4 e 5 in pressing.'],
  ['Zona 2 · torna solo il 2','Un aiuto solo: il marcatore resta davanti al centroboa.'],
  ['Zona 3 · tornano 2, 3 e 4','Chiude il centro. Le ali in pressing.'],
  ['Zona 4 · tornano 3 e 4','Contro chi non ha un buon tiro da sinistra. 1, 2 e 5 in pressing.']
];
// v1.17 (spunto C di Ale): la difesa del tasto che compare in campo quando il centroboa avversario passa davanti al marcatore
const EMERGENZE=[
  [3,'Zona a M · chiudi il centro','Chi marca la Pos. 3 rientra davanti al centroboa; concedi il tiro da fuori della Pos. 3.'],
  [1,'Rientro · aiuto sul centroboa','Un compagno rientra sul centroboa e poi torna sul suo uomo.']
];
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ruolo = (i,superiorita=false) => nomePosizione(i,superiorita);
const X = z => 120+z*12, Y = d => 13+d*13;
let sequenza=0;

function pallina(d,z,n,classe='tp-giocatore'){
  return `<g transform="translate(${X(z)} ${Y(d)})"><circle r="7.4" class="${classe}"/>${n?`<text text-anchor="middle" dominant-baseline="central">${n}</text>`:''}</g>`;
}
function lavagna({schema,difesa=null,zona=0,superiorita=false,team=null,faseSup=null,precedente=null}){
  const id=`tp-freccia-${++sequenza}`,posti=faseSup?.posti||(superiorita?schema.superiorita:schema.attacco);
  let disegno='',frecce='';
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
    // Situazione di lettura comune alle quattro carte: palla al mezzo destro.
    // Distanze verso porta uguali ai gap di markTarget; la Pos. 3 marca il centroboa (MARK).
    for(let i=1;i<=6;i++) disegno+=pallina(FORM[i][0],FORM[i][1],null,'tp-avversario');
    // v1.75, zona: chi torna e dove (stesse quote di zona-mista.js), con la palla alla Pos. 2
    const torna=difesa===1?ZONE[zona]||ZONE[1]:[],davanti=difesa===1?marcatoreDavanti(zona||1,2):difesa===2||difesa===3;
    const puntoAiuto=[FORM[4][0]+(FORM[1][0]-FORM[4][0])*.62,FORM[4][1]+(FORM[1][1]-FORM[4][1])*.62],aiuti=[];
    for(let i=1;i<=6;i++){
      const [d,z]=FORM[MARK[i]],l=Math.hypot(d,z),conPalla=MARK[i]===4;
      let gap=conPalla?.85:1;
      const numero=numeroPosizione(MARK[i]);
      if(difesa===1) gap=torna.includes(numero)?ZONA_MISTA.fuori:.8;
      if(difesa===2) gap=.8;
      if(difesa===3) gap=conPalla?1.4:Math.min(i===4||i===5?2.4:3.4,l*.55);
      let target=[d-d/l*gap,z-z/l*gap];
      if(i!==6&&!conPalla&&torna.includes(numero)){
        const [bd,bz]=FORM[1],linea=!davanti&&numero===3,p=FORM[4],n=Math.hypot(p[0]-bd,p[1]-bz),k=quotaTorna(numero,2);
        target=linea?[bd+(p[0]-bd)/n*ZONA_MISTA.linea,bz+(p[1]-bz)/n*ZONA_MISTA.linea]:[d+(bd-d)*k,z+(bz-z)*k];
        frecce+=freccia([d-d/l*.8,z-z/l*.8],target);
      }
      if(i===6){
        const avanti=davanti,dx=avanti?FORM[4][0]-d:-d,dz=avanti?FORM[4][1]-z:-z,n=Math.hypot(dx,dz)||1;
        target=[d+dx/n*.96,z+dz/n*.96];
      }
      disegno+=`<path d="M${X(z)} ${Y(d)}L${X(target[1])} ${Y(target[0])}" class="tp-marcatura"/>`;
      disegno+=pallina(target[0],target[1],numeroPosizione(i));
      const distanzaAiuto=Math.hypot(target[0]-puntoAiuto[0],target[1]-puntoAiuto[1]);
      if(difesa===3&&i!==6&&MARK[i]!==4&&schema.aiuti.includes(i)&&distanzaAiuto<5) aiuti.push({target,distanzaAiuto});
    }
    if(aiuti.length) frecce+=freccia(aiuti.sort((a,b)=>a.distanzaAiuto-b.distanzaAiuto)[0].target,puntoAiuto);
    disegno+=`<circle cx="${X(FORM[4][1])+9}" cy="${Y(FORM[4][0])-6}" r="3.8" class="tp-palla"/>`;
  }
  return `<svg viewBox="0 0 240 160" role="img" aria-label="${difesa===null?'Posizioni e indicazioni di attacco':'Difesa schierata con palla alla Pos. 2 destra fuori avversaria'}"><defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#ffdb92"/></marker></defs><rect x="5" y="6" width="230" height="149" rx="3" class="tp-acqua"/><path d="M102 7V2H138V7" class="tp-porta"/><path d="M5 39H235M5 91H235" class="tp-linee"/>${frecce}${disegno}</svg>`;
}
function compiti(schema){
  const entrata=schema.entrata?`${ruolo(schema.entrata)} entra senza palla; un compagno resta alto.`:'Centroboa davanti alla porta, due appoggi per lato.';
  return `${entrata} Circolazione ${schema.passaggi==='vicini'?'tra compagni vicini':schema.passaggi==='rapidi'?'con più cambi di lato':'equilibrata'}.`;
}
function compitiUomo(fase){
  const pali=fase.posti.map((p,i)=>ePalo(p)?`Pos. ${numeroPosizione(i+1,true)}`:null).filter(Boolean);
  return `${pali.length?`Sui pali: ${pali.join(', ')}.`:'Nessun palo fisso in questa fase.'} ${fase.palla?`La squadra cerca il passaggio a ${`Pos. ${numeroPosizione(fase.palla,true)}`}.`:'Gli esterni cercano la linea libera.'}`;
}
function stessaStrategia(a,b){
  if(!a||!b) return false;
  return ['id','nome','attacco','superiorita','entrata','passaggi','aiuti'].every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]));
}
function carta(tipo,indice,titolo,testo,svg,attiva,extra='',etichette=['IN USO','SCEGLI ALLA RIPRESA']){
  return `<button type="button" class="tattica tp-carta${attiva?' on':''}${extra?' tp-personale':''}" data-tattica="${tipo}" data-schema="${indice}" aria-pressed="${attiva}"><span class="tp-miniatura" aria-hidden="true">${svg}</span><span class="tp-testo"><small>${attiva?etichette[0]:extra||etichette[1]}</small><b>${esc(titolo)}</b><span class="tp-descrizione">${esc(testo)}</span></span></button>`;
}

export function renderTattichePausa(team){
  const salvata=caricaSchema(),attuale=team.schema||copiaSchema(PRESET[team.atkPlay]||'arco');
  const personale=!PRESET.includes(attuale.id)&&stessaStrategia(attuale,salvata);
  const superiorita=game.possTeam===team&&(other(team)?.players.some(p=>p.excluded)||false);
  const base={posti:attuale.superiorita,palla:0},uomo=team.uomo,fase=uomo?.schema.fasi[uomo.fase]||base;
  const attacco=superiorita?sceltiUomo().map((schema,i)=>carta('uomo',i,schema.nome,`${schema.descrizione} ${schema.fasi.length} ${schema.fasi.length===1?'fase':'fasi'}.`,lavagna({schema:attuale,superiorita:true,faseSup:schema.fasi[0]}),uomo?.schema.id===schema.id)).join('')+carta('uomo',3,'Base della strategia',`Posti base, senza fasi. ${compitiUomo(base)}`,lavagna({schema:attuale,superiorita:true,faseSup:base}),!uomo):ATTACCHI.map(([titolo,testo],i)=>carta('attacco',i,titolo,testo,lavagna({schema:copiaSchema(PRESET[i])}),!personale&&attuale.id===PRESET[i])).join('');
  const prepartita=superiorita?'':carta('attacco','personale',`Piano prepartita: ${salvata.nome}`,compiti(salvata),lavagna({schema:salvata}),personale,'IL TUO PIANO');
  const scelta=team.difesaBase??team.defPlay;      // con l'emergenza in corso resta in evidenza la difesa scelta
  const automatica=scegliZona({...team,players:team.players,zonaScelta:0,zona:null},pericoloTiro),zonaMostrata=team.zonaScelta||automatica;
  const difesa=DIFESE.map(([titolo,testo],i)=>carta('difesa',i,titolo,testo,lavagna({schema:attuale,difesa:i,zona:i===1?zonaMostrata:0}),scelta===i)).join('');
  const zone=scelta!==1&&team.emergenza!==1?'':ZONE_TESTI.map(([titolo,testo],i)=>carta('zona',i,titolo,i?testo:`${testo} Adesso: zona ${automatica}.`,lavagna({schema:attuale,difesa:1,zona:i||automatica}),(team.zonaScelta||0)===i,'',['SCELTA','SCEGLI'])).join('');
  const emergenza=EMERGENZE.map(([i,titolo,testo])=>carta('emergenza',i,titolo,testo,lavagna({schema:attuale,difesa:i,zona:i===1?zonaMostrata:0}),(team.emergenza===1?1:3)===i,'',['SCELTA','SCEGLI'])).join('');
  const tagliante=team.players?.find(p=>p.cut),copertura=team.copertura?.chi;
  const dettaglio=superiorita?compitiUomo(fase):tagliante?`Entrata in corso: ${ruolo(tagliante.i)}.${copertura?` ${ruolo(copertura.i)} rimane alto a coprire.`:''}`:compiti(attuale);
  const helper=team.aiutoStato?.p;
  document.getElementById('tattichePausa').innerHTML=`
    <p class="tp-nota">${superiorita?'Uomo in più: chiama uno dei tuoi schemi o torna alla base.':'Scegli come attaccare e come difendere. In campo chiami solo gli schemi.'}</p>
    <section class="scelte-tattiche tp-scelte"><h3><span>CON PALLA</span> ${superiorita?'Schemi del 6 contro 5':'Come costruire l’attacco'}</h3><div>${attacco}${prepartita}</div></section>
    <section class="scelte-tattiche tp-scelte"><h3><span>SENZA PALLA</span> Come proteggere la porta</h3><div>${difesa}</div></section>
    ${zone?`<section class="scelte-tattiche tp-scelte tp-zone"><h3><span>ZONA</span> Chi torna verso il centroboa</h3><div>${zone}</div></section>`:''}
    <section class="scelte-tattiche tp-scelte tp-emergenza"><h3><span>CENTROBOA DAVANTI</span> Il tasto che compare in campo${team.difesaBase!=null?' · in uso adesso':''}</h3><div>${emergenza}</div></section>
    <details class="tp-dettaglio"><summary>Vedi la lavagna e i compiti attuali <span aria-hidden="true">＋</span></summary><div class="tp-lavagne"><figure><figcaption>Con palla · ${superiorita?`6 contro 5 · ${esc(uomo?.schema.nome||'Base della strategia')}${uomo?` · fase ${uomo.fase+1}/${uomo.schema.fasi.length}`:''}`:'Parità'}</figcaption>${lavagna({schema:attuale,superiorita,team,faseSup:superiorita?fase:null,precedente:superiorita&&uomo?.fase>0?uomo.schema.fasi[uomo.fase-1].posti:null})}<p>${esc(dettaglio)}</p></figure><figure><figcaption>Senza palla · ${esc(DIFESE[team.defPlay][0])}</figcaption>${lavagna({schema:attuale,difesa:team.defPlay,zona:zonaMostrata})}<p>${esc(DIFESE[team.defPlay][1])}${helper?` Aiuto assegnato a ${esc(ruolo(helper.i))}.`:''}</p></figure></div><p class="tp-legenda">${superiorita?'Attacco 6 contro 5: numeri del 4–2 iniziale; seguono i giocatori nelle rotazioni. La difesa sotto usa la numerazione di parità.':'Formazione completa: destra e sinistra guardando la porta avversaria. Pos. 3 al centro in attacco, marcatore del centroboa in difesa.'} Pos. indica il posto, # il numero di calotta. ${[1,2,3,4,5,6].sort((a,b)=>numeroPosizione(a,superiorita)-numeroPosizione(b,superiorita)).map(i=>`<span>${esc(ruolo(i,superiorita))}</span>`).join('')}</p><p class="tp-chiave">Bianco: i tuoi posti · Cerchi vuoti: avversari · Giallo: palla e indicazioni. Le difese mostrano una situazione con palla alla Pos. 2 destra fuori: i posti si adattano alla palla. Con un espulso, la squadra passa alla difesa di inferiorità.</p></details>`;
}
