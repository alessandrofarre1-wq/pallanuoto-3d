// LA MISURA DEGLI FPS (v2.93; Ale, 1/1: «Il gioco su iPhone va a 19-24 fps … Priorità assoluta: nessuna novità finché non è risolto»). Questa prova tiene
// ferme le cose che servono ad Ale per misurare sul telefono (src/misura.js):
// 1. SENZA LE PAROLE NELL'INDIRIZZO NON CAMBIA NIENTE: nessun passo spento, nessuna partita che parte da sola.
// 2. ?misura FA PARTIRE DA SOLA LA STESSA PARTITA: ITA–HUN giocata dal computer, con il caso fisso e un passo fisso per immagine; due avvii danno la stessa
//    partita, giocatore per giocatore.
// 3. IL CONTATORE È DIVISO: partita, pose, disegno e resto, in millesimi di secondo; con ?misura conta il tempo e, con ?senza=, dice che cosa è spento.
// 5. LA CORREZIONE CANDIDATA (?con=torsione) si accende solo a richiesta e non tocca né la partita né le pose.
// 4. GLI INTERRUTTORI (?senza=pelle,ossa,giunture,mani,palmo oppure tutto) SPENGONO DAVVERO IL DISEGNO E SOLO QUELLO: con tutto spento le ossa disegnate
//    sono altre, la pelle è quella semplice, e la partita è la stessa identica. ?senza=corpi toglie i giocatori dal disegno, con le stesse pose.
//    v2.95: le ossa si confrontano IMMAGINE PER IMMAGINE, non solo all'ultima. Le correzioni lavorano quando serve (una giuntura oltre il limite, una mano
//    nel corpo): in una singola immagine possono non cambiare niente, e dopo la v2.92 l'ultima delle 900 era proprio una di quelle (prova rossa su main).
// Uso: npm run misura
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],FOTOGRAMMI=900,MINIMO_DIVERSE=50;
// 1. senza browser: niente indirizzo, niente di spento
{ const M=await import('../src/misura.js');
  if(M.MISURA||Object.values(M.SENZA).some(Boolean))errori.push('senza indirizzo la misura o un interruttore risultano accesi');
  if(M.PASSI_MISURA.join()!=='pelle,ossa,giunture,mani,palmo')errori.push('i passi che si possono spegnere non sono più i cinque chiesti da Ale: '+M.PASSI_MISURA.join()); }
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function avvio(cerca,fotogrammi){
  const page=await browser.newPage({viewport:{width:844,height:390}});page.setDefaultTimeout(120000);const guasti=[];page.on('pageerror',e=>guasti.push(e.message));
  // l'orologio resta quello vero (i tempi del contatore si misurano davvero); le immagini le fa avanzare la prova, una alla volta
  await page.addInitScript(()=>{window.__now=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${cerca}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const misura=/[?&]misura\b/.test(cerca);
  if(misura)await page.waitForFunction(()=>window.__pallanuoto.game.autoplay===true,null,{polling:100,timeout:60000});
  else await page.waitForTimeout(1500);      // il tempo in cui la misura sarebbe partita
  const r=await page.evaluate(({fotogrammi,misura})=>{
    const H=window.__pallanuoto,G=H.game,M={SENZA:H.misura.senza,MISURA:H.misura.attiva,TEMPI:H.misura.tempi},prima={stato:G.state,autoplay:!!G.autoplay,rnd:typeof window.__rnd};
    H.renderer.render=()=>{};      // il disegno vero qui è lento e non serve: si contano i tempi, non le immagini
    const giro=n=>Math.round(n*1e4)/1e4,serie=[];
    const leggi=()=>{const o=[];for(const p of H.allPlayers){const O=p.mesh?.corpo?.ossa;if(!O)continue;for(const k of ['manoD','manoS','avamD','avamS','piedeD','piedeS'])o.push(...O[k].quaternion.toArray().map(giro));}return o;};
    // v2.95: un numero per immagine che riassume le ossa disegnate (mani, avambracci e piedi di tutti), per confrontare due avvii lungo tutta la sequenza
    const riassunto=o=>{let h=0;for(const v of o)h=(h*31+Math.round(v*1e4))|0;return h;};
    if(misura)for(let i=0;i<fotogrammi;i++){window.__passo();serie.push(riassunto(leggi()));}else for(let i=0;i<30;i++)window.__passo();
    const ossa=leggi();
    return {prima,stato:G.state,autoplay:!!G.autoplay,umani:H.teams.filter(t=>t.human).length,squadre:H.teams.map(t=>t.codice).join('-'),senza:{...M.SENZA},misura:M.MISURA,
      tempi:{...M.TEMPI},torsioni:(sk=>[1,2,3,4,5,6,7,8].map(t=>sk.boneMatrices[4*(4*sk.bones.length+t)]||0))(H.allPlayers[0].mesh.corpo.maglia.skeleton),corpiVisti:H.allPlayers.filter(p=>p.mesh.g.visible).length,pelle:{semplice:H.pelle.semplice,motivo:H.pelle.motivo},testo:document.getElementById('fps').innerText,vede:getComputedStyle(document.getElementById('fps')).display,
      partita:[G.time,G.clock,H.teams[0].score,H.teams[1].score,H.ball.x,H.ball.z,...H.allPlayers.flatMap(p=>[p.x,p.z])].map(giro).join(),ossa:ossa.join(),serie};
  },{fotogrammi,misura});
  await page.close();return {...r,guasti};
}
try{
  const normale=await avvio('',0);
  if(normale.guasti.length)errori.push('avvio normale: '+normale.guasti[0]);
  if(normale.misura||normale.autoplay||normale.prima.rnd!=='undefined'||Object.values(normale.senza).some(Boolean)||normale.stato!=='menu')errori.push('senza parole nell\'indirizzo il gioco non è quello di sempre: '+JSON.stringify({stato:normale.stato,autoplay:normale.autoplay,rnd:normale.prima.rnd,senza:normale.senza}));
  if(normale.vede!=='none')errori.push('il contatore si vede anche senza chiederlo');
  const a=await avvio('?misura',FOTOGRAMMI),b=await avvio('?misura',FOTOGRAMMI),c=await avvio('?misura&senza=tutto',FOTOGRAMMI),d=await avvio('?misura&senza=mani,palmo',120),e=await avvio('?misura&senza=corpi',FOTOGRAMMI),t=await avvio('?misura&con=torsione',FOTOGRAMMI);
  for(const [nome,r] of [['?misura',a],['?misura bis',b],['?misura&senza=tutto',c],['?misura&senza=mani,palmo',d]])if(r.guasti.length)errori.push(`${nome}: ${r.guasti[0]}`);
  if(a.squadre!=='ITA-HUN'||a.umani||!a.autoplay||!['play','stop','countdown','goal'].includes(a.stato))errori.push('con ?misura non parte ITA–HUN giocata dal computer: '+JSON.stringify({squadre:a.squadre,umani:a.umani,stato:a.stato}));
  if(a.prima.rnd!=='function')errori.push('con ?misura il caso non è quello fisso');
  if(a.partita!==b.partita)errori.push('due avvii con ?misura non danno la stessa partita');
  if(!(a.tempi.partita>0&&a.tempi.pose>0))errori.push('i tempi di partita e pose non si contano: '+JSON.stringify(a.tempi));
  for(const parola of ['fps','partita','pose','disegno','resto','ms','misura 0:'])if(!a.testo.includes(parola))errori.push(`nel contatore manca «${parola}»: ${JSON.stringify(a.testo)}`);
  if(a.vede==='none')errori.push('con ?misura il contatore non si vede');
  if(/senza/.test(a.testo))errori.push('il contatore dice «senza» anche con tutto acceso');
  if(a.pelle.semplice)errori.push('con ?misura la pelle non è quella completa: '+a.pelle.motivo);
  if(!['pelle','ossa','giunture','mani','palmo'].every(k=>c.senza[k])||c.senza.corpi)errori.push('?senza=tutto non spegne i cinque passi, e solo quelli: '+JSON.stringify(c.senza));
  if(!c.pelle.semplice||c.pelle.motivo!=='scelto')errori.push('?senza=tutto non spegne la pelle: '+JSON.stringify(c.pelle));
  if(!c.testo.includes('senza pelle, ossa, giunture, mani, palmo'))errori.push('il contatore non dice che cosa è spento: '+JSON.stringify(c.testo));
  if(c.partita!==a.partita)errori.push('con i passi spenti la partita non è più la stessa: gli interruttori devono toccare solo il disegno');
  // v2.95: in quante delle immagini le ossa disegnate cambiano spegnendo i passi (oggi 299 su 900); nessuna o quasi = gli interruttori non fanno niente
  const diverse=a.serie.filter((v,i)=>v!==c.serie[i]).length, uguali=(x,y)=>x.serie.length===y.serie.length&&x.serie.every((v,i)=>v===y.serie[i]);
  if(a.serie.length!==FOTOGRAMMI||c.serie.length!==FOTOGRAMMI)errori.push(`le ossa non sono state lette a ogni immagine: ${a.serie.length} e ${c.serie.length} su ${FOTOGRAMMI}`);
  if(diverse<MINIMO_DIVERSE)errori.push(`con i passi spenti le ossa disegnate cambiano solo in ${diverse} immagini su ${FOTOGRAMMI} (almeno ${MINIMO_DIVERSE}): gli interruttori non spengono niente`);
  if(!uguali(a,b))errori.push('due avvii con ?misura non disegnano le stesse ossa a ogni immagine');
  if(Object.keys(d.senza).filter(k=>d.senza[k]).join()!=='mani,palmo')errori.push('?senza=mani,palmo spegne altro: '+JSON.stringify(d.senza));
  if(!e.senza.corpi||e.corpiVisti||!e.testo.includes('senza corpi'))errori.push('?senza=corpi non toglie i giocatori dal disegno: '+JSON.stringify({senza:e.senza,visti:e.corpiVisti}));
  if(e.partita!==a.partita||e.ossa!==a.ossa||!uguali(a,e))errori.push('senza i corpi nel disegno la partita o le pose non sono più le stesse');
  if(!a.corpiVisti)errori.push('con ?misura i giocatori non si disegnano');
  // la correzione candidata: si accende solo a richiesta, la pelle resta quella completa (la misura d'avvio la trova giusta) e la partita non cambia
  if(t.guasti.length)errori.push('?misura&con=torsione: '+t.guasti[0]);
  if(a.torsioni.some(Boolean)||/\ncon /.test(a.testo))errori.push('la torsione per osso è accesa anche senza chiederla');
  if(!t.torsioni.some(Boolean)||!t.testo.includes('con torsione'))errori.push('?con=torsione non accende la torsione per osso: '+JSON.stringify({torsioni:t.torsioni,testo:t.testo}));
  if(t.pelle.semplice)errori.push('con la torsione per osso la misura d\'avvio non trova più giusta la pelle: '+JSON.stringify(t.pelle));
  if(t.partita!==a.partita||t.ossa!==a.ossa||!uguali(a,t))errori.push('con la torsione per osso la partita o le pose non sono più le stesse');
  if(!d.testo.includes('senza mani, palmo'))errori.push('il contatore non dice «senza mani, palmo»: '+JSON.stringify(d.testo));
  console.log(`avvio normale: stato ${normale.stato}, niente misura · ?misura: ${a.squadre} del computer, ${FOTOGRAMMI} immagini, stessa partita in due avvii · contatore: ${JSON.stringify(a.testo.split('\n').slice(3))}`);
  console.log(`?senza=tutto: pelle ${c.pelle.semplice?'semplice':'completa'}, ossa disegnate diverse in ${diverse} immagini su ${FOTOGRAMMI}, partita identica · tempi in ${FOTOGRAMMI} immagini (ms): partita ${a.tempi.partita.toFixed(0)}, pose ${a.tempi.pose.toFixed(0)} (con tutto spento ${c.tempi.pose.toFixed(0)})`);
}finally{await browser.close();await server.close();}
if(errori.length){console.error('ERRORI:\n - '+errori.join('\n - '));process.exit(1);}
console.log('OK  misura degli fps: partita fissa che parte da sola, contatore diviso, cinque interruttori che toccano solo il disegno');
