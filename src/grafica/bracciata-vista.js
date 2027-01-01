// LE BRACCIA FRA IN PIEDI E NUOTO (v1.97). Ale: «Attenzione qui con il braccio e il gomito»: chi partiva entrava nella bracciata a metà, e se in quel momento
// un braccio era dietro si piegava al contrario, gomito in basso davanti e mano dietro la spalla. Nel primo video invece le mani vanno tutte e due avanti:
// un braccio si allunga davanti e aspetta, l'altro tira per primo sotto il petto. Così ogni braccio entra nella bracciata solo quando la sua mano è davanti.
// Chi smette di nuotare porta davanti anche il braccio che era dietro, passando di fuori. Solo disegno: la bracciata del gioco (p.phase) non cambia.
// lungo, corto: mano rispetto alla spalla (m) da disteso e da dritto; gomito: da che parte si piega; davanti: coseno della bracciata oltre il quale la mano è
// davanti; entra, ferma (chi smette: la mano fa più strada), esce: secondi; via: assetto sopra il quale si può cominciare a tirare (chi marca il centroboa sta a mezza altezza e tiene le mani davanti).
// v2.00 (Ale: «togliere i "salti"»). smette: assetto sotto il quale chi rallenta porta le braccia davanti (chi gira stretto si alza solo un attimo e continua a
// nuotare; chi sta per ricevere la palla, «pronto», le porta davanti subito come fino alla v1.99: sotto «pronto» di assetto e senza rallentare); dietro: distanza della mano dietro la spalla (unità del corpo) che vale «tutta dietro»: quel braccio ci mette fino al doppio (e gira di fuori: MANO_ATTORNO in pose.js).
export const BRACCIATA_VISTA=Object.freeze({ lungo:[.47,-.05,.05], corto:[.36,-.12,.13], gomito:[-.15,-.45,1], palmo:[.15,-1,0], davanti:.7, entra:.12, ferma:.17, esce:.16, via:.55, dritto:.2, fermo:.06,
  smette:.5, dietro:.3, pronto:.97 });
const mescola=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),liscio=x=>x*x*(3-2*x);
// assetto: 0 dritto, 1 disteso. libero: senza palla e senza un gesto suo. braccio(lato,mano,gomito,palmo,polso,peso) disegna.
export function bracciaDavanti(p,V,assetto,libero,dt,braccio,pronto=false){
  const B=BRACCIATA_VISTA,s=p.bracciaPartenza||(p.bracciaPartenza={o:assetto,dritto:assetto<B.dritto,attesa:[false,false],w:[0,0],sale:B.entra,piano:[1,1],libero}),d=assetto-s.o;s.o=assetto;
  // finito un gesto o lasciata la palla mentre si nuota: il braccio non va nel punto della bracciata in cui «sarebbe» (anche dietro, a mezzo metro): resta disteso
  // davanti e riprende a tirare quando la bracciata lo riporta lì
  const riprende=libero&&s.libero===false&&assetto>.3;s.libero=libero;
  if(assetto<B.dritto)s.dritto=true;
  if(d>1e-4&&s.dritto&&assetto>.02){s.dritto=false;s.attesa=[true,true];s.sale=B.entra;}
  if(d<-1e-4&&assetto>.3&&assetto<(pronto?B.pronto:B.smette)){if(!s.attesa[0]&&!s.attesa[1])s.sale=B.ferma;s.attesa=[true,true];}
  for(const [i,lato] of [[0,1],[1,-1]]){
    const davanti=Math.cos((p.phase||0)+(i?Math.PI:0));
    if(riprende&&davanti<=B.davanti){s.attesa[i]=true;s.w[i]=1;}
    if(!libero||assetto<B.fermo&&d<=0||d>=0&&assetto>B.via&&davanti>B.davanti)s.attesa[i]=false;
    const spalla=V[lato>0?'sR':'sL'],mano=V[lato>0?'hR':'hL'],dietro=Math.max(0,Math.min(1,(spalla[0]-mano[0])/B.dietro));
    if(pronto)s.piano[i]=1;else if(s.attesa[i]&&s.w[i]<=0)s.piano[i]=1+dietro;
    s.w[i]=Math.max(0,Math.min(1,s.w[i]+(s.attesa[i]?dt/(s.sale*s.piano[i]):-dt/B.esce)));
    if(s.w[i]<=0)continue;
    const m=mescola(B.corto,B.lungo,assetto);
    braccio(lato,[spalla[0]+m[0],spalla[1]+m[1],spalla[2]+m[2]*lato],[B.gomito[0],B.gomito[1],B.gomito[2]*lato],B.palmo,0,liscio(s.w[i]));
  }
}

// LA BRACCIATA A STILE LIBERO (v2.87). Ale: «uno che nuota a stile libero la mano la distende. Mica nuota così». La bracciata disegnata era un cerchio piccolo
// attorno alla spalla: nel punto più lungo il gomito restava piegato di 45 gradi e sott'acqua la mano passava a 30 cm dalla spalla. Ora è quella di chi nuota a
// testa alta, letta fotogramma per fotogramma nel video di Ale di chi nuota a testa alta (docs/riferimenti/bracciata.md): la mano entra davanti alla spalla e il braccio si distende sott'acqua, poco
// sotto il pelo; prende l'acqua con il gomito più alto della mano; passa sotto il petto a gomito piegato ad angolo retto; spinge fino al fianco ed esce; il
// gomito sale per primo e la mano torna avanti bassa, sotto il gomito. Solo disegno: il giro (p.phase) è del gioco.
// Ogni riga: parte del giro (0 = la mano entra e si distende), mano dalla spalla [avanti, su, fuori] in unità del corpo (il braccio è 0,59), palmo [avanti, su,
// fuori], da che parte sta il gomito [avanti, su, fuori]. centro: punto attorno a cui la bracciata si accorcia (con la palla, dalla parte interna di una curva)
export const CRAWL=Object.freeze({ centro:.06, chiavi:Object.freeze([
  [.00,[.545,-.085,.04],[-.2,-.95,.1],[-.2,.7,1]],
  [.07,[.586,-.125,.02],[-.3,-.95,0],[-.2,.7,1]],
  [.14,[.535,-.235,.01],[-.6,-.8,0],[-.1,.6,1]],
  [.22,[.385,-.395,-.03],[-.85,-.5,.05],[0,.45,1]],
  [.30,[.14,-.47,-.06],[-1,-.15,.05],[0,.35,1]],
  [.38,[-.12,-.44,-.02],[-1,.05,.1],[-.1,.35,1]],
  [.46,[-.32,-.32,.07],[-.9,.3,.1],[-.2,.5,1]],
  [.53,[-.41,-.16,.13],[-.6,.3,-.6],[-.3,.8,.8]],
  [.59,[-.40,-.03,.18],[-.4,.2,-.9],[-.35,1,.7]],
  [.67,[-.27,.04,.27],[-.5,0,-.8],[-.35,.9,.8]],
  [.76,[-.04,.055,.33],[-.6,-.3,-.5],[-.3,.85,.85]],
  [.85,[.21,.055,.28],[-.5,-.6,-.2],[-.3,.85,.85]],
  [.92,[.38,.0,.15],[-.3,-.9,.1],[-.25,.85,.9]],
  [.97,[.49,-.055,.07],[-.2,-.95,.1],[-.2,.8,1]],
].map(r=>Object.freeze(r))) });
const _ch=CRAWL.chiavi,_nc=_ch.length,_passoC=i=>{const d=_ch[(i+1)%_nc][0]-_ch[i][0];return d>0?d:d+1;};
// pendenza in ogni chiave: quella della corda fra la chiave prima e quella dopo (curva chiusa, senza spigoli)
const _pend=[1,3].map(c=>_ch.map((r,i)=>{const a=_ch[(i-1+_nc)%_nc],b=_ch[(i+1)%_nc],du=_passoC((i-1+_nc)%_nc)+_passoC(i);return r[c].map((v,k)=>(b[c][k]-a[c][k])/du);}));
// mano, palmo e parte del gomito della bracciata nel punto u del giro (parti di giro); scrive in mano, palmo e gomito
export function crawl(u,mano,palmo,gomito){
  u=((u%1)+1)%1;
  let i=0; for(let j=1;j<_nc;j++) if(_ch[j][0]<=u) i=j;
  const A=_ch[i],j=(i+1)%_nc,B=_ch[j],h=_passoC(i),t=(u-A[0])/h,t2=t*t,t3=t2*t,l=t2*(3-2*t),a0=2*t3-3*t2+1,a1=(t3-2*t2+t)*h,b0=3*t2-2*t3,b1=(t3-t2)*h;
  for(let k=0;k<3;k++){
    mano[k]=a0*A[1][k]+a1*_pend[0][i][k]+b0*B[1][k]+b1*_pend[0][j][k];
    gomito[k]=a0*A[3][k]+a1*_pend[1][i][k]+b0*B[3][k]+b1*_pend[1][j][k];
    palmo[k]=A[2][k]+(B[2][k]-A[2][k])*l;
  }
}
