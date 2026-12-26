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
