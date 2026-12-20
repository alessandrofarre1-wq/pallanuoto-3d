// Dal pelo dell'acqua: raccolta verso lo sterno, lancio a mani divergenti,
// esaurimento della spinta e ritorno alla bicicletta.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {MathUtils} from 'three';
import {v,bici,bind,riposo,braccio,rotazione,registraGesti} from './crea-esultanze-originali.mjs';

const rampa=(t,da,a)=>MathUtils.smoothstep(t,da,a);
function campiona(_,t){
  const raccoglie=rampa(t,.10,.65), salita=rampa(t,.64,1.10);
  const distende=1-rampa(t,1.31,2.52);
  const piega=raccoglie*(1-salita);
  const petto=rotazione(0,0,-12*piega+7*salita*distende);
  const posa=bici(t), maniMm=[];
  for(const [nome,peso] of [['spine',.28],['spine1',.62],['spine2',1],['neck',.72],['head',.48]]){
    posa[nome]=rotazione(0,0,(-12*piega+7*salita*distende)*peso).multiply(riposo[nome]);
  }
  for(const lato of ['right','left']){
    const segno=lato==='right'?1:-1, tempo=t-(segno<0?.045:0);
    const prende=rampa(tempo,.10,.63), getta=rampa(tempo,.64,1.13), torna=rampa(tempo,1.28,2.55);
    const polso=v(.19,-.19,segno*.40).lerp(v(.285,-.32,segno*.17),prende)
      .lerp(v(.18,.31,segno*.50),getta).lerp(v(.19,-.19,segno*.40),torna);
    const gomito=v(-.15,-.25,segno*.64).lerp(v(-.14,.10,segno*.66),getta*(1-torna));
    const spalla=bind[lato+'Arm'].clone();
    // L'asse della mano segue il radio: la pronazione cambia la presa senza
    // piegare il polso ad angolo retto quando la palma supera la spalla.
    const u=spalla.distanceTo(bind[lato+'ForeArm']), f=bind[lato+'ForeArm'].distanceTo(bind[lato+'Hand']);
    const asse=polso.clone().sub(spalla), L=asse.length();asse.normalize();
    const d=(u*u-f*f+L*L)/(2*L);
    const polo=gomito.clone().sub(spalla);polo.addScaledVector(asse,-polo.dot(asse)).normalize();
    const e=spalla.clone().addScaledVector(asse,d).addScaledVector(polo,Math.sqrt(u*u-d*d));
    const direzione=polso.clone().sub(e).normalize();
    const palmo=v(.03,-1,segno*.10);
    // Il palmo si gira verso l'alto sotto la superficie. Ruota verso
    // l'esterno al termine del lancio, poi ritrova l'appoggio per remare.
    palmo.applyAxisAngle(direzione,segno*(2.88*prende-.56*getta)*(1-torna));
    for(const punto of [polso,gomito,direzione,palmo,spalla])punto.applyQuaternion(petto);
    posa[lato+'Shoulder']=petto.clone().multiply(riposo[lato+'Shoulder']);
    braccio(posa,lato,spalla,{polso,gomito,direzione,palmo,chiusa:.09*prende*(1-getta)});
    maniMm.push(...polso.toArray().map(x=>Math.round(x*1000)));
  }
  return {posa,su:-34*piega+124*salita*distende,maniMm};
}
export const creaLancioAcqua=()=>registraGesti([{name:'celebrate_water_throw',nome:'lancio d’acqua a due mani'}],campiona,24,3);
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const out=new URL('../src/grafica/dati/esultanza-lancio-acqua.js',import.meta.url);
  fs.writeFileSync(out,'// Generato da strumenti/gesto-lancio-acqua.mjs.\nexport default '+JSON.stringify(creaLancioAcqua())+';\n');
}
