// LOTTA VIVA AL CENTRO (v1.19, Ale: «sono molto scattose e non si vede una vera e propria lotta, ma al massimo è il difensore che sta
// davanti alla boa o dietro ma sono praticamente immobili»). Solo disegno: si applica alle giunture disegnate dopo articolaVista e prima
// del raccordo dei gesti (pose.js, updateRig); posizioni, lotta del gioco, J e p.ballW non cambiano, e non c'è caso (solo il tempo).
//  - I due busti lavorano insieme: il punto di contatto va avanti e indietro lungo la linea che li unisce (spinte opposte del difensore
//    e del centroboa, LOTTA_VIVA.spinta e .ritmo) e di fianco (la contesa del lato, .fianco); lo stesso spostamento per i due, quindi
//    il contatto resta e i corpi non si compenetrano. La forza del duello (fight.forza) sposta il punto verso il più debole.
//  - Le mani si appoggiano davvero sull'altro e si danno il cambio (.cambio): il difensore dietro trattiene il fianco con una mano e
//    spinge sulla spalla con l'altra; davanti (anticipo) tiene la boa con una mano dietro di sé e alza l'altra sulla linea del passaggio;
//    al fianco spinge con la mano vicina. Il centroboa con il marcatore dietro allunga la mano libera dietro di sé sul suo braccio e sul
//    petto (la mano con la palla non cambia); con il marcatore davanti lo spinge sulla schiena.
//  - Spalle e busto ruotano con le braccia che lavorano (.torsione), la testa segue lo sforzo. Tutto entra e si scioglie con gradualità
//    (.entra, .esce: un gesto, una girata o il fischio sciolgono la lotta disegnata in circa 0,3 s).
import { VIS, clamp } from '../costanti.js';
import { ball, fight, game } from '../stato.js';
import { puoMuoversiSuFallo } from '../gioco-fermo.js';
import { Vector3 } from 'three';
import { L1, L2, ik, mix3 } from './pose.js';

export const LOTTA_VIVA={
  entra:5, esce:10,              // 1/s: quanto in fretta la lotta disegnata entra e si scioglie
  spinta:0.07, ritmo:0.55,       // spinte lungo la linea dei due corpi: ampiezza (unità del corpo, 8 cm) e frequenza lenta (Hz)
  colpo:1.1,                     // ritmo delle spinte di braccia e spalle (Hz): il difensore spinge mentre il centroboa cede, e viceversa
  forza:0.6,                     // quota di .spinta di cui la forza del duello sposta il contatto verso il più debole
  fianco:0.06, ritmoFianco:0.3,  // contesa del lato: i due busti ondeggiano insieme di fianco (unità, Hz)
  cambio:0.19,                   // Hz: le due mani si scambiano i compiti (trattiene / spinge) circa ogni 2,6 s
  torsione:0.14, spalle:0.022,   // rotazione del busto (rad) e spalle che salgono e scendono con le braccia (unità)
  premi:0.05,                    // quanto la mano che spinge entra nel corpo dell'altro durante la spinta (unità; resta fuori dal busto)
  busto:0.17,                    // il polso si ferma a questa distanza dall'asse del busto dell'altro (il palmo lo tocca, non entra)
  lontana:3,                     // quanto in fretta la mano del centroboa dall'altra parte del marcatore smette di cercarlo quando lui passa da un lato (v2.65)
  portata:1.5,                   // oltre questa distanza tra i centri (m) la lotta disegnata si spegne
  // i due corpi disegnati si avvicinano: nel gioco il marcatore sta a 0,8-0,95 m dal centroboa (sonda-lotta-vista: colli a 90 cm, nessuna
  // mano sul corpo dell'altro); disegnati, ciascuno va verso l'altro fino a «avvicina» metri, finché i centri distano «distanza» metri
  distanza:0.56, avvicina:0.2,
  colli:0.45,                    // ...ma i colli disegnati non vanno sotto questa distanza (m): in anticipo i due si inclinano già l'uno verso l'altro
  // assetto (oriz) da cui la lotta disegnata comincia a sciogliersi e a cui è sciolta (chi nuota non lotta); nel gioco boa e marcatore
  // lottano quasi sempre mezzi inclinati (oriz 0,35-0,75 nel 78% della lotta, sonda-lotta-vista): lì la lotta disegnata è piena
  disteso:[0.55,0.9],
};
const LV=LOTTA_VIVA, DUE_PI=2*Math.PI;
const unita=(x,z)=>{ const l=Math.hypot(x,z)||1; return [x/l,z/l]; };
// dal sistema del giocatore (unità del corpo) al mondo e ritorno, attorno al corpo disegnato (posizione di gioco + p.lottaOff)
const ox=q=>q.x+(q.lottaOff?q.lottaOff[0]:0), oz=q=>q.z+(q.lottaOff?q.lottaOff[1]:0);
const mondo=(q,v)=>[ox(q)+VIS*(v[0]*q.fx-v[2]*q.fz),VIS*v[1],oz(q)+VIS*(v[0]*q.fz+v[2]*q.fx)];
const locale=(p,w)=>{ const dx=w[0]-ox(p), dz=w[2]-oz(p); return [(dx*p.fx+dz*p.fz)/VIS,w[1]/VIS,(-dx*p.fz+dz*p.fx)/VIS]; };
const norma=v=>{ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
const transizione=x=>{ const k=clamp(0.5+x*1.6,0,1); return k*k*(3-2*k); };      // passaggio continuo tra due compiti delle mani

// ossa del modello disegnato (sistema del mondo): il braccio del modello parte dalla spalla vera disegnata, che non coincide con la
// giuntura della posa quando il busto si inclina; il busto dell'altro è dove lo si vede
const _v=new Vector3();
const osso=(q,nome)=>{ const O=q.mesh?.corpo?.ossa?.[nome]; if(!O) return null; O.getWorldPosition(_v); return [_v.x,_v.y,_v.z]; };
// Punto sulla superficie del busto dell'altro (sistema del mondo): «a» è un punto del suo asse (tra bacino e petto) o della spalla; da lì
// verso chi lo tocca fino a LOTTA_VIVA.busto dall'asse (metà sulla spalla); «dentro» è quanto la spinta lo preme verso l'asse.
function superficie(a,verso,spalla,dentro){
  const d=unita(verso[0]-a[0],verso[2]-a[2]), r=Math.max(0.03,LV.busto*(spalla?0.55:1)-dentro)*VIS;
  return [a[0]+d[0]*r,a[1],a[2]+d[1]*r];
}
const somma=(lista)=>{ let W=0; const P=[0,0,0], G=[0,0,0];
  for(const [w,p,g] of lista){ if(w<=0) continue; W+=w; for(let i=0;i<3;i++){ P[i]+=w*p[i]; G[i]+=w*g[i]; } }
  return W>0?{W,P:P.map(x=>x/W),G:G.map(x=>x/W)}:null; };

export function lottaViva(p,V,T,t,dt){
  const attivo=fight.active&&(p===fight.boa||p===fight.def)&&fight.boa&&fight.def;
  if(attivo){ p.lottaCon=p===fight.boa?fight.def:fight.boa; p.lottaRuolo=p===fight.boa?'boa':'def'; }
  const o=p.lottaCon;
  // La mano della sciarpa termina la spazzata anche dopo il distacco.
  const sciarpa = p.act?.kind === 'sciarpa' && !(p.act.done && ball.holder === p);
  const gesto=!!(p.act&&!p.act.done)||sciarpa||!!p.charging;
  const d=o?Math.hypot(o.x-p.x,o.z-p.z):99;
  const vivo=attivo&&!p.excluded&&!o.excluded&&!o.uscendo&&(game.state==='play'||puoMuoversiSuFallo(p))&&
    fight.stato!=='girata'&&fight.stato!=='fronte'&&!fight.boa.girata;
  // chi nuota disteso non lotta ancora: la lotta disegnata cresce mentre i due si raddrizzano
  const disteso=Math.max(p.oriz||0,o?.oriz||0), D=LV.disteso;
  const voluto=vivo&&!gesto?clamp((LV.portata-d)/0.4,0,1)*clamp((D[1]-disteso)/(D[1]-D[0]),0,1):0, w0=p.lottaVivaW||0;
  const w=p.lottaVivaW=w0+(voluto-w0)*(1-Math.exp(-dt*(voluto>w0?LV.entra:LV.esce)));
  if(w<0.002||!o||!o.giuntiVista){ p.lottaSpalle=null; if(w<0.002){ p.lottaVivaW=0; p.lottaCon=null; p.offertaCentroVista=null; }
    // l'avvicinamento disegnato si scioglie con gradualità anche quando la lotta finisce di colpo
    const O=p.lottaOff; if(O){ const ko=Math.exp(-dt*LV.esce); p.lottaOff=Math.hypot(O[0],O[1])*ko>1e-3?[O[0]*ko,O[1]*ko]:null; }
    return V; }
  const boa=p.lottaRuolo==='boa'?p:o, def=boa===p?o:p, sono=p===boa?'boa':'def';
  const seme=(boa.uid||0)*0.73+(def.uid||0)*1.37;
  const fz=attivo?fight.forza||0:0;
  // spostamento comune dei due busti (sistema del mondo, unità del corpo): u dal centroboa al difensore, v di fianco
  const u=unita(def.x-boa.x,def.z-boa.z), v=[-u[1],u[0]];
  // il corpo disegnato va verso l'altro (stesso conto per i due: la distanza disegnata è d − 2 × quanto); updateRig sposta il modello
  // (smussato: se cambia il marcatore o la direzione tra i due, il corpo disegnato non salta)
  // i colli disegnati (ultimo fotogramma, senza gli avvicinamenti: il mio modello è già tornato al punto di gioco, quello dell'altro
  // ha ancora il suo) dicono quanto ci si può avvicinare: ciascuno metà della distanza oltre LOTTA_VIVA.colli
  const O=p.lottaOff||[0,0], Oo=o.lottaOff||[0,0], cp=osso(p,'collo'), co=osso(o,'collo');
  const margine=cp&&co?Math.max(0,(Math.hypot(cp[0]-co[0]+Oo[0],cp[2]-co[2]+Oo[1])-LV.colli)/2):LV.avvicina;
  const quanto=Math.min(clamp((d-LV.distanza)/2,0,LV.avvicina)*w,margine)*(sono==='boa'?1:-1), ko=1-Math.exp(-dt*LV.entra*1.5);
  p.lottaOff=[O[0]+(u[0]*quanto-O[0])*ko,O[1]+(u[1]*quanto-O[1])*ko];
  const colpo=Math.sin(DUE_PI*LV.colpo*t+seme);       // > 0: spinge il difensore (il contatto va verso il centroboa); < 0 spinge il centroboa
  const sp=LV.spinta*(0.6*Math.sin(DUE_PI*LV.ritmo*t+1.7*seme)-0.4*colpo+LV.forza*fz);
  const la=LV.fianco*Math.sin(DUE_PI*LV.ritmoFianco*t+0.6*seme);
  const sx=(u[0]*sp+v[0]*la)*w, sz=(u[1]*sp+v[1]*la)*w;
  const lx=sx*p.fx+sz*p.fz, lz=-sx*p.fz+sz*p.fx;
  for(const [k,f] of [['head',1],['chest',1],['sL',1],['sR',1],['eL',1],['eR',1],['hL',1],['hR',1],['hip',0.45],['kL',0.15],['kR',0.15]]){
    const q=V[k]; if(!q) continue; q[0]+=lx*f; q[2]+=lz*f; }
  // spalle e busto che lavorano: la spalla della mano che spinge va avanti e su, la testa segue lo sforzo
  const cambio=Math.sin(DUE_PI*LV.cambio*t+seme+(sono==='boa'?1.3:0));
  const mio=sono==='def'?Math.max(0,colpo):Math.max(0,-colpo);
  V.sR[1]+=LV.spalle*w*cambio; V.sL[1]-=LV.spalle*w*cambio;
  V.head[1]+=0.012*w*Math.sin(DUE_PI*1.7*t+(p.uid||0)); V.head[0]+=0.02*w*mio;
  T.torsioneVista=(T.torsioneVista||0)+LV.torsione*w*cambio;
  // braccia: dove sta l'altro rispetto a me (davanti > 0,3; dietro < −0,3; altrimenti di fianco) e da che lato
  const Vo=o.giuntiVista, oc=locale(p,mondo(o,Vo.chest)), ol=Math.hypot(oc[0],oc[2])||1, av=oc[0]/ol, lato=oc[2]/ol;
  // quanto l'altro è davanti, dietro o di fianco: pesi continui, così le mani passano da un compito all'altro senza salti
  const fronte=clamp((av-0.15)/0.35,0,1), dietro=clamp((-av-0.15)/0.35,0,1), fianco=1-Math.max(fronte,dietro);
  // la mano con la palla, o quella che va incontro al passaggio in arrivo, resta del gioco: da lì parte il gesto o la presa
  const hold=ball.holder===p||(ball.state==='flight'&&ball.target===p), manoPalla=p.mano==='S'?-1:1;
  const ob=osso(o,'bacino'), oc2=osso(o,'collo'), obR=osso(o,'bracD'), obL=osso(o,'bracS'), ossa=ob&&oc2&&obR&&obL;
  const asse=q=>ossa?mix3(ob,oc2,q):mondo(o,mix3(Vo.hip,Vo.chest,q));
  const oR=ossa?obR:mondo(o,Vo.sR), oL=ossa?obL:mondo(o,Vo.sL), zR=locale(p,oR)[2], zL=locale(p,oL)[2];
  // dove il modello disegna davvero le mie spalle rispetto alla posa (ultimo fotogramma, nel mio sistema): la mano si corregge di tanto
  const R=p.mesh?.g, scarto={};
  for(const s of [1,-1]){ const k=s>0?'sR':'sL', b=R&&p.lottaSpalle?osso(p,s>0?'bracD':'bracS'):null;
    if(b){ _v.set(b[0],b[1],b[2]); R.worldToLocal(_v); const P=p.lottaSpalle[k]; scarto[k]=[_v.x-P[0],_v.y-P[1],_v.z-P[2]]; }      // il modello è già in unità del corpo (scala VIS)
    else scarto[k]=[0,0,0]; }
  // la spalla dell'altro dalla parte della mia mano s, con passaggio continuo quando le due spalle sono alla stessa distanza
  const spallaVicina=s=>mix3(oL,oR,clamp(0.5+(zR-zL)*s/0.2,0,1));
  // la mano della palla lascia la lotta con gradualità (prima di colpo: fino a 53 cm in un fotogramma quando arrivava un passaggio)
  const MW=p.lottaManoW||(p.lottaManoW={sR:0,sL:0}), compiti=[];
  for(const s of [1,-1]){
    const km=s>0?'sR':'sL', vm=(hold||sciarpa)&&s===manoPalla?0:1;
    MW[km]+=(vm-MW[km])*(1-Math.exp(-dt*(vm>MW[km]?LV.entra:LV.esce)));
    // Anche con un peso minimo il secondo IK imporrebbe il gomito della lotta.
    if(MW[km]<0.002 || (sciarpa && s===manoPalla)) continue;
    const k=s>0?'sR':'sL', S=V[k], Sv=[S[0]+scarto[k][0],S[1]+scarto[k][1],S[2]+scarto[k][2]];      // spalla disegnata
    const spalla=mondo(p,Sv), turno=transizione(s*cambio);      // turno 1: questa mano trattiene; 0: spinge
    const premi=LV.premi*mio, vicina=clamp(0.5+lato*s*2.5,0,1);      // al fianco lavora la mano dalla parte dell'altro
    // v2.65 (Ale, 29/12, con la foto del centroboa senza braccia): la mano lontana arriva sull'altro solo se è quasi dritto davanti o dietro. Con il marcatore dietro ma da un lato, il
    // braccio dell'altra parte gli passava attraverso il petto e la mano spuntava accanto al collo
    const arriva=clamp(1+lato*s*LV.lontana,0,1);
    const sulla=superficie(spallaVicina(s),spalla,true,premi);
    let r;
    if(sono==='def') r=somma([
      // il centroboa davanti (difensore dietro): una mano trattiene il fianco, l'altra spinge sulla spalla
      [fronte,mix3(sulla,superficie(asse(0.25),spalla,false,0),turno),mix3([-0.2,-0.6,s*0.8],[0,-1,s*0.6],turno)],
      // anticipo: una mano dietro di sé sul petto del centroboa, l'altra alta sulla linea del passaggio
      [dietro,mix3(mondo(p,[Sv[0]+0.24,Sv[1]+0.3,Sv[2]+s*0.12]),superficie(asse(0.6),spalla,false,premi*0.5),turno),mix3([0,-0.3,s],[0.4,-0.6,s*0.8],turno)],
      // di fianco: spinge con la mano vicina, sulla spalla o sul busto
      [fianco*vicina,mix3(sulla,superficie(asse(0.4),spalla,false,0),turno),[-0.1,-0.7,s*0.9]]]);
    else r=somma([
      // marcatore dietro: la mano libera va dietro di sé sul suo petto e sul braccio (lo tiene e lo sente); senza palla le due mani
      // si danno il cambio, l'altra rema davanti
      [dietro*arriva*(hold?1:0.35+0.65*turno),superficie(asse(0.35),spalla,false,premi*0.6),[-0.35,-0.45,s]],
      // marcatore davanti (anticipo): lo spinge sulla schiena con le due mani a turno
      [fronte*arriva,mix3(sulla,superficie(asse(0.3),spalla,false,0),turno),[-0.2,-0.6,s*0.8]],
      // di fianco: il braccio tiene lontano il marcatore
      [fianco*vicina,superficie(asse(0.5),spalla,false,premi),[-0.1,-0.6,s]]]);
    if(!r) continue;
    // oltre la portata del braccio la mano non insegue l'altro: si scioglie piano
    const lontano=Math.hypot(r.P[0]-spalla[0],r.P[1]-spalla[1],r.P[2]-spalla[2])/VIS;
    const peso=Math.min(1,r.W)*clamp((L1+L2+0.28-lontano)/0.25,0,1)*MW[km];
    // palmo verso l'altro; dietro di sé (centroboa) rivolto indietro, con passaggio continuo
    // il bersaglio della mano nella posa: quello voluto meno lo scarto della spalla disegnata
    const B=locale(p,r.P), Bp=[B[0]-scarto[k][0],B[1]-scarto[k][1],B[2]-scarto[k][2]];
    if(peso>0.001) compiti.push({s,bersaglio:Bp,gomito:r.G,indietro:sono==='boa'?clamp((dietro-0.3)/0.4,0,1):0,peso});
  }
  p.lottaMani={R:0,L:0};      // quanto ogni mano lavora qui: il resto è del movimento copiato dai video (duello-video.js)
  for(const c of compiti){
    const suff=c.s>0?'R':'L', S=V['s'+suff], k=w*c.peso;
    p.lottaMani[suff]=c.peso;
    const h=mix3(V['h'+suff],c.bersaglio,k), piega=ik(S,h,L1,L2,c.gomito);
    V['e'+suff]=piega[0]; V['h'+suff]=piega[1];
    const n=norma(mix3(norma([c.bersaglio[0]-S[0],c.bersaglio[1]-S[1],c.bersaglio[2]-S[2]]),[-0.97,-0.24,0],c.indietro));
    T['n'+suff]=mix3(T['n'+suff],n,k);
  }
  // Il vincitore della leva alza una spalla, l'altro cede al fianco.
  // Il movimento esiste anche nelle azioni che non porteranno mai a un fallo.
  const vicino=clamp((1.15-d)/.30,0,1)*w;
  const leva=(sono==='boa'?-1:1)*colpo;
  const latoLotta=sono==='boa'?-manoPalla:(boa.mano==='S'?1:-1);
  const cede=vicino*(.5+.5*leva),sostiene=vicino-cede;
  const su=V[latoLotta>0?'sR':'sL'],giu=V[latoLotta>0?'sL':'sR'];
  su[1]+=.065*sostiene;giu[1]-=.055*cede;
  V.head[1]+=.038*sostiene-.05*cede;
  const pendenza=.06*cede*latoLotta;
  for(const key of ['chest','head','sL','sR']) V[key][2]+=pendenza;
  T.torsioneVista+=.14*latoLotta*(sostiene-cede);

  // La boa apre una mano al compagno e conserva l'altro appoggio. Quando
  // il passatore guarda altrove o arriva palla, rientra dalla posizione reale.
  if(sono==='boa'){
    const h=ball.holder;
    const O=p.offertaCentroVista||(p.offertaCentroVista={x:0,z:0,peso:0});
    let richiesta=0;
    if(vivo&&!gesto&&fight.ricevibile&&dietro>0&&h&&h!==p&&h.team===p.team){
      const verso=unita(h.x-p.x,h.z-p.z);
      richiesta=dietro*clamp((-(h.fx*verso[0]+h.fz*verso[1])-.35)/.50,0,1);
      const k=O.peso>.01?1-Math.exp(-dt*9):1;
      O.x+=(verso[0]-O.x)*k; O.z+=(verso[1]-O.z)*k;
    }
    O.peso+=(richiesta-O.peso)*(1-Math.exp(-dt*(richiesta>O.peso?8:14)));
    const k=O.peso*w*.78;
    if(k>.001&&!sciarpa){
      const libera=manoPalla>0?'R':'L', S=V['s'+libera];
      p.lottaMani[libera]=Math.max(p.lottaMani[libera],O.peso);
      const presa=[S[0]+(O.x*p.fx+O.z*p.fz)*.34,S[1]+.10,
        S[2]+(-O.x*p.fz+O.z*p.fx)*.34+manoPalla*.08];
      const catena=ik(S,mix3(V['h'+libera],presa,k),L1,L2,[-.10,-1,manoPalla*.65]);
      V['e'+libera]=mix3(V['e'+libera],catena[0],k); V['h'+libera]=catena[1];
    }
  }
  p.lottaSpalle={sR:V.sR.slice(),sL:V.sL.slice()};
  return V;
}

const rampa=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};

// Al fischio il contatto esiste già. La boa finisce la spinta con un braccio,
// il marcatore cede di spalla e apre la mano per riprendere l'appoggio.
// Il tempo visivo avanza anche a cronometro fermo; né corpi né pallone fisici
// vengono spostati. Il gesto termina sulla posa corrente, per entrambe le parti.
export function chiudiSpintaCentro(p,V,T,dt){
  const a=p.spintaCentroVista;
  if(!a)return;
  const o=a.altro;
  if(p.scheda!==a.identita||o.scheda!==a.avversario||game.period!==a.periodo||
    game.time<a.istante||game.time-a.istante>1||p.excluded||o.excluded||
    !['play','stop','paused'].includes(game.state)){
    p.spintaCentroVista=null;return;
  }
  if(game.state!=='paused')a.eta+=dt;
  const t=a.eta;
  if(t>=.80){p.spintaCentroVista=null;return;}
  const carico=rampa(t/.13)*(1-rampa((t-.16)/.25));
  const recupero=rampa((t-.16)/.18)*(1-rampa((t-.43)/.37));
  const avanti=a.ux*p.fx+a.uz*p.fz,lato=-a.ux*p.fz+a.uz*p.fx;
  if(!a.mano){
    const manoForte=p.mano==='S'?-1:1,versoAltro=a.autore?lato:-lato;
    if(a.autore&&(a.conPalla||(p.offertaCentroVista?.peso||0)>.35)){
      // La mano che sostiene o chiede palla non attraversa la propria spalla
      // per cercare il difensore dietro: spinge il braccio già in appoggio.
      a.mano=-manoForte;
    }else{
      const petto=osso(o,'collo'),destra=osso(p,'manoD'),sinistra=osso(p,'manoS');
      if(petto&&destra&&sinistra){
        const distanza=m=>Math.hypot(m[0]-petto[0],m[1]-petto[1],m[2]-petto[2]);
        a.mano=distanza(destra)<distanza(sinistra)?1:-1;
      }else a.mano=Math.abs(versoAltro)>.12?Math.sign(versoAltro):-manoForte;
    }
  }
  const mano=a.mano;
  const piega=a.autore ? .045*carico-.055*recupero : .13*carico+.045*recupero;
  const quota=a.autore ? .035*carico : -.085*carico;
  a.quota=quota;      // v1.99: la legge anche il duello copiato dai video (duello-video.js), che tiene le spalle alla quota del filmato
  for(const key of ['chest','head','sL','sR']){
    const j=V[key],leva=key==='head'?1.18:1;
    j[0]+=avanti*piega*leva;j[2]+=lato*piega*leva;j[1]+=quota*leva;
  }
  if((ball.holder===p&&mano===(p.mano==='S'?-1:1))||(p.act&&!p.act.done))return;
  const suff=mano>0?'R':'L', S=V['s'+suff];
  const direzione=a.autore?1:-1;
  let punto=[S[0]+avanti*direzione*.30,S[1]-.08,S[2]+lato*direzione*.30];
  if(a.autore){
    const petto=osso(o,'collo'),anca=osso(o,'bacino');
    if(petto&&anca){
      const torace=mix3(anca,petto,.78),superf=superficie(torace,mondo(p,S),false,0);
      punto=locale(p,superf);
    }
  }
  const ripresa=[S[0]+.10,S[1]-(a.autore ? .27 : .15),S[2]+mano*(a.autore ? .20 : .33)];
  const k=Math.min(1,carico+recupero);
  if(k<=0)return;
  const manoVoluta=mix3(punto,ripresa,recupero/(carico+recupero));
  const B=ik(S,mix3(V['h'+suff],manoVoluta,k),L1,L2,[-.16,-.85,mano*.8]);
  V['e'+suff]=mix3(V['e'+suff],B[0],k); V['h'+suff]=B[1];
  T['n'+suff]=mix3(T['n'+suff],norma([avanti*direzione,-.2,lato*direzione]),carico);
}
