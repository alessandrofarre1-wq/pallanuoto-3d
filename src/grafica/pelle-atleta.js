// LA PELLE ATTACCATA ALLE OSSA (v2.85; Ale, 31/12: «è come se i corpi per te fossero dei palloncini riempiti d'aria che se si arrotolano si restringono …
// Una spalla invece è attaccata al resto del corpo» e, sul braccio, «il gomito non si piega in quel modo e non si assottiglia»).
//
// Prima ogni punto della pelle era la media dei posti in cui lo portavano le ossa vicine. La media di due ossa girate una rispetto all'altra cade più vicino
// all'asse: un braccio che ruota su se stesso strizzava la spalla come un palloncino attorcigliato (a mezzo giro la sezione diventava un punto), una giuntura
// piegata si schiacciava a nastro. Il gomito aveva già una sua correzione (gomito-atleta.js); spalle, polsi, anche, ginocchia e caviglie no.
//
// Qui la pelle fa quello che fa in un corpo:
// 1. LA ROTAZIONE DI UN ARTO SU SE STESSO SI DISTRIBUISCE LUNGO L'ARTO. Alla spalla la pelle resta con il busto, al gomito è girata con il braccio, in mezzo
//    gira un po' alla volta: ogni anello ruota intero attorno all'osso, quindi non perde sezione. Lo stesso dal gomito al polso (il palmo che si gira),
//    dall'anca al ginocchio e dal ginocchio alla caviglia.
// 2. A OGNI GIUNTURA LA PELLE RUOTA ATTORNO AL CENTRO DELLA GIUNTURA, della rotazione di mezzo fra le ossa che la tirano, invece di scivolare verso l'asse:
//    il volume resta quello che era.
// Vale per ogni scena, perché sta nel materiale del corpo: partita, replay (che riusano le matrici salvate), esultanze, panchina, film d'apertura.
// Mani e dita restano com'erano (la presa della palla è misurata su quelle), e così la testa, che è rimpicciolita e ha la mimica.
//
// Lo stesso conto c'è due volte: in GLSL per la scheda grafica e in JS (pellePunto) per le prove, che controllano che coincidano.
//
// SICURA SU OGNI SCHEDA GRAFICA (v2.91; Ale, 1/1, dal tablet: i corpi erano triangoli sparsi). La prima stesura usava tavole scritte nel programma e lette con
// un indice variabile, cicli e piccoli elenchi locali: è tutto nelle regole del linguaggio, ma non tutte le schede dei telefoni lo eseguono bene. Ora:
// - le tavole stanno in una trama letta con texelFetch, come le matrici delle ossa che three legge da sempre;
// - nessun ciclo e nessun elenco: i quattro pesi sono scritti uno per uno;
// - il punto e la normale non si allontanano mai dal posto in cui li porterebbero le ossa da sole più di PELLE.lontano: un conto sbagliato (o non un numero)
//   lascia il punto dov'era con il disegno di three, invece di un triangolo sparato via;
// - all'avvio il gioco misura sulla scheda vera (pelle-prova.js): se non fa lo stesso conto di pellePunto, PELLE_SCHEDA.semplice accende il disegno di three.
import * as THREE from 'three';

import { CON } from '../misura.js';

export const PELLE=Object.freeze({
  // i tratti lungo cui si distribuisce la rotazione: [osso, osso dopo, dove comincia, dove finisce] in frazioni della lunghezza dell'osso
  tratti:Object.freeze([['upperarm','lowerarm',0,.9],['lowerarm','hand',0,.92],['thigh','calf',.05,.9],['calf','foot',0,.92]]),
  giunture:/^(upperarm|lowerarm|hand|thigh|calf|foot|ball)_/,      // le giunture vere: il centro attorno a cui ruota la pelle è la loro
  poco:.05,                 // schiena, clavicole e collo contano come centro solo dove non c'è una giuntura vera
  ferme:/^head$/,           // la testa non si tocca
  minimo:.22,               // vicino al mezzo giro fra due ossa la rotazione di mezzo non è più definita: la correzione sfuma invece di saltare
  opposto:-.98,             // un osso girato all'opposto di com'è a riposo non ha una rotazione su se stesso misurabile
  lontano:.30,              // unità del modello: quanto al massimo un punto della pelle sta lontano da dove lo porterebbero le ossa da sole (in 240 s di partita arriva a 0,15)
});
// Come disegna questa scheda grafica: lo decide pelle-prova.js all'avvio, prima che un corpo sia disegnato. semplice = il disegno di three, senza la pelle
export const PELLE_SCHEDA={ semplice:false, provata:false, scartoMm:null, letturaMm:null, motivo:'', scheda:'', guasta:false };      // guasta: solo per le prove, la scheda sbaglia apposta

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const uni=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
// v girato attorno all'asse a (lungo 1) dell'angolo t
const gira=(v,a,t)=>{const c=Math.cos(t),s=Math.sin(t),d=dot(a,v)*(1-c),k=cross(a,v);return [v[0]*c+k[0]*s+a[0]*d,v[1]*c+k[1]*s+a[1]*d,v[2]*c+k[2]*s+a[2]*d];};
// matrici 4×4 per colonne (come THREE.Matrix4.elements): parte che ruota applicata a un vettore, la sua trasposta, e il punto
const ruota=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]];
const ruotaT=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[4]*v[0]+m[5]*v[1]+m[6]*v[2],m[8]*v[0]+m[9]*v[1]+m[10]*v[2]];

// Le tavole di uno scheletro a riposo. ossa: [{nome, padre (indice o -1), origine:[x,y,z]}] nell'ordine della pelle (skinIndex), nello spazio del modello
export function tavolePelle(ossa){
  const n=ossa.length,fondo=ossa.map((o,i)=>{let f=0;for(let p=o.padre;p>=0;p=ossa[p].padre)f++;return f;});
  const peso=ossa.map(o=>PELLE.ferme.test(o.nome)?-1:PELLE.giunture.test(o.nome)?1:PELLE.poco);
  const tratti=[null],diOsso=new Array(n).fill(0);
  for(const lato of ['l','r'])for(const [nome,dopo,s0,s1] of PELLE.tratti){
    const k=ossa.findIndex(o=>o.nome===nome+'_'+lato),d=ossa.findIndex(o=>o.nome===dopo+'_'+lato);
    if(k<0||d<0)throw new Error('La pelle non trova le ossa '+nome+'_'+lato+' e '+dopo+'_'+lato);
    const o=ossa[k].origine,v=sub(ossa[d].origine,o),L=Math.hypot(...v),a=uni(v);
    // una direzione di fianco all'osso, la stessa per chi misura la rotazione e per chi la toglie
    const b=uni(cross(a,Math.abs(a[1])<.9?[0,1,0]:[1,0,0]));
    tratti.push({osso:k,porta:ossa[k].padre,o:[...o],a,b,L,s0,s1,su:0,nome:nome+'_'+lato});
    diOsso[k]=tratti.length-1;
  }
  // ogni osso sta nel tratto più vicino andando verso il bacino (la mano nell'avambraccio, che a sua volta è portato dal braccio)
  for(let i=0;i<n;i++)for(let p=i;p>=0&&!diOsso[i];p=ossa[p].padre)if(tratti.some((t,k)=>k&&t.osso===p))diOsso[i]=tratti.findIndex((t,k)=>k&&t.osso===p);
  for(let k=1;k<tratti.length;k++){const p=tratti[k].porta;if(p>=0)tratti[k].su=diOsso[p];}
  return {n,origine:ossa.map(o=>[...o.origine]),peso,fondo,tratto:diOsso,tratti,nomi:ossa.map(o=>o.nome)};
}

// Dallo scheletro del modello (THREE.Skeleton) e dalla matrice di riposo della pelle. La pelle e le ossa a riposo devono stare nello stesso spazio
export function tavoleDaScheletro(scheletro,bindMatrix){
  const e=bindMatrix?.elements;
  if(e&&[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1].some((v,i)=>Math.abs(e[i]-v)>1e-6))throw new Error('La pelle si aspetta il modello a riposo nello spazio delle ossa');
  return tavolePelle(scheletro.bones.map((b,i)=>{
    // dove sta l'osso a riposo: l'inversa della sua matrice inversa (rigida)
    const m=scheletro.boneInverses[i].elements,t=[m[12],m[13],m[14]],s2=m[0]*m[0]+m[1]*m[1]+m[2]*m[2];
    return {nome:b.name,padre:scheletro.bones.indexOf(b.parent),origine:ruotaT(m,t).map(v=>-v/s2)};
  }));
}

// di quanto è girato su se stesso un tratto rispetto all'osso che lo porta. X: matrici delle ossa (da riposo a posa), per colonne
export function torsionePelle(tav,t,X){
  const T=tav.tratti[t],B=X[T.osso],P=X[T.porta],a=T.a;
  const a1=uni(ruotaT(P,ruota(B,a))),w=ruotaT(P,ruota(B,T.b)),c=dot(a1,a);
  if(c<PELLE.opposto)return 0;
  // la rotazione più corta che riporta l'osso nella direzione di riposo: quello che resta è la rotazione su se stesso
  const k=cross(a1,a),kw=cross(k,w),q=dot(k,w)/(1+c),wu=[c*w[0]+kw[0]+k[0]*q,c*w[1]+kw[1]+k[1]*q,c*w[2]+kw[2]+k[2]*q];
  return Math.atan2(dot(wu,cross(a,T.b)),dot(wu,T.b));
}
// LA TORSIONE UNA VOLTA PER OSSO (v2.93, candidata: si accende con ?con=torsione, misura.js, finché Ale non l'ha misurata sul telefono). Di quanto è
// girato su se stesso un tratto non dipende dal punto della pelle, ma la scheda grafica rifà il conto per ogni punto (fino a otto volte per punto, con
// otto letture delle ossa ogni volta). Qui lo fa il gioco, una volta per tratto a ogni aggiornamento dello scheletro, e lo scrive nelle caselle libere
// in fondo alla trama delle ossa (quella che three manda già alla scheda): la scheda legge un numero. Stesso conto, stesso risultato.
// m: le matrici dello scheletro (16 numeri per osso), seguite dalle caselle libere
export function torsioniScheletro(tav,m){
  const base=4*(4*tav.n),T=tav.tratti;
  if(m.length<base+4*T.length)return false;
  for(let t=1;t<T.length;t++){
    const a=T[t].a,b=T[t].b,B=16*T[t].osso,P=16*T[t].porta;
    // come torsionePelle, senza creare elenchi: Pᵀ(B·a) e Pᵀ(B·b)
    const ax=m[B]*a[0]+m[B+4]*a[1]+m[B+8]*a[2],ay=m[B+1]*a[0]+m[B+5]*a[1]+m[B+9]*a[2],az=m[B+2]*a[0]+m[B+6]*a[1]+m[B+10]*a[2];
    const bx=m[B]*b[0]+m[B+4]*b[1]+m[B+8]*b[2],by=m[B+1]*b[0]+m[B+5]*b[1]+m[B+9]*b[2],bz=m[B+2]*b[0]+m[B+6]*b[1]+m[B+10]*b[2];
    let x=m[P]*ax+m[P+1]*ay+m[P+2]*az,y=m[P+4]*ax+m[P+5]*ay+m[P+6]*az,z=m[P+8]*ax+m[P+9]*ay+m[P+10]*az;
    const wx=m[P]*bx+m[P+1]*by+m[P+2]*bz,wy=m[P+4]*bx+m[P+5]*by+m[P+6]*bz,wz=m[P+8]*bx+m[P+9]*by+m[P+10]*bz;
    const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
    const c=x*a[0]+y*a[1]+z*a[2];let th=0;
    if(c>=PELLE.opposto){
      const kx=y*a[2]-z*a[1],ky=z*a[0]-x*a[2],kz=x*a[1]-y*a[0],q=(kx*wx+ky*wy+kz*wz)/(1+c);
      const ux=c*wx+(ky*wz-kz*wy)+kx*q,uy=c*wy+(kz*wx-kx*wz)+ky*q,uz=c*wz+(kx*wy-ky*wx)+kz*q;
      th=Math.atan2(ux*(a[1]*b[2]-a[2]*b[1])+uy*(a[2]*b[0]-a[0]*b[2])+uz*(a[0]*b[1]-a[1]*b[0]),ux*b[0]+uy*b[1]+uz*b[2]);
    }
    m[base+4*t]=th;
  }
  return true;
}
// Lo scheletro di un corpo vestito con la pelle: da qui in poi ogni suo aggiornamento scrive anche le torsioni. Una volta sola per scheletro
const VESTITI=new WeakSet();
export function vestiScheletro(tav,scheletro){
  if(!CON.torsione||!scheletro||VESTITI.has(scheletro))return;
  VESTITI.add(scheletro);
  if(scheletro.boneTexture===null)scheletro.computeBoneTexture();      // la trama con le caselle libere: three la creerebbe al primo disegno
  if(scheletro.boneMatrices.length<4*(4*tav.n+tav.tratti.length))throw new Error('Nella trama delle ossa non c\'è posto per le torsioni della pelle');
  const aggiorna=scheletro.update;
  scheletro.update=function(){ aggiorna.call(this); torsioniScheletro(tav,this.boneMatrices); };
  torsioniScheletro(tav,scheletro.boneMatrices);
}
// per un punto a riposo: di quanto va girato attorno al tratto t prima delle ossa, e quanto cambia quell'angolo per metro lungo l'osso
function trattoPunto(tav,t,p,X,memo){
  const T=tav.tratti[t],s=dot(sub(p,T.o),T.a)/T.L,f=Math.max(0,Math.min(1,(s-T.s0)/(T.s1-T.s0)));
  if(f>=1)return [0,0];
  const th=memo[t]??(memo[t]=torsionePelle(tav,t,X));
  return [-th*(1-f),s>T.s0&&s<T.s1?th/((T.s1-T.s0)*T.L):0];
}
const MEMO=new WeakMap();

// Un punto della pelle. riposo: dov'è nel modello a riposo (decide tratti e centri); p, n: punto e normale prima delle ossa (con le corporature);
// X: matrici delle ossa per colonne, da riposo a posa, nello spazio del modello; giunti, pesi: quattro per punto; i: quale punto. Scrive in outP e outN
export function pellePunto(tav,riposo,p,n,X,giunti,pesi,i,outP,outN){
  let memo=MEMO.get(X);if(!memo)MEMO.set(X,memo={});
  const A=[0,0,0,0,0,0,0,0,0],N=[0,0,0],Q=[0,0,0],C=[0,0,0];let G=0,ferma=false,fondo=99,quanti=0;
  for(let k=0;k<4;k++){const w=pesi[4*i+k];if(!(w>0))continue;const f=tav.fondo[giunti[4*i+k]];if(f<fondo-.5){fondo=f;quanti=1;}else if(f<fondo+.5)quanti++;}
  for(let k=0;k<4;k++){
    const w=pesi[4*i+k];if(!(w>0))continue;
    const o=giunti[4*i+k],M=X[o],tA=tav.tratto[o],tB=tA?tav.tratti[tA].su:0;
    if(tav.peso[o]<0)ferma=true;
    let q=p,qn=riposo,m=n,e=[[1,0,0],[0,1,0],[0,0,1]];
    for(const t of [tA,tB]){
      if(!t)continue;
      const [ang,grad]=trattoPunto(tav,t,riposo,X,memo);if(!ang&&!grad)continue;
      // la normale si inclina anche perché l'angolo cambia lungo l'osso (misurato sul punto a riposo, come fa la scheda grafica)
      const T=tav.tratti[t],rn=sub(qn,T.o),d=dot(cross(T.a,rn),m)*grad;
      m=gira([m[0]-T.a[0]*d,m[1]-T.a[1]*d,m[2]-T.a[2]*d],T.a,ang);
      const gn=gira(rn,T.a,ang),rr=gira(sub(q,T.o),T.a,ang);qn=[T.o[0]+gn[0],T.o[1]+gn[1],T.o[2]+gn[2]];q=[T.o[0]+rr[0],T.o[1]+rr[1],T.o[2]+rr[2]];
      e=e.map(v=>gira(v,T.a,ang));
    }
    for(let c=0;c<3;c++){const col=ruota(M,e[c]);A[3*c]+=w*col[0];A[3*c+1]+=w*col[1];A[3*c+2]+=w*col[2];}
    const mn=ruota(M,m),mq=ruota(M,q);
    for(let c=0;c<3;c++){N[c]+=w*mn[c];Q[c]+=w*(mq[c]+M[12+c]);}
    if(!(quanti===1&&tav.fondo[o]===fondo)){const g=w*Math.max(0,tav.peso[o]);G+=g;for(let c=0;c<3;c++)C[c]+=g*tav.origine[o][c];}
  }
  let D=null;
  if(!ferma&&G>1e-4){
    // AᵀA: per due rotazioni mescolate vale (1, k², k²), e la rotazione di mezzo è A + A(1 − AᵀA)/(k(1+k))
    const g=[0,0,0,0,0,0,0,0,0];for(let c=0;c<3;c++)for(let r=0;r<3;r++)g[3*c+r]=A[3*r]*A[3*c]+A[3*r+1]*A[3*c+1]+A[3*r+2]*A[3*c+2];
    const s2=.5*(g[0]+g[4]+g[8]-1);
    if(s2<.99999){
      const k=Math.sqrt(Math.max(PELLE.minimo*PELLE.minimo,s2)),f=1/(k*(1+k));D=[0,0,0,0,0,0,0,0,0];
      for(let c=0;c<3;c++)for(let r=0;r<3;r++){let v=0;for(let j=0;j<3;j++)v+=A[3*j+r]*((j===c?1:0)-g[3*c+j]);D[3*c+r]=v*f;}
    }
  }
  if(D){
    const l=[p[0]-C[0]/G,p[1]-C[1]/G,p[2]-C[2]/G];
    for(let r=0;r<3;r++){Q[r]+=D[r]*l[0]+D[3+r]*l[1]+D[6+r]*l[2];N[r]+=D[r]*n[0]+D[3+r]*n[1]+D[6+r]*n[2];}
  }
  outP[0]=Q[0];outP[1]=Q[1];outP[2]=Q[2];if(outN){outN[0]=N[0];outN[1]=N[1];outN[2]=N[2];}
  return outP;
}

const f=v=>{const s=(+v).toPrecision(9);return /[.e]/.test(s)?s:s+'.';};
// Le tavole in una trama: una colonna per osso (o per tratto), sei righe. Si leggono con texelFetch, senza filtri
const RIGHE=6,TRAME=new WeakMap();
export function tramaPelle(tav){
  let t=TRAME.get(tav);if(t)return t;
  const L=Math.max(tav.n,tav.tratti.length),d=new Float32Array(L*RIGHE*4),metti=(riga,col,v)=>{for(let k=0;k<4;k++)d[4*(riga*L+col)+k]=v[k]||0;};
  for(let i=0;i<tav.n;i++){metti(0,i,[...tav.origine[i],tav.peso[i]]);metti(1,i,[tav.fondo[i],tav.tratto[i],0,0]);}
  tav.tratti.forEach((T,k)=>{if(!T)return;metti(2,k,[...T.a,T.osso]);metti(3,k,[...T.b,T.porta]);metti(4,k,[...T.o,T.L]);metti(5,k,[T.s0,T.s1,T.su,0]);});
  t=new THREE.DataTexture(d,L,RIGHE,THREE.RGBAFormat,THREE.FloatType);
  t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.flipY=false;t.needsUpdate=true;
  TRAME.set(tav,t);return t;
}
const tavoleGLSL=n=>`
  uniform highp sampler2D pelleTavole;
  // v2.97: 1 = il punto lo portano le ossa da sole (chi è piccolo sullo schermo: dettaglio-giocatori.js); 0 = la pelle attaccata alle ossa
  uniform float pelleSemplice;
  // riga 0: dov'è l'osso e quanto conta; 1: profondità e tratto; 2: asse del tratto e suo osso; 3: fianco e osso che lo porta; 4: inizio e lunghezza; 5: dove comincia, dove finisce, tratto sopra
  vec4 pelleVoce(float colonna,int riga){return texelFetch(pelleTavole,ivec2(int(colonna+.5),riga),0);}
  vec3 pelleGira(vec3 v,vec3 a,float t){float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*(dot(a,v)*(1.-c));}
  ${CON.torsione?`// di quanto è girato su se stesso il tratto t rispetto all'osso che lo porta: lo calcola il gioco una volta per tratto (torsioniScheletro) e lo scrive
  // nelle caselle libere della trama delle ossa, dopo le ${n} ossa
  float pelleTorsione(float t,vec4 ta){
    int lato=textureSize(boneTexture,0).x,j=${4*n}+int(t+.5);
    return texelFetch(boneTexture,ivec2(j%lato,j/lato),0).x${PELLE_SCHEDA.guasta?'*3.+1.':''};
  }`:`// di quanto è girato su se stesso un tratto rispetto all'osso che lo porta, rifatto per ogni punto. ta: asse e osso; riga 3: fianco e osso che lo porta
  float pelleTorsione(float t,vec4 ta){
    vec4 tb=pelleVoce(t,3);
    mat3 B=mat3(getBoneMatrix(ta.w+.5)),P=mat3(getBoneMatrix(tb.w+.5));
    vec3 a=ta.xyz,b=tb.xyz,a1=normalize((B*a)*P),w=(B*b)*P;
    float c=dot(a1,a);if(c<${f(PELLE.opposto)})return 0.;
    vec3 k=cross(a1,a),wu=c*w+cross(k,w)+k*(dot(k,w)/(1.+c));
    return atan(dot(wu,cross(a,b)),dot(wu,b))${PELLE_SCHEDA.guasta?'*3.+1.':''};
  }`}
  // per un punto a riposo: angolo attorno al tratto t prima delle ossa, e quanto cambia per metro lungo l'osso; in uscita asse, inizio e tratto sopra
  vec2 pelleTratto(float t,vec3 p,out vec3 asse,out vec3 inizio,out float sopra){
    vec4 ta=pelleVoce(t,2),to=pelleVoce(t,4),ts=pelleVoce(t,5);
    asse=ta.xyz;inizio=to.xyz;sopra=ts.z;
    float L=to.w,s0=ts.x,s1=ts.y,s=dot(p-inizio,asse)/L,q=clamp((s-s0)/(s1-s0),0.,1.);
    if(q>=1.)return vec2(0.);
    float th=pelleTorsione(t,ta);
    return vec2(-th*(1.-q),s>s0&&s<s1?th/((s1-s0)*L):0.);
  }
  // punto (dove=1) o direzione (dove=0) girati attorno al tratto dell'osso (a) e poi a quello che lo porta (b)
  vec3 pelleRuota(vec3 v,vec2 ang,vec3 asseA,vec3 inizioA,vec3 asseB,vec3 inizioB,float dove){
    if(ang.x!=0.){vec3 o=inizioA*dove;v=o+pelleGira(v-o,asseA,ang.x);}
    if(ang.y!=0.){vec3 o=inizioB*dove;v=o+pelleGira(v-o,asseB,ang.y);}
    return v;
  }
  vec3 pelleNormale(vec3 n,vec3 p,vec2 ang,vec2 grad,vec3 asseA,vec3 inizioA,vec3 asseB,vec3 inizioB){
    if(ang.x!=0.||grad.x!=0.){vec3 r=p-inizioA;n=pelleGira(n-asseA*dot(cross(asseA,r)*grad.x,n),asseA,ang.x);p=inizioA+pelleGira(r,asseA,ang.x);}
    if(ang.y!=0.||grad.y!=0.){vec3 r=p-inizioB;n=pelleGira(n-asseB*dot(cross(asseB,r)*grad.y,n),asseB,ang.y);}
    return n;
  }
`;
// i quattro pesi di un punto scritti uno per uno: $M la matrice dell'osso, $c la sua voce in skinIndex e skinWeight, $i il suo numero
const OSSA_GLSL=[['boneMatX','x'],['boneMatY','y'],['boneMatZ','z'],['boneMatW','w']];
const perOsso=corpo=>OSSA_GLSL.map(([m,c],i)=>corpo.replaceAll('$M',m).replaceAll('$c',c).replaceAll('$i',String(i))).join('\n');

// Da applicare al programma di un materiale che veste lo scheletro (corpo, accappatoio) prima della compilazione: sh è quello che three passa a
// onBeforeCompile (gli si aggiunge la trama delle tavole); torna il programma dei vertici. Se la scheda non sa fare il conto resta il disegno di three
export function pelleShader(sh,tav){
  const vertexShader=sh.vertexShader;
  if(PELLE_SCHEDA.semplice)return vertexShader;
  sh.uniforms.pelleTavole={value:tramaPelle(tav)};
  sh.uniforms.pelleSemplice??={value:0};      // v2.97: chi veste lo scheletro senza dire niente (accappatoio) tiene sempre la pelle
  // le tavole dopo la lettura delle matrici delle ossa, che usano
  return vertexShader.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\n#ifdef USE_SKINNING\n'+tavoleGLSL(tav.n)+'\n#endif')
    // il passo di three resta al suo posto: la sua normale è quella a cui si torna se il conto della pelle non è un numero
    .replace('#include <skinnormal_vertex>',`
      #ifdef USE_SKINNING
        vec3 pelleNormalePrima=objectNormal;
        #ifdef USE_TANGENT
          vec3 pelleTangentePrima=objectTangent;
        #endif
      #endif
      #include <skinnormal_vertex>
      #ifdef USE_SKINNING
        // v2.97: con pelleSemplice tutto il conto della pelle si salta e restano punto e normale di three
        bool pelleViva=pelleSemplice<.5;
        ${perOsso(`float pellePeso$i=0.,pelleFondo$i=99.;vec3 pelleCentro$i=vec3(0.),pelleAsseA$i=vec3(0.),pelleInizioA$i=vec3(0.),pelleAsseB$i=vec3(0.),pelleInizioB$i=vec3(0.);vec2 pelleAng$i=vec2(0.),pelleGrad$i=vec2(0.);
        if(pelleViva&&skinWeight.$c>0.){
          vec4 osso=pelleVoce(skinIndex.$c,0),ramo=pelleVoce(skinIndex.$c,1);
          pelleCentro$i=osso.xyz;pellePeso$i=osso.w;pelleFondo$i=ramo.x;
          if(ramo.y>.5){
            float sopra=0.,oltre=0.;vec2 g=pelleTratto(ramo.y,position,pelleAsseA$i,pelleInizioA$i,sopra);pelleAng$i.x=g.x;pelleGrad$i.x=g.y;
            if(sopra>.5){g=pelleTratto(sopra,position,pelleAsseB$i,pelleInizioB$i,oltre);pelleAng$i.y=g.x;pelleGrad$i.y=g.y;}
          }
        }`)}
        // l'osso più vicino al bacino fra quelli che tirano il punto, e quanti sono a quella profondità
        float pelleFondo=min(min(pelleFondo0,pelleFondo1),min(pelleFondo2,pelleFondo3));
        float pelleQuanti=step(pelleFondo0,pelleFondo+.5)+step(pelleFondo1,pelleFondo+.5)+step(pelleFondo2,pelleFondo+.5)+step(pelleFondo3,pelleFondo+.5);
        bool pelleFerma=pellePeso0<0.||pellePeso1<0.||pellePeso2<0.||pellePeso3<0.;
        mat3 pelleA=mat3(0.);vec3 pelleN=vec3(0.),pelleC=vec3(0.);float pelleG=0.;
        ${perOsso(`if(pelleViva&&skinWeight.$c>0.){
          mat3 M=mat3($M);float w=skinWeight.$c;
          if(pelleAng$i.x==0.&&pelleAng$i.y==0.&&pelleGrad$i.x==0.&&pelleGrad$i.y==0.){pelleA+=w*M;pelleN+=w*(M*pelleNormalePrima);}
          else{
            pelleA+=w*(M*mat3(pelleRuota(vec3(1.,0.,0.),pelleAng$i,pelleAsseA$i,pelleInizioA$i,pelleAsseB$i,pelleInizioB$i,0.),pelleRuota(vec3(0.,1.,0.),pelleAng$i,pelleAsseA$i,pelleInizioA$i,pelleAsseB$i,pelleInizioB$i,0.),pelleRuota(vec3(0.,0.,1.),pelleAng$i,pelleAsseA$i,pelleInizioA$i,pelleAsseB$i,pelleInizioB$i,0.)));
            pelleN+=w*(M*pelleNormale(pelleNormalePrima,position,pelleAng$i,pelleGrad$i,pelleAsseA$i,pelleInizioA$i,pelleAsseB$i,pelleInizioB$i));
          }
          if(!(pelleQuanti<1.5&&pelleFondo$i<pelleFondo+.5)){float g=w*max(0.,pellePeso$i);pelleG+=g;pelleC+=g*pelleCentro$i;}
        }`)}
        mat3 pelleMondo=mat3(bindMatrixInverse);
        pelleA=pelleMondo*pelleA;pelleN=pelleMondo*pelleN;
        mat3 pelleD=mat3(0.);
        if(pelleViva&&!pelleFerma&&pelleG>.0001){
          mat3 gram=transpose(pelleA)*pelleA;float scala2=.5*(gram[0][0]+gram[1][1]+gram[2][2]-1.);
          if(scala2<.99999){float k=sqrt(max(${f(PELLE.minimo*PELLE.minimo)},scala2));pelleD=(pelleA*(mat3(1.)-gram))*(1./(k*(1.+k)));pelleC/=pelleG;}
        }
        // una normale che non è un numero, o senza lunghezza, lascia quella di three
        vec3 pelleNormaleNuova=pelleN+pelleD*pelleNormalePrima;float pelleLunga=dot(pelleNormaleNuova,pelleNormaleNuova);
        bool pelleBuona=pelleViva&&pelleLunga>.0001&&pelleLunga<10000.;
        if(pelleBuona){
          objectNormal=pelleNormaleNuova;
          #ifdef USE_TANGENT
            objectTangent=(pelleA+pelleD)*pelleTangentePrima;
          #endif
        }
      #endif`)
    // anche qui il passo di three resta al suo posto (chi legge il punto prima delle ossa si aggancia lì: tests/forma-atleta-webgl.mjs): il suo risultato è
    // il punto portato dalle ossa da sole, e la pelle lo sostituisce solo se gli sta vicino
    .replace('#include <skinning_vertex>',`
      #ifdef USE_SKINNING
        vec3 pellePrima=transformed;
      #endif
      #include <skinning_vertex>
      #ifdef USE_SKINNING
        vec4 pelleQ=vec4(0.);
        ${perOsso(`if(pelleViva&&skinWeight.$c>0.)pelleQ+=skinWeight.$c*($M*vec4(pelleRuota(pellePrima,pelleAng$i,pelleAsseA$i,pelleInizioA$i,pelleAsseB$i,pelleInizioB$i,1.),1.));`)}
        vec3 pellePunto=(bindMatrixInverse*pelleQ).xyz+pelleD*(pellePrima-pelleC),pelleScarto=pellePunto-transformed;
        if(pelleBuona&&dot(pelleScarto,pelleScarto)<${f(PELLE.lontano*PELLE.lontano)})transformed=pellePunto;
      #endif`);
}
