// Fischio senza spostamenti imposti e autobattuta con obbligo di passaggio.
// v1.06: nel fischio l'autore del fallo nuota via (resta ferma solo la vittima); interferenza solo se ostacola la battuta.
// v1.13: dopo un'espulsione chi ha la palla batte un tiro libero (dentro i 6 m deve passare); alza e tira dal fallo semplice fuori
// dai 6 m: il computer lo sceglie, per Ale TIRO tenuto a braccio carico oltre ALZA_TIRA.tenuta è controfallo.
// RAF/rig reali; GPU sospesa durante i passi che misurano soltanto movimento.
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
    let ora=0;window.__rndValore=.5;window.__rnd=()=>window.__rndValore;
    performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passoFallo=()=>{
      const H=window.__pallanuoto,render=H.renderer.render;H.renderer.render=()=>{};
      try{ora+=1000/60;window.__raf(ora);}finally{H.renderer.render=render;}
    };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  const misure=await pg.evaluate(async()=>{
    const [R,E,ST,IN,TI,Q,IA,TA]=await Promise.all(['regole','entrate','statistiche','input','tiri','schemi','ia','taratura'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=H.game,B=H.ball,[a,o]=H.teams,esiti=[];
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    let scena=0;
    const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
    const check=(nome,ok,dati={})=>esiti.push({nome,ok:!!ok,...dati});
    function setup(dir,profondita=6.8){
      H.replay.interrompiReplay();IN.resetInput();ST.azzeraStatistiche();
      Object.assign(G,{state:'play',after:null,fermoFallo:null,time:200+(++scena)*20,period:1,clock:120,shot:20,
        possTeam:a,autoplay:false,penalty:null,rigoriFinali:null,rigoreDifferito:null,scattando:false});
      a.dir=dir;o.dir=-dir;
      for(const t of H.teams){
        Q.applicaSchema(t,Q.copiaSchema('arco'));E.resetDisposizioneTattica(t);
        Object.assign(t,{human:t===a,timeouts:0,contro:null,coda:[],cambio:null,prossimoControllo:Infinity,vuoleTimeout:false});
      }
      for(const p of H.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,freeThrow:false,autobattuta:null,
          allontanaFallo:null,falloDa:null,falloT:null,alzaTiraT:null,motivoTiro:null,stunUntil:G.time+100,tackleCD:99,colpi:[],lunge:0,stamina:1,
          vx:0,vz:0,fx:dir,fz:0,oriz:0,cut:null,girata:null,rientro:null,areaT:0,pressatoUntil:0,
          fintaPronto:0,fakeUsed:false,fakeCount:0,shootNext:false});
        if(p.scheda){p.scheda.pf=0;p.scheda.fuori=false;}
        p.x=(p.team===a?-8:8)*dir;p.z=p.isGK?0:(p.i-3)*2.5;
      }
      const c=a.players[4],d=o.players[5],q=a.players[2];
      Object.assign(c,{x:(12.5-profondita)*dir,z:0,stunUntil:0});
      Object.assign(d,{x:c.x+dir*.8,z:0,stunUntil:0});
      Object.assign(q,{x:dir*.5,z:7.5,stunUntil:0});
      R.giveBall(c);G.possT=G.time-10;G.shot=20;ST.azioneAperta().tipo='parita';
      H.__setCtrl(c);B.holdTime=.5;
      return {c,d,q};
    }
    for(const dir of [1,-1]){
      // Un contrasto appartiene al duello corrente: ricezione, battuta e cambio di controllo
      // non devono trasformare due disturbi precedenti nel fallo di un nuovo difensore.
      for(const cambio of ['comando','ricevente','fischio']){
        const {c,d,q}=setup(dir),altro=o.players[3];
        d.tackleCD=0;window.__rndValore=.99;
        R.contrasto(d,c);G.time+=.1;R.contrasto(d,c);
        let portatore=c;
        if(cambio==='comando')H.__setCtrl(d);
        if(cambio==='ricevente'){q.x=c.x;q.z=c.z;R.giveBall(q);portatore=q;}
        if(cambio==='fischio'){
          R.foul(altro,c);G.state='play';G.fermoFallo=null;G.after=null;R.autoBatti(c);
        }
        G.time+=.1;R.contrasto(d,portatore);
        check(`pressing ${dir} ${cambio}: primo intervento del nuovo duello`,G.state==='play'&&d.colpi.length===1&&portatore.pressatoUntil>G.time);
        if(cambio==='comando'){
          G.time+=.1;R.contrasto(d,c);G.time+=.1;R.contrasto(d,c);G.time+=.3;R.chiudiSalto(d);      // v2.58: il terzo tocco è un salto, l'arbitro fischia quando arriva la mano
          check(`pressing ${dir}: terzo tocco effettivo punibile`,G.state==='stop'&&c.freeThrow&&c.falloDa===d);
        }
        window.__rndValore=.5;
      }
      {
        const {c,d}=setup(dir),aiuto=o.players[3];
        R.foul(d,c);G.state='play';G.fermoFallo=null;G.after=null;G.possT=G.time-20;
        Object.assign(aiuto,{x:c.x+.45*dir,z:c.z,stunUntil:0,tackleCD:0,colpi:[]});
        window.__rndValore=.001;window.__passoFallo();window.__rndValore=.5;
        check(`pressing ${dir}: attende la battuta anche il secondo difensore`,B.holder===c&&c.freeThrow&&!(c.pressatoUntil>G.time)&&!aiuto.colpi.length);
        R.autoBatti(c);G.time+=.05;R.contrasto(aiuto,c);
        check(`pressing ${dir}: dopo la battuta la palla è contendibile`,c.pressatoUntil>G.time&&c.pressatoDa===aiuto);
      }
      {
        const {c,d,q}=setup(dir),prima=H.allPlayers.map(p=>[p.x,p.z]);
        c.vx=dir;d.vx=-dir;q.vx=dir*.7;
        R.foul(d,c);
        check(`fischio ${dir}: nessun corpo riposizionato`,prima.every(([x,z],i)=>H.allPlayers[i].x===x&&H.allPlayers[i].z===z));
        // v1.06: al fischio autore e vittima si arrestano, ma nel fischio resta ferma solo la vittima; l'autore nuota via (prima fermo
        // anche lui fino alla ripresa, e alla battuta era ancora entro 1 m: interferenza)
        check(`fischio ${dir}: autore e vittima arrestati, ferma solo la vittima`,c.vx===0&&d.vx===0&&q.vx===dir*.7&&G.fermoFallo.includes(c)&&!G.fermoFallo.includes(d));
        const qc={x:q.x,z:q.z},cc={x:c.x,z:c.z},dd={x:d.x,z:d.z};
        let maxPasso=0,primaD={x:d.x,z:d.z};
        for(let k=0;k<20;k++){window.__passoFallo();maxPasso=Math.max(maxPasso,dist(d,primaD));primaD={x:d.x,z:d.z};}
        check(`fischio ${dir}: altri continuano, vittima ferma, autore si allontana nuotando`,G.state==='stop'&&dist(q,qc)>.02&&dist(c,cc)<1e-8&&dist(d,c)>dist(dd,cc)+.05&&maxPasso<.08,
          {altro:dist(q,qc),vittima:dist(c,cc),autore:dist(d,dd),distanza:dist(d,c),maxPasso});
        for(let k=0;k<100;k++){
          window.__passoFallo();maxPasso=Math.max(maxPasso,dist(d,primaD));primaD={x:d.x,z:d.z};
          if(d.excluded)break;
        }
        check(`fischio ${dir}: allontanamento nuotato`,maxPasso<.08&&dist(d,c)>1.04&&!d.excluded,{maxPasso,distanza:dist(d,c)});
      }
      {
        const {c,q}=setup(dir);
        c.freeThrow=true;
        check(`diretto ${dir}: libero fuori6 prima di autobattere`,!R.tiroLiberoVietato(c));
        H.prova.movePlayer(c,dir,0,false,1/60);
        check(`autobattuta ${dir}: movimento la batte, palla ancora sua`,!!c.autobattuta&&!c.freeThrow&&B.holder===c&&R.tiroLiberoVietato(c));
        const tiri0=H.statistiche[0].tiri;
        TI.doShoot(c,.7,false,null);
        check(`autobattuta ${dir}: tiro diretto impedito anche fuori6`,B.state==='held'&&B.holder===c&&H.statistiche[0].tiri===tiri0);
        B.state='free';B.holder=null;B.kind=null;R.giveBall(c);
        check(`autobattuta ${dir}: autopresa non cancella obbligo`,R.tiroLiberoVietato(c));
        TI.doPass(c,q);R.giveBall(q);TI.doPass(q,c);R.giveBall(c);
        check(`autobattuta ${dir}: passaggio e ritorno riaprono il tiro`,!R.tiroLiberoVietato(c)&&!c.autobattuta);
        c.freeThrow=true;R.autoBatti(c);R.giveBall(o.players[3]);R.giveBall(c);
        check(`autobattuta ${dir}: recupero nuovo senza vincolo vecchio`,!R.tiroLiberoVietato(c));
        c.freeThrow=true;R.autoBatti(c);B.state='dead';B.holder=null;R.giveBall(c);c.freeThrow=true;
        check(`autobattuta ${dir}: nuova ripresa non eredita il vincolo`,!R.tiroLiberoVietato(c));
        c.freeThrow=true;R.autoBatti(c);const scheda=c.scheda;c.scheda={...scheda};
        check(`autobattuta ${dir}: sostituto non eredita obbligo`,!R.tiroLiberoVietato(c));c.scheda=scheda;
        c.autobattuta=null;c.freeThrow=true;G.state='stop';
        check(`autobattuta ${dir}: non parte prima della ripresa`,!R.autoBatti(c)&&!c.autobattuta);
      }
      // v1.13 (spunto F): dopo l'espulsione chi ha la palla batte un tiro libero; dentro i 6 m (anche dentro i 2 m) il tiro in carica si
      // ferma e non si può tirare direttamente, né per Ale né per il computer; fuori dai 6 m il tiro diretto resta lecito
      for(const prof of [1.6,4.5,7.5]){
        const {c,d}=setup(dir,prof);window.__rndValore=.05;
        TI.startAct(c,'shot',.3,()=>TI.doShoot(c,.8,false,null));
        R.exclude(d,c,'prova','altro');
        const dentro=prof<6, tiri0=H.statistiche[0].tiri;
        check(`espulsione ${prof} m ${dir}: tiro libero a chi ha la palla, gesto fermato`,c.freeThrow&&!c.act&&!c.charging&&B.holder===c,{freeThrow:c.freeThrow,act:c.act?.kind});
        check(`espulsione ${prof} m ${dir}: ${dentro?'tiro diretto vietato':'tiro diretto lecito'}`,R.tiroLiberoVietato(c)===dentro);
        if(dentro){
          check(`espulsione ${prof} m ${dir}: niente tiro diretto da comando`,TI.startAct(c,'shot',.1,()=>TI.doShoot(c,.8,false,null))===false&&!c.act);
          let gesti=new Set();for(let k=0;k<30&&B.holder===c;k++){IA.aiCarrier(c,1/60);if(c.act)gesti.add(c.act.kind);TI.updateActs(1/60);}
          check(`espulsione ${prof} m ${dir}: il computer non tira`,![...gesti].some(g=>g!=='pass')&&H.statistiche[0].tiri===tiri0,{gesti:[...gesti]});
        }
        window.__rndValore=.5;
      }
      // v1.13 (spunto G): alza e tira del computer dal fallo semplice fuori dai 6 m, in buona posizione e se «se la sente»; mai dentro i 6 m,
      // mai dopo la prima decisione; senza finta
      for(const [prof,valore,atteso] of [[7.2,.05,true],[7.2,.99,false],[5,.05,false]]){
        const {c,d}=setup(dir,prof);a.human=false;
        c.pressatoUntil=G.time+1.1;c.pressatoDa=d;      // come in partita: il fallo arriva dopo un contrasto di disturbo (finisce con il fischio)
        R.foul(d,c);
        // nel fotogramma del fischio (stato 'stop', chi ha fatto fallo ancora addosso) la scelta non si fa e non si consuma
        if(valore<.5){ window.__rndValore=valore;IA.aiCarrier(c,1/60);window.__rndValore=.5;
          check(`alza e tira computer ${prof} m ${dir}: nel fischio non decide`,G.state==='stop'&&c.motivoTiro!=='alza e tira'&&c.alzaTiraT!==c.falloT,{stato:G.state,motivo:c.motivoTiro}); }
        G.state='play';G.fermoFallo=null;G.after=null;d.z=3;d.x=c.x;
        for(const q of o.players)if(!q.isGK&&q!==d)q.z=q.z>=0?Math.max(q.z,4):Math.min(q.z,-4);      // linea di tiro libera
        window.__rndValore=valore;IA.aiCarrier(c,1/60);window.__rndValore=.5;
        const alza=c.motivoTiro==='alza e tira'&&!!c.act&&c.act.kind!=='fake'&&c.act.kind!=='pass';
        check(`alza e tira computer ${prof} m caso ${valore} ${dir}: ${atteso?'tira subito':'non tira'}`,alza===atteso,{motivo:c.motivoTiro,act:c.act?.kind});
        if(atteso){c.act=null;c.motivoTiro=null;window.__rndValore=.05;IA.aiCarrier(c,1/60);window.__rndValore=.5;
          check(`alza e tira computer ${dir}: una sola scelta per fallo`,c.motivoTiro!=='alza e tira');}
      }
      // v1.13 (spunto G): per Ale TIRO con il tiro libero fuori dai 6 m è un alza e tira: rilasciato in tempo parte il tiro; tenuto a
      // braccio carico oltre ALZA_TIRA.tenuta è controfallo (palla agli avversari), senza finte nel frattempo
      for(const tenuta of [.4,TA.ALZA_TIRA.tenuta+.25]){
        const {c,d}=setup(dir,7.2);c.pressatoUntil=G.time+1.1;c.pressatoDa=d;
        R.foul(d,c);G.state='play';G.fermoFallo=null;G.after=null;d.z=3;d.x=c.x;d.allontanaFallo=null;
        IN.resetInput();IN.keys.KeyK=true;let finte=0;
        for(let k=0;k<Math.round(tenuta*60);k++){window.__passoFallo();if(c.act?.kind==='fake')finte++;if(G.rimessaLaterale||B.holder!==c)break;}
        IN.keys.KeyK=false;for(let k=0;k<20&&!G.rimessaLaterale&&B.holder===c;k++)window.__passoFallo();
        const lungo=tenuta>TA.ALZA_TIRA.tenuta, r=G.rimessaLaterale;
        const assegnato=r?.tipo==='controfallo'&&r.battitore.team===o;
        if(lungo)for(let k=0;k<600&&r&&G.rimessaLaterale===r;k++)window.__passoFallo();
        check(`alza e tira Ale tenuto ${tenuta.toFixed(2)} s ${dir}: ${lungo?'controfallo':'tiro'}`,
          finte===0&&(lungo?assegnato&&G.state==='play'&&B.holder===r.battitore&&!!B.holder.freeThrow===!r.lanciatore:B.shooter===c&&(B.kind==='shot'||B.state==='flight'||G.state==='stop')),
          {finte,holder:B.holder?.team?.short,shooter:B.shooter===c,kind:B.kind,stato:B.state});
      }
      // v1.06: entro 1 m l'interferenza c'è solo se ostacola la battuta (davanti nella direzione del gioco, addosso, braccio alzato,
      // contrasto o slancio); dietro chi batte, fermo e con il braccio giù, non si fischia
      for(const caso of ['arretra','rimane','controllato','dietro','dietroAlzato','dietroAddosso']){
        const {c,d}=setup(dir);R.foul(d,c);G.state='play';G.fermoFallo=null;G.after=null;
        const old=R.ARBITRI.interferenza;R.ARBITRI.interferenza=50;
        R.autoBatti(c);
        const prima=R.controllaAutoBattuta(c);
        check(`interferenza ${caso} ${dir}: verifica differita`,!prima&&!d.excluded);
        G.time+=.2;
        if(caso==='arretra'||caso==='controllato'){d.x+=dir*.08;d.vx=dir*.4;d.vz=0;d.act=null;if(d.J)d.J.alzato=false;}
        if(caso.startsWith('dietro')){d.x=c.x-dir*(caso==='dietroAddosso'?.7:.9);d.z=c.z;d.vx=d.vz=0;d.act=null;d.lunge=0;d.colpi=[];
          d.J=d.J||{};d.J.alzato=caso==='dietroAlzato';}
        if(caso==='controllato')H.__setCtrl(d);
        const fischio=R.controllaAutoBattuta(c);R.ARBITRI.interferenza=old;
        const atteso=caso==='arretra'||caso==='dietro'?false:true;
        check(`interferenza ${caso} ${dir}: ${atteso?'niente immunita indebita':'nessun fischio senza ostacolo'}`,atteso?fischio&&d.excluded:!fischio&&!d.excluded,{fischio,escluso:d.excluded,distanza:dist(d,c)});
      }
    }
    return esiti;
  });
  if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify({casi:misure,errori},null,2)+'\n');
  for(const r of misure)console.log(`${r.ok?'PASS':'FAIL'} ${r.nome}${r.ok?'':' '+JSON.stringify(r)}`);
  assert.deepEqual(errori,[]);
  assert.equal(misure.filter(r=>!r.ok).length,0,'prove fallo/autobattuta fallite');
  console.log(`PASS ripresa fallo v0.94: ${misure.length} casi, entrambi i versi, nessun errore browser`);
}finally{await browser?.close();await server.close();}
