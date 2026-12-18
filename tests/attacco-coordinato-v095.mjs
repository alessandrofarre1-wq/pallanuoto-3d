// Blocchi nel ciclo reale: preparazione, corridoi e decisioni con difensori mobili.
// --root consente lo stesso campione sulla versione precedente, senza modificarla.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(arg('root')||'.'),salva=arg('salva'),diagnosi=process.argv.includes('--diagnosi');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.__rnd=()=>.5;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  const r=await page.evaluate(async soloUscite=>{
    const [S,A,E,Q,P,V,R,T,I]=await Promise.all(['stato','ia','entrate','schemi','partita','replay','regole','tiri','input'].map(n=>import('/src/'+n+'.js')));
    const vista=await import('/src/grafica/render.js'),scena=await import('/src/grafica/scena.js');
    const statistiche=await import('/src/statistiche.js');
    const H=window.__pallanuoto,G=S.game,B=S.ball,[t,o]=S.teams,dt=1/60,out={geometria:[],scene:[],boa:[],uscite:[],ripieghi:[],preparazioni:[]};let n=0;
    const render=scena.renderer.render;scena.renderer.render=()=>{};
    const put=(p,d,z,dir)=>Object.assign(p,{x:(12.5-d)*dir,z:z*dir,vx:0,vz:0});
    const distanza=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    function prepara(dir,mano='D',difesa=2){
      I.resetInput();V.interrompiReplay();S.setCtrl(null);S.fight.active=false;
      Object.assign(G,{state:'play',time:200+ ++n*20,possT:192+n*20,possTeam:t,autoplay:true,period:1,clock:180,shot:24,passaggi:2,penalty:null,rigoriFinali:null});t.dir=dir;o.dir=-dir;
      for(const team of S.teams){
        Q.applicaSchema(team,Q.copiaSchema('arco'));E.resetDisposizioneTattica(team);
        // v1.28: giroSchemi azzerato, ogni scena è il primo possesso della partita (entrate.js schemaInRotazione)
        Object.assign(team,{human:false,contro:null,coda:[],cambio:null,timeouts:0,prossimoControllo:Infinity,schemiPossesso:null,giroSchemi:0,
          schemaStato:{possT:G.possT,schema:team.schema,next:Infinity,entrata:0},doubleP:null,doubleUntil:0,postiT:-1,rallT:-1,fugaFino:0});
      }
      o.defPlay=difesa;
      for(const p of S.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,cut:null,girata:null,stamina:1,pressatoUntil:0,stunUntil:0,
          pressatoDa:null,freeThrow:false,decideT:0,reazioneT:0,appoggio:null,oriz:0,fx:p.team.dir,fz:0,contactT:0,turnedUntil:0,
          ricevutoInEntrata:false,ricevutoPassaggio:false,alVolo:false,shootNext:false,fakeUntil:0,fintaPronto:0,fakeCount:0,
          mano,tackleCD:0,colpi:[],areaT:0,rientro:null,lunge:0,perno:false,scivolaAI:false});
        p.s={...p.s,vel:80,pre:85,pas:90,vis:85,frz:80,dif:75,dis:90};p.st=H.prova.valoriMotore(p.s);p.scheda={...p.scheda,ruolo:p.i};delete p.ballW;delete p.ballVistaW;
      }
      for(const p of t.players)put(p,...(p.isGK?[24,0]:t.schema.attacco[p.i-1]),dir);
      E.occupanteAttacco(t,1);
      for(const d of o.players){const a=A.uomoDi(d);if(d.isGK)put(d,.7,0,dir);else{d.x=a.x+dir*.85;d.z=a.z+dir*.25;}}
      for(const p of S.allPlayers){const a=A.uomoDi(p);p.lagX=a.x;p.lagZ=a.z;}
      statistiche.apriAzione(t);statistiche.azioneAperta().t0=G.possT;
      return {e:t.players[4],bl:t.players[2],h:t.players[6]};
    }
    for(const dir of (soloUscite?[]:[1,-1])){
      const {e,bl,h}=prepara(dir),d=E.difensoreEntrata(e);
      put(e,7.1,3.1,dir);put(bl,7.5,1,dir);put(t.players[5],10,-3,dir);put(d,5.8,3.1,dir);R.giveBall(h);
      A.startCut(e,true);const b=t.blocco,c=t.copertura;
      const zVuoto=t.schema.attacco[E.postoAttacco(e)-1][1]*dir;
      out.geometria.push({dir,bloccoInRitardo:!!b&&distanza(b.chi,b.punto)>.9,
        coperturaZ:c?.z*dir,zVuoto,compiti:[e,bl,c?.chi].filter(Boolean).map(p=>({i:p.i,target:A.attackTarget(p)}))});
    }
    for(const dir of (soloUscite?[]:[1,-1])){
      prepara(dir);const h=t.players[2];put(h,6.4,5.5,dir);put(t.players[3],15,-6.2,dir);
      R.giveBall(h);B.holdTime=.3;B.x=h.x;B.z=h.z;
      const avvio=E.preparaBloccoAutomatico(t),c=t.chiamataAttacco,appoggio=T.bestPassTarget(h,false);
      const m={dir,avvio,punto:c?.m===E.occupanteAttacco(t,6),rispettaCompiti:!!c&&appoggio!==c.p&&appoggio!==c.m,
        preservata:false,centrale:false,nessunSalto:false,controllo:false,nonAnticipaSosta:false};
      if(c?.copertura){
        Object.assign(c.m,{x:c.punto.x,z:c.punto.z});const tg=E.targetEntrata(c.copertura);
        Object.assign(c.copertura,{x:tg.x,z:tg.z});R.giveBall(c.copertura);B.holdTime=.3;
        t.human=true;G.autoplay=false;S.setCtrl(c.copertura);
        m.preservata=E.chiamataAttuale(t)===c;
        const prima=S.allPlayers.map(p=>[p.x,p.z]);A.aggiornaSchemi(t);
        m.centrale=t.copertura?.chi===c.copertura&&t.copertura.punto&&Math.abs(A.attackTarget(c.copertura).z)<.01;
        m.nessunSalto=prima.every(([x,z],i)=>S.allPlayers[i].x===x&&S.allPlayers[i].z===z);
        m.controllo=S.ctrl===c.copertura&&!!t.blocco&&B.holder===c.copertura;
        if(t.blocco){S.setCtrl(null);t.human=false;G.autoplay=true;t.blocco.fase='sosta';m.nonAnticipaSosta=T.bestPassTarget(c.copertura,false)!==c.m;}
      }
      out.preparazioni.push(m);
    }
    for(const dir of (soloUscite?[]:[1,-1])){
      const {e,bl,h}=prepara(dir);R.giveBall(h);B.x=h.x;B.z=h.z;
      put(bl,5.8,3.1,dir);
      const compagni=[t.players[1],t.players[3],t.players[4],t.players[5]];
      [[4.15,3.1],[5,3.8],[4.3,4.8],[3.8,3.4]].forEach((q,i)=>put(compagni[i],...q,dir));
      const b=t.blocco={chi:bl,su:E.difensoreEntrata(e),entrante:e,punto:{x:bl.x,z:bl.z},
        uscita:{x:(12.5-4.15)*dir,z:3.1*dir},ux:dir,uz:0,possT:G.possT,t0:G.time-.8,fino:G.time+2.2,fase:'sosta',uscitaDa:G.time};
      const prima={x:bl.x,z:bl.z};A.aggiornaSchemi(t);
      const fermo=b.uscitaChiusa&&distanza(A.attackTarget(bl),prima)<1e-9&&!A.uscitaBloccoPronta?.(bl);
      compagni.forEach((p,i)=>put(p,15,5+i,dir));G.time+=.21;A.aggiornaSchemi(t);
      const uscita=A.attackTarget(bl);
      out.ripieghi.push({dir,fermo,riprende:!b.uscitaChiusa&&distanza(uscita,prima)>.8,
        tiroUtile:Math.hypot(S.goalX(t)-uscita.x,uscita.z)<=6.5,nessunSalto:distanza(bl,prima)<1e-9});
    }
    for(const dir of (soloUscite?[]:[1,-1]))for(const mano of ['D','S'])for(const difesa of [2,3,0]){
      const {e,bl,h}=prepara(dir,mano,difesa),d=E.difensoreEntrata(e);
      put(e,7.1,3.1,dir);put(bl,5,1.7,dir);put(d,5.8,3.1,dir);
      put(t.players[5],8,-3.2,dir);put(t.players[3],2.9,-6.2,dir);put(h,7.5,0,dir);
      // L'altro marcatore resta sul bloccante, non è escluso o congelato.
      const db=E.difensoreEntrata(bl);db.x=bl.x+dir*.9;db.z=bl.z+dir*.25;
      if(difesa===0){
        o.defPlay=2;
        // Lettura in ritardo: il marcatore è meno veloce, il portatore ha
        // margine per guardare il blocco. Gli avversari continuano a nuotare.
        d.s.vel=55;d.st=H.prova.valoriMotore(d.s);
        const dh=E.difensoreEntrata(h);dh.x=h.x+dir*2;dh.z=h.z-dir*1.2;
      }
      for(const p of S.allPlayers){const a=A.uomoDi(p);p.lagX=a.x;p.lagZ=a.z;}
      R.giveBall(h);B.holdTime=.2;B.x=h.x;B.z=h.z;
      vista.render(dt,G.time*1000);
      const dx=9.9*dir-d.x,dz=1.7*dir-d.z,L=Math.hypot(dx,dz);
      const punto={x:d.x+dx/L*.95,z:d.z+dz/L*.95};
      // Chiamata preparata: il bloccante raggiunge il punto con il nuoto reale.
      t.human=true;G.autoplay=false;S.setCtrl(h);
      const chiamato=E.chiamaEntrata(t,'P'),chiamata=t.chiamataAttacco;
      // Variante controllata del chiamante; la selezione sceglie la coppia reale.
      const entrante=chiamata?.p||e,bloccante=chiamata?.m||bl;
      S.setCtrl(null);t.human=false;G.autoplay=true;
      const start=G.time,misura={dir,mano,difesa,chiamato,coppia:[entrante.i,bloccante.i],fasi:[],passaggi:[],tiri:[],campioni:[],
        boaApertaFrame:0,boaServita:0,minCoppia:99,maxPasso:0,nuotoDifensori:0,finito:false};
      let oldFase='',passaggi=G.passaggi,origine=S.allPlayers.map(p=>({x:p.x,z:p.z}));
      for(let f=0;f<660;f++){
        const prima=[entrante,bloccante].map(p=>({x:p.x,z:p.z})),stato=G.state;
        P.update(dt);V.interrompiReplay();vista.render(dt,G.time*1000);
        if(stato==='play'&&G.state==='play'&&G.possTeam===t)misura.maxPasso=Math.max(misura.maxPasso,...[entrante,bloccante].map((p,i)=>distanza(p,prima[i])));
        if(G.possTeam!==t||G.state==='over'){misura.finito=true;break;}
        const b=t.blocco,fase=b?.fase||(t.chiamataAttacco?'prepara':'nessuno');
        if(fase!==oldFase){misura.fasi.push({fase,t:G.time-start,entrante:[entrante.x,entrante.z],bloccante:[bloccante.x,bloccante.z]});oldFase=fase;}
        if(b)misura.minCoppia=Math.min(misura.minCoppia,distanza(entrante,bloccante));
        if(B.holder?.team===t&&T.occasioneBoa(B.holder))misura.boaApertaFrame++;
        if(B.state==='flight'&&B.kind==='pass'&&G.passaggi!==passaggi){
          passaggi=G.passaggi;misura.passaggi.push({t:G.time-start,da:B.shooter?.i,a:B.target?.i,boa:B.target===E.centroAttacco(t)});
          if(B.target===E.centroAttacco(t))misura.boaServita++;
        }
        if(B.state==='flight'&&B.kind==='shot'){misura.tiri.push({t:G.time-start,da:B.shooter?.i,distanza:Math.hypot(S.goalX(t)-B.shooter.x,B.shooter.z),tipo:B.tipoTiro});break;}
        if(f%30===0)misura.campioni.push({t:G.time-start,portatore:B.holder?.i,fase,pronto:T.entrataPronta(entrante),
          scelto:B.holder?A.destinatarioBlocco(B.holder)?.i:null,spazio:T.openness(entrante),rischio:B.holder?T.passLaneRisk(B.holder,entrante):null,
          entrante:[entrante.x,entrante.z],bloccante:[bloccante.x,bloccante.z]});
      }
      misura.nuotoDifensori=o.players.filter(p=>!p.isGK).reduce((s,p)=>s+distanza(p,origine[S.allPlayers.indexOf(p)]),0);
      misura.coordinateFinite=S.allPlayers.every(p=>Number.isFinite(p.x+p.z));misura.puntoProposto=punto;
      out.scene.push(misura);
    }
    for(const dir of (soloUscite?[]:[1,-1]))for(const mano of ['D','S'])for(const chiusa of [false,true]){
      prepara(dir,mano);const h=t.players[4],b=E.centroAttacco(t),d=E.difensoreEntrata(b);
      for(const p of o.players)put(p,p.isGK?.7:18,p.isGK?0:-7+p.i,dir);
      put(d,5.3,-.6,dir);
      if(chiusa){d.x=(h.x+b.x)/2;d.z=(h.z+b.z)/2;}
      R.giveBall(h);B.holdTime=.4;B.x=h.x;B.z=h.z;vista.render(dt,G.time*1000);
      const m={dir,mano,chiusa,chiara:T.occasioneBoa(h,b),scelto:T.bestPassTarget(h,false)?.i,boa:b.i,passaggio:null,presa:false};
      for(let f=0;f<150;f++){
        P.update(dt);V.interrompiReplay();vista.render(dt,G.time*1000);
        if(B.state==='flight'&&B.kind==='pass'&&B.shooter===h)m.passaggio??=B.target?.i;
        if(B.holder===b&&b.ricevutoPassaggio){m.presa=true;break;}
        if(G.possTeam!==t||m.passaggio!==null&&m.passaggio!==b.i)break;
      }
      out.boa.push(m);
    }
    // Isola il seguito di un'uscita già raggiunta. Nessun passaggio/tiro è
    // imposto: distingue il marcatore superato da quello rimasto davanti.
    for(const dir of [1,-1])for(const mano of ['D','S'])for(const caso of ['libera','davanti','aiuto-dietro']){
      const chiusa=caso!=='libera';
      const {e,bl,h}=prepara(dir,mano),db=E.difensoreEntrata(bl),dh=E.difensoreEntrata(h);
      put(bl,4.15,3.1,dir);put(h,6,1.7,dir);put(db,caso==='davanti'?3.3:4.95,caso==='davanti'?3.1:3.8,dir);put(dh,5.9,-.5,dir);
      if(caso==='aiuto-dietro'){const aiuto=o.players.find(d=>!d.isGK&&d!==db&&d!==dh);put(aiuto,4.8,3.4,dir);}
      R.giveBall(h);B.holdTime=.3;B.x=h.x;B.z=h.z;
      t.blocco={chi:bl,su:E.difensoreEntrata(e),entrante:e,punto:{x:bl.x-dir*.8,z:bl.z-dir*.6},
        uscita:{x:bl.x,z:bl.z},ux:dir,uz:0,possT:G.possT,t0:G.time-.8,fino:G.time+.3,fase:'uscita',fatto:true};
      const m={dir,mano,caso,chiusa,pronta:A.uscitaBloccoPronta?.(bl)??null,passaggio:null,presa:false,tiro:false};
      for(let f=0;f<180;f++){
        P.update(dt);V.interrompiReplay();vista.render(dt,G.time*1000);
        if(B.state==='flight'&&B.kind==='pass'&&B.shooter===h)m.passaggio??=B.target?.i;
        if(B.holder===bl&&bl.ricevutoPassaggio)m.presa=true;
        if(B.state==='flight'&&B.kind==='shot'&&B.shooter===bl){m.tiro=true;break;}
        if(G.possTeam!==t)break;
      }
      out.uscite.push(m);
    }
    scena.renderer.render=render;return out;
  },process.argv.includes('--solo-uscite'));
  r.errori=errori;if(salva)fs.writeFileSync(salva,JSON.stringify(r,null,2)+'\n');
  console.log(JSON.stringify({geometria:r.geometria,scene:r.scene.map(s=>({dir:s.dir,mano:s.mano,difesa:s.difesa,chiamato:s.chiamato,
    fasi:s.fasi.map(f=>f.fase),passaggi:s.passaggi,tiri:s.tiri,minCoppia:s.minCoppia,boaApertaFrame:s.boaApertaFrame,boaServita:s.boaServita})),boa:r.boa,uscite:r.uscite,ripieghi:r.ripieghi,preparazioni:r.preparazioni,errori},null,2));
  assert.equal(errori.length,0,'nessun errore nel browser');
  if(!diagnosi){
    assert.ok(r.geometria.every(g=>!g.bloccoInRitardo),'i blocchi spontanei aspettano un bloccante già vicino');
    assert.ok(r.geometria.every(g=>Math.abs(g.coperturaZ-g.zVuoto)<.01),'la copertura occupa la corsia lasciata dal tagliante');
    assert.ok(r.ripieghi.every(s=>s.fermo&&s.riprende&&s.tiroUtile&&s.nessunSalto),'attende un percorso libero, poi esce in zona di tiro senza teletrasporti');
    assert.ok(r.preparazioni.every(s=>s.avvio&&s.punto&&s.rispettaCompiti&&s.preservata&&s.centrale&&s.nessunSalto&&s.controllo&&s.nonAnticipaSosta),'non passa ai preparatori o durante la sosta e conserva la copertura che riceve palla, anche controllata');
    assert.ok(r.scene.every(s=>s.chiamato&&s.nuotoDifensori>1&&s.coordinateFinite&&s.maxPasso<.09),'chiamate reali, difensori mobili e nessun salto nel gioco vivo');
    assert.ok(r.scene.every(s=>s.minCoppia>.95),'il tagliante supera la spalla senza incollarsi al compagno');
    for(const s of r.boa)assert.ok(s.chiusa?!s.chiara&&s.passaggio!==s.boa:s.chiara&&s.scelto===s.boa&&s.passaggio===s.boa&&s.presa,'occasione alla boa letta dalla CPU, linea chiusa rispettata '+JSON.stringify(s));
    for(const s of r.uscite)assert.ok(s.chiusa?!s.pronta:s.pronta&&s.presa&&s.tiro,'uscita servita e conclusa solo con la finestra reale '+JSON.stringify(s));
  }
  console.log(`PASS attacco coordinato: ${r.geometria.length} geometrie, ${r.scene.length} schemi reali, ${r.boa.length} servizi boa, ${r.uscite.length} letture/seguiti uscita`);
}finally{await browser?.close();await server.close();}
