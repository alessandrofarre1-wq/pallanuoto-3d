// Eventi corpo-acqua: ogni effetto d'acqua (gocce, increspature, schiuma, scie) nasce da un evento del movimento e passa da qui,
// dove le regole di visibilità lo limitano. Rapporto: https://claude.ai/artifact/1k9M3FJbkdVyGzd7ihFWLz
//
// Eventi: bracciata (mano che entra in acqua), appoggio (mano libera nel tiro), elevazione e ricaduta del busto, lotta, parata,
// palla (impatto e schizzo), scia (chi nuota, a distanza percorsa), schiaffo (v1.04: mano che batte forte sull'acqua
// nell'esultanza). La bicicletta non fa gocce: è sott'acqua.
// Regole di visibilità: zona protetta attorno alla palla, meno effetti secondari quando ci sono tanti giocatori vicini alla palla,
// tetti a numero, dimensione, opacità e durata. Solo disegno: si usa rndGrafica, mai il caso del gioco.
import * as THREE from 'three';
import { bracciataInAcqua } from '../audio.js';
import { ball, allPlayers } from '../stato.js';
import { clamp, rndGrafica } from '../costanti.js';
import { ball3d, scene, spawnFoam } from './scena.js';
import { raggioVistaPalla } from './dimensioni-palla.js';

export const LIMITI = {
  gocceMax: 96,          // gocce attive in tutto
  gocceEvento: 24,       // gocce per un solo evento
  dimGoccia: [0.035, 0.08],   // metri
  alfaGoccia: 0.5,
  vitaGoccia: 0.8,       // secondi al massimo
  zonaPalla: 0.6,        // metri: entro questa distanza dalla palla gli effetti si attenuano...
  attenuaPalla: 0.3,     // ...fino al 30% sopra la palla
  affollati: 5,          // giocatori entro raggioAffollato dalla palla oltre i quali gli effetti secondari si dimezzano
  raggioAffollato: 3,
  attenuaAffollato: 0.5,
};
const PRIMARI = new Set(['palla', 'parata']);      // gli effetti che raccontano la palla non si dimezzano per l'affollamento
let affollato = false;

// da chiamare una volta per fotogramma: quanti giocatori stanno vicino alla palla
export function aggiornaVisibilita() {
  let n = 0;
  for (const p of allPlayers) if (!p.excluded && Math.hypot(p.x - ball.x, p.z - ball.z) < LIMITI.raggioAffollato) n++;
  affollato = n >= LIMITI.affollati;
}
// quanto resta di un effetto nato in (x,z)
export function attenuazione(x, z, tipo) {
  let k = 1;
  if (!PRIMARI.has(tipo)) {
    const d = Math.hypot(x - ball.x, z - ball.z);
    if (d < LIMITI.zonaPalla) k *= LIMITI.attenuaPalla + (1 - LIMITI.attenuaPalla) * d / LIMITI.zonaPalla;
  }
  if (affollato && !PRIMARI.has(tipo)) k *= LIMITI.attenuaAffollato;
  return k;
}

// ---------- gocce in rilievo: un solo oggetto disegnato (InstancedMesh), pool fisso, nessuna allocazione per fotogramma ----------
const N = LIMITI.gocceMax;
const gocce = [];
for (let i = 0; i < N; i++) gocce.push({ vita: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dim: 0 });
const aAlfa = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
const aDim = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
export const gocceMesh = (() => {
  const g = new THREE.PlaneGeometry(2, 2); g.setAttribute('aAlfa', aAlfa); g.setAttribute('aDim', aDim);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms:{uCentroPalla:{value:ball3d.position},uRaggioPalla:{value:raggioVistaPalla},
      uBordoGoccia:{value:LIMITI.dimGoccia[1]},uAttenuaPalla:{value:LIMITI.attenuaPalla}},
    // goccia rivolta sempre alla telecamera: il centro viene dalla copia, la forma dal quadrato attorno
    vertexShader: `attribute float aAlfa; attribute float aDim; uniform vec3 uCentroPalla;
      varying float vA; varying vec2 vUv, vDallaPalla;
      void main(){ vA=aAlfa; vUv=uv; vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.0); c.xy+=position.xy*aDim;
        // Distanza in metri sul piano della palla vista dalla camera corrente.
        vec4 p=viewMatrix*vec4(uCentroPalla,1.0);
        vDallaPalla=p.z<0.0?c.xy*(p.z/min(-0.001,c.z))-p.xy:vec2(1000.0);
        gl_Position=projectionMatrix*c; }`,
    fragmentShader: `varying float vA; varying vec2 vUv, vDallaPalla;
      uniform float uRaggioPalla, uBordoGoccia, uAttenuaPalla;
      void main(){ vec2 d=vUv*2.0-1.0; d.x*=1.24; float r=length(d); if(r>1.0) discard;
        // Al centro si intravede ciò che sta dietro. Il bordo basso rifrange il
        // colore della vasca, la luce del cielo prende il lato opposto della goccia.
        float spessore=sqrt(max(0.0,1.0-r*r));
        float riflesso=1.0-smoothstep(0.08,0.45,length(d-vec2(-0.28,0.37)));
        float lettura=mix(uAttenuaPalla,1.0,smoothstep(uRaggioPalla,uRaggioPalla+uBordoGoccia,length(vDallaPalla)));
        float a=vA*(1.0-smoothstep(0.72,1.0,r))*(0.62+0.38*riflesso)*lettura;
        vec3 c=mix(vec3(0.18,0.52,0.66),vec3(0.79,0.92,0.98),spessore*(0.7+0.3*d.y));
        c=mix(c,vec3(1.0),riflesso);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }` });
  const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; im.renderOrder = 2;
  const zero = new THREE.Matrix4().makeTranslation(0, -50, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, zero);
  scene.add(im); return im;
})();
let gi = 0;
export function gocceAttive() { let n = 0; for (const g of gocce) if (g.vita > 0) n++; return n; }
// n gocce dal punto (x,y,z): velocità verso l'alto vSu, in fuori vFuori, spinta lungo (dx,dz)
function lancia(n, x, y, z, vSu, vFuori, dx, dz, dim) {
  n = Math.min(LIMITI.gocceEvento, Math.round(n));
  for (let i = 0; i < n; i++) {
    const g = gocce[gi = (gi + 1) % N], a = rndGrafica() * 6.2832, r = 0.4 + 0.6 * rndGrafica();
    g.x = x + Math.cos(a) * 0.05; g.y = Math.max(0.02, y); g.z = z + Math.sin(a) * 0.05;
    g.vx = Math.cos(a) * vFuori * r + dx * (0.6 + 0.6 * rndGrafica()); g.vz = Math.sin(a) * vFuori * r + dz * (0.6 + 0.6 * rndGrafica());
    g.vy = vSu * (0.6 + 0.5 * rndGrafica());
    g.max = g.vita = LIMITI.vitaGoccia * (0.6 + 0.4 * rndGrafica());
    g.dim = clamp(dim * (0.7 + 0.6 * rndGrafica()), LIMITI.dimGoccia[0], LIMITI.dimGoccia[1]);
  }
  return n;
}
const _m = new THREE.Matrix4();
export function aggiornaGocce(dt) {
  for (let i = 0; i < N; i++) {
    const g = gocce[i]; let al = 0;
    if (g.vita > 0) {
      g.vita -= dt; g.vy -= 9.8 * dt; const f = Math.exp(-1.2 * dt); g.vx *= f; g.vz *= f;
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      // ricade in acqua: nasce una piccola increspatura (catena spruzzo → schiuma, Chentanez e Müller 2010)
      if (g.y <= 0) { g.vita = 0; if (rndGrafica() < 0.35) spawnFoam(g.x, g.z, 0.05, 0.35); }
      else al = LIMITI.alfaGoccia * Math.min(1, g.vita / g.max * 2.5);
    }
    _m.makeTranslation(g.x, al > 0 ? g.y : -50, g.z); gocceMesh.setMatrixAt(i, _m);
    aAlfa.array[i] = al; aDim.array[i] = g.dim;
  }
  gocceMesh.instanceMatrix.needsUpdate = true; aAlfa.needsUpdate = true; aDim.needsUpdate = true;
}

// ---------- eventi ----------
// tipo, punto (x,y,z in metri), intensità 0..1, direzione del moto (dx,dz) facoltativa; radente = palla che sfiora l'acqua
export function evento(tipo, x, y, z, intensita, dx = 0, dz = 0, radente = false) {
  if(tipo==='bracciata')bracciataInAcqua(x,z,intensita);
  const k = clamp(intensita, 0, 1) * attenuazione(x, z, tipo);
  if (k < 0.03) return;
  switch (tipo) {
    case 'scia': {
      // Un solo segno orientato contiene la V e l’acqua aerata dietro i piedi.
      // Al passo la traccia è fine, nello scatto cresce e dura più a lungo.
      const turbolenza=k*k;
      spawnFoam(x,z,0.17+0.21*k,0.39+0.36*k,dx,dz,turbolenza);
      break; }
    case 'mossa':          // v2.96: chi si sposta sulle gambe lascia dietro acqua mossa (una chiazza che si allarga e svanisce); mai sulla palla
      if (Math.hypot(x - ball.x, z - ball.z) < LIMITI.zonaPalla) break;
      spawnFoam(x + (rndGrafica() - 0.5) * 0.3, z + (rndGrafica() - 0.5) * 0.3, 0.13 + 0.12 * k, 0.55 + 0.35 * k); break;
    case 'bracciata':      // mano che rientra: poche gocce basse, increspatura piccola
      lancia(2 + 5 * k, x, 0.04, z, 1.0 + 1.4 * k, 0.5, dx * 0.4, dz * 0.4, 0.04 + 0.02 * k);
      spawnFoam(x, z, 0.08 + 0.05 * k, 0.45); break;
    case 'appoggio':       // braccio libero che si appoggia sull'acqua nel tiro: solo increspatura
      spawnFoam(x, z, 0.08 + 0.04 * k, 0.45); break;
    case 'elevazione':     // il busto esce: anello e qualche goccia ai lati
      lancia(3 + 5 * k, x, 0.05, z, 0.8 + 1.0 * k, 1.1, 0, 0, 0.035);
      spawnFoam(x, z, 0.25 + 0.15 * k, 0.7); break;
    case 'costume':        // v1.79: il corpo esce fino al costume nel tiro pieno: spinta delle gambe, ventaglio dietro e gocce attorno ai fianchi
      lancia(7 + 9 * k, x, 0.04, z, 1.5 + 1.1 * k, 0.75, dx * 0.9, dz * 0.9, 0.04 + 0.012 * k);
      spawnFoam(x, z, 0.34 + 0.14 * k, 0.8);
      spawnFoam(x + dx * 0.3, z + dz * 0.3, 0.2 + 0.12 * k, 0.7); break;
    case 'ricaduta':       // il busto ricade dopo il tiro: schizzo verticale breve e anello
      lancia(5 + 9 * k, x, 0.05, z, 1.4 + 1.6 * k, 0.9, 0, 0, 0.04 + 0.01 * k);
      spawnFoam(x, z, 0.3 + 0.2 * k, 0.9); break;
    case 'lotta':          // acqua mossa tra due corpi
      lancia(1 + 3 * k, x, 0.05, z, 0.8 + 0.8 * k, 0.8, 0, 0, 0.03);
      spawnFoam(x, z, 0.12 + 0.08 * k, 0.5); break;
    case 'lancioAcqua': {  // mani a coppa: due archi alti lungo l'uscita dei polsi
      const d=Math.hypot(dx,dz), spinta=Math.min(d,2)/(d||1);
      const n=lancia(8+12*k,x,y+.015,z,2.4+1.5*k,.50+.32*k,dx*spinta,dz*spinta,.048+.014*k);
      spawnFoam(x,z,.11+.10*k,.49);
      return n; }
    case 'colpoPalmo': {   // esultanza alternata: il palmo comprime il pelo, il ventaglio esce in avanti e ai lati
      const spinta=.34+.32*k;
      const n=lancia(7+12*k,x,y+.015,z,1.25+.95*k,1.5+.7*k,dx*spinta,dz*spinta,.047+.012*k);
      spawnFoam(x,z,.17+.18*k,.65);
      return n; }
    case 'schiaffo':       // v1.04: mano che batte sull'acqua nell'esultanza: schizzo largo e basso attorno alla mano (le gocce
                           // salgono al massimo una ventina di centimetri: il viso del primo piano resta libero), anello
      lancia(3 + 7 * k, x, y+0.03, z, 0.6 + 0.8 * k, 1.5, 0, 0, 0.035 + 0.01 * k);
      spawnFoam(x, z, 0.16 + 0.12 * k, 0.65); break;
    case 'parata': {       // dove la mano tocca la palla. In alto poche gocce fini che la seguono (v1.85): prima nascevano a 40 cm, davanti al viso
      const alto = clamp((y - 0.25) / 0.35, 0, 1);
      lancia((4 + 8 * k) * (1 - 0.6 * alto), x, y, z, (1.2 + 1.2 * k) * (1 - 0.6 * alto), 1.0 - 0.5 * alto, dx * alto, dz * alto, 0.04 - 0.01 * alto);
      if (alto < 1) spawnFoam(x, z, (0.25 + 0.15 * k) * (1 - 0.5 * alto), 0.8); break; }
    case 'palla': {        // impatto della palla: più forte arriva, più acqua; radente = spruzzo allungato in avanti e basso
      const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      if (radente) lancia(3 + 11 * k, x, 0.03, z, 0.6 + 1.2 * k, 0.35, ux * (1.5 + 3 * k), uz * (1.5 + 3 * k), 0.035 + 0.015 * k);
      else lancia(3 + 9 * k, x, 0.03, z, 1.0 + 2.0 * k, 0.8, 0, 0, 0.04);
      const nf = Math.min(6, 2 + Math.round(4 * k));
      for (let i = 0; i < nf; i++) { const s = radente ? i / nf * 0.9 : 0; spawnFoam(x - ux * s + (rndGrafica() - 0.5) * 0.25, z - uz * s + (rndGrafica() - 0.5) * 0.25, 0.12 + 0.12 * k, 0.5 + 0.3 * k); }
      break; }
    default: break;
  }
}
