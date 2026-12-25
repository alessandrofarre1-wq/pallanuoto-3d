// PASSAGGIO IN ACQUA (v1.82, Ale: «attualmente i passaggi avvengono sempre con il passaggio alla mano del compagno. Ma nella pallanuoto esiste
// anche il passaggio in acqua in tre situazioni»): 1) nell'impostazione dell'attacco, quando il ritmo è tranquillo, ma non sempre; 2) al
// centroboa; 3) in controfuga, davanti a chi ha un vantaggio, né vicino al portiere né troppo lunga. Numeri in taratura.js (ACQUA).
// La palla cade sull'acqua, scivola rallentando e la si prende da lì, non più in volo. Finché qualcuno non la prende resta un passaggio
// (ball.state 'flight', ball.sullAcqua): chi la aspetta le va incontro, ma dopo che ha toccato l'acqua la può prendere chi arriva prima.
import { dist, rnd } from './costanti.js';
import { manUp } from './ia.js';
import { ball, game, goalX, other } from './stato.js';
import { ACQUA, PASSAGGI, SCATTO, STANCO, USCITA_COMANDO } from './taratura.js';
import { laneClear, openness } from './tiri.js';

// a che velocità nuota chi scatta (stessi numeri di movePlayer in fisica.js)
export const scatto=p=>1.566*SCATTO*(0.82+((p.s?.vel??70)-40)/59*0.36)*(STANCO+(1-STANCO)*(p.stamina??1));
export const velocitaAcqua=p=>ACQUA.velocita[0]+ACQUA.velocita[1]*p.st.pas;
const velocitaLancio=p=>ACQUA.lancio[0]+ACQUA.lancio[1]*p.st.pas;

// v1.91: il portiere di Ale esce quando lo manda lui (uscita-portiere.js); il computer lì rischia di più, ma se lo vede già fuori non lancia
export const portiereAComando=t=>!!t?.human&&!game.autoplay;
const uscito=o=>!!o.team.uscita&&game.time-o.team.uscita.t0>USCITA_COMANDO.vede;

// 1) IMPOSTAZIONE: ad attacco schierato, con tempo e senza nessuno addosso a chi passa, la palla può arrivare sull'acqua davanti al compagno.
// Mai di prima intenzione, mai con un avversario vicino alla linea, mai a chi può tirare subito (vuole la palla in mano) e, per il computer,
// non sempre
export function impostazioneCalma(p,m){
  const A=ACQUA.calma, t=p.team, d=dist(p,m), gx=goalX(t);
  if(p.isGK||m.isGK||manUp(t)||p.freeThrow||p.pressatoUntil>game.time||m.cut||p.cut||t.contro||game.penalty) return false;
  if(Math.min(game.shot,game.clock)<A.tempo||d<A.metri[0]||d>A.metri[1]||Math.abs(gx-p.x)>A.schierato||openness(p)<(t.human&&!game.autoplay?A.chiPassaUomo:A.chiPassa)) return false;
  if(ball.holdTime<A.tenuta||Math.hypot(m.vx,m.vz)>A.fermo||!laneClear(p,m.x,m.z,t,PASSAGGI.corridoio)) return false;
  const libero=openness(m);
  return libero>=A.riceve&&(!t.human||game.autoplay||libero<A.puoTirare||Math.hypot(gx-m.x,m.z)>A.tiro);
}
// 3) CONTROFUGA: il punto d'acqua davanti a chi nuota verso la porta dove lui arriva prima di tutti, portiere compreso. Il più avanti
// possibile, ma la palla non deve né aspettarlo a lungo né finire in mano al portiere. null = niente vantaggio, si passa alla mano
export function puntoInCorsa(p,m){
  const C=ACQUA.corsa, t=m.team, gx=goalX(t), dm=(gx-m.x)*t.dir;
  if(m.isGK||m.excluded||m.uscendo||m.cut||manUp(t)||p.freeThrow&&dist(p,m)<C.minimo||dm<C.porta+1||m.vx*t.dir<C.nuota) return null;
  if((gx-p.x)*t.dir<dm-C.dietro||dist(p,m)>C.lungo||dist(p,m)<C.minimo||game.time-(game.possT||0)>C.eta) return null;
  // il vantaggio: nessun difensore fra lui e la porta (portiere escluso)
  const strada=o=>{ const u=((o.x-m.x)*(gx-m.x)-(o.z-m.z)*m.z)/(dm*dm+m.z*m.z); return u>0.03&&Math.hypot(m.x+(gx-m.x)*u-o.x,m.z*(1-u)-o.z)<C.strada; };
  if(other(t).players.some(o=>!o.isGK&&!o.excluded&&strada(o))) return null;
  const ax=gx-t.dir*3-m.x, az=m.z*C.stringe-m.z, l=Math.hypot(ax,az)||1, ux=ax/l, uz=az/l, vm=scatto(m), vp=velocitaLancio(p);
  for(let L=C.avanti;L>=C.poco;L-=0.4){
    const x=m.x+ux*L, z=m.z+uz*L; if((gx-x)*t.dir<C.porta) continue;
    const lungo=Math.hypot(x-p.x,z-p.z)||1, volo=lungo/vp, arrivo=L/vm;
    if(arrivo-volo>C.attesa) continue;                         // troppo lunga: la palla resterebbe ferma ad aspettarlo
    if(arrivo<volo-0.1) break;                                 // da qui in giù lui sarebbe già passato
    const primo=other(t).players.every(o=>{
      if(o.excluded||game.time<o.stunUntil) return true;
      const da=Math.hypot(o.x-x,o.z-z);
      // quando la palla scende, chi insegue non deve averla a portata di braccio: contano gli ultimi «discesa» m del volo
      if(!o.isGK){
        const fa=Math.min(1,scatto(o)*volo/(da||1)), ox=o.x+(x-o.x)*fa, oz=o.z+(z-o.z)*fa, dx=(p.x-x)/lungo, dz=(p.z-z)/lungo;
        const u=Math.max(0,Math.min(C.discesa,(ox-x)*dx+(oz-z)*dz)); if(Math.hypot(x+dx*u-ox,z+dz*u-oz)<C.corpo) return false;
      }
      return o.isGK ? Math.max(0,da-C.braccia)/scatto(o)+(uscito(o)?0:C.legge)>arrivo+C.margineGK-(portiereAComando(o.team)&&!uscito(o)?USCITA_COMANDO.rischio:0) : Math.max(0,da-0.5)/scatto(o)+0.15>arrivo+C.margine;
    });
    if(primo) return { x, z, volo, L };
  }
  return null;
}
// il computer: il compagno più avanti a cui conviene lanciarla in acqua
export function chiLanciareInAcqua(p){
  const t=p.team, gx=goalX(t), dp=(gx-p.x)*t.dir; let best=null, bs=1e9;
  for(const m of t.players){ if(m===p||(gx-m.x)*t.dir>dp-ACQUA.corsa.avantiDi) continue;
    const q=puntoInCorsa(p,m); if(!q) continue;
    const s=Math.hypot(gx-q.x,q.z)+0.1*dist(p,m); if(s<bs){ bs=s; best=m; } }
  return best;
}
// Come parte il passaggio: null = alla mano (tiri.js). modo 'calma' o 'corsa'; x, z = dove lo prende chi riceve; cade «scivola» m prima,
// dalla parte di chi passa, e l'ultimo tratto lo fa sull'acqua
export function sceltaInAcqua(p,m){
  const q=puntoInCorsa(p,m);
  if(q) return { modo:'corsa', x:q.x, z:q.z, scivola:ACQUA.corsa.scivola, v:velocitaLancio(p) };
  if(!impostazioneCalma(p,m)||(!p.team.human||game.autoplay)&&rnd()>ACQUA.calma.volte) return null;
  return { modo:'calma', x:m.x+m.vx*0.6, z:m.z+m.vz*0.6, scivola:ACQUA.calma.scivola, v:velocitaAcqua(p) };
}
// palla di un passaggio già arrivata sull'acqua: la può prendere chiunque
export const sullAcqua=()=>ball.state==='flight'&&ball.kind==='pass'&&!!ball.sullAcqua?.toccata;
// dove andare a prenderla: il punto previsto finché è in aria, poi la palla stessa, poco più avanti nella sua corsa
export function puntoPresaAcqua(){
  const a=ball.sullAcqua; if(!a) return null;
  return a.toccata ? { x:ball.x+ball.vx*0.25, z:ball.z+ball.vz*0.25 } : { x:ball.tx, z:ball.tz };
}
// chi difende la va a prendere solo se ci arriva prima (o insieme) a chi la aspetta; il portiere la legge con un attimo di ritardo
export function anticipaInAcqua(o){
  const a=ball.sullAcqua, m=ball.target; if(!a||!m||ball.state!=='flight'||o.team===m.team||a.modo!=='corsa'&&!a.toccata) return null;
  if(!a.toccata&&ball.flightT<(o.isGK?ACQUA.corsa.legge:0.3)) return null;
  const q=puntoPresaAcqua(), tempo=p=>Math.hypot(p.x-q.x,p.z-q.z)/scatto(p);
  if(o.isGK&&Math.hypot(q.x-goalX(m.team),q.z)>ACQUA.corsa.uscita) return null;
  return tempo(o)<tempo(m)+(o.isGK?0:0.1) ? { x:q.x, z:q.z, sprint:true, deciso:true } : null;
}
