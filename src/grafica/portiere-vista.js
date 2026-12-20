// Le braccia seguono i giunti della stessa sagoma usata per gli urti. La
// rotazione del palmo distingue il lato di presa dal braccio che rema.
const fronte=[1,.08,0], appoggio=[.16,-.95,.18];

export function orientaManiPortiere(T,parata){
  const u=Math.max(parata.gesto==='uscitaBassa'?parata.aperturaUscita||0:0,parata.progresso||0);
  T.oriz=0;
  T.torsioneVista=0;
  for(const lato of [1,-1]){
    const suffisso=lato===1?'R':'L';
    const entrambe=parata.dueMani||parata.gesto==='uscitaBassa';
    const agisce=entrambe||lato===parata.latoMano;
    let x,y,z;
    if(!agisce){[x,y,z]=appoggio;z*=lato;}
    else if(parata.gesto==='uscitaBassa'){x=.9;y=.10;z=.4*lato;}
    else if(parata.dueMani){x=.78;y=.18;z=-.47*lato;}
    else if(parata.gesto==='basso'){x=.87;y=.24;z=.28*lato;}
    else {x=.95;y=.08;z=.19*lato;}
    T['n'+suffisso]=[fronte[0]+(x-fronte[0])*u,fronte[1]+(y-fronte[1])*u,z*u];
    T['polso'+suffisso]=.08+(agisce?-.05:.14)*u;
    T['morbido'+suffisso]=0;
  }
  T.portiereAperto=true;
  T.parataSagoma=parata;
}
