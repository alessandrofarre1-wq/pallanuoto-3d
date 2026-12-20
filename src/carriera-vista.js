// LA CARRIERA NEL MENU (v1.44): creazione dell'atleta, centro carriera (atleta, prossima gara, obiettivi, classifica, calendario,
// stagioni passate) e collegamento con la partita. La logica è in carriera.js; qui solo schermate, salvataggio e gara.
import { $ } from './hud.js';
import { bandiera } from './dati/bandiere.js';
import { CHIAVE, RUOLI, STAT_NOMI, aggiungiAtleta, convocati, listaPartita, liste, rosa, squadra, squadre, togliAtleta, tutti } from './dati/rose.js';
import { formazioni } from './giocatori.js';
import { stat } from './statistiche.js';
import { teams } from './stato.js';
import { PERIOD_LEN } from './costanti.js';
import { CARRIERA, classifica, creaCarriera, nuovaStagione, progressoObiettivo, prossimaPartita, registraGara, schedaAtleta, totaliStagione, valutazione } from './carriera.js';

const CHIAVE_SALVA='pallanuoto-carriera';
const nome=c=>squadra(c)?.nome||c;
const virgola=v=>v==null?'—':String(Math.round(v*10)/10).replace('.',',');
function leggiCarriera(){ try{ const c=JSON.parse(localStorage.getItem(CHIAVE_SALVA)); return c&&c.versione===1&&c.atleta?c:null; }catch(e){ return null; } }
function salvaCarriera(){ try{ if(carriera) localStorage.setItem(CHIAVE_SALVA,JSON.stringify(carriera)); else localStorage.removeItem(CHIAVE_SALVA); }catch(e){ /* senza memoria resta in questa sessione */ } }

let carriera=leggiCarriera(), gara=null, contesto=null, dipendenze=null;
export const carrieraSalvata=()=>carriera;
export const garaCarriera=()=>gara;

// statistiche mostrate: per il portiere quelle della porta, per gli altri quelle del gioco; le chiave del ruolo in evidenza
const MOSTRATE={ portiere:['rif','pos','usc','rig','pas','vis','res','dis','frz'], movimento:['vel','res','pot','pre','pas','vis','dif','dis','frz'] };

function disegnaCreazione(){
  const naz=[...squadre].sort((a,b)=>a.nome.localeCompare(b.nome,'it'));
  $('carrieraContenuto').innerHTML=`
    <p class="soprattitolo">DAL PRIMO ALLENAMENTO ALLA NAZIONALE</p><h1 class="titolo-sezione">CREA IL TUO ATLETA.</h1>
    <p class="testo-tenue">Si parte a ${CARRIERA.eta} anni con statistiche basse. Gioca le partite della tua nazionale: voti, gol e obiettivi lo fanno crescere.</p>
    <form class="carriera-form" id="carrieraForm" autocomplete="off">
      <label>Nome<input id="carNome" maxlength="18" required placeholder="Nome"></label>
      <label>Cognome<input id="carCognome" maxlength="18" required placeholder="Cognome"></label>
      <label>Ruolo<select id="carRuolo">${RUOLI.map((r,i)=>`<option value="${i}"${i===4?' selected':''}>${r}</option>`).join('')}</select></label>
      <label>Mano<select id="carMano"><option value="D">Destra</option><option value="S">Sinistra</option></select></label>
      <label>Numero<select id="carNumero">${Array.from({length:15},(_,i)=>`<option${i+1===9?' selected':''}>${i+1}</option>`).join('')}</select></label>
      <label>Nazionale<select id="carNazionale">${naz.map(q=>`<option value="${q.codice}"${q.codice==='ITA'?' selected':''}>${q.nome}</option>`).join('')}</select></label>
      <button type="submit" class="m-cta corta"><span><b>Inizia la carriera</b><small>Stagione 1 · sei nazionali, cinque giornate</small></span><i>›</i></button>
    </form>`;
  $('carrieraForm').onsubmit=e=>{
    e.preventDefault();
    carriera=creaCarriera({ nome:$('carNome').value, cognome:$('carCognome').value, ruolo:+$('carRuolo').value, mano:$('carMano').value,
      numero:+$('carNumero').value, nazionale:$('carNazionale').value });
    salvaCarriera(); disegnaCarriera();
  };
}

export function disegnaCarriera(){
  if(!$('carrieraContenuto')) return;
  if(!carriera){ disegnaCreazione(); return; }
  const c=carriera, a=c.atleta, m=prossimaPartita(c); salvaCarriera();
  const chiave=CHIAVE[a.ruolo], elenco=a.ruolo===0?MOSTRATE.portiere:MOSTRATE.movimento;
  const T=totaliStagione(c), tabella=classifica(c), finita=c.statoStagione==='finita';
  const mie=c.partite.filter(p=>p.casa===c.nazionale||p.ospite===c.nazionale);
  const risultato=p=>p.golCasa==null?'—':`${p.golCasa}–${p.golOspite}`;
  $('carrieraContenuto').innerHTML=`
    <div class="torneo-intestazione"><div><p class="soprattitolo">STAGIONE ${c.stagione} · ${a.eta} ANNI · ${RUOLI[a.ruolo].toUpperCase()}</p>
      <h1 class="titolo-sezione">${bandiera(c.nazionale)} #${a.num} ${a.nome} ${a.cognome}</h1></div>
      <div class="carriera-ovr"><b>${valutazione(c)}</b><small>OVR</small></div></div>
    <div class="carriera-livello"><span>Livello ${a.livello}</span><div class="carriera-barra"><i style="width:${Math.round(100*a.xp/CARRIERA.livello)}%"></i></div><small>${a.xp}/${CARRIERA.livello} esperienza</small></div>
    <div class="carriera-stat">${elenco.map(k=>`<span class="${chiave.includes(k)?'chiave':''}"><small>${STAT_NOMI[k]||k}</small><b>${a.s[k]}</b></span>`).join('')}</div>
    ${finita?`<div class="torneo-prossima carriera-fine"><div><p class="soprattitolo">STAGIONE ${c.stagione} CONCLUSA</p><h2>${c.esitoStagione.posto}° posto · ${c.esitoStagione.raggiunti.length} obiettivi su ${c.obiettivi.length}</h2><p class="testo-tenue">${T.gol} gol · voto medio ${virgola(T.voto)} · bonus ${c.esitoStagione.bonus} esperienza</p></div></div>
      <div class="torneo-azioni"><button type="button" class="m-cta corta" id="carrieraStagione"><span class="m-play"></span><span><b>Inizia la stagione ${c.stagione+1}</b><small>Un anno in più, nuovo calendario</small></span><i>›</i></button></div>`
    :m?`<div class="torneo-prossima"><div><p class="soprattitolo">GIORNATA ${m.giornata} DI 5</p><h2>${bandiera(m.casa)}<span>${nome(m.casa)}</span><i>VS</i><span>${nome(m.ospite)}</span>${bandiera(m.ospite)}</h2></div><span class="tag-tu">TU: #${a.num}</span></div>
      <div class="torneo-azioni"><button type="button" class="m-cta corta" id="carrieraGioca"><span class="m-play"></span><span><b>Gioca la prossima</b><small>Sei titolare, il voto è tuo</small></span><i>›</i></button></div>`:''}
    <div class="torneo-colonne">
      <section><h3 class="etichetta-sezione">Obiettivi della stagione</h3><div class="carriera-obiettivi">${c.obiettivi.map(o=>{ const g=progressoObiettivo(c,o);
        return `<div class="${g.ok?'fatto':''}"><span>${g.ok?'✓':'○'}</span><span>${o.testo}</span><b>${o.id==='voto'?virgola(g.valore):o.id==='posto'?(g.valore?g.valore+'°':'—'):g.valore}</b></div>`; }).join('')}</div>
        <h3 class="etichetta-sezione">Classifica</h3><table class="carriera-classifica"><tr><th></th><th>Squadra</th><th>G</th><th>V</th><th>N</th><th>P</th><th>Gol</th><th>Pt</th></tr>${tabella.map((r,i)=>`<tr class="${r.codice===c.nazionale?'tua':''}"><td>${i+1}</td><td>${bandiera(r.codice)} ${r.codice}</td><td>${r.g}</td><td>${r.v}</td><td>${r.n}</td><td>${r.p}</td><td>${r.gf}–${r.gs}</td><td><b>${r.punti}</b></td></tr>`).join('')}</table></section>
      <section><h3 class="etichetta-sezione">Le tue partite</h3>${mie.map(p=>`<div class="calendario-riga tua-partita"><span><small>Giornata ${p.giornata}</small>${bandiera(p.casa)} ${p.casa} – ${p.ospite} ${bandiera(p.ospite)}</span><b>${risultato(p)}${p.golCasa==null?'':p.voto==null?' · s.v.':` · voto ${virgola(p.voto)}`}</b></div>`).join('')}
        ${c.storico.length?`<h3 class="etichetta-sezione">Stagioni passate</h3>${c.storico.map(s=>`<div class="calendario-riga"><span><small>Stagione ${s.stagione} · ${s.eta} anni · OVR ${s.valutazione}</small>${s.posto}° posto · ${s.raggiunti}/${s.obiettivi} obiettivi</span><b>${a.ruolo===0?s.parate+' parate':s.gol+' gol'} · ${virgola(s.voto)}</b></div>`).join('')}`:''}</section>
    </div>
    <p class="nota-torneo">Carriera salvata automaticamente dopo ogni gara. <button type="button" class="link-carriera" id="carrieraNuova">Nuova carriera</button></p>`;
  if($('carrieraGioca')) $('carrieraGioca').onclick=preparaGaraCarriera;
  if($('carrieraStagione')) $('carrieraStagione').onclick=()=>{ nuovaStagione(carriera); salvaCarriera(); disegnaCarriera(); };
  $('carrieraNuova').onclick=()=>{ if(!window.confirm(`Cancellare la carriera di ${a.nome} ${a.cognome}? Statistiche e stagioni andranno perse.`)) return; carriera=null; salvaCarriera(); disegnaCarriera(); };
}

// la lista della gara: l'atleta al posto del più debole del suo gruppo (portieri o giocatori di movimento) e titolare nel suo ruolo
function preparaGaraCarriera(){
  const c=carriera, m=c&&prossimaPartita(c); if(!m) return;
  annullaGaraCarriera();
  const naz=c.nazionale, g=schedaAtleta(c);
  contesto={ naz, id:g.id, lista:liste[naz], formazione:formazioni[naz], convocati:convocati[naz] };
  delete convocati[naz];
  const L=listaPartita(tutti(naz).filter(x=>x.id!==g.id));
  const debole=L.filter(x=>(x.ruolo===0)===(g.ruolo===0)).sort((x,y)=>x.ovr-y.ovr)[0];
  aggiungiAtleta(naz,g);
  liste[naz]=L.map(x=>x===debole?g.id:x.id);
  const F=rosa(naz).slice(0,7).map(x=>x.id), i=F.indexOf(g.id);
  if(i>=0) F[i]=F[g.ruolo]; F[g.ruolo]=g.id;
  formazioni[naz]=F;
  gara=m; dipendenze.prepara();
  dipendenze.scegliSquadre(naz,m.casa===naz?m.ospite:m.casa);
  document.querySelector('#vImpostazioni h2').textContent=`Carriera · Stagione ${c.stagione} · Giornata ${m.giornata}`;
  dipendenze.vai('impostazioni');
}
/** Toglie l'atleta dalla nazionale e rimette lista, formazione e convocati di prima (gara finita o lasciata). */
export function annullaGaraCarriera(){
  if(contesto){
    const k=contesto.naz;
    togliAtleta(k,contesto.id);
    if(contesto.lista===undefined) delete liste[k]; else liste[k]=contesto.lista;
    if(contesto.formazione===undefined) delete formazioni[k]; else formazioni[k]=contesto.formazione;
    if(contesto.convocati===undefined) delete convocati[k]; else convocati[k]=contesto.convocati;
  }
  contesto=null; gara=null;
}
/** Fischio finale di una gara della carriera: registra risultato e prestazione, salva e restituisce la riga per la schermata finale. */
export function chiudiGaraCarriera(){
  const c=carriera, m=gara; if(!c||!m) return null;
  const t=teams[0], g=t.rosa.find(x=>x.id===c.atleta.id), inCasa=m.casa===t.codice;
  const minuti=g?.minuti||0, intera=4*PERIOD_LEN/60;
  const portiere=c.atleta.ruolo===0&&minuti>=intera/2;
  const prestazione={ gol:g?.gol||0, tiri:g?.tiriP||0, falli:g?.pf||0, minuti, parate:portiere?stat.squadre[0].parate:0, subiti:portiere?teams[1].score:0 };
  const r=registraGara(c,m.id,{ golCasa:inCasa?t.score:teams[1].score, golOspite:inCasa?teams[1].score:t.score, prestazione });
  annullaGaraCarriera(); salvaCarriera();
  const crescite=r.crescite.map(x=>`${STAT_NOMI[x.stat]||x.stat} ${x.da}→${x.a}`).join(', ');
  return `${r.voto==null?'Senza voto: non sei entrato in acqua.':`Voto ${virgola(r.voto)}`} · +${r.xp} esperienza${crescite?` · ${crescite}`:''}${r.stagione?` · Stagione finita: ${r.stagione.posto}° posto`:''}`;
}
export function inizializzaCarriera(d){ dipendenze=d; }
