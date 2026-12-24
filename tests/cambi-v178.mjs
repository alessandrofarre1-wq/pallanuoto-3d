// v1.78: schermata dei cambi con la vasca, i visi e un tasto solo (Ale: «schiaccio cambia finché non c'è più nessuno da cambiare»).
// Con tre stanchi, uno a due falli e uno che renderebbe meno di una riserva: un tocco mette in coda tutti i cambi, non ne resta nessuno, il
// tasto diventa «Riprendi» e riparte la partita. Poi scelta a mano e annullamento. Tutto dentro lo schermo su telefono (due versi) e tablet.
// Uso: npm run cambi
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:852,height:393}}),errori=[];page.setDefaultTimeout(60000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=7;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    let ora=0;performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=n=>{for(let i=0;i<n;i++){ora+=1000/60;window.__raf(ora);}}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?telecronaca=0`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const pausa=await page.evaluate(()=>{ const H=window.__pallanuoto,t=H.teams[0];H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();window.__passo(5);
    [1,.34,1,.41,1,.45,1].forEach((v,i)=>{t.players[i].stamina=v;});t.players[4].pf=2;H.pausa();window.__passo(2);
    const figli=H.scena?.children.length;const r={riga:document.querySelector('#vaiPanchina [data-cambi]').textContent,figli};document.getElementById('vaiPanchina').click();return r; });
  assert.match(pausa.riga,/^\d giocatori da cambiare$/,'dalla pausa si vede subito se serve: '+pausa.riga);
  const leggi=()=>page.evaluate(()=>{ const box=document.getElementById('panchinaBox'),t=window.__pallanuoto.teams[0],Q=s=>[...box.querySelectorAll(s)];
    const pieno=c=>{ const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0,n=new Set();for(let i=0;i<d.length;i+=404){a+=d[i+3];n.add((d[i]>>4)*256+(d[i+1]>>4)*16+(d[i+2]>>4));}return c.width>=24&&a>0&&n.size>12; };
    return {campo:Q('[data-campo]').length,riserve:Q('[data-riserva]').length,visi:Q('.pc-campo>.pc-coppia>.pc-viso:not(.pc-entra) canvas,.pc-riserva canvas').filter(pieno).length,proposte:Q('.pc-campo.proposta').length,pronti:Q('.pc-campo.cambia').length,
      coda:(t.coda||[]).map(x=>({esce:x.esce.num,entra:x.entra.num,re:x.esce.scheda.ruolo,ri:x.entra.ruolo})),tasto:box.querySelector('.pc-azioni .m-cta').innerText.replace(/\s+/g,' ').trim(),parole:box.innerText.split(/\s+/).length}; });
  const prima=await leggi();
  assert.equal(prima.campo,7,'sette in vasca');assert.equal(prima.riserve,7,'sette in panchina');assert.equal(prima.visi,14,'tutti i visi disegnati: '+prima.visi);
  assert.equal(prima.proposte,4,'tre stanchi e uno a due falli, ognuno con chi entrerebbe: '+prima.proposte);assert.equal(prima.tasto,'Fai i cambi consigliati 4');
  assert.ok(prima.parole<75,'poche parole sullo schermo: '+prima.parole);
  for(const [w,h,nome] of [[852,393,'telefono'],[667,375,'telefono piccolo'],[393,852,'telefono in verticale'],[375,667,'piccolo in verticale'],[1180,820,'tablet']]){
    await page.setViewportSize({width:w,height:h});
    const f=await page.evaluate(()=>{ const box=document.getElementById('panchinaBox'),R=e=>e.getBoundingClientRect(),V=R(box.querySelector('.pc-vasca')),fuori=[],piccoli=[],coperti=[];
      for(const e of box.querySelectorAll('.pc-viso,.pc-bar,.m-cta,.pc-riserva')){ const r=R(e);if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1) fuori.push(e.className); }
      for(const e of box.querySelectorAll('.pc-campo')){ const r=R(e);if(r.top<V.top-4||r.bottom>V.bottom+6) fuori.push('fuori vasca '+e.dataset.campo);const v=R(e.querySelector('.pc-viso'));
        const sopra=document.elementFromPoint(v.x+v.width/2,v.y+v.height/2);if(!e.contains(sopra)) coperti.push(e.dataset.campo); }
      for(const e of box.querySelectorAll('button')){ const r=R(e);if(r.width<44||r.height<43.5) piccoli.push(e.className+' '+r.width.toFixed(0)+'×'+r.height.toFixed(0)); }
      return {fuori,piccoli,coperti}; });
    assert.deepEqual(f,{fuori:[],piccoli:[],coperti:[]},`${nome} ${w}×${h}: tutto dentro, tasti da almeno 44 px, visi non coperti`);
  }
  await page.setViewportSize({width:852,height:393});
  await page.locator('[data-tutti]').click();
  const dopo=await leggi();
  assert.equal(dopo.coda.length,4,'un tocco, quattro cambi: '+JSON.stringify(dopo.coda));assert.equal(dopo.proposte,0,'non resta nessuno da cambiare');assert.equal(dopo.pronti,4);assert.equal(dopo.tasto,'Riprendi');
  assert.equal(new Set(dopo.coda.map(x=>x.entra)).size,4,'ognuno entra una volta sola');
  await page.locator('[data-azzera]').click();assert.equal((await leggi()).coda.length,0,'Annulla toglie tutto');
  // a mano: si tocca chi esce, poi chi entra; toccandolo di nuovo si può lasciare in acqua
  await page.locator('[data-campo="6"]').click();
  const scelta=await page.evaluate(()=>({testa:document.querySelector('.pc-testa').innerText,possono:document.querySelectorAll('.pc-riserva.puo').length,migliore:document.querySelectorAll('.pc-riserva.migliore').length,portiere:document.querySelector('.pc-riserva:last-child').classList.contains('no')}));
  assert.match(scelta.testa,/^Esce /);assert.equal(scelta.possono,6,'sei riserve di movimento');assert.equal(scelta.migliore,1);assert.ok(scelta.portiere,'il portiere di riserva no');
  await page.locator('.pc-riserva.migliore').click();assert.equal((await leggi()).coda.length,1);
  await page.locator('[data-campo="6"]').click();await page.locator('[data-annulla]').click();assert.equal((await leggi()).coda.length,0);
  await page.locator('[data-tutti]').click();await page.locator('[data-riprendi]').click();
  const gioco=await page.evaluate(()=>{ window.__passo(3);const H=window.__pallanuoto;return {stato:H.game.state,menu:document.getElementById('menu').style.display,coda:H.teams[0].coda.length,chiamate:H.renderer.info.render.calls,triangoli:H.renderer.info.render.triangles}; });
  assert.notEqual(gioco.stato,'paused','Riprendi fa ripartire la partita');assert.equal(gioco.menu,'none');assert.ok(gioco.chiamate<100&&gioco.triangoli<150000,'limiti iPhone dopo i ritratti: '+JSON.stringify(gioco));
  assert.deepEqual(errori,[]);
  console.log(`OK cambi v1.78: 14 visi, ${prima.parole} parole, 4 cambi con un tocco, cinque schermi, ${gioco.chiamate} oggetti disegnati`);
}finally{ await browser.close();await server.close(); }
