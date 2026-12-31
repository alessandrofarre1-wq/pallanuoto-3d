// LA CARRIERA NEL MENU (v1.44; v1.48 nel club): creazione dell'atleta con nazionale e club, centro carriera (atleta, prossima gara
// della stagione, competizioni, obiettivi, classifica di A1, calendario, bacheca e stagioni passate), gara giocata o simulata, fine
// stagione con il cambio di club. La logica è in carriera.js; qui solo schermate, salvataggio e gara.
import { $ } from './hud.js';
import { testoHtml } from './testo-html.js';
import { bandiera } from './dati/bandiere.js';
import { CHIAVE, RUOLI, STAT_NOMI, aggiungiAtleta, convocati, liste, squadra, togliAtleta, tutti } from './dati/rose.js';
import { listaConAtleta } from './convocazione.js';
import { formazioni } from './giocatori.js';
import { prestazioneDi } from './pagelle.js';
import { teams } from './stato.js';
import { montaEditorAtleta } from './carriera-editor.js';
import { COMPETIZIONI, nomeFase } from './tornei.js';
import { notizieCarriera, notizieInVista } from './notizie-carriera.js';
import { CARRIERA, CLUB_CARRIERA, aggiornaAtleta, anniContratto, bozzaAtleta, classificaA1, completaCarriera, convertiCarriera, creaCarriera, esitiCompetizioni, firma, gareStagione, inGara, listaPreziosi, offerteMercato, progressoObiettivo, prossimaPartita, puoRientrare,
  registraGara, rientraSubito, saltaAlRientro, schedaAtleta, simulaGara, stagioneTesto, statoGara, totaliStagione, valoreAtleta, valutazione, vociAtleta, votiRecenti } from './carriera.js';

const CHIAVE_SALVA='pallanuoto-carriera';
const nome=c=>squadra(c)?.nome||c;
const euro=n=>`${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'.')} €`;
const virgola=v=>v==null?'—':String(Math.round(v*10)/10).replace('.',',');
// versione 2 (club); la versione 1 (v1.44, solo nazionale) resta letta per farla continuare nel club
function leggiCarriera(){ try{ const c=JSON.parse(localStorage.getItem(CHIAVE_SALVA)); return c&&c.atleta&&(c.versione===2&&c.competizioni||c.versione===1)?completaCarriera(c):null; }catch(e){ return null; } }
function salvaCarriera(){ try{ if(carriera) localStorage.setItem(CHIAVE_SALVA,JSON.stringify(carriera)); else localStorage.removeItem(CHIAVE_SALVA); }catch(e){ /* senza memoria resta in questa sessione */ } }

let carriera=leggiCarriera(), gara=null, contesto=null, dipendenze=null, ultimaSimulata=null;
export const carrieraSalvata=()=>carriera;
export const garaCarriera=()=>gara;

// statistiche mostrate: per il portiere quelle della porta, per gli altri quelle del gioco; le chiave del ruolo in evidenza
const MOSTRATE={ portiere:['rif','pos','usc','rig','pas','vis','res','dis','frz'], movimento:['vel','res','pot','pre','pas','vis','dif','dis','frz'] };
const clubOrdinati=()=>[...CLUB_CARRIERA].sort((a,b)=>nome(a).localeCompare(nome(b),'it'));
const opzioniClub=scelto=>clubOrdinati().map(k=>`<option value="${k}"${k===scelto?' selected':''}>${nome(k)}</option>`).join('');

/** Nome della gara: competizione, fase e giornata (A1 «giornata 3 di 26», play-off «gara 2», gironi «girone B, giornata 4»). */
export function etichettaGara(tipo,p){
  const C=COMPETIZIONI[tipo]?.nome||tipo;
  if(p.fase==='campionato') return `${C} · giornata ${p.turno} di 26`;
  if(p.fase?.startsWith('playoff_')) return `${C} · ${nomeFase(p.fase)} · gara ${p.turno}`;
  if(p.girone) return `${C} · ${nomeFase(p.fase)} · girone ${p.girone}, giornata ${p.turno}`;
  return `${C} · ${nomeFase(p.fase)}`;
}
const risultato=p=>p.golCasa==null?'—':`${p.golCasa}–${p.golOspite}${p.rigoriCasa!=null?` (${p.rigoriCasa}–${p.rigoriOspite} rig.)`:''}`;
// com'è andata una competizione; se la squadra non ha ancora giocato, quando si gioca
const QUANDO={ a1:()=>'Da settembre', champions:()=>'Da ottobre', europei:a=>`Gennaio ${a+1}`, mondiali:a=>`Estate ${a+1}`, olimpiadi:a=>`Estate ${a+1}` };
function esitoTesto(e,c){
  if(e.escluso) return 'Non convocato';
  if(e.titolo) return e.titolo; if(e.medaglia) return `Medaglia di ${e.medaglia}`; if(e.posto) return `${e.posto}° posto`; if(e.concluso) return 'Eliminati';
  const iniziata=c?.competizioni[e.tipo]?.partite.some(p=>p.golCasa!=null&&(p.casa===e.squadra||p.ospite===e.squadra));
  return c&&!iniziata?QUANDO[e.tipo](c.anno):nomeFase(e.fase);
}
const sfida=p=>`<span class="carriera-sfida">${bandiera(p.casa)} ${nome(p.casa)} – ${nome(p.ospite)} ${bandiera(p.ospite)}</span>`;

let smontaEditor=null;
export function chiudiEditorCarriera(){
  smontaEditor?.();
  smontaEditor=null;
}

function apriEditorCarriera(modifica=false){
  chiudiEditorCarriera();
  const vista=$('vCarriera'), testata=vista.querySelector('header h2'), indietro=vista.querySelector('[data-home]');
  const home=indietro.onclick;
  const annulla=()=>{
    if(carriera){
      disegnaCarriera();
      $(modifica?'carrieraPersonalizza':'carrieraNuova').focus();
    } else {
      home.call(indietro);
      $('vHome').querySelector('[data-va="carriera"]').focus();
    }
  };
  const uscita=e=>{ if(e.key==='Escape' && !e.isComposing && !e.repeat){ e.preventDefault(); e.stopPropagation(); annulla(); } };
  vista.scrollTop=0;
  testata.textContent=modifica?'Personalizza atleta':'Crea il tuo atleta';
  vista.addEventListener('keydown',uscita);
  indietro.onclick=annulla;
  indietro.setAttribute('aria-label',carriera?'Torna alla carriera':'Home');
  const smonta=montaEditorAtleta($('carrieraContenuto'),bozzaAtleta(modifica?carriera:null),{
    modifica, annulla,
    salva(bozza){
      if(modifica) aggiornaAtleta(carriera,bozza);
      else {
        if(carriera && !window.confirm(`Sostituire la carriera di ${carriera.atleta.nome} ${carriera.atleta.cognome}? Statistiche e stagioni andranno perse.`)) return;
        carriera=creaCarriera(bozza);
        ultimaSimulata=null;
      }
      salvaCarriera(); disegnaCarriera();
      $('carrieraPersonalizza').focus({preventScroll:true});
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

// v2.68: d'estate si sceglie fra il proprio club e chi ha fatto un'offerta: posto, anni, stipendio e quanto paga il club nuovo
let scelta=null;
function cartaOfferta(o,c,resta){
  const anni=o.contratto?`Contratto fino al ${c.contratto.fino}`:`${o.anni} ${o.anni===1?'anno':'anni'}`;
  return `<button type="button" class="carriera-offerta${o.club===scelta?' on':''}" data-offerta="${o.club}" aria-pressed="${o.club===scelta}"><span>${bandiera(o.club)}<b>${nome(o.club)}</b></span>
    <em class="presenza-${o.presenza}">${{ titolare:'Titolare', panchina:'In panchina', fuori:'Non convocato' }[o.presenza]}</em><span>${anni} · ${euro(o.contratto?c.contratto.stipendio:o.stipendio)} l’anno</span>
    ${o.cartellino?`<small>Paga ${euro(o.cartellino)} per averti</small>`:resta&&o.rinnovo?'<small>Rinnovo</small>':''}</button>`;
}
function sezioneMercato(c){
  const M=offerteMercato(c), tutte=[...(M.resta?[M.resta]:[]),...M.offerte], succ=stagioneTesto(c.anno+1);
  if(!tutte.some(o=>o.club===scelta)) scelta=tutte[0].club;
  const o=tutte.find(x=>x.club===scelta), cosa=o===M.resta?(o.contratto?'Resta':'Rinnova'):'Firma';
  return `<h3 class="etichetta-sezione">Mercato ${succ}</h3>${M.resta?'':`<p class="testo-tenue">${nome(c.club)} non ti rinnova il contratto.</p>`}
    <div class="carriera-offerte" id="carrieraMercato">${tutte.map(x=>cartaOfferta(x,c,x===M.resta)).join('')}</div>
    <div class="torneo-azioni"><button type="button" class="m-cta corta" id="carrieraStagione"><span class="m-play"></span><span><b>${cosa} · ${nome(o.club)}</b></span><i>›</i></button></div>`;
}
function sezioneValore(c){
  const { base, voci }=vociAtleta(c), top=Math.max(.3,...voci.map(v=>Math.abs(v.per-1)));
  return `<h3 class="etichetta-sezione">Valore · ${euro(valoreAtleta(c))}</h3><div class="carriera-valore" id="carrieraValore"><div><span>OVR ${valutazione(c)}</span><i></i><b>${euro(Math.round(base/500)*500)}</b></div>
      ${voci.map(v=>{ const p=Math.round(100*(v.per-1)); return `<div class="${p<0?'giu':'su'}"><span>${v.nome}</span><i style="--l:${Math.round(100*Math.abs(v.per-1)/top)}%"></i><b>${p<0?'−':'+'}${Math.abs(p)}%</b></div>`; }).join('')}</div>
    <h3 class="etichetta-sezione">I più preziosi della Serie A1</h3><div class="carriera-obiettivi carriera-preziosi" id="carrieraPreziosi">${listaPreziosi(c).map(r=>`<div class="${r.tu?'tu':''}"><span>${r.posto}</span><span>${bandiera(r.club)} ${testoHtml(r.nome)}</span><b>${euro(r.valore)}</b></div>`).join('')}</div>`;
}
function sezioneFine(c){
  const E=c.esitoStagione, T=totaliStagione(c);
  return `<div class="torneo-prossima carriera-fine"><div><p class="soprattitolo">STAGIONE ${stagioneTesto(c.anno)} CONCLUSA</p>
      <h2>${E.trofei.length?E.trofei.map(t=>t.titolo).join(' · '):E.esiti.map(e=>`${e.nome}: ${esitoTesto(e,c)}`).join(' · ')}</h2>
      <p class="testo-tenue">${E.raggiunti.length} obiettivi su ${c.obiettivi.length} · ${c.atleta.ruolo===0?`${T.parate} parate`:`${T.gol} gol`} · voto medio ${virgola(T.voto)} · bonus ${E.bonus} esperienza</p></div></div>
    ${sezioneMercato(c)}`;
}
// v2.66: come arriva l'atleta alla gara, chi ha davanti nel suo ruolo e, se è fermo, che cosa si è fatto e quanto manca
const PRESENZA={ titolare:()=>'Titolare', panchina:s=>`In panchina · entri nel ${s.tempo}° tempo`, fuori:()=>'Non convocato', infortunato:()=>'Infortunato' };
const settimane=n=>`${n} ${n===1?'settimana':'settimane'}`;
const senzaVoto=p=>({ fuori:'non convocato', infortunato:'infortunato' })[p.presenza]||'s.v.';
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
  return `<div class="carriera-infortunio" id="carrieraInfortunio">${sagoma(inf)}<div><b>${inf.nome}</b><div class="carriera-settimane" role="img" aria-label="${settimane(stato.mancano)} al rientro">${Array.from({ length:inf.settimane },(_,i)=>`<i class="${i<fatte?'fatta':''}"></i>`).join('')}</div><span>${settimane(stato.mancano)} al rientro${inf.ricaduta?' · ricaduta':''}</span></div></div>`;
}
function sezionePosto(c,m,stato){
  const righe=stato.confronto, alto=Math.max(...righe.map(r=>r.vale)), basso=Math.min(...righe.map(r=>r.vale))-8, voti=votiRecenti(c).slice(-5);
  const parti=[`OVR ${valutazione(c)}`,stato.giovane?`Età ${segno(stato.giovane)}`:'',stato.forma?`Forma ${segno(stato.forma)}`:''].filter(Boolean);
  return `<section class="carriera-posto" id="carrieraPosto"><h3 class="etichetta-sezione">${RUOLI[c.atleta.ruolo]} · ${nome(m.squadra)}</h3>
    ${righe.map(r=>`<div class="${r.tu?'tu':''}"><span>${r.tu?testoHtml(c.atleta.cognome):testoHtml(r.nome)}</span><i style="--l:${Math.round(100*(r.vale-basso)/(alto-basso))}%"></i><b>${r.vale}</b></div>`).join('')}
    <p><span>${parti.join(' · ')}</span>${voti.length?`<span class="carriera-voti" aria-label="Ultimi voti">${voti.map(v=>`<i class="${v==null?'':v>=7?'alto':v<6?'basso':'medio'}">${virgola(v)}</i>`).join('')}</span>`:''}</p></section>`;
}
function sezioneProssima(c,m){
  const p=m.partita, a=c.atleta, conClub=m.squadra===c.club, stato=statoGara(c,m), gioca=inGara(stato);
  const azioni=gioca?`<button type="button" class="m-cta corta" id="carrieraGioca"><span class="m-play"></span><span><b>Gioca la prossima</b></span><i>›</i></button>
      <button type="button" class="azione-secondaria" id="carrieraSimula">Simula la gara · senza voto né esperienza</button>`
    :`<button type="button" class="m-cta corta" id="carrieraSalta"><span class="m-play"></span><span><b>${stato.presenza==='infortunato'||stato.mancano?'Vai al rientro':'Vai alla prossima convocazione'}</b></span><i>›</i></button>
      ${puoRientrare(c,m)?'<button type="button" class="azione-secondaria" id="carrieraRientra">Rientra subito · 3 volte su 10 ricadi</button>':''}`;
  return `<div class="torneo-prossima"><div><p class="soprattitolo">${etichettaGara(m.tipo,p).toUpperCase()}</p><h2>${bandiera(p.casa)}<span>${nome(p.casa)}</span><i>VS</i><span>${nome(p.ospite)}</span>${bandiera(p.ospite)}</h2></div><span class="tag-tu presenza-${stato.presenza}" id="carrieraPresenza">#${a.num} · ${conClub?'':'Nazionale · '}${PRESENZA[stato.presenza](stato)}</span></div>
    <div class="torneo-azioni">${azioni}</div>
    ${ultimaSimulata?`<p class="nota-torneo" id="carrieraSimulata">${ultimaSimulata}</p>`:''}
    <div class="carriera-fascia">${sezioneInfortunio(c,stato)}${sezionePosto(c,m,stato)}</div>`;
}

// v2.79: le notizie della stagione, una riga per fatto (squadre, numeri e poche parole); in chiaro quelle arrivate con l'ultima gara
function rigaNotizia(n){
  const riga=x=>`<span class="carriera-sfida">${x}</span>`;
  const corpo=n.partita?sfida(n.partita):n.da?riga(`${bandiera(n.da)} ${nome(n.da)} › ${bandiera(n.a)} ${nome(n.a)}`):n.squadra?riga(`${bandiera(n.squadra)} ${nome(n.squadra)}`):riga(n.testo);
  const destra=n.destra??(n.partita?risultato(n.partita):n.cartellino?euro(n.cartellino):'a fine contratto');
  return `<div class="calendario-riga${n.nuova?' nuova':''}"><span><small>${n.sopra}</small>${corpo}</span><b>${destra}</b></div>`;
}
function sezioneNotizie(c){
  const L=notizieCarriera(c), vista=notizieInVista(L); if(!L.length) return '';
  return `<section class="carriera-notizie" id="carrieraNotizie"><h3 class="etichetta-sezione">Notizie</h3>${vista.map(rigaNotizia).join('')}
    ${L.length>vista.length?`<details class="calendario-fase carriera-calendario"><summary>Tutte <span>${L.length}</span></summary>${L.map(rigaNotizia).join('')}</details>`:''}</section>`;
}

export function disegnaCarriera(){
  if(!$('carrieraContenuto')) return;
  chiudiEditorCarriera();
  if(!carriera){ apriEditorCarriera(); return; }
  if(carriera.versione===1){ disegnaConversione(); return; }
  const c=carriera, a=c.atleta, m=prossimaPartita(c); salvaCarriera();
  const chiave=CHIAVE[a.ruolo], elenco=a.ruolo===0?MOSTRATE.portiere:MOSTRATE.movimento;
  const finita=c.statoStagione==='finita', tabella=classificaA1(c), gare=gareStagione(c), giocate=gare.filter(g=>g.partita.golCasa!=null);
  const riga=({ tipo, partita:p })=>`<div class="calendario-riga${p.golCasa==null?'':' tua-partita'}"><span><small>${etichettaGara(tipo,p)}</small>${sfida(p)}</span><b>${risultato(p)}${p.golCasa==null?'':p.voto==null?` · ${senzaVoto(p)}`:` · voto ${virgola(p.voto)}`}</b></div>`;
  $('carrieraContenuto').innerHTML=`
    <div class="torneo-intestazione"><div><p class="soprattitolo">STAGIONE ${stagioneTesto(c.anno)} · ${a.eta} ANNI · ${RUOLI[a.ruolo].toUpperCase()}</p>
      <h1 class="titolo-sezione">#${a.num} ${testoHtml(a.nome)} ${testoHtml(a.cognome)}</h1>
      <p class="carriera-squadre">${bandiera(c.club)} ${nome(c.club)} <i>·</i> ${bandiera(c.nazionale)} ${nome(c.nazionale)}</p>
      <p class="testo-tenue" id="carrieraContratto">${anniContratto(c)?`Contratto fino al ${c.contratto.fino} · ${euro(c.contratto.stipendio)} l’anno`:'Contratto finito'}</p>
      <button type="button" class="azione-secondaria" id="carrieraPersonalizza">Personalizza atleta</button></div>
      <div class="carriera-ovr"><b>${valutazione(c)}</b><small>OVR</small><b class="euro">${euro(valoreAtleta(c))}</b><small>VALORE</small></div></div>
    <div class="carriera-livello"><span>Livello ${a.livello}</span><div class="carriera-barra"><i style="width:${Math.round(100*a.xp/CARRIERA.livello)}%"></i></div><small>${a.xp}/${CARRIERA.livello} esperienza</small></div>
    <div class="carriera-stat">${elenco.map(k=>`<span class="${chiave.includes(k)?'chiave':''}"><small>${STAT_NOMI[k]||k}</small><b>${a.s[k]}</b></span>`).join('')}</div>
    ${finita?sezioneFine(c):m?sezioneProssima(c,m):''}
    ${sezioneNotizie(c)}
    <div class="torneo-colonne">
      <section><h3 class="etichetta-sezione">La stagione</h3><div class="carriera-obiettivi carriera-competizioni">${esitiCompetizioni(c).map(e=>`<div class="${e.titolo?'fatto':''}"><span>${bandiera(e.squadra)}</span><span>${e.nome}</span><b>${esitoTesto(e,c)}</b></div>`).join('')}</div>
        <h3 class="etichetta-sezione">Obiettivi</h3><div class="carriera-obiettivi">${c.obiettivi.map(o=>{ const g=progressoObiettivo(c,o);
        return `<div class="${g.ok?'fatto':''}"><span>${g.ok?'✓':'○'}</span><span>${o.testo}</span><b>${o.id==='voto'?virgola(g.valore):o.id==='posto'?(g.valore?g.valore+'°':'—'):g.valore}</b></div>`; }).join('')}</div>
        ${sezioneValore(c)}
        <h3 class="etichetta-sezione">Serie A1 · stagione regolare</h3><table class="carriera-classifica"><tr><th></th><th>Squadra</th><th>G</th><th>V</th><th>P</th><th>DR</th><th>Pt</th></tr>${tabella.map((r,i)=>`<tr class="${r.codice===c.club?'tua':''}"><td>${i+1}</td><td>${bandiera(r.codice)} ${nome(r.codice)}</td><td>${r.giocate}</td><td>${r.vinte}</td><td>${r.perse}</td><td>${r.differenzaReti>0?'+':''}${r.differenzaReti}</td><td><b>${r.punti}</b></td></tr>`).join('')}</table></section>
      <section><h3 class="etichetta-sezione">Le tue partite · ${giocate.length} di ${gare.length}</h3>${giocate.slice(-5).reverse().map(riga).join('')||'<p class="testo-tenue">Ancora nessuna gara giocata.</p>'}
        <details class="calendario-fase carriera-calendario"><summary>Tutto il calendario <span>${gare.length} gare</span></summary>${gare.map(riga).join('')}</details>
        ${c.bacheca.length?`<h3 class="etichetta-sezione">Bacheca · ${c.bacheca.length}</h3><div class="carriera-obiettivi carriera-bacheca">${c.bacheca.map(t=>`<div class="fatto ${t.medaglia}"><span>${bandiera(t.squadra)}</span><span>${t.titolo}</span><b>${t.stagione}</b></div>`).join('')}</div>`:''}
        ${c.trasferimenti.length?`<h3 class="etichetta-sezione">Trasferimenti</h3><div class="carriera-obiettivi carriera-preziosi">${c.trasferimenti.map(t=>`<div><span>${t.anno}</span><span>${bandiera(t.da)} ${nome(t.da)} › ${bandiera(t.a)} ${nome(t.a)}</span><b>${t.cartellino?euro(t.cartellino):'a fine contratto'}</b></div>`).join('')}</div>`:''}
        ${c.storico.length?`<h3 class="etichetta-sezione">Stagioni passate</h3>${c.storico.map(s=>`<div class="calendario-riga"><span><small>${s.anno?stagioneTesto(s.anno):`Stagione ${s.stagione}`} · ${s.eta} anni · OVR ${s.valutazione}</small><span class="carriera-sfida">${s.soloNazionale?`${bandiera(s.nazionale)} ${s.posto}° posto con la nazionale`:`${bandiera(s.club)} ${nome(s.club)} · ${s.raggiunti}/${s.obiettivi} obiettivi`}</span></span><b>${a.ruolo===0?s.parate+' parate':s.gol+' gol'} · ${virgola(s.voto)}</b></div>`).join('')}`:''}</section>
    </div>
    <p class="nota-torneo"><button type="button" class="link-carriera" id="carrieraNuova">Nuova carriera</button></p>`;
  if($('carrieraGioca')) $('carrieraGioca').onclick=preparaGaraCarriera;
  if($('carrieraSimula')) $('carrieraSimula').onclick=()=>{
    const r=simulaGara(carriera); if(!r) return;
    const p=r.partita; ultimaSimulata=`Simulata: ${etichettaGara(r.tipo,p)} · ${nome(p.casa)} ${risultato(p)} ${nome(p.ospite)}`;
    salvaCarriera(); disegnaCarriera();
  };
  if($('carrieraSalta')) $('carrieraSalta').onclick=()=>{
    const r=saltaAlRientro(carriera); if(!r) return;
    const p=r.partita; ultimaSimulata=`${r.gare===1?'Una gara':`${r.gare} gare`} senza di te · ultima: ${nome(p.casa)} ${risultato(p)} ${nome(p.ospite)}`;
    salvaCarriera(); disegnaCarriera();
  };
  if($('carrieraRientra')) $('carrieraRientra').onclick=()=>{ if(rientraSubito(carriera)){ salvaCarriera(); disegnaCarriera(); } };
  if($('carrieraMercato')){
    for(const b of $('carrieraMercato').querySelectorAll('[data-offerta]')) b.onclick=()=>{ scelta=b.dataset.offerta; const y=$('vCarriera').scrollTop; disegnaCarriera(); $('vCarriera').scrollTop=y; document.querySelector(`[data-offerta="${scelta}"]`)?.focus({ preventScroll:true }); };
    $('carrieraStagione').onclick=()=>{ firma(carriera,scelta); scelta=null; ultimaSimulata=null; salvaCarriera(); disegnaCarriera(); $('vCarriera').scrollTop=0; };
  }
  $('carrieraPersonalizza').onclick=()=>apriEditorCarriera(true);
  $('carrieraNuova').onclick=()=>apriEditorCarriera();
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
  const crescite=r.crescite.map(x=>`${STAT_NOMI[x.stat]||x.stat} ${x.da}→${x.a}`).join(', ');
  const trofei=r.stagione?.trofei.map(x=>x.titolo).join(', ');
  return `${r.voto==null?'Senza voto: non sei entrato in acqua.':`Voto ${virgola(r.voto)}`} · +${r.xp} esperienza${crescite?` · ${crescite}`:''}${r.stagione?` · Stagione finita${trofei?`: ${trofei}`:''}`:''}${r.infortunio?` · ${r.infortunio.nome}: fermo ${settimane(r.infortunio.settimane)}`:''}`;
}
export function inizializzaCarriera(d){ dipendenze=d; }
