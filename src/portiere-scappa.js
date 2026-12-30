// IL PORTIERE DEL COMPUTER CHE NUOTA E PASSA (v2.64, settimo video del portiere mandato da Ale il 29/12). Quando un avversario gli va addosso e non c'è
// ancora un compagno da servire, prima restava fermo con la palla in mano. Ora la appoggia davanti, nuota per qualche metro verso l'acqua libera, torna
// dritto con le gambe sotto e solo allora passa: nel video la cosa più importante è proprio ritrovare la posizione verticale prima del passaggio.
// Una volta sola per ogni palla che prende. Il gioco decide quando e dove (p.scappaPortiere); il disegno è quello di chi nuota con la palla.
import { clamp } from './costanti.js';
import { ball, game, other, ownGoalX } from './stato.js';
import { NUOTA_PASSA as N } from './taratura.js';

const DIREZIONI=[-90,-65,-40,0,40,65,90].map(g=>g*Math.PI/180);      // 0 = verso la porta avversaria, 90 = di lato, lungo la porta
const inAcqua=q=>!q.excluded&&!q.uscendo;
const piuVicino=(t,x,z)=>Math.min(9,...other(t).players.filter(q=>inAcqua(q)&&!q.isGK).map(q=>Math.hypot(q.x-x,q.z-z)));

// Dove conviene andare: il punto a «strada» m con più acqua attorno, senza passare addosso a nessuno. null se non si guadagna abbastanza spazio.
export function acquaPerScappare(p){
  const t=p.team,og=ownGoalX(t),ora=piuVicino(t,p.x,p.z);let scelto=null,voto=0;
  for(const a of DIREZIONI){
    const ux=Math.cos(a)*t.dir,uz=Math.sin(a),x=og+clamp((p.x+ux*N.strada-og)*t.dir,N.porta[0],N.porta[1])*t.dir,z=clamp(p.z+uz*N.strada,-N.lato,N.lato);
    if(Math.hypot(x-p.x,z-p.z)<N.strada*.7)continue;
    // a metà strada nessuno a meno di «largo»: chi preme sta di solito davanti, non gli si nuota contro
    const passa=piuVicino(t,(p.x+x)/2,(p.z+z)/2),arrivo=piuVicino(t,x,z);
    if(passa<N.largo||arrivo<ora+N.guadagno)continue;
    if(t.players.some(q=>q!==p&&inAcqua(q)&&Math.hypot(q.x-x,q.z-z)<N.compagni))continue;
    const v=arrivo+passa;if(v>voto){voto=v;scelto={x,z};}
  }
  return scelto;
}
// 'nuota' (va verso l'acqua libera), 'torna' (si rimette dritto), null: decide come sempre. p.target è già quello giusto quando non è null.
export function portiereScappa(p){
  const inizio=game.time-ball.holdTime,s=p.scappaPortiere,mia=s&&s.possT===game.possT&&Math.abs(s.inizio-inizio)<.05;
  if(!mia){
    if(game.sfida||p.act&&!p.act.done||ball.holdTime<N.attesa||Math.min(game.shot,game.clock)<N.tempo||piuVicino(p.team,p.x,p.z)>N.vicino)return null;
    const dove=acquaPerScappare(p);if(!dove)return null;
    p.scappaPortiere={possT:game.possT,inizio,t0:game.time,...dove,fineT:null};
  }
  const c=p.scappaPortiere;
  if(c.fineT===null){
    if(Math.hypot(c.x-p.x,c.z-p.z)>N.arrivo&&game.time-c.t0<N.durata){p.target={x:c.x,z:c.z,sprint:true};return 'nuota';}
    c.fineT=game.time;
  }
  if((p.oriz||0)>N.dritto&&game.time-c.fineT<N.torna)return 'torna';
  return null;
}
