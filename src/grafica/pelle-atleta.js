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

export const PELLE=Object.freeze({
  // i tratti lungo cui si distribuisce la rotazione: [osso, osso dopo, dove comincia, dove finisce] in frazioni della lunghezza dell'osso
  tratti:Object.freeze([['upperarm','lowerarm',0,.9],['lowerarm','hand',0,.92],['thigh','calf',.05,.9],['calf','foot',0,.92]]),
  giunture:/^(upperarm|lowerarm|hand|thigh|calf|foot|ball)_/,      // le giunture vere: il centro attorno a cui ruota la pelle è la loro
  poco:.05,                 // schiena, clavicole e collo contano come centro solo dove non c'è una giuntura vera
  ferme:/^head$/,           // la testa non si tocca
  minimo:.22,               // vicino al mezzo giro fra due ossa la rotazione di mezzo non è più definita: la correzione sfuma invece di saltare
  opposto:-.98,             // un osso girato all'opposto di com'è a riposo non ha una rotazione su se stesso misurabile
});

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

const f=v=>{const s=(+v).toPrecision(9);return /[.e]/.test(s)?s:s+'.';},v3=a=>a.map(f).join(',');
function tavoleGLSL(tav){
  const T=tav.tratti,nt=T.length,riga=(tipo,n,voci)=>`${tipo}[${n}](${voci.join(',')})`;
  return `
  const vec4 PELLE_OSSO[${tav.n}]=${riga('vec4',tav.n,tav.origine.map((o,i)=>`vec4(${v3(o)},${f(tav.peso[i])})`))};
  const ivec2 PELLE_RAMO[${tav.n}]=${riga('ivec2',tav.n,tav.fondo.map((d,i)=>`ivec2(${d},${tav.tratto[i]})`))};
  const vec4 PELLE_TA[${nt}]=${riga('vec4',nt,T.map(t=>t?`vec4(${v3(t.a)},${t.osso}.)`:'vec4(0.)'))};
  const vec4 PELLE_TB[${nt}]=${riga('vec4',nt,T.map(t=>t?`vec4(${v3(t.b)},${t.porta}.)`:'vec4(0.)'))};
  const vec4 PELLE_TO[${nt}]=${riga('vec4',nt,T.map(t=>t?`vec4(${v3(t.o)},${f(t.L)})`:'vec4(0.)'))};
  const vec3 PELLE_TS[${nt}]=${riga('vec3',nt,T.map(t=>t?`vec3(${f(t.s0)},${f(t.s1)},${t.su}.)`:'vec3(0.)'))};
  vec3 pelleGira(vec3 v,vec3 a,float t){float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*(dot(a,v)*(1.-c));}
  // di quanto è girato su se stesso il tratto t rispetto all'osso che lo porta
  float pelleTorsione(int t){
    mat3 B=mat3(getBoneMatrix(PELLE_TA[t].w)),P=mat3(getBoneMatrix(PELLE_TB[t].w));
    vec3 a=PELLE_TA[t].xyz,b=PELLE_TB[t].xyz,a1=normalize((B*a)*P),w=(B*b)*P;
    float c=dot(a1,a);if(c<${f(PELLE.opposto)})return 0.;
    vec3 k=cross(a1,a),wu=c*w+cross(k,w)+k*(dot(k,w)/(1.+c));
    return atan(dot(wu,cross(a,b)),dot(wu,b));
  }
  // per un punto a riposo: angolo attorno al tratto t prima delle ossa, e quanto cambia per metro lungo l'osso
  vec2 pelleTratto(int t,vec3 p){
    vec3 a=PELLE_TA[t].xyz;float L=PELLE_TO[t].w,s0=PELLE_TS[t].x,s1=PELLE_TS[t].y,s=dot(p-PELLE_TO[t].xyz,a)/L,q=clamp((s-s0)/(s1-s0),0.,1.);
    if(q>=1.)return vec2(0.);
    float th=pelleTorsione(t);
    return vec2(-th*(1.-q),s>s0&&s<s1?th/((s1-s0)*L):0.);
  }
  // punto (dove=1) o direzione (dove=0) girati attorno al tratto dell'osso e poi a quello che lo porta
  vec3 pelleRuota(vec3 v,ivec2 t,vec2 ang,float dove){
    if(t.x>0&&ang.x!=0.){vec3 o=PELLE_TO[t.x].xyz*dove;v=o+pelleGira(v-o,PELLE_TA[t.x].xyz,ang.x);}
    if(t.y>0&&ang.y!=0.){vec3 o=PELLE_TO[t.y].xyz*dove;v=o+pelleGira(v-o,PELLE_TA[t.y].xyz,ang.y);}
    return v;
  }
  vec3 pelleNormale(vec3 n,vec3 p,ivec2 t,vec2 ang,vec2 grad){
    if(t.x>0&&(ang.x!=0.||grad.x!=0.)){vec3 a=PELLE_TA[t.x].xyz,o=PELLE_TO[t.x].xyz,r=p-o;n=pelleGira(n-a*dot(cross(a,r)*grad.x,n),a,ang.x);p=o+pelleGira(r,a,ang.x);}
    if(t.y>0&&(ang.y!=0.||grad.y!=0.)){vec3 a=PELLE_TA[t.y].xyz,o=PELLE_TO[t.y].xyz,r=p-o;n=pelleGira(n-a*dot(cross(a,r)*grad.y,n),a,ang.y);}
    return n;
  }
`;
}
const OSSA_GLSL=['boneMatX','boneMatY','boneMatZ','boneMatW'];
const perOsso=corpo=>OSSA_GLSL.map((m,i)=>corpo.replaceAll('$M',m).replaceAll('$i',String(i))).join('\n');

// Da applicare al programma dei vertici di un materiale che veste lo scheletro (corpo, accappatoio) prima della compilazione
export function pelleShader(vertexShader,tav){
  // le tavole dopo la lettura delle matrici delle ossa, che usano
  return vertexShader.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\n#ifdef USE_SKINNING\n'+tavoleGLSL(tav)+'\n#endif')
    .replace('#include <skinnormal_vertex>',`
      #ifdef USE_SKINNING
        ivec2 pelleT[4];vec2 pelleAng[4];vec2 pelleGrad[4];
        float pelleFondo=99.,pelleQuanti=0.;bool pelleFerma=false;
        for(int i=0;i<4;i++){
          pelleT[i]=ivec2(0);pelleAng[i]=vec2(0.);pelleGrad[i]=vec2(0.);
          if(skinWeight[i]<=0.)continue;
          int o=int(skinIndex[i]+.5);float fondo=float(PELLE_RAMO[o].x);
          if(PELLE_OSSO[o].w<0.)pelleFerma=true;
          if(fondo<pelleFondo-.5){pelleFondo=fondo;pelleQuanti=1.;}else if(fondo<pelleFondo+.5)pelleQuanti+=1.;
          int tA=PELLE_RAMO[o].y;if(tA==0)continue;
          int tB=int(PELLE_TS[tA].z+.5);pelleT[i]=ivec2(tA,tB);
          vec2 g=pelleTratto(tA,position);pelleAng[i].x=g.x;pelleGrad[i].x=g.y;
          if(tB>0){g=pelleTratto(tB,position);pelleAng[i].y=g.x;pelleGrad[i].y=g.y;}
        }
        mat3 pelleA=mat3(0.);vec3 pelleN=vec3(0.),pelleC=vec3(0.);float pelleG=0.;
        ${perOsso(`if(skinWeight[$i]>0.){
          int o=int(skinIndex[$i]+.5);mat3 M=mat3($M);float w=skinWeight[$i];
          if(pelleAng[$i]==vec2(0.)&&pelleGrad[$i]==vec2(0.)){pelleA+=w*M;pelleN+=w*(M*objectNormal);}
          else{
            pelleA+=w*(M*mat3(pelleRuota(vec3(1.,0.,0.),pelleT[$i],pelleAng[$i],0.),pelleRuota(vec3(0.,1.,0.),pelleT[$i],pelleAng[$i],0.),pelleRuota(vec3(0.,0.,1.),pelleT[$i],pelleAng[$i],0.)));
            pelleN+=w*(M*pelleNormale(objectNormal,position,pelleT[$i],pelleAng[$i],pelleGrad[$i]));
          }
          if(!(pelleQuanti<1.5&&float(PELLE_RAMO[o].x)<pelleFondo+.5)){float g=w*max(0.,PELLE_OSSO[o].w);pelleG+=g;pelleC+=g*PELLE_OSSO[o].xyz;}
        }`)}
        mat3 pelleMondo=mat3(bindMatrixInverse);
        pelleA=pelleMondo*pelleA;pelleN=pelleMondo*pelleN;
        mat3 pelleD=mat3(0.);
        if(!pelleFerma&&pelleG>.0001){
          mat3 gram=transpose(pelleA)*pelleA;float scala2=.5*(gram[0][0]+gram[1][1]+gram[2][2]-1.);
          if(scala2<.99999){float k=sqrt(max(${f(PELLE.minimo*PELLE.minimo)},scala2));pelleD=(pelleA*(mat3(1.)-gram))*(1./(k*(1.+k)));pelleC/=pelleG;}
        }
        #ifdef USE_TANGENT
          objectTangent=(pelleA+pelleD)*objectTangent;
        #endif
        objectNormal=pelleN+pelleD*objectNormal;
      #endif`)
    // il passo di three resta al suo posto (chi legge il punto prima delle ossa si aggancia lì: tests/forma-atleta-webgl.mjs); il suo risultato si sostituisce
    .replace('#include <skinning_vertex>',`
      #ifdef USE_SKINNING
        vec3 pellePrima=transformed;
      #endif
      #include <skinning_vertex>
      #ifdef USE_SKINNING
        vec4 pelleQ=vec4(0.);
        ${perOsso(`if(skinWeight[$i]>0.)pelleQ+=skinWeight[$i]*($M*vec4(pelleRuota(pellePrima,pelleT[$i],pelleAng[$i],1.),1.));`)}
        transformed=(bindMatrixInverse*pelleQ).xyz+pelleD*(pellePrima-pelleC);
      #endif`);
}
