// Ale: basta ritorni senza sbocco; il tempo di gara può finire prima dei 28 s.
// Policy simmetrica, memoria alimentata da veri lanci e decisioni nel RAF/rig.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const salva=process.argv.find(x=>x.startsWith('--salva='))?.slice(8);
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const pg=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  pg.on('pageerror',e=>errori.push(e.message));
  await pg.addInitScript(()=>{
    let seed=23,ora=0;
    window.__seme=n=>{seed=n;};
    window.__rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    performance.now=()=>ora;window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__passo=()=>{
      const R=window.__pallanuoto.renderer,disegna=R.render;R.render=()=>{};
      try{ora+=1000/60;window.__raf(ora);}finally{R.render=disegna;}
    };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  const risultato=await pg.evaluate(async()=>{
    const [E,Q,ST,I,IA,TI]=await Promise.all(['entrate','schemi','statistiche','input','ia','tiri'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=H.game,B=H.ball,T=H.prova,dt=1/60;
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    const policy=[];
    for(const idx of [0,1])for(const scarto of [-2,-1,0,1,2])for(const clock of [90,30,10]){
      const t=H.teams[idx],o=H.teams[1-idx];t.score=5+scarto;o.score=5;
      const g={period:4,time:100,possT:96,clock,shot:28},p=T.pianoAttacco(t,g,o);
      policy.push({idx,scarto,clock,...p});
    }
    const t=H.teams[1],o=H.teams[0];t.score=3;o.score=5;
    const normale=T.pianoAttacco(t,{period:3,time:100,possT:96,clock:30,shot:28},o);
    const presto=T.pianoAttacco(t,{period:4,time:100,possT:96,clock:150,shot:28},o);
    t.score=2;
    const distante=T.pianoAttacco(t,{period:4,time:100,possT:96,clock:30,shot:28},o);
    t.score=3;
    const budgetIniziale=T.pianoAttacco(t,{period:4,time:100,possT:100,clock:60,shot:28},o);
    const budgetTrascorso=T.pianoAttacco(t,{period:4,time:113,possT:100,clock:47,shot:15},o);
    let numero=0;
    const put=(p,d,z,dir)=>Object.assign(p,{x:(12.5-d)*dir,z:z*dir,vx:0,vz:0});
    function setup(idx,{clock=90,shot=20,eta=8,depth=7,freeThrow=false,scarto=0}={}){
      H.replay.interrompiReplay();I.resetInput();ST.azzeraStatistiche();
      const a=H.teams[idx],d=H.teams[1-idx],dir=a.dir;
      Object.assign(G,{state:'play',after:null,time:300+(++numero)*40,period:4,clock,shot,autoplay:true,
        penalty:null,rigoriFinali:null,fermoFallo:null,rigoreDifferito:null,scattando:false,possTeam:a});
      a.score=5+scarto;d.score=5;H.fight.active=false;
      for(const team of H.teams){
        E.resetDisposizioneTattica(team);Q.applicaSchema(team,Q.copiaSchema('arco'));
        Object.assign(team,{human:false,contro:null,cambio:null,coda:[],prossimoControllo:Infinity,timeouts:0,
          vuoleTimeout:false,atkPlay:0,nextDrive:Infinity,cross:false,setteAnnunciato:false});
      }
      for(const p of H.allPlayers){
        Object.assign(p,{act:null,charging:false,chargeT:0,excluded:false,uscendo:false,cut:null,girata:null,
          appoggio:null,stunUntil:0,stamina:1,tackleCD:99,colpi:[],pressatoUntil:0,pressatoDa:null,
          freeThrow:false,oriz:0,fx:dir,fz:0,shootNext:false,scaricoDopoFinta:false,fintaPronto:0,
          fakeCount:0,fakeUsed:false,fakeUntil:0,decideT:0,areaT:0,rientro:null,alPozzetto:false,
          ricevutoPassaggio:false,ricevutoInEntrata:false,alVolo:false});
        delete p.ballW;delete p.ballVistaW;
        if(p.scheda){p.scheda.fuori=false;p.scheda.pf=0;}
        put(p,p.team===a?18:10,p.isGK?0:(p.i-3)*2.4,dir);
      }
      const p=a.players[4],centro=E.centroAttacco(a),q=a.players[6];
      put(p,depth,0,dir);put(centro,2.6,0,dir);put(q,6.5,3.5,dir);
      put(d.players[0],.7,0,dir);put(a.players[0],24.3,0,dir);
      const marcatore=E.difensoreEntrata(centro);put(marcatore,1.9,.1,dir);
      // Uno schema ha un appoggio disponibile, ma non una ricezione libera
      // già davanti alla porta. Difesa a parità: nessuna controfuga artificiale.
      for(const x of d.players)if(!x.isGK&&x!==marcatore)put(x,5.6,5+(x.i%2)*1.8,dir);
      H.regole.giveBall(p);p.freeThrow=freeThrow;p.falloT=G.time;
      G.possT=G.time-eta;G.shot=shot;G.passaggi=3;ST.azioneAperta().t0=G.possT;
      a.contro=null;d.defPlay=2;H.__setCtrl(null);B.holdTime=.25;
      return {a,d,p,q,centro,dir};
    }
    const memoria=[];
    for(const idx of [0,1]){
      const {a,d,dir}=setup(idx),p=a.players[4],q=a.players[6],terzo=a.players[5];
      put(p,7,3,dir);put(q,8.5,0,dir);put(terzo,7,-3,dir);
      put(E.centroAttacco(a),18,0,dir);
      for(const x of d.players)put(x,.6,x.isGK?0:8,dir);
      H.regole.giveBall(q);B.holdTime=.5;
      const cpuPrima=T.bestPassTarget(q,false),umanoPrima=T.humanPassTarget(q,0,0);
      // I lanci usano il vero doPass (quindi la registrazione di produzione).
      // Qui si isola la scelta dopo la presa: non si simulano gli intercetti.
      function passa(da,a){H.regole.giveBall(da);T.doPass(da,a);G.time+=.35;H.regole.giveBall(a);B.holdTime=.5;}
      passa(p,q);
      const primo=T.penalitaRitorno(q,p),cpuDopo=T.bestPassTarget(q,false),umanoDopo=T.humanPassTarget(q,0,0);
      passa(q,p);passa(p,q);
      const ripetuto=T.penalitaRitorno(q,p),vicinanza=T.penalitaRitorno(q,p,{press:.8});
      const pressionePrima=q.pressatoUntil;q.pressatoUntil=G.time+.2;
      const pressione=T.penalitaRitorno(q,p,{press:.8});q.pressatoUntil=pressionePrima;
      const x=p.x,z=p.z;put(p,5.5,3,dir);const progresso=T.penalitaRitorno(q,p);p.x=x;p.z=z;
      const occasione=T.penalitaRitorno(q,p,{occasione:true});
      G.time+=4;const scaduto=T.penalitaRitorno(q,p);
      passa(p,q);ST.chiudiAzione('persa');ST.apriAzione(a);const nuovaAzione=T.penalitaRitorno(q,p);
      passa(p,q);G.possT+=.1;const nuovoPossesso=T.penalitaRitorno(q,p);
      memoria.push({idx,cpuPrima:cpuPrima?.i,cpuDopo:cpuDopo?.i,ritorno:p.i,alternativa:terzo.i,
        umanoPrima:umanoPrima?.i,umanoDopo:umanoDopo?.i,primo,ripetuto,vicinanza,pressione,progresso,occasione,scaduto,nuovaAzione,nuovoPossesso});
    }
    const rilascioDinamico=[];
    for(const idx of [0,1])for(const caso of ['taglio-lontano','taglio-pronto','linea-chiusa','rischio-alto','umano-intenzionale']){
      const {a,d,p,q,dir}=setup(idx);
      put(q,7.7,-7,dir);
      for(const x of d.players)if(!x.isGK)put(x,18,8,dir);
      const umano=caso==='umano-intenzionale';
      let armato=false;
      if(!umano){
        IA.aiPass(p,q);armato=p.act?.kind==='pass';
        G.time+=dt;TI.updateActs(dt);
      }
      // Il piano cambia DOPO il primo pezzo della preparazione del passaggio.
      // Le giunture non servono a questa lettura geometrica: updateActs è
      // quello reale; non si anticipa né si chiama la callback a mano.
      if(caso==='taglio-lontano'||umano)q.cut={x:q.x,z:q.z,inizio:G.time};
      if(caso==='taglio-pronto'){
        put(q,4.2,-.5,dir);q.cut={x:q.x,z:q.z,inizio:G.time};
      }
      if(caso==='linea-chiusa'||caso==='rischio-alto'||umano){
        const dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz),lato=caso==='rischio-alto'?.55:0;      // v1.19: col volo vero del teso (fino a 15,5 m/s, prima 10,9) a 0,6 m il rischio scende al 29%; 0,55 m resta fuori dal corridoio di 0,5
        Object.assign(d.players[4],{x:(p.x+q.x)/2-dz/L*lato,z:(p.z+q.z)/2+dx/L*lato,stunUntil:0});
      }
      const pronto=TI.entrataPronta(q),linea=TI.laneClear(p,q.x,q.z,a,.5),rischio=TI.passLaneRisk(p,q);
      if(umano){G.autoplay=false;a.human=true;H.__setCtrl(p);TI.doPass(p,q);}
      else for(let frame=0;frame<30;frame++){G.time+=dt;TI.updateActs(dt);}
      rilascioDinamico.push({idx,caso,armato,pronto,linea,rischio,
        lanciato:B.state==='flight'&&B.kind==='pass'&&B.target===q,trattenuta:B.state==='held'&&B.holder===p,
        annullato:p.act===null});
    }
    const scene=[];
    for(const idx of [0,1])for(const mano of ['D','S'])for(const caso of ['sirena','tiro-libero','inizio-lontano']){
      const inizio=caso==='inizio-lontano',libero=caso==='tiro-libero';
      const {a,p}=setup(idx,{clock:inizio?90:2.2,shot:inizio?28:20,eta:inizio?0:8,
        depth:inizio?12:libero?5.2:7,freeThrow:libero,scarto:inizio?-2:0});
      p.mano=mano;
      // I compagni e i difensori sono minacce statiche della fixture. Il
      // portatore, la palla, la partita e tutte le ossa seguono il RAF reale.
      for(const x of H.allPlayers)if(x!==p&&!x.isGK)x.stunUntil=G.time+5;
      const t0=G.time,clock0=G.clock,scatti=[];let lancio=null;
      for(let frame=0;frame<(inizio?45:120);frame++){
        window.__passo();
        if(p.act&&!scatti.some(x=>x.kind===p.act.kind))scatti.push({kind:p.act.kind,t:G.time-t0});
        if(B.state==='flight'&&B.shooter?.team===a){lancio={kind:B.kind,da:B.shooter.i,a:B.target?.i,t:G.time-t0,clock:G.clock};break;}
        if(G.state!=='play')break;
      }
      scene.push({idx,mano,caso,lancio,azioni:scatti,clock0,clock:G.clock,stato:G.state});
    }
    const confrontoFinale=[];
    // Stessa squadra, mano, seme e disposizione chiusa: nel terzo tempo si
    // può costruire; sotto di due reti nel quarto bisogna lasciare tempo
    // per recuperare la palla e per un altro attacco. Difensori tutti mobili.
    for(const finale of [false,true]){
      // v1.11: partita nuova prima di ognuno dei due finali (come rigori-finali, v0.98), così la coppia differisce solo per periodo e
      // punteggio. Prima il secondo finale ereditava dal primo un espulso sostituito dal pozzetto (un altro atleta, con altre
      // statistiche, nello stesso corpo), la parata ancora in corso del portiere e la lotta al centro, che setup non azzera.
      document.getElementById('goBtn').click();
      window.__seme(7919);
      const {a,d,dir}=setup(1,{clock:30,shot:27,eta:1,scarto:finale?-2:0});
      G.period=finale?4:3;
      const F=[null,[2.6,0],[2.6,6.2],[2.6,-6.2],[6.3,3.6],[6.3,-3.6],[7.8,0]];
      for(const p of a.players)if(!p.isGK)put(p,...F[p.i],dir);
      for(const dif of d.players)if(!dif.isGK){
        const att=H.v046.uomoDi(dif);
        Object.assign(dif,{x:att.x+dir*.9,z:att.z+dir*.2,vx:0,vz:0});
        dif.lagX=att.x;dif.lagZ=att.z;
      }
      const portatore=a.players[6];portatore.mano='D';
      H.regole.giveBall(portatore);G.possT=G.time-1;G.shot=27;G.passaggi=0;ST.azioneAperta().t0=G.possT;
      B.holdTime=.25;a.contro=null;d.defPlay=2;
      const t0=G.time,piano=T.pianoAttacco(a),inizioDifesa=d.players.filter(p=>!p.isGK).map(p=>({p,x:p.x,z:p.z}));
      const passaggi=[],azioni=[],pause=[];let tiro=null,esito='limite osservazione',volo=null,pausa=null,frame=0;
      const iniziali={portatore:portatore.i,distanza:Math.hypot(12.5*dir-portatore.x,portatore.z),
        distanzaDifensore:Math.min(...d.players.filter(p=>!p.isGK).map(p=>Math.hypot(p.x-portatore.x,p.z-portatore.z))),
        immobili:H.allPlayers.filter(p=>!p.isGK&&p.stunUntil>G.time).length,
        motore:{...portatore.st},schema:a.schema?.id,mano:portatore.mano};
      for(;frame<60*45;frame++){
        window.__passo();
        if(G.state==='stop'||G.state==='countdown'){
          if(!pausa||pausa.stato!==G.state){
            pausa={stato:G.state,t:G.time-t0,clock:G.clock,shot:G.shot,fotogrammi:0,
              coinvolti:(G.fermoFallo||[]).map(p=>({squadra:p.team.idx,i:p.i}))};pause.push(pausa);
          }
          pausa.fotogrammi++;
        }else pausa=null;
        const h=B.holder;
        if(h?.team===a&&h.act?.kind==='fake'&&!azioni.some(x=>x.p===h.i&&x.inizio===h.act))azioni.push({p:h.i,inizio:h.act});
        const chiave=B.state==='flight'?B.shooter?.uid+':'+B.target?.uid+':'+Math.round((G.time-B.flightT)*1000):null;
        if(B.state==='flight'&&B.kind==='pass'&&B.shooter?.team===a&&chiave!==volo){
          passaggi.push({da:B.shooter.i,a:B.target?.i,t:G.time-t0});
        }
        volo=chiave;
        if(B.state==='flight'&&B.kind==='shot'&&B.shooter?.team===a){
          tiro={da:B.shooter.i,t:G.time-t0,motivo:B.shooter.motivoTiro,velocita:Math.hypot(B.vx,B.vy,B.vz),
            distanza:Math.hypot(12.5*dir-B.shooter.x,B.shooter.z)};esito='tiro';break;
        }
        if(G.possTeam!==a){esito='perdita';break;}
        // Un fallo ordinario non conclude l'attacco: si lascia svolgere la
        // ripresa reale, con cronometri fermi, senza cancellare falli o pose.
        if(G.clock<=0||G.period!==(finale?4:3)){esito='fine periodo';break;}
        if(['over','menu','paused'].includes(G.state)){esito=G.state;break;}
      }
      confrontoFinale.push({finale,seme:7919,periodo:finale?4:3,scarto:finale?-2:0,iniziali,piano,
        durata:G.time-t0,tempoReale:frame/60,clock:G.clock,shot:G.shot,tiro,passaggi,finte:azioni.length,esito,pause,
        falli:H.statistiche.map(s=>({squadra:s.nome,falli:s.falli})),
        difensoriMossi:inizioDifesa.filter(({p,x,z})=>Math.hypot(p.x-x,p.z-z)>.1).length});
    }
    return {policy,normale,presto,distante,budgetIniziale,budgetTrascorso,memoria,rilascioDinamico,scene,confrontoFinale};
  });
  if(salva)fs.writeFileSync(salva,JSON.stringify({...risultato,errori},null,2)+'\n');
  for(const p of risultato.policy){
    assert.ok(p.finale&&p.recupera===(p.scarto<0)&&p.pari===(p.scarto===0),'lettura punteggio/finale '+JSON.stringify(p));
    assert.ok(p.tempo<=p.clock&&p.tempo<=28&&p.chiusura<=p.tempo,'non si spende più del tempo reale '+JSON.stringify(p));
    if(p.scarto<0)assert.ok(p.costruzione<risultato.normale.costruzione&&p.budget<=16,'si accorcia la costruzione quando occorre recuperare');
    if(p.scarto===0)assert.ok(p.costruzione<risultato.normale.costruzione&&p.costruzione>5,'pari: maggiore iniziativa senza tiro appena arrivati');
  }
  for(const idx of [0,1]){
    const uno=risultato.policy.find(p=>p.idx===idx&&p.clock===30&&p.scarto===-1);
    const due=risultato.policy.find(p=>p.idx===idx&&p.clock===30&&p.scarto===-2);
    assert.ok(due.budget<uno.budget&&2*due.budget+8<=30,'due reti richiedono spazio per almeno due attacchi e il recupero');
  }
  assert.ok(!risultato.normale.finale&&!risultato.presto.finale&&!risultato.distante.finale,'nessuna urgenza speciale nel terzo periodo, presto o con tre gol di scarto');
  assert.equal(risultato.budgetTrascorso.budget,risultato.budgetIniziale.budget,'il budget resta quello fissato all\'inizio del possesso, non si contrae una seconda volta col cronometro');
  assert.ok(Math.abs(risultato.budgetTrascorso.chiusura-3)<1e-6,'dopo13s di un budget16s restano3s, non0');
  for(const m of risultato.memoria){
    assert.ok(m.primo>0&&m.ripetuto>m.primo,'il ritorno ripetuto pesa più di quello singolo '+JSON.stringify(m));
    assert.ok(m.vicinanza>0,'la sola marcatura stretta non annulla il controllo dei ritorni');
    assert.ok(m.cpuPrima===m.ritorno&&m.cpuDopo===m.alternativa,'la CPU sceglie un altro appoggio sicuro, anziché ripetere il ritorno '+JSON.stringify(m));
    assert.equal(m.umanoPrima,m.umanoDopo,'PASSA neutro umano non viene dirottato dal controllo anti-ritorno');
    for(const k of ['pressione','progresso','occasione','scaduto','nuovaAzione','nuovoPossesso'])assert.equal(m[k],0,k+' azzera la penalità '+JSON.stringify(m));
  }
  for(const x of risultato.rilascioDinamico){
    if(x.caso!=='umano-intenzionale')assert.ok(x.armato,'la linea era passabile quando la CPU ha armato il passaggio '+JSON.stringify(x));
    if(x.caso==='taglio-pronto')assert.ok(x.pronto&&x.lanciato,'il passaggio non viene annullato se il taglio crea un vantaggio reale '+JSON.stringify(x));
    else if(x.caso==='umano-intenzionale')assert.ok(!x.pronto&&x.rischio>.3&&x.lanciato,'doPass conserva il passaggio umano intenzionale anche se rischioso '+JSON.stringify(x));
    else{
      if(x.caso==='taglio-lontano')assert.equal(x.pronto,false,'il ricevente è davvero ancora lontano');
      if(x.caso==='linea-chiusa')assert.equal(x.linea,false,'il difensore ha chiuso davvero la traiettoria durante la preparazione');
      if(x.caso==='rischio-alto')assert.ok(x.linea&&x.rischio>.3,'il corridoio resta geometricamente libero ma il rischio al tempo di arrivo è alto');
      assert.ok(!x.lanciato&&x.trattenuta&&x.annullato,'la CPU rilegge la situazione al rilascio e conserva la palla '+JSON.stringify(x));
    }
  }
  for(const s of risultato.scene){
    if(s.caso==='inizio-lontano')assert.ok(!s.lancio||s.lancio.kind!=='shot','recuperare due reti non autorizza un tiro appena si arriva a12m '+JSON.stringify(s));
    else{
      assert.ok(s.lancio&&s.lancio.t<s.clock0&&s.lancio.clock>0,'il gesto parte e rilascia prima della sirena '+JSON.stringify(s));
      assert.equal(s.lancio.kind,s.caso==='tiro-libero'?'pass':'shot','scelta lecita prima della sirena '+JSON.stringify(s));
      assert.ok(!s.azioni.some(a=>a.kind==='fake'),'non avvia una nuova finta sulla sirena '+JSON.stringify(s));
    }
  }
  const confronto=risultato.confrontoFinale,normaleVivo=confronto.find(x=>!x.finale),recupero=confronto.find(x=>x.finale);
  for(const x of confronto){
    assert.ok(x.iniziali.distanza>7&&x.iniziali.distanza<8.5&&x.iniziali.distanzaDifensore<1.2,'attacco schierato realmente coperto '+JSON.stringify(x));
    assert.equal(x.iniziali.immobili,0,'nessun difensore o attaccante congelato nella coppia reale');
    assert.ok(x.difensoriMossi>=4,'la difesa si muove nel seguito '+JSON.stringify(x));
  }
  assert.deepEqual(recupero.iniziali,normaleVivo.iniziali,'disposizione iniziale, mano e valori motore identici nei due finali');
  assert.ok(recupero.tiro&&recupero.tiro.t<=recupero.piano.budget+.8&&recupero.clock>18,
    'sotto di due, la CPU conclude entro il budget lasciando tempo per un recupero e un altro attacco '+JSON.stringify(recupero));
  assert.deepEqual(errori,[]);
  console.log('Confronto finale vivo: '+JSON.stringify(confronto));
  console.log(`PASS ritmo v0.94: ${risultato.policy.length} letture del finale, due sequenze anti-ritorno, ${risultato.rilascioDinamico.length} rilasci dinamici, ${risultato.scene.length} scene RAF/rig e un confronto accoppiato a difesa mobile`);
}finally{await browser.close();await server.close();}
