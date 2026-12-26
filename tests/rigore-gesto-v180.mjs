// Rigore dal punto di vista del giocatore: mira, precisione, forza e scelta del portiere.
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
      for(let f=0;f<200;f++){window.__passi(1);if(H.teams[sq].score>punti)return 'gol';if(H.game.state!=='play'&&!H.ball.inRete)break;if(H.ball.state!=='flight'&&f>30)break;}
      return H.teams[sq].score>punti?'gol':'no';
    };
  });

  // Tocchi sulla porta e pressione del normale tasto in entrambi i campi, su telefono e tablet.
  for(const size of [{width:844,height:390},{width:1280,height:800}]){
    console.log(`Prova della porta a ${size.width} × ${size.height}`);
    await page.setViewportSize(size);
    await page.waitForFunction(()=>Math.abs(window.__pallanuoto.camera.aspect-innerWidth/innerHeight)<.001,null,{polling:50});
    const casi=await page.evaluate(()=>{
      const H=window.__pallanuoto,out=[];
      for(const dir of [-1,1])for(const umana of [0,1]){
        console.log('Rigore di prova: lato '+dir+', '+(umana?'parata':'tiro'));
        const A=window.__rigore(0,dir,umana);if(A.tiratore)A.tiratore.attesa=2;
        window.__passi(18);
        const punto=H.ball3d.parent.getObjectByName('mira-sulla-porta');
        const camera=[...H.camera.matrixWorld.elements,...H.camera.projectionMatrix.elements];
        const anello=punto.getObjectByName('anello-precisione-rigore');
        const davanti=(H.camera.position.x-A.gk.x)*A.s.team.dir<0;
        const maniInQuadro=()=>['testa','bracD','bracS','manoD','manoS'].every(nome=>{
          const p=A.gk.mesh.corpo.ossa[nome].getWorldPosition(H.camera.position.clone()).project(H.camera);
          return Math.abs(p.x)<.90&&Math.abs(p.y)<.88;
        });
        const inAttesa=maniInQuadro(), gkZ=A.gk.z;
        let aderente=true,fermo=true;
        for(const [x,y] of [[-.94,.18],[.96,.72],[0,.65]]){
          window.__punta(A,x,y);
          aderente&&=Math.abs(A.mira.z*A.s.team.dir-x)<.06&&Math.abs(A.mira.y-y)<.035&&punto.visible&&anello.visible===(umana===0);
          fermo&&=!A.s.act&&A.tuffoT==null&&!A.rilascio;
        }
        let tuffo=true;
        if(umana===1){
          // Anche un vecchio tasto TUFFO non deve anticipare il distacco.
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK'}));window.__passi(3);
          window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyK'}));window.__passi(1);
          window.__finche(()=>!!A.s.act);
          window.__punta(A,-.96,.69);
          const scelto={...A.mira};
          let prima=false;
          for(let f=0;f<120&&H.ball.holder===A.s;f++){prima||=A.tuffoT!=null;window.__passi(1);}
          window.__passi(1);
          tuffo=!prima&&Math.abs(gkZ)<.02&&A.tuffoT===A.lancioT
            &&Math.abs(A.tuffoPunto.z-scelto.z)<.001&&Math.abs(A.tuffoPunto.y-scelto.y)<.001;
          window.__passi(9);tuffo&&=maniInQuadro();
        }
        out.push({dir,camera,ruolo:A.ruolo,aderente,fermo,davanti,inAttesa,tuffo});
      }
      return out;
    });
    for(const dir of [-1,1]){
      const [tira,para]=casi.filter(c=>c.dir===dir);
      assert.deepEqual(tira.camera,para.camera,'Stesso tiratore, lato e inquadratura in entrambi i ruoli');
    }
    for(const c of casi){
      assert.ok(c.aderente&&c.fermo,`Tocco, mira e indicatore ${size.width}: ${JSON.stringify(c)}`);
      if(c.ruolo==='parata')assert.ok(c.davanti&&c.inAttesa&&c.tuffo,'Parata frontale al distacco: '+JSON.stringify(c));
    }
    const tiri=await page.evaluate(()=>{
      const H=window.__pallanuoto;
      function tira(preciso,fotogrammi){
        const A=window.__rigore(0);window.__passi(15);window.__punta(A,.83,.62);
        const st=()=>H.arcade.stato();
        window.__finche(()=>preciso?st().precisione>.98:st().precisione<.02);
        const letta=st().precisione;window.__bottone('touchstart');window.__passi(1);
        const anello=H.ball3d.parent.getObjectByName('anello-precisione-rigore');
        const iniziale=st().precisione, scala=anello.scale.x;
        window.__passi(fotogrammi-4);window.__punta(A,-.87,.63);window.__passi(2);
        const fine=st().precisione, potenza=st().potenza;
        window.__bottone('touchend');window.__passi(1);
        const R=A.rilascio;
        return {letta,iniziale,fine,scala,scalaFinale:anello.scale.x,potenza,r:R.r,pw:R.potenza,precisione:R.precisione,mira:R.mira,z:R.mira.z*A.s.team.dir};
      }
      const presto=tira(false,42),giusto=tira(true,42),corto=tira(true,12);
      const A=window.__rigore(0);window.__passi(15);
      window.__bottone('touchstart');window.__passi(22);window.__bottone('touchcancel');window.__passi(12);
      const annullato=H.game.arcade===A&&!A.s.charging&&!A.s.act&&!A.rilascio;
      return {presto,giusto,corto,annullato};
    });
    for(const r of [tiri.presto,tiri.giusto,tiri.corto]){
      assert.ok(Math.abs(r.letta-r.iniziale)<.02&&r.iniziale===r.fine&&r.precisione===r.fine&&r.scala===r.scalaFinale,'Precisione fissata alla pressione');
      assert.ok(Math.abs(r.pw-r.potenza)<.001&&Math.abs(r.z+.87)<.06,'Potenza e ultima correzione di mira al rilascio');
    }
    assert.ok(tiri.presto.r>tiri.giusto.r+.3&&tiri.presto.scala>tiri.giusto.scala&&Math.abs(tiri.presto.pw-tiri.giusto.pw)<.001,'Stessa forza, diversa dispersione');
    assert.ok(tiri.giusto.pw>tiri.corto.pw+.4&&Math.abs(tiri.giusto.r-tiri.corto.r)<.01,'Stessa precisione, forza diversa');
    assert.ok(tiri.annullato,'Interruzione Android durante la carica: nessun tiro');
  }

  const pad=await page.evaluate(()=>{
    const H=window.__pallanuoto,A=window.__rigore(0);window.__passi(15);
    const p={index:0,mapping:'standard',connected:true,axes:[-.75,-.65,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    window.__pad=p;window.__passi(26);p.axes=[0,0,0,0];window.__passi(2);
    const mira={...A.mira};p.buttons[2]={pressed:true,value:1};window.__passi(36);
    p.buttons[2]={pressed:false,value:0};window.__passi(1);window.__pad=null;
    return {mira,z:A.rilascio?.mira.z*A.s.team.dir,pw:A.rilascio?.potenza};
  });
  assert.ok(pad.z<-.4&&pad.mira.y>.60&&pad.pw>.4,'Stick sinistro per puntare e X per tirare: '+JSON.stringify(pad));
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
  console.log('✓ Input touch su telefono e tablet, camera dei due ruoli, controller, rotazione e intuito del portiere.');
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
  const N=+(process.argv.find(a=>a.startsWith('--rigori='))||'').slice(9)||(misura?100:40);
  const conti=await page.evaluate(({N})=>{ const H=window.__pallanuoto;H.senzaDisegno=true;let c0=4242;const caso=()=>(c0=c0*16807%2147483647)/2147483647,fine=()=>{window.__passi(6);H.replay?.interrompiReplay?.();};window.__seme(4242);

    const tira=()=>{let gol=0;for(let k=0;k<N;k++){
      const A=window.__rigore(0,k%2?1:-1);H.senzaDisegno=false;window.__passi(1);H.senzaDisegno=true;window.__passi(17);
      window.__punta(A,(caso()<.5?1:-1)*(1+caso()*.25),caso()<.5?.22:.68);
      window.__finche(()=>H.arcade.stato().precisione>.95);window.__bottone('touchstart');window.__passi(52);
      window.__bottone('touchend');if(window.__esito(0)==='gol')gol++;fine();
    }return gol/N;};
    const para=(legge,rif)=>{ let p=0;for(let k=0;k<N;k++){ const A=window.__rigore(1,k%2?1:-1),P=A.tiratore,vecchi=A.gk.s;A.gk.s={...vecchi,rif};H.senzaDisegno=false;window.__passi(1);H.senzaDisegno=true;let visto=null,n=0,fatto=false;const pronti=18+Math.floor(caso()*12),sbaglia=caso()<.15;
        while(H.ball.holder===A.s&&n++<500){ if(!fatto){ const v=A.vista;if(legge){ if(v.k>.5)visto??=n;if(visto!=null&&n-visto>=pronti){ fatto=true; } }else if(A.s.charging&&A.tenuto>=P.durata-.1)fatto=true;
            if(fatto){const lato=legge?(Math.abs(v.lato)<.35?0:Math.sign(v.lato)*(sbaglia?-1:1)):(caso()<.5?1:-1);
              window.__punta(A,lato*1.1,(legge?v.alto>0:caso()<.5)?.71:.24);}}
          window.__passi(1); }
        if(window.__esito(1)!=='gol')p++;A.gk.s=vecchi;fine(); }return p/N; };
    return {segna:tira(),indovina:para(false,75),legge:para(true,75),leggeForte:para(true,95)}; },{N});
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
  console.log('PASS rigore: due porte e due schermi, mira touch, precisione, potenza, parata e controller.');
}finally{await browser.close();await server.close();}
