import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';

const opzione=nome=>process.argv.find(s=>s.startsWith('--'+nome+'='))?.slice(nome.length+3);
const foto=opzione('foto'), archivio=opzione('riferimento');
const server=await preview({logLevel:'error',build:{outDir:archivio||'dist'},preview:{host:'127.0.0.1',port:0}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const misure=[];
try {
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.addInitScript(()=>{
    let ora=0,prossimo;
    window.requestAnimationFrame=fn=>{prossimo=fn;return 1;};
    performance.now=()=>ora;
    window.fotogramma=()=>prossimo(ora+=100);
  });
  const errore=[];
  page.on('pageerror',e=>errore.push(e.message));
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0',{waitUntil:'domcontentloaded'});
  const saltaIntro=page.locator('#aperturaSalta');
  if(await saltaIntro.isVisible())await saltaIntro.click({force:true});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  const clic=s=>page.locator(s).click({force:true});
  await clic('#vHome [data-va="squadre"]');
  await clic('#vSquadre .m-cta');
  await clic('#giocaConPregara');
  await page.waitForFunction(()=>{
    window.fotogramma();
    return window.__pallanuoto.pregara.stato()?.secondi>0;
  },null,{polling:100,timeout:90000});

  async function riprendi(formato,tipo,vista){
    const dati=await page.evaluate(({vista,foto})=>{
      const H=window.__pallanuoto, {camera,renderer}=H;
      H.vista=vista;
      window.fotogramma();
      let scena=H.ball3d;while(scena.parent)scena=scena.parent;
      const giuria=scena.getObjectByName('Giuria di gara'), punto=camera.position.clone();
      const teste=(giuria?.userData.giuria.teste||[]).map(coords=>{
        giuria.localToWorld(punto.fromArray(coords));punto.project(camera);
        return [(punto.x+1)*innerWidth/2,(1-punto.y)*innerHeight/2,punto.z];
      });
      const {calls,triangles}=renderer.info.render;
      const stato={calls,triangles,teste,larghezza:innerWidth,altezza:innerHeight,
        fase:H.pregara.stato()?.fase??H.game.state,visibile:giuria?.visible??false,livello:giuria?.userData.giuria.livello,
        triangoliGiuria:giuria?(giuria.geometry.index?.count??giuria.geometry.attributes.position.count)/3:0};
      // Legge il framebuffer con e senza la sola giuria allo stesso istante:
      // una testa proiettata dietro un arbitro non vale come visibile.
      if(giuria && vista){
        const tela=renderer.domElement,copia=document.createElement('canvas');
        copia.width=tela.width;copia.height=tela.height;
        const ctx=copia.getContext('2d',{willReadFrequently:true});
        const copiaPixel=()=>{ctx.drawImage(tela,0,0);return ctx.getImageData(0,0,tela.width,tela.height).data;};
        const pixel=copiaPixel();
        giuria.visible=false;H.__ridisegna();const sfondo=copiaPixel();
        giuria.visible=true;H.__ridisegna();
        stato.pixelTesta=teste.map(([x,y],i)=>{
          const cx=Math.round(x*tela.width/innerWidth),cy=Math.round(y*tela.height/innerHeight);
          giuria.localToWorld(punto.fromArray(giuria.userData.giuria.teste[i]));
          const r=Math.max(2,Math.round(.09*tela.height/(2*camera.position.distanceTo(punto)*Math.tan(camera.fov*Math.PI/360))));
          let distinti=0;
          for(let v=cy-r;v<=cy+r;v++)for(let u=cx-r;u<=cx+r;u++){
            const k=4*(u+v*tela.width);
            if(Math.max(Math.abs(pixel[k]-sfondo[k]),Math.abs(pixel[k+1]-sfondo[k+1]),Math.abs(pixel[k+2]-sfondo[k+2]))>14)distinti++;
          }
          return distinti;
        });
      }
      if(foto)stato.immagine=renderer.domElement.toDataURL('image/jpeg',.91).split(',')[1];
      return stato;
    },{vista,foto:!!foto});
    const {immagine,...record}=dati;misure.push({formato,tipo,...record});
    if(foto){mkdirSync(foto,{recursive:true});writeFileSync(join(foto,formato+'-'+tipo+'.jpg'),Buffer.from(immagine,'base64'));}
    assert.ok(record.calls>0&&record.calls<100&&record.triangles<150000,JSON.stringify(record));
    if(!archivio){
      assert.ok(record.visibile&&record.triangoliGiuria>0 && record.teste.length===3,'La giuria deve essere presente in '+tipo);
      for(const [x,y,z] of record.teste)
        assert.ok(x>0 && x<record.larghezza && y>0 && y<record.altezza && z>-1 && z<1,'Testa fuori inquadratura in '+tipo);
      if(tipo!=='apertura'){
        const [a,b,c]=record.teste;
        assert.ok(Math.min(Math.abs(a[0]-b[0]),Math.abs(b[0]-c[0]))>20,'I tre funzionari devono essere distinguibili nella ripresa del tavolo');
      }
    }
  }
  const dispositivi=[['telefono',{width:844,height:390}],['tablet',{width:1280,height:800}]];
  for(const [nome,dimensioni] of dispositivi){
    await page.setViewportSize(dimensioni);
    await riprendi(nome,'apertura',null);
  }
  await page.evaluate(()=>{
    const H=window.__pallanuoto;H.pregara.salta();
    const render=H.renderer.render;
    try{
      H.renderer.render=()=>{};
      for(let i=0;i<200 && H.game.state!=='play';i++)window.fotogramma();
    } finally {H.renderer.render=render;}
    if(H.game.state!=='play')throw Error('La partita non è partita');
  });
  for(const [nome,dimensioni] of dispositivi){
    await page.setViewportSize(dimensioni);
    await riprendi(nome,'frontale',{pos:[.25,1.63,-9.6],look:[0,1.28,-14.53],fov:36});
    await riprendi(nome,'tre-quarti',{pos:[2.95,1.89,-10.65],look:[.08,1.26,-14.53],fov:36});
  }
  if(!archivio)for(const [nome] of dispositivi){
    const scatti=misure.filter(m=>m.formato===nome && m.pixelTesta);
    for(const m of scatti)
      assert.ok(m.pixelTesta.filter(px=>px>=8).length>=2,'Meno di due volti visibili in '+m.tipo+': '+m.pixelTesta);
    const apertura=misure.find(m=>m.formato===nome && m.tipo==='apertura');
    assert.ok(scatti.every(m=>m.fase==='play' && m.triangoliGiuria>apertura.triangoliGiuria),
      'Il dettaglio della giuria deve aumentare quando il tavolo occupa più schermo');
    for(const i of [0,1,2])
      assert.ok(scatti.some(m=>m.pixelTesta[i]>=8),'Un ufficiale resta coperto in entrambe le inquadrature su '+nome);
  }
  assert.deepEqual(errore,[]);
  if(foto)writeFileSync(join(foto,'giuria.json'),JSON.stringify(misure,null,2));
  console.log(misure.map(m=>m.formato+' '+m.tipo+': '+m.calls+' draw, '+m.triangles+' triangoli').join('\n'));
} finally {
  await browser.close();await new Promise(r=>server.httpServer.close(r));
}
