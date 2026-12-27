// SMARCAMENTO CON IL CONTROMOVIMENTO (v1.83, manuale FIN 3.2.1; documento di Litvak: contro il pressing ci si stacca al momento giusto e non
// si aspetta la palla fermi). Contro pressing e difesa a uomo il compagno vicino a chi ha la palla, se è marcato stretto, parte verso la
// porta e il suo marcatore lo segue; poi torna fuori di scatto e riceve con spazio. Uno alla volta, una volta per ogni possessore.
// Il difensore ha i suoi tempi di sempre (MARCATURA.reazione): nessun vantaggio aggiunto. SMARCAMENTO in taratura.js.
import { centroAttacco, postoAttacco } from './entrate.js';
import { manUp, paritaPiena } from './ia.js';
import { viciniPerimetro } from './schemi.js';
import { ball, ctrl, game, goalX, other } from './stato.js';
import { SMARCAMENTO as S } from './taratura.js';
import { clamp, dist, HW } from './costanti.js';
import { scivoloPrecede } from './scivolo-fianco.js';

const marcatore=m=>{ let d=99;for(const o of other(m.team).players)if(!o.excluded&&!o.isGK)d=Math.min(d,dist(o,m));return d; };
function valido(t){
  const h=ball.holder,o=other(t);
  return game.state==='play'&&game.possTeam===t&&(o.defPlay===2||o.defPlay===0)&&!t.contro&&!t.entrataAzione&&!t.blocco&&!t.rotazioneCentro&&!manUp(t)&&paritaPiena(t)&&
    (ball.state==='held'&&h?.team===t&&!h.isGK&&!h.freeThrow&&h!==centroAttacco(t)&&Math.abs(goalX(t)-h.x)<S.palla||ball.state==='flight'&&ball.kind==='pass'&&ball.target===t.smarca?.p);
}
function scegli(t){
  const h=ball.holder,da=h.daChi,posto=postoAttacco(h);
  return t.players.filter(m=>m!==h&&m!==ctrl&&!m.isGK&&!m.excluded&&!m.uscendo&&!m.cut&&m!==centroAttacco(t)&&viciniPerimetro(posto,postoAttacco(m),false)&&
    dist(m,h)<S.lontano&&(goalX(t)-m.x)*t.dir>S.dentro&&marcatore(m)<S.stretto).sort((a,b)=>(a===da)-(b===da)||dist(a,h)-dist(b,h))[0]||null;
}
export function aggiornaSmarcamento(t){
  const s=t.smarca;
  if(!valido(t)){ if(s)s.fine=true;return; }
  const h=ball.holder;if(!h)return;
  if(s&&!s.fine&&s.h===h&&s.possT===game.possT){ if(game.time-s.t0>S.dentroT+S.fuoriT)s.fine=true;return; }
  if(s?.h===h&&s.ricevuta===h.ricevutoT||ball.holdTime<S.attesa||ball.holdTime>S.oltre)return;
  const p=!scivoloPrecede(t)&&scegli(t);if(!p)return;      // v2.13: uno alla volta, non mentre un compagno scivola di fianco
  t.smarca={p,h,ricevuta:h.ricevutoT,possT:game.possT,t0:game.time,x:p.x,z:p.z,fine:false};
}
// 0 = no, 1 = va verso la porta (non si serve), 2 = torna fuori (è il momento del passaggio)
export function faseSmarcamento(p){
  const s=p.team.smarca;
  return !s||s.p!==p||s.fine||s.possT!==game.possT?0:game.time-s.t0<S.dentroT?1:2;
}
export function targetSmarcamento(p){
  const f=faseSmarcamento(p);if(!f)return null;
  const s=p.team.smarca,gx=goalX(p.team),dx=gx-s.x,dz=-s.z,l=Math.hypot(dx,dz)||1,k=f===1?S.passo:-S.fuori;
  return { x:s.x+dx/l*k, z:clamp(s.z+dz/l*k,-HW+.5,HW-.5), sprint:true, deciso:true };
}
