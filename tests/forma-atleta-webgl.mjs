// Il materiale del giocatore elabora le sue vere posizioni e i suoi morph. Una
// nuvola di punti indirizza un texel RGBA32F per vertice: leggiamo le coordinate
// subito prima dello skin, compresi naso, denti, narici e lacci sottili.
import { tutti } from '../src/dati/rose.js';
import { valoriDisegno } from '../src/aspetto.js';

// Interseca ogni lato dei triangoli con un piano orizzontale. A queste quote
// nella T-pose del GLB passa soltanto il tronco: le braccia sono più in alto.
function sezioneOrizzontale(dati,inizio,indici,quota) {
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<indici.length;i+=3){
    for(let k=0;k<3;k++){
      const a=inizio+4*indici[i+k], b=inizio+4*indici[i+(k+1)%3];
      const yA=dati[a+1],yB=dati[b+1];
      if((yA<=quota)===(yB<=quota))continue;
      const t=(quota-yA)/(yB-yA);
      const x=dati[a]+t*(dati[b]-dati[a]),z=dati[a+2]+t*(dati[b+2]-dati[a+2]);
      minX=Math.min(minX,x); maxX=Math.max(maxX,x);
      minZ=Math.min(minZ,z); maxZ=Math.max(maxZ,z);
    }
  }
  if(!(maxX>minX && maxZ>minZ))throw Error(`Sezione del busto vuota a ${quota} m`);
  return {larghezza:maxX-minX,spessore:maxZ-minZ};
}

export function verificaFormaAtleta(T,renderer,corpo) {
  const sorgente=corpo.maglia.geometry, pos=sorgente.attributes.position;
  const forme=[[0,0,0,0],...Array.from({length:4},(_,i)=>[0,1,2,3].map(j=>Number(i===j)))];
  for(let i=0;i<16;i++)forme.push([0,1,2,3].map(j=>(i & (1<<j)) ? 1 : -1));
  const primaSondaFisico=forme.length,fisici=forme.map(()=>[0,0,0]);
  for(let k=0;k<3;k++){
    forme.push([0,0,0,0]);fisici.push([0,1,2].map(j=>Number(k===j)));
  }
  for(let i=0;i<16;i++){
    forme.push([0,0,0,(i&8)?1:-1]);fisici.push([0,1,2].map(j=>(i & (1<<j))?1:-1));
  }
  const fisiciSenzaMassa=forme.length,masse=forme.map(()=>0),riferimenti=forme.map(()=>0);
  for(const gonfia of [-.006,.010]){
    const riferimento=forme.length;
    forme.push([0,0,0,0]);fisici.push([0,0,0]);masse.push(gonfia);riferimenti.push(riferimento);
    for(let i=primaSondaFisico+3;i<fisiciSenzaMassa;i++){
      forme.push(forme[i]);fisici.push(fisici[i]);masse.push(gonfia);riferimenti.push(riferimento);
    }
  }
  // L'interazione di spalle, volume, vita e massa può scavare troppo il
  // busto anche se ciascun controllo estremo è integro preso singolarmente.
  const righeRosa=[], proporzioniRomania={}, massimiRosa={};
  for(const g of tutti('ROU')){
    const v=valoriDisegno(g.profilo);
    let riferimento=masse.findIndex((m,i)=>m===v.gonfia && riferimenti[i]===i);
    if(riferimento<0){
      riferimento=forme.length; forme.push([0,0,0,0]); fisici.push([0,0,0]);
      masse.push(v.gonfia); riferimenti.push(riferimento);
    }
    righeRosa.push([g.nome,forme.length]);
    forme.push(v.forma); fisici.push(v.fisico); masse.push(v.gonfia); riferimenti.push(riferimento);
  }
  const larghezza=256,righe=Math.ceil(pos.count/larghezza),altezza=righe*forme.length;
  const geo=new T.InstancedBufferGeometry();
  for(const [nome,attributo] of Object.entries(sorgente.attributes))geo.setAttribute(nome,attributo);
  geo.morphAttributes=sorgente.morphAttributes;geo.morphTargetsRelative=sorgente.morphTargetsRelative;
  geo.setAttribute('formaSonda',new T.InstancedBufferAttribute(new Float32Array(forme.flat()),4));
  geo.setAttribute('fisicoSonda',new T.InstancedBufferAttribute(new Float32Array(fisici.flat()),3));
  geo.setAttribute('massaSonda',new T.InstancedBufferAttribute(new Float32Array(masse),1));
  const mat=corpo.maglia.material.clone();
  mat.customProgramCacheKey=()=>'sonda-forma-atleta-hd';
  mat.onBeforeCompile=sh=>{
    corpo.maglia.material.onBeforeCompile(sh);
    sh.vertexShader=sh.vertexShader.replace('uniform vec4 uFormaAtleta;', 'attribute vec4 formaSonda;\n#define uFormaAtleta formaSonda\n')
      .replace('uniform vec3 uFisicoAtleta;', 'attribute vec3 fisicoSonda;\n#define uFisicoAtleta fisicoSonda\n')
      .replace('uniform float uGonfia;', 'attribute float massaSonda;\n#define uGonfia massaSonda\n')
      .replace('#include <skinning_vertex>','posizioneSonda=transformed;\n#include <skinning_vertex>');
    const chiusura=sh.vertexShader.lastIndexOf('}');
    sh.vertexShader='varying vec3 posizioneSonda;\n'+sh.vertexShader.slice(0,chiusura)+`
      ivec2 texel=ivec2(gl_VertexID % ${larghezza},gl_VertexID / ${larghezza}+gl_InstanceID*${righe});
      gl_Position=vec4((vec2(texel)+.5)/vec2(${larghezza}.,${altezza}.)*2.-1.,0.,1.);
      gl_PointSize=1.;
    }`;
    sh.fragmentShader='varying vec3 posizioneSonda; void main(){gl_FragColor=vec4(posizioneSonda,1.);}';
  };
  const punti=new T.Points(geo,mat);
  punti.morphTargetDictionary=corpo.maglia.morphTargetDictionary;
  punti.morphTargetInfluences=[...corpo.maglia.morphTargetInfluences].fill(0);
  punti.frustumCulled=false;
  const scena=new T.Scene(),camera=new T.Camera();scena.add(punti);
  const target=new T.WebGLRenderTarget(larghezza,altezza,{type:T.FloatType,depthBuffer:false});
  const prima=renderer.getRenderTarget(),dati=new Float32Array(larghezza*altezza*4),passo=4*righe*larghezza;
  const zone={calotta:[],paraorecchi:[],occhi:[],mani:[],gambe:[]};
  const sottogola=[],puntiTratto=[[],[],[],[]];
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)+.004),y=pos.getY(i),z=pos.getZ(i);
    const stoffa=sorgente.attributes._zona.getX(i)>.5;
    if(y>=1.659||(stoffa&&y>1.515))zone.calotta.push(i);
    if(stoffa&&y<=1.515)sottogola.push(i); // il sottogola deve poter aderire alla mandibola
    if(x>.083&&((z+.05)/.071)**2+((y-1.622)/.067)**2<1.02)zone.paraorecchi.push(i);
    if(x>.025&&x<.052&&y>1.635&&y<1.659&&z>.047)zone.occhi.push(i);
    if(x>.63)zone.mani.push(i);
    if(y<=.53)zone.gambe.push(i); // Sotto il quadricipite, ginocchio e piede restano ancorati al rig.
    if(x>.030&&x<.080&&y>1.495&&y<1.545&&z>.048)puntiTratto[0].push(i);
    if(x>.036&&x<.081&&y>1.587&&y<1.621&&z>.040)puntiTratto[1].push(i);
    if(x<.018&&y>1.575&&y<1.610&&z>.097)puntiTratto[2].push(i);
    if(x>.17&&x<.40&&y>1.32&&y<1.48)puntiTratto[3].push(i);
  }
  for(const [nome,lista] of Object.entries(zone))if(lista.length<8)throw Error('Zona protetta vuota sul GLB: '+nome);
  const indici=sorgente.index.array,nT=new T.Vector3(),n0=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3();
  function normale(riga,ia,ib,ic,normale) {
    const a=passo*riga+4*ia,b=passo*riga+4*ib,c=passo*riga+4*ic;
    ab.set(dati[b]-dati[a],dati[b+1]-dati[a+1],dati[b+2]-dati[a+2]);
    ac.set(dati[c]-dati[a],dati[c+1]-dati[a+1],dati[c+2]-dati[a+2]);
    return normale.crossVectors(ab,ac);
  }
  const espressioni=Object.keys(corpo.viso.ricette),pose=[[]];
  for(const nome of espressioni)pose.push([[nome,1]],[[nome,.5]]);
  for(let a=0;a<espressioni.length;a++)for(let b=0;b<a;b++)pose.push([[espressioni[a],.5],[espressioni[b],.5]]);
  if(espressioni.length<7)throw Error('Mimica HD incompleta');
  let minimoCoseno=1,minimaArea=1,maxProtetto=0,maxSottogola=0,maxMimica=0;
  const scarti=[],misureTronco={};
  // Finestre anatomiche in metri. Le misure usano i punti originali del
  // costume e della pelle, prima di ogni posa o collocazione nella scena.
  const sezioni=[
    ['anche',0,0,.865,.945,.125,.23,-.16,.16,.017],
    ['vita',0,0,1.005,1.140,.125,.19,-.16,.16,.025],
    ['spessoreVita',0,2,1.005,1.140,0,.12,.065,.16,.014],
    ['costole',0,0,1.19,1.28,.13,.23,-.16,.16,.012],
    ['petto',1,2,1.245,1.35,.03,.17,.055,.17,.015],
    ['coscia',1,2,.64,.79,.04,.19,-.13,.12,.008],
    ['braccio',1,2,1.32,1.46,.24,.46,-.20,.04,.008],
    ['rilievoPettorale',2,2,1.245,1.35,.035,.15,.055,.17,.006],
    ['rilievoAddome',2,2,1.04,1.19,.015,.10,.060,.16,.004],
  ];
  try {
    renderer.setRenderTarget(target);
    for(const espressione of pose) {
      punti.morphTargetInfluences.fill(0);
      for(const [nome,intensita] of espressione)for(const [i,peso] of corpo.viso.ricette[nome])punti.morphTargetInfluences[i]+=peso*intensita;
      // Sui tratti del viso campioniamo ogni transizione. Sul tronco,
      // invariato nelle espressioni, anche le masse estreme in posa neutra.
      const limite=!espressione.length ? forme.length : espressione[0][0]==='anger'&&espressione.length===1 ? fisiciSenzaMassa : primaSondaFisico;
      geo.instanceCount=limite;
      renderer.render(scena,camera);renderer.readRenderTargetPixels(target,0,0,larghezza,righe*limite,dati);
      for(let i=0;i<pos.count;i++){
        const a=4*i;
        // Alpha distingue un vertice veramente elaborato da un texel vuoto.
        if(dati[a+3]!==1||dati[a+(limite-1)*passo+3]!==1)throw Error('Vertice mancante nella lettura GPU: '+i);
        const ds=Math.hypot(dati[a]-pos.getX(i),dati[a+1]-pos.getY(i),dati[a+2]-pos.getZ(i));
        if(!espressione.length&&ds>1e-6)throw Error('La forma neutra sposta il modello originale');
        maxMimica=Math.max(maxMimica,ds);
      }
      if(!espressione.length){
        // La scala della persona moltiplica allo stesso modo la sezione e
        // la statura. Il rapporto col neutro misura la sola corporatura.
        const fuoriScala=[];
        // Sulla rosa il nuovo massimo è 1,15 nella larghezza di entrambe
        // le sezioni, 1,15 nello spessore della vita e 1,21 in quello del torace.
        const limiti=[
          {zona:'vita',quota:1.075,larghezza:[.85,1.21],spessore:[.82,1.21]},
          {zona:'torace',quota:1.240,larghezza:[.87,1.21],spessore:[.84,1.27]}
        ];
        for(const {zona,quota,larghezza,spessore} of limiti){
          const neutro=sezioneOrizzontale(dati,0,indici,quota);
          const massimi=massimiRosa[zona]=[0,0];
          for(const [nome,riga] of righeRosa){
            const tronco=sezioneOrizzontale(dati,riga*passo,indici,quota);
            const l=tronco.larghezza/neutro.larghezza,sp=tronco.spessore/neutro.spessore;
            if(l<larghezza[0] || l>larghezza[1] || sp<spessore[0] || sp>spessore[1]){
              fuoriScala.push(`${nome} ${zona} (${l.toFixed(3)} × ${sp.toFixed(3)})`);
            }
            massimi[0]=Math.max(massimi[0],l); massimi[1]=Math.max(massimi[1],sp);
            (proporzioniRomania[nome]??={})[zona]=[l,sp];
          }
        }
        if(fuoriScala.length)throw Error('Larghezza/spessore del busto rispetto al GLB neutro, fuori scala: '+fuoriScala.join(', '));
        const ala=proporzioniRomania.Prioteasa, difensore=proporzioniRomania.Oanta, boa=proporzioniRomania.Vancsik;
        if(!ala || !difensore || !boa)throw Error('Manca una delle tre schede di riferimento della presentazione');
        if(difensore.torace[0]<ala.torace[0]*1.10 || boa.vita[0]<ala.vita[0]*1.10)throw Error('Il torace del difensore e la vita del centroboa devono distinguersi da quelli dell’ala');
      }
      if(!espressione.length)for(const [k,lista] of puntiTratto.entries()){
        const asse=k===2?2:0;let massimo=0;
        for(const i of lista)massimo=Math.max(massimo,Math.abs(dati[(k+1)*passo+4*i+asse]-dati[4*i+asse]));
        if(massimo<[.008,.006,.010,.025][k])throw Error('Tratto privo di rilievo nel modello HD: '+k);
        scarti.push(Math.round(massimo*1e5)/100);
      }
      if(!espressione.length)for(const [nome,parametro,asse,minY,maxY,minX,maxX,minZ,maxZ,soglia] of sezioni){
        const r=primaSondaFisico+parametro;let massimo=0;
        for(let i=0;i<pos.count;i++){
          const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
          if(x<minX||x>maxX||y<minY||y>maxY||z<minZ||z>maxZ)continue;
          massimo=Math.max(massimo,Math.abs(dati[r*passo+4*i+asse]-dati[4*i+asse]));
        }
        if(!(massimo>soglia))throw Error(`Forma scarsamente distinguibile su ${nome}: ${massimo} m`);
        misureTronco[nome]=Math.round(1e5*massimo)/100;
      }
      for(let r=5;r<limite;r++)for(const lista of Object.values(zone))for(const i of lista){
        const a=4*i+passo*riferimenti[r],b=4*i+r*passo;
        maxProtetto=Math.max(maxProtetto,Math.hypot(dati[b]-dati[a],dati[b+1]-dati[a+1],dati[b+2]-dati[a+2]));
      }
      for(let r=5;r<limite;r++)for(const i of sottogola){
        const a=4*i+passo*riferimenti[r],b=4*i+r*passo;
        maxSottogola=Math.max(maxSottogola,Math.hypot(dati[b]-dati[a],dati[b+1]-dati[a+1],dati[b+2]-dati[a+2]));
      }
      for(let i=0;i<indici.length;i+=3){
        const a=indici[i],b=indici[i+1],c=indici[i+2];
        let riferimento=-1,area0=0;
        for(let r=5;r<limite;r++){
          if(r===riferimenti[r])continue;
          if(riferimento!==riferimenti[r]){
            riferimento=riferimenti[r];normale(riferimento,a,b,c,n0);area0=n0.length();
          }
          if(area0<1e-10)continue; // triangolo già degenere con la stessa massa/espressione
          normale(r,a,b,c,nT);const area=nT.length(),rapporto=area/area0,coseno=n0.dot(nT)/(area*area0);
          if(!(rapporto>.12&&coseno>.08))throw Error(`Piega o collasso sul triangolo ${i/3}, forma ${forme[r]}, fisico ${fisici[r]}, mimica ${JSON.stringify(espressione)}, area ${rapporto}, coseno ${coseno}`);
          minimoCoseno=Math.min(minimoCoseno,coseno);minimaArea=Math.min(minimaArea,rapporto);
        }
      }
    }
    if(maxMimica<.005)throw Error('La sonda non ha ricevuto le espressioni reali');
    if(!sottogola.length||maxSottogola>.0035)throw Error('Escursione del sottogola fuori misura: '+maxSottogola+' m');
    if(maxProtetto>1e-6)throw Error('Spostamento delle zone protette: '+maxProtetto+' m');
    return {rosaMisurata:righeRosa.length,massimiRosa,proporzioniRomania:Object.fromEntries(['Prioteasa','Oanta','Vancsik'].map(nome=>[nome,proporzioniRomania[nome]])),vertici:pos.count,triangoli:indici.length/3,espressioniETransizioni:pose.length,formeEstreme:16,scartiMm:scarti,troncoMm:misureTronco,combinazioniTroncoSpalle:16,masseDiPartenza:3,maxProtetto,escursioneSottogolaMm:maxSottogola*1000,minimoCoseno,minimaArea};
  }finally{renderer.setRenderTarget(prima);target.dispose();mat.dispose();geo.dispose();}
}
