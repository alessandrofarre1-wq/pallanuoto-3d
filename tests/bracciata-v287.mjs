// BRACCIATA A STILE LIBERO (v2.87; Ale, 31/12: «uno che nuota a stile libero la mano la distende. Mica nuota così»; «La mano entra dentro la spalla»).
// ITA–HUN giocata dal computer. Si guardano le ossa davvero disegnate di chi nuota disteso a ritmo pieno senza palla (non il portiere, non chi fa un
// gesto, non chi sta per ricevere), braccio per braccio, secondo il punto del giro (0 = mano davanti, mezzo giro = mano al fianco):
// - davanti il braccio è disteso: quanto è piegato il gomito, e la mano è già sott'acqua;
// - la bracciata è lunga: quanta strada fa la mano da davanti al fianco, e quanto scende sotto la spalla a metà della trazione;
// - nel recupero il gomito sta più in alto della mano e la mano è fuori dall'acqua;
// E chi sta per ricevere la palla (la mano va incontro alla palla da dov'era): il polso non passa a meno di 20 cm dal centro della propria spalla, cioè
// la mano non attraversa la spalla.
// I numeri di prima sono della v2.86 sulla stessa partita: la prova li boccia tutti e cinque.
// IL PASSAGGIO DI CHI NUOTA CON LA PALLA (Ale: «o la prende con la sinistra e poi la passa alla destra, oppure ruota il corpo verso la palla»; «La mano va
// sopra la palla e non sotto»). Ogni gesto che parte nuotando con la palla sull'acqua davanti alla testa, finché la mano non l'ha alzata: la palla resta
// davanti al petto disegnato e non gli scivola di lato, la mano che la prende ci sta sopra, il polso non attraversa il petto fino all'altra spalla, la palla
// non passa dentro la testa e fuori dall'acqua non sale mai da sola, lontana dalla mano. La stessa partita si rigioca con la regola spenta (PESCA_PETTO.spenta): il difetto deve tornare, se no la prova non lo vede più.
// IL CORPO DI CHI NUOTA (v2.92; nel video di Ale di chi nuota a testa alta il busto è a 20-25 gradi sull'acqua e i piedi battono appena sotto il pelo; nel gioco
// era a 42 gradi con i piedi a 65 cm: scelta della v0.23, cambiata con il suo sì). Di chi nuota disteso a ritmo pieno si misura la linea bacino-collo
// sull'orizzontale, quanto sta alta la testa e il punto più alto di piedi e ginocchia, che non devono mai uscire dall'acqua.
// Uso: npm run bracciata [-- --secondi=120]
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),opz=(n,d)=>+(process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d),sec=opz('secondi',120);
// i limiti, con accanto quello che si misura oggi e quello che si misurava con la bracciata di prima (v2.86, stessa partita)
const LIMITI={
  piega:27,             // gradi del gomito con la mano davanti: oggi 20,9; prima 42,9
  sotto:90,             // % delle volte in cui la mano distesa è già sott'acqua: oggi 98,9; prima 51,7
  lunga:0.85,           // m che la mano fa da davanti al fianco: oggi 0,88; prima 0,80
  fonda:0.36,           // m sotto la spalla a metà trazione: oggi 0,42; prima 0,29
  gomitoAlto:93,        // % del recupero con il gomito più alto della mano: oggi 97,5 (prima 97,5: resta com'era)
  manoFuori:93,         // % del recupero con la mano fuori dall'acqua: oggi 99,1 (prima 99,0)
  riceve:0,             // pose di chi sta per ricevere con il polso addosso alla propria spalla: oggi 0 su 2030; prima 5
  busto:[20,30],        // gradi della linea bacino-collo sull'orizzontale di chi nuota: oggi 25; prima (v2.90) 42; sotto i 20 il viso finisce in acqua (v0.23)
  testa:0.05,           // m della testa sopra il pelo dell'acqua (l'osso, alla base del cranio): oggi 0,08, con la bocca a 5 cm dal pelo; prima 0,12 e 9 cm
  piedi:-0.08,          // m del punto più alto di piedi (punta compresa) e ginocchia: oggi -0,17, sempre sott'acqua; prima -0,26
  campioni:150,         // braccia misurate per secondo di gioco: oggi 348; se scende a zero la prova non sta più guardando chi nuota
  // il passaggio di chi nuota con la palla: accanto, oggi e con la regola spenta (com'era fino alla v2.86)
  pescaLato:30,         // gradi fra la palla e il davanti del petto, dalla parte opposta al braccio che la prende, finché è in acqua: oggi 22; spenta 70
  pescaCorre:0.05,      // m che la palla scivola rispetto al petto in un fotogramma: oggi 0,02; spenta 0,15
  pescaTesta:0.16,      // m fra il centro della testa e quello della palla (raggio della palla 0,11): oggi 0,20, dove la posa la tiene alla fine; spenta 0,04
  pescaSpalla:0.22,     // m fra il polso e la spalla dell'altro braccio: oggi 0,30; spenta 0,08
  pescaSopra:0.05,      // m del polso sopra il centro della palla da quando la mano c'è arrivata a quando la palla comincia a salire: oggi 0,09
  pescaSola:0.30,       // m fra il polso e il centro della palla quando la palla è fuori dall'acqua (in mano sono 0,14): oggi al massimo 0,26, mai da sola per aria
  pescaInTempo:0.4,     // parte dei gesti in cui la mano è sulla palla prima che salga: oggi 14 su 27 (negli altri il gesto dura due o tre decimi e la mano parte dal fianco: la raggiunge mentre sale); spenta 0
  pescaVolte:8,         // secondi di gioco per ogni gesto partito a nuoto con la palla in acqua: oggi 27 volte in 120 s
};
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r,rSpenta;const errPagina=[];
const partita=async spenta=>{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>errPagina.push(e.message));
  await page.addInitScript(()=>{let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const cb=window.__raf;if(cb)cb(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const ris=await page.evaluate(async({sec,spenta})=>{
    const THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'));
    const H=window.__pallanuoto,St=await import('/src/stato.js'),S3=await import('/src/grafica/scena.js'),PO=await import('/src/grafica/pose.js'),G=H.game;H.renderer.render=()=>{};
    PO.PESCA_PETTO.spenta=spenta;
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const s=new THREE.Vector3(),e=new THREE.Vector3(),m=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),di=new Map();
    const W=o=>new THREE.Vector3().setFromMatrixPosition(o.matrixWorld),inCorso=new Map(),gr=x=>x*180/Math.PI,mezzo=x=>Math.atan2(Math.sin(x),Math.cos(x));
    const M={pesche:[],corpi:0,busto:0,testa:0,piedi:-9,campioni:0,davanti:0,piega:0,sotto:0,avanti:0,fianco:0,indietro:0,trazione:0,fonda:0,recupero:0,gomitoAlto:0,manoFuori:0,riceve:0,riceveSpalla:0,riceveChi:[]};
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'){di.clear();continue;}
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible){di.delete(p);continue;}
        const BL=St.ball,vel=Math.hypot(p.vx||0,p.vz||0);
        const nuota=!p.isGK&&!p.act&&!p.charging&&BL.holder!==p&&!(BL.state==='flight'&&BL.target===p)&&(p.oriz||0)>=.999&&vel>1.2;
        const da=nuota?(di.get(p)||0)+1:0;di.set(p,da);
        p.mesh.g.updateWorldMatrix(true,true);
        // il gesto partito nuotando con la palla: dalla partenza a quando la mano l'ha alzata
        const pe=p.pesca,uP=pe?(G.time-pe.t0)/pe.D:9,pesca=pe&&!pe.presa&&p.act&&BL.holder===p&&uP>=0&&uP<=1.3;
        let q=inCorso.get(p);
        if(!pesca){if(q){inCorso.delete(p);M.pesche.push(q);}}
        else{
          const O=C.ossa,sd=W(O.bracD),ss=W(O.bracS),md=W(O.manoD),ms=W(O.manoS),te=W(O.testa),pl=S3.ball3d.position,petto=Math.atan2(ss.x-sd.x,sd.z-ss.z),cp=Math.cos(petto),sp=Math.sin(petto);
          const rel=[(pl.x-p.x)*cp+(pl.z-p.z)*sp,-(pl.x-p.x)*sp+(pl.z-p.z)*cp],di=gr(mezzo(Math.atan2(pl.z-p.z,pl.x-p.x)-petto))*(p.mano==='S'?1:-1);      // di > 0: dalla parte opposta al braccio che la prende
          if(!q){q={i,uid:p.uid,y0:pl.y,lato:0,braccio:0,corre:0,testa:9,spalla:9,sopra:9,sola:0,era:null};inCorso.set(p,q);}
          if(uP<PO.PESCA_PETTO.alza){q.lato=Math.max(q.lato,di);q.braccio=Math.max(q.braccio,-di);if(q.era)q.corre=Math.max(q.corre,Math.hypot(rel[0]-q.era[0],rel[1]-q.era[1]));}
          // da quando la mano è arrivata sulla palla a quando comincia ad alzarla: ci sta sopra (il polso più alto del centro della palla)
          if(pe.preso!==undefined&&!pe.tardi&&uP<=PO.PESCA_PETTO.alza)q.sopra=Math.min(q.sopra,(p.mano==='S'?ms.y:md.y)-pl.y);
          if(pe.preso!==undefined&&!q.preso){q.preso=true;q.tardi=!!pe.tardi;}
          if(pl.y>.2)q.sola=Math.max(q.sola,(p.mano==='S'?ms:md).distanceTo(pl));
          q.era=rel;q.testa=Math.min(q.testa,te.distanceTo(pl));q.spalla=Math.min(q.spalla,md.distanceTo(ss),ms.distanceTo(sd));
        }
        // il corpo di chi nuota a ritmo pieno: linea bacino-collo, testa, punto più alto di piedi e ginocchia
        if(da>=30){ const O=C.ossa,ba=W(O.bacino),co=W(O.collo);M.corpi++;M.busto+=gr(Math.atan2(co.y-ba.y,Math.hypot(co.x-ba.x,co.z-ba.z)));M.testa+=W(O.testa).y;
          for(const l of ['S','D']){ const ca=W(O['piede'+l]),pu=W(O['punta'+l]);M.piedi=Math.max(M.piedi,ca.y,pu.y+(pu.y-ca.y)*.5,W(O['gamba'+l]).y); } }
        for(const [L,lato] of [['D',1],['S',-1]]){
          s.setFromMatrixPosition(C.ossa['brac'+L].matrixWorld);e.setFromMatrixPosition(C.ossa['avam'+L].matrixWorld);m.setFromMatrixPosition(C.ossa['mano'+L].matrixWorld);
          const d=s.distanceTo(m);
          if(!p.isGK&&BL.state==='flight'&&BL.target===p){M.riceve++;if(d<.2){M.riceveSpalla++;if(M.riceveChi.length<12)M.riceveChi.push([i,p.uid,L,+d.toFixed(2)]);}}

          if(da<30)continue;      // a ritmo pieno da mezzo secondo: il braccio non sta più arrivando da un'altra posa
          const u=((((p.phase||0)+(lato>0?0:Math.PI))/(2*Math.PI))%1+1)%1,ax=p.vx/vel,az=p.vz/vel,avanti=(m.x-s.x)*ax+(m.z-s.z)*az;
          M.campioni++;
          if(u>.05&&u<.11){M.davanti++;M.piega+=Math.acos(Math.max(-1,Math.min(1,a.subVectors(e,s).normalize().dot(b.subVectors(m,e).normalize()))))*180/Math.PI;if(m.y<0)M.sotto++;M.avanti+=avanti;}
          if(u>.50&&u<.58){M.fianco++;M.indietro+=avanti;}
          if(u>.26&&u<.38){M.trazione++;M.fonda+=s.y-m.y;}
          if(u>.66&&u<.88){M.recupero++;if(e.y>m.y)M.gomitoAlto++;if(m.y>0)M.manoFuori++;}
        }
      }
    }
    return M;
  },{sec,spenta});
  await page.close();return ris;
};
try{ r=await partita(false); rSpenta=await partita(true); }finally{await browser.close();await server.close();}
// i gesti partiti con la palla davvero sull'acqua (chi la stava appoggiando e ce l'ha ancora in mano non la deve pescare)
const pesche=x=>{ const a=x.pesche.filter(q=>q.y0<.15),m=(k,f)=>a.length?f(...a.map(q=>q[k])):NaN;
  return {volte:a.length,inMano:x.pesche.length-a.length,lato:m('lato',Math.max),braccio:m('braccio',Math.max),corre:m('corre',Math.max),testa:m('testa',Math.min),spalla:m('spalla',Math.min),sopra:m('sopra',Math.min),sola:m('sola',Math.max),
    inTempo:a.filter(q=>q.preso&&!q.tardi).length,peggio:a.slice().sort((p,q)=>p.sopra-q.sopra).slice(0,4).map(q=>[q.i,q.uid,+q.lato.toFixed(0),+q.testa.toFixed(2),+q.spalla.toFixed(2),+q.sopra.toFixed(2)])}; };
const P=pesche(r),PS=pesche(rSpenta);
const pc=(a,b)=>100*a/Math.max(1,b),dice=(x,d=1)=>x.toFixed(d).replace('.',',');
const V={piega:r.piega/Math.max(1,r.davanti),sotto:pc(r.sotto,r.davanti),lunga:r.avanti/Math.max(1,r.davanti)-r.indietro/Math.max(1,r.fianco),fonda:r.fonda/Math.max(1,r.trazione),
  gomitoAlto:pc(r.gomitoAlto,r.recupero),manoFuori:pc(r.manoFuori,r.recupero),busto:r.busto/Math.max(1,r.corpi),testa:r.testa/Math.max(1,r.corpi),piedi:r.piedi};
console.log(`chi nuota disteso a ritmo pieno senza palla: ${r.campioni} braccia misurate (${r.davanti} davanti, ${r.trazione} in trazione, ${r.recupero} nel recupero)`);
console.log(`  il corpo (${r.corpi} pose): linea bacino-collo a ${dice(V.busto)} gradi sull'acqua (fra ${LIMITI.busto[0]} e ${LIMITI.busto[1]}), testa a ${dice(V.testa,2)} m sopra il pelo (almeno ${dice(LIMITI.testa,2)}), punto più alto di piedi e ginocchia ${dice(V.piedi,2)} m (limite ${dice(LIMITI.piedi,2)})`);
console.log(`  davanti il gomito è piegato di ${dice(V.piega)} gradi (limite ${LIMITI.piega}); mano sott'acqua nel ${dice(V.sotto)}% (almeno ${LIMITI.sotto})`);
console.log(`  la mano fa ${dice(V.lunga,2)} m da davanti al fianco (almeno ${dice(LIMITI.lunga,2)}) e a metà trazione è ${dice(V.fonda,2)} m sotto la spalla (almeno ${dice(LIMITI.fonda,2)})`);
console.log(`  nel recupero il gomito è più alto della mano nel ${dice(V.gomitoAlto)}% (almeno ${LIMITI.gomitoAlto}) e la mano è fuori dall'acqua nel ${dice(V.manoFuori)}% (almeno ${LIMITI.manoFuori})`);
console.log(`chi sta per ricevere: polso a meno di 20 cm dalla propria spalla in ${r.riceveSpalla} pose su ${r.riceve} (limite ${LIMITI.riceve}) ${r.riceveSpalla?JSON.stringify(r.riceveChi):''}`);
for(const [nome,x] of [['oggi',P],['con la regola spenta',PS]]){
  console.log(`chi passa o tira partendo a nuoto con la palla in acqua, ${nome}: ${x.volte} volte (più ${x.inMano} con la palla già in mano)`);
  console.log(`  palla dalla parte opposta al braccio che la prende fino a ${dice(x.lato,0)} gradi dal davanti del petto (dalla sua fino a ${dice(x.braccio,0)}), gli scivola davanti fino a ${dice(x.corre,2)} m a fotogramma; testa-palla almeno ${dice(x.testa,2)} m; polso-altra spalla almeno ${dice(x.spalla,2)} m; polso sopra la palla ${x.sopra>8?'mai misurato (la mano non ci arriva)':'almeno '+dice(x.sopra,2)+' m'}; fuori dall'acqua il polso è al massimo a ${dice(x.sola,2)} m dalla palla; la mano è sulla palla prima che salga ${x.inTempo} volte su ${x.volte} ${JSON.stringify(x.peggio)}`);
}
const errori=[...errPagina.slice(0,3).map(e=>'errore nella pagina: '+e)];
const entro=(v,l,c,d=1)=>{if(!(v<=l))errori.push(`${c}: ${dice(v,d)} (limite ${dice(l,d)})`);},almeno=(v,l,c,d=1)=>{if(!(v>=l))errori.push(`${c}: ${dice(v,d)} (almeno ${dice(l,d)})`);};
almeno(r.campioni,LIMITI.campioni*sec,'braccia misurate',0);almeno(r.corpi,LIMITI.campioni*sec/3,'corpi misurati',0);almeno(V.busto,LIMITI.busto[0],'linea bacino-collo di chi nuota (gradi sull\'acqua)');entro(V.busto,LIMITI.busto[1],'linea bacino-collo di chi nuota (gradi sull\'acqua)');
almeno(V.testa,LIMITI.testa,'testa di chi nuota sopra il pelo dell\'acqua (m)',2);entro(V.piedi,LIMITI.piedi,'punto più alto di piedi e ginocchia di chi nuota (m)',2);
entro(V.piega,LIMITI.piega,'gomito piegato con la mano davanti');almeno(V.sotto,LIMITI.sotto,'mano sott\'acqua quando il braccio è disteso');
almeno(V.lunga,LIMITI.lunga,'strada della mano da davanti al fianco',2);almeno(V.fonda,LIMITI.fonda,'mano sotto la spalla a metà trazione',2);
almeno(V.gomitoAlto,LIMITI.gomitoAlto,'gomito più alto della mano nel recupero');almeno(V.manoFuori,LIMITI.manoFuori,'mano fuori dall\'acqua nel recupero');
almeno(r.riceve,5*sec,'pose di chi sta per ricevere',0);entro(r.riceveSpalla,LIMITI.riceve,'pose di chi sta per ricevere con il polso addosso alla propria spalla',0);
almeno(P.volte,sec/LIMITI.pescaVolte,'gesti partiti a nuoto con la palla in acqua',0);entro(P.lato,LIMITI.pescaLato,'palla dalla parte opposta al braccio che la prende (gradi dal davanti del petto)',0);
entro(P.corre,LIMITI.pescaCorre,'palla che scivola rispetto al petto (m a fotogramma)',2);almeno(P.testa,LIMITI.pescaTesta,'distanza fra testa e palla (m)',2);
almeno(P.spalla,LIMITI.pescaSpalla,'distanza fra il polso e l\'altra spalla (m)',2);almeno(P.sopra,LIMITI.pescaSopra,'polso sopra il centro della palla in acqua (m)',2);entro(P.sola,LIMITI.pescaSola,'distanza fra il polso e la palla fuori dall\'acqua (m)',2);almeno(P.inTempo/Math.max(1,P.volte),LIMITI.pescaInTempo,'gesti in cui la mano è sulla palla prima che salga (parte)',2);
// con la regola spenta il difetto deve tornare: se non torna la prova non lo sa più vedere
if(!(PS.lato>LIMITI.pescaLato&&PS.corre>LIMITI.pescaCorre&&PS.testa<LIMITI.pescaTesta&&PS.spalla<LIMITI.pescaSpalla&&PS.inTempo===0))errori.push(`con la regola spenta il difetto non torna (lato ${dice(PS.lato,0)}, testa ${dice(PS.testa,2)}, spalla ${dice(PS.spalla,2)}): la prova non lo vede più`);
if(errori.length){console.log('\nFAIL bracciata:');for(const x of errori)console.log('  - '+x);process.exit(1);}
console.log('\nOK  bracciata a stile libero: corpo a 20-30 gradi con i piedi sott\'acqua, braccio disteso davanti, bracciata lunga, gomito alto nel recupero; chi riceve non passa la mano nella spalla; chi nuota con la palla la prende da sopra, davanti al petto');
