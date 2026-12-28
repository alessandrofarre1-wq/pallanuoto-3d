// La scheda Tattica prima della gara (v1.81): in alto la stessa scheda della pausa (tattica-vista.js), sotto e chiusa la lavagna per farsi un
// piano. Ogni scelta si salva subito: non si perde nulla, con «Fatto» o con la freccia. Il piano usa gli stessi dati delle posizioni e dei
// compiti dell'IA (schemi.js).
import { NOME_PERSONALE, caricaPersonale, caricaSchema, copiaSchema, nomePosizione, numeroPosizione, ripristinaPersonale, salvaSchema, validaSchema } from './schemi.js';
import { disegnaTattica, pianiProposti, pianoScelto } from './tattica-vista.js';
import { MANIGLIE, mostraUomo } from './uomo-editor.js';

const $ = id => document.getElementById(id);
const RUOLI = [1,2,3,4,5,6];
let bozza = null, iniziale = null, personaleIniziale = null, fase = 'attacco', ruolo = 1, scheda = 'attacco', ritorno = 'squadre';
let aperta = '';      // '' | 'schemaModifica' (sotto la scheda) | 'aiuti' (la lavagna della difesa diventa quella per scegliere chi aiuta)
let navigazione = null, trascinamento = null, inizializzato = false;
const x = z => 300 + z * 29.8;
const y = d => 28 + d * 29;
const ruoloNome = i => nomePosizione(i,fase==='superiorita');

function opzione(select, valore, testo){
  const option=document.createElement('option'); option.value=valore; option.textContent=testo; select.append(option);
}
function messaggio(testo=''){
  $('schemaMessaggio').textContent=testo; $('schemaMessaggio').hidden=!testo;
}
// Salva quello che c'è, se è valido (un nome vuoto a metà scrittura aspetta la lettera dopo).
function salva(){
  const schema=validaSchema({...bozza,nome:bozza.nome.trim()});
  if(!schema) return false;
  const fatto=salvaSchema(schema);
  messaggio(fatto?'':'Il telefono non lascia salvare le scelte: prova ad aprire il gioco fuori dalla navigazione privata.');
  return fatto;
}
// Spostare un giocatore o cambiare chi entra fa nascere (o rifà) il piano di Ale; quelli pronti restano come sono.
function modificata(){
  if(bozza.id!=='personale'){ bozza.id='personale'; bozza.nome=NOME_PERSONALE; $('schemaNome').value=bozza.nome; }
  bozza.descrizione='';
}
function dopoModifica(){ salva(); aggiornaScheda(); aggiornaPosizione(); }

const voceAltro=(id,nome)=>`<button type="button" class="m-voce" data-apri="${id}"${id==='btUomoStrategie'?` id="${id}"`:` aria-expanded="${aperta===id}"`}><span><b>${nome}</b></span><i aria-hidden="true">›</i></button>`;
function aggiornaScheda(){
  const personale=caricaPersonale(),attacco=scheda==='attacco';
  const titoloPiano=bozza.id==='personale'?'Modifica il tuo piano':personale?'Rifai il tuo piano':'Fai un piano tuo';
  if(aperta==='schemaModifica'&&!attacco||aperta==='aiuti'&&(scheda!=='difesa'||bozza.difesa===1)) aperta='';
  disegnaTattica($('tatticaPrima'),{ scheda, schema:bozza, piani:pianiProposti(bozza,personale), uomo:null, difesa:bozza.difesa, zona:bozza.zona, zonaDelGioco:0, emergenza:bozza.emergenza, aiuti:aperta==='aiuti'?bozza.aiuti:null,
    altro:attacco?voceAltro('schemaModifica',titoloPiano)+voceAltro('btUomoStrategie','Uomo in più')
      :scheda==='difesa'&&bozza.difesa!==1?voceAltro('aiuti','Chi aiuta sul centroboa'):'' });
  $('schemaModifica').hidden=aperta!=='schemaModifica';
  $('schemaModificaTitolo').textContent=titoloPiano;
  $('schemaNome').disabled=bozza.id!=='personale';
  $('schemaRipristina').disabled=JSON.stringify(bozza)===JSON.stringify(iniziale);
}

function preparaLavagna(){
  $('schemaPiscina').innerHTML=`
    <defs><linearGradient id="schemaAcqua" x2="0" y2="1"><stop stop-color="#155263"/><stop offset="1" stop-color="#0b3348"/></linearGradient><marker id="schemaFreccia" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#ffd67b"/></marker></defs>
    <rect x="23" y="20" width="554" height="316" rx="5" fill="url(#schemaAcqua)" stroke="#8be5eb" stroke-opacity=".35"/>
    <path d="M23 99H577M23 178H577M23 257H577" stroke="#a8eff0" stroke-opacity=".045" stroke-width="38"/>
    <rect x="193.3" y="28" width="213.4" height="58" fill="#f57c7620"/>
    <path d="M23 86H577" stroke="#f4a293" stroke-opacity=".7" stroke-dasharray="5 6"/>
    <path d="M23 202H577" stroke="#f3db93" stroke-opacity=".55" stroke-dasharray="5 6"/>
    <path d="M300 28V336" stroke="#b8e4eb" stroke-opacity=".12" stroke-dasharray="3 7"/>
    <path d="M255.3 25V11H344.7V25" fill="#071a24" stroke="#f4f8f9" stroke-width="5"/>
    <circle cx="300" cy="38" r="10" fill="#ed746e" stroke="#ffd5d2" stroke-width="2"/>
    <text x="31" y="79" class="schema-misura">2 metri</text><text x="31" y="195" class="schema-misura">6 metri</text>
    <polyline id="schemaTraccia" fill="none" stroke="#8fe9e4" stroke-opacity=".25" stroke-width="2" stroke-dasharray="5 6"/>
    <path id="schemaTaglio" fill="none" stroke="#ffd67b" stroke-width="3" stroke-dasharray="5 5" marker-end="url(#schemaFreccia)"/>
    ${RUOLI.map(i=>`<g data-schema-ruolo="${i}" role="button" tabindex="${i===1?0:-1}"><title>${ruoloNome(i)}</title><circle class="schema-tocco" r="39" fill="transparent"/>${MANIGLIE}<circle class="schema-posto-ombra" r="22" cy="3"/><circle class="schema-posto" r="22"/><text text-anchor="middle" dominant-baseline="central">${numeroPosizione(i)}</text></g>`).join('')}`;
}

function aggiornaLavagna(){
  const posti=bozza[fase];
  for(const marker of $('schemaPiscina').querySelectorAll('[data-schema-ruolo]')){
    const n=Number(marker.dataset.schemaRuolo), [d,z]=posti[n-1];
    marker.setAttribute('transform',`translate(${x(z)} ${y(d)})`);
    marker.classList.toggle('scelto',n===ruolo);
    marker.classList.toggle('entra',fase==='attacco'&&n===bozza.entrata);
    marker.setAttribute('tabindex',n===ruolo?'0':'-1');
    marker.setAttribute('aria-pressed',n===ruolo?'true':'false');
    marker.setAttribute('aria-label',`${ruoloNome(n)}: a ${d} metri dalla porta e ${Math.abs(z)} metri ${z<0?'a sinistra':'a destra'} del centro. Si sposta con le frecce.`);
    marker.querySelector('title').textContent=ruoloNome(n);
    marker.querySelector('text').textContent=numeroPosizione(n,fase==='superiorita');
  }
  const ordine=fase==='superiorita'?[2,4,5,3]:[2,4,6,5,3];
  $('schemaTraccia').setAttribute('points',ordine.map(n=>`${x(posti[n-1][1])},${y(posti[n-1][0])}`).join(' '));
  // l'entrata si fa solo sei contro sei
  const taglio=$('schemaTaglio'),entra=fase==='attacco'&&bozza.entrata;
  taglio.style.display=entra?'':'none';
  if(entra){
    const [d,z]=posti[bozza.entrata-1];
    taglio.setAttribute('d',`M${x(z)} ${y(d)} Q${x(z*.8)} ${y(Math.max(2.3,d-1.4))} ${x(z*.35)} ${y(2.3)}`);
  }
}

function aggiornaPosizione(){
  const sup=fase==='superiorita';
  for(const tab of document.querySelectorAll('[data-fase-schema]')){
    const attiva=tab.dataset.faseSchema===fase;
    tab.classList.toggle('on',attiva); tab.setAttribute('aria-selected',String(attiva)); tab.tabIndex=attiva?0:-1;
  }
  $('schemaPannello').setAttribute('aria-labelledby',sup?'schemaSuperiorita':'schemaParita');
  aggiornaLavagna();
}

function aggiornaTutto(){
  $('schemaNome').value=bozza.nome;
  $('schemaEntrata').value=String(bozza.entrata); $('schemaPassaggi').value=bozza.passaggi;
  aggiornaScheda(); aggiornaPosizione();
}

function sposta(d,z){
  if(!Number.isFinite(d)||!Number.isFinite(z)) return;
  z=Math.round(Math.max(-8.8,Math.min(8.8,z))*10)/10;
  d=Math.round(Math.max(Math.abs(z)<3.58?2.1:1,Math.min(10,d))*10)/10;
  const prima=bozza[fase][ruolo-1];
  if(prima[0]===d&&prima[1]===z) return;
  modificata(); bozza[fase][ruolo-1]=[d,z];
  if(trascinamento!==null) aggiornaPosizione(); else dopoModifica();      // col dito si salva quando si lascia
}

function trascina(event){
  const svg=$('schemaPiscina'), punto=svg.createSVGPoint();
  punto.x=event.clientX; punto.y=event.clientY;
  const matrix=svg.getScreenCTM(); if(!matrix) return;
  const p=punto.matrixTransform(matrix.inverse());
  sposta((p.y-28)/29,(p.x-300)/29.8);
}

export function mostraEditor(opzioni={}){
  if(!inizializzato) return;
  ritorno=opzioni.ritorno||'squadre';
  iniziale=caricaSchema(); personaleIniziale=caricaPersonale(); bozza=copiaSchema(iniziale); fase='attacco'; ruolo=1; scheda='attacco';
  aperta='';
  messaggio(); aggiornaTutto(); navigazione.apri();
}

export function inizializzaEditor({apri,torna}){
  if(inizializzato) return;
  inizializzato=true; navigazione={apri,torna};
  opzione($('schemaEntrata'),'0','Nessuno');
  [...RUOLI].sort((a,b)=>numeroPosizione(a)-numeroPosizione(b)).forEach(i=>{
    opzione($('schemaEntrata'),String(i),nomePosizione(i));
  });
  preparaLavagna();
  for(const [id,vista] of [['btStrategieSquadre','squadre'],['btStrategieTorneo','torneo'],['btStrategieImpostazioni','impostazioni']]) $(id).onclick=()=>mostraEditor({ritorno:vista});
  $('tatticaPrima').onclick=event=>{
    const tab=event.target.closest('[data-scheda-tattica]');
    if(tab){ scheda=tab.dataset.schedaTattica; aggiornaScheda(); return; }
    const altro=event.target.closest('[data-apri]')?.dataset.apri;
    if(altro==='btUomoStrategie'){ mostraUomo(); return; }
    if(altro){ aperta=aperta===altro?'':altro; aggiornaScheda(); if(aperta==='schemaModifica') $(aperta).scrollIntoView({block:'start'}); return; }
    // chi aiuta è una scelta di difesa: non fa nascere un piano d'attacco nuovo
    const aiuta=Number(event.target.closest('[data-aiuto]')?.dataset.aiuto);
    if(aiuta){ bozza.aiuti=bozza.aiuti.includes(aiuta)?bozza.aiuti.filter(i=>i!==aiuta):[...bozza.aiuti,aiuta]; salva(); aggiornaScheda(); $('tatticaPrima').querySelector(`[data-aiuto="${aiuta}"]`)?.focus({preventScroll:true}); return; }
    const b=event.target.closest('[data-tattica]'); if(!b) return;
    const i=Number(b.dataset.schema),tipo=b.dataset.tattica;
    // come in pausa: cambiando piano d'attacco la difesa scelta resta quella
    if(tipo==='attacco'){ const {difesa,zona,emergenza,aiuti}=bozza; bozza={...copiaSchema(pianoScelto(b.dataset.schema,caricaPersonale())||bozza),difesa,zona,emergenza,aiuti}; }
    else if(tipo==='difesa') bozza.difesa=i;
    else if(tipo==='zona') bozza.zona=i;
    else if(tipo==='emergenza') bozza.emergenza=i;
    ruolo=1; salva(); aggiornaTutto();
  };
  $('tatticaPrima').onkeydown=event=>{ if(['Enter',' '].includes(event.key)&&event.target.closest?.('[data-aiuto]')){ event.preventDefault(); event.target.dispatchEvent(new MouseEvent('click',{bubbles:true})); } };
  $('schemaRipristina').onclick=()=>{ ripristinaPersonale(personaleIniziale); bozza=copiaSchema(iniziale); salva(); aggiornaTutto(); };
  $('schemaNome').oninput=()=>{ bozza.nome=$('schemaNome').value; messaggio(bozza.nome.trim()?'':'Scrivi un nome per il tuo piano.'); if(salva()) aggiornaScheda(); };
  for(const tab of document.querySelectorAll('[data-fase-schema]')){
    tab.onclick=()=>{ fase=tab.dataset.faseSchema; aggiornaPosizione(); };
    tab.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault(); fase=fase==='attacco'?'superiorita':'attacco'; aggiornaPosizione();
      $(fase==='attacco'?'schemaParita':'schemaSuperiorita').focus();
    };
  }
  for(const [id,chiave,numerico] of [['schemaEntrata','entrata',true],['schemaPassaggi','passaggi',false]]) $(id).onchange=()=>{
    modificata(); bozza[chiave]=numerico?Number($(id).value):$(id).value; dopoModifica();
  };
  const svg=$('schemaPiscina');
  svg.onclick=event=>{
    const marker=event.target.closest('[data-schema-ruolo]');
    if(!marker||Number(marker.dataset.schemaRuolo)===ruolo)return;
    ruolo=Number(marker.dataset.schemaRuolo);aggiornaPosizione();
  };
  svg.onpointerdown=event=>{
    const marker=event.target.closest('[data-schema-ruolo]'); if(!marker) return;
    event.preventDefault(); ruolo=Number(marker.dataset.schemaRuolo); trascinamento=event.pointerId;
    svg.setPointerCapture(event.pointerId); aggiornaPosizione();
  };
  svg.onpointermove=event=>{ if(trascinamento===event.pointerId){ event.preventDefault(); trascina(event); } };
  const lascia=()=>{ if(trascinamento===null) return; trascinamento=null; if(bozza.id==='personale') dopoModifica(); };
  svg.onpointerup=event=>{ if(trascinamento===event.pointerId){ if(svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId); lascia(); } };
  svg.onpointercancel=svg.onlostpointercapture=lascia;
  svg.onkeydown=event=>{
    const marker=event.target.closest('[data-schema-ruolo]'); if(!marker) return;
    if(['Enter',' '].includes(event.key)){
      event.preventDefault(); marker.dispatchEvent(new MouseEvent('click',{bubbles:true})); return;
    }
    ruolo=Number(marker.dataset.schemaRuolo);
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault(); const [d,z]=bozza[fase][ruolo-1], passo=event.shiftKey?.5:.1;
    sposta(d+(event.key==='ArrowUp'?-passo:event.key==='ArrowDown'?passo:0),z+(event.key==='ArrowLeft'?-passo:event.key==='ArrowRight'?passo:0));
  };
  const esci=()=>{
    if(!bozza.nome.trim()){ bozza.nome=NOME_PERSONALE; salva(); }
    navigazione.torna(ritorno);
  };
  $('schemaSalva').onclick=esci; $('schemaIndietro').onclick=esci;
}
