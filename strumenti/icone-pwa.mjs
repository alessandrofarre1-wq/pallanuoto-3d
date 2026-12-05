// Rasterizza l'icona SVG già in uso con Playwright, già dipendenza del progetto.
import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
const base=new URL('../',import.meta.url),svg=await readFile(new URL('src/immagini/icona-flusso.svg',base),'utf8');
await mkdir(new URL('public/pwa/',base),{recursive:true});
const browser=await chromium.launch();
try{
  const page=await browser.newPage({deviceScaleFactor:1});
  async function salva(name,size,content){
    await page.setViewportSize({width:size,height:size});
    await page.setContent('<style>html,body{margin:0;width:100%;height:100%;background:#07131d}svg{display:block;width:100%;height:100%}</style>'+content);
    await page.screenshot({path:new URL('public/pwa/'+name,base).pathname});
  }
  for(const size of [180,192,512])await salva(size===180?'apple-touch-icon.png':`icona-${size}.png`,size,svg);
  // Il simbolo resta nella zona sicura circolare delle icone adattive Android.
  const interno=svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
  await salva('icona-maskable-512.png',512,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#07131d"/><svg x="92" y="92" width="328" height="328" viewBox="0 0 160 160">${interno}</svg></svg>`);
}finally{await browser.close();}
