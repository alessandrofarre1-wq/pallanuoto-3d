// LA CARRIERA NEL MENU (v1.44; v1.48 nel club): creazione dell'atleta con nazionale e club, centro carriera (atleta, prossima gara
// della stagione, competizioni, obiettivi, classifica di A1, calendario, bacheca e stagioni passate), gara giocata o simulata, fine
// stagione con il cambio di club. La logica è in carriera.js; qui solo schermate, salvataggio e gara.
import { $ } from './hud.js';
import { bandiera } from './dati/bandiere.js';
import { CHIAVE, RUOLI, STAT_NOMI, aggiungiAtleta, convocati, listaPartita, liste, rosa, squadra, squadre, togliAtleta, tutti } from './dati/rose.js';
import { formazioni } from './giocatori.js';
import { stat } from './statistiche.js';
import { teams } from './stato.js';
import { PERIOD_LEN } from './costanti.js';
import { COMPETIZIONI, nomeFase } from './tornei.js';
import { CARRIERA, CLUB_CARRIERA, classificaA1, convertiCarriera, creaCarriera, esitiCompetizioni, gareStagione, nuovaStagione, progressoObiettivo, prossimaPartita,
  registraGara, schedaAtleta, simulaGara, stagioneTesto, totaliStagione, valutazione } from './carriera.js';

const CHIAVE_SALVA='pallanuoto-carriera';
const nome=c=>squadra(c)?.nome||c;
const virgola=v=>v==null?'—':String(Math.round(v*10)/10).replace('.',',');
// versione 2 (club); la versione 1 (v1.44, solo nazionale) resta letta per farla continuare nel club
function leggiCarriera(){ try{ const c=JSON.parse(localStorage.getItem(CHIAVE_SALVA)); return c&&c.atleta&&(c.versione===2&&c.competizioni||c.versione===1)?c:null; }catch(e){ return null; } }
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
  if(e.titolo) return e.titolo; if(e.medaglia) return `Medaglia di ${e.medaglia}`; if(e.posto) return `${e.posto}° posto`; if(e.concluso) return 'Eliminati';
  const iniziata=c?.competizioni[e.tipo]?.partite.some(p=>p.golCasa!=null&&(p.casa===e.squadra||p.ospite===e.squadra));
  return c&&!iniziata?QUANDO[e.tipo](c.anno):nomeFase(e.fase);
}
const sfida=p=>`<span class="carriera-sfida">${bandiera(p.casa)} ${nome(p.casa)} – ${nome(p.ospite)} ${bandiera(p.ospite)}</span>`;

function disegnaCreazione(){
  const naz=[...squadre].sort((a,b)=>a.nome.localeCompare(b.nome,'it'));
  $('carrieraContenuto').innerHTML=`
    <p class="soprattitolo">DALLA SERIE A1 ALLA NAZIONALE</p><h1 class="titolo-sezione">CREA IL TUO ATLETA.</h1>
    <p class="testo-tenue">Si parte a ${CARRIERA.eta} anni con statistiche basse. Gioca la Serie A1 con il tuo club, la Champions League se il club è qualificato e con la nazionale Europei, Mondiali e Olimpiadi, secondo l’anno.</p>
    <form class="carriera-form" id="carrieraForm" autocomplete="off">
      <label>Nome<input id="carNome" maxlength="18" required placeholder="Nome"></label>
      <label>Cognome<input id="carCognome" maxlength="18" required placeholder="Cognome"></label>
      <label>Ruolo<select id="carRuolo">${RUOLI.map((r,i)=>`<option value="${i}"${i===4?' selected':''}>${r}</option>`).join('')}</select></label>
      <label>Mano<select id="carMano"><option value="D">Destra</option><option value="S">Sinistra</option></select></label>
      <label>Numero<select id="carNumero">${Array.from({length:15},(_,i)=>`<option${i+1===9?' selected':''}>${i+1}</option>`).join('')}</select></label>
      <label>Nazionale<select id="carNazionale">${naz.map(q=>`<option value="${q.codice}"${q.codice==='ITA'?' selected':''}>${q.nome}</option>`).join('')}</select></label>
      <label>Club di Serie A1<select id="carClub">${opzioniClub('PRO')}</select></label>
      <button type="submit" class="m-cta corta"><span><b>Inizia la carriera</b><small>Stagione ${stagioneTesto(CARRIERA.annoInizio)} · campionato, coppe e nazionale</small></span><i>›</i></button>
    </form>`;
  $('carrieraForm').onsubmit=e=>{
    e.preventDefault();
    carriera=creaCarriera({ nome:$('carNome').value, cognome:$('carCognome').value, ruolo:+$('carRuolo').value, mano:$('carMano').value,
      numero:+$('carNumero').value, nazionale:$('carNazionale').value, club:$('carClub').value });
    salvaCarriera(); disegnaCarriera();
  };
}
// carriera della v1.44 (solo nazionale): si sceglie il club e si continua con livello, statistiche e stagioni passate
function disegnaConversione(){
  const a=carriera.atleta;
  $('carrieraContenuto').innerHTML=`
    <p class="soprattitolo">LA CARRIERA CONTINUA NEL CLUB</p><h1 class="titolo-sezione">${bandiera(carriera.nazionale)} #${a.num} ${a.nome} ${a.cognome}</h1>
    <p class="testo-tenue">Ora la carriera si gioca con un club di Serie A1, la Champions League e la nazionale. ${a.nome} tiene livello, statistiche e stagioni giocate: scegli il club.</p>
    <form class="carriera-form" id="carrieraConverti" autocomplete="off">
      <label>Club di Serie A1<select id="carClub">${opzioniClub('PRO')}</select></label>
      <button type="submit" class="m-cta corta"><span><b>Continua nel club</b><small>Stagione ${stagioneTesto(CARRIERA.annoInizio)}</small></span><i>›</i></button>
    </form>`;
  $('carrieraConverti').onsubmit=e=>{ e.preventDefault(); carriera=convertiCarriera(carriera,$('carClub').value); salvaCarriera(); disegnaCarriera(); };
}

function sezioneFine(c){
  const E=c.esitoStagione, T=totaliStagione(c), succ=stagioneTesto(c.anno+1);
  return `<div class="torneo-prossima carriera-fine"><div><p class="soprattitolo">STAGIONE ${stagioneTesto(c.anno)} CONCLUSA</p>
      <h2>${E.trofei.length?E.trofei.map(t=>t.titolo).join(' · '):E.esiti.map(e=>`${e.nome}: ${esitoTesto(e,c)}`).join(' · ')}</h2>
      <p class="testo-tenue">${E.raggiunti.length} obiettivi su ${c.obiettivi.length} · ${c.atleta.ruolo===0?`${T.parate} parate`:`${T.gol} gol`} · voto medio ${virgola(T.voto)} · bonus ${E.bonus} esperienza</p></div></div>
    <form class="carriera-form carriera-mercato" id="carrieraMercato"><label>Club della stagione ${succ}<select id="carrieraClub">${opzioniClub(c.club)}</select></label>
      <button type="submit" class="m-cta corta" id="carrieraStagione"><span class="m-play"></span><span><b>Inizia la stagione ${succ}</b><small>Un anno in più, nuovi calendari</small></span><i>›</i></button></form>`;
}
function sezioneProssima(c,m){
  const p=m.partita, a=c.atleta, conClub=m.squadra===c.club;
  return `<div class="torneo-prossima"><div><p class="soprattitolo">${etichettaGara(m.tipo,p).toUpperCase()}</p><h2>${bandiera(p.casa)}<span>${nome(p.casa)}</span><i>VS</i><span>${nome(p.ospite)}</span>${bandiera(p.ospite)}</h2></div><span class="tag-tu">TU: #${a.num} · ${conClub?'CLUB':'NAZIONALE'}</span></div>
    <div class="torneo-azioni"><button type="button" class="m-cta corta" id="carrieraGioca"><span class="m-play"></span><span><b>Gioca la prossima</b><small>Sei titolare, il voto è tuo</small></span><i>›</i></button>
      <button type="button" class="azione-secondaria" id="carrieraSimula">Simula la gara · senza voto né esperienza</button></div>
    ${ultimaSimulata?`<p class="nota-torneo" id="carrieraSimulata">${ultimaSimulata}</p>`:''}`;
}

export function disegnaCarriera(){
  if(!$('carrieraContenuto')) return;
  if(!carriera){ disegnaCreazione(); return; }
  if(carriera.versione===1){ disegnaConversione(); return; }
  const c=carriera, a=c.atleta, m=prossimaPartita(c); salvaCarriera();
  const chiave=CHIAVE[a.ruolo], elenco=a.ruolo===0?MOSTRATE.portiere:MOSTRATE.movimento;
  const finita=c.statoStagione==='finita', tabella=classificaA1(c), gare=gareStagione(c), giocate=gare.filter(g=>g.partita.golCasa!=null);
  const riga=({ tipo, partita:p })=>`<div class="calendario-riga${p.golCasa==null?'':' tua-partita'}"><span><small>${etichettaGara(tipo,p)}</small>${sfida(p)}</span><b>${risultato(p)}${p.golCasa==null?'':p.voto==null?' · s.v.':` · voto ${virgola(p.voto)}`}</b></div>`;
  $('carrieraContenuto').innerHTML=`
    <div class="torneo-intestazione"><div><p class="soprattitolo">STAGIONE ${stagioneTesto(c.anno)} · ${a.eta} ANNI · ${RUOLI[a.ruolo].toUpperCase()}</p>
      <h1 class="titolo-sezione">#${a.num} ${a.nome} ${a.cognome}</h1>
      <p class="carriera-squadre">${bandiera(c.club)} ${nome(c.club)} <i>·</i> ${bandiera(c.nazionale)} ${nome(c.nazionale)}</p></div>
      <div class="carriera-ovr"><b>${valutazione(c)}</b><small>OVR</small></div></div>
    <div class="carriera-livello"><span>Livello ${a.livello}</span><div class="carriera-barra"><i style="width:${Math.round(100*a.xp/CARRIERA.livello)}%"></i></div><small>${a.xp}/${CARRIERA.livello} esperienza</small></div>
    <div class="carriera-stat">${elenco.map(k=>`<span class="${chiave.includes(k)?'chiave':''}"><small>${STAT_NOMI[k]||k}</small><b>${a.s[k]}</b></span>`).join('')}</div>
    ${finita?sezioneFine(c):m?sezioneProssima(c,m):''}
    <div class="torneo-colonne">
      <section><h3 class="etichetta-sezione">La stagione</h3><div class="carriera-obiettivi carriera-competizioni">${esitiCompetizioni(c).map(e=>`<div class="${e.titolo?'fatto':''}"><span>${bandiera(e.squadra)}</span><span>${e.nome}</span><b>${esitoTesto(e,c)}</b></div>`).join('')}</div>
        <h3 class="etichetta-sezione">Obiettivi</h3><div class="carriera-obiettivi">${c.obiettivi.map(o=>{ const g=progressoObiettivo(c,o);
        return `<div class="${g.ok?'fatto':''}"><span>${g.ok?'✓':'○'}</span><span>${o.testo}</span><b>${o.id==='voto'?virgola(g.valore):o.id==='posto'?(g.valore?g.valore+'°':'—'):g.valore}</b></div>`; }).join('')}</div>
        <h3 class="etichetta-sezione">Serie A1 · stagione regolare</h3><table class="carriera-classifica"><tr><th></th><th>Squadra</th><th>G</th><th>V</th><th>P</th><th>DR</th><th>Pt</th></tr>${tabella.map((r,i)=>`<tr class="${r.codice===c.club?'tua':''}"><td>${i+1}</td><td>${bandiera(r.codice)} ${nome(r.codice)}</td><td>${r.giocate}</td><td>${r.vinte}</td><td>${r.perse}</td><td>${r.differenzaReti>0?'+':''}${r.differenzaReti}</td><td><b>${r.punti}</b></td></tr>`).join('')}</table></section>
      <section><h3 class="etichetta-sezione">Le tue partite · ${giocate.length} di ${gare.length}</h3>${giocate.slice(-5).reverse().map(riga).join('')||'<p class="testo-tenue">Ancora nessuna gara giocata.</p>'}
        <details class="calendario-fase carriera-calendario"><summary>Tutto il calendario <span>${gare.length} gare</span></summary>${gare.map(riga).join('')}</details>
        ${c.bacheca.length?`<h3 class="etichetta-sezione">Bacheca · ${c.bacheca.length}</h3><div class="carriera-obiettivi carriera-bacheca">${c.bacheca.map(t=>`<div class="fatto ${t.medaglia}"><span>${bandiera(t.squadra)}</span><span>${t.titolo}</span><b>${t.stagione}</b></div>`).join('')}</div>`:''}
        ${c.storico.length?`<h3 class="etichetta-sezione">Stagioni passate</h3>${c.storico.map(s=>`<div class="calendario-riga"><span><small>${s.anno?stagioneTesto(s.anno):`Stagione ${s.stagione}`} · ${s.eta} anni · OVR ${s.valutazione}</small><span class="carriera-sfida">${s.soloNazionale?`${bandiera(s.nazionale)} ${s.posto}° posto con la nazionale`:`${bandiera(s.club)} ${nome(s.club)} · ${s.raggiunti}/${s.obiettivi} obiettivi`}</span></span><b>${a.ruolo===0?s.parate+' parate':s.gol+' gol'} · ${virgola(s.voto)}</b></div>`).join('')}`:''}</section>
    </div>
    <p class="nota-torneo">Carriera salvata automaticamente dopo ogni gara. <button type="button" class="link-carriera" id="carrieraNuova">Nuova carriera</button></p>`;
  if($('carrieraGioca')) $('carrieraGioca').onclick=preparaGaraCarriera;
  if($('carrieraSimula')) $('carrieraSimula').onclick=()=>{
    const r=simulaGara(carriera); if(!r) return;
    const p=r.partita; ultimaSimulata=`Simulata: ${etichettaGara(r.tipo,p)} · ${nome(p.casa)} ${risultato(p)} ${nome(p.ospite)}`;
    salvaCarriera(); disegnaCarriera();
  };
  if($('carrieraMercato')) $('carrieraMercato').onsubmit=e=>{ e.preventDefault(); nuovaStagione(carriera,{ club:$('carrieraClub').value }); ultimaSimulata=null; salvaCarriera(); disegnaCarriera(); };
  $('carrieraNuova').onclick=()=>{ if(!window.confirm(`Cancellare la carriera di ${a.nome} ${a.cognome}? Statistiche e stagioni andranno perse.`)) return; carriera=null; ultimaSimulata=null; salvaCarriera(); disegnaCarriera(); };
}

// la lista della gara: l'atleta al posto del più debole del suo gruppo (portieri o giocatori di movimento) e titolare nel suo ruolo,
// nel club per Serie A1 e Champions, nella nazionale per Europei, Mondiali e Olimpiadi
function preparaGaraCarriera(){
  const c=carriera, m=c&&prossimaPartita(c); if(!m) return;
  annullaGaraCarriera(); ultimaSimulata=null;
  const k=m.squadra, p=m.partita, g=schedaAtleta(c);
  contesto={ k, id:g.id, lista:liste[k], formazione:formazioni[k], convocati:convocati[k] };
  delete convocati[k];
  const L=listaPartita(tutti(k).filter(x=>x.id!==g.id));
  const debole=L.filter(x=>(x.ruolo===0)===(g.ruolo===0)).sort((x,y)=>x.ovr-y.ovr)[0];
  aggiungiAtleta(k,g);
  liste[k]=L.map(x=>x===debole?g.id:x.id);
  const F=rosa(k).slice(0,7).map(x=>x.id), i=F.indexOf(g.id);
  if(i>=0) F[i]=F[g.ruolo]; F[g.ruolo]=g.id;
  formazioni[k]=F;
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
  const minuti=g?.minuti||0, intera=4*PERIOD_LEN/60;
  const portiere=c.atleta.ruolo===0&&minuti>=intera/2;
  const prestazione={ gol:g?.gol||0, tiri:g?.tiriP||0, falli:g?.pf||0, minuti, parate:portiere?stat.squadre[0].parate:0, subiti:portiere?teams[1].score:0 };
  const r=registraGara(c,{ tipo:m.tipo, id:m.id },{ golCasa:inCasa?t.score:teams[1].score, golOspite:inCasa?teams[1].score:t.score,
    ...(rigori?{ rigoriCasa:rigori.gol[inCasa?0:1], rigoriOspite:rigori.gol[inCasa?1:0] }:{}), prestazione });
  annullaGaraCarriera(); salvaCarriera();
  const crescite=r.crescite.map(x=>`${STAT_NOMI[x.stat]||x.stat} ${x.da}→${x.a}`).join(', ');
  const trofei=r.stagione?.trofei.map(x=>x.titolo).join(', ');
  return `${r.voto==null?'Senza voto: non sei entrato in acqua.':`Voto ${virgola(r.voto)}`} · +${r.xp} esperienza${crescite?` · ${crescite}`:''}${r.stagione?` · Stagione finita${trofei?`: ${trofei}`:''}`:''}`;
}
export function inizializzaCarriera(d){ dipendenze=d; }
