// Schermata dei cambi: i sette a semicerchio e un tasto solo (v1.78, Ale: «schiaccio cambia finché non c'è più nessuno da cambiare»); ognuno è un
// tondo con il numero, l'anello è l'energia, i puntini i falli gravi, nell'angolo il voto fin qui, nessuna istruzione scritta (v1.81).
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
    [1,.34,1,.41,1,.45,1].forEach((v,i)=>{t.players[i].stamina=v;});t.players[4].pf=2;
    // uno ha fatto tre gol, uno ha perso nove palle, uno ha due falli gravi: il voto fin qui; un compagno in panchina ha già giocato ed è andato bene
    Object.assign(t.players[3].scheda,{minuti:6,gol:3,tiriP:3});Object.assign(t.players[1].scheda,{minuti:6,tab:{perse:9,falliAttacco:3}});t.players[4].scheda.minuti=6;Object.assign(t.rosa.find(g=>!g.inAcqua&&g.ruolo),{minuti:3,gol:2,tiriP:2});H.pausa();window.__passo(2);
    const figli=H.scena?.children.length;const r={riga:document.querySelector('#vaiPanchina [data-cambi]').textContent,figli};document.getElementById('vaiPanchina').click();return r; });
  assert.match(pausa.riga,/^\d$/,'dalla pausa si vede subito se serve: '+pausa.riga);
  const leggi=()=>page.evaluate(()=>{ const box=document.getElementById('panchinaBox'),t=window.__pallanuoto.teams[0],Q=s=>[...box.querySelectorAll(s)];
    return {campo:Q('[data-campo]').length,riserve:Q('[data-riserva]').length,numeriVisti:Q('.pc-campo>.pc-coppia>.pc-viso:not(.pc-entra) .pc-tondo text,.pc-riserva .pc-tondo text').map(e=>+e.textContent),numeri:t.players.map(p=>p.num).concat(t.rosa.filter(g=>!g.inAcqua).map(g=>g.num)),energia:Q('.pc-campo .pc-viso:not(.pc-entra) .pc-energia').map(e=>Math.round(parseFloat(e.getAttribute('stroke-dasharray'))/2.8274)),falli:Q('.pc-campo').map(e=>e.querySelectorAll('.pc-falli .si').length),voti:Q('.pc-g').map(e=>e.querySelector('.pc-voto')).filter(Boolean).map(e=>e.textContent+(e.classList.contains('bene')?' bene':e.classList.contains('male')?' male':'')),posti:Q('.pc-riserva .pc-posto').length,proposte:Q('.pc-campo.proposta').length,pronti:Q('.pc-campo.cambia').length,
      coda:(t.coda||[]).map(x=>({esce:x.esce.num,entra:x.entra.num,re:x.esce.scheda.ruolo,ri:x.entra.ruolo})),tasto:box.querySelector('.pc-azioni .m-cta').innerText.replace(/\s+/g,' ').trim(),parole:box.innerText.split(/\s+/).filter(w=>/\p{L}/u.test(w)).length}; });
  const prima=await leggi();
  // v1.83 (Ale: «mi manca sui giocatori in acqua la valutazione complessiva»): sotto ognuno dei sette, come in panchina
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.pc-campo .pc-sotto>b')].map(e=>+e.textContent)),await page.evaluate(()=>window.__pallanuoto.teams[0].players.map(p=>p.scheda.ovr)),'valutazione di chi è in acqua');
  assert.equal(prima.campo,7,'sette in acqua');assert.equal(prima.riserve,7,'sette in panchina');assert.deepEqual([...prima.numeriVisti].sort(),[...prima.numeri].sort(),'ognuno è il suo numero');
  assert.deepEqual(prima.energia,[100,34,100,41,100,45,100],'l’anello è l’energia');assert.deepEqual(prima.falli,[0,0,0,0,2,0,0],'due puntini rossi a chi ha due falli gravi');
  assert.deepEqual([...prima.voti].sort(),['4,5 male','5 male','7,5 bene','8 bene'].sort(),'voto fin qui solo a chi ha fatto qualcosa: '+prima.voti);assert.equal(prima.posti,7,'il posto di ogni riserva');
  assert.equal(prima.proposte,4,'tre stanchi e uno a due falli, ognuno con chi entrerebbe: '+prima.proposte);assert.equal(prima.tasto,'Cambi consigliati 4');
  // v1.83: qui si contano le parole (i nomi e il tasto); i numeri li ha chiesti Ale
  assert.ok(prima.parole<25,'poche parole sullo schermo: '+prima.parole);
  for(const [w,h,nome] of [[852,393,'telefono'],[667,375,'telefono piccolo'],[393,852,'telefono in verticale'],[375,667,'piccolo in verticale'],[1180,820,'tablet']]){
    await page.setViewportSize({width:w,height:h});
    const f=await page.evaluate(()=>{ const box=document.getElementById('panchinaBox'),R=e=>e.getBoundingClientRect(),V=R(box.querySelector('.pc-squadra')),fuori=[],piccoli=[],coperti=[],tagliati=[];
      for(const e of box.querySelectorAll('.pc-viso,.m-cta,.pc-riserva')){ const r=R(e);if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1) fuori.push(e.className); }
      for(const e of box.querySelectorAll('.pc-campo')){ const r=R(e);if(r.top<V.top-4||r.bottom>V.bottom+6) fuori.push('fuori posto '+e.dataset.campo);const v=R(e.querySelector('.pc-viso'));
        const sopra=document.elementFromPoint(v.x+v.width/2,v.y+v.height/2);if(!e.contains(sopra)) coperti.push(e.dataset.campo); }
      for(const e of box.querySelectorAll('.pc-nome,.pc-sotto')){ const r=R(e),b=R(e.closest('.pc-riserva')||box.querySelector('.pc-squadra'));if(e.scrollHeight>e.clientHeight+1||r.bottom>b.bottom+1) tagliati.push(e.textContent); }      // v1.83: nomi e valutazioni interi
      for(const e of box.querySelectorAll('button')){ const r=R(e);if(r.width<44||r.height<43.5) piccoli.push(e.className+' '+r.width.toFixed(0)+'×'+r.height.toFixed(0)); }
      return {fuori,piccoli,coperti,tagliati}; });
    assert.deepEqual(f,{fuori:[],piccoli:[],coperti:[],tagliati:[]},`${nome} ${w}×${h}: tutto dentro, tasti da almeno 44 px, visi non coperti`);
  }
  await page.setViewportSize({width:852,height:393});
  await page.locator('[data-tutti]').click();
  const dopo=await leggi();
  assert.equal(dopo.coda.length,4,'un tocco, quattro cambi: '+JSON.stringify(dopo.coda));assert.equal(dopo.proposte,0,'non resta nessuno da cambiare');assert.equal(dopo.pronti,4);assert.equal(dopo.tasto,'Riprendi');
  assert.equal(new Set(dopo.coda.map(x=>x.entra)).size,4,'ognuno entra una volta sola');
  await page.locator('[data-azzera]').click();assert.equal((await leggi()).coda.length,0,'Annulla toglie tutto');
  // a mano, partendo da chi esce: resta acceso solo chi può entrare; toccando il cambio pronto si toglie
  const luci=()=>page.evaluate(()=>{ const n=s=>document.querySelectorAll('#panchinaBox '+s).length;return {nome:document.querySelector('.pc-testa b').textContent,possono:n('.pc-riserva.puo'),campo:n('.pc-campo.puo'),migliore:n('.migliore'),portiere:document.querySelector('#panchinaBox .pc-riserva .portiere').closest('.pc-riserva').classList.contains('no'),portiereInAcqua:document.querySelector('[data-campo="0"]').classList.contains('no')}; });
  await page.locator('#panchinaBox [data-campo="6"]').click();
  const esce=await luci();assert.equal(esce.nome,await page.evaluate(()=>{ const g=window.__pallanuoto.teams[0].players[6].scheda;return g.nomeIntero||g.nome; }));assert.equal(esce.possono,6,'sei riserve di movimento');assert.equal(esce.migliore,1);assert.ok(esce.portiere,'il portiere di riserva no');
  await page.locator('#panchinaBox .pc-riserva.migliore').click();assert.equal((await leggi()).coda.length,1);
  await page.locator('#panchinaBox [data-campo="6"]').click();assert.equal((await leggi()).coda.length,0);
  // oppure partendo da chi entra: si accende chi può lasciargli il posto
  await page.locator('#panchinaBox [data-riserva]:has(.pc-tondo:not(.portiere))').first().click();
  const entra=await luci();assert.equal(entra.campo,6,'sei in acqua a cui può dare il cambio');assert.equal(entra.migliore,1);assert.ok(entra.portiereInAcqua);
  await page.locator('#panchinaBox [data-campo="0"]').click();assert.equal((await leggi()).coda.length,0,'il portiere non esce per un giocatore di movimento');
  await page.locator('#panchinaBox .pc-campo.migliore').click();assert.equal((await leggi()).coda.length,1);await page.locator('[data-azzera]').click();
  await page.locator('[data-tutti]').click();await page.locator('[data-riprendi]').click();
  const gioco=await page.evaluate(()=>{ window.__passo(3);const H=window.__pallanuoto;return {stato:H.game.state,menu:document.getElementById('menu').style.display,coda:H.teams[0].coda.length,chiamate:H.renderer.info.render.calls,triangoli:H.renderer.info.render.triangles}; });
  assert.notEqual(gioco.stato,'paused','Riprendi fa ripartire la partita');assert.equal(gioco.menu,'none');assert.ok(gioco.chiamate<100&&gioco.triangoli<150000,'limiti iPhone: '+JSON.stringify(gioco));
  assert.deepEqual(errori,[]);
  console.log(`OK cambi: 14 numeri, ${prima.parole} parole, 4 cambi con un tocco, cinque schermi, ${gioco.chiamate} oggetti disegnati`);
}finally{ await browser.close();await server.close(); }
