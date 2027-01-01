// v2.88 IL BRACCIO DI CHI SI ALZA DALLA NUOTATA E PASSA (npm run passa-nuoto). Ale, sui fotogrammi del caricamento: «non credo che sia tanto naturale questo
// movimento», «anche questa non ha senso». Misurato: mentre alzava la palla e la caricava il gomito finiva dietro la spalla con la mano girata per conto
// suo, e l'avambraccio risultava girato più di quanto una persona possa fare in 29 passaggi su 30.
// La prova gioca due minuti di una partita vera ITA–HUN a seme fisso e, per ogni passaggio di chi parte disteso, guarda fotogramma per fotogramma il
// braccio DISEGNATO che tiene la palla con le misure della guida delle giunture (`src/grafica/giunture.js`): quanto è girato l'avambraccio e quante pose
// hanno una giuntura di quel braccio oltre il limite di più di 20 gradi (quello che si vede a occhio). Poi rigioca la stessa partita con la regola spenta
// (BRACCIO_PASSA.spento): il difetto deve tornare, se no la prova non lo vede più. Chi passa da dritto non deve cambiare.
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),opz=(n,d)=>+(process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d),sec=opz('secondi',120);
const LIMITI={
  girato:4,        // % delle pose di chi passa dal nuoto con l'avambraccio del braccio della palla girato oltre 110 gradi: oggi 1,2; con la regola spenta 17,1
  passaggi:3,      // passaggi dal nuoto con almeno una posa così: oggi 1 su 30 (chi ha già la palla in mano alta quando comincia); con la regola spenta 29
  gravi:6,         // % delle pose con una giuntura di quel braccio oltre il limite di più di 20 gradi: oggi 1,4; con la regola spenta 19,4
  minimo:15,       // passaggi dal nuoto che la partita deve contenere perché la misura valga
  dritti:1,        // % delle pose girate oltre 110 gradi di chi passa da dritto: 0 oggi e con la regola spenta
};
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errPagina=[];
const partita=async spento=>{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>errPagina.push(e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const cb=window.__raf;if(cb)cb(window.__now);};},21);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const righe=await page.evaluate(async({sec,spento})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),PO=await import('/src/grafica/pose.js'),{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),G=H.game;
    PO.BRACCIO_PASSA.spento=spento;
    H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const righe=[],n=Math.round(sec*60);
    for(let i=0;i<n;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play')continue;
      for(let k=0;k<H.allPlayers.length;k++){const p=H.allPlayers[k];if(!p.mesh?.g?.visible||p.isGK||p.act?.kind!=='pass')continue;
        const C=p.mesh.corpo,L=p.mano==='S'?'S':'D';p.mesh.g.updateWorldMatrix(true,true);
        const M=misuraGiunture(leggiCorpo(C)),braccio=/^(avambraccio|spalla|gomito|polso)/;
        let peggio=0;for(const f of fuoriGiunture(M))if(f.quale.endsWith(L)&&braccio.test(f.quale))peggio=Math.max(peggio,f.oltre);
        righe.push({i,k,num:p.num,sq:p.team?.short||'',oriz:p.oriz||0,av:Math.abs(M['avambraccio'+L])||0,peggio});
      }
    }
    return righe;
  },{sec,spento});
  await page.close();
  // un passaggio = le pose dello stesso giocatore a fotogrammi di fila; è «dal nuoto» se comincia da disteso
  const gesti=[];for(const x of righe){const g=gesti.find(y=>y.k===x.k&&x.i-y.fine<=2);if(g){g.righe.push(x);g.fine=x.i;}else gesti.push({k:x.k,da:x.i,fine:x.i,righe:[x]});}
  const conta=gg=>{let pose=0,girate=0,gravi=0,passaggi=0;const quali=[];
    for(const g of gg){let mx=0;for(const x of g.righe){pose++;if(x.av>110)girate++;if(x.peggio>20)gravi++;mx=Math.max(mx,x.av);}if(mx>110){passaggi++;quali.push(`${g.righe[0].sq} n.${g.righe[0].num} fotogrammi ${g.da}-${g.fine}`);}}
    return {volte:gg.length,pose,girato:100*girate/Math.max(1,pose),gravi:100*gravi/Math.max(1,pose),passaggi,quali};};
  return {nuoto:conta(gesti.filter(g=>g.righe[0].oriz>.4)),dritti:conta(gesti.filter(g=>g.righe[0].oriz<=.4))};
};
let r,rSpento;
try{ r=await partita(false); rSpento=await partita(true); }finally{ await browser.close(); await server.close(); }
const dice=(x,d=1)=>x.toFixed(d).replace('.',',');
for(const [nome,x] of [['oggi',r],['con la regola spenta',rSpento]]){
  console.log(`chi si alza dalla nuotata e passa, ${nome}: ${x.nuoto.volte} passaggi, ${x.nuoto.pose} pose del braccio che tiene la palla`);
  console.log(`  avambraccio girato oltre 110 gradi nel ${dice(x.nuoto.girato)}% delle pose, in ${x.nuoto.passaggi} passaggi; una giuntura del braccio oltre il limite di più di 20 gradi nel ${dice(x.nuoto.gravi)}%`);
  console.log(`  chi passa da dritto: ${x.dritti.volte} passaggi, avambraccio girato oltre 110 gradi nel ${dice(x.dritti.girato)}% delle pose`);
}
const errori=[...errPagina.slice(0,3).map(e=>'errore nella pagina: '+e)];
const entro=(v,l,c,d=1)=>{if(!(v<=l))errori.push(`${c}: ${dice(v,d)} (limite ${dice(l,d)})`);};
if(r.nuoto.volte<LIMITI.minimo)errori.push(`solo ${r.nuoto.volte} passaggi dal nuoto in ${sec} secondi (almeno ${LIMITI.minimo}): la misura non vale`);
entro(r.nuoto.girato,LIMITI.girato,'pose con l\'avambraccio girato oltre 110 gradi, %');
entro(r.nuoto.passaggi,LIMITI.passaggi,`passaggi dal nuoto con l'avambraccio girato oltre 110 gradi (${r.nuoto.quali.slice(0,4).join('; ')})`,0);
entro(r.nuoto.gravi,LIMITI.gravi,'pose con una giuntura del braccio della palla oltre il limite di più di 20 gradi, %');
entro(r.dritti.girato,LIMITI.dritti,'chi passa da dritto, pose con l\'avambraccio girato oltre 110 gradi, %');
entro(rSpento.dritti.girato,LIMITI.dritti,'chi passa da dritto con la regola spenta, pose con l\'avambraccio girato oltre 110 gradi, %');
// con la regola spenta il difetto deve tornare: se non torna la prova non lo sa più vedere
if(!(rSpento.nuoto.girato>2*LIMITI.girato&&rSpento.nuoto.passaggi>4*LIMITI.passaggi&&rSpento.nuoto.gravi>1.5*LIMITI.gravi))errori.push(`con la regola spenta il difetto non torna (girato ${dice(rSpento.nuoto.girato)}%, ${rSpento.nuoto.passaggi} passaggi, gravi ${dice(rSpento.nuoto.gravi)}%)`);
if(errori.length){console.log('\nFAIL passa-nuoto:');for(const x of errori)console.log('  - '+x);process.exit(1);}
console.log('\nOK  chi si alza dalla nuotata e passa tiene il braccio come una persona: gomito sotto la linea spalla-mano, avambraccio non girato oltre il possibile');
