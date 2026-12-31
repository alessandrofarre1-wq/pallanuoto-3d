// I DUE TIRI DEL RISCALDAMENTO (v2.80, Ale: «puoi mettere un alza e tiro con gol e poi un passaggio e tiro al volo con parata»).
// Sono presi dal gioco vero: strumenti/registra-tiri-prepartita.mjs gioca le due sfide del training center e salva le ossa disegnate
// di chi tira, di chi passa e del portiere, più il pallone, 30 volte al secondo. Qui quelle pose si rimettono sugli atleti del
// filmato: stessi movimenti della partita, niente gesti fatti a parte. Solo disegno.
import * as THREE from 'three';
import dati from './dati/tiri-prepartita.js';

// taglio: secondo del riscaldamento in acqua in cui comincia la ripresa dei tiri (lo stacco della camera); volo: quando comincia la
// ripresa del tiro al volo, contata dallo stacco; sfuma: secondi per passare dalla posa d'attesa del filmato a quella registrata;
// portiere: secondi in cui il portiere, dopo il gol, torna al centro per il secondo tiro; attesa: posti (metri dalla linea di porta,
// metri di lato) di chi nell'arco non tira: alle spalle della camera (mezzo fuori dal quadro si vedrebbe tagliato) e fuori dalle corsie di chi fa gli scatti; stacco: secondi in cui il pallone lascia lo scarto della mano dopo il lancio;
// presa: distanza massima, in metri, fra il centro del pallone e la mano che lo tiene;
// passa: chi passa, nel gioco, riparte subito a nuoto verso la porta e finisce accanto a chi tira: qui dopo il passaggio (dopo
// «dopo» secondi) la sua registrazione rallenta fino a fermarsi in «frena» secondi e lui torna alla posa d'attesa in «torna» secondi
export const TIRI_PREGARA=Object.freeze({ taglio:5, volo:2.8, sfuma:.35, portiere:.8, attesa:[[6.9,-8.8],[5.6,-9.2]], stacco:.2, presa:.22,
  passa:Object.freeze({ dopo:.03, frena:.07, torna:.6 }) });

const FISSI=13;      // figura (x, z, giro), bacino (posto e rotazione), mano che tira
let pronti=null;
function clips(){
  if(pronti)return pronti;
  const bytes=Uint8Array.from(atob(dati.packed),c=>c.charCodeAt(0)),valori=new Int16Array(bytes.buffer);
  pronti={};
  for(const [nome,c] of Object.entries(dati.clips)){
    let offset=0;
    const atleti=c.atleti.map(a=>{ const o={...a,offset,ferme:Object.entries(a.ferme).map(([n,q])=>[n,new THREE.Quaternion(...q)])};offset+=FISSI+4*a.ossa.length;return o; });
    const passo=offset+8,palla=offset,tiene=[];
    for(let n=0;n<c.quadri;n++)tiene.push(valori[c.inizio+n*passo+palla+7]);
    // per ogni fotogramma: chi aveva il pallone per ultimo, da quando è in volo e chi lo prende dopo (e quando)
    const volo=tiene.map((chi,n)=>{ if(chi>=0)return null;
      let da=n;while(da>=0&&tiene[da]<0)da--;let a=n;while(a<tiene.length&&tiene[a]<0)a++;
      return {da:da<0?-1:tiene[da],dal:da,a:a<tiene.length?tiene[a]:-1,al:a}; });
    pronti[nome]={...c,valori,atleti,passo,palla,tiene,volo,durata:(c.quadri-1)/dati.fps};
  }
  return pronti;
}
export const durataRipresa=nome=>clips()[nome].durata;
export const eventiRipresa=nome=>clips()[nome].eventi;
export const latoRipresa=nome=>Math.sign(clips()[nome].porta);   // da che parte è la porta della registrazione
export const ruoliRipresa=nome=>clips()[nome].atleti.map(a=>({ruolo:a.ruolo,mano:a.mano}));

const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),qC=new THREE.Quaternion(),mezzoGiro=new THREE.Quaternion(0,1,0,0),su=new THREE.Vector3(0,1,0),v1=new THREE.Vector3();
const mix=(a,b,u)=>a+(b-a)*u;
function dove(c,t){ const f=Math.max(0,Math.min(c.quadri-1,t*dati.fps)),n=Math.min(c.quadri-2,Math.floor(f));return [c.inizio+n*c.passo,f-n,n]; }
const quat=(V,o,q)=>q.set(V[o],V[o+1],V[o+2],V[o+3]).normalize();

// Dov'è e dove guarda la figura (metri e radianti nel campo del filmato). verso: +1 se la porta è dalla parte della registrazione,
// −1 se è dall'altra: allora tutta la scena gira di mezzo giro attorno al centro vasca, così chi è destro resta destro.
export function figuraRipresa(nome,indice,t,verso,out){
  const c=clips()[nome],a=c.atleti[indice],[o,u]=dove(c,t),V=c.valori,i=o+a.offset,j=i+c.passo;
  out.x=verso*mix(V[i],V[j],u)/1000;out.z=verso*mix(V[i+1],V[j+1],u)/1000;out.giro=mix(V[i+2],V[j+2],u)/5000+(verso<0?Math.PI:0);
  return out;
}
export function manoRipresa(nome,indice,t,verso,out){
  const c=clips()[nome],a=c.atleti[indice],[o,u]=dove(c,t),V=c.valori,i=o+a.offset+10,j=i+c.passo;
  return out.set(verso*mix(V[i],V[j],u)/1000,mix(V[i+1],V[j+1],u)/1000,verso*mix(V[i+2],V[j+2],u)/1000);
}
const figura={x:0,z:0,giro:0},ossaDi=new WeakMap();
function ossa(R,a){
  let M=ossaDi.get(R.corpo);if(!M)ossaDi.set(R.corpo,M=new Map());
  let L=M.get(a);
  if(!L){ const per={};R.g.traverse(x=>{ if(x.isBone)per[x.name]=x; });L={vive:a.ossa.map(n=>per[n]),ferme:a.ferme.map(([n,q])=>[per[n],q])};M.set(a,L); }
  return L;
}
// Mette sull'atleta la posa registrata. peso 1 = tutta, meno = mescolata con la posa che l'atleta ha già (l'attesa del filmato).
export function applicaRipresa(R,nome,indice,t,peso,verso){
  if(!(peso>0))return;
  const c=clips()[nome],a=c.atleti[indice],[o,u]=dove(c,t),V=c.valori,i=o+a.offset,j=i+c.passo,g=R.g,L=ossa(R,a),bacino=R.corpo.ossa.bacino;
  figuraRipresa(nome,indice,t,verso,figura);
  g.position.x=mix(g.position.x,figura.x,peso);g.position.y=mix(g.position.y,0,peso);g.position.z=mix(g.position.z,figura.z,peso);
  g.quaternion.slerp(qA.setFromAxisAngle(su,figura.giro),peso);
  for(let k=0;k<L.vive.length;k++){ const osso=L.vive[k];if(!osso)continue;
    osso.quaternion.slerp(quat(V,i+FISSI+4*k,qA).slerp(quat(V,j+FISSI+4*k,qB),u),peso); }
  for(const [osso,q] of L.ferme)if(osso)osso.quaternion.slerp(q,peso);
  // il bacino è registrato nel campo, non rispetto alla figura: così il corpo sta alla stessa altezza sull'acqua qualunque sia la statura
  bacino.parent.updateWorldMatrix(true,false);
  v1.set(verso*mix(V[i+3],V[j+3],u)/1000,mix(V[i+4],V[j+4],u)/1000,verso*mix(V[i+5],V[j+5],u)/1000);
  quat(V,i+6,qA).slerp(quat(V,j+6,qB),u);if(verso<0)qA.premultiply(mezzoGiro);
  bacino.parent.worldToLocal(v1);bacino.parent.getWorldQuaternion(qC).invert().multiply(qA);
  bacino.position.lerp(v1,peso);bacino.quaternion.slerp(qC,peso);
}
// Il pallone registrato: posto nel campo, chi lo tiene (indice dell'atleta della ripresa, −1 in volo) e, in volo, da chi a chi.
export function pallaRipresa(nome,t,verso,out){
  const c=clips()[nome],[o,u,n]=dove(c,t),V=c.valori,i=o+c.palla,j=i+c.passo,m=u<.5?n:n+1;
  out.posto.set(verso*mix(V[i],V[j],u)/1000,mix(V[i+1],V[j+1],u)/1000,verso*mix(V[i+2],V[j+2],u)/1000);
  quat(V,i+3,out.giro).slerp(quat(V,j+3,qB),u);if(verso<0)out.giro.premultiply(mezzoGiro);
  out.tiene=c.tiene[m];out.volo=c.volo[m];out.quadro=n+u;out.fps=dati.fps;
  return out;
}
