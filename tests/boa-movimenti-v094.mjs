// Scelta del tiro e girata del centroboa. Scene geometriche preparate, poi
// movimento/collisioni e ossa originali aggiornati a ogni passo, senza GPU.
// Non è un campione di bilanciamento o una prova delle espressioni del viso.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const salva=process.argv.find(a=>a.startsWith('--salva='))?.slice(8);
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
let browser;
try{
  await server.listen();
  const executablePath=fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined;
  browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const pg=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  pg.on('pageerror',e=>errori.push(e.message));
  await pg.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.__rnd=()=>.5;});
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async()=>{
    const [S,C,E,A,F,T,R,Q,P,L,H,I]=await Promise.all(['stato','centroboa','entrate','ia','fisica','tiri','regole','schemi','grafica/pose','lotta','controllo','input'].map(n=>import('/src/'+n+'.js')));
    const G=S.game,B=S.ball,dt=1/60,geometria=[],movimenti=[],gesti=[],rientri=[],riprese=[],finali=[],raddoppi=[];
    let n=0;
    const punto=p=>[p.x,p.z];
    const distanza=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    function prepara(dir,mano,tempo,disegna=true){
      const time=tempo??300+(n+1)*20;n++;
      Object.assign(G,{state:'play',time,possT:time-10,period:1,clock:180,shot:20,
        autoplay:false,penalty:null,after:null,possTeam:S.teams[0]});
      Object.assign(S.fight,{active:false,holdT:0,decT:0});
      const [t,o]=S.teams;t.dir=dir;o.dir=-dir;
      for(const team of S.teams){
        Q.applicaSchema(team,Q.copiaSchema('arco'));E.resetDisposizioneTattica(team);
        Object.assign(team,{human:team===t,contro:null,uomo:null,cambio:null,prossimoControllo:Infinity,timeouts:0});
      }
      for(const p of S.allPlayers){
        Object.assign(p,{x:-dir*9,z:p.team===t?-7-p.i*.2:7+p.i*.2,vx:0,vz:0,fx:-dir,fz:0,
          excluded:false,uscendo:false,act:null,charging:false,chargeT:0,stunUntil:0,pressatoUntil:0,pressatoDa:null,
          freeThrow:false,girata:null,turnedUntil:0,giroRuotaUntil:0,giroVerso:0,contactT:0,scivolaAI:false,
          cut:null,appoggio:null,oriz:0,orizPrec:0,perno:false,lunge:0,stamina:1,J:null,Jv:null,
          phase:0,spina:null,inclVert:null,giuntiVista:null,bracciaVista:null,palmi:null});
      }
      const b=E.centroAttacco(t),d=C.difensoreCentro(b),altri=o.players.filter(p=>!p.isGK&&p!==d);
      Object.assign(b,{x:S.goalX(t)-dir*2.6,z:0,fx:-dir,fz:0,mano});
      Object.assign(d,{x:b.x+dir*.9,z:0,fx:-dir,fz:0});
      for(const team of S.teams)Object.assign(team.players[0],{x:S.ownGoalX(team)+team.dir*.7,z:0});
      R.giveBall(b);B.x=b.x;B.z=b.z;B.holdTime=.5;S.setCtrl(b);
      if(disegna)for(const p of S.allPlayers)P.updateRig(p,dt,G.time);
      return {b,d,t,o,altri};
    }
    function asseCorpo(b){
      b.mesh.g.updateWorldMatrix(true,true);
      // L'asseZ del modello è il fronte del busto (corpo.js). La normale
      // delle sole spalle proiettate inXZ confonde rollio/inclinazione con
      // una torsione; leggere il torace reale mantiene questi assi distinti.
      const C=b.mesh.corpo,torace=C.schiena.at(-1),q=C.ossa.bacino.quaternion.clone();
      torace.getWorldQuaternion(q);
      const avanti=torace.position.clone().set(0,0,1).applyQuaternion(q),L=Math.hypot(avanti.x,avanti.z)||1;
      return {x:avanti.x/L,z:avanti.z/L};
    }
    function fronteCorpo(b){
      const a=asseCorpo(b),gx=S.goalX(b.team)-b.x,gz=-b.z;
      return (a.x*gx+a.z*gz)/Math.max(1e-6,Math.hypot(gx,gz));
    }
    for(const dir of [1,-1])for(const mano of ['D','S']){
      {
        const {b,d}=prepara(dir,mano);d.x=b.x+dir*.1;d.z=b.z+.95;
        const prima=S.allPlayers.map(punto),avviata=C.avviaGirata(b,d),target=C.passoGirata(b);
        geometria.push({dir,mano,caso:'fianco-non-e-girata',avviata,target:!!target,
          aperta:b.turnedUntil>G.time,immutato:prima.every(([x,z],i)=>S.allPlayers[i].x===x&&S.allPlayers[i].z===z)});
      }
      for(const blocco of [1,-1,0]){
        const {b,d,altri}=prepara(dir,mano);
        // A quattro metri il portiere lascia spazio per una girata vera;
        // questi casi isolano i due corridoi e il secondo marcatore.
        b.x=S.goalX(b.team)-dir*4;d.x=b.x+dir*.9;
        const a=Math.atan2(b.z-d.z,b.x-d.x);
        for(const [i,verso] of (blocco===0?[[0,1],[1,-1]]:[[0,blocco]])){
          const ang=a+verso*.45*3;
          Object.assign(altri[i],{x:d.x+Math.cos(ang)*1.02,z:d.z+Math.sin(ang)*1.02});
        }
        const prima=S.allPlayers.map(punto),via=C.viaGirata(b,d),avviata=C.avviaGirata(b,d);
        geometria.push({dir,mano,caso:blocco?'corridoio-'+blocco:'due-corridoi-chiusi',blocco,
          verso:via?.verso,avviata,aperta:b.turnedUntil>G.time,
          immutato:prima.every(([x,z],i)=>S.allPlayers[i].x===x&&S.allPlayers[i].z===z)});
      }
      // v1.84: con il marcatore di fianco c'è anche la mezza rotazione; la girata a nuoto si prova da sola, come quando la mezza non riesce
      for(const mezza of [false,true])for(const conLotta of [false,true]){
        const {b,d}=prepara(dir,mano);d.x=b.x+dir*.1;d.z=b.z+.95;if(!mezza)b.mezzaRipensa=G.time+99;else for(let k=0;k<30&&!b.girata;k++){b.mezzaRipensa=0;if(C.avviaGirata(b,d)&&!b.girata.mezza)b.girata=null;}
        const avviata=!!b.girata||C.avviaGirata(b,d),inizio=punto(b),inizioD=punto(d),campioni=[];
        let maxPasso=0,minD=99,apertaSenzaMuoversi=false,aperta=false,flag=null,precedente=punto(b),
          fineFinestra=0,frameFinestra=0,annullataPrimaDelTermine=false;
        for(let k=0;k<180;k++){
          G.time+=dt;F.movePlayer(b,0,0,false,dt);F.separate();
          const apertaPrimaLotta=b.turnedUntil>G.time;
          if(conLotta)L.boaHold(b,d,dt);
          if(apertaPrimaLotta){
            fineFinestra=Math.max(fineFinestra,b.turnedUntil);
            if(b.turnedUntil>G.time)frameFinestra++;
          }
          if(fineFinestra>G.time&&b.turnedUntil<=G.time)annullataPrimaDelTermine=true;
          P.updateRig(b,dt,G.time);
          const passo=Math.hypot(b.x-precedente[0],b.z-precedente[1]);maxPasso=Math.max(maxPasso,passo);precedente=punto(b);
          minD=Math.min(minD,distanza(b,d));
          if(b.turnedUntil>G.time){
            if(!aperta)flag={spostamento:Math.hypot(b.x-inizio[0],b.z-inizio[1]),
              vantaggio:(b.x-d.x)*dir/Math.max(.001,distanza(b,d)),verso:b.giroVerso};
            aperta=true;if(Math.hypot(b.x-inizio[0],b.z-inizio[1])<.25)apertaSenzaMuoversi=true;
          }
          if(k%30===0)campioni.push({t:k/60,x:b.x,z:b.z,fx:b.fx,fz:b.fz,corpo:fronteCorpo(b),girata:!!b.girata});
        }
        movimenti.push({dir,mano,mezza,conLotta,avviata,aperta,apertaSenzaMuoversi,maxPasso,minD,flag,campioni,
          frameFinestra,annullataPrimaDelTermine,
          difensore:Math.hypot(d.x-inizioD[0],d.z-inizioD[1]),rigReale:!!b.mesh.corpo.ossa.bracD,
          finiti:campioni.every(p=>Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite))});
        if(conLotta){
          const gx=S.goalX(b.team)-b.x,gz=-b.z,Lg=Math.hypot(gx,gz),g={x:gx/Lg,z:gz/Lg};
          for(const caso of ['fianco','tra-boa-e-porta']){
            // Finestra già ottenuta nuotando: prima il difensore è ancora
            // superato e vicino, poi rientra al fianco o dalla parte della porta.
            Object.assign(d,{x:b.x-g.x*.95,z:b.z-g.z*.95});
            b.turnedUntil=b.giroRuotaUntil=G.time+1.1;L.boaHold(b,d,dt);
            const tenuta=b.turnedUntil>G.time;
            Object.assign(d,caso==='fianco'?{x:b.x-g.z*.95,z:b.z+g.x*.95}:{x:b.x+g.x*.95,z:b.z+g.z*.95});
            L.boaHold(b,d,dt);
            rientri.push({dir,mano,caso,tenuta,chiusa:b.turnedUntil===0&&b.giroRuotaUntil===0});
          }
        }
      }
      {
        // Stesso atleta, istante e fase del rig: il secondo uomo più vicino
        // non deve girare la boa che il suo marcatore tiene ancora di spalle.
        const tempo=G.time+20,coppia=[];
        for(const secondo of [false,true]){
          // La posa di riposo va inizializzata con entrambi gli uomini già al
          // loro posto. Disegnarla prima misurava invece metà del raccordo
          // transitorio v096; tempi e soglie della verifica restano identici.
          const {b,d,altri}=prepara(dir,mano,tempo,false);
          Object.assign(d,{x:b.x+dir*1.2,z:b.z});
          if(secondo)Object.assign(altri[0],{x:b.x-dir*.9,z:b.z});
          for(let k=0;k<40;k++){G.time+=dt;F.movePlayer(b,0,0,false,dt);P.updateRig(b,dt,G.time);}
          coppia.push({secondo,gesto:T.shotKind(b),asse:asseCorpo(b),
            fronte:(b.fx*(S.goalX(b.team)-b.x)-b.fz*b.z)/Math.hypot(S.goalX(b.team)-b.x,b.z),
            corpo:fronteCorpo(b),assegnato:C.difensoreCentro(b)===d,secondoPiuVicino:secondo&&distanza(b,altri[0])<distanza(b,d),
            rigReale:!!b.mesh.corpo.ossa.bracD});
        }
        const [controllo,secondo]=coppia;
        gesti.push({dir,mano,caso:'assegnato-dietro-piu-anticipo',controllo,secondo,
          scartoPorta:Math.abs(controllo.corpo-secondo.corpo),
          scartoAsse:Math.acos(Math.max(-1,Math.min(1,controllo.asse.x*secondo.asse.x+controllo.asse.z*secondo.asse.z)))});
      }
      {
        const {b,d,t}=prepara(dir,mano);
        d.x=b.x+dir*1.2;
        Object.assign(G,{clock:2,shot:20,autoplay:true});t.human=false;S.setCtrl(null);B.holdTime=.3;
        Object.assign(S.fight,{active:true,boa:b,def:d,v:0,holdT:1,decT:.7,possT:G.possT});
        const fronte=b.fx*dir,pallaTenuta=B.state==='held'&&B.holder===b;L.boaHold(b,d,dt);
        const gesto=b.act?.kind,motivo=b.motivoTiro;
        let girata=!!b.girata,rilascio=null;
        for(let k=0;k<120&&G.clock>0;k++){
          G.time+=dt;G.clock=Math.max(0,G.clock-dt);G.shot=Math.max(0,G.shot-dt);B.holdTime+=dt;
          F.movePlayer(b,0,0,false,dt);F.separate();L.boaHold(b,d,dt);
          const manoReale=b.ballW?.slice();T.updateActs(dt);P.updateRig(b,dt,G.time);
          girata||=!!b.girata;
          if(B.state==='flight'&&B.kind==='shot'&&B.shooter===b){
            rilascio={clock:G.clock,shot:G.shot,palla:[B.x,B.y,B.z],velocita:[B.vx,B.vy,B.vz],fronte:b.fx*dir,
              origine:manoReale?Math.hypot(B.x-manoReale[0],B.y-Math.max(.3,manoReale[1]),B.z-manoReale[2]):99};break;
          }
        }
        finali.push({dir,mano,fronte,pallaTenuta,gesto,motivo,girata,rilascio,rigReale:!!b.mesh.corpo.ossa.bracD});
      }
      for(const cpu of [false,true])for(const aiuto of [-1,1]){
        const {b,d,t,altri}=prepara(dir,mano,undefined,false),q=altri[0];
        const latoMano=mano==='S'?-1:1;
        Object.assign(d,{x:b.x+dir*1.04,z:b.z});
        Object.assign(q,{x:b.x+dir*.28,z:b.z-dir*latoMano*aiuto*.72});
        Object.assign(B,{state:'flight',kind:'pass',holder:null,target:b,shooter:t.players[1]});
        R.giveBall(b);B.holdTime=.35;G.shot=2;G.autoplay=cpu;t.human=!cpu;S.setCtrl(cpu?null:b);
        Object.assign(S.fight,{active:true,boa:b,def:d,v:0,holdT:1,decT:0,possT:G.possT,forza:0});
        F.separate();
        const contatto=distanza(b,q);
        for(let k=0;k<28;k++){G.time+=dt;P.updateRig(b,dt,G.time);}
        if(cpu)L.boaHold(b,d,dt);
        else{
          I.inp.shoot=true;I.prev.shoot=false;H.humanControl(b,dt);
          I.inp.shoot=false;I.prev.shoot=true;G.time+=dt;H.humanControl(b,dt);I.prev.shoot=false;
        }
        const gesto=b.act?.kind;
        let rilascio=null;
        for(let k=0;k<120&&b.act&&!rilascio;k++){
          G.time+=dt;F.movePlayer(b,0,0,false,dt);F.separate();T.updateActs(dt);P.updateRig(b,dt,G.time);
          if(B.state==='flight'&&B.kind==='shot'&&B.shooter===b){
            const polso=b.mesh.corpo.ossa[mano==='S'?'manoS':'manoD'];
            b.mesh.g.updateWorldMatrix(true,true);
            const w=polso.getWorldPosition(polso.position.clone());
            rilascio={fiancoPalla:(B.z-b.z)*-dir*latoMano,distPolso:Math.hypot(w.x-q.x,w.z-q.z),fronte:b.fx*dir};
          }
        }
        raddoppi.push({cpu,dir,mano,aiuto,gesto,contatto,rilascio});
      }
      for(const fronte of [false,true]){
        const {b,d,t}=prepara(dir,mano),appoggio=t.players[4];
        Object.assign(d,{x:b.x+dir*(fronte?-.9:.9),z:b.z});b.fx=fronte?dir:-dir;
        Object.assign(appoggio,{x:S.goalX(t)-dir*6,z:dir*3.8});
        Object.assign(S.fight,{active:true,boa:b,def:d,v:0,holdT:1,decT:0,possT:G.possT});
        G.autoplay=true;t.human=false;S.setCtrl(null);b.freeThrow=true;
        const battuta=R.autoBatti(b);L.boaHold(b,d,dt);const gesto=b.act?.kind;
        for(let k=0;k<45;k++){G.time+=dt;T.updateActs(dt);P.updateRig(b,dt,G.time);}
        const passaggio=B.state==='flight'&&B.kind==='pass'&&B.shooter===b;
        if(passaggio)R.giveBall(B.target);
        riprese.push({dir,mano,fronte,battuta,gesto,passaggio,vincoloFinito:!R.tiroLiberoVietato(b)});
      }
    }
    return {geometria,movimenti,gesti,rientri,riprese,finali,raddoppi};
  });
  if(salva)fs.writeFileSync(salva,JSON.stringify({...r,errori},null,2)+'\n');
  for(const x of r.geometria){
    assert.ok(x.immutato&&!x.aperta,'nessun successo o spostamento istantaneo '+JSON.stringify(x));
    if(x.caso==='fianco-non-e-girata')assert.ok(x.avviata&&x.target,'il fianco richiede nuoto reale '+JSON.stringify(x));
    else if(x.blocco)assert.ok(x.avviata&&x.verso===-x.blocco,'si usa il corridoio libero '+JSON.stringify(x));
    else assert.ok(!x.avviata,'due difensori chiudono entrambe le girate '+JSON.stringify(x));
  }
  for(const x of r.movimenti){
    assert.ok(x.avviata&&x.aperta&&!x.apertaSenzaMuoversi,'girata fisica prima del fronteporta '+JSON.stringify(x));
    assert.ok(x.flag.spostamento>.25&&x.flag.vantaggio>(x.mezza?-.05:.15)&&x.maxPasso<.12&&x.minD>=.79,'nessun attraversamento del difensore '+JSON.stringify(x));
    assert.ok(x.rigReale&&x.finiti,'rig originale aggiornato senza valori invalidi');
    if(x.conLotta)assert.ok(x.frameFinestra>=50&&!x.annullataPrimaDelTermine,'la lotta conserva il vantaggio appena conquistato '+JSON.stringify(x));
  }
  for(const x of r.gesti){
    const {controllo,secondo}=x;
    // La protezione originale (PROTEGGI_GIRO) può scegliere l'altro lato con
    // il secondo avversario più vicino. Si confronta la proiezione del torace
    // verso porta: l'asse completo resta registrato, senza imporre al rig un
    // lato artistico fisso né cambiare la posa originale per passare il test.
    assert.ok(controllo.assegnato&&secondo.assegnato&&secondo.secondoPiuVicino&&
      controllo.fronte<-.99&&secondo.fronte<-.99&&controllo.corpo<0&&secondo.corpo<0&&
      controllo.rigReale&&secondo.rigReale&&x.scartoPorta<.03,'il secondo uomo conserva il corpo di spalle rispetto al controllo '+JSON.stringify(x));
    assert.ok(['beduina','sciarpa'].includes(secondo.gesto)&&secondo.gesto===controllo.gesto,'il secondo uomo non impone una rotazione nel marcatore '+JSON.stringify(x));
  }
  for(const x of r.raddoppi){
    assert.ok(Math.abs(x.contatto-.8)<.001,'aiuto a contatto fisico dopo la separazione '+JSON.stringify(x));
    assert.ok(x.gesto===(x.aiuto===1?'sciarpa':'beduina')&&x.rilascio?.fronte<0&&
      x.rilascio.fiancoPalla*x.aiuto<0&&x.rilascio.distPolso>x.contatto,'tiro di schiena con la mano nel varco libero '+JSON.stringify(x));
  }
  for(const x of r.rientri)assert.ok(x.tenuta&&x.chiusa,'il rientro reale del marcatore richiude la girata '+JSON.stringify(x));
  for(const x of r.finali)assert.ok(x.fronte<-.99&&x.pallaTenuta&&['beduina','sciarpa'].includes(x.gesto)&&x.motivo==='fine azione centroboa'&&
    !x.girata&&x.rilascio?.clock>0&&x.rilascio.shot>18&&x.rilascio.fronte<0&&x.rilascio.origine<.00001&&
    x.rilascio.palla.every(Number.isFinite)&&x.rilascio.velocita.every(Number.isFinite)&&x.rigReale,
  'la boa conclude di spalle prima della sirena invece di iniziare una girata '+JSON.stringify(x));
  for(const x of r.riprese)assert.ok(x.battuta&&x.gesto==='pass'&&x.passaggio&&x.vincoloFinito,'autobattuta della boa: scarico invece di tiro o attesa indefinita '+JSON.stringify(x));
  assert.deepEqual(errori,[]);
  console.log(`PASS boa v0.94: ${r.geometria.length} geometrie,${r.movimenti.length} girate fisiche/rig (${r.movimenti.filter(x=>x.conLotta).length} con lotta),${r.gesti.length} scelte accoppiate con doppia marcatura,${r.raddoppi.length} tiri contro raddoppio laterale,${r.rientri.length} rientri,${r.riprese.length} autobattute,${r.finali.length} conclusioni prima della sirena`);
}finally{if(browser)await browser.close();await server.close();}
