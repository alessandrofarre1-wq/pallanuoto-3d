// Entrate in parità: passaggio al vicino, taglio e occupazione dei posti.
// Gli atleti conservano indice, mano e specialità; cambiano soltanto gli obiettivi di nuoto.
import { DIFF, MARK, dist, rnd } from './costanti.js';
import { ball, ctrl, game, goalX, other } from './stato.js';
import { schemaSquadra } from './schemi.js';
import { mosseSchema, tappaAttuale } from './schemi-tappe.js';
import { chiEntra, doppio, formaDoppio } from './lettura-difesa.js';
import { ENTRATA, ENTRATE_REATTIVE as E, ORDINE, LETTURA_SCHEMI as L, SCHEMI_PRESSING as SP, MOVIMENTI_ATTACCO as M, SCHEMI_PARITA as SPa, TAPPE_SCHEMI, pesata } from './taratura.js';
import { resetEntrantiCambio } from './difesa-cambi.js';
import { scivoloPrecede } from './scivolo-fianco.js';
import { giroLargo } from './giro-largo.js';

const disponibile=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
const automatico=t=>!t.human||game.autoplay;
const pari=t=>!t.players.some(p=>p.excluded)&&!other(t).players.some(p=>p.excluded);
const profondita=p=>(goalX(p.team)-p.x)*p.team.dir;
const specialita=p=>p.scheda?.ruolo??(p.role==='Centroboa'?1:p.role==='Difensore centrale'?6:p.i);
export const specialistaBoa=p=>specialita(p)===1;
// Soltanto quando le regole ricollocano tutti i giocatori: le mappe dell'azione
// precedente non descrivono più quei posti. Un recupero in gioco vivo le conserva.
export function resetDisposizioneTattica(t){
  resetEntrantiCambio(t);
  Object.assign(t,{occupantiAttacco:null,occupantiSchema:null,occupantiTempo:null,accoppiamenti:null,
    entrataAzione:null,preparaEntrata:null,rotazioneCentro:null,entrataDopo:0,scambio:null,adattamentoEntrata:null,
    chiamataAttacco:null,chiamataPossesso:null,difesaCoordinata:null,rall:null,rallT:-1,rallFino:0,rallPortatore:null,
    schemaStato:null,copertura:null,blocco:null,aiutoStato:null,lasciato:null,lasciatoT:0,emmeSu:null,doppio:null,lettura:null,smarca:null,centroT:-1,centroAperto:false});
  for(const p of t.players){p.cut=null;p.appoggio=null;}
}
function occupantiCorrenti(t){
  if(!t.occupantiAttacco||t.occupantiAttacco.some(p=>p&&!t.players.includes(p))||t.occupantiSchema!==schemaSquadra(t)||game.time<(t.occupantiTempo??-1))return null;
  return t.occupantiAttacco;
}
function posti(t){
  if(!occupantiCorrenti(t)){
    t.occupantiAttacco=[...t.players];t.occupantiSchema=schemaSquadra(t);t.entrataAzione=null;t.rotazioneCentro=null;t.entrataDopo=0;t.chiamataAttacco=null;t.chiamataPossesso=null;
  }
  t.occupantiTempo=game.time;return t.occupantiAttacco;
}
export const occupanteAttacco=(t,i)=>posti(t)[i];
// v0.91 (TRANSIZIONE in taratura.js, ia.js assegnaPostiRipartenza): al recupero i posti del perimetro vanno a chi è già dalla parte giusta
export function occupaPosti(t,coppie){ const o=posti(t); for(const [i,p] of coppie) o[i]=p; }
export function postoCentro(t){
  const f=schemaSquadra(t).attacco;let best=1,score=Infinity;
  for(let i=0;i<f.length;i++){const [d,z]=f[i],s=Math.abs(z)*2+Math.abs(d-2.7);if(d<5&&Math.abs(z)<2.3&&s<score){best=i+1;score=s;}}
  return best;
}
export const centroAttacco=t=>occupanteAttacco(t,postoCentro(t));
// La regia legge il posto del centro anche prima della prima assegnazione,
// senza inizializzare la disposizione, cambiare l'orologio o cancellare gli schemi.
export const osservaCentroAttacco=t=>(occupantiCorrenti(t)||t.players)[postoCentro(t)];
export function postoAttacco(p){return p.isGK?0:Math.max(1,posti(p.team).indexOf(p));}
// L'IA difensiva può fornire gli accoppiamenti reali. Fallback per l'avvio e le scene isolate.
export function difensoreEntrata(p){
  const t=other(p.team),assegnati=t.accoppiamenti?.uomini;
  return t.players.find(d=>disponibile(d)&&assegnati?.[d.i]===p)||
    t.players.find(d=>disponibile(d)&&MARK[d.i]===p.i);
}
const atletico=p=>((p.s?.vel??70)+(p.s?.pre??70)+(p.s?.frz??70))/3;
export function latoTecnico(p,ala){return p.mano==='S'&&ala.mano==='S'||Math.min(atletico(p),atletico(ala))>=E.manoAbile;}
// Il blocco chiamato usa due posti attuali, non due numeri di calotta. Il
// preparatore può ancora essere lontano: prima nuota al punto, poi parte il taglio.
export function sceltaBlocco(t){
  const h=ball.holder;if(!h||h.team!==t||h.isGK||Math.min(game.shot,game.clock)<E.durata)return null;
  const gx=goalX(t),scelte=[];
  for(const [posto,ala] of [[4,2],[4,6],[5,3],[5,6]]){
    const p=occupanteAttacco(t,posto),m=occupanteAttacco(t,ala);
    if(!disponibile(p)||!disponibile(m)||p===h||m===h||p===ctrl||m===ctrl||p===centroAttacco(t)||
      profondita(p)<3.8||profondita(p)>10.5)continue;
    const d=difensoreEntrata(p);if(!disponibile(d))continue;
    const side=Math.sign(p.z)||t.dir*(posto===4?1:-1),arrivo={x:gx-t.dir*2.6,z:side*1.7};
    const dx=arrivo.x-d.x,dz=arrivo.z-d.z,L=Math.hypot(dx,dz)||1;
    const punto={x:d.x+dx/L*.95,z:d.z+dz/L*.95},metri=dist(m,punto);
    if(metri>M.preparaBloccoMetri||dist(p,punto)<1.1||profondita({x:punto.x,team:t})<2.2)continue;
    const copertura=ala===6?t.players.filter(q=>disponibile(q)&&q!==p&&q!==m&&q!==h&&q!==ctrl)
      .sort((a,b)=>Math.hypot(gx-t.dir*8.4-a.x,a.z)-Math.hypot(gx-t.dir*8.4-b.x,b.z))[0]:null;
    if(ala===6&&!copertura)continue;
    scelte.push({p,m,punto,side,metri,copertura,costo:metri+Math.abs(h.z-p.z)*.18});
  }
  return scelte.sort((a,b)=>a.costo-b.costo)[0]||null;
}
// v1.28 SCHEMI IN PARITÀ (SCHEMI_PARITA in taratura.js). Lato debole: quello lontano dalla palla (+1 = posti 2 e 4 dell'indice, come
// `side` in inizia); con la palla al centro, quello opposto a dove pende il centroboa. L'ala conta se è davvero larga vicino ai 2 m.
function latoDebole(t){
  const h=ball.holder,zh=h?.team===t?h.z*t.dir:0;
  if(Math.abs(zh)>SPa.latoPalla)return zh>0?-1:1;
  return (centroAttacco(t)?.z??0)*t.dir>0?-1:1;
}
const alaLarga=p=>profondita(p)<=SPa.alaProfondita&&Math.abs(p.z)>=SPa.alaLargo;
// v1.65 SCHEMI A TAPPE (schemi-tappe.js). U uscita del centro, T incrocio delle ali, I incrocio fra ala ed esterno, G giostra dei tre
// davanti, V taglia e torna partono subito al tocco; A, B e C dopo il passaggio d'appoggio. h = chi ha la palla quando si parte.
const SUBITO=['U','T','I','G','V','W'];
function mosse(t,tipo,h,dopoAppoggio=false){
  if(!h||h.team!==t||h.isGK)return null;
  const gx=goalX(t),debole=latoDebole(t);
  if(tipo==='W'&&other(t).defPlay!==3)return null;      // v1.83: solo contro la M
  return mosseSchema(tipo,{h,gx,debole,entra:tipo==='W'?chiEntra(t):null,profondita,alaLarga,lato:p=>p.z*t.dir,punto:(d,z)=>({x:gx-t.dir*d,z:z*t.dir}),
    alCentro:p=>profondita(p)<=E.centro&&Math.abs(p.z)<=2.2,occupante:i=>occupanteAttacco(t,i),
    disponibile:p=>disponibile(p)&&p!==h&&(dopoAppoggio||p!==ctrl)});
}
export const sceltaSchema=(t,tipo)=>SUBITO.includes(tipo)?mosse(t,tipo,ball.holder):null;
// Chi ha la palla la tiene e serve chi si libera. Alla fine ognuno torna al suo posto.
export function avviaSchemaParita(t,tipo,chiamata){
  const s=sceltaSchema(t,tipo);if(!s)return false;
  inizia(s.entrante,tipo,ball.holder,s.side,null,s);
  if(chiamata)t.entrataAzione.chiamata=tipo;
  return true;
}
// Contro la monotonia: più lo stesso schema si ripete, più è facile che la difesa lo riconosca alla partenza (LETTURA_SCHEMI).
export const quanteVolte=(t,tipo)=>(other(t).schemiVisti||[]).filter(k=>k===tipo).length;
function difesaLegge(t,tipo,s){
  const o=other(t),marcatori=s.mosse.map(m=>difensoreEntrata(m.p)).filter(Boolean);
  const bravura=marcatori.reduce((n,d)=>n+(pesata(d.s?.dif??70)-40)/59,0)/Math.max(1,marcatori.length);
  const p=(L.base+L.bravura*bravura+L.ripetuto*quanteVolte(t,tipo))*(o.human?1:DIFF());
  o.schemiVisti=[...(o.schemiVisti||[]),tipo].slice(-L.memoria);
  return rnd()<Math.min(L.massimo,p);
}
// Dove va chi ha letto lo schema: davanti al punto in cui il suo uomo riceverà, dalla parte della porta e di chi passa.
export function posizioneLetta(att){
  const a=att?.team.entrataAzione;
  if(!a?.letta||ball.holder===att||game.time-a.t0<L.reazione)return null;
  const m=a.mosse.find(q=>q.p===att);if(!m)return null;
  const q=m.punti.at(-1),verso=(x,z,k)=>{const l=Math.hypot(x-q.x,z-q.z)||1;return [(x-q.x)/l*k,(z-q.z)/l*k];};
  const [px,pz]=verso(goalX(att.team),0,L.porta),[bx,bz]=verso(ball.x,ball.z,L.palla);
  return {x:q.x+px+bx,z:q.z+pz+bz,sprint:true,deciso:true,nuota:true};
}
export function preparazioneBlocco(t){
  const c=chiamataAttuale(t);
  if(c?.tipo!=='P'||game.state!=='play'||!ball.holder||ball.holder.team!==t||profondita(ball.holder)>E.attacco)return null;
  const coperta=!c.copertura||profondita(c.copertura)>=6.8&&Math.abs(c.copertura.z)<2;
  return {...c,pronto:dist(c.m,c.punto)<.65&&coperta};
}
function memorizzaBlocco(t,scelta,automatica){
  t.preparaEntrata=null;
  t.chiamataAttacco={...scelta,tipo:'P',automatica,contata:automatica,t0:game.time,fino:game.time+E.durata,
    preparaFino:game.time+M.preparaBlocco,partenza:{x:scelta.p.x,z:scelta.p.z},possT:game.possT,periodo:game.period};
  if(automatica)segnaSchema(t,'P');
  else t.chiamataPossesso={possT:game.possT,periodo:game.period};
  return true;
}
const pressato=p=>{const d=difensoreEntrata(p);return !!d&&(dist(d,p)<E.pressing||p.pressatoUntil>game.time||
  p.freeThrow&&game.time-(p.falloT??-9)<4&&dist(d,p)<3);};
// SCHEMI CONTRO IL PRESSING (v0.90, Ale: «a volte i due giocatori esterni rimangono a palleggiare facendo scadere il tempo dell'azione
// e non chiamando nessuno schema. Se la difesa è in pressing uno schema va sempre chiamato in modo da provocare il movimento della difesa
// ed eventuali scoperture. Se il primo schema non va a buon fine e c'è ancora tempo, se ne chiama un secondo»). Il computer, contro il
// pressing in parità, dopo E.circolazione s e E.passaggi passaggi porta la palla dove lo schema può partire (il punto per A e B, il mezzo
// destro per C, `appoggioPerSchema`) e lo avvia anche senza la pausa tra le entrate; se dopo SP.attesa s non è partito, entra il mezzo
// del lato debole (ia.js `aggiornaSchemi`). Un secondo schema parte SP.intervallo s dopo l'inizio del primo, se non è finito con un tiro
// e restano almeno SP.tempo s di possesso; al massimo SP.massimo per possesso. Prima lo schema partiva solo se la palla arrivava per caso
// al punto o al mezzo destro con il portatore pressato.
export const contatoreSchemi=t=>t.schemiPossesso?.possT===game.possT?t.schemiPossesso:(t.schemiPossesso={possT:game.possT,n:0,ultimo:-99,dovutoDa:null});
export function schemaDovuto(t){
  const c=contatoreSchemi(t);
  const ok=automatico(t)&&game.state==='play'&&game.possTeam===t&&other(t).defPlay===2&&pari(t)&&!doppio(t)&&!t.entrataAzione&&!t.rotazioneCentro&&
    !t.players.some(p=>p.cut)&&!chiamataAttuale(t)&&!scivoloPrecede(t)&&Math.min(game.shot,game.clock)>=SP.tempo&&c.n<SP.massimo&&
    (c.n===0?game.time-game.possT>=E.circolazione&&(game.passaggi||0)>=E.passaggi:game.time>=c.ultimo+SP.intervallo);      // v2.13: non mentre un compagno scivola di fianco (scivoloPrecede)
  if(!ok){ c.dovutoDa=null; return false; }
  if(c.dovutoDa==null) c.dovutoDa=game.time;
  return true;
}
// secondi da quando lo schema è dovuto senza essere partito (-1 se non è dovuto)
export const attesaSchema=t=>schemaDovuto(t)?game.time-contatoreSchemi(t).dovutoDa:-1;
export function segnaSchema(t,tipo='taglio'){
  const c=contatoreSchemi(t); c.n++; c.ultimo=game.time; c.ultimoTipo=tipo; c.dovutoDa=null;
  if(c.n===1&&automatico(t)&&other(t).defPlay===2) t.giroSchemi=(t.giroSchemi||0)+1;      // v1.28: giro degli schemi (schemaInRotazione)
}
// v1.28 (Ale: gli schemi nuovi a rotazione, «Sì, anche il computer»): contro il pressing in parità il primo schema di ogni possesso
// segue un giro: quello di prima (taglio con il passaggio o blocco), poi uno di quelli che partono subito (v1.65: anche l'incrocio 1-2 e
// la giostra). Il giro avanza a ogni primo schema partito contro il pressing; se quello di turno non si può fare parte il solito.
// L'uscita del centro il computer la fa quando serve davvero: con il centroboa anticipato (il marcatore tra lui e la palla), che così
// non si può servire. v1.65: partono con la palla a un esterno (Pos. 2 o 4), dove rendono, come nel «momento giusto» di Ale.
const GIRO_SCHEMI=['solito','U','T','I','G'];
function centroAnticipato(t,h){
  const c=centroAttacco(t),d=c&&difensoreEntrata(c);if(!d||!h)return false;
  const r=dist(d,c),l=dist(h,c);
  return r<=SPa.anticipo&&l>0&&((d.x-c.x)*(h.x-c.x)+(d.z-c.z)*(h.z-c.z))/(r*l||1)>0.5;
}
export function schemaInRotazione(t){
  const h=ball.holder,tipo=GIRO_SCHEMI[(t.giroSchemi||0)%GIRO_SCHEMI.length];
  // un blocco in corso non si cancella (inizia lo azzera)
  if(tipo==='solito'||t.contro||t.blocco||ball.state!=='held'||!h||h.team!==t||h.isGK||h.freeThrow||contatoreSchemi(t).n>0||
    !schemaDovuto(t)||profondita(h)>SP.profondita)return false;
  if(![4,5].includes(postoAttacco(h))||tipo==='U'&&!centroAnticipato(t,h))return false;
  return valida(t,false,true)&&avviaSchemaParita(t,tipo,false);
}
export function preparaBloccoAutomatico(t){
  if(ball.state!=='held'||!ball.holder||ball.holder.team!==t||ball.holder.isGK||ball.holder.freeThrow||!schemaDovuto(t))return false;
  if(t.contro&&(!t.human||game.autoplay))return false;      // v1.16: niente blocchi preparati durante la transizione (come aggiornaEntrate)
  const c=contatoreSchemi(t),pos=postoAttacco(ball.holder);
  // Dal punto e dal mezzo destro restano A/B/C come prima scelta. Dall'altro
  // lato, o dopo un primo taglio non concluso, si può preparare il blocco.
  // Un tentativo senza arrivo conta comunque: non ricomincia fino alla sirena.
  if(c.ultimoTipo==='P'||c.n===0&&(pos===6||pos===4))return false;
  const scelta=sceltaBlocco(t);return !!scelta&&memorizzaBlocco(t,scelta,true);
}
export function appoggioPerSchema(p,passabile){
  const t=p.team; if(p===ctrl||!schemaDovuto(t)||profondita(p)>SP.profondita+2) return null;
  const pos=postoAttacco(p); if(pos===6||pos===4) return null;      // da qui lo schema parte da preparaEntrata
  for(const k of [6,4]){ const m=occupanteAttacco(t,k); if(disponibile(m)&&m!==ctrl&&dist(p,m)>=1.8&&passabile(p,m)) return m; }
  return null;
}
function valida(t,rotazione=false,chiamata=false){return game.state==='play'&&game.possTeam===t&&pari(t)&&(automatico(t)||chiamata||rotazione&&schemaSquadra(t).id==='falso-centro')&&!t.entrataAzione&&!t.rotazioneCentro&&
  !doppio(t)&&!t.players.some(p=>p.cut)&&(chiamata||game.time>=(t.entrataDopo||0))&&(chiamata||!scivoloPrecede(t));}      // v2.13: non mentre un compagno scivola di fianco

// La chiamata umana dispone i compagni e aspetta l'appoggio: non prende il
// controllo della palla. I riferimenti sono agli atleti che occupano i posti ora.
export function chiamataAttuale(t){
  const c=t.chiamataAttacco;if(!c)return null;
  if(game.possTeam!==t||!pari(t)||game.period!==c.periodo||game.possT!==c.possT||
    game.time>c.fino||!disponibile(c.p)||!disponibile(c.m)||
    c.tipo==='P'&&(game.time>c.preparaFino||Math.min(game.shot,game.clock)<=4.5||c.p===ctrl||c.m===ctrl||ball.holder===c.p||ball.holder===c.m||
      c.copertura&&(!disponibile(c.copertura)||!t.players.includes(c.copertura)))||
    !t.players.includes(c.p)||!t.players.includes(c.m)||['menu','over','countdown'].includes(game.state)){
    t.chiamataAttacco=null;
    if(t.preparaEntrata?.chiamata===c)t.preparaEntrata=null;
    return null;
  }
  return c;
}
export function chiamaEntrata(t,tipo){
  posti(t);
  if(!t.human||game.autoplay||!['A','B','C','P',...SUBITO].includes(tipo)||!valida(t,false,true)||chiamataAttuale(t)||
    t.chiamataPossesso?.possT===game.possT&&t.chiamataPossesso.periodo===game.period)return false;
  if(tipo==='P'){
    const scelta=sceltaBlocco(t);if(!scelta)return false;
    return memorizzaBlocco(t,scelta,false);
  }
  if(SUBITO.includes(tipo)){
    if(!avviaSchemaParita(t,tipo,true))return false;
    t.chiamataPossesso={possT:game.possT,periodo:game.period};return true;
  }
  const p=occupanteAttacco(t,tipo==='C'?4:6),m=occupanteAttacco(t,tipo==='B'?5:tipo==='C'?6:4);
  if(!disponibile(p)||!disponibile(m))return false;
  t.preparaEntrata=null;
  t.chiamataAttacco={tipo,p,m,side:tipo==='A'?-1:1,t0:game.time,fino:game.time+E.durata,possT:game.possT,periodo:game.period};
  t.chiamataPossesso={possT:game.possT,periodo:game.period};
  return true;
}
export function passaggioChiamato(p,passabile){
  const t=p.team;posti(t);const c=chiamataAttuale(t);
  if(!c||c.tipo==='P'||c.p!==p||ball.holder!==p||!valida(t,false,true)||profondita(p)>E.attacco||
    dist(p,c.m)<1.8||dist(p,c.m)>=E.appoggio||!passabile(p,c.m,false))return null;
  t.preparaEntrata={...c,fino:Math.min(c.fino,game.time+.7),chiamata:c};return c.m;
}

// Solo la partenza effettiva del passaggio mette in moto il tagliante.
export function preparaEntrata(p,passabile){
  const t=p.team;posti(t);
  const chiamato=passaggioChiamato(p,passabile);if(chiamato)return chiamato;
  if(chiamataAttuale(t))return null;
  const dovuto=schemaDovuto(t);      // v0.90: contro il pressing lo schema si chiama sempre (anche senza la pausa tra le entrate)
  if(!valida(t,false,dovuto)||p===ctrl||profondita(p)>(dovuto?SP.profondita:E.attacco)||!(pressato(p)||dovuto)) return null;
  const dopoFallo=p.freeThrow&&game.time-(p.falloT??-9)<4;
  if(!dopoFallo&&!dovuto&&(game.time-game.possT<E.circolazione||(game.passaggi||0)<E.passaggi))return null;
  const pos=postoAttacco(p),scelte=[];
  if(pos===6){
    const a=occupanteAttacco(t,4),b=occupanteAttacco(t,5),ala=occupanteAttacco(t,2);
    if(disponibile(a)&&a!==ctrl) scelte.push({tipo:'A',m:a,side:-1});
    if(disponibile(b)&&b!==ctrl&&disponibile(ala)&&latoTecnico(p,ala)) scelte.push({tipo:'B',m:b,side:1});
    if(p.mano==='S'&&ala?.mano==='S') scelte.reverse();
  }else if(pos===4){
    const vicino=occupanteAttacco(t,6),ala=occupanteAttacco(t,2);
    for(const m of [vicino,ala]) if(disponibile(m)&&m!==ctrl) scelte.push({tipo:'C',m,side:1});
  }
  const scelta=scelte.find(s=>dist(p,s.m)>=1.8&&dist(p,s.m)<E.appoggio&&passabile(p,s.m));
  if(!scelta)return null;
  t.preparaEntrata={...scelta,p,dovuto,fino:game.time+0.7,possT:game.possT};return scelta.m;
}
// v1.77 (Ale: «non riesce a entrare perché non c'è spazio e si crea un'ammucchiata … meglio avere ordine che casino»): finito lo schema
// ognuno prende il posto libero più comodo da dove si trova. Prima tornava al posto di partenza: chi si era scambiato di lato davanti alla
// porta la riattraversava subito, con i marcatori in mezzo, e restava incastrato. Il centroboa resta il centroboa.
export function riordinaPosti(t){
  const f=posti(t),gx=goalX(t),centro=postoCentro(t),k=[1,2,3,4,5,6].filter(i=>i!==centro&&disponibile(f[i])),s=schemaSquadra(t).attacco,O=ORDINE;
  if(k.length<2)return;
  const atl=k.map(i=>f[i]),costo=(p,i)=>{const d=s[i-1][0],z=s[i-1][1],pz=p.z*t.dir,pd=(gx-p.x)*t.dir;
    return Math.hypot(d-pd,z-pz)+(z*pz<0&&Math.min(d,pd)<O.davanti?O.traversa:0)-(f[i]===p?O.resta:0)-(p.mano==='S'&&z>1?O.mancino:0);};
  let best=null,bc=Infinity;
  const prova=(j,usati,scelti,c)=>{if(c>=bc)return;if(j===k.length){bc=c;best=scelti;return;}
    for(let q=0;q<atl.length;q++)if(!(usati>>q&1))prova(j+1,usati|1<<q,[...scelti,atl[q]],c+costo(atl[q],k[j])+2);};
  prova(0,0,[],0);
  if(best)k.forEach((i,j)=>{f[i]=best[j];});
}
function scambia(t,a,b){const f=posti(t),ia=f.indexOf(a),ib=f.indexOf(b);if(ia>0&&ib>0)[f[ia],f[ib]]=[f[ib],f[ia]];}
function inizia(p,tipo,appoggio,side,arrivo=null,schema=null){
  const t=p.team,gx=goalX(t),ala=occupanteAttacco(t,side<0?3:2),esterno=occupanteAttacco(t,side<0?5:4);
  const c={coordinata:true,tipo,t0:game.time,phase:0,tratto:tipo==='A'||tipo==='B'?0:1,
    x:gx-t.dir*E.fondo,z:side*E.palo*t.dir,guarda:appoggio};
  // v1.65: il taglio dopo l'appoggio (A, B, C) si muove a tappe; se manca qualcuno al suo posto resta il taglio dritto di prima
  if('ABC'.includes(tipo))schema=mosse(t,tipo,appoggio,true);
  if(schema)arrivo=schema.mosse.find(m=>m.p===p).punti.at(-1);
  if(arrivo){c.x=arrivo.x;c.z=arrivo.z;}
  p.cut=c;p.cutT=game.time;t.copertura=null;t.blocco=null;t.entrataDopo=game.time+ENTRATA.ogni;
  t.entrataAzione={tipo,entrante:p,appoggio,ala,esterno,side,t0:game.time,possT:game.possT,allargata:false};
  if(schema)Object.assign(t.entrataAzione,{mosse:schema.mosse.map(m=>({...m,k:0,da:game.time,arrivo:null})),sbocchi:schema.sbocchi,
    uscente:schema.uscente,durata:schema.durata,doppio:schema.doppio,letta:difesaLegge(t,tipo,schema)});
  segnaSchema(t,tipo);
  if(tipo==='A'||tipo==='B'){
    // 3 entra sul lato opposto, l'esterno copre 3 e l'ala sale nel posto lasciato dall'esterno.
    scambia(t,p,esterno);scambia(t,p,ala);
  }else if(tipo==='C') scambia(t,p,ala);
  return true;
}
export function registraPassaggioEntrata(p,m){
  const t=p.team,c=chiamataAttuale(t),diretto=c&&c.p===p&&c.m===m&&profondita(p)<=E.attacco&&dist(p,m)>=1.8&&dist(p,m)<E.appoggio;
  if(c?.tipo==='P')return false;
  const s=t.preparaEntrata||(diretto?{...c,chiamata:c}:null);t.preparaEntrata=null;
  const chiamata=s?.chiamata&&chiamataAttuale(t)===s.chiamata;
  const dovuto=s?.dovuto&&schemaDovuto(t);
  if(!s||s.p!==p||s.m!==m||s.possT!==game.possT||game.time>s.fino||!valida(t,false,!!chiamata||dovuto)||p===ctrl&&!chiamata)return false;
  const avviata=inizia(p,s.tipo,m,s.side);
  if(avviata&&chiamata){t.entrataAzione.chiamata=s.tipo;t.chiamataAttacco=null;}
  return avviata;
}
// v1.83: il doppio centroboa resta fino alla fine dell'azione, se chi entrava è arrivato davanti alla porta. Il 3 ha preso il suo posto.
function restaDentro(t,a){
  if(!a.doppio||!disponibile(a.entrante)||profondita(a.entrante)>E.centro)return false;
  scambia(t,a.entrante,occupanteAttacco(t,6));formaDoppio(t,a.entrante,a.side);return true;
}
function mezzaEntrata(t){
  for(const i of [2,3]){
    const p=occupanteAttacco(t,i);if(!disponibile(p)||p===ctrl||p===ball.holder||profondita(p)>3.7)continue;
    const d=difensoreEntrata(p);if(!d||dist(d,p)>3)continue;
    const testa=(p.x-d.x)*t.dir,verso=(p.x-d.x)*(d.fx||0)+(p.z-d.z)*(d.fz||0);
    // Essere semplicemente largo non basta: testa già davanti e difensore che non segue.
    if(testa<E.testa||!(d.stunUntil>game.time||verso<-0.2||Math.hypot(d.vx||0,d.vz||0)<0.18&&testa>1.05))continue;
    const side=i===2?1:-1;
    const gx=goalX(t),dx=gx-t.dir*E.fondo-p.x,dz=side*E.palo*t.dir-p.z,l=Math.hypot(dx,dz);
    if(l<E.mezzaMin)continue;
    const s=Math.min(1,E.mezzaMetri/l),arrivo=limiteAreaEntrata(p,p.x+dx*s,p.z+dz*s),metri=Math.hypot(arrivo.x-p.x,arrivo.z-p.z);
    // Uno scatto breve deve offrire un punto di ricezione raggiungibile: dall'ala
    // ancora larga si continua a circolare, senza un taglio sterile o più lungo.
    if(metri<E.mezzaMin||metri>E.mezzaMetri+1e-6||Math.hypot(gx-arrivo.x,arrivo.z)>ENTRATA.vicino-E.mezzaMargine)continue;
    inizia(p,'D',ball.holder,side,arrivo);return;
  }
}
function ruotaCentro(t){
  if(!valida(t,true))return;
  const uscente=t.players.filter(p=>disponibile(p)&&p!==ctrl&&p!==ball.holder&&!specialistaBoa(p)&&profondita(p)<E.centro&&Math.abs(p.z)<2.2)
    .sort((a,b)=>Math.abs(a.z)-Math.abs(b.z))[0];
  if(!uscente)return;
  const d=difensoreEntrata(uscente),boa=t.players.find(p=>disponibile(p)&&p!==uscente&&p!==ctrl&&p!==ball.holder&&specialistaBoa(p));
  if(!d||!boa||dist(d,uscente)>1.9||specialita(d)!==6||(d.s?.dif??0)<E.difensoreForte)return;
  const side=boa.z*t.dir<0?-1:1;
  // Il vero centro deve poter prendere un avversario meno capace; non basta il nome del ruolo.
  const debole=difensoreEntrata(boa);if(!debole||(d.s?.dif??0)-(debole.s?.dif??0)<E.divario)return;
  t.rotazioneCentro={uscente,boa,side,t0:game.time,possT:game.possT};t.entrataDopo=game.time+ENTRATA.ogni;
  scambia(t,uscente,boa);
}
export function aggiornaEntrate(t){
  posti(t);
  const chiamata=chiamataAttuale(t);
  const a=t.entrataAzione,r=t.rotazioneCentro;
  if(game.possTeam!==t||!pari(t)){
    if(a?.entrante.cut?.coordinata)a.entrante.cut=null;
    t.entrataAzione=null;t.rotazioneCentro=null;t.preparaEntrata=null;return;
  }
  if(a){
    if(a.possT!==game.possT||!disponibile(a.entrante)||game.time-a.t0>E.durata||!a.entrante.cut&&ball.holder!==a.entrante){t.entrataAzione=null;if(a.possT===game.possT&&!restaDentro(t,a)&&automatico(t))riordinaPosti(t);return;}
    if(a.mosse?.some(m=>m.bloccato&&m.p!==ball.holder)||a.mosse?.every(m=>m.arrivo!=null&&game.time-m.arrivo>(a.durata??TAPPE_SCHEMI.durata))){
      if(a.entrante.cut?.coordinata)a.entrante.cut=null;
      t.entrataAzione=null;if(!restaDentro(t,a))riordinaPosti(t);return;
    }
    if(a.entrante.cut){a.entrante.cut.guarda=ball.holder?.team===t?ball.holder:a.appoggio;}
    if(a.ala!==a.entrante&&disponibile(a.ala)){
      const d=difensoreEntrata(a.ala),e=a.entrante;
      // La salita dell'ala risponde alla chiusura reale del suo difensore sul taglio.
      if(d&&profondita(e)<5&&dist(d,e)<E.stringe&&dist(d,a.ala)>1.5)a.allargata=true;
    }
    return;
  }
  if(r){if(r.possT!==game.possT||game.time-r.t0>E.durata||!disponibile(r.uscente)||!disponibile(r.boa))t.rotazioneCentro=null;return;}
  if(t.preparaEntrata&&game.time<t.preparaEntrata.fino)return;
  if(chiamata)return;
  if(!valida(t,true)||!ball.holder||ball.holder.team!==t||ball.holder.isGK||profondita(ball.holder)>E.attacco)return;
  // v1.16 (Ale 9/12: «alla fine della transizione tutti i giocatori devono essere nella loro posizione»): durante la transizione
  // (ia.js contropiede, che ora finisce con la squadra schierata) niente entrate né rotazioni del centro; prima partivano appena la
  // palla era vicina e l'ala lasciava i 2 metri per salire nel posto del tagliante
  if(t.contro)return;
  ruotaCentro(t);if(!t.rotazioneCentro&&automatico(t))mezzaEntrata(t);
}
// Il punto di arresto si ferma fuori dai 2 m; dentro solo dietro la linea della palla.
export function limiteAreaEntrata(p,x,z){
  const t=p.team,gx=goalX(t),d=(gx-x)*t.dir;
  if(Math.abs(z)<3.58&&d<2.12){
    const b=ball.holder?.team===t?ball.holder:ball;
    const bd=(gx-b.x)*t.dir;
    return {x:gx-t.dir*Math.max(d,Math.min(2.12,bd+0.15)),z};
  }
  return {x,z};
}
// v1.28 Uscita del centro: il centroboa che esce è un'esca (Ale: «servi chi entra al centro»); non si serve finché non è arrivato.
export function uscitaInCorso(m){
  const a=m.team.entrataAzione;
  return !!a&&a.uscente===m&&a.possT===game.possT&&a.mosse.find(q=>q.p===m).arrivo==null;
}
// v1.30 (SPAZI): chi fa lo schema in corso (entrata, uscita del centro, taglio dell'ala, chiamata, falso centro) può avvicinarsi ai
// compagni; gli altri tengono le distanze (ia.js spaziaAttacco).
export function inSchema(p){
  const t=p.team,a=t.entrataAzione,c=chiamataAttuale(t),r=t.rotazioneCentro;
  if(a&&a.possT===game.possT&&game.time-a.t0<E.durata&&(p===a.entrante||p===a.appoggio||a.mosse?.some(m=>m.p===p)))return true;
  if(c&&(p===c.p||p===c.m||p===c.copertura))return true;
  return !!r&&r.possT===game.possT&&(p===r.uscente||p===r.boa);
}
export function targetEntrata(p){
  const t=p.team,a=t.entrataAzione,c=p.cut,r=t.rotazioneCentro,gx=goalX(t);
  const prepara=chiamataAttuale(t);
  if(prepara?.tipo==='P'){
    if(p===prepara.m)return {...prepara.punto,sprint:true,deciso:true};
    if(p===prepara.p)return {...prepara.partenza};
    if(p===prepara.copertura)return {x:gx-t.dir*8.4,z:0,sprint:true,deciso:true};
  }
  const mossa=a&&game.time-a.t0<E.durata&&p!==ball.holder?a.mosse?.find(m=>m.p===p):null;
  if(mossa){
    const q=tappaAttuale(mossa,game.time);
    if(mossa.arrivo!=null&&c?.coordinata&&c.phase===0){c.phase=1;c.t1=game.time;}
    const g=a.tipo==='T'?q:giroLargo(p,q);      // l'incrocio delle ali passa già davanti al centroboa (v1.87): più largo arriva tardi
    return {...limiteAreaEntrata(p,g.x,g.z),sprint:q.corre,deciso:q.corre};
  }
  if(c?.coordinata){
    if(game.time-c.t0>E.durata){p.cut=null;return null;}
    let x=c.x,z=c.z;
    if(c.tratto===0){x=gx-t.dir*E.diagonale;z=Math.sign(c.z)*E.corridoio;
      if(Math.hypot(x-p.x,z-p.z)<1){c.tratto=1;x=c.x;z=c.z;}}
    if(Math.hypot(c.x-p.x,c.z-p.z)<.65){c.phase=1;c.t1??=game.time;}
    return {...limiteAreaEntrata(p,x,z),sprint:c.phase===0,deciso:c.phase===0};
  }
  if(a&&game.time-a.t0<E.durata){
    // Il secondo uomo sui due metri lascia la corsia del taglio: non aspetta
    // l'entrante nello stesso fazzoletto. È un obiettivo di nuoto, non un riordino.
    if(p===centroAttacco(t)&&p!==a.entrante&&p!==a.appoggio&&p!==ball.holder&&a.tipo!=='D')
      return {...limiteAreaEntrata(p,gx-t.dir*2.7,-a.side*M.spazioCentro*t.dir),deciso:true};
    if(p===a.ala&&p!==a.entrante){
      const d=a.allargata?E.alaSale:4.7,z=a.side*(a.allargata?3.6:5.5)*t.dir;
      return {x:gx-t.dir*d,z,sprint:Math.hypot(gx-t.dir*d-p.x,z-p.z)>1.6};
    }
    if('ABC'.includes(a.tipo)&&p===a.esterno&&p!==a.entrante&&p!==a.appoggio)return {x:gx-t.dir*7.4,z:0,sprint:false};
    if(p===a.entrante&&ball.holder===p)return {x:p.x,z:p.z};
  }
  if(r){
    if(p===r.uscente)return {x:gx-t.dir*3.2,z:r.side*5.5*t.dir,sprint:true};
    if(p===r.boa){
      // Si libera il corridoio prima di subentrare: niente due corpi sullo stesso posto.
      const libero=Math.abs(r.uscente.z)>2.5;
      return libero?{x:gx-t.dir*2.7,z:0,sprint:true}:{x:p.x,z:p.z};
    }
  }
  return null;
}
export function destinatarioEntrata(p,passabile){
  const a=p.team.entrataAzione;if(!a||a.possT!==game.possT||game.time-a.t0>E.durata)return null;
  if(a.sbocchi)for(const {p:m,k} of a.sbocchi)
    if(m!==p&&disponibile(m)&&a.mosse.find(q=>q.p===m).k>=k&&passabile(p,m,false))return m;
  // Uno scarico per evitare il pressing non cancella lo sbocco. La geometria
  // della nuova linea si rivaluta dal portatore attuale, senza passaggi imposti.
  if(!a.sbocchi&&a.entrante!==p&&a.entrante.cut&&passabile(p,a.entrante,true))return a.entrante;
  if(a.allargata&&disponibile(a.ala)&&a.ala!==p&&a.ala!==a.entrante&&profondita(a.ala)>2.8&&Math.abs(a.ala.z)<4.15&&passabile(p,a.ala,false))return a.ala;
  return null;
}
export function attesaEntrata(p){
  const c=chiamataAttuale(p.team);
  if(c?.tipo==='P'&&c.automatica&&ball.holder===p&&!p.freeThrow&&Math.min(game.shot,game.clock)>4.5)return true;
  const a=p.team.entrataAzione;
  return !!a&&a.appoggio===p&&a.entrante.cut&&game.time-a.t0<E.attesaAppoggio&&
    Math.min(game.shot,game.clock)>4.5&&!p.freeThrow;
}
export function ricezioneAla(p){
  const a=p.team.entrataAzione;return !!a&&a.allargata&&a.ala===p&&p.daChi?.team===p.team&&p.ricevutoT>=a.t0&&
    p.ricevutoPassaggio&&game.time-(p.ricevutoT??-9)<ENTRATA.tiro;
}
