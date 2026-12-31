import { HL } from '../costanti.js';
import { FASI_PREGARA } from '../pregara-tempi.js';

const tau=Math.PI*2;
const limita=v=>Math.max(0,Math.min(1,v));
const dolce=v=>{const u=limita(v);return u*u*(3-2*u);};
const mix=(a,b,u)=>a+(b-a)*u;
const gira=(da,a,peso)=>da+Math.atan2(Math.sin(a-da),Math.cos(a-da))*peso;
const frequenza=30, inizioRotte=7;
const fineRotte=FASI_PREGARA.filter(f=>f.fase==='cerchio'||f.fase==='linea').reduce((s,f)=>s+f.durata,0);
const ultimo=Math.round((fineRotte-inizioRotte)*frequenza);

// Accelerazione e frenata con mezzo coseno: la distanza è l'integrale della
// velocità. Fra le due il nuotatore procede al passo della propria bracciata.
// Ci si distende e ci si rialza in DISTENDE.durata secondi. Si è distesi quando la velocità passa metà di quella di crociera
// (a .53 della rampa di «avanzamento»): ci si comincia a distendere DISTENDE.anticipo secondi prima, come chi si allunga
// sull'acqua per la prima bracciata, e ci si rialza da DISTENDE.ritardo secondi prima di rallentare sotto quella velocità.
const RAMPA=.17, DISTENDE=Object.freeze({ anticipo:.55, durata:.60, ritardo:.05 });
function avanzamento(t,durata){
  const u=limita(t/durata),rampa=RAMPA;
  const spinta=v=>(v-rampa/Math.PI*Math.sin(v*Math.PI/rampa))/(2*(1-rampa));
  if(u<rampa)return spinta(u);
  if(u>1-rampa)return 1-spinta(1-u);
  return (u-rampa/2)/(1-rampa);
}

export function preparaCerchio(atleti,dir){
  const sette=atleti.filter(p=>p.titolare);
  if(!sette.length)return;
  // Se il capitano ufficiale comincia in panchina, in acqua guida un titolare.
  const guida=sette.find(p=>p.capitano)||sette.reduce((a,b)=>a.scheda.ovr>=b.scheda.ovr?a:b);
  const serrato=sette[0].team.idx===0;
  const centroX=-dir*(HL-(serrato?2.75:3.75)),centroZ=2.3*dir;
  const anello=serrato?[...sette]:sette.filter(p=>p!==guida);
  for(const p of sette){
    p.guidaInAcqua=p===guida;
    p.arrivo=p.titolare;
    p.rottaCerchio=Math.atan2(p.arrivo.z-centroZ,p.arrivo.x-centroX);
    p.centroCerchioX=centroX;p.centroCerchioZ=centroZ;
  }

  anello.sort((a,b)=>a.rottaCerchio-b.rottaCerchio);
  let mx=0,mz=0;
  anello.forEach((p,i)=>{
    const scarto=p.rottaCerchio-tau*i/anello.length;
    mx+=Math.cos(scarto);mz+=Math.sin(scarto);
  });
  const partenza=Math.atan2(mz,mx),raggio=serrato?1.39:2.08;
  if(!serrato){
    guida.radialeX=guida.radialeZ=0;
    guida.postoX=centroX+.31*dir;
    guida.postoZ=centroZ-.24*dir;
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

  for(const p of sette){
    p.guidaCerchioX=guida.postoX;p.guidaCerchioZ=guida.postoZ;
    const metri=Math.hypot(p.arrivo.x-p.postoX,p.arrivo.z-p.postoZ);
    p.stacco=7.85+(p.guidaInAcqua?1.12:.17+.71*(.5+.5*Math.sin(p.i*2.91+p.team.idx)));
    p.tempoNuoto=Math.min(fineRotte-.85-p.stacco,Math.max(1.70,.96+metri/(1.42+.04*(p.i%3))));
    p.percorso=new Float32Array((ultimo+1)*3);
  }
  // Traiettorie delle sette calottine in metri. Le spalle si lasciano spazio
  // all'apertura; l'ultimo punto di ogni percorso è il suo vero posto di partenza.
  const punti=sette.map(()=>({x:0,z:0,nominaleX:0,nominaleZ:0}));
  for(let n=0;n<=ultimo;n++){
    const sec=inizioRotte+n/frequenza,j=n*3;
    sette.forEach((p,i)=>{
      const k=avanzamento(sec-p.stacco,p.tempoNuoto);
      const pt=punti[i],dx=pt.x-pt.nominaleX,dz=pt.z-pt.nominaleZ;
      pt.nominaleX=mix(p.postoX,p.arrivo.x,k);pt.nominaleZ=mix(p.postoZ,p.arrivo.z,k);
      pt.x=pt.nominaleX+.95*dx;pt.z=pt.nominaleZ+.95*dz;
    });
    for(let iter=0;iter<5;iter++)for(let i=0;i<sette.length;i++)for(let h=i+1;h<sette.length;h++){
      const a=punti[i],b=punti[h],dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
      if(dist>=.96||!dist)continue;
      const peso=(.96-dist)*.5/dist;
      a.x-=dx*peso;a.z-=dz*peso;b.x+=dx*peso;b.z+=dz*peso;
    }
    sette.forEach((p,i)=>{
      const r=p.percorso,pt=punti[i];
      r[j]=pt.x;r[j+1]=pt.z;
      r[j+2]=n?r[j-1]+Math.hypot(pt.x-r[j-3],pt.z-r[j-2]):0;
    });
  }
}

export function raccogliESchiera(p,sec,t){
  if(!p.titolare){p.visibile=false;return;}
  const dir=p.team.dir,seme=p.i*2.39+p.team.idx,serrato=p.team.idx===0;
  const posto=p.postoCerchio??0;
  const arriva=!p.guidaInAcqua&&posto%5===p.team.idx+1;
  const avvicina=limita((sec-.16*(posto%4))/(1.65+.19*(posto%4)));
  const spinta=arriva?4*avvicina*(1-avvicina):0;
  const risposta=dolce((sec-6.15-.17*Math.sin(seme))/.62)*(1-dolce((sec-7.15-.17*Math.sin(seme))/.85));
  const residuo=arriva?(.72+.13*Math.cos(seme))*(1-dolce(avvicina)):0;
  const passo=residuo-(serrato?.09:.18)*risposta;
  const cx=p.postoX+passo*p.radialeX,cz=p.postoZ+passo*p.radialeZ;
  const versoCapitano=Math.atan2(p.guidaCerchioZ-cz,p.guidaCerchioX-cx);
  let fronte=versoCapitano;
  p.sguardoCerchio=0;
  if(serrato){
    fronte=Math.atan2(p.centroCerchioZ-cz,p.centroCerchioX-cx);
    if(!p.guidaInAcqua){
      const versoVoce=Math.atan2(Math.sin(versoCapitano-fronte),Math.cos(versoCapitano-fronte));
      const ascolta=.25+.75*dolce((sec-2.45-.18*Math.sin(seme))/.95)*(1-dolce((sec-6.75)/1.1));
      p.sguardoCerchio=-Math.max(-.55,Math.min(.55,versoVoce))*ascolta;
    }
  }else if(p.guidaInAcqua)fronte=Math.atan2(.45*Math.sin(sec*.93),dir);

  const uscita=sec-p.stacco,r=p.percorso;
  const frame=Math.max(0,Math.min(ultimo,(sec-inizioRotte)*frequenza));
  const n=Math.min(ultimo-1,Math.floor(frame)),j=3*n,w=frame-n;
  p.x=mix(r[j],r[j+3],w)+passo*p.radialeX;p.z=mix(r[j+1],r[j+4],w)+passo*p.radialeZ;
  p.vx=(r[j+3]-r[j])*frequenza;p.vz=(r[j+4]-r[j+1])*frequenza;
  const metri=mix(r[j+2],r[j+5],w),vel=Math.hypot(p.vx,p.vz);
  // Ci si gira prima di spingere e si torna fronte campo quando la velocità
  // è ormai bassa. Durante la nuotata il petto segue la tangente reale.
  const rotta=vel>.07?Math.atan2(p.vz,p.vx):Math.atan2(p.arrivo.z-p.postoZ,p.arrivo.x-p.postoX);
  const ruota=dolce((uscita+.76)/.92);
  const ritorno=dolce((uscita-p.tempoNuoto+.18)/.85);
  const angolo=gira(gira(fronte,rotta,ruota),Math.atan2(0,dir),ritorno);
  p.fx=Math.cos(angolo);p.fz=Math.sin(angolo);
  p.secco=false;p.spintaCerchio=spinta;p.rispostaCerchio=risposta;
  p.accentoCapitano=dolce((sec-3.10)/.68)*(1-dolce((sec-4.12)/.96))+.85*dolce((sec-5.73)/.42)*(1-dolce((sec-6.34)/.75));
  p.pesoCerchio=1-dolce((uscita+.56)/.74);
  // v2.82: ci si distende e ci si rialza in sei decimi. Prima la posa seguiva la velocità, che sale e scende in due decimi:
  // il corpo passava da verticale a disteso in un decimo di secondo. Quanto ci si distende dipende ancora dalla velocità
  // di crociera del tratto (chi si sposta di poco resta quasi dritto).
  const crociera=r[3*ultimo+2]/(p.tempoNuoto*(1-RAMPA)),soglia=.53*RAMPA*p.tempoNuoto;
  const disteso=dolce((uscita-soglia+DISTENDE.anticipo)/DISTENDE.durata)*(1-dolce((uscita-p.tempoNuoto+soglia+DISTENDE.ritardo)/DISTENDE.durata));
  p.oriz=.24*spinta+.95*dolce(crociera/.99)*disteso;
  p.faseNuotoCerchio=seme+sec*3.2+metri*1.9;
  p.quota=Math.sin(t*2.6+p.uid)*.025+.055*risposta;
  p.gesto=p.pesoCerchio>0?(p.guidaInAcqua?'capitano':'cerchio'):'nuoto';
  if(sec>=fineRotte-.01){p.x=p.arrivo.x;p.z=p.arrivo.z;}
}
