// v1.82, esultanza del portiere dopo una parata (scelta da Ale il 24/12). Nel gioco vero, nel browser: esulta solo sulle parate difficili e a
// pericolo passato, smette se la palla torna agli avversari, e la partita con o senza esultanza è identica. Uso: npm run esultanza-portiere
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errori=[];
async function pagina(senza=false){
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  // la stessa partita senza esultanza: il modulo risponde sempre «niente»
  if(senza) await page.route(/\/src\/grafica\/esultanza-portiere\.js/,r=>r.fulfill({contentType:'text/javascript',body:'export const ESULTA_PARATA={};export const esultaParata=()=>null;'}));
  await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(async()=>{ const H=window.__pallanuoto,St=await import('/src/stato.js');H.replay.forzaRegistrazione=true;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();
    H.game.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false; });
  return page;
}
// Una gara vera del computer: quante volte esulta, quando, e un'impronta di tutto quello che è successo
const gara=page=>page.evaluate(()=>{ const H=window.__pallanuoto,G=H.game,B=H.ball,parate=new Map(),visti=new Set();let impronta=0,male=0,massimo=0,disegna=-1;
  H.cronaca.ascoltatori.push((tipo,_t,n)=>{ if(tipo==='parata'&&n?.extra?.esitoConfermato){ disegna=G.time+7;parate.set(n.p.grandeParata?.contatto||{},{v:n.p.grandeParata?.valore||0,t:G.time}); } });
  // Ogni parata qui vale come difficile (il valore ha i suoi casi sotto): così la prova non dipende da come va questa partita. Si ferma dopo
  // quattro parate; gli scheletri si disegnano solo dopo le parate e i replay dei gol si saltano (v1.91), così il tempo della prova è gioco
  for(let i=0;i<60*700&&G.time<700&&!(parate.size>=4&&G.time>disegna);i++){ H.senzaCorpi=G.time>disegna;window.__passo();H.replay.interrompiReplay();
    for(const t of H.teams){ const g=t.players[0].grandeParata; if(g) g.valore=90; }
    if(i%30===0) for(const p of H.allPlayers) impronta=(impronta*31+Math.round(p.x*1e6)+Math.round(p.z*1e6)*7+Math.round(B.x*1e6)*3+G.time*1000)%1e15;
    for(const t of H.teams){ const p=t.players[0],es=p.mesh?.corpo?.esultanzaRegistrata,f=p.parataDaFesteggiare;
      if(es?.attivo&&es.parata&&f?.da!=null){ visti.add(f); massimo=Math.max(massimo,G.time-f.da); if(B.holder===p||G.state==='play'&&B.holder&&B.holder.team!==t) male++; } } }
  return {impronta,parate:[...parate.values()].map(x=>Math.round(x.v)),esulta:visti.size,male,massimo,reti:H.teams.map(t=>t.score)}; });
try{
  const [con,senza]=await Promise.all([pagina(),pagina(true)]);
  const [a,b]=await Promise.all([gara(con),gara(senza)]);
  assert.ok(a.parate.length>=4&&a.esulta>=1,`parate viste ${a.parate.length}, esultanze ${a.esulta}`);
  assert.equal(a.impronta,b.impronta,'la partita è identica con e senza esultanza');assert.deepEqual(a.reti,b.reti);assert.equal(b.esulta,0);
  assert.equal(a.male,0,'mai con la palla in mano o agli avversari');assert.ok(a.massimo<2.3,'dura poco: '+a.massimo.toFixed(2));
  // Casi preparati: valore della parata, chi ha la palla, dove
  const casi=await con.evaluate(async()=>{ const H=window.__pallanuoto,G=H.game,B=H.ball,{esultaParata,ESULTA_PARATA:E}=await import('/src/grafica/esultanza-portiere.js'),{fight}=await import('/src/stato.js');
    const [A,D]=H.teams,p=A.players[0],c={},prova=(valore,holder,dove,fai=()=>{})=>{ Object.assign(p,{act:null,charging:false,excluded:false,uscendo:false,oriz:0,tentativoPortiere:null});fight.active=false;G.state='play';G.rigoriFinali=null;G.sfida=null;B.inRete=false;B.state='held';B.kind=null;
        B.holder=holder;Object.assign(B,{x:p.x+A.dir*dove,z:p.z});const k={};p.grandeParata={contatto:k,valore};p.parataDaFesteggiare={contatto:k,t:G.time,da:null,serie:false};fai();G.time+=E.ritardo+.02;const r=esultaParata(p);return r&&{urlo:r.contestoGol==='decisivo',r}; };
    const m=A.players[3],o=D.players[3];
    c.difficile=!!prova(E.valore+1,m,8);c.urlo=prova(E.urlo+1,m,8)?.urlo;c.braccia=prova(E.valore+1,m,8)?.urlo;c.facile=!!prova(E.valore-5,m,8);c.avversario=!!prova(90,o,5);c.inMano=!!prova(90,p,0);
    c.vicina=!!prova(90,m,1);c.fermo=!!prova(90,null,20,()=>{G.state='stop';});c.fermoMinaccia=!!prova(90,o,5,()=>{G.state='stop';});
    prova(90,m,8);const dopo=[];for(let i=0;i<20;i++){G.time+=.1;dopo.push(!!esultaParata(p));}c.continua=dopo[5];
    prova(90,m,8);G.time+=.4;const prima=!!esultaParata(p);B.holder=o;G.time+=.02;c.smette=prima&&!esultaParata(p)&&!p.parataDaFesteggiare;
    prova(90,m,8);G.time+=.4;esultaParata(p);p.act={kind:'pass',done:false};G.time+=.02;c.agisce=!esultaParata(p);p.act=null;
    p.grandeParata={contatto:{},valore:90};p.parataDaFesteggiare={contatto:{},t:G.time-1,da:null,serie:false};B.holder=m;c.altraParata=!esultaParata(p);return c; });
  assert.deepEqual(casi,{difficile:true,urlo:true,braccia:false,facile:false,avversario:false,inMano:false,vicina:false,fermo:true,fermoMinaccia:false,continua:true,smette:true,agisce:true,altraParata:true});
  assert.deepEqual(errori,[]);
  console.log(`PASS esultanza del portiere: ${a.esulta} volte su ${a.parate.length} parate, partita identica, ${Object.keys(casi).length} casi`);
}finally{ await browser.close();await server.close(); }
process.exit(0);
