// LE BRACCIA FRA IN PIEDI E NUOTO (v1.97). Ale: «Attenzione qui con il braccio e il gomito»: chi partiva entrava nella bracciata a metà, e se in quel momento
// un braccio era dietro si piegava al contrario, gomito in basso davanti e mano dietro la spalla. Nel primo video invece le mani vanno tutte e due avanti:
// un braccio si allunga davanti e aspetta, l'altro tira per primo sotto il petto. Così ogni braccio entra nella bracciata solo quando la sua mano è davanti.
// Chi smette di nuotare porta davanti anche il braccio che era dietro, passando di fuori. Solo disegno: la bracciata del gioco (p.phase) non cambia.
// lungo, corto: mano rispetto alla spalla (m) da disteso e da dritto; gomito: da che parte si piega; davanti: coseno della bracciata oltre il quale la mano è
// davanti; entra, ferma (chi smette: la mano fa più strada), esce: secondi; via: assetto sopra il quale si può cominciare a tirare (chi marca il centroboa sta a mezza altezza e tiene le mani davanti).
export const BRACCIATA_VISTA=Object.freeze({ lungo:[.47,-.05,.05], corto:[.36,-.12,.13], gomito:[-.15,-.45,1], palmo:[.15,-1,0], davanti:.7, entra:.12, ferma:.17, esce:.16, via:.55, dritto:.2, fermo:.06 });
const mescola=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),liscio=x=>x*x*(3-2*x);
// assetto: 0 dritto, 1 disteso. libero: senza palla e senza un gesto suo. braccio(lato,mano,gomito,palmo,polso,peso) disegna.
export function bracciaDavanti(p,V,assetto,libero,dt,braccio){
  const B=BRACCIATA_VISTA,s=p.bracciaPartenza||(p.bracciaPartenza={o:assetto,dritto:assetto<B.dritto,attesa:[false,false],w:[0,0],sale:B.entra}),d=assetto-s.o;s.o=assetto;
  if(assetto<B.dritto)s.dritto=true;
  if(d>1e-4&&s.dritto&&assetto>.02){s.dritto=false;s.attesa=[true,true];s.sale=B.entra;}
  if(d<-1e-4&&assetto>.3&&assetto<.97){if(!s.attesa[0]&&!s.attesa[1])s.sale=B.ferma;s.attesa=[true,true];}
  for(const [i,lato] of [[0,1],[1,-1]]){
    const davanti=Math.cos((p.phase||0)+(i?Math.PI:0));
    if(!libero||assetto<B.fermo&&d<=0||d>=0&&assetto>B.via&&davanti>B.davanti)s.attesa[i]=false;
    s.w[i]=Math.max(0,Math.min(1,s.w[i]+(s.attesa[i]?dt/s.sale:-dt/B.esce)));
    if(s.w[i]<=0)continue;
    const spalla=V[lato>0?'sR':'sL'],m=mescola(B.corto,B.lungo,assetto);
    braccio(lato,[spalla[0]+m[0],spalla[1]+m[1],spalla[2]+m[2]*lato],[B.gomito[0],B.gomito[1],B.gomito[2]*lato],B.palmo,0,liscio(s.w[i]));
  }
}
