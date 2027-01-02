// IL CORPO LEGGERO DI CHI È IN CAMPO, PER LA VISTA LARGA (v2.96). Ale, 1/1, dopo il conto dei triangoli (testa 53%, mani 15%, gambe 14%):
// «la testa la riduci però attento ai replay in cui la definizione deve essere alta. Per le gambe [...] le puoi alleggerire nella grafica».
// Stessi punti, ossa, trame ed espressioni del modello completo: cambia solo la lista dei triangoli, e solo per testa, mani e gambe. Braccia e
// busto restano come sono (lì lavora la pelle attaccata alle ossa della v2.85), e anche l'interno della bocca: alleggerito spunta dalla guancia,
// tolto lascia un buco fra le labbra. Le ossa e le pose non c'entrano: le gambe si muovono come prima. Il gioco usa questa lista quando il
// giocatore è piccolo sullo schermo (src/grafica/dettaglio-giocatori.js); nei replay, negli highlights e da vicino torna il modello completo.
//   npm run campo-leggero      riscrive src/grafica/modelli/campo-indici.json (da rifare se cambia pallanuotista.glb; lo controlla npm run leggeri)
//
// v2.98, LA LISTA CORTA PER CHI È LONTANO: una lista ancora più corta per chi ha la testa più bassa di 15 puntini, dove un errore di un centimetro
// e mezzo è meno di un puntino. Qui si alleggerisce tutto il corpo insieme, braccia e busto compresi (lì la pelle attaccata alle ossa è già
// saltata, v2.97), e l'interno della bocca a parte. Per ora la usa solo la prova dei tempi (src/prova-tempi.js): diventa il modo normale solo se
// sul telefono di Ale fa guadagnare tempo. Lo stesso comando riscrive anche src/grafica/modelli/lontano-indici.json (lo controlla npm run prova-tempi).
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';

// resta: quanta parte dei triangoli si vuole tenere; errore: di quanto può spostarsi la superficie (frazione della grandezza del modello:
// 0,004 = 8 mm su 1,9 m), e lì ci si ferma anche se i triangoli sono di più; trama: quanto contano disegno e luce nella scelta (viso e cuffia sì,
// le gambe sott'acqua quasi no)
export const PARTI_CAMPO=Object.freeze({ testa:{resta:.22,errore:.004,trama:1}, mani:{resta:.40,errore:.006,trama:1}, gambe:{resta:.50,errore:.008,trama:.15} });
export const parteDelCorpo=nome=>/thigh|calf|foot|ball|toe/i.test(nome)?'gambe':/hand|thumb|index|middle|ring|pinky/i.test(nome)?'mani':/upperarm|lowerarm|clavicle/i.test(nome)?'braccia':/head|neck/i.test(nome)?'testa':'busto';
// errore e trama come sopra; bocca: l'errore concesso all'interno della bocca, che da lontano è meno di due puntini
export const LISTA_LONTANO=Object.freeze({ resta:.08, errore:.008, trama:.1, bocca:.03 });
const MODELLO=new URL('../src/grafica/modelli/pallanuotista.glb',import.meta.url), USCITA=new URL('../src/grafica/modelli/campo-indici.json',import.meta.url);
const USCITA_LONTANO=new URL('../src/grafica/modelli/lontano-indici.json',import.meta.url);

export async function costruisciListaLontano(){
  await MeshoptSimplifier.ready;
  const doc=await new NodeIO().read(fileURLToPath(MODELLO));
  const primitive=doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives());
  if(primitive.length!==1) throw new Error('Il modello deve avere una sola primitiva');
  const p=primitive[0],pos=p.getAttribute('POSITION').getArray(),n=p.getAttribute('POSITION').getCount(),original=new Uint32Array(p.getIndices().getArray());
  const uv=p.getAttribute('TEXCOORD_0').getArray(),nor=p.getAttribute('NORMAL').getArray(),bocca=p.getAttribute('_BOCCA')?.getArray();
  const attributi=new Float32Array(5*n);
  for(let v=0;v<n;v++){attributi[5*v]=uv[2*v];attributi[5*v+1]=uv[2*v+1];attributi[5*v+2]=nor[3*v];attributi[5*v+3]=nor[3*v+1];attributi[5*v+4]=nor[3*v+2];}
  const corpo=[],dentro=[];
  for(let t=0;t<original.length;t+=3){
    const a=original[t],b=original[t+1],c=original[t+2];
    (bocca&&bocca[a]>=.5&&bocca[b]>=.5&&bocca[c]>=.5?dentro:corpo).push(a,b,c);
  }
  const {resta,errore,trama}=LISTA_LONTANO,pesi=[trama,trama,.5*trama,.5*trama,.5*trama];
  // il bordo (il contorno della bocca) resta fermo: nessuna fessura fra le labbra e l'interno
  const riduci=(lista,e)=>lista.length?MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(lista),pos,3,attributi,5,pesi,null,Math.floor(lista.length/3*resta)*3,e,['LockBorder']):[new Uint32Array(0),0];
  const [fuori,eFuori]=riduci(corpo,errore),[interno,eInterno]=riduci(dentro,LISTA_LONTANO.bocca);
  const indici=[...fuori,...interno],sorgente=await fs.readFile(MODELLO);
  return {sha256:createHash('sha256').update(sorgente).digest('hex'),vertici:n,triangoliOriginali:original.length/3,triangoli:indici.length/3,puntiUsati:new Set(indici).size,
    corpo:{prima:corpo.length/3,dopo:fuori.length/3,errore:+eFuori.toFixed(5)},bocca:{prima:dentro.length/3,dopo:interno.length/3,errore:+eInterno.toFixed(5)},indici};
}

export async function costruisciCampoLeggero(){
  await MeshoptSimplifier.ready;
  const doc=await new NodeIO().read(fileURLToPath(MODELLO));
  const primitive=doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives());
  if(primitive.length!==1) throw new Error('Il modello deve avere una sola primitiva');
  const p=primitive[0],pos=p.getAttribute('POSITION').getArray(),n=p.getAttribute('POSITION').getCount(),original=new Uint32Array(p.getIndices().getArray());
  const ossa=doc.getRoot().listSkins()[0].listJoints().map(j=>j.getName()),J=p.getAttribute('JOINTS_0').getArray(),W=p.getAttribute('WEIGHTS_0').getArray();
  const uv=p.getAttribute('TEXCOORD_0').getArray(),nor=p.getAttribute('NORMAL').getArray(),bocca=p.getAttribute('_BOCCA')?.getArray();
  // ogni punto sta con l'osso che lo tira di più
  const di=new Array(n);
  for(let v=0;v<n;v++){let k=0;for(let i=1;i<4;i++)if(W[4*v+i]>W[4*v+k])k=i;di[v]=parteDelCorpo(ossa[J[4*v+k]]);}
  // trama e normali contano nella scelta dei triangoli: viso, cuffia e costume restano al loro posto
  const attributi=new Float32Array(5*n);
  for(let v=0;v<n;v++){attributi[5*v]=uv[2*v];attributi[5*v+1]=uv[2*v+1];attributi[5*v+2]=nor[3*v];attributi[5*v+3]=nor[3*v+1];attributi[5*v+4]=nor[3*v+2];}
  const gruppi={},fermi=[];
  for(let t=0;t<original.length;t+=3){
    const a=original[t],b=original[t+1],c=original[t+2],q=di[a]===di[b]&&di[b]===di[c]?di[a]:null;
    const inBocca=bocca&&bocca[a]>=.5&&bocca[b]>=.5&&bocca[c]>=.5;
    if(q&&PARTI_CAMPO[q]&&!inBocca)(gruppi[q]||(gruppi[q]=[])).push(a,b,c);else fermi.push(a,b,c);
  }
  const indici=[...fermi],parti={};let peggiore=0;
  for(const [nome,{resta,errore,trama}] of Object.entries(PARTI_CAMPO)){
    const prima=new Uint32Array(gruppi[nome]),bersaglio=Math.floor(prima.length/3*resta)*3;
    // il bordo della parte (collo, polso, anca, contorno della bocca) resta fermo: nessuna fessura con il resto del corpo
    const [dopo,e]=MeshoptSimplifier.simplifyWithAttributes(prima,pos,3,attributi,5,[trama,trama,.5*trama,.5*trama,.5*trama],null,bersaglio,errore,['LockBorder']);
    parti[nome]={prima:prima.length/3,dopo:dopo.length/3,errore:+e.toFixed(5)};peggiore=Math.max(peggiore,e);
    for(const i of dopo)indici.push(i);
  }
  const sorgente=await fs.readFile(MODELLO);
  return {sha256:createHash('sha256').update(sorgente).digest('hex'),vertici:n,triangoliOriginali:original.length/3,triangoli:indici.length/3,puntiUsati:new Set(indici).size,
    fermi:fermi.length/3,errore:+peggiore.toFixed(5),parti,indici};
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const out=await costruisciCampoLeggero();
  if(!process.argv.includes('--prova')) await fs.writeFile(USCITA,JSON.stringify(out)+'\n');
  console.log(JSON.stringify({...out,indici:undefined}));
  const lontano=await costruisciListaLontano();
  if(!process.argv.includes('--prova')) await fs.writeFile(USCITA_LONTANO,JSON.stringify(lontano)+'\n');
  console.log(JSON.stringify({...lontano,indici:undefined}));
}
