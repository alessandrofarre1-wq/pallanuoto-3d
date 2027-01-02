// LA CARRIERA NEL MENU (v1.44; v1.48 nel club): creazione dell'atleta con nazionale e club, centro carriera (atleta, prossima gara
// della stagione, competizioni, obiettivi, classifica di A1, calendario, bacheca e stagioni passate), gara giocata o simulata, fine
// stagione con il cambio di club. La logica è in carriera.js; qui solo schermate, salvataggio e gara.
import { $ } from './hud.js';
import { testoHtml } from './testo-html.js';
import { bandiera } from './dati/bandiere.js';
import { RUOLI, aggiungiAtleta, convocati, liste, togliAtleta, tutti } from './dati/rose.js';
import { listaConAtleta } from './convocazione.js';
import { formazioni } from './giocatori.js';
import { prestazioneDi } from './pagelle.js';
import { teams } from './stato.js';
import { montaEditorAtleta } from './carriera-editor.js';
import { notizieCarriera, notizieInVista } from './notizie-carriera.js';
import { CLUB_CARRIERA, bozzaAtleta, completaCarriera, convertiCarriera, creaCarriera, firma, inGara, prossimaPartita, puoRientrare, registraGara, rientraSubito, saltaAlRientro, schedaAtleta, simulaGara, stagioneTesto, statoGara, totaliStagione, valutazione, votiRecenti } from './carriera.js';
import { euro, nodo, nomeSquadra as nome, voto as virgola } from './carriera-elementi.js';
import { attivaPadCarriera } from './carriera-gamepad.js';
import { montaCrescita } from './carriera-crescita.js';
import { etichettaGara, montaStagione } from './carriera-stagione.js';
import { montaMercato } from './carriera-mercato.js';
import panchina from './immagini/panchina-carriera.webp';
import './carriera-centro.css';
export { etichettaGara };

const CHIAVE_SALVA='pallanuoto-carriera';
// versione 2 (club); la versione 1 (v1.44, solo nazionale) resta letta per farla continuare nel club
function leggiCarriera(){ try{ const c=JSON.parse(localStorage.getItem(CHIAVE_SALVA)); return c&&c.atleta&&(c.versione===2&&c.competizioni||c.versione===1)?completaCarriera(c):null; }catch(e){ return null; } }
function salvaCarriera(){ try{ if(carriera) localStorage.setItem(CHIAVE_SALVA,JSON.stringify(carriera)); else localStorage.removeItem(CHIAVE_SALVA); }catch(e){ /* senza memoria resta in questa sessione */ } }

let carriera=leggiCarriera(), gara=null, contesto=null, dipendenze=null, ultimaSimulata=null;
export const carrieraSalvata=()=>carriera;
export const garaCarriera=()=>gara;

const clubOrdinati=()=>[...CLUB_CARRIERA].sort((a,b)=>nome(a).localeCompare(nome(b),'it'));
const opzioniClub=scelto=>clubOrdinati().map(k=>`<option value="${k}"${k===scelto?' selected':''}>${nome(k)}</option>`).join('');

const risultato=p=>p.golCasa==null?'—':`${p.golCasa}–${p.golOspite}${p.rigoriCasa!=null?` (${p.rigoriCasa}–${p.rigoriOspite} rig.)`:''}`;
const sfida=p=>`<span class="carriera-sfida">${bandiera(p.casa)} ${nome(p.casa)} – ${nome(p.ospite)} ${bandiera(p.ospite)}</span>`;

let smontaEditor=null, smontaPad=null;
export function chiudiEditorCarriera(){
  smontaPad?.();
  smontaPad=null;
  const dialogo=$('carrieraDialogo');
  if(dialogo?.open) dialogo.close();
  smontaEditor?.();
  smontaEditor=null;
}

function apriEditorCarriera(){
  chiudiEditorCarriera();
  const vista=$('vCarriera'), testata=vista.querySelector('header h2'), indietro=vista.querySelector('[data-home]');
  const home=indietro.onclick;
  const annulla=()=>{
    if(carriera){
      disegnaCarriera();
      $('carrieraProfilo').focus();
    } else {
      home.call(indietro);
      $('vHome').querySelector('[data-va="carriera"]').focus();
    }
  };
  const uscita=e=>{ if(e.key==='Escape' && !e.isComposing && !e.repeat){ e.preventDefault(); e.stopPropagation(); annulla(); } };
  vista.scrollTop=0;
  testata.textContent='Crea il tuo atleta';
  $('carrieraProfilo').hidden=true;
  vista.addEventListener('keydown',uscita);
  indietro.onclick=annulla;
  indietro.setAttribute('aria-label',carriera?'Torna alla carriera':'Home');
  const smonta=montaEditorAtleta($('carrieraContenuto'),bozzaAtleta(),{
    annulla,
    salva(bozza){
      if(carriera && !window.confirm(`Sostituire la carriera di ${carriera.atleta.nome} ${carriera.atleta.cognome}? Statistiche e stagioni andranno perse.`)) return;
      carriera=creaCarriera(bozza);
      ultimaSimulata=null;
      salvaCarriera(); disegnaCarriera();
      $('car-tab-oggi').focus({preventScroll:true});
    }
  });
  $('atleta-tab-0').focus({preventScroll:true});
  smontaEditor=()=>{
    vista.removeEventListener('keydown',uscita);
    indietro.onclick=home;
    indietro.setAttribute('aria-label','Home');
    testata.textContent='Carriera';
    smonta();
  };
}

// carriera della v1.44 (solo nazionale): si sceglie il club e si continua con livello, statistiche e stagioni passate
function disegnaConversione(){
  const a=carriera.atleta;
  $('carrieraContenuto').innerHTML=`
    <p class="soprattitolo">LA CARRIERA CONTINUA NEL CLUB</p><h1 class="titolo-sezione">${bandiera(carriera.nazionale)} #${a.num} ${testoHtml(a.nome)} ${testoHtml(a.cognome)}</h1>
    <p class="testo-tenue">Ora la carriera si gioca in un club di Serie A1: scegli il tuo.</p>
    <form class="carriera-form" id="carrieraConverti" autocomplete="off">
      <label>Club di Serie A1<select id="carClub">${opzioniClub('PRO')}</select></label>
      <button type="submit" class="m-cta corta"><span><b>Continua nel club</b></span><i>›</i></button>
    </form>`;
  $('carrieraConverti').onsubmit=e=>{ e.preventDefault(); carriera=convertiCarriera(carriera,$('carClub').value); salvaCarriera(); disegnaCarriera(); };
}

const PRESENZA={titolare:'Titolare', panchina:'In panchina', fuori:'Non convocato', infortunato:'Infortunato'};
const settimane=n=>`${n} ${n===1?'settimana':'settimane'}`;
const segno=n=>n>0?`+${n}`:String(n);
// il punto del corpo che fa male, visto di fronte (la destra dell'atleta è a sinistra di chi guarda)
const PUNTI={ testa:[30,9], spalla:[19,25], mano:[7,58], costole:[25,38], schiena:[30,46], anca:[25,57], ginocchio:[25,79] };
function sagoma(inf){
  const [x,y]=PUNTI[inf.parte]||PUNTI.testa, px=inf.lato==='S'?60-x:x;
  return `<svg class="carriera-sagoma" viewBox="0 0 60 104" aria-hidden="true"><circle cx="30" cy="10" r="7.5"/><path d="M30 19c9 0 15 2 17 8l5 17 3 15-4 1-6-14-5-10-2 14 2 12-2 18-1 20h-6l-1-30-1 30h-6l-1-20-2-18 2-12-2-14-5 10-6 14-4-1 3-15 5-17c2-6 8-8 17-8z"/><circle class="dolore" cx="${px}" cy="${y}" r="4.5"/></svg>`;
}
function sezioneInfortunio(c,stato){
  const inf=c.infortunio; if(!inf||!stato.mancano) return '';
  const fatte=Math.max(0,inf.settimane-stato.mancano);
  return `<div class="carriera-infortunio" id="carrieraInfortunio">${sagoma(inf)}<div><b>${testoHtml(inf.nome)}</b><div class="carriera-settimane" role="img" aria-label="${settimane(stato.mancano)} al rientro">${Array.from({ length:inf.settimane },(_,i)=>`<i class="${i<fatte?'fatta':''}"></i>`).join('')}</div><span>${settimane(stato.mancano)} al rientro${inf.ricaduta?' · ricaduta':''}</span></div></div>`;
}
function sezionePosto(c,m,stato){
  const righe=stato.confronto, alto=Math.max(...righe.map(r=>r.vale)), basso=Math.min(...righe.map(r=>r.vale))-8, voti=votiRecenti(c).slice(-5);
  const parti=[`OVR ${valutazione(c)}`,stato.giovane?`Età ${segno(stato.giovane)}`:'',stato.forma?`Forma ${segno(stato.forma)}`:''].filter(Boolean);
  return `<section class="carriera-posto" id="carrieraPosto"><h3 class="etichetta-sezione">${RUOLI[c.atleta.ruolo]} · ${nome(m.squadra)}</h3>
    ${righe.map(r=>`<div class="${r.tu?'tu':''}"><span>${r.tu?testoHtml(c.atleta.cognome):testoHtml(r.nome)}</span><i style="--l:${Math.round(100*(r.vale-basso)/(alto-basso))}%"></i><b>${r.vale}</b></div>`).join('')}
    <p><span>${parti.join(' · ')}</span>${voti.length?`<span class="carriera-voti" aria-label="Ultimi voti">${voti.map(v=>`<i class="${v==null?'':v>=7?'alto':v<6?'basso':'medio'}">${virgola(v)}</i>`).join('')}</span>`:''}</p></section>`;
}
// v2.79: le notizie della stagione, una riga per fatto (squadre, numeri e poche parole); in chiaro quelle arrivate con l'ultima gara
function rigaNotizia(n){
  const riga=x=>`<span class="carriera-sfida">${x}</span>`;
  const corpo=n.partita?sfida(n.partita):n.da?riga(`${bandiera(n.da)} ${nome(n.da)} › ${bandiera(n.a)} ${nome(n.a)}`):n.squadra?riga(`${bandiera(n.squadra)} ${nome(n.squadra)}`):riga(testoHtml(n.testo));
  const destra=n.destra??(n.partita?risultato(n.partita):n.cartellino?euro(n.cartellino):'a fine contratto');
  return `<div class="calendario-riga${n.nuova?' nuova':''}"><span><small>${testoHtml(n.sopra)}</small>${corpo}</span><b>${testoHtml(destra)}</b></div>`;
}
function sezioneNotizie(L){
  const vista=notizieInVista(L); if(!L.length) return '';
  return `<section class="carriera-notizie" id="carrieraNotizie">${vista.map(rigaNotizia).join('')}
    ${L.length>vista.length?`<details class="calendario-fase carriera-calendario"><summary>Tutte <span>${L.length}</span></summary>${L.map(rigaNotizia).join('')}</details>`:''}</section>`;
}

const SCHEDE = {oggi:'Oggi', crescita:'Crescita', stagione:'Stagione', mercato:'Mercato'};

function apriDialogo(titolo, contenuto, origine) {
  const d=$('carrieraDialogo'), pannello=$('carrieraContenuto').querySelector('[role=tabpanel]:not([hidden])');
  const posiziona=()=>{
    const r=pannello.getBoundingClientRect();
    Object.assign(d.style,{left:r.left+'px', top:r.top+'px', width:r.width+'px', height:r.height+'px'});
  };
  $('carDialogoTitolo').textContent=titolo;
  $('carDialogoCorpo').replaceChildren(contenuto);
  posiziona();
  d.showModal();
  $('carDialogoCorpo').scrollTop=0;
  $('chiudiCarDialogo').focus({preventScroll:true});
  const osservatore=new ResizeObserver(posiziona);
  osservatore.observe(pannello);
  window.addEventListener('resize',posiziona);
  d.addEventListener('close',()=>{
    osservatore.disconnect();
    window.removeEventListener('resize',posiziona);
    if(origine?.isConnected && !origine.hidden && document.activeElement===document.body) origine.focus({preventScroll:true});
  },{once:true});
  return ()=>{ if(d.open) d.close(); };
}

function profilo(c) {
  const a=c.atleta, box=nodo('div','car-profilo'), titolo=nodo('h3','',a.nome+' '+a.cognome);
  const squadra=nodo('p','carriera-squadre');
  squadra.innerHTML=`${bandiera(c.club)} ${nome(c.club)} · ${bandiera(c.nazionale)} ${nome(c.nazionale)}`;
  box.append(titolo,squadra,nodo('p','',`#${a.num} · ${RUOLI[a.ruolo]} · ${a.eta} anni · Valutazione ${valutazione(c)}`));
  const nuova=nodo('button','azione-secondaria','Nuova carriera');
  nuova.type='button'; nuova.id='carrieraNuova';
  box.append(nuova);
  const chiudi=apriDialogo('Profilo',box,$('carrieraProfilo'));
  nuova.onclick=()=>{ chiudi(); apriEditorCarriera(); };
}

function montaOggi(pannello,c,apriScheda) {
  const m=prossimaPartita(c), notizie=notizieCarriera(c);
  const stato=m && statoGara(c,m);
  const fine=c.statoStagione==='finita';
  let dettagli, azioni;
  if(fine){
    const t=totaliStagione(c), esito=c.esitoStagione;
    dettagli=`<p class="car-fase">${stagioneTesto(c.anno)}</p><h3>Stagione conclusa</h3>
      <p>${esito.trofei.map(t=>testoHtml(t.titolo)).join(' · ') || nome(c.club)}</p>
      <p class="car-bilancio">${esito.raggiunti.length}/${c.obiettivi.length} obiettivi · ${c.atleta.ruolo===0?t.parate+' parate':t.gol+' gol'} · voto medio ${virgola(t.voto)} · +${esito.bonus} XP</p>`;
    azioni='<button type="button" class="car-primaria" id="carrieraVaiMercato">Vai al mercato</button>';
  } else if(m){
    const p=m.partita;
    dettagli=`<p class="car-fase">${etichettaGara(m.tipo,p)}</p><h3 class="car-duello">
      <span><i class="car-casa" aria-hidden="true"></i><span class="car-sr">In casa: </span>${nome(p.casa)}</span>
      <span><i class="car-ospite" aria-hidden="true"></i><span class="car-sr">In trasferta: </span>${nome(p.ospite)}</span></h3>`;
    azioni=inGara(stato)
      ? '<button type="button" id="carrieraGioca" class="car-primaria">Gioca</button><button type="button" id="carrieraSimula" class="car-secondaria">Simula senza esperienza</button>'
      : `<button type="button" id="carrieraSalta" class="car-primaria">${stato.presenza==='infortunato'||stato.mancano?'Vai al rientro':'Vai alla prossima convocazione'}</button>
        ${puoRientrare(c,m)?'<button type="button" id="carrieraRientra" class="car-secondaria">Rientra subito · 30% di rischio di ricaduta</button>':''}`;
  } else {
    dettagli='<h3>Nessuna partita in calendario</h3>'; azioni='';
  }
  pannello.innerHTML=`<article class="car-partita"><img class="car-panchina" src="${panchina}" alt="Una calottina sulla panca. In vasca la squadra si riscalda.">
    <div class="car-partita-testi">${dettagli}<div class="car-azioni">${azioni}</div>
    ${m||notizie.length?`<div class="car-dettagli">${m?'<button type="button" id="carConvocazione" aria-haspopup="dialog">Convocazione</button>':''}
    ${notizie.length?'<button type="button" id="carNotizie" aria-haspopup="dialog">Notizie</button>':''}</div>`:''}
    ${ultimaSimulata?`<p class="car-esito" id="carrieraSimulata" role="status">${ultimaSimulata}</p>`:''}</div></article>`;
  if($('carrieraVaiMercato')) $('carrieraVaiMercato').onclick=()=>apriScheda('mercato',true);
  if($('carrieraGioca')) $('carrieraGioca').onclick=preparaGaraCarriera;
  if($('carrieraSimula')) $('carrieraSimula').onclick=()=>{
    const r=simulaGara(c); if(!r) return;
    const p=r.partita; ultimaSimulata=`Simulata: ${etichettaGara(r.tipo,p)} · ${nome(p.casa)} ${risultato(p)} ${nome(p.ospite)}`;
    salvaCarriera(); disegnaCarriera();
  };
  if($('carrieraSalta')) $('carrieraSalta').onclick=()=>{
    const r=saltaAlRientro(c); if(!r) return;
    const p=r.partita; ultimaSimulata=`${r.gare===1?'Una gara':r.gare+' gare'} senza di te · ultima: ${nome(p.casa)} ${risultato(p)} ${nome(p.ospite)}`;
    salvaCarriera(); disegnaCarriera();
  };
  if($('carrieraRientra')) $('carrieraRientra').onclick=()=>{ if(rientraSubito(c)){ salvaCarriera(); disegnaCarriera(); } };
  if($('carConvocazione')) $('carConvocazione').onclick=()=>{
    const box=nodo('div','car-convocazione');
    box.innerHTML=`<h3 id="carrieraPresenza">${PRESENZA[stato.presenza]}</h3>${sezioneInfortunio(c,stato)}${sezionePosto(c,m,stato)}`;
    apriDialogo('Convocazione',box,$('carConvocazione'));
  };
  if($('carNotizie')) $('carNotizie').onclick=()=>{
    const box=nodo('div'); box.innerHTML=sezioneNotizie(notizie);
    apriDialogo('Notizie',box,$('carNotizie'));
  };
}

export function disegnaCarriera(){
  const centro=$('carrieraContenuto');
  if(!centro) return;
  chiudiEditorCarriera();
  const identita=$('carrieraProfilo');
  identita.hidden=true;
  if(!carriera){ apriEditorCarriera(); return; }
  if(carriera.versione===1){ disegnaConversione(); return; }
  const c=carriera, a=c.atleta;
  salvaCarriera();
  const badge=nodo('b','car-numero',a.num);
  identita.replaceChildren(badge,nodo('span','',a.nome+' '+a.cognome));
  identita.hidden=false; identita.onclick=()=>profilo(c);
  const voci=Object.keys(SCHEDE);
  centro.innerHTML=`<div class="car-schede" role="tablist" aria-label="Sezioni della carriera">
    ${voci.map(k=>`<button type="button" role="tab" id="car-tab-${k}" aria-controls="car-pannello-${k}">${SCHEDE[k]}</button>`).join('')}</div>
    ${voci.map(k=>`<section class="car-pannello" id="car-pannello-${k}" role="tabpanel" aria-labelledby="car-tab-${k}" hidden></section>`).join('')}`;
  function apriScheda(nome, focus=false){
    for(const k of voci){
      const attiva=k===nome, tab=$('car-tab-'+k);
      tab.setAttribute('aria-selected',String(attiva));
      tab.tabIndex=attiva?0:-1;
      $('car-pannello-'+k).hidden=!attiva;
    }
    const p=$('car-pannello-'+nome);
    if(nome==='oggi') montaOggi(p,c,apriScheda);
    if(nome==='crescita' && !p.hasChildNodes()) montaCrescita(p,c,salvaCarriera);
    if(nome==='stagione') montaStagione(p,c,apriDialogo);
    if(nome==='mercato') montaMercato(p,c,apriDialogo,club=>{
      firma(c,club); ultimaSimulata=null; salvaCarriera(); disegnaCarriera();
      $('car-tab-oggi').focus({preventScroll:true});
    });
    p.scrollTop=0;
    if(focus) $('car-tab-'+nome).focus({preventScroll:true});
  }
  for(const [i,k] of voci.entries()){
    const b=$('car-tab-'+k);
    b.onclick=()=>apriScheda(k);
    b.onkeydown=e=>{
      const t={ArrowLeft:(i+voci.length-1)%voci.length,ArrowRight:(i+1)%voci.length,Home:0,End:voci.length-1};
      if(Object.hasOwn(t,e.key)){ e.preventDefault(); apriScheda(voci[t[e.key]],true); }
    };
  }
  apriScheda('oggi');
  smontaPad=attivaPadCarriera($('vCarriera'));
}

// la lista della gara: l'atleta al posto del più debole del suo gruppo (portieri o giocatori di movimento), titolare nel suo ruolo oppure
// in panchina fino al tempo deciso dall'allenatore (v2.66), nel club per Serie A1 e Champions, nella nazionale per gli altri tornei
function preparaGaraCarriera(){
  const c=carriera, m=c&&prossimaPartita(c), stato=m&&statoGara(c,m); if(!inGara(stato)) return;
  annullaGaraCarriera(); ultimaSimulata=null;
  const k=m.squadra, p=m.partita, g=schedaAtleta(c);
  contesto={ k, id:g.id, lista:liste[k], formazione:formazioni[k], convocati:convocati[k] };
  delete convocati[k];
  const scelta=listaConAtleta(tutti(k).filter(x=>x.id!==g.id),g,stato.presenza);
  if(stato.presenza==='panchina') g.dalTempo=stato.tempo;
  aggiungiAtleta(k,g);
  liste[k]=scelta.lista; formazioni[k]=scelta.formazione;
  gara={ tipo:m.tipo, id:p.id, casa:p.casa, ospite:p.ospite, fase:p.fase, squadra:k, etichetta:etichettaGara(m.tipo,p) };
  dipendenze.prepara();
  dipendenze.scegliSquadre(k,p.casa===k?p.ospite:p.casa);
  document.querySelector('#vImpostazioni h2').textContent=`Carriera · ${stagioneTesto(c.anno)} · ${gara.etichetta}`;
  dipendenze.vai('impostazioni');
}
/** Toglie l'atleta dalla squadra della gara e rimette lista, formazione e convocati di prima (gara finita o lasciata). */
export function annullaGaraCarriera(){
  if(contesto){
    const k=contesto.k;
    togliAtleta(k,contesto.id);
    if(contesto.lista===undefined) delete liste[k]; else liste[k]=contesto.lista;
    if(contesto.formazione===undefined) delete formazioni[k]; else formazioni[k]=contesto.formazione;
    if(contesto.convocati===undefined) delete convocati[k]; else convocati[k]=contesto.convocati;
  }
  contesto=null; gara=null;
}
/** Fischio finale di una gara della carriera: registra risultato (con i rigori sul pareggio) e prestazione, salva e restituisce la riga
 *  per la schermata finale. */
export function chiudiGaraCarriera(rigori=null){
  const c=carriera, m=gara; if(!c||!m) return null;
  const t=teams[0], g=t.rosa.find(x=>x.id===c.atleta.id), inCasa=m.casa===t.codice;
  const prestazione=g?prestazioneDi(t,g):null;      // il tabellino personale, lo stesso delle pagelle (v1.67)
  const r=registraGara(c,{ tipo:m.tipo, id:m.id },{ golCasa:inCasa?t.score:teams[1].score, golOspite:inCasa?teams[1].score:t.score,
    ...(rigori?{ rigoriCasa:rigori.gol[inCasa?0:1], rigoriOspite:rigori.gol[inCasa?1:0] }:{}), prestazione });
  annullaGaraCarriera(); salvaCarriera();
  const crescita=r.puntiGuadagnati ? ` · ${r.puntiGuadagnati} punti da assegnare in Crescita` : '';
  const trofei=r.stagione?.trofei.map(x=>x.titolo).join(', ');
  return `${r.voto==null?'Senza voto: non sei entrato in acqua.':`Voto ${virgola(r.voto)}`} · +${r.xp} esperienza${crescita}${r.stagione?` · Stagione finita${trofei?`: ${trofei}`:''}`:''}${r.infortunio?` · ${r.infortunio.nome}: fermo ${settimane(r.infortunio.settimane)}`:''}`;
}
export function inizializzaCarriera(d){
  dipendenze=d;
  $('chiudiCarDialogo').onclick=()=>$('carrieraDialogo').close();
}
