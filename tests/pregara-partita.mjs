import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { DURATA_PREGARA, FASI_PREGARA } from '../src/pregara.js';

const foto = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
if (foto) mkdirSync(foto, { recursive: true });
const server = await preview({ logLevel:'error', preview:{ host:'127.0.0.1', port:4193 } });
const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport:{ width:844, height:390 }, isMobile:true, hasTouch:true });
  const errors = [], audio = [], cdp = foto && await page.context().newCDPSession(page);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error' && /shader|WebGLProgram/i.test(m.text())) errors.push(m.text()); });
  page.on('request', r => { if (r.url().includes('/audio/telecronaca/')) audio.push(r.url()); });
  page.on('dialog', d => d.accept());
  await page.addInitScript(() => {
    let ora = 0, prossimo;
    performance.now = () => ora;
    window.requestAnimationFrame = fn => { prossimo = fn; return 1; };
    window.avanzaImmaginiPregara = (n, disegna=false) => {
      const H = window.__pallanuoto, render = H.renderer.render;
      if (!disegna) H.renderer.render = () => {};
      try { for (let i=0;i<n;i++) { ora+=100; prossimo(ora); } }
      finally { H.renderer.render=render; }
    };
  });
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:90000});
  const clic = s => page.locator(s).click({force:true});
  async function impostazioni() {
    await clic('#vHome [data-va="squadre"]');
    await clic('#vSquadre .m-cta');
  }
  async function esci() {
    await page.evaluate(()=>window.__pallanuoto.pausa());
    await clic('#esciPartita');
  }
  await impostazioni();
  await clic('#giocaConPregara');
  await page.waitForFunction(()=>{
    window.avanzaImmaginiPregara(1);
    return window.__pallanuoto.pregara.stato()?.secondi>0;
  },null,{polling:80,timeout:90000});
  const partita = () => page.evaluate(()=>{
    const H=window.__pallanuoto;
    return { punteggio:H.teams.map(t=>t.score), tempo:[H.game.time,H.game.period,H.game.clock,H.game.shot,H.game.timer],
      atleti:H.allPlayers.map(p=>[p.scheda.id,p.num,p.x,p.z,p.stamina]), palla:[H.ball.x,H.ball.y,H.ball.z,H.ball.state] };
  });
  const prima=await partita(), misure=[];
  let inizio=0;
  for (const [indice, fase] of FASI_PREGARA.entries()) {
    if(indice>0 && fase.fase!=='linea'){
      const transizione=await page.evaluate(inizio=>{
        const H=window.__pallanuoto;
        while(H.pregara.stato().secondi<inizio-.14)window.avanzaImmaginiPregara(1);
        // Il fotogramma uscente viene dal vero WebGL come nella partita.
        while(H.pregara.stato().secondi<inizio+.14)window.avanzaImmaginiPregara(1,true);
        const foto=document.getElementById('pregaraRaccordo'), velo=document.getElementById('pregaraVelatura');
        const attivo=foto.hidden?velo:foto;
        const pixel=foto.hidden?null:foto.getContext('2d').getImageData(foto.width>>1,foto.height>>1,1,1).data;
        return {id:attivo.id,visibile:!attivo.hidden,opacita:+attivo.style.opacity,pixel:pixel?Array.from(pixel):null};
      },inizio);
      assert.equal(transizione.id,fase.fase==='presentazione'?'pregaraVelatura':'pregaraRaccordo');
      assert.ok(transizione.visibile && transizione.opacita>0 && transizione.opacita<1);
      if(transizione.pixel)assert.ok(transizione.pixel[3]>0 && transizione.pixel.slice(0,3).some(c=>c>0));
    }
    const target=inizio+fase.durata*.5;
    const dato=await page.evaluate(target=>{
      const H=window.__pallanuoto;
      for(let i=0;H.pregara.stato()?.secondi<target&&i<640;i++)window.avanzaImmaginiPregara(1);
      window.avanzaImmaginiPregara(1,true);
      const fase=H.pregara.stato()?.fase, info=H.renderer.info.render;
      let root=H.ball3d; while(root.parent)root=root.parent;
      const attori=root.getObjectByName('Pregara').children.filter(o=>o.userData.pregaraNumero&&o.visible);
      const vestiti=attori.filter(o=>{
        const abito=o.getObjectByName('Accappatoio di rappresentanza');
        if(!abito?.visible)return false;
        const corpo=abito.parent.children.find(m=>m!==abito&&m.isSkinnedMesh);
        if(!corpo || abito.skeleton!==corpo.skeleton)throw Error('La veste deve usare le ossa del giocatore');
        return true;
      });
      return {fase,stato:H.game.state,chiamate:info.calls,triangoli:info.triangles,
        visibili:attori.length,accappatoi:vestiti.length,
        saltoVisibile:!document.getElementById('pregaraTV').hidden,
        nomi:fase==='presentazione'?document.querySelectorAll('#pregaraFormazione li').length:0};
    },target);
    assert.equal(dato.stato,'pregara');
    assert.equal(dato.fase,fase.fase);
    assert.ok(dato.saltoVisibile&&dato.chiamate>0&&dato.triangoli>0);
    if(fase.fase==='ingresso')assert.ok(dato.accappatoi>0&&dato.accappatoi<dato.visibili);
    if(fase.fase==='presentazione'||fase.fase==='cinque')assert.equal(dato.accappatoi,dato.visibili);
    if(fase.fase==='presentazione')assert.equal(dato.nomi,7);
    if(['tuffo','rientro','acqua','cerchio','linea'].includes(fase.fase))assert.equal(dato.accappatoi,0);
    assert.ok(await page.locator('#pregaraRaccordo').isHidden() && await page.locator('#pregaraVelatura').isHidden());
    misure.push(dato);
    if(foto) {
      const scatto=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:85,fromSurface:true});
      writeFileSync(join(foto,String(indice+1).padStart(2,'0')+'-'+fase.fase+'.jpg'),Buffer.from(scatto.data,'base64'));
    }
    inizio+=fase.durata;
  }
  assert.equal(inizio,DURATA_PREGARA);
  assert.deepEqual(await partita(),prima,'La preparazione lascia fermi il punteggio, la formazione e il cronometro');
  await page.evaluate(()=>{
    for(let i=0;window.__pallanuoto.pregara.stato()&&i<70;i++)window.avanzaImmaginiPregara(1);
  });
  assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'countdown');
  assert.deepEqual(await partita(),prima);
  await esci(); await impostazioni(); await clic('#giocaConPregara'); await clic('#pregaraSalta');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'countdown');
  await esci(); await impostazioni(); await clic('#goBtn');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.game.state),'countdown');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.pregara.stato()),null);
  assert.deepEqual(errors,[]);
  assert.deepEqual(audio,[],'Con telecronaca spenta la presentazione non scarica voci');
  if(foto)writeFileSync(join(foto,'misure.json'),JSON.stringify(misure,null,2)+'\n');
  console.log('PASS prepartita: dieci fasi, rose, cronometri, salto e avvio diretto.',JSON.stringify(misure));
} finally { await browser.close(); await server.httpServer.close(); }
