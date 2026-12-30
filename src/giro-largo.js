// GIRO LARGO (v2.72, Ale 30/12: «nelle entrate gli uomini tra di loro si scontrano e si crea un ammasso di corpi»; GIRO_LARGO in taratura.js).
// Negli schemi chi attraversa davanti alla porta nuotava dritto in mezzo al centroboa e al suo marcatore, fermi a lottare: quattro o cinque
// corpi nello stesso punto anche per tre secondi. Ora passa attorno a loro, dalla parte lontana dalla porta. Cambia solo la strada.
import { centroAttacco, difensoreEntrata } from './entrate.js';
import { GIRO_LARGO as G } from './taratura.js';

// q = dove vuole andare p. Restituisce il punto verso cui nuotare adesso.
export function giroLargo(p,q){
  const t=p.team,c=centroAttacco(t);if(!c||c===p||c.excluded||c.uscendo||t.entrataAzione?.mosse?.some(m=>m.p===c))return q;
  const d=difensoreEntrata(c),lotta=d&&Math.hypot(d.x-c.x,d.z-c.z)<G.insieme;
  const mx=lotta?(c.x+d.x)/2:c.x,mz=lotta?(c.z+d.z)/2:c.z,R=G.largo+(lotta?Math.hypot(d.x-c.x,d.z-c.z)/2:0);
  const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l<.3)return q;
  const ux=dx/l,uz=dz/l,lungo=(mx-p.x)*ux+(mz-p.z)*uz;
  // già passato, oppure arriva prima: strada libera
  if(lungo<=.1||lungo>=l+R*.5||Math.hypot(q.x-mx,q.z-mz)<R)return q;
  const px=p.x+ux*lungo,pz=p.z+uz*lungo;if(Math.hypot(px-mx,pz-mz)>=R)return q;
  // la perpendicolare alla strada, dalla parte lontana dalla porta; chi va quasi dritto verso la porta passa dal lato dove è già
  const s=Math.abs(uz)<.5?((px-mx)*-uz+(pz-mz)*ux>=0?1:-1):-uz*t.dir<=0?1:-1;
  return {...q,x:mx-uz*s*R*1.05,z:mz+ux*s*R*1.05};
}
