// v1.28 (Ale: «controlla il movimento del portiere quando gli viene fatta la palomba: si sposta completamente dalla traiettoria, ma non
// deve essere così»). Un tentativo che non arriva su un tiro teso è una lettura sbagliata: braccio e corpo vanno dal lato opposto.
// Sulla palombella non c'è un lato da indovinare: chi non ci arriva va verso la palla con il braccio corto, mai dall'altra parte.
import assert from 'node:assert/strict';
globalThis.window={__rnd:()=>{throw new Error('Il tentativo non deve estrarre il caso');}};
const {creaTentativoPortiere,avanzaTentativoPortiere}=await import('../src/parata-portiere.js');
const scheda={nome:'Portiere'};
const portiere=dir=>({uid:4,num:1,scheda,x:dir*10.5,z:0,fx:-dir,fz:0,stamina:1,s:{rif:80},team:{dir:-dir},excluded:false});
// palombella che sale verso il portiere e scende alla sua destra o sinistra; tiro teso sullo stesso lato
const palla=(dir,lato,lob)=>lob?{x:dir*4,y:1.4,z:lato*.1,vx:dir*8,vy:3.2,vz:lato*.9,flightT:0}:{x:dir*4,y:.7,z:lato*.1,vx:dir*18,vy:.6,vz:lato*1.8,flightT:0};
const mani=t=>[t.sfere[24].centro.slice(),t.sfere[25].centro.slice()];      // mani nel mondo
let casi=0;
for(const dir of [1,-1])for(const lato of [1,-1])for(const lob of [true,false]){
  const g=portiere(dir),b=palla(dir,lato,lob);
  const t=creaTentativoPortiere(g,b,{probabilita:.2,caso:.9,time:10,lob});
  assert.equal(t.riuscita,false,'tentativo che non arriva');
  const zPalla=t.bersaglio[2]-g.z;
  assert.ok(Math.abs(zPalla)>.3,'la palla passa di lato al portiere');
  const prima=mani(t);
  // v1.77: la palombella si segue per tutto il volo e il braccio si alza quando la palla arriva: la palla della prova deve volare davvero.
  const da={...b};
  for(let i=1;i<=48;i++){const u=i/60;b.flightT=u;if(lob)Object.assign(b,{x:da.x+da.vx*u,y:da.y+da.vy*u-4.905*u*u,z:da.z+da.vz*u,vy:da.vy-9.81*u});avanzaTentativoPortiere(t,g,b,10+u);}
  const dopo=mani(t);
  // la mano che si è spostata di più di lato
  const spost=[0,1].map(k=>dopo[k][2]-prima[k][2]).sort((a,c)=>Math.abs(c)-Math.abs(a))[0];
  const zLetto=t.bersaglioLetto[2]-g.z;
  if(lob){
    assert.ok(Math.sign(zLetto)===Math.sign(zPalla)&&Math.abs(t.bersaglioLetto[2]-t.bersaglio[2])<1e-9,
      `palombella (verso ${dir}, lato ${lato}): chi non ci arriva va dalla parte della palla (letto ${zLetto.toFixed(2)}, palla ${zPalla.toFixed(2)})`);
    assert.ok(Math.sign(spost)===Math.sign(zPalla)&&Math.abs(spost)>.1,
      `palombella (verso ${dir}, lato ${lato}): il braccio si allunga verso la palla (${spost.toFixed(2)})`);
  }else{
    assert.ok(Math.sign(zLetto)===-Math.sign(zPalla)&&Math.sign(spost)===-Math.sign(zPalla),
      `tiro teso (verso ${dir}, lato ${lato}): la lettura sbagliata resta dal lato opposto (braccio ${spost.toFixed(2)})`);
  }
  casi++;
}
console.log(`PASS palombella e portiere v1.28: ${casi} tentativi che non arrivano, sulla palombella verso la palla e sul tiro teso dal lato opposto, entrambi i versi`);
