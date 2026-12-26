// MOVIMENTI COPIATI DAI VIDEO (v1.85 portiere, v1.90 palla in mano): lettura delle clip in dati/*-video.js. Per ogni osso la rotazione dal
// riposo nel sistema del giocatore (x avanti, y su, z a destra), quaternioni int16; orma = millimetri dal pelo dell'acqua del punto fra le
// spalle e del bacino. Le clip si preparano con strumenti/video/.
import * as THREE from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),qa=new THREE.Quaternion();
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
    // v1.99 (Ale, 26/12: «il movimento deve essere sempre fluido»): fra un fotogramma del video e il successivo la posa andava in linea retta, e a ogni
    // fotogramma del video (24 al secondo) mani e piedi cambiavano velocità di colpo. Ora la strada è una curva che passa per gli stessi fotogrammi
    // (Catmull-Rom sui quattro vicini): ai fotogrammi interi la posa è quella di prima, in mezzo non ci sono più spigoli.
    const h=giro?(i-1+n)%n:Math.max(0,i-1),l=giro?(j+1)%n:Math.min(n-1,j+1),u2=u*u,u3=u2*u;
    const w0=(-u3+2*u2-u)/2,w1=(3*u3-5*u2+2)/2,w2=(-3*u3+4*u2+u)/2,w3=(u3-u2)/2,V=valori;
    for(let k=0;k<N;k++){
      const o=(specchio?SPECCHIO[k]:k)*4,a=(clip.offset+i)*STRIDE+o,b=(clip.offset+j)*STRIDE+o,c=(clip.offset+h)*STRIDE+o,d=(clip.offset+l)*STRIDE+o;
      const x=V[a],y=V[a+1],z=V[a+2],w=V[a+3];
      // i quattro dalla stessa parte del fotogramma di partenza (q e -q sono la stessa rotazione)
      const sb=x*V[b]+y*V[b+1]+z*V[b+2]+w*V[b+3]<0?-w2:w2,sc=x*V[c]+y*V[c+1]+z*V[c+2]+w*V[c+3]<0?-w0:w0,sd=x*V[d]+y*V[d+1]+z*V[d+2]+w*V[d+3]<0?-w3:w3;
      qa.set(w1*x+sb*V[b]+sc*V[c]+sd*V[d],w1*y+sb*V[b+1]+sc*V[c+1]+sd*V[d+1],w1*z+sb*V[b+2]+sc*V[c+2]+sd*V[d+2],w1*w+sb*V[b+3]+sc*V[c+3]+sd*V[d+3]).normalize();
      if(specchio)qa.set(-qa.x,-qa.y,qa.z,qa.w);
      out[k].copy(qa);
    }
    for(let k=0,m=clip.orma;k<6;k++)misura[k]=(w0*m[h*6+k]+w1*m[i*6+k]+w2*m[j*6+k]+w3*m[l*6+k])/1000*(specchio&&k%3===2?-1:1);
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
