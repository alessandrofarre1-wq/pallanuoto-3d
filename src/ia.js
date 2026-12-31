// ================= IA =================
import { angoloPerRientro, avviaPallaInAngolo } from './palla-in-angolo.js';
import { azioneAperta, difensoriDavanti } from './statistiche.js';
import { dueControDue, postoDue, sceltaDue } from './due-contro-due.js';
import { targetUscita } from './uscita-portiere.js';
import { anticipaInAcqua, chiLanciareInAcqua, puntoInCorsa, puntoPresaAcqua } from './passaggio-acqua.js';
import { ARBITRO, DEF_DOWN, DEF_DOWN3, DEF_DOWN4, FORM, GW, HW, KICK_Z, MARK, SHOT_CLOCK, clamp, dist, rnd } from './costanti.js';
import { anticipoTarget, boaFrontePorta, centroTarget, leggiCentro, offertaInFinta } from './centroboa.js';
import { numeroPosizione, schemaSquadra, viciniPerimetro } from './schemi.js';
import { riparaAccoppiamenti, situazioneNumerica } from './situazione-numerica.js';
import { coperturaCambio, sostitutoLontano } from './difesa-cambi.js';
import { deveArrivare } from './difesa-intorno.js';
import { bersaglioAiuto, coordinaDifesa, presidiaPortatore, puoRecuperareUomo } from './difesa-coordinata.js';
import { giroCompiuto, pianoAttacco } from './ritmo-attacco.js';
import { ALZA_TIRA, CARICHE, FINALE, FINTA_CARICA, FINTA_SCARICO, GIRO_RICEZIONE, INDIETRO, POSTO_PRESO, RESPINTA, RITMO_ATTACCO as RA, SBLOCCO, SCIVOLO_FIANCO, SOTTO_PORTA, STACCO } from './taratura.js';
import { aggiornaEntrate, appoggioPerSchema, attesaEntrata, attesaSchema, schemaDovuto, schemaInRotazione, segnaSchema, centroAttacco, destinatarioEntrata, occupanteAttacco, occupaPosti, postoAttacco, postoCentro, preparaEntrata, preparaBloccoAutomatico, preparazioneBlocco, ricezioneAla, targetEntrata, inSchema, posizioneLetta } from './entrate.js';
import { FINTA_LATO, fintaDi, fintaLatoAttiva, stileFinta } from './finte.js';
import { fintaHaMotivo } from './finta-motivo.js';
import { avanzaUomo, avviaUomo, ePalo, perimetroUomo, postiUomo, postiUomoDi, scelti as sceltiUomo, trova as trovaUomo, SCELTI_COMPUTER } from './uomo-in-piu.js';
import { acquaLibera, inSpinta, puntoConPalla, tiraDalPalo } from './uomo-in-piu-movimento.js';
import { doFake, falloSenzaPalla, foul, targetDopoFallo, tiroLiberoVietato, timeout } from './regole.js';
import { annuncia as notifica } from './cronaca.js';
import { allPlayers, ball, ctrl, fight, game, goalX, other, ownGoalX, teams } from './stato.js';
import { passoPalombella } from './palombella-portiere.js';
import { paloCoperto } from './muro.js';
import { postoEmme, treNonTira, uomoAlTre } from './zona-emme.js';
import { aggiornaZona, esceSuUomo, postoZona, tornaAZona } from './zona-mista.js';
import { SPECIALI, aiControfuga, aiPalombella, occasioneControfuga, occasionePalombella, palombella, sceltaTiroArea, tiroSpeciale } from './controfuga.js';
import { girataComputer } from './girata-tiro.js';
import { vivacita } from './estro.js';
import { avviaTiroAlVolo, bestPassTarget, diSchiena, doPass, doShoot, entrataPronta, laneClear, liberoDavanti, occasioneBoa, openness, passaggioVicolo, passLaneRisk, shotKind, situazioneTiro, startAct, tempoVoloPassaggio } from './tiri.js';
import { aggiornaSmarcamento, targetSmarcamento } from './smarcamento.js';
import { aggiornaStacco, daStacco, scartoComputer, staccoServibile, targetStacco } from './gesti-acqua.js';
import { aggiornaScivolo, attesaScivolo, chiamaScivolo, daScivolo, scivoloDi, scivoloPrecede, scivoloServibile, sorpresoDalloScivolo, suFianco, targetScivolo } from './scivolo-fianco.js';
import { giroDopo } from './giro-ricezione.js';
import { bersaglioScivolo, faseScivolo, guardaScivolo, provaScivolo } from './scivola-indietro.js';
import { avanzaControZona, dentroDoppio, doppio, postoDoppio, schemaControDifesa } from './lettura-difesa.js';
import { trattieneDueMani } from './decisione-parata.js';
import { portiereScappa } from './portiere-scappa.js';
import { CIRCOLAZIONE, CONTROFUGA, RETROPASSAGGIO, LETTURA_DIFESA, COSTRUZIONE, DIFESA_COORDINATA, POSIZIONE_DIFESA, ZONA_EMME, ZONA_MISTA, ENTRATA, FINE_AZIONE, FINTA_RITMO, MOVIMENTI_ATTACCO as M, OCCASIONE_CHIARA, OCCASIONE_PALESE, VANTAGGIO, TRANSIZIONE, UOMO_SCHEMI, PAZIENZA, RIENTRO_SCAMBI, RIPARTENZA, SCATTI, SUPERIORITA, TIMEOUT, TIRO_LIBERATO, USCITA_PORTIERE, PORTIERE_FELINO, SCHEMI_PRESSING, MARCATURA, RADDOPPIO, SPAZI, STAT_PARTITA, pesata } from './taratura.js';      // numeri del bilanciamento
export { CIRCOLAZIONE, COSTRUZIONE, ENTRATA, FINE_AZIONE, OCCASIONE_CHIARA, PAZIENZA, RIENTRO_SCAMBI, RIPARTENZA, SCATTI, SUPERIORITA, TIMEOUT, TIRO_LIBERATO, USCITA_PORTIERE };
// Il confronto riguarda i giocatori di movimento, come il conteggio in exclude().
// 6v4 è riconosciuto; i posti della superiorità restano quelli esistenti del 6v5.
export function manUp(t){ return situazioneNumerica(t,other(t)).scarto>0; }
export function manDown(t){ return situazioneNumerica(t,other(t)).scarto<0; }
export function paritaPiena(t){ return situazioneNumerica(t,other(t)).paritaPiena; }
// v1.26 (punto 07): dopo quanti secondi di superiorità si cerca il tiro pulito; con due uomini in più (6v4, 5v3) molto prima
export function attesaSuperiorita(t){ return situazioneNumerica(t,other(t)).scarto>=2?SUPERIORITA.doppia:SUPERIORITA.pronta; }
// l'uomo che marca p: di regola quello del ruolo (MARK); dopo un CAMBIO DI MARCATURA su un'entrata («time switching», Nitzkowski e
// manuale USA Water Polo) i due difensori si scambiano gli uomini per qualche secondo
export function uomoDi(p){
  const t=p.team,o=other(t);let a=t.accoppiamenti;
  if(!a||a.uomini.some(q=>q&&!o.players.includes(q))||game.time<a.tempo){
    a=t.accoppiamenti={uomini:t.players.map(d=>o.players[MARK[d.i]]),tempo:game.time};
    // Soltanto all'avvio: il marcatore specialista prende chi occupa davvero il centro.
    // I movimenti successivi conservano queste identità, fino a una consegna letta in acqua.
    const centro=centroAttacco(o),specialisti=t.players.filter(d=>!d.isGK&&!d.excluded&&!d.uscendo&&(d.scheda?.ruolo===6||!d.scheda&&d.i===6));
    const specialista=specialisti.sort((u,v)=>(v.s?.dif??0)-(u.s?.dif??0))[0]||t.players[6];
    const precedente=centro&&a.uomini.indexOf(centro);
    if(specialista&&precedente>0&&precedente!==specialista.i){
      a.uomini[precedente]=a.uomini[specialista.i];a.uomini[specialista.i]=centro;
    }
    t.scambio=null;
  }
  a.uomini=riparaAccoppiamenti(t,o,a.uomini,ctrl);
  a.tempo=game.time;return a.uomini[p.i]||o.players[MARK[p.i]];
}
// Uomo in più (v0.44): posti della fase in corso dello schema chiamato, altrimenti il 4-2 della strategia
export const postiSup = t => postiUomo(t,schemaSquadra(t).superiorita);
// in superiorità è «palo» chi occupa un posto davanti alla porta nella fase in corso (non più solo centroboa e punto)
export function paloUomo(p){ return !p.isGK&&manUp(p.team)&&ePalo(postiSup(p.team)[p.i-1]); }
export function viciniUomo(t,a,b){
  const o=perimetroUomo(postiSup(t)),ia=o.indexOf(a),ib=o.indexOf(b);
  return ia>=0&&ib>=0&&Math.abs(ia-ib)===1;
}
// schemi del computer: i tre di base (la squadra umana usa i tre scelti nella sezione «Uomo in più»)
export const schemiUomo = t => t.human ? sceltiUomo() : SCELTI_COMPUTER.map(trovaUomo).filter(Boolean);
// il giocatore chiama uno dei suoi schemi (i = 0, 1, 2); null = torna al 4-2 della strategia
export function chiamaUomo(t,i){
  const sc=schemiUomo(t)[i]||null; avviaUomo(t,sc,game.time); if(t.uomo) t.uomo.possT=game.possT; t.uomoPossT=game.possT;
  t.uomoScelta=t.uomoT0;      // v0.92: in questa superiorità il giocatore ha scelto (anche la base): niente schema automatico
  return sc;
}
export function startCut(p,dovuto=false,preparato=null){
  if(!dovuto&&(!p.team.human||game.autoplay)&&game.time<(p.team.entrataDopo||0))return false;
  // v1.16 (Ale 9/12): il computer non taglia e non blocca durante la transizione (contropiede, che finisce con la squadra schierata)
  if((!p.team.human||game.autoplay)&&p.team.contro)return false;
  // v2.13: un movimento alla volta, il taglio aspetta che il compagno abbia finito di scivolare di fianco (scivolo-fianco.js); la chiamata di chi gioca no
  if((!p.team.human||game.autoplay)&&scivoloPrecede(p.team))return false;
  // v1.30 (Ale: «i blocchi che provocano le ammucchiate, di solito non vengono fatti insieme»): uno schema alla volta, niente taglio
  // con blocco mentre il centro sta ruotando (falso centro)
  if((!p.team.human||game.autoplay)&&p.team.rotazioneCentro?.possT===game.possT)return false;
  if(p.isGK||p.excluded||p.uscendo||ball.holder===p||!paritaPiena(p.team)||p.team.players.some(q=>q!==p&&q.cut)) return false;
  if(preparato){
    const bl=preparato.bloccante,pt=preparato.punto;
    if(!bl||bl===ctrl||bl===ball.holder||bl.isGK||bl.excluded||bl.uscendo||!pt||
      !Number.isFinite(pt.x)||!Number.isFinite(pt.z)||dist(bl,pt)>M.bloccoVicino||dist(p,pt)<=1.1)return false;
  }
  const t=p.team, side=Math.abs(p.z)<0.5?(rnd()<0.5?1:-1):Math.sign(p.z);
  p.cut={t0:game.time,phase:0,x:goalX(t)-t.dir*2.6,z:side*1.7}; p.cutT=game.time;t.entrataDopo=game.time+ENTRATA.ogni;
  const posto=postoAttacco(p);
  const liberi=t.players.filter(q=>q!==p&&q!==preparato?.bloccante&&q!==ball.holder&&q!==ctrl&&!q.isGK&&!q.excluded&&!q.uscendo);
  const pronta=preparato?.copertura;
  const cover=pronta&&pronta.team===t&&!pronta.excluded&&!pronta.uscendo&&pronta!==p&&pronta!==preparato.bloccante?pronta:liberi
    .sort((a,b)=>(postoAttacco(b)===6?10:0)+Math.abs(goalX(t)-b.x)-(postoAttacco(a)===6?10:0)-Math.abs(goalX(t)-a.x))[0];
  const coperto=preparato?.bloccante&&postoAttacco(preparato.bloccante)===6?6:posto;
  if(cover) t.copertura={chi:cover,entrante:p,possT:game.possT,d:Math.max(6.8,schemaSquadra(t).attacco[coperto-1][0]),z:schemaSquadra(t).attacco[coperto-1][1],punto:coperto===6&&!!pronta};
  // Punto di blocco fisso, passaggio a lato e uscita: i due attaccanti non
  // inseguono lo stesso difensore e non restano uno sopra l'altro dopo il blocco.
  const dif=other(t).players.find(q=>!q.excluded&&!q.isGK&&uomoDi(q)===p);
  t.blocco=null;
  if(dif){
    const dx=p.cut.x-dif.x,dz=p.cut.z-dif.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;
    const punto=preparato?.punto||{x:dif.x+ux*.95,z:dif.z+uz*.95};
    const bl=preparato?.bloccante||t.players.filter(q=>q!==p&&q!==cover&&q!==ball.holder&&q!==ctrl&&!q.isGK&&!q.excluded&&!q.uscendo&&q!==centroAttacco(t))
      .sort((a,b)=>dist(a,punto)-dist(b,punto))[0];
    if(bl&&dist(bl,punto)<M.bloccoVicino&&dist(p,punto)>1.1){
      const lato=(p.x-punto.x)*(-uz)+(p.z-punto.z)*ux>=0?1:-1;
      const via={x:punto.x-uz*lato*M.bloccoScarto,z:punto.z+ux*lato*M.bloccoScarto};
      const uscita={x:goalX(t)-t.dir*M.uscitaProfondita,z:side*M.uscitaLato};
      p.cut.via=via;
      t.blocco={chi:bl,su:dif,entrante:p,punto,via,uscita,ux,uz,possT:game.possT,t0:game.time,
        fino:game.time+M.bloccoDurata,fase:'blocco',fatto:false,chiamata:preparato?.chiamata||null};
    }
  }
  return true;
}
function aggiornaBlocco(t){
  const b=t.blocco;if(!b)return;
  const valido=game.possTeam===t&&game.possT===b.possT&&paritaPiena(t)&&
    [b.chi,b.su,b.entrante].every(p=>!p.excluded&&!p.uscendo)&&b.chi!==ctrl&&
    (b.entrante.cut||ball.holder===b.entrante||b.fase!=='blocco');
  if(!valido||game.time>b.fino){
    if(b.entrante.cut)delete b.entrante.cut.via;
    t.blocco=null;return;
  }
  if(b.fase==='blocco'){
    // v1.19 (consegna, punto 05): il tagliante ha ricevuto prima della sosta. Il punto d'uscita scelto all'avvio era dalla stessa
    // parte del taglio: si rilegge ora, lontano da chi ha la palla e con la linea di passaggio libera (scegliUscitaBlocco).
    if(!b.entrante.cut){b.fase='uscita';b.fino=game.time+M.uscitaDurata;b.uscita=scegliUscitaBlocco(t,b);b.riprovaUscita=game.time+M.riprovaUscita;return;}
    // Il contatto è osservato sui corpi. Nessuno stun assegnato dal copione:
    // il difensore aggira il blocco o lo consegna al compagno con la normale IA.
    if(!b.fatto&&game.state==='play'&&dist(b.chi,b.su)<.85&&b.chi.contactT>0&&b.su.contactT>0){
      b.fatto=true;t.blocchi=(t.blocchi||0)+1;
      const dx=b.su.x-b.chi.x,dz=b.su.z-b.chi.z,L=Math.hypot(dx,dz)||1;
      const addosso=((b.chi.vx||0)*dx+(b.chi.vz||0)*dz)/L;
      if(addosso>.5&&rnd()<.12*ARBITRO){falloSenzaPalla(b.chi,b.su,`blocco in movimento sul #${b.su.num} lontano dalla palla`);return;}
    }
    const e=b.entrante,oltre=(e.x-b.punto.x)*b.ux+(e.z-b.punto.z)*b.uz;
    const laterale=Math.abs((e.x-b.punto.x)*(-b.uz)+(e.z-b.punto.z)*b.ux);
    // Essere oltre il piano del blocco non basta: prima si supera la spalla
    // del compagno, altrimenti la diagonale lo attraversa e i due si incastrano.
    if(dist(e,b.via)<M.bloccoArrivo||oltre>.35&&laterale>=M.bloccoLatoMin){
      delete e.cut.via;b.fase='sosta';b.uscitaDa=game.time+M.bloccoSosta;
      b.fino=game.time+M.bloccoSosta+M.uscitaDurata;
    }
  }else if(b.fase==='sosta'&&game.time>=b.uscitaDa){b.fase='uscita';b.uscita=scegliUscitaBlocco(t,b);b.riprovaUscita=game.time+M.riprovaUscita;}
  else if(b.fase==='uscita'&&game.time>=b.riprovaUscita&&ball.holder?.team===t&&ball.holder!==b.chi){
    b.riprovaUscita=game.time+M.riprovaUscita;
    if(b.uscitaChiusa||ball.holder!==b.portatoreUscita||uscitaOccupata(t,b,b.uscita))b.uscita=scegliUscitaBlocco(t,b);
  }
}
function uscitaOccupata(t,b,q){
  if(dist(q,b.entrante.cut||b.entrante)<2)return true;
  const dx=q.x-b.chi.x,dz=q.z-b.chi.z,L2=dx*dx+dz*dz;
  return t.players.some(p=>{
    if(p===b.chi||p.isGK||p.excluded||p.uscendo)return false;
    if(dist(p,q)<1.05)return true;
    // Dopo il blocco due spalle possono essere ancora a contatto. Si può
    // uscire allontanandosi dal compagno, ma non passarci attraverso.
    const u=((p.x-b.chi.x)*dx+(p.z-b.chi.z)*dz)/(L2||1);
    return u>0&&u<1&&Math.hypot(p.x-b.chi.x-u*dx,p.z-b.chi.z-u*dz)<1.05;
  });
}
function scegliUscitaBlocco(t,b){
  const h=ball.holder?.team===t?ball.holder:null;
  b.portatoreUscita=h;
  if(!h){b.uscitaChiusa=true;return {x:b.chi.x,z:b.chi.z};}
  const gx=goalX(t),side=Math.sign(b.uscita.z)||1;
  let best={x:b.chi.x,z:b.chi.z},score=-Infinity;
  for(const [d,z] of [[M.uscitaProfondita,M.uscitaLato],...M.usciteAlternative]){
    const q={x:gx-t.dir*d,z:side*z};
    if(dist(q,b.chi)>3.4||Math.hypot(gx-q.x,q.z)>OCCASIONE_PALESE.largo.distanza||uscitaOccupata(t,b,q))continue;
    let spazio=3;
    for(const p of other(t).players)if(!p.excluded&&!p.uscendo)spazio=Math.min(spazio,dist(p,q));
    const s=spazio*1.5+(laneClear(h,q.x,q.z,t,.6)?2:0)-dist(q,b.chi)*.2-d*.08;
    if(s>score){score=s;best=q;}
  }
  b.uscitaChiusa=score===-Infinity;return best;
}
// Il marcatore superato alle spalle non chiude automaticamente la porta.
// Si legge la finestra reale, conservando aiuti, portiere e rischio del servizio.
export function uscitaBloccoPronta(p){
  const b=p.team.blocco,t=p.team,gx=goalX(t),dg=Math.hypot(gx-p.x,p.z);
  if(!b||b.uscitaChiusa||game.possTeam!==t||b.possT!==game.possT||game.time>b.fino||b.chi!==p||b.fase!=='uscita'||dist(p,b.punto)<.8||p.excluded||p.uscendo||dg>OCCASIONE_PALESE.largo.distanza||
    Math.abs(gx-p.x)/Math.max(.1,dg)<.65||!laneClear(p,gx,0,t,OCCASIONE_PALESE.largo.corridoio))return false;
  const dx=(gx-p.x)/dg,dz=-p.z/dg;
  return !other(t).players.some(d=>!d.excluded&&!d.uscendo&&
    (d.isGK?dist(d,p)<OCCASIONE_PALESE.portiere:dist(d,p)<1.6&&(uomoDi(d)!==p||((d.x-p.x)*dx+(d.z-p.z)*dz)>-.3)));
}
export function destinatarioBlocco(p){
  const b=p.team.blocco;if(!b||b.possT!==game.possT||game.time>b.fino)return null;
  const buono=m=>m!==p&&!m.excluded&&!m.uscendo&&!sostitutoLontano(m)&&laneClear(p,m.x,m.z,p.team,.55)&&passLaneRisk(p,m)<.25;
  if(b.entrante.cut&&entrataPronta(b.entrante)&&buono(b.entrante))return b.entrante;
  const m=b.chi;
  if(b.fase==='uscita'&&buono(m)&&uscitaBloccoPronta(m))return m;
  return null;
}
// Un solo tagliante e una copertura: l'editor sceglie il ruolo, la situazione decide quando parte.
export function aggiornaSchemi(t){
  const s=schemaSquadra(t);
  aggiornaScivolo(t);      // v2.13: scivolamento di fianco per il tiro al volo; viene prima degli altri movimenti, che lo aspettano (scivoloPrecede)
  aggiornaBlocco(t);
  // uomo in più: il computer sceglie uno dei suoi schemi a ogni nuova superiorità; il giocatore lo chiama lui (callPlay)
  if(t.human&&!game.autoplay&&t.uomo&&!(manUp(t)&&game.possTeam===t)){      // fine della superiorità: com'è andato lo schema chiamato
    notifica('avviso',t.uomo.saltato?`${t.uomo.schema.sigla||t.uomo.schema.nome}: fasi saltate`:`${t.uomo.schema.sigla||t.uomo.schema.nome}: schema eseguito`,{durata:1.2,registro:false}); t.uomo=null; }
  if(manUp(t)&&game.possTeam===t){
    if(t.uomoPossT!==game.possT){ t.uomoPossT=game.possT; t.uomo=null; t.uomoT0=game.time;
      if(!t.human||game.autoplay){ const l=schemiUomo(t); if(l.length){ avviaUomo(t,l[Math.floor(rnd()*l.length)],game.time); t.uomo.possT=game.possT; } } }
    // v0.92 (UOMO_SCHEMI.auto; Ale: «l'AI del mio attacco: lo schema non parte»): se il giocatore non chiama niente, dopo qualche secondo
    // la sua squadra parte da sola con il primo dei suoi schemi che si muove (più di una fase); prima restava il 4-2 fermo
    if(t.human&&!game.autoplay&&!t.uomo&&t.uomoScelta!==t.uomoT0&&game.time-t.uomoT0>=UOMO_SCHEMI.auto){
      t.uomoScelta=t.uomoT0; const sc=schemiUomo(t).find(x=>x.fasi.length>1);
      if(sc){ avviaUomo(t,sc,game.time); t.uomo.possT=game.possT; t.uomo.auto=true; notifica('avviso',`Uomo in più: ${sc.sigla||sc.nome}`,{durata:1.4,registro:false}); }
    }
    if(t.uomo){
      // arrivati: in media a meno di 1,6 m dai posti della fase (chi ha la palla e il giocatore controllato non contano)
      const f=t.uomo.schema.fasi[t.uomo.fase].posti,gx=goalX(t); let s2=0,n=0;
      for(const q of t.players){ if(q.isGK||q.excluded||q===ball.holder||q===ctrl) continue; const [d,z]=f[q.i-1]; s2+=Math.hypot(q.x-(gx-t.dir*d),q.z-z*t.dir); n++; }
      avanzaUomo(t,game.time,!n||s2/n<1.6);
    }
  } else if(t.uomo||t.uomoPossT!=null){ t.uomo=null; t.uomoPossT=null; }
  if(!t.schemaStato||t.schemaStato.possT!==game.possT||t.schemaStato.schema!==s){
    // v0.66: il computer, in ENTRATA.azione delle sue azioni in parità, manda in entrata un mezzo (Pos. 2 o 3) anche se lo schema
    // non la prevede (prima giocava sempre l'«Arco» e non entrava mai); lo schema del giocatore resta quello che ha scelto lui.
    // Con l'uomo in più o in meno non si entra: lì il sorteggio non si fa (la sequenza del caso resta quella di prima)
    const pari=game.possTeam===t&&paritaPiena(t);
    const entrata=s.entrata||(pari&&(!t.human||game.autoplay)&&rnd()<ENTRATA.azione?(rnd()<0.5?4:5):0);
    t.schemaStato={possT:game.possT,schema:s,next:game.time+0.6,entrata}; t.copertura=null; t.aiutoStato=null;
    for(const p of t.players) p.cut=null;
  }
  aggiornaEntrate(t);
  if(game.possTeam===t) postoPreso(t);      // v2.77: chi porta palla sul posto di un compagno se lo tiene
  // v1.28: prima lo schema di turno nel giro (uscita del centro, taglio dell'ala; entrate.js schemaInRotazione), poi il blocco preparato
  if(game.possTeam===t&&!scivoloPrecede(t)&&pianoAttacco(t).chiusura>=LETTURA_DIFESA.tempo&&!vantaggioAttacco(t)&&!liberoDavanti(ball.holder,OCCASIONE_PALESE.largo))schemaControDifesa(t)||pianoAttacco(t).chiusura>=SCHEMI_PRESSING.tempo&&schemaInRotazione(t)||pianoAttacco(t).chiusura>=SCHEMI_PRESSING.tempo&&preparaBloccoAutomatico(t);
  const preparato=preparazioneBlocco(t);
  if(preparato?.pronto&&startCut(preparato.p,true,{bloccante:preparato.m,punto:preparato.punto,copertura:preparato.copertura,chiamata:'P'})){
    t.chiamataAttacco=null;if(!preparato.contata)segnaSchema(t,'P');
  }
  // Tagli e blocchi di parità richiedono tutti i sei giocatori per parte.
  // In 5v5/4v4 restano i posti degli atleti vivi, senza riempire il sesto slot.
  aggiornaSmarcamento(t);
  aggiornaStacco(t);      // v1.84
  for(const p of t.players) if(p.cut&&(p.excluded||p.uscendo||game.time-p.cut.t0>6.4||!paritaPiena(t))) p.cut=null;
  if(game.possTeam!==t){ t.copertura=null; for(const p of t.players) p.cut=null; return; }
  if(t.copertura&&(!(t.copertura.entrante.cut||t.copertura.punto&&t.blocco)||t.copertura.chi.excluded||!t.copertura.punto&&t.copertura.chi===ball.holder)) t.copertura=null;
  if(t.chiamataAttacco)return;      // la preparazione scelta precede i tagli spontanei del preset
  if(pianoAttacco(t).chiusura<=RA.chiusura)return; // non avviare un nuovo schema che finirebbe dopo la sirena
  const h=ball.holder,st=t.schemaStato,p=st.entrata?occupanteAttacco(t,st.entrata):null;
  // v0.90 (Ale: contro il pressing «uno schema va sempre chiamato»): se lo schema con il passaggio non parte entro SCHEMI_PRESSING.attesa
  // s, entra il mezzo del lato debole (lontano dalla palla), anche senza la pausa tra le entrate (entrate.js schemaDovuto)
  if(h&&h.team===t&&!h.isGK&&attesaSchema(t)>=SCHEMI_PRESSING.attesa&&Math.abs(goalX(t)-h.x)<=SCHEMI_PRESSING.profondita){
    const lato=h.z*t.dir>0?5:4, q=occupanteAttacco(t,lato);
    if(q&&q!==h&&q!==ctrl&&!q.excluded&&!q.uscendo&&dist(h,q)>=3&&startCut(q,true)){ segnaSchema(t); st.next=game.time+ENTRATA.ogni; return; }
  }
  // v1.41 (GIRO_PALLA): l'entrata automatica parte dopo il giro di palla, quando la difesa si è spostata
  if(t.entrataAzione||t.rotazioneCentro||doppio(t)||game.time<(t.entrataDopo||0)||!st.entrata||!paritaPiena(t)||!h||h.team!==t||h.isGK||!p||p===h||p===ctrl||p.excluded||p.uscendo||p.cut||game.time<st.next||
    Math.abs(goalX(t)-h.x)>8.5||dist(h,p)<3||t.players.some(q=>q.cut)||!giroCompiuto(t)) return;
  // Entrare dietro il difensore che si è abbassato o quando il lato opposto tiene la palla.
  const def=other(t).players.find(q=>!q.excluded&&!q.isGK&&uomoDi(q)===p);
  const spazio=!def||Math.abs(goalX(t)-def.x)<Math.abs(goalX(t)-p.x)-0.6||Math.sign(h.z)!==Math.sign(p.z);
  if(spazio&&startCut(p)) st.next=t.entrataDopo=game.time+ENTRATA.ogni;
}
function riferimentoPalla(t){
  if(ball.holder?.team===t) return ball.holder;
  if(ball.state==='flight'&&ball.kind==='pass'&&ball.target?.team===t) return ball.target;
  return null;
}
// Piccoli appoggi attorno al posto di ruolo, senza trasformare tutti gli attaccanti in taglianti.
// La scelta resta ferma per un secondo: niente inversioni a ogni fotogramma quando si apre la linea.
function appoggio(p,x,z,sup){
  const h=riferimentoPalla(p.team);
  let a=p.appoggio;
  if(!h||h===p||p===ctrl||p.uscendo||(!sup&&fight.active&&fight.boa===p)){
    if(a){ a.h=null; a.fino=0; } return null;
  }
  if(!a) a=p.appoggio={h:null,possT:-1,dx:0,dz:0,fino:0,dopo:0,checkT:0};
  if(a.h!==h||a.possT!==game.possT){ a.h=h; a.possT=game.possT; a.fino=0; a.dopo=0; a.checkT=0; }
  if(game.time<a.fino) return a;
  a.dx=a.dz=0;
  if(game.time<a.dopo||game.time<a.checkT) return null;
  a.checkT=game.time+0.3;
  if(Math.hypot(p.x-x,p.z-z)>2||dist(h,p)<2.2|| (laneClear(h,p.x,p.z,p.team)&&openness(p)>1.8)) return null;
  let best=-1e9, base=-1e9, bx=x,bz=z;
  const dx=x-h.x,dz=z-h.z,l=Math.hypot(dx,dz)||1;
  for(let k=0;k<9;k++){
    // Otto direzioni, al massimo 1,25 m: ali larghe e punto in copertura restano riconoscibili.
    const ang=(k-1)*Math.PI/4,r=k===0?0:1.25;
    const cx=x+(dx/l*Math.sin(ang)-dz/l*Math.cos(ang))*r;
    const cz=clamp(z+(dz/l*Math.sin(ang)+dx/l*Math.cos(ang))*r,-HW+0.5,HW-0.5);
    if(Math.abs(z)>1.5&&Math.sign(cz)!==Math.sign(z)) continue;
    if(Math.abs(cz)<3.58&&Math.abs(goalX(p.team)-cx)<Math.min(2.08,Math.abs(goalX(p.team)-h.x)+0.2)) continue;
    let vicino=99,compagno=99;
    for(const q of other(p.team).players){ if(!q.excluded) vicino=Math.min(vicino,Math.hypot(q.x-cx,q.z-cz)); }
    for(const q of p.team.players){ if(q!==p&&!q.excluded) compagno=Math.min(compagno,Math.hypot(q.x-cx,q.z-cz)); }
    const s=(laneClear(h,cx,cz,p.team)?3:0)+Math.min(vicino,3)*0.65-Math.max(0,1.7-compagno)*3-r*0.18;
    if(k===0) base=s;
    if(s>best){ best=s; bx=cx; bz=cz; }
  }
  if(best<base+0.7) return null;
  a.dx=bx-x; a.dz=bz-z; a.fino=game.time+(sup?1.2:1); a.dopo=a.fino+0.6;
  return a;
}
function paloTarget(p,f){
  const t=p.team,gx=goalX(t),h=riferimentoPalla(t),side=Math.sign(f[1]||1);
  let d=f[0],z=f[1];
  if(h&&h!==p){
    const hd=Math.abs(gx-h.x),hz=h.z*t.dir,near=side===Math.sign(hz||1);
    if(near){
      // Il palo vicino esce sulla ricezione esterna; il lontano resta sulla linea.
      const tx=gx-t.dir*(d+0.9),tz=(z+Math.sign(hz-z)*0.45)*t.dir;
      const chiuso=other(t).players.some(q=>!q.excluded&&!q.isGK&&Math.hypot(q.x-tx,q.z-tz)<0.95);
      if(!chiuso){ d+=hd>3.8?1.15:0.85; z+=(hz-z)*0.18; }
    }else{
      const vicino=t.players.find(q=>q!==p&&!q.isGK&&manUp(t)&&ePalo(postiSup(t)[q.i-1]));      // l'altro palo della fase in corso
      const centraleSegue=vicino&&other(t).players.some(q=>!q.excluded&&!q.isGK&&Math.abs(q.z)<2.2&&dist(q,vicino)<1.65);
      if(centraleSegue) z+=Math.sign(hz||1)*Math.min(0.9,Math.abs(z)*0.55);
    }
    d=Math.max(Math.min(2.1,hd+0.2),d);
  }
  let x=gx-t.dir*d,zz=z*t.dir;
  // Non correre da una marcatura dentro la seconda: arretra il candidato prima del nuovo ostacolo.
  const bx=gx-t.dir*f[0],bz=f[1]*t.dir;
  for(const q of other(t).players){
    if(q.excluded||q.isGK||Math.hypot(q.x-bx,q.z-bz)<1) continue;
    if(Math.hypot(q.x-x,q.z-zz)<1){ x=(x+bx)*0.5; zz=(zz+bz)*0.5; }
  }
  return {x,z:zz,sprint:Math.hypot(x-p.x,zz-p.z)>1.5};
}
// CONTROFUGA ORGANIZZATA (v0.45, manuale USA Water Polo 2021, capitolo «The counter attack»). Appena si recupera palla lontano dalla
// porta avversaria si risale per TRE CORSIE (destra, centro, sinistra) e DUE LINEE: i primi tre (prima linea) vanno fino ai 2 metri
// sui due lati e al centro, così la seconda linea ha spazio per attaccare il 2 contro 1 sui 5 metri. Chi porta palla segue le tre
// regole del vantaggio: palla pressata → i compagni si spostano dal lato della palla; palla libera → si impegna il difensore e ci
// si allarga; difesa che non si impegna → si accelera. Senza vantaggio (transizione 6 contro 6) la struttura porta comunque
// all'attacco schierato prima che la difesa sia pronta. Finisce quando la palla arriva ai 5,5 m o dopo CONTRO.durata secondi.
// RIPARTENZA con la palla a un giocatore di movimento (v0.58): numeri e motivi in taratura.js
export const CONTRO={ durata:12, zLati:4.0, dPrima:2.25, dSeconda:5.2, zSeconda:2.3, dietroPortiere:4 };      // v0.90: dietroPortiere = metri minimi dalla propria linea di porta nei posti delle aperture
// STILE PER NAZIONALE (Canossa, Lupo et al. 2022, dopo le regole 2018): Italia, Serbia e Australia segnano fino al 33% dei gol in
// gioco veloce, Spagna, Croazia e Ungheria il 15% o meno. Probabilità di lanciare la controfuga organizzata dopo il recupero.
export const STILE_VELOCE={ ITA:1, SRB:1, AUS:1, ESP:0.5, CRO:0.5, HUN:0.5 };
export const stileVeloce = t => STILE_VELOCE[t.codice] ?? 0.8;
// v1.16 (Ale 9/12: «alla fine della transizione tutti i giocatori devono essere nella loro posizione»): nell'apertura senza superiorità
// la transizione non finisce più quando la palla passa i 5,5 m (dove ora stanno i mezzi), ma quando la squadra è schierata (ognuno
// entro TRANSIZIONE.schierata m dal suo posto), quando la palla arriva a TRANSIZIONE.finePalla m dalla porta o dopo CONTRO.durata s;
// `fineMotivo` lo legge la sonda della ripartenza
export function contropiede(t){
  const c=t.contro; if(!c) return null;
  const bd=Math.abs(goalX(t)-ball.x), ordinata=c.ordinati&&apertura(t,c);
  const fine=game.possTeam!==t?'persa':game.time>c.fino?'tempo':manUp(t)?'superiorita':(ordinata?Math.hypot(goalX(t)-ball.x,ball.z)<TRANSIZIONE.finePalla:bd<5.5)?'palla':
    ordinata&&schierata(t)?'schierata':null;
  if(fine){ c.fineMotivo=fine; t.contro=null; return null; }
  if(!c.ordinati){ c.ordinati=true; const apre=c.schema?marcatoreCheApre(t):null; if(assegnaPostiRipartenza(t,apre)&&apre){ c.schema='centrale'; t.apre={p:apre,boa:uomoDi(apre),possT:game.possT}; } }
  return c;
}
// APERTURA CENTRALE (v1.74, CONTROFUGA in taratura.js): al recupero, chi marcava il centroboa avversario ed è già davanti a lui verso la porta
// da attaccare parte per primo al centro. Il centroboa saltato dà il 6 contro 5.
function marcatoreCheApre(t){
  const gx=goalX(t), o=other(t), boa=centroAttacco(o); if(!boa||boa.isGK||boa.excluded||o.players.some(q=>q.excluded)) return null;
  const m=t.players.find(q=>!q.isGK&&!q.excluded&&!q.uscendo&&uomoDi(q)===boa);
  return m&&m!==centroAttacco(t)&&m.stamina>CONTROFUGA.energia&&Math.abs(gx-boa.x)-Math.abs(gx-m.x)>=CONTROFUGA.apre?m:null;
}
// chi ha aperto al centro in questo possesso, finché il centroboa saltato resta alle sue spalle; null se l'ha ripreso
function apreAlCentro(t){
  const a=t.apre; if(!a||a.possT!==game.possT||game.time-game.possT>CONTROFUGA.eta||a.p.excluded||a.p.uscendo||a.boa.excluded) return null;
  const gx=goalX(t); return Math.hypot(gx-a.boa.x,a.boa.z)-Math.hypot(gx-a.p.x,a.p.z)>=CONTROFUGA.battuto?a:null;
}
function apertura(t,c){ return !!c.schema&&!t.players.some(q=>q.excluded)&&!inSuperiorita(t,c); }
function schierata(t){
  const gx=goalX(t);
  return t.players.every(q=>{ if(q.isGK||q.excluded||q.uscendo) return true; const n=numeroPosizione(postoAttacco(q)); if(!n) return false;
    const ps=postoSchierato(n,t); return Math.hypot(gx-t.dir*ps.d-q.x,ps.z*t.dir-q.z)<TRANSIZIONE.schierata; });
}
// TRANSIZIONE ORDINATA (v0.91, TRANSIZIONE in taratura.js; Ale: «gli uomini sanno dove devono andare»). Al recupero i cinque posti del
// perimetro vanno a chi è già dalla parte giusta: corsia (destra o sinistra) e linea (i più avanti in prima linea, il più indietro fa il
// punto, l'appoggio centrale del manuale FIN); il centro resta a chi lo occupa. Prima ognuno andava al posto del suo numero e, dopo una
// zona o uno scambio di marcatura, attraversava la vasca. I posti restano anche nell'attacco schierato che segue (entrate.js).
const LINEA_POSTO=Object.freeze({1:0,5:0,2:1,4:1,3:2});
function corsiaPosto(n){ const T=TRANSIZIONE; return n===1?T.corsiaAla:n===5?-T.corsiaAla:n===2?T.corsiaMezzo:n===4?-T.corsiaMezzo:0; }
// v1.14 (K): anche con un cambio volante in corso (chi esce tiene il suo posto, chi entra lo prende); prima l'assegnazione saltava e
// ognuno tornava al posto dell'azione precedente, attraversando la vasca
export function assegnaPostiRipartenza(t,punto=null){
  if(postoCentro(t)!==1||t.players.some(q=>q.excluded)||other(t).players.some(q=>q.excluded)) return false;
  const T=TRANSIZIONE, gx=goalX(t), k=[2,3,4,5,6], atl=k.map(i=>occupanteAttacco(t,i));
  if(atl.some(a=>!a||a.isGK)) return false;
  const dm=atl.reduce((s,a)=>s+Math.abs(gx-a.x),0)/atl.length;
  // v1.74: con l'apertura al centro va in prima linea chi è già più avanti (la «seconda apertura» del manuale), chi parte dal fondo fa la seconda
  const linea=punto?CONTROFUGA.lineaPeso:T.lineaPeso, vicini=punto?CONTROFUGA.incrocioD:T.incrocioD;
  const costo=(a,i)=>{ const n=numeroPosizione(i), za=a.z*t.dir, da=Math.abs(gx-a.x);
    return Math.abs(za-corsiaPosto(n))+linea*(LINEA_POSTO[n]-1)*(dm-da)-(a.mano==='S'&&corsiaPosto(n)>0?T.mancino:0)-(occupanteAttacco(t,i)===a?T.resta:0)+(punto&&(i===6)!==(a===punto)?99:0); };
  // v1.14 (K): chi andrebbe nella corsia dall'altra parte di un compagno che nuota alla sua altezza (entro «incrocioD» m) costa
  // «incrocio»: con le corsie prese subito (contropiedeTarget, TRANSIZIONE.anticipo) i due si tagliavano la strada
  const lato=a=>a.z*t.dir, dd=a=>Math.abs(gx-a.x), corsie=k.map(i=>corsiaPosto(numeroPosizione(i)));
  let best=null, bc=Infinity;
  const prova=(resto,scelti)=>{
    if(!resto.length){ let c=0; for(let j=0;j<k.length;j++) c+=costo(scelti[j],k[j]);
      for(let j=0;j<k.length;j++) for(let l=j+1;l<k.length;l++){ const a=scelti[j], b=scelti[l];
        if((lato(a)-lato(b))*(corsie[j]-corsie[l])<0&&Math.abs(dd(a)-dd(b))<vicini) c+=T.incrocio; }
      if(c<bc){ bc=c; best=scelti; } return; }
    for(let j=0;j<resto.length;j++) prova([...resto.slice(0,j),...resto.slice(j+1)],[...scelti,resto[j]]);
  };
  prova(atl,[]);
  if(best) occupaPosti(t,k.map((i,j)=>[i,best[j]]));
  return !!best;
}
// POSTO PRESO (v2.77, POSTO_PRESO in taratura.js; Ale: «se con un giocatore in attacco che comando io va in posizione 1 anche se dovrebbe
// ricoprire la posizione 2, non ha senso che il giocatore di posizione 1 mi venga addosso. Ma dovrebbe rimanere in posizione 2 e poi se c'è
// modo ci si scambia dopo oppure per quell'azione l'attacco rimane quello», «vale per tutti gli approcci all'attacco, sia per quando lo
// comando io, sia quando lo comanda l'AI»). Chi porta palla e si mette sul posto di un compagno, o chi gioca in ripartenza nuota nella sua corsia,
// se lo prende: il compagno va al posto rimasto libero e i posti restano così. Prima il compagno tornava sul suo posto, cioè addosso a chi
// aveva la palla, oppure gli girava intorno a 3 m e l'altro posto restava vuoto. Il centroboa resta il centroboa; a schema in corso
// (schema chiamato, entrata, blocco con chi lo copre, 2 contro 2) e con un uomo in più o in meno non si tocca niente. Il computer lo fa solo quando si è fermato sul posto
// dell'altro, e in ripartenza no: la corsia la sceglie già quando recupera la palla, e chi la porta decide dal suo posto se fermarsi.
export function postoPreso(t){
  const P=POSTO_PRESO, h=ball.holder, s=t.postoPreso||(t.postoPreso={chi:null,posto:0,da:0,dopo:0});
  const niente=()=>{ s.chi=null; s.posto=0; };
  if(game.state!=='play'||!h||h.team!==t||h.isGK||h.excluded||h.uscendo||h.cut||manUp(t)||t.players.some(q=>q.excluded||q.cut)||other(t).players.some(q=>q.excluded)||
    t.entrataAzione||t.preparaEntrata||t.chiamataAttacco||t.copertura||t.blocco||t.rotazioneCentro||dueControDue(t)) return niente();
  const centro=postoCentro(t), i=postoAttacco(h); if(i===centro) return niente();
  const gx=goalX(t), f=schemaSquadra(t).attacco, c=t.contro, mio=h===ctrl, viaggio=mio&&!!c&&!!c.schema&&!!c.ordinati&&Math.abs(gx-h.x)>P.viaggio;
  // quanto dista il posto k: di lato dalla sua corsia finché si viaggia, in metri dal punto dello schema ad attacco schierato
  const quanto=k=>viaggio?Math.abs(h.z*t.dir-corsiaPosto(numeroPosizione(k))):Math.hypot(gx-t.dir*f[k-1][0]-h.x,f[k-1][1]*t.dir-h.z);
  let j=0, dj=Infinity;
  for(let k=1;k<=6;k++){ if(k===i||k===centro) continue; const b=occupanteAttacco(t,k); if(!b||b.isGK||b.uscendo) continue; const d=quanto(k); if(d<dj){ dj=d; j=k; } }
  if(!j||dj>(viaggio?P.corsia:P.raggio)||quanto(i)-dj<P.margine) return niente();
  if(s.chi!==h||s.posto!==j){ s.chi=h; s.posto=j; s.da=game.time; return; }
  // chi gioca: subito da fermo, dopo «resta» s se continua a muoversi lì intorno; il computer solo da fermo, dopo «computer» s
  const fermo=Math.hypot(h.vx||0,h.vz||0)<P.lento, attesa=viaggio?P.attesaCorsia:fermo?(mio?P.attesa:P.computer):mio?P.resta:Infinity;
  if(game.time<s.dopo||game.time-s.da<attesa) return;
  const b=occupanteAttacco(t,j); occupaPosti(t,[[j,h],[i,b]]); b.appoggio=null;
  Object.assign(s,{dopo:game.time+P.pausa,scambi:(s.scambi||0)+1,cede:b,cedeFino:game.time+P.cede}); niente();
}
// chi ha appena ceduto il posto non va contro chi ha la palla: se la sua strada gli passa a meno di «largo» m, gli gira intorno dal suo lato
function giraAlLargo(p,tg){
  const s=p.team.postoPreso, h=ball.holder, P=POSTO_PRESO;
  if(!tg||!s||s.cede!==p||game.time>s.cedeFino||!h||h===p||h.team!==p.team) return tg;
  const dx=tg.x-p.x, dz=tg.z-p.z, l=Math.hypot(dx,dz); if(l<0.6){ s.cede=null; return tg; }
  const ux=dx/l, uz=dz/l, ax=h.x-p.x, az=h.z-p.z, lungo=ax*ux+az*uz, lato=ax*uz-az*ux;
  if(lungo<0.4||lungo>l||Math.abs(lato)>=P.largo) return tg;
  // un metro oltre, così non rallenta proprio di fianco a lui; se gli è proprio davanti passa dalla parte del centro vasca, non del bordo
  const r=P.largo+0.2, zDi=v=>h.z-v*ux*r+uz, verso=Math.abs(lato)<0.4?(Math.abs(zDi(1))<Math.abs(zDi(-1))?1:-1):lato>=0?-1:1;
  return {...tg,x:h.x+verso*uz*r+ux,z:clamp(zDi(verso),-HW+0.5,HW-0.5),deciso:true};
}
// v0.67 (SCATTI): in ripartenza scatta solo chi può guadagnare un vantaggio: nessun difensore entro SCATTI.spazio metri, oppure
// non più di SCATTI.ripartenza metri dietro al difensore più vicino (rispetto alla porta avversaria); gli altri nuotano senza scatto
function scattoUtile(p){
  const t=p.team, gx=goalX(t); let d=null, dd=99;
  // v1.11 (decisione v0.58: nessuno intorno a chi porta palla): chi si trova davanti al compagno con la palla, nella sua corsia ed entro
  // 3,5 m, scatta per lasciargli spazio; prima nuotava piano davanti a lui (difensore vicino: nessun vantaggio) e veniva raggiunto
  { const h=ball.holder; if(h&&h.team===t&&h!==p&&!h.isGK){ const dietro=Math.abs(gx-h.x)-Math.abs(gx-p.x);
      if(dietro>0&&dietro<3.5&&Math.abs(h.z-p.z)<TRANSIZIONE.separa) return true; } }
  for(const o of other(t).players){ if(o.excluded||o.isGK) continue; const k=dist(o,p); if(k<dd){ dd=k; d=o; } }
  return !d||dd>SCATTI.spazio||Math.abs(gx-p.x)<=Math.abs(gx-d.x)+SCATTI.ripartenza;
}
function pressato(h){ if(!h) return false; const gx=goalX(h.team), gd=Math.abs(gx-h.x);
  return other(h.team).players.some(q=>!q.excluded&&!q.isGK&&dist(q,h)<1.9&&Math.abs(gx-q.x)<gd+0.4); }
// APERTURE DOPO IL RECUPERO (v0.54, indicazioni di Ale). Numeri di posizione come in schemi.js, guardando la porta avversaria:
// 1 destra vicino, 2 destra fuori, 3 centro, 4 sinistra fuori, 5 sinistra vicino, 6 centroboa. POS_I = indice interno di ogni numero.
// «base»: la prima linea 1, 6, 5 va il prima possibile ai 2 metri (destra, centro, sinistra); 3 viene incontro al portiere e riceve,
//   2 e 4 gli fanno da appoggio davanti, sui due lati.
// «apertura del 2»: 2 scatta verso metà campo a ricevere; 1 lo supera e va ai 2 metri; 6 va a fare il centro ai 2 metri e spinge il
//   difensore verso la porta; 4 e 5 vanno in posizione; ultimi arrivano 3 e 2, che gestiscono la palla.
export const POS_I=Object.freeze({1:2,2:4,3:6,4:5,5:3,6:1});
export const APERTURE=Object.freeze({
  base:{ nome:'Prima linea ai 2 metri', ricevente:3 },
  apertura2:{ nome:'Apertura del 2', ricevente:2 },
  centrale:{ nome:'Apertura al centro', ricevente:3 },
});
// posto di ogni numero: d = distanza dalla linea di porta avversaria, z = lato (positivo = destra guardando la porta)
// v1.16 (Ale 9/12: «alla fine della transizione tutti i giocatori devono essere nella loro posizione: 1, 6 e 5 ai 2 metri, 2 e 4 a
// 3/3,5 metri e 3 tra i 4 e i 5 metri», oltre la linea dei 2 m): il posto d'arrivo è quello dell'attacco schierato della squadra.
// Prima la ripartenza finiva su posti suoi (ali a 2,25 m e 4 m dal centro, mezzi a 5,2 m e 3,2 m, punto a 7 m) e l'attacco schierato
// li spostava di nuovo. Restano diversi solo gli appoggi che ricevono dal portiere.
// Con una superiorità («se c'è una superiorità portare avanti in modo ordinato la superiorità con l'obiettivo di andare in porta e
// segnare») la prima linea attacca la porta su tre corsie: ai 2 metri sui due lati a CONTRO.zLati m dal centro e al centro, come la
// controfuga organizzata della v0.45, dove si tira meglio che dall'ala larga dell'attacco schierato.
function postoSchierato(num,t){ const f=schemaSquadra(t).attacco[POS_I[num]-1]; return {d:f[0],z:f[1]}; }
function postoApertura(num,schema,ballD,h,t,sup){
  const gk=h&&h.isGK;
  if(sup&&(num===1||num===5)) return {d:CONTRO.dPrima,z:(num===1?1:-1)*CONTRO.zLati};
  if(sup&&num===6) return {d:CONTRO.dPrima+0.35,z:0};
  if(sup&&(num===2||num===4)) return {d:CONTROFUGA.seconda,z:(num===2?1:-1)*CONTROFUGA.lato};      // v1.74: seconda linea
  if(sup&&num===3) return {d:schema==='centrale'?CONTROFUGA.seconda:CONTROFUGA.ultimo,z:0};
  if(schema==='centrale'){ const ps=postoSchierato(num,t); return gk&&(num===2||num===4)?{d:ps.d,z:(num===2?1:-1)*CONTROFUGA.largo}:ps; }
  if(schema==='base'){
    // v0.58 (Ale: «quando prendo la palla i compagni non possono stare fermi ad aspettarmi: devono nuotare il più velocemente
    // possibile verso le posizioni d'attacco; invece mi stanno intorno»): incontro e appoggio servono solo al PORTIERE che deve
    // lanciare; se la palla l'ha un giocatore di movimento, 2, 3 e 4 vanno subito ai loro posti d'attacco
    if(gk&&num===3) return {d:25-6,z:0};
    if(gk&&(num===2||num===4)) return {d:25-11,z:(num===2?1:-1)*3.6};
    return postoSchierato(num,t);
  }
  if(gk&&num===2) return {d:12.5,z:2.5};
  // 3: l'ultimo, dietro la palla; v0.90 (Ale: «quando il portiere recupera palla un giocatore va verso la porta entrandoci dentro»): con la
  // palla al portiere sulla linea di porta «3,5 m dietro la palla» era dentro la rete. Resta davanti al portiere, a CONTRO.dietroPortiere m
  // dalla propria linea di porta
  if(gk&&num===3) return {d:Math.min(25-CONTRO.dietroPortiere,Math.max(CONTRO.dSeconda+2,ballD+3.5)),z:0.5};
  return postoSchierato(num,t);
}
// chi deve ricevere il primo passaggio del portiere nell'apertura in corso
export function riceventeApertura(t){
  const c=t.contro; if(!c||!c.schema||t.players.some(q=>q.excluded)) return null;
  const q=occupanteAttacco(t,POS_I[APERTURE[c.schema].ricevente]); return q&&!q.uscendo?q:null;      // v0.91: chi occupa il posto
}
// CORSIE DI VIAGGIO (v0.91, TRANSIZIONE): con la palla a un giocatore di movimento, finché il posto è lontano le ali nuotano larghe e i
// mezzi all'interno (prima ala e mezzo dello stesso lato nuotavano affiancati, a 4 e 3,2 m dal centro); vicino al posto si va al posto
// vero. Nessun appoggio vicino a chi porta palla (decisione di Ale della v0.58: «i compagni devono nuotare il più velocemente possibile
// verso le posizioni d'attacco; invece mi stanno intorno»): prima apertura e appoggio centrale del manuale FIN restano quelli delle due
// aperture del portiere (v0.54).
function corsiaViaggio(p,num,ps){
  const T=TRANSIZIONE, t=p.team, gx=goalX(t), dp=Math.abs(gx-p.x);
  if(num===3){
    // il punto non affianca il centroboa nella corsia centrale (la coppia più frequente: 1.816 coppie sotto i 2 m su 7.067): finché
    // viaggia resta almeno «dietroCentro» m dietro di lui e, se gli è alla pari, si sposta di lato
    const c=centroAttacco(t);
    if(c&&c!==p&&!c.excluded&&!c.uscendo&&dp>ps.d+T.avvicina){
      const dc=Math.abs(gx-c.x); ps.d=Math.max(ps.d,Math.min(dp,dc+T.dietroCentro));
      if(Math.abs(dp-dc)<T.dietroCentro) ps.z=(Math.sign((p.z-c.z)*t.dir)||1)*T.latoCentro;
    }
    return;
  }
  if(num!==1&&num!==2&&num!==4&&num!==5) return;
  const f=clamp((dp-ps.d-T.avvicina)/3,0,1);
  ps.z=ps.z+(corsiaPosto(num)-ps.z)*f;
}
// v1.14 (K, Ale 8/12: «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra
// di loro»; sonda `strumenti/sonda-ripartenza-partite.mjs`, disegni `strumenti/traccia-ripartenze.mjs`): lo schema d'apertura resta anche
// con un cambio volante in corso (chi esce va alla zona dei cambi, partita.js; gli altri restano ai loro posti). Prima bastava un
// compagno in uscita, cioè un istante su cinque delle ripartenze perché il computer cambia proprio all'inizio dell'attacco, e tutta la
// squadra ripassava ai posti per vicinanza: il centroboa finiva sull'ala e l'ala al centro, incrociandosi. Con un espulso resta la
// regola v0.46 (posti per vicinanza, i giocatori di movimento sono cinque).
// v1.74: chi apre al centro nuota nel corridoio centrale; se un compagno senza palla gli nuota davanti gli passa a fianco dalla parte più libera
function varcoCentrale(p,ps){
  const t=p.team, gx=goalX(t), dp=Math.abs(gx-p.x), z=p.z*t.dir;
  const davanti=t.players.filter(q=>q!==p&&!q.isGK&&!q.excluded&&dp-Math.abs(gx-q.x)>-1&&dp-Math.abs(gx-q.x)<6&&Math.abs(q.z)<CONTROFUGA.varco+.6).sort((a,b)=>Math.abs(gx-b.x)-Math.abs(gx-a.x))[0];
  if(davanti){ const l=Math.sign(z-davanti.z*t.dir)||1; ps.z=clamp(davanti.z*t.dir+l*CONTROFUGA.varco,-3.4,3.4); }
}
function contropiedeTarget(p,c){
  const t=p.team, gx=goalX(t), h=ball.holder&&ball.holder.team===t?ball.holder:null, ballD=Math.abs(gx-ball.x);
  if(c.schema&&!t.players.some(q=>q.excluded)){
    const num=numeroPosizione(postoAttacco(p)); if(!num) return null;      // v0.91: il posto che occupa (assegnato al recupero)
    const sup=inSuperiorita(t,c), ps=postoApertura(num,c.schema,ballD,h,t,sup);
    const apre=num===3&&apreAlCentro(t)?.p===p;      // v1.74: l'apertura al centro non resta dietro il centroboa, gli passa a fianco
    if(apre) varcoCentrale(p,ps); else if(!(h&&h.isGK)&&h!==p&&!sup) corsiaViaggio(p,num,ps);      // v0.91: corsie separate in viaggio; in superiorità le tre corsie verso la porta
    ps.d=Math.min(ps.d,25-CONTRO.dietroPortiere);      // v0.90: nessun posto dentro la propria porta
    // chi deve stare dietro la palla non scatta; v0.67: scatta solo chi può guadagnare un vantaggio; v1.16 (Ale: «alla fine della
    // transizione tutti i giocatori devono essere nella loro posizione: 1, 6 e 5 ai 2 metri»): la prima linea scatta fino ai 2 metri
    // finché ha energia (TRANSIZIONE.primaStamina), così arriva prima della palla e non insieme
        // e chi è rimasto dietro la palla (di solito il punto, che l'ha portata o passata) scatta per raggiungere il suo posto; nessuno scatta
    // addosso al difensore che gli nuota davanti nella stessa corsia (entro TRANSIZIONE.addosso m): lo spinge e non lo supera
    const prima=num===1||num===5||num===6||apre, rimorchio=h&&h!==p&&!h.isGK&&!sup&&Math.abs(gx-p.x)>ballD+TRANSIZIONE.rimorchio;
    const ostacolo=other(t).players.find(o=>!o.excluded&&!o.isGK&&Math.abs(o.z-p.z)<1&&Math.abs(gx-p.x)-Math.abs(gx-o.x)>0&&Math.abs(gx-p.x)-Math.abs(gx-o.x)<TRANSIZIONE.addosso&&(o.vx||0)*t.dir<CONTROFUGA.rientra);      // v1.74: chi sta già rientrando più veloce non è un ostacolo, gli si nuota dietro
    // v1.74 (manuale FIN: «repentini cambi di direzione», il dirottamento): la prima linea non si ferma dietro al difensore, gli passa a fianco
    const aggira=ostacolo&&prima&&Math.abs(gx-p.x)>CONTROFUGA.aggiraDa&&p.stamina>TRANSIZIONE.primaStamina, addosso=!!ostacolo&&!aggira;
    const lontano=Math.hypot(gx-t.dir*ps.d-p.x,ps.z*t.dir-p.z)>RIPARTENZA.arrivato, forze=!addosso&&p.stamina>TRANSIZIONE.primaStamina;
    const sprint=lontano&&(apre&&forze||!(ps.d>ballD&&Math.abs(gx-p.x)>ps.d-0.5)&&(scattoUtile(p)||prima&&forze)||rimorchio&&forze);
    // v1.14 (K): lontano dal posto si punta un punto della propria corsia TRANSIZIONE.anticipo m più avanti, così ci si allarga subito;
    // prima si puntava il posto lontano 15-20 m e la corsia si raggiungeva solo all'arrivo: ala e mezzo dello stesso lato nuotavano
    // appaiati per tutta la vasca (le coppie più frequenti sotto i 2 m, 4-5 e 1-2)
    const dp=Math.abs(gx-p.x), d=h!==p&&dp-ps.d>TRANSIZIONE.anticipo?dp-TRANSIZIONE.anticipo:ps.d, z=clamp(ps.z*t.dir,-HW+0.5,HW-0.5);
    const lato=Math.sign(Math.abs(z-ostacolo?.z)>0.5?z-ostacolo.z:p.z-ostacolo?.z)||1;      // dalla parte del suo posto
    const via=aggira?clamp(ostacolo.z+lato*CONTROFUGA.aggiraLato,-HW+0.5,HW-0.5):z;
    return { x:gx-t.dir*(aggira?Math.min(d,dp-1.5):d), z:via, sprint, nuota:!sprint, posto:{ x:gx-t.dir*ps.d, z } };      // nuota = niente scatto automatico da lontano (partita.js); posto = arrivo
  }
  if(c.calcT!==game.time){
    c.calcT=game.time;
    const liberi=t.players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo&&q!==h).sort((a,b)=>Math.abs(gx-a.x)-Math.abs(gx-b.x));
    const prima=liberi.slice(0,3).sort((a,b)=>a.z*t.dir-b.z*t.dir), seconda=liberi.slice(3).sort((a,b)=>a.z*t.dir-b.z*t.dir);
    const pz=h?h.z*t.dir:0, regola=!h?0:pressato(h)?1:2;      // 1: pressata → verso la palla; 2: libera → ci si allarga
    c.posti=new Map(); c.regola=regola;
    const zP=[-CONTRO.zLati,0,CONTRO.zLati].slice(prima.length===3?0:1).slice(0,prima.length);
    prima.forEach((q,k)=>{ let z=prima.length===3?zP[k]:(k===0?-CONTRO.zLati:CONTRO.zLati);
      if(regola===1) z+=Math.sign(pz||1)*1.3; else if(regola===2&&z!==0) z*=1.12;
      c.posti.set(q,{d:Math.max(CONTRO.dPrima,ballD-6.5),z}); });
    seconda.forEach((q,k)=>{ const z=(seconda.length===1?0:(k===0?-CONTRO.zSeconda:CONTRO.zSeconda))+(regola===1?Math.sign(pz||1)*0.8:0);
      c.posti.set(q,{d:Math.max(CONTRO.dSeconda,ballD-1.5),z}); });
  }
  const ps=c.posti.get(p); if(!ps) return null;
  // v0.67: partono tutti subito, ma scatta solo chi può guadagnare un vantaggio (SCATTI); prima scattavano sempre tutti
  const sc=scattoUtile(p);
  const x=gx-t.dir*ps.d, z=clamp(ps.z*t.dir,-HW+0.5,HW-0.5);
  return { x, z, sprint:sc, nuota:!sc, posto:{ x, z } };
}
// chi porta palla in controfuga: risale la sua corsia; 1 contro 0 verso il palo del braccio forte, palla in mano dentro i 5 metri,
// poi scivolamento laterale verso l'altro palo dopo la finta al portiere (manuale USA: «1v0 counter attack»)
export function contropiedePortatore(p){
  const t=p.team, gx=goalX(t), dG=Math.hypot(gx-p.x,p.z);
  const forte=t.dir*(p.mano==='S'?-1:1);      // lato del braccio di tiro, guardando la porta avversaria
  if(difensoriDavanti(p)===0){
    if(dG>5.2) return { x:gx-t.dir*4.6, z:forte*1.0, sprint:true, unoZero:true };
    return { x:gx-t.dir*3.6, z:-forte*0.9, sprint:false, unoZero:true };
  }
  // v0.91: aggira il difensore che gli sta davanti già da TRANSIZIONE.aggira m (prima solo da pressato, 1,9 m), così restando nella
  // sua corsia non gli nuota addosso (sfondamento)
  const gd=Math.abs(gx-p.x), davanti=other(t).players.filter(q=>!q.excluded&&!q.isGK&&dist(q,p)<TRANSIZIONE.aggira&&Math.abs(gx-q.x)<gd+0.4).sort((a,b)=>dist(a,p)-dist(b,p))[0];
  let via=davanti?(Math.sign(p.z-davanti.z)||1)*1.6:0;
  // v1.60: lontano dalla porta aggira dal lato senza compagni; prima poteva scegliere quello occupato e nuotargli addosso
  const occupata=z=>t.players.some(q=>q!==p&&!q.isGK&&!q.excluded&&gd-Math.abs(gx-q.x)>-.5&&gd-Math.abs(gx-q.x)<6&&Math.abs(q.z-z)<TRANSIZIONE.separa);
  if(via&&gd>12&&occupata(p.z+via)&&!occupata(p.z-via))via=-via;
  // v0.91 (TRANSIZIONE): lontano dalla porta resta nella sua corsia; prima scivolava sempre verso il centro, dove nuotano centroboa e punto
  let z=(gd>12?clamp(p.z,-6.5,6.5):p.z*0.8)+via;
  // v1.11 (decisione v0.58: nessuno intorno a chi porta palla; prova `npm run attacco`): lontano dalla porta non entra nella corsia del
  // compagno che gli nuota davanti (di solito il centroboa al centro) e se ne tiene ad almeno TRANSIZIONE.separa m di lato; prima,
  // aggirando un difensore, scivolava verso il centro e lo raggiungeva da dietro
  if(gd>12) for(const q of t.players){ if(q===p||q.isGK||q.excluded) continue; const avanti=gd-Math.abs(gx-q.x);
    if(avanti>-0.5&&avanti<6&&Math.abs(q.z-z)<TRANSIZIONE.separa) z=q.z+(Math.sign(p.z-q.z)||Math.sign(z-q.z)||1)*TRANSIZIONE.separa; }
  // v1.16 (Ale 9/12: «alla fine della transizione tutti i giocatori devono essere nella loro posizione»): senza superiorità chi porta
  // palla da 2, 3 o 4 si ferma al suo posto dell'attacco schierato (mezzi a 5,5 m, punto a 7 m) e lo raggiunge di lato; prima puntava
  // sempre i 5,2 m e arrivava ai 6 m prima della squadra (sonda: tutti e sei al posto alla fine della transizione nel 2% dei casi)
  let dMin=5.2;
  const c=t.contro, num=c&&c.schema&&!t.players.some(q=>q.excluded)&&!inSuperiorita(t)?numeroPosizione(postoAttacco(p)):0;
  if(num===2||num===3||num===4){ const ps=postoSchierato(num,t); dMin=Math.max(dMin,ps.d); if(gd<ps.d+TRANSIZIONE.anticipo) z=ps.z*t.dir+via; }
  const attesa=attesaPrimaLinea(p), prima=num===1||num===5||num===6;
  if(prima&&gd<dMin) z=p.z;      // dentro i 5,2 m resta dov'è, nella sua corsia, finché scarica
  let d=Math.max(dMin,attesa==null?gd-4:Math.min(gd,Math.max(gd-4,attesa)));
  if(prima) d=Math.min(d,gd);      // dalla prima linea non si torna indietro con la palla: si scarica (aiCarrier, scaricoPrimaLinea)
  return { x:gx-t.dir*d, z:clamp(z,-HW+0.8,HW-0.8), sprint:attesa==null, nuota:attesa!=null };
}
// SUPERIORITÀ DELLA RIPARTENZA (v1.16, Ale 9/12: «se c'è una superiorità portare avanti in modo ordinato la superiorità con l'obiettivo di
// andare in porta e segnare; se non c'è una superiorità chiara si fanno le aperture seguendo gli schemi della transizione»): attaccanti
// alla palla o più avanti (entro TRANSIZIONE.supAtt m dietro) meno difensori tra la palla e la porta (entro supDif m dietro);
// portieri, espulsi e chi esce per il cambio non contano
export function superioritaRipartenza(t){
  const T=TRANSIZIONE, gx=goalX(t), bd=Math.abs(gx-ball.x), conta=(s,m)=>s.players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo&&Math.abs(gx-q.x)<bd+m).length;
  const a=apreAlCentro(t), saltato=a&&Math.abs(gx-a.boa.x)<bd+T.supDif?1:0;      // v1.74: il centroboa saltato non rientra
  return conta(t,T.supAtt)-conta(other(t),T.supDif)+saltato;
}
// la superiorità resta per TRANSIZIONE.supTiene s dopo l'ultimo istante in cui c'era, così i posti non saltano a ogni fotogramma; dentro
// i TRANSIZIONE.supFino m resta quella che c'era quando la palla li ha passati (ai 2 metri, dove si sta ammassati, i conteggi
// cambiano a ogni bracciata: nella prima prova un'ala che riceveva ai 3 m chiudeva la transizione con il punto ancora a 9 m)
export function inSuperiorita(t,c=t.contro){
  if(!c) return false;
  if(c.supFissa!=null) return c.supFissa;
  if(c.supCalcT!==game.time){ c.supCalcT=game.time; if(superioritaRipartenza(t)>0) c.supT=game.time; }
  if(apreAlCentro(t)) c.supT=game.time;      // v1.74: un difensore saltato è superiorità, dovunque sia la palla
  const sup=c.supT!=null&&game.time-c.supT<TRANSIZIONE.supTiene;
  if(Math.abs(goalX(t)-ball.x)<TRANSIZIONE.supFino) c.supFissa=sup;
  return sup;
}
// v1.16: senza superiorità chi porta palla aspetta la prima linea (1, 6, 5): finché un compagno della prima linea non è ai 2 metri
// (oltre TRANSIZIONE.primaArrivo m) non scatta e non va oltre TRANSIZIONE.primaDavanti m dietro di lui (restituisce quella distanza
// dalla porta; null = nessuna attesa); salvo un difensore entro TRANSIZIONE.inseguito m, che lo ruberebbe. Prima scattava sempre e la
// prima linea arrivava ai 2 metri insieme alla palla (sonda: con la palla ai 7 m ali e centroboa a 7,5-7,9 m)
function attesaPrimaLinea(p){
  const T=TRANSIZIONE, t=p.team, gx=goalX(t);
  if(!t.contro||!t.contro.schema||t.players.some(q=>q.excluded)||inSuperiorita(t)) return null;
  if(other(t).players.some(o=>!o.excluded&&!o.isGK&&dist(o,p)<T.inseguito)) return null;
  let d=null;
  for(const q of t.players){ if(q===p||q.isGK||q.excluded||q.uscendo) continue; const n=numeroPosizione(postoAttacco(q)), dq=Math.abs(gx-q.x);
    if((n===1||n===5||n===6)&&dq>T.primaArrivo) d=Math.max(d??0,dq+T.primaDavanti); }
  return d;
}
// v1.16: senza superiorità chi porta palla dalla prima linea scarica al compagno di 2, 3 o 4 più libero già arrivato al suo posto
// (anche indietro: è la palla che va al perimetro per schierarsi), poi va ai 2 metri; null = nessuno pronto
function scaricoPrimaLinea(p){
  const t=p.team, c=t.contro, n=numeroPosizione(postoAttacco(p)), gx=goalX(t);
  if(!c||!apertura(t,c)||!(n===1||n===5||n===6)) return null;
  let best=null, bo=1.1;
  for(const m of t.players){ if(m===p||m.isGK||m.excluded||m.uscendo) continue; const k=numeroPosizione(postoAttacco(m)); if(!(k===2||k===3||k===4)) continue;
    const ps=postoSchierato(k,t), o=openness(m);
    if(Math.hypot(gx-t.dir*ps.d-m.x,ps.z*t.dir-m.z)<RIPARTENZA.arrivato&&o>bo&&laneClear(p,m.x,m.z,t)){ bo=o; best=m; } }
  return best;
}
export function attackTarget(p){
  const t=p.team, gx=goalX(t);
  if(p.isGK) return { x:gx-t.dir*8.6, z:2.6 };      // 7 contro 6: il portiere avanzato sta dietro l'arco (non ha un posto nello schema)
  // NON SBILANCIARSI IN ATTACCO (manuale USA: «do not over commit to offense»): appena parte il tiro il punto e i mezzi cominciano
  // a rientrare, così la controfuga avversaria trova la difesa già in transizione (nelle partite vere le controfughe sono poche)
  // Dopo la ripartenza i posti possono appartenere ad altri atleti: rientra
  // chi fa ora il punto o il mezzo, non chi aveva quel ruolo all'inizio.
  // In superiorità lo schema assegna invece i posti per indice dell'atleta.
  const posto=manUp(t)?p.i:postoAttacco(p);
  // v1.74 (manuale FIN: chi ha finito il suo compito comincia a tornare): sul tiro di una ripartenza rientrano tutti, tranne chi ha tirato e
  // i due che vanno sulla respinta (vaSullaRespinta decide prima di questa funzione)
  const torna=!!t.contro&&!vaSullaRespinta(p);
  if(ball.kind==='shot'&&ball.state==='flight'&&ball.shooter?.team===t&&!ball.rigore&&(posto===6||posto===4||posto===5||torna)&&!p.isGK&&ball.shooter!==p)
    return { x:gx-t.dir*(posto===6?15:12.5), z:p.z*0.6, sprint:true };
  const coordinato=targetEntrata(p);if(coordinato)return coordinato;
  { const b=t.blocco;
    if(b&&b.chi===p&&game.time<b.fino){
      const tg=b.fase==='uscita'?b.uscita:b.punto;
      return {...tg,sprint:b.fase==='blocco'&&dist(p,tg)>1.5||b.fase==='uscita'&&dist(p,tg)>1&&p.stamina>.35,deciso:true};
    }
  }
  // La controfuga non continua a imporre i vecchi corridoi ai compagni di un
  // taglio già avviato. Le aperture senza uno schema attivo restano invariate.
  { const due=dueControDue(t); if(due&&due.due.includes(p)&&!(ball.holder===p&&difensoriDavanti(p)===0)) return postoDue(p,due); }      // v1.82
  { const c=contropiede(t); if(c&&!t.players.some(q=>q.cut)){
      if(ball.holder===p){ if(!(p.pressatoUntil>game.time)) return contropiedePortatore(p); }
      else { const tg=contropiedeTarget(p,c); if(tg) return tg; }
    }
  }
  if(p.cut){
    const c=p.cut;
    if(c.phase===0 && (Math.hypot(c.x-p.x,c.z-p.z)<0.7 || game.time-c.t0>4.5)){ c.phase=1; c.t1=game.time; }
    if(c.phase===1 && game.time-c.t1>1.6) p.cut=null;
    else return {x:c.via?.x??c.x,z:c.via?.z??c.z,sprint:c.phase===0,deciso:c.phase===0};
  }
  { const a=appoggioChiesto(p); if(a) return a; }      // v1.20 (SBLOCCO): va incontro al compagno bloccato
  { const s=targetStacco(p); if(s) return s; }      // v1.84: il centroboa anticipato si stacca sul dorso
  { const s=targetSmarcamento(p); if(s) return s; }      // v1.83: contro il pressing si stacca con un contromovimento
  { const s=targetScivolo(p); if(s) return s; }      // v2.13: marcato stretto, scivola di fianco verso l'acqua libera e poi si alza per ricevere
  let f;
  const sup=manUp(t);
  const s=schemaSquadra(t);
  const coppia=sup?null:postoDoppio(p,postoAttacco(p));      // v1.83 (lettura-difesa.js)
  f=[...(coppia||(sup?postiUomoDi(t,p,schemaSquadra(t).superiorita,game.time):s.attacco)[(sup?p.i:postoAttacco(p))-1])];
  if(!sup&&t.copertura?.chi===p&&(t.copertura.entrante.cut||t.copertura.punto&&t.blocco)) return {x:gx-t.dir*t.copertura.d,z:t.copertura.z*t.dir};
  if(!sup&&centroAttacco(t)===p){
    const tagliante=t.players.find(q=>q!==p&&q.cut)||(t.blocco?.entrante!==p?t.blocco?.entrante:null);
    if(tagliante&&p!==ball.holder){
      const lato=Math.sign(tagliante.cut?.z??tagliante.z)||1;
      return {x:gx-t.dir*2.7,z:-lato*M.spazioCentro,deciso:true};
    }
    if(ball.holder!==p&&ball.holder?.team===t&&p!==ctrl&&contestoFintaAlCentro(ball.holder,p)){
      const punto=offertaInFinta(p,ball.holder);
      if(punto)return punto;
    }
    const tg=centroTarget(p),d=Math.max(Math.abs(gx-tg.x),Math.abs(gx-ball.x)-14);
    return {...tg,x:gx-t.dir*d};
  }
  // la squadra sale insieme alla palla: nessuno può stare troppo avanti rispetto a chi la porta
  // ognuno sale lungo la propria corsia, scaglionato per ruolo (boa e ali avanti, mezzi a metà, punto in copertura)
  const ballD=Math.abs(gx-ball.x), transizione=!sup&&ballD>RIPARTENZA.transizione&&ball.holder?.team===t&&!ball.holder.isGK;
  // v0.58: in transizione con la palla a un giocatore di movimento solo il punto resta un po' più vicino (al massimo 8 m davanti
  // alla palla, per lo scarico); gli altri vanno dritti al loro posto. Prima nessuno poteva stare più di 4-14 m davanti alla palla
  const lead=transizione?[0,99,99,99,99,99,8][p.i]:[0,14,12,12,8,8,4][p.i];
  let f0=f[0], fz=f[1];
  if(ballD-lead>f0) f0=ballD-lead;
  // v1.77 (Hart): acqua libera intorno al posto dello schema; quando lo schema cambia fase prima si raggiunge il posto nuovo
  const cambiaFase=sup&&!!t.uomo&&game.time-t.uomo.tf<UOMO_SCHEMI.deciso&&Math.hypot(gx-t.dir*f0-p.x,fz*t.dir-p.z)>.35;
  if(sup&&ballD<9&&!cambiaFase){
    const palo=ePalo(f),s=palo?paloTarget(p,[f0,fz]):{ x:gx-t.dir*f0, z:clamp(fz*t.dir,-HW+.5,HW-.5) };      // i due pali restano scaglionati: dalla parte della palla si esce, l'altro sta sulla linea
    const l=acquaLibera(p,s.x,s.z,palo);
    if(l){ const d=Math.hypot(l.x-p.x,l.z-p.z); return { x:l.x, z:l.z, sprint:d>1.5, deciso:!!t.uomo&&game.time-t.uomo.tf<UOMO_SCHEMI.deciso&&d>0.8 }; }
  }
  if(sup&&ePalo(f)&&ballD<9) return paloTarget(p,[f0,fz]);
  const x=gx-t.dir*f0,z=clamp(fz*t.dir+(sup?0:Math.sin(game.time*0.6+p.uid)*0.35),-HW+0.5,HW-0.5);
  const a=appoggio(p,x,z,sup),ax=x+(a?a.dx:0),az=z+(a?a.dz:0);
  // v0.92 (UOMO_SCHEMI.deciso): nei primi secondi di una fase nuova chi deve spostarsi nuota deciso (niente scivolamento sulle gambe):
  // prima i cambi di fase si facevano scivolando a metà velocità sotto 1,8 m (1,4 m fatti in 2 s su 1,9 m richiesti)
  if(sup){ const d=Math.hypot(ax-p.x,az-p.z), u=t.uomo; return { x:ax, z:az, sprint:d>1.5, deciso:!!u&&game.time-u.tf<UOMO_SCHEMI.deciso&&d>0.8 }; }
  // v0.67: in transizione scatta solo chi non è ancora arrivato e può guadagnare un vantaggio (SCATTI); nell'«Incrocio» i due mezzi
  // scattano solo finché non sono al loro posto (prima scattavano sempre)
  const lontano=Math.hypot(ax-p.x,az-p.z)>RIPARTENZA.arrivato;
  const corre=(t.atkPlay===2&&(p.i===4||p.i===5)&&lontano)||game.time<(t.fugaFino||0)||(transizione&&lontano&&scattoUtile(p));
  return { x:ax, z:az, sprint:corre, nuota:transizione&&!corre };
}
// Difesa con l'uomo in meno. Posizione di partenza: tre difensori sulla linea dei 2 metri, ciascuno in mezzo tra due dei quattro
// attaccanti; gli altri due davanti ai pali, a metà tra gli attaccanti ai 2 metri e quelli a 5. Ognuno prende il posto più vicino.
// Poi la zona scivola verso il lato della palla e chi sta davanti al palo esce con il braccio alto su chi ha palla ai 5 metri.
// misure della difesa con l'uomo in meno (v0.56): esterno = l'attaccante con palla è «all'esterno dei 2 metri» se è entro
// questa distanza dalla porta e oltre «largo» dal centro; spalle = dove sta il centrale dietro il difensore del palo;
// stretto = dove si stringe chi difende sull'esterno quando il suo uomo non ha palla; lontano (v1.75) = lo stesso con la palla dall'altra parte
// difesa contro il 3-3 (v0.58): centro = |z| sotto cui un attaccante tra daMin e daMax metri dalla porta è «il 6 al centro dei 5 metri»;
// latoMin = da quanti metri dalla porta un attaccante di lato conta come tiratore dei 5 metri; addosso = distanza da chi ha palla
// quando si salta su di lui; dentro = quanto la posizione di mezzo sta più vicina alla porta; versoTiratore/aiuto = quanto ci si
// sposta dal punto di mezzo verso il proprio tiratore (palla vicina) o verso il 6 (palla dall'altra parte)
export const TRE_TRE={ centro:1.6, daMin:4.2, daMax:7.5, latoMin:3.6, addosso:0.9, dentro:0.6, versoTiratore:0.35, aiuto:0.25 };
// attacco del computer in superiorità (v0.58): numeri SUPERIORITA in taratura.js
export const INFERIORITA={ esterno:3.6, largo:3.4, spalle:1.0, stretto:2.2, lontano:1.7 };
// doppia inferiorità (v1.26): centro = |z| entro cui la palla ai 5 metri è «al centro» (esce l'alto più vicino); stringe = quanto il
// basso lontano dalla palla scivola verso il centro; coppia = |z| del basso che resta quando l'altro esce sull'esterno (copre i due
// pali); esce/fuori = distanza da chi tira ai 5 metri e massimo a cui l'alto esce; affonda = dove torna l'alto con la palla lontana
export const RIDOTTA={ centro:1.2, stringe:0.6, coppia:0.6, esce:0.95, fuori:5, affonda:3.3 };
const postiMeno=n=>n>=5?DEF_DOWN:n===4?DEF_DOWN4:DEF_DOWN3;
// DIFESA IN DOPPIA INFERIORITÀ (v1.26, punto 07 della consegna). Con quattro difensori (6 contro 4, 5 contro 4) il quadrato scivola
// verso la palla; con tre il triangolo. I bassi stanno sui pali e escono sull'esterno dei 2 metri che ha la palla dalla loro parte
// (l'altro basso allora si stringe al centro e copre i due pali); gli alti escono sul tiratore dei 5 metri dalla loro parte (al
// centro esce il più vicino) e tornano verso i pali quando la palla è dall'altra parte. Si concede il tiro più lontano o più
// angolato, mai il palo dalla parte della palla. Restituisce [distanza dalla propria porta, lato].
function postoRidotto(t,q,s,h,sciv,ruoli,lay){
  const ogx=ownGoalX(t), L=Math.sign(s[1]), hx=h?Math.abs(ogx-h.x):9, hz=h?h.z:ball.z, lato=Math.sign(hz||1), R=RIDOTTA;
  const esterno=!!h&&hx<INFERIORITA.esterno&&Math.abs(hz)>INFERIORITA.largo;
  if(s[0]<3){
    if(esterno&&lato===L) return [Math.max(1.4,hx-0.2),hz-L*0.8];      // esce sull'esterno con la palla, tra lui e il palo corto
    if(esterno) return [1.8,lato*R.coppia];                            // il compagno è uscito: si stringe e copre i due pali
    return [s[0],s[1]+sciv-(lato===L?0:L*R.stringe)];                  // sul suo palo; con la palla lontana verso il centro
  }
  if(h&&hx>4){
    // palla ai 5 metri o più: esce l'alto dalla parte della palla; al centro il più vicino
    let mio=lato===L||L===0;
    if(Math.abs(hz)<R.centro){
      let b=null,bd=Infinity;
      for(const [d,j] of ruoli){ if(lay[j][0]<3) continue; const m=Math.hypot(d.x-h.x,d.z-h.z); if(m<bd){ bd=m; b=d; } }
      mio=b===q;
    }
    if(mio) return [Math.min(hx-R.esce,R.fuori),Math.abs(hz)<R.centro?hz*0.85:s[1]+(hz-s[1])*0.7];
    return [R.affonda,s[1]*0.5+sciv];
  }
  // palla vicino alla porta (esterno o pali): gli alti si abbassano davanti ai pali, chi è dalla parte della palla di più
  return [lato===L?3.0:R.affonda,s[1]*0.8+sciv];
}
function postiInferiorita(t){
  if(t.postiT===game.time) return t.posti;
  const ogx=ownGoalX(t),defs=t.players.filter(q=>!q.excluded&&!q.isGK),m=new Map(),h=riferimentoPalla(other(t));
  let ruoli=t.postiAssegnati;
  const lay=postiMeno(defs.length);
  if(!ruoli||ruoli.size!==defs.length||defs.some(q=>!ruoli.has(q))){
    ruoli=new Map();const liberi=new Set(defs);
    for(let i=0;i<Math.min(lay.length,defs.length);i++){
      const s=lay[i],x=ogx+t.dir*s[0];let b=null,bd=Infinity;
      for(const q of liberi){const d=Math.hypot(q.x-x,q.z-s[1]);if(d<bd){b=q;bd=d;}}
      liberi.delete(b);ruoli.set(b,i);
    }
    t.postiAssegnati=ruoli;
    // UOMO IN MENO: «a grappolo» (stretti davanti alla porta, la scelta dell'80-93% delle squadre ai Mondiali 2009) oppure «in
    // anticipo» (si esce sulle linee di passaggio verso i tiratori). Il computer sceglie l'anticipo una volta su sei.
    t.difesaMeno=t.human?'grappolo':rnd()<0.16?'anticipo':'grappolo';
  }
  const anticipo=t.difesaMeno==='anticipo';
  const sciv=clamp((h?h.z:ball.z)*(anticipo?0.29:0.18),-1.4,1.4);
  // CONTRO IL 3-3 (v0.58, Ale: «quando l'attacco si posiziona in 3-3 i difensori che prima stavano davanti ai pali si devono mettere
  // in mezzo tra 2-3 e il 6 uscito ai 5 metri e si devono fare il mazzo saltando da un giocatore all'altro seguendo la palla; di
  // solito si lascia il tiro al giocatore più lontano, ma bisogna disturbarlo»). 3-3 = un attaccante al centro dei 5 metri.
  const avv=other(t).players.filter(p=>!p.excluded&&!p.isGK), dist5=p=>Math.abs(ogx-p.x);
  const centro5=h?avv.find(p=>dist5(p)>TRE_TRE.daMin&&dist5(p)<TRE_TRE.daMax&&Math.abs(p.z)<TRE_TRE.centro):null;
  const lato5=L=>avv.filter(p=>p!==centro5&&dist5(p)>TRE_TRE.latoMin&&dist5(p)<TRE_TRE.daMax&&Math.sign(p.z)===L&&Math.abs(p.z)>=TRE_TRE.centro)
    .sort((a,b)=>Math.abs(a.z-L*3)-Math.abs(b.z-L*3))[0]||null;
  // chi dei due esce sul 6 quando ha la palla: il più vicino a lui
  let suCentro=null;
  if(centro5&&h===centro5&&lay===DEF_DOWN){ let bd=Infinity; for(const [q,i] of ruoli){ if(lay[i][0]<3) continue; const d=Math.hypot(q.x-h.x,q.z-h.z); if(d<bd){ bd=d; suCentro=q; } } }
  for(const [q,i] of ruoli){
    const s=lay[i];
    let x=s[0], z=s[1]+sciv;
    if(i!==0||lay!==DEF_DOWN) q.copreLungo=null;
    if(lay!==DEF_DOWN){
      [x,z]=postoRidotto(t,q,s,h,sciv,ruoli,lay);
    }else if(Math.abs(s[1])>2&&h&&Math.abs(ogx-h.x)<INFERIORITA.esterno&&Math.abs(h.z)>INFERIORITA.largo&&Math.sign(h.z)===Math.sign(s[1])){
      // palla all'esterno dei 2 metri dalla sua parte: esce sul suo uomo tra lui e il palo corto (con il portiere)
      x=Math.max(1.4,Math.abs(ogx-h.x)-0.2); z=h.z-Math.sign(h.z)*0.8;
    }else if(s[0]>3&&centro5&&lato5(Math.sign(s[1]))){
      const L=Math.sign(s[1]), mio=lato5(L), hd=dist5(h);
      if(h===mio||q===suCentro){ x=Math.max(2.4,hd-TRE_TRE.addosso); z=h.z*0.85; }      // salta su chi ha la palla
      else{
        // a metà tra il suo tiratore ai 5 metri e il 6 uscito al centro, un po' più vicino alla porta; spostato verso il tiratore se
        // la palla è dalla sua parte o se l'altro difensore è uscito sul 6 (deve disturbare il tiro lasciato), verso il 6 se la palla
        // è dall'altra parte (aiuto)
        const lontano=Math.sign(h.z||0)===-L&&h!==centro5, k=h===centro5?TRE_TRE.versoTiratore:lontano?-TRE_TRE.aiuto:TRE_TRE.versoTiratore*0.6;
        const mx=(dist5(mio)+dist5(centro5))/2-TRE_TRE.dentro, mz=(mio.z+centro5.z)/2;
        x=mx+(dist5(mio)-mx)*Math.max(0,k)+(dist5(centro5)-mx)*Math.max(0,-k); z=mz+(mio.z-mz)*Math.max(0,k)+(centro5.z-mz)*Math.max(0,-k);
      }
    }else if(s[0]>3&&h&&Math.abs(ogx-h.x)>4&&Math.sign(h.z||1)===Math.sign(s[1])){
      x=Math.min(Math.abs(ogx-h.x)-(anticipo?0.7:0.95),anticipo?5.6:5);z=s[1]+(h.z-s[1])*(anticipo?0.8:0.7);
    }else if(Math.abs(s[1])>2&&h){
      const palo=other(t).players.find(p=>!p.excluded&&(p.i===1||p.i===6)&&Math.sign(p.z)===Math.sign(s[1]));
      if(palo&&Math.abs(ogx-palo.x)>2.7&&Math.sign(h.z||1)===Math.sign(s[1])&&Math.abs(ogx-h.x)>4){
        x=Math.max(1.8,Math.abs(ogx-palo.x)-0.7);z=palo.z+(s[1]-palo.z)*0.25;
      }else{
        // (v0.56) il suo uomo all'esterno non ha la palla: si stringe verso il palo, mentre il centrale
        // copre l'incrociato; v1.75: di più con la palla dall'altra parte (prima di meno), perché il suo uomo è il più lontano
        x=1.9; z=Math.sign(s[1])*(Math.sign(h.z||1)===Math.sign(s[1])?INFERIORITA.stretto:INFERIORITA.lontano);
      }
    }else if(i===0&&h){
      // IL CENTRALE TRA I PALI (v0.56, Ale: «ha il ruolo più scomodo: salta da un palo all'altro senza fare fallo»). Con la palla
      // all'esterno dei 2 metri (1 o 4) sta sulle spalle del difensore del palo dalla parte della palla e difende con il braccio
      // il palo lungo (il palo corto lo coprono il portiere e il difensore dell'esterno); con la palla ai 5 metri (2 o 3) copre
      // il tiro incrociato: si mette sulla linea tra il tiratore e il palo lungo, la parte di porta lasciata dal portiere.
      const hx=Math.abs(ogx-h.x), lato=Math.sign(h.z||1);
      if(hx<INFERIORITA.esterno&&Math.abs(h.z)>INFERIORITA.largo){ z=lato*INFERIORITA.spalle; x=1.7; }
      else if(hx<9){ const lungo=-lato*GW*0.8, k=2.0/Math.max(2.2,hx); z=lungo+(h.z-lungo)*k; x=2.0; }
      q.copreLungo=hx<9?{lato:-lato,t:game.time}:null;
    }
    const px=ogx+t.dir*x,bd=Math.hypot(q.x-px,q.z-z);
    m.set(q,{x:px,z:clamp(z,-HW+0.5,HW-0.5),sprint:bd>2.5});
  }
  t.postiT=game.time; t.posti=m; return m;
}
// RIENTRO DIFENSIVO. Chi perde palla rientra: finché la palla è ancora lontana dalla nostra porta (transizione) nessuno va
// incontro al proprio uomo; tutti nuotano verso la propria porta restando tra la palla e la porta e chiudendo il centro.
// Il più vicino al portatore lo rallenta standogli davanti (senza buttarsi, per non farsi saltare). Solo quando la palla è
// arrivata nella zona d'attacco e il difensore è tornato dalla parte giusta si riprendono le marcature (o la zona scelta).
const RIENTRO_BASE=[0,2.8,3.0,3.0,5.0,5.0,3.4];      // profondità minima a cui si ripiega, per ruolo (metri dalla propria porta)
// Due attaccanti su corsie distinte. L'ultimo difensore protegge la diagonale finché
// un compagno può davvero prendere uno dei due dalla parte della porta.
function leggiDueControUno(t,h,ogx,rallenta){
  const precedente=t.rallDue, continuazione=!!precedente&&precedente.possT===game.possT;
  const profondita=p=>(p.x-ogx)*t.dir;
  const dh=profondita(h);
  if(h.freeThrow||dh<=5.5 || dh<=RIENTRO_SCAMBI.schierata&&!continuazione&&!h.team.contro)return null;
  let appoggio=null;
  for(const a of h.team.players){
    if(a===h||a.isGK||a.excluded||a.uscendo||game.time<a.stunUntil||sostitutoLontano(a))continue;
    // Dopo il passaggio i due restano una coppia anche se il primo è un braccio dietro.
    const margine=continuazione&&precedente.h===a?TRANSIZIONE.supDif:TRANSIZIONE.supAtt;
    const da=profondita(a);
    if(da>dh+margine||da<2&&Math.abs(a.z)<GW+2)continue;
    if(appoggio)return null;
    appoggio=a;
  }
  if(!appoggio||Math.abs(appoggio.z-h.z)<TRANSIZIONE.separa||dist(h,appoggio)>10)return null;
  const da=profondita(appoggio);
  const mezzo={x:ogx+t.dir*(Math.max(1.6,Math.min(da,dh)-1.2)),z:(h.z+appoggio.z)*.46};
  let interno=null,altro=null,recupero=null,metriRecupero=TRANSIZIONE.rimorchio+1;
  for(const d of t.players){
    if(d.isGK||d.excluded||d.uscendo||game.time<d.stunUntil||d.rientro?.fino>game.time)continue;
    const dd=profondita(d);
    if(dd<=dh+TRANSIZIONE.rimorchio){
      const metri=dist(d,appoggio);
      if(metri<metriRecupero&&metri<dist(d,h)){recupero=d;metriRecupero=metri;}
    }
    if(dd>dh+.3||dist(d,mezzo)>6||
      d.z<Math.min(h.z,appoggio.z)-1.6||d.z>Math.max(h.z,appoggio.z)+1.6)continue;
    if(altro)return null;
    if(!interno||dist(d,mezzo)<dist(interno,mezzo)){altro=interno;interno=d;}
    else altro=d;
  }
  if(!interno)return null;
  let primo=interno,secondo=null;
  // Su una diagonale lunga, chi ha già raggiunto il portatore può essere
  // fuori dai 6 m attorno al punto d'intercetto. Non richiamare lì anche
  // l'ultimo difensore lasciando libero il ricevitore davanti alla porta.
  if(rallenta&&rallenta!==interno&&!(rallenta.rientro?.fino>game.time)&&profondita(rallenta)<=dh+.3&&
    dist(rallenta,h)<=TRANSIZIONE.aggira&&dist(interno,appoggio)<dist(interno,h)){
    primo=rallenta;secondo=interno;
  }else if(altro){
    // Solo chi ha già raggiunto la corsia può liberare il compagno. Se è tornato sul
    // portatore prende lui la palla e il difensore centrale scala sul ricevitore.
    const suAppoggio=dist(altro,appoggio),suPalla=dist(altro,h);
    if(suAppoggio<=TRANSIZIONE.aggira&&profondita(altro)<=da+.3&&suAppoggio<=suPalla)secondo=altro;
    else if(suPalla<=TRANSIZIONE.aggira){primo=altro;secondo=interno;}
  }
  return {h,appoggio,primo,secondo,recupero:recupero!==primo?recupero:null,mezzo,possT:game.possT};
}
function chiRallenta(t){
  const prima=t.rallDue;
  // Durante il passaggio tra i due non c'è ancora un nuovo portatore.
  const passaggio=prima&&prima.possT===game.possT&&ball.state==='flight'&&ball.kind==='pass'&&
    ball.shooter===prima.h&&ball.target===prima.appoggio;
  const h=ball.holder||(passaggio?prima.h:null), ogx=ownGoalX(t);
  if(t.rallT===game.time&&t.rallPortatore===h)return t.rall;
  let b=null, bs=1e9;
  if(h&&h.team!==t&&!h.isGK) for(const q of t.players){
    if(q.excluded||q.uscendo||q.isGK||game.time<q.stunUntil) continue;
    const davanti=Math.abs(q.x-ogx)<Math.abs(h.x-ogx)+0.3, sc=dist(q,h)+(davanti?0:3.5);
    if(sc<bs){ bs=sc; b=q; }
  }
  const precedente=t.rall;
  if(h&&h===t.rallPortatore&&precedente&&!precedente.excluded&&!precedente.uscendo&&game.time>=(precedente.stunUntil||0)&&game.time<(t.rallFino||0)){
    const davanti=Math.abs(precedente.x-ogx)<Math.abs(h.x-ogx)+0.3;
    if(dist(precedente,h)+(davanti?0:3.5)<=bs+.75)b=precedente;
  }
  // Sul portatore già contenuto dal controllato, il compagno in rientro
  // protegge l'altra corsia anziché arrivare sulla stessa spalla.
  if(h&&h.team!==t&&t.human&&presidiaPortatore(t,h))b=ctrl;
  t.rallDue=h&&h.team===game.possTeam&&h.team!==t&&!h.isGK?leggiDueControUno(t,h,ogx,b):null;
  if(t.rallDue)b=t.rallDue.primo;
  if(b!==precedente||h!==t.rallPortatore)t.rallFino=game.time+.8;
  t.rallPortatore=h;t.rallT=game.time;t.rall=b;return b;
}
export function inRientro(t){
  const att=other(t); if(game.possTeam!==att) return false;
  return Math.abs(ball.x-ownGoalX(t))>9.2;
}
function rientro(p){
  const t=p.team, att=other(t), ogx=ownGoalX(t);
  if(game.possTeam!==att) return null;
  const ballD=Math.abs(ball.x-ogx), myD=Math.abs(p.x-ogx), trans=ballD>9.2;
  const incaricato=chiRallenta(t), due=t.rallDue;
  if(due&&(due.secondo||due.recupero)===p){
    const a=due.appoggio;
    return {x:ogx+t.dir*Math.max(1,(a.x-ogx)*t.dir-.8),z:a.z+(due.h.z-a.z)*.18,sprint:true};
  }
  if(due?.primo===p&&!due.secondo)return {...due.mezzo,sprint:true,rallenta:true};
  const h=due?.h||ball.holder;
  if((trans||due)&&h&&incaricato===p){
    const gx=ogx-h.x, gz=-h.z, gl=Math.hypot(gx,gz)||1;
    return { x:h.x+gx/gl*1.7, z:h.z+gz/gl*1.7, sprint:true, rallenta:true };
  }
  if(!trans && (myD<=ballD+0.6 || ballD<7)) return null;    // difesa rientrata: marcature normali
  const a=uomoDi(p), attD=a&&!a.excluded?Math.abs(a.x-ogx):99;
  // sempre qualche metro più indietro del proprio uomo e della palla; mai più bassi del posto di ruolo
  // in transizione si nuota dritti al proprio posto davanti alla porta (blocco stretto al centro), senza aspettare l'uomo;
  // a difesa quasi rientrata ci si tiene un metro dietro di lui
  // (chi ha l'uomo che è scappato più avanti della palla lo segue fino in fondo, restandogli dalla parte della porta)
  const scappato=trans&&attD<ballD-2.5;
  // La linea dipende dal posto dell'uomo assegnato, non dal vecchio ruolo
  // del difensore dopo uno scambio o una ripartenza con posti riassegnati.
  const base=(a&&RIENTRO_BASE[MARK[postoAttacco(a)]])||3.4;
  let d=trans?Math.min(base+1.2,Math.max(base,ballD-2.2)):Math.max(base,Math.min(ballD-2.2,attD-0.8));
  if(scappato) d=Math.max(1.6,Math.min(d,attD-0.7));
  const z=clamp((a&&!a.excluded?a.z:p.z)*(scappato?0.85:trans?0.55:0.85),-6.5,6.5);
  // v0.67: in rientro scatta solo chi deve coprire: il suo uomo è più vicino alla porta di lui o meno di SCATTI.rientro metri dietro
  // (prima scattava chiunque fosse più di 0,8 m lontano dal suo posto, anche dall'altra metà campo)
  const corre=myD>d+0.8&&(scappato||attD<myD+SCATTI.rientro);
  return { x:ogx+t.dir*d, z, sprint:corre, nuota:trans&&!corre };
}
function aiutoDifensivo(p){
  const t=p.team,st=t.aiutoStato,h=riferimentoPalla(other(t));
  if(p===ctrl||!st?.q||st.p!==p||game.time>st.fino||st.q?.excluded||st.q?.uscendo)return null;
  if(!h||uomoDi(p)===h||raddoppioAttivo(t))return null;
  const boa=centroAttacco(other(t));
  if(t.players.some(d=>d!==p&&coperturaCambio(d,uomoDi(d),boa,h,uomoDi)))return null;
  const punto=bersaglioAiuto(t,st,h);
  if(t.human&&t.defPlay===2&&ctrl?.team===t&&
    (st.q===h&&presidiaPortatore(t,h)||!puoRecuperareUomo(t,p,uomoDi(p),punto)))return null;
  return punto;
}
// RADDOPPIO (v1.30, Ale: «i raddoppi non funzionano bene ... entrambi i giocatori che marcano 1 e 2 si mettono a rincorrere 1, tra
// l'altro lasciando 2 libero»; RADDOPPIO in taratura.js). Prima raddoppiava il compagno più vicino, chiunque marcasse, e nuotava dritto
// sulla palla per 3,5 s. Ora raddoppia uno solo: chi marca l'uomo meno pericoloso (lontano dalla porta e dalla palla; mai il marcatore
// del portatore o chi marca il centroboa). Si mette tra la palla e la porta e torna sul suo uomo appena la palla cambia mano.
export function raddoppioAttivo(t){
  return !!t.doubleP&&game.time<t.doubleUntil&&ball.holder?.team===other(t)&&(!t.doubleSu||ball.holder===t.doubleSu);
}
export function sceltaRaddoppio(t,h){
  if(!h||h.team===t)return null;
  const ogx=ownGoalX(t),boa=centroAttacco(other(t));
  const pericolo=u=>!u||u.excluded?0:clamp((9-Math.hypot(ogx-u.x,u.z))/5,0,1.4)+clamp((6-dist(u,h))/4,0,1)*0.6;
  let b=null,bs=Infinity;
  for(const d of t.players){
    if(d.isGK||d.excluded||d.uscendo||d===ctrl)continue;
    const u=uomoDi(d);if(u===h||u===boa||dist(d,h)>RADDOPPIO.raggio)continue;
    const v=pericolo(u)+0.12*dist(d,h);
    if(v<bs){bs=v;b=d;}
  }
  return b;
}
function bersaglioRaddoppio(t,p){
  if(t.doubleP!==p||!raddoppioAttivo(t))return null;
  const h=ball.holder,ogx=ownGoalX(t),dx=ogx-h.x,dz=-h.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;
  // il marcatore copre il palo: il raddoppio prende l'altra metà della linea palla-porta
  const m=t.players.find(d=>d!==p&&!d.excluded&&uomoDi(d)===h);
  const lato=m?-(Math.sign((m.x-h.x)*-uz+(m.z-h.z)*ux)||1):1, R=RADDOPPIO;
  return {x:h.x+ux*R.davanti-uz*lato*R.lato,z:h.z+uz*R.davanti+ux*lato*R.lato,sprint:true,deciso:true};
}
// MARCATURA CHE ANTICIPA (v1.30, Ale: «non bisogna inseguire la palla ma sapere dove la palla andrà per chiudere gli spazi ... se un
// giocatore in posizione 1 riceve la palla i difensori non devono andargli dietro in scia ma devono tagliare rispetto alla diagonale
// immaginaria tra l'attaccante e la porta»; MARCATURA in taratura.js). Prima il marcatore puntava dove il suo uomo era un attimo prima
// (ritardo della Difesa) più 80 cm verso la porta: se l'uomo nuotava verso la porta quel punto restava dietro di lui. Ora, su chi ha
// la palla, legge anche dove va: visto partire il nuoto (dopo MARCATURA.reazione s) il riferimento è avanti di MARCATURA.lettura s e, se l'uomo porta palla
// verso la porta, il marcatore punta al punto della diagonale uomo-porta che raggiunge prima di lui (alla stessa distanza da tutti e
// due); se è già dietro, taglia dentro.
function riferimentoMarcatura(p,att,ogx,pz){
  const M2=MARCATURA,conPalla=ball.holder===att,avx=att.vx||0,avz=att.vz||0,av=Math.hypot(avx,avz);
  // il marcatore vede partire il nuoto del suo uomo dopo «reazione» s (e di nuovo a ogni cambio di direzione); fermo o appena
  // spostato si marca come prima (muro, tiro da fermo, scene ricollocate)
  const nuota=conPalla&&av>=M2.verso,dx0=nuota?avx/av:0,dz0=nuota?avz/av:0;
  if(!nuota||p.letturaUomo!==att||dx0*(p.letturaX||0)+dz0*(p.letturaZ||0)<0.7){p.letturaUomo=nuota?att:null;p.letturaX=dx0;p.letturaZ=dz0;p.letturaDa=game.time;}
  const legge=nuota&&game.time-p.letturaDa>=M2.reazione,lt=legge?M2.lettura:0;
  const ax=p.lagX+avx*lt,az=p.lagZ+avz*lt;      // dal riferimento in ritardo della sua Difesa, avanti nel nuoto
  const gx=ogx-ax,gz=pz-az,gl=Math.hypot(gx,gz)||1,ux=gx/gl,uz=gz/gl;
  // solo su chi porta palla: chi entra senza palla si segue sul lato porta come prima (MARCATURA in taratura.js)
  if(!legge||avx*ux+avz*uz<M2.verso)return {ax,az,avanti:0};
  const rx=p.x-ax,rz=p.z-az,davanti=rx*ux+rz*uz;
  const t=davanti>0.05?(rx*rx+rz*rz)/(2*davanti):M2.avanti;
  return {ax,az,avanti:clamp(t,0,Math.min(M2.avanti,Math.max(0,gl-M2.porta)))};
}
// RIPRENDE LA POSIZIONE (v1.61, POSIZIONE_DIFESA in taratura.js): chi non è fra il suo uomo e la porta ci torna nuotando. Se è stato
// superato punta davanti all'uomo sulla linea della porta, mai alle sue spalle. Prima scivolava sulle gambe verso un punto che, con
// l'uomo in movimento, restava dietro.
function riprendePosto(p,att,ogx,gap){
  const P=POSIZIONE_DIFESA,gx=ogx-att.x,gz=-att.z,gl=Math.hypot(gx,gz)||1,ux=gx/gl,uz=gz/gl,dx=p.x-att.x,dz=p.z-att.z,l=Math.hypot(dx,dz);
  const davanti=dx*ux+dz*uz,verso=Math.max(0,(att.vx||0)*ux+(att.vz||0)*uz);
  // Chi entra senza palla si segue come nella v1.30 (aiTarget): il suo mezzo corpo di vantaggio è il premio dello schema.
  const entra=ball.holder!==att&&verso>MARCATURA.verso;
  if(gl>P.entro||l<.45||davanti>l*P.angolo){p.fuoriPosto=null;return null;}
  // Se ne accorge dopo un attimo, come su chi porta palla: un'entrata fatta bene guadagna ancora mezzo corpo.
  if(p.fuoriPosto!==att||!(p.fuoriPostoDa<=game.time)){p.fuoriPosto=att;p.fuoriPostoDa=game.time;}
  if(entra||game.time-p.fuoriPostoDa<P.reazione)return null;
  const avanti=clamp(davanti<0?gap+verso*.8:gap,gap,Math.max(gap,Math.min(P.taglio,gl-MARCATURA.porta)));
  return {x:att.x+ux*avanti,z:att.z+uz*avanti,sprint:davanti<0&&verso>.3,deciso:true,nuota:true};
}
export function markTarget(p){
  const t=p.team, ogx=ownGoalX(t);
  if(manDown(t)){            // inferiorità reale: in parità ridotta si conservano le marcature vive
    const posto=postiInferiorita(t).get(p); if(posto) return posto;
  }
  { const r=bersaglioRaddoppio(t,p); if(r) return r; }
  const att=uomoDi(p);
  if(att&&sorpresoDalloScivolo(p,att)) return { x:p.x, z:p.z };      // v2.13: guardava la palla, il suo uomo è appena scivolato di fianco
  { const letta=posizioneLetta(att); if(letta) return letta; }      // v1.65: la difesa ha riconosciuto lo schema
  if(!att||att.excluded) return { x:ogx+t.dir*3.5, z:clamp(ball.z*0.4,-2,2) };
  const boa=centroAttacco(other(t)),cambio=coperturaCambio(p,att,boa,riferimentoPalla(other(t)),uomoDi);
  if(cambio)return cambio.target;
  const aiuto=aiutoDifensivo(p);if(aiuto) return aiuto;
  if(att===boa && Math.abs(ogx-att.x)<5){
    return anticipoTarget(p,att);
  }
  // il difensore reagisce con un piccolo ritardo ai movimenti del suo uomo
  // contro chi ha la palla vicino alla porta ci si mette tra lui e il palo da coprire (muro.js), non tra lui e il centro
  const conPalla=ball.holder===att&&Math.abs(ogx-att.x)<9, pz=conPalla?paloCoperto(att)*GW*0.55:0;
  const rif=riferimentoMarcatura(p,att,ogx,pz), ax=rif.ax, az=rif.az, dx=ogx-ax, dz=pz-az, l=Math.hypot(dx,dz)||1;
  let gap = ball.holder===att ? 0.85 : 1.0;
  // zona: ci si stacca verso il centroboa; chi marca il giocatore "lasciato" si stacca di più e resta staccato anche quando
  // quello ha la palla (gli si concede il tiro), gli altri restano più vicini al proprio uomo
  const lasc=(t.defPlay===1||t.defPlay===3)&&att===t.lasciato;
  // v1.75: chi torna a zona esce sul suo uomo quando ha la palla, gli altri sono in pressing (zona-mista.js)
  if(t.defPlay===1 && att!==boa) gap = !tornaAZona(t,att) ? 0.8 : lasc ? Math.min(ZONA_MISTA.lasciato,l*0.6) : ZONA_MISTA.fuori;
  if(t.defPlay===2){
    gap = 0.8;                                                                        // pressing
    // L'aiuto sul centro viene assegnato una volta per squadra; gli altri
    // conservano il proprio corridoio, senza abbassarsi tutti sulla palla.
  }
  // chi ha appena fatto fallo resta a più di un metro da chi batte il tiro libero, altrimenti è interferenza (WP 20.2)
  const appenaFallo=att.freeThrow&&att.falloDa===p&&game.time-(att.falloT||0)<3;
  if(appenaFallo) return { x:ax+dx/l*Math.max(gap,1.35), z:az+dz/l*Math.max(gap,1.35) };
  // zona a M: chi non ha un compito di zona (tiratore, uomo che entra) si marca vicino; il 3 lasciato si guarda da lontano
  if(t.defPlay===3) gap = lasc?2.5:1.2;
  // v1.61: chi è stanco lascia più spazio, così resta fra il suo uomo e la porta senza doverlo inseguire
  if(t.defPlay===2||t.defPlay===0) gap += POSIZIONE_DIFESA.largo*clamp((POSIZIONE_DIFESA.fiato-p.stamina)/(POSIZIONE_DIFESA.fiato-.2),0,1);
  // Dentro il corridoio centrale vicino alla porta non si concede lo stesso
  // spazio del perimetro, anche se lo schema scelto resta una zona.
  if(Math.abs(ogx-att.x)<5&&Math.abs(att.z)<4)gap=Math.min(gap,1.2);
  // l'attaccante carica il tiro: si va incontro al tiratore con il braccio alto (a meno che non sia quello lasciato tirare dalla M;
  // v1.75: nella zona chi torna esce sul tiro anche sull'uomo lasciato)
  const tira=conPalla&&(!lasc||t.defPlay===1)&&(att.charging||(att.act&&!att.act.done&&att.act.kind!=='pass'&&att.act.kind!=='fake'));
  // e ci si sposta di 30 cm verso il palo da coprire, così il braccio alzato sta davanti a quella traiettoria
  const sp=conPalla&&!lasc?paloCoperto(att)*0.3:0;
  if(tira) return { x:ax+dx/l*Math.min(gap,0.75), z:az+dz/l*Math.min(gap,0.75)+sp, sprint:true };
  // v1.61: nella zona a M il posto lo decide il compito (zona-emme.js), se l'uomo non sta entrando
  if(t.defPlay===3&&!(rif.avanti>gap)){ const e=postoEmme(p,att,riferimentoPalla(other(t))); if(e) return {...e,deciso:Math.hypot(e.x-p.x,e.z-p.z)>.7,nuota:true}; }
  if(t.defPlay===1&&!(rif.avanti>gap)){ const h=riferimentoPalla(other(t)),e=esceSuUomo(p,att,h,gap,dx,dz)||postoZona(p,att,h); if(e) return {...e,deciso:e.deciso||Math.hypot(e.x-p.x,e.z-p.z)>.7,nuota:true}; }
  // l'uomo va verso la porta: si taglia sulla diagonale, nel punto dove si arriva prima di lui (mai in scia)
  if(rif.avanti>gap) return { x:ax+dx/l*rif.avanti, z:az+dz/l*rif.avanti, sprint:true, deciso:true, nuota:true };
  { const r=riprendePosto(p,att,ogx,gap); if(r) return r; }
  // MARCATURA SECONDO LA DISTANZA DALLA PALLA (v0.53, richiesta di Ale: «marcatori incollati»): chi marca un attaccante lontano
  // dalla palla si stacca verso la porta e verso il lato della palla, pronto ad aiutare; mano a mano che la palla si avvicina
  // al suo uomo torna a stringere. Tra 5 m (incollato come prima) e 10 m (staccato fino a 1,6 m e 0,4 m verso la palla).
  const hb=ball.holder;
  if(hb&&hb.team!==t&&hb!==att&&!hb.isGK&&!lasc&&t.defPlay!==3&&att!==boa){
    const lontano=clamp((Math.hypot(hb.x-att.x,hb.z-att.z)-5)/5,0,1);
    if(lontano>0){
      const g2=Math.max(gap,Math.min(0.8+0.8*lontano,l*0.4)), tx=ax+dx/l*g2, tz=az+dz/l*g2+sp;
      const vx=hb.x-tx, vz=hb.z-tz, vl=Math.hypot(vx,vz)||1, k=0.4*lontano;
      return { x:tx+vx/vl*k, z:tz+vz/vl*k };
    }
  }
  return { x:ax+dx/l*gap, z:az+dz/l*gap+sp };
}
export function blockR(p){ return ball.kind==='shot' && (p.team.defPlay===1 || p.team.defPlay===3 || manDown(p.team)) ? (p.team.defPlay===3?1.0:0.85) : 0.6; }
// Portiere. L'80% del lavoro è la posizione (docs/riferimenti/tecnica.md): sta sulla linea tra la palla e il centro della porta e la segue
// spostandosi DURANTE i passaggi, non quando sono già arrivati. Quanto in fretta lo capisce e quanto velocemente si sposta
// dipendono dalla statistica Posizione: sulle diagonali lunghe (da 2 a 5, da 4 a 1) un portiere scarso resta indietro.
export const pos01 = gk => (pesata(gk.s.pos)-40)/59, rif01 = gk => (pesata(gk.s.rif)-40)/59;      // v0.89: statistiche pesate (STAT_PARTITA)
// v1.60 (PORTIERE_FELINO): metri dalla linea di porta secondo la palla. All'ala sta sul palo, con la palla al centro sale a chiudere lo specchio.
export function fuoriPortiere(t,bx,bz){
  const F=PORTIERE_FELINO, fondo=Math.abs(bx-ownGoalX(t)), d=Math.hypot(fondo,bz);
  const u=clamp((fondo/Math.max(.1,d)-F.angolo[0])/(F.angolo[1]-F.angolo[0]),0,1), alto=manDown(t)?F.uomoInMeno:F.posto[1];
  return clamp(Math.min(F.posto[0]+(alto-F.posto[0])*u*u*(3-2*u),F.vicino*(d-1)),F.posto[0],alto);
}
// dove dovrebbe stare il portiere, di lato, se la palla fosse in (bx,bz): verso la linea palla–centro porta
export function postoPortiere(t,bx,bz){
  const ogx=ownGoalX(t), d=Math.max(1.2,Math.abs(bx-ogx));
  return clamp(bz*0.7/d*1.6,-GW*0.8,GW*0.8);
}
// c'è un difensore a fare muro davanti a chi ha la palla? (allora lui copre il primo palo e il portiere l'angolo lungo)
export function muroSu(h){
  const t=other(h.team), ogx=ownGoalX(t);
  // La fisica non può murare durante lo stun. Orientamento e uscita non
  // impediscono invece il contatto in fisica.js: qui non si aggiungono soglie.
  for(const q of t.players){ if(q.isGK||q.excluded||!(game.time>=q.stunUntil)) continue;
    if(dist(q,h)<1.7 && Math.abs(q.x-ogx)<Math.abs(h.x-ogx)+0.3) return q; }
  return null;
}
// libero verso la porta (v0.88, uscita del portiere): nessun difensore di movimento tra chi porta palla e la porta, cioè alla sua altezza
// o più avanti (fino a USCITA_PORTIERE.dietro m indietro) entro USCITA_PORTIERE.corridoio m dalla linea palla-porta; chi insegue da
// dietro non conta
export function liberoVersoPorta(h,t,ogx){
  const dx=ogx-h.x, dz=-h.z, d=Math.hypot(dx,dz)||1, ux=dx/d, uz=dz/d, U=USCITA_PORTIERE;
  return !t.players.some(q=>{ if(q.isGK||q.excluded) return false;
    const rx=q.x-h.x, rz=q.z-h.z, avanti=rx*ux+rz*uz;
    return avanti>-U.dietro&&avanti<d&&Math.abs(rx*uz-rz*ux)<U.corridoio; });
}
export function gkTarget(p){
  const t=p.team, ogx=ownGoalX(t);
  // Il corpo legge lo stesso lato delle braccia: un tentativo sbagliato non
  // può continuare a tuffarsi verso il bersaglio vero, né anticipare la reazione.
  if(ball.state==='flight'&&ball.daTiro&&(ball.kind==='shot'||ball.kind==='rebound')&&
    ball.shooter?.team!==t&&ball.vx*ball.shooter?.team.dir>0){
    const parata=p.tentativoPortiere;
    const valida=parata?.attiva&&parata===ball.tentativoPortiere&&parata.fine===undefined&&
      parata.gid===p.uid&&parata.num===p.num&&parata.scheda===p.scheda&&
      (parata.tuffo||parata.revisione===ball.revisioneTiro&&ball.flightT>=parata.voloInizio);
    // Dopo la tenuta le gambe hanno esaurito quella spinta: ricade sul
    // posto raggiunto, senza una seconda traslazione verso le mani in alto.
    if(valida&&parata.ricaduta)return {x:p.x,z:p.z,gk:true,tuffo:false};
    const bersaglio=valida&&(parata.riuscita?parata.bersaglio:parata.bersaglioLetto);
    // v1.18: il tuffo di Ale nel rigore (rigore-arcade.js) conta il suo tempo dal tocco di TIRO, anche prima del tiro
    const reagisce=!!bersaglio&&(parata.tuffo?parata.tempoVolo:ball.flightT-parata.voloInizio)>=parata.reazione;
    // v1.77: sulla palombella va dove la prende (palombella-portiere.js), con il passo di chi arretra guardando la palla.
    if(reagisce&&parata.piano)return { x:parata.piano.corpoX, z:clamp(parata.piano.corpoZ,-GW-0.2,GW+0.2), gk:true, tiro:true, tuffo:false, palombella:passoPalombella(pos01(p),p.stamina) };
    // Resta sull'angolo già chiuso durante la lettura; un solo passo
    // ulteriore se la discesa vista è ancora raggiungibile davanti al corpo.
    // v1.60: con il tiro in volo non torna verso la linea; solo sulla palombella che lo scavalca arretra.
    const x=valida&&parata.aperturaUscita>.2&&!parata.lob?
      parata.xUscita+t.dir*(reagisce?parata.passoUscita||0:0):reagisce&&parata.lob?ogx+t.dir*.5:p.x;
    return { x, z:reagisce?clamp(bersaglio[2],-GW-0.2,GW+0.2):p.z, gk:true, tiro:true, tuffo:reagisce, avanti:reagisce&&parata.passoUscita>0 };
  }
  // USCITA (v0.88): su chi porta palla libero verso la porta (controfuga, entrata, difensore battuto che insegue da dietro) il portiere
  // esce dai pali verso di lui per chiudere l'angolo; quanto, lo dice la sua Uscita (USCITA_PORTIERE). Chi esce lascia la porta scoperta
  // alla palombella (controfuga.js). Prima restava sempre a 0,7 m.
  { const h=ball.holder;
    // v1.71: in «Finta e tiro» (v1.72: anche al volo e alza e tira) resta fra i pali, come su un tiro dal perimetro: è lì che si fa abboccare
    if(h&&h.team!==t&&!h.isGK&&ball.state==='held'&&!game.sfida?.pali){
      const dx=h.x-ogx, dz=h.z, d=Math.hypot(dx,dz), U=USCITA_PORTIERE;
      const inPortata=d<U.da&&d>U.distanza+0.7;
      if(inPortata&&liberoVersoPorta(h,t,ogx))p.uscitaPortiere={su:h,fino:game.time+U.tieni};
      const u=p.uscitaPortiere;
      if(inPortata&&u?.su===h&&game.time<=u.fino&&u.fino-game.time<=U.tieni+.01){
        const altezza=p.scheda?.altezza;
        const statura=Number.isFinite(altezza)&&altezza>=155&&altezza<=222?clamp((altezza-190)/32,-.22,.3):0;
        // Un portiere prudente sfrutta solo una parte della sua statura.
        // Dal valore di riferimento in su conserva tutta la sua estensione.
        const uscita=p.s?.usc??60;
        const usaStatura=clamp((uscita-40)/(STAT_PARTITA.riferimento-40),0,1);
        const tutta=Math.min(U.base+statura*usaStatura+U.extra*clamp((pesata(uscita)-40)/59,0,1),d-U.distanza);
        // v1.60: avanza mentre l'attaccante si avvicina, tutto fuori a «piena» m. Uscire subito regalava la palombella da lontano.
        const resta=Math.min(fuoriPortiere(t,h.x,h.z),tutta);
        const fuori=resta+(tutta-resta)*clamp((U.da-d)/(U.da-U.piena),0,1);
        let z=clamp(dz/d*fuori,-GW,GW);
        { const fl=fintaLatoAttiva(p); if(fl) z=clamp(z+fl*FINTA_LATO.portiere,-GW,GW); }      // anche fuori dai pali abbocca alla finta di lato (v0.59)
        return { x:ogx+dx/d*fuori, z, gk:true };
      }
    }
  }
  // la palla "vista" dal portiere: durante un passaggio guarda già dove arriverà, ma lo capisce con un ritardo
  let bx=ball.x, bz=ball.z;
  if(ball.state==='flight'&&ball.kind==='pass'&&ball.target){
    const ritardo=0.42-0.34*pos01(p);                         // da 0,42 s (Posizione 40) a 0,08 s (99)
    if(ball.flightT>ritardo&&Number.isFinite(ball.tx)&&Number.isFinite(ball.tz)){ bx=ball.tx; bz=ball.tz; }      // v0.91: mai un arrivo non valido
  }
  let z=postoPortiere(t,bx,bz);
  const h=ball.holder;
  if(h&&h.team!==t&&Math.abs(h.x-ogx)<9){ const m=muroSu(h); if(m) z-=paloCoperto(h)*0.28; }      // il muro copre un palo (muro.js): mezzo passo verso l'altro
  { const fl=fintaLatoAttiva(p); if(fl) z+=fl*FINTA_LATO.portiere; }      // ha abboccato alla finta di lato (v0.59): si sposta verso quel palo
  return { x:ogx+t.dir*fuoriPortiere(t,bx,bz), z:clamp(z,-GW*0.85,GW*0.85), gk:true };
}
// steering behaviors: arrive + separation dai compagni + aggiramento degli avversari sulla traiettoria
// v0.91 (TRANSIZIONE.separa): in transizione (controfuga organizzata o rientro) i compagni si tengono più distanti (prima 1,6 m sempre)
export function steer(p,ux,uz,d){
  let ax=ux, az=uz;
  const R=(p.team.contro&&game.possTeam===p.team)||inRientro(p.team)?TRANSIZIONE.separa:1.6;
  for(const o of allPlayers){
    if(o===p||o.excluded) continue;
    const ox=o.x-p.x, oz=o.z-p.z, od=Math.hypot(ox,oz);
    if(od<0.001) continue;
    if(o.team===p.team){ if(od<R){ const w=(R-od)/R*0.5; ax-=ox/od*w; az-=oz/od*w; } continue; }
    if(od>1.6) continue;
    if(od<d-0.4 && o!==ball.holder){
      const fwd=(ox*ux+oz*uz)/od;
      if(fwd>0.45){ const side=(ux*oz-uz*ox)>0?1:-1, w=(1.6-od)/1.6*1.3*fwd; ax+=uz*side*w; az-=ux*side*w; }
    }
  }
  const l=Math.hypot(ax,az)||1;
  return [ax/l,az/l];
}
export function closestTo(team,pt,skipGK=true){
  let best=null,bd=1e9;
  for(const p of team.players){ if(p.excluded||(skipGK&&p.isGK)) continue; const d=dist(p,pt); if(d<bd){bd=d;best=p;} }
  return best;
}
// Palla vagante (rimbalzo su palo o traversa, respinta, palla che ricade in acqua): di ogni squadra ci va SUBITO il giocatore
// più vicino, portiere compreso se la palla è vicina alla sua porta; vince chi arriva prima. Nella squadra del giocatore, se il
// più vicino è quello controllato (che potrebbe non muoversi) ci va anche il secondo.
const _vag={ t:-1, chi:new Set(), x:0, z:0 };
export function pallaVagante(){ return ball.state==='free' || (ball.state==='flight'&&ball.kind==='rebound'); }
function chiVaSullaPalla(){
  if(_vag.t===game.time) return _vag;
  _vag.t=game.time; _vag.chi.clear();
  // dove sarà la palla: se è in aria, dove ricade; se scivola sull'acqua, un po' più avanti
  let tt=0.35;
  if(ball.state==='flight'){ const g=9.8, vy=ball.vy||0; tt=Math.min(1.3,(vy+Math.sqrt(vy*vy+2*g*Math.max(0,ball.y)))/g); }
  _vag.x=clamp(ball.x+ball.vx*tt*0.8,-12.3,12.3); _vag.z=clamp(ball.z+ball.vz*tt*0.8,-HW+0.3,HW-0.3);
  // v1.34 (RESPINTA.portiere): il portiere esce dalla porta per la palla vagante solo se ci arriva prima dell'avversario più vicino;
  // se no resta in porta, pronto alla seconda parata
  const vicino=t=>Math.min(99,...t.players.filter(q=>!q.isGK&&!q.excluded&&game.time>=q.stunUntil).map(q=>Math.hypot(q.x-_vag.x,q.z-_vag.z)));
  for(const t of teams){
    const cand=[], avversario=vicino(other(t));
    for(const q of t.players){
      if(q.excluded||game.time<q.stunUntil) continue;
      if(q.isGK && Math.hypot(_vag.x-ownGoalX(t),_vag.z)>6.5) continue;
      if(q.isGK && Math.hypot(q.x-_vag.x,q.z-_vag.z)>avversario-RESPINTA.portiere) continue;
      cand.push([Math.hypot(q.x-_vag.x,q.z-_vag.z),q]);
    }
    cand.sort((a,b)=>a[0]-b[0]);
    if(cand[0]) _vag.chi.add(cand[0][1]);
    if(cand[1] && cand[0][1]===ctrl) _vag.chi.add(cand[1][1]);
  }
  return _vag;
}
// SULLA RESPINTA (v1.34, RESPINTA in taratura.js): sul tiro i più vicini alla porta della squadra che tira vanno davanti alla porta,
// dal loro lato, per la respinta; restano lì finché la palla è vagante. Scelti una volta per tiro.
const _resp={ chiave:null, t0:-9, chi:new Set() };
export function vaSullaRespinta(p){
  const t=p.team, R=RESPINTA, s=ball.shooter;
  if(!s||s.team!==t||p.isGK||p===s||p===ctrl||p.excluded||p.uscendo) return null;
  const inVolo=ball.state==='flight'&&ball.daTiro&&ball.kind==='shot';
  if(inVolo){
    const t0=game.time-ball.flightT, chiave=s.uid+':'+ball.revisioneTiro;
    if(_resp.chiave!==chiave||Math.abs(_resp.t0-t0)>0.05){
      _resp.chiave=chiave; _resp.t0=t0; _resp.chi.clear();
      const gx=goalX(t);
      t.players.filter(q=>!q.isGK&&q!==s&&q!==ctrl&&!q.excluded&&!q.uscendo&&Math.hypot(gx-q.x,q.z)<R.raggio)
        .sort((a,b)=>Math.hypot(gx-a.x,a.z)-Math.hypot(gx-b.x,b.z)).slice(0,R.quanti).forEach(q=>_resp.chi.add(q));
    }
  } else if(!(pallaVagante()&&ball.afterShot&&game.time-_resp.t0<R.durata)) return null;
  if(!_resp.chi.has(p)) return null;
  const gx=goalX(t);
  return { x:gx-t.dir*R.davanti, z:clamp(p.z*0.6,-R.lato,R.lato), sprint:true, deciso:true };
}
export function aiTarget(p){
  const dopoFallo=targetDopoFallo(p);if(dopoFallo)return dopoFallo;
  // Scatto d'inizio: una sola corsia centrale per il nuotatore scelto prima
  // del via. Il portiere rientra con il normale movimento, gli altri ai ruoli.
  if(game.scattando&&!game.possTeam&&ball.state==='free'){
    if(p.isGK)return gkTarget(p);
    if(p===p.team.scattoInizio?.nuotatore&&!p.excluded&&!p.uscendo)return {x:ball.x,z:ball.z,sprint:true};
    return {x:-p.team.dir*FORM[p.i][0]*.8,z:KICK_Z[p.i]*p.team.dir,sprint:true};
  }
  if(p.isGK&&ball.state==='flight'&&ball.daTiro&&(ball.kind==='shot'||ball.kind==='rebound')&&
    ball.shooter?.team!==p.team&&ball.vx*ball.shooter?.team.dir>0) return gkTarget(p);
  if(p.isGK && setteControSei(p.team) && game.possTeam===p.team) return { x:goalX(p.team)-p.team.dir*8.6, z:2.6, sprint:true };      // 7 contro 6: il portiere sale a fare il settimo attaccante
  if(pallaVagante()){ const v=chiVaSullaPalla(); if(v.chi.has(p)) return { x:v.x, z:v.z, sprint:true }; }
  if(p.isGK&&p.team.uscita){ const r=targetUscita(p); if(r) return r; }      // v1.91: mandato fuori da Ale
  { const r=ball.sullAcqua&&anticipaInAcqua(p); if(r) return r; }      // v1.82: passaggio in acqua, ci va chi arriva prima
  if(p.isGK) return gkTarget(p);
  { const r=vaSullaRespinta(p); if(r) return r; }
  const t=p.team;
  if(ball.state==='flight'&&ball.kind==='pass'&&ball.target===p) return {...(puntoPresaAcqua()||{x:ball.tx,z:ball.tz}),sprint:true};
  const poss = game.possTeam || (ball.lastTeam);
  if(poss===t) return giraAlLargo(p,spaziaAttacco(p,attackTarget(p)));
  if(poss===other(t)){
    const tg=rientro(p)||markTarget(p),a=uomoDi(p);
    // Un entrante che nuota verso la porta non si segue a mezza velocità
    // con la bicicletta, anche quando il bersaglio è ancora vicino.
    // v1.65: conta la velocità verso la porta, non solo in avanti. Prima l'ala che correva lungo i 2 metri verso il centro veniva
    // seguita sulle gambe e ogni uscita del centro lasciava un uomo solo davanti al portiere.
    const px=a?ownGoalX(t)-a.x:0,verso=a?(a.vx*px-a.vz*a.z)/(Math.hypot(px,a.z)||1):0;
    if(a&&!a.excluded&&!a.uscendo&&verso>DIFESA_COORDINATA.nuoto&&Math.abs(px)<DIFESA_COORDINATA.zona){
      tg.deciso=true;tg.nuota=true;
      if((p.x-a.x)*t.dir>DIFESA_COORDINATA.battuto)tg.sprint=true;
    }
    if(deveArrivare(p,a)){ tg.deciso=true; if(dist(p,a)>2)tg.sprint=true; }      // v2.72: ha appena preso un altro uomo
    return tg;
  }
  // palla contesa (sprint iniziale): solo il più vicino va sulla palla, gli altri risalgono la propria corsia fino alla posizione di ruolo
  return {x:-t.dir*FORM[p.i][0]*0.8, z:KICK_Z[p.i]*t.dir, sprint:true};   // palla contesa: ci si ferma a metà campo
}
// ORDINE E SPAZI (v1.30, Ale: «non è possibile che i giocatori si ammucchino sulla palla, nelle partite di pallanuoto c'è ordine ...
// se non c'è spazio per muoversi non c'è azione. Tutti gli schemi per avere un esito positivo hanno bisogno di spazio»; «i 3 metri vanno
// bene»; SPAZI in taratura.js). A uomini pari, ad attacco schierato, chi non fa lo schema in corso resta ad almeno SPAZI.portatore m da
// chi ha la palla: il suo punto d'arrivo si allontana (mai nell'area). Il corpo non si sposta d'ufficio. Restano liberi di avvicinarsi
// chi la riceve, chi taglia o blocca, chi fa lo schema, chi va in appoggio chiesto, il centroboa (tiene il suo posto) e, se chi ha la
// palla è il centroboa o è contrastato, il compagno dello scarico. Anche 3 m tra tutti i compagni toglieva passaggi al centroboa
// (prova attacco-parita: 3-4 su 65-85 contro 10 su 69).
function liberoDiAvvicinarsi(p,t){
  if(ball.holder===p||p.cut||ball.state==='flight'&&ball.target===p||fight.active&&(fight.boa===p||fight.def===p))return true;
  const b=t.blocco;if(b&&b.possT===game.possT&&(b.chi===p||b.entrante===p))return true;
  const a=t.appoggioChiesto;if(a&&a.chi===p&&a.possT===game.possT&&game.time<=a.fino)return true;
  if(scivoloDi(p))return true;      // v2.13: chi scivola di fianco va dove ha scelto
  return inSchema(p);
}
function spaziaAttacco(p,tg){
  const t=p.team,h=ball.holder;
  if(!tg||!h||h.team!==t||h===p||p.isGK||p===ctrl||game.possTeam!==t||t.contro||contropiede(t)||!paritaPiena(t)||p===centroAttacco(t)||
    h===centroAttacco(t)||game.time<(h.pressatoUntil||0)||liberoDiAvvicinarsi(p,t))return tg;
  const R=SPAZI.portatore,gx=goalX(t);
  const fuori=(x,z)=>{z=clamp(z,-HW+0.5,HW-0.5);if((gx-x)*t.dir<2.15&&Math.abs(z)<GW+2)x=gx-t.dir*2.15;return [x,z];};
  const stretto=(x,z)=>Math.hypot(x-h.x,z-h.z)<R-0.02;
  if(!stretto(tg.x,tg.z))return tg;
  // si allontana da chi ha la palla lungo la stessa direzione; se il bordo o l'area lo riportano vicino, il punto libero più vicino
  let dx=tg.x-h.x,dz=tg.z-h.z,d=Math.hypot(dx,dz);
  if(d<0.05){dx=p.x-h.x;dz=p.z-h.z;d=Math.hypot(dx,dz);if(d<0.05){dx=0;dz=Math.sign(tg.z)||1;d=1;}}
  let [x,z]=fuori(h.x+dx/d*R,h.z+dz/d*R);
  for(let r=0.5;r<=4&&stretto(x,z);r+=0.5)for(let i=0;i<16;i++){
    const [cx,cz]=fuori(tg.x+Math.cos(i*Math.PI/8)*r,tg.z+Math.sin(i*Math.PI/8)*r);
    if(!stretto(cx,cz)){x=cx;z=cz;break;}
  }
  // chi deve allargarsi di più di mezzo metro nuota deciso, non scivola sulle gambe
  return {...tg,x,z,deciso:tg.deciso||Math.hypot(x-tg.x,z-tg.z)>0.5};
}
// ultimo minuto dell'ultimo tempo, sotto di un gol: la squadra del computer attacca in 7 contro 6 con il portiere avanzato
export function setteControSei(t){
  return !t.human && game.period===4 && game.clock<60 && other(t).score-t.score===1;
}
// DIFESA COME SI GIOCA OGGI. Di base pressing (uomo contro uomo). Nella seconda parte dell'azione, soprattutto se il marcatore
// del centroboa è in difficoltà (il centroboa gli ha preso posizione), si passa a zona: zona a M se il centroboa avversario è
// forte, altrimenti zona semplice. La zona si costruisce decidendo CHI LASCIARE TIRARE.
export function scegliDifesa(){ return 2; }
// Chi lasciare tirare: il giocatore di perimetro meno pericoloso in questo momento. Conta la bravura al tiro (Potenza e Precisione)
// e la mano: dal lato destro (posizioni 1 e 2) un destro ha poco angolo, lì è pericoloso il mancino; dal lato sinistro il contrario.
export function pericoloTiro(q){
  const posto=postoAttacco(q),destra=posto===2||posto===4, sinistra=posto===3||posto===5, manc=q.mano==='S';
  return (q.s.pot+q.s.pre)/2 + (destra?(manc?7:(posto===2?-12:-6)):sinistra?(manc?-8:3):0) + (posto===2||posto===3?-4:0);      // dalle ali si vede meno porta
}
export function chiLasciare(dif){
  const att=other(dif),boa=centroAttacco(att); let b=null, bs=1e9;
  // v1.61, Ale: la zona a M lascia il 3; chi lo marcava rientra davanti alla boa
  if(dif.defPlay===3){ if(doppio(att)) return null; const tre=uomoAlTre(att); if(tre) return tre; }      // v1.83: con il doppio centroboa la M non può lasciare nessuno
  for(const q of att.players){
    if(q.isGK||q.excluded||q===boa||dif.defPlay===1&&dif.zona&&!tornaAZona(dif,q)) continue;      // v1.75: nella zona si lascia uno di chi torna
    const per=pericoloTiro(q);
    if(per<bs){ bs=per; b=q; }
  }
  return b;
}
export function passaAZona(t,quale,annuncia){
  t.defPlay=quale; aggiornaZona(t,riferimentoPalla(other(t)),pericoloTiro); t.lasciato=chiLasciare(t);
  if(annuncia&&t.lasciato) notifica('avviso',`${t.short}: ${quale===3?'zona M':t.zona?`zona ${t.zona.n}`:'zona'}`,{dettaglio:`si lascia tirare il #${t.lasciato.num} (pos. ${numeroPosizione(postoAttacco(t.lasciato))})`,durata:1.6});
}
// Quanto il computer vuole la zona a M (v1.62, manuale mandato da Ale il 23/12: «quando chi marca il centroboa non è un difensore di ruolo,
// oppure se è già gravato di due falli, oppure quando si preferisce il rischio di subire un tiro alla possibilità di subire
// un'espulsione»; «quasi sempre ed esclusivamente sul finire dell'azione di attacco»). Il terzo caso qui è un centroboa forte.
export function vogliaEmme(t,boa){
  if(!boa||boa.excluded) return 0;
  const m=t.players.find(d=>!d.isGK&&!d.excluded&&!d.uscendo&&uomoDi(d)===boa),V=ZONA_EMME.voglia;
  return Math.min(1,((boa.s.frz+boa.s.pot)/2>74?V.boaForte:0)+(m?.scheda&&m.scheda.ruolo!==6?V.nonDiRuolo:0)+(m?.pf>=2?V.dueFalli:0));
}
// il computer, mentre difende: pressing all'inizio, zona nella seconda parte dell'azione se il centroboa sta vincendo il duello
// (o comunque, a volte, negli ultimi secondi, per togliere riferimenti)
export function aggiornaDifesa(t,dt){
  const att=other(t),boa=centroAttacco(att);
  coordinaDifesa(t,{uomoDi,centro:boa,palla:riferimentoPalla(att),trans:inRientro(t),
    rallenta:chiRallenta(t),leggiCentro,cambio:p=>coperturaCambio(p,uomoDi(p),boa,riferimentoPalla(att),uomoDi),
    aiuti:schemaSquadra(t).aiuti});
  aggiornaZona(t,riferimentoPalla(att),pericoloTiro);
  if(t.zona?.nuova){ t.zona.nuova=false; t.lasciato=chiLasciare(t); }      // v1.75: l'uomo che si lascia tirare è uno di chi torna in questa zona
  if(t.schema){
    if((t.defPlay===1||t.defPlay===3)&&(!t.lasciato||game.time>(t.lasciatoT||0))){t.lasciato=chiLasciare(t);t.lasciatoT=game.time+0.8;}
    return;
  }
  if(t.human||game.possTeam!==other(t)||t.defPlay!==2&&t.defPlay!==1||game.shot>22||inRientro(t)||manDown(t)||game.sfida?.difesa) return;      // v1.72: nelle sfide con difesa fissa non cambia
  // La M si decide una volta sola, sul finire dell'azione: dalla zona, o al posto della zona
  const finale=game.shot<=ZONA_EMME.finale&&t.emmeT!==game.possT,emme=()=>{t.emmeT=game.possT;return rnd()<vogliaEmme(t,boa);};
  if(t.defPlay===1){ if(finale&&emme()) passaAZona(t,3,true); return; }
  const inDifficolta=fight.active&&fight.def&&fight.def.team===t&&fight.v>0.2;
  // Mondiali 2009 (Lupo et al. 2012): pressing 40-60% del tempo, zone 30-65%, zona a M 6-9%: la zona arriva spesso nella seconda
  // parte dell'azione, la zona a M solo alla fine (vogliaEmme)
  if(inDifficolta||rnd()<dt*0.7) passaAZona(t,finale&&emme()?3:1,true);
}
// RETROPASSAGGIO AL PORTIERE (v2.33, RETROPASSAGGIO in taratura.js): marcato nella propria metà e senza un compagno libero, si ricomincia da lui.
function retropassaggio(p){
  const t=p.team,R=RETROPASSAGGIO,k=t.players.find(q=>q.isGK),d=k?dist(p,k):0;
  if(!k||k.excluded||p.isGK||manUp(t)||p.act&&!p.act.done||t.retroT===game.possT||ball.holdTime<R.presa||game.shot<8||Math.abs(goalX(t)-p.x)<=R.metà||d<R.da||d>R.a||openness(p)>=R.stretto)return false;
  if(openness(k)<R.largo||!laneClear(p,k.x,k.z,t,.8)||passLaneRisk(p,k)>R.rischio)return false;
  const m=bestPassTarget(p,false);if(m&&openness(m)>=R.libero)return false;
  t.retroT=game.possT;if(rnd()>=R.quante)return false;      // una sola occasione per azione, e non sempre
  aiPass(p,k);return true;
}
// finte personali (v0.55, finte.js): il ritmo tra una finta e l'altra e il seguito dipendono dallo stile del giocatore
function contestoFintaAlCentro(p,boa){
  if(p.act?.kind!=='fake'&&!(p.fakeCount>0&&game.time-p.ultimaFintaT<1.5))return false;
  const t=p.team;
  return game.state==='play'&&game.possTeam===t&&ball.holder===p&&!p.isGK&&!p.freeThrow&&!game.penalty&&
    !t.contro&&!t.blocco&&!t.entrataAzione&&!t.chiamataAttacco&&!t.rotazioneCentro&&paritaPiena(t)&&
    boa&&boa!==p&&!boa.excluded&&!boa.uscendo&&!boa.cut&&!sostitutoLontano(boa);
}
// Il corpo rimane un ostacolo anche se il difensore alza il braccio sul
// lato sbagliato. Sul lato lasciato può però aprirsi una traiettoria radente.
function finestraTiroDopoFinta(p,lato){
  const dx=goalX(p.team)-p.x,dz=lato*1.15-p.z,L2=dx*dx+dz*dz;
  let muroBattuto=false;
  for(const q of other(p.team).players){
    if(q.isGK||q.excluded||q.uscendo)continue;
    const u=((q.x-p.x)*dx+(q.z-p.z)*dz)/L2;
    if(u<.05||u>.95)continue;
    const margine=Math.hypot(q.x-p.x-u*dx,q.z-p.z-u*dz);
    if(margine>=.65)continue;
    if(margine<.38||q.biteUntil<=game.time||!(q.stunUntil>game.time||fintaLatoAttiva(q)===-lato))return 'chiusa';
    muroBattuto=true;
  }
  return muroBattuto?'liberata':'aperta';
}
function giocaDopoFinta(p,continuaCarica=false){
  const t=p.team,boa=centroAttacco(t),tempo=Math.min(game.shot,game.clock);
  if(p===ctrl||p.servizioFintaT===p.ultimaFintaT||!contestoFintaAlCentro(p,boa)||p.pressatoUntil>game.time||tiroLiberoVietato(p)||tempo<1||
    Math.hypot(goalX(t)-boa.x,boa.z)>5||dist(p,boa)>8.5)return false;
  const gk=other(t).players[0],palo=-(Math.sign(gk.z)||fintaLatoAttiva(gk)||paloCoperto(p));
  const finestra=finestraTiroDopoFinta(p,palo);
  const altra=finestraTiroDopoFinta(p,-palo);
  // Quando il portiere è al centro il lato automatico resta da scegliere.
  // Una sola diagonale libera non basta per impegnarsi in quel tiro.
  const spostato=Math.abs(gk.z)>.15;
  const tre=treNonTira(p);
  if(!tre&&(finestra==='liberata'&&(spostato||altra==='liberata')||
    gk.fakedUntil>game.time&&finestra!=='chiusa'&&(spostato||altra!=='chiusa'))){
    if(continuaCarica)return false;
    p.shootNext=false;p.scaricoDopoFinta=false;p.motivoTiro='dopo finta';
    chiudiFinta(p,fintaDi(p),Math.hypot(goalX(t)-p.x,p.z));
    return true;
  }
  if(offertaInFinta(boa,p)&&occasioneBoa(p,boa,true)){
    if(!aiPass(p,boa,RA.rischioPassaggio,()=>occasioneBoa(p,boa,true)))return false;
  }else{
    // Con tempo e due pali coperti il seguito della combinazione può essere
    // un appoggio. La sirena e i tiri in campo aperto conservano l'urgenza.
    if(tempo<=RA.chiusura||!tre&&(finestra!=='chiusa'||altra!=='chiusa'))return false;
    const m=bestPassTarget(p,false,{escludi:boa});
    if(!m||!aiPass(p,m))return false;
  }
  // Una chiusura durante la preparazione restituisce il possesso alla normale
  // decisione: la stessa finta non fa ripartire un secondo servizio annullato.
  p.servizioFintaT=p.ultimaFintaT;
  p.shootNext=false;p.scaricoDopoFinta=false;p.motivoTiro=null;
  return true;
}
function pausaFinta(p,f){ p.decideT=f.pausa[0]+rnd()*(f.pausa[1]-f.pausa[0]); }
function chiudiFinta(p,f,dGoal){
  // v0.88: la palombella dopo la finta (stile di bomba) solo quando il portiere è fuori dai pali (controfuga.js); altrimenti il tiro
  if(f.seguito==='lob'&&!p.isGK&&(occasionePalombella(p)||sceltaTiroArea(p)==='lob')){ palombella(p,null); return; }
  if(f.seguito==='polso'){ startAct(p,'polso',CARICHE.polso,()=>doShoot(p,CARICHE.potenzaPolso,false,null,{polso:true,dopoFinta:p.fakeUntil>game.time})); return; }
  aiShoot(p,0.6+rnd()*0.4,false);
}
// FINTA NELLA CARICA (v1.11, FINTA_CARICA in taratura.js; Ale: «lo puoi anche far fintare nel mentre che gestisce la direzione della
// palla»; «attualmente il giocatore che prende la palla in mano per tirare non finta»). Chi ha deciso di tirare con tempo e spazio alza la
// palla, finta nel suo stile e tira a metà del ritorno del braccio, senza fermarsi a decidere di nuovo (prima: o tirava subito, o fintava
// e poi aspettava FINTA_RITMO.attesa e una nuova decisione, che spesso diventava un passaggio). Il tiro è quello del suo seguito.
function fintaNellaCarica(p,power){
  const F=FINTA_CARICA, t=p.team, peso=F.motivi[p.motivoTiro]||0;
  if(p.isGK||p.fakeCount||p.freeThrow||game.penalty===p||!peso||tiroLiberoVietato(p)) return false;
  if(pianoAttacco(t).chiusura<F.tempo||diSchiena(shotKind(p))) return false;
  // v2.07 (FINTA_MOTIVO, finta-motivo.js): entro 8 m dalla porta (prima 9), braccio libero (nessuno entro 1,5 m, non sotto contrasto), corpo
  // verso la porta e, di nuovo, qualcuno da spostare: un difensore davanti a distanza da muro o il portiere con una linea libera
  if(!fintaHaMotivo(p)) return false;
  const gx=goalX(t), ax=gx-p.x, az=-p.z, l=Math.hypot(ax,az)||1;
  if(rnd()>=(F.quota[stileFinta(p.scheda)]??0)*peso) return false;
  // Solo un muro ancora in posizione giustifica altri due accenni.
  // Se concede la linea o perde l'equilibrio sfruttiamo subito il vantaggio.
  function continuaSerie(){
    if(p.fakeUntil>game.time||p.pressatoUntil>game.time||pianoAttacco(t).chiusura<F.tempo) return false;
    const avversari=other(t).players;
    if(avversari.some(q=>!q.excluded&&!q.uscendo&&!q.isGK&&dist(q,p)<F.spazio)) return false;
    return avversari.some(q=>{
      if(q.isGK||q.excluded||q.uscendo||q.biteUntil>game.time||q.stunUntil>game.time) return false;
      const dx=q.x-p.x, dz=q.z-p.z, avanti=(dx*ax+dz*az)/l, lato=Math.abs(dx*az-dz*ax)/l;
      return avanti>0&&avanti<F.muroAvanti&&lato<F.muroLato;
    });
  }
  function accenna(rimaste){
    const wind=fintaDi(p).wind*(0.8+rnd()*0.4);
    let prosegue=false;
    if(startAct(p,'fake',wind,()=>{
      doFake(p);
      prosegue=p.act===a&&rimaste>0&&continuaSerie();
      if(prosegue) a.poi.dopo=a.recupero;
    })===false) return false;
    const a=p.act, f=fintaDi(p), ritorno=a.recupero-a.ferma;
    a.combo=true;
    a.poi={ dopo:a.ferma+ritorno*F.ritorno, via:()=>{
      if(p===ctrl||p.freeThrow||tiroLiberoVietato(p)||p.pressatoUntil>game.time) return;
      if(giocaDopoFinta(p,true))return;
      if(prosegue&&continuaSerie()){
        accenna(rimaste-1);
        return;
      }
      const carica=Math.max(diSchiena(shotKind(p))?F.tiro:CARICHE.tiro[0],ritorno*(1-F.ritorno)), dopoFinta=p.fakeUntil>game.time;
      if(f.seguito==='polso') return startAct(p,'polso',carica,()=>doShoot(p,CARICHE.potenzaPolso,false,null,{polso:true,dopoFinta}));
      if(f.seguito==='lob'&&(occasionePalombella(p)||sceltaTiroArea(p)==='lob')) return palombella(p,null);
      return startAct(p,shotKind(p),carica,()=>doShoot(p,power,false,null));
    } };
    return true;
  }
  const tripla=pianoAttacco(t).chiusura>=F.tempoSerie&&continuaSerie();
  if(!accenna(tripla?2:0)) return false;
  p.tiriConFinta=(p.tiriConFinta||0)+1;
  return true;
}
// ALZA E TIRA (v1.13, spunto G di Ale, ALZA_TIRA in taratura.js): con il tiro libero di un fallo semplice da fuori i 6 m, appena
// riparte il gioco, chi è in buona posizione e «se la sente» si alza e tira in un solo movimento, senza finta (FINTA_CARICA non ha
// questo motivo). Una sola scelta per fallo. Prima il computer con un tiro libero passava quasi sempre.
function alzaETira(p,dGoal){
  const A=ALZA_TIRA, t=p.team, gx=goalX(t);
  // si decide alla ripresa del gioco: nel fotogramma del fischio (stato 'stop') chi ha fatto fallo è ancora addosso e la scelta,
  // una sola per fallo, andava persa (sonda v1.13: 1 tiro su 90 riprese con la linea libera)
  if(game.state!=='play'||!p.freeThrow||p.isGK||manUp(t)||game.penalty||tiroLiberoVietato(p)||p.falloT==null||p.alzaTiraT===p.falloT||game.time-p.falloT>A.entro) return false;
  p.alzaTiraT=p.falloT;
  if(dGoal>A.fino||Math.abs(gx-p.x)/Math.max(.1,dGoal)<A.angolo||!laneClear(p,gx,0,t,0.55)) return false;
  const sente=clamp(0.5+((pesata(p.s.pot)+pesata(p.s.pre))/2-40)/59,0.5,1.5)*(1-0.5*(dGoal-6)/(A.fino-6));
  if(rnd()>=A.quota*sente) return false;
  if(startAct(p,shotKind(p),A.carica,()=>doShoot(p,0.85+rnd()*0.15,false,null))===false) return false;      // startAct dice solo il rifiuto
  p.motivoTiro='alza e tira';
  return true;
}
export function aiShoot(p,power,lob,altrimenti,miraPaloZ=null){
  // v0.88 (Ale): dentro l'area il tiro lo sceglie la situazione, come per il giocatore (controfuga.js sceltaTiroArea): palombella con il
  // portiere fuori dai pali; nella controfuga vera schizzo o colonnello SPECIALI.computer volte su uno, altrimenti il tiro classico
  if(!lob){ const s=sceltaTiroArea(p); if(s==='lob') return palombella(p,null); if(s&&rnd()<SPECIALI.computer) return tiroSpeciale(p,s,null); }
  // Solo la scelta CPU prepara la palombella con la finta personale. I comandi
  // umani L/PALOMB. restano immediati; una finta già fatta basta anche se il
  // portiere non ha abboccato (fakeUntil non è un requisito).
  if(lob&&!(p.fakeCount>0)){
    const f=fintaDi(p);
    startAct(p,'fake',f.wind,()=>{
      doFake(p);
      // v0.85: la palombella parte a braccio tornato carico (ritorno della finta più FINTA_RITMO.attesa: a.pronto, tiri.js), non a metà
      // del ritorno
      const a=p.act;
      if(ball.holder===p&&game.state==='play')startAct(p,'lob',Math.max(f.pausa[0],(a?.pronto??0)-(a?.t??0)),()=>doShoot(p,power,true,null));
    });
    return;
  }
  if(!lob&&fintaNellaCarica(p,power)) return;
  // v1.11: chi non finta nella carica (aiCarrier) può ancora fintare a parte e poi decidere di nuovo (v0.55, «finta e scarico»)
  if(altrimenti?.()) return;
  const kind=lob?'lob':shotKind(p), r=kind==='shot'?rnd():1;
  if(r<0.14) startAct(p,'polso',CARICHE.polso,()=>doShoot(p,CARICHE.potenzaPolso,false,null,{polso:true,dopoFinta:p.fakeUntil>game.time}),null,miraPaloZ);        // tiro di polso (v1.11: carica 0,04 → CARICHE.polso)
  else if(r<0.14+0.10*vivacita(p)) startAct(p,'torsione',CARICHE.tiro[0]+rnd()*CARICHE.tiro[1],()=>doShoot(p,power,false,null,{torsione:true}),null,miraPaloZ);                  // torsione e diagonale
  else startAct(p, kind, lob?0.1:diSchiena(kind)?0.12+rnd()*0.1:CARICHE.tiro[0]+rnd()*CARICHE.tiro[1], ()=>doShoot(p,power,lob,null),null,miraPaloZ);
}
export function aiPass(p,m,rischio=RA.rischioPassaggio,verificaRicezione=null){      // v1.20: rischio più alto solo per chi è bloccato da troppo (SBLOCCO)
  if(game.sfida?.fermi) return false;      // v1.72, Contrasto: è da solo, i compagni guardano da metà vasca
  if(suFianco(m)&&scivoloServibile(p)!==m) return false;      // v2.13: a chi scivola di fianco la palla va quando sta per alzarsi, non prima
  const scheda=m.scheda,numero=m.num,taglio=m.cut;
  const passabile=(rilascio=false)=>!m.excluded&&!m.uscendo&&m.scheda===scheda&&m.num===numero&&
    (!m.cut||rilascio&&m.cut===taglio||entrataPronta(m))&&laneClear(p,m.x,m.z,p.team,.5)&&passLaneRisk(p,m)<rischio;
  if(!passabile())return false;
  return startAct(p,'pass',CARICHE.passaggio,()=>{      // v1.11: carica 0,08 → CARICHE.passaggio
    // Una consegna difensiva o un taglio può cambiare la situazione durante
    // la preparazione. Non servire un entrante ancora lontano solo perché
    // era un appoggio valido prima che cominciasse a nuotare.
    if(passabile(true)&&(!verificaRicezione||verificaRicezione())){
      doPass(p,m);
      const b=p.team.blocco;
      // Il passaggio deve arrivare prima di perdere la lettura dell'uscita.
      // Nessun tempo di gioco aggiunto: resta vivo soltanto il riferimento
      // tattico, e un intercetto/cambio di possesso lo annulla normalmente.
      if(b?.chi===m&&b.fase==='uscita'&&ball.state==='flight'&&ball.kind==='pass'&&ball.shooter===p&&ball.target===m)
        b.fino=Math.max(b.fino,game.time+tempoVoloPassaggio(p,m)+ENTRATA.tiro);
    }
    else {p.act=null;p.decideT=.12;p.reazioneT=0;}
  },[m.x,m.z])!==false;
}
// COSTRUZIONE dell'azione in parità (v0.56), CIRCOLAZIONE sul perimetro (v0.61) e TIRO_LIBERATO dopo la ricezione (v0.59):
// numeri e motivi in taratura.js
// v0.64: la costruzione vale anche nella ripartenza alla pari (prima la ripartenza la toglieva per 12 s e in parità si tirava a 11 s)
// v0.81 (Ale: «le occasioni chiare, passaggio con l'uomo davanti alla porta, si tirano indipendentemente dai secondi trascorsi»):
// chi ha appena ricevuto libero davanti alla porta (OCCASIONE_CHIARA) tira subito, qualunque sia il secondo dell'azione
export function occasioneChiara(p,dGoal=Math.hypot(goalX(p.team)-p.x,p.z)){
  const C=OCCASIONE_CHIARA, gx=goalX(p.team);
  if(p.isGK||!p.ricevutoPassaggio||game.time-(p.ricevutoT||-9)>C.entro||dGoal>C.distanza||Math.abs(gx-p.x)/Math.max(0.1,dGoal)<C.angolo) return false;
  if(p.pressatoUntil>game.time||tiroLiberoVietato(p)||game.penalty) return false;
  return situazioneTiro(p).vicino>C.spazio&&laneClear(p,gx,0,p.team,C.corridoio);
}
export function inCostruzione(t){ const az=azioneAperta(),p=pianoAttacco(t); return !!az&&az.t===t&&az.tipo==='parita'&&paritaPiena(t)&&game.time-az.t0<p.costruzione&&p.chiusura>8&&!vantaggioAttacco(t); }
// VANTAGGIO (v0.91, taratura.js): nei primi secondi del possesso, più attaccanti che difensori vicino alla porta (portieri esclusi)
export function vantaggioAttacco(t){
  if(!paritaPiena(t)||game.time-(game.possT||0)>VANTAGGIO.eta) return false;
  const gx=goalX(t), v=r=>q=>!q.isGK&&!q.excluded&&Math.hypot(gx-q.x,q.z)<r;
  const saltato=apreAlCentro(t)?.boa, dentro=v(10.5);      // v1.74: il centroboa saltato dall'apertura al centro non conta
  return t.players.filter(v(9)).length>other(t).players.filter(q=>q!==saltato&&dentro(q)).length;
}
// in vantaggio la palla va solo avanti: al compagno libero più vicino alla porta di almeno VANTAGGIO.avanti m
function avantiInVantaggio(p){
  const t=p.team, gx=goalX(t), dp=Math.hypot(gx-p.x,p.z); let best=null, bd=99;
  for(const m of t.players){ if(m===p||m.isGK||m.excluded||m.uscendo) continue;
    const dm=Math.hypot(gx-m.x,m.z); if(dm>dp-VANTAGGIO.avanti||openness(m)<VANTAGGIO.libero) continue;
    if(!laneClear(p,m.x,m.z,t,0.55)||passLaneRisk(p,m)>0.25) continue;
    if(dm<bd){ bd=dm; best=m; } }
  return best;
}
// LANCIO LUNGO (v0.91, seconda apertura del manuale FIN; tattica.md: «il portiere lancia le controfughe con passaggi lunghi»): nella
// controfuga, al compagno già molto più avanti (TRANSIZIONE.lungo.avanti m) che non ha difensori davanti, libero di almeno «libero» m,
// con la linea sgombra e poco rischio
// v1.74 (CONTROFUGA): la palla a chi ha aperto al centro, appena è libero: dal portiere, o dal compagno che ha rubato palla quando lui gli è
// a fianco o più avanti. Una volta sola: poi porta lui.
export function aperturaNonPronta(p,m){
  const a=m.team.apre; if(!a||a.p!==m||a.servito||!m.team.contro||apreAlCentro(m.team)!==a) return false;
  const gx=goalX(m.team), dm=Math.abs(gx-m.x);
  return !(dm<=CONTROFUGA.arrivo||Math.abs(gx-a.boa.x)-dm>=CONTROFUGA.stacco&&dm<=Math.abs(gx-p.x)+CONTROFUGA.dietro);
}
function serviApertura(p){
  const C=CONTROFUGA, t=p.team, a=apreAlCentro(t), m=a?.p; if(!m||m===p||a.servito) return null;
  const d=dist(p,m);
  // subito solo se il centroboa è staccato davvero: con la palla si nuota più piano e lo riprenderebbe; altrimenti continua a nuotare senza
  // palla e la riceve davanti alla porta, con lui alle spalle
  if(aperturaNonPronta(p,m)||d<2||d>C.lungo||openness(m)<C.servito||!laneClear(p,m.x,m.z,t,0.45)||passLaneRisk(p,m)>0.25) return null;
  a.servito=true; return m;
}
// v1.74: in ripartenza chi porta palla con il difensore alle spalle va avanti, non la ridà indietro (manuale FIN e Majoni)
function soloInseguito(p){
  const t=p.team, gx=goalX(t); if(!contropiede(t)||p.freeThrow) return false;
  const vicini=other(t).players.filter(o=>!o.excluded&&!o.isGK&&dist(o,p)<1.6);
  return vicini.length>0&&vicini.every(o=>Math.hypot(gx-o.x,o.z)-Math.hypot(gx-p.x,p.z)>=CONTROFUGA.battuto);
}
// PRIMA APERTURA (v1.74): nell'apertura al centro il portiere dà la palla di lato, al compagno più libero che si è allargato
function primaApertura(p){
  const t=p.team; let best=null, bo=CONTROFUGA.primaLibera;
  for(const m of t.players){ if(m===p||m.isGK||m.excluded||m.uscendo||Math.abs(m.z)<CONTROFUGA.primaLato||dist(p,m)>CONTROFUGA.lungo) continue;
    const o=openness(m); if(o>bo&&laneClear(p,m.x,m.z,t)&&passLaneRisk(p,m)<=0.25){ bo=o; best=m; } }
  return best;
}
// v1.82 (Ale): «vede un compagno che ha un vantaggio per nuotare in porta e gli passa la palla in acqua più o meno avanti»
function lanciaInAcqua(p){
  const m=chiLanciareInAcqua(p); if(!m) return false;
  return startAct(p,'pass',CARICHE.passaggio,()=>{ if(puntoInCorsa(p,m)) doPass(p,m); else { p.act=null; p.decideT=.12; p.reazioneT=0; } },[m.x,m.z])!==false;
}
function lancioLungo(p){
  const L=TRANSIZIONE.lungo, t=p.team, gx=goalX(t), dp=Math.abs(gx-p.x); let best=null, bs=-Infinity;
  for(const m of t.players){
    if(m===p||m.isGK||m.excluded||m.uscendo) continue;
    const dm=Math.abs(gx-m.x); if(dm>dp-L.avanti||dist(p,m)>L.massimo) continue;
    let lib=99; for(const o of other(t).players){ if(!o.excluded&&!o.isGK) lib=Math.min(lib,dist(o,m)); }
    if(lib<L.libero||difensoriDavanti(m)>0) continue;
    if(!laneClear(p,m.x,m.z,t,0.9)||passLaneRisk(p,m)>L.rischio) continue;
    const s=lib-dm*0.2; if(s>bs){ bs=s; best=m; }
  }
  return best;
}
// Timeout per allestire l'attacco senza consumare il viaggio. Una sola
// chiamata per possesso; l'ultimo si conserva per l'ultimo minuto, salvo -2.
export function provaTimeoutFinale(p){
  const t=p.team,piano=pianoAttacco(t),ultimo=t.timeoutFinale;
  if(t.human||game.state!=='play'||game.penalty||ball.holder!==p||game.possTeam!==t||t.timeouts<=0||
    !piano.finale||piano.eta>TIMEOUT.eta||game.clock>TIMEOUT.finale)return false;
  if(ultimo&&typeof ultimo==='object'&&ultimo.periodo===game.period&&ultimo.possT===game.possT&&game.time>=ultimo.t)return false;
  if(t.timeouts===1&&game.clock>FINALE.riservaTimeout&&piano.scarto>=-1)return false;
  if(vantaggioAttacco(t)||liberoDavanti(p,OCCASIONE_PALESE.largo))return false;
  if(Math.hypot(goalX(t)-p.x,p.z)<9&&!p.isGK)return false;
  if(!timeout(t))return false;
  t.timeoutFinale={periodo:game.period,possT:game.possT,t:game.time};return true;
}
// Più iniziativa del solo difensore già in contrasto, nessuna corsa di tutti
// verso la palla. In vantaggio conviene difendere il risultato senza regalare
// una ripresa; da dietro nei sei metri non si cerca un rigore tattico.
export function intensitaContrastoFinale(p,c,lato,palla){
  const base={ritmo:1,fallo:0},t=p.team,piano=pianoAttacco(t);
  if(!piano.finale||piano.scarto>0||p===ctrl||p.excluded||p.uscendo||!c||c.isGK||c.team===t||
    game.possTeam!==c.team||game.state!=='play'||c.freeThrow||lato==='dietro'||palla==='alzata')return base;
  const vicini=t.players.filter(d=>!d.isGK&&!d.excluded&&!d.uscendo&&dist(d,c)<1);
  const titolare=vicini.find(d=>uomoDi(d)===c)||vicini.sort((a,b)=>dist(a,c)-dist(b,c))[0];
  if(titolare!==p)return base;
  const fase=clamp((FINALE.da-game.clock)/FINALE.da,0,1),bisogno=piano.scarto<0?1:.65;
  return {ritmo:1+FINALE.ritmoDifesa*(.3+.7*fase)*bisogno,fallo:FINALE.insisteDifesa*(.5+.5*fase)*bisogno};
}
// CHI È MARCATO STRETTO NON RESTA FERMO (v1.20, SBLOCCO in taratura.js; Ale: «rimangono con la palla in mano per 5 o 10 secondi
// senza passarla, soprattutto 1 e 5»). Ad attacco schierato in parità, senza un passaggio sicuro dopo SBLOCCO.muovi s, chi ha la palla
// nuota con la palla verso il perimetro libero (via dall'angolo e dal difensore, al massimo SBLOCCO.metri m da dove era) e il compagno
// vicino del perimetro gli va incontro (attackTarget); dopo SBLOCCO.forza s tira se è vicino con la linea libera, altrimenti passa al
// compagno con il corridoio meno rischioso, fino a SBLOCCO.rischio. Il centroboa ha le sue regole (lotta, girata, scarico).
// v1.20 (PASSAGGI_SCOPO, SBLOCCO): se il passaggio migliore è l'ala che da lì non tira né serve il centroboa, chi ha la palla la tiene
// (si sposta e chiama il compagno con sbloccaPortatore; trattenuto, si prende il fallo con cercaFallo) fino a SBLOCCO.forza s
function aspettaVicolo(p,m){ return !p.freeThrow&&!tiroLiberoVietato(p)&&centroAttacco(p.team)!==p&&ball.holdTime<SBLOCCO.forza&&passaggioVicolo(p,m); }
function sbloccaPortatore(p,dt,dGoal,piano,slot){
  const t=p.team, S=SBLOCCO, gx=goalX(t);
  // v1.74: chi si è battuto da solo il tiro libero non può tirare; se dopo SBLOCCO.forza s è ancora chiuso si libera e passa anche lui.
  // Prima restava fermo fino a 7,6 s
  if(manUp(t)||p.isGK||p===ctrl||centroAttacco(t)===p||p.freeThrow||tiroLiberoVietato(p)&&ball.holdTime<S.forza||slot.unoZero||contropiede(t)||
    piano.chiusura<=FINE_AZIONE.secondi||ball.holdTime<S.muovi||Math.abs(gx-p.x)>9){ p.sblocco=null; return false; }
  const inizio=game.time-ball.holdTime;
  let s=p.sblocco;
  if(!s||s.possT!==game.possT||Math.abs(s.inizio-inizio)>0.05) s=p.sblocco={possT:game.possT,inizio,x0:p.x,z0:p.z,controllo:0,libero:true,tx:p.x,tz:p.z};
  s.controllo-=dt;
  if(s.controllo<=0){
    s.controllo=0.25;
    const m=bestPassTarget(p,false); s.libero=!!m&&!passaggioVicolo(p,m);      // l'ala senza scopo non è un passaggio (PASSAGGI_SCOPO)
    if(!s.libero){
      // verso il perimetro libero: a 6 m dalla porta, più al centro; e via dal difensore più vicino
      let o=null,od=99; for(const q of other(t).players){ if(q.excluded||q.isGK) continue; const d=dist(q,p); if(d<od){ od=d; o=q; } }
      const hx=gx-t.dir*6, hz=clamp(s.z0*0.6,-4.5,4.5);
      let ux=hx-s.x0, uz=hz-s.z0; const ul=Math.hypot(ux,uz);
      if(ul>0.3){ ux/=ul; uz/=ul; } else { ux=-t.dir; uz=0; }
      if(o&&od<2.5){ const vx=p.x-o.x, vz=p.z-o.z, vl=Math.hypot(vx,vz)||1; ux=ux*0.6+vx/vl*0.4; uz=uz*0.6+vz/vl*0.4; const l=Math.hypot(ux,uz)||1; ux/=l; uz/=l; }
      const r=Math.max(1,Math.min(S.metri,ul));
      s.tx=s.x0+ux*r; s.tz=clamp(s.z0+uz*r,-HW+0.6,HW-0.6);
      if((gx-s.tx)*t.dir<2.3) s.tx=gx-t.dir*2.3;      // mai dentro l'area dei 2 m
      chiamaAppoggio(p);
    }
  }
  if(s.libero) return false;      // c'è un passaggio sicuro: decide la circolazione
  p.target={x:s.tx,z:s.tz,sprint:false};
  if(ball.holdTime<S.forza||p.act) return false;
  if(dGoal<S.tiro&&!treNonTira(p)&&!tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time)&&laneClear(p,gx,0,t,0.6)){ p.motivoTiro='sblocco'; aiShoot(p,0.6+rnd()*0.3,false); return true; }
  return scaricoSottoPressione(p);
}
function scaricoSottoPressione(p){
  const t=p.team,gx=goalX(t);
  let m=null, mr=SBLOCCO.rischio;
  for(const q of t.players){
    if(q===p||q.isGK||q.excluded||q.uscendo||sostitutoLontano(q)||dist(p,q)<1.2||!laneClear(p,q.x,q.z,t,0.5)) continue;
    if(q.cut?.coordinata&&!entrataPronta(q)) continue;      // chi fa uno schema a tappe si serve quando si è liberato (entrate.js)
    const r=passLaneRisk(p,q)+0.05*Math.max(0,Math.abs(gx-q.x)-Math.max(Math.abs(gx-p.x),7));      // meglio non tornare oltre il perimetro
    if(r<mr){ mr=r; m=q; }
  }
  // v1.65: il marcatore che nuota può fermare chi taglia. Prima chi aveva la palla lo aspettava fino a 5,8 s anche a tre metri e con la
  // linea libera; ora il taglio che non riesce finisce, chi tagliava riceve e chi bloccava esce.
  if(m?.cut&&!entrataPronta(m)) m.cut=null;
  return !!m&&aiPass(p,m,SBLOCCO.rischio);
}
// Sul centro ormai chiuso si muove un solo appoggio. Prima di rischiare
// lo scarico si cerca sempre il consueto passaggio sicuro.
export function scaricoCentro(p){
  const stretto=p.pressatoUntil>game.time&&ball.holdTime>=SBLOCCO.forza&&
    !p.freeThrow&&!p.team.contro&&paritaPiena(p.team);
  const m=bestPassTarget(p,false);
  if(m&&aiPass(p,m,stretto?SBLOCCO.rischio:RA.rischioPassaggio))return true;
  if(!stretto)return false;
  chiamaAppoggio(p);
  return scaricoSottoPressione(p);
}
// v1.20 (SBLOCCO.fallo; regole WA 2026: si può contrastare chi tiene la palla, non trattenere chi l'ha lasciata): chi è contrastato
// senza respiro da SBLOCCO.fallo s, con il difensore ancora addosso, lascia la palla sull'acqua e l'arbitro fischia il fallo semplice.
// Prima un difensore che contrastava ogni 1,2 s (due contrasti in 1,5 s, mai il terzo che fa fallo) teneva fermo chi aveva la palla
// anche 16 s. Solo per il computer: chi gioca decide da sé. v1.72: non nella sfida Contrasto, dove tenerlo lontano dal tiro è il compito.
function cercaFallo(p,piano){
  const d=p.pressatoDa;
  if(p===ctrl||p.isGK||p.freeThrow||(p.act&&!p.act.done)||!d||game.sfida?.fermi||!(p.pressatoUntil>game.time)||manUp(p.team)||game.penalty||game.state!=='play') return false;
  // negli ultimi secondi dell'azione (FINE_AZIONE.secondi) il fallo semplice non rimette i 28 s e costa tempo: decide il tiro di fine azione
  if(piano.chiusura<=FINE_AZIONE.secondi) return false;
  // in controfuga l'arbitro lascia correre il fallo semplice (regola del vantaggio in foul): lasciare la palla non serve
  if(azioneAperta()?.tipo==='controfuga'||contropiede(p.team)) return false;
  const inizio=Math.max(p.pressatoDal??game.time,game.time-ball.holdTime);
  if(game.time-inizio<SBLOCCO.fallo||d.excluded||dist(p,d)>1.35) return false;
  p.motivoFallo='lascia la palla'; foul(d,p); return true;
}
// v1.34 (RESPINTA): ripresa la respinta vicino alla porta si tira subito, prima che il portiere si rimetta; vicinissimo è un tap-in
function sullaRespinta(p,dGoal){
  const t=p.team, gx=goalX(t), R=RESPINTA;
  if(game.time-(p.daRespinta??-9)>R.finestra||dGoal>=R.tiro||ball.holdTime<R.reazione||tiroLiberoVietato(p)||
    p.pressatoUntil>game.time||game.penalty) return false;
  if(!laneClear(p,gx,GW*0.6,t,R.corridoio)&&!laneClear(p,gx,-GW*0.6,t,R.corridoio)) return false;
  p.motivoTiro='respinta';
  if(dGoal<R.tapIn){ startAct(p,'polso',CARICHE.tocco,()=>doShoot(p,0,false,null,{tapIn:true})); return true; }
  const k=shotKind(p);
  if(k!=='shot') startAct(p,k,0.1,()=>doShoot(p,0.7,false,null));
  else startAct(p,'polso',CARICHE.respinta,()=>doShoot(p,0.6,false,null,{polso:true}));
  return true;
}
function sottoPorta(p,dGoal,slot){
  const t=p.team, gx=goalX(t), SP=SOTTO_PORTA;
  if(dGoal>=SP.distanza||ball.holdTime<SP.reazione||manUp(t)||slot.unoZero||tiroLiberoVietato(p)||p.pressatoUntil>game.time||
    game.penalty||centroAttacco(t)===p||Math.abs(gx-p.x)/Math.max(0.1,dGoal)<SP.angolo) return false;
  return laneClear(p,gx,GW*0.6,t,SP.corridoio)||laneClear(p,gx,-GW*0.6,t,SP.corridoio);
}
// il compagno vicino del perimetro va incontro a chi è bloccato (attackTarget, SBLOCCO.appoggio)
function chiamaAppoggio(p){
  // il vicino di perimetro; se non c'è (in taglio, comandato, appena entrato) l'esterno più vicino entro 9 m
  const t=p.team, pp=postoAttacco(p); let best=null, bd=99;
  for(const q of t.players){
    if(q===p||q.isGK||q.excluded||q.uscendo||q.cut||q===ctrl||centroAttacco(t)===q||sostitutoLontano(q)) continue;
    const d=dist(p,q)+(viciniPerimetro(pp,postoAttacco(q))?0:4); if(d<bd&&d<13){ bd=d; best=q; }
  }
  t.appoggioChiesto=best?{da:p,chi:best,fino:game.time+1.5,possT:game.possT}:null;
}
function appoggioChiesto(p){
  const t=p.team, a=t.appoggioChiesto;
  if(!a||a.chi!==p||a.possT!==game.possT||game.time>a.fino||ball.holder!==a.da||manUp(t)) return null;
  const h=a.da, dx=p.x-h.x, dz=p.z-h.z, l=Math.hypot(dx,dz)||1;
  if(l<=SBLOCCO.appoggio+0.3) return null;
  const x=h.x+dx/l*SBLOCCO.appoggio, z=clamp(h.z+dz/l*SBLOCCO.appoggio,-HW+0.5,HW-0.5);
  return (goalX(t)-x)*t.dir>2.3?{x,z,sprint:true,deciso:true}:null;
}
// v2.11 (scivola-indietro.js; nota del video: staccato da chi lo marca «può passare al centroboa»): tornato dritto dopo lo scivolamento all'indietro passa.
// Al centroboa se la linea è libera e lui può ricevere (la stessa lettura del servizio di sempre, occasioneBoa), se no il passaggio migliore.
function passaDopoScivolo(p){
  const t=p.team, boa=centroAttacco(t);
  if(boa&&boa!==p&&occasioneBoa(p,boa,true)&&aiPass(p,boa,INDIETRO.rischio,()=>occasioneBoa(p,boa,true))) return true;
  const m=bestPassTarget(p,false);
  return !!m&&!aspettaVicolo(p,m)&&aiPass(p,m);
}
// A chi pensa di passare mentre torna dritto (lo stesso ordine): lo guarda già, così il passaggio parte a corpo girato
function sceltaDopoScivolo(p){
  const boa=centroAttacco(p.team); if(boa&&boa!==p&&occasioneBoa(p,boa,true)) return boa;
  const m=bestPassTarget(p,false); return m&&!aspettaVicolo(p,m)?m:null;
}
export function aiCarrier(p,dt){
  const t=p.team, gx=goalX(t), piano=pianoAttacco(t), tempo=piano.tempo;
  if((!p.act||p.act.done)&&provaTimeoutFinale(p))return;
  if(p.isGK && !setteControSei(t)){
    p.target={x:p.x,z:p.z};
    if(p.act||trattieneDueMani(p,ball,game.time)) return;      // v2.31: bloccata a due mani, se la porta al petto e poi la rimette in gioco
    // apertura (v0.54): appena il ricevente è arrivato al suo posto e libero, il portiere gliela dà subito
    if(ball.holdTime>0.3&&lanciaInAcqua(p)) return;
    if(t.contro&&ball.holdTime>0.45){ const m=lancioLungo(p); if(m){ aiPass(p,m); return; } }      // v0.91: seconda apertura, lancio lungo
    if(t.contro&&ball.holdTime>0.3){ const m=serviApertura(p); if(m){ aiPass(p,m); return; } }      // v1.74: apertura al centro, in corsa
    if(portiereScappa(p)) return;      // v2.64: avversario addosso e nessuno da servire, nuota verso l'acqua libera, torna dritto e poi passa
    const r=t.contro?.schema==='centrale'?null:riceventeApertura(t);
    if(t.contro?.schema==='centrale'&&ball.holdTime>0.45){ const m=primaApertura(p); if(m){ aiPass(p,m); return; } }
    if(r&&ball.holdTime>0.45&&ball.holdTime<4){ const tg=contropiedeTarget(r,t.contro); if(tg&&Math.hypot(tg.x-r.x,tg.z-r.z)<2.5&&openness(r)>1.1&&laneClear(p,r.x,r.z,t)){ aiPass(p,r); return; } if(ball.holdTime<(t.contro.schema==='apertura2'?3.6:2.4)) return; }
    if(ball.holdTime>1.0+rnd()*0.05){ const m=bestPassTarget(p); if(m) aiPass(p,m); }
    return;
  }
  // v2.11 (scivola-indietro.js): chi sta scivolando all'indietro finisce la sua strada e torna dritto sopra le anche; poi passa, al centroboa se la linea è
  // libera, se no il passaggio migliore. Intanto non lascia la palla per prendersi il fallo: se ne sta andando. Se un passaggio non c'è decide come sempre
  // (tira solo con le regole di sempre), restando dov'è finché lo cerca
  const scivolo=!p.isGK&&(!p.act||p.act.done)?faseScivolo(p):null;
  if(scivolo){ p.target=bersaglioScivolo(p); if(scivolo==='torna') guardaScivolo(p,sceltaDopoScivolo(p)); if(scivolo!=='passa'||passaDopoScivolo(p)) return; }
  if(retropassaggio(p)) return;      // v2.33
  if(cercaFallo(p,piano)) return;      // v1.20 (SBLOCCO.fallo): trattenuto di continuo, lascia la palla e si prende il fallo
  // v1.34 (RESPINTA): la respinta ripresa sotto porta si tira subito, anche dal centroboa in lotta
  if((!p.act||p.act.done)&&sullaRespinta(p,Math.hypot(gx-p.x,p.z))){ p.target={x:p.x,z:p.z}; return; }
  // v1.84 (gesti-acqua.js): servito dopo lo stacco sul dorso si chiude al volo, prima che ricominci la lotta
  if((!p.act||p.act.done)&&daStacco(p)&&ball.holdTime>=.05&&!p.girata&&!tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time)&&[-1,1].some(l=>laneClear(p,gx,l*GW*.7,t,.5))){
    p.motivoTiro='stacco sul dorso'; if(avviaTiroAlVolo(p,.62)){ p.target={x:p.x,z:p.z}; return; }
  }
  // v2.13 (scivolo-fianco.js): servito appena alzato dallo scivolamento di fianco tira al volo, se il marcatore non è tornato fra lui e la porta
  if((!p.act||p.act.done)&&daScivolo(p)&&ball.holdTime>=.05&&!p.girata&&!tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time)){
    // dalla parte lontana dal portiere se la linea è libera, se no dall'altra
    const sit=situazioneTiro(p),lontano=-Math.sign(other(t).players[0].z||1),mira=[lontano,-lontano].find(l=>laneClear(p,gx,l*GW*.7,t,.5));
    if(mira&&sit.vicino>SCIVOLO_FIANCO.libero&&sit.marcato<SCIVOLO_FIANCO.marcato){
      p.motivoTiro='scivolamento di fianco'; if(avviaTiroAlVolo(p,.62,mira===lontano?null:mira*.75,mira)){ p.target={x:p.x,z:p.z}; return; }
    }
  }
  if(!manUp(t)&&fight.active&&fight.boa===p){ p.target={x:p.x,z:p.z}; return; }     // il centroboa in lotta decide in boaHold
  // v2.03 (giro-ricezione.js): chi ha appena preso la palla girandosi finisce il giro prima di passare o tirare, salvo a tempo quasi scaduto (dell'azione o del periodo)
  if(giroDopo(p)&&(!p.act||p.act.done)&&tempo>GIRO_RICEZIONE.fretta){ p.target={x:p.x+t.dir*2,z:p.z,sprint:false}; return; }
  const slot=attackTarget(p);
  const dGoal=Math.hypot(gx-p.x,p.z);
  p.target={x:slot.x+t.dir*0.8, z:slot.z, sprint: Math.abs(p.x-slot.x)>6};
  if(manUp(t)&&dGoal<9&&!p.freeThrow){ const s=puntoConPalla(p,p.target); p.target={x:s.x,z:s.z,sprint:false,slancio:true}; }      // v1.77: con l'uomo in più si muove subito con la palla
  { const a=avanzaControZona(p,dGoal); if(a) p.target=a; }      // v1.83: contro la zona si avanza finché non gli escono
  if(scivolo) p.target=bersaglioScivolo(p)||p.target;      // v2.11: appena tornato dritto cerca il passaggio da lì
  // v0.90 (FINTA_RITMO.scivolo): durante la finta e fino al gesto dopo si resta dritti, al massimo uno scivolamento con la bicicletta
  if(p.act?.kind==='fake'||game.time<(p.fintaPronto||0)){ const dx=p.target.x-p.x, dz=p.target.z-p.z, d=Math.hypot(dx,dz), m=FINTA_RITMO.scivolo;
    if(d>m) p.target={x:p.x+dx/d*m, z:p.z+dz/d*m, sprint:false}; }
  if(p.act&&!p.act.done) return;
  // v1.84 (gesti-acqua.js): davanti a un avversario solo il dribbling, con uno alle spalle la sforbiciata; durante il dribbling non si decide
  // altro. Ad attacco schierato si punta l'uomo solo dopo il giro di palla: prima le azioni si accorciavano di un secondo
  if(piano.chiusura>RA.chiusura){ const s=scartoComputer(p,dt,!!t.contro||giroCompiuto(t)); if(s){ p.target=s; return; } }
  // v0.85 (Ale: «le finte vicino alla porta sono troppo veloci»): dopo una finta nessun gesto nuovo finché il braccio non è tornato
  // carico e ha atteso FINTA_RITMO.attesa (tiri.js, p.fintaPronto); la pausa personale della finta intanto scorre
  if(game.time<(p.fintaPronto||0)){ p.decideT-=dt; return; }
  if(p.fakeCount>0&&!p.act?.combo&&giocaDopoFinta(p))return;
  { const m=ball.holdTime>=.12&&staccoServibile(p); if(m&&aiPass(p,m,STACCO.rischio,()=>dist(m,m.team.stacco?.def||m)>.8)) return; }      // v1.84
  { const m=ball.holdTime>=.12&&scivoloServibile(p); if(m&&aiPass(p,m,SCIVOLO_FIANCO.rischio,()=>!!scivoloDi(m))){ chiamaScivolo(m); return; } }      // v2.13
  const treControEmme=treNonTira(p);      // v1.61: contro la M il 3 fa girare la palla e non tira da fuori
  if(!treControEmme&&alzaETira(p,dGoal)) return;
  if(!manUp(t)&&centroAttacco(t)===p&&boaFrontePorta(p)&&!tiroLiberoVietato(p)){
    if(ball.holdTime>=.12&&!(p.pressatoUntil>game.time)){
      p.motivoTiro='boa fronte porta';aiShoot(p,.75,false);
    }
    // v1.20 (SBLOCCO.centro): contrastato non può tirare; prima aspettava che il contrasto finisse (fino a 16 s con un difensore che
    // contrasta di continuo), ora scarica
    else if(p.pressatoUntil>game.time&&ball.holdTime>=SBLOCCO.centro)scaricoCentro(p);
    return;
  }
  // v0.81: occasione chiara dopo il passaggio (nella controfuga vera restano finta, schizzo e colonnello)
  if(!slot.unoZero&&ball.holdTime>=0.1&&occasioneChiara(p,dGoal)&&!occasioneControfuga(p)){ p.motivoTiro='occasione chiara'; aiShoot(p,0.6+rnd()*0.35,false); return; }
  // v1.82: due contro due in ripartenza, si decide fra il proprio tiro e quello del compagno; niente palla indietro finché dura
  { const due=!slot.unoZero&&!tiroLiberoVietato(p)&&dueControDue(t);
    if(due&&due.due.includes(p)&&ball.holdTime>=0.15){
      const s=sceltaDue(p,due);
      if(s==='tiro'){ p.motivoTiro='due contro due'; aiShoot(p,0.6+rnd()*0.35,false); return; }
      if(s==='passa'&&aiPass(p,due.due.find(q=>q!==p),0.35)) return;
      if(!(p.pressatoUntil>game.time)) return;
    } }
  // v1.16: chi esce dal blocco legge la finestra quando la palla gli arriva; se era aperta tira appena ha la palla in mano (0,08 s),
  // anche se intanto un altro difensore entra di qualche centimetro nei 1,6 m di uscitaBloccoPronta (prova attacco-coordinato: con i
  // mezzi a 5,5 m il loro difensore arrivava a 1,598 m proprio in quell'istante e il bloccante libero non tirava più)
  const blocco=t.blocco, uscita=blocco?.chi===p&&blocco.possT===game.possT&&p.ricevutoPassaggio&&p.ricevutoT>=blocco.t0;
  if(uscita&&blocco.lettaT!==p.ricevutoT){ blocco.lettaT=p.ricevutoT; blocco.letta=uscitaBloccoPronta(p); }
  if(!manUp(t)&&uscita&&game.time-p.ricevutoT<ENTRATA.tiro&&ball.holdTime>=.08&&!tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time)&&
    (uscitaBloccoPronta(p)||blocco.letta&&ball.holdTime<.15)){
    p.motivoTiro='uscita dal blocco';aiShoot(p,.68,false);return;
  }
  // v0.91 (OCCASIONE_PALESE): libero davanti alla porta si tira subito, in qualunque momento dell'azione; se è un compagno a trovarsi
  // così, la palla va a lui per primo (prima la circolazione dava la precedenza al compagno vicino)
  // con l'uomo in più c'è quasi sempre qualcuno libero: lì il tiro lo prepara lo schema (le superiorità duravano 6,3 s invece di 10,1)
  { const ftDentro=tiroLiberoVietato(p);
    if(!manUp(t)&&!slot.unoZero&&!ftDentro&&!game.penalty&&ball.holdTime>=OCCASIONE_PALESE.reazione&&!treControEmme&&!(p.pressatoUntil>game.time)&&liberoDavanti(p)&&!occasioneControfuga(p)){
      p.motivoTiro='occasione palese'; aiShoot(p,0.6+rnd()*0.35,false); return; }
    if(ball.holdTime>=0.18&&!(slot.unoZero&&dGoal<VANTAGGIO.tiro)){ const m=bestPassTarget(p,false);
      if(m&&tempo>tempoVoloPassaggio(p,m)+RA.preparazione+0.25&&liberoDavanti(m)&&passLaneRisk(p,m)<OCCASIONE_PALESE.rischio&&laneClear(p,m.x,m.z,t,0.55)){ aiPass(p,m); return; } } }
  // v1.20 (SOTTO_PORTA): chi riceve sotto porta con angolo e la linea di tiro verso un palo libera tira, anche marcato, nei secondi
  // della costruzione e senza aspettare l'entrata o il blocco di un compagno; prima il passaggio di riflesso partiva a 0,18 s appena un
  // difensore era entro 1,25 m, o la palla restava ferma ad aspettare lo schema finché il difensore arrivava a contrastare
  if(sottoPorta(p,dGoal,slot)){ p.motivoTiro='sotto porta'; aiShoot(p,0.6+rnd()*0.35,false); return; }
  // v2.25: chi ha estro, marcato stretto davanti alla porta, porta via l'uomo sulla schiena e fa la girata (girata-tiro.js)
  if(!manUp(t)&&!t.contro&&girataComputer(p,dt)) return;
  // Il periodo può finire prima del possesso. Questa decisione viene prima
  // degli appoggi per lo schema: nessun nuovo palleggio/attesa sulla sirena.
  if(piano.chiusura<=RA.chiusura&&ball.holdTime>=0.12){
    const ft=tiroLiberoVietato(p), pressato=p.pressatoUntil>game.time;
    const m=bestPassTarget(p,false), md=m?Math.hypot(gx-m.x,m.z):99;
    const riceveETira=m&&tempo>tempoVoloPassaggio(p,m)+RA.preparazione+0.25&&
      laneClear(p,m.x,m.z,t,0.55)&&passLaneRisk(p,m)<(piano.recupera?FINALE.rischio:0.25)&&
      (liberoDavanti(m)||entrataPronta(m)||ft&&md<8.5&&openness(m)>1.5||md<dGoal-1.5&&md<7&&openness(m)>1.8||treControEmme&&md<8.5&&openness(m)>1);
    if(riceveETira){aiPass(p,m);return;}
    const angolo=Math.abs(gx-p.x)/Math.max(0.1,dGoal);
    // Il passaggio che prepara un tiro è già stato valutato. Se il periodo
    // continua e manca un tiro credibile, valuta quanto dovranno nuotare per la ripresa.
    if(!p.freeThrow&&game.shot<=2&&game.clock>game.shot&&
      (pressato||ft||treControEmme||dGoal>=13||angolo<.45||dGoal>7&&![-1,1].some(l=>laneClear(p,gx,l*GW*.8,t,.58)))){
      const punto=angoloPerRientro(p);
      if(punto)avviaPallaInAngolo(p,punto);
      return;
    }
    if(!ft&&!pressato&&!treControEmme&&((dGoal<9&&angolo>0.5&&laneClear(p,gx,0,t,0.55))||tempo<2.5&&dGoal<13||piano.recupera&&piano.chiusura<1&&dGoal<9&&angolo>0.5)){
      p.shootNext=false;p.scaricoDopoFinta=false;p.motivoTiro=tempo<2.5?'sirena':piano.recupera?'recuperare nel finale':'fine azione';
      if(fintaNellaCarica(p,0.75)) return;      // v1.11 (FINTA_CARICA): con almeno 3 s anche il tiro di fine azione può partire da una finta
      startAct(p,shotKind(p),diSchiena(shotKind(p))?0.12:CARICHE.tiro[0],()=>doShoot(p,0.75,false,null));return;
    }
  }
  // v2.13 (scivolo-fianco.js): mentre un compagno scivola di fianco chi ha la palla lo aspetta invece di farla girare (l'intesa con chi passa)
  if(piano.chiusura>RA.chiusura&&!(p.pressatoUntil>game.time)&&attesaScivolo(p))return;
  if(ball.holdTime>=0.18&&piano.chiusura>RA.chiusura){
    // v1.20: chi è appena entrato dal cambio e non è ancora in attacco non è un appoggio nemmeno per lo schema (sostitutoLontano)
    const passabile=(a,m,taglio)=>!m.excluded&&!m.uscendo&&!sostitutoLontano(m)&&(!taglio||entrataPronta(m))&&
      laneClear(a,m.x,m.z,t,0.55)&&passLaneRisk(a,m)<0.25&&openness(m)>1.1;
    // v0.90: contro il pressing, se lo schema è dovuto e la palla non è dove può partire, va al punto o al mezzo destro (entrate.js);
    // per lo schema basta una linea di passaggio sicura anche verso un compagno marcato: è il movimento dello schema che crea lo spazio
    const dovuto=schemaDovuto(t), sicuro=(a,m)=>!m.excluded&&!m.uscendo&&!sostitutoLontano(m)&&laneClear(a,m.x,m.z,t,0.5)&&passLaneRisk(a,m)<SCHEMI_PRESSING.rischio;
    // v0.91: chi è libero in posizione di tiro (OCCASIONE_PALESE.largo) non scarica la palla per far partire uno schema
    const liberoTiro=!tiroLiberoVietato(p)&&!manUp(t)&&liberoDavanti(p,OCCASIONE_PALESE.largo);
    const m=destinatarioBlocco(p)||destinatarioEntrata(p,passabile)||((!contropiede(t)||p.freeThrow)&&!liberoTiro&&(preparaEntrata(p,dovuto?sicuro:passabile)||appoggioPerSchema(p,sicuro)));
    if(m){aiPass(p,m);return;}
  }
  // v1.20 (SBLOCCO.attesa): si aspetta il blocco o l'entrata chiamati in automatico al massimo SBLOCCO.attesa s di palla in mano; prima
  // fino a 3,2 + 2,8 s, e con i compagni marcati stretti lo schema non partiva e la palla restava ferma
  if(piano.chiusura>RA.chiusura&&attesaEntrata(p)&&!(p.pressatoUntil>game.time)&&ball.holdTime<SBLOCCO.attesa)return;
  // 1 contro 0 in controfuga: dentro i 5 metri una finta per far saltare il portiere, poi lo scivolamento e il tiro
  // v2.07 (FINTA_MOTIVO): non con chi insegue a un braccio né girato dall'altra parte: lì si tira
  if(piano.chiusura>RA.chiusura&&slot.unoZero&&dGoal<VANTAGGIO.unoZero&&!p.fakeUsed&&!tiroLiberoVietato(p)&&fintaHaMotivo(p)&&rnd()<dt*3){ p.fakeUsed=true; p.shootNext=true; p.decideT=0.45; startAct(p,'fake',0.1,()=>doFake(p)); return; }
  if(tempo>RA.chiusura&&aiControfuga(p,dt)) return;      // controfuga: schizzo o colonnello
  if(tempo>RA.chiusura&&aiPalombella(p,dt)) return;      // v0.88: palombella fuori area con il portiere fuori dai pali
  // v0.91 (VANTAGGIO): con più attaccanti che difensori davanti alla porta si punta la porta: tiro senza nessuno davanti, passaggio
  // solo in avanti quando il difensore viene addosso, mai indietro (prima: costruzione e passaggi a chi era più lontano)
  const inVantaggio=!tiroLiberoVietato(p)&&dGoal<9.5&&vantaggioAttacco(t);
  if(!inVantaggio&&!p.freeThrow&&contropiede(t)&&ball.holdTime>=0.2&&lanciaInAcqua(p)) return;
  if(!p.freeThrow&&contropiede(t)&&ball.holdTime>=0.2){ const m=serviApertura(p); if(m){ aiPass(p,m); return; } }      // v1.74
  if(!inVantaggio&&!p.freeThrow&&contropiede(t)&&ball.holdTime>=0.3){ const m=lancioLungo(p); if(m){ aiPass(p,m); return; } }      // v0.91: seconda apertura
  if(inVantaggio){
    const davanti=difensoriDavanti(p);
    if(!slot.unoZero&&(davanti===0||dGoal>VANTAGGIO.punta+0.4)){ const z=clamp(p.z,-2.2,2.2); p.target={x:gx-t.dir*VANTAGGIO.punta, z, sprint:dGoal>VANTAGGIO.punta+1}; }
    // nessuno davanti: si arriva fino a «punta» m; prima si tira solo se un difensore rientra addosso (entro «raggiunto» m)
    if(davanti===0&&dGoal<=VANTAGGIO.tiro&&ball.holdTime>=OCCASIONE_PALESE.reazione&&!slot.unoZero&&!occasioneControfuga(p)){
      let addosso=99; for(const o of other(t).players){ if(!o.excluded&&!o.isGK) addosso=Math.min(addosso,dist(o,p)); }
      if(dGoal<=VANTAGGIO.punta+0.4||addosso<VANTAGGIO.raggiunto){ p.motivoTiro='vantaggio'; aiShoot(p,0.65+rnd()*0.3,false); return; } }
    if(ball.holdTime>=0.18){ let vicino=99; for(const o of other(t).players){ if(!o.excluded&&!o.isGK) vicino=Math.min(vicino,dist(o,p)); }
      const m=avantiInVantaggio(p); if(m&&(vicino<VANTAGGIO.attacca||liberoDavanti(m))){ aiPass(p,m); return; } }
    if(davanti>0&&dGoal<=VANTAGGIO.punta+0.6&&ball.holdTime>=0.5&&!slot.unoZero){ p.motivoTiro='vantaggio'; aiShoot(p,0.6+rnd()*0.35,false); return; }
  }
  // v1.77 (Hart): chi riceve davanti alla porta con un tiro vero conclude subito
  if(manUp(t)&&!tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time)&&ball.holdTime>=.06&&game.time-(p.ricevutoT||-9)<1&&tiraDalPalo(p)){
    p.motivoTiro='palo';const gk=other(t).players[0];
    if(p.alVolo&&ball.holdTime<.15){ p.alVolo=false;avviaTiroAlVolo(p,.62,null,-Math.sign(gk.z||1)); }else aiShoot(p,.62,false);
    return;
  }
  // Il palo conclude subito solo nella finestra creata dal passaggio e dalla scelta difensiva.
  // superiorità: nelle partite vere dura circa 15 s (Mondiali 2009): si fa girare palla e si tira dopo almeno 5-6 passaggi di tempo,
  // tranne il «quick» dei primi secondi; tempoSup = secondi da quando è iniziata la superiorità
  const azSup=manUp(t)?azioneAperta():null, tempoSup=azSup&&azSup.tipo==='superiorita'?game.time-azSup.t0:99;
  // v0.58 (video di Ale, finale olimpica 2024: 3 passaggi in circa 6 s e tiro dopo il passaggio lungo che cambia lato, gol a circa
  // 15 s dall'inizio della superiorità; nel gioco le superiorità duravano circa 7 s): si tira presto solo subito dopo un cambio di lato
  const dopoCambioSup=manUp(t)&&p.ricevutoCambio&&game.time-(p.ricevutoT||-9)<SUPERIORITA.dopoCambio&&tempoSup>SUPERIORITA.cambioDa;
  // v1.26 (punto 07): con due uomini in più (6v4, 5v3) ci sono sempre due liberi: si cerca il tiro molto prima (SUPERIORITA.doppia)
  const prontaSup=attesaSuperiorita(t), doppiaSup=manUp(t)&&prontaSup<SUPERIORITA.pronta;
  const supPronta=!manUp(t)||tempoSup>prontaSup||dopoCambioSup;
  const costr=inCostruzione(t);
  // v0.64: il tiro subito dopo la ricezione è sicuro solo nella controfuga vera (con l'uomo in più); nella ripartenza alla pari si
  // decide come in parità
  if(p.provaLiberato!==p.ricevutoT){ p.provaLiberato=p.ricevutoT; p.vuoleLiberato=rnd()<(manUp(t)?TIRO_LIBERATO.superiorita:contropiede(t)&&azioneAperta()?.tipo==='controfuga'?1:TIRO_LIBERATO.parita); }
  // v0.66: chi ha ricevuto in entrata vicino alla porta, senza un difensore davanti a braccio alto, tira subito (entro ENTRATA.tiro)
  if(p.ricevutoInEntrata&&game.time-(p.ricevutoT||-9)<ENTRATA.tiro&&ball.holdTime>=0.08&&dGoal<ENTRATA.vicino+0.5&&!tiroLiberoVietato(p)){
    const sit=situazioneTiro(p);
    if(sit.marcato<0.35&&laneClear(p,gx,0,t,0.6)){ p.motivoTiro='entrata'; aiShoot(p,0.6+rnd()*0.35,false); return; }
  }
  // L'ala salita sulla chiusura difensiva può concludere al volo soltanto se la difesa le concede la linea.
  if(ricezioneAla(p)&&!tiroLiberoVietato(p)&&ball.holdTime<0.25&&dGoal<5.6){
    const sit=situazioneTiro(p);
    if(sit.marcato<0.2&&sit.vicino>1.5&&laneClear(p,gx,0,t,0.65)){
      p.motivoTiro='ala su entrata';avviaTiroAlVolo(p,.68);return;
    }
  }
  // v0.65: con l'uomo in più chi vede poca porta (ala sui 2 metri) non tira al volo (SUPERIORITA.stretto)
  const strettoSup=manUp(t)&&Math.abs(gx-p.x)/Math.max(0.1,dGoal)<SUPERIORITA.stretto;
  if(p.vuoleLiberato&&!treControEmme&&supPronta&&!costr&&!strettoSup&&(p.alVolo||paloUomo(p))&&ball.holdTime<0.15&&(manUp(t)||p.ricevutoDopoFinta||p.ricevutoCambio)&&dGoal<7.5&&!tiroLiberoVietato(p)){
    const sit=situazioneTiro(p),gk=other(t).players[0],aim=-Math.sign(gk.z||1);
    p.alVolo=false;
    if(sit.marcato<0.2&&sit.vicino>1.25&&!(p.pressatoUntil>game.time)&&laneClear(p,gx,aim,t,0.7)){
      p.motivoTiro='al volo'; avviaTiroAlVolo(p,.62,null,aim);return;
    }
  }
  const ft=tiroLiberoVietato(p);       // tiro libero dentro i 6 metri: non si può tirare direttamente
  // Il vantaggio si legge anche tra due decisioni ordinarie. La breve cadenza evita ricerche complete a ogni frame.
  p.reazioneT=(p.reazioneT||0)-dt;
  if(p.reazioneT<=0&&ball.holdTime>=0.18){
    p.reazioneT=0.12;
    const press=openness(p),sottoPressione=p.pressatoUntil>game.time;
    const sit=situazioneTiro(p),angolo=Math.abs(gx-p.x)/Math.max(0.1,dGoal);
    if(p.vuoleLiberato&&!treControEmme&&supPronta&&!ft&&!sottoPressione&&dGoal<(costr?COSTRUZIONE.vicino:7)&&angolo>0.68&&sit.liberato&&sit.marcato<0.2&&laneClear(p,gx,0,t,0.7)){
      // Il tiro rapido non deve consumare quasi sempre la controfuga prima che il controllo per fotogramma scelga uno speciale: dalla
      // v0.88 la scelta (schizzo o colonnello SPECIALI.computer volte su uno, prima 0,35 qui) la fa aiShoot. La decisione resta immediata.
      p.motivoTiro='liberato';
      aiShoot(p,0.55+rnd()*0.45,false);
      return;
    }
    // FINTA E SCARICO (v0.55, Ale): dopo una finta riuscita, se la scelta era di scaricare, la palla va subito al compagno libero
    if(piano.chiusura>RA.chiusura&&p.scaricoDopoFinta&&p.fakeUntil>game.time&&!sottoPressione){
      const m2=bestPassTarget(p,false);
      if(m2&&laneClear(p,m2.x,m2.z,t)&&openness(m2)>1.3){ p.scaricoDopoFinta=false; aiPass(p,m2); return; }
    }
    // v1.13 (Ale, 8/12: «a volte capita che si finta e poi si passa la palla anziché tirare»): chi ha fintato per tirare (shootNext) e ha
    // fatto abboccare qualcuno (fakeUntil) non scarica più solo perché ha un difensore vicino: tira alla prossima decisione. Passa se è
    // sotto pressione, se un compagno è in netto vantaggio o con la «finta e scarico» del suo stile (sopra).
    const dopoFintaRiuscita=p.shootNext&&p.fakeUntil>game.time&&!sottoPressione&&!ft;
    const m=bestPassTarget(p,false);
    // v0.66: il compagno in entrata pronto a ricevere (vicino alla porta, davanti al suo difensore) la riceve subito
    if(m&&m.cut&&entrataPronta(m)&&!sottoPressione&&laneClear(p,m.x,m.z,t,0.55)){ aiPass(p,m); return; }
    // La boa può schermare con il corpo il proprio marcatore e tenere libera
    // la mano. La lettura va confermata al rilascio, prima che arrivi un aiuto.
    if(m&&(m===centroAttacco(t)||m===dentroDoppio(t))&&!t.contro&&!sottoPressione&&!dopoFintaRiuscita&&occasioneBoa(p,m,true)&&
      aiPass(p,m,RA.rischioPassaggio,()=>occasioneBoa(p,m,true)))return;
    if(m&&laneClear(p,m.x,m.z,t)&&openness(m)>1.5){
      const md=Math.hypot(gx-m.x,m.z),ma=Math.abs(gx-m.x)/Math.max(0.1,md);
      const vantaggio=openness(m)>2.1&&openness(m)>press+0.8&&md<8.5&&ma>0.5&&
        (md<dGoal-1||(manUp(t)&&Math.sign(m.z)!==Math.sign(p.z)));
      // sotto pressione (contrasto di disturbo) si scarica solo dalla parte opposta al difensore; altrimenti si protegge la palla
      // girandosi di spalle (partita.js) e si aspetta: il passaggio che scavalca chi pressa è quello che viene intercettato
      const dP=p.pressatoDa, scarico=!sottoPressione||!dP||((m.x-p.x)*(p.x-dP.x)+(m.z-p.z)*(p.z-dP.z))>0;
      // in ripartenza (v0.54) la palla va avanti: indietro solo se pressati
      const avanti=!contropiede(t)||sottoPressione||press<1.25&&!soloInseguito(p)||Math.abs(gx-m.x)<Math.abs(gx-p.x)-1;
      if((ft||sottoPressione||press<1.25&&!dopoFintaRiuscita&&!soloInseguito(p)||vantaggio)&&scarico&&avanti&&!aspettaVicolo(p,m)){ aiPass(p,m); return; }
    }
  }
  // v2.11 (INDIETRO): pressato da chi lo marca davanti e senza un passaggio da fare subito, invece di restare a proteggere la palla può scivolare via da lui
  // v2.13: non scivola all'indietro mentre un compagno scivola di fianco per ricevere (o sta per provarci): la palla serve a lui
  if(!scivoloPrecede(p.team)&&provaScivolo(p)){ p.target=bersaglioScivolo(p); p.sblocco=null; return; }
  if(sbloccaPortatore(p,dt,dGoal,piano,slot)) return;      // v1.20 (SBLOCCO): marcato stretto senza passaggi, non resta fermo
  p.decideT-=dt;
  if(p.decideT>0) return;
  p.decideT=0.3+rnd()*0.35;
  // time-out dell'allenatore: dopo un parziale negativo, dopo una serie di espulsioni subite, o per preparare il 7 contro 6
  if(t.timeouts>0 && !t.human && t.vuoleTimeout && timeout(t)){ t.vuoleTimeout=false; t.parzialeSubito=0; return; }
  if(t.timeouts>0 && !t.human && rnd()<0.25){ let st=0,n=0; for(const q of t.players){ if(!q.isGK&&!q.excluded){ st+=q.stamina; n++; } } if(n&&st/n<0.3&&timeout(t)) return; }
  if(p.shootNext){ p.shootNext=false; if(dGoal<9&&!ft&&!treControEmme){ const f=fintaDi(p);
      p.motivoTiro='dopo finta'; chiudiFinta(p,f,dGoal); return; } }
  const gk=other(t).players[0];
  const aim=-Math.sign(gk.z||(rnd()-0.5))*(0.9+rnd()*0.4);
  const lane=laneClear(p,gx,aim,t,0.7);
  let press=99; for(const o of other(t).players){ if(!o.excluded&&!o.isGK) press=Math.min(press,dist(o,p)); }
  // v1.11 (VANTAGGIO): chi punta la porta senza nessuno davanti (in vantaggio fino a «punta» m, nel 1 contro 0 della controfuga fino a
  // «unoZero» m, dove finta e tira qui sopra) non tira e non finta da lontano con questa scelta, salvo un difensore che lo raggiunge da
  // dietro (entro «raggiunto» m): prima poteva partire per caso già da 6-8 m (prova `npm run attacco`)
  const versoPorta=press>=VANTAGGIO.raggiunto&&(slot.unoZero?dGoal>=VANTAGGIO.unoZero:inVantaggio&&dGoal>VANTAGGIO.punta+0.4&&difensoriDavanti(p)===0);
  if(dGoal<8.5&&!ft&&!versoPorta&&!treControEmme){
    // pazienza: a difesa schierata l'attacco si costruisce (si tira di rado nei primi secondi del possesso); in superiorità
    // o in controfuga, con pochi difensori davanti, si tira subito
    const davanti=difensoriDavanti(p);
    // (con l'uomo in più si fa girare palla qualche secondo prima di cercare il tiro; la controfuga vera è con nessuno davanti)
    // ...ma chi è DAVVERO libero (buon angolo, nessun avversario entro 1,8 m, traiettoria sgombra) non aspetta: segnalazione di Ale
    // (15/11/2026, «hanno chiare occasioni da gol ma non tirano»); prima tirava solo dopo 23 s di possesso o appena ricevuta palla
    // con l'uomo in più c'è quasi sempre qualcuno «libero»: lì vale solo il tiro davvero pulito, il resto si costruisce girando palla
    const libero = manUp(t) ? dGoal<5.5 && press>2.4 && lane && Math.abs(gx-p.x)/Math.max(0.1,dGoal)>0.6
                            : dGoal<6.5 && press>2.2 && lane && Math.abs(gx-p.x)/Math.max(0.1,dGoal)>0.55;
    // IL «QUICK» (manuale USA Water Polo, 6 contro 5): nei primi secondi della superiorità la difesa non è ancora organizzata;
    // chi è libero vicino alla porta tira subito invece di aspettare la circolazione
    const az=azioneAperta(); if(az&&az.quickOk===undefined) az.quickOk=rnd()<TIRO_LIBERATO.quick;
    const quick=manUp(t)&&az&&az.tipo==='superiorita'&&az.quickOk&&game.time-az.t0<3&&press>2.4&&lane&&dGoal<6.5;
    const attesaPari=piano.recupera?piano.costruzione:piano.pari?Math.min(PAZIENZA[0],piano.costruzione+3):PAZIENZA[0];
    const sotto=dGoal<SOTTO_PORTA.distanza&&centroAttacco(t)!==p;      // v1.20: sotto porta niente costruzione
    const pazienza = quick||sotto ? 1 : manUp(t) ? (dopoCambioSup||(libero&&tempoSup>(doppiaSup?prontaSup:SUPERIORITA.libero))?1:clamp((tempoSup-(doppiaSup?prontaSup:SUPERIORITA.attesa))/SUPERIORITA.rampa,0,1)) : davanti===0 ? 1 : libero ? (costr&&dGoal>COSTRUZIONE.vicino?COSTRUZIONE.libero:1) : clamp(((piano.recupera||piano.pari?piano.eta:SHOT_CLOCK-game.shot)-attesaPari)/PAZIENZA[1],0,1);
    // con l'uomo in più l'esterno, che ha poco angolo, tira di rado: cerca l'uomo al palo o chi sta ai 5 metri
    // v0.65: sotto SUPERIORITA.stretto la voglia scende ancora (SUPERIORITA.strettoVoglia) e la palla gira verso chi vede più porta
    const angolo = manUp(t) ? clamp(Math.abs(gx-p.x)/Math.max(0.1,dGoal)*2,0.15,1)*(strettoSup?SUPERIORITA.strettoVoglia:1) : 1;
    // si tira quando si è liberi: subito dopo un passaggio che ha liberato il tiratore o cambiato lato; con il difensore davanti
    // a braccio alto e tutti piazzati si aspetta, si finta o si fa girare palla (il tiro arriva comunque a fine azione)
    const sit=situazioneTiro(p), occasione=(sit.liberato?1.7:1)*(sit.dopoCambio?1.6:1)*(1-0.75*sit.marcato)*(sit.daFermo?0.6:1);
    const want = piano.chiusura<FINE_AZIONE.ultimi ? FINE_AZIONE.ultima : (piano.chiusura<FINE_AZIONE.secondi ? FINE_AZIONE.voglia : (lane?0.2+0.36*(1-dGoal/8.5):0.1)*(press>1.5?1.35:press<0.9?0.6:1)*pazienza)*angolo*clamp(occasione,0.12,2.2);
    if(rnd()<want){
      // v0.88: niente più palombelle a caso (prima 12 tiri su 100 oltre i 5 m): la palombella la decidono il portiere fuori dai pali e
      // la posizione (aiShoot e aiPalombella)
      p.motivoTiro=piano.chiusura<FINE_AZIONE.secondi?'fine azione':manUp(t)?'superiorita':davanti===0?'nessuno davanti':libero?'libero':'pazienza';
      // v1.11 (FINTA_CARICA): prima la finta nella carica (aiShoot), poi, se non c'è, la finta separata della v0.55 (Ale: «si finta molto e
      // poi si tira, oppure si finta e si scarica»): fino a tre, dopo la finta quasi una volta su due la palla va al compagno che si è
      // liberato («finta e scarico»). Prima la finta separata veniva per prima, e la finta nella carica restava quasi senza occasioni.
      aiShoot(p,0.55+rnd()*0.45,false,()=>{ const f=fintaDi(p);
        if(p.fakeCount||piano.chiusura<=5||!fintaHaMotivo(p)||rnd()>=0.5) return false;      // v2.07 (FINTA_MOTIVO): senza un motivo si tira e basta
        p.motivoTiro=null; p.fakeUsed=true; p.shootNext=true; p.scaricoDopoFinta=rnd()<f.scarico; pausaFinta(p,f); startAct(p,'fake',f.wind*(0.8+rnd()*0.4),()=>doFake(p)); return true; },aim);
      return;
    }
  }
  if(tempo<2 && dGoal<13 && !ft && !treControEmme){ p.motivoTiro='sirena'; aiShoot(p,0.9,false); return; }
  // con l'uomo in più la palla gira in fretta: un tocco e via, per spostare la difesa e il portiere
  const ritmo=schemaSquadra(t).passaggi;
  // v0.53 (Ale: «circolazione macchinosa»): prima 2,5-4,5 s con lo stile «vicini» della strategia di partenza; nelle partite vere
  // sul perimetro la palla resta in mano 1-2 s. Il passaggio parte solo verso un compagno libero (bestPassTarget).
  // v0.61 (video della finale olimpica, Ale: «cerchiamo di velocizzare»): sul perimetro la palla resta in mano 0,6-1 s per tocco,
  // nel gioco 1,3 s in media: tempi accorciati di circa un terzo (CIRCOLAZIONE, secondi minimi e variazione per stile)
  const C=CIRCOLAZIONE[manUp(t)?'superiorita':ritmo]||CIRCOLAZIONE.vicini, attesa=C[0]+rnd()*C[1];
  if(p.freeThrow || tiroLiberoVietato(p) || (press<1.3&&rnd()<0.55) || ball.holdTime>attesa&&!inSpinta(p,press)){
    // finta prima dello scarico vicino alla porta (v0.55): sposta i difensori, poi il passaggio parte dalla regola «finta e scarico»
    // v2.07 (FINTA_MOTIVO; Ale: «fintano a metà campo senza motivo»): solo dove il tiro è una minaccia vera, cioè entro 8 m (prima 9,5), con
    // nessuno entro 1,5 m (prima 1,1: lì la palla si protegge o si passa), il corpo verso la porta, la porta in vista e qualcuno da spostare
    if(piano.chiusura>RA.chiusura&&!p.freeThrow&&!tiroLiberoVietato(p)&&!manUp(t)&&!(p.fakeCount)&&fintaHaMotivo(p,{vista:true})&&rnd()<FINTA_SCARICO){ const f=fintaDi(p); p.scaricoDopoFinta=true; pausaFinta(p,f); startAct(p,'fake',f.wind*(0.8+rnd()*0.4),()=>doFake(p)); return; }
    if(inVantaggio){ const m=avantiInVantaggio(p); if(m){ aiPass(p,m); return; } return; }      // v0.91: in vantaggio solo in avanti
    // v1.16: dalla prima linea la palla torna al perimetro, ma non da chi è libero davanti alla porta (sonda: con lo scarico prima
    // della regola qui sotto i gol delle transizioni in parità erano scesi dal 18 al 12%)
    if(!liberoDavanti(p,OCCASIONE_PALESE.largo)){ const m=scaricoPrimaLinea(p); if(m){ aiPass(p,m); return; } }
    // v0.91 (OCCASIONE_PALESE.largo): libero tra 5 e 6,5 m niente passaggio indietro a chi è meno libero (3 volte a partita): la palla
    // va solo a un compagno più vicino alla porta e libero; altrimenti finta (sposta portiere e difensore) e tiro
    if(!tiroLiberoVietato(p)&&!manUp(t)&&!treControEmme&&liberoDavanti(p,OCCASIONE_PALESE.largo)){
      const m=bestPassTarget(p);
      if(m&&Math.hypot(gx-m.x,m.z)<dGoal-1&&openness(m)>=OCCASIONE_PALESE.largo.spazio){ aiPass(p,m); return; }
      const f=fintaDi(p);
      if(!p.fakeCount&&piano.chiusura>RA.chiusura&&fintaHaMotivo(p)){ p.fakeUsed=true; p.shootNext=true; pausaFinta(p,f); startAct(p,'fake',f.wind*(0.8+rnd()*0.4),()=>doFake(p)); return; }
      p.motivoTiro='libero'; aiShoot(p,0.6+rnd()*0.35,false); return;
    }
    const m=bestPassTarget(p); if(m&&(!contropiede(t)||press<1.3&&!soloInseguito(p)||p.freeThrow||tiroLiberoVietato(p)||Math.abs(gx-m.x)<Math.abs(gx-p.x)-1)&&!aspettaVicolo(p,m)){ aiPass(p,m); return; }
  }
}
// v2.33 (Ale: «quando viene fischiato controfallo i giocatori, tutti, sia attacco sia difesa, già si muovono per impostare l'azione successiva»):
// a gioco fermo ognuno va dove andrebbe se la palla fosse già di chi la riceverà. Il possesso vero cambia solo alla ripresa.
export function bersagliDopoControfallo(r,dt){
  const posti=new Map(),b=r.battitore,poss=game.possTeam,{state,holder}=ball;if(!b)return posti;
  game.possTeam=r.squadra;ball.state='held';ball.holder=b;
  try{
    const dif=other(r.squadra);
    for(const p of dif.players){ const a=uomoDi(p); if(p.excluded||!a)continue; const k=Math.min(1,dt*(2+2*p.st.def)); p.lagX+=(a.x-p.lagX)*k; p.lagZ+=(a.z-p.lagZ)*k; }
    aggiornaDifesa(dif,dt);
    for(const p of allPlayers)if(p!==b&&!p.excluded&&!p.uscendo)posti.set(p,aiTarget(p));
  }finally{ game.possTeam=poss;ball.state=state;ball.holder=holder; }
  return posti;
}
