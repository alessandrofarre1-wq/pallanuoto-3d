// Scelta dell’ambientazione a gioco fermo. Le tipologie originali usano i dintorni sul mare
// o una delle sale generiche. Gli impianti italiani hanno architettura propria; in mare
// il bordo vasca diventa un pontile e il fondale si vede attraverso l’acqua.
import { arena, acqua, dintorni, fondaleMarino, luceCielo, PX, PZ, renderer, scene, sun } from './scena.js';
import { impostaParetiRiflesse } from './superficie.js';
import { PARETE_BIANCHI } from './bianchi.js';
import { VETRATA_MONUMENTALE as VETRATA } from './monumentale.js';
import { TESTATE_SCANDONE } from './scandone.js';
import { creaDintorni } from './dintorni.js';
import { creaPiscinaItaliana, COSTRUISCI_PISCINA } from './piscine-italiane.js';
import { creaSala } from './impianti-sale.js';
import { rigeneraAmbiente, TONI_MARE } from './illuminazione.js';
import { TAVOLOZZA_CARTELLONI } from './arena.js';
import { tempoAcqua } from './sottacqua.js';
import { IMPIANTO_PREDEFINITO, impiantoValido } from '../dati/impianti.js';

// Colori in esadecimale, toni della luce riflessa come in illuminazione.js (testo nel programma), acqua in valori lineari.
const MARE=Object.freeze({
  cielo:[0xd9f3ff,0x16465b,1.4], sole:[0xfff3dc,2.8], riempimento:[0xb6ddf2,0.57], ambiente:0.54, esposizione:1.0,
  nebbia:[0xcfe6f5,90,520], sfondo:0xcfe6f5, toni:TONI_MARE,
  acqua:{orizzonte:[0.72,0.86,0.94],zenit:[0.18,0.42,0.68],sole:[1.0,0.94,0.79]},
  sedute:[0x3e718c,0x68a6ab,0x59899e], cartelloni:TAVOLOZZA_CARTELLONI,
});
const TIPI=Object.freeze({
  mare:MARE,
  // Tramonto: sole basso e caldo, cielo viola, riflessi arancio sull'acqua, foschia blu.
  sera:Object.freeze({ ...MARE,
    cielo:[0x8a93d6,0x1c2a3c,1.0], sole:[0xffd9b0,2.4], riempimento:[0xff9e6a,0.38], ambiente:0.45,
    nebbia:[0x3a3f66,90,520], sfondo:0x2a2f52,
    toni:Object.freeze({ acquaBassa:'0.04,0.18,0.24', bordo:'0.62,0.60,0.62', orizzonte:'1.05,0.72,0.55', zenit:'0.12,0.16,0.36',
      tribuna:'0.10,0.12,0.20', alone:'1.1,0.85,0.6' }),
    acqua:{orizzonte:[0.95,0.60,0.44],zenit:[0.10,0.13,0.30],sole:[0.95,0.72,0.52]},
  }),
  // Palazzetto: luce bianca e diffusa dalle lampade del soffitto, pareti chiare, seggiolini arancio.
  palazzetto:Object.freeze({
    cielo:[0xf4f6ff,0x3d5560,1.3], sole:[0xffffff,2.1], riempimento:[0xe6eef5,0.6], ambiente:0.5, esposizione:1.0,
    nebbia:[0xc9ced2,200,600], sfondo:0xc9ced2,
    toni:Object.freeze({ acquaBassa:'0.05,0.25,0.30', bordo:'0.80,0.80,0.78', orizzonte:'0.92,0.92,0.90', zenit:'0.62,0.66,0.72',
      tribuna:'0.42,0.30,0.20', alone:'0.7,0.7,0.72' }),
    acqua:{orizzonte:[0.80,0.83,0.84],zenit:[0.52,0.56,0.62],sole:[0.95,0.97,1.0]},
    sedute:[0xd9822b,0xf0b33a,0xe39a2f],
    cartelloni:Object.freeze({ scuro:['#8e1b22','#b3262c'], chiaro:['#f2f2ee','#d9dcdc'], onde:['#e0464b','#f07a5a','#ffd0b0'],
      testo:'#fff6ee', testoChiaro:'#8e1b22', filo:'#f4d7c4', fuga:'#5c1016' }),
  }),
  // Grande arena: sala al buio, fari concentrati sulla vasca, tribune rosse, cartelloni a led.
  arena:Object.freeze({
    cielo:[0xb5c2ea,0x0c1420,0.75], sole:[0xfff8ee,3.0], riempimento:[0x8fa6ff,0.32], ambiente:0.38, esposizione:1.02,
    nebbia:[0x07090f,200,600], sfondo:0x07090f,
    toni:Object.freeze({ acquaBassa:'0.03,0.16,0.22', bordo:'0.55,0.56,0.60', orizzonte:'0.30,0.30,0.38', zenit:'0.05,0.06,0.10',
      tribuna:'0.20,0.05,0.08', alone:'1.6,1.5,1.4' }),
    acqua:{orizzonte:[0.30,0.32,0.42],zenit:[0.05,0.06,0.10],sole:[1.1,1.1,1.15]},
    sedute:[0x8c1c2c,0xb3263a,0x9e2232],
    cartelloni:Object.freeze({ scuro:['#05070d','#0b1424'], chiaro:['#0b1424','#05070d'], onde:['#1fd2ff','#3a7bff','#b04cff'],
      testo:'#e9fbff', testoChiaro:'#7fe8ff', filo:'#1fd2ff', fuga:'#000000' }),
  }),
  // Stadio del nuoto: all'aperto come il mare ma in città, tribune blu e bianche, cielo più chiaro.
  stadio:Object.freeze({ ...MARE,
    cielo:[0xdcf0ff,0x3a4f4f,1.35], sole:[0xfff5e0,2.8],
    toni:Object.freeze({ ...TONI_MARE, tribuna:'0.20,0.26,0.36' }),
    sedute:[0x2357a8,0xdfe6ee,0x2f6cc4],
    cartelloni:Object.freeze({ scuro:['#123a7a','#1d55a8'], chiaro:['#f5c518','#e0a800'], onde:['#4a86d8','#8ab6ee','#ffe27a'],
      testo:'#ffffff', testoChiaro:'#123a7a', filo:'#ffe27a', fuga:'#0a2450' }),
  }),
  // Piscina storica: luce calda dai finestroni e dal lucernario, pietra chiara, seggiolini verdi e legno.
  storica:Object.freeze({
    cielo:[0xfff0d8,0x4c4636,1.3], sole:[0xffefd2,2.3], riempimento:[0xffdcae,0.5], ambiente:0.5, esposizione:1.0,
    nebbia:[0xd8ccb4,200,600], sfondo:0xd8ccb4,
    toni:Object.freeze({ acquaBassa:'0.05,0.24,0.27', bordo:'0.84,0.80,0.70', orizzonte:'0.98,0.92,0.80', zenit:'0.78,0.72,0.62',
      tribuna:'0.22,0.30,0.22', alone:'1.2,1.0,0.75' }),
    acqua:{orizzonte:[0.93,0.88,0.78],zenit:[0.70,0.66,0.58],sole:[1.0,0.92,0.78]},
    sedute:[0x2f6b4f,0x8a5a32,0x3c7d5d],
    cartelloni:Object.freeze({ scuro:['#1f4a37','#2c6149'], chiaro:['#efe6cf','#ddd0b0'], onde:['#4f8a67','#9cbf8a','#e9d9a6'],
      testo:'#f4ecd6', testoChiaro:'#1f4a37', filo:'#d8c48e', fuga:'#12291f' }),
  }),
});

export const GRAFICA_IMPIANTI=Object.freeze({
  ...TIPI,
  'foro-italico':{...TIPI.storica, cielo:[0xf6f5eb,0x645f52,1.42], sole:[0xfffcf3,2.38], sedute:[0x9b9f99,0xb9bcb4,0xa7a69d]},
  'stadio-roma':{...TIPI.stadio, sedute:[0x6498bd,0x3072ad,0xd6e0e5]},
  bianchi:{...TIPI.palazzetto, sedute:[0x953839,0xb64d47,0x8e3233]},
  monumentale:{...TIPI.palazzetto, cielo:[0xf6f7ee,0x495c58,1.35], sole:[0xfffcf1,2.18], sedute:[0xe6e5dc,0xcacfc7,0xf5f2e7]},
  scandone:{...TIPI.palazzetto, sedute:[0x1684b8,0x4288ad,0xcddbe3]},
  sciorba:{...TIPI.stadio, sedute:[0x5b8598,0x4c718d,0x88afba]},
  sella:{...MARE, acqua:{...MARE.acqua, orizzonte:[0.65,0.85,0.88]}, sedute:[0x718c9c,0x427493,0xc7d7da]},
  'su-siccu':{...MARE, sedute:[0xac4945,0x334f79,0xc6ceca]},
});

const paretiRiflesse={
  monumentale:{asse:2, piano:VETRATA.z, centro:(VETRATA.xMin+VETRATA.xMax)/2, semilato:(VETRATA.xMax-VETRATA.xMin)/2,
    ripetizioni:VETRATA.ripetizioni, base:VETRATA.yMin, gronda:VETRATA.yMax, colmo:VETRATA.yMax,
    negativa:VETRATA.zona, positiva:VETRATA.zona},
  bianchi:{asse:2, piano:PARETE_BIANCHI.piano, centro:PARETE_BIANCHI.centro, semilato:PARETE_BIANCHI.mezzaLarghezza,
    base:PARETE_BIANCHI.base, gronda:PARETE_BIANCHI.colmo, colmo:PARETE_BIANCHI.colmo, positiva:PARETE_BIANCHI.rettangolo},
  scandone:{asse:1, piano:TESTATE_SCANDONE.est.x, centro:0, semilato:TESTATE_SCANDONE.mezzaLarghezza,
    base:TESTATE_SCANDONE.base, gronda:TESTATE_SCANDONE.gronda, colmo:TESTATE_SCANDONE.colmo,
    negativa:TESTATE_SCANDONE.ovest.rettangolo, positiva:TESTATE_SCANDONE.est.rettangolo},
};
let attuale=IMPIANTO_PREDEFINITO, oggetto=dintorni;
export const impiantoAttuale=()=>attuale;

function libera(m){
  if(m===dintorni) return;   // i dintorni del mare costruiti all'avvio restano pronti per tornare
  m.geometry.dispose(); m.material.map?.dispose(); m.material.userData.mappaVicina?.dispose(); m.material.dispose();
}
const vec=(u,[x,y,z])=>u.value.set(x,y,z);

export function impostaImpianto(id){
  id=impiantoValido(id)?id:IMPIANTO_PREDEFINITO;
  if(id===attuale) return attuale;
  const g=GRAFICA_IMPIANTI[id];
  scene.remove(oggetto); libera(oggetto);
  if(id==='mare'){ oggetto=dintorni; scene.add(dintorni); }
  else if(Object.hasOwn(COSTRUISCI_PISCINA,id)) oggetto=creaPiscinaItaliana(scene,id,PX,PZ,tempoAcqua);
  else oggetto=id==='sera'?creaDintorni(scene,PX,PZ,tempoAcqua,{sera:true}):creaSala(scene,id,PX,PZ,tempoAcqua);
  const inVasca=id!=='sella';
  scene.userData.campoInMare=!inVasca;
  scene.userData.soloTribunaLunga=id==='foro-italico'||id==='bianchi';
  const disposizione=id==='scandone'||id==='monumentale'?'due-lati':scene.userData.soloTribunaLunga?id:'normale';
  scene.userData.disposizioneTribune=disposizione;
  fondaleMarino(!inVasca);
  scene.getObjectByName('Pareti della vasca').visible=inVasca;
  arena.userData.mostraStruttura(Object.hasOwn(COSTRUISCI_PISCINA,id),!inVasca,disposizione);
  luceCielo.color.setHex(g.cielo[0]); luceCielo.groundColor.setHex(g.cielo[1]); luceCielo.intensity=g.cielo[2];
  sun.color.setHex(g.sole[0]); sun.intensity=g.sole[1];
  const r=scene.userData.riempimento; if(r){ r.color.setHex(g.riempimento[0]); r.intensity=g.riempimento[1]; }
  scene.environmentIntensity=g.ambiente; renderer.toneMappingExposure=g.esposizione;
  scene.fog.color.setHex(g.nebbia[0]); scene.fog.near=g.nebbia[1]; scene.fog.far=g.nebbia[2];
  renderer.setClearColor(g.sfondo,1);
  rigeneraAmbiente(renderer,scene,g.toni,id);
  const u=acqua.material.uniforms;
  impostaParetiRiflesse(u,oggetto.material.map,paretiRiflesse[id]);
  vec(u.uCieloOrizzonte,g.acqua.orizzonte); vec(u.uCieloZenit,g.acqua.zenit); vec(u.uLuceSole,g.acqua.sole);
  arena.userData.tingiSedute?.(g.sedute); arena.userData.dipingiCartelloni?.(g.cartelloni);
  attuale=id;
  return attuale;
}
