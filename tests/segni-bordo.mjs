import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const foto=process.argv.find(v=>v.startsWith('--foto='))?.slice(7);
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:720,height:360},deviceScaleFactor:1});
  await page.route('**/segni.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
  await page.goto(new URL('segni.html',server.resolvedUrls.local[0]).href);
  const { misure, distanti, pontile, immagine }=await page.evaluate(async conFoto=>{
    const {arena,camera,renderer,scene,PZ}=await import('/src/grafica/scena.js');
    const {HL}=await import('/src/costanti.js');
    const {CIMASA,GRIGLIA,QUOTA_PIANO_VASCA}=await import('/src/grafica/profilo-bordo.js');
    renderer.setPixelRatio(1);
    const tela=renderer.domElement, copia=document.createElement('canvas');
    copia.width=tela.width; copia.height=tela.height;
    const ctx=copia.getContext('2d',{willReadFrequently:true});
    const dipinto=arena.geometry.getAttribute('aBordoCampo'), selezione=dipinto.array.slice();
    const [larghezza,quota]=CIMASA.at(-1), centra=larghezza/2, punto=camera.position.clone();
    camera.fov=45;camera.aspect=tela.width/tela.height;camera.updateProjectionMatrix();
    camera.up.set(0,0,-1);
    const altezza=5.4, metriPixel=2*(altezza-quota)*Math.tan(camera.fov*Math.PI/360)/tela.height;
    function disegna(vernice){
      if(vernice)dipinto.array.set(selezione);else dipinto.array.fill(0);
      dipinto.needsUpdate=true;
      renderer.render(scene,camera);ctx.drawImage(tela,0,0);
      return ctx.getImageData(0,0,tela.width,tela.height).data;
    }
    function campione(immagine,x,y,z){
      punto.set(x,y,z).project(camera);
      const ix=Math.floor((punto.x+1)*tela.width/2),iy=Math.floor((1-punto.y)*tela.height/2);
      const i=(ix+iy*tela.width)*4;
      return [immagine[i],immagine[i+1],immagine[i+2]];
    }
    const distanza=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
    const tacchePerZona=zona=>zona===0?[[0,'bianco']]:[[HL,'bianco'],[HL-2,'rosso'],[HL-5,'rosso'],[HL-6,'giallo']]
      .map(([x,colore])=>[zona*x,colore]);
    const misure=[];
    for(const lato of [-1,1])for(const zona of [-1,0,1]){
      const tacche=tacchePerZona(zona);
      for(const scarto of [0,.28,.59,.86]){
        const x=zona*(HL-3)+scarto*metriPixel,z=lato*(PZ+centra)+scarto*.7*metriPixel;
        camera.position.set(x,altezza,z);camera.lookAt(x,0,z);camera.updateMatrixWorld(true);
        // Riferimento con gli stessi triangoli, luci e UV, togliendo il pigmento
        // solo per misurare il contorno bianco sulla ceramica già chiara.
        const senza=disegna(false), con=disegna(true);
        for(const [x,colore] of tacche){
          const rgb=campione(con,x,quota,lato*(PZ+centra)), fondo=campione(senza,x,quota,lato*(PZ+centra));
          let scartoEsterno=0, cambiati=0;
          for(const dx of [-.40,-.24,.24,.40]){
            const a=campione(con,x+dx,quota,lato*(PZ+centra));
            scartoEsterno=Math.max(scartoEsterno,distanza(a,campione(senza,x+dx,quota,lato*(PZ+centra))));
          }
          for(const [y,bordo] of [[GRIGLIA.quota,GRIGLIA.centro],[QUOTA_PIANO_VASCA,.86]]){
            scartoEsterno=Math.max(scartoEsterno,distanza(campione(con,x,y,lato*(PZ+bordo)),campione(senza,x,y,lato*(PZ+bordo))));
          }
          for(let n=-24;n<=24;n++){
            const px=x+n*metriPixel;
            if(distanza(campione(con,px,quota,lato*(PZ+centra)),campione(senza,px,quota,lato*(PZ+centra)))>2)cambiati++;
          }
          misure.push({lato,x,scarto,colore,rgb,fondo,larghezza:cambiati*metriPixel,scartoEsterno});
        }
      }
    }
    // Sulla diagonale del bordo lontano i 32 cm coprono circa un pixel.
    // Misuriamo il contributo della vernice sull'intera impronta proiettata.
    camera.up.set(0,1,0);
    renderer.setPixelRatio(.60);
    copia.width=tela.width;copia.height=tela.height;
    const distanti=[];
    // L'energia di due pixel parzialmente coperti si somma in luce lineare.
    const lineare=Array.from({length:256},(_,i)=>255*(i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4));
    for(const traslazione of [0,.28,.59,.86]){
      camera.position.set(-11,4.2,PZ-2.6);camera.lookAt(8,quota,PZ+centra);
      const mpp=2*camera.position.distanceTo(punto.set(8,quota,PZ+centra))*Math.tan(camera.fov*Math.PI/360)/tela.height;
      camera.translateX(traslazione*mpp);camera.translateY(.63*traslazione*mpp);
      camera.updateMatrixWorld(true);
      const senza=disegna(false), con=disegna(true);
      const energie=[];
      for(const x of [HL-6,HL-5,HL-2]){
        const xx=[],yy=[];
        for(const dx of [-.20,.20])for(const [z,y] of CIMASA){
          punto.set(x+dx,y,PZ+z).project(camera);
          xx.push((punto.x+1)*tela.width/2);yy.push((1-punto.y)*tela.height/2);
        }
        let energia=0;
        for(let v=Math.floor(Math.min(...yy))-1;v<=Math.max(...yy)+1;v++)
          for(let u=Math.floor(Math.min(...xx))-1;u<=Math.max(...xx)+1;u++){
            const i=4*(u+v*tela.width);
            energia+=Math.max(...[0,1,2].map(c=>Math.abs(lineare[con[i+c]]-lineare[senza[i+c]])));
          }
        energie.push(energia);
      }
      distanti.push(energie);
    }
    renderer.setPixelRatio(1);
    let immagine;
    if(conFoto){
      camera.up.set(0,1,0);
      camera.position.set(6.6,2.7,PZ-2.9);camera.lookAt(8.7,.35,PZ+.19);
      camera.updateMatrixWorld(true);renderer.render(scene,camera);
      immagine=tela.toDataURL('image/jpeg',.92).split(',')[1];
    }
    const {impostaImpianto}=await import('/src/grafica/impianti.js');
    impostaImpianto('sella');
    const pontile=[];
    copia.width=tela.width;copia.height=tela.height;camera.up.set(0,0,-1);
    for(const lato of [-1,1])for(const zona of [-1,0,1]){
      const x=zona*(HL-3),z=lato*(PZ+.27);
      camera.position.set(x,altezza,z);camera.lookAt(x,0,z);camera.updateMatrixWorld(true);
      renderer.render(scene,camera);ctx.drawImage(tela,0,0);
      const pixel=ctx.getImageData(0,0,tela.width,tela.height).data;
      for(const [posto,colore] of tacchePerZona(zona)){
        const rgb=campione(pixel,posto,.313,z),legno=campione(pixel,posto,.313,lato*(PZ+.75));
        const intervallo=campione(pixel,posto+.27,.313,z);
        pontile.push({lato,posto,colore,rgb,legno,intervallo});
      }
    }
    return {misure,distanti,pontile,immagine};
  },!!foto);
  assert.equal(misure.length,18*4);
  for(const {rgb:[r,g,b],colore,...posizione} of [...misure,...pontile]){
    const dove=JSON.stringify({colore,rgb:[r,g,b],...posizione});
    if(colore==='rosso')assert.ok(r>g+40&&r>b+40,dove);
    if(colore==='giallo')assert.ok(r>b+40&&g>b+35,dove);
    if(colore==='bianco')assert.ok(Math.min(r,g,b)>185 && Math.max(r,g,b)-Math.min(r,g,b)<27,dove);
  }
  for(const m of misure){
    const dove=JSON.stringify(m);
    assert.ok(Math.abs(m.larghezza-.32)<.038,'Larghezza del segno fuori tolleranza '+dove);
    assert.ok(m.scartoEsterno<=1,'La vernice arriva sulla griglia, sul piano vasca o fra i segni '+dove);
  }
  for(const [i,x] of [6,5,2].entries()){
    const valori=distanti.map(r=>r[i]);
    assert.ok(Math.min(...valori)>50 && Math.min(...valori)>.60*Math.max(...valori),
      'Segno a '+x+' m instabile o assente nella vista radente '+JSON.stringify(valori));
  }
  assert.equal(pontile.length,18);
  for(const p of pontile){
    const dove=JSON.stringify(p);
    for(const [r,g,b] of [p.legno,p.intervallo])
      assert.ok(r-b>15 && r-g<48 && g-b<57,'La vernice invade il legno tra i segni '+dove);
  }
  if(foto){mkdirSync(foto,{recursive:true});writeFileSync(join(foto,'segni-bordo.jpg'),Buffer.from(immagine,'base64'));}
  console.log('18 tacche sulle cimase e sui pontili del Poetto. Larghezza e tenuta in vista radente verificate a quattro posizioni subpixel.');
} finally {
  await browser.close();await server.close();
}
