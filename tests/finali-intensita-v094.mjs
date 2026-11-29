// Timeout negli ultimi due minuti e iniziativa di un solo difensore vicino.
// Scene mirate: nessun nuovo campione di bilanciamento o modifica alle rose.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const arg=k=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3);
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const pg=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  pg.on('pageerror',e=>errori.push(e.message));
  await pg.addInitScript(()=>{
    let ora=0;window.__rnd=()=>.5;performance.now=()=>ora;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passoFinale=()=>{
      const H=window.__pallanuoto,render=H.renderer.render;H.renderer.render=()=>{};
      try{ora+=1000/60;window.__raf(ora);}finally{H.renderer.render=render;}
    };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  const misure=await pg.evaluate(async()=>{
    const [E,Q,ST,IN,R]=await Promise.all(['entrate','schemi','statistiche','input','regole'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=H.game,B=H.ball,T=H.prova,out=[];
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    let scena=0;
    const check=(nome,ok,dati={})=>out.push({nome,ok:!!ok,...dati});
    function prepara(idx,{clock=90,periodo=4,scarto=-1,eta=.5,timeouts=2,umana=false}={}){
      H.replay.interrompiReplay();IN.resetInput();ST.azzeraStatistiche();
      const t=H.teams[idx],o=H.teams[1-idx],dir=t.dir,gx=12.5*dir;
      Object.assign(G,{state:'play',after:null,fermoFallo:null,period:periodo,clock,shot:28,time:300+(++scena)*20,
        possTeam:t,autoplay:true,penalty:null,rigoriFinali:null,rigoreDifferito:null,scattando:false});
      for(const team of H.teams){
        E.resetDisposizioneTattica(team);Q.applicaSchema(team,Q.copiaSchema('arco'));
        Object.assign(team,{human:team===t&&umana,timeouts:0,timeoutFinale:null,vuoleTimeout:false,
          contro:null,cambio:null,coda:[],prossimoControllo:Infinity});
      }
      t.score=5+scarto;o.score=5;t.timeouts=timeouts;H.fight.active=false;H.__setCtrl(null);
      for(const p of H.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,freeThrow:false,autobattuta:null,
          allontanaFallo:null,stunUntil:0,tackleCD:99,colpi:[],lunge:0,stamina:1,vx:0,vz:0,fx:dir,fz:0,oriz:0,
          cut:null,girata:null,rientro:null,areaT:0,pressatoUntil:0,fintaPronto:0,fakeCount:0,fakeUsed:false,shootNext:false});
        if(p.scheda){p.scheda.fuori=false;p.scheda.pf=0;}
        p.x=p.isGK?(p.team===t?-gx+dir*.7:gx-dir*.7):gx-dir*(p.team===t?7:6);
        p.z=p.isGK?0:(p.i-3.5)*1.3;
      }
      const p=t.players[0];R.giveBall(p);G.possT=G.time-eta;G.shot=28;B.holdTime=.2;
      return {t,o,p,gx,dir};
    }
    for(const idx of [0,1]){
      for(const scarto of [-2,-1,0,1,2]){
        const {t,p}=prepara(idx,{scarto,timeouts:2});
        check(`timeout ${idx}/${scarto}: occasione di preparare`,T.provaTimeoutFinale(p)&&G.state==='stop'&&t.timeouts===1);
      }
      for(const [nome,opts,atteso] of [
        ['ultimo conservato',{timeouts:1,clock:90,scarto:0},false],
        ['due reti urgenti',{timeouts:1,clock:90,scarto:-2},true],
        ['ultimo minuto',{timeouts:1,clock:30,scarto:-1},true],
        ['terzo periodo',{periodo:3},false],['fuori finale',{clock:121},false],
        ['tre reti',{scarto:-3},false],['possesso gia lungo',{eta:5},false],['controllo umano',{umana:true},false]]){
        const {p}=prepara(idx,opts);
        check(`timeout ${idx}: ${nome}`,T.provaTimeoutFinale(p)===atteso);
      }
      {
        const {t,o,gx,dir}=prepara(idx),p=t.players[4];
        p.x=gx-dir*4.5;p.z=0;
        for(const q of o.players)if(!q.isGK){q.x=gx-dir*15;q.z=8;}
        R.giveBall(p);G.possT=G.time-.5;
        check(`timeout ${idx}: non interrompe occasione chiara`,!T.provaTimeoutFinale(p)&&G.state==='play'&&t.timeouts===2);
      }
      {
        const {t,p}=prepara(idx,{clock:30,scarto:-2,timeouts:2});
        const prima=G.clock;window.__passoFinale();
        const clockFermo=G.clock,stamp=t.timeoutFinale;
        check(`timeout ${idx}: il portiere lo chiama nel gioco reale`,G.state==='stop'&&t.timeouts===1&&stamp?.possT===G.possT,
          {clockPrima:prima,clockFermo});
        for(let k=0;k<200&&G.state==='stop';k++)window.__passoFinale();
        const gk=t.players[0];
        check(`timeout ${idx}: cronometro fermo e ripresa preparata`,G.state==='play'&&G.clock===clockFermo&&B.holder===gk&&
          Math.abs(gk.x+t.dir*.4)<1e-8&&Math.abs(gk.z)<1e-8,{clockRipresa:G.clock,xPortiere:gk.x});
        check(`timeout ${idx}: una chiamata per possesso`,!T.provaTimeoutFinale(p)&&t.timeouts===1);
      }
      for(const scarto of [-2,-1,0,1,2]){
        const {t,o}=prepara(idx,{scarto,clock:30}),p=t.players[4],q=t.players[5],c=o.players[4];
        G.possTeam=o;B.holder=c;c.x=0;c.z=0;p.x=.8;p.z=0;q.x=.5;q.z=.3;
        for(const d of t.players)if(d!==p&&d!==q){d.x=8;d.z=8;}
        t.accoppiamenti={uomini:t.players.map(d=>o.players[d.i]),tempo:G.time};
        t.accoppiamenti.uomini[p.i]=c;t.accoppiamenti.uomini[q.i]=o.players[5];
        const uno=T.intensitaContrastoFinale(p,c,'fronte','palleggio');
        const due=T.intensitaContrastoFinale(q,c,'fronte','palleggio');
        check(`intensita ${idx}/${scarto}: un solo difensore`,(scarto<=0?uno.ritmo>1:uno.ritmo===1)&&due.ritmo===1&&due.fallo===0,{uno,due});
        check(`intensita ${idx}/${scarto}: niente regalo da dietro o palla alta`,T.intensitaContrastoFinale(p,c,'dietro','palleggio').ritmo===1&&
          T.intensitaContrastoFinale(p,c,'fronte','alzata').ritmo===1);
        c.freeThrow=true;
        check(`intensita ${idx}/${scarto}: ripresa protetta`,T.intensitaContrastoFinale(p,c,'fronte','palleggio').ritmo===1);c.freeThrow=false;
        G.autoplay=false;H.__setCtrl(p);
        check(`intensita ${idx}/${scarto}: difensore umano conservato`,T.intensitaContrastoFinale(p,c,'fronte','palleggio').ritmo===1);
      }
    }
    return out;
  });
  if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify({casi:misure,errori},null,2)+'\n');
  for(const r of misure)console.log(`${r.ok?'PASS':'FAIL'} ${r.nome}${r.ok?'':' '+JSON.stringify(r)}`);
  assert.deepEqual(errori,[]);assert.equal(misure.filter(r=>!r.ok).length,0,'prove finali fallite');
  console.log(`PASS finali v0.94: ${misure.length} casi, due squadre, cronometro/ripresa reali e nessun errore browser`);
}finally{await browser?.close();await server.close();}
