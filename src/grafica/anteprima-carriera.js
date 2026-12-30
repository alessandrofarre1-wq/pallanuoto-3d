import * as THREE from 'three';
import { VIS } from '../scala-grafica.js';
import { attaccaCorpo, aggiornaColori, caricamentoCorpo } from './corpo.js';
import { geometriaAltaDefinizione } from './corpo-hd.js';
import { animaFigurante } from './pregara-animazioni.js';
import { coloriCorpoSquadra } from './colori-corpo-squadra.js';
import { costumiPronti, profiloCostume } from './costumi.js';

function ombraPiedi() {
  const tela = document.createElement('canvas');
  tela.width=tela.height=128;
  const ctx=tela.getContext('2d');
  const ombra=ctx.createRadialGradient(64,64,3,64,64,63);
  ombra.addColorStop(0,'rgba(9,26,34,.5)');
  ombra.addColorStop(.42,'rgba(9,26,34,.28)');
  ombra.addColorStop(1,'rgba(9,26,34,0)');
  ctx.fillStyle=ombra;
  ctx.fillRect(0,0,128,128);
  const suolo=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.72),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(tela),transparent:true,depthWrite:false}));
  suolo.rotation.x=-Math.PI/2;
  return suolo;
}

export function montaAnteprimaCarriera(contenitore, scheda, squadra) {
  const stato = document.createElement('span');
  stato.setAttribute('role','status');
  stato.textContent = 'Caricamento del modello 3D…';
  contenitore.append(stato);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'low-power'});
  } catch {
    stato.textContent = 'Anteprima 3D non disponibile su questo dispositivo.';
    return {aggiorna(){},ruota(){},inquadra(){},dispose(){stato.remove();}};
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const tela = renderer.domElement;
  tela.setAttribute('aria-label','Modello tridimensionale del tuo atleta');
  tela.setAttribute('role','img');
  Object.assign(tela.style,{display:'block',width:'100%',height:'100%'});
  contenitore.append(tela);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0,0);
  const scena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,18);
  const rig = {g:new THREE.Group(),vecchi:[]};
  const pavimento = .35;
  rig.g.scale.setScalar(VIS);
  scena.add(rig.g);
  const ombra = ombraPiedi();
  ombra.position.y = pavimento;
  scena.add(ombra);
  scena.add(new THREE.HemisphereLight(0xfff3e7,0xd5c2b9,1.38));
  function luce(colore,intensita,x,y,z) {
    const lampada = new THREE.DirectionalLight(colore,intensita);
    lampada.position.set(x,y,z);
    scena.add(lampada);
  }
  luce(0xffead5,2.1,2.7,4.2,3.8);
  luce(0xf1f6ff,.82,-3,2,1.7);
  luce(0xcfe8ff,1.3,1.4,2.9,-2.4);
  const punto = new THREE.Vector3();
  let angolo = 0, vista = 'corpo', chiusa = false, larghezza = 0, altezza = 0;
  const bacino = new THREE.Vector3();
  function disegna() {
    if (chiusa || !rig.corpo) return;
    const w=contenitore.clientWidth, h=contenitore.clientHeight;
    if (!w || !h) return;
    if (w !== larghezza || h !== altezza) {
      renderer.setSize(w,h,false);
      larghezza = w; altezza = h;
    }
    const viso = vista === 'viso', busto = vista === 'busto';
    const mezzo = Math.max(viso ? .30 : busto ? .46 : 1.18, (viso ? .28 : .54)*h/w);
    camera.top = mezzo;
    camera.bottom = -mezzo;
    camera.left = -mezzo*w/h;
    camera.right = -camera.left;
    if (viso || busto) {
      rig.corpo.ossa.testa.getWorldPosition(punto);
      if (busto) punto.lerp(rig.corpo.ossa.bacino.getWorldPosition(bacino), .38);
      else punto.y += .10*rig.corpo.scala;
    } else punto.set(0,pavimento+1.04,0);
    camera.position.set(punto.x+4*Math.sin(angolo),punto.y+(viso?.05:.28),punto.z+4*Math.cos(angolo));
    camera.lookAt(punto);
    camera.updateProjectionMatrix();
    renderer.render(scena,camera);
  }
  let inAttesa = false;
  function richiediDisegno() {
    if (chiusa || inAttesa) return;
    inAttesa = true;
    queueMicrotask(() => { inAttesa = false; disegna(); });
  }
  let ultimaScala, ultimaMano;
  function aggiorna(nuovaScheda, nuovaSquadra) {
    scheda=nuovaScheda;
    squadra=nuovaSquadra;
    if (chiusa || !rig.corpo) return;
    const profilo = profiloCostume(squadra?.codice || squadra);
    const vestizione = {codice:profilo.codice,profiloCostume:profilo,costume:profilo.base,calottina:{cal:0xf4f4f4,testo:'#111'}};
    aggiornaColori(rig,coloriCorpoSquadra(vestizione,scheda.ruolo===0),scheda.num,scheda.profilo);
    if (rig.corpo.scala !== ultimaScala || scheda.mano !== ultimaMano) {
      const atleta={mesh:rig,team:{idx:0},scheda,i:0,x:0,z:0,fx:0,fz:1,secco:true,tuffo:null,gesto:'anteprima',mano:scheda.mano,quota:pavimento,saluto:0};
      for(let i=0;i<8;i++) animaFigurante(atleta,2,1/60);
      ultimaScala=rig.corpo.scala;
      ultimaMano=scheda.mano;
    }
    richiediDisegno();
  }
  const osserva = new ResizeObserver(richiediDisegno);
  osserva.observe(contenitore);
  caricamentoCorpo.then(pronto=>{
    if (chiusa) return;
    if (!pronto) {
      stato.textContent = 'Caricamento del modello 3D non riuscito.';
      return;
    }
    const profilo = profiloCostume(squadra?.codice || squadra);
    attaccaCorpo(rig,{profiloCostume:profilo,costume:profilo.base,calottina:0xf4f4f4,testo:'#111'},scheda.num,1);
    const maglia=rig.corpo.maglia;
    maglia.geometry=geometriaAltaDefinizione(rig.corpo.geometriaCompleta) || rig.corpo.geometriaCompleta;
    stato.remove();
    aggiorna(scheda,squadra);
    costumiPronti.then(richiediDisegno).catch(()=>{});
  });
  return {
    aggiorna,
    ruota(delta) { if (delta) { angolo+=delta; richiediDisegno(); } },
    inquadra(scelta) { if (vista !== scelta) { vista=scelta; richiediDisegno(); } },
    dispose() {
      chiusa=true;
      osserva.disconnect();
      if (rig.corpo) {
        const {maglia,numeroCiocche,texNum} = rig.corpo;
        maglia.material.dispose();
        maglia.skeleton.dispose();
        numeroCiocche.material.dispose();
        texNum.dispose();
      }
      ombra.geometry.dispose();
      ombra.material.map.dispose();
      ombra.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      stato.remove();
      tela.remove();
    },
  };
}
