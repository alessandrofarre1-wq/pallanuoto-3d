// v1.80 IL RIGORE A GESTI (Ale: «un punto bianco che si sposta per individuare dove parare o tirare mi sembra troppo semplice»). Con il dito
// sullo schermo di un telefono, con la levetta destra del controller e con le frecce:
//  A. niente punto sulla porta; il lancio del dito va nell'angolo che indica sullo schermo, nei due versi del campo;
//  B. svelto e dritto è preciso, lento o storto allarga l'errore; un tocco non è un tiro; partire e fermarsi a metà è controfallo;
//  C. in porta il lancio fa partire il portiere da quella parte, un tocco lo tiene al centro con due mani;
//  D. il braccio del computer dice dove tira poco prima del tiro, prima con più Riflessi, ed è solo disegno (la mano del gioco, misurata
//     dal bacino perché il corpo ondeggia con l'acqua, resta la stessa);
//  E. i risultati restano quelli di prima: Ale segna circa quanto nella realtà, chi legge il braccio para più di chi tira a indovinare.
// Uso: node tests/rigore-gesto-v180.mjs [--misura] [--rigori=N] (--misura: più rigori, stampa le percentuali senza soglie)
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const misura=process.argv.includes('--misura'), root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errori=[];page.setDefaultTimeout(110000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ window.__ritmo=1;let s=180;window.__seme=x=>{s=x|0;};window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};
    let now=0;performance.now=()=>now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{for(let i=0;i<n;i++){now+=1000/60;window.__raf(now);}};window.__pad=null;navigator.getGamepads=()=>window.__pad?[window.__pad]:[]; });
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(async()=>{
    const H=window.__pallanuoto,el=H.renderer.domElement;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();window.__passi(420);
    window.__G=await import('/src/gesto-rigore.js');
    window.__anelloGiocatore=(await import('/src/grafica/scena.js')).ring;
    window.__rigore=(sq,dir=1)=>{ const t=H.teams[sq],g=H.game;window.__dito('touchend',0,0);H.replay?.interrompiReplay?.();H.cronaca.svuota();H.teams[0].dir=dir;H.teams[1].dir=-dir;g.autoplay=false;
      Object.assign(g,{state:'play',after:null,penalty:null,rigoriFinali:null,rimessaLaterale:null,menuTempi:null,clock:300,shot:28});
      for(const q of H.allPlayers)Object.assign(q,{act:null,excluded:false,charging:false,chargeT:0,freeThrow:false,stamina:1});
      for(let i=0;i<150&&(i<1||g.arcade);i++)window.__passi(1);if(g.arcade)throw new Error('rigore di prima ancora aperto');H.replay?.interrompiReplay?.();g.after=null;g.state='play';
      H.regole.setupPenalty(t,t.players[4]);g.state='play';g.timer=0;g.after=null;window.__passi(2);return g.arcade; };
    window.__dito=(tipo,x,y)=>{ const t=new Touch({identifier:7,target:el,clientX:x,clientY:y});el.dispatchEvent(new TouchEvent(tipo,{bubbles:true,cancelable:true,changedTouches:[t],touches:tipo==='touchend'?[]:[t]})); };
    // lancio del dito: gradi (0 = destra, 90 = in su), pixel, fotogrammi, curva in pixel
    window.__lancia=(x,y,gradi,px,passi,curva=0,alza=true)=>{ const a=gradi*Math.PI/180;let X=x,Y=y;for(let i=1;i<=passi;i++){ const k=i/passi,c=Math.sin(k*Math.PI)*curva;X=x+Math.cos(a)*px*k-Math.sin(a)*c;Y=y-Math.sin(a)*px*k-Math.cos(a)*c;window.__dito('touchmove',X,Y);window.__passi(1); }
      if(alza){ window.__dito('touchend',X,Y);window.__passi(1); } return [X,Y]; };
    window.__schermo=(x,y,z)=>{ const v=H.camera.position.clone().set(x,y,z).project(H.camera);return[v.x,v.y]; };
    window.__esito=sq=>{ const prima=H.teams[sq].score;for(let i=0;i<200;i++){ window.__passi(1);if(H.teams[sq].score>prima)return'gol';if(H.game.state!=='play'&&!H.ball.inRete)break;if(H.ball.state!=='flight'&&i>30)break; }return H.teams[sq].score>prima?'gol':'no'; };
  });
  // ---- A. direzioni ----
  const direzioni=await page.evaluate(()=>{ const H=window.__pallanuoto,out=[];
    for(const dir of [1,-1])for(const [nome,gradi] of [['basso destra',8],['alto destra',45],['sopra la testa',90],['alto sinistra',135],['basso sinistra',172]]){
      const A=window.__rigore(0,dir);window.__passi(30);const punto=H.ball3d.parent.getObjectByName('mira-sulla-porta').visible;
      window.__dito('touchstart',420,250);window.__passi(54);const pronto=H.arcade.stato().pronto,anello=window.__anelloGiocatore.visible;window.__lancia(420,250,gradi,120,6);
      const m=A.rilascio?.mira,gx=12.5*A.s.team.dir,o=m&&window.__schermo(gx,m.y,m.z),c=window.__schermo(gx,.45,0);
      out.push({nome,dir,punto,pronto,anello,parte:!!A.rilascio,x:m?+(o[0]-c[0]).toFixed(3):null,y:m?+m.y.toFixed(2):null,z:m?+Math.abs(m.z).toFixed(2):null,sporco:+A.sporco.toFixed(2)}); }
    return out; });
  for(const d of direzioni){ const n=JSON.stringify(d);
    assert.ok(!d.punto&&!d.anello,'porta e corpo leggibili durante la carica · '+n);assert.ok(d.pronto&&d.parte,'tenere carica, lanciare tira · '+n);assert.ok(d.sporco<.05,'lancio pulito · '+n);
    const lato=/destra/.test(d.nome)?1:/sinistra/.test(d.nome)?-1:0;
    if(lato) assert.ok(d.x*lato>.1&&d.z>.95,'dalla parte indicata sullo schermo · '+n);else assert.ok(d.z<.2,'al centro · '+n);
    assert.ok(/basso/.test(d.nome)?d.y<.32:d.y>.6,'altezza indicata · '+n); }
  // ---- B. qualità del lancio, tocco e controfallo ----
  const qualita=await page.evaluate(()=>{ const H=window.__pallanuoto,prova=(px,passi,curva)=>{ const A=window.__rigore(0);window.__passi(20);window.__dito('touchstart',420,250);window.__passi(54);const pulito=H.arcade.stato().raggio;window.__lancia(420,250,40,px,passi,curva);
        return {r:+(A.rilascio.r/pulito).toFixed(2),z:+Math.abs(A.rilascio.mira.z).toFixed(2)}; };
    const svelto=prova(120,6,0),lento=prova(120,30,0),storto=prova(120,8,45),corto=prova(40,4,0);
    // un tocco: niente tiro, si ricomincia
    let A=window.__rigore(0);window.__passi(20);window.__dito('touchstart',420,250);window.__passi(5);window.__dito('touchend',420,250);window.__passi(20);const tocco={act:!!A.s.act,tenuto:A.tenuto,ancora:H.game.arcade===A,carica:A.s.charging};
    // tirare indietro il dito non sposta nulla: conta solo il lancio
    window.__dito('touchstart',420,200);window.__passi(20);window.__lancia(420,200,-90,60,8,0,false);window.__passi(26);window.__lancia(420,260,172,120,6);const indietro={x:A.rilascio?.mira.z*A.s.team.dir,sporco:A.sporco};
    // parte e si ferma a metà
    A=window.__rigore(0);window.__passi(20);window.__dito('touchstart',420,250);window.__passi(40);const p=window.__lancia(420,250,40,60,4,0,false);const prima=!!H.game.penalty;window.__passi(26);const fermo={prima,penalty:!!H.game.penalty,tipo:H.game.rimessaLaterale?.tipo||null,tiro:H.ball.kind==='shot'&&H.ball.state==='flight'};window.__dito('touchend',...p);window.__passi(2);
    return {svelto,lento,storto,corto,tocco,indietro,fermo}; });
  assert.ok(qualita.svelto.r<1.15,'svelto e dritto non perde precisione '+JSON.stringify(qualita));assert.ok(qualita.lento.r>1.2&&qualita.storto.r>1.2,'lento o storto allarga l’errore '+JSON.stringify(qualita));
  assert.ok(qualita.corto.z<qualita.svelto.z-.2,'un lancio corto resta più vicino al portiere '+JSON.stringify(qualita));
  assert.deepEqual(qualita.tocco,{act:false,tenuto:0,ancora:true,carica:false},'un tocco non è un tiro');assert.ok(qualita.indietro.x<-.9&&qualita.indietro.sporco<.05,'tirare indietro il dito carica e basta '+JSON.stringify(qualita.indietro));
  assert.deepEqual(qualita.fermo,{prima:true,penalty:false,tipo:'controfallo',tiro:false},'partito e fermato a metà: controfallo');
  // ---- C. in porta, controller e frecce ----
  const porta=await page.evaluate(()=>{ const H=window.__pallanuoto,out={};
    const tuffo=(dir,fa)=>{ const A=window.__rigore(1,dir);A.tiratore.attesa=3;window.__passi(20);fa();window.__passi(1);const q=A.tuffoPunto;return q?{largo:Math.abs(q.z),x:window.__schermo(A.gk.x,q.y,q.z)[0]-window.__schermo(A.gk.x,q.y,0)[0],y:+q.y.toFixed(2),due:A.dueMani}:null; };
    for(const dir of [1,-1]){ out['alto sinistra '+dir]=tuffo(dir,()=>{window.__dito('touchstart',500,200);window.__lancia(500,200,140,110,5);});
      out['basso destra '+dir]=tuffo(dir,()=>{window.__dito('touchstart',200,200);window.__lancia(200,200,5,110,5);});
      out['centro '+dir]=tuffo(dir,()=>{window.__dito('touchstart',400,200);window.__passi(4);window.__dito('touchend',400,200);}); }
    // parte senza aspettare che il dito si alzi
    { const A=window.__rigore(1);A.tiratore.attesa=3;window.__passi(20);window.__dito('touchstart',500,200);window.__lancia(500,200,170,70,4,0,false);window.__passi(1);out.subito=A.tuffoT!=null;window.__dito('touchend',430,190);window.__passi(1); }
    // anche a braccio già lanciato e con la palla in volo il portiere si muove dalla parte del dito
    out.tardi=[0,1].map(volo=>{ const A=window.__rigore(1);let n=0;while(!(volo?H.ball.state==='flight':A.s.act)&&n++<400)window.__passi(1);window.__dito('touchstart',500,200);window.__lancia(500,200,8,90,4);return A.tuffoPunto?window.__schermo(A.gk.x,.45,A.tuffoPunto.z)[0]-window.__schermo(A.gk.x,.45,0)[0]:null; });
    const pad=(x,y)=>({index:0,mapping:'standard',axes:[0,0,x,y],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
    window.__pad=pad(0,0);out.padTuffo=tuffo(1,()=>{window.__pad=pad(.9,-.3);window.__passi(1);});window.__pad=pad(0,0);
    { const A=window.__rigore(0);window.__passi(10);window.__pad=pad(0,.95);window.__passi(54);const pronto=H.arcade.stato().pronto;window.__pad=pad(-.8,-.6);window.__passi(2);out.padTiro={pronto,x:+(A.rilascio?.mira.z*A.s.team.dir).toFixed(2),y:+A.rilascio?.mira.y.toFixed(2)};window.__pad=null; }
    const tasto=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c}));
    { const A=window.__rigore(0);window.__passi(10);tasto('keydown','KeyK');window.__passi(50);tasto('keydown','ArrowRight');window.__passi(4);tasto('keyup','KeyK');window.__passi(1);tasto('keyup','ArrowRight');out.frecce={x:+(A.rilascio?.mira.z*A.s.team.dir).toFixed(2),y:+A.rilascio?.mira.y.toFixed(2)}; }
    H.renderer.domElement.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,changedTouches:[]}));return out; });
  for(const dir of [1,-1]){ const a=porta['alto sinistra '+dir],b=porta['basso destra '+dir],c=porta['centro '+dir];
    assert.ok(a&&a.largo>1.05&&a.x<-.25&&a.y>.55,'tuffo alto a sinistra '+JSON.stringify(porta));assert.ok(b&&b.largo>1.05&&b.x>.25&&b.y<.35,'tuffo basso a destra '+JSON.stringify(porta));assert.ok(c&&Math.abs(c.x)<.05&&c.due,'un tocco resta al centro con due mani '+JSON.stringify(porta)); }
  assert.ok(porta.tardi.every(x=>x>.25),'il tuffo in ritardo parte comunque '+JSON.stringify(porta.tardi));
  assert.ok(porta.subito,'il portiere parte mentre il dito si muove');assert.ok(porta.padTuffo?.x>.25&&porta.padTiro.pronto&&porta.padTiro.x<-.9&&porta.padTiro.y>.4,'levetta destra '+JSON.stringify(porta));
  assert.ok(porta.frecce.x>.9&&porta.frecce.y<.32,'freccia tenuta al rilascio '+JSON.stringify(porta.frecce));
  // Dall'immagine della palla al punto scelto sulla rete in entrambe le porte.
  const duelli=await page.evaluate(()=>{
    const H=window.__pallanuoto,esiti=[];
    function pixel(x,y,z){
      const p=window.__schermo(x,y,z);
      return [(p[0]+1)*innerWidth/2,(1-p[1])*innerHeight/2];
    }
    for(const dir of [1,-1]){
      const A=window.__rigore(0,dir);window.__passi(18);
      const b=H.ball3d.position,da=pixel(b.x,b.y,b.z),a=pixel(dir*12.5,.71,dir*1.04);
      window.__dito('touchstart',...da);window.__passi(6);
      for(let i=1;i<=9;i++){
        window.__dito('touchmove',da[0]+(a[0]-da[0])*i/9,da[1]+(a[1]-da[1])*i/9);
        window.__passi(1);
      }
      window.__dito('touchend',...a);window.__passi(1);
      const r=A.rilascio;
      esiti.push({raggiungibile:da[0]>28&&da[0]<innerWidth-28&&da[1]>40&&da[1]<innerHeight-30,diretto:r?.diretto,z:r?.mira.z*dir,y:r?.mira.y,pw:r?.potenza});
    }
    const A=window.__rigore(1);
    A.tiratore.attesa=5;
    const z=A.gk.z,schermoZ=()=>window.__schermo(A.gk.x,.42,A.gk.z)[0];
    const prima=schermoZ();
    window.__dito('touchstart',300,265);
    for(let i=1;i<=40;i++){window.__dito('touchmove',300+2*i,265);window.__passi(1);}
    const laterale=schermoZ()-prima, gambata=A.gk.mesh.corpo.portiereVideo.modo;
    window.__dito('touchend',380,265);window.__passi(1);
    const libero=A.tuffoT==null;
    window.__dito('touchstart',380,265);window.__lancia(380,265,38,120,5);
    return {tiri:esiti,laterale,gambata,passo:Math.abs(A.gk.z-z),libero,tuffo:A.tuffoT!=null};
  });
  assert.ok(duelli.tiri.every(t=>t.raggiungibile&&t.diretto&&Math.abs(t.z-1.04)<.02&&Math.abs(t.y-.71)<.02&&t.pw>.65),
    'il lancio dal pallone arriva al punto della rete scelto col dito in entrambe le porte '+JSON.stringify(duelli));
  assert.ok(duelli.libero&&duelli.gambata==='scivolata'&&duelli.passo>.10&&duelli.laterale>.04&&duelli.tuffo,
    'prima si scivola sulla linea, poi si può ancora parare '+JSON.stringify(duelli));
  // Si devono vedere le braccia reali del portiere, anche all'estensione.
  const inquadrature=await page.evaluate(()=>{
    const H=window.__pallanuoto,out=[];
    for(const dir of [-1,1]){
      const A=window.__rigore(1,dir);A.tiratore.attesa=3;window.__passi(20);
      const ossa=A.gk.mesh.corpo.ossa;
      function misura(){
        const punti=['testa','bracD','bracS','manoD','manoS'].map(nome=>{
          const p=ossa[nome].getWorldPosition(H.camera.position.clone()).project(H.camera);
          return [p.x,p.y];
        });
        return punti.every(([x,y])=>Math.abs(x)<.90&&Math.abs(y)<.88);
      }
      out.push(misura());window.__dito('touchstart',430,210);
      window.__lancia(430,210,dir>0?45:135,130,6);window.__passi(13);out.push(misura());
    }
    return out;
  });
  assert.ok(inquadrature.every(Boolean),'testa, spalle e mani dentro al quadro in attesa e nel tuffo');
  // Un'interruzione di Android (es. tendina di sistema) annulla il dito senza tirare.
  const annullato=await page.evaluate(()=>{
    const A=window.__rigore(0);window.__passi(15);
    window.__dito('touchstart',450,220);window.__passi(22);
    window.__dito('touchcancel',450,220);window.__passi(12);
    return !A.rilascio&&!A.s.charging&&!A.s.act&&window.__pallanuoto.game.arcade===A;
  });
  assert.ok(annullato,'touchcancel ripristina la battuta');
  // Un tablet in orizzontale deve lasciare margine a palla e pali.
  // Il gioco sospende deliberatamente i passi quando il telefono viene
  // ruotato in verticale; al ritorno deve esserci ancora lo stesso rigore.
  await page.setViewportSize({width:1280,height:800});
  await page.waitForFunction(()=>Math.abs(window.__pallanuoto.camera.aspect-innerWidth/innerHeight)<.001,null,{polling:50});
  const visibili=await page.evaluate(()=>{
    const H=window.__pallanuoto,A=window.__rigore(0);window.__passi(25);
    window.__primaRotazione={A,tempo:H.game.penT};
    const b=H.ball3d.position,porta=12.5*A.s.team.dir;
    const punti=[window.__schermo(b.x,b.y,b.z),window.__schermo(porta,.9,1.5),window.__schermo(porta,.9,-1.5)];
    return punti.every(([x,y])=>Math.abs(x)<.94&&Math.abs(y)<.88);
  });
  assert.ok(visibili,'pallone e pali sul tablet');
  await page.setViewportSize({width:390,height:844});
  const sospeso=await page.evaluate(()=>{
    window.__passi(60);const H=window.__pallanuoto;
    return H.game.arcade===window.__primaRotazione.A&&H.game.penT===window.__primaRotazione.tempo;
  });
  await page.setViewportSize({width:844,height:390});
  const ripreso=await page.evaluate(()=>{
    window.__passi(12);const H=window.__pallanuoto;
    return H.game.arcade===window.__primaRotazione.A&&H.game.penT>window.__primaRotazione.tempo;
  });
  assert.ok(sospeso&&ripreso,'girando il telefono si conserva il rigore');
  // Senza un indizio laterale entrambi i lati estratti dal piano CPU devono
  // raggiungere il tuffo vero: un valore -1 non è un flag booleano.
  const intuito=await page.evaluate(()=>[-1,1].map(lato=>{
    const A=window.__rigore(0);A.portiere.centro=false;A.portiere.latoCaso=lato;
    A.portiere.anticipo=.20;window.__passi(20);
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK'}));
    for(let i=0;i<95&&A.tuffoT==null;i++)window.__passi(1);
    const z=A.tuffoPunto?.z;
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyK'}));window.__passi(1);
    return [A.indizio?.lato,Math.sign(z)];
  }));
  assert.deepEqual(intuito,[[0,-1],[0,1]],'il portiere può partire da entrambi i lati senza indizio laterale');
  // ---- D. il braccio dice dove tira ----
  const braccio=await page.evaluate(()=>{ const H=window.__pallanuoto,out=[];
    const gioca=(dir,mano,rif,z,y,prima,spento)=>{ window.__seme(77);const A=window.__rigore(1,dir),P=A.tiratore,s=A.s,gk=A.gk,vecchi=gk.s,m0=s.mano;gk.s={...gk.s,rif};s.mano=mano;P.bersaglio={z:z*s.team.dir,y};P.attesa=.5;P.durata=.95;if(spento)Object.defineProperty(A,'vista',{get:()=>({lato:0,alto:0,k:0}),configurable:true});
      let n=0;while(!(s.charging&&A.tenuto>=P.durata-prima-1e-9)&&n++<400)window.__passi(1);
      s.mesh.g.updateWorldMatrix(true,true);const v=s.ballVistaW,r={x:(v[2]-s.z)*s.team.dir,y:v[1],k:A.vista.k,fisica:(s.J[mano==='S'?'hL':'hR']).map((q,i)=>q-(i===1?s.J.hip[1]:0))};gk.s=vecchi;s.mano=m0;H.game.penalty=null;window.__passi(2);return r; };
    for(const dir of [1,-1])for(const mano of ['D','S']){ const g=(z,y,p=.04,rif=80,spento)=>gioca(dir,mano,rif,z,y,p,spento),bs=g(-1.1,.2),as=g(-1.1,.7),bd=g(1.1,.2),ad=g(1.1,.7),no=g(1.1,.7,.04,80,true);
      out.push({dir,mano,lato:+Math.min(bd.x-bs.x,ad.x-as.x).toFixed(3),alto:+Math.min(bs.y-as.y,bd.y-ad.y).toFixed(3),presto:+gioca(dir,mano,95,1.1,.2,.35).k.toFixed(2),lenti:+gioca(dir,mano,45,1.1,.2,.35).k.toFixed(2),nulla:+gioca(dir,mano,95,1.1,.2,.75).k.toFixed(2),
        scarto:Math.max(...no.fisica.map((v,i)=>Math.abs(v-ad.fisica[i])))}); }
    return out; });
  for(const b of braccio){ const n=JSON.stringify(b);assert.ok(b.lato>.12,'la palla si sposta dalla parte del tiro · '+n);assert.ok(b.alto>.06,'mano bassa per il tiro alto · '+n);
    assert.ok(b.presto>b.lenti+.25&&b.nulla<.05,'con più Riflessi si vede prima, e non troppo presto · '+n);assert.ok(b.scarto<.01,'solo disegno: la palla del gioco è la stessa · '+n); }
  // ---- E. quanto si segna e quanto si para ----
  const N=+(process.argv.find(a=>a.startsWith('--rigori='))||'').slice(9)||(misura?100:40);
  const conti=await page.evaluate(({N})=>{ const H=window.__pallanuoto;H.senzaDisegno=true;let c0=4242;const caso=()=>(c0=c0*16807%2147483647)/2147483647,fine=()=>{window.__passi(6);H.replay?.interrompiReplay?.();};window.__seme(4242);
    const tira=scelta=>{ let gol=0;for(let k=0;k<N;k++){ const A=window.__rigore(0,k%2?1:-1);window.__passi(20);const lato=caso()<.5?1:-1,su=caso()<.5?8+caso()*8:42+caso()*10;let verso=lato;
        window.__dito('touchstart',420,250);window.__passi(scelta?1:51);if(scelta){ let n=0;while(A.tuffoT==null&&A.tenuto<1.12&&n++<90)window.__passi(1);window.__passi(18+Math.floor(caso()*12));const q=A.tuffoPunto;if(q&&Math.abs(q.z)>.3)verso=-Math.sign(q.z*A.s.team.dir);if(A.tenuto<.85)window.__passi(Math.ceil((.85-A.tenuto)*60)); }
        window.__lancia(420,250,verso>0?su:180-su,115,5);if(window.__esito(0)==='gol')gol++;fine(); }return gol/N; };
    // in porta: a indovinare (parte 0,1 s prima del tiro da un lato a caso) o leggendo il braccio come una persona: 0,3-0,5 s per reagire, lato sbagliato 15 volte su 100
    const para=(legge,rif)=>{ let p=0;for(let k=0;k<N;k++){ const A=window.__rigore(1,k%2?1:-1),P=A.tiratore,vecchi=A.gk.s;A.gk.s={...vecchi,rif};let visto=null,n=0,fatto=false;const pronti=18+Math.floor(caso()*12),sbaglia=caso()<.15;
        while(H.ball.holder===A.s&&n++<500){ if(!fatto){ const v=A.vista;if(legge){ if(v.k>.5)visto??=n;if(visto!=null&&n-visto>=pronti){ fatto=true; } }else if(A.s.charging&&A.tenuto>=P.durata-.1)fatto=true;
            if(fatto){ const lato=legge?(Math.abs(v.lato)<.35?0:-Math.sign(v.lato)*(sbaglia?-1:1)):caso()<.5?1:-1,alto=legge?v.alto>0:caso()<.5;window.__dito('touchstart',420,250);if(lato)window.__lancia(420,250,lato>0?(alto?45:8):(alto?135:172),110,4);else{window.__passi(3);window.__dito('touchend',420,250);} } }
          window.__passi(1); }
        if(window.__esito(1)!=='gol')p++;A.gk.s=vecchi;fine(); }return p/N; };
    return {segna:tira(false),segnaAspettando:tira(true),indovina:para(false,75),legge:para(true,75),leggeForte:para(true,95)}; },{N});
  console.log('percentuali '+JSON.stringify(conti));
  if(!misura){ assert.ok(conti.segna>=.55&&conti.segna<=.95,'Ale segna circa quanto nella realtà (77-80%) '+JSON.stringify(conti));assert.ok(conti.legge>conti.indovina+.08,'leggere il braccio serve '+JSON.stringify(conti));assert.ok(conti.legge<=.8,'il portiere non le para tutte '+JSON.stringify(conti)); }
  const allenamento=await page.evaluate(async()=>{
    const H=window.__pallanuoto,S=await import('/src/sfide.js'),viste=[];
    for(const id of ['rigori','porta']){
      S.avviaSfida(id);
      for(let f=0;!H.game.arcade&&f<500;f++)window.__passi(1);
      const A=H.game.arcade;
      viste.push([A?.ruolo,H.game.penalty===A?.s,H.ctrl===(id==='rigori'?A?.s:A?.gk)]);
      S.lasciaSfida();
    }
    return viste;
  });
  assert.deepEqual(allenamento,[['tiro',true,true],['parata',true,true]],'le due sfide del Training Center avviano il duello con i controlli del ruolo');
  assert.deepEqual(errori,[]);
  console.log(`PASS rigore a gesti: ${direzioni.length} direzioni, precisione, tocco e controfallo, tuffo con dito e controller, braccio leggibile in ${braccio.length} casi; Ale segna ${Math.round(conti.segna*100)}% (aspettando il portiere ${Math.round(conti.segnaAspettando*100)}%), para ${Math.round(conti.indovina*100)}% a caso e ${Math.round(conti.legge*100)}% leggendo il braccio`);
}finally{await browser.close();await server.close();}
