// v1.28 (Ale: «bisogna aumentare il numero di schemi a uomini pari ... vanno messi a disposizione a rotazione»; scelti da Ale
// «Uscita del centro» e «Taglio dell'ala», «3 alla volta, di quelli che si possono chiamare in quel momento», «Sì, anche il computer»).
// 1. Rotazione: al massimo tre chiamate per possesso, le stesse per tutto il possesso, al possesso dopo prima quelle non mostrate;
//    i tasti Q W E chiamano le tre mostrate nell'ordine. v1.65: sette schemi contro il pressing (il blocco P resta sul quarto tasto).
// 2. Uscita del centro chiamata con il tocco: dalla v1.65 il centroboa esce dalla parte dell'ala lontana dalla palla e i due si
//    incrociano, chi ha la palla la tiene. 3. Incrocio delle ali (prima «Taglio dell'ala»): le due ali si scambiano il lato.
// 4. Computer contro il pressing: giro solito → uscita del centro → incrocio delle ali → incrocio 1-2 → giostra; contro la zona niente.
// Uso: node tests/schemi-parita-v128.mjs (server dei sorgenti, come chiamate-attacco)
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const casi=[],errori=[];
const check=(nome,ok,misure={})=>{casi.push({nome,ok:!!ok,...misure});console.log(`${ok?'PASS':'FAIL'} ${nome}${Object.keys(misure).length?' '+JSON.stringify(misure):''}`);};
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.__rnd=()=>.5;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  await page.evaluate(async()=>{
    const nomi=['stato','partita','ia','entrate','tiri','schemi','regole','input','replay','chiamate-attacco','hud'];
    const [S,P,A,E,T,Q,R,I,V,C,U]=await Promise.all(nomi.map(n=>import('/src/'+n+'.js')));
    const [vista,scena]=await Promise.all([import('/src/grafica/render.js'),import('/src/grafica/scena.js')]);
    document.getElementById('goBtn').click();
    document.body.classList.add('gioco');
    scena.renderer.render=()=>{};
    let numero=0;
    const put=(p,d,z,dir)=>Object.assign(p,{x:(12.5-d)*dir,z:z*dir,vx:0,vz:0});
    // Attacco schierato sui posti dell'«Arco», difensori a 0,8 m dal loro uomo verso la porta; palla al mezzo sinistro (indice 5)
    // o a quello indicato. Ogni scena è un possesso nuovo; la memoria della rotazione resta, salvo nuova=true.
    const setup=({dir=1,portatore=5,umano=true,difesa=2,nuova=false}={})=>{
      I.resetInput();V.interrompiReplay();const G=S.game,B=S.ball,[t,o]=S.teams;
      Object.assign(G,{state:'play',time:300+(++numero)*30,possT:292+numero*30,passaggi:2,possTeam:t,shot:20,clock:180,period:1,
        autoplay:false,penalty:null,rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,after:null,scattando:false});
      t.dir=dir;o.dir=-dir;t.human=umano;o.human=false;S.setCtrl(null);S.fight.active=false;
      for(const team of S.teams){
        Q.applicaSchema(team,Q.copiaSchema('arco'));E.resetDisposizioneTattica(team);
        Object.assign(team,{coda:[],cambio:null,prossimoControllo:Infinity,contro:null,timeouts:0,fugaFino:0,postiT:-1,postiAssegnati:null,
          schemiPossesso:null,uomo:null,uomoPossT:null,schemaStato:{possT:G.possT,schema:team.schema,next:Infinity,entrata:0}});
        if(nuova)Object.assign(team,{rotazioneChiamate:null,giroSchemi:0});
        // v2.12: lo scivolamento di fianco viene prima degli schemi e li fa aspettare 0,9 s; qui si guarda la rotazione degli schemi con una sola chiamata,
        // quindi in queste scene ha già avuto il suo momento (una volta per azione; la sua prova è scivolo-fianco)
        Object.assign(team,{scivolo:null,scivoloNota:{possT:G.possT,vuole:false,fino:0,poi:0}});
      }
      o.defPlay=difesa;
      for(const p of S.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,girata:null,oriz:0,stamina:1,
          pressatoUntil:0,pressatoDa:null,stunUntil:0,tackleCD:99,colpi:[],areaT:0,freeThrow:false,turnedUntil:0,fakeUntil:0,
          ricevutoInEntrata:false,ricevutoPassaggio:false,alVolo:false,shootNext:false,decideT:99,reazioneT:99,appoggio:null,
          mano:'D',fx:p.team.dir,fz:0,perno:false,scivolaAI:false,lunge:0,rientro:null});
        p.s={...p.s,vel:80,pre:80,frz:80,pas:90,vis:90,dif:75,dis:99};p.st=window.__pallanuoto.prova.valoriMotore(p.s);
        p.scheda={...p.scheda,ruolo:p.i};
        delete p.ballW;delete p.ballVistaW;
      }
      for(const p of t.players)put(p,...(p.isGK?[24.3,0]:t.schema.attacco[p.i-1]),dir);
      put(o.players[0],.7,0,dir);
      E.occupanteAttacco(t,1);
      for(const d of o.players)if(!d.isGK){const a=A.uomoDi(d);d.x=a.x+dir*.8;d.z=a.z;}
      const h=t.players[portatore];
      R.giveBall(h);B.holdTime=.4;B.x=h.x;B.z=h.z;if(umano)S.setCtrl(h);
      for(const p of S.allPlayers){const a=A.uomoDi(p);p.lagX=a.x;p.lagZ=a.z;}
      vista.render(1/60,G.time*1000);U.updateHUD();
      return {t,o,h,G,B};
    };
    const step=()=>{P.update(1/60);V.interrompiReplay();vista.render(1/60,S.game.time*1000);U.updateHUD();};
    window.__sp={S,P,A,E,T,R,C,U,setup,step};
  });

  // 1. ROTAZIONE (scena con otto chiamate possibili, sette a rotazione)
  const rot=await page.evaluate(()=>{
    const {C,R,setup}=window.__sp,out={possesso:[]};
    for(let k=0;k<3;k++){
      const {t}=setup({portatore:6,nuova:k===0});
      const possibili=C.opzioniChiamata(t).map(c=>c.id),offerta=C.offertaChiamate(t).map(c=>c.id),ancora=C.offertaChiamate(t).map(c=>c.id);
      const bottoni=[...document.querySelectorAll('#chiamateAttacco [data-chiamata]')].map(b=>b.dataset.chiamata);
      out.possesso.push({possibili,offerta,ancora,bottoni});
    }
    // Q W E (callPlay 0-2) chiamano le tre mostrate nell'ordine
    out.tasti=[];
    for(const i of [0,1,2]){
      const {t}=setup({portatore:6});const mostrate=C.offertaChiamate(t).map(c=>c.id);
      R.callPlay(i);
      out.tasti.push({mostrate,i,chiamata:t.chiamataAttacco?.tipo||t.entrataAzione?.chiamata||null});
    }
    return out;
  });
  const [p1,p2,p3]=rot.possesso;
  const TUTTE=['A','B','C','G','I','T','U'];
  check('rotazione: tutte le chiamate possibili nella scena, «taglia e torna» no contro il pressing',JSON.stringify([...p1.possibili].sort())===JSON.stringify([...TUTTE,'P'].sort()),{possibili:p1.possibili});
  check('rotazione: tre alla volta, gli stessi bottoni sullo schermo',rot.possesso.every(p=>p.offerta.length===3&&
    JSON.stringify(p.offerta)===JSON.stringify(p.ancora)&&JSON.stringify(p.bottoni)===JSON.stringify(p.offerta)),{offerte:rot.possesso.map(p=>p.offerta)});
  check('rotazione: al possesso dopo solo quelle non ancora mostrate',p2.offerta.every(id=>!p1.offerta.includes(id)),{primo:p1.offerta,secondo:p2.offerta});
  check('rotazione: in tre possessi si vedono tutte e sette',[...new Set(rot.possesso.flatMap(p=>p.offerta))].sort().join()===TUTTE.join(),{terzo:p3.offerta});
  check('tasti Q W E: le tre chiamate mostrate, nell’ordine',rot.tasti.every(k=>k.chiamata===k.mostrate[k.i]),{tasti:rot.tasti});

  // 2-3. USCITA DEL CENTRO e TAGLIO DELL'ALA chiamati con il tocco, entrambi i versi
  for(const tipo of ['U','T'])for(const dir of [1,-1]){
    await page.evaluate(({dir,tipo})=>{
      const {C,setup}=window.__sp;let s=setup({dir,nuova:true});
      // la rotazione mostra prima le chiamate di sempre: entro quattro possessi compare quella cercata
      for(let k=0;k<3&&!C.offertaChiamate(s.t).some(c=>c.id===tipo);k++)s=setup({dir});
      window.__scenaSP=s;
    },{dir,tipo});
    const visibile=await page.locator(`[data-chiamata="${tipo}"]`).count();
    if(!visibile){check(`${tipo} ${dir}: bottone mostrato`,false);continue;}
    await page.locator(`[data-chiamata="${tipo}"]`).dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true});
    const r=await page.evaluate(tipo=>{
      const {S,E,C,step}=window.__sp,{t,h,G,B}=window.__scenaSP,gx=S.goalX(t),dir=t.dir;
      const a=t.entrataAzione,out={partito:!!a&&a.tipo===tipo&&a.chiamata===tipo,nascoste:document.getElementById('chiamateAttacco').hidden,
        hint:C.etichettaChiamata(t),tieneLaPalla:true,minDistanza:99,maxProfondita:0};
      if(!a)return out;
      const e=a.entrante,c=E.centroAttacco(t),altra=E.occupanteAttacco(t,a.side>0?3:2),con=tipo==='U'?c:altra,side=a.side,prof=p=>(gx-p.x)*dir,lato=p=>p.z*dir;
      Object.assign(out,{entranteAla:e===E.occupanteAttacco(t,side>0?2:3),latoDebole:Math.sign(lato(h))===-side,uscente:a.uscente===c});
      a.letta=false;let arrivo=null,incrocio=false,altroLato=-9;const prima=Math.sign((lato(e)-lato(con))*side);
      for(let f=0;f<300;f++){
        step();
        if(B.holder!==h||S.ctrl!==h)out.tieneLaPalla=false;
        out.minDistanza=Math.min(out.minDistanza,Math.hypot(e.x-con.x,e.z-con.z));
        if(Math.sign((lato(e)-lato(con))*side)===-prima)incrocio=true;
        altroLato=Math.max(altroLato,lato(con)*side);
        if(!arrivo&&(tipo==='U'?Math.hypot(prof(e)-2.7,lato(e))<0.9:lato(e)*-side>1.6))
          arrivo={f,altro:[+prof(con).toFixed(2),+lato(con).toFixed(2)],destinatario:E.destinatarioEntrata(h,()=>true)===e};
      }
      Object.assign(out,{arrivo,incrocio,altroLato:+altroLato.toFixed(2),posti:E.occupanteAttacco(t,1)===c&&E.occupanteAttacco(t,side>0?2:3)===e,side,stato:G.state});
      return out;
    },tipo);
    const nome=`${tipo==='U'?'uscita del centro':'incrocio delle ali'} ${dir}`;
    check(`${nome}: parte subito al tocco, bottoni nascosti`,r.partito&&r.nascoste&&r.hint===`${tipo==='U'?'Uscita centro':'Incrocio 1-5'} · in azione`,{hint:r.hint});
    check(`${nome}: entra l’ala del lato debole`,r.entranteAla&&r.latoDebole&&(tipo==='T'||r.uscente));
    check(`${nome}: chi ha la palla la tiene, nessun passaggio automatico`,r.tieneLaPalla);
    check(`${nome}: arriva`,!!r.arrivo&&r.arrivo.f<270,{arrivo:r.arrivo});
    check(`${nome}: i due si incrociano senza attraversarsi`,r.incrocio&&r.minDistanza>0.6&&r.minDistanza<2,{min:+r.minDistanza.toFixed(2)});
    check(`${nome}: l’altro finisce dalla parte opposta`,r.altroLato>(tipo==='U'?3:1.6),{altro:r.altroLato});
    check(`${nome}: chi entra è lo sbocco del passaggio`,!!r.arrivo?.destinatario);
    check(`${nome}: i posti restano quelli di prima`,r.posti);
  }

  // 4. COMPUTER: giro solito → uscita del centro → incrocio delle ali → incrocio 1-2 → giostra contro il pressing; niente contro la zona. L'uscita del centro il
  // computer la fa con il centroboa anticipato (il marcatore tra lui e la palla); con il marcatore dietro, no.
  const cpu=await page.evaluate(()=>{
    const {A,E,S,setup}=window.__sp,out=[];
    const anticipa=t=>{const c=E.centroAttacco(t),d=S.other(t).players.find(q=>!q.isGK&&A.uomoDi(q)===c),h=S.ball.holder;
      const l=Math.hypot(h.x-c.x,h.z-c.z);Object.assign(d,{x:c.x+(h.x-c.x)/l*.8,z:c.z+(h.z-c.z)/l*.8,lagX:c.x,lagZ:c.z});};
    for(const dir of [1,-1]){
      setup({dir,umano:false,nuova:true});
      for(let k=0;k<6;k++){
        const {t}=setup({dir,umano:false,portatore:5});
        const giro=t.giroSchemi||0;if(giro%5===1)anticipa(t);A.aggiornaSchemi(t);
        const a=t.entrataAzione,tipo=a?.tipo||null;
        // il possesso «solito» lo apre il taglio con il passaggio (qui segnato a mano): il giro avanza
        if(!a?.mosse)E.segnaSchema(t,'A');
        out.push({dir,k,giro,tipo,uscente:a?.uscente===E.occupanteAttacco(t,1)});
      }
      {const {t}=setup({dir,umano:false,difesa:1});t.giroSchemi=1;anticipa(t);A.aggiornaSchemi(t);
        out.push({dir,zona:true,tipo:t.entrataAzione?.tipo||null});}
      {const {t}=setup({dir,umano:false,nuova:true});t.giroSchemi=1;A.aggiornaSchemi(t);
        out.push({dir,dietro:true,tipo:t.entrataAzione?.tipo||null,giro:t.giroSchemi});}
    }
    return out;
  });
  for(const dir of [1,-1]){
    const r=cpu.filter(c=>c.dir===dir&&!c.zona&&!c.dietro).map(c=>c.tipo);
    check(`computer ${dir}: giro solito, uscita del centro, incrocio delle ali, incrocio 1-2, giostra, solito`,r.slice(1,5).join('')==='UTIG'&&![r[0],r[5]].some(t=>'UTIG'.includes(t||'-'))&&
      cpu.find(c=>c.dir===dir&&c.k===1)?.uscente,{giro:r});
    check(`computer ${dir}: contro la zona nessuno schema nuovo`,cpu.find(c=>c.dir===dir&&c.zona).tipo===null);
    const d=cpu.find(c=>c.dir===dir&&c.dietro);
    check(`computer ${dir}: con il centroboa marcato da dietro niente uscita del centro`,d.tipo!=='U',d);
  }
  check('nessun errore nella pagina',!errori.length,errori.length?{errori:errori.slice(0,3)}:{});
}finally{
  await browser.close();await server.close();
}
const falliti=casi.filter(c=>!c.ok);
assert.equal(falliti.length,0,`${falliti.length}/${casi.length} casi falliti: ${falliti.map(c=>c.nome).join('; ')}`);
console.log(`PASS schemi in parità v1.28: ${casi.length} casi (tre chiamate a rotazione, uscita del centro, incrocio delle ali, giro del computer)`);
