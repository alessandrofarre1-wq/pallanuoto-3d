// Ridimensiona l'illustrazione approvata da Ale; nessuna generazione o servizio esterno.
import { chromium } from 'playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const base=new URL('../',import.meta.url);
const sorgente=await readFile(new URL('dati-sorgente/icone/waterpolo7-approvata.png',base));
const src='data:image/png;base64,'+sorgente.toString('base64');
await mkdir(new URL('public/pwa/',base),{recursive:true});
const browser=await chromium.launch();
try{
  const page=await browser.newPage({deviceScaleFactor:1});
  async function salva(name,size,adattiva=false){
    const png=await page.evaluate(async({src,size,adattiva})=>{
      const img=new Image();img.src=src;await img.decode();
      const c=document.createElement('canvas');c.width=c.height=size;
      const x=c.getContext('2d',{alpha:false});
      x.fillStyle='#07131d';x.fillRect(0,0,size,size);
      if(adattiva){
        // Titolo, volto e pallone nella zona sicura Android (cerchio di raggio 40%).
        // L'inquadratura originale è conservata: nessuna deformazione o ritaglio del titolo.
        x.save();x.beginPath();x.arc(size/2,size/2,size*.395,0,Math.PI*2);x.clip();
        x.drawImage(img,size*.16,size*.16,size*.68,size*.68);x.restore();
      }else x.drawImage(img,0,0,size,size);
      return c.toDataURL('image/png').split(',')[1];
    },{src,size,adattiva});
    await writeFile(new URL('public/pwa/'+name,base),Buffer.from(png,'base64'));
  }
  for(const size of [32,192,512])await salva(`waterpolo7-${size}.png`,size);
  await salva('waterpolo7-apple-180.png',180);
  await salva('waterpolo7-maskable-512.png',512,true);
}finally{await browser.close();}
