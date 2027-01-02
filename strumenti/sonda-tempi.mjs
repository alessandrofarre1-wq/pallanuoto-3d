// IL TEMPO PER IMMAGINE (v2.93; Ale, 1/1: «D'ora in poi ogni versione che tocca la grafica riporta il tempo per immagine, prima e dopo»).
// Fa giocare la partita fissa della misura (?misura: ITA–HUN del computer, caso e passo delle prove, sempre la stessa immagine per immagine) e dice quanti
// millesimi di secondo costa un'immagine su questo computer, divisi come nel contatore del gioco: partita, pose dei corpi, preparazione del disegno.
// Qui non c'è la scheda grafica: il disegno vero e gli fps li misura Ale sul telefono; questi numeri dicono solo se il lavoro del processore sale o scende.
// Uso: npm run tempi -- [--secondi=60] [--senza=mani,palmo] [--salva=prima.json] [--confronta=prima.json]
//      [--dist=<gioco costruito>] (invece dei sorgenti: per misurare una versione di prima) [--pagina=misura-v284.html] [--disegna] (con il disegno fatto dal processore, lento: dice il peso relativo, non gli fps)
//      [--punti] (v2.97: come --disegna ma su una tela di un decimo per lato: quasi niente puntini da colorare, resta il lavoro per ogni punto dei modelli,
//      quello che sul telefono di Ale pesava nel disegno dei giocatori; con --senza=corpi dice quanto costa il resto della scena)
// v3.00: in fondo dice anche i ricalcoli delle ossa per immagine (grafica/ossa-mondo.js); --senza=scorciatoie li rifà tutti come prima della v3.00.
// Prima e dopo: `npm run tempi -- --salva=prima.json` sulla versione di partenza, poi `npm run tempi -- --confronta=prima.json` con la modifica.
import path from 'node:path';import {fileURLToPath} from 'node:url';import {readFileSync,writeFileSync} from 'node:fs';import {chromium} from 'playwright';import {createServer,preview} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),arg=n=>process.argv.find(a=>a.startsWith(`--${n}=`))?.slice(n.length+3);
const secondi=+(arg('secondi')||60),senza=arg('senza')||'',dist=arg('dist'),pagina=arg('pagina')||'',punti=process.argv.includes('--punti'),disegna=punti||process.argv.includes('--disegna'),AVVIO=disegna?120:600;
const server=dist?await preview({root,logLevel:'warn',build:{outDir:path.resolve(dist)},preview:{host:'127.0.0.1',port:4610}})
  :await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}).then(async s=>{await s.listen();return s;});
const base=dist?server.resolvedUrls.local[0]:`http://127.0.0.1:${server.httpServer.address().port}/`;
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:844,height:390}});page.setDefaultTimeout(180000);page.on('pageerror',e=>console.error('ERRORE nella pagina:',e.message));
  await page.addInitScript(()=>{window.__now=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};});
  await page.goto(`${base}${pagina}?misura${senza?'&senza='+senza:''}`);
  await page.waitForFunction(()=>window.__pallanuoto?.game.autoplay===true&&window.__raf,null,{polling:100,timeout:120000});
  r=await page.evaluate(({n,avvio,disegna,punti})=>{
    const H=window.__pallanuoto,T=H.misura.tempi;if(!disegna)H.renderer.render=()=>{};
    // la tela piccola si rimette a ogni disegno: la qualità automatica del gioco non la cambia
    if(punti){const vero=H.renderer.render.bind(H.renderer);H.renderer.render=(s,c)=>{if(H.renderer.getPixelRatio()!==.1)H.renderer.setPixelRatio(.1);vero(s,c);};}
    // con il disegno si aspetta che la scheda (qui un programma) abbia finito l'immagine: leggere un punto la obbliga a finire
    const gl=H.renderer.getContext(),punto=new Uint8Array(4),finisci=()=>{if(disegna)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,punto);};
    for(let i=0;i<avvio;i++){window.__passo();finisci();}
    const prima={...T},tempi=new Float64Array(n);
    for(let i=0;i<n;i++){const t=performance.now();window.__passo();finisci();tempi[i]=performance.now()-t;}
    const ord=[...tempi].sort((a,b)=>a-b),media=ord.reduce((s,x)=>s+x,0)/n,dopo={...T},arrivo={stato:H.game.state,tempo:H.game.time,punti:H.teams.map(t=>t.score).join('-')};
    // v3.00: i ricalcoli delle ossa (quante volte three rifà la posizione di un nodo), contati dopo i tempi per non pesare sulla misura: le stesse 600
    // immagini a ogni avvio, quindi lo stesso numero su ogni computer
    let P=H.camera;while(!Object.prototype.hasOwnProperty.call(P,'updateMatrix'))P=Object.getPrototypeOf(P);
    const mondo=P.updateMatrixWorld,catena=P.updateWorldMatrix;let ricalcoli=0;
    P.updateMatrixWorld=function(f){ricalcoli++;return mondo.call(this,f);};P.updateWorldMatrix=function(a,b,c){ricalcoli++;return catena.call(this,a,b,c);};
    // senza il disegno si fa quello che three fa prima di disegnare, così il conto è quello di un'immagine vera (come nella prova ossa-ricalcoli)
    if(!disegna)H.renderer.render=(sc,c)=>{if(sc.matrixWorldAutoUpdate===true)sc.updateMatrixWorld();if(c.parent===null&&c.matrixWorldAutoUpdate===true)c.updateMatrixWorld();};
    for(let i=0;i<600;i++){window.__passo();finisci();}
    P.updateMatrixWorld=mondo;P.updateWorldMatrix=catena;
    return {versione:document.getElementById('fps').innerText.match(/v(\d+\.\d+)/)?.[1]||'?',senza:Object.keys(H.misura.senza).filter(k=>H.misura.senza[k]).join(','),fotogrammi:n,
      immagine:media,p95:ord[Math.floor(n*.95)],partita:(dopo.partita-prima.partita)/n,pose:(dopo.pose-prima.pose)/n,disegno:(dopo.disegno-prima.disegno)/n,
      ricalcoli:Math.round(ricalcoli/600),...arrivo};
  },{n:Math.round(secondi*60),avvio:AVVIO,disegna,punti});
}finally{await browser.close();await (server.close?.()??server.httpServer?.close());}
const ms=x=>x.toFixed(2).replace('.',','),riga=x=>`immagine ${ms(x.immagine)} ms (95 su 100 sotto ${ms(x.p95)}) · partita ${ms(x.partita)} · pose ${ms(x.pose)} · ${disegna?'disegno':'preparazione del disegno'} ${ms(x.disegno)}${disegna?` · resto ${ms(x.immagine-x.partita-x.pose-x.disegno)} (l'attesa del disegno fatto dal processore${punti?', su tela piccola: il lavoro per punto dei modelli':''})`:''}`;
console.log(`v${r.versione}${r.senza?' senza '+r.senza:''}, ${r.fotogrammi} immagini della partita fissa (arrivata a ${r.tempo.toFixed(0)} s, ${r.punti}), su questo computer${disegna?'':', senza scheda grafica'}:`);
console.log('  '+riga(r));
console.log(`  ricalcoli delle ossa: ${r.ricalcoli.toLocaleString('it-IT')} per immagine nelle 600 immagini dopo la misura (numero uguale su ogni computer; il tetto vale per la prova npm run ossa-ricalcoli, che conta anche i replay)`);
if(arg('salva')){writeFileSync(arg('salva'),JSON.stringify(r,null,1));console.log('  salvato in '+arg('salva'));}
if(arg('confronta')){const p=JSON.parse(readFileSync(arg('confronta'),'utf8')),d=(a,b)=>`${ms(a)} → ${ms(b)} (${b>=a?'+':''}${ms(b-a)})`;
  if(p.fotogrammi!==r.fotogrammi||p.punti!==r.punti)console.log(`  ATTENZIONE: non è la stessa partita di ${arg('confronta')} (${p.fotogrammi} immagini, ${p.punti})`);
  console.log(`  prima (v${p.versione}${p.senza?' senza '+p.senza:''}) → dopo, ms per immagine: immagine ${d(p.immagine,r.immagine)} · partita ${d(p.partita,r.partita)} · pose ${d(p.pose,r.pose)} · disegno ${d(p.disegno,r.disegno)}${p.ricalcoli?` · ricalcoli delle ossa ${p.ricalcoli} → ${r.ricalcoli}`:''}`);}
