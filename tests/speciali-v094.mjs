// Tocchi veri su PALOMB./TIRO con levetta touch e RAF/rig. Nessun nuovo asset grafico.
// v2.77 (Ale: «il colonnello non può essere fatto se il giocatore è in posizione verticale, così come lo schizzo»): chi tocca
// TIRO con l'occasione resta disteso a nuotare fino al rilascio e fa il gesto da disteso; chi è già in verticale, anche se
// scivola ancora veloce, non lo fa. Fino alla v2.76 il tocco alzava il corpo e il gesto partiva lo stesso, da dritti.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const salva=process.argv.find(x=>x.startsWith('--salva='))?.slice(8);
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    let ora=0,seme=94;
    window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
    performance.now=()=>ora;window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__avanza=n=>{
      const H=window.__pallanuoto,disegna=H.renderer.render;H.renderer.render=()=>{};
      try{for(let i=0;i<n;i++){
        const prima=H.ball.revisioneTiro||0,p=H.ball.holder;ora+=1000/60;window.__raf(ora);
        if(p&&(H.ball.revisioneTiro||0)!==prima&&H.ball.shooter===p&&H.ball.state==='flight'&&window.__speciali)
          window.__speciali.lanci.push({kind:H.ball.kind,gesto:p.act?.kind,lob:!!H.ball.lob,t:H.game.time-window.__speciali.t0,
            velocita:Math.hypot(H.ball.vx,H.ball.vy,H.ball.vz),potenza:H.ball.shotPower,oriz:p.oriz||0});
      }}finally{H.renderer.render=disegna;}
    };
    window.__tocchi=[];
    for(const tipo of ['touchstart','touchend'])document.addEventListener(tipo,e=>window.__tocchi.push({tipo,vero:e.isTrusted,
      tasto:e.target.closest?.('[data-b]')?.dataset.b||null,attivi:[...e.touches].map(t=>t.identifier),
      cambiati:[...e.changedTouches].map(t=>t.identifier)}));
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  await page.evaluate(async()=>{
    const [I,C,E,Q,U,T,HUD,R]=await Promise.all(['input','controllo','entrate','schemi','controfuga','tiri','hud','regole'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=H.game,B=H.ball;let n=0;
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    window.__speciali={lanci:[],t0:0,prepara({dir=1,d=4.8,energia=.9,pre=85,fuori=2,eta=2,oriz=.9}={}){
      I.resetInput();C.resetTap();H.replay.interrompiReplay();
      Object.assign(G,{state:'play',autoplay:false,time:100+ ++n*30,clock:120,shot:28,period:1,
        after:null,fermoFallo:null,penalty:null,rigoriFinali:null,possTeam:H.teams[0],possT:100+n*30-eta,passaggi:0,scattando:false});
      H.fight.active=false;
      for(const t of H.teams){E.resetDisposizioneTattica(t);Q.applicaSchema(t,Q.copiaSchema('arco'));
        Object.assign(t,{human:t.idx===0,dir:t.idx===0?dir:-dir,timeouts:0,cambio:null,coda:[],prossimoControllo:Infinity,contro:null});}
      for(const q of H.allPlayers)Object.assign(q,{x:-8*dir,z:(q.i-3)*2,vx:0,vz:0,fx:q.team.dir,fz:0,
        act:null,cut:null,girata:null,charging:false,chargeT:0,oriz:0,excluded:false,uscendo:false,stamina:1,
        pressatoUntil:0,stunUntil:G.time+100,tackleCD:99,colpi:[],freeThrow:false,autobattuta:null,
        qte:null,qteDopo:0,fakeCount:0,fintaPronto:0,shootNext:false,voloPronto:false,areaT:0});
      const p=H.teams[0].players[4],gk=H.teams[1].players[0];
      Object.assign(p,{x:(12.5-d)*dir,z:0,fx:dir,fz:0,vx:dir*1.4,vz:0,oriz,stunUntil:0,stamina:energia});
      p.s={...p.s,pre};Object.assign(gk,{x:(12.5-fuori)*dir,z:0});
      delete p.ballW;delete p.ballVistaW;
      R.giveBall(p);G.possT=G.time-eta;H.__setCtrl(p);B.holdTime=.3;
      this.p=p;this.t0=G.time;this.lanci=[];U.aggiornaQte(p);HUD.updateHUD();
      return this.stato();
    },stato(){
      const p=this.p,b=document.querySelector('.tb[data-b="lob"]'),r=b.getBoundingClientRect();
      return {gesto:p.act?.kind||null,tiene:B.holder===p,distanza:Math.hypot(12.5*p.team.dir-p.x,p.z),
        oriz:p.oriz,velocita:Math.hypot(p.vx,p.vz),scelta:U.sceltaTiroArea(p),carica:p.chargeT,
        bottone:getComputedStyle(b).display!=='none'&&r.width>0&&r.height>0,larghezza:r.width,altezza:r.height,
        qte:p.qte?.tipo||null,scritta:document.querySelector('.tb[data-b="shoot"] small').textContent,lanci:this.lanci.slice()};
    },finta(){T.startAct(this.p,'fake',.35,()=>{});U.aggiornaQte(this.p);HUD.updateHUD();},
    passaggio(){const p=this.p,m=p.team.players[6];T.startAct(p,'pass',.35,()=>T.doPass(p,m));U.aggiornaQte(p);HUD.updateHUD();},
    copri(){const p=this.p,d=H.teams[1].players[3];d.x=p.x+p.team.dir*1.4;d.z=p.z+.2;},
    autobatti(){this.p.freeThrow=true;return R.autoBatti(this.p);},
    aggiorna(){U.aggiornaQte(this.p);HUD.updateHUD();}};
  });
  const cdp=await page.context().newCDPSession(page);let joy=null,attivi=[];
  const invia=async(type,punti)=>{
    // CDP rifiuta touchEnd senza una sequenza touchStart precedente: il
    // primo reset non deve inventare un rilascio che il browser non ha visto.
    if(type==='touchEnd'&&!attivi.length){assert.equal(punti.length,0);return;}
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:punti});
    // In Chromium i punti di touchEnd sono quelli da rilasciare; la lista
    // vuota termina tutta la sequenza. touchMove non rilascia i punti omessi.
    attivi=type==='touchEnd'?(punti.length?attivi.filter(p=>!punti.some(q=>q.id===p.id)):[]):punti.map(p=>({...p}));
  };
  const avanza=n=>page.evaluate(n=>window.__avanza(n),n);
  const stato=()=>page.evaluate(()=>window.__speciali.stato());
  async function levetta(){
    const j=await page.evaluate(()=>{
      const H=window.__pallanuoto,e=H.camera.matrixWorld.elements,L=Math.hypot(e[0],e[2])||1,dir=window.__speciali.p.team.dir;
      const R=document.getElementById('joy').offsetWidth/2+6;
      return {x:100,y:innerHeight*.52,dx:dir*e[0]/L*R*.92,dy:-dir*e[2]/L*R*.92};
    });
    await invia('touchStart',[{x:j.x,y:j.y,id:1}]);joy={x:j.x+j.dx,y:j.y+j.dy,id:1};
    await invia('touchMove',[joy]);
  }
  async function tocca(tasto,fotogrammi=12,{dopoPress}={}){
    const box=await page.locator(`.tb[data-b="${tasto}"]`).boundingBox();assert.ok(box,'comando visibile '+tasto);
    assert.ok(box.width>=44&&box.height>=44,'area di tocco almeno44px');
    const dito={x:box.x+box.width/2,y:box.y+box.height/2,id:2};
    const hit=await page.evaluate(({x,y,tasto})=>document.elementFromPoint(x,y)?.closest('[data-b]')?.dataset.b===tasto,{...dito,tasto});
    assert.ok(hit,'nessun altro elemento copre il comando '+tasto);
    await invia('touchStart',[...(joy?[joy]:[]),dito]);
    await avanza(fotogrammi);
    if(dopoPress)await dopoPress();
    const primaRilascio=await stato();
    // Si rilascia soltanto il dito sul tasto: la levetta resta realmente
    // premuta nella medesima sequenza multitouch del browser.
    await invia('touchEnd',[dito]);await avanza(1);
    for(let i=0;i<60;i++){if((await stato()).lanci.length)break;await avanza(1);}
    return {primaRilascio,dopo:await stato()};
  }
  async function prepara(o){await invia('touchEnd',[]);joy=null;await page.evaluate(o=>window.__speciali.prepara(o),o);}
  const casi=[];
  for(const width of [844,667]){
    await page.setViewportSize({width,height:390});
    for(const dir of [1,-1]){
      for(const [nome,energia,atteso] of [['colonnello',.9,'colonnello'],['schizzo',.45,'schizzo']]){
        await prepara({dir,energia});await levetta();await avanza(3);
        const prima=await stato(),r=await tocca('shoot');
        casi.push({width,dir,nome,atteso,prima,...r});
      }
      // in verticale, ancora in scivolata a 1,4 m/s e con il portiere fra i pali: niente colonnello né schizzo
      for(const energia of [.9,.45]){
        await prepara({dir,energia,oriz:0,fuori:.7});
        const prima=await stato();
        casi.push({width,dir,nome:'in-verticale',prima,...await tocca('shoot',2)});
      }
      await prepara({dir,energia:.9});await levetta();await avanza(3);
      casi.push({width,dir,nome:'tenuto',...(await tocca('shoot',48))});
      await prepara({dir,d:6.15});await levetta();
      for(let i=0;i<60;i++){if((await stato()).distanza<6)break;await avanza(1);}
      const sulConfine=await stato();
      casi.push({width,dir,nome:'palomba-oltre-confine',prima:sulConfine,...await tocca('lob',2)});
      await prepara({dir});await page.evaluate(()=>window.__speciali.finta());
      casi.push({width,dir,nome:'palomba-durante-finta',...await tocca('lob',2)});
      await prepara({dir});await page.evaluate(()=>window.__speciali.passaggio());
      casi.push({width,dir,nome:'passaggio-occupato',dopo:await stato()});
      await prepara({dir,fuori:.7});await levetta();await avanza(3);
      casi.push({width,dir,nome:'difensore-rientrato',...await tocca('shoot',12,{dopoPress:()=>page.evaluate(()=>window.__speciali.copri())})});
      await prepara({dir,d:7.5});await page.evaluate(()=>{window.__speciali.autobatti();window.__speciali.aggiorna();});
      const primaAuto=await stato();
      // Fuori6m non si può aggirare con TIRO l'obbligo di passare dopo
      // l'autobattuta; il tasto PALOMB. deve già essere nascosto.
      casi.push({width,dir,nome:'autobattuta',prima:primaAuto,...await tocca('shoot',2)});
    }
  }
  await invia('touchEnd',[]);
  const tocchi=await page.evaluate(()=>window.__tocchi);
  if(salva)fs.writeFileSync(salva,JSON.stringify({casi,tocchi,errori},null,2)+'\n');
  for(const x of casi){
    const gesto=x.dopo?.lanci[0]?.gesto;
    if(x.nome==='colonnello'||x.nome==='schizzo'){
      assert.equal(x.prima.scelta,x.atteso,'speciale annunciato con portiere fuori '+JSON.stringify(x));
      assert.ok(x.primaRilascio.oriz>=.9&&x.primaRilascio.velocita>1,'durante il tocco si continua a nuotare distesi '+JSON.stringify(x));
      assert.equal(gesto,x.atteso,'il breve tocco fa il gesto in avanzamento '+JSON.stringify(x));
      assert.ok(x.dopo.lanci[0].oriz>=.9,'la palla parte con il corpo disteso '+JSON.stringify(x));
    }else if(x.nome==='in-verticale'){
      assert.ok(x.prima.oriz<.05&&x.prima.velocita>.9,'la scena è davvero in verticale e in scivolata '+JSON.stringify(x));
      assert.equal(x.prima.scelta,null,'in verticale il tasto non promette colonnello o schizzo '+JSON.stringify(x));
      assert.ok(x.dopo.lanci.length===1&&gesto==='polso','in verticale il tocco è il tiro di polso '+JSON.stringify(x));
    }else if(x.nome==='tenuto'){
      assert.ok(x.primaRilascio.oriz<.05,'tenendo TIRO ci si alza per il tiro di sempre '+JSON.stringify(x));
      assert.ok(x.dopo.lanci.length===1&&!['colonnello','schizzo','lob'].includes(gesto)&&x.dopo.lanci[0].potenza>.7,'TIRO tenuto resta potente con il portiere fuori '+JSON.stringify(x));
    }else if(x.nome.startsWith('palomba-')){
      if(x.nome==='palomba-oltre-confine')assert.ok(x.prima.distanza<6&&x.prima.bottone,'PALOMB. resta visibile attraversando6m');
      assert.ok(x.dopo.lanci.length===1&&gesto==='lob'&&x.dopo.lanci[0].lob,'il tasto visibile e scoperto esegue davvero la palombella '+JSON.stringify(x));
    }else if(x.nome==='passaggio-occupato')assert.equal(x.dopo.bottone,false,'non promettere PALOMB. durante un gesto già impegnato');
    else if(x.nome==='difensore-rientrato')assert.ok(!['colonnello','schizzo'].includes(gesto),'l\'opportunità iniziale non supera la nuova copertura difensiva '+JSON.stringify(x));
    else if(x.nome==='autobattuta')assert.ok(!x.prima.bottone&&!x.dopo.lanci.length,'autobattuta: obbligo del passaggio anche fuori6m');
  }
  for(const tasto of ['lob','shoot']){
    assert.ok(tocchi.some(t=>t.tipo==='touchstart'&&t.vero&&t.tasto===tasto),'vero tocco del browser su '+tasto);
    assert.ok(tocchi.some(t=>t.tipo==='touchend'&&t.vero&&t.tasto===tasto&&t.cambiati.includes(2)&&
      t.attivi.length===1&&t.attivi[0]===1),'vero rilascio di '+tasto+' con levetta ancora premuta');
  }
  assert.deepEqual(errori,[]);
  console.log(`PASS speciali v0.94: ${casi.length} scene touch844/667 e due direzioni, speciali/palombella/tenuta/regole`);
}finally{await browser.close();await server.close();}
