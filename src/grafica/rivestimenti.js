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

export function materialePallone() {
  const w = 1024, h = 512, texel = new Uint8Array(w * h * 4);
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
      // Giallo limone e carminio: anche il colore medio dei pannelli lontani
      // resta caldo contro la vasca. La grana della gomma modula entrambi.
      const fascia = Math.abs(u) < Math.PI / 12;
      const luce = (0.95 + 0.05 * grano) * bordo;
      const k = ((h - 1 - j) * w + i) * 4;
      texel[k] = (fascia ? 210 : 255) * luce + 69 * (1 - bordo);
      texel[k + 1] = (fascia ? 29 : 240) * luce + 35 * (1 - bordo);
      texel[k + 2] = (fascia ? 78 : 27) * luce + 45 * (1 - bordo);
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
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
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
