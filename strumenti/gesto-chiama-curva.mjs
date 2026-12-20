// Dal centro delle spalle, x davanti, y in alto e z a destra. Il braccio di
// sostegno rema sotto il pelo dell'acqua. Quello rivolto agli spalti mostra
// il palmo e accompagna due richiami, prima dal petto poi sopra la spalla.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MathUtils } from 'three';
import { v, bici, bind, riposo, braccio, rotazione, registraGesti } from './crea-esultanze-originali.mjs';

const rampa=(t,da,a)=>MathUtils.smoothstep(t,da,a);
const levata=(t,da,picco,ritorno)=>rampa(t,da,picco)*(1-rampa(t,picco,ritorno));
const durata=3;

function campiona(_,t){
  const invito=rampa(t,.08,.72)*(1-rampa(t,2.01,2.84));
  const sguardo=rampa(t,.02,.57)*(1-rampa(t,2.08,2.82));
  const primo=levata(t,.56,.95,1.26),secondo=levata(t,1.25,1.72,2.26);
  const solleva=.19*primo+.32*secondo;
  const posa=bici(t),maniMm=[];
  const busto=rotazione(-2*invito,-34*invito,1.5*invito+2*primo+3*secondo);
  for(const [n,peso] of [['spine',.30],['spine1',.63],['spine2',1],['neck',1],['head',1]]){
    const collo=n==='neck'?.55:n==='head'?1:0;
    const volta=rotazione(-2*invito*peso, -34*invito*peso-19*sguardo*collo,
      (1.5*invito+2*primo+3*secondo)*peso-collo*(2*primo+4*secondo));
    posa[n]=volta.multiply(riposo[n]);
  }
  for(const lato of ['right','left']){
    const chiama=lato==='right';
    const spalla=bind[lato+'Arm'].clone().applyQuaternion(busto);
    posa[lato+'Shoulder']=busto.clone().multiply(riposo[lato+'Shoulder']);
    const polso=chiama
      ?v(.19+.15*invito+.028*primo+.042*secondo,-.25+.155*invito+solleva,.39+.063*invito)
      :v(.19+.07*invito-.03*primo-.047*secondo,-.25-.045*invito-.014*secondo,-.39-.095*invito-.02*secondo);
    const gomito=chiama?v(-.09,-.40,.63+.05*invito):v(-.12,-.36,-.65);
    const direzione=chiama?v(.90-.19*invito,-.12+.32*invito+.24*primo+.39*secondo,-.13-.24*invito).normalize()
      :v(.97,-.12,.13).normalize();
    const palmo=v(.03,-1,chiama?.10:-.10);
    // La supinazione avviene mentre l'avambraccio esce dall'acqua. Durante
    // le due levate resta in vista l'incavo della mano, con il pollice libero.
    if(chiama)palmo.applyAxisAngle(direzione,2.97*invito);
    const gesto={polso,gomito,direzione,palmo,chiusa:.04+(chiama?.08*invito:0)};
    for(const punto of [polso,gomito,direzione,palmo])punto.applyQuaternion(busto);
    braccio(posa,lato,spalla,gesto);
    maniMm.push(...polso.toArray().map(x=>Math.round(x*1000)));
  }
  return {posa,su:63*invito+25*primo+49*secondo,maniMm};
}

export const creaRichiamoCurva=()=>registraGesti([{name:'celebrate_lift_crowd',nome:'chiama la curva'}],campiona,15,durata);
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const dati=creaRichiamoCurva(),out=new URL('../src/grafica/dati/esultanza-chiama-curva.js',import.meta.url);
  fs.writeFileSync(out,'// Generato da strumenti/gesto-chiama-curva.mjs.\nexport default '+JSON.stringify(dati)+';\n');
}
