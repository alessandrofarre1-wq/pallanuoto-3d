// GIRO CON LA PALLA, DISEGNO (v2.03, video di Ale del 26/12; il gioco decide chi lo fa in giro-ricezione.js). Chi nuota e riceve alla mano da dietro gira su
// sé stesso tutta la figura: verso la palla mentre arriva (la prende davanti a sé, come nel primo video), poi avanti dalla stessa parte finché è di nuovo
// rivolto dove va il gioco: in tutto un giro intero. Va per prima la testa, poi le spalle; bacino e gambe vengono dietro (la piega del busto e le gambe che
// restano indietro le fanno già pose.js, alza-video.js e arti-lisci.js quando la figura gira). Il fronte del gioco non cambia: p.fx, p.fz e p.ballW restano
// quelli del gioco, la palla disegnata sta sulla mano disegnata. Solo disegno.
import { ball, game } from '../stato.js';
import { GIRO_RICEZIONE } from '../taratura.js';
// va, gira: rad al secondo al massimo verso la palla e, presa la palla, per finire il giro (nel video il mezzo giro prima della presa dura 0,5 s, quello dopo
// 0,2-0,3 s; qui più piano, niente avvitamento); spinta: rad/s² con cui parte e cambia velocità; frena: 1/s, quanto rallenta arrivando; prosegue: rad già
// girati alla presa oltre i quali finisce il giro dalla stessa parte, sotto torna indietro per la strada corta; oltre: rad al massimo verso la palla;
// testa: rad di cui la testa precede il corpo; finito: rad e rad/s sotto cui il giro è finito; anticipo: parte di «va» su cui si conta per l'arrivo.
export const GIRO_PRESA_VISTA=Object.freeze({ va:6.5, gira:8, spinta:50, frena:12, prosegue:1.6, oltre:3.6, testa:1.1, finito:[0.006,0.3], anticipo:0.8 });
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), angolo=a=>Math.atan2(Math.sin(a),Math.cos(a)), DUE_PI=2*Math.PI;
// da che parte sta la palla rispetto al corpo disegnato senza il giro (rad, positivo verso la sua destra, come versoLocale di pose.js)
const versoPalla=p=>{ const dx=ball.x-p.x, dz=ball.z-p.z; return Math.atan2(-dx*p.fz+dz*p.fx,dx*p.fx+dz*p.fz)+(p.giroV?.d||0); };
// Di quanto è girata la figura in più rispetto al gioco (rad attorno alla verticale, da sommare a R.g.rotation.y). daCapo: corpo nuovo o partita che ricomincia.
export function giroPresaVista(p,dt,daCapo){
  const G=p.giroPresa, V=GIRO_PRESA_VISTA; let s=p.giroPV;
  if(daCapo){ p.giroPV=null; return 0; }
  // a gioco fermo resta com'è; un fotogramma lento non cancella il giro a metà (il corpo scattava fino a mezzo giro): conta al massimo per un decimo di secondo
  if(!(dt>0)) return s?s.g:0;
  dt=Math.min(dt,0.1);
  if(!s){ if(!G||G.fino!==null||G.annullato) return 0; s=p.giroPV={ g:0, v:0, dir:-G.verso, meta:null, fase:'va', t0:G.t0, testa:0 }; }
  const suo=G&&G.t0===s.t0&&!G.annullato;
  if(s.fase==='va'){
    // lancio lungo: finché nuota ancora disteso (il gioco lo alza «prima» secondi prima dell'arrivo) non comincia a girarsi
    if(suo&&G.fino===null&&s.meta===null&&G.arrivo-game.time>GIRO_RICEZIONE.prima) return 0;
    if(suo&&G.fino===null){      // la palla arriva: gira verso di lei, sempre dalla parte decisa al lancio
      let m=-versoPalla(p);
      // negli ultimi centesimi la palla va alla mano, di lato al corpo, e la sua direzione torna un poco indietro: il corpo non la segue, il giro va solo avanti
      if(s.meta===null){ if(m*s.dir<-0.3) m+=s.dir*DUE_PI; } else { m=s.meta+angolo(m-s.meta); if((m-s.meta)*s.dir<0) m=s.meta; }
      s.meta=clamp(m,-V.oltre,V.oltre);
    } else { s.fase=suo&&Math.abs(s.g)>=V.prosegue||Math.abs(s.g)>Math.PI?'gira':'torna'; s.meta=s.fase==='gira'?s.dir*DUE_PI:0; }      // presa (o persa): finisce il giro o torna indietro
  }
  // la velocità voluta scende arrivando: prima come una frenata costante (metà della spinta), in fondo in proporzione a quanto manca; così non passa oltre.
  // a passi di due centesimi al massimo: con un fotogramma lento, in un passo solo, il giro passava oltre e tornava indietro
  for(let resta=dt;resta>1e-6;){
    const h=Math.min(resta,0.02), e=s.meta-s.g, max=s.fase==='va'?V.va:V.gira, voluta=Math.sign(e)*Math.min(max,V.frena*Math.abs(e),Math.sqrt(V.spinta*Math.abs(e)));
    s.v+=clamp(voluta-s.v,-V.spinta*h,V.spinta*h); s.g+=s.v*h; resta-=h;
  }
  // la testa precede il corpo: guarda la palla che arriva, poi dove va
  s.testa=clamp(s.meta-s.g,-V.testa,V.testa);
  if(s.fase!=='va'&&Math.abs(s.meta-s.g)<V.finito[0]&&Math.abs(s.v)<V.finito[1]){ p.giroPV=null; return 0; }      // un giro intero è la stessa posa di nessun giro
  return s.g;
}
// quanto mancherà al corpo per essere rivolto alla palla quando arriva (rad, come versoLocale): la presa del video si gira solo di questo, il resto lo fa il giro
export function restoGiroAllArrivo(p,manca){
  const s=p.giroPV; if(!s||s.fase!=='va'||s.meta===null) return null;
  const e=s.meta-s.g, fatto=GIRO_PRESA_VISTA.va*GIRO_PRESA_VISTA.anticipo*Math.max(0,manca);
  return -Math.sign(e)*Math.max(0,Math.abs(e)-fatto);
}
// di quanto la testa gira rispetto al corpo durante il giro (rad attorno alla verticale), o null se non sta girando
export const testaGiroPresa=p=>p.giroPV?p.giroPV.testa:null;
