import { HL } from '../costanti.js';
import { SEMILARGHEZZA_VASCA as bordo } from './profilo-bordo.js';

const tau=Math.PI*2;
const limita = v=>Math.max(0,Math.min(1,v));
const dolce = v=>{const u=limita(v);return u*u*(3-2*u);};
const mix=(a,b,u)=>a+(b-a)*u;
const campioniAlSecondo=24, inizioRotte=8, fineRotte=15;
export function preparaCerchio(atleti,numeroTitolari,dir){
  if(!atleti.length)return;
  const serrato=atleti[0].team.idx===0;
  // Il gruppo più largo si raduna un metro più avanti per lasciare libera la porta.
  const centroX=-dir*(HL-(serrato?2.75:3.75)), centroZ=2.3*dir;
  const capitano=atleti.find(p=>p.capitano);
  const anello=serrato?[...atleti]:atleti.filter(p=>p!==capitano);
  for(const p of atleti){
    const riserva=p.i-numeroTitolari;
    p.arrivo=p.titolare||{x:-dir*(9.6+(riserva-2.5)*.81),z:-bordo+.36};
    p.rottaCerchio=Math.atan2(p.arrivo.z-centroZ,p.arrivo.x-centroX);
    p.centroCerchioX=centroX;p.centroCerchioZ=centroZ;
  }

  // Vicini nel giro e vicini nelle corsie. I due riti conservano la stessa
  // possibilità di aprirsi, anche quando il capitano è uno dei nuotatori esterni.
  anello.sort((a,b)=>a.rottaCerchio-b.rottaCerchio);
  let mx=0,mz=0;
  anello.forEach((p,i)=>{
    const scarto=p.rottaCerchio-tau*i/anello.length;
    mx+=Math.cos(scarto);mz+=Math.sin(scarto);
  });
  const partenza=Math.atan2(mz,mx);
  const raggio=serrato?Math.max(1.34,anello.length*.90/tau):Math.max(2.44,anello.length*1.30/tau);
  if(!serrato){
    capitano.radialeX=capitano.radialeZ=0;
    capitano.postoX=centroX+.31*dir;
    capitano.postoZ=centroZ-.24*dir;
  }
  anello.forEach((p,i)=>{
    const seme=p.i*2.39+p.team.idx;
    const angolo=partenza+tau*i/anello.length+.38/anello.length*Math.sin(seme);
    const distanza=raggio+.17*Math.sin(seme*1.41+.6);
    p.postoCerchio=i;
    p.radialeX=Math.cos(angolo);
    p.radialeZ=(serrato?.94:.92)*Math.sin(angolo);
    p.postoX=centroX+distanza*p.radialeX;
    p.postoZ=centroZ+distanza*p.radialeZ;
  });
  for(const p of atleti){
    p.guidaCerchioX=capitano.postoX;
    p.guidaCerchioZ=capitano.postoZ;
  }

  // Le traiettorie si preparano una volta per convocazione. Nel punto dove
  // due spalle si incontrerebbero, entrambi allargano il percorso. La correzione
  // del campione precedente dà continuità al lato su cui ciascuno sfila.
  const campioni=(fineRotte-inizioRotte)*campioniAlSecondo+1;
  for(const p of atleti)p.scarti=new Float32Array(2*campioni);
  for(let n=0;n<campioni;n++){
    const sec=inizioRotte+n/campioniAlSecondo;
    for(const p of atleti){
      posaCerchio(p,sec,sec);
      p.rottaX=p.x+.87*(p.scarti[2*n-2]||0);
      p.rottaZ=p.z+.87*(p.scarti[2*n-1]||0);
    }
    for(let iter=0;iter<4;iter++)for(let i=0;i<atleti.length;i++){
      const a=atleti[i];
      for(let j=i+1;j<atleti.length;j++){
        const b=atleti[j];
        const dx=b.rottaX-a.rottaX,dz=b.rottaZ-a.rottaZ,d=Math.hypot(dx,dz);
        if(d>=.72||!a.visibile||!b.visibile)continue;
        const sposta=(.72-d)*.5/Math.max(.0001,d);
        a.rottaX-=dx*sposta;a.rottaZ-=dz*sposta;
        b.rottaX+=dx*sposta;b.rottaZ+=dz*sposta;
      }
    }
    for(const p of atleti){
      p.scarti[n*2]=p.rottaX-p.x;p.scarti[n*2+1]=p.rottaZ-p.z;
    }
  }
}

function gira(da,a,peso){return da+Math.atan2(Math.sin(a-da),Math.cos(a-da))*peso;}

// Nove secondi prima del campo largo, sei per raggiungere la linea. Il tempo
// continua al cambio di camera: un atleta può avere già cominciato la virata.
function posaCerchio(p,sec,t){
  const dir=p.team.dir, seme=p.i*2.39+p.team.idx, serrato=p.team.idx===0;
  const attesa=p.capitano?1.19:.28+.69*(.5+.5*Math.sin(seme*1.72));
  const uscita=sec-(p.titolare?8.15:7.45)-attesa;
  const ruota=dolce((uscita+.36)/1.20);
  const posto=p.postoCerchio??0;
  const arriva=!p.capitano&&posto%5===p.team.idx+1;
  const avvicina=limita((sec-.16*(posto%4))/(1.65+.19*(posto%4)));
  const spinta=arriva?4*avvicina*(1-avvicina):0;
  const risposta=dolce((sec-6.15-.17*Math.sin(seme))/.62)*(1-dolce((sec-7.15-.17*Math.sin(seme))/.85));
  const residuo=arriva?(.72+.13*Math.cos(seme))*(1-dolce(avvicina)):0;
  const passo=residuo-(serrato?.09:.18)*risposta;
  const cx=p.postoX+passo*p.radialeX, cz=p.postoZ+passo*p.radialeZ;
  const tempo=p.titolare?4.4:6.42;
  const u=limita(uscita/tempo);
  // Due battute per accelerare, poi andatura stabile e frenata a destinazione.
  const k=u<.20?u*u/.32:u>.80?1-(1-u)*(1-u)/.32:(u-.10)/.80;
  const velocita=Math.min(1,u/.20,(1-u)/.20)/(.80*tempo);
  p.x=k===1?p.arrivo.x:mix(cx,p.arrivo.x,k);
  p.z=k===1?p.arrivo.z:mix(cz,p.arrivo.z,k);
  const versoCapitano=Math.atan2(p.guidaCerchioZ-cz,p.guidaCerchioX-cx);
  let fronte=versoCapitano;
  p.sguardoCerchio=0;
  if(serrato){
    fronte=Math.atan2(p.centroCerchioZ-cz,p.centroCerchioX-cx);
    if(!p.capitano){
      // Il busto resta con il gruppo. Alla voce del capitano i compagni girano
      // soltanto la testa, a tempi diversi e senza voltare le spalle al vicino.
      const versoVoce=Math.atan2(Math.sin(versoCapitano-fronte),Math.cos(versoCapitano-fronte));
      const ascolta=.25+.75*dolce((sec-2.45-.18*Math.sin(seme))/.95)*(1-dolce((sec-6.75)/1.1));
      p.sguardoCerchio=-Math.max(-.55,Math.min(.55,versoVoce))*ascolta;
    }
  }else if(p.capitano)fronte=Math.atan2(.45*Math.sin(sec*.93),dir);
  const rotta=Math.atan2(p.arrivo.z-cz,p.arrivo.x-cx);
  const ritorno=dolce((u-.61)/.39);
  const angolo=gira(gira(fronte,rotta,ruota),Math.atan2(0,dir),ritorno);
  p.fx=Math.cos(angolo);p.fz=Math.sin(angolo);
  p.secco=false;p.spintaCerchio=spinta;p.rispostaCerchio=risposta;
  p.accentoCapitano=dolce((sec-3.10)/.68)*(1-dolce((sec-4.12)/.96))+.85*dolce((sec-5.73)/.42)*(1-dolce((sec-6.34)/.75));
  p.pesoCerchio=1-dolce((uscita+.04)/1.05);
  // Il portiere raggiunge la propria posizione laterale a busto alto. Gli
  // altri rallentano la bracciata prima di prepararsi sulla linea reale.
  const bracciata=dolce(u/.24)*(1-dolce((u-.72)/.28));
  const portiere=p.titolare&&p.isGK;
  const scattista=p.titolare&&p.titolare===p.team.scattoInizio?.nuotatore;
  const pronto=p.titolare&&!portiere?dolce((u-.80)/.20)*(1-dolce((sec-14.25)/.72)):0;
  p.oriz=.24*spinta+(portiere?.14:.90)*bracciata+(scattista?.47:.19)*pronto;
  p.vx=(p.arrivo.x-cx)*velocita;p.vz=(p.arrivo.z-cz)*velocita;
  p.quota=Math.sin(t*2.6+p.uid)*.025+.055*risposta;
  p.gesto=p.pesoCerchio>0?(p.capitano?'capitano':'cerchio'):'nuoto';
  p.visibile=!!p.titolare||u<1;
}

export function raccogliESchiera(p,sec,t){
  posaCerchio(p,sec,t);
  if(sec<=inizioRotte||sec>=fineRotte)return;
  const f=(sec-inizioRotte)*campioniAlSecondo,i=Math.floor(f),u=f-i;
  const c=p.scarti;
  p.x+=mix(c[i*2],c[(i+1)*2],u);
  p.z+=mix(c[i*2+1],c[(i+1)*2+1],u);
}
