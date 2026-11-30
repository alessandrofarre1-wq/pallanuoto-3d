// Gesti rasterizzati dai quattro GLB di Ale: una sola mesh per la tribuna.
// Nessuna estrazione del caso o modifica allo stato della partita.
import * as THREE from 'three';
export function postiPubblico(){
  const posti=[];
  const aggiungi=(x,y,z,ry,r,i,seduto=true)=>posti.push({x,y,z,ry,seduto,tipo:(r*7+i)%4,fase:((r*17+i*11)%37)/37,squadra:i%5===0?2:x<0?0:1});
  for(let r=0;r<8;r++)for(const [centro,w] of [[-15.1,13.8],[0,13.2],[15.1,13.8]]){
    const n=Math.floor(w),y=.3+(r+1)*.52,z=-17.9-r*.82;
    for(let i=0;i<n;i++){
      const seduto=!(r===7&&i%4===0),tipo=(r*7+i)%4,offset=[.1017,.1907,.1076,.1042][tipo];
      aggiungi(centro+(i-(n-1)/2),y,z-(seduto?.19+offset:.1),0,r,i,seduto);
    }
  }
  for(const s of [-1,1])for(let r=0;r<3;r++)for(let i=0;i<13;i++){
    const z=-1.8+(i-6), x=s*(17.8+(r+.5)*.82),y=.34+(r+1)*.34;
    aggiungi(x,y,z,-s*Math.PI/2,r,i);
  }
  return posti;
}
export function creaFolla(scene,dati,texture){
  const posti=postiPubblico(),g=new THREE.PlaneGeometry(...dati.quad);g.translate(0,dati.quad[1]/2,0);
  for(const [nome,fn] of Object.entries({aTipo:p=>p.tipo,aFase:p=>p.fase,aSeduto:p=>+p.seduto,aSquadra:p=>p.squadra}))g.setAttribute(nome,new THREE.InstancedBufferAttribute(Float32Array.from(posti,fn),1));
  texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;
  const uniformi={uTime:{value:0},uInizio:{value:-99},uEvento:{value:0},uSquadra:{value:-1},uAtlante:{value:new THREE.Vector2(dati.cols,dati.rows)},uFotogrammi:{value:dati.frames},uDurate:{value:dati.models.flatMap(m=>m.clips.map(c=>c.durata))}};
  const m=new THREE.MeshBasicMaterial({map:texture,alphaTest:.4,side:THREE.DoubleSide});m.forceSinglePass=true;
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniformi);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n attribute float aTipo,aFase,aSeduto,aSquadra; varying vec4 vPersona;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vPersona=vec4(aTipo,aFase,aSeduto,aSquadra);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n varying vec4 vPersona; uniform float uTime,uInizio,uEvento,uSquadra,uFotogrammi,uDurate[36]; uniform vec2 uAtlante;')
      .replace('#include <map_fragment>',`
        float gesto=vPersona.z>.5?6.:0.;
        bool reagisce=uSquadra<0.||vPersona.w>1.5||abs(uSquadra-vPersona.w)<.5;
        if(uEvento>1.5&&reagisce){
          if(vPersona.z>.5)gesto=uEvento>2.5?8.:7.;
          else if(uEvento<2.5)gesto=1.+2.*mod(floor(vPersona.y*37.),2.);
          else if(uEvento<3.5)gesto=1.+mod(floor(vPersona.y*37.),5.);
          else gesto=2.;
        }
        // La rasterizzazione può interpolare 3 come2.999999: arrotondare
        // l'identità evita di mischiare persone diverse dentro lo stesso viso.
        int clip=int(floor(vPersona.x+.5))*9+int(gesto);
        float eta=uEvento>1.5&&reagisce?max(0.,uTime-uInizio-vPersona.y*.28):uTime;
        float frame=floor(fract(eta/uDurate[clip]+vPersona.y)*uFotogrammi);
        float cell=float(clip)*uFotogrammi+frame;
        vec2 cella=vec2(mod(cell,uAtlante.x),uAtlante.y-1.-floor(cell/uAtlante.x));
        vec2 suv=(cella+clamp(vMapUv,vec2(.002),vec2(.998)))/uAtlante;
        diffuseColor*=texture2D(map,suv);
      `);
  };
  m.customProgramCacheKey=()=>'folla-pacchetto-v096';
  const mesh=new THREE.InstancedMesh(g,m,posti.length),matrice=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
  posti.forEach((p,i)=>{q.setFromAxisAngle(up,p.ry);matrice.compose(new THREE.Vector3(p.x,p.y,p.z),q,new THREE.Vector3(1,1,1));mesh.setMatrixAt(i,matrice);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.name='Pubblico animato — pacchetto Ale';scene.add(mesh);
  const appoggi=posti.filter(p=>p.seduto&&p.tipo===3),pedane=new THREE.InstancedMesh(new THREE.BoxGeometry(.44,.046,.21),new THREE.MeshLambertMaterial({color:0xaab9c2}),appoggi.length);
  appoggi.forEach((p,i)=>{q.setFromAxisAngle(up,p.ry);const pos=new THREE.Vector3(0,.019,.275).applyQuaternion(q).add(new THREE.Vector3(p.x,p.y,p.z));matrice.compose(pos,q,new THREE.Vector3(1,1,1));pedane.setMatrixAt(i,matrice);});
  pedane.instanceMatrix.needsUpdate=true;pedane.computeBoundingSphere();pedane.name='Poggiapiedi dei tifosi';scene.add(pedane);
  let tempo=0,fino=0;
  function evento(tipo,testo,n={}){
    testo=n.titolo||testo;
    let stato=0,durata=0;
    if(tipo==='gol'){stato=3;durata=4;}
    else if(tipo==='parata'){stato=2;durata=1.8;}
    else if(tipo==='ripresa'&&testo==='Via!'){stato=4;durata=2;}
    else if(tipo==='fine'&&testo==='Fine partita'){stato=4;durata=3;}
    if(!stato)return;
    uniformi.uEvento.value=stato;uniformi.uInizio.value=tempo;uniformi.uSquadra.value=n.squadra?.idx??n.p?.team?.idx??-1;fino=tempo+durata;
  }
  return {mesh,pedane,evento,aggiorna(dt){tempo+=Math.max(0,dt);uniformi.uTime.value=tempo;if(tempo>=fino)uniformi.uEvento.value=0;},diagnosi:()=>({persone:posti.length,triangoli:posti.length*2+appoggi.length*12,evento:uniformi.uEvento.value,tempo})};
}
