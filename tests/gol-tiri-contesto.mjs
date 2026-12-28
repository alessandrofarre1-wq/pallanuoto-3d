// Scene predisposte: il motore risolve il tiro, il contatto col portiere e il gol.
// --foto=cartella scrive fotogrammi del renderer e misure dei soli draw reali.
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const root=fileURLToPath(new URL('..',import.meta.url));
const riserva=JSON.parse(await readFile(new URL('../src/grafica/modelli/riserva-indici.json',import.meta.url))).triangoli;
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const dir=arg('dist')||'dist', foto=arg('foto'), solo=arg('solo');
if(foto) await mkdir(foto,{recursive:true});
if(!process.argv.includes('--no-build'))await build({root,logLevel:'warn',build:{outDir:dir}});
const server=await preview({root,logLevel:'warn',build:{outDir:dir},preview:{host:'127.0.0.1',port:0}});
let browser;

function installa({foto,riserva}){
  const H=window.__pallanuoto, {game,ball,renderer:R}=H;
  let acquisisci=false, squadra, p, gk, scatto, numero=0, zPortierePrecedente;
  let lancio, esito, immagini, budget, attesa, passaggio, alRitmo=false, confermato=false, testoGol;
  H.cronaca.ascoltatori.push((tipo,testo,n)=>{if(tipo==='gol')testoGol=n.dettaglio;});
  const draw=R.render.bind(R);
  R.render=(s,c)=>{ if(acquisisci)draw(s,c); };
  H.replay.forzaRegistrazione=true;
  const livello=H.qualita;
  livello.imposta('alta');
  function passo(disegna=false){
    acquisisci=disegna; H.senzaDisegno=!disegna;
    const aveva=ball.holder===p, prima=p?.act;
    // Il rilascio usa lo spostamento dell’ultimo passo completato: la simulazione cambia il portiere già in questo frame.
    const scivolamentoPortiere=(gk.z-zPortierePrecedente)*60;
    zPortierePrecedente=gk.z;
    window.__frame(); scatto++;
    if(lancio && ball.sottoBraccioConfermato)confermato=true;
    if(aveva&&ball.holder!==p&&ball.shooter===p&&!lancio){
      lancio={variante:ball.varianteTiro||null,gesto:prima?.kind,carica:prima?.arrestoCarica||0,
        zMirata:ball.crossZ,potenza:ball.shotPower,velocita:Math.hypot(ball.vx,ball.vy,ball.vz),finte:p.fakeCount,
        scivolamentoPortiere,passo:scatto,tiratore:p.uid,fronte:game.state,da:[p.x,p.z],portiere:[gk.x,gk.z,gk.vz]};
    }
    if(lancio&&!esito){
      const sagoma=ball.tentativoPortiere?.sfere;
      if(sagoma&&ball.kind==='shot'&&Math.abs(ball.x-gk.x)<.65){
        const arrotonda=n=>Math.round(n*1000)/1000;
        passaggio.push({palla:[ball.x,ball.y,ball.z].map(arrotonda),manoDestra:sagoma[24].centro.map(arrotonda),
          manoSinistra:sagoma[25].centro.map(arrotonda),gomitoDestro:sagoma[8].centro.map(arrotonda),
          gomitoSinistro:sagoma[13].centro.map(arrotonda)});
      }
      if(ball.inRete) esito='gol';
      else if(ball.contattoPortiere) esito=ball.holder===gk?'bloccata':'deviata';
      else if(ball.holder!==p&&(ball.holder||ball.inUscita||game.state==='stop'||ball.state==='free')) esito='fuori o palla libera';
    }
    if(prima?.arrestoCarica>0) alRitmo=true;
  }
  function misura(nome,immagine){
    const c=R.info.render;
    // Una riserva può essere già entrata in acqua ma trovarsi fuori dall’inquadratura.
    const lista=R.renderLists.get(H.ball3d.parent,0);
    const riserve=new Set([...lista.opaque,...lista.transmissive,...lista.transparent]
      .filter(({object,geometry})=>object.isSkinnedMesh&&geometry.index?.count===riserva*3)
      .map(({object})=>object)).size;
    if(!acquisisci||!c.calls||!c.triangles)throw Error('Manca un draw per '+nome);
    budget.push({nome,riserve,chiamate:c.calls,triangoli:c.triangles,corpi:H.allPlayers.filter(x=>x.mesh?.corpo).length});
    if(immagine&&foto) immagini[nome]=R.domElement.toDataURL('image/webp',.94).split(',')[1];
  }
  function prepara({indice=0,periodo=2,clock=110,a=2,b=2,d=5,lato=0,portiereZ=0,seme=135,coperto=false,latoCopertura=.72}={}){
    window.__seme(seme); window.__pad.axes[1]=0; document.activeElement?.blur(); H.replay.azzeraReplay();
    numero++; squadra=H.teams[indice]; p=squadra.players[4]; gk=H.teams[1-indice].players[0];
    const verso=squadra.dir;
    Object.assign(game,{state:'play',autoplay:false,clock,period:periodo,shot:28,time:30+numero*30,after:null,
      timer:0,possTeam:squadra,penalty:null,fermoFallo:null,menuTempi:null,scattando:false,cambiLiberi:false});
    H.fight.active=false; document.querySelector('#menu').style.display='none';
    H.teams.forEach((t,i)=>Object.assign(t,{human:i===0,score:i?b:a,timeouts:0,cambio:null,coda:[],contro:null,
      prossimoControllo:Infinity,parzialeSubito:0,vuoleTimeout:false}));
    for(const q of H.allPlayers){
      const inAttacco=q.team===squadra;
      Object.assign(q,{x: q.isGK?-q.team.dir*11.8:(inAttacco?3.5:6.8)*verso,
        z:q.isGK?0:(q.i<4?-1:1)*(2.5+q.i%3*1.6),vx:0,vz:0,fx:q.team.dir,fz:0,act:null,cut:null,
        charging:false,chargeT:0,oriz:0,orizPrec:0,excluded:false,uscendo:false,stamina:1,stunUntil:game.time+6,
        tackleCD:20,pressatoUntil:0,contactT:0,areaT:0,portiereManuale:false,tentativoPortiere:null,
        parataIn:0,saltoFinta:-100,fintaFino:0,voloPronto:false,voloTocco:-9,freeThrow:false,autobattuta:null,
        qte:null,shootNext:false,decideT:99,pesca:null,pescaDi:null,girata:null});
    }
    Object.assign(p,{x:(12.5-d)*verso,z:lato,stunUntil:0});
    Object.assign(gk,{z:portiereZ,stunUntil:0}); zPortierePrecedente=gk.z;
    if(coperto)Object.assign(gk.team.players[5],{x:(12.5-2.1)*verso,z:lato+latoCopertura});
    H.regole.giveBall(p); H.__setCtrl(indice===0?p:H.teams[0].players[5]);
    p.decideT=99; game.possT=game.time-5;
    Object.assign(ball,{inRete:false,inUscita:false,contattoPortiere:null,shooter:null,afterShot:false,daTiro:false,
      sottoBraccioConfermato:false,tracciaSottoBraccio:null,raccordoVista:null,raccordoPresa:null,holdTime:.5});
    lancio=null;esito=null;passaggio=[];immagini={};budget=[];scatto=0;alRitmo=false;confermato=false;testoGol='';
    for(let i=0;i<5;i++)passo();
  }

  async function gol(caso){
    prepara({...caso,d:4.7});
    // Un possesso con almeno un secondo di storia per le tre camere del replay.
    const verso=squadra.dir;
    const appoggio=H.teams[0].players[1];
    H.regole.giveBall(appoggio); H.__setCtrl(appoggio);
    for(let i=0;i<72;i++)passo();
    if(caso.cambi){
      for(const t of H.teams){
        const uscente=t.players.find(q=>q!==p&&q!==ball.holder&&!q.isGK&&!q.excluded&&!q.uscendo);
        const entrante=t.rosa.find(q=>!q.inAcqua&&q.ruolo!==0&&!q.fuori);
        if(!H.panchina.chiediCambio(t,uscente,entrante,true))throw Error('Doppio cambio rifiutato');
      }
    }
    // v1.50: le riserve si tuffano dietro la propria linea di porta; quella della squadra in attacco entra nell'inquadratura
    // dopo circa 3,5 s di nuoto nella corsia (prima 1 s), quindi si misura per 4 s.
    if(caso.cambi){for(let i=1;i<=240;i++){passo(i%30===0);if(i%30===0)misura('doppiCambi-'+i,false);}}
    p.act=null; p.fx=verso;p.fz=0;p.x=(12.5-4.7)*verso;p.z=0;
    H.regole.giveBall(p);if(squadra===H.teams[0])H.__setCtrl(p);
    lancio=null;esito=null;confermato=false;
    // Portiere sbilanciato sul palo: la palla può ancora colpire il corpo o il telaio.
    gk.z=2.15; gk.vz=.4; p.decideT=99;
    H.prova.startAct(p,'shot',.10,()=>H.prova.doShoot(p,.70,false,-.75));
    for(let i=0;i<100&&!H.replay.statoReplay();i++)passo();
    const r=H.replay.statoReplay();
    if(!lancio||!r||!ball.inRete)throw Error('La palla non ha segnato in '+caso.atteso+': '+JSON.stringify({lancio,esito,palla:ball.state}));
    const marcatore=squadra.players.find(v=>v.uid===r.info.uid),portiere=squadra.players[0];
    const gesti=[], camere=[];
    let montaggio=null;
    for(let i=1;i<=900;i++){
      const prima=H.replay.statoReplay();
      if(!prima)break;
      if(prima.fase==='replay'&&!montaggio)montaggio=H.replay.diagnostica().riprese;
      const vista=montaggio?.find(v=>!camere.includes(v.vista)&&prima.progressoAzione>=(v.inizio+v.fine)/2&&prima.progressoAzione<v.fine);
      const mostra=i===8||i===78||i===115||!!vista;
      passo(mostra);
      if(!mostra)continue;
      const stato=H.replay.statoReplay();
      if(!stato)break;
      const fase=stato.fase==='replay'?H.replay.diagnostica().faseCamera:stato.esultanza?'esultanza':'rete';
      misura(caso.atteso+'-'+fase+'-'+i,i===78);
      if(foto&&i===78)await window.__schermo(caso.atteso);
      if(stato.esultanza){
        const m=marcatore.mesh.corpo.esultanzaRegistrata,g=portiere.mesh.corpo.esultanzaRegistrata;
        const avversario=gk.mesh.corpo.esultanzaRegistrata;
        gesti.push({attribuzione:document.querySelector('#replayNome')?.textContent,badge:document.querySelector('#replayBadge')?.textContent,clip:m.clip,attivo:m.attivo,portiere:g.clip,reagisce:g.attivo,rivale:avversario.attivo});
      }
      if(stato.fase==='replay')camere.push(fase);
      if(i===115 && caso.saltaPresto || montaggio && camere.length===montaggio.length)break;
    }
    document.querySelector('#replaySalta').click(); passo(); passo();
    return {contesto:r.info.contestoGol,prima:[caso.a,caso.b],dopo:H.teams.map(t=>t.score),uid:marcatore.uid,
      numero:marcatore.num,nome:marcatore.name,gesti,camere,lancio,esito,immagini,budget,
      fermato:!H.replay.statoReplay(),ripresa:ball.holder?.team.idx,clock:r.info.secondi};
  }

  function ingressoTiro(s){
    prepara(s);
    attesa=s;
    if(s.cpu){
      if(s.semeCpu)window.__seme(s.semeCpu);
      if(s.ritmo){ p.motivoTiro='libero'; window.__seme(s.semeCpu||42); }
      H.prova.aiShoot(p,s.power||.8,false);
    }
  }
  function carica(s){
    let frame=0;
    for(;frame<(s.ritmo||s.caricata?180:s.polso?4:26);frame++){
      passo();
      // Il caso misura un tiro normale a piena potenza, dopo il primo accenno.
      // Una seconda finta può essere già in preparazione quando la carica arriva al massimo.
      if(s.caricata&&p.fakeCount&&p.chargeT>=.9&&(!p.act||!p.act.done||p.act.t>=p.act.wind+p.act.frusta+p.act.recupero-.005))break;
      if(s.ritmo&&p.act?.kind==='fake'&&p.act.done&&p.act.t-p.act.wind-p.act.frusta>=p.act.ferma+.38*(p.act.recupero-p.act.ferma))break;
    }
    return {finte:p.fakeCount,fase:p.act?.kind,frame};
  }
  function concludi(){
    if(attesa.pali){gk.x=squadra.dir*12.2;gk.vx=0;}
    if(attesa.stanco)gk.stamina=.30;
    if(attesa.leva)window.__pad.axes[1]=.18+.72*attesa.leva;

    let alRilascio=false, alPortiere=false, arresto=false;
    let semeVolo=false;
    for(let i=0;i<180&&!esito;i++){
      if (attesa.ricaduta && p.act && !p.act.done && !p.act.testRicaduta) {
        p.act.testRicaduta=true;
        gk.saltoFinta=game.time + p.act.wind+p.act.frusta-p.act.t-.42;
      }
      // v1.60: il varco sotto il braccio c'è solo se il portiere ha abboccato a una finta e ha ancora le braccia alte.
      if(attesa.abbocca&&!lancio)gk.abboccaT=game.time-.2;
      // v2.26: con la carica più lunga il portiere farebbe in tempo a uscire: in questa scena resta sulla linea fino al lancio, come prima
      if(attesa.sullaLinea&&!lancio){gk.x=squadra.dir*12.2;gk.vx=0;}
      const posa=p.act;
      if(attesa.semeVolo!==undefined&&!semeVolo&&posa&&posa.kind!=='fake'&&!posa.done&&
        posa.t+(posa.passo||1)/60>=posa.wind+posa.frusta){
        window.__seme(attesa.semeVolo); semeVolo=true;
      }
      const inPausa=!arresto&&posa?.arrestoCarica>0&&posa.t>=posa.wind-.035&&posa.t<posa.wind;
      const vicino=lancio&&!alPortiere&&Math.abs(ball.x-gk.x)<.57;
      const rilascio=lancio&&!alRilascio;
      const disegna=!!(inPausa||vicino||rilascio);
      passo(disegna);
      if(!disegna)continue;
      arresto ||= inPausa; alRilascio ||= !!rilascio; alPortiere ||= !!vicino;
      const momento=vicino?'passaggio':inPausa?'arresto':'rilascio';
      const nome=attesa.nome+'-'+momento;
      misura(nome,false);
      if(foto){
        // Secondo disegno dello stesso istante, senza avanzare il gioco, per ispezionare mano e palla.
        const camera=H.camera.clone(), centro=vicino?gk:p, lato=vicino?-1:1, dir=squadra.dir;
        camera.position.set(centro.x+lato*3.1*dir,vicino?1.52:1.04,centro.z+2.6);
        camera.lookAt(centro.x,vicino?.18:.36,centro.z);camera.fov=33;camera.updateProjectionMatrix();
        draw(H.ball3d.parent,camera);
        immagini[nome]=R.domElement.toDataURL('image/webp',.94).split(',')[1];
      }
    }
    return {lancio,esito,alRitmo,confermato,testoGol,firma:H.replay.statoReplay()?.info.firma||null,passaggio,immagini,budget};
  }
  window.__situazioni={gol,ingressoTiro,carica,concludi};
}

const dati={gol:[],tiri:[]};
async function salvaScatti(r){
  if(foto) for(const [nome,img] of Object.entries(r.immagini))await writeFile(path.join(foto,nome+'.webp'),Buffer.from(img,'base64'));
  delete r.immagini;
}
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const errori=[];
  let page;
  async function partitaNuova(){
    if(page)await page.context().close();
    page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});
    if(foto){
      const cdp=await page.context().newCDPSession(page);
      await page.exposeFunction('__schermo',async nome=>{
        const {data}=await cdp.send('Page.captureScreenshot',{format:'webp',quality:92,fromSurface:true});
        await writeFile(path.join(foto,nome+'-schermo.webp'),Buffer.from(data,'base64'));
      });
    }
    page.on('pageerror',e=>errori.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
    await page.addInitScript(()=>{
      window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
      let seed=135, ms=0; window.__seme=v=>{seed=v;};
      window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
      window.__pad={axes:[0,0],buttons:[]}; navigator.getGamepads=()=>[window.__pad];
      performance.now=()=>ms;
      window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
      window.__frame=()=>{ms+=1000/60;window.__raf(ms);};
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
    await page.evaluate(()=>{window.__pallanuoto.scegliSquadre('ITA','USA');document.querySelector('#goBtn').click();});
    await page.evaluate(installa,{foto:!!foto,riserva});
  }
  await partitaNuova();
  if(solo!=='tiri')for(const s of [
    {atteso:'decisivo',periodo:4,clock:19,a:7,b:7,indice:0,cambi:true},
    {atteso:'pareggio',periodo:4,clock:9,a:7,b:6,indice:1,saltaPresto:true},
    {atteso:'ampioVantaggio',periodo:3,clock:75,a:6,b:3,indice:0,saltaPresto:true},
    {atteso:'ordinario',periodo:2,clock:12,a:3,b:3,indice:1,saltaPresto:true},
  ]){
    const r=await page.evaluate(s=>window.__situazioni.gol(s),s); await salvaScatti(r);
    console.log(r.contesto,JSON.stringify(r.gesti));
    assert.equal(r.contesto,s.atteso);
    assert.deepEqual(r.dopo,r.prima.map((v,i)=>v+(i===s.indice?1:0)));
    assert(r.fermato&&r.ripresa===1-s.indice,'Ripresa dalla squadra che ha subito il gol');
    assert(r.gesti.length&&r.gesti.every(x=>x.attivo&&!x.rivale));
    const badge={decisivo:'VANTAGGIO',pareggio:'PAREGGIO',ampioVantaggio:'ALLUNGO',ordinario:'GOL'}[s.atteso];
    for(const g of r.gesti){
      assert.equal(g.badge,badge);
      assert.equal(g.attribuzione,s.atteso==='pareggio'?'Gol di '+r.nome:r.nome);
      const palette={decisivo:[1,5,6,9,10],pareggio:[2,4,11],ampioVantaggio:[0,3,9],ordinario:[0,2,3,9,11]};
      assert(palette[s.atteso].includes(g.clip),'gesto del marcatore pertinente al gol');
      const indice=s.atteso==='decisivo'?8:s.atteso==='pareggio'?7:null;
      assert.equal(g.reagisce,indice!==null);
      if(indice!==null)assert.equal(g.portiere,indice);
    }
    if(s.cambi){
      const diretta=r.budget.filter(c=>c.nome.startsWith('doppiCambi-'));
      assert(diretta.some(c=>c.riserve===2),'due riserve effettivamente visibili in diretta: '+JSON.stringify(diretta));
      console.log('Due cambi in diretta',JSON.stringify(diretta));
    }
    if(!s.saltaPresto)assert.equal(new Set(r.camere).size,3);
    dati.gol.push(r);
  }

  // Le esultanze includono due cambi reali; la seconda partita isola gli attaccanti e i portieri di partenza.
  if(!solo)await partitaNuova();
  // v2.26: la carica del tiro dura 0,2 s in più e il portiere è in un altro punto quando la palla parte: rifatti i semi del volo (stesse richieste di prima)
  if(solo!=='gol')for(const s of [
    {nome:'sotto-mano-gol',d:5.7,lato:-.7,indice:0,leva:.58,coperto:true,pali:true,seme:57162,semeVolo:33241,caricata:true,variante:'sottoBraccio',abbocca:true},
    {nome:'sotto-braccio-gol',d:5.55,lato:-.45,indice:0,leva:.58,coperto:true,pali:true,seme:57162,semeVolo:68586,caricata:true,variante:'sottoBraccio',abbocca:true},
    {nome:'gol-fuori-dal-braccio',d:5.55,lato:-.45,indice:0,leva:.58,coperto:true,pali:true,seme:57162,semeVolo:51977,caricata:true,variante:'sottoBraccio',abbocca:true},
    {nome:'sotto-braccio-cpu',d:5.5,indice:1,cpu:true,coperto:true,latoCopertura:-.92,pali:true,seme:4654,semeCpu:560,variante:'sottoBraccio',abbocca:true,sullaLinea:true},
    {nome:'sotto-braccio-respinto',d:5.8,indice:0,leva:.55,coperto:true,pali:true,seme:247,variante:'sottoBraccio',abbocca:true},
    {nome:'tiro-ordinario',d:8,indice:0,variante:null},
    {nome:'fuori-ritmo',d:7.8,indice:0,ritmo:true,leva:.70,variante:'controtempoRitmo'},
    {nome:'lato-lasciato',d:5.7,indice:1,cpu:true,portiereZ:-.8,coperto:true,semeCpu:1111,variante:'controtempoLato'},
    {nome:'ricaduta',d:6.4,indice:0,leva:.70,ricaduta:true,coperto:true,variante:'controtempoRicaduta'},
    {nome:'cpu-fuori-ritmo',d:7.8,indice:1,cpu:true,ritmo:true,semeCpu:109,variante:'controtempoRitmo'},
    {nome:'palo-ancora-coperto',d:5.7,indice:1,cpu:true,portiereZ:-1.35,coperto:true,semeCpu:1111,variante:null},
  ]){
    await page.evaluate(s=>window.__situazioni.ingressoTiro(s),s);
    if(!s.cpu){
      await page.keyboard.down('k');
      await page.evaluate(s=>window.__situazioni.carica(s),s);
      await page.keyboard.up('k');
    }
    const r=await page.evaluate(()=>window.__situazioni.concludi()); await salvaScatti(r);
    console.log(s.nome,JSON.stringify(r.lancio),r.esito,r.confermato,r.testoGol);
    assert(r.lancio&&r.esito,'rilascio e conseguenza in '+s.nome);
    assert.equal(r.lancio.variante,s.variante,s.nome);
    if(s.nome==='lato-lasciato'||s.nome==='palo-ancora-coperto')assert(r.lancio.scivolamentoPortiere>.55,'il portiere si sta spostando verso destra al rilascio');
    if(s.nome==='lato-lasciato')assert(r.lancio.zMirata<0,'il tiro va sul lato lasciato');
    if(s.nome==='palo-ancora-coperto')assert(r.lancio.zMirata>0,'il computer conserva il bersaglio libero opposto');
    if(s.caricata)assert(r.lancio.potenza===1&&r.lancio.finte>=1&&r.lancio.gesto==='shot'&&!r.alRitmo,'tiro normale a piena potenza dopo la finta');
    if(s.ritmo)assert(r.alRitmo&&r.lancio.carica===.11&&r.lancio.finte>=1);
    if(s.nome==='sotto-braccio-gol'||s.nome==='sotto-mano-gol'){
      assert.equal(r.esito,'gol');assert(r.confermato);assert.equal(r.firma,'SOTTO BRACCIO');
      assert.match(r.testoGol,/sotto il braccio del portiere!/);
    }
    if(s.nome==='gol-fuori-dal-braccio'){
      assert.equal(r.esito,'gol');assert(!r.confermato);
      assert.notEqual(r.firma,'SOTTO BRACCIO');assert.doesNotMatch(r.testoGol,/sotto il braccio/);
    }
    if(s.nome==='sotto-braccio-respinto')assert(!r.confermato&&r.esito!=='gol');
    if(r.esito==='gol'&&s.variante?.startsWith('controtempo'))assert.equal(r.firma,'CONTROTEMPO');
    dati.tiri.push({nome:s.nome,...r});
  }
  const campioni=[...dati.gol,...dati.tiri].flatMap(x=>x.budget);
  assert(campioni.length>0);
  assert(campioni.every(c=>c.chiamate<100&&c.triangoli<150000&&c.corpi===14));
  assert.deepEqual(errori,[]);
  if(foto)await writeFile(path.join(foto,'misure.json'),JSON.stringify(dati,null,2)+'\n');
  console.log('PASS gol e tiri dal motore, '+campioni.length+' fotogrammi GPU');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
