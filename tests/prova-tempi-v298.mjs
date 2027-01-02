// LA PROVA DEI TEMPI (v2.98). Ale, 1/1: «Dimmi cosa provare e cosa annotare» e «Se vuoi che faccia test dammi il link intero». Con ?prova il telefono
// misura da solo, su una scena ferma, quanto costa un'immagine in ogni variante del disegno dei giocatori, e mostra una tabella da fotografare
// (src/prova-tempi.js). Questa prova tiene ferme le cose che servono perché i numeri di Ale dicano il vero:
// 1. LA LISTA CORTA è quella che lo strumento ricava oggi dal modello (strumenti/campo-leggero.mjs), ed è più corta di quella leggera.
// 2. SENZA ?prova NON SUCCEDE NIENTE: nessuna tabella, nessuna variante accesa, la lista corta non viene nemmeno scaricata.
// 3. CON ?prova la partita fissa si ferma all'immagine stabilita, ogni variante viene misurata a ogni qualità e la tabella resta a schermo.
// 4. OGNI VARIANTE DISEGNA DAVVERO QUELLO CHE DICE: i triangoli contati tornano con le liste (completa, leggera, corta), chi è lontano è lontano solo
//    dove deve, senza giocatori i corpi non ci sono.
// 5. FINITA LA PROVA IL DISEGNO È QUELLO DI PRIMA, puntino per puntino: nessun modello, materiale o giocatore nascosto lasciato indietro, stessa
//    risoluzione; e il gioco resta fermo.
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

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function pagina(cerca){
  // un telefono piccolo in orizzontale, con due qualità da provare (1 e 1,5)
  const page=await (await browser.newContext({viewport:{width:568,height:320},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage();page.setDefaultTimeout(600000);
  const guasti=[],scaricati=[];page.on('pageerror',e=>guasti.push(e.message));page.on('request',q=>{if(/lontano-indici/.test(q.url()))scaricati.push(q.url());});
  // il tempo del gioco lo fa avanzare la prova, un'immagine alla volta; l'orologio vero resta a disposizione della misura (misura.js, adesso)
  await page.addInitScript(()=>{window.__now=0;window.__vero=performance.now.bind(performance);performance.now=()=>window.__now;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const f=window.__raf;window.__raf=null;f&&f(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${cerca}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.waitForFunction(()=>window.__pallanuoto.game.autoplay===true,null,{polling:100,timeout:60000});
  // fino all'immagine della prova il disegno vero non serve ed è lento
  await page.evaluate(()=>{const H=window.__pallanuoto;window.__disegnoVero=H.renderer.render;H.renderer.render=()=>{};});
  return {page,guasti,scaricati};
}
const stato=page=>page.evaluate(async()=>{
  const H=window.__pallanuoto,D=await import('/src/grafica/dettaglio-giocatori.js');
  return {fase:H.provaTempi().fase,tempo:H.game.time,stato:H.game.state,tabella:!!document.getElementById('provaTempi'),variante:{...D.varianteProva,lista:!!D.varianteProva.lista,materiale:!!D.varianteProva.materiale},
    rapporto:H.renderer.getPixelRatio(),
    giocatori:H.allPlayers.filter(p=>p.mesh?.corpo?.maglia).map(p=>{const K=p.mesh.corpo;return {visibile:p.mesh.g.visible,completo:K.maglia.geometry===K.geometriaCompleta,fisico:!!K.maglia.material.isMeshPhysicalMaterial,semplice:K.u.pelleSemplice.value,tenuto:!!K.materialeVero};})};
});
try{
  // 2. senza ?prova: la stessa partita di ?misura, oltre l'immagine della prova
  { const {page,guasti,scaricati}=await pagina('?misura');
    await page.evaluate(()=>{const G=window.__pallanuoto.game;let n=0;for(let i=0;i<4000&&n<560;i++){window.__passo();if(G.state==='play')n++;}});
    const s=await stato(page);
    if(s.fase!=='spenta'||s.tabella)errori.push(`senza ?prova la prova dei tempi risulta «${s.fase}»${s.tabella?' e la tabella è a schermo':''}`);
    if(s.variante.vicini||s.variante.completi||s.variante.lista||s.variante.materiale)errori.push('senza ?prova una variante del disegno risulta accesa');
    if(scaricati.length)errori.push('senza ?prova la lista corta viene scaricata lo stesso');
    if(!(s.tempo>9.5))errori.push(`senza ?prova la partita doveva andare avanti oltre l'immagine della prova: è a ${s.tempo.toFixed(1)} s`);
    if(guasti.length)errori.push('errori in pagina senza ?prova: '+guasti.slice(0,2).join(' | '));
    await page.context().close(); }
  // 3-5. con ?prova
  { const {page,guasti,scaricati}=await pagina('?prova');
    await page.waitForFunction(()=>{const H=window.__pallanuoto;for(let i=0;i<20&&H.provaTempi().fase==='attesa';i++)window.__passo();return H.provaTempi().fase!=='attesa';},null,{polling:50,timeout:300000});
    // il gioco è fermo: la scena com'è prima della prova, fotografata dalla tela
    const prima=await page.evaluate(()=>{const H=window.__pallanuoto;H.renderer.render=window.__disegnoVero;H.renderer.info.reset();H.__ridisegna();
      return {tela:H.renderer.domElement.toDataURL('image/png'),tempo:H.game.time,rapporto:H.renderer.getPixelRatio(),visibili:H.allPlayers.filter(p=>p.mesh.g.visible).length,immagini:H.provaTempi().fase};});
    await page.waitForFunction(()=>{window.__passo();return window.__pallanuoto.provaTempi().fase==='fine';},null,{polling:50,timeout:580000});
    // la stessa scena ridisegnata dopo la prova (la tela si legge subito dopo il disegno, prima che il browser la svuoti)
    const dopo=await page.evaluate(()=>{const H=window.__pallanuoto;for(let i=0;i<40;i++)window.__passo();H.renderer.info.reset();H.__ridisegna();const tela=H.renderer.domElement.toDataURL('image/png');
      return {tela,esito:H.provaTempi().esito,testo:document.getElementById('provaTempi')?.innerText||'',turni:H.provaTempi().turni};});
    const s=await stato(page),e=dopo.esito,riga=nome=>e.righe.find(r=>r.nome.startsWith(nome));
    if(guasti.length)errori.push('errori in pagina con ?prova: '+guasti.slice(0,2).join(' | '));
    if(scaricati.length!==1)errori.push(`con ?prova la lista corta doveva essere scaricata una volta: ${scaricati.length}`);
    // 3. tutte le varianti, a tutte le qualità, con la tabella a schermo
    if(e.qualita.join()!=='1,1.5')errori.push('le qualità provate dovevano essere 1 e 1,5: '+e.qualita.join());
    if(e.righe.length!==7||dopo.turni!==7*3*2)errori.push(`varianti ${e.righe.length}, turni ${dopo.turni}: attese 7 varianti per 3 giri a 2 qualità`);
    for(const r of e.righe)for(const q of e.qualita)if(!(r.media[q]>0&&r.n[q]>=12))errori.push(`«${r.nome}» a qualità ${q}: ${r.n[q]||0} disegni, ${r.media[q]} ms`);
    if(!/PROVA DEI TEMPI/.test(dopo.testo)||!/Fotografa lo schermo/.test(dopo.testo))errori.push('la tabella finale non è a schermo');
    for(const r of e.righe)if(!dopo.testo.includes(r.nome))errori.push(`nella tabella manca la riga «${r.nome}»`);
    if(!(e.inPartita.fps>0))errori.push('manca il numero delle immagini al secondo in partita');
    // 4. ogni variante disegna quello che dice
    const adesso=riga('come adesso'),v296=riga('da lontano pelle'),completo=riga('modello completo'),corta=riga('da lontano lista corta'),colore=riga('da lontano colore'),tre=riga('giocatori di tre'),senza=riga('senza giocatori'),n=adesso.lontani;
    if(!(n>=12))errori.push(`all'immagine della prova i giocatori lontani dovevano essere quasi tutti: ${n}`);
    if(v296.lontani||completo.lontani)errori.push('nelle varianti «v2.96» e «modello completo» qualcuno è stato disegnato come lontano');
    if(corta.lontani!==n||colore.lontani!==n||tre.lontani!==n)errori.push('lista corta, colore semplice e tre triangoli devono toccare gli stessi giocatori lontani');
    if(v296.triangoli!==adesso.triangoli||colore.triangoli!==adesso.triangoli)errori.push('«v2.96» e «colore semplice» devono disegnare gli stessi triangoli di «come adesso»');
    if(completo.triangoli-adesso.triangoli!==n*(campo.triangoliOriginali-campo.triangoli))errori.push(`modello completo: ${completo.triangoli-adesso.triangoli} triangoli in più, attesi ${n*(campo.triangoliOriginali-campo.triangoli)}`);
    if(adesso.triangoli-corta.triangoli!==n*(campo.triangoli-lontano.triangoli))errori.push(`lista corta: ${adesso.triangoli-corta.triangoli} triangoli in meno, attesi ${n*(campo.triangoli-lontano.triangoli)}`);
    if(adesso.triangoli-tre.triangoli!==n*(campo.triangoli-1))errori.push(`tre triangoli: ${adesso.triangoli-tre.triangoli} triangoli in meno, attesi ${n*(campo.triangoli-1)}`);
    if(!(senza.triangoli<=tre.triangoli-n&&senza.oggetti<=adesso.oggetti-n))errori.push(`senza giocatori: ${senza.triangoli} triangoli e ${senza.oggetti} oggetti (con i giocatori di tre triangoli ${tre.triangoli} e ${tre.oggetti})`);
    // 5. dopo la prova tutto com'era, e il gioco fermo
    if(dopo.tela!==prima.tela)errori.push('finita la prova il disegno non è più quello di prima');
    if(s.rapporto!==prima.rapporto)errori.push(`finita la prova la risoluzione è ${s.rapporto}, prima ${prima.rapporto}`);
    if(s.variante.vicini||s.variante.completi||s.variante.lista||s.variante.materiale)errori.push('finita la prova una variante è rimasta accesa');
    const guastiG=s.giocatori.filter(g=>!g.completo||!g.fisico||g.semplice||g.tenuto).length,visibili=s.giocatori.filter(g=>g.visibile).length;
    if(guastiG)errori.push(`finita la prova ${guastiG} giocatori non hanno più il loro modello o il loro materiale`);
    if(visibili!==prima.visibili)errori.push(`finita la prova i giocatori visibili sono ${visibili}, prima ${prima.visibili}`);
    if(s.tempo!==prima.tempo||s.stato!=='play')errori.push(`durante la prova il gioco doveva restare fermo: da ${prima.tempo} a ${s.tempo} s, stato ${s.stato}`);
    note.push(`fermo a ${prima.tempo.toFixed(2)} s di gioco, ${n} giocatori lontani; ${dopo.turni} turni; qui (disegno fatto dal processore) a qualità 1: `+e.righe.map(r=>`${r.nome} ${r.media[1].toFixed(0)}`).join(', ')+' ms');
    await page.context().close(); }
}finally{await browser.close();await server.close();}
for(const n of note)console.log('  '+n);
if(errori.length){console.error('\nERRORI:\n- '+errori.join('\n- '));process.exit(1);}
console.log('OK  prova dei tempi: senza ?prova niente; con ?prova sette varianti misurate a due qualità, ognuna disegna quello che dice, e alla fine il disegno torna quello di prima');
