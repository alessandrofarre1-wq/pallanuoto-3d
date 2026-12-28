// Manifest reale a root e nel percorso GitHub Pages; logica del prompt simulata.
// Non certifica un'installazione WebAPK o Web.app su un telefono fisico.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { verificaAvvisoMobile } from './avviso-installazione.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
if(!process.argv.includes('--no-build'))await build({root,logLevel:'warn'});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[],rapporti=[];
async function verificaIngressoTV(browser,url) {
  const tv=await browser.newPage({userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36'});
  try {
    // Qui si verifica l’avvio della build. L’abbinamento WebRTC si prova in tv-collegamento.
    await tv.routeWebSocket(/peerjs\.com/,()=>{});
    const risorse=[];
    tv.on('request',req=>risorse.push(new URL(req.url()).pathname));
    await tv.goto(url,{waitUntil:'commit'});
    await tv.waitForURL(new URL('tv.html',url).href,{waitUntil:'domcontentloaded'});
    await tv.locator('#invito-qr:not([hidden])').waitFor();
    assert.equal(await tv.locator('#grafica-abbinata').inputValue(),'telefono');
    assert.deepEqual(risorse.filter(p=>/\/(?:(?:main|render)-[^/]+\.js|[^/]+\.glb|[^/]+\.mp3)$/i.test(p)),[],
      'La lobby TV deve aprirsi senza scaricare il gioco 3D');
    assert.equal(await tv.locator('iframe').count(),0);
  } finally { await tv.close(); }
}

try{
  for(const base of ['/','/pallanuoto-3d/']){
    const server=await preview({root,base,logLevel:'warn',preview:{host:'127.0.0.1',port:0}});
    try{
      const android=base==='/pallanuoto-3d/';
      const pg=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,
        ...(android && {userAgent:'Mozilla/5.0 (Linux; Android 13; SM-T970) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'})});
      pg.on('pageerror',e=>errori.push(e.message));
      // Il controllo dell'installazione non deve far avanzare una partita.
      await pg.addInitScript(()=>{window.__pwaRealRAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};});
      const url=server.resolvedUrls.local[0];await pg.goto(url);
      await pg.waitForFunction('window.__pallanuoto?.modelloPronto&&window.__raf',null,{timeout:60000,polling:100});
      const link=await pg.locator('link[rel=manifest]').getAttribute('href'),manifestURL=new URL(link,url);
      const response=await pg.request.get(manifestURL.href);assert.equal(response.status(),200);
      const m=await response.json();assert.equal(m.display,'standalone');assert.equal(m.orientation,'landscape');
      const start=new URL(m.start_url,manifestURL),scope=new URL(m.scope,manifestURL),id=new URL(m.id,start);
      assert.equal(start.pathname,base);assert.equal(scope.pathname,base);assert.equal(id.pathname,base);
      assert.equal(m.prefer_related_applications,false);
      assert.deepEqual(m.related_applications,[{platform:'webapp',url:'./manifest.webmanifest'}]);
      assert.equal(new URL(m.related_applications[0].url,manifestURL).href,manifestURL.href);
      for(const size of [192,512])assert.ok(m.icons.some(i=>i.sizes===`${size}x${size}`&&i.purpose==='any'));
      assert.ok(m.icons.some(i=>i.purpose==='maskable'&&i.sizes==='512x512'));
      for(const i of m.icons){
        const res=await pg.request.get(new URL(i.src,manifestURL).href);assert.equal(res.status(),200);
        const b=await res.body(),n=+i.sizes.split('x')[0];assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);
      }
      const apple=await pg.locator('link[rel=apple-touch-icon]').getAttribute('href');
      const a=await (await pg.request.get(new URL(apple,url).href)).body();assert.equal(a.readUInt32BE(16),180);assert.equal(a.readUInt32BE(20),180);
      const cdp=await pg.context().newCDPSession(pg),manifest=await cdp.send('Page.getAppManifest');
      assert.deepEqual(manifest.errors,[]);assert.equal(new URL(manifest.url).pathname,base+'manifest.webmanifest');
      const installability=await cdp.send('Page.getInstallabilityErrors');
      assert.deepEqual(installability.installabilityErrors,[],'criteri installabilità Chrome '+base);
      console.log('Chrome '+base+': '+JSON.stringify(installability));
      if(android){
        await pg.locator('#pwaDialogo[open]').waitFor({timeout:20000});
        await mkdir(resolve(root,'tests/screenshot'),{recursive:true});
        await pg.screenshot({path:resolve(root,'tests/screenshot/pwa-avviso-orizzontale.png')});
        await pg.locator('#pwaCome').click();
        assert.equal(await pg.locator('#pwaPassaggi section:visible').getAttribute('data-pwa-sistema'),'android');
        await pg.setViewportSize({width:390,height:844});
        await pg.screenshot({path:resolve(root,'tests/screenshot/pwa-guida-verticale.png')});
        await pg.locator('#pwaChiudi').click();
        await pg.setViewportSize({width:844,height:390});
      }
      await pg.getByRole('button',{name:'Informazioni',exact:true}).click();
      assert.equal(await pg.locator('#pwaInstalla').isVisible(),false);
      if(base==='/pallanuoto-3d/'){
        await pg.evaluate(()=>{window.requestAnimationFrame=window.__pwaRealRAF;});
        await mkdir(resolve(root,'tests/screenshot'),{recursive:true});
        await pg.screenshot({path:resolve(root,'tests/screenshot/pwa-informazioni-android.png'),animations:'disabled'});
        await pg.setViewportSize({width:390,height:844});
        await pg.screenshot({path:resolve(root,'tests/screenshot/pwa-informazioni-verticale.png'),animations:'disabled'});
      }
      const risultato=await pg.evaluate(async()=>{
        const b=document.getElementById('pwaInstalla'),s=document.getElementById('pwaStato'),guida=document.getElementById('pwaGuida');
        const salvataggi=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k!=='waterpolo7-avviso-installazione'));
        const prima=salvataggi();let calls=0,esito=null;
        const proponi=(fallisce=false)=>{
          const e=new Event('beforeinstallprompt',{cancelable:true});
          e.userChoice=new Promise(r=>esito=r);e.prompt=()=>{calls++;return fallisce?Promise.reject(Error('non disponibile')):Promise.resolve();};
          window.dispatchEvent(e);return e.defaultPrevented;
        };
        const attendi=()=>new Promise(r=>setTimeout(r,0));
        const pass=[];
        pass.push(proponi()&&!b.hidden);b.click();b.click();await attendi();
        pass.push(calls===1&&b.hidden);esito({outcome:'dismissed'});await attendi();
        pass.push(b.hidden&&!guida.hidden&&s.textContent.includes('seguito'));
        proponi(true);b.click();await attendi();pass.push(s.textContent.includes('menu del browser')&&!guida.hidden);
        proponi();b.click();await attendi();window.dispatchEvent(new Event('appinstalled'));esito({outcome:'accepted'});await attendi();
        pass.push(guida.hidden&&b.hidden&&s.textContent.includes('App installata'));
        pass.push(localStorage.getItem('waterpolo7-avviso-installazione')==='installata');
        return {pass,calls,salvataggiInvariati:salvataggi()===prima,registrazioni:(await navigator.serviceWorker.getRegistrations()).length,cache:(await caches.keys()).length};
      });
      assert.ok(risultato.pass.every(Boolean),JSON.stringify(risultato));assert.equal(risultato.salvataggiInvariati,true);
      assert.equal(risultato.registrazioni,0);assert.equal(risultato.cache,0);
      // Zona sicura dell'icona adattiva, non soltanto metadati di dimensione.
      const mask=await pg.evaluate(async src=>{
        const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=c.height=512;
        const x=c.getContext('2d');x.drawImage(i,0,0);const b=x.getImageData(0,0,512,512).data;let fuori=0,trasparenti=0;
        for(let y=0;y<512;y++)for(let z=0;z<512;z++){const p=(y*512+z)*4;if(b[p+3]!==255)trasparenti++;
          const ink=Math.max(Math.abs(b[p]-7),Math.abs(b[p+1]-19),Math.abs(b[p+2]-29))>15;
          if(ink&&Math.hypot(z-256,y-256)>512*.4)fuori++;}
        return {fuori,trasparenti};
      },new URL(m.icons.find(i=>i.purpose==='maskable').src,manifestURL).href);
      assert.equal(mask.fuori,0);assert.equal(mask.trasparenti,0);
      rapporti.push({base,start:start.pathname,display:m.display,icone:m.icons.length,installability,prompt:risultato});
      await pg.close();
      await verificaIngressoTV(browser,url);
    }finally{await server.close();}
  }
  // Isola i soli media flag per verificare app già aperta e margine iOS/Android.
  const server=await preview({root,logLevel:'warn',preview:{host:'127.0.0.1',port:0}});
  try{
    for(const modo of ['android','ios']){
      const pg=await browser.newPage({viewport:{width:667,height:375},hasTouch:true,isMobile:true});
      await pg.addInitScript(modo=>{
        const nativa=window.matchMedia.bind(window);
        window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,addEventListener(){},removeEventListener(){}}:nativa(q);
        if(modo==='ios')Object.defineProperty(navigator,'standalone',{value:true});
        window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
      },modo);
      await pg.goto(server.resolvedUrls.local[0]);
      await pg.waitForFunction("document.getElementById('pwaStato')?.textContent.includes('aperto come app')",null,{timeout:60000,polling:100});
      const r=await pg.evaluate(()=>{document.documentElement.style.setProperty('--sb','24px');return {ios:document.documentElement.classList.contains('ios-installata'),bottom:getComputedStyle(document.getElementById('menu')).getPropertyValue('--sb').trim(),guida:document.getElementById('pwaGuida').hidden};});
      assert.equal(r.ios,modo==='ios');assert.equal(r.bottom,modo==='ios'?'0px':'24px');assert.equal(r.guida,true);
      rapporti.push({modo,mediaSimulato:true,...r});await pg.close();
    }
  }finally{await server.close();}
  await verificaAvvisoMobile(browser,root);
  assert.deepEqual(errori,[]);
  await mkdir(resolve(root,'tests/screenshot'),{recursive:true});
  await import('node:fs/promises').then(fs=>fs.writeFile(resolve(root,'tests/screenshot/installazione-pwa.json'),JSON.stringify(rapporti,null,2)));
  console.log('PASS installazione: manifest e icone reali a root/GitHub Pages, Chrome senza errori manifest; prompt simulato accetta/rifiuta/errore, doppio tocco, appinstalled, Android/iOS standalone, safe area, salvataggi invariati, nessun worker/cache aggiunto.');
}finally{await browser.close();}
