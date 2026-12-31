// v2.23, ALZA E TIRA preso dal rallentatore di una partita vera mandata da Ale («Fai un'altra versione del tiro … La potremmo utilizzare come
// alza e tiro, quindi non come tiro normale»; «Guarda come gli salta la palla in mano»; «il movimento del corpo aggira l'avversario»; «il corpo
// … si inclina molto. Non é solo il braccio a piegarsi»). Gioco vero, un giocatore con il tiro libero fuori dai 6 metri e il difensore davanti:
// lo fa il computer (destro, mancino, da stanco) e lo fa chi gioca tenendo TIRO. Dalla v2.38 (Ale: «[…] è mancino, per i destrorsi devi fare lo stesso
// movimento ma a specchio usando il braccio dentro») si controlla che tutto il corpo si inclini dalla parte OPPOSTA al braccio che tira e la palla si stacchi
// in alto sopra la testa da quella parte; che destro e mancino siano uno lo specchio dell'altro; che la palla, una volta presa, resti in mano e salga senza
// ricadere; che il corpo si stenda sull'acqua con la testa fuori; che non ci siano scatti, che braccia e busto stiano dentro la guida delle giunture (le gambe,
// sott'acqua, entro 18°); e che la palla VERA parta dalla mano disegnata (Ale: «Si fallo per favore»), mentre nel tiro normale parte dal punto di sempre.
// v2.78 (Ale: il movimento del rigore «è uguale a quello dell'alza e tira normale (non quello di Mandic che è particolarmente difficile da effettuare).
// Quindi potresti utilizzare questo movimento in alternativa»): il gesto qui sopra resta ai campioni con estro, gli stessi della girata di schiena; tutti
// gli altri alzano e tirano con il movimento del rigore. Le scene di sempre girano con un atleta fatto campione per la prova; in più le stesse scene con un
// atleta comune (prefisso n): corpo dritto che sale fino al costume, palla dietro la testa, spalle che si aprono e si chiudono, palla che parte dal punto
// di ogni tiro ed esce dritta dalla mano, niente scatti, giunture nella guida, destro e mancino allo specchio, difensore vicino mai addosso.
// Uso: npm run alza-tira [-- --no-build] [--misura [--quadri]]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],misura=process.argv.includes('--misura');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),In=await import('/src/input.js'),Re=await import('/src/regole.js'),Ti=await import('/src/tiri.js'),
      Ta=await import('/src/taratura.js'),Es=await import('/src/estro.js'),S=await import('/src/grafica/scena.js'),Gi=await import('/src/grafica/giunture.js'),G=H.game,B=H.ball;
    H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),V3=H.camera.position.constructor,v=new V3(),usati=new Set(),PRIMA=12;
    // una scena: `mano` di chi tira, `tenuta` fotogrammi di TIRO tenuto (0 = lo fa il computer), `libero` = ha il tiro libero
    // `chi`: lo stesso atleta con la mano scelta, dalla parte opposta della vasca se è mancino (per lo specchio)
    const scena=({mano='D',tenuta=0,libero=true,metri=7.5,fiato=1,dopo=64,chi=null,vicino=1.05,campione=null})=>{
      const h=chi||t.players.find(p=>!p.isGK&&!p.excluded&&!usati.has(p)&&(p.mano==='S')===(mano==='S'));usati.add(h);const suaMano=h.mano,zeta=chi&&mano==='S'?-1:1;if(chi)h.mano=mano;
      const d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0];
      const lato=mano==='S'?-1:1,fx=t.dir,lz=t.dir*lato;      // avanti verso la porta; di lato = dalla parte del braccio che tira
      const metti=()=>{h.x=gx-t.dir*metri;h.z=zeta;h.vx=h.vz=0;h.fx=t.dir;h.fz=0;h.target=null;d.x=h.x+t.dir*vicino;d.z=h.z*.86;d.vx=d.vz=0;h.pressatoUntil=0;h.stunUntil=0;};
      const via=()=>{let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(1+k*1.2);q.z=h.z-t.dir*7;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;metti();Re.giveBall(h);
      Object.assign(h,{freeThrow:libero,autobattuta:null,falloDa:null,falloT:G.time,act:null,charging:false,chargeT:0,dopoTiro:null});St.setCtrl(h);t.human=true;G.autoplay=false;
      const O=h.mesh.corpo.ossa,rel=k=>{O[k].getWorldPosition(v);return [(v.x-h.x)*fx,v.y,(v.z-h.z)*lz];},mondo=k=>{O[k].getWorldPosition(v);return [v.x,v.y,v.z];};
      const q=[],o={mano,num:h.num,lancio:null,note:[]};let ballW=null,atto=null;
      const Od=d.mesh.corpo.ossa,w2=new V3(),tra=(a,b)=>{let m=9;for(const x of a)for(const y of b){if(!O[x]||!Od[y])continue;O[x].getWorldPosition(v);Od[y].getWorldPosition(w2);m=Math.min(m,v.distanceTo(w2));}return m;};
      // v2.78: il gesto difficile è dei soli campioni con estro (nessuno nell'Italia): per provarlo l'atleta della scena riceve Precisione, Visione e
      // Velocità da campione su una copia della sua scheda, che alla fine torna la sua
      const sua=h.scheda;if(campione)h.scheda={...sua,s:{...sua.s,pre:99,vis:99,vel:99}};
      if(campione!==null&&Es.alzaDaCampione(h)!==campione)o.note.push('atleta sbagliato: #'+h.num);
      if(chi)for(let i=0;i<60;i++){h.stamina=fiato;metti();via();window.__passo();H.replay.interrompiReplay();}      // per lo specchio: tutti e due già fermi con la palla in mano
      for(let i=0;i<PRIMA+dopo;i++){
        h.stamina=fiato;
        if(i<=PRIMA){metti();if(B.holder!==h){o.note.push('palla persa prima '+i);break;}}
        if(i===PRIMA&&!tenuta){
          // per lo specchio anche la mira è allo specchio (il palo dalla propria parte): dopo lo stacco il corpo guarda dove ha tirato
          const mira=chi?zeta:null,ok=libero?Ti.startAct(h,Ti.shotKind(h),Ta.ALZA_TIRA.carica,()=>Ti.doShoot(h,.9,false,mira)):Ti.startAct(h,'shot',.3,()=>Ti.doShoot(h,.9,false,mira));
          if(ok===false)o.note.push('gesto rifiutato');
        }
        if(tenuta)In.keys.KeyK=i>=PRIMA&&i<PRIMA+tenuta;
        ballW=h.ballW&&[...h.ballW];atto=h.act&&!h.act.done?h.act:atto;
        via();window.__passo();H.replay.interrompiReplay();via();
        if(i===PRIMA-1)o.attesa=Object.fromEntries(Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(h.mesh.corpo))).map(f=>[f.quale,f.oltre]));
        if(i<PRIMA)continue;
        if(B.state==='flight'&&!o.lancio&&B.shooter===h){
          const R=B.raccordoVista;
          o.lancio={i,tempi:atto&&[atto.wind,atto.frusta,atto.passo,atto.arrestoCarica].map(x=>+(x||0).toFixed(3)).join(' '),alzaTira:!!atto?.alzaTira,campione:!!atto?.alzaCampione,kind:atto?.kind,scarto:R?Math.hypot(R.x,R.y,R.z):null,disegnata:R?[(R.origine[0]+R.x-h.x)*fx,R.origine[1]+R.y,(R.origine[2]+R.z-h.z)*lz]:null,
            lato:R&&(R.origine[2]-h.z)*t.dir,vero:R&&[(R.origine[0]-h.x)*fx,R.origine[1],(R.origine[2]-h.z)*lz],daPosa:R&&ballW?Math.hypot(R.origine[0]-ballW[0],R.origine[2]-ballW[2]):null,
            posa:ballW&&[(ballW[0]-h.x)*fx,ballW[1],(ballW[2]-h.z)*lz]};
        }
        const b=S.ball3d.position,sD=rel('bracD'),sS=rel('bracS'),fuori=Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(h.mesh.corpo)));
        q.push({i,st:B.state,tiene:B.holder===h,carica:!!h.charging,act:h.act?(h.act.done?'fatto':h.act.kind):'',
          palla:[(b.x-h.x)*fx,b.y,(b.z-h.z)*lz],testa:rel('testa'),bacino:rel('bacino'),spalle:[(sD[0]+sS[0])/2,(sD[1]+sS[1])/2,(sD[2]+sS[2])/2],spalla:mano==='S'?sS:sD,gomito:rel('avam'+mano),
          tira:rel('mano'+mano),altra:rel('mano'+(mano==='S'?'D':'S')),m:{testa:mondo('testa'),bacino:mondo('bacino'),tira:mondo('mano'+mano),altra:mondo('mano'+(mano==='S'?'D':'S'))},
          fuori:fuori.map(f=>[f.quale,f.oltre]),dif:[(d.x-h.x)*fx,(d.z-h.z)*lz],
          corpi:tra(['testa','collo','bacino','manoD','manoS'],['testa','collo','bacino']),braccia:tra(['testa','collo','bacino','manoD','manoS','avamD','avamS'],['testa','collo','bacino','manoD','manoS','avamD','avamS']),
          gambe:['D','S'].map(l=>{const c=rel('coscia'+l),g=rel('gamba'+l),f=rel('piede'+l);return [Math.atan2(g[2]-c[2],c[1]-g[1]),g[1],f[1]];})});
      }
      for(const k in In.keys)In.keys[k]=false;
      St.setCtrl(null);t.human=false;h.freeThrow=false;h.act=null;h.charging=false;h.scheda=sua;h.stamina=1;      // fiato pieno: da stanco verrebbe cambiato, e nella scena dopo ci sarebbe un altro atleta
      for(let i=0;i<50;i++){window.__passo();H.replay.interrompiReplay();}
      h.mano=suaMano;o.q=q;return o;
    };
    const stesso=t.players.find(p=>!p.isGK&&!p.excluded&&p.mano!=='S'),C={campione:true},N={chi:stesso,campione:false};
    return {destro:scena({...C,mano:'D'}),mancino:scena({...C,mano:'S'}),stanco:scena({...C,mano:'D',fiato:.3}),tenuto:scena({...C,mano:'D',tenuta:22}),tocco:scena({...C,mano:'D',tenuta:3}),
      normale:scena({mano:'D',libero:false,vicino:3}),specchioD:scena({...C,mano:'D',chi:stesso}),specchioS:scena({...C,mano:'S',chi:stesso}),
      // v2.78: gli altri, cioè quasi tutti, alzano e tirano con il movimento del rigore
      nDestro:scena({...N}),nMancino:scena({...N,mano:'S'}),nStanco:scena({...N,fiato:.3}),nTenuto:scena({...N,tenuta:22}),nTocco:scena({...N,tenuta:3}),
      nLontano:scena({...N,vicino:2.6}),nLasciato:scena({...N,tenuta:100,dopo:110})};
  });
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[],'nessun errore nella pagina');

const PRIMA_GESTO=12,cm=x=>Math.round(x*100),gradi=x=>Math.round(x*180/Math.PI),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
// inclinazione del corpo (bacino → spalle) rispetto alla verticale, in gradi; positiva dalla parte opposta al braccio che tira
const pende=f=>gradi(Math.atan2(f.bacino[2]-f.spalle[2],f.spalle[1]-f.bacino[1]));
// quanto la mano che tira sta dalla parte della sua spalla, lungo la linea delle spalle (con il corpo inclinato la spalla che tira è quella in alto)
const dalSuoLato=f=>{const a=[0,1,2].map(k=>f.spalla[k]-f.spalle[k]),l=Math.hypot(...a);return [0,1,2].reduce((n,k)=>n+(f.tira[k]-f.spalle[k])*a[k]/l,0);};
// angolo massimo fra due passi di seguito della palla e scarto dalla retta, nei primi `n` fotogrammi fuori dalla mano (come in rigore-video)
const linea=(p,n=8)=>{ const w=p.slice(0,n+1), passi=w.slice(1).map((q,i)=>q.map((v,k)=>v-w[i][k])), l=a=>Math.hypot(...a), dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
  let piega=0,scarto=0; for(let i=1;i<passi.length;i++)piega=Math.max(piega,Math.acos(Math.max(-1,Math.min(1,dot(passi[i-1],passi[i])/l(passi[i-1])/l(passi[i]))))*180/Math.PI);
  const D=w.at(-1).map((v,k)=>v-w[0][k]), q=l(D); for(const x of w){ const e=x.map((v,k)=>v-w[0][k]), t=dot(e,D)/q/q; scarto=Math.max(scarto,l(e.map((v,k)=>v-D[k]*t))); }
  return { piega, scarto }; };
function leggi(nome,o){
  assert.deepEqual(o.note,[],`${nome}: la scena parte`);
  assert.ok(o.lancio,`${nome}: il tiro parte`);
  const q=o.q,L=o.lancio.i,prima=q.filter(f=>f.i<L),allo=prima.at(-1),dopo=q.filter(f=>f.i>=L);
  // scatti: spostamento in un fotogramma di testa, bacino e mano libera; la mano che tira si misura a parte, come in palla-video (è un gesto solo
  // e svelto: 0,25 s dall'acqua al braccio armato)
  let scatto=0,frusta=0,dove='';
  for(let k=1;k<q.length;k++)for(const n of ['testa','bacino','tira','altra']){
    const s=dist(q[k].m[n],q[k-1].m[n]);
    if(n==='tira')frusta=Math.max(frusta,s);
    else if(s>scatto){scatto=s;dove=n+' '+q[k].i;}
  }
  // giunture oltre la guida nel gesto: dal terzo fotogramma (nei primi due la posa d'attesa sta ancora uscendo) a un terzo di secondo dopo lo stacco;
  // poi il gioco è fermo e torna la posa d'attesa, che non è di questo gesto. Braccia e busto da una parte, gambe dall'altra
  const guida={},gambe={},eGamba=n=>/^(anca|ginocchio|caviglia|gambe)/.test(n);
  for(const f of q)if(f.i>=PRIMA_GESTO+2&&f.i<=L+20)for(const [n,x] of f.fuori){const G=eGamba(n)?gambe:guida;if(!(G[n]>=x))G[n]=x;}
  // la palla: dal momento in cui lascia l'acqua allo stacco; «ricade» si conta da quando è nel punto più basso, al fianco, in poi
  const su=prima.findIndex(f=>f.palla[1]>.15),inMano=su<0?[]:prima.slice(su);
  const fondo=inMano.reduce((m,f,k)=>f.palla[1]<inMano[m].palla[1]?k:m,0);
  let ricade=0,cima=-9;for(const f of inMano.slice(fondo)){cima=Math.max(cima,f.palla[1]);ricade=Math.max(ricade,cima-f.palla[1]);}
  // v2.78, gesto del rigore: di quanto la spalla che tira sta dietro (prima) e davanti (dopo) al centro delle spalle; la palla dietro la testa; quanto restano
  // lontani i due corpi (testa, collo, bacino e mani di chi tira da testa, collo e bacino del difensore) e le braccia
  const avSpalla=f=>f.spalla[0]-f.spalle[0],finoA=q.filter(f=>f.i<=L+30);
  const N={aperta:Math.min(...prima.map(avSpalla)),chiusa:Math.max(...dopo.slice(0,20).map(avSpalla)),dietro:Math.min(...prima.map(f=>f.palla[0]-f.testa[0])),
    spalleSu:Math.max(...prima.map(f=>f.spalle[1])),uscita:linea(q.filter(f=>f.i>=L-1).map(f=>f.palla)),corpi:Math.min(...finoA.map(f=>f.corpi)),braccia:Math.min(...finoA.map(f=>f.braccia)),difensore:allo.dif[0]};
  return {nome,o,q,L,allo,dopo,N,scatto,dove,frusta,guida,gambe,inMano,ricade,bassa:Math.min(...inMano.map(f=>f.palla[1])),
    pende:pende(allo),pendeMax:Math.max(...q.map(pende)),pendeCarico:Math.max(...prima.map(pende)),bacino:allo.bacino[1],
    // dopo lo stacco: la mano dal suo lato e la testa dalla parte opposta al braccio
    manoDentro:Math.min(...dopo.slice(0,14).map(dalSuoLato)),cadeAvanti:Math.max(...dopo.map(f=>f.testa[0]))-allo.testa[0],
    cadeFuori:Math.max(...dopo.map(f=>-f.testa[2])),testaGiu:Math.min(...dopo.map(f=>f.testa[1]))};
}
const A=Object.fromEntries(Object.entries(r).filter(([n])=>n!=='nLasciato').map(([n,o])=>[n,leggi(n,o)]));
if(misura){
  for(const x of Object.values(A)){
    console.log(`\n== ${x.nome} #${x.o.num} ${x.o.mano} · tempi ${x.o.lancio.tempi} · stacco al quadro ${x.L} · alzaTira ${x.o.lancio.alzaTira} ${x.o.lancio.kind} · scarto ${cm(x.o.lancio.scarto)} cm · vero ${x.o.lancio.vero.map(cm)} · disegnata ${x.o.lancio.disegnata?.map(cm)} · posa ${x.o.lancio.posa?.map(cm)} · dalla posa ${cm(x.o.lancio.daPosa)}`);
    console.log(`   pende ${x.pende}° (a braccio armato ${x.pendeCarico}°, max ${x.pendeMax}°) · bacino ${cm(x.bacino)} · palla in mano ${x.inMano.length} quadri, minima ${cm(x.bassa)}, ricade ${cm(x.ricade)} · scatto ${cm(x.scatto)} (${x.dove}) · frusta ${cm(x.frusta)}`);
    console.log('   in attesa: '+JSON.stringify(x.o.attesa));
    console.log(`   gesto: spalla che tira ${cm(x.N.aperta)} dietro → ${cm(x.N.chiusa)} davanti · palla ${cm(x.N.dietro)} dalla testa · spalle fino a ${cm(x.N.spalleSu)} · corpi a ${cm(x.N.corpi)}, braccia a ${cm(x.N.braccia)} (difensore a ${cm(x.N.difensore)}) · palla che esce: piega ${x.N.uscita.piega.toFixed(1)}°, ${(x.N.uscita.scarto*100).toFixed(1)} cm dalla retta · scatto ${(x.scatto*100).toFixed(1)} · campione ${x.o.lancio.campione}`);
    console.log(`   dopo: mano dal suo lato ${cm(x.manoDentro)} · testa avanti ${cm(x.cadeAvanti)} · testa fuori ${cm(x.cadeFuori)} · testa giù ${cm(x.testaGiu)} · guida ${JSON.stringify(x.guida)} · gambe ${JSON.stringify(x.gambe)}`);
    if(process.argv.includes('--quadri'))for(const f of x.q)console.log('   ',f.i,f.st,f.act||(f.carica?'tiene':''),'palla',f.palla.map(cm).join(' '),'testa',f.testa.map(cm).join(' '),'bacino',cm(f.bacino[1]),'pende',pende(f),'mano',f.tira.map(cm).join(' '),'altra',f.altra.map(cm).join(' '),'spalle',cm(f.spalle[1]),'cosce',f.gambe.map(g=>gradi(g[0])+'°/'+cm(g[1])+'/'+cm(g[2])).join(' '),f.fuori.map(z=>z.join(' ')).join(', '));
  }
}

for(const n of ['destro','mancino','stanco','tenuto','tocco']){
  const x=A[n],l=x.o.lancio,stanco=n==='stanco';
  assert.ok(l.alzaTira&&l.campione&&(l.kind==='shot'||l.kind==='torsione'),`${n}: il tiro diretto del campione che ha il tiro libero è l'alza e tira difficile`);
  // LA PALLA VERA PARTE DALLA MANO DISEGNATA: in alto, dalla parte in cui cade il corpo
  assert.ok(l.scarto<.08,`${n}: la palla vera parte dalla mano disegnata (scarto ${cm(l.scarto)} cm)`);
  assert.ok(l.vero[2]<-.45&&l.vero[2]>-.75&&l.posa[2]>0,`${n}: parte dalla parte opposta al braccio (${cm(l.vero[2])} cm, la posa ${cm(l.posa[2])})`);
  assert.ok(l.vero[1]>(stanco?.68:.78)&&l.vero[1]<.95&&l.vero[1]>x.allo.testa[1]+.4,`${n}: si stacca in alto sopra la testa (${cm(l.vero[1])} cm, testa ${cm(x.allo.testa[1])})`);
  // e il gomito passa sopra la spalla: a braccio armato e allo stacco
  assert.ok(x.allo.gomito[1]>x.allo.spalla[1]+.15,`${n}: allo stacco il gomito è sopra la spalla (${cm(x.allo.gomito[1]-x.allo.spalla[1])} cm)`);
  // la palla, una volta presa, resta in mano: mai di nuovo sull'acqua, e dal fianco in poi sale soltanto
  assert.ok(x.inMano.length>=8&&x.inMano.every(f=>f.tiene),`${n}: la palla lascia l'acqua con la mano e ci resta fino allo stacco`);
  assert.ok(x.bassa>.15&&x.ricade<.08,`${n}: la palla sale senza ricadere (minima ${cm(x.bassa)} cm, ricade di ${cm(x.ricade)})`);
  // TUTTO IL CORPO si inclina dalla parte opposta al braccio (Ale: «il corpo si inclina molto. Non è solo il braccio a piegarsi»), con il bacino al pelo dell'acqua
  assert.ok(x.pendeCarico>=45&&x.pende>=52&&x.pende<=70,`${n}: il corpo è inclinato dalla parte opposta al braccio (${x.pendeCarico}° nella carica, ${x.pende}° allo stacco)`);
  assert.ok(x.bacino>-.14-(stanco?.06:0),`${n}: bacino al pelo dell'acqua allo stacco (${cm(x.bacino)} cm)`);
  // dopo lo stacco: mano dal suo lato (v1.49), corpo che si stende sull'acqua a fianco del difensore, con la testa fuori
  assert.ok(x.manoDentro>-.05,`${n}: dopo lo stacco la mano resta dal suo lato (${cm(x.manoDentro)} cm dal centro delle spalle)`);
  assert.ok(x.testaGiu<.15&&x.cadeFuori>.4&&x.pendeMax>=62,`${n}: il corpo cade dalla parte opposta al braccio (testa a ${cm(x.testaGiu)} cm dall'acqua, ${cm(x.cadeFuori)} di lato, ${x.pendeMax}°)`);
  assert.ok(x.testaGiu>.04,`${n}: la testa non va sott'acqua (${cm(x.testaGiu)} cm)`);
  // niente scatti; braccia e busto dentro la guida delle giunture (salvo quello che era già oltre nella posa d'attesa); le gambe, sott'acqua, la passano
  // di poco per qualche fotogramma mentre il corpo si inclina (seguono con la loro molla)
  assert.ok(x.scatto<.15&&x.frusta<.24,`${n}: niente scatti (${cm(x.scatto)} cm in un fotogramma, ${x.dove}; la mano che tira ${cm(x.frusta)})`);
  for(const [g,v] of Object.entries(x.guida))assert.ok(v<=Math.max(6,(x.o.attesa[g]||0)+3),`${n}: ${g} oltre la guida di ${v}° (in attesa ${x.o.attesa[g]||0})`);
  for(const [g,v] of Object.entries(x.gambe))assert.ok(v<=18,`${n}: ${g} oltre la guida di ${v}°`);
}
// DESTRO E MANCINO SONO UNO LO SPECCHIO DELL'ALTRO: lo stesso atleta tira con la destra e poi con la sinistra dalla parte opposta della vasca; le sue ossa,
// misurate ognuna dalla parte del proprio braccio, stanno negli stessi punti dall'inizio del gesto a dieci fotogrammi dopo lo stacco
{
  const D=A.specchioD,M=A.specchioS;let peggio=0,dove='';
  assert.ok(D.L===M.L&&D.o.num===M.o.num,`specchio: stesso atleta e stesso tempo (${D.L}, ${M.L})`);
  assert.ok(Math.sign(D.o.lancio.lato)===-Math.sign(M.o.lancio.lato)&&D.o.lancio.lato*M.o.lancio.lato<-.2,'specchio: con la destra la palla parte dalla parte sinistra, con la sinistra dalla destra');
  for(let i=PRIMA_GESTO+2;i<=D.L+10;i++){
    const a=D.q.find(f=>f.i===i),b=M.q.find(f=>f.i===i);
    for(const k of ['testa','bacino','spalla','gomito','tira','altra']){const d=dist(a[k],b[k]);if(d>peggio){peggio=d;dove=`${k} al fotogramma ${i}`;}}
  }
  if(misura)console.log(`\n== specchio: differenza massima ${cm(peggio)} cm (${dove})`);
  assert.ok(peggio<.08,`specchio: destro e mancino fanno lo stesso gesto (${cm(peggio)} cm, ${dove})`);
}
// chi tiene TIRO: al rilascio il corpo e la palla non saltano
{
  const x=A.tenuto,k=x.q.findIndex(f=>!f.carica&&f.act);assert.ok(k>0&&x.q[k-1].carica,'tenuto: si vede il rilascio del tasto');
  const prima=x.q[k-1],poi=x.q[k];
  assert.ok(Math.abs(poi.spalle[1]-prima.spalle[1])<.04&&dist(poi.palla,prima.palla)<.12,`tenuto: al rilascio niente salto (spalle ${cm(poi.spalle[1]-prima.spalle[1])} cm, palla ${cm(dist(poi.palla,prima.palla))})`);
  assert.ok(prima.palla[1]>.45&&pende(prima)>=38,`tenuto: tenendo TIRO la palla è già alta e il corpo già inclinato (${cm(prima.palla[1])} cm, ${pende(prima)}°)`);
}
// IL TIRO NORMALE NON CAMBIA: parte dal punto della posa e il corpo pende circa la metà
{
  const x=A.normale,l=x.o.lancio;
  assert.ok(!l.alzaTira,'normale: senza tiro libero non è un alza e tira');
  assert.ok(l.daPosa<1e-6&&Math.abs(l.vero[1]-Math.max(.3,l.posa[1]))<1e-6,`normale: la palla vera parte dal punto di sempre (${cm(l.daPosa)} cm)`);
  assert.ok(x.pendeMax<40,`normale: il corpo non si inclina come nell'alza e tira (al massimo ${x.pendeMax}°)`);
}
// v2.78, GLI ALTRI: alza e tira con il movimento del rigore
const COMUNI=['nDestro','nMancino','nStanco','nTenuto','nTocco','nLontano'];
for(const n of COMUNI){
  const x=A[n],l=x.o.lancio,N=x.N,stanco=n==='nStanco';
  assert.ok(l.alzaTira&&!l.campione&&(l.kind==='shot'||l.kind==='torsione'),`${n}: chi non è un campione fa l'alza e tira normale`);
  // la palla vera parte dal punto di ogni tiro (la mano della posa); quella disegnata è in alto dalla parte del braccio ed esce in linea retta
  assert.ok(l.daPosa<1e-6&&Math.abs(l.vero[1]-Math.max(.3,l.posa[1]))<1e-6,`${n}: la palla vera parte dal punto di ogni tiro (${cm(l.daPosa)} cm)`);
  assert.ok(l.disegnata[2]>.1&&l.disegnata[1]>(stanco?.66:.76)&&l.disegnata[0]>.4,`${n}: la mano lascia la palla in alto, avanti, dalla parte del braccio (${l.disegnata.map(cm)})`);
  // senza piega (4° come nel rigore); con il difensore a un metro le due strade si uniscono in 2 m, prima di lui: fino a 9 cm dalla retta (il tiro
  // normale di questa prova, con lui a 3 m, ne fa 7)
  assert.ok(N.uscita.piega<4&&N.uscita.scarto<.10,`${n}: la palla esce dritta dalla mano (piega ${N.uscita.piega.toFixed(1)}°, ${cm(N.uscita.scarto)} cm dalla retta)`);
  // il corpo: dritto (non cade di lato come quello del campione), sale fino al costume, le spalle si aprono con la palla dietro la testa e si chiudono
  assert.ok(x.pendeMax<25,`${n}: il corpo resta dritto (${x.pendeMax}°)`);
  assert.ok(x.bacino>-.12-(stanco?.08:0)&&N.spalleSu>.42-(stanco?.1:0),`${n}: sale fino al costume (bacino ${cm(x.bacino)} cm, spalle ${cm(N.spalleSu)})`);
  assert.ok(N.aperta<-.15&&N.chiusa>.15,`${n}: le spalle si aprono e si chiudono (la spalla che tira da ${cm(N.aperta)} a ${cm(N.chiusa)} cm)`);
  assert.ok(N.dietro<-.5,`${n}: la palla passa dietro la testa (${cm(N.dietro)} cm)`);
  assert.ok(x.inMano.length>=8&&x.inMano.every(f=>f.tiene)&&x.bassa>.12,`${n}: la palla resta in mano e non tocca l'acqua (minima ${cm(x.bassa)} cm)`);
  // dopo: mano dal suo lato, testa fuori dall'acqua
  assert.ok(x.manoDentro>-.05&&x.testaGiu>.04,`${n}: dopo lo stacco mano dal suo lato e testa fuori (${cm(x.manoDentro)}, ${cm(x.testaGiu)} cm)`);
  // niente scatti (la mano libera spinge sull'acqua come nel rigore; quella che tira è una frustata) e giunture nella guida, con la misura della prova
  // del rigore: 11° di passaggio; le gambe sott'acqua entro 18° come sopra
  assert.ok(x.scatto<.17&&x.frusta<.34,`${n}: niente scatti (${cm(x.scatto)} cm in un fotogramma, ${x.dove}; la mano che tira ${cm(x.frusta)})`);
  for(const [g,v] of Object.entries(x.guida))assert.ok(v<=Math.max(11,(x.o.attesa[g]||0)+3),`${n}: ${g} oltre la guida di ${v}° (in attesa ${x.o.attesa[g]||0})`);
  for(const [g,v] of Object.entries(x.gambe))assert.ok(v<=18,`${n}: ${g} oltre la guida di ${v}°`);
  // il difensore davanti: testa, collo, bacino e mani di chi tira restano staccati da testa, collo e bacino di lui
  assert.ok(N.corpi>.08,`${n}: non si finisce addosso al difensore (${cm(N.corpi)} cm)`);
}
// con il difensore lontano ci si allunga in avanti come nel rigore, con lui vicino molto meno
assert.ok(A.nLontano.o.lancio.disegnata[0]>A.nDestro.o.lancio.disegnata[0]+.2&&A.nLontano.cadeAvanti>A.nDestro.cadeAvanti+.02,
  `con il difensore vicino ci si allunga meno (stacco a ${cm(A.nDestro.o.lancio.disegnata[0])} cm invece di ${cm(A.nLontano.o.lancio.disegnata[0])})`);
// da stanchi si sale meno
assert.ok(A.nStanco.N.spalleSu<A.nDestro.N.spalleSu-.05,`da stanchi si sale meno (${cm(A.nStanco.N.spalleSu)} cm invece di ${cm(A.nDestro.N.spalleSu)})`);
// destro e mancino allo specchio
{
  const D=A.nDestro,M=A.nMancino;let peggio=0,dove='';
  assert.ok(D.L===M.L&&D.o.num===M.o.num,`specchio normale: stesso atleta e stesso tempo (${D.L}, ${M.L})`);
  for(let i=PRIMA_GESTO+2;i<=D.L+10;i++){
    const a=D.q.find(f=>f.i===i),b=M.q.find(f=>f.i===i);
    for(const k of ['testa','bacino','spalla','gomito','tira','altra']){const d=dist(a[k],b[k]);if(d>peggio){peggio=d;dove=`${k} al fotogramma ${i}`;}}
  }
  if(misura)console.log(`\n== specchio normale: differenza massima ${cm(peggio)} cm (${dove})`);
  assert.ok(peggio<.08,`specchio normale: destro e mancino fanno lo stesso gesto (${cm(peggio)} cm, ${dove})`);
}
// chi tiene TIRO arriva a braccio carico e aspetta lì; al rilascio niente salto
{
  const x=A.nTenuto,k=x.q.findIndex(f=>!f.carica&&f.act);assert.ok(k>0&&x.q[k-1].carica,'nTenuto: si vede il rilascio del tasto');
  const prima=x.q[k-1],poi=x.q[k];
  assert.ok(Math.abs(poi.spalle[1]-prima.spalle[1])<.04&&dist(poi.palla,prima.palla)<.12,`nTenuto: al rilascio niente salto (spalle ${cm(poi.spalle[1]-prima.spalle[1])} cm, palla ${cm(dist(poi.palla,prima.palla))})`);
  assert.ok(prima.palla[1]>.45&&prima.palla[0]<prima.testa[0]-.4&&prima.spalle[1]>.3,`nTenuto: tenendo TIRO il braccio è già carico dietro la testa e il corpo è su (palla a ${cm(prima.palla[1])} cm, ${cm(prima.palla[0]-prima.testa[0])} dalla testa, spalle ${cm(prima.spalle[1])})`);
}
// chi tiene TIRO troppo a lungo: controfallo, e il corpo torna giù senza scatti e senza finire il gesto
{
  const o=r.nLasciato;assert.deepEqual(o.note,[],'nLasciato: la scena parte');assert.ok(!o.lancio,'nLasciato: tenuto troppo a lungo il tiro non parte');
  const q=o.q.filter(f=>f.i<=PRIMA_GESTO+100);let scatto=0,dove='';
  for(let k=1;k<q.length;k++)for(const n of ['testa','bacino','tira','altra']){const s=dist(q[k].m[n],q[k-1].m[n]);if(s>scatto){scatto=s;dove=n+' '+q[k].i;}}
  if(misura)console.log(`\n== nLasciato: scatto ${(scatto*100).toFixed(1)} cm (${dove}) · tiene fino al fotogramma ${q.findLast(f=>f.carica)?.i}`);
  assert.ok(scatto<.2,`nLasciato: il corpo torna giù senza scatti (${cm(scatto)} cm in un fotogramma, ${dove})`);
}
console.log(`OK alza e tira · ${['destro','mancino','stanco','tenuto','tocco'].map(n=>`${n}: pende ${A[n].pendeCarico}° e ${A[n].pende}°, stacco a ${cm(A[n].o.lancio.vero[1])} cm e ${cm(A[n].o.lancio.vero[2])} di lato, scarto ${cm(A[n].o.lancio.scarto)}, scatto ${cm(A[n].scatto)}`).join(' · ')} · normale: dal punto di sempre · gli altri con il movimento del rigore: ${COMUNI.map(n=>`${n} bacino ${cm(A[n].bacino)}, spalle ${cm(A[n].N.aperta)} → ${cm(A[n].N.chiusa)}, scatto ${cm(A[n].scatto)}, corpi ${cm(A[n].N.corpi)}`).join(' · ')}`);
