// Fixture geometriche dei movimenti, sulle funzioni di gioco reali.
// Non integra le posizioni e non sostituisce l'ispezione di una sequenza viva.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3);
const root=path.resolve(arg('root')||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
let browser;
const errori=[];
try{
  await server.listen();
  const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||
    ['/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].find(p=>fs.existsSync(p));
  browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.__rnd=()=>.5;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.allPlayers?.length===14&&window.__pallanuoto.modelloPronto,null,{timeout:60000,polling:100});
  await page.evaluate(()=>{const H=window.__pallanuoto;H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();});
  const r=await page.evaluate(async()=>{
    const [S,A,E,Q,C,U]=await Promise.all(['stato','ia','entrate','schemi','chiamate-attacco','hud'].map(n=>import('/src/'+n+'.js')));
    const G=S.game,B=S.ball,[t,o]=S.teams,out=[];
    let scena=0;
    const check=(nome,ok,misure={})=>out.push({nome,ok:!!ok,...misure});
    const metti=(p,d,z,dir)=>Object.assign(p,{x:(12.5-d)*dir,z:z*dir,vx:0,vz:0});
    const distanza=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    const foto=()=>S.allPlayers.map(p=>[p.x,p.z,p.fx,p.fz]);
    function palla(h){Object.assign(B,{state:'held',holder:h,x:h.x,y:.1,z:h.z,kind:null,target:null,shooter:null,holdTime:.2,lastTeam:t});}
    function prepara(dir,manuale=false){
      Object.assign(G,{state:'play',time:100+ ++scena*20,possT:92+scena*20,possTeam:t,autoplay:!manuale,period:1,
        clock:120,shot:20,passaggi:2,penalty:null,rigoriFinali:null});
      S.setCtrl(null);S.fight.active=false;t.dir=dir;o.dir=-dir;
      for(const team of S.teams){
        team.human=manuale&&team===t;Q.applicaSchema(team,Q.copiaSchema('arco'));E.resetDisposizioneTattica(team);
        // v1.28: ogni scena parte come il primo possesso della partita (rotazione delle chiamate e giro degli schemi azzerati)
        Object.assign(team,{contro:null,coda:[],cambio:null,schemiPossesso:null,uomo:null,uomoPossT:null,timeouts:0,rotazioneChiamate:null,giroSchemi:0,
          doubleP:null,doubleUntil:0,prossimoControllo:Infinity,schemaStato:{possT:G.possT,schema:team.schema,next:Infinity,entrata:0}});
      }
      for(const p of S.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,cut:null,act:null,charging:false,girata:null,freeThrow:false,
          pressatoUntil:0,stunUntil:0,stamina:1,mano:'D',appoggio:null,fx:dir,fz:0,rientro:null,areaT:0});
        p.scheda={...p.scheda,ruolo:p.i};
        metti(p,p.team===t?(p.isGK?24:p.team.schema.attacco[p.i-1][0]):(p.isGK?.7:20),
          p.team===t?(p.isGK?0:p.team.schema.attacco[p.i-1][1]):(p.isGK?0:p.i*.7),dir);
      }
      E.occupanteAttacco(t,1);for(const p of o.players)A.uomoDi(p);
      palla(t.players[6]);
    }
    function blocco(dir){
      prepara(dir);const e=t.players[4],bl=t.players[2],cover=t.players[5];
      metti(e,7.1,3.1,dir);metti(bl,5,1.7,dir);metti(cover,8,-3.2,dir);
      metti(t.players[3],2.9,-6.2,dir);metti(t.players[6],7.5,0,dir);palla(t.players[6]);
      const d=o.players.find(q=>!q.isGK&&A.uomoDi(q)===e);metti(d,5.8,3.1,dir);
      const prima=foto();A.startCut(e,true);
      return {e,bl,d,b:t.blocco,prima};
    }
    function preparaP(dir){
      prepara(dir,true);
      const h=t.players[6];S.setCtrl(h);palla(h);
      for(const d of o.players)if(!d.isGK){const a=A.uomoDi(d);d.x=a.x+dir*.8;d.z=a.z;}
      for(const p of [t.players[6],t.players[2]])p.s={...p.s,vel:70,pre:70,frz:70};
      return h;
    }
    function preparaPCpu(dir){
      prepara(dir);
      for(const d of o.players)if(!d.isGK){const a=A.uomoDi(d);d.x=a.x+dir*.8;d.z=a.z;}
      palla(t.players[2]);
    }
    for(const dir of [1,-1]){
      const {e,bl,d,b,prima}=blocco(dir);
      check(`blocco ${dir}: avvio senza spostamenti`,JSON.stringify(prima)===JSON.stringify(foto()));
      check(`blocco ${dir}: due compiti separati`,!!b&&b.chi===bl&&e.cut?.via&&distanza(A.attackTarget(bl),A.attackTarget(e))>=1);
      if(b?.punto){
        const fermo=A.attackTarget(bl);metti(d,3,-3,dir);
        check(`blocco ${dir}: punto fermo, non inseguimento`,distanza(fermo,A.attackTarget(bl))<1e-9);
        const primaStun=d.stunUntil;
        // Fase geometrica con entrambi arrivati: prima il bloccante era
        // ancora a un metro dal punto, proprio addosso al waypoint del tagliante.
        Object.assign(bl,{x:b.punto.x,z:b.punto.z});
        Object.assign(e,{x:b.via.x,z:b.via.z});G.time+=.1;A.aggiornaSchemi(t);
        // La scelta dell'uscita deve leggere il difensore già in chiusura sul
        // tagliante; spostarlo dopo avrebbe chiuso artificialmente la nuova uscita.
        metti(d,2.1,2.35,dir);G.time+=.7;A.aggiornaSchemi(t);
        // Il tagliante ha poi liberato la corsia: una sosta prudente non deve
        // diventare un'attesa immobile fino alla fine dell'azione.
        Object.assign(e,{x:e.cut.x,z:e.cut.z});G.time+=.21;A.aggiornaSchemi(t);
        const uscita=A.attackTarget(bl),palo=A.attackTarget(e),centro=A.attackTarget(E.centroAttacco(t));
        check(`blocco ${dir}: liberazione di due sbocchi`,distanza(uscita,b.punto)>.8&&distanza(uscita,palo)>2);
        check(`blocco ${dir}: boa lascia il corridoio`,distanza(centro,palo)>2);
        check(`blocco ${dir}: nessun difensore congelato`,d.stunUntil===primaStun);
        Object.assign(bl,{x:uscita.x,z:uscita.z});Object.assign(e,{x:palo.x,z:palo.z});
        metti(d,2.1,2.35,dir);
        check(`blocco ${dir}: uscita libera servibile`,A.destinatarioBlocco?.(B.holder)===bl,{uscita,chiusa:t.blocco?.uscitaChiusa,pronta:A.uscitaBloccoPronta?.(bl),fase:t.blocco?.fase});
        const cambia=foto();G.possTeam=o;G.possT=G.time;A.aggiornaSchemi(t);
        check(`blocco ${dir}: annullato al recupero senza riordino`,!t.blocco&&!e.cut&&JSON.stringify(cambia)===JSON.stringify(foto()));
      }else for(const n of ['punto fermo','liberazione','boa','nessuno stun','servizio','annullamento'])check(`blocco ${dir}: ${n}`,false);

      const secondo=blocco(dir);G.autoplay=false;S.setCtrl(secondo.bl);A.aggiornaSchemi(t);
      check(`blocco ${dir}: rispetto del bloccante selezionato`,!t.blocco&&S.ctrl===secondo.bl);

      prepara(dir);const h=t.players[6];metti(h,8,3,dir);palla(h);
      const occ=E.occupanteAttacco(t,5),nuovo=E.occupanteAttacco(t,3);
      E.occupaPosti(t,[[5,nuovo],[3,occ]]);metti(nuovo,6.8,-3.2,dir);
      t.schemiPossesso={possT:G.possT,n:0,ultimo:-99,dovutoDa:G.time-3};
      A.aggiornaSchemi(t);
      check(`fallback ${dir}: entra chi occupa il posto`,!!nuovo.cut&&!occ.cut);

      for(const tipo of ['A','B','C']){
        prepara(dir,true);const h=t.players[tipo==='C'?4:6],app=t.players[tipo==='B'?5:tipo==='C'?6:4];
        if(tipo==='B')h.mano=t.players[2].mano='S';
        palla(h);const prima=foto(),ok=E.chiamaEntrata(t,tipo),passa=E.passaggioChiamato(h,()=>true);
        const inizia=passa===app&&E.registraPassaggioEntrata(h,app),a=t.entrataAzione;
        check(`schema ${tipo} ${dir}: parte al servizio reale`,ok&&inizia&&JSON.stringify(prima)===JSON.stringify(foto()));
        if(!a)continue;
        // v1.65: chi taglia e l'ala che incrocia finiscono in due posti lontani e il centroboa lascia libero il corridoio
        const finali=a.sbocchi.map(q=>a.mosse.find(m=>m.p===q.p).punti.at(-1)),centro=E.targetEntrata(E.centroAttacco(t));
        check(`schema ${tipo} ${dir}: due sbocchi distinti e centroboa fuori dal corridoio`,finali.length===2&&centro&&distanza(...finali)>2&&finali.every(f=>distanza(f,centro)>1.1));
        const scarico=t.players.find(p=>!p.isGK&&p!==a.appoggio&&p!==a.entrante&&p!==a.ala);
        palla(scarico);const solo=(p,m)=>p===scarico&&m===a.entrante;
        check(`schema ${tipo} ${dir}: prima dell'incrocio non si serve`,E.destinatarioEntrata(scarico,solo)===null);
        for(const m of a.mosse)m.k=m.punti.length-1;
        check(`schema ${tipo} ${dir}: sbocco leggibile anche dopo scarico`,E.destinatarioEntrata(scarico,solo)===a.entrante&&
          E.destinatarioEntrata(scarico,()=>false)===null);
        palla(app);G.clock=2;
        check(`schema ${tipo} ${dir}: niente attesa oltre la sirena`,!E.attesaEntrata(app));
      }
      const portatoreP=preparaP(dir),primaP=foto(),offerti=C.opzioniChiamata(t).map(c=>c.id);
      // v1.28: con centroboa e ala larga al loro posto si possono chiamare anche l'uscita del centro (U) e l'incrocio delle ali (T); v1.65: B sempre
      const vecchie=ids=>ids.filter(id=>'ABCP'.includes(id));
      check(`P ${dir}: A, B, C e P, più uscita del centro e incrocio delle ali`,vecchie(offerti).length===4&&['U','T'].every(id=>offerti.includes(id)));
      const chiama=C.chiamaAttacco(t,'P'),c=E.chiamataAttuale(t),metri=c?distanza(c.m,c.punto):0;
      A.aggiornaSchemi(t);
      check(`P ${dir}: preparazione prima del taglio`,chiama&&c&&metri>3.2&&!c.p.cut&&E.targetEntrata(c.m)&&
        distanza(E.targetEntrata(c.m),c.punto)<1e-9&&distanza(E.targetEntrata(c.p),c.partenza)<1e-9);
      check(`P ${dir}: nessun salto o passaggio automatico`,JSON.stringify(primaP)===JSON.stringify(foto())&&B.holder===portatoreP&&S.ctrl===portatoreP&&
        E.passaggioChiamato(portatoreP,()=>true)===null);
      if(c){
        Object.assign(c.m,{x:c.punto.x,z:c.punto.z});const arrivati=foto();A.aggiornaSchemi(t);
        check(`P ${dir}: parte con il bloccante realmente arrivato`,!!c.p.cut&&t.blocco?.chi===c.m&&t.blocco.chiamata==='P'&&
          !t.chiamataAttacco&&B.holder===portatoreP&&S.ctrl===portatoreP&&JSON.stringify(arrivati)===JSON.stringify(foto()));
      }else check(`P ${dir}: parte con il bloccante realmente arrivato`,false);
      preparaP(dir);C.chiamaAttacco(t,'P');const controllato=t.chiamataAttacco?.m;
      if(controllato)S.setCtrl(controllato);
      check(`P ${dir}: annullabile col controllo umano`,!!controllato&&!E.chiamataAttuale(t)&&!t.players.some(p=>p.cut));
      preparaP(dir);C.chiamaAttacco(t,'P');G.time+=3.3;
      check(`P ${dir}: preparazione senza esito scade`,!E.chiamataAttuale(t)&&!t.players.some(p=>p.cut));
      preparaP(dir);C.chiamaAttacco(t,'P');G.possTeam=o;E.aggiornaEntrate(t);
      check(`P ${dir}: annullato alla perdita`,!t.chiamataAttacco&&!t.players.some(p=>p.cut));

      preparaPCpu(dir);const parteCpu=E.preparaBloccoAutomatico(t),cp=t.chiamataAttacco;
      check(`P CPU ${dir}: preparazione reale e un solo tentativo`,parteCpu&&cp?.automatica&&t.schemiPossesso?.n===1&&!cp.p.cut&&E.attesaEntrata(B.holder));
      if(cp){
        Object.assign(cp.m,{x:cp.punto.x,z:cp.punto.z});
        if(cp.copertura){const tg=E.targetEntrata(cp.copertura);Object.assign(cp.copertura,{x:tg.x,z:tg.z});}
        A.aggiornaSchemi(t);
        check(`P CPU ${dir}: avvio contato una volta`,t.blocco?.chiamata==='P'&&t.schemiPossesso.n===1);
        t.blocco=null;for(const p of t.players)p.cut=null;G.time+=8;
        check(`P CPU ${dir}: non ripete lo stesso schema`,!E.preparaBloccoAutomatico(t));
        // Se il punto ha fatto il blocco, è ancora avanzato: il secondo
        // schema parte dal mezzo senza ricollocare istantaneamente il punto.
        const atteso=cp.m.i===6?'C':'A';palla(E.occupanteAttacco(t,atteso==='C'?4:6));
        const appoggio=E.preparaEntrata(B.holder,()=>true);
        if(appoggio)E.registraPassaggioEntrata(B.holder,appoggio);
        check(`P CPU ${dir}: secondo tentativo differente`,t.entrataAzione?.tipo===atteso&&t.schemiPossesso.n===2);
        t.entrataAzione=null;for(const p of t.players)p.cut=null;G.time+=8;
        check(`P CPU ${dir}: massimo due tentativi`,!E.preparaBloccoAutomatico(t)&&t.schemiPossesso.n===2);
      }else for(const n of ['avvio','non ripete','secondo diverso','massimo due'])check(`P CPU ${dir}: ${n}`,false);
      for(const causa of ['presto','un-passaggio','poco-tempo','poco-periodo','in-volo','zona']){
        preparaPCpu(dir);
        if(causa==='presto')G.possT=G.time-1;
        if(causa==='un-passaggio')G.passaggi=1;
        if(causa==='poco-tempo')G.shot=8;
        if(causa==='poco-periodo')G.clock=8;
        if(causa==='in-volo'){B.state='flight';B.holder=null;}
        if(causa==='zona')o.defPlay=1;
        check(`P CPU ${dir}: rispetta ${causa}`,!E.preparaBloccoAutomatico(t)&&!t.chiamataAttacco&&!t.players.some(p=>p.cut));
      }
    }
    window.__schemiV094={S,E,C,U,preparaP};
    return out;
  });
  // Stessa barra touch: v1.28 al massimo tre bottoni alla volta, anche quando B è tecnicamente adatta (prima quattro).
  // Verifica geometria DOM e input reali senza acquisizioni GPU superflue.
  for(const [width,height] of [[667,375],[844,390]])for(const safe of [0,47]){
    await page.setViewportSize({width,height});
    const layout=await page.evaluate(({width,height,safe})=>{
      const {S,U,preparaP}=window.__schemiV094;preparaP(1);
      S.teams[0].players[6].mano=S.teams[0].players[2].mano='S';
      document.body.classList.add('gioco','touch');
      for(const n of ['--sl','--sr'])document.documentElement.style.setProperty(n,safe+'px');
      document.documentElement.style.setProperty('--sb','12px');
      const cambi=document.getElementById('tCambi');cambi.dataset.stato='corso';U.updateHUD();cambi.dataset.stato='corso';U.updateHUD();
      const rect=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,r:b.right,b:b.bottom,w:b.width,h:b.height};};
      const barra=document.getElementById('chiamateAttacco'),bottoni=[...barra.querySelectorAll('button')].map(rect);
      const comandi=[document.getElementById('joy'),...document.querySelectorAll('.tb'),cambi].filter(e=>getComputedStyle(e).display!=='none').map(rect);
      const overlap=(a,b)=>a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y;
      return{width,height,safe,bottoni,ok:!barra.hidden&&bottoni.length===3&&bottoni.every(b=>b.w>=44&&b.h>=44&&b.x>=safe-.1&&
        b.r<=width-safe+.1&&b.y>=0&&b.b<=height-12+.1&&!comandi.some(c=>overlap(b,c)))};
    },{width,height,safe});
    r.push({nome:`P layout ${width} safe${safe}`,ok:layout.ok,...layout});
  }
  // v1.65: il blocco non è più fra i tre bottoni a rotazione; resta sui tasti 4, R e 5. Il dito raggiunge il primo dei tre.
  await page.evaluate(()=>{const {U,preparaP}=window.__schemiV094;preparaP(1);U.updateHUD();});
  assert.equal(await page.locator('[data-chiamata="P"]').count(),0,'il blocco non occupa un bottone');
  const primo=page.locator('#chiamateAttacco [data-chiamata]').first(),bottone=await primo.boundingBox(),scelta=await primo.getAttribute('data-chiamata');
  assert.ok(bottone&&await page.evaluate(({x,y,scelta})=>!!document.elementFromPoint(x,y)?.closest(`[data-chiamata="${scelta}"]`),
    {x:bottone.x+bottone.width/2,y:bottone.y+bottone.height/2,scelta}),'il dito deve raggiungere lo schema nella partita, senza il menu sopra');
  await page.touchscreen.tap(bottone.x+bottone.width/2,bottone.y+bottone.height/2);
  r.push(await page.evaluate(scelta=>{const {S,E}=window.__schemiV094,t=S.teams[0];return{nome:'schema chiamato con il tocco reale: '+scelta,ok:(E.chiamataAttuale(t)?.tipo||t.entrataAzione?.chiamata)===scelta&&
    S.ball.holder===t.players[6]&&S.ctrl===S.ball.holder&&document.getElementById('chiamateAttacco').hidden};},scelta));
  for(const key of ['r','5']){
    await page.evaluate(()=>{const {U,preparaP}=window.__schemiV094;preparaP(1);U.updateHUD();});
    await page.keyboard.press(key);
    r.push(await page.evaluate(key=>{const {S,E}=window.__schemiV094;return{nome:'P scorciatoia '+key,ok:E.chiamataAttuale(S.teams[0])?.tipo==='P'&&S.ball.holder===S.ctrl};},key));
  }
  if(arg('misure')){const dest=path.resolve(arg('misure'));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify({casi:r,errori},null,2)+'\n');}
  for(const p of r)console.log(`${p.ok?'PASS':'FAIL'} ${p.nome}`);
  assert.equal(errori.length,0,errori.join('\n'));
  assert.equal(r.filter(p=>!p.ok).length,0,`${r.filter(p=>!p.ok).length}/${r.length} casi falliti`);
  console.log(`Schemi v0.94: ${r.length}/${r.length}, errori browser 0`);
}finally{await browser?.close();await server.close();}
