// I RICALCOLI DELLE OSSA (v3.00). Ale, 1/1: «riduci gli updateWorldMatrix ripetuti»; 2/1: «mi ricordo fossero stati settati dei vincoli … entrambi i
// vincoli devono essere rispettati». I limiti contavano solo oggetti e triangoli: il lavoro delle pose (pelle, giunture, mani, palla nel palmo) è
// cresciuto senza toccarli. Questa prova conta quel lavoro e tiene ferme le scorciatoie che lo riducono (src/grafica/ossa-mondo.js):
// 1. STESSI NUMERI: la partita fissa di ?misura giocata con le scorciatoie e senza (?senza=scorciatoie, cioè tutti i ricalcoli di prima) dà le stesse
//    matrici per ogni nodo della scena, cifra per cifra, in ogni immagine, come le disegnerebbe three (corpi, palla, arbitro, pubblico, camera). Le
//    immagini sono 4.200: due gol, con esultanza e replay. Una scorciatoia che salta un ricalcolo che serviva qui si vede subito.
// 2. IL TERZO LIMITE: i ricalcoli per immagine (quante volte three rifà la posizione di un nodo: updateMatrixWorld e updateWorldMatrix) restano sotto
//    RICALCOLI_OSSA.tetto. Il numero è lo stesso su ogni computer. Un passo nuovo che lo supera si chiede ad Ale, come per oggetti e triangoli.
// 3. LE SCORCIATOIE SERVONO: con loro i ricalcoli sono almeno un quarto in meno.
// Uso: npm run ossa-ricalcoli
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
import { RICALCOLI_OSSA, SCORCIATOIE } from '../src/grafica/ossa-mondo.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],IMMAGINI=RICALCOLI_OSSA.immagini;
if(!SCORCIATOIE)errori.push('senza indirizzo le scorciatoie risultano spente');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(cerca){
  const page=await browser.newPage({viewport:{width:844,height:390}});page.setDefaultTimeout(600000);const guasti=[];page.on('pageerror',e=>guasti.push(e.message));
  await page.addInitScript(()=>{window.__now=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${cerca}`);
  await page.waitForFunction(()=>window.__pallanuoto?.game.autoplay===true&&window.__raf,null,{polling:100,timeout:120000});
  const r=await page.evaluate(({n})=>{
    const H=window.__pallanuoto,f=new Float64Array(1),u=new Uint32Array(f.buffer),impronte=[];let ricalcoli=0,nodi=0,gol=0,replay=0;
    H.replay.forzaRegistrazione=true;      // senza disegno vero il gioco non registra la diretta e il replay del gol non partirebbe: qui deve partire
    // il conto: ogni chiamata di three che rifà la posizione di un nodo, da chiunque arrivi
    let P=H.camera;while(!Object.prototype.hasOwnProperty.call(P,'updateMatrix'))P=Object.getPrototypeOf(P);
    const mondo=P.updateMatrixWorld,catena=P.updateWorldMatrix;
    P.updateMatrixWorld=function(forza){ricalcoli++;return mondo.call(this,forza);};P.updateWorldMatrix=function(su,giu,forza){ricalcoli++;return catena.call(this,su,giu,forza);};
    // al posto del disegno (qui lento e inutile) si fa quello che three fa prima di disegnare, e si prende l'impronta di tutte le matrici
    H.renderer.render=(s,c)=>{
      if(s.matrixWorldAutoUpdate===true)s.updateMatrixWorld();
      if(c.parent===null&&c.matrixWorldAutoUpdate===true)c.updateMatrixWorld();
      let h=2166136261>>>0,k=0;
      const mescola=o=>{const e=o.matrixWorld.elements;for(let i=0;i<16;i++){f[0]=e[i];h=Math.imul(h^u[0],16777619)>>>0;h=Math.imul(h^u[1],16777619)>>>0;}k++;};
      s.traverse(mescola);mescola(c);impronte.push(h);nodi=k;
    };
    let punti=0;
    for(let i=0;i<n;i++){window.__passo();const p=H.teams.reduce((t,x)=>t+x.score,0);if(p>punti){punti=p;gol++;}if(H.replay.osservaReplay()?.fase==='replay')replay++;}
    P.updateMatrixWorld=mondo;P.updateWorldMatrix=catena;
    return {impronte,ricalcoli:ricalcoli/n,nodi,gol,replay,senza:!!H.misura.senza.scorciatoie,tempo:H.game.time,punti:H.teams.map(t=>t.score).join('-')};
  },{n:IMMAGINI});
  await page.close();
  if(guasti.length)errori.push(`${cerca}: errori nella pagina: ${guasti.slice(0,3).join(' | ')}`);
  return r;
}
try{
  const con=await partita('?misura'),senza=await partita('?misura&senza=scorciatoie');
  if(con.senza||!senza.senza)errori.push('l\'interruttore ?senza=scorciatoie non arriva al gioco');
  if(con.impronte.length!==IMMAGINI||senza.impronte.length!==IMMAGINI)errori.push(`si aspettava un disegno per immagine: ${con.impronte.length} e ${senza.impronte.length} su ${IMMAGINI}`);
  // 1. stessi numeri in ogni immagine
  let prima=-1;for(let i=0;i<IMMAGINI;i++)if(con.impronte[i]!==senza.impronte[i]){prima=i;break;}
  if(prima>=0)errori.push(`con le scorciatoie le ossa o la scena non sono più le stesse: la prima immagine diversa è la ${prima} di ${IMMAGINI}`);
  if(con.punti!==senza.punti||con.tempo!==senza.tempo)errori.push(`non è la stessa partita: ${con.punti} a ${con.tempo} s e ${senza.punti} a ${senza.tempo} s`);
  if(con.gol<1||con.replay<60)errori.push(`nelle ${IMMAGINI} immagini serve almeno un gol con il suo replay: ${con.gol} gol, ${con.replay} immagini di replay`);
  // 2. il terzo limite
  const R=Math.round(con.ricalcoli),S=Math.round(senza.ricalcoli);
  if(!(R<=RICALCOLI_OSSA.tetto))errori.push(`ricalcoli delle ossa per immagine: ${R}, sopra il tetto di ${RICALCOLI_OSSA.tetto}. Un passo nuovo che lo supera si chiede ad Ale (CLAUDE.md, limiti iPhone)`);
  if(R<RICALCOLI_OSSA.tetto*.9)errori.push(`ricalcoli delle ossa per immagine: ${R}, più del 10% sotto il tetto di ${RICALCOLI_OSSA.tetto}: il tetto va abbassato, se no non protegge`);
  // 3. le scorciatoie servono
  if(!(R<=S*.75))errori.push(`le scorciatoie tolgono meno di un quarto dei ricalcoli: ${R} con, ${S} senza`);
  console.log(`✓ ${IMMAGINI} immagini della partita fissa (${con.punti} a ${con.tempo.toFixed(1)} s, ${con.gol} gol, ${con.replay} immagini di replay), ${con.nodi} nodi nella scena`);
  console.log(`  ricalcoli delle ossa per immagine: ${R} (tetto ${RICALCOLI_OSSA.tetto}); senza le scorciatoie ${S}; matrici ${prima<0?'identiche in ogni immagine':'DIVERSE dalla '+prima}`);
}finally{await browser.close();await server.close();}
if(errori.length){console.error('✗ ricalcoli delle ossa:\n - '+errori.join('\n - '));process.exit(1);}
console.log('✓ ricalcoli delle ossa v3.00 completo');
