import { CIMA_PARETE, SEMILARGHEZZA_VASCA } from './profilo-bordo.js';
// Scena 3D: piscina, acqua, schiuma, corde, porte, palla, telecamera
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { coloriStamina, fasciaStamina } from '../colori-stamina.js';
import { raggioVistaPalla } from './dimensioni-palla.js';
import { ONDE_VASCA, sottAcqua, tempoAcqua } from './sottacqua.js';
import { qualitaVisiva } from './qualita.js';
import { creaSuperficie } from './superficie.js';
import { tileDraw, materialeFondo, materialePallone } from './rivestimenti.js';
export { tileDraw };
import { illuminaArena, creaOmbreAcqua } from './illuminazione.js';
import { creaArena, creaCorde, creaPorta } from './arena.js';
import { creaDintorni, DINTORNI } from './dintorni.js';
// ================= SCENA =================
export const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.info.autoReset=false;   // il conteggio degli oggetti disegnati si azzera a mano una volta per fotogramma (render.js)
export let dpr=qualitaVisiva.iniziale;
renderer.setPixelRatio(dpr);
renderer.setSize(innerWidth,innerHeight);
document.body.prepend(renderer.domElement);
export const scene = new THREE.Scene();
illuminaArena(renderer,scene);
export function canvasTex(w,h,draw,rx,ry){
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  if(rx){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rx,ry); }
  return t;
}
// v1.00: il cielo non è più lo sfondo di Three.js ma fa parte dei dintorni di Punta Sant'Anna (dintorni.js, stessa chiamata), legato
// all'orizzonte vero; il colore di pulizia è quello della foschia. La nebbia sfuma i dintorni fino all'orizzonte; entro 90 m (vasca,
// tribune, pubblico) niente nebbia, come prima entro 70 m.
renderer.setClearColor(DINTORNI.nebbia.colore,1);
scene.fog = new THREE.Fog(DINTORNI.nebbia.colore,DINTORNI.nebbia.vicino,DINTORNI.nebbia.lontano);
export const camera = new THREE.PerspectiveCamera(innerWidth<innerHeight?62:40,innerWidth/innerHeight,0.1,300);
camera.layers.enable(1);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight; camera.fov=camera.aspect<1?62:40;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
// intensità ritarate per Three.js moderno (colori calcolati in spazio lineare) in modo da restare come nella v0.9
export const LUCE_CIELO=1.4, LUCE_SOLE=2.8;
export const luceCielo=new THREE.HemisphereLight(0xd9f3ff,0x16465b,LUCE_CIELO); scene.add(luceCielo);
export const sun = new THREE.DirectionalLight(0xfff3dc,LUCE_SOLE); sun.position.set(-10,30,14); scene.add(sun);

export function box(w,h,d,mat,x,y,z){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof mat==='number'?new THREE.MeshLambertMaterial({color:mat}):mat);
  m.position.set(x,y,z); scene.add(m); return m;
}
export const PX=15, PZ=SEMILARGHEZZA_VASCA, DEPTH=2.2;
export const aggiornaOmbreAcqua=creaOmbreAcqua(scene,-DEPTH+.05);
// Ceramica a moduli da 25 cm. Le linee e le T sono smaltate nello stesso materiale.
const fondo = canvasTex(256,256,tileDraw('#62b1d0','#4f91a9'),PX,PZ);
const fondoVasca=box(PX*2,0.1,PZ*2,materialeFondo(fondo,PX-2),0,-DEPTH,0);
// Sotto il campo in mare la luce attraversa la stessa colonna d’acqua del nuotatore.
const fondoCeramico=fondoVasca.material;
let sabbiaMarina;
export function fondaleMarino(attivo){
  if(attivo&&!sabbiaMarina) sabbiaMarina=sottAcqua(new THREE.MeshBasicMaterial({color:0x9eae99}),{luci:'0.3',chiave:'fondaleMarino'});
  fondoVasca.material=attivo?sabbiaMarina:fondoCeramico;
}
export const wallMat=sottAcqua(new THREE.MeshLambertMaterial({map:canvasTex(256,256,tileDraw('#92ccdf','#6597a8'))}));
{
  // La stessa densità di piastrelle sui lati da 25 e 30 m e in verticale.
  const pareti=[];
  for(const s of [-1,1]){
    pareti.push(new THREE.BoxGeometry(PX*2,DEPTH+CIMA_PARETE,0.3).translate(0,(CIMA_PARETE-DEPTH)/2,s*(PZ+0.15)));
    pareti.push(new THREE.BoxGeometry(0.3,DEPTH+CIMA_PARETE,PZ*2).translate(s*(PX+0.15),(CIMA_PARETE-DEPTH)/2,0));
  }
  for(const g of pareti){
    const uv=g.attributes.uv, pos=g.attributes.position, norm=g.attributes.normal;
    for(let i=0;i<uv.count;i++){
      const nX=Math.abs(norm.getX(i)), nY=Math.abs(norm.getY(i));
      uv.setXY(i,(nX>0.5?pos.getZ(i):pos.getX(i))/2,(nY>0.5?pos.getZ(i):pos.getY(i))/2);
    }
  }
  wallMat.map.wrapS=wallMat.map.wrapT=THREE.RepeatWrapping;
  const muro=new THREE.Mesh(mergeGeometries(pareti),wallMat); muro.name='Pareti della vasca'; scene.add(muro);
  pareti.forEach(g=>g.dispose());
}
// Bordo, griglie, panchine, tavolo ufficiali e tribune a gradoni condividono un atlante.
export const arena=creaArena(scene,PX,PZ,{pubblicoPacchetto:true});
export const dintorni=creaDintorni(scene,PX,PZ,tempoAcqua);
// Onde e riflessi in un solo passaggio, sincronizzati con l'immersione dei corpi.
export const acqua=creaSuperficie(PX*2,PZ*2,tempoAcqua);
scene.add(acqua);
export function animateWater(t){ tempoAcqua.value=t; }
// schiuma: increspature e scie disegnate tutte insieme (un solo oggetto per la scheda grafica)
const N_SCHIUMA=320;
export const foams=[]; let foamI=0;
const schiumaAlfa=new THREE.InstancedBufferAttribute(new Float32Array(N_SCHIUMA),1);
const schiumaEta=new THREE.InstancedBufferAttribute(new Float32Array(N_SCHIUMA),1);      // 0 appena nata, 1 finita
const schiumaScia=new THREE.InstancedBufferAttribute(new Float32Array(N_SCHIUMA),1);     // 1–2 = scia con intensità crescente
export const schiuma=(()=>{
  const g=new THREE.PlaneGeometry(2,2); g.rotateX(-Math.PI/2); g.setAttribute('aAlfa',schiumaAlfa); g.setAttribute('aEta',schiumaEta); g.setAttribute('aScia',schiumaScia);
  const m=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{uTempo:tempoAcqua},
    vertexShader:`attribute float aAlfa; attribute float aEta; attribute float aScia; varying float vA; varying float vK; varying float vS; varying float vSeme; varying vec2 vUv;
      uniform float uTempo;
      ${ONDE_VASCA}
      void main(){ vA=aAlfa; vK=aEta; vS=aScia; vUv=uv; vSeme=fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.71);
        vec4 p=instanceMatrix*vec4(position,1.0); p.y+=quotaVasca(p.xz,uTempo);
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    // Un impatto crea un'increspatura. La scia lascia due fronti divergenti,
    // aperti dietro il nuotatore, con bollicine nell'acqua appena smossa.
    fragmentShader:`varying float vA; varying float vK; varying float vS; varying float vSeme; varying vec2 vUv;
      void main(){
        vec2 d=vUv*2.0-1.0; float r=length(d), seme=vSeme*6.283;
        float pixel=max(length(fwidth(d)),0.012);
        float cresta, conca, luce, bolle;
        if(vS>0.5){
          float coda=clamp((0.72-d.x)/1.65,0.0,1.0);
          float fronte=abs(d.y+0.09*sin(5.0*d.x+seme+vK))-0.08-coda*(1.02-0.34*coda);
          float termina=smoothstep(-0.99,-0.73,d.x)*(1.0-smoothstep(0.54,0.8,d.x));
          // Nel crawl il fronte si spezza dietro i piedi; linee continue di ogni
          // istanza si sommerebbero in due strisce bianche a bordo corsia.
          float frammenti=smoothstep(-0.3,0.8,sin(5.0*d.x+seme+3.0*d.y)*cos(3.0*d.y-seme-vK));
          cresta=(1.0-smoothstep(0.018,0.11+pixel,abs(fronte)))*termina*(0.13+0.45*frammenti);
          conca=(1.0-smoothstep(0.01,0.14+pixel,abs(fronte+0.13)))*termina*(0.22+0.36*frammenti);
          luce=0.56+0.44*sin(d.x*7.0+seme+d.y*2.0);
          float grana=sin(d.x*19.0+d.y*8.0+seme)*sin(d.y*16.0-d.x*5.0+seme);
          float sforzo=clamp(vS-1.0,0.0,1.0);
          float asse=d.y+0.08*sin(d.x*7.0+seme);
          float fascia=1.0-smoothstep(0.02,0.30+0.26*sforzo,abs(asse));
          bolle=(0.16+0.90*sforzo)*smoothstep(0.08,0.71,grana)*fascia*termina;
        }else{
          float ang=atan(d.y,d.x+0.00001);
          float fronte=r-0.70-0.055*sin(ang*3.0+seme)-0.025*sin(ang*5.0-vK*2.0);
          cresta=1.0-smoothstep(0.015,0.062+pixel,abs(fronte));
          conca=1.0-smoothstep(0.015,0.095+pixel,abs(fronte+0.10));
          luce=0.48+0.52*sin(ang*2.0+seme)*sin(ang*3.0-seme);
          bolle=(1.0-smoothstep(0.0,0.63,r))*0.32;
        }
        float bianco=cresta*(0.14+0.40*luce)+bolle*0.32*(1.0-vK);
        float scuro=conca*0.18;
        float a=min(0.52,vA*(bianco+scuro));
        gl_FragColor=vec4(mix(vec3(0.018,0.22,0.30),vec3(0.86,0.98,1.0),bianco/max(0.001,bianco+scuro)),a);
        #include <colorspace_fragment>
      }` });
  const im=new THREE.InstancedMesh(g,m,N_SCHIUMA); im.frustumCulled=false; scene.add(im);
  for(let i=0;i<N_SCHIUMA;i++) foams.push({life:0,max:1,size:0,x:0,z:0,dx:0,dz:0});
  return im;
})();
const _ms=new THREE.Matrix4();
// dx,dz (facoltativi) = direzione del nuoto: la scia viene allungata in quella direzione
export function spawnFoam(x,z,size,life,dx,dz,turbolenza=0){ const f=foams[foamI=(foamI+1)%foams.length]; f.max=(life||0.9)*1.5; f.life=f.max; f.size=size; f.turbolenza=turbolenza; f.x=x; f.z=z; f.dx=dx||0; f.dz=dz||0; }
const _sq=new THREE.Quaternion(), _sv=new THREE.Vector3(), _sp=new THREE.Vector3(), _sy=new THREE.Vector3(0,1,0);
export function updateFoam(dt){
  for(let i=0;i<N_SCHIUMA;i++){ const f=foams[i]; let sc=0, al=0, k=1;
    if(f.life>0){ f.life-=dt; k=1-Math.max(0,f.life)/f.max; sc=f.size*(0.7+1.9*k); al=0.85*(1-k)*(1-k); }
    // la scia è più lunga nel verso del nuoto e un po' più stretta di traverso
    const scia=!!(f.dx||f.dz), lungo=scia?1.7+0.6*f.turbolenza:1, largo=scia?0.75:1, s2=sc*1.25;
    _sq.setFromAxisAngle(_sy,scia?Math.atan2(-f.dz,f.dx):0);
    _ms.compose(_sp.set(f.x,0.012,f.z),_sq,_sv.set(s2*lungo,1,s2*largo)); schiuma.setMatrixAt(i,_ms); schiumaAlfa.array[i]=al; schiumaEta.array[i]=k; schiumaScia.array[i]=scia?1+f.turbolenza:0; }
  schiuma.instanceMatrix.needsUpdate=true; schiumaAlfa.needsUpdate=true; schiumaEta.needsUpdate=true; schiumaScia.needsUpdate=true;
  contatti.instanceMatrix.needsUpdate=true; contattoForza.needsUpdate=true; contattoVel.needsUpdate=true; contattoLavoro.needsUpdate=true;
}
// contatto con l'acqua attorno a ogni giocatore: dove il corpo attraversa la superficie l'acqua fa un bordo chiaro e mosso, e
// da lì partono piccole increspature che si allargano; chi nuota spinge davanti a sé un'onda (più forte se veloce).
// Da fermi è un cerchio attorno alle spalle, in nuotata un ovale lungo il corpo. Tutti i giocatori in un solo oggetto.
const N_CONTATTI=16;
const contattoForza=new THREE.InstancedBufferAttribute(new Float32Array(N_CONTATTI),1);
const contattoVel=new THREE.InstancedBufferAttribute(new Float32Array(N_CONTATTI),1);
// v2.96, acqua mossa dalle gambe (Ale, 1/1: «Se togli le gambe devi capire come gestire la schiuma altrimenti sembra tutto piatto»). Nelle partite
// vere attorno a ogni giocatore l'acqua è bianca e rotta: poca attorno a chi sta fermo sulle gambe, tanta attorno a chi si sposta, si alza o lotta.
// Sta nello stesso oggetto del contatto (nessuna chiamata di disegno in più). Le chiazze sono ferme nell'acqua, non attaccate al giocatore: chi
// si sposta le lascia dietro. lavoro = 0 lascia il contatto com'era (il film prima della gara, che usa questo materiale con i suoi pezzi, e ?senza=schiuma).
// La palla bassa sull'acqua resta libera: entro `palla[0]` metri da lei niente schiuma, piena da `palla[1]` (palla visibile almeno al 90%, npm run acqua-effetti;
// 30 cm perché la parte immersa della palla si vede attraverso l'acqua che le sta davanti, fino a 17 cm verso la telecamera).
export const ACQUA_MOSSA=Object.freeze({ ampio:1.9, fermo:.30, alzata:.45, spostamento:.50, nuoto:[.35,.65], sale:3, scende:.6, passo:.24, palla:[.30,.55] });
const pallaSullAcqua=new THREE.Vector3(0,9,0);
const contattoLavoro=new THREE.InstancedBufferAttribute(new Float32Array(N_CONTATTI),1);
export const contatti=(()=>{
  const g=new THREE.PlaneGeometry(2,2); g.rotateX(-Math.PI/2); g.setAttribute('aForza',contattoForza); g.setAttribute('aVel',contattoVel); g.setAttribute('aLavoro',contattoLavoro);
  const m=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uTempo:tempoAcqua, uPalla:{ value:pallaSullAcqua } },
    vertexShader:`attribute float aForza; attribute float aVel; attribute float aLavoro; varying float vF; varying float vV; varying float vL; varying float vSeme; varying vec2 vUv; varying vec2 vMondo;
      uniform float uTempo;
      ${ONDE_VASCA}
      void main(){ vF=aForza; vV=aVel; vL=aLavoro; vUv=uv; vSeme=fract(float(gl_InstanceID)*0.618034)*6.283;
        vec4 p=instanceMatrix*vec4(position,1.0); vMondo=p.xz; p.y+=quotaVasca(p.xz,uTempo);
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`uniform float uTempo; uniform vec3 uPalla; varying float vF; varying float vV; varying float vL; varying float vSeme; varying vec2 vUv; varying vec2 vMondo;
      // chiazze di schiuma, in metri di vasca: due grane irregolari che scorrono piano una sull altra
      float caso(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float grana(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(caso(i),caso(i+vec2(1.0,0.0)),f.x),mix(caso(i+vec2(0.0,1.0)),caso(i+vec2(1.0,1.0)),f.x),f.y); }
      float chiazze(vec2 q,float t){ return 0.62*grana(q*3.1+vec2(t*0.23,-t*0.17))+0.38*grana(q*8.3+vec2(-t*0.41,t*0.35)); }
      void main(){
        // con l acqua mossa il pezzo e largo quasi il doppio: le misure di prima (1 = mezzo lato) restano quelle
        vec2 d=(vUv*2.0-1.0)*(vL>0.0?${ACQUA_MOSSA.ampio.toFixed(2)}:1.0); float r=length(d), ang=atan(d.y,d.x), t=uTempo;
        // bordo chiaro attorno al corpo, mosso e un po' spezzato
        float mosso=0.6+0.4*sin(ang*5.0+t*3.1+vSeme)*sin(ang*3.0-t*2.3+vSeme*2.0);
        float bordo=(1.0-smoothstep(0.0,0.09,abs(r-0.60-0.025*sin(ang*6.0+t*4.0+vSeme))))*mosso;
        // due increspature che partono dal corpo e si allargano svanendo
        float onde=0.0;
        for(int i=0;i<2;i++){ float k=fract(t*0.75+float(i)*0.5+vSeme*0.16);
          onde+=(1.0-smoothstep(0.0,0.05+0.04*k,abs(r-0.62-0.36*k)))*(1.0-k)*(1.0-k)*(0.55+0.45*sin(ang*4.0+vSeme+float(i)*2.0)); }
        // Al passo di nuoto si accumula una cresta davanti alla testa. Dietro
        // le spalle la superficie si abbassa: il contatto smette di essere un anello.
        float arco=0.64-1.45*d.y*d.y;
        float prua=(1.0-smoothstep(0.02,0.14,abs(d.x-arco)))*smoothstep(0.04,0.34,d.x)*vV;
        float depressione=(1.0-smoothstep(0.02,0.18,abs(d.x-arco+0.15)))*smoothstep(-0.05,0.28,d.x)*vV;
        // le increspature che si allargano ci sono solo quando il corpo si muove o si alza: da fermi resta il bordo (niente rumore)
        float bianco=(bordo*(0.43-0.22*vV)+onde*0.24*smoothstep(0.3,0.75,vF))*vF+prua*0.44;
        float a=bianco+depressione*0.2;
        vec3 colore=mix(vec3(0.02,0.20,0.29),vec3(0.87,0.98,1.0),bianco/max(0.001,a));
        float alfa=min(a,0.6)*(1.0-smoothstep(0.9,1.0,r));
        // acqua mossa: fitta contro il corpo, a chiazze rade verso fuori; larga e bianca secondo il lavoro delle gambe; chi nuota la lascia dietro
        float fascia=smoothstep(0.40,0.62,r)*(1.0-smoothstep(0.70+0.25*vL,1.10+0.70*vL,r))*(1.0-0.55*vV*smoothstep(-0.1,0.7,d.x));
        float soglia=0.62-0.30*vL;
        float spuma=smoothstep(soglia,soglia+0.20,chiazze(vMondo,t)+0.25*(1.0-smoothstep(0.45,1.0,r)))*fascia;
        spuma*=(0.62+0.38*grana(vMondo*27.0+vec2(t*0.9,-t*0.7)))*(0.40+0.45*vL)*step(0.001,vL);
        // attorno alla palla bassa sull acqua niente schiuma: si deve vedere
        spuma*=1.0-(1.0-smoothstep(${ACQUA_MOSSA.palla[0].toFixed(2)},${ACQUA_MOSSA.palla[1].toFixed(2)},distance(vMondo,uPalla.xz)))*(1.0-smoothstep(0.3,0.7,uPalla.y));
        alfa=alfa+spuma*(1.0-alfa);
        gl_FragColor=vec4(mix(colore,vec3(0.90,0.98,1.0),spuma/max(0.001,alfa)),alfa);
        #include <colorspace_fragment>
      }` });
  m.defaultAttributeValues.aLavoro=[0];      // chi usa questo materiale con pezzi suoi senza il lavoro (il film prima della gara) resta com'era
  const im=new THREE.InstancedMesh(g,m,N_CONTATTI); im.frustumCulled=false;
  // dov'è la palla nell'immagine che si sta disegnando (anche nei replay, che rimettono la palla al suo posto di allora)
  im.onBeforeRender=()=>{ const e=ball3d.matrixWorld.elements; pallaSullAcqua.set(e[12],ball3d.visible?e[13]:9,e[14]); };
  const zero=new THREE.Matrix4().makeScale(0,0,0); for(let i=0;i<N_CONTATTI;i++) im.setMatrixAt(i,zero);
  scene.add(im); return im;
})();
// i = numero del giocatore (0..15); ang = direzione del corpo; lungo/largo = mezze misure in metri; forza 0..1; vel 0..1 (onda davanti)
// lavoro 0..1 = quanto le gambe muovono l'acqua (v2.96, ACQUA_MOSSA); 0 = solo il contatto di prima
export function contatto(i,x,z,ang,lungo,largo,forza,vel,lavoro=0){
  if(i>=N_CONTATTI) return;
  const ampio=lavoro>0?ACQUA_MOSSA.ampio:1;
  _sq.setFromAxisAngle(_sy,ang); _ms.compose(_sp.set(x,0.016,z),_sq,_sv.set(lungo*ampio,1,largo*ampio)); contatti.setMatrixAt(i,_ms);
  contattoForza.array[i]=forza; contattoVel.array[i]=vel; contattoLavoro.array[i]=lavoro;
}
// corde di delimitazione con i colori delle zone
creaCorde(scene,PX,PZ);
// porte
export function makeGoal(sign){
  return creaPorta(scene,sign);
}
export const porte={1:makeGoal(1),[-1]:makeGoal(-1)};

// palla + ombra + anello del giocatore controllato
export const ball3d = new THREE.Mesh(new THREE.SphereGeometry(raggioVistaPalla,32,24),materialePallone());
scene.add(ball3d);
// Riferimento del pallone in volo: nucleo scuro e penombra morbida sul pelo.
const ombraPalla=canvasTex(64,64,(ctx,w,h)=>{
  const alone=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  alone.addColorStop(0,'rgba(9,43,54,1)');
  alone.addColorStop(.42,'rgba(9,43,54,.85)');
  alone.addColorStop(1,'rgba(9,43,54,0)');
  ctx.fillStyle=alone;ctx.fillRect(0,0,w,h);
});
export const shadow = new THREE.Mesh(new THREE.PlaneGeometry(raggioVistaPalla*3.2,raggioVistaPalla*3.2),new THREE.MeshBasicMaterial({map:ombraPalla,transparent:true,depthWrite:false,opacity:0.32}));
shadow.rotation.x=-Math.PI/2; scene.add(shadow);
export const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55,0.05,8,32),new THREE.MeshBasicMaterial({color:0xfacc15}));
ring.rotation.x=Math.PI/2; scene.add(ring);
const bordiFreccia=coloriStamina.map(colore=>{
  const mappa=canvasTex(64,64,ctx=>{
    ctx.beginPath(); ctx.moveTo(12,14); ctx.lineTo(52,14); ctx.lineTo(32,51); ctx.closePath();
    ctx.lineJoin='round';
    ctx.strokeStyle='rgba(21,46,57,.7)'; ctx.lineWidth=10.8; ctx.stroke();
    ctx.strokeStyle=colore; ctx.lineWidth=8; ctx.stroke();
    ctx.fillStyle='#f6f1e4'; ctx.fill();
  });
  mappa.minFilter=THREE.LinearFilter; mappa.generateMipmaps=false;
  return mappa;
});
export const freccia=new THREE.Sprite(new THREE.SpriteMaterial({map:bordiFreccia[2],transparent:true,
  depthTest:false,depthWrite:false,toneMapped:false,fog:false,sizeAttenuation:false}));
freccia.name='freccia-selezionato'; freccia.layers.set(1); freccia.center.set(.5,.08); freccia.renderOrder=5; scene.add(freccia);
export function aggiornaFreccia(energia) {
  freccia.material.map=bordiFreccia[fasciaStamina(energia)];
  // Su 18 px CSS di tela il bordo visibile (4 texel) è di 1,125 px e il filetto esterno di 0,39 px.
  freccia.scale.setScalar(36/(innerHeight*camera.projectionMatrix.elements[5]));
}
// mirino sulla porta: mostra dove andrà il tiro mentre lo si carica (come nel riferimento)
const miraTiro = new THREE.SpriteMaterial({depthTest:false,transparent:true,map:canvasTex(64,64,(x,w,h)=>{
  for(const [colore,spessore] of [['#0b1d33',9],['#fff',4]]){ x.strokeStyle=colore; x.lineWidth=spessore; x.lineCap='round';
    x.beginPath(); x.arc(w/2,h/2,20,0,7); x.stroke();
    for(const [a,b,c,d] of [[w/2,3,w/2,17],[w/2,h-3,w/2,h-17],[3,h/2,17,h/2],[w-3,h/2,w-17,h/2]]){ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.stroke(); } } })});
export const mirino = new THREE.Sprite(miraTiro);
mirino.name='mira-sulla-porta';
mirino.scale.set(0.8,0.8,1); mirino.renderOrder=6; mirino.visible=false; scene.add(mirino);
// Rigore (v2.29, Ale). Chi para vede un cerchio trasparente grande quanto la zona che copre: azzurro finché le gambe caricano, verde quando la
// spinta è piena, giallo e poi rosso quando ricade. Chi tira vede un punto e l'anello largo quanto può sbagliare. Misure in metri sulla porta.
const CERCHIO=.84;      // parte del disegno occupata dal cerchio
function simboloRigore({pieno=0,linea=7,bordo=13,misura=128,fisso=false}){
  const map=canvasTex(misura,misura,ctx=>{
    const c=misura/2, raggio=misura*CERCHIO/2-(fisso?0:linea/2);
    ctx.beginPath(); ctx.arc(c,c,raggio,0,Math.PI*2);
    if(pieno){ ctx.fillStyle=`rgba(255,255,255,${pieno})`; ctx.fill(); }
    ctx.strokeStyle='rgba(8,24,36,.75)'; ctx.lineWidth=bordo; ctx.stroke();
    ctx.strokeStyle='#fff'; ctx.lineWidth=linea; ctx.stroke();
  });
  return new THREE.SpriteMaterial({map,transparent:true,sizeAttenuation:!fisso,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
}
const puntoRigore=simboloRigore({pieno:1,linea:10,bordo:22,misura:64,fisso:true}), cerchioRigore=simboloRigore({pieno:.3,linea:11,bordo:19});
const precisioneRigore=new THREE.Sprite(simboloRigore({linea:7,bordo:13}));
precisioneRigore.name='anello-precisione-rigore';
precisioneRigore.layers.set(1); precisioneRigore.renderOrder=7; precisioneRigore.visible=false;
scene.add(precisioneRigore);
export const COLORI_RIGORE=Object.freeze({ bianco:0xeaf8ff, azzurro:0x5cc8ff, verde:0x2dff72, giallo:0xffd23a, rosso:0xff4a3d });
const daColore=new THREE.Color(), aColore=new THREE.Color();
export function coloreGambe(g,colore=daColore){
  if(!g||g.fase==='carica')return colore.setHex(COLORI_RIGORE.bianco).lerp(aColore.setHex(COLORI_RIGORE.azzurro),g?Math.min(1,g.stretto*1.4):0);
  return g.fase==='verde'?colore.setHex(COLORI_RIGORE.verde):colore.setHex(COLORI_RIGORE.giallo).lerp(aColore.setHex(COLORI_RIGORE.rosso),g.calo);
}
export function aggiornaMirinoRigore(A){
  precisioneRigore.visible=false;
  if(!A){
    if(mirino.material!==miraTiro){ mirino.material=miraTiro; mirino.layers.set(0); }
    return;
  }
  const para=A.ruolo==='parata', pixel=2/(renderer.domElement.clientHeight*camera.projectionMatrix.elements[5]);
  mirino.visible=true;
  mirino.layers.set(1); mirino.material=para?cerchioRigore:puntoRigore;
  mirino.position.set(A.gx,A.mira.y,A.mira.z);
  if(para){
    mirino.scale.setScalar(2*A.raggio/CERCHIO);
    coloreGambe(A.gambe,cerchioRigore.color);
    return;
  }
  mirino.scale.setScalar(12*pixel);
  // mai più piccolo di 11 px di raggio: attorno al punto si deve vedere
  const minimo=11*pixel*camera.position.distanceTo(mirino.position);
  precisioneRigore.visible=true;
  precisioneRigore.position.copy(mirino.position);
  precisioneRigore.scale.setScalar(2*Math.max(minimo,A.raggio)/CERCHIO);
  precisioneRigore.material.color.setHex(A.tardi?COLORI_RIGORE.rosso:A.precisione>.8?0xffdb82:0xffffff);
}
export const passMark = new THREE.Mesh(new THREE.TorusGeometry(0.4,0.035,6,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.6}));
passMark.rotation.x=Math.PI/2; scene.add(passMark);
export function setDpr(v){ dpr=v; }
