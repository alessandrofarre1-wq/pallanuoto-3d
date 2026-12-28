// Prova di integrazione dei profili sullo stesso possesso, in Chromium touch.
// Dopo la build: node tests/grafica-arena.mjs --no-build [--dist=dist] [--foto=cartella].
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const root=fileURLToPath(new URL('..',import.meta.url));
const opzione=nome=>process.argv.find(a=>a.startsWith('--'+nome+'='))?.slice(nome.length+3);
const uscita=opzione('foto'), outDir=opzione('dist')||'dist';
const riserva=JSON.parse(await readFile(new URL('../src/grafica/modelli/riserva-indici.json',import.meta.url))).triangoli;
const viewport={width:844,height:390};
if(uscita) await mkdir(uscita,{recursive:true});
if(!process.argv.includes('--no-build')) await build({root,logLevel:'warn',build:{outDir}});
const server=await preview({root,logLevel:'warn',build:{outDir},preview:{host:'127.0.0.1',port:0}});
let browser;

async function pronto(page){
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
}

function simula({riserva,foto}){
  const H=window.__pallanuoto, R=H.renderer, g=H.game;
  const acqua=H.ball3d.parent.getObjectByName('Superficie della vasca').material.uniforms;
  const disegno=R.render.bind(R);
  let frame=0,now=0,disegna=false;
  R.render=(s,c)=>{if(disegna) disegno(s,c);};
  H.replay.forzaRegistrazione=true;
  const campioni=[], impronta=[], camereReplay=new Set();
  function passo(misura=false,ms=1000/60){
    disegna=misura; H.senzaDisegno=!misura;
    now+=ms; window.__raf(now); frame++;
  }
  function misura(fase){
    const folla=H.ambiente().folla;
    const {calls,triangles}=R.info.render;
    campioni.push({fase,frame,calls,triangles,livello:H.qualita.livello,acqua:acqua.uDettaglio.value,
      specchio:acqua.uConRiflesso.value,corpi:H.allPlayers.filter(p=>p.mesh.corpo).length,
      spettatori:folla.visibili,triFolla:folla.triangoli});
    impronta.push([g.period,g.state,g.clock,g.shot,H.teams.map(t=>t.score),
      H.ball.state,H.ball.x,H.ball.y,H.ball.z,H.allPlayers.map(p=>[p.uid,p.x,p.z])]);
  }
  function riserveVisibili(){
    let n=0;
    H.ball3d.parent.traverse(o=>{
      if(!o.isSkinnedMesh || o.geometry?.index?.count!==riserva*3) return;
      for(let p=o;p;p=p.parent) if(!p.visible) return;
      n++;
    });
    return n;
  }

  for(let i=1;i<=660;i++){
    passo(i%220===0);
    if(i%220===0) misura('diretta');
  }
  let arena=null;
  if(foto && H.qualita.preferenza!=='auto'){
    // Isola gli effetti grafici dalla nitidezza: stesso DPR nelle tre foto.
    const dprPartita=R.getPixelRatio();
    R.setPixelRatio(1.5); R.info.reset(); H.__ridisegna();
    arena=R.domElement.toDataURL('image/webp',.94); R.setPixelRatio(dprPartita);
  }
  // Due cambi realmente richiesti alle panchine. Misuriamo solo un doppio cambio visibile.
  for(const t of H.teams){
    const p=t.players.find(p=>!p.isGK&&!p.excluded&&p!==H.ball.holder);
    const sostituto=t.rosa.find(g=>!g.inAcqua&&g.ruolo!==0&&!g.fuori);
    if(!H.panchina.chiediCambio(t,p,sostituto,true)) throw Error('Cambio rifiutato');
  }
  for(let i=1;i<=120;i++){
    passo(i%30===0);
    if(i%30===0 && riserveVisibili()===2) misura('dueCambi');
  }
  // Il gol è predisposto per provare le tre vere camere di replay su ogni profilo.
  const marcatore=H.teams[0].players.find(p=>!p.isGK&&!p.excluded&&!p.uscendo);
  H.regole.giveBall(marcatore);
  H.prova.doShoot(marcatore,.8,false,0);
  // Registra almeno due campioni del volo prima di predisporre l’esito:
  // una rete senza tiro filmato ha la sola TV.
  for(let i=0;i<5;i++)passo();
  if(!H.replay.osservaReplay()){
    Object.assign(H.ball,{x:marcatore.team.dir*12.6,y:.45,z:0,inRete:true});
    H.regole.goalScored(marcatore.team);
  }
  let visteMontate=null;
  for(let i=1;i<=1000 && H.replay.osservaReplay();i++){
    const s=H.replay.statoReplay();
    if(s.fase==='replay'&&!visteMontate) visteMontate=H.replay.diagnostica().riprese;
    // Un fotogramma a metà di ogni ripresa, a prescindere dalla durata del tiro filmato.
    const vista=visteMontate?.find(r=>!camereReplay.has(r.vista)&&s.progressoAzione>=(r.inizio+r.fine)/2&&s.progressoAzione<r.fine);
    const esultanza=s.esultanza&&(i===60||i===100);
    passo(esultanza||!!vista);
    if(vista){
      camereReplay.add(H.replay.diagnostica().faseCamera); misura('replay');
    }else if(esultanza) misura('esultanza');
  }
  const viste=[];
  if(H.qualita.preferenza==='alta'){
    for(let i=0;i<180 && g.state!=='play';i++) passo();
    for(const modo of ['tv','arena','porta','regia']){
      H.imposta('visuale',modo);
      for(let i=0;i<60;i++) passo(i===59);
      const {calls,triangles}=R.info.render;
      const ciocche=H.allPlayers.map(p=>p.mesh.corpo.u.uCiocche);
      const tagli=ciocche.map(u=>u.value);
      for(const u of ciocche) u.value=2;
      R.info.reset();H.__ridisegna();
      const tutteLunghe={calls:R.info.render.calls,triangles:R.info.render.triangles};
      ciocche.forEach((u,i)=>{u.value=tagli[i];});
      viste.push({modo,calls,triangles,tutteLunghe,livello:H.ambiente().folla.profilo,corpi:H.allPlayers.filter(p=>p.mesh.corpo).length});
    }
  }
  const dpr=R.getPixelRatio();
  let controlloDpr=null;
  if(H.qualita.preferenza==='auto'){
    // Stessa scena, pixel ratio diverso: il telefono disegna l'acqua una volta sola.
    disegna=true; H.senzaDisegno=false;
    R.setPixelRatio(2); R.info.reset(); H.__ridisegna();
    const specchioDprAlto=acqua.uConRiflesso.value;
    R.setPixelRatio(dpr); R.info.reset(); H.__ridisegna();
    const textures=R.info.memory.textures;
    for(let i=0;i<3;i++){ R.info.reset(); H.__ridisegna(); }
    const texturesDopo=R.info.memory.textures;
    for(let i=0;i<210;i++) passo(false,1000/30);
    passo(true);
    controlloDpr={specchioDprAlto,textures,texturesDopo,dpr,dprLento:R.getPixelRatio()};
  }
  R.render=disegno; H.senzaDisegno=false;
  return {campioni,impronta,arena,viste,controlloDpr,camereReplay:[...camereReplay]};
}

try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const risultati={};
  let riferimento;
  for(const modo of ['alta','auto','fluida','bilanciata']){
    const page=await browser.newPage({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const errori=[];
    page.on('pageerror',e=>errori.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errori.push(m.text());});
    await page.addInitScript(()=>{
      let seme=33;
      window.__rnd=()=>{
        seme=seme+0x6D2B79F5|0; let v=Math.imul(seme^seme>>>15,1|seme);
        v=v+Math.imul(v^v>>>7,61|v)^v; return ((v^v>>>14)>>>0)/4294967296;
      };
      performance.now=()=>0;
      window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    });
    await page.goto(server.resolvedUrls.local[0]); await pronto(page);
    const apriOpzioni=()=>page.locator('#vHome [data-va=opzioni]').dispatchEvent('click');
    await apriOpzioni();
    const selettore=page.locator('#selQualita');
    assert(await selettore.isVisible());
    assert.equal(await selettore.inputValue(),'auto','Installazione nuova in automatica');
    await selettore.selectOption(modo,{force:true});
    if(modo==='alta'){
      await page.reload(); await pronto(page); await apriOpzioni();
      assert.equal(await selettore.inputValue(),modo,'Preferenza conservata al riavvio');
    }
    await page.locator('#vOpzioni [data-visuale="arena"]').evaluate(b=>b.click());
    await page.locator('#vOpzioni [data-indietro]').dispatchEvent('click');
    await page.locator('#vHome [data-va=squadre]').dispatchEvent('click');
    await page.evaluate(()=>window.__pallanuoto.scegliSquadre('ITA','USA'));
    await page.locator('#vSquadre [data-va=impostazioni]').dispatchEvent('click');
    await page.locator('#goBtn').dispatchEvent('click');
    const r=await page.evaluate(simula,{riserva,foto:!!uscita});
    if(modo==='auto'){
      const d=r.controlloDpr;
      assert.equal(d.specchioDprAlto,0,'Nessun secondo disegno dei corpi al solo aumento del DPR touch');
      assert.equal(d.textures,d.texturesDopo,'Ridisegni senza nuove texture');
      assert(d.dprLento<d.dpr,'I frame lenti riducono la risoluzione');
    }
    assert.equal(r.camereReplay.length,3,'Le tre riprese del replay sono campionate');
    if(riferimento) assert.deepEqual(r.impronta,riferimento,'Stessa partita con ogni qualità');
    else riferimento=r.impronta;
    risultati[modo]={};
    for(const fase of ['diretta','dueCambi','esultanza','replay']){
      const s=r.campioni.filter(c=>c.fase===fase);
      assert(s.length>0,modo+' senza '+fase);
      risultati[modo][fase]={campioni:s.length,chiamate:Math.max(...s.map(c=>c.calls)),triangoli:Math.max(...s.map(c=>c.triangles))};
    }
    for(const c of r.campioni){
      assert(c.calls>0 && c.calls<100 && c.triangles>0 && c.triangles<150000 && c.corpi===14,JSON.stringify(c));
      assert.equal(c.specchio,0);
      if(modo!=='auto') assert.equal(c.livello,modo);
      assert.equal(c.acqua,['fluida','bilanciata','alta'].indexOf(c.livello));
    }
    if(modo==='alta'){
      risultati[modo].viste=r.viste;
      assert.equal(r.viste.length,4);
      for(const v of r.viste){
        assert(v.corpi===14 && v.livello==='alta',JSON.stringify(v));
        for(const quadro of [v,v.tutteLunghe]) assert(quadro.calls>0 && quadro.calls<100 && quadro.triangles>0 && quadro.triangles<150000,JSON.stringify(v));
      }
    }
    risultati[modo].arena=r.campioni.filter(c=>c.fase==='diretta').at(-1);
    assert(risultati[modo].arena.spettatori>0,'Pubblico 3D presente in Arena');
    if(uscita && modo!=='auto') await writeFile(path.join(uscita,'arena-'+modo+'.webp'),Buffer.from(r.arena.split(',')[1],'base64'));
    if(modo==='auto'){
      await page.setViewportSize({width:667,height:375});
      await page.waitForFunction(()=>window.__pallanuoto.renderer.domElement.style.width==='667px',null,{polling:100,timeout:60000});
      const size=await page.evaluate(()=>{const r=window.__pallanuoto.renderer;return [r.domElement.width,r.domElement.height,r.getPixelRatio()];});
      assert.deepEqual(size.slice(0,2),[Math.floor(667*size[2]),Math.floor(375*size[2])]);
    }
    assert.deepEqual(errori,[],'Nessun errore JavaScript/WebGL');
    console.log(modo,JSON.stringify(risultati[modo]));
    await page.close();
  }
  for(const [leggera,ricca] of [['fluida','bilanciata'],['bilanciata','alta']]){
    assert(risultati[leggera].arena.triFolla < .9*risultati[ricca].arena.triFolla,
      'Margine di almeno il 10% fra profili nel grandangolo Arena: '+leggera+' e '+ricca);
  }
  // Desktop con mouse: la qualità Alta usa la scena riflessa anche allo stesso DPR di Bilanciata.
  const desktop=await browser.newPage({viewport,hasTouch:false,isMobile:false,deviceScaleFactor:1});
  const erroriDesktop=[],chiamate=[];
  desktop.on('pageerror',e=>erroriDesktop.push(e.message));
  desktop.on('console',m=>{if(m.type()==='error') erroriDesktop.push(m.text());});
  await desktop.addInitScript(()=>{ window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;}; });
  await desktop.goto(server.resolvedUrls.local[0]); await pronto(desktop);
  await desktop.locator('#vHome [data-va=opzioni]').dispatchEvent('click');
  for(const [modo,attivo] of [['bilanciata',0],['alta',1]]){
    await desktop.locator('#selQualita').selectOption(modo,{force:true});
    const esito=await desktop.evaluate(()=>{
      const H=window.__pallanuoto;
      window.__raf(performance.now());
      const u=H.ball3d.parent.getObjectByName('Superficie della vasca').material.uniforms;
      return [H.renderer.getPixelRatio(),u.uConRiflesso.value,H.renderer.info.render.calls];
    });
    assert.deepEqual(esito.slice(0,2),[1,attivo],'Riflesso desktop in '+modo);
    chiamate.push(esito[2]);
  }
  assert(chiamate[1]>chiamate[0],'Il riflesso desktop ridisegna davvero la scena');
  assert.deepEqual(erroriDesktop,[],'Nessun errore desktop');
  await desktop.close();
  if(uscita) await writeFile(path.join(uscita,'misure.json'),JSON.stringify({viewport,risultati},null,2)+'\n');
  console.log('PASS quattro profili, persistenza, gioco identico, riflesso touch, budget con due cambi e replay, resize.');
} finally{
  if(browser) await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
