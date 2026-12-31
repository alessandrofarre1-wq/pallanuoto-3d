// Tasti sullo schermo con controller e tastiera (v1.70). Ale: «non devono sparire tutti i tasti. La selezione dello schema di uomo in più
// o a uomini pari o il cambio volante devono rimanere». Controller finto, tastiera e dita vere del browser: spariscono solo levetta e
// tasti dell'azione; schemi, uomo in più e cambi si scelgono sia con il dito sia con il controller; un tocco sull'acqua li rimette.
// Uso: node tests/senza-tasti-v170.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);if(foto)fs.mkdirSync(foto,{recursive:true});
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
const AZIONE=['joy','shoot','pass','lob','sprint','sw'],errori=[];
let browser;
async function apri(opzioni){
  const page=await (await browser.newContext(opzioni)).newPage();page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    let seed=23;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{ for(let i=0;i<n;i++){window.__now+=1000/60;window.__raf(window.__now);} };
    window.__pad=null;navigator.getGamepads=()=>[window.__pad];
    const pad=(premuti=[],assi=[0,0])=>({connected:true,mapping:'standard',id:'prova',index:0,axes:[...assi,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:premuti.includes(i),value:+premuti.includes(i)}))});
    // tasti e levetta tenuti per qualche fotogramma, poi rilasciati
    window.__usaPad=(premuti,assi,n=3)=>{ window.__pad=pad(premuti,assi);window.__passi(n);window.__pad=pad();window.__passi(3); };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(()=>{
    const H=window.__pallanuoto;window.__disegna=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    window.__passi(300);
    // Attacco schierato e fermo: l'Italia ha la palla alla sei da 9 s. La scena si rimette in piedi prima di ogni prova.
    window.__scena=({espulso=false,stanco=false}={})=>{
      const G=H.game,[t,o]=H.teams,dir=t.dir;H.replay.interrompiReplay();
      // v2.77: ognuno vicino al suo posto dello schema (prima chi aveva la palla stava sul posto di un compagno: ora se lo prenderebbe e gli schemi offerti cambierebbero)
      const posti=[[24.3,0],[9.6,-1.2],[2.2,5.6],[2.2,-5.6],[5.6,4.2],[5.6,-4.2],[7.6,0]];
      for(const p of [...t.players,...o.players])Object.assign(p,{excluded:false,act:null,charging:false,chargeT:0,cut:null,vx:0,vz:0,stamina:1,decideT:99,reazioneT:99,tackleCD:99,colpi:[],freeThrow:false,qte:null});
      t.players.forEach((p,i)=>{p.x=(12.5-posti[i][0])*dir;p.z=posti[i][1]*dir;});
      o.players.forEach((p,i)=>{p.x=(12.5-(i?3+i*.4:.7))*dir;p.z=i?(i-3.5)*2.2*dir:0;});
      for(const s of [t,o])Object.assign(s,{chiamataAttacco:null,chiamataPossesso:null,entrataAzione:null,rotazioneCentro:null,uomo:null,coda:[],cambio:null});
      if(espulso){const e=o.players[3];Object.assign(e,{excluded:true,exclUntil:G.time+999,alPozzetto:false,puoRientrare:false,x:-30});}
      H.regole.giveBall(t.players[stanco?0:6]);      // il cambio volante si consiglia nella transizione, dopo i primi 90 s
      Object.assign(G,{state:'play',possTeam:t,possT:G.time-(stanco?.5:9),shot:stanco?26:19,penalty:null,fermoFallo:null,after:null,autoplay:false,clock:120});
      if(stanco){Object.assign(G,{time:G.time+100,possT:G.time+99.5});t.players[2].stamina=.1;t.players[2].x=6*-dir;}
      window.__passi(1);
    };
  });
  return page;
}
const stato=page=>page.evaluate(azione=>{
  const vedi=e=>!!e&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility==='visible'&&e.getClientRects().length>0&&!e.hidden;
  const el=k=>document.getElementById(k)||document.querySelector(`.tb[data-b="${k}"]`),C=document.body.classList;
  return {azione:azione.filter(k=>vedi(el(k))),fissi:['tPause','to','tac','stam'].filter(k=>vedi(el(k))),
    schemi:[...document.querySelectorAll('#chiamateAttacco button')].filter(vedi).map(b=>({id:b.dataset.chiamata,segno:getComputedStyle(b,'::after').content.replaceAll('"','')})),
    uomo:[...document.querySelectorAll('#tac [data-i]')].filter(vedi).map(b=>b.textContent),cambi:vedi(el('tCambi'))?getComputedStyle(el('tCambi'),'::after').content.replaceAll('"',''):null,
    classi:['senza-tasti','usa-pad','usa-tastiera'].filter(c=>C.contains(c))};
},AZIONE);
const tocca=async(page,sel)=>{const b=await page.locator(sel).first().boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.evaluate(()=>window.__passi(2));};
const chiamato=page=>page.evaluate(()=>{const t=window.__pallanuoto.teams[0];return t.chiamataAttacco?.tipo??t.entrataAzione?.chiamata??t.blocco?.chiamata??null;});
const scena=(page,o)=>page.evaluate(o=>{window.__scena(o);window.__passi(4);},o);
const scatta=async(page,nome)=>{ if(!foto)return;
  await page.evaluate(()=>{const H=window.__pallanuoto,c=H.renderer.domElement;H.renderer.render=window.__disegna;H.__ridisegna();const u=c.toDataURL('image/jpeg',.9);H.renderer.render=()=>{};
    let i=document.getElementById('fotoProva');if(!i){i=new Image();i.id='fotoProva';i.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';c.after(i);}i.src=u;return i.decode();});
  await page.screenshot({path:`${foto}/${nome}.png`});await page.evaluate(()=>document.getElementById('fotoProva').remove()); };
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await apri({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:foto?2:1});
  await scena(page);let s=await stato(page);
  const conDito=AZIONE.filter(k=>k!=='lob');
  assert.deepEqual([s.azione,s.classi,s.fissi.length,s.schemi.length],[conDito,[],4,3],'con il dito tutto come prima');
  assert.ok(s.schemi.every(x=>x.segno==='none'),'con il dito nessun segno in più sugli schemi');
  // un controller appoggiato (levetta un po’ storta) non toglie i tasti; un comando vero sì
  await page.evaluate(()=>window.__usaPad([],[.3,.1]));assert.deepEqual((await stato(page)).azione,conDito,'la levetta storta non è un comando');
  await scena(page);await page.evaluate(()=>window.__usaPad([],[0,.9],2));s=await stato(page);
  assert.deepEqual([s.azione,s.classi,s.fissi],[[],['senza-tasti','usa-pad'],['tPause','to','tac','stam']],'spariscono solo levetta e azioni');
  assert.ok((await page.locator('#cronaca').textContent()).includes('Tocca l’acqua'),'la prima volta si dice come riaverli');
  console.log('✓ controller: via levetta e tasti dell’azione; tattica, T.O., pausa ed energia restano');

  // schemi a uomini pari: tre bottoni con il tasto della croce, si scelgono con il dito e i tasti dell'azione non tornano
  await scena(page);s=await stato(page);assert.deepEqual(s.schemi.map(x=>x.segno),['↑','→','↓']);await scatta(page,'schemi-controller');
  const primo=s.schemi[0].id;
  await tocca(page,'#chiamateAttacco button:nth-child(1)');s=await stato(page);
  assert.equal(await chiamato(page),primo,'il dito chiama lo schema toccato');
  assert.deepEqual([s.azione,s.classi[1]],[[],'usa-pad'],'toccare uno schema non fa tornare i tasti');
  await scena(page);const secondo=(await stato(page)).schemi[1].id;      // i tre schemi girano: si legge l'offerta di adesso
  await page.evaluate(()=>window.__usaPad([15]));
  assert.equal(await chiamato(page),secondo,'la croce sceglie lo schema con la stessa freccia');
  console.log(`✓ schemi a uomini pari: ${primo} con il dito, ${secondo} con la croce`);

  // uomo in più: la fila resta aperta, con le frecce al posto dei numeri
  await scena(page,{espulso:true});s=await stato(page);
  assert.deepEqual([s.uomo.map(x=>x[0]),s.azione],[['↑','→','↓','←'],[]]);await scatta(page,'uomo-in-piu-controller');
  const uomo=()=>page.evaluate(()=>{const t=window.__pallanuoto.teams[0];return t.uomo?.schema.id??null;});
  await tocca(page,'#tac [data-i="1"]');const col=await uomo();assert.ok(col,'il dito sceglie lo schema dell’uomo in più');
  await page.evaluate(()=>window.__usaPad([12]));const pad=await uomo();assert.ok(pad&&pad!==col,'la croce ne sceglie un altro');
  s=await stato(page);assert.deepEqual([s.uomo.length,s.azione],[4,[]],'la fila resta aperta e i tasti dell’azione restano via');
  await page.evaluate(()=>{const G=window.__pallanuoto.game;G.time+=6;G.shot=15;window.__passi(5);});assert.equal((await stato(page)).uomo.length,4,'dopo 5 s non si chiude');
  console.log(`✓ uomo in più: ${col} con il dito, ${pad} con la croce, fila sempre aperta`);

  // cambio volante: CAMBI resta, si tocca o si chiama con View
  for(const modo of ['dito','View']){
    await scena(page,{stanco:true});await page.evaluate(()=>window.__passi(40));s=await stato(page);
    assert.deepEqual([s.cambi,s.azione],['View',[]],'CAMBI resta visibile con il controller');if(modo==='dito')await scatta(page,'cambio-controller');
    const prima=await page.evaluate(()=>{const t=window.__pallanuoto.teams[0];return !!(t.cambio||t.coda?.length);});
    if(modo==='dito')await tocca(page,'#tCambi');else await page.evaluate(()=>window.__usaPad([8]));
    assert.deepEqual([prima,await page.evaluate(()=>{const t=window.__pallanuoto.teams[0];return !!(t.cambio||t.coda?.length);})],[false,true],`cambio volante con ${modo}`);
    assert.deepEqual((await stato(page)).azione,[],'toccare CAMBI non fa tornare i tasti');
  }
  console.log('✓ cambio volante: con il dito e con View');

  // un tocco sull'acqua: tornano, la levetta prende subito lo stesso dito e non parte nessun tiro
  await scena(page);await page.evaluate(()=>window.__usaPad([4]));await scena(page);assert.deepEqual((await stato(page)).azione,[]);
  const cdp=await page.context().newCDPSession(page),dito=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
  await dito('touchStart',150,250);await dito('touchMove',190,250);await page.evaluate(()=>window.__passi(2));
  const presa=await page.evaluate(()=>({leva:document.getElementById('joy').classList.contains('on'),x:window.__pallanuoto.ctrl.vx,carica:window.__pallanuoto.ctrl.charging}));
  s=await stato(page);assert.deepEqual([s.azione,s.classi,presa.leva,presa.carica],[conDito,[],true,false],'un tocco sull’acqua rimette i tasti, senza tiri');
  await dito('touchEnd');await page.evaluate(()=>window.__passi(2));
  const box=await page.locator('.tb[data-b="shoot"]').boundingBox();await page.evaluate(()=>window.__usaPad([4]));await scena(page);
  await dito('touchStart',box.x+20,box.y+20);await page.evaluate(()=>window.__passi(2));
  assert.deepEqual([(await stato(page)).azione,await page.evaluate(()=>window.__pallanuoto.ctrl.charging)],[conDito,false],'toccare dove stava TIRO rimette i tasti ma non tira');await dito('touchEnd');
  console.log('✓ un tocco sull’acqua rimette tutto, senza far partire un tiro');

  // il controller si scollega: i tasti tornano da soli
  await page.evaluate(()=>window.__usaPad([4]));assert.deepEqual((await stato(page)).azione,[]);
  await page.evaluate(()=>{window.__pad=null;dispatchEvent(new Event('gamepaddisconnected'));window.__passi(2);});assert.deepEqual((await stato(page)).classi,[],'scollegato: tasti di nuovo sullo schermo');

  // tastiera: solo i tasti del gioco, con le lettere giuste sugli schemi
  await scena(page);await page.keyboard.press('KeyZ');await page.keyboard.press('AudioVolumeUp');assert.deepEqual((await stato(page)).classi,[],'un tasto che non è del gioco non conta');
  await page.keyboard.press('ArrowUp');await scena(page);s=await stato(page);
  assert.deepEqual([s.azione,s.classi,s.schemi.map(x=>x.segno)],[[],['senza-tasti','usa-tastiera'],['Q','W','E']]);await scatta(page,'schemi-tastiera');
  const terzo=s.schemi[2].id;await page.keyboard.down('KeyE');await page.evaluate(()=>window.__passi(3));await page.keyboard.up('KeyE');
  assert.equal(await chiamato(page),terzo,'E sceglie il terzo');
  await scena(page,{espulso:true});assert.deepEqual((await stato(page)).uomo.map(x=>x[0]),['1','2','3','4']);
  await scena(page,{stanco:true});await page.evaluate(()=>window.__passi(40));assert.equal((await stato(page)).cambi,'B');
  console.log('✓ tastiera: Q W E sugli schemi, 1 2 3 4 con l’uomo in più, B sui cambi');

  // telefono piccolo e tablet: i segni stanno dentro i bottoni e non coprono la scritta
  for(const [w,h] of [[667,375],[844,390],[1180,820]]){
    await page.setViewportSize({width:w,height:h});await page.evaluate(()=>window.__usaPad([4]));await scena(page);
    const m=await page.evaluate(()=>[...document.querySelectorAll('#chiamateAttacco button')].map(b=>{const r=b.getBoundingClientRect(),t=b.querySelector('b').getBoundingClientRect();return {w:r.width,h:r.height,testo:t.top-r.top,fuori:t.right>r.right||t.left<r.left};}));
    assert.ok(m.length===3&&m.every(x=>x.w>=43.9&&x.h>=43.9&&!x.fuori&&x.testo>12),`schemi leggibili ${w}×${h} ${JSON.stringify(m)}`);
  }
  // PALOMB. sparisce con gli altri tasti: l'invito compare al suo posto, con il tasto giusto, e non copre gli schemi
  await page.setViewportSize({width:667,height:375});
  const invito=await page.evaluate(()=>{const q=document.getElementById('qte');q.innerHTML='Palombella!<small>(Y) · il portiere è fuori dai pali</small>';q.classList.add('on');
    const r=q.getBoundingClientRect(),c=document.getElementById('chiamateAttacco').getBoundingClientRect(),v=getComputedStyle(q).display!=='none';q.classList.remove('on');
    return {v,dentro:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,libero:r.left>=c.right||r.top>=c.bottom||r.bottom<=c.top};});
  assert.deepEqual(invito,{v:true,dentro:true,libero:true});
  await page.context().close();

  // sul computer non cambia nulla, a parte le lettere sugli schemi
  const pc=await apri({viewport:{width:1280,height:720}});await scena(pc);await pc.keyboard.press('ArrowUp');await scena(pc);s=await stato(pc);
  assert.deepEqual([s.azione,s.schemi.map(x=>x.segno)],[[],['Q','W','E']]);assert.ok(!(await pc.locator('#cronaca').textContent()).includes('Tocca l’acqua'));
  assert.deepEqual(errori,[]);console.log('PASS tasti sullo schermo v1.70: spariscono solo quelli dell’azione');
}finally{await browser?.close();await server.close();}
