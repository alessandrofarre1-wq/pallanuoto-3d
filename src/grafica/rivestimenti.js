// Dettagli dei materiali di gioco. Le due superfici sfruttano la stessa lettura
// della mappa colore anche quando si vedono da vicino.
import * as THREE from 'three';
import { sottAcqua } from './sottacqua.js';

export function tileDraw(base, fuga) {
  return (ctx, width, height) => {
    ctx.fillStyle = fuga;
    ctx.fillRect(0, 0, width, height);
    const lato = 32;
    for (let y = 0; y < height; y += lato) {
      for (let x = 0; x < width; x += lato) {
        ctx.fillStyle = base;
        ctx.fillRect(x + 0.6, y + 0.6, lato - 1.2, lato - 1.2);
        // Minime differenze di cottura fra piastrelle; il disegno si ripete senza giunte.
        const cella = Math.imul(x / lato + 17, 137) ^ Math.imul(y / lato + 11, 199);
        const riflesso = ((cella ^ (cella >>> 4)) & 15) / 140;
        ctx.fillStyle = `rgba(246,250,247,${riflesso})`;
        ctx.fillRect(x + 1, y + 1, lato - 2, lato - 2);
        ctx.fillStyle = 'rgba(255,255,255,.16)';
        ctx.fillRect(x + 0.6, y + 0.6, lato - 1.2, 0.7);
      }
    }
  };
}

export function materialeFondo(mappa, fineRighe) {
  const mat = new THREE.MeshBasicMaterial({ map: mappa });
  mat.onBeforeCompile = shader => {
    // Smalto scuro sulla ceramica, così la fuga e la luce dell'acqua attraversano
    // anche la T. La riga misura 28 cm e termina a due metri dalla parete.
    shader.uniforms.uFineRighe = { value: fineRighe };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFineRighe;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 vasca = vPosAcqua.xz;
        float lungo = abs(vasca.x) - uFineRighe;
        float traverso = abs(mod(vasca.y + 1.25, 2.5) - 1.25);
        float linea = max(lungo, traverso - 0.14);
        float testata = max(abs(lungo + 0.14) - 0.14, traverso - 0.5);
        float bordo = max(min(linea, testata), abs(vasca.y) - 11.25);
        float pixel = max(fwidth(bordo) * 0.5, 0.001);
        float smalto = 1.0 - smoothstep(-pixel, pixel, bordo);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.18, 0.29, 0.36), smalto);`);
  };
  return sottAcqua(mat, { luci: '0.3', chiave: 'fondoCeramico' });
}

// Timbro del pannello equatoriale. La copertura dell’inchiostro viene
// trasferita sulla stessa mappa della gomma una sola volta al caricamento.
function inchiostroPallone() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  // Il timbro serve come dati per la texture. Una superficie leggibile evita
  // di aspettare la coda della GPU prima di rendere interattivo il menu.
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = '900 56px Arial, sans-serif';
  g.fillText('MIKASA', 128, 83, 239);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const angolo = i * Math.PI / 5 - Math.PI / 2;
    const r = i % 2 ? 3.8 : 9;
    const x = 81 + r * Math.cos(angolo), y = 33 + r * Math.sin(angolo);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  g.font = 'bold 12px Arial, sans-serif';
  g.fillText('WP550C', 128, 126);
  g.font = '9px Arial, sans-serif';
  g.fillText('WATER POLO  ·  SIZE 5', 128, 137);
  return g.getImageData(0, 0, c.width, c.height);
}

export function materialePallone() {
  const w = 1024, h = 512, texel = new Uint8Array(w * h * 4);
  const stampa = inchiostroPallone();
  const giallo = [255, 204, 25], blu = [13, 45, 114], rosa = [251, 60, 142];
  const cosPhi = new Float64Array(w), sinPhi = new Float64Array(w);
  for (let i = 0; i < w; i++) {
    const phi = (i + 0.5) * 2 * Math.PI / w;
    cosPhi[i] = Math.cos(phi);
    sinPhi[i] = Math.sin(phi);
  }
  for (let j = 0; j < h; j++) {
    const theta = (j + 0.5) * Math.PI / h, st = Math.sin(theta), y = Math.cos(theta);
    for (let i = 0; i < w; i++) {
      const x = -cosPhi[i] * st, z = sinPhi[i] * st;
      const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
      // Sui sei lati del cubo inscritto si incrociano i 18 pannelli del concept.
      let u, v;
      if (ax >= ay && ax >= az) {
        u = Math.atan(y / ax); v = Math.atan(z / ax);
      } else if (ay >= az) {
        u = Math.atan(z / ay); v = Math.atan(x / ay);
      } else {
        u = Math.atan(x / az); v = Math.atan(y / az);
      }
      const d = Math.min(Math.PI / 4 - Math.abs(u), Math.PI / 4 - Math.abs(v), Math.abs(Math.abs(u) - Math.PI / 12));
      const bordo = THREE.MathUtils.smoothstep(d, 0.001, 0.024);
      // Granitura su coordinate sferiche 3D: stessa scala ai poli e alle giunture UV.
      const gx = x * 48, gy = y * 48, gz = z * 48;
      const dx = gx - Math.floor(gx) - 0.5, dy = gy - Math.floor(gy) - 0.5, dz = gz - Math.floor(gz) - 0.5;
      const grano = Math.max(0, 1 - 4.3 * (dx * dx + dy * dy + dz * dz));
      // Due fasce su cerchi massimi inclinati si incrociano sui fianchi.
      // Le losanghe rosa si assottigliano verso il pannello frontale.
      const distanzaFascia = .813 * ay - .582 * az;
      const fascia = Math.abs(distanzaFascia) < .153;
      const tratto = ax + .55 * distanzaFascia;
      const losanga = Math.abs(ax - .59) / .45 + Math.abs(ay - .34) / .19 < 1;
      let tinta = giallo;
      if (fascia) tinta = tratto > .62 && tratto < .81 ? rosa : blu;
      else if (losanga) tinta = rosa;
      // Una faccia polare porta la valvola sul disco rosa; l’altra è blu.
      if (ay > .871) tinta = y > 0 ? rosa : blu;
      let inchiostro = 0;
      if (y > 0 && x*x + z*z < .00024) inchiostro = .94;
      if (az > .75 && ax < .56 && ay < .315) {
        const colonna = Math.floor((.5 + (z > 0 ? x : -x) / 1.12) * stampa.width);
        const riga = Math.floor((.5 - y / .63) * stampa.height);
        inchiostro = .94 * stampa.data[(riga * stampa.width + colonna) * 4 + 3] / 255;
      }
      const luce = (.95 + .05 * grano) * (.66 + .34 * bordo);
      const k = ((h - 1 - j) * w + i) * 4;
      for (let canale = 0; canale < 3; canale++) {
        texel[k + canale] = (tinta[canale] * (1 - inchiostro) + 22 * inchiostro) * luce;
      }
      texel[k + 3] = 255 * bordo * (0.80 + 0.20 * grano);
    }
  }
  // Il canale alfa conserva l'altezza della gomma in una sola mappa RGBA;
  // i mipmap attenuano solchi e grana quando il pallone occupa pochi pixel.
  const map = new THREE.DataTexture(texel, w, h);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    map, roughness: 0.47, metalness: 0, clearcoat: 0.36, clearcoatRoughness: 0.28, envMapIntensity: 0.60
  });
  const leggibilitaPalla = { value: 0 };
  mat.userData.leggibilitaPalla = leggibilitaPalla;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uLeggibilita = leggibilitaPalla;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLeggibilita;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // A pochi pixel impunture e stampa perdono risoluzione. Privilegiamo il
        // giallo del fondo mantenendo distinti i due colori delle bande.
        float blu = smoothstep(.03, .16, diffuseColor.b - diffuseColor.r);
        float quotaVerde = diffuseColor.g / max(.03, diffuseColor.r);
        float rosa = smoothstep(.10, .52, diffuseColor.r) * (1.0 - smoothstep(.20, .57, quotaVerde));
        vec3 pigmento = mix(vec3(1.0, .97, .007), vec3(.055, .027, .41), blu);
        pigmento = mix(pigmento, vec3(1.0, .025, .25), rosa);
        diffuseColor.rgb = mix(diffuseColor.rgb, pigmento, .56 * uLeggibilita);
        float rilievoGomma = sampledDiffuseColor.a * 0.0012;
        diffuseColor.a = opacity;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Gradiente di superficie in metri (solco massimo 1,2 mm), nello spazio vista.
        vec3 dxGomma = dFdx(-vViewPosition), dyGomma = dFdy(-vViewPosition);
        vec3 rxGomma = cross(dyGomma, normal), ryGomma = cross(normal, dxGomma);
        float areaGomma = dot(dxGomma, rxGomma);
        vec3 salitaGomma = dFdx(rilievoGomma)*rxGomma + dFdy(rilievoGomma)*ryGomma;
        normal = normalize(normal - salitaGomma * sign(areaGomma) / max(abs(areaGomma), 1e-10));`);
  };
  return sottAcqua(mat, { chiave: 'gommaPalla' });
}
