// Coordinate in metri della vasca reale. I gruppi si preparano nella propria metà;
// il corridoio positivo è il bordo libero, di fronte alle panchine e alla tribuna.
import { HL } from '../costanti.js';
import { posizioneBordo } from './pregara-bordo.js';
import { passoDelSaluto } from './pregara-cinque.js';
export { sincronizzaCinque } from './pregara-cinque.js';

const tau = Math.PI * 2;
const bordo = 12.5;
export const limita = v => Math.max(0, Math.min(1, v));
export const dolce = v => { const k = limita(v); return k * k * (3 - 2 * k); };
const mix = (a,b,u) => a+(b-a)*u;
const orienta = (p,dx,dz) => { const l=Math.hypot(dx,dz)||1; p.fx=dx/l; p.fz=dz/l; };
export function preparaFiguranti(t) {
  const titolari=t.players.filter(p=>p.scheda);
  const schede=[...titolari.map(p=>p.scheda),...(t.rosa||[]).filter(g=>!titolari.some(p=>p.scheda===g))];
  const capitano=schede.find(g=>g.capitano)||schede.reduce((a,b)=>a.ovr>=b.ovr?a:b,schede[0]);
  let giro=0;
  return schede.map((g,i)=>({scheda:g,titolare:titolari[i]||null,team:t,i,n:schede.length,
    capitano:g===capitano,postoCerchio:g===capitano?-1:giro++,uid:100+t.idx*32+i,isGK:g.ruolo===0,
    mano:g.mano||'D',st:{sht:.85},stamina:1,comparsa:true,phase:i*2.39+t.idx,fx:t.dir,fz:0,z:0,x:0}));
}
function fila(p) { return -p.team.dir*(.8+p.i*.90); }
function cerchio(p) {
  const x=-p.team.dir*(HL-2.7), z=0;
  if(p.capitano)return [x,z];
  const a=tau*p.postoCerchio/(p.n-1)+p.team.idx*.24;
  const r=Math.max(1.65,(p.n-1)*.86/tau);
  return [x+r*Math.cos(a),z+r*Math.sin(a)];
}
// Stazioni distinte. Portiere e tiratore lavorano sulla propria porta; la fascia
// vicina è riservata ai passaggi e le corsie lontane agli scatti paralleli.
export function stazione(p,tempo) {
  const s=-p.team.dir, i=p.i;
  if(i===0)return [s*(HL-.35),.24*Math.sin(tempo*1.1),'portiere'];
  if(i===1)return [s*6.4,-.7,'tiro'];
  if(i===2||i===3)return [s*(i===2?3.1:7.9),i===2?5:6.5,'passaggio'];
  if(i===4||i===5||i===8||i===9){
    const corsia=[4,5,8,9].indexOf(i), a=tempo*.60+corsia*.84, z=-3.1-corsia*1.46;
    return [s*(6.4+3.45*Math.sin(a)),z+.37*Math.cos(a),'scatto'];
  }
  if(i===6||i===7)return [s*(i===6?3.6:8.7),i===6?9:9.55,'passaggio'];
  return [s*(3.25+(i-10)*1.78),1.85+1.05*Math.cos(i),'attesa'];
}
const postoPresentazione=(p)=>[fila(p),bordo+.67+p.team.idx*.89];
export function posizionaPregara(p,fase,u,t){
  const verso=p.team.dir,lato=-verso, onda=Math.sin(t*2.6+p.uid)*.025;
  const [xFila,zFila]=postoPresentazione(p);
  p.distanzaPassi=null;p.tiene=false;p.conduce=false;p.gesto='fermo';p.secco=true;p.pesoCinque=0;p.incontro=p.cinque=p.cinqueCambio=null;p.tuffo=null;p.uscita=null;p.act=null;p.oriz=0;
  p.x=xFila;p.z=zFila;p.quota=.31;p.visibile=true;p.vx=p.vz=0;p.fx=0;p.fz=-1;
  const ritardo=(p.i%5)*.069+p.team.idx*.035;
  if(fase==='tribuna'){p.visibile=false;return;}
  if(fase==='ingresso'){
    const arriva=dolce(u);p.x=xFila+lato*(1-arriva)*5.35;p.z=bordo+.85;
    p.gesto='cammina';p.distanzaPassi=5.35*arriva;p.passata=Math.min(1,5.6*u*(1-u));orienta(p,verso,0);
  }else if(fase==='secco'){
    p.z=bordo+.85;p.gesto=['spalle','ginocchia','torsione'][p.i%3];orienta(p,.18*verso,-1);
  }else if(fase==='tuffo'||fase==='rientro'){
    const x=fase==='rientro'?xFila+verso*(1.60+(p.n-1)*.90):xFila;
    posizioneBordo(p,fase,u,x);
  }else if(fase==='acqua'){
    const sec=u*12,[x,z,ruolo]=stazione(p,sec);p.x=x;p.z=z;p.quota=onda;p.secco=false;p.gesto=ruolo;
    if(ruolo==='scatto'){
      const a=sec*.60+[4,5,8,9].indexOf(p.i)*.84;orienta(p,lato*2.07*Math.cos(a),-.222*Math.sin(a));
      p.oriz=.88;p.conduce=p.i===4;p.vx=2*p.fx;p.vz=2*p.fz;
    }else if(ruolo==='passaggio'){
      const da=p.i===2||p.i===6;const gemello={...p,i:p.i+(da?1:-1)};const [dx,dz]=stazione(gemello,sec);orienta(p,dx-x,dz-z);
    }else orienta(p,ruolo==='portiere'?verso:lato,ruolo==='attesa'?-.3:0);
  }else if(fase==='uscita'){
    posizioneBordo(p,fase,u,xFila);
  }else if(fase==='presentazione'){
    const chiamata=2*u-p.team.idx,attesa=.12+((p.i*7+2)%13)*.045;
    p.gesto='saluto';p.saluto=dolce((chiamata-attesa)/.21)*(1-dolce((chiamata-attesa-.30)/.24));
    p.z=mix(bordo+.66,zFila,dolce(u/.2));orienta(p,.11*verso,1);
  }else if(fase==='cinque'){
    passoDelSaluto(p,u,xFila);
  }else if(fase==='cerchio'||fase==='linea'){
    const [cx,cz]=cerchio(p);p.x=cx;p.z=cz;p.quota=onda;p.secco=false;
    const versoCentro=p.capitano?[verso,.38*Math.sin(t*.8)]:[-verso*(HL-2.7)-cx,-cz];
    orienta(p,...versoCentro);p.gesto=p.capitano?'capitano':'cerchio';
    if(fase==='linea'){
      const k=dolce((u-ritardo*.28)/.76), meta=p.titolare||{x:lato*(HL+1.55),z:-bordo+.50};
      p.x=k===1?meta.x:mix(cx,meta.x,k);p.z=k===1?meta.z:mix(cz,meta.z,k);p.oriz=.92*Math.sin(Math.PI*k);p.gesto='nuoto';
      const dx=meta.x-cx,dz=meta.z-cz, punta=dolce((u-.65)/.29);
      orienta(p,mix(dx,verso*Math.max(1,Math.hypot(dx,dz)),punta),dz*(1-punta));
      // Il secondo campo totale mostra i sette già schierati. Le riserve
      // hanno lasciato il cerchio verso le panchine sul lato negativo di z.
      if(!p.titolare&&u>=.72)p.visibile=false;
    }
  }
}

export function preparaScambi(squadre,secondi){
  const scambi=[];
  for(const gruppo of squadre){
    const lato=gruppo[0].team.idx;
    for(const [a,b,tiro,offset] of [[2,3,false,.33],[6,7,false,1.43],[1,0,true,.08]]){
      if(!gruppo[b]||!gruppo[a])continue;
      const periodo=tiro?2.10:1.75, tempo=secondi+offset+lato*.73, numero=Math.floor(tempo/periodo),
        u=tempo-numero*periodo,da=gruppo[numero%2===0?a:b],aChi=gruppo[numero%2===0?b:a];
      const inPorta=tiro&&da.i===1,partenza=.62,arrivo=partenza+(inPorta?.55:.78);
      if(u<partenza+.26){
        if(da.ciclo!==numero||!da.esecuzione){da.ciclo=numero;da.esecuzione={kind:inPorta?'shot':'pass',wind:.47,frusta:.15,power:.76,aim:[aChi.x,aChi.z]};}
        da.act=da.esecuzione;da.act.t=u;da.act.done=u>=partenza;
      }
      da.tiene=u<=partenza;aChi.tiene=u>=arrivo;
      aChi.riceve=dolce((u-partenza+.06)/.32)*(1-dolce((u-arrivo-.09)/.34));
      aChi.direzioneRicezione=aChi.isGK?(aChi.mano==='S'?-1:1):0;
      scambi.push({da,aChi,numero,volo:limita((u-partenza)/(arrivo-partenza)),inPorta});
    }
  }
  return scambi;
}
