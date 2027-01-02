// ================= HUD: tabellone, schemi, giocatore controllato (le notifiche degli eventi sono in cronaca.js) =================
import { CHIAVE, STAT_NOMI } from './dati/rose.js';
import { coloriStamina, fasciaStamina } from './colori-stamina.js';
import { camera, dpr, renderer } from './grafica/scena.js';
import { qualitaVisiva } from './grafica/qualita.js';
import { CON, FINESTRA_MISURA, MISURA, SEGNI_MISURA, SENZA, TEMPI } from './misura.js';
import { ATK, DEFN } from './costanti.js';
import { EMERGENZE, emergenzaOfferta } from './emergenza-boa.js';
import { uscitaGiusta, uscitaOfferta } from './uscita-portiere.js';
import { aggiorna as aggiornaCronaca, annuncia } from './cronaca.js';
import { FINALE_TESO, finaleTeso } from './finale.js';
import { ball, ctrl, fight, game, teams } from './stato.js';
import { iconaMano } from './mano.js';
import { aggiornaPulsanteCambi } from './panchinaVista.js';
import { manUp, schemiUomo } from './ia.js';
import { siglaUomo } from './uomo-in-piu.js';
import { ultimoCambioManuale } from './controllo.js';
import { nomePosizione, numeroPosizione } from './schemi.js';
import { postoAttacco } from './entrate.js';
import { etichettaChiamata, momentoGiusto, offertaChiamate } from './chiamate-attacco.js';
import { prontezzaTiro } from './tiro-comando.js';
import { palombellaDisponibile, sceltaTiroArea } from './controfuga.js';
import { guidaRigore, statoArcade } from './rigore-arcade.js';
import { comandoInUso, senzaTasti } from './comando-in-uso.js';
import { statoSfida } from './sfide.js';
import { momentoFianco } from './palla-a-fianco.js';
import { momentoSalto } from './regole.js';
import { girataPossibile } from './girata-tiro.js';
export const $ = id => document.getElementById(id);
let tacKey='', schedaVista=null, uomoAperto=null, uomoChiudi=null, chiamateKey='';
const TOUCH='ontouchstart' in window || navigator.maxTouchPoints>0 || window.matchMedia?.('(any-pointer: coarse)').matches;
let schemiAperti=!TOUCH, invitoBattuta=false, oraFianco=false;
// v1.70: con tastiera o controller la fila dell'uomo in più resta aperta, come sul computer
const conDito=()=>TOUCH&&!senzaTasti();
export function apriSchemi(v){ schemiAperti = v===undefined ? !schemiAperti : (conDito() ? v : true); }
export function aggiornaTabellone(){
  // ogni squadra: colore della calottina (pallino a forma di cuffia e filo sotto la sigla), sigla sempre scritta, e il segno
  // «tu» sulla squadra comandata: le squadre si distinguono anche senza guardare il colore
  $('capA').style.background=teams[0].css; $('capB').style.background=teams[1].css;
  const [qa,qb]=document.querySelectorAll('#hud .sq');
  qa.style.setProperty('--col',teams[0].css); qb.style.setProperty('--col',teams[1].css);
  qa.classList.toggle('tu',!!teams[0].human); qb.classList.toggle('tu',!!teams[1].human);
  $('nameA').textContent=teams[0].short; $('nameB').textContent=teams[1].short; tacKey=''; schedaVista=null;
}
aggiornaTabellone();
export function fmt(s){ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
// v1.68, finale punto a punto (Ale: «tabellone che lo sottolinea»): nell'ultimo minuto in bilico il cronometro passa in chiaro e più
// grande, con una riga che si consuma sul bordo; negli ultimi dieci secondi segna anche i decimi, come in vasca.
let finaleDetto=false;
function aggiornaFinaleTeso(){
  const teso=finaleTeso(game,teams), ultimi=teso&&game.clock<=FINALE_TESO.ultimi, el=$('hud');
  el.classList.toggle('finale',teso); el.classList.toggle('ultimi',ultimi);
  if(teso) el.style.setProperty('--resta',(Math.max(0,game.clock)/FINALE_TESO.secondi).toFixed(3));
  if(ultimi) $('clock').textContent=(Math.floor(Math.max(0,game.clock)*10)/10).toFixed(1);
  if(game.period!==4||game.clock>FINALE_TESO.secondi) finaleDetto=false;
  else if(teso&&!finaleDetto&&game.state==='play'){
    finaleDetto=true; annuncia('info','Ultimo minuto',{dettaglio:teams[0].score===teams[1].score?'parità':'un gol di scarto',durata:2.6});
  }
}
export function updateHUD(){
  // L'asse mostrato vale anche quando è la regia a passare dietro la porta.
  document.body.classList.toggle('vista-porta',Math.abs(camera.matrixWorld.elements[0])<.35);
  aggiornaPulsanteCambi();      // pulsante CAMBI: cambio consigliato, in corso o in attesa
  aggiornaChiamate();
  aggiornaEmergenzaVista();
  $('scA').textContent=teams[0].score; $('scB').textContent=teams[1].score;
  const serie=game.rigoriFinali;
  $('period').textContent=serie?'RIG':game.period+'°T';
  $('clock').textContent=serie?serie.gol.join(' – '):fmt(game.clock);
  $('clock').title=serie?'Risultato della serie di rigori':'Tempo rimasto nel periodo';
  aggiornaFinaleTeso(); aggiornaSfida();
  // Durante la serie si conserva il pareggio dei regolamentari e si legge il conto dei rigori accanto a RIG.
  // Cambi e schemi non sono disponibili mentre si stanno eseguendo i tiri finali.
  $('tCambi').style.visibility=serie?'hidden':'';
  $('tac').style.visibility=serie?'hidden':'';
  // v1.58: il pallone nel tabellone sta accanto a chi ha la palla; a gioco fermo, accanto a chi la rimette in gioco
  { const p=serie?null:game.rimessaLaterale?.squadra||game.possTeam, h=$('hud').classList;
    h.toggle('palla-a',p===teams[0]); h.toggle('palla-b',p===teams[1]); }
  // tempo per l'azione: negli ultimi 5 secondi il numero lampeggia (v1.66: senza il «bip» costruito)
  { const n=serie?(serie.fase==='tiro'?Math.max(0,Math.ceil(7-serie.tempoTiro)):null):game.possTeam?Math.max(0,Math.ceil(game.shot)):null, el=$('shotclock'), urg=n!==null&&n<=5&&game.state==='play'&&(!game.penalty||!!serie);
    el.title=serie?'Tempo per eseguire il rigore':'Tempo rimasto per il possesso';
    el.textContent=n===null?'—':n; el.classList.toggle('urg',urg); }
  // tasto a comparsa (v0.88: la PALOMBELLA fuori area, controfuga.js): pillola con il tasto, sul telefono compare il pulsante PALOMB.
  // illuminato (body.palomba); prima era il tocco di TIRO per lo schizzo o il colonnello in controfuga
  { const q=ctrl&&ctrl.qte&&ctrl.qte.tipo==='lob'&&palombellaDisponibile(ctrl)&&
      (!ctrl.act||ctrl.act.done||ctrl.act.kind==='fake')?ctrl.qte:null, el=$('qte'), b=document.querySelector('.tb[data-b="lob"]');
    // v1.91: stesso posto e stesso comando in difesa, quando un avversario è scappato: il portiere esce sulla palla in acqua (uscita-portiere.js)
    const esce=!q&&uscitaOfferta(teams[0]), oro=esce&&uscitaGiusta(teams[0]), tasto=comandoInUso()==='pad'?'Y':'L';
    // v2.25: TIRO oro quando un tocco fa la girata di schiena (girata-tiro.js); con tastiera e controller la pillola dice il tasto
    const gira=!q&&!esce&&!!ctrl?.team.human&&!game.autoplay&&(girataPossibile(ctrl)||!!ctrl.girataPronta), tiro=document.querySelector('.tb[data-b="shoot"]');
    if(tiro&&tiro.classList.contains('premi')!==gira) tiro.classList.toggle('premi',gira);
    const t=q?`Palombella!<small>(${tasto}) · il portiere è fuori dai pali</small>`:esce?`Fai uscire il portiere<small>(${tasto})</small>`:gira?`Girata<small>(${comandoInUso()==='pad'?'RB + X':'Spazio'})</small>`:"";
    if(el.dataset.t!==t){ el.dataset.t=t; el.innerHTML=t; el.classList.toggle('on',!!t); }
    if(document.body.classList.contains('esce-portiere')!==esce) document.body.classList.toggle('esce-portiere',esce);
    if(document.body.classList.contains('esce-ora')!==oro) document.body.classList.toggle('esce-ora',oro);      // oro: il portiere arriva primo
    if(document.body.classList.contains('palomba')!==!!q) document.body.classList.toggle('palomba',!!q);
    if(b){ const on=!!q; if(b.classList.contains('premi')!==on) b.classList.toggle('premi',on); } }
  // Nome/ruolo per 3 s al cambio manuale e all'inizio; l'energia del selezionato
  // resta compatta e visibile anche in difesa. I cambi automatici aggiornano
  // calotta, barra e percentuale senza riaprire tutta la scheda.
  { const dal=game.time-ultimoCambioManuale();
    const vedi=!!ctrl&&(game.time<3||(dal>=0&&dal<3)); const pl=$('player'); pl.hidden=!ctrl;
    if(pl.classList.contains('vis')!==vedi) pl.classList.toggle('vis',vedi); }
  // la nostra squadra ha la palla (v0.88: il pulsante PALOMB. compare solo come tasto a comparsa, body.palomba)
  { const r=game.rimessaLaterale;
    // Alla sirena il tabellone conserva il vecchio possesso fino alla battuta.
    // Le azioni della mano seguono invece chi ha raccolto fisicamente il pallone.
    const raccolta=game.state==='stop'&&r?.tipo==='scadenza'&&r.battitore&&ball.holder===r.battitore;
    const squadra=raccolta?r.squadra:game.possTeam, difesa=squadra===teams[1];
    const pronta=!!raccolta&&r.fase==='pronta'&&ctrl===r.battitore&&ctrl.team.human&&!game.autoplay;
    const nostra=squadra===teams[0];
    if(document.body.classList.contains('nostra-palla')!==nostra)document.body.classList.toggle('nostra-palla',nostra);
    if(document.body.classList.contains('in-difesa')!==difesa||invitoBattuta!==pronta){
      document.body.classList.toggle('in-difesa',difesa);
      const b=document.querySelector('.tb[data-b="pass"]');
      if(b)b.setAttribute('aria-label',pronta?'Passa al compagno per battere':difesa?'Contrasta: uno o due tocchi disturbano il portatore, il terzo salta sulla palla':'Passa');
    }
    // v1.76: bordo oro su CONTRASTA nel momento giusto per togliere la palla a chi nuota a fianco (oro = azione richiesta); v2.58: e quando il terzo tocco la ruba
    { const ora=!!(difesa&&ctrl?.team.human&&!game.autoplay&&(momentoFianco(ctrl,ball.holder)||momentoSalto(ctrl,ball.holder))), b=ora!==oraFianco&&document.querySelector('.tb[data-b="pass"]');
      if(b){ oraFianco=ora; b.classList.toggle('ora',ora); } }
    if(invitoBattuta!==pronta){
      invitoBattuta=pronta;
      document.querySelector('#joy span').textContent=pronta?'MUOVI PER BATTERE':'MUOVI';
    }
  }
  if(ctrl){
    { const sup=game.possTeam===ctrl.team&&manUp(ctrl.team);
      const posto=!sup&&game.possTeam===ctrl.team?postoAttacco(ctrl):ctrl.i;
      const posizione=ctrl.isGK?'Portiere':!sup&&ctrl.i===6&&game.possTeam&&game.possTeam!==ctrl.team?'Posizione 3 · Difensore centrale':nomePosizione(posto,sup);
      const t=`<span class="posto">${ctrl.isGK?'POR':`Pos. ${numeroPosizione(posto,sup)}`}</span><span class="identita">#${ctrl.num} ${ctrl.name}${iconaMano(ctrl.mano)}</span><span class="ruolo"> · ${posizione.replace(/^Posizione \d+ · /,'')}${sup?' · 6c5':''}</span>${ctrl.sprinting?' <span class="sp">⚡</span>':''}`;
      $('pname').setAttribute('aria-label',`Calotta ${ctrl.num}, ${ctrl.name}. ${posizione}${sup?', uomo in più':''}`);
      if($('pname').innerHTML!==t) $('pname').innerHTML=t; }
    if(ctrl.scheda!==schedaVista){ schedaVista=ctrl.scheda; const s=ctrl.s; $('pstat').innerHTML=`<b>${ctrl.ovr}</b> · `+CHIAVE[ctrl.i].map(k=>`${STAT_NOMI[k].slice(0,3).toUpperCase()} ${s[k]}`).join(' · ')+` · mano ${ctrl.mano==='S'?'sinistra':'destra'}`; }
    const energia=Number.isFinite(ctrl.stamina)?Math.max(0,Math.min(1,ctrl.stamina)):0,percento=Math.round(energia*100),stam=$('stam');
    stam.firstChild.style.width=(energia*100)+'%';
    stam.firstChild.style.background=coloriStamina[fasciaStamina(energia)];
    const numero='#'+ctrl.num,valore=percento+'%',etichetta=`Energia di ${numero} ${ctrl.name}: ${valore}`;
    if($('stamNumero').textContent!==numero)$('stamNumero').textContent=numero;
    if($('stamCognome').textContent!==ctrl.name)$('stamCognome').textContent=ctrl.name;      // v0.78 (Ale): cognome accanto al numero
    if($('stamPerc').textContent!==valore)$('stamPerc').textContent=valore;
    if(stam.getAttribute('aria-label')!==etichetta)stam.setAttribute('aria-label',etichetta);
    if(stam.getAttribute('aria-valuenow')!==String(percento))stam.setAttribute('aria-valuenow',String(percento));
  }
  { const btn=document.querySelector('.tb[data-b="shoot"]'), carica=!!(ctrl&&ctrl.team.human&&!ctrl.excluded&&ctrl.charging&&ball.holder===ctrl&&game.state==='play'), pot=carica?prontezzaTiro(ctrl):0;
    const max=carica&&pot>=1, recente=ctrl&&ctrl.effettoTiro&&game.time-ctrl.effettoTiro.inizio>=0&&game.time-ctrl.effettoTiro.inizio<0.65?ctrl.effettoTiro:null;
    const nomi={beduina:'BEDUINA',sciarpa:'SCIARPA',rovesciata:'ROVESCIATA',schizzo:'SCHIZZO',colonnello:'COLONNELLO',lob:'PALOMBELLA',girataTiro:'GIRATA'};
    // v0.88: dentro l'area la scritta dice che tiro sceglierà TIRO (palombella con il portiere fuori dai pali, con un tocco schizzo o
    // colonnello in controfuga); altrimenti il tocco è il polso
    const scelta=ctrl&&ball.holder===ctrl&&game.state==='play'?sceltaTiroArea(ctrl):null;
    const label=carica?(max?'PRONTO':'Rilascia'):recente&&(nomi[recente.tipo]||recente.forza>=0.98)?(nomi[recente.tipo]||'POTENTE'):scelta==='lob'?'palombella':scelta?'tocco: '+scelta:btn?.classList.contains('premi')?'tocco: girata':'tocco: polso';
    const AR=statoArcade(), arcade=!!AR&&(AR.fase==='mira'||(AR.fase==='volo'&&ball.kind==='shot'));
    const para=arcade&&AR.ruolo==='parata';
    const scegli=arcade&&game.state==='play'&&AR.fase==='mira'&&(para?!AR.tuffo:!AR.s.act);
    const caricaRigore=scegli&&!para&&AR.inizio, forza=caricaRigore?Math.round(AR.potenza*100):0;
    document.body.classList.toggle('rigore-arcade',arcade);
    document.body.classList.toggle('rigore-mira',scegli);
    document.body.classList.toggle('rigore-mira-tiro',scegli&&!para);
    const guida=$('guidaRigore'), barra=$('forzaRigore');
    // la frase si legge prima: durante il movimento resta solo la barra della forza, il corpo di chi tira deve vedersi tutto
    guida.hidden=!scegli||para&&AR.inizio; guida.classList.toggle('solo-barra',caricaRigore);
    if(scegli){
      const capo=para?'IN PORTA':'AL TIRO', istruzione=guidaRigore(AR.ruolo);
      if(guida.firstElementChild.textContent!==capo)guida.firstElementChild.textContent=capo;
      if(guida.children[1].textContent!==istruzione)guida.children[1].textContent=istruzione;
    }
    barra.hidden=!caricaRigore; barra.classList.toggle('tardi',caricaRigore&&AR.tardi);
    if(barra.value!==forza)barra.value=forza;
    const testo=arcade?(caricaRigore?`${forza}%`:''):label, nome=para?'TUFFO':'TIRO', scritta=btn.querySelector('b');
    if(scritta.textContent!==nome)scritta.textContent=nome;
    // v2.29: in porta il tasto ha lo stesso colore del cerchio
    btn.dataset.gambe=para&&AR.gambe?AR.gambe.fase:'';
    btn.classList.toggle('massimo',arcade?caricaRigore&&forza===100&&!AR.tardi:max);
    btn.classList.toggle('carica-rigore',caricaRigore);
    if(caricaRigore) btn.style.setProperty('--forza-rigore',forza+'%');
    const small=btn.querySelector('small'); if(small.textContent!==testo) small.textContent=testo;
    const stato=arcade?'':carica?(max?'Tiro pronto alla massima potenza: rilascia per tirare':'Tiro in preparazione: rilascia per tirare'):'';
    const aria=para?'Tuffo: premi quando il cerchio è verde':arcade?'Rigore: tieni premuto per la forza, rilascia quando l’anello è stretto':stato||(scelta?`Tiro: un tocco per ${scelta==='lob'?'la palombella':scelta==='schizzo'?'lo schizzo':'il colonnello'}; tieni premuto per il tiro potente e le finte`:'Tiro: tocco e rilascio per il polso; tieni premuto per preparare e fintare');
    if(btn.getAttribute('aria-label')!==aria) btn.setAttribute('aria-label',aria);
    if($('tiroStato').textContent!==stato) $('tiroStato').textContent=stato;
  }
  aggiornaCronaca();
  const fe=$('fight');
  // la barra della lotta al centro solo quando riguarda il giocatore: controlla il boa o il suo marcatore, oppure la sua squadra
  // attacca e può servire il centroboa (v0.44, «le informazioni compaiono quando servono»)
  const lottaUtile=fight.active&&(ctrl===fight.boa||ctrl===fight.def||(game.possTeam===teams[0]&&fight.boa.team===teams[0]));
  if(lottaUtile){
    fe.style.display='block';
    const stato=fight.ricevibile?'Boa servibile':fight.stato==='anticipo'?'Anticipo difesa':'Cerca il lato';
    $('fstato').textContent=stato;
    fe.setAttribute('aria-label',`${stato}. Apertura del passaggio ${Math.round((fight.apertura||0)*100)} per cento`);
    fe.title='Linea di passaggio al centroboa.';
    $('fdef').textContent=fight.def.team.short+' #'+fight.def.num; $('fboa').textContent=fight.boa.team.short+' #'+fight.boa.num+' centroboa';
    const v=fight.v, fb=$('fbar');
    fb.style.left=(v>=0?50:50+v*50)+'%'; fb.style.width=(Math.abs(v)*50)+'%';
    fb.style.background=v>=0?fight.boa.team.css:fight.def.team.css;
  } else fe.style.display='none';
  const hum=teams[0], atk=game.possTeam===hum;
  const piano=atk?(etichettaChiamata(hum)||hum.schema?.nome||null):null;
  // uomo in più (v0.44): la barra mostra i tre schemi scelti; si apre da sola all'inizio di ogni superiorità (un tocco per chiamarlo)
  const up=atk&&manUp(hum)&&game.state==='play';
  // si apre da sola a ogni superiorità e, se non si sceglie niente, si richiude dopo 5 s di gioco (resta la pillola chiusa)
  if(up&&hum.uomoPossT!==uomoAperto){ uomoAperto=hum.uomoPossT; uomoChiudi=game.time+5; apriSchemi(true); }
  if(up&&conDito()&&uomoChiudi!=null&&game.time>=uomoChiudi){ uomoChiudi=null; if(!hum.uomo) apriSchemi(false); }
  if(!up){ uomoAperto=null; uomoChiudi=null; }
  const key=(up?'u'+(hum.uomo?hum.uomo.schema.id+hum.uomo.fase:'-')+'|'+schemiAperti+comandoInUso():'')+(atk?'a'+hum.atkPlay:'d'+hum.defPlay+(hum.difesaBase??'')+(hum.zona?.n||''))+'|'+piano;
  if(key!==tacKey&&up){
    tacKey=key;
    const lista=schemiUomo(hum), cur=hum.uomo?hum.uomo.schema:null;
    let h;
    // testi brevi (sigla dello schema e fase «2/3»); il nome completo resta nel suggerimento al passaggio del mouse
    const fase=cur&&cur.fasi.length>1?` ${hum.uomo.fase+1}/${cur.fasi.length}`:'';
    if(!schemiAperti) h=`<span class="chip on up" data-apri="1" title="${cur?cur.nome:'4-2 base'}">6c5 · ${siglaUomo(cur)}${fase} ▾</span>`;
    else {
      h=`<span class="chip lab up" data-apri="1">6c5${conDito()?' ▴':''}</span>`;
      const segno=comandoInUso()==='pad'?['↑','→','↓','←']:[1,2,3,4];      // i tasti che scelgono davvero lo schema
      lista.forEach((sc,i)=>{ h+=`<span class="chip up${cur===sc?' on':''}" data-i="${i}" title="${sc.nome}">${segno[i]} ${siglaUomo(sc)}${cur===sc?fase:''}</span>`; });
      h+=`<span class="chip up${!cur?' on':''}" data-i="3" title="4-2 della strategia">${segno[3]} Base</span>`;
    }
    $('tac').innerHTML=h;
  } else if(key!==tacKey){
    tacKey=key;
    // v1.17 (spunto C di Ale): in parità attacco e difesa si scelgono solo nella scheda Tattica. Qui resta il piano in uso, che apre
    // la scheda (gioco in pausa); in campo si chiamano gli schemi A, B, C e P e, se il centroboa passa davanti, la difesa di emergenza.
    const testo=atk?(piano||ATK[hum.atkPlay]):hum.difesaBase!=null?`${(EMERGENZE[hum.defPlay]||{nome:DEFN[hum.defPlay]}).nome} · emergenza`:hum.defPlay===1&&hum.zona?`Zona ${hum.zona.n}`:DEFN[hum.defPlay];      // v1.75: quale zona, anche se la sceglie il gioco
    $('tac').innerHTML=`<span class="chip on" data-tattica-campo="1" role="button" title="Cambia la tattica: si apre la scheda Tattica"></span>`;
    $('tac').firstElementChild.textContent=`${atk?'ATT':'DIF'}: ${testo} ›`;
  }
}

// v1.71: nel training center il tabellone dice a che tentativo si è e, con un pallino per tentativo, com'è andata
let palliniKey='';
function aggiornaSfida(){
  const S=statoSfida(), el=$('sfidaPallini');
  if(el.hidden!==!S) el.hidden=!S;
  if(!S){ palliniKey=''; return; }
  $('period').textContent=`${Math.max(1,S.tentativo)}/${S.totale}`; if(S.id!=='ultimo') $('clock').textContent='';
  const key=S.esiti.join('')+'|'+S.tentativo; if(key===palliniKey) return;
  palliniKey=key;
  el.innerHTML=Array.from({length:S.totale},(_,i)=>`<i class="${i<S.esiti.length?(S.esiti[i]?S.esiti[i]>1?'preso doppio':'preso':'perso'):i===S.tentativo-1?'adesso':''}"></i>`).join('');
  el.setAttribute('aria-label',`${S.nome}: ${S.esiti.filter(Boolean).length} riusciti su ${S.esiti.length}`);
}

// v1.17: tasto a comparsa della difesa di emergenza (emergenza-boa.js), in basso al centro come le chiamate dell'attacco
let emergenzaKey='';
function aggiornaEmergenzaVista(){
  const el=$('emergenzaBoa'); if(!el) return;
  const q=emergenzaOfferta(teams[0]), visibile=q!=null;
  el.hidden=!visibile; document.body.classList.toggle('emergenza-visibile',visibile);
  if(!visibile||emergenzaKey===String(q)) return;
  emergenzaKey=String(q);
  el.querySelector('b').textContent=EMERGENZE[q].nome;
  el.setAttribute('aria-label',`Centroboa davanti: ${EMERGENZE[q].nome}, ${EMERGENZE[q].dettaglio}`);
}

function aggiornaChiamate(){
  const el=$('chiamateAttacco');if(!el)return;
  const opzioni=offertaChiamate(teams[0]);
  const visibile=opzioni.some(c=>!c.disabilitata);
  el.hidden=!visibile;
  document.body.classList.toggle('chiamate-visibili',visibile);
  if(!visibile)return;
  const key=opzioni.map(c=>c.id).join('');
  if(key!==chiamateKey){
    chiamateKey=key;
    el.innerHTML=opzioni.map(c=>`<button type="button" data-chiamata="${c.id}" title="${c.descrizione}" aria-label="${c.nome}. ${c.descrizione}"><small>${c.tipo}</small><b>${c.breve}</b></button>`).join('');
  }
  for(const [i,c] of opzioni.entries()){
    const b=el.children[i],giusto=!c.disabilitata&&momentoGiusto(teams[0],c.id);
    if(b.disabled!==!!c.disabilitata)b.disabled=!!c.disabilitata;
    if(b.classList.contains('giusto')!==giusto)b.classList.toggle('giusto',giusto);
  }
}

// ================= CONTATORE DI FOTOGRAMMI =================
// Mostra quanti fotogrammi al secondo fa davvero il dispositivo, più i numeri che pesano sulla fluidità:
// qualità di disegno (risoluzione), oggetti disegnati e triangoli per fotogramma.
// v2.93 (misura.js): in più i millesimi di secondo di un'immagine divisi fra partita, pose e disegno, e il resto (l'attesa della scheda grafica e del
// telefono); con ?senza= i passi spenti; con ?misura il tempo passato e una riga fissa a 1, 2 e 5 minuti, con la media dei 20 secondi prima.
let fpsOn=false, fpsN=0, fpsT0=0, fpsMin=1e9, fpsPrev=0;
const tempiVisti={partita:0,pose:0,disegno:0}, misura={t0:0,segno:0,n:0,ms:0,partita:0,pose:0,disegno:0,righe:[]};
const virgola=(v,c=1)=>v.toFixed(c).replace('.',','), minuti=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function righeMisura(now,n,durata,parti){
  const spenti=Object.keys(SENZA).filter(k=>SENZA[k]), accesi=Object.keys(CON).filter(k=>CON[k]);
  let testo=(spenti.length?`<br>senza ${spenti.join(', ')}`:'')+(accesi.length?`<br>con ${accesi.join(', ')}`:'');
  if(!MISURA) return testo;
  if(!misura.t0){ if(game.state!=='play') return testo+`<br>misura v${__VERSIONE__}: attendo la partita`; misura.t0=now; }
  const passati=(now-misura.t0)/1000, segno=SEGNI_MISURA[misura.segno];
  if(segno&&passati>=segno-FINESTRA_MISURA){ misura.n+=n; misura.ms+=durata; for(const k in parti) misura[k]+=parti[k]*n; }
  if(segno&&passati>=segno&&misura.n){ const m=misura, im=m.ms/m.n, resto=Math.max(0,im-(m.partita+m.pose+m.disegno)/m.n);
    m.righe.push(`${segno/60} min: ${Math.round(1000/im)} fps · ${virgola(m.partita/m.n)} · ${virgola(m.pose/m.n)} · ${virgola(m.disegno/m.n)} · ${virgola(resto)}`);
    m.segno++; m.n=m.ms=m.partita=m.pose=m.disegno=0; }
  return testo+`<br>misura ${minuti(passati)} · v${__VERSIONE__}`+misura.righe.map(r=>'<br>'+r).join('');
}
export function setFps(on){
  fpsOn=!!on; $('fps').style.display=fpsOn?'block':'none'; fpsN=0; fpsT0=0;
  try{ localStorage.setItem('pallanuoto-fps',fpsOn?'1':'0'); }catch(e){}
}
export function fpsIniziale(){
  let v=false;
  try{ v=localStorage.getItem('pallanuoto-fps')==='1'; }catch(e){}
  return v||MISURA||/[?&]fps\b/.test(location.search);
}
export function tickFps(now){
  if(!fpsOn) return;
  if(!fpsT0){ fpsT0=now; fpsPrev=now; fpsN=0; fpsMin=1e9; for(const k in tempiVisti) tempiVisti[k]=TEMPI[k]; return; }
  fpsN++; const d=now-fpsPrev; fpsPrev=now; if(d>0) fpsMin=Math.min(fpsMin,1000/d);
  if(now-fpsT0<500) return;
  const fps=fpsN*1000/(now-fpsT0), inf=renderer.info.render, durata=now-fpsT0, parti={};
  for(const k in tempiVisti){ parti[k]=(TEMPI[k]-tempiVisti[k])/fpsN; tempiVisti[k]=TEMPI[k]; }
  const resto=Math.max(0,durata/fpsN-parti.partita-parti.pose-parti.disegno);
  $('fps').innerHTML=`<b>${Math.round(fps)}</b> fps (min ${Math.round(fpsMin)})<br>qualità ${dpr.toFixed(2)} · grafica ${qualitaVisiva.livello}${qualitaVisiva.pesanti.length?' (pesante: '+qualitaVisiva.pesanti.join(', ')+')':''}<br>${inf.calls} oggetti · ${Math.round(inf.triangles/1000)}k triangoli`+
    `<br>partita ${virgola(parti.partita)} · pose ${virgola(parti.pose)} · disegno ${virgola(parti.disegno)} · resto ${virgola(resto)} ms`+righeMisura(now,fpsN,durata,parti);
  fpsT0=now; fpsN=0; fpsMin=1e9;
}
