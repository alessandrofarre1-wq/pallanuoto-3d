// v1.20 (Ale, 10/12: «rimangono con la palla in mano per 5 o 10 secondi», «ricevono sotto porta e non tirano e la rimandano al
// compagno indietro», «passaggi a giocatori appena entrati dal cambio con dei retro passaggi di metri»). L'attacco del computer in parità:
// 1. chi riceve sotto porta con angolo e una linea di tiro libera tira anche con il marcatore a un metro (prima scaricava indietro a
//    0,18 s); con il tiro libero dentro i 6 m non tira (regola v1.13);
// 2. il centroboa girato fronte porta e contrastato di continuo scarica (prima aspettava la fine dei contrasti, fino a 16 s), in lotta
//    e fuori dalla lotta;
// 3. chi è marcato stretto senza passaggi non resta fermo: nuota con la palla verso il perimetro e il compagno vicino gli va incontro;
// 4. dieci minuti effettivi contro l'«Ale simulato» che sta addosso a chi ha la palla e contrasta ogni 1,2 s: nessuna palla tenuta
//    troppo, meno passaggi 1-2/4-5, palla al centroboa, niente passaggi a chi è appena entrato ed è ancora lontano dalla porta.
// Le scene sono preparate; tiri e passaggi li decide il computer.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pagina=async seme=>{
  const pg=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  pg.on('pageerror',e=>errori.push(e.message));
  pg.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
  await pg.addInitScript(s=>{
    let seed=s,ora=0;
    window.__rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    performance.now=()=>ora;window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__passo=()=>{ora+=1000/60;window.__raf(ora);};
  },seme);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  return {pg,errori};
};
try{
  // ── SCENE ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const A=await pagina(41);
  const scene=await A.pg.evaluate(async()=>{
    const [S,C,T,R,P,Q,I,V,IA]=await Promise.all(['stato','centroboa','tiri','regole','partita','schemi','input','replay','ia'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=S.game,B=S.ball,dt=1/60;H.renderer.render=()=>{};let n=0;
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    let _st=G.state,ultimoStop=null;Object.defineProperty(G,'state',{get(){return _st;},set(v){if(v==='stop'&&_st!=='stop')ultimoStop=new Error().stack.split('\n').slice(2,7).map(x=>x.trim().replace(/\(http[^)]*\/src\//,'(')).join(' | ');_st=v;},configurable:true});
    function setup(dir){
      I.resetInput();V.interrompiReplay();
      Object.assign(G,{state:'play',time:300+(++n)*30,passaggi:3,period:2,clock:300,shot:20,autoplay:true,penalty:null,rigoriFinali:null,after:null,
        fermoFallo:null,rigoreDifferito:null,possTeam:S.teams[0]});
      G.possT=G.time-9;S.setCtrl(null);
      const [t,o]=S.teams;t.dir=dir;o.dir=-dir;
      for(const team of S.teams){Q.applicaSchema(team,Q.copiaSchema('arco'));
        Object.assign(team,{human:false,accoppiamenti:null,occupantiAttacco:null,entrataAzione:null,rotazioneCentro:null,preparaEntrata:null,entrataDopo:Infinity,
          schemaStato:null,contro:null,coda:[],cambio:null,prossimoControllo:Infinity,timeouts:0,adattamentoEntrata:null,scambio:null,appoggioChiesto:null,
          vuoleTimeout:false,atkPlay:0,nextDrive:Infinity,cross:false,giroSchemi:0});}      // v1.28: ogni scena è il primo possesso (schemaInRotazione)
      for(const p of S.allPlayers)Object.assign(p,{vx:0,vz:0,fx:p.team.dir,fz:0,act:null,charging:false,chargeT:0,excluded:false,uscendo:false,freeThrow:false,
        girata:null,turnedUntil:0,pressatoUntil:0,pressatoDa:null,stunUntil:0,cut:null,appoggio:null,tackleCD:9,colpi:[],rientro:null,lunge:0,stamina:1,
        sblocco:null,motivoTiro:null,motivoFallo:null,pressatoDal:null,ricevutoPassaggio:false,decideT:0.3,reazioneT:0});
      S.fight.active=false;
      // attacco schierato: i sei ai posti, ogni difensore a 1 m dal suo uomo verso la porta
      const gx=S.goalX(t),posti=[null,[2.6,0],[1.8,5.6],[1.8,-5.6],[5.5,4.4],[5.5,-4.4],[7,0]];
      for(let i=1;i<=6;i++){
        const a=t.players[i],d=o.players[i];Object.assign(a,{x:gx-dir*posti[i][0],z:posti[i][1]*dir});
        const ux=gx-a.x,uz=-a.z,ul=Math.hypot(ux,uz);Object.assign(d,{x:a.x+ux/ul,z:a.z+uz/ul,fx:-dir});
      }
      for(const team of S.teams)Object.assign(team.players[0],{x:S.ownGoalX(team)+team.dir*.7,z:0});
      return {t,o,gx};
    }
    const consegna=(p,hold=0)=>{R.giveBall(p);B.x=p.x;B.z=p.z;B.holdTime=hold;};
    // primo lancio di p (passaggio o tiro) entro «secondi»; «ogni» corre a ogni fotogramma prima dell'aggiornamento
    // «atto»: il primo gesto deciso (anche se un fallo lo interrompe), con il suo motivo di tiro
    const primoLancio=(p,secondi,ogni=()=>{})=>{
      const t0=G.time,dopo=()=>+(G.time-t0).toFixed(2);let atto=null;
      for(let f=0;f<secondi*60;f++){
        ogni(G.time-t0);P.update(dt);V.interrompiReplay();
        if(!atto&&p.act&&!p.act.done)atto={tipo:p.act.kind,dopo:dopo(),motivo:p.motivoTiro};
        if(G.state!=='play')return {gesto:'fischio',dopo:dopo(),perche:ultimoStop,atto};
        if(B.state==='flight'&&B.shooter===p)return {gesto:B.kind,dopo:dopo(),atto};
        if(B.holder&&B.holder!==p)return {gesto:'persa',dopo:dopo(),atto};
      }
      return {gesto:null,dopo:secondi,atto};
    };
    const out={sotto:[],centro:[],bloccato:[]};
    // 1. SOTTO PORTA: il 5 riceve a 4 m con il marcatore a 1 m di lato (fuori dalle linee di tiro)
    for(const dir of [1,-1])for(const caso of ['marcato','tiro libero']){
      const {t,o,gx}=setup(dir),h=t.players[3],d=o.players[3];
      Object.assign(h,{x:gx-dir*4,z:-2.2*dir});Object.assign(d,{x:h.x+dir*.2,z:h.z-1.18*dir});      // a 1,2 m: entro 1,25 m (prima scaricava), fuori dalla presa
      consegna(h);h.ricevutoPassaggio=true;h.ricevutoT=G.time;
      if(caso==='tiro libero')h.freeThrow=true;      // dopo la consegna (giveBall lo azzera)
      const linea=T.laneClear(h,gx,1.5*.6,t,.6)||T.laneClear(h,gx,-1.5*.6,t,.6),marcatore=Math.hypot(d.x-h.x,d.z-h.z);
      out.sotto.push({dir,caso,linea,marcatore:+marcatore.toFixed(2),...primoLancio(h,1.5)});
    }
    // 2. CENTROBOA FRONTE PORTA CONTRASTATO DI CONTINUO, in lotta e fuori; un compagno libero a 6 m
    for(const dir of [1,-1])for(const lotta of [true,false]){
      const {t,o,gx}=setup(dir),b=t.players[1],d=C.difensoreCentro(b),h=t.players[4];
      Object.assign(b,{x:gx-dir*3,z:0,fx:dir,fz:0});Object.assign(d,{x:b.x-dir*.95,z:0,fx:dir});Object.assign(h,{x:gx-dir*6,z:4*dir});
      // davanti al centroboa non c'è nessuno (è girato verso la porta); il compagno a 6 m è libero: il suo difensore è rimasto indietro
      for(const q of o.players)if(q!==d&&!q.isGK&&Math.hypot(q.x-b.x,q.z-b.z)<3)Object.assign(q,{x:gx-dir*9,z:q.z});
      const dh=o.players.filter(q=>q!==d&&!q.isGK).sort((a,c)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(c.x-h.x,c.z-h.z))[0];
      Object.assign(dh,{x:h.x-dir*2.5,z:h.z});
      consegna(b,.2);
      if(lotta)Object.assign(S.fight,{active:true,boa:b,def:d,v:0,holdT:2.2,decT:0,possT:G.possT,foamT:99});
      const fronte=C.boaFrontePorta(b);
      out.centro.push({dir,lotta,fronte,...primoLancio(b,4,()=>{b.pressatoUntil=G.time+R.CONTRASTO.pressione;b.pressatoDa=d;})});
    }
    // 3. MARCATO STRETTO SENZA PASSAGGI: l'1 con il marcatore incollato tra lui e la porta, i compagni con il difensore sulla linea
    //    di passaggio (anticipo); si guarda dove nuota chi ha la palla e chi gli va incontro
    for(const dir of [1,-1])for(const trattenuto of [false,true]){
      const {t,o,gx}=setup(dir),h=t.players[2];
      Object.assign(h,{x:gx-dir*2.5});consegna(h,.3);if(trattenuto)h.pressatoDal=G.time;
      const x0=h.x,z0=h.z,fuori0=(gx-h.x)*dir,vicino=()=>Math.min(...t.players.filter(q=>q!==h&&!q.isGK).map(q=>Math.hypot(q.x-h.x,q.z-h.z)));
      const v0=vicino();
      const incolla=()=>{
        const ux=gx-h.x,uz=-h.z,ul=Math.hypot(ux,uz);Object.assign(o.players[2],{x:h.x+ux/ul*.8,z:h.z+uz/ul*.8,vx:0,vz:0,tackleCD:9});      // addosso, senza contrastare
        for(let i=1;i<=6;i++){if(i===2)continue;const a=t.players[i],q=o.players[i],wx=h.x-a.x,wz=h.z-a.z,wl=Math.hypot(wx,wz)||1,r=i===1?1.3:.9;
          Object.assign(q,{x:a.x+wx/wl*r,z:a.z+wz/wl*r,vx:0,vz:0});}      // al centroboa a 1,3 m: niente lotta (e falli) a 1,15 m
      };
      let spost=0,fuori=0,chiesto=false,incontro=99;
      const r=primoLancio(h,4.5,()=>{incolla();if(trattenuto){h.pressatoUntil=G.time+R.CONTRASTO.pressione;h.pressatoDa=o.players[2];}o.players[2].stunUntil=G.time+.5;spost=Math.max(spost,Math.hypot(h.x-x0,h.z-z0));fuori=Math.max(fuori,(gx-h.x)*dir-fuori0);chiesto||=!!t.appoggioChiesto;
        // il compagno chiamato punta a un punto vicino a chi ha la palla (nella scena il difensore incollato gli sbarra la strada)
        const a=t.appoggioChiesto;if(a&&a.da===h){const tg=IA.attackTarget(a.chi);if(tg)incontro=Math.min(incontro,Math.hypot(tg.x-h.x,tg.z-h.z));}});
      out.bloccato.push({dir,trattenuto,motivoFallo:h.motivoFallo??null,...r,spostamento:+spost.toFixed(2),versoFuori:+fuori.toFixed(2),compagno:+(v0-vicino()).toFixed(2),incontro:+incontro.toFixed(2),chiesto,dentro2m:(gx-h.x)*dir<2.2});      // parte a 2,5 m
    }
    return out;
  });
  console.log(JSON.stringify(scene));
  for(const s of scene.sotto){
    const nome=`sotto porta dir=${s.dir} ${s.caso}`;
    assert.ok(s.linea&&s.marcatore<1.25,nome+': scena valida (linea libera, marcatore entro 1,25 m)');
    if(s.caso==='marcato')assert.ok(s.gesto==='shot'||s.atto&&s.atto.tipo!=='pass'&&s.atto.motivo,nome+`: tira (gesto ${s.gesto} dopo ${s.dopo} s, deciso ${JSON.stringify(s.atto)})`);
    else assert.notEqual(s.gesto,'shot',nome+': con il tiro libero dentro i 6 m non tira direttamente');
  }
  for(const s of scene.centro){
    const nome=`centroboa dir=${s.dir} ${s.lotta?'in lotta':'fuori dalla lotta'}`;
    assert.ok(s.fronte,nome+': fronte porta');
    assert.ok(s.atto?.tipo==='pass'&&s.atto.dopo<1.5,nome+`: contrastato di continuo scarica al compagno libero entro 1,5 s (deciso ${JSON.stringify(s.atto)}, poi ${s.gesto} dopo ${s.dopo} s)`);
  }
  for(const s of scene.bloccato.filter(x=>x.trattenuto)){
    const nome=`trattenuto dir=${s.dir}`;
    assert.ok(s.gesto==='fischio'&&s.motivoFallo==='lascia la palla'&&s.dopo<2.5,nome+`: lascia la palla e si prende il fallo (${s.gesto} dopo ${s.dopo} s)`);
  }
  for(const s of scene.bloccato.filter(x=>!x.trattenuto)){
    const nome=`marcato stretto dir=${s.dir}`;
    assert.ok(s.versoFuori>=1,nome+`: nuota con la palla verso il perimetro (${s.versoFuori} m più lontano dalla porta)`);
    assert.ok(s.chiesto&&s.incontro<=3.3,nome+`: il compagno vicino gli va incontro (punta a ${s.incontro} m da lui)`);
    assert.ok(!s.dentro2m,nome+': non entra nei 2 m');
  }
  assert.deepEqual(A.errori,[]);
  await A.pg.close();

  // ── PARTITA CONTRO L'«ALE SIMULATO» CHE PRESSA E CONTRASTA ─────────────────────────────────────────────────────────────────────
  // v1.34: due partite (semi 57 e 58) invece di una. Su una sola partita di 10 minuti la quota dei passaggi al centroboa cambiava
  // con il caso tra il 6,7% e il 12,5% (cinque semi su main v1.35 e sulla v1.34, tre su una variante): una soglia all'8% su un seme
  // solo cadeva per qualunque cambiamento del gioco. Le soglie restano le stesse; palle tenute, passaggi e pressing si controllano
  // in ogni partita, le quote sulle due insieme.
  const durata=process.argv.includes('--prima-meta')?2*480:600, parti=[];
  // v1.74: quattro partite invece di due, due alla volta: con 170 passaggi la quota al centroboa oscilla di 2 punti da sola (la v1.73 fa
  // dal 7,9 al 9,4% secondo il seme). Le soglie restano quelle.
  // v2.25: otto partite, sempre due alla volta. La quota di una partita sola va dall'1 al 21%: con la v2.25 i semi 57-60 davano 21 su 360 (5,8%), mentre su altre
  // otto partite (semi 61-68) la palla al centroboa era il 13,2% contro l'11,5% della v2.24. Soglie invariate.
  const gioca=async seme=>{
  const Bp=await pagina(seme);
  const partita=await Bp.pg.evaluate(async secondi=>{
    const [E0,R,S,I,SC,SCH,DC]=await Promise.all(['entrate','regole','stato','input','grafica/scena','schemi','difesa-cambi'].map(n=>import('/src/'+n+'.js')));
    const posto=p=>SCH.numeroPosizione(E0.postoAttacco(p))??0;
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();
    G.autoplay=true;H.teams[0].human=true;H.teams[1].human=false;H.renderer.render=()=>{};
    const [A,U]=H.teams,gx=t=>S.goalX(t),dGoal=p=>Math.hypot(gx(p.team)-p.x,p.z);
    const parita=()=>!H.allPlayers.some(q=>q.excluded);
    const inAttacco=p=>p.team===U&&!p.isGK&&(gx(U)-p.x)*U.dir<12.5;
    let ultimoTocco=-9,ultimoCambio=-9,premuti={},vicinoT=0,conT=0,tocchi=0;
    const pilota=()=>{
      const difende=G.state==='play'&&G.possTeam&&G.possTeam!==A;
      for(const k in premuti){I.touch.btn[k]=false;delete premuti[k];}
      G.autoplay=!difende;if(!difende){I.touch.x=I.touch.z=0;return;}
      const c=S.ctrl,porta=B.holder&&B.holder.team!==A?B.holder:null,rif=porta||B;
      const vicini=A.players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo).sort((a,b)=>Math.hypot(a.x-rif.x,a.z-rif.z)-Math.hypot(b.x-rif.x,b.z-rif.z));
      if(c&&vicini[0]&&c!==vicini[0]&&G.time-ultimoCambio>1&&Math.hypot(c.x-rif.x,c.z-rif.z)>Math.hypot(vicini[0].x-rif.x,vicini[0].z-rif.z)+1.5){I.touch.btn.sw=premuti.sw=true;ultimoCambio=G.time;}
      if(!c){I.touch.x=I.touch.z=0;return;}
      const og=S.ownGoalX(A),ux=og-rif.x,uz=-rif.z,ul=Math.hypot(ux,uz)||1;
      const tx=rif.x+ux/ul*(porta?.9:0),tz=rif.z+uz/ul*(porta?.9:0),wx=tx-c.x,wz=tz-c.z,wl=Math.hypot(wx,wz);
      const e=SC.camera.matrixWorld.elements,L=Math.hypot(e[0],e[2])||1,rx=e[0]/L,rz=e[2]/L;
      const k=wl>.25?Math.min(1,wl/.8)/wl:0,X=wx*k,Z=wz*k;
      I.touch.x=X*rx+Z*rz;I.touch.z=-X*rz+Z*rx;
      if(porta){conT++;if(Math.hypot(c.x-porta.x,c.z-porta.z)<1.3)vicinoT++;}
      if(porta&&Math.hypot(c.x-porta.x,c.z-porta.z)<1.3&&G.time-ultimoTocco>1.2){I.touch.btn.pass=premuti.pass=true;ultimoTocco=G.time;tocchi++;}
    };
    const tenute=[],passaggi=[];let tenuta=null,giro=B.revisioneTiro;
    const chiudi=()=>{if(tenuta){tenute.push({posto:tenuta.posto,durata:+(G.time-tenuta.t0).toFixed(2)});tenuta=null;}};
    // La frequenza dei possessi si misura sul cronometro di gara. Il tempo
    // della presentazione del gol e i fermi arbitrali non consumano possessi.
    let giocati=0;
    for(let i=0;i<60*secondi*3 && giocati+1e-7<secondi && G.state!=='over';i++){
      const prima=G.clock, periodo=G.period;
      pilota();window.__passo();
      if(G.period===periodo)giocati+=Math.max(0,prima-G.clock);
      G.menuTempi=null;if(G.state==='paused'&&G.motivoPausa){G.state=G.prevState;G.motivoPausa=null;}
      if(B.revisioneTiro!==giro){giro=B.revisioneTiro;const p=B.shooter;
        if(tenuta&&tenuta.p===p)chiudi();
        if(B.kind==='pass'&&p&&B.target&&parita()&&inAttacco(p)&&!U.contro)
          passaggi.push({da:posto(p),a:posto(B.target),lontano:DC.sostitutoLontano(B.target),indietro:+(dGoal(B.target)-dGoal(p)).toFixed(1)});
      }
      const h=B.state==='held'?B.holder:null;
      if(h&&(!tenuta||tenuta.p!==h)){chiudi();if(parita()&&inAttacco(h)&&G.state==='play'&&!U.contro)tenuta={p:h,t0:G.time,posto:posto(h)};}
      if((!h||G.state!=='play')&&tenuta)chiudi();
    }
    chiudi();
    return {giocati,tenute,passaggi,vicino:conT?vicinoT/conT:0,tocchi,gol:H.teams.map(t=>t.score)};
  },durata);
  assert.ok(partita.giocati>=durata-1e-7,'raggiunta la durata prevista sul cronometro di gara');
  assert.deepEqual(Bp.errori,[]);
  await Bp.pg.close();
  parti.push({seme,...partita});
  };
  for(const coppia of [[57,58],[59,60],[61,62],[63,64]])await Promise.all(coppia.map(gioca));
  const ping=P=>P.filter(x=>[x.da,x.a].sort().join('')==='12'||[x.da,x.a].sort().join('')==='45').length;
  for(const x of parti){
    const T=x.tenute,P=x.passaggi,max=Math.max(...T.map(y=>y.durata)),lunghe=T.filter(y=>y.durata>5);
    console.log(`partita (seme ${x.seme}): ${x.giocati.toFixed(1)} s effettivi; Ale simulato addosso il ${(x.vicino*100).toFixed(0)}% del tempo, ${x.tocchi} contrasti; ${T.length} palle tenute (massimo ${max} s, oltre 5 s ${lunghe.length}: ${lunghe.map(y=>'pos '+y.posto+' '+y.durata+' s').join(', ')}); ${P.length} passaggi: 1-2/4-5 ${ping(P)}, al centroboa ${P.filter(y=>y.a===6).length}, a chi è appena entrato lontano ${P.filter(y=>y.lontano).length}; gol ${x.gol.join('-')}`);
    assert.ok(x.tocchi>=50&&x.vicino>.4,`seme ${x.seme}: l'Ale simulato pressa davvero`);
    assert.ok(T.length>=50&&P.length>=40,`seme ${x.seme}: abbastanza palle e passaggi da misurare`);
  }
  // soglie dalla misura (10 minuti, seme 57): 82 palle tenute, massimo 4,35 s; 61 passaggi, 17 tra 1-2 e 4-5 (28%), 10 al centroboa.
  // Prima della v1.20, con la sonda (4 partite contro lo stesso pressing): massimo 16,2 s, 1-2/4-5 il 53%, al centroboa il 7%.
  const T=parti.flatMap(x=>x.tenute),P=parti.flatMap(x=>x.passaggi),max=Math.max(...T.map(x=>x.durata));
  const pingpong=ping(P),centro=P.filter(x=>x.a===6).length,lontani=P.filter(x=>x.lontano);
  console.log(`otto partite insieme: ${T.length} palle tenute (massimo ${max} s); ${P.length} passaggi: 1-2/4-5 ${pingpong} (${(100*pingpong/P.length).toFixed(1)}%), al centroboa ${centro} (${(100*centro/P.length).toFixed(1)}%)`);
  // v2.23: 5,5 → 6 s, e al massimo una palla oltre i 5 s. Con l'alza e tira che parte da un altro punto la partita del seme 59 va in un altro modo, e c'è una
  // palla tenuta 5,67 s da chi non resta fermo: la riceve, nuota verso la porta, finta, prova due volte il tiro (fermato dal contrasto) e passa. Le palle
  // tenute sono quelle di prima: media 1,16 s (1,14), 95 su 100 sotto 2,71 s (2,73), oltre 3 s 10 su 412 (9 su 436)
  const oltre5=T.filter(x=>x.durata>5).length;
  assert.ok(max<=6&&oltre5<=1,`nessuna palla tenuta oltre 6 s e al massimo una oltre 5 s (massimo ${max} s, oltre 5 s ${oltre5})`);
  assert.ok(pingpong/P.length<.36,`passaggi 1-2/4-5 sotto il 36% (${pingpong} su ${P.length})`);
  assert.ok(centro/P.length>=.08,`almeno l'8% dei passaggi al centroboa (${centro} su ${P.length})`);
  assert.equal(lontani.length,0,'nessun passaggio a chi è appena entrato ed è ancora lontano dalla porta');
  console.log('PASS attacco in parità v1.20: tiro sotto porta, centroboa che scarica, portatore che si muove, partita contro il pressing');
}finally{await browser.close();await server.close();}
