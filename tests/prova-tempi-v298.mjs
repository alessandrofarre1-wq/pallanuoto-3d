// LA PROVA DEI TEMPI (v2.98). Ale, 1/1: «Dimmi cosa provare e cosa annotare» e «Se vuoi che faccia test dammi il link intero». Con ?prova il telefono
// misura da solo, su una scena ferma, quanto costa un'immagine in ogni variante del disegno dei giocatori, e mostra una tabella da fotografare
// (src/prova-tempi.js). Questa prova tiene ferme le cose che servono perché i numeri di Ale dicano il vero:
// 1. LA LISTA CORTA è quella che lo strumento ricava oggi dal modello (strumenti/campo-leggero.mjs), ed è più corta di quella leggera.
// 2. SENZA ?prova NON SUCCEDE NIENTE: nessuna tabella, nessuna variante accesa.
// 3. CON ?prova la partita fissa si ferma all'immagine stabilita e ogni variante viene misurata a ogni qualità.
// 4. OGNI VARIANTE DISEGNA DAVVERO QUELLO CHE DICE: i triangoli contati tornano con le liste (corta, e quella della v2.98), chi è lontano è
//    lontano solo dove deve e ha il suo programma solo dove deve, senza giocatori i corpi non ci sono, con la grafica Alta nessuno è lontano.
// 5. FINITA LA TABELLA IL GIOCO DISEGNA QUELLO DI PRIMA: nessun modello, materiale, livello di grafica o giocatore nascosto lasciato indietro,
//    stessa risoluzione; fin lì il gioco è rimasto fermo. Dalla v3.00 quello che il gioco manda alla scheda grafica deve essere identico, e
//    l'immagine può cambiare solo di pochi puntini (RUMORE): sul computer dei controlli la stessa scena non dà sempre la stessa immagine.
// 6. v2.99 (Ale, 2/1, con la tabella sul suo iPhone): CHI È LONTANO HA UN PROGRAMMA SUO, SENZA IL CONTO DELLA PELLE, E SI VEDE COME PRIMA. Sulla
//    scena ferma il programma di chi è lontano non contiene la pelle, il suo interruttore, la luce della piega del gomito né le forme del viso, e
//    l'immagine è quella del programma di tutti (v2.98) a meno della luce del gomito: pochi puntini, quasi nessuno con una differenza che si veda.
// 7. v2.99 (Ale, 2/1: «basterebbe aumentare la durata del tuo test automatico e te ne renderesti conto da solo»): DOPO LA TABELLA LA PARTITA
//    RIPARTE E VIENE MISURATA NEL TEMPO, una colonna per minuto: immagini al secondo, secondo peggiore, qualità, livello di grafica e i
//    millesimi del contatore. Alla fine il gioco si ferma e resta a schermo la tabella intera. La lista corta è diventata quella normale di
//    chi è lontano: l'immagine cambia poco rispetto alla lista della v2.98.
// Uso: npm run prova-tempi
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
import { costruisciListaLontano } from '../strumenti/campo-leggero.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],note=[];
const leggi=nome=>JSON.parse(fs.readFileSync(path.join(root,'src/grafica/modelli',nome),'utf8'));
const campo=leggi('campo-indici.json'),lontano=leggi('lontano-indici.json');

// 1. la lista corta
{ const oggi=await costruisciListaLontano();
  if(oggi.sha256!==lontano.sha256||oggi.indici.length!==lontano.indici.length||oggi.indici.some((v,i)=>v!==lontano.indici[i]))errori.push('la lista corta salvata non è quella che lo strumento ricava oggi dal modello: npm run campo-leggero');
  if(lontano.vertici!==campo.vertici||lontano.triangoliOriginali!==campo.triangoliOriginali)errori.push('la lista corta e quella leggera non vengono dallo stesso modello');
  if(lontano.indici.length!==3*lontano.triangoli||lontano.indici.some(v=>!(v>=0&&v<lontano.vertici)))errori.push('la lista corta ha indici fuori dal modello');
  let schiacciati=0;for(let t=0;t<lontano.indici.length;t+=3){const [a,b,c]=lontano.indici.slice(t,t+3);if(a===b||b===c||a===c)schiacciati++;}
  if(schiacciati)errori.push(`${schiacciati} triangoli della lista corta hanno due punti uguali`);
  if(!(lontano.triangoli<.65*campo.triangoli))errori.push(`la lista corta ha ${lontano.triangoli} triangoli, quella leggera ${campo.triangoli}: deve toglierne almeno un terzo`);
  if(!(lontano.corpo.errore<=.0081))errori.push(`la lista corta sposta la superficie di ${lontano.corpo.errore} (parti della grandezza del modello): più di un centimetro e mezzo`);
  note.push(`lista corta ${lontano.triangoli} triangoli (leggera ${campo.triangoli}, completa ${campo.triangoliOriginali}), ${lontano.puntiUsati} punti usati (leggera ${campo.puntiUsati})`); }

// 5 (v3.00). Dopo la tabella il gioco deve disegnare quello che disegnava prima. Sul computer dei controlli il disegno lo fa il processore e
// la stessa scena non dà sempre la stessa immagine fino all'ultimo gradino. Misurato lì (2/1, tre prove fallite su quattro con «identica al
// puntino»): un puntino su 408.960, al bordo di una riserva in panchina, diverso di 2 su 1020; ridisegnata subito, identica a prima; tutto
// quello che il gioco manda alla scheda grafica identico. Perciò la prova guarda due cose:
// - quello che il gioco manda alla scheda grafica, preso dentro il disegno (posti di tutti gli oggetti, liste e copie disegnate, ossa, forme
//   del viso, materiali con i loro valori, camera, misure della tela, triangoli e chiamate): deve essere identico;
// - l'immagine: può cambiare al massimo in RUMORE.puntini puntini. Se cambia, la prova lo scrive e salva le due immagini.
const RUMORE=Object.freeze({puntini:20});
const preparaImpronta=async()=>{
  const H=window.__pallanuoto,S=await import('/src/grafica/scena.js'),R=H.renderer,gl=R.getContext(),tela=R.domElement;
  const b8=new ArrayBuffer(8),f64=new Float64Array(b8),u32=new Uint32Array(b8),mix=(h,x)=>Math.imul(h^x,16777619)>>>0,num=(h,x)=>{f64[0]=x;return mix(mix(h,u32[0]),u32[1]);};
  const valore=(h,v,giro=0)=>{
    if(v==null||giro>5)return h; if(typeof v==='number')return num(h,v); if(typeof v==='boolean')return mix(h,v?1:2); if(typeof v!=='object')return h; if(v.isTexture)return mix(h,v.id);
    if(ArrayBuffer.isView(v)||Array.isArray(v)){for(let i=0;i<v.length&&i<4096;i++)h=valore(h,v[i],giro+1);return h;}
    if(typeof v.toArray==='function')return valore(h,v.toArray(),giro+1); if('value' in v)return valore(h,v.value,giro+1);
    for(const k of Object.keys(v).sort())h=valore(h,v[k],giro+1); return h; };
  window.__persi=0;tela.addEventListener('webglcontextlost',()=>window.__persi++);
  window.__puntini=()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);return {w,h,b};};
  const impronta=()=>{
    let posti=2166136261,copie=2166136261,ossa=2166136261,forme=2166136261,materiali=2166136261,camera=2166136261,nodi=0,inVista=0;const conti=[],visti=new Set();
    S.scene.traverse(o=>{
      nodi++;for(const e of o.matrixWorld.elements)posti=num(posti,e);
      let v=true;for(let q=o;q;q=q.parent)if(!q.visible){v=false;break;}
      if(!v||!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;
      inVista++;const g=o.geometry;if(g)copie=num(num(num(num(copie,g.id),g.drawRange.start),Number.isFinite(g.drawRange.count)?g.drawRange.count:-1),g.index?g.index.count:-1);
      if(o.isInstancedMesh){ if(o.count)conti.push(`${o.name||'senza nome'} ${o.count}`); const a=o.instanceMatrix.array;for(let i=0;i<o.count*16;i++)copie=num(copie,a[i]);
        for(const at of Object.values(g.attributes))if(at.isInstancedBufferAttribute)for(let i=0,n=Math.min(at.array.length,o.count*at.itemSize);i<n;i++)copie=num(copie,at.array[i]); }
      if(o.isSkinnedMesh&&o.skeleton?.boneMatrices)for(const x of o.skeleton.boneMatrices)ossa=num(ossa,x);
      if(o.morphTargetInfluences)for(const x of o.morphTargetInfluences)forme=num(forme,x);
      for(const m of [].concat(o.material||[])){ materiali=mix(materiali,m.id); if(visti.has(m))continue; visti.add(m);
        materiali=valore(materiali,[m.opacity,m.visible,m.transparent,m.depthWrite,m.depthTest,m.side,m.blending,m.color,m.emissive,m.roughness,m.metalness,m.map,m.envMapIntensity]);
        // i valori che three ha dato al programma di questo materiale, compresi quelli aggiunti dal gioco
        for(const u of new Set([m.uniforms,R.properties.get(m).uniforms]))if(u)for(const k of Object.keys(u).sort())materiali=valore(mix(materiali,k.length),u[k]); } });
    for(const e of [...H.camera.matrixWorld.elements,...H.camera.projectionMatrix.elements])camera=num(camera,e);
    return {'posti degli oggetti':posti,'liste e copie disegnate':copie,ossa,'forme del viso':forme,'materiali e loro valori':materiali,camera,nodi,'oggetti in vista':inVista,'copie per oggetto':conti.join(', '),
      triangoli:R.info.render.triangles,chiamate:R.info.render.calls,tela:`${gl.drawingBufferWidth}×${gl.drawingBufferHeight}`,pagina:`${tela.clientWidth}×${tela.clientHeight} in ${innerWidth}×${innerHeight}`,risoluzione:R.getPixelRatio()};
  };
  // l'impronta si prende alla fine del disegno, quando chi è lontano ha ancora addosso il modello e il programma con cui è stato disegnato
  window.__disegnaConImpronta=()=>{
    const sua=Object.hasOwn(S.scene,'onAfterRender'),vecchia=S.scene.onAfterRender;let presa=null;
    S.scene.onAfterRender=function(...a){presa=impronta();return vecchia.apply(this,a);};
    try{const scelti=H.__ridisegna();presa['giocatori leggeri, lontani e pieni']=JSON.stringify(scelti);return presa;}
    finally{if(sua)S.scene.onAfterRender=vecchia;else delete S.scene.onAfterRender;} };
  window.__diversi=(a,v)=>{
    if(a.w!==v.w||a.h!==v.h)return {misure:`${a.w}×${a.h} e ${v.w}×${v.h}`};
    let n=0,forti=0,massimo=0,x0=a.w,x1=-1,y0=a.h,y1=-1;
    for(let k=0;k<a.b.length;k+=4){const d=Math.abs(a.b[k]-v.b[k])+Math.abs(a.b[k+1]-v.b[k+1])+Math.abs(a.b[k+2]-v.b[k+2])+Math.abs(a.b[k+3]-v.b[k+3]);if(!d)continue;
      n++;if(d>30)forti++;if(d>massimo)massimo=d;const p=k/4,x=p%a.w,y=a.h-1-(p-x)/a.w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    return {n,forti,massimo,punti:a.w*a.h,riquadro:n?`nel riquadro da ${x0},${y0} a ${x1},${y1} (dall'angolo in alto a sinistra)`:''}; };
};

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function pagina(cerca){
  // un telefono piccolo in orizzontale, con due qualità da provare (1 e 1,5)
  const page=await (await browser.newContext({viewport:{width:568,height:320},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage();page.setDefaultTimeout(600000);
  const guasti=[],voci=[];page.on('pageerror',e=>guasti.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')voci.push(m.text().slice(0,160));});
  // il tempo del gioco lo fa avanzare la prova, un'immagine alla volta; l'orologio vero resta a disposizione della misura (misura.js, adesso)
  await page.addInitScript(()=>{window.__now=0;window.__vero=performance.now.bind(performance);performance.now=()=>window.__now;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const f=window.__raf;window.__raf=null;f&&f(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${cerca}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.waitForFunction(()=>window.__pallanuoto.game.autoplay===true,null,{polling:100,timeout:60000});
  // fino all'immagine della prova il disegno vero non serve ed è lento
  await page.evaluate(()=>{const H=window.__pallanuoto;window.__disegnoVero=H.renderer.render;H.renderer.render=()=>{};});
  return {page,guasti,voci};
}
const stato=page=>page.evaluate(async()=>{
  const H=window.__pallanuoto,D=await import('/src/grafica/dettaglio-giocatori.js');
  return {fase:H.provaTempi().fase,tempo:H.game.time,stato:H.game.state,tabella:!!document.getElementById('provaTempi'),variante:{...D.varianteProva,lista:!!D.varianteProva.lista,materiale:!!D.varianteProva.materiale},
    rapporto:H.renderer.getPixelRatio(),livello:H.qualita.livello,preferenza:H.qualita.preferenza,
    giocatori:H.allPlayers.filter(p=>p.mesh?.corpo?.maglia).map(p=>{const K=p.mesh.corpo;return {visibile:p.mesh.g.visible,completo:K.maglia.geometry===K.geometriaCompleta,fisico:!!K.maglia.material.isMeshPhysicalMaterial&&K.maglia.material!==K.materialeLontano,semplice:K.u.pelleSemplice.value,tenuto:!!K.materialeVero};})};
});
try{
  // 2. senza ?prova: la stessa partita di ?misura, oltre l'immagine della prova
  { const {page,guasti}=await pagina('?misura');
    await page.evaluate(()=>{const G=window.__pallanuoto.game;let n=0;for(let i=0;i<4000&&n<560;i++){window.__passo();if(G.state==='play')n++;}});
    const s=await stato(page);
    if(s.fase!=='spenta'||s.tabella)errori.push(`senza ?prova la prova dei tempi risulta «${s.fase}»${s.tabella?' e la tabella è a schermo':''}`);
    if(s.variante.intero||s.variante.lista||s.variante.materiale)errori.push('senza ?prova una variante del disegno risulta accesa');
    if(!(s.tempo>9.5))errori.push(`senza ?prova la partita doveva andare avanti oltre l'immagine della prova: è a ${s.tempo.toFixed(1)} s`);
    if(guasti.length)errori.push('errori in pagina senza ?prova: '+guasti.slice(0,2).join(' | '));
    await page.context().close(); }
  // 3-7. con ?prova e una partita lunga di dodici secondi (un quinto di minuto, una colonna)
  { const {page,guasti,voci}=await pagina('?prova=0.2');
    await page.waitForFunction(()=>{const H=window.__pallanuoto;for(let i=0;i<20&&H.provaTempi().fase==='attesa';i++)window.__passo();return H.provaTempi().fase!=='attesa';},null,{polling:50,timeout:300000});
    // il gioco è fermo: la scena com'è prima della tabella, fotografata dalla tela
    await page.evaluate(preparaImpronta);
    const prima=await page.evaluate(()=>{const H=window.__pallanuoto;H.renderer.render=window.__disegnoVero;H.renderer.info.reset();const impronta=window.__disegnaConImpronta();
      const tela=H.renderer.domElement.toDataURL('image/png');window.__prima={puntini:window.__puntini(),impronta};
      return {tela,tempo:H.game.time,rapporto:H.renderer.getPixelRatio(),visibili:H.allPlayers.filter(p=>p.mesh.g.visible).length,livello:H.qualita.livello,preferenza:H.qualita.preferenza};});
    // 6. la stessa scena con il programma di chi è lontano e con quello di tutti, e con la lista corta e con quella della v2.98: i programmi
    // in uso e le differenze puntino per puntino
    const confronto=await page.evaluate(async()=>{
      const H=window.__pallanuoto,D=await import('/src/grafica/dettaglio-giocatori.js'),R=H.renderer,gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const foto=()=>{R.info.reset();const s={...H.__ridisegna()},b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);return {b,s,triangoli:R.info.render.triangles};};
      const diversi=(a,v)=>{let n=0,forti=0;for(let k=0;k<a.b.length;k+=4){const d=Math.abs(a.b[k]-v.b[k])+Math.abs(a.b[k+1]-v.b[k+1])+Math.abs(a.b[k+2]-v.b[k+2]);if(d>0)n++;if(d>30)forti++;}return {n,forti};};
      const a=foto();let v,l;D.varianteProva.intero=true;try{v=foto();}finally{D.varianteProva.intero=false;}
      const K=H.allPlayers.find(p=>p.mesh?.corpo?.geometriaLontana&&!p.mesh.riserva).mesh.corpo,g=new K.geometriaLontana.constructor();
      for(const [nome,dato] of Object.entries(K.geometriaLontana.attributes))g.setAttribute(nome,dato);g.setIndex(K.geometriaCampo.index);
      D.varianteProva.lista=g;try{l=foto();}finally{D.varianteProva.lista=null;}
      const vertici=R.info.programs.map(pr=>gl.getShaderSource(pr.vertexShader)||'').filter(x=>/uFisicoAtleta/.test(x)&&/scartoFisicoAtleta\(position/.test(x)),diLontano=vertici.filter(x=>/#define CORPO_LONTANO/.test(x));
      return {punti:w*h,programma:diversi(a,v),lista:diversi(a,l),leggero:a.s,intero:v.s,triangoli:a.triangoli,triangoliV298:l.triangoli,conPelle:vertici.filter(x=>!/#define CORPO_LONTANO/.test(x)&&/bool pelleViva=pelleSemplice<\.5;/.test(x)).length,
        lontani:diLontano.length,pesanti:diLontano.filter(x=>/pelleTavole|pelleSemplice|pelleViva|indiceBraccio|#define USE_MORPHTARGETS/.test(x)).length};});
    // la tabella: fino a quando la partita riparte
    await page.waitForFunction(()=>{window.__passo();return window.__pallanuoto.provaTempi().fase!=='misura';},null,{polling:50,timeout:580000});
    // la stessa scena ridisegnata dopo la tabella (la tela si legge subito dopo il disegno, prima che il browser la svuoti)
    const dopo=await page.evaluate(()=>{const H=window.__pallanuoto;H.renderer.info.reset();const impronta=window.__disegnaConImpronta(),tela=H.renderer.domElement.toDataURL('image/png');
      // i puntini e l'impronta di adesso contro quelli di prima, e la stessa scena disegnata un'altra volta
      const P=window.__prima,puntini=window.__puntini();H.renderer.info.reset();H.__ridisegna();const ancora=window.__puntini();
      const spiega={diversi:window.__diversi(P.puntini,puntini),ancora:window.__diversi(puntini,ancora),ancoraPrima:window.__diversi(P.puntini,ancora),persi:window.__persi,perso:H.renderer.getContext().isContextLost(),
        cambia:Object.keys(impronta).filter(k=>impronta[k]!==P.impronta[k]).map(k=>`${k} (${P.impronta[k]} → ${impronta[k]})`)};
      return {tela,spiega,fase:H.provaTempi().fase,esito:H.provaTempi().esito,turni:H.provaTempi().turni};});
    const s=await stato(page),e=dopo.esito,riga=nome=>e.righe.find(r=>r.nome===nome);
    // 3. tutte le varianti, a tutte le qualità
    if(dopo.fase!=='partita')errori.push(`finita la tabella la partita doveva ripartire: fase «${dopo.fase}»`);
    if(e.qualita.join()!=='1,1.5')errori.push('le qualità provate dovevano essere 1 e 1,5: '+e.qualita.join());
    if(e.righe.length!==8||dopo.turni!==8*3*2)errori.push(`varianti ${e.righe.length}, turni ${dopo.turni}: attese 8 varianti per 3 giri a 2 qualità`);
    for(const r of e.righe)for(const q of e.qualita)if(!(r.media[q]>0&&r.n[q]>=12))errori.push(`«${r.nome}» a qualità ${q}: ${r.n[q]||0} disegni, ${r.media[q]} ms`);
    // 4. ogni variante disegna quello che dice
    const adesso=riga('come adesso'),v298=riga('come nella v2.98'),lista=riga('lista della v2.98'),tinta=riga('tinta unita'),colore=riga('colore semplice'),senza=riga('senza giocatori'),fluida=riga('grafica fluida'),alta=riga('grafica alta'),n=adesso.lontani;
    if(!(n>=12))errori.push(`all'immagine della prova i giocatori lontani dovevano essere quasi tutti: ${n}`);
    if(v298.lontani!==n||lista.lontani!==n||tinta.lontani!==n||colore.lontani!==n||fluida.lontani!==n)errori.push('come nella v2.98, lista della v2.98, tinta unita, colore semplice e grafica fluida devono toccare gli stessi giocatori lontani');
    if(alta.lontani!==0)errori.push(`con la grafica Alta nessuno deve essere disegnato come lontano: ${alta.lontani}`);
    if(tinta.triangoli!==adesso.triangoli||colore.triangoli!==adesso.triangoli)errori.push('«tinta unita» e «colore semplice» devono disegnare gli stessi triangoli di «come adesso»');
    if(v298.triangoli!==lista.triangoli||lista.triangoli-adesso.triangoli!==n*(campo.triangoli-lontano.triangoli))errori.push(`con la lista della v2.98 ${lista.triangoli-adesso.triangoli} triangoli in più (come nella v2.98 ${v298.triangoli-adesso.triangoli}), attesi ${n*(campo.triangoli-lontano.triangoli)}`);
    // il programma di chi è lontano: in «come adesso», con la lista della v2.98 e con la grafica fluida; non dove si prova un altro programma o un altro materiale
    if(adesso.conProgramma!==n||lista.conProgramma!==n||fluida.conProgramma!==n)errori.push(`con il programma di chi è lontano: come adesso ${adesso.conProgramma}, lista della v2.98 ${lista.conProgramma}, grafica fluida ${fluida.conProgramma} (tutti ${n})`);
    if(v298.conProgramma||tinta.conProgramma||colore.conProgramma||senza.conProgramma||alta.conProgramma)errori.push('«come nella v2.98», «tinta unita», «colore semplice», «senza giocatori» e «grafica alta» non devono usare il programma di chi è lontano');
    if(!(senza.triangoli<=adesso.triangoli-n*lontano.triangoli&&senza.oggetti<=adesso.oggetti-n))errori.push(`senza giocatori: ${senza.triangoli} triangoli e ${senza.oggetti} oggetti (come adesso ${adesso.triangoli} e ${adesso.oggetti})`);
    if(!(alta.triangoli>=lista.triangoli))errori.push(`con la grafica Alta ${alta.triangoli} triangoli: almeno quelli della lista leggera per tutti (${lista.triangoli})`);
    // 5. dopo la tabella tutto com'era, e fin lì il gioco fermo
    { const x=dopo.spiega,d=x.diversi,quanti=y=>y.misure?`una tela di ${y.misure}`:`${y.n} puntini`;
      const poi=`disegnata un'altra volta, ${quanti(x.ancora)} diversi dal disegno di dopo e ${quanti(x.ancoraPrima)} da quello di prima`+(x.persi||x.perso?`; contesto grafico perso ${x.persi} volte${x.perso?' e non tornato':''}`:'')+(voci.length?`; la pagina ha scritto: ${voci.slice(-3).join(' | ')}`:'');
      if(x.cambia.length)errori.push(`finita la tabella il gioco non manda più alla scheda grafica quello di prima: ${x.cambia.join('; ')}`);
      if(dopo.tela!==prima.tela){
        const cartella=path.join(root,'tests/screenshot/prova-tempi');
        fs.mkdirSync(cartella,{recursive:true});for(const [nome,f] of [['prima',prima],['dopo',dopo]])fs.writeFileSync(path.join(cartella,nome+'.png'),Buffer.from(f.tela.split(',')[1],'base64'));
        if(d.misure||!(d.n<=RUMORE.puntini))errori.push('finita la tabella il disegno non è più quello di prima: '+(d.misure?`la tela misura ${d.misure}`:`${d.n} puntini diversi su ${d.punti} (ammessi ${RUMORE.puntini}; ${d.forti} con una differenza sopra 30 su 1020, la più grande ${d.massimo})${d.riquadro&&', '+d.riquadro}`)+`; ${poi}; le due immagini sono in tests/screenshot/prova-tempi`);
        else note.push(`dopo la tabella il gioco manda alla scheda grafica le stesse cose di prima; l'immagine cambia in ${d.n} puntini su ${d.punti} (ammessi ${RUMORE.puntini}; il più diverso ${d.massimo} su 1020${d.riquadro&&', '+d.riquadro}): qui il disegno lo fa il processore; ${poi}`);
      } }
    if(s.rapporto!==prima.rapporto)errori.push(`finita la tabella la risoluzione è ${s.rapporto}, prima ${prima.rapporto}`);
    if(s.livello!==prima.livello||s.preferenza!==prima.preferenza)errori.push(`finita la tabella il livello di grafica è ${s.livello} (scelta ${s.preferenza}), prima ${prima.livello} (${prima.preferenza})`);
    if(s.variante.intero||s.variante.lista||s.variante.materiale)errori.push('finita la tabella una variante è rimasta accesa');
    const guastiG=s.giocatori.filter(g=>!g.completo||!g.fisico||g.semplice||g.tenuto).length,visibili=s.giocatori.filter(g=>g.visibile).length;
    if(guastiG)errori.push(`finita la tabella ${guastiG} giocatori non hanno più il loro modello o il loro materiale`);
    if(visibili!==prima.visibili)errori.push(`finita la tabella i giocatori visibili sono ${visibili}, prima ${prima.visibili}`);
    if(s.tempo!==prima.tempo||s.stato!=='play')errori.push(`durante la tabella il gioco doveva restare fermo: da ${prima.tempo} a ${s.tempo} s, stato ${s.stato}`);
    // 6. il programma di chi è lontano, la lista corta e la loro immagine
    const c=confronto;
    if(!(c.leggero.lontani>=12&&c.leggero.conProgramma===c.leggero.lontani&&c.intero.lontani===c.leggero.lontani&&c.intero.conProgramma===0))errori.push(`sulla scena ferma: ${c.leggero.lontani} lontani di cui ${c.leggero.conProgramma} con il loro programma; con il programma di tutti ${c.intero.lontani} lontani di cui ${c.intero.conProgramma} con quello loro`);
    if(!(c.lontani>=1&&c.pesanti===0&&c.conPelle>=1))errori.push(`programmi dei corpi: ${c.conPelle} con la pelle (almeno uno), ${c.lontani} di chi è lontano (almeno uno), di cui ${c.pesanti} con dentro ancora la pelle, la luce del gomito o le forme del viso (nessuno)`);
    if(!(c.programma.n<=.002*c.punti&&c.programma.forti<=.0001*c.punti))errori.push(`con il programma di chi è lontano l'immagine cambia in ${c.programma.n} puntini su ${c.punti}, ${c.programma.forti} con una differenza che si vede: ammessi ${Math.floor(.002*c.punti)} e ${Math.floor(.0001*c.punti)} (la luce della piega del gomito)`);
    if(c.triangoliV298-c.triangoli!==c.leggero.lontani*(campo.triangoli-lontano.triangoli))errori.push(`sulla scena ferma la lista corta toglie ${c.triangoliV298-c.triangoli} triangoli, attesi ${c.leggero.lontani*(campo.triangoli-lontano.triangoli)}`);
    if(!(c.lista.n<=.015*c.punti&&c.lista.forti<=.004*c.punti))errori.push(`con la lista corta l'immagine cambia in ${c.lista.n} puntini su ${c.punti}, ${c.lista.forti} con una differenza che si vede: ammessi ${Math.floor(.015*c.punti)} e ${Math.floor(.004*c.punti)}`);
    note.push(`programma di chi è lontano: senza pelle, luce del gomito e forme del viso; l'immagine cambia in ${c.programma.n} puntini su ${c.punti} (${c.programma.forti} con una differenza sopra 30 su 765)`);
    note.push(`lista corta al posto di quella della v2.98: ${c.triangoliV298-c.triangoli} triangoli in meno, l'immagine cambia in ${c.lista.n} puntini su ${c.punti} (${c.lista.forti} sopra 30 su 765)`);
    note.push(`fermo a ${prima.tempo.toFixed(2)} s di gioco, ${n} giocatori lontani; ${dopo.turni} turni; qui (disegno fatto dal processore) a qualità 1: `+e.righe.map(r=>`${r.nome} ${r.media[1].toFixed(0)}`).join(', ')+' ms');
    // 7. la partita lunga, senza il disegno vero (qui lo farebbe il processore, lentissimo)
    await page.evaluate(()=>{window.__pallanuoto.renderer.render=()=>{};});
    await page.waitForFunction(()=>{const H=window.__pallanuoto;for(let i=0;i<60&&H.provaTempi().fase!=='fine';i++)window.__passo();return H.provaTempi().fase==='fine';},null,{polling:20,timeout:300000});
    const fine=await page.evaluate(()=>{const H=window.__pallanuoto,t0=H.game.time;for(let i=0;i<40;i++)window.__passo();
      return {tempo:t0,poi:H.game.time,esito:H.provaTempi().esito,testo:document.getElementById('provaTempi')?.innerText||''};});
    const t=fine.esito.tratti,ultimo=await stato(page);
    if(t.length!==2||t[0].nome!=='inizio')errori.push(`colonne della partita nel tempo: ${t.map(x=>x.nome).join(', ')} (attese inizio e una di dodici secondi)`);
    else{
      if(t[0].n!==380)errori.push(`la colonna «inizio» conta ${t[0].n} immagini: attese 380 (dalla 120 alla 500)`);
      if(!(t[1].ms>=12000&&t[1].ms<12100&&Math.abs(t[1].n-720)<=2))errori.push(`la colonna della partita lunga dura ${t[1].ms.toFixed(0)} ms per ${t[1].n} immagini: attesi dodici secondi e 720 immagini`);
      for(const x of t){
        if(!(Math.abs(x.fps-60)<.01&&Math.abs(x.peggiore-60)<.01))errori.push(`colonna «${x.nome}»: ${x.fps} immagini al secondo, secondo peggiore ${x.peggiore} (qui il tempo lo fa avanzare la prova: 60)`);
        if(!(x.partita>0&&x.pose>0&&x.disegno>0&&x.resto>=0&&x.qualita>0&&['fluida','bilanciata','alta'].includes(x.livello)))errori.push(`colonna «${x.nome}» incompleta: ${JSON.stringify(x)}`);
      }
    }
    if(!(fine.tempo>prima.tempo+10))errori.push(`dopo la tabella la partita doveva andare avanti di dodici secondi: da ${prima.tempo.toFixed(1)} a ${fine.tempo.toFixed(1)} s`);
    if(fine.poi!==fine.tempo)errori.push('finita la prova il gioco doveva restare fermo');
    if(!/PROVA DEI TEMPI/.test(fine.testo)||!/Fotografa lo schermo/.test(fine.testo))errori.push('la tabella finale non è a schermo');
    for(const r of e.righe)if(!fine.testo.includes(r.nome))errori.push(`nella tabella manca la riga «${r.nome}»`);
    for(const voce of ['immagini al secondo','il secondo peggiore','qualità','grafica','partita','pose','disegno','resto','inizio'])if(!fine.testo.includes(voce))errori.push(`nella tabella manca «${voce}»`);
    if(ultimo.variante.intero||ultimo.variante.lista||ultimo.variante.materiale||ultimo.giocatori.some(g=>!g.completo||!g.fisico||g.semplice||g.tenuto))errori.push('finita la prova una variante o un modello leggero è rimasto acceso');
    if(guasti.length)errori.push('errori in pagina con ?prova: '+guasti.slice(0,2).join(' | '));
    note.push(`partita nel tempo: ${t.map(x=>`${x.nome} ${Math.round(x.fps)} immagini al secondo, partita ${x.partita.toFixed(1)} · pose ${x.pose.toFixed(1)} · disegno ${x.disegno.toFixed(1)} ms, grafica ${x.livello}`).join('; ')}`);
    await page.context().close(); }
}finally{await browser.close();await server.close();}
for(const n of note)console.log('  '+n);
if(errori.length){console.error('\nERRORI:\n- '+errori.join('\n- '));process.exit(1);}
console.log('OK  prova dei tempi: senza ?prova niente; con ?prova otto varianti misurate a due qualità, ognuna disegna quello che dice, e il disegno torna quello di prima; poi la partita riparte, viene misurata nel tempo e la tabella resta a schermo; chi è lontano ha il suo programma e la lista corta e si vede come prima');
