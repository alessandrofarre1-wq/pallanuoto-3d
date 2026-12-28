// Costruisce i mip delle zone tingibili a partire dai quattro PNG originali.
// Un canale da 256² per abito, nel medesimo ordine di materiale-pubblico.js.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';

const cartella=new URL('../public/modelli/folla3d/',import.meta.url),lato=256;
const modelli=[['tank_top',0x0ab2a1],['hawaiian_shirt',0x2188c4],['coral_tee',0xd85446],['kid_jersey',0xe4b217]];
const maschere=Buffer.alloc(lato*lato*4),io=new NodeIO();
const lineare=Array.from({length:256},(_,v)=>v/255<=.04045?v/255/12.92:((v/255+.055)/1.055)**2.4);
function smooth(a,b,v){
  const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u);
}
for(const [canale,[nome,pigmento]] of modelli.entries()){
  const doc=await io.read(fileURLToPath(new URL(nome+'.glb',cartella)));
  const imm=doc.getRoot().listTextures()[0].getImage();
  const {data,info:{width,height}}=await sharp(imm).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  if(width%lato || height%lato)throw Error('Dimensione atlante tifoso '+nome);
  const scalaX=width/lato,scalaY=height/lato,copertura=new Float32Array(lato*lato);
  const base=[pigmento>>16,(pigmento>>8)&255,pigmento&255].map(v=>lineare[v]),max=Math.max(...base);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=3*(y*width+x),r=lineare[data[i]],g=lineare[data[i+1]],b=lineare[data[i+2]];
    const luce=Math.max(.015,r,g,b);
    // Nella camicia a fiori il fondo va dal blu al turchese chiaro. I fiori
    // arancio e bianchi, i bottoni e il cordone scuro rimangono nel disegno.
    const distanza=Math.hypot(r/luce-base[0]/max,g/luce-base[1]/max,b/luce-base[2]/max);
    const tinta=nome==='hawaiian_shirt'?smooth(.12,.43,(Math.min(g,b)-r)/luce):1-smooth(.09,.24,distanza);
    copertura[Math.floor(y/scalaY)*lato+Math.floor(x/scalaX)]+=tinta;
  }
  for(let i=0;i<copertura.length;i++)maschere[4*i+canale]=Math.round(255*copertura[i]/(scalaX*scalaY));
}
await writeFile(new URL('tessuti-tifo.rgba',cartella),maschere);
