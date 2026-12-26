// Prepara il capo Fal già usato in panchina nella posa di legatura del
// pallanuotista. In gioco tessuto e corpo condividono lo stesso scheletro.
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { copyToDocument, weld } from '@gltf-transform/functions';
import { Vector3, Quaternion, Matrix4 } from 'three';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
import { aggiungiVesti } from './veste-sul-giocatore.mjs';

const file = nome => fileURLToPath(new URL('../' + nome, import.meta.url));
const io = new NodeIO();
const corpo = await io.read(file('src/grafica/modelli/pallanuotista.glb'));
const stoffa = await io.read(file('dati-sorgente/modelli/stoffa-accappatoio.glb'));
const uscita = new Document(), buffer = uscita.createBuffer();
const scena = uscita.createScene('Accappatoio di rappresentanza');
const access = (tipo, array) => uscita.createAccessor().setType(tipo).setArray(array).setBuffer(buffer);
const modello = corpo.getRoot().listMeshes()[0].listPrimitives()[0];
const P = modello.getAttribute('POSITION').getArray(), N = modello.getAttribute('NORMAL').getArray();
const skin = corpo.getRoot().listSkins()[0], ossa = skin.listJoints();
const giunture = Object.fromEntries(ossa.map(o => {
  const luogo = new Vector3(), rotazione = new Quaternion();
  new Matrix4().fromArray(o.getWorldMatrix()).decompose(luogo, rotazione, new Vector3());
  return [o.getName(), { luogo, rotazione }];
}));
await aggiungiVesti({ stoffa, pose: [{ P, N, giunture, seduto: false }], documento: uscita, scena, access,
  nomi: [], corpo: { pos: P, indici: Array.from(modello.getIndices().getArray()) } });
const copiati = copyToDocument(uscita, corpo, [skin]), nuovaSkin = copiati.get(skin);
for (const osso of ossa) if (!ossa.includes(osso.getParentNode())) scena.addChild(copiati.get(osso));

// Sui risvolti e sulle maniche riprendiamo la legatura del punto più vicino
// del corpo in posa a T. Le due falde seguono entrambe le cosce al centro.
const indici = modello.getAttribute('JOINTS_0'), pesi = modello.getAttribute('WEIGHTS_0');
const indiceOsso = nome => ossa.findIndex(o => o.getName() === nome);
const vertici = Array.from({ length: P.length / 3 }, (_, i) => ({
  x: P[3*i], y: P[3*i+1], z: P[3*i+2], giunti: indici.getElement(i, []), pesi: pesi.getElement(i, []),
}));
const cache = new Map(), limita = n => Math.max(0, Math.min(1, n));
function legatura(x, y, z) {
  const chiave = [x,y,z].map(n => Math.round(n*1e5)).join('/');
  if (cache.has(chiave)) return cache.get(chiave);
  const totale = new Map();
  function somma(i,p) { if (p>0) totale.set(i, (totale.get(i) || 0) + p); }
  if (y < giunture.pelvis.luogo.y+.04) {
    const sx = limita(.5+x/.22), gonna = limita((giunture.pelvis.luogo.y+.04-y)/.20);
    somma(indiceOsso('pelvis'), 1-gonna);
    somma(indiceOsso('thigh_l'), gonna*sx);
    somma(indiceOsso('thigh_r'), gonna*(1-sx));
  } else {
    const vicini = [];
    for (const v of vertici) {
      const d = (v.x-x)**2 + (v.y-y)**2 + (v.z-z)**2;
      if (vicini.length===4 && d>=vicini[3].d) continue;
      vicini.push({v,d}); vicini.sort((a,b) => a.d-b.d); if (vicini.length>4) vicini.pop();
    }
    for (const {v,d} of vicini) for (let k=0;k<4;k++) somma(v.giunti[k], v.pesi[k]/Math.max(.00002,d));
  }
  const principali = [...totale].sort((a,b) => b[1]-a[1]).slice(0,4);
  const peso = principali.reduce((s,p) => s+p[1],0);
  const out = principali.map(([i,w]) => [i,w/peso]);
  cache.set(chiave,out); return out;
}
for (const node of scena.listChildren().filter(n => n.getMesh())) {
  const primitive = node.getMesh().listPrimitives()[0], pos = primitive.getAttribute('POSITION');
  const js = new Uint16Array(pos.getCount()*4), ws = new Float32Array(js.length);
  const asseManica = pos.getArray();
  for(let i=0;i<pos.getCount();i++){
    const x=asseManica[3*i], lato=x<0?'r':'l';
    const gomito=giunture['lowerarm_'+lato].luogo.x;
    const polso=giunture['hand_'+lato].luogo.x;
    const u=limita((x-gomito)/(polso-gomito));
    // Il tessuto segue l'avambraccio. Il centro del risvolto arretra di
    // cinque centimetri al polso e si raccorda alla manica fino al gomito.
    asseManica[3*i]-=Math.sign(x)*.052*u*u*(3-2*u);
  }
  for (let i=0;i<pos.getCount();i++) {
    for (const [k,[osso,peso]] of legatura(...pos.getElement(i,[])).entries()) {
      js[4*i+k]=osso; ws[4*i+k]=peso;
    }
  }
  primitive.setAttribute('_TESSUTO',null).setAttribute('JOINTS_0',access('VEC4',js)).setAttribute('WEIGHTS_0',access('VEC4',ws));
  node.setSkin(nuovaSkin);
}
for (const tex of uscita.getRoot().listTextures()) {
  const png = await sharp(tex.getImage()).resize({width:384,height:384,fit:'inside',withoutEnlargement:true}).png().toBuffer();
  tex.setImage(png).setMimeType('image/png');
}
await uscita.transform(weld());
// La seconda distanza mantiene gli stessi UV di trama e cuciture del primo piano.
await MeshoptSimplifier.ready;
const vicino = scena.listChildren().find(n=>n.getName()==='veste_vicina').getMesh().listPrimitives()[0];
const posizioni = vicino.getAttribute('POSITION').getArray();
const [semplificati] = MeshoptSimplifier.simplify(new Uint32Array(vicino.getIndices().getArray()),
  posizioni, 3, 780*3, .075, ['Permissive']);
const medio = vicino.clone().setIndices(access('SCALAR',Uint16Array.from(semplificati)));
scena.addChild(uscita.createNode('veste_media').setSkin(nuovaSkin).setMesh(uscita.createMesh('veste_media').addPrimitive(medio)));
for (const a of uscita.getRoot().listAccessors()) a.setBuffer(buffer);
for (const b of uscita.getRoot().listBuffers()) if (b!==buffer) b.dispose();
await io.write(file('public/modelli/accappatoio-pregara.glb'), uscita);
