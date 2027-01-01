// CORPO POSSIBILE IN PARTITA (v2.86; Ale, 31/12: «Devi sistemare anche questo: le giunture oltre il limite e le mani nel corpo»; «la palla che a volte sta
// sul dorso della mano anziché sotto il palmo»).
// ITA–HUN giocata dal computer: prima con i tre passi nuovi accesi, poi (stessa partita, più avanti) con i tre passi spenti, per vedere che il difetto
// senza di loro torna e che quindi la prova lo sa vedere. Un fotogramma sì e uno no, per ogni giocatore in acqua:
// - le giunture con la guida (src/grafica/giunture.js): quante pose hanno l'avambraccio o l'anca girati oltre il limite di una persona di più di 20 gradi
//   (src/grafica/giunture-possibili.js); dalla v2.89 anche la coscia aperta oltre il limite della sua direzione (il centroboa seduto nel duello); dalla
//   v2.90 anche il braccio girato su se stesso oltre il limite della spalla (il gomito si sposta, la mano resta);
// - le braccia dentro il proprio corpo di più di 2 cm (src/grafica/mani-fuori.js);
// - niente scatti: l'angolo disegnato della mano sull'avambraccio e dello stinco sull'anca da un fotogramma all'altro cambia al massimo di quanto cambia
//   la posa più un passo piccolo (720 e 240 gradi al secondo); di quanto il polso è spostato per uscire dal corpo o per andare sulla palla cambia al
//   massimo di 2 e di 0,9 metri al secondo;
// - le gambe restano sott'acqua: lo stinco girato dal limite dell'anca non porta il piede al pelo dell'acqua;
// - con la palla in mano, la palla davvero disegnata e il palmo: in aria sta nel palmo, sull'acqua la mano non la tocca dal dorso né le passa dentro
//   (src/grafica/palla-nel-palmo.js).
// Uso: npm run corpo-possibile [-- --secondi=60 --spenti=40]
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),opz=(n,d)=>+(process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d),sec=opz('secondi',60),spenti=opz('spenti',40);
// i limiti, con accanto quello che si misura oggi e, dove serve, quello che si misura con i passi spenti (stessa partita, i 40 s dopo)
const LIMITI={
  avambraccio:0.9,      // % delle pose: oggi 0,59; con i passi spenti 4,06
  anca:0.8,             // oggi 0,16 (0,40 prima della v2.89: con la coscia al suo posto l'anca si misura e si ferma); spenti 1,18
  gravi:3,              // tutte le giunture insieme: oggi 2,08; spenti 5,62 (resta soprattutto la spalla di chi carica il tiro, che una persona allenata gira davvero così)
  dentro:0.45,          // oggi 0,09; spenti 0,41 (fino alla v2.91, con il corpo di chi nuota a 42 gradi: 0,10 e 0,69)
  scattoMano:13.5,      // gradi in un fotogramma oltre la posa: oggi 13,2 (720 gradi al secondo)
  scattoGamba:4.6,      // oggi 4,4 (240 gradi al secondo)
  scattoPolso:3.9,      // cm in un fotogramma: oggi 3,7 (2 metri al secondo)
  scattoPalmo:2.1,      // oggi 1,9 (0,9 metri al secondo con l'orologio dei gesti)
  girate:1500,          // oggi 6161: se scende a zero la prova non sta più guardando i passi
  usciti:150,           // oggi 482
  piediSu:3,            // pose in cui un limite ha alzato un piede di più di 2 cm fino a meno di 5 cm dal pelo dell'acqua: oggi 1 (4 senza la guardia `pelo`)
  piediFuori:0,         // e fuori dall'acqua: mai (regola di Ale: le gambe non escono dall'acqua)
  pallaFuori:1.5,       // % dei fotogrammi con la palla in mano: oggi 0,1; spenti 5,5
  pallaDorso:0.4,       // oggi 0,0; spenti 1,2
  pallaAcqua:1,         // oggi 0,4; spenti 1,2
  coscia:0.08,          // v2.89, la coscia aperta oltre il limite della sua direzione di più di 20 gradi: oggi 0,02; spenti 0,20
  scattoCoscia:4.6,     // gradi in un fotogramma oltre la posa: oggi 4,4 (240 gradi al secondo)
  spalla:0.45,          // v2.90, il braccio girato su se stesso oltre il limite della spalla di più di 20 gradi: oggi 0,28 (quasi tutto il braccio che tiene la palla, che non si tocca); spenti 0,69
  scattoSpalla:4.6,     // gradi in un fotogramma oltre quanto la posa gira la spalla: oggi 4,4 (240 gradi al secondo)
  senza:{avambraccio:2,dentro:0.25,palla:3.5,coscia:0.12,spalla:0.5},     // con i passi spenti: 4,87 · 0,41 · 5,5 · 0,30 · 0,56 (v2.92: chi nuota è più piatto e il braccio gli passa meno nel busto: dentro era 0,69 e il minimo 0,6)
};
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;const errPagina=[];
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>errPagina.push(e.message));
  await page.addInitScript(()=>{let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const cb=window.__raf;if(cb)cb(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec,spenti})=>{
    const THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'));
    const H=window.__pallanuoto,St=await import('/src/stato.js'),S=await import('/src/grafica/scena.js'),{raggioVistaPalla:RP}=await import('/src/grafica/dimensioni-palla.js');
    const {misuraGiunture,fuoriGiunture,leggiCorpo}=await import('/src/grafica/giunture.js'),GP=await import('/src/grafica/giunture-possibili.js'),MF=await import('/src/grafica/mani-fuori.js'),PP=await import('/src/grafica/palla-nel-palmo.js');
    const G=H.game;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const nuovo=()=>({pose:0,gravi:0,avambraccio:0,anca:0,coscia:0,spalla:0,dentro:0,piu:{mano:0,gamba:0,coscia:0,spalla:0,polso:0,palmo:0},girate:0,usciti:0,piediSu:0,piediFuori:0,alza:0,
      palla:{tenuta:0,palmo:0,arrivo:0,battuta:0,galla:0,acquaDorso:0,dorso:0,lato:0,staccata:0}});
    const fasi=[nuovo(),nuovo()],d=[0,0],m=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Quaternion(),b=new THREE.Vector3(),prima=new Map();
    const OSSA=['manoD','manoS','gambaD','gambaS','cosciaD','cosciaS','bracD','bracS'],giro=x=>x-360*Math.round(x/360);
    for(let i=0;i<60*(sec+spenti);i++){
      const fase=i<60*sec?0:1,T=fasi[fase];
      if(i===60*sec){GP.FERME.si=MF.DENTRO.lascia=PP.SPENTA.si=true;prima.clear();}
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'){prima.clear();continue;}
      // a ogni fotogramma: l'angolo disegnato (`gira`) e quello della posa (`gradi`) che giunture-possibili.js lascia sulle ossa: quanto cambia il disegno
      // in più della posa; e di quanto è spostato il polso per uscire dal corpo (`fuori`, mani-fuori.js) e per andare sulla palla (`palmo`,
      // palla-nel-palmo.js): quanto cambia da un fotogramma all'altro
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible){prima.delete(p);continue;}
        const ora={},era=prima.get(p);
        for(const o of OSSA){const u=C.ossa[o].userData,k=o.startsWith('mano')?'mano':o.startsWith('coscia')?'coscia':o.startsWith('brac')?'spalla':'gamba',e=era?.[o];ora[o]={u:k==='spalla'?u.torna:u.gira,g:u.gradi,f:u.fuori?.clone(),h:u.palmo?.clone()};
          if(u.corretto>0)T.girate++;
          if(e&&e.u!==undefined&&ora[o].u!==undefined)T.piu[k]=Math.max(T.piu[k],Math.abs(giro(ora[o].u-e.u))-Math.abs(giro(u.gradi-e.g)));
          if(k==='mano'&&u.fuori){if(u.fuori.lengthSq()>1e-8)T.usciti++;if(e?.f)T.piu.polso=Math.max(T.piu.polso,100*u.fuori.distanceTo(e.f));}
          if(k==='mano'&&u.palmo&&e?.h)T.piu.palmo=Math.max(T.piu.palmo,100*u.palmo.distanceTo(e.h));}
        prima.set(p,ora);
      }
      if(i%2)continue;
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible)continue;
        p.mesh.g.updateWorldMatrix(true,true);T.pose++;
        const F=fuoriGiunture(misuraGiunture(leggiCorpo(C))).filter(f=>f.oltre>20);
        if(F.length)T.gravi++;if(F.some(f=>/^avambraccio/.test(f.quale)))T.avambraccio++;if(F.some(f=>/^ancaGira/.test(f.quale)))T.anca++;if(F.some(f=>/^anca(Apre|Avanti|Indietro|Chiude)/.test(f.quale)))T.coscia++;if(F.some(f=>/^spallaGira/.test(f.quale)))T.spalla++;
        MF.maniDentro(p.mesh,d);if(Math.max(d[0],d[1])>.02)T.dentro++;
        // un limite non porta un piede fuori dall'acqua: lo stinco o la coscia girati dal limite che alzano il piede (`alza`, metri) fin quasi al pelo dell'acqua
        for(const l of ['D','S']){const su=(C.ossa['gamba'+l].userData.alza||0)+(C.ossa['coscia'+l].userData.alza||0),y=m.setFromMatrixPosition(C.ossa['piede'+l].matrixWorld).y;T.alza=Math.max(T.alza,su);if(su>.02&&y>-.05)T.piediSu++;if(su>.02&&y>0)T.piediFuori++;}
      }
      // la palla in mano: quella davvero disegnata (dopo l'arrivo alla mano e l'autobattuta di render.js) e il palmo della mano più vicina, in raggi di palla
      const BL=St.ball,p=BL.state==='held'?BL.holder:null;if(!p||!p.ballVistaW||!p.mesh?.corpo||!p.mesh.g.visible)continue;
      const C=p.mesh.corpo,P=T.palla;b.copy(S.ball3d.position);
      let vicina=9,lt=0;
      for(const lato of ['D','S']){const presa=C.prese?.[lato];if(!presa||!C.normaliPrese?.[lato])continue;presa.getWorldPosition(m);presa.getWorldQuaternion(q);n.copy(C.normaliPrese[lato]).applyQuaternion(q).normalize();
        const x=b.x-m.x,y=b.y-m.y,z=b.z-m.z,di=Math.hypot(x,y,z)/RP;if(di<vicina){vicina=di;lt=(x*n.x+y*n.y+z*n.z)/RP;}}
      const scarto=Math.hypot(b.x-p.ballVistaW[0],b.y-p.ballVistaW[1],b.z-p.ballVistaW[2]);
      P.tenuta++;
      if(vicina<1.35&&lt>.55)P.palmo++;
      else if(BL.raccordoPresa)P.arrivo++;
      else if(scarto>.01)P.battuta++;
      else if(b.y<.17){if(vicina>1.45)P.galla++;else if(lt>.45&&vicina>.75)P.palmo++;else P.acquaDorso++;}
      else if(vicina>1.5)P.staccata++;else if(lt<-.15)P.dorso++;else P.lato++;
    }
    return fasi;
  },{sec,spenti});
}finally{await browser.close();await server.close();}
const [con,senza]=r,pc=(a,b)=>100*a/Math.max(1,b),dice=(x,d=1)=>x.toFixed(d).replace('.',','),fuori=P=>P.dorso+P.lato+P.staccata;
const errori=[...errPagina.slice(0,3).map(e=>'errore nella pagina: '+e)];
const entro=(valore,limite,cosa,d=1)=>{if(!(valore<=limite))errori.push(`${cosa}: ${dice(valore,d)} (limite ${dice(limite,d)})`);};
const almeno=(valore,limite,cosa,d=1)=>{if(!(valore>=limite))errori.push(`${cosa}: ${dice(valore,d)} (almeno ${dice(limite,d)}: se no la prova non vede più il difetto)`);};
if(con.pose<5000)errori.push(`la partita di prova ha dato solo ${con.pose} pose: troppo poche per giudicare`);
if(con.palla.tenuta<600)errori.push(`troppo pochi fotogrammi con la palla in mano: ${con.palla.tenuta}`);
entro(pc(con.avambraccio,con.pose),LIMITI.avambraccio,'pose con l’avambraccio girato oltre il limite di più di 20 gradi, %',2);
entro(pc(con.anca,con.pose),LIMITI.anca,'pose con l’anca girata oltre il limite di più di 20 gradi, %',2);
entro(pc(con.gravi,con.pose),LIMITI.gravi,'pose con una giuntura qualsiasi oltre il limite di più di 20 gradi, %',2);
entro(pc(con.dentro,con.pose),LIMITI.dentro,'pose con un braccio dentro il proprio corpo di più di 2 cm, %',2);
entro(con.piu.mano,LIMITI.scattoMano,'in un fotogramma la mano gira sull’avambraccio più della posa di, gradi');
entro(con.piu.gamba,LIMITI.scattoGamba,'in un fotogramma lo stinco gira sull’anca più della posa di, gradi');
entro(pc(con.coscia,con.pose),LIMITI.coscia,'pose con la coscia oltre il limite della sua direzione di più di 20 gradi, %',2);
entro(con.piu.coscia,LIMITI.scattoCoscia,'in un fotogramma la coscia si sposta più della posa di, gradi');
entro(pc(con.spalla,con.pose),LIMITI.spalla,'pose con il braccio girato su se stesso oltre il limite della spalla di più di 20 gradi, %',2);
entro(con.piu.spalla,LIMITI.scattoSpalla,'in un fotogramma il gomito gira attorno alla linea spalla-polso più di quanto la posa gira la spalla di, gradi');
entro(con.piu.polso,LIMITI.scattoPolso,'in un fotogramma lo spostamento del polso che esce dal corpo cambia di, cm');
entro(con.piu.palmo,LIMITI.scattoPalmo,'in un fotogramma lo spostamento del polso che va sulla palla cambia di, cm');
almeno(con.girate,LIMITI.girate,'volte che un limite ha fermato una mano o uno stinco',0);
almeno(con.usciti,LIMITI.usciti,'volte che un polso è stato portato fuori dal corpo',0);
entro(con.piediSu,LIMITI.piediSu,'pose in cui il limite dell’anca porta un piede a meno di 5 cm dal pelo dell’acqua',0);
entro(con.piediFuori,LIMITI.piediFuori,'pose in cui il limite dell’anca porta un piede fuori dall’acqua',0);
entro(pc(fuori(con.palla),con.palla.tenuta),LIMITI.pallaFuori,'palla tenuta in aria fuori dal palmo, % dei fotogrammi con la palla in mano');
entro(pc(con.palla.dorso,con.palla.tenuta),LIMITI.pallaDorso,'palla tenuta in aria dalla parte del dorso della mano, %');
entro(pc(con.palla.acquaDorso,con.palla.tenuta),LIMITI.pallaAcqua,'palla sull’acqua toccata dal dorso della mano o da dentro, %');
almeno(pc(senza.avambraccio,senza.pose),LIMITI.senza.avambraccio,'senza i passi, pose con l’avambraccio oltre il limite, %',2);
almeno(pc(senza.spalla,senza.pose),LIMITI.senza.spalla,'senza i passi, pose con la spalla oltre il limite, %',2);
almeno(pc(senza.coscia,senza.pose),LIMITI.senza.coscia,'senza i passi, pose con la coscia oltre il limite, %',2);
almeno(pc(senza.dentro,senza.pose),LIMITI.senza.dentro,'senza i passi, pose con un braccio dentro il corpo, %',2);
almeno(pc(fuori(senza.palla)+senza.palla.acquaDorso,senza.palla.tenuta),LIMITI.senza.palla,'senza i passi, palla fuori dal palmo o toccata dal dorso, %');
const riga=T=>`giunture oltre il limite di più di 20°: ${dice(pc(T.gravi,T.pose),2)}% delle pose (avambraccio ${dice(pc(T.avambraccio,T.pose),2)}, anca ${dice(pc(T.anca,T.pose),2)}, coscia ${dice(pc(T.coscia,T.pose),2)}, spalla ${dice(pc(T.spalla,T.pose),2)}) · braccia dentro il corpo oltre 2 cm ${dice(pc(T.dentro,T.pose),2)}% · palla in aria fuori dal palmo ${dice(pc(fuori(T.palla),T.palla.tenuta))}% (dorso ${dice(pc(T.palla.dorso,T.palla.tenuta))}), sull’acqua toccata male ${dice(pc(T.palla.acquaDorso,T.palla.tenuta))}%, nel palmo ${dice(pc(T.palla.palmo,T.palla.tenuta))}%`;
const testo=`${con.pose} pose e ${con.palla.tenuta} fotogrammi con la palla in mano in ${sec} s · ${riga(con)} · in un fotogramma, più della posa: mano ${dice(con.piu.mano)}°, stinco ${dice(con.piu.gamba)}°, coscia ${dice(con.piu.coscia)}°, gomito della spalla ${dice(con.piu.spalla)}°, polso fuori dal corpo ${dice(con.piu.polso)} cm, polso sulla palla ${dice(con.piu.palmo)} cm · limiti intervenuti ${con.girate} volte, polsi portati fuori ${con.usciti} · piedi portati da un limite a meno di 5 cm dal pelo dell’acqua ${con.piediSu}, fuori dall’acqua ${con.piediFuori} (al massimo alzati di ${dice(100*con.alza)} cm)\n   con i passi spenti (${senza.pose} pose, ${senza.palla.tenuta} con la palla, ${spenti} s): ${riga(senza)}`;
if(errori.length){console.error(testo+'\nERRORI:\n - '+errori.join('\n - '));process.exit(1);}
console.log('OK corpo possibile in partita: '+testo);
