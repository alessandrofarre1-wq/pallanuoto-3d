import { azzeraReplay, statoReplay, trattieniMondoReplay } from './replay.js';
import { highlightsInCorso, richiediHighlights, saltaHighlights } from './highlights.js';
// ================= MENU (esperienza pre-partita di WATERPOLO 7) =================
// Schermate: home → squadre (passo 1) → impostazioni (passo 2, facoltativo) → partita. A parte: comandi, opzioni, pausa, fine.
// Dalla home a Italia–Ungheria in campo bastano tre tocchi (PARTITA VELOCE, CONTINUA, GIOCA). Indietro conserva le scelte.
// Le funzioni di gioco sono quelle di prima: scegliSquadre, newMatch, togglePause, endMatch; cambia solo come si presentano.
// Il menu si usa sia in verticale sia in orizzontale; la partita solo in orizzontale (main.js, stile.css).
import { azzeraStatistiche, stat } from './statistiche.js';
import { abilitaEffetti, initAudio } from './audio.js';
import { PERIOD_LEN, SHOT_CLOCK, setArbitro, setDiff, setPeriodLen } from './costanti.js';
import { preferenzeCamera } from './grafica/visuali-partita.js';
import { impostaQualita, preferenzaQualita, qualitaVisiva } from './grafica/qualita.js';
import { $, aggiornaTabellone, fmt, fpsIniziale, setFps } from './hud.js';
import { RUOLI, CHIAVE, STAT_NOMI, candidati, club, convocati, eClub, liste, listaPartita, ratingLista, roseTornei, squadra, squadre, tutti } from './dati/rose.js';
import { bandiera } from './dati/bandiere.js';
import { LOGO } from './logo.js';
import { applicaSquadre, formazioneValida, formazioni } from './giocatori.js';
import { annullaCambio } from './panchina.js';
import { azzeraScelta, disegnaPanchina, riepilogoCambi } from './panchinaVista.js';
import { apriRegistro } from './cronaca.js';
import { kickoff, menuTempiAttivo } from './regole.js';
import { azzeraGara } from './azzera-gara.js';
import { game, teams } from './stato.js';
import { iconaMano } from './mano.js';
import { FINTE, firmaFinta, repertorioFinta } from './finte.js';
import { chiamaUomo, passaAZona } from './ia.js';
import { COMPETIZIONI, classificaGirone, creaTorneo, nomeFase, prossimaPartita, registraPartita, simulaBronzo } from './tornei.js';
import { applicaSchema, caricaSchema, copiaSchema, nomePosizione } from './schemi.js';
import { inizializzaEditor, aggiornaRiepilogoStrategia } from './tattiche-menu.js';
import { aggiornaRiepilogoUomo, inizializzaUomo } from './uomo-editor.js';
import { renderTattichePausa } from './tattiche-pausa.js';
import { apriProvaTasti, chiudiProvaTasti } from './prova-tasti.js';
import { apriProvaTocco } from './prova-tocco.js';
import { apriComandi, chiudiDettagliComandi } from './comandi-vista.js';
import { annullaGaraCarriera, carrieraSalvata, chiudiGaraCarriera, disegnaCarriera, garaCarriera, inizializzaCarriera } from './carriera-vista.js';
import { pagelle } from './pagelle.js';
import { disegnaPagelle, riquadroMigliore } from './pagelle-vista.js';
import { disegnaRecord, recordAttuali, registraRecord, rigaNovita } from './record-vista.js';
import { disegnaAllenamento, disegnaEsitoSfida, registraProva, ricordaSfida, ultimaSfida } from './allenamento-vista.js';
import { avviaSfida, lasciaSfida, quandoFinisce, statoSfida } from './sfide.js';
import { impiantoPartita } from './dati/impianti.js';
import { impostaImpianto } from './grafica/impianti.js';

const salva=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){ /* senza memoria si va avanti lo stesso */ } };
const leggi=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
for(const id of ['logoHome','logoPausa','logoFine']) $(id).innerHTML=LOGO();

// ---------- navigazione tra le schermate ----------
const VISTE={ home:'vHome', squadre:'vSquadre', impostazioni:'vImpostazioni', comandi:'vComandi', info:'vInfo', opzioni:'vOpzioni', pausa:'vPausa', intervallo:'vIntervallo', panchina:'vPanchina', fine:'vFine', pagelle:'vPagelle', nazionale:'vNazionale', torneo:'vTorneo', convocazione:'vConvocazione', bacheca:'vBacheca', tattiche:'vTattiche', carriera:'vCarriera', club:'vClub', cerimonia:'vCerimonia', strategie:'vStrategie', uomo:'vUomo', provatasti:'vProvaTasti', allenamento:'vAllenamento', sfida:'vSfida' };
const storia=[];
export function vai(v,senzaStoria){
  const M=$('menu'), prima=M.dataset.vista;
  if(!senzaStoria&&prima&&prima!==v) storia.push(prima);
  M.dataset.vista=v;
  for(const [k,id] of Object.entries(VISTE)) $(id).classList.toggle('on',k===v);
  M.scrollTop=0; $(VISTE[v]).scrollTop=0;
  if(v==='home') disegnaHome();
  if(v==='opzioni') aggiornaOpzioneQualita();
  if(v==='nazionale') disegnaNazionali();
  if(v==='torneo') disegnaTorneo();
  if(v==='carriera') disegnaCarriera();
  if(v==='allenamento') disegnaAllenamento();
  if(v==='sfida') disegnaEsitoSfida();
  if(v==='impostazioni') aggiornaPiscina();
  if(v==='squadre') apriSezioneSquadre();
  if(v==='convocazione') disegnaConvocazione();
  if(v==='bacheca') disegnaBacheca(); else sezioneBacheca=null;
  if(v==='tattiche') disegnaTattiche();
  if(v==='intervallo') disegnaIntervallo();
  if(v==='pagelle') disegnaPagelle($('pagelleBox'),ultimePagelle?.voti,ultimePagelle?.mio);
  if(v==='squadre') disegnaSquadre();
  if(v==='squadre'||v==='torneo'||v==='impostazioni'){ aggiornaRiepilogoStrategia(); aggiornaRiepilogoUomo(); }
  if(v==='panchina') disegnaPanchina();
  if(v==='pausa'||v==='intervallo') document.querySelectorAll('[data-cambi]').forEach(e=>{ e.textContent=riepilogoCambi(); e.classList.toggle('serve',/da cambiare$/.test(e.textContent)&&!/^Nessuno/.test(e.textContent)); });
  else azzeraScelta();
  if(v==='provatasti') apriProvaTasti(); else chiudiProvaTasti();
  if(v==='comandi') apriComandi(); else chiudiDettagliComandi();
}
function indietro(){ vai(storia.pop()||(game.state==='paused'?'pausa':game.state==='over'?'fine':'home'),true); }
document.querySelectorAll('[data-va]').forEach(b=>b.addEventListener('click',()=>{ if(b.dataset.va==='squadre') preparaSingola(); vai(b.dataset.va); }));
document.querySelectorAll('[data-indietro]').forEach(b=>b.addEventListener('click',indietro));
inizializzaEditor({apri:()=>vai('strategie'),torna:()=>indietro()});
inizializzaUomo({apri:()=>vai('uomo'),torna:()=>indietro()});
// v1.44: la gara della carriera lascia il torneo come la partita singola (si riprende dal centro torneo)
inizializzaCarriera({ vai, scegliSquadre:(a,b)=>scegliSquadre(a,b), prepara:()=>{ torneoAttivo=null; partitaTorneo=null; game.torneoMatch=null; game.torneo=false; game.state='menu'; } });

// ---------- impostazioni: valori di prima, ricordati per la prossima volta ----------
function gruppo(attr,applica,chiave){
  const bottoni=[...document.querySelectorAll(`[data-${attr}]`)];
  const scegli=v=>{ for(const x of bottoni) x.classList.toggle('on',x.dataset[attr]===v); applica(v); if(chiave) salva(chiave,v); };
  for(const b of bottoni) b.onclick=()=>scegli(b.dataset[attr]);
  const v=chiave&&leggi(chiave); if(v&&bottoni.some(x=>x.dataset[attr]===v)) scegli(v);
}
function scegliVisuale(v){
  preferenzeCamera.visuale=v;
  $('descrizioneVisuale').textContent=$('selVisuale').selectedOptions[0].dataset.descrizione;
}
const TENDINE={ len:['selLen',v=>setPeriodLen(+v),'pallanuoto-durata'], diff:['selDiff',v=>setDiff(+v),'pallanuoto-difficolta'],
  effetti:['selEffetti',v=>abilitaEffetti(v==='1'),'pallanuoto-effetti'],
  arb:['selArb',v=>setArbitro(+v),'pallanuoto-arbitro'], visuale:['selVisuale',scegliVisuale,'pallanuoto-visuale'],
  // v1.47: la piscina scelta vale per la partita veloce e si monta alla partenza (newMatch), non a ogni tocco della tendina
  piscina:['selPiscina',()=>{},'pallanuoto-piscina'] };
// imposta('len','300'): sceglie un valore come farebbe il giocatore (lo usano anche le verifiche automatiche)
export function imposta(nome,valore){
  if(!TENDINE[nome]) return;
  const [id,applica,chiave]=TENDINE[nome], sel=$(id);
  if(![...sel.options].some(o=>o.value===String(valore))) return;
  sel.value=String(valore); applica(sel.value); salva(chiave,sel.value);
}
for(const [nome,[id,applica,chiave]] of Object.entries(TENDINE)){
  const sel=$(id); sel.onchange=()=>imposta(nome,sel.value);
  const v=leggi(chiave); if([...sel.options].some(o=>o.value===v)) sel.value=v;
  applica(sel.value);
}
const selettoreQualita=$('selQualita');
function aggiornaOpzioneQualita(){
  selettoreQualita.value=preferenzaQualita();
  $('livelloQualita').textContent=selettoreQualita.value==='auto' ? `Ora in modalità ${qualitaVisiva.livello}` : '';
}
selettoreQualita.onchange=()=>{
  impostaQualita(selettoreQualita.value);
  aggiornaOpzioneQualita();
};
gruppo('fps',v=>setFps(v==='1'),null);
if(fpsIniziale()) document.querySelector('[data-fps="1"]').click();

// ---------- squadre ----------
const scelta=['ITA','HUN'];
let lato=0;                                   // quale card cambia toccando una squadra dell'elenco
// FORMAZIONE: i 7 che partono in acqua, scelti qui (si possono cambiare quante volte si vuole anche durante la partita:
// i cambi nella pallanuoto sono illimitati). Tocca un posto e poi un giocatore della panchina (o un altro posto) per scambiarli.
const POSTI=['Portiere',...[1,2,3,4,5,6].map(i=>nomePosizione(i))];
let postoScelto=null;
// dati dei tornei (dal database): gol/tiri e assist per chi gioca, parate per i portieri
const datiTornei=g=>{ const d=g.dati; if(!d) return '<small class="fm-dati">nessun dato nei tornei</small>';
  return `<small class="fm-dati">${d.partite} partite · ${d.parate!=null?`parate ${d.parate}/${d.tiriSubiti}`:`${d.gol}/${d.tiri} al tiro · ${d.assist} assist`}</small>`; };
// finta personale (v0.55, finte.js): si legge nella scheda, così si impara a riconoscere i giocatori (non per i portieri). v0.87: con
// il marchio di fabbrica del giocatore (firmaFinta), cioè il verso preferito (per un mancino il gesto attraverso il corpo va da
// sinistra a destra) e il braccio teso o piegato
const versoScheda=g=>{ const v=firmaFinta(g).verso; return v==='avanti'?'avanti e indietro':(v==='traverso')===(g.mano!=='S')?'da destra a sinistra':'da sinistra a destra'; };
const fintaScheda=g=>{ if(g.ruolo===0) return ''; const [firma,...altre]=repertorioFinta(g), st=FINTE[firma];
  // v1.11: la finta mista alterna il braccio teso e quello piegato
  return `<small class="fm-finta" title="${st.descr}. Altre finte: ${altre.map(k=>FINTE[k].nome).join(', ')}.">Finta ${st.nome} · ${versoScheda(g)} · braccio ${st.mista?'teso e piegato':firmaFinta(g).piegato?'piegato':'teso'}</small>`; };
// v0.86: chi non è nella lista della partita non ha ancora un numero (si assegna a ogni lista): si mostrano i ruoli e i tornei
const ruoliScheda=g=>(g.ruoli||[]).filter(r=>r!==g.ruolo).map(r=>RUOLI[r]).join(', ');
const scheda=(g,extra,fuori)=>`<span class="ov">${g.ovr}</span><b>${fuori?'':`#${g.num} `}${g.nome}${iconaMano(g.mano)}</b><br>${RUOLI[g.ruolo]}${ruoliScheda(g)?` <small>(anche ${ruoliScheda(g)})</small>`:''}${extra||''}${fintaScheda(g)}${datiTornei(g)}`+
  `<div class="st">${CHIAVE[g.ruolo].map(k=>`<span>${STAT_NOMI[k].slice(0,3).toUpperCase()} ${g.s[k]}</span>`).join('')}</div>`;
// LISTA DELLA PARTITA (v0.86, Ale: «per le rose su partita singola mettimi tutti i giocatori disponibili nella sezione in cui scelgo la
// squadra; ma per la partita scegli i più forti nel ruolo»): in acqua i 7, in panchina gli altri della lista (14 in tutto) e sotto tutti
// gli altri disponibili della nazionale (nei tornei gli altri convocati). Toccando un giocatore della panchina e poi uno degli altri li
// si scambia; «Scelta automatica» torna ai più forti per ruolo (dati/rose.js, listaPartita).
let riservaScelta=null;
// v0.88: la valutazione della squadra come scende in acqua (dati/rose.js, ratingLista): i 7 della formazione nei loro posti, poi la panchina
const valutazione=t=>ratingLista([...t.players.map(p=>p.scheda),...t.rosa.filter(g=>!t.players.some(p=>p.scheda===g))]);
function salvaLista(cod,ids){
  liste[cod]=ids;
  if(torneoAttivo&&torneoAttivo.nazionale===cod){ torneoAttivo.lista=ids; salvaTorneo(torneoAttivo); } else salva('pallanuoto-lista-'+cod,ids?ids.join(','):'');
}
function disegnaRosa(){
  const t=teams[0], R=t.rosa, inAcqua=t.players.map(p=>p.scheda);
  const riserve=R.filter(g=>!inAcqua.includes(g));
  const inTorneo=!!(convocati[t.codice]&&convocati[t.codice].length);
  const altri=candidati(t.codice).filter(g=>!R.includes(g)).sort((a,b)=>b.ovr-a.ovr);
  if(riservaScelta&&!riserve.includes(riservaScelta)) riservaScelta=null;
  const aiuto=postoScelto!==null?`Chi mettere come <b>${POSTI[postoScelto]}</b>?`
    :riservaScelta?`Chi mettere al posto di <b>${riservaScelta.nome}</b>?`
    :'Tocca un giocatore per cambiarlo.';
  $('rosa').innerHTML=`<p class="fm-aiuto fm-fonte">${inTorneo?'I tuoi convocati.':'I giocatori della nazionale.'} In partita ne vanno 14, i più forti per ruolo.</p><p class="fm-aiuto">${aiuto}</p>`+
    `<div class="fm-titolo">In acqua</div>`+inAcqua.map((g,i)=>`<button type="button" class="fig fm${postoScelto===i?' scelto':''}${g.campione?' camp':''}" data-posto="${i}"><i class="fm-posto">${POSTI[i]}</i>${scheda(g)}</button>`).join('')+
    `<div class="fm-titolo">Panchina</div>`+riserve.map(g=>{ const ok=postoScelto!==null&&(g.ruolo===0)===(postoScelto===0);
      return `<button type="button" class="fig ris${ok?' puo':''}${riservaScelta===g?' scelto':''}${g.campione?' camp':''}" data-riserva="${g.id}">${scheda(g)}</button>`; }).join('')+
    (altri.length?`<div class="fm-titolo">${inTorneo?'Altri convocati':'Altri disponibili'} (${altri.length})</div>`+altri.map(g=>{ const ok=riservaScelta&&(g.ruolo===0)===(riservaScelta.ruolo===0);
      return `<button type="button" class="fig ris altro${ok?' puo':''}${g.campione?' camp':''}" data-altro="${g.id}">${scheda(g,'',true)}</button>`; }).join(''):'')+
    `<button type="button" class="fm-ripristina" id="fmRipristina">Scelta automatica: i più forti per ruolo</button>`;
  // ROSE (v0.88, Ale: «possiamo caricare 3 rose diverse per ogni squadra e nella partita singola si può scegliere con quale si vuole
  // giocare, considerando che possono avere una valutazione complessiva diversa»): tutti i disponibili o i convocati di un torneo del
  // database, ognuna con la sua valutazione (dati/rose.js, ratingLista); nei tornei valgono i convocati scelti
  if(!inTorneo){
    const chiave=L=>L.map(g=>g.id).sort().join(','), ora=chiave(R);
    const voci=[{ chiave:'tutti', nome:'Tutti i disponibili', L:listaPartita(tutti(t.codice)) },
      ...roseTornei(t.codice).map(r=>({ chiave:r.chiave, nome:r.nome, L:listaPartita(r.giocatori) }))];
    $('rosa').insertAdjacentHTML('afterbegin',`<div class="fm-rose"><span class="fm-rose-t">Rosa · valutazione della squadra <b>${valutazione(t)}</b></span>`+
      voci.map(v=>`<button type="button" class="fm-rosa${chiave(v.L)===ora?' on':''}" data-rosa="${v.chiave}">${v.nome} <b>${ratingLista(v.L)}</b></button>`).join('')+`</div>`);
    $('rosa').querySelectorAll('[data-rosa]').forEach(b=>b.onclick=()=>{ const v=voci.find(x=>x.chiave===b.dataset.rosa); if(!v) return;
      delete formazioni[t.codice]; salva('pallanuoto-formazione3-'+t.codice,''); salvaLista(t.codice,v.chiave==='tutti'?null:v.L.map(g=>g.id));
      postoScelto=null; riservaScelta=null; applicaSquadre(scelta[0],scelta[1]); aggiornaTabellone(); disegnaRosa(); disegnaSquadre(); });
  }
  const ridisegna=()=>{ applicaSquadre(scelta[0],scelta[1]); aggiornaTabellone(); disegnaRosa(); disegnaSquadre(); };
  const salvaF=F=>{ formazioni[t.codice]=F; salva('pallanuoto-formazione3-'+t.codice,F.join(',')); postoScelto=null; riservaScelta=null; ridisegna(); };
  const attuale=()=>t.players.map(p=>p.scheda.id);
  $('rosa').querySelectorAll('[data-posto]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.posto; riservaScelta=null;
    if(postoScelto===null||postoScelto===i){ postoScelto=postoScelto===i?null:i; disegnaRosa(); return; }
    const F=attuale(); [F[postoScelto],F[i]]=[F[i],F[postoScelto]];          // scambio tra due posti (il portiere resta portiere)
    if(formazioneValida(R,F)) salvaF(F); else { postoScelto=i; disegnaRosa(); } });
  $('rosa').querySelectorAll('[data-riserva]').forEach(b=>b.onclick=()=>{ const g=R.find(x=>x.id===b.dataset.riserva); if(!g) return;
    if(postoScelto!==null){ const F=attuale(); F[postoScelto]=g.id; if(formazioneValida(R,F)) salvaF(F); return; }
    riservaScelta=riservaScelta===g?null:g; disegnaRosa(); });
  $('rosa').querySelectorAll('[data-altro]').forEach(b=>b.onclick=()=>{ const g=altri.find(x=>x.id===b.dataset.altro); if(!g||!riservaScelta) return;
    if((g.ruolo===0)!==(riservaScelta.ruolo===0)) return;      // un portiere solo con un portiere: in lista restano 2 portieri
    salvaLista(t.codice,R.map(x=>x===riservaScelta?g.id:x.id)); riservaScelta=null; postoScelto=null; ridisegna(); });
  $('fmRipristina').onclick=()=>{ delete formazioni[t.codice]; salva('pallanuoto-formazione3-'+t.codice,''); salvaLista(t.codice,null); postoScelto=null; riservaScelta=null; ridisegna(); };
}
// formazioni e liste ricordate dalle volte precedenti (v0.86: per id; la vecchia chiave per numero non vale più)
// v1.52: anche i club, ora scelti nella partita singola
for(const q of [...squadre,...club]){ const v=leggi('pallanuoto-formazione3-'+q.codice); if(v) formazioni[q.codice]=v.split(',');
  const l=leggi('pallanuoto-lista-'+q.codice); if(l) liste[q.codice]=l.split(','); }
const sq=c=>squadra(c);      // v1.46: nazionali e club
export function scegliSquadre(a,b){
  if(a===b) b=squadre.find(q=>q.codice!==a).codice;
  scelta[0]=a; scelta[1]=b; applicaSquadre(a,b); aggiornaTabellone(); disegnaRosa(); disegnaSquadre();
  if(eClub(a)===eClub(b)) ultimaCoppia[eClub(a)?'club':'nazionali']=[a,b];
  salva('pallanuoto-squadre',a+','+b);
}
// v1.52 (Ale): la partita singola ha tre sezioni, Nazionali, Champions League e Serie A1; l'elenco mostra quella scelta e resta
// tale passando da una squadra all'altra. Nazionali e club non si incontrano: scegliendo un club contro una nazionale (o il
// contrario) anche l'altra squadra cambia: torna l'ultima scelta di quel tipo o, la prima volta, la prima squadra della sezione.
const SEZIONI_SQ={ nazionali:()=>squadre.map(q=>q.codice), champions:()=>COMPETIZIONI.champions.codici, a1:()=>COMPETIZIONI.a1.codici };
let sezioneSq='nazionali';
const ultimaCoppia={ nazionali:null, club:null };
const codiciSezione=k=>SEZIONI_SQ[k]().filter(c=>sq(c));
// v1.58 (Ale: «metterei le squadre in ordine alfabetico e non in base alla valutazione»): a schermo vale l'ordine di quello che si
// legge, la sigla nella striscia (anche per le frecce) e il nome nelle schede dei tornei. Gli elenchi per forza restano ai sorteggi
const perSigla=k=>codiciSezione(k).sort((a,b)=>a.localeCompare(b,'it'));
const perNome=codici=>codici.filter(c=>sq(c)).sort((a,b)=>sq(a).nome.localeCompare(sq(b).nome,'it'));
// la striscia porta in vista la squadra scelta, con quella accanto, se è fuori dal bordo
function mostraScelta(){
  const e=$('elencoSq'), b=e.querySelector('.on'); if(!b||!e.clientWidth) return;
  const R=e.getBoundingClientRect(), r=b.getBoundingClientRect(), lato=r.width+12;
  if(r.left<R.left) e.scrollLeft-=R.left-r.left+lato; else if(r.right>R.right) e.scrollLeft+=r.right-R.right+lato;
}
const sezioneDi=(codice,preferita=sezioneSq)=>codiciSezione(preferita).includes(codice)?preferita
  :Object.keys(SEZIONI_SQ).find(k=>codiciSezione(k).includes(codice))||'nazionali';
function apriSezioneSquadre(){ sezioneSq=sezioneDi(scelta[lato]); disegnaSquadre(); }
// scegliere per un lato la squadra già presa dall'altro scambia le due
function metti(l,codice){
  if(!(game.state==='menu'||game.state==='over')) return;
  if(codice===scelta[1-l]) return scegliSquadre(scelta[1],scelta[0]);      // già presa dall'altra parte: si scambiano
  let altra=scelta[1-l];
  if(eClub(codice)!==eClub(altra)){
    const prima=ultimaCoppia[eClub(codice)?'club':'nazionali']?.[1-l];
    altra=prima&&prima!==codice&&sq(prima)?prima:codiciSezione(sezioneDi(codice)).find(c=>c!==codice);
  }
  scegliSquadre(l===0?codice:altra,l===1?codice:altra);
}
function disegnaSquadre(){
  document.querySelectorAll('.card-sq').forEach(c=>{
    const l=+c.dataset.lato, q=sq(scelta[l]);
    c.classList.toggle('on',l===lato);
    c.querySelector('.cs-band').innerHTML=bandiera(q.codice,'band grande',true);
    c.querySelector('.cs-nome').textContent=q.nome;
    // v0.88 (Ale: «le valutazioni delle squadre dipendono dai giocatori che le compongono»): il Rating viene dai 14 della partita,
    // come scendono in acqua (formazione scelta compresa)
    c.querySelector('.cs-rating').innerHTML=`Rating <b>${valutazione(teams[l])}</b>`;
  });
  const a=sq(scelta[0]), b=sq(scelta[1]), ra=valutazione(teams[0]), rb=valutazione(teams[1]), d=ra-rb;
  // la barra allarga lo scarto (le valutazioni dei giocatori stanno tra 60 e 90): 1 punto di differenza = 4% della barra
  $('confronto').innerHTML=`<span class="cf-sig">${a.codice}</span><div class="cf-barra"><i style="width:${Math.max(8,Math.min(92,50+d*4))}%"></i></div><span class="cf-sig">${b.codice}</span>`+
    `<span class="cf-testo">${Math.abs(d)<=1?'Partita equilibrata':(d>0?a.nome:b.nome)+' favorita'+(Math.abs(d)>=6?' di molto':'')}</span>`;
  $('sezioniSq').querySelectorAll('[data-sezione]').forEach(b=>{ const on=b.dataset.sezione===sezioneSq; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); });
  $('elencoSq').innerHTML=perSigla(sezioneSq).map(sq).map(q=>`<button type="button" class="es${q.codice===scelta[lato]?' on':''}${q.codice===scelta[1-lato]?' altra':''}" data-sq="${q.codice}" title="${q.nome}">${bandiera(q.codice,'band',true)}<span>${q.codice}</span></button>`).join('');
  mostraScelta();
}
document.querySelectorAll('.card-sq').forEach(c=>{
  c.addEventListener('click',e=>{ const l=+c.dataset.lato;
    const f=e.target.closest('[data-scorri]');
    // le frecce scorrono la sezione della squadra di quel lato
    if(f) return scorri(l,+f.dataset.scorri);
    lato=l; disegnaSquadre(); });
  // v1.58: il dito passato di lato sul riquadro cambia squadra come le frecce (in verticale la pagina scorre come sempre)
  let da=null;
  c.addEventListener('touchstart',e=>{ const t=e.touches[0]; da=e.touches.length===1?[t.clientX,t.clientY]:null; },{passive:true});
  c.addEventListener('touchcancel',()=>{ da=null; });
  c.addEventListener('touchend',e=>{ if(!da) return; const t=e.changedTouches[0], dx=t.clientX-da[0], dy=t.clientY-da[1]; da=null;
    if(Math.abs(dx)>=36&&Math.abs(dx)>1.5*Math.abs(dy)) scorri(+c.dataset.lato,dx<0?1:-1); });
});
// la squadra dopo (1) o prima (-1) nella sezione, saltando quella dell'altro lato
function scorri(l,verso){
  const L=perSigla(sezioneDi(scelta[l])), n=L.length; let j=(L.indexOf(scelta[l])+verso+n)%n;
  if(L[j]===scelta[1-l]) j=(j+verso+n)%n;
  lato=l; sezioneSq=sezioneDi(scelta[l]); metti(l,L[j]);
}
$('elencoSq').addEventListener('click',e=>{ const b=e.target.closest('[data-sq]'); if(b) metti(lato,b.dataset.sq); });
$('sezioniSq').addEventListener('click',e=>{ const b=e.target.closest('[data-sezione]'); if(!b) return; sezioneSq=b.dataset.sezione; $('elencoSq').scrollLeft=0; disegnaSquadre(); });
// dopo lo scambio la striscia passa alla sezione della squadra che ora sta nel riquadro acceso (v1.58)
$('scambia').onclick=()=>{ if(!(game.state==='menu'||game.state==='over')) return; sezioneSq=sezioneDi(scelta[1-lato]); scegliSquadre(scelta[1],scelta[0]); };
{ let a='ITA', b='HUN'; const v=(leggi('pallanuoto-squadre')||'').split(','); if(v.length===2&&sq(v[0])&&sq(v[1])) [a,b]=v; scegliSquadre(a,b); }

// ---------- campagne: uno slot indipendente per competizione ----------
const CHIAVE_TORNEO='pallanuoto-torneo-', CHIAVE_BACHECA='pallanuoto-bacheca';
const campagne={};
let ultimePagelle=null;      // { voti, mio } dell'ultima partita finita (v1.67)
let sezioneBacheca=null;     // 'trofei' o 'record' (v1.69); null = quella che ha qualcosa da mostrare
let ultimaCarriera=false, tipoScelto='mondiali', nazionaleScelta='ITA', torneoAttivo=null, partitaTorneo=null, fineTimer=null, cerimoniaTimer=null, memoriaDisponibile=true;
function leggiJSON(k){ try{ return JSON.parse(leggi(k)); }catch(e){ return null; } }
function salvaJSON(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ memoriaDisponibile=false; return false; } }
for(const tipo of Object.keys(COMPETIZIONI)){
  const t=leggiJSON(CHIAVE_TORNEO+tipo);
  if(t&&t.tipo===tipo&&sq(t.nazionale)&&Array.isArray(t.partite)&&t.gruppi) campagne[tipo]=t;
}
let bacheca=leggiJSON(CHIAVE_BACHECA); if(!Array.isArray(bacheca)) bacheca=[];
const nome=c=>sq(c)?.nome||c;
const finito=t=>['campione','concluso','eliminato'].includes(t.stato);
const faseNome=nomeFase;
const sfida=m=>`${nome(m.casa)} – ${nome(m.ospite)}`;
const risultato=m=>m.golCasa==null?'Da giocare':`${m.golCasa} – ${m.golOspite}${m.rigoriCasa!=null?` (${m.rigoriCasa}–${m.rigoriOspite} dcr)`:''}`;
const esitoTorneo=t=>t.medaglia==='oro'?'Campioni!':COMPETIZIONI[t.tipo]?.club?`${t.piazzamento||'—'}° posto`:t.medaglia==='argento'?'Medaglia d’argento':t.medaglia==='bronzo'?'Medaglia di bronzo':`${t.piazzamento||'—'}° posto`;
function salvaTorneo(t){ campagne[t.tipo]=t; salvaJSON(CHIAVE_TORNEO+t.tipo,t); }
function prossimaSalvata(t){ const m=prossimaPartita(t); salvaTorneo(t); return m; }
// Le coppe sono disegni originali del gioco, non riproduzioni dei trofei ufficiali.
let coppeDisegnate=0;
function coppa(tipo,medaglia='oro'){
  const colore=medaglia==='argento'?'#d5e4ed':medaglia==='bronzo'?'#d59a60':'#f5ce6b';
  if(medaglia!=='oro') return `<svg class="trofeo-svg medaglia-svg ${tipo}" viewBox="0 0 120 150" role="img" aria-label="Medaglia di ${medaglia} ${COMPETIZIONI[tipo].nome}"><path d="M26 8h23l22 57-18 14z" fill="#4dc7d1"/><path d="M71 8h23L67 79 49 65z" fill="#12627c"/><circle cx="60" cy="98" r="35" fill="${colore}" stroke="#fff2c0" stroke-width="2"/><circle cx="60" cy="98" r="28" fill="none" stroke="#384651" stroke-opacity=".35"/><text x="60" y="111" fill="#263440" font-size="42" font-weight="900" font-family="system-ui" text-anchor="middle">${medaglia==='argento'?'2':'3'}</text><path d="M41 121q19-13 38 0" fill="none" stroke="#fff2c0" stroke-width="2"/></svg>`;
  const gradiente=`metallo-${tipo}-${++coppeDisegnate}`;
  return `<svg class="trofeo-svg ${tipo}" viewBox="0 0 120 150" role="img" aria-label="Coppa ${COMPETIZIONI[tipo].nome}"><defs><linearGradient id="${gradiente}" x2="1" y2=".6"><stop stop-color="#fff4c1"/><stop offset=".45" stop-color="${colore}"/><stop offset="1" stop-color="#a66c23"/></linearGradient></defs><g fill="url(#${gradiente})" stroke="${colore}" stroke-width="2">${tipo==='mondiali'?'<circle cx="60" cy="35" r="25"/><path d="M37 67q23-18 46 0l-11 39H48z"/><path d="M32 30q28 15 56 0M37 48q23-14 46 0" fill="none"/><path d="M60 10q-17 25 0 50q17-25 0-50" fill="none"/>':'<path d="M38 19h44l-6 44q-2 16-16 23q-14-7-16-23z"/><path d="M39 28H23q-4 37 25 39M81 28h16q4 37-25 39" fill="none" stroke-width="7"/><path d="M54 83h12v24H54z"/>'}<path d="M45 108h30l8 14H37z"/><path d="M31 126h58v12H31z"/></g><path d="M40 91q10-9 20 0t20 0" stroke="#59e3e2" stroke-width="4" fill="none"/></svg>`;
}
function disegnaHome(){
  const salvate=Object.values(campagne).filter(t=>!finito(t));
  // v1.52: in verticale, con tre o quattro tornei salvati, la home si compatta (stile.css) per restare nello schermo
  $('vHome').dataset.salvati=String(salvate.length);
  $('continuaTornei').innerHTML=salvate.map(t=>{
    const m=t.partite.find(p=>p.golCasa==null&&(p.casa===t.nazionale||p.ospite===t.nazionale));
    return `<button type="button" class="continua-torneo" data-continua="${t.tipo}"><span>${bandiera(t.nazionale)}</span><span><small><span class="continua-parola">CONTINUA </span>${COMPETIZIONI[t.tipo].nome.toUpperCase()}</small><b>${nome(t.nazionale)}</b><em>${faseNome(t.fase)}${m?` · ${nome(m.casa===t.nazionale?m.ospite:m.casa)}`:''}</em></span><i>›</i></button>`;
  }).join('');
  $('numeroTrofei').textContent=bacheca.filter(t=>t.medaglia).length;
}
function disegnaNazionali(){
  const c=COMPETIZIONI[tipoScelto], attuale=campagne[tipoScelto];
  $('nazionaleTitolo').textContent=c.nome;
  // v1.46: per i club la stessa schermata sceglie la squadra e avvia la stagione (calendario e gironi veri)
  $('nazionaleSopra').textContent=c.club?'UN CLUB. TUTTA LA STAGIONE.':'UNA NAZIONALE. TUTTO IL TORNEO.';
  $('sorteggiaTorneo').querySelector('b').textContent=c.club?'Inizia la stagione':'Sorteggia i gironi';
  $('sorteggiaTorneo').querySelector('small').textContent=c.club?'Calendario e risultati saranno salvati':'Le scelte e il sorteggio saranno salvati';
  $('formulaTorneo').textContent=tipoScelto==='a1'?'14 club · andata e ritorno, niente pareggi: rigori con 2 punti a chi vince e 1 a chi perde. Le prime 8 ai play-off scudetto: quarti e semifinali al meglio delle 3 gare, finale al meglio delle 5.'
    :tipoScelto==='champions'?'16 club in quattro gironi veri, andata e ritorno. Le prime due ai gironi dei quarti, poi la Final Four.'
    :tipoScelto==='mondiali'?'24 nazionali disponibili · 16 al torneo. Quattro gironi: le prime ai quarti, seconde e terze agli spareggi.':'16 nazionali · quattro gironi. Le prime tre alla seconda fase, poi semifinali e finali.';
  $('nazionaliTorneo').innerHTML=perNome(c.codici).map(cod=>`<button type="button" class="nazionale-card${cod===nazionaleScelta?' on':''}" data-nazionale="${cod}" aria-pressed="${cod===nazionaleScelta}">${bandiera(cod,'band',true)}<span><b>${nome(cod)}</b><small>${c.club?sq(cod).citta:cod} · ${sq(cod).forza} OVR</small></span></button>`).join('');
  $('nazionaleScelta').textContent=`Giocherai con ${nome(nazionaleScelta)}. Le altre partite sono simulate.`;
  $('slotEsistente').innerHTML=attuale?`<div class="slot-esistente"><span>${finito(attuale)?'Ultimo torneo':'Torneo salvato'}: <b>${nome(attuale.nazionale)}</b> · ${finito(attuale)?esitoTorneo(attuale):faseNome(attuale.fase)}</span><button type="button" data-continua="${tipoScelto}">${finito(attuale)?'Rivedi':'Continua'} ›</button></div>`:'';
}
export function creaCampagna(tipo,nazionale,seme){
  if(!COMPETIZIONI[tipo]?.codici.includes(nazionale)||!sq(nazionale)) throw new Error('Nazionale non disponibile per questa competizione');
  const semeNuovo=()=>globalThis.crypto?.getRandomValues?crypto.getRandomValues(new Uint32Array(1))[0]:Date.now();
  const t=creaTorneo(tipo,nazionale,seme??semeNuovo());
  t.id=`${tipo}-${Date.now()}-${t.seed}`; t.impostazioni={durata:$('selLen').value,difficolta:$('selDiff').value,arbitro:$('selArb').value};
  t.convocati=convocatiAutomatici(nazionale); t.lista=null;      // v0.86: i 15 convocati, da cambiare prima della prima partita
  torneoAttivo=t; partitaTorneo=null; game.state='menu'; game.torneoMatch=null;
  salvaTorneo(t); apriMenu('torneo'); return t;
}
export function continuaTorneo(tipo){
  const t=campagne[tipo]; if(!t) return;
  torneoAttivo=t; partitaTorneo=null; game.state='menu'; game.torneoMatch=null;
  if(t.impostazioni){ imposta('len',t.impostazioni.durata); imposta('diff',t.impostazioni.difficolta); imposta('arb',t.impostazioni.arbitro); }
  apriMenu('torneo');
}
export function esportaSalvataggi(){ return JSON.parse(JSON.stringify({campagne,bacheca})); }
function disegnaTorneo(){
  const t=torneoAttivo; if(!t) return;
  const m=finito(t)?null:prossimaSalvata(t), finale=finito(t);
  $('torneoTitolo').textContent=COMPETIZIONI[t.tipo].nome;
  $('torneoFase').textContent=finale?'TORNEO CONCLUSO':faseNome(t.fase).toUpperCase();
  $('torneoNazionale').innerHTML=`${bandiera(t.nazionale)} ${nome(t.nazionale)}`;
  $('torneoCoppa').innerHTML=coppa(t.tipo,t.medaglia||'oro');
  $('torneoProssima').innerHTML=m?`<div><p class="soprattitolo">${faseNome(m.fase)}${m.girone&&m.girone!=='A1'?` · GIRONE ${m.girone}`:''}${m.turno?(m.serie?` · GARA ${m.turno}`:` · GIORNATA ${m.turno}`):''}</p><h2>${bandiera(m.casa)}<span>${nome(m.casa)}</span><i>VS</i><span>${nome(m.ospite)}</span>${bandiera(m.ospite)}</h2></div><span class="tag-tu">TU: ${t.nazionale}</span>`:`<div><p class="soprattitolo">${esitoTorneo(t)}</p><h2>${t.medaglia==='oro'?'IL MONDO È TUO.':t.medaglia?'UN POSTO SUL PODIO.':'IL PERCORSO SI FERMA QUI.'}</h2><p class="testo-tenue">Campione: ${nome(t.campione||t.nazionale)} · ${t.piazzamento||'—'}° posto con ${nome(t.nazionale)}</p></div>`;
  $('torneoGioca').hidden=!m;
  $('simulaBronzo').hidden=!m||m.fase!=='bronzo';
  if(!t.convocati) t.convocati=convocatiAutomatici(t.nazionale);      // tornei salvati prima della v0.86
  { const P=tutti(t.nazionale), C=P.filter(g=>t.convocati.includes(g.id)), cambiabili=!giocataDalla(t);
    $('torneoConvocati').innerHTML=`<span>Convocati: <b>${C.length}</b> · ${C.filter(g=>g.ruolo===0).length} portieri</span><button type="button" id="torneoConvocatiApri">${cambiabili?'Scegli i convocati':'Vedi i convocati'}</button><small>${cambiabili?`Prima della prima partita scegli i ${CONVOCATI.totale} tra tutti i ${P.length} disponibili della nazionale; poi a ogni partita ne vanno in lista 14.`:'La convocazione vale per tutto il torneo: a ogni partita ne vanno in lista 14.'}</small>`;
    $('torneoConvocatiApri').onclick=()=>vai('convocazione'); }
  $('torneoNota').textContent=memoriaDisponibile?(finale?'Percorso registrato nella bacheca.':t.eliminatoDalTitolo?'Resta una medaglia: gioca o simula la finale per il bronzo.':'Sorteggio e risultati salvati automaticamente dopo ogni gara.'): 'La memoria del browser non è disponibile: i progressi restano solo in questa sessione.';
  const fasi=t.tipo==='a1'?['campionato','playoff_quarti','playoff_semifinali','playoff_finale']:t.tipo==='champions'?['gironi','quarti_gironi','semifinali','finale']:t.tipo==='mondiali'?['gironi','spareggi','quarti','semifinali','finale']:['gironi','seconda_fase','semifinali','finale'];
  $('torneoPercorso').innerHTML=fasi.map(f=>`<div class="tappa${t.fase===f?' attuale':''}"><b>${faseNome(f)}</b><small>${t.partite.filter(p=>p.fase===f&&(p.casa===t.nazionale||p.ospite===t.nazionale)&&p.golCasa!=null).length} gare completate</small></div>`).join('');
  $('torneoGruppi').innerHTML=Object.entries(t.gruppi).map(([g,codici])=>{
    const righe=classificaGirone(t,g);
    return `<article class="girone${codici.includes(t.nazionale)?' tuo-girone':''}"><h4>${g==='A1'?'CLASSIFICA':`GIRONE ${g}`}${codici.includes(t.nazionale)?`<span>${COMPETIZIONI[t.tipo].club?'LA TUA SQUADRA':'LA TUA NAZIONALE'}</span>`:''}</h4><table><thead><tr><th scope="col">${COMPETIZIONI[t.tipo].club?'Squadra':'Nazionale'}</th><th scope="col">G</th><th scope="col">DR</th><th scope="col">PT</th></tr></thead><tbody>${righe.map((r,i)=>`<tr class="${r.codice===t.nazionale?'riga-tu':''}"><th scope="row"><span>${i+1}</span>${bandiera(r.codice)} ${nome(r.codice)}</th><td>${r.giocate}</td><td>${r.differenzaReti>0?'+':''}${r.differenzaReti}</td><td><b>${r.punti}</b></td></tr>`).join('')}</tbody></table></article>`;
  }).join('');
  const partite=t.partite, fasiPresenti=[...new Set(partite.map(p=>p.fase))];
  $('torneoCalendario').innerHTML=fasiPresenti.map(f=>`<details class="calendario-fase"${f===t.fase||finale?' open':''}><summary>${faseNome(f)} <span>${partite.filter(p=>p.fase===f&&p.golCasa!=null).length}/${partite.filter(p=>p.fase===f).length}</span></summary>${partite.filter(p=>p.fase===f).map(p=>`<div class="calendario-riga${p.casa===t.nazionale||p.ospite===t.nazionale?' tua-partita':''}"><span><small>${p.girone?`Girone ${p.girone} · `:''}${p.turno?`Giornata ${p.turno}`:faseNome(p.fase)}</small>${sfida(p)}</span><b>${risultato(p)}</b></div>`).join('')}</details>`).join('');
  if(finale) archiviaTorneo(t);
}
function preparaGaraTorneo(){
  if(!torneoAttivo||finito(torneoAttivo)) return;
  annullaGaraCarriera();
  const m=prossimaSalvata(torneoAttivo); if(!m) return;
  partitaTorneo=m; game.state='menu';
  if(!torneoAttivo.convocati) torneoAttivo.convocati=convocatiAutomatici(torneoAttivo.nazionale);
  convocati[torneoAttivo.nazionale]=torneoAttivo.convocati; liste[torneoAttivo.nazionale]=torneoAttivo.lista||null;
  scegliSquadre(torneoAttivo.nazionale,m.casa===torneoAttivo.nazionale?m.ospite:m.casa);
  document.querySelector('#vImpostazioni h2').textContent=`${COMPETIZIONI[torneoAttivo.tipo].nome} · ${faseNome(m.fase)}`;
  vai('impostazioni');
}
function preparaSingola(){
  annullaGaraCarriera(); ultimaCarriera=false;
  torneoAttivo=null; partitaTorneo=null; game.torneoMatch=null; game.torneo=false; game.state='menu';
  // v0.86: in partita veloce tutti i disponibili, e le liste scelte per la partita veloce
  for(const k of Object.keys(convocati)) delete convocati[k];
  for(const q of squadre){ const l=leggi('pallanuoto-lista-'+q.codice); liste[q.codice]=l?l.split(','):null; }
  scegliSquadre(scelta[0],scelta[1]);
  document.querySelector('#vImpostazioni h2').textContent='Impostazioni partita';
}
// v1.69: la rivincita è una partita singola contro la squadra che ti ha battuto, con la squadra di allora
function preparaRivincita(mia,avversaria){
  if(!sq(mia)||!sq(avversaria)) return;
  preparaSingola(); scegliSquadre(mia,avversaria);
  document.querySelector('#vImpostazioni h2').textContent=`Rivincita con ${nome(avversaria)}`; vai('impostazioni');
}
// CONVOCAZIONE DEL TORNEO (v0.86, Ale: «mettimi tutti e poi scelgo io all'inizio della competizione chi convocare»). Regole World
// Aquatics del 18 febbraio 2026 (parte sei, appendice: 15 giocatori ai Mondiali, 14 in lista più una riserva); agli Europei 2026 le
// nazionali ne hanno convocati 15. Il gioco propone i 15 più forti per ruolo (dati/rose.js, listaPartita); si cambiano fino alla prima
// partita della propria nazionale; i portieri da 2 a 3.
const CONVOCATI={ totale:15, portieriMin:2, portieriMax:3 };
function convocatiAutomatici(cod){ return listaPartita(tutti(cod),CONVOCATI.totale).map(g=>g.id); }
const giocataDalla=t=>t.partite.some(p=>p.golCasa!=null&&(p.casa===t.nazionale||p.ospite===t.nazionale));
let bozzaConvocati=null;
function disegnaConvocazione(){
  const t=torneoAttivo; if(!t) return;
  if(!t.convocati) t.convocati=convocatiAutomatici(t.nazionale);
  const P=tutti(t.nazionale), cambiabili=!giocataDalla(t);
  if(!bozzaConvocati||bozzaConvocati.torneo!==t.id) bozzaConvocati={ torneo:t.id, ids:new Set(t.convocati) };
  const C=bozzaConvocati.ids, gk=P.filter(g=>g.ruolo===0&&C.has(g.id)).length;
  const ok=C.size===CONVOCATI.totale&&gk>=CONVOCATI.portieriMin&&gk<=CONVOCATI.portieriMax;
  $('convTesto').textContent=`${nome(t.nazionale)} · ${COMPETIZIONI[t.tipo].nome}: scegline ${CONVOCATI.totale}, con ${CONVOCATI.portieriMin} o ${CONVOCATI.portieriMax} portieri.${cambiabili?'':' Il torneo è cominciato: non si cambia più.'}`;
  $('convContatore').textContent=`${C.size} convocati su ${CONVOCATI.totale} · ${gk} portieri${ok?'':C.size>CONVOCATI.totale?' · troppi':''}`;
  const gruppi=[['Portieri',[0]],['Centroboa',[1]],['Difensori e punto',[6]],['Ali',[2,3]],['Mezzi',[4,5]]];
  $('convLista').innerHTML=gruppi.map(([titolo,ruoli])=>{ const G=P.filter(g=>ruoli.includes(g.ruolo)).sort((a,b)=>b.ovr-a.ovr);
    return G.length?`<div class="fm-titolo">${titolo} (${G.filter(g=>C.has(g.id)).length} su ${G.length})</div>`+G.map(g=>`<button type="button" class="fig${C.has(g.id)?' on':''}${g.campione?' camp':''}" data-conv="${g.id}" aria-pressed="${C.has(g.id)}"${cambiabili?'':' disabled'}>${scheda(g,'',true)}<small class="fm-dati">${(g.convocazioni||[]).map(e=>NOMI_EVENTI[e]||e).join(' · ')}</small></button>`).join(''):''; }).join('');
  $('convLista').querySelectorAll('[data-conv]').forEach(b=>b.onclick=()=>{ if(!cambiabili) return; const id=b.dataset.conv, g=P.find(x=>x.id===id);
    if(C.has(id)) C.delete(id);
    else if(C.size<CONVOCATI.totale&&!(g.ruolo===0&&gk>=CONVOCATI.portieriMax)) C.add(id);
    disegnaConvocazione(); });
  $('convConferma').disabled=!ok||!cambiabili;
  $('convAuto').disabled=!cambiabili;
}
const NOMI_EVENTI={ wch2025:'Mondiali 2025', euro2026:'Europei 2026', wc2026_div1:'Coppa del Mondo 2026', wc2026_div2:'Coppa del Mondo 2026', wc2026_finals:'Coppa del Mondo 2026, finali' };
$('convConferma').onclick=()=>{ const t=torneoAttivo; if(!t||!bozzaConvocati) return; t.convocati=[...bozzaConvocati.ids]; t.lista=null; bozzaConvocati=null; salvaTorneo(t); vai('torneo'); };
$('convAuto').onclick=()=>{ const t=torneoAttivo; if(!t) return; bozzaConvocati={ torneo:t.id, ids:new Set(convocatiAutomatici(t.nazionale)) }; disegnaConvocazione(); };
function archiviaTorneo(t){
  if(!finito(t)) return;
  const id=t.id||`${t.tipo}-${t.seed}`; if(bacheca.some(v=>v.id===id)) return;
  bacheca.unshift({id,tipo:t.tipo,nazionale:t.nazionale,piazzamento:t.piazzamento,medaglia:t.medaglia,campione:t.campione,data:new Date().toISOString(),percorso:t.partite.filter(p=>p.golCasa!=null&&(p.casa===t.nazionale||p.ospite===t.nazionale)).map(p=>({...p}))});
  salvaJSON(CHIAVE_BACHECA,bacheca);
}
function disegnaBacheca(){
  const sezione=sezioneBacheca||(bacheca.length||!recordAttuali().gare?'trofei':'record'), suRecord=sezione==='record';
  document.querySelectorAll('#sezioniBacheca [data-bacheca]').forEach(b=>{ const on=b.dataset.bacheca===sezione; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); });
  $('bachecaSopra').textContent=suRecord?'PARTITA DOPO PARTITA.':'OGNI PERCORSO RESTA.'; $('bachecaTitolo').textContent=suRecord?'I TUOI RECORD.':'IL TUO PALMARÈS.';
  $('bachecaTrofei').hidden=suRecord; $('bachecaRecord').hidden=!suRecord;
  if(suRecord){ disegnaRecord($('bachecaRecord'),nome); return; }
  $('bachecaTrofei').innerHTML=bacheca.length?bacheca.map(t=>`<article class="bacheca-trofeo ${t.medaglia||'senza-medaglia'}"><div class="premio-bacheca">${t.medaglia?coppa(t.tipo,t.medaglia):'<span class="piazzamento-bacheca">'+t.piazzamento+'°</span>'}</div><div><p class="soprattitolo">${COMPETIZIONI[t.tipo].nome} · ${new Date(t.data).toLocaleDateString('it-IT')}</p><h2>${bandiera(t.nazionale)}${nome(t.nazionale)}</h2><p class="premio-nome">${esitoTorneo(t)}</p><details><summary>Il percorso · ${t.percorso.length} partite</summary>${t.percorso.map(p=>`<div class="calendario-riga"><span><small>${faseNome(p.fase)}</small>${sfida(p)}</span><b>${risultato(p)}</b></div>`).join('')}</details></div></article>`).join(''):`<div class="bacheca-vuota">${coppa('mondiali')}<h2>La prima coppa ti aspetta.</h2><p>Completa un torneo per conservare qui nazionale, risultati e medaglie.</p><button type="button" class="azione-secondaria" data-apri-mondiali>Gioca i Mondiali ›</button></div>`;
}
document.querySelectorAll('[data-competizione]').forEach(b=>b.onclick=()=>{ tipoScelto=b.dataset.competizione; const C=COMPETIZIONI[tipoScelto].codici; nazionaleScelta=C.includes(scelta[0])?scelta[0]:C.includes('ITA')?'ITA':C.includes('PRO')?'PRO':C[0]; vai('nazionale'); });
$('menu').addEventListener('click',e=>{
  const continua=e.target.closest('[data-continua]'); if(continua) continuaTorneo(continua.dataset.continua);
  const nazionale=e.target.closest('[data-nazionale]'); if(nazionale){ nazionaleScelta=nazionale.dataset.nazionale; disegnaNazionali(); }
  // v1.69: sezioni della Bacheca, novità della schermata finale, rivincita contro chi ti ha battuto
  const sezione=e.target.closest('[data-bacheca]'); if(sezione){ sezioneBacheca=sezione.dataset.bacheca; disegnaBacheca(); }
  if(e.target.closest('[data-record]')){ sezioneBacheca='record'; vai('bacheca'); }
  const prova=e.target.closest('.sf-sfida'); if(prova) allenati(prova.dataset.sfida);      // v1.71
  const rivincita=e.target.closest('[data-rivincita]'); if(rivincita) preparaRivincita(rivincita.dataset.mia,rivincita.dataset.rivincita);
  if(e.target.closest('[data-apri-mondiali]')){ tipoScelto='mondiali'; nazionaleScelta=COMPETIZIONI.mondiali.codici.includes(scelta[0])?scelta[0]:'ITA'; vai('nazionale'); }
});
$('sorteggiaTorneo').onclick=()=>{
  const precedente=campagne[tipoScelto];
  if(precedente&&!finito(precedente)&&!window.confirm(`Sostituire il torneo ${COMPETIZIONI[tipoScelto].nome} di ${nome(precedente.nazionale)}? I progressi di questa campagna saranno persi.`)) return;
  creaCampagna(tipoScelto,nazionaleScelta);
};
$('torneoGioca').onclick=preparaGaraTorneo;
$('simulaBronzo').onclick=()=>{ if(!torneoAttivo) return; simulaBronzo(torneoAttivo); salvaTorneo(torneoAttivo); archiviaTorneo(torneoAttivo); disegnaTorneo(); if(torneoAttivo.medaglia) avviaCerimonia(torneoAttivo,'torneo'); };
document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>{ chiudiAllenamento(); game.state='menu'; partitaTorneo=null; game.torneoMatch=null; annullaGaraCarriera(); apriMenu('home'); });

// ---------- avvio, pausa, fine ----------
function chiudiMenu(){ $('menu').style.display='none'; storia.length=0; chiudiProvaTasti(); }
function apriMenu(v){ $('menu').style.display='flex'; storia.length=0; vai(v,true); }
function annullaSchermateFinali(){ clearTimeout(fineTimer); clearInterval(cerimoniaTimer); fineTimer=null; cerimoniaTimer=null; }
function orizzontale(){ try{ const o=screen.orientation; if(o&&o.lock) o.lock('landscape').catch(()=>{}); }catch(e){ /* non supportato */ } }
$('goBtn').onclick=()=>{
  initAudio();
  orizzontale();
  if(game.state==='paused'){ game.state=game.prevState; chiudiMenu(); return; }
  newMatch();
};
$('riprendi').onclick=()=>$('goBtn').click();
$('riprendiTattiche').onclick=()=>$('goBtn').click();
$('rigioca').onclick=()=>{ if(ultimaCarriera){ apriMenu('carriera'); return; } if(torneoAttivo){ partitaTorneo=null; apriMenu('torneo'); }else $('goBtn').click(); };
export function togglePause(){
  if(saltaHighlights()) return;      // v1.59: Pausa durante gli highlights porta avanti, come Salta
  if(game.state==='menu'||game.state==='over') return;
  if(game.state==='paused'){ game.state=game.prevState; chiudiMenu(); return; }
  game.prevState=game.state; game.state='paused'; game.motivoPausa=null;
  preparaPausa(); apriMenu('pausa');
}
function preparaPausa(){
  const rigori=game.rigoriFinali;
  // v1.71: nel training center la pausa ha solo quello che serve
  $('vPausa').classList.toggle('in-sfida',!!game.sfida);
  $('esciPartita').textContent=game.sfida?'Esci dalla sfida':'Esci dalla gara e torna alla home';
  if(game.sfida){ const S=statoSfida(); $('pausaPunteggio').innerHTML=`<p class="soprattitolo">TRAINING CENTER</p><div class="pausa-squadre"><b>${S.nome}</b></div><p class="testo-tenue">${Math.max(1,S.tentativo)} di ${S.totale}</p>`; $('pausaSalvataggio').textContent='Uscendo, questa prova non conta per il record.'; return; }
  $('pausaPunteggio').innerHTML=`<p class="soprattitolo">${torneoAttivo?`${COMPETIZIONI[torneoAttivo.tipo].nome} · ${faseNome(partitaTorneo?.fase)}`:'PARTITA SINGOLA'}</p><div class="pausa-squadre">${bandiera(teams[0].codice)}<b>${teams[0].short} <strong>${teams[0].score} – ${teams[1].score}</strong> ${teams[1].short}</b>${bandiera(teams[1].codice)}</div><div class="pausa-cronometri"><span><small>${game.period}° TEMPO</small><b>${fmt(game.clock)}</b></span><span><small>POSSESSO ${game.possTeam?.short||'—'}</small><b>${game.possTeam?Math.ceil(game.shot)+' s':'—'}</b></span>${rigori?`<span><small>SERIE DI RIGORI</small><b>${rigori.gol[0]} – ${rigori.gol[1]}</b></span>`:''}</div>`;
  $('pausaSalvataggio').textContent=torneoAttivo?'I risultati delle gare concluse sono salvati. Uscendo, questa gara ripartirà dall’inizio.':'Uscendo perderai questa gara. Puoi riprenderla finché resti in pausa.';
}
// v1.17 (spunto C): dalla pillola della tattica in campo alla scheda Tattica, a gioco fermo; Indietro porta alla pausa
export function apriTatticaInCampo(){
  if(!['play','stop','countdown'].includes(game.state)) return;
  togglePause(); vai('tattiche');
}
// MENU TRA I TEMPI E AL TIME-OUT (v1.17, spunto D di Ale: «tra un tempo e l'altro creiamo un menu di pausa che ti fa vedere le
// statistiche della partita e che ti può permettere di fare dei cambi e cambiare la tattica. Lo stesso menu lo puoi far vedere quando
// chiami il time-out»). Si apre da solo a inizio tempo (il conto alla rovescia parte alla ripresa, con i cambi liberi) e poco dopo il
// fischio di ogni time-out, anche di quello del computer (in un time-out vero parlano tutti e due gli allenatori). Dalla pausa si
// apre con «Statistiche». Non si apre nelle partite del computer da solo (regole.js, menuTempiAttivo).
const TIMEOUT_MENU=1.7;      // secondi di gioco fermo che restano: si vedono prima il fischio e «Time-out»
export function apriMenuTempi(){
  const m=game.menuTempi; if(!m) return false;
  const pronto=m.tipo==='tempo'?game.state==='countdown':game.state==='stop'&&game.timer<=TIMEOUT_MENU;
  if(!pronto){ if(m.tipo==='tempo'||game.state!=='stop') game.menuTempi=null; return false; }
  game.menuTempi=null; game.prevState=game.state; game.state='paused'; game.motivoPausa=m;
  preparaPausa(); apriMenu('intervallo'); return true;
}
const RIGHE_STAT=[
  ['Tiri · in porta',(s)=>`${s.tiri} · ${s.inPorta}`],
  ['Parate',s=>s.parate],
  ['Superiorità · gol',s=>`${s.superiorita} · ${s.superioritaGol}`],
  ['Rigori · gol',s=>`${s.rigori} · ${s.rigoriGol}`],
  ['Espulsioni',s=>s.espulsioni],
  ['Palle rubate',s=>s.palleRubate],
  ['Time-out rimasti',(s,t)=>t.timeouts]
];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function marcatori(t){
  const schede=t.rosa||t.players.map(p=>p.scheda).filter(Boolean);
  const gol=schede.filter(g=>g.gol>0).sort((a,b)=>b.gol-a.gol||a.num-b.num);
  return gol.length?gol.map(g=>`<span>#${g.num} ${esc(g.nome||'')}${g.gol>1?` <b>${g.gol}</b>`:''}</span>`).join(''):'<span class="iv-nessuno">—</span>';
}
function disegnaIntervallo(){
  const m=game.motivoPausa, [a,b]=teams, [sa,sb]=stat.squadre;
  const titolo=m?.tipo==='tempo'?`Fine ${game.period-1}° tempo`:m?.tipo==='timeout'?`Time-out ${m.squadra.short}`:`${game.period}° tempo · ${fmt(game.clock)}`;
  $('intervalloTitolo').innerHTML=`<p class="soprattitolo">${esc(titolo.toUpperCase())}</p><div class="pausa-squadre">${bandiera(a.codice)}<b>${a.short} <strong>${a.score} – ${b.score}</strong> ${b.short}</b>${bandiera(b.codice)}</div>`;
  $('intervalloStat').innerHTML=`<table class="iv-tabella"><thead><tr><th>${a.short}</th><th></th><th>${b.short}</th></tr></thead><tbody>${
    RIGHE_STAT.map(([nome,f])=>`<tr><td>${f(sa,a)}</td><th scope="row">${nome}</th><td>${f(sb,b)}</td></tr>`).join('')
  }<tr class="iv-marcatori"><td>${marcatori(a)}</td><th scope="row">Marcatori</th><td>${marcatori(b)}</td></tr></tbody></table>`;
  $('riprendiIntervallo').querySelector('b').textContent=m?.tipo==='tempo'?`Inizia il ${game.period}° tempo`:'Riprendi';
  $('intervalloAltro').hidden=!m;
}
$('riprendiIntervallo').onclick=()=>$('goBtn').click();
$('intervalloAltro').onclick=()=>vai('pausa');
// registro degli eventi (v0.44, scelta di Ale): si apre dal menu di pausa; chiudendolo si torna alla pausa
$('vaiRegistro').onclick=()=>{ if(game.state==='paused') apriRegistro(); };
function disegnaTattiche(){
  renderTattichePausa(teams[0]);
}
$('tattichePausa').onclick=e=>{
  const b=e.target.closest('[data-tattica]'); if(!b||game.state!=='paused') return;
  const t=teams[0], i=+b.dataset.schema;
  if(b.dataset.tattica==='uomo'){
    if(game.possTeam!==t||!teams[1].players.some(p=>p.excluded)) return;
    chiamaUomo(t,i<3?i:-1);
  }
  else if(b.dataset.tattica==='attacco'){
    const difesa=t.defPlay, emergenza=t.emergenza, zona=t.zonaScelta||0;
    applicaSchema(t,b.dataset.schema==='personale'?caricaSchema():copiaSchema(['arco','entrata','incrocio','boa'][i]));
    t.defPlay=difesa; t.schema.difesa=difesa; t.emergenza=t.schema.emergenza=emergenza; t.zonaScelta=t.schema.zona=zona;
  }
  else if(b.dataset.tattica==='zona'){ t.zonaScelta=[1,2,3,4].includes(i)?i:0; if(t.schema) t.schema.zona=t.zonaScelta; }
  else if(b.dataset.tattica==='emergenza'){ t.emergenza=i===1?1:3; if(t.schema) t.schema.emergenza=t.emergenza; }
  else{
    // v1.17: la difesa scelta qui vale anche per la difesa in corso; un'emergenza attiva finisce
    t.difesaBase=null;
    if(i===1||i===3) passaAZona(t,i,false); else { t.defPlay=i; t.lasciato=null; }
  }
  if(t.schema) t.schema.difesa=t.difesaBase??t.defPlay;
  aggiornaTabellone(); disegnaTattiche();
};
$('esciPartita').onclick=()=>{
  if(game.sfida){ chiudiAllenamento(); game.state='menu'; game.prevState=null; apriMenu('allenamento'); return; }
  if(!window.confirm(torneoAttivo?'I risultati delle gare concluse sono salvati. La gara in corso ripartirà dall’inizio. Tornare alla home?':'La gara in corso sarà persa. Tornare alla home?')) return;
  if(torneoAttivo) salvaTorneo(torneoAttivo);
  annullaSchermateFinali(); for(const t of teams) annullaCambio(t);
  game.state='menu'; game.prevState=null; game.torneoMatch=null; partitaTorneo=null; annullaGaraCarriera();
  apriMenu('home');
};
// v1.47: nelle competizioni la piscina la decidono la squadra di casa e la fase (dati/impianti.js), nella partita veloce la tendina.
function impiantoDellaGara(){
  if(partitaTorneo&&torneoAttivo) return impiantoPartita({ tipo:torneoAttivo.tipo, fase:partitaTorneo.fase, casa:partitaTorneo.casa });
  const g=garaCarriera(); if(g) return impiantoPartita({ tipo:g.tipo, fase:g.fase, casa:g.casa }); // v1.48: la competizione vera della carriera
  return impiantoPartita({ scelta:$('selPiscina').value });
}
// ---------- training center (v1.71) ----------
// Si gioca con la squadra scelta nella partita singola, sempre contro la stessa avversaria e a difficoltà e arbitro normali, così i
// record si possono confrontare. Uscendo tornano le impostazioni scelte.
const AVVERSARIE={ nazionali:['HUN','ESP'], club:['BRE','PRO'] };
function chiudiAllenamento(){
  if(!game.sfida) return;
  lasciaSfida(); delete document.body.dataset.sfida;
  setDiff(+$('selDiff').value); setArbitro(+$('selArb').value);
}
function allenati(id){
  ricordaSfida(id); initAudio(); orizzontale(); preparaSingola(); annullaSchermateFinali(); azzeraReplay();
  const mia=scelta[0], [prima,seconda]=AVVERSARIE[eClub(mia)?'club':'nazionali'];
  impostaImpianto(impiantoDellaGara());
  for(const t of teams) annullaCambio(t);
  applicaSquadre(mia,mia===prima?seconda:prima); azzeraStatistiche(); setDiff(1); setArbitro(1);
  avviaSfida(id); document.body.dataset.sfida=id; aggiornaTabellone(); chiudiMenu();
}
quandoFinisce(esito=>{
  registraProva(esito);
  fineTimer=setTimeout(()=>{ fineTimer=null; apriMenu('sfida'); },900);
});
$('riprovaSfida').onclick=()=>{ const id=ultimaSfida(); if(id) allenati(id); };
$('altreSfide').onclick=()=>{ chiudiAllenamento(); game.state='menu'; apriMenu('allenamento'); };
function aggiornaPiscina(){
  const sel=$('selPiscina'), automatica=!!(partitaTorneo&&torneoAttivo)||!!garaCarriera();
  if(automatica) sel.value=impiantoDellaGara();
  else{ const v=leggi('pallanuoto-piscina'); if([...sel.options].some(o=>o.value===v)) sel.value=v; }
  sel.disabled=automatica;
  $('notaPiscina').textContent=automatica?'Decisa dalla competizione':'';
}
export function newMatch(){
  chiudiAllenamento(); azzeraReplay();
  annullaSchermateFinali();
  if(partitaTorneo&&torneoAttivo){
    game.torneoMatch={id:partitaTorneo.id,tipo:torneoAttivo.tipo,nazionale:torneoAttivo.nazionale};
    torneoAttivo.impostazioni={durata:$('selLen').value,difficolta:$('selDiff').value,arbitro:$('selArb').value}; salvaTorneo(torneoAttivo);
  }else if(garaCarriera()){
    // v1.48: le gare della carriera sono gare di A1, Champions e nazionale: sul pareggio la serie di rigori (come nei tornei)
    const g=garaCarriera(); game.torneoMatch={id:g.id,tipo:g.tipo,nazionale:g.squadra,carriera:true};
  }else game.torneoMatch=null;
  game.torneo=!!game.torneoMatch;
  impostaImpianto(impiantoDellaGara());
  for(const t of teams) annullaCambio(t);
  applicaSquadre(teams[0].codice,teams[1].codice);
  teams[0].score=teams[1].score=0;
  Object.assign(game,{period:1,clock:PERIOD_LEN,time:0,shot:SHOT_CLOCK,possT:0,possTeam:null,prevState:null,after:null,menuTempi:null,motivoPausa:null,arcade:null,penalty:null,penT:0,rigoriFinali:null,cambiLiberi:false,contoVisto:0});
  azzeraGara();
  azzeraStatistiche(); aggiornaTabellone(); chiudiMenu(); kickoff();
}
export function endMatch(){
  if(game.state==='over') return;
  game.state='over';
  const a=teams[0].score, b=teams[1].score, rigori=game.rigoriFinali?.terminati?game.rigoriFinali:null;
  const vinto=rigori?rigori.vincitore===0:a>b, perso=rigori?rigori.vincitore===1:a<b;
  let premiazione=false;
  // v1.44: gara della carriera (carriera-vista.js): voto, esperienza e crescita nella schermata finale; v1.48 con i rigori sul pareggio
  // v1.67: le pagelle si fissano adesso, con le rose della gara (l'atleta della carriera ne esce subito dopo)
  const garaC=garaCarriera(); ultimePagelle={ voti:pagelle(rigori), mio:garaC?carrieraSalvata()?.atleta.id:null };
  const rigaCarriera=garaC?chiudiGaraCarriera(rigori):null; ultimaCarriera=!!garaC;
  if(torneoAttivo&&partitaTorneo){
    const inCasa=partitaTorneo.casa===teams[0].codice;
    registraPartita(torneoAttivo,partitaTorneo.id,{golCasa:inCasa?a:b,golOspite:inCasa?b:a,...(rigori?{rigoriCasa:rigori.gol[inCasa?0:1],rigoriOspite:rigori.gol[inCasa?1:0]}:{})});
    salvaTorneo(torneoAttivo); archiviaTorneo(torneoAttivo);
    premiazione=finito(torneoAttivo)&&!!torneoAttivo.medaglia&&!torneoAttivo.premiazioneVista;
  }
  // v1.69: i record contano ogni partita finita; le novità prendono il posto della frase di circostanza
  const novita=rigaNovita(registraRecord({ mia:teams[0].codice, avversaria:teams[1].codice, fatti:a, subiti:b, esito:vinto?1:perso?-1:0, rigori:!!rigori, tempo:PERIOD_LEN, quando:new Date().toISOString(),
    atleti:ultimePagelle.voti.squadre[0].righe.map(r=>({ id:r.id, nome:r.nome, ruolo:r.ruolo, gol:r.prestazione.gol, parate:r.prestazione.parate })) }),nome);
  $('final').innerHTML=`<p class="soprattitolo">${garaC?`CARRIERA · ${garaC.etichetta.toUpperCase()}`:torneoAttivo?`${COMPETIZIONI[torneoAttivo.tipo].nome} · ${faseNome(partitaTorneo?.fase)}`:'FISCHIO FINALE'}</p><div class="fin-esito">${vinto?'Vittoria!':perso?'Sconfitta':'Pareggio'}</div><div class="fin-punteggio">${bandiera(teams[0].codice)}<b>${teams[0].name} ${a} – ${b} ${teams[1].name}</b>${bandiera(teams[1].codice)}</div>${rigori?`<div class="fin-rigori">Rigori: ${rigori.gol[0]} – ${rigori.gol[1]}</div>`:''}<div class="fin-nota">${rigaCarriera?rigaCarriera:torneoAttivo?(finito(torneoAttivo)?esitoTorneo(torneoAttivo):'Risultato salvato. Scopri la prossima avversaria.'):novita?'':(vinto?'Bella partita.':perso?'La prossima sfida ti aspetta.':'Una sfida alla pari.')}</div>${riquadroMigliore(ultimePagelle.voti)}${novita}`;
  $('rigioca').querySelector('b').textContent=garaC?'Vai alla carriera':torneoAttivo?'Vai al centro torneo':perso?'Rivincita':'Rigioca';
  $('rigioca').querySelector('small').textContent=garaC?'Classifica, obiettivi e prossima gara':torneoAttivo?(finito(torneoAttivo)?'Classifiche e percorso':'Risultati e prossima gara'):'Stesse squadre';
  const mostraFine=()=>{
    // La premiazione deve cominciare davanti al giocatore, dopo il replay. v1.00: anche durante la diretta del gol sulla sirena che
    // precede il replay (2,4 s; prima 1,2 s, finita prima di questo primo controllo). eta>0: la diretta scorre davvero.
    const r=statoReplay();
    if(trattieniMondoReplay()||highlightsInCorso()||(r?.fase==='diretta'&&r.eta>0)){ fineTimer=setTimeout(mostraFine,100); return; }
    fineTimer=null; if(premiazione) avviaCerimonia(torneoAttivo); else apriMenu('fine');
  };
  // v1.59: prima della schermata finale il meglio di tutta la partita
  // v1.67: chiude l'azione più bella del migliore in acqua
  if(menuTempiAttivo()) richiediHighlights('partita',game.period,ultimePagelle.voti.migliore);
  fineTimer=setTimeout(mostraFine,1500);
}
function avviaCerimonia(t,dopo='fine'){
  t.premiazioneVista=true; salvaTorneo(t);
  $('cerimoniaCompetizione').textContent=COMPETIZIONI[t.tipo].nome;
  $('cerimoniaTitolo').textContent=t.medaglia==='oro'?'CAMPIONI!':t.medaglia==='argento'?'ARGENTO!':'BRONZO!';
  $('cerimoniaSottotitolo').textContent=nome(t.nazionale)+' · '+esitoTorneo(t);
  $('cerimoniaTrofeo').innerHTML=coppa(t.tipo,t.medaglia);
  $('cerimoniaBandiera').innerHTML=bandiera(t.nazionale);
  $('vCerimonia').dataset.medaglia=t.medaglia; $('vCerimonia').dataset.atto='0';
  $('cerimoniaDidascalia').textContent='Il fischio finale. La tua nazionale sul podio.';
  const c=document.querySelector('.coriandoli'); c.innerHTML=Array.from({length:28},(_,i)=>`<i style="--x:${(i*37)%100}%;--ritardo:${(i%7)*.27}s;--giro:${i*43}deg"></i>`).join('');
  apriMenu('cerimonia');
  let atto=0;
  const chiudi=()=>{ clearInterval(cerimoniaTimer); cerimoniaTimer=null; apriMenu(dopo); };
  $('saltaCerimonia').onclick=chiudi;
  cerimoniaTimer=setInterval(()=>{ atto++; if(atto>=4){ chiudi(); return; } $('vCerimonia').dataset.atto=String(atto); $('cerimoniaDidascalia').textContent=[null,t.medaglia==='oro'?'Il capitano alza la coppa. È il vostro momento.':'La squadra riceve le medaglie.','Una nazionale. Una squadra. Un percorso da ricordare.','Il trofeo e tutti i risultati ti aspettano in bacheca.'][atto]; },2500);
}

for(const t of Object.values(campagne)) archiviaTorneo(t);
vai('home',true);

// versione del prototipo (da package.json, vedi vite.config.js): in home e in pausa, così si vede quando il gioco si aggiorna
for(const el of document.querySelectorAll('#sub, .versione-pausa')) el.textContent='Prototipo v'+__VERSIONE__;
// v1.54: prova del tocco nelle Opzioni (prova-tocco.js)
$('vaiProvaTocco')?.addEventListener('click',apriProvaTocco);
