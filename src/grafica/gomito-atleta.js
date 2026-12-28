import { Matrix3, Vector3 } from 'three';

// Il rig HD è in metri. A metà fra due ossa ruotate una rispetto all'altra,
// la media lineare conserva la direzione del cardine ma schiaccia le altre
// due. La correzione polare riporta il volume intorno al gomito. Sfumando alle
// estremità, lascia polso, dita, presa del pallone e pose delle ossa intatti.
const centri=[new Vector3(-.5045,1.3893,-.0546),new Vector3(.5050,1.3874,-.0566)];
const fascia=[.365,.443,.557,.635];
const minimoScala=.22;
const soglia=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const matrice=new Matrix3(),gram=new Matrix3(),correzione=new Matrix3(),v=new Vector3();

// Per le riserve quando la posa si cuoce nel GLB. Matrici nello stesso spazio
// di posizioneBind. Le due uscite contengono già il risultato dello skin.
export function raccordaGomito(posizioneBind,normaleBind,trasformazioni,giunti,pesi,indice,posizionePosata,normalePosata) {
  const x=Math.abs(posizioneBind.x);
  if(x<=fascia[0]||x>=fascia[3])return;
  const e=matrice.elements;e.fill(0);
  for(let k=0;k<4;k++){
    const i=4*indice+k,peso=pesi[i];if(!peso)continue;
    const osso=trasformazioni[giunti[i]].elements;
    for(let col=0;col<3;col++)for(let r=0;r<3;r++)e[3*col+r]+=peso*osso[4*col+r];
  }
  gram.copy(matrice).transpose().multiply(matrice);
  const scala2=.5*(gram.elements[0]+gram.elements[4]+gram.elements[8]-1);
  if(scala2>=.99999)return;
  // Per due rotazioni, autovalori di AᵀA = (1,k²,k²).
  // La regolarizzazione vicino a 180° evita inversioni al cambio di segno.
  const k=Math.sqrt(Math.max(minimoScala*minimoScala,scala2));
  const sfuma=soglia(fascia[0],fascia[1],x)*(1-soglia(fascia[2],fascia[3],x));
  gram.multiplyScalar(-1);gram.elements[0]++;gram.elements[4]++;gram.elements[8]++;
  correzione.multiplyMatrices(matrice,gram).multiplyScalar(sfuma/(k*(1+k)));
  posizionePosata.add(v.copy(posizioneBind).sub(centri[Number(posizioneBind.x>0)]).applyMatrix3(correzione));
  normalePosata.add(v.copy(normaleBind).applyMatrix3(correzione));
}

const raccordoGomitoGLSL=`
  mat3 scartoRotazioneGomito(vec3 p, mat3 a) {
    float x=abs(p.x);
    if(x<=${fascia[0]} || x>=${fascia[3]})return mat3(0.);
    mat3 gram=transpose(a)*a;
    float scala2=.5*(gram[0][0]+gram[1][1]+gram[2][2]-1.);
    if(scala2>=.99999)return mat3(0.);
    float k=sqrt(max(${minimoScala*minimoScala},scala2));
    float zona=smoothstep(${fascia[0]},${fascia[1]},x)*(1.-smoothstep(${fascia[2]},${fascia[3]},x));
    return (a*(mat3(1.)-gram))*(zona/(k*(1.+k)));
  }
  vec3 centroGomitoAtleta(float x) {
    return x>0. ? vec3(${centri[1].toArray().join(',')}) : vec3(${centri[0].toArray().join(',')});
  }
`;

// Da applicare una volta al materiale del corpo o della veste prima della
// compilazione. In replay riutilizza le matrici salvate del relativo istante.
export function raccordaShaderGomito(shader) {
  return shader.replace('#include <common>','#include <common>\n'+raccordoGomitoGLSL)
      .replace('#include <skinnormal_vertex>', `vec3 normaleBindGomito=objectNormal;
        #include <skinnormal_vertex>
        #ifdef USE_SKINNING
          mat3 raccordoGomito=scartoRotazioneGomito(position,mat3(skinMatrix));
          objectNormal+=raccordoGomito*normaleBindGomito;
        #endif`)
      .replace('#include <skinning_vertex>', `vec3 levaGomito=transformed-centroGomitoAtleta(position.x);
        #include <skinning_vertex>
        #ifdef USE_SKINNING
          transformed+=raccordoGomito*levaGomito;
        #endif`);
}
