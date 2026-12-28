// Numeri della partita, per squadra: servono al bilanciamento (prove automatiche) e, più avanti, al tabellino.
import { ball, game, teams, other } from './stato.js';
import { PERIOD_LEN, SHOT_CLOCK } from './costanti.js';
import { centroAttacco } from './entrate.js';
import { situazioneNumerica } from './situazione-numerica.js';

const TIPI=['perimetro','superiorita','controfuga','entrata','centroboa','rigore'];
const ESITI=['gol','tiro','persa','falloAttacco','espulsione','rigore','tempo'];
const nuovaAz=()=>Object.fromEntries([['n',0],['durata',0],...ESITI.map(e=>[e,0])]);
const nuova=()=>({ azioni:{parita:nuovaAz(),controfuga:nuovaAz(),superiorita:nuovaAz()}, difesa:[0,0,0,0], tiri:0, inPorta:0, gol:0, parate:0, espulsioni:0, espCentro:0, espFuga:0, espAltro:0, espMotivi:{}, superiorita:0, superioritaGol:0, rigori:0, rigoriGol:0, rigMotivi:{}, palleRubate:0, intercetti:0, falli:0, tiriLontani:0, golLontani:0, tiriSoli:0, golCostruiti:0, passaggiGol:0, timeout:0, etaPossesso:0, gesti:{},
  golTipo:Object.fromEntries(TIPI.map(t=>[t,0])), tiriTipo:Object.fromEntries(TIPI.map(t=>[t,0])) });
export const stat={ squadre:[nuova(),nuova()] };
const diarioGol=()=>({ultimo:[null,null],ritardo:[0,0],giocato:0,completo:true});
let golPartita=diarioGol();
export function azzeraStatistiche(){ stat.squadre=[nuova(),nuova()]; golPartita=diarioGol(); azione=null; ultimaChiusa=null; ultimoAssist=null; }
// TABELLINO DI OGNI GIOCATORE (v1.67, pagelle.js): sulla scheda dell'atleta, così segue la persona anche nei cambi. Voci: assist, recuperi
// (palle rubate e intercettate), muri, conquistate (espulsioni e rigori guadagnati), perse, falliAttacco, parate, subiti. Gol, tiri e
// falli gravi c'erano già. La serie finale di rigori non conta. Solo osservazione.
const inSerie=()=>!!game.rigoriFinali&&!game.rigoriFinali.terminati;
export function segna(p,voce){ const g=p?.scheda; if(!g||inSerie()) return; const tab=g.tab||(g.tab={}); tab[voce]=(tab[voce]||0)+1; }
// Assist: l'ultimo passaggio, se chi tira lo ha ricevuto da non più di tanti secondi
const ASSIST=3;
let ultimoAssist=null;      // { tiratore, compagno }
const di=t=>stat.squadre[t.idx];

// quanti difensori (portiere escluso) sono più vicini alla porta di chi ha la palla, o gli stanno addosso
export function difensoriDavanti(p){
  const t=p.team, gx=t.dir*12.5, dp=Math.hypot(gx-p.x,p.z);
  return other(t).players.filter(q=>!q.isGK&&!q.excluded&&(Math.hypot(gx-q.x,q.z)<dp+0.8||Math.hypot(q.x-p.x,q.z-p.z)<2)).length;
}
// VANTAGGIO NUMERICO IN CONTROFUGA (v0.45, manuale USA: 1 contro 0, 2 contro 1, 3 contro 2...): entro 9 m dalla porta ci sono
// più attaccanti che difensori (portieri esclusi) e la palla è già lì, nei primi 6 s del possesso. Senza vantaggio la ripartenza è
// una transizione 6 contro 6.
export function vantaggioNumerico(t){
  const gx=t.dir*12.5, h=ball.holder; if(!h||h.team!==t||Math.hypot(gx-h.x,h.z)>9) return false;
  // i difensori contano fino a 10,5 m: chi sta appena oltre i 9 m in un attacco schierato non è un difensore «battuto»
  const vicini=r=>q=>!q.isGK&&!q.excluded&&Math.hypot(gx-q.x,q.z)<r;
  return t.players.filter(vicini(9)).length>other(t).players.filter(vicini(10.5)).length;
}
// che tipo di azione ha portato a questo tiro
export function tipoDiTiro(p,ball){
  const t=p.team, dif=other(t), gx=t.dir*12.5, dPorta=Math.hypot(gx-p.x,p.z);
  if(game.penalty===p) return 'rigore';
  if(situazioneNumerica(t,dif).scarto>0) return 'superiorita';
  if(p===centroAttacco(t) && dPorta<4.6) return 'centroboa';
  // controfuga: possesso appena conquistato e al massimo due difensori (portiere escluso) tra chi tira e la porta
  if(game.time-(game.possT||0)<6 && vantaggioNumerico(t)) return 'controfuga';
  // entrata (v0.66): tiro di chi ha ricevuto mentre tagliava verso la porta, entro 2,5 s; prima contava solo chi tirava entro 3 s
  // dall'inizio del taglio, ma di solito si riceve dopo e quei tiri finivano tra quelli dal perimetro
  if((p.cut||(p.ricevutoInEntrata&&game.time-(p.ricevutoT||-99)<2.5)) && dPorta<5.5) return 'entrata';
  return 'perimetro';
}
// in più: tiri da oltre 8 metri, tiri senza nessun difensore tra chi tira e la porta (rigori esclusi)
export function registraTiro(p,tipo){ const s=di(p.team); s.tiri++; tiroChiude(); if(p.scheda&&!inSerie()) p.scheda.tiriP=(p.scheda.tiriP||0)+1;      // tiri del giocatore in questa partita (consigli dei cambi, pagelle)
  { const da=p.assistDa; ultimoAssist=tipo!=='rigore'&&p.ricevutoPassaggio&&game.time-(p.ricevutoT??-99)<=ASSIST&&da&&da!==p&&da.team===p.team?{tiratore:p,compagno:da.scheda}:null; }
  const dPorta=Math.hypot(p.team.dir*12.5-p.x,p.z); ball.distTiro=dPorta; if(dPorta>8) s.tiriLontani++;
  if(tipo!=='rigore'&&difensoriDavanti(p)===0) s.tiriSoli++; s.tiriTipo[tipo]++; s.etaPossesso+=game.time-(game.possT||0); const g=p.act?.aggira?'attorno':p.act?p.act.kind:'altro'; s.gesti[g]=(s.gesti[g]||0)+1; }
// Chiamata una volta per rete con il tabellone e le statistiche già aggiornati.
// Le pause, i time-out, lo scatto e il replay non consumano tempo di gioco.
function leggiStoriaGol(t){
  const squadra=t.idx,avversaria=1-squadra,scarto=t.score-teams[avversaria].score;
  const giocato=game.period*PERIOD_LEN-game.clock;
  if(!golPartita.completo)return null;
  if(!stat.squadre.every((s,k)=>s.gol===teams[k].score)||
    !Number.isInteger(game.period)||game.period<1||game.period>4||
    !Number.isFinite(giocato)||giocato<golPartita.giocato||game.clock<0||game.clock>PERIOD_LEN){
    golPartita.completo=false;
    return null;
  }
  const ultima=golPartita.ultimo[squadra],attesa=giocato-(ultima??0),ritardo=golPartita.ritardo[squadra];
  golPartita.ultimo[squadra]=giocato;
  golPartita.giocato=giocato;
  // Dal pareggio parte un nuovo svantaggio per chi subisce. Una squadra che
  // si porta avanti dopo la rimonta ha concluso la sua rincorsa.
  if(scarto>0)golPartita.ritardo[squadra]=0;
  if(scarto>1)golPartita.ritardo[avversaria]=Math.max(golPartita.ritardo[avversaria],scarto);
  else golPartita.ritardo[avversaria]=Math.max(0,scarto);
  if(ritardo>=2&&(scarto===0||(scarto===1&&ultima!==null&&attesa<=2*SHOT_CLOCK)))return 'rimonta';
  // Da -2 a +1 la rete può ancora riaprire o sbloccare la partita. La soglia
  // va da 90 s nei quarti brevi a 3 min nei quarti lunghi.
  const digiuno=Math.max(90,Math.min(180,.75*PERIOD_LEN));
  if(scarto>=-2&&scarto<=1&&attesa>=digiuno)return ultima===null?'primaRete':'digiuno';
  return null;
}
export function registraGol(t,ball){
  const s=di(t); s.gol++; s.inPorta++; golDaTiro(t);
  segna(other(t).players.find(p=>p.isGK),'subiti');
  if(ultimoAssist&&ultimoAssist.tiratore===ball.shooter) segna({scheda:ultimoAssist.compagno},'assist');
  ultimoAssist=null;
  if(ball.shooter&&ball.shooter.team===t){ if(ball.distTiro>8) s.golLontani++; s.passaggiGol+=game.passaggi||0; if((game.passaggi||0)>=2||(game.cambiLato||0)>=1) s.golCostruiti++; }
  const tipo=ball.shooter&&ball.shooter.team===t&&ball.tipoTiro ? ball.tipoTiro : 'perimetro';
  s.golTipo[tipo]++;
  if(tipo==='superiorita') s.superioritaGol=Math.min(s.superiorita,s.superioritaGol+1);
  if(tipo==='rigore') s.rigoriGol++;
  return leggiStoriaGol(t);
}
export function registraParata(att,portiere){ di(att).inPorta++; di(portiere.team).parate++; segna(portiere,'parate'); }
// Denominatore storico: esclusioni avversarie, non opportunità con vantaggio effettivo.
// v1.06: anche il motivo (interferenza sul tiro libero, fallo su chi palleggia, contrasto...), per le misure; il gioco non lo legge
export function registraEspulsione(d,origine,motivo){ const s=di(d.team); s.espulsioni++; s[origine==='centro'?'espCentro':origine==='fuga'?'espFuga':'espAltro']++; di(other(d.team)).superiorita++;
  const m=motivo||(origine==='centro'?'lotta al centro':origine==='fuga'?'fallo in controfuga':'contrasto'); s.espMotivi[m]=(s.espMotivi[m]||0)+1; }
// v1.06: anche quando (nella carica del tiro, nel tiro, con la palla) e perché, per le misure; il gioco non lo legge
export function registraRigore(t,motivo){ const s=di(t); s.rigori++; if(motivo) s.rigMotivi[motivo]=(s.rigMotivi[motivo]||0)+1; }
export function registraPallaRubata(d,c){ di(d.team).palleRubate++; segna(d,'recuperi'); segna(c,'perse'); }
export function registraIntercetto(p,passatore){ di(p.team).intercetti++; segna(p,'recuperi'); if(passatore?.team!==p.team) segna(passatore,'perse'); }
export function registraFallo(t){ di(t).falli++; }
export function registraTimeout(t){ di(t).timeout++; }
export const squadreStat=()=>teams.map(t=>({ nome:t.name, ...di(t) }));

// ---------------------------------------------------------------- esito di ogni azione (v0.45)
// Un'azione è un possesso: comincia quando una squadra prende palla (o riparte dopo un'espulsione procurata o un tiro respinto
// ripreso) e finisce con un esito: gol, tiro (parato, fuori, murato), palla persa, fallo in attacco, espulsione procurata, rigore
// procurato, tempo dell'azione scaduto. Tipo: superiorità se si hanno più giocatori di movimento all'inizio; controfuga se nei primi 11 s
// chi ha la palla arriva entro 9 m dalla porta con al massimo due difensori davanti (stessa regola dei tiri in controfuga);
// altrimenti parità. Fonti dei confronti: Lupo, Condello, Tessitore 2012 (Mondiali 2009); Lupo et al. 2012 (Euro League).
let azione=null, ultimaChiusa=null;
export const azioneAperta=()=>azione;
export function apriAzione(t){
  if(game.penalty) return;
  azione={ t, t0:game.time, tipo:situazioneNumerica(t,other(t)).scarto>0?'superiorita':'parita' };
}
export function chiudiAzione(esito){
  if(!azione) return; const a=azione; azione=null;
  const r=di(a.t).azioni[a.tipo]; r.n++; r[esito]++; r.durata+=game.time-a.t0; r.durate=r.durate||{}; r.durate[esito]=(r.durate[esito]||0)+game.time-a.t0;
  ultimaChiusa={ a, r, esito, d:game.time-a.t0 };
}
export const annullaAzione=()=>{ azione=null; };
export const ultimaAzioneChiusa=()=>ultimaChiusa;      // per le sonde (solo lettura)
// a ogni fotogramma di gioco: apre l'azione se manca e riconosce la controfuga
export function aggiornaAzione(dt=0){
  if(game.state!=='play'||!game.possTeam) return;
  { const dif=other(game.possTeam); if(situazioneNumerica(game.possTeam,dif).scarto===0) di(dif).difesa[dif.defPlay]+=dt; }      // comprende la parità ridotta
  const h=ball.holder;
  // l'azione si riapre da sola solo con la palla in mano alla squadra in possesso (per esempio dopo un'espulsione procurata):
  // dopo un tiro la palla è in volo o vagante e la nuova azione nasce con chi la riprende (giveBall)
  if(!azione){ if(h&&h.team===game.possTeam&&ball.state==='held') apriAzione(game.possTeam); return; }
  if(azione.t!==game.possTeam) return;
  if(azione.tipo==='parita'&&h&&h.team===azione.t&&game.time-azione.t0<6&&vantaggioNumerico(h.team)) azione.tipo='controfuga';
}
// il tiro chiude l'azione; se poi è gol, l'esito diventa «gol»
function tiroChiude(){ chiudiAzione('tiro'); }
function golDaTiro(t){ if(ultimaChiusa&&ultimaChiusa.a.t===t&&ultimaChiusa.esito==='tiro'){ ultimaChiusa.r.tiro--; ultimaChiusa.r.gol++; ultimaChiusa.esito='gol'; { const D=ultimaChiusa.r.durate||(ultimaChiusa.r.durate={}); D.tiro=(D.tiro||0)-ultimaChiusa.d; D.gol=(D.gol||0)+ultimaChiusa.d; } } }
