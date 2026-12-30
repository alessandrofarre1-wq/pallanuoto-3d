// Rigore dal punto di vista del giocatore (v2.29): dito, controller e tasti, un solo movimento, cerchio del portiere, corpo di chi tira.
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
  page.on('console',m=>{if(m.text().startsWith('Rigore di prova:'))console.log(m.text());});
  await page.addInitScript(()=>{ window.__ritmo=1;let s=180;window.__seme=x=>{s=x|0;};window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};
    let now=0;performance.now=()=>now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{for(let i=0;i<n;i++){now+=1000/60;window.__raf(now);}};window.__pad=null;navigator.getGamepads=()=>window.__pad?[window.__pad]:[]; });
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(async()=>{
    const H=window.__pallanuoto,el=H.renderer.domElement;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();window.__passi(420);
    window.__rigore=(sq,dir=1,umana=0)=>{ const t=H.teams[sq],g=H.game;window.__dito('touchend',0,0);H.replay?.interrompiReplay?.();H.cronaca.svuota();H.teams[0].dir=dir;H.teams[1].dir=-dir;g.autoplay=false;
      Object.assign(g,{state:'play',after:null,penalty:null,rigoriFinali:null,rimessaLaterale:null,menuTempi:null,clock:300,shot:28});
      for(const q of H.allPlayers)Object.assign(q,{act:null,excluded:false,charging:false,chargeT:0,freeThrow:false,stamina:1});
      for(let i=0;i<150&&(i<1||g.arcade);i++)window.__passi(1);if(g.arcade)throw new Error('rigore di prima ancora aperto');H.replay?.interrompiReplay?.();g.after=null;g.state='play';
      H.teams.forEach((squadra,i)=>{squadra.human=i===umana;});H.regole.setupPenalty(t,t.players[4]);g.state='play';g.timer=0;g.after=null;window.__passi(2);return g.arcade; };
    const dita=new Map(), tiro=document.querySelector('.tb[data-b="shoot"]');
    window.__dito=(tipo,x,y,bottone=false)=>{
      const id=bottone?8:7, target=bottone?tiro:el;
      const t=new Touch({identifier:id,target,clientX:x,clientY:y});
      if(tipo==='touchend'||tipo==='touchcancel')dita.delete(id);else dita.set(id,t);
      target.dispatchEvent(new TouchEvent(tipo,{bubbles:true,cancelable:true,changedTouches:[t],touches:[...dita.values()]}));
    };
    window.__bottone=tipo=>{
      const r=tiro.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
      if(tipo==='touchstart'&&!tiro.contains(document.elementFromPoint(x,y)))throw Error('TIRO coperto sulla pagina');
      window.__dito(tipo,x,y,true);
    };
    window.__schermo=(x,y,z)=>{const v=H.camera.position.clone().set(x,y,z).project(H.camera);return[v.x,v.y];};
    window.__punta=(A,x,y)=>{
      const v=window.__schermo(12.5*A.s.team.dir,y,x*A.s.team.dir);
      const px=(1+v[0])*innerWidth/2,py=(1-v[1])*innerHeight/2;
      if(document.elementFromPoint(px,py)!==el)throw Error('Punto della porta coperto: '+document.elementFromPoint(px,py)?.outerHTML.slice(0,100));
      window.__dito('touchstart',px,py);window.__dito('touchend',px,py);window.__passi(1);
    };
    window.__finche=(verifica,limite=360)=>{
      for(let f=0;f<limite&&!verifica();f++)window.__passi(1);
      if(!verifica())throw Error('Condizione di gioco non raggiunta: '+verifica);
    };
    window.__esito=sq=>{
      const punti=H.teams[sq].score;
      let volata=false;      // v2.74: dal rilascio del dito la palla parte dopo 0,82 s
      for(let f=0;f<260;f++){window.__passi(1);volata||=H.ball.state==='flight';if(H.teams[sq].score>punti)return 'gol';if(H.game.state!=='play'&&!H.ball.inRete)break;if(volata&&H.ball.state!=='flight'&&f>30)break;}
      return H.teams[sq].score>punti?'gol':'no';
    };
  });

  // Dito sulla porta e tasto in entrambi i campi, su telefono e tablet (il mirino ci va alla sua velocità; v2.74: chi tira mira anche prima di premere).
  for(const size of [{width:844,height:390},{width:1280,height:800}]){
    console.log(`Prova della porta a ${size.width} × ${size.height}`);
    await page.setViewportSize(size);
    await page.waitForFunction(()=>Math.abs(window.__pallanuoto.camera.aspect-innerWidth/innerHeight)<.001,null,{polling:50});
    const casi=await page.evaluate(()=>{
      const H=window.__pallanuoto,out=[];
      for(const dir of [-1,1])for(const umana of [0,1]){
        console.log('Rigore di prova: lato '+dir+', '+(umana?'parata':'tiro'));
        const A=window.__rigore(0,dir,umana);if(A.tiratore){A.tiratore.attesa=.5;A.tiratore.durata=.57;}
        window.__passi(14);
        const punto=H.ball3d.parent.getObjectByName('mira-sulla-porta'), anello=H.ball3d.parent.getObjectByName('anello-precisione-rigore');
        const camera=[...H.camera.matrixWorld.elements,...H.camera.projectionMatrix.elements];
        const davanti=(H.camera.position.x-A.gk.x)*A.s.team.dir<0;
        const maniInQuadro=()=>['testa','bracD','bracS','manoD','manoS'].every(nome=>{
          const p=A.gk.mesh.corpo.ossa[nome].getWorldPosition(H.camera.position.clone()).project(H.camera);
          return Math.abs(p.x)<.90&&Math.abs(p.y)<.88;
        });
        const inAttesa=maniInQuadro(), prima={visto:punto.visible,anello:anello.visible};
        // prima di TIRO chi tira sposta già il mirino e non parte niente (v2.74); il cerchio del portiere aspetta il fischio
        window.__punta(A,-.94,.2);window.__passi(4);
        const fermo=!A.inizio&&(umana===0?A.mira.z*A.s.team.dir<-.05:A.mira.z===0)&&!A.s.act&&A.tuffoT==null;
        if(umana===0)window.__bottone('touchstart');
        window.__finche(()=>A.inizio);
        const tempi=[];let aderente=true;
        for(const [x,y] of [[-.94,.2],[.6,.7]]){
          window.__punta(A,x,y);let n=0;
          while(n<60&&Math.hypot(A.mira.z*A.s.team.dir-x,A.mira.y-y)>.06){window.__passi(1);n++;}
          tempi.push(n);aderente&&=n<60&&punto.visible&&anello.visible===(umana===0);
        }
        const libero=!A.s.act&&A.tuffoT==null;
        let tuffo=true;
        if(umana===1){
          // un tocco breve non è lo slancio; il dito tenuto e poi alzato sì, dal punto dov'è il cerchio
          const v=window.__schermo(12.5*A.s.team.dir,.69,-.7*A.s.team.dir),px=(1+v[0])*innerWidth/2,py=(1-v[1])*innerHeight/2;
          window.__dito('touchstart',px,py);window.__passi(20);const tenuto=A.tuffoT==null,scelto={...A.mira};window.__dito('touchend',px,py);window.__passi(1);
          tuffo=tenuto&&A.scelto&&Math.hypot(A.mira.z-scelto.z,A.mira.y-scelto.y)<.08&&Math.abs(A.mira.z*A.s.team.dir+.7)<.1&&H.ball.holder===A.s;
          window.__passi(9);tuffo&&=maniInQuadro();
        } else window.__bottone('touchend');
        out.push({dir,camera,ruolo:A.ruolo,prima,fermo,aderente,tempi,libero,davanti,inAttesa,tuffo});
      }
      return out;
    });
    for(const dir of [-1,1]){
      const [tira,para]=casi.filter(c=>c.dir===dir);
      assert.deepEqual(tira.camera,para.camera,'Stesso tiratore, lato e inquadratura in entrambi i ruoli');
    }
    for(const c of casi){
      const n=JSON.stringify({...c,camera:0});
      assert.ok(c.fermo&&c.aderente&&c.libero,`Dito, mira e indicatore ${size.width}: ${n}`);
      assert.equal(c.prima.visto,c.ruolo==='tiro','il cerchio del portiere compare solo al fischio · '+n);
      if(c.ruolo==='parata')assert.ok(c.davanti&&c.inAttesa&&c.tuffo,'Parata frontale, slancio alzando il dito: '+n);
    }
    // v2.74: si sceglie da fermi in acqua (forza e precisione secondo quanto si tiene TIRO), poi il corpo fa tutto di seguito: dal dito alzato
    // alla palla che parte passano sempre gli stessi 0,82 s, e mentre si tiene il corpo resta basso.
    const tiri=await page.evaluate(()=>{
      const H=window.__pallanuoto,SPEED=1.1;
      function tira(tenuta,fine='touchend'){
        const A=window.__rigore(0);window.__passi(15);window.__punta(A,.83,.62);window.__bottone('touchstart');window.__finche(()=>A.inizio);
        let alto=0;window.__finche(()=>{alto=Math.max(alto,A.s.chargeT);return A.tenuto>=tenuta*SPEED||!!A.presa;});
        window.__bottone(fine);window.__finche(()=>A.presa);const via=A.tenuto;window.__finche(()=>A.rilascio);const R=A.rilascio;let t=0;
        for(let f=0;f<300&&H.ball.holder===A.s;f++){window.__passi(1);t=A.tenuto;}
        return {alto,sale:(t-via)/SPEED,t:t/SPEED,r:R.r,pw:R.potenza,precisione:R.precisione,tardi:R.tardi,z:R.mira.z*A.s.team.dir,punto:R.punto};
      }
      return {corto:tira(.2),presto:tira(.5),giusto:tira(.62),dopo:tira(.76),lungo:tira(1.6),interrotto:tira(.5,'touchcancel')};
    });
    const n=JSON.stringify(tiri);
    for(const r of Object.values(tiri))assert.ok(r.sale>.76&&r.sale<.88&&r.alto===0,'dal dito alzato alla palla sempre lo stesso tempo, e fino ad allora il corpo resta basso '+n);
    assert.ok(tiri.giusto.t>1.35&&tiri.giusto.t<1.55,'il rigore ben fatto dura circa un secondo e mezzo '+n);
    assert.ok(tiri.corto.pw<.65&&tiri.presto.pw>.95&&tiri.giusto.pw===1&&!tiri.giusto.tardi,'forza secondo il rilascio '+n);
    assert.ok(tiri.corto.r>tiri.presto.r&&tiri.presto.r>tiri.giusto.r+.1&&tiri.dopo.r>tiri.giusto.r+.1,'anello che si stringe e poi si riapre '+n);
    assert.ok(tiri.lungo.tardi&&(Math.abs(tiri.lungo.punto.z)>1.5||tiri.lungo.punto.y>.9),'chi tiene premuto troppo tira fuori '+n);
    assert.ok(tiri.interrotto.pw>.95&&!tiri.interrotto.tardi,'un’interruzione del telefono vale come TIRO rilasciato '+n);
  }

  // Controller (Ale): chi tira tiene R2 o X e mira con la levetta sinistra, chi para usa la levetta destra e R2, L2 oppure la lascia.
  const pad=await page.evaluate(()=>{
    const H=window.__pallanuoto,nuovo=()=>window.__pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    const premi=(i,v)=>{window.__pad.buttons[i]={pressed:v,value:+v};},out={tiri:[],parate:[]};
    for(const tasto of [7,2]){
      nuovo();premi(7,true);const A=window.__rigore(0);window.__passi(10);const daScatto=A.inizio;      // il grilletto dello scatto va prima lasciato
      premi(7,false);window.__passi(5);premi(tasto,true);window.__passi(3);window.__pad.axes=[-.8,-.7,0,0];window.__passi(26);window.__pad.axes=[0,0,0,0];
      window.__finche(()=>!(A.tenuto<.68));
      premi(tasto,false);window.__finche(()=>A.rilascio);out.tiri.push({daScatto,z:A.rilascio.mira.z*A.s.team.dir,y:A.rilascio.mira.y,pw:A.rilascio.potenza,timeout:H.game.state});
    }
    for(const modo of ['R2','L2','lascia']){
      nuovo();const A=window.__rigore(1);A.tiratore.attesa=.3;A.tiratore.durata=.57;window.__finche(()=>A.inizio);
      window.__pad.axes=[0,0,.7,-.7];window.__finche(()=>H.arcade.stato().gambe.fase==='verde');const mira={...A.mira};
      if(modo==='lascia'){window.__pad.axes=[0,0,.35,-.3];window.__passi(1);window.__pad.axes=[0,0,0,0];}else premi(modo==='R2'?7:6,true);
      window.__passi(2);out.parate.push({modo,scelto:A.scelto,fase:A.tuffoGambe?.fase,z:A.mira.z*A.s.team.dir,y:A.mira.y,fermo:Math.hypot(A.mira.z-mira.z,A.mira.y-mira.y),timeout:H.game.state});
      premi(6,false);premi(7,false);
    }
    window.__pad=null;return out;
  });
  for(const r of pad.tiri)assert.ok(!r.daScatto&&r.z<-.6&&r.y>.6&&r.pw===1,'R2 o X per tirare, levetta sinistra per mirare: '+JSON.stringify(pad));
  for(const r of pad.parate)assert.ok(r.scelto&&r.fase==='verde'&&r.z>.9&&r.y>.65&&r.fermo<.12&&r.timeout==='play','levetta destra e slancio: '+JSON.stringify(pad));

  // Le qualità del portiere (Ale): Riflessi = velocità del cerchio, gambe = durata del verde, Posizione = quanto copre il cerchio stretto.
  const qualita=await page.evaluate(()=>{
    const H=window.__pallanuoto,prova=(chi)=>{const A=window.__rigore(1),v=A.gk.s;A.gk.s={...v,rif:70,frz:70,res:70,pos:70,...chi};A.tiratore.attesa=.3;A.tiratore.durata=.61;A.tiratore.bersaglio={z:0,y:.5};
      window.__finche(()=>A.inizio);window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}));window.__passi(12);const strada=Math.abs(A.mira.z);window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight'}));
      let verde=0,r=9;for(let f=0;f<300&&A.tuffoT==null&&H.ball.holder===A.s;f++){window.__passi(1);const q=H.arcade.stato();r=Math.min(r,q.raggio);if(q.gambe.fase==='verde')verde++;}
      A.gk.s=v;return {strada:+strada.toFixed(2),verde,r:+r.toFixed(3)};};
    return {rif:[prova({rif:50}),prova({rif:95})],gambe:[prova({frz:45,res:45}),prova({frz:95,res:95})],pos:[prova({pos:50}),prova({pos:95})]};
  });
  { const q=qualita,n=JSON.stringify(q);
    assert.ok(q.rif[1].strada>q.rif[0].strada*1.35,'con più Riflessi il cerchio corre di più '+n);
    assert.ok(q.gambe[1].verde>=q.gambe[0].verde+3,'gambe più forti: il verde dura di più '+n);
    assert.ok(q.pos[1].r>q.pos[0].r+.015,'con più Posizione il cerchio stretto copre di più '+n); }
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
    for(let i=0;i<140&&A.tuffoT==null;i++)window.__passi(1);
    const z=A.tuffoPunto?.z;
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyK'}));window.__passi(1);
    return [A.indizio?.lato,Math.sign(z)];
  }));
  assert.deepEqual(intuito,[[0,-1],[0,1]],'il portiere può partire da entrambi i lati senza indizio laterale');
  console.log('✓ Input touch su telefono e tablet, camera dei due ruoli, controller, rotazione e intuito del portiere.');
  // ---- D. il corpo dice dove tira ----
  const braccio=await page.evaluate(()=>{ const H=window.__pallanuoto,out=[];
    const gioca=(dir,mano,z,y,tempo,spento)=>{ window.__seme(77);const A=window.__rigore(1,dir),P=A.tiratore,s=A.s,m0=s.mano;s.mano=mano;P.palomba=false;P.bersaglio={z:z*s.team.dir,y};P.attesa=.5;P.durata=.43;if(spento)Object.defineProperty(A,'vista',{get:()=>({lato:0,alto:0,torsione:0,k:0}),configurable:true});
      let n=0;while(!(s.charging&&A.tenuto>=tempo-1e-9)&&n++<400)window.__passi(1);
      s.mesh.g.updateWorldMatrix(true,true);const o=s.mesh.corpo.ossa,V=()=>H.camera.position.clone(),D=o.bracD.getWorldPosition(V()),S=o.bracS.getWorldPosition(V()),v=s.ballVistaW;
      const r={x:(v[2]-s.z)*s.team.dir,y:v[1],k:A.vista.k,busto:Math.abs(Math.atan2(D.x-S.x,Math.abs(D.z-S.z)))*180/Math.PI,fisica:(s.J[mano==='S'?'hL':'hR']).map((q,i)=>q-(i===1?s.J.hip[1]:0))};s.mano=m0;H.game.penalty=null;window.__passi(2);return r; };
    for(const dir of [1,-1])for(const mano of ['D','S']){ const lungo=mano==='D'?-1:1,g=(l,y,t=1,spento)=>gioca(dir,mano,l*1.1,y,t,spento),bs=g(-1,.2),as=g(-1,.7),bd=g(1,.2),ad=g(1,.7),no=g(1,.7,1,true);
      const incrocio=lungo<0?as:ad, primo=lungo<0?ad:as, primoBasso=lungo<0?bd:bs;
      out.push({dir,mano,lato:+Math.min(bd.x-bs.x,ad.x-as.x).toFixed(3),alto:+Math.min(bs.y-as.y,bd.y-ad.y).toFixed(3),incrocio:+incrocio.busto.toFixed(1),primo:+primo.busto.toFixed(1),primoBasso:+primoBasso.busto.toFixed(1),
        inizio:+gioca(dir,mano,1.1,.2,.35).k.toFixed(2),meta:+gioca(dir,mano,1.1,.2,.85).k.toFixed(2),scarto:Math.max(...no.fisica.map((v,i)=>Math.abs(v-ad.fisica[i])))}); }
    return out; });
  for(const b of braccio){ const n=JSON.stringify(b);assert.ok(b.lato>.12,'la palla si sposta dalla parte del tiro · '+n);assert.ok(b.alto>.06,'mano bassa per il tiro alto · '+n);
    assert.ok(b.incrocio>b.primo+8&&b.incrocio>b.primoBasso+8,'busto molto ruotato = incrocio sul palo lungo, chiuso = primo palo · '+n);
    assert.ok(b.inizio<.05&&b.meta>.6,'il corpo parla mentre il braccio sale, non al fischio · '+n);assert.ok(b.scarto<.01,'solo disegno: la palla del gioco è la stessa · '+n); }
  const N=+(process.argv.find(a=>a.startsWith('--rigori='))||'').slice(9)||(misura?100:40);
  const conti=await page.evaluate(({N})=>{ const H=window.__pallanuoto;H.senzaDisegno=true;let c0=4242;const caso=()=>(c0=c0*16807%2147483647)/2147483647,fine=()=>{window.__passi(6);H.replay?.interrompiReplay?.();};window.__seme(4242);

    const tira=()=>{let gol=0;for(let k=0;k<N;k++){
      const A=window.__rigore(0,k%2?1:-1);H.senzaDisegno=false;window.__passi(1);H.senzaDisegno=true;window.__passi(17);
      window.__punta(A,(caso()<.5?1:-1)*(1+caso()*.25),caso()<.5?.22:.68);window.__bottone('touchstart');window.__passi(1);
      const lascia=.68+(caso()+caso()-1)*.13;window.__finche(()=>!(A.tenuto<lascia));      // più o meno 0,12 s di errore nel rilascio
      window.__bottone('touchend');if(window.__esito(0)==='gol')gol++;fine();
    }return gol/N;};
    // legge: guarda il corpo e dopo 0,2-0,32 s sceglie (lato sbagliato 15 volte su 100, altezza 20); poi tocca TUFFO sul verde, quando il cerchio è arrivato
    const tuffo=()=>{window.__bottone('touchstart');window.__passi(1);window.__bottone('touchend');};
    const para=(legge,q)=>{ let p=0;for(let k=0;k<N;k++){ const A=window.__rigore(1,k%2?1:-1),P=A.tiratore,vecchi=A.gk.s,dir=A.s.team.dir;A.gk.s={...vecchi,rif:q,pos:q,frz:q,res:q};H.senzaDisegno=false;window.__passi(1);H.senzaDisegno=true;let n=0,fatto=false,puntato=false;
        const b=P.bersaglio,quando=.825+(.2+.12*caso())*1.1,x=legge?(Math.abs(b.z)<.35?0:Math.sign(b.z*dir)*(caso()<.15?-1:1)):caso()<.5?1:-1,y=legge?(b.y>.45)===(caso()>.2):caso()<.5,scatto=.05+.12*caso();let verde=null;
        while(H.ball.holder===A.s&&n++<500){ if(!puntato&&A.inizio&&A.tenuto>=quando){puntato=true;window.__punta(A,x*1.12,y?.7:.23);}
          if(H.arcade.stato()?.gambe?.fase==='verde')verde??=A.tenuto;
          if(!fatto&&verde!=null&&A.tenuto>=verde+scatto&&Math.hypot(A.mira.z*dir-x*1.12,A.mira.y-(y?.7:.23))<.15){fatto=true;tuffo();}else window.__passi(1); }
        if(window.__esito(1)!=='gol')p++;A.gk.s=vecchi;fine(); }return p/N; };
    return {segna:tira(),indovina:para(false,75),legge:para(true,75),leggeForte:para(true,95)}; },{N});
  console.log('percentuali '+JSON.stringify(conti));
  if(!misura){ assert.ok(conti.segna>=.55&&conti.segna<=.95,'Ale segna circa quanto nella realtà (77-80%) '+JSON.stringify(conti));assert.ok(conti.legge>conti.indovina+.08,'leggere il braccio serve '+JSON.stringify(conti));assert.ok(conti.legge<=.8&&conti.leggeForte<=.9,'il portiere non le para tutte '+JSON.stringify(conti)); }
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
  console.log('PASS rigore: due porte e due schermi, dito, un solo movimento, cerchio del portiere, corpo di chi tira e controller.');
}finally{await browser.close();await server.close();}
