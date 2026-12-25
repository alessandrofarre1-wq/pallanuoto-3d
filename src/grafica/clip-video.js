// MOVIMENTI COPIATI DAI VIDEO (v1.85 portiere, v1.90 palla in mano): lettura delle clip in dati/*-video.js. Per ogni osso la rotazione dal
// riposo nel sistema del giocatore (x avanti, y su, z a destra), quaternioni int16; orma = millimetri dal pelo dell'acqua del punto fra le
// spalle e del bacino. Le clip si preparano con strumenti/video/.
import * as THREE from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
const opposto=n=>n.replace(/_l$|_r$/,s=>s==='_l'?'_r':'_l');
export function leggiClip(dati){
  const bytes=Uint8Array.from(atob(dati.packed),c=>c.charCodeAt(0)),vista=new DataView(bytes.buffer),valori=new Float32Array(bytes.length/2);
  for(let i=0;i<valori.length;i++)valori[i]=vista.getInt16(i*2,true)/32767;
  const N=dati.ossa.length,STRIDE=N*4,CLIP=Object.fromEntries(dati.clips.map(c=>[c.nome,c]));
  const SPECCHIO=dati.ossa.map(n=>{const i=dati.ossa.indexOf(opposto(n));return i<0?dati.ossa.indexOf(n):i;});
  // Posa di una clip: rotazioni dal riposo in out e orma (spalle e bacino) in misura. giro: la clip ricomincia. specchio: dall'altro lato.
  function campiona(nome,f,out,misura,specchio,giro=false){
    const clip=CLIP[nome],n=clip.frames;
    f=giro?((f%n)+n)%n:clamp(f,0,n-1);
    const i=Math.min(giro?n-1:n-2,Math.floor(f)),j=giro?(i+1)%n:i+1,u=f-i;
    for(let k=0;k<N;k++){
      const s=specchio?SPECCHIO[k]:k;
      qa.fromArray(valori,(clip.offset+i)*STRIDE+s*4);qb.fromArray(valori,(clip.offset+j)*STRIDE+s*4);
      qa.slerp(qb,u).normalize();if(specchio)qa.set(-qa.x,-qa.y,qa.z,qa.w);
      out[k].copy(qa);
    }
    for(let k=0;k<6;k++)misura[k]=(clip.orma[i*6+k]+(clip.orma[j*6+k]-clip.orma[i*6+k])*u)/1000*(specchio&&k%3===2?-1:1);
  }
  return {N,CLIP,SPECCHIO,campiona,indice:n=>dati.ossa.indexOf(n)};
}
const GAMBE=/^(thigh|calf|foot)_/;
// Con il modello in posa di riposo (corpo.js): ogni osso della clip e la sua rotazione di riposo nel sistema del giocatore.
export function nodiClip(dati,R,C){
  R.g.updateWorldMatrix(true,true);const inverso=R.g.getWorldQuaternion(new THREE.Quaternion()).invert();
  return dati.ossa.map((nome,index)=>{
    const osso=C.radice.getObjectByName(nome);if(!osso)throw new Error('Osso richiesto dai movimenti dei video mancante: '+nome);
    return {osso,index,nome,gamba:GAMBE.test(nome),riposo:osso.getWorldQuaternion(new THREE.Quaternion()).premultiply(inverso)};
  });
}
// Da q a meta per la parte k, dallo stesso lato del fotogramma prima (strada: la rotazione di allora, tutta zero all'inizio). Con la posa piena la
// strada non si vede: si riparte dalla più corta, se no la tibia restava avvolta di quasi un giro e all'inizio del tiro si srotolava. Cambia q.
const qd=new THREE.Quaternion();
export function aMeta(strada,q,meta,k){
  qd.copy(q).invert().premultiply(meta).normalize();const d=k<1?qd.dot(strada):0;if(d<0||d===0&&qd.w<0)qd.set(-qd.x,-qd.y,-qd.z,-qd.w);strada.copy(qd);
  const l=Math.hypot(qd.x,qd.y,qd.z);if(l<1e-6)return q;
  const angolo=Math.atan2(l,qd.w)*k,sn=Math.sin(angolo)/l;return q.premultiply(qd.set(qd.x*sn,qd.y*sn,qd.z*sn,Math.cos(angolo))).normalize();
}
