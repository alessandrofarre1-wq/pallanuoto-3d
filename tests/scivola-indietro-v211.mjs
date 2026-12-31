// v2.11, scivolamento all'indietro con la palla protetta (video del 26/12). Ale: «questo movimento viene utilizzato per smarcarsi per effettuare un passaggio
// senza il pressing dell'avversario, in modo da avere più visuale». Gioco vero: chi ha la palla sul perimetro con chi lo marca davanti a un braccio scivola
// via da lui di circa un metro in circa un secondo, rivolto a lui, la palla a braccio teso dalla parte lontana; poi torna dritto sopra le anche e passa.
// Si controlla: QUANDO lo fa e quando no (portiere, centroboa, tiro libero, controfuga, uomo in più o in meno, azione agli sgoccioli, senza acqua dietro,
// chi è comandato da Ale, sfide); COME (quanta acqua, in quanto, chi marca lo segue e non viene mai fermato, niente passaggio prima di essere tornato dritto,
// la palla è più difficile da rubare); il DISEGNO con i numeri (palla lontana e mai sott'acqua, mano sotto la palla, testa dritta, ginocchia e piedi
// sott'acqua, nessuno scatto da un fotogramma all'altro, distanza dal corpo di chi marca) e che il disegno non cambi il gioco: la stessa scena rifatta in una
// pagina nuova con il disegno spento dà gli stessi numeri del gioco, fotogramma per fotogramma. Uso: npm run scivola-indietro [-- --no-build] [--porta=4443]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],porta=+(process.argv.find(a=>a.startsWith('--porta='))?.slice(8)||0);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:!!porta,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// una pagina nuova per ogni giro: stesso caso, stesso inizio. «nascosto» = la stessa scena con il disegno dello scivolamento spento (solo la prima corsa)
async function giro(nascosto){
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(500000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__seme=v=>{seed=v;};
    window.__ritmo=1;let now=0;performance.now=()=>now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{now+=1000/60;window.__raf(now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async nascosto=>{
    const H=window.__pallanuoto,G=H.game,B=H.ball,R=H.regole;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();for(const t of H.teams)t.human=false;G.autoplay=true;
    for(let i=0;i<240;i++)window.__passo();
    const S=await import('/src/scivola-indietro.js'),{INDIETRO:I,FINE_AZIONE}=await import('/src/taratura.js'),Sx=await import('/src/statistiche.js'),St=await import('/src/stato.js');
    const {centroAttacco}=await import('/src/entrate.js'),{HW}=await import('/src/costanti.js'),{update}=await import('/src/partita.js'),{render}=await import('/src/grafica/render.js');
    const [A,D]=H.teams,d=A.dir,gx=12.5*d,V3=H.allPlayers[0].mesh.g.position.constructor,Q4=H.allPlayers[0].mesh.g.quaternion.constructor,w=o=>o.getWorldPosition(new V3()),dt=1/60;
    let c,q,m,inScena,ora=G.time*1000;
    // un passo del gioco e poi il disegno, come il ciclo di main.js; «nascosto» spegne solo il disegno dello scivolamento
    const passo=()=>{ update(dt);ora+=1000*dt;const s=c.scivoloDietro;if(nascosto){c.scivoloDietro=null;c.scivoloV=null;}render(dt,ora);c.scivoloDietro=s; };
    // tutti lontani: chi ha la palla a 7 m dalla porta, chi lo marca a 0,9 m dalla parte della porta, un compagno libero di fianco
    function scena(o={}){
      St.setCtrl(null);H.replay.interrompiReplay();Object.assign(G,{penalty:null,after:null,state:'play',possTeam:A,shot:25,clock:200,sfida:null,fermoFallo:null,rimessaLaterale:null});
      G.possT=G.time-20;H.fight.active=false;A.contro=D.contro=null;
      // v2.77: qui chi ha la palla sta fermo a 7 m al centro, sul posto di un compagno parcheggiato a bordo vasca: i posti restano quelli di partenza
      // (se no dopo 1,2 s se lo prenderebbe, `postoPreso`, e da lì partirebbe uno schema)
      A.postoPreso={chi:null,posto:0,da:0,dopo:Infinity};
      for(const p of H.allPlayers){Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,turnedUntil:0,stunUntil:0,tackleCD:9,colpi:[],excluded:false,uscendo:false,freeThrow:false,
        pressatoUntil:0,oriz:0,vx:0,vz:0,stamina:1,scivoloDietro:null,scivoloV:null});p.J=null;p.giuntiVista=null;}
      c=o.chi==='boa'?centroAttacco(A):o.chi==='portiere'?A.players[0]:A.players[4];q=D.players[5];m=c===A.players[5]?A.players[4]:A.players[5];c.mano=o.mancino?'S':'D';
      const prof=o.prof||7,cz=o.cz??1.5,[qa,qb]=o.dq||[.9,.25*(o.verso||1)],ql=Math.hypot(qa,qb);inScena=new Set([D.players[0],c,q,m]);
      const metti=(p,x,z,fx,fz)=>Object.assign(p,{x,z,fx,fz,oriz:0,vx:0,vz:0,target:null});
      const posti=()=>{ metti(c,gx-d*prof,cz,d*qa/ql,qb/ql);metti(q,c.x+d*qa,cz+qb,-d*qa/ql,-qb/ql);metti(m,gx-d*(prof+.5),cz-5.1,d,0);
 };
      const via=()=>{ let i=0;for(const p of H.allPlayers)if(!inScena.has(p)){p.x=-d*(4+(i%6)*1.4);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;p.cut=null;i++;} };
      posti();R.giveBall(c);
      for(let i=0;i<50;i++){ via();posti();G.shot=25;for(const p of inScena){p.decideT=9;p.reazioneT=9;p.tackleCD=9;p.colpi=[];}B.holdTime=.2;if(G.state!=='play')G.state='play';passo();H.replay.interrompiReplay(); }
      via();B.holdTime=I.attesa+.2;const az=Sx.azioneAperta();if(az){az.tipo='parita';az.t0=G.time-20;}
      for(const p of inScena){p.decideT=0;p.reazioneT=0;}
      return via;
    }
    // il computer tira a sorte (INDIETRO.computer): si riprova da capo finché parte
    const tenta=(n=80)=>{ for(let i=0;i<n;i++){c.scivoloDietro=null;c.stamina=1;const s=S.provaScivolo(c);if(s)return s;}return null; };
    const punti=p=>{ const O=p.mesh.corpo.ossa;return {testa:w(O.testa),bacino:w(O.bacino),spD:w(O.bracD),spS:w(O.bracS),gomD:w(O.avamD),gomS:w(O.avamS),manD:w(O.manoD),manS:w(O.manoS),
      ancD:w(O.cosciaD),ancS:w(O.cosciaS),ginD:w(O.gambaD),ginS:w(O.gambaS),pieD:w(O.piedeD),pieS:w(O.piedeS)}; };
    // LA CORSA: parte lo scivolamento e il gioco va avanti da solo per 3,2 s
    function corsa(o={}){
      const via=scena(o);window.__seme(31);
      const s=o.senza?null:tenta();if(!o.senza&&!s)return {parte:false};
      if(o.senza)c.scivoloDietro={no:true,finito:true,possT:G.possT,inizio:G.time-B.holdTime,t0:-99,da:q};
      const sf=c.mano==='S'?'S':'D',sl=sf==='S'?'D':'S',ux=s?s.ux:-d,uz=s?s.uz:0,x0=c.x,z0=c.z,qx0=q.x,qz0=q.z,t0=G.time,sep0=Math.hypot(q.x-c.x,q.z-c.z);
      const su=new V3(0,1,0),testa=c.mesh.corpo.ossa.testa,dritta=su.clone().applyQuaternion(testa.getWorldQuaternion(new Q4()).invert());
      const gioco=[],traccia=[],e={parte:true,ux,uz,sep0,fronte:9,velMax:0,stordito:false,gesto:null,gestoT:null,gestoF:-1,palla:null,finito:false,restoVista:false,fineT:null,metri:null,
        lontana:9,pallaY:[9,-9],manoSotto:-9,testaY:[9,-9],testaStorta:0,busto:9,liberaVerso:9,liberaY:-9,ginocchia:-9,piedi:-9,vicino:9,vicinoMani:9,pallaDif:9,cosce:0,cosceFuori:0,pieno:0,sepFine:null,sepDritto:null,difensore:0,arriva:null};
      let prima=null;
      for(let f=0;f<192;f++){
        via();if(G.state!=='play'&&B.holder===c)G.state='play';for(const p of inScena){p.tackleCD=9;p.colpi=[];}
        passo();
        const sd=c.scivoloDietro,fase=S.faseScivolo(c),gesto=c.act&&!c.act.done?c.act.kind:null,P=punti(c),Pq=punti(q),bv=c.ballVistaW,v=c.scivoloV,sep=Math.hypot(q.x-c.x,q.z-c.z);
        gioco.push([c.x,c.z,c.fx,c.fz,q.x,q.z,B.x,B.y,B.z,...(c.ballW||[0,0,0]),B.holder===c?1:0,gesto?1:0]);
        if(sd&&sd.fineT!==null&&e.fineT===null){e.fineT=sd.fineT-t0;e.metri=sd.metri;e.sepFine=sep;e.difensore=Math.hypot(q.x-qx0,q.z-qz0);}
        if(e.fineT!==null&&e.sepDritto===null&&G.time-t0>=e.fineT+I.torna)e.sepDritto=sep;
        if(q.stunUntil>G.time)e.stordito=true;
        if(gesto&&e.gesto===null){e.gesto=gesto;e.gestoT=G.time-t0;e.gestoF=f;e.finito=!!sd?.finito;}
        if(e.gesto===null&&B.holder===c){
          if(fase==='scivola'){ const l=Math.hypot(q.x-c.x,q.z-c.z);e.fronte=Math.min(e.fronte,(c.fx*(q.x-c.x)+c.fz*(q.z-c.z))/l);if(prima)e.velMax=Math.max(e.velMax,Math.hypot(c.x-prima[0],c.z-prima[1])/dt); }
          const mano=P['man'+sf],libera=P['man'+sl],sx=(P.spD.x+P.spS.x)/2,sz=(P.spD.z+P.spS.z)/2;
          e.ginocchia=Math.max(e.ginocchia,P.ginD.y,P.ginS.y);e.piedi=Math.max(e.piedi,P.pieD.y,P.pieS.y);
          // vicino a chi marca: da quando lo scivolamento disegnato conta più della posa di prima (lì la mano libera già lo tocca: è la palla protetta di sempre)
          if(v&&v.b>=.5)for(const [na,a] of [['ginocchio',P.ginD],['ginocchio',P.ginS],['piede',P.pieD],['piede',P.pieS],['mano libera',libera],['gomito libero',P['gom'+sl]]])for(const [nb,b] of Object.entries(Pq)){ const l=a.distanceTo(b),k=/^(man|gom)/.test(nb)?'vicinoMani':'vicino';if(l<e[k]){e[k]=l;e[k+'Chi']=`${na} e ${nb} al fotogramma ${f}`;} }
          if(bv)for(const b of [Pq.testa,Pq.manD,Pq.manS])e.pallaDif=Math.min(e.pallaDif,Math.hypot(bv[0]-b.x,bv[1]-b.y,bv[2]-b.z));
          const cD=P.ginD.clone().sub(P.ancD).normalize(),cS=P.ginS.clone().sub(P.ancS).normalize();{ const ang=Math.acos(Math.max(-1,Math.min(1,cD.dot(cS))))*180/Math.PI,k=v&&v.b>=.5?'cosce':'cosceFuori';if(ang>e[k]){e[k]=ang;e[k+'F']=f;} }
          if(v&&v.a>0)e.testaStorta=Math.max(e.testaStorta,Math.acos(Math.min(1,dritta.clone().applyQuaternion(testa.getWorldQuaternion(new Q4())).dot(su)))*180/Math.PI);
          e.testaY=[Math.min(e.testaY[0],P.testa.y),Math.max(e.testaY[1],P.testa.y)];
          // a scivolamento pieno: la palla lontana, sull'acqua, la mano sotto; il busto inclinato via da chi marca; il braccio libero in mezzo, sott'acqua
          if(v&&v.b>=.95&&bv){ e.pieno++;e.lontana=Math.min(e.lontana,(bv[0]-c.x)*ux+(bv[2]-c.z)*uz);e.pallaY=[Math.min(e.pallaY[0],bv[1]),Math.max(e.pallaY[1],bv[1])];
            e.manoSotto=Math.max(e.manoSotto,mano.y-bv[1]);e.busto=Math.min(e.busto,(sx-P.bacino.x)*ux+(sz-P.bacino.z)*uz);
            e.liberaVerso=Math.min(e.liberaVerso,-((libera.x-sx)*ux+(libera.z-sz)*uz));e.liberaY=Math.max(e.liberaY,libera.y); }
        }
        const rel=p=>[p.x-c.x,p.y,p.z-c.z];
        traccia.push({testa:rel(P.testa),bacino:rel(P.bacino),gomiti:[rel(P.gomD),rel(P.gomS)],mani:[rel(P.manD),rel(P.manS)],ginocchia:[rel(P.ginD),rel(P.ginS)],piedi:[rel(P.pieD),rel(P.pieS)],
          palla:bv&&B.holder===c?[[bv[0]-c.x,bv[1],bv[2]-c.z]]:[]});
        if(B.holder&&B.holder!==c&&B.holder.team===A&&e.arriva===null)e.arriva=B.holder===m?'compagno':B.holder===centroAttacco(A)?'centroboa':'altro';
        if(B.holder&&B.holder.team!==A&&e.palla===null)e.palla='persa';
        prima=[c.x,c.z];
      }
      e.restoVista=!!c.scivoloV;e.finitoDopo=!!c.scivoloDietro?.finito;e.dietro=(c.x-x0)*ux+(c.z-z0)*uz;
      // scatti: di quanto cambia in un fotogramma lo spostamento di ogni punto rispetto al giocatore (cm); prima del passaggio e nei 4 fotogrammi in cui parte
      const scatti=(da,a)=>{ const r={};for(const k of ['testa','bacino','gomiti','mani','ginocchia','piedi','palla']){ let mx=0,vel=0;
        for(let i=Math.max(2,da);i<Math.min(traccia.length,a);i++){ const L=k==='testa'||k==='bacino'?[[traccia[i-2][k],traccia[i-1][k],traccia[i][k]]]:traccia[i][k].map((p,j)=>[traccia[i-2][k][j],traccia[i-1][k][j],p]);
          for(const [z,y,x] of L){ if(!x||!y||!z)continue;mx=Math.max(mx,Math.hypot(x[0]-2*y[0]+z[0],x[1]-2*y[1]+z[1],x[2]-2*y[2]+z[2]));vel=Math.max(vel,Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])); } }
        r[k]=[+(mx*100).toFixed(1),+(vel*100).toFixed(1)]; }return r; };
      const gf=e.gestoF<0?traccia.length:e.gestoF;e.scatti=scatti(0,gf);e.scattiPassaggio=e.gestoF<0?null:scatti(gf,gf+4);
      return {...e,gioco};
    }
    const esito={corsa:corsa({})};
    if(nascosto)return esito;
    Object.assign(esito,{mancino:corsa({mancino:true}),altroLato:corsa({verso:-1}),senza:corsa({senza:true})});
    for(const k of ['mancino','altroLato','senza'])delete esito[k].gioco;
    // QUANDO: la stessa scena con una cosa cambiata; «può» = il gioco lo permette, «parte» = provando 80 volte parte almeno una volta
    const casi={},caso=(nome,o,poi)=>{ scena(o);poi?.();casi[nome]={puo:!!S.puoScivolare(c),parte:!!tenta()}; },limite=FINE_AZIONE.secondi+I.durata+I.torna;
    caso('base',{});caso('mancino',{mancino:true});caso('marcatore dall’altra parte',{verso:-1});caso('azione con il tempo giusto',{},()=>{G.shot=limite+.3;});
    caso('portiere',{chi:'portiere'});caso('centroboa',{chi:'boa'});caso('tiro libero',{},()=>{c.freeThrow=true;});
    caso('ripartenza',{},()=>{A.contro={t0:G.time,fino:G.time+20,schema:'base'};});caso('azione di controfuga',{},()=>{Sx.azioneAperta().tipo='controfuga';});
    caso('uomo in più',{},()=>{D.players[3].excluded=true;});caso('uomo in meno',{},()=>{A.players[3].excluded=true;});
    caso('azione agli sgoccioli',{},()=>{G.shot=limite-.05;});caso('tempo agli sgoccioli',{},()=>{G.clock=limite-.05;});
    caso('marcatore dietro',{dq:[-.9,0]});caso('marcatore lontano',{dq:[I.vicino+.2,0]});caso('marcatore addosso',{dq:[I.addosso-.1,0]});
    caso('di spalle a chi lo marca',{},()=>{c.fx=-d;c.fz=0;});caso('contro il bordo',{cz:HW-.9,dq:[.5,-.75]});
    caso('un avversario dove arriverebbe',{},()=>{Object.assign(D.players[4],{x:c.x-d*I.metri,z:c.z-.25});});
    caso('un compagno dove arriverebbe',{},()=>{Object.assign(A.players[3],{x:c.x-d*I.metri,z:c.z-.25});});
    caso('sotto porta',{prof:I.porta[0]-.5});caso('troppo lontano dalla porta',{prof:I.porta[1]+.6});
    caso('sfida del training center',{},()=>{G.sfida={osserva(){}};});G.sfida=null;
    caso('comandato da chi gioca',{},()=>{G.autoplay=false;St.setCtrl(c);});St.setCtrl(null);G.autoplay=true;
    caso('disteso a nuoto',{},()=>{c.oriz=.8;});caso('gesto in corso',{},()=>{c.charging=true;});
    caso('palla in mano da poco',{},()=>{B.holdTime=I.attesa-.1;});
    // una volta sola per palla: detto di no, non ci riprova; e non due volte di fila nella stessa azione
    scena({});window.__seme(3);let no=null;for(let i=0;i<40&&!no;i++){c.scivoloDietro=null;S.provaScivolo(c);if(c.scivoloDietro?.no)no=c.scivoloDietro;}
    let riprova=0;if(no)for(let i=0;i<80;i++)if(S.provaScivolo(c))riprova++;
    const fatto=t=>({possT:G.possT,inizio:G.time-50,t0:t,da:q,ux:-d,uz:0,x0:c.x,z0:c.z,fineT:t+1,metri:1,finito:true});
    let subito=0,dopo=0;for(let i=0;i<80;i++){c.scivoloDietro=fatto(G.time-I.pausa+.5);if(S.provaScivolo(c))subito++;}
    for(let i=0;i<80&&!dopo;i++){c.scivoloDietro=fatto(G.time-I.pausa-.5);if(S.provaScivolo(c))dopo++;}
    // quante volte su cento lo fa quando può, e quanto fiato costa
    scena({});window.__seme(5);let volte=0;for(let i=0;i<600;i++){c.scivoloDietro=null;c.stamina=1;if(S.provaScivolo(c))volte++;}
    c.scivoloDietro=null;c.stamina=1;tenta();const fiato=1-c.stamina;
    // rubare la palla a chi scivola: stessi contrasti, con e senza
    const ruba=scivola=>{ scena({});window.__seme(77);let n=0;
      for(let i=0;i<4000;i++){ if(B.holder!==c){G.possTeam=A;R.giveBall(c);G.state='play';}
        B.holdTime=6;q.tackleCD=0;q.stunUntil=0;c.act=null;c.charging=false;c.oriz=0;
        c.scivoloDietro=scivola?{possT:G.possT,inizio:G.time-6,t0:G.time-.3,da:q,ux:-d,uz:0,x0:c.x,z0:c.z,fineT:null,metri:0,finito:false}:null;
        if(R.tackle(q,c,{soloRuba:true})==='rubata')n++; }
      return n; };
    const rubate=[ruba(false),ruba(true)];
    return {...esito,casi,no:!!no,riprova,subito,dopo,volte:volte/600,fiato,rubate,I:{...I},limite};
  },nascosto);
  await page.close();
  return r;
}
try{
  const r=await giro(false),C=r.corsa,I=r.I;
  assert.deepEqual(errori,[],'nessun errore nella pagina');
  // 1. QUANDO
  const si=['base','mancino','marcatore dall’altra parte','azione con il tempo giusto'];
  for(const [nome,e] of Object.entries(r.casi)){
    const atteso=si.includes(nome);
    console.log(`${nome}: ${e.puo?'può':'non può'}, ${e.parte?'parte':'non parte'}`);
    if(nome==='palla in mano da poco'){ assert.ok(e.puo&&!e.parte,`${nome}: potrebbe, ma prima di ${I.attesa} s con la palla in mano non ci pensa`);continue; }
    assert.equal(e.puo,atteso,`${nome}: ${atteso?'deve poter scivolare':'non deve poter scivolare'}`);
    assert.equal(e.parte,atteso,`${nome}: ${atteso?'lo scivolamento parte':'lo scivolamento non parte'}`);
  }
  assert.ok(r.no&&r.riprova===0,`detto di no una volta non ci riprova con la stessa palla in mano: ${r.riprova} partenze su 80`);
  assert.equal(r.subito,0,`dopo uno scivolamento ne passa almeno ${I.pausa} s prima di un altro nella stessa azione: ${r.subito} partenze su 80`);
  assert.ok(r.dopo>0,'passata la pausa può scivolare di nuovo');
  console.log(`quando può lo fa ${(r.volte*100).toFixed(0)} volte su cento (taratura ${I.computer*100}); fiato ${(r.fiato*100).toFixed(1)}%`);
  assert.ok(Math.abs(r.volte-I.computer)<.07,`lo fa circa ${I.computer*100} volte su cento quando può: ${(r.volte*100).toFixed(0)}`);
  assert.ok(Math.abs(r.fiato-I.fiato)<1e-9,`costa il fiato scritto in taratura: ${r.fiato}`);
  // 2. COME, nel gioco: destro, mancino, chi marca dall'altra parte
  for(const [nome,e] of [['destro',C],['mancino',r.mancino],['dall’altra parte',r.altroLato]]){
    assert.ok(e.parte,`${nome}: lo scivolamento parte`);
    console.log(`${nome}: ${e.metri.toFixed(2)} m in ${e.fineT.toFixed(2)} s (al massimo ${e.velMax.toFixed(2)} m/s), fronte verso chi lo marca ${e.fronte.toFixed(2)}; chi marca da ${e.sep0.toFixed(2)} a ${e.sepFine.toFixed(2)} m,`+
      ` ${e.sepDritto?.toFixed(2)} tornato dritto, lui si è mosso di ${e.difensore.toFixed(2)} m; poi ${e.gesto} dopo ${e.gestoT?.toFixed(2)} s → ${e.arriva||e.palla||'in mano'}`);
    assert.ok(e.metri>=I.metri-.02&&e.metri<=I.metri+.12,`${nome}: scivola di circa ${I.metri} m: ${e.metri.toFixed(2)}`);
    assert.ok(e.fineT>=.8&&e.fineT<=I.durata+I.oltre+.02,`${nome}: in circa ${I.durata} s: ${e.fineT.toFixed(2)}`);
    assert.ok(e.velMax<1.6,`${nome}: non più svelto di una nuotata lenta: ${e.velMax.toFixed(2)} m/s`);
    assert.ok(e.fronte>.8,`${nome}: scivolando resta rivolto a chi lo marca, non si volta dove va: ${e.fronte.toFixed(2)}`);
    assert.ok(!e.stordito,`${nome}: chi marca non viene mai fermato`);
    assert.ok(e.difensore>.3,`${nome}: chi marca lo segue subito: ${e.difensore.toFixed(2)} m`);
    assert.ok(e.sepFine-e.sep0>.15,`${nome}: guadagna acqua: da ${e.sep0.toFixed(2)} a ${e.sepFine.toFixed(2)} m`);
    assert.equal(e.gesto,'pass',`${nome}: dopo lo scivolamento passa`);
    assert.ok(e.gestoT>=e.fineT+I.torna-1e-6,`${nome}: non passa prima di essere tornato dritto sopra le anche: gesto a ${e.gestoT.toFixed(2)} s, dritto a ${(e.fineT+I.torna).toFixed(2)}`);
    assert.ok(e.gestoT<=e.fineT+I.torna+I.passa+.05,`${nome}: tornato dritto passa subito: ${e.gestoT.toFixed(2)} s`);
    assert.ok(e.arriva&&e.palla===null,`${nome}: il passaggio arriva a un compagno: ${e.arriva||e.palla}`);
    assert.ok(e.finito&&!e.restoVista,`${nome}: con il passaggio lo scivolamento è finito, nel gioco e nel disegno`);
  }
  console.log(`palla rubata su 4000 contrasti uguali: ${r.rubate[0]} a chi la tiene davanti, ${r.rubate[1]} a chi scivola`);
  assert.ok(r.rubate[0]>=60&&r.rubate[1]*3<=r.rubate[0],`a chi scivola la palla si ruba molto meno: ${r.rubate[1]} contro ${r.rubate[0]}`);
  // 3. IL DISEGNO
  for(const [nome,e] of [['destro',C],['mancino',r.mancino],['dall’altra parte',r.altroLato]]){
    console.log(`${nome}, disegno: palla a ${e.lontana.toFixed(2)} m dalla parte lontana, alta ${e.pallaY.map(v=>v.toFixed(2)).join('-')}, mano ${(-e.manoSotto*100).toFixed(0)} cm sotto; testa ${e.testaY.map(v=>v.toFixed(2)).join('-')} m,`+
      ` storta al massimo ${e.testaStorta.toFixed(1)}°; busto via di ${e.busto.toFixed(2)} m; mano libera ${e.liberaVerso.toFixed(2)} m verso chi marca a ${e.liberaY.toFixed(2)}; ginocchia ${e.ginocchia.toFixed(2)}, piedi ${e.piedi.toFixed(2)};`+
      ` dal corpo di chi marca ${e.vicino.toFixed(2)} m (${e.vicinoChi}), dalle sue braccia ${e.vicinoMani.toFixed(2)} (${e.vicinoManiChi}), palla dalle sue mani ${e.pallaDif.toFixed(2)}; cosce aperte al massimo ${e.cosce.toFixed(0)}° scivolando (fotogramma ${e.cosceF}), ${e.cosceFuori.toFixed(0)}° prima e dopo (fotogramma ${e.cosceFuoriF})`);
    console.log(`  scatti in cm per fotogramma [scatto, velocità]: ${JSON.stringify(e.scatti)}; alla partenza del passaggio ${JSON.stringify(e.scattiPassaggio)}`);
    assert.ok(e.pieno>=20,`${nome}: lo scivolamento pieno si vede per almeno un terzo di secondo: ${e.pieno} fotogrammi`);
    assert.ok(e.lontana>.6,`${nome}: la palla sta dalla parte lontana, a braccio teso: ${e.lontana.toFixed(2)} m`);
    assert.ok(e.pallaY[0]>.1&&e.pallaY[1]<.32,`${nome}: la palla sta sull'acqua, mai sotto (sarebbe fallo): ${e.pallaY.map(v=>v.toFixed(2)).join('-')}`);
    assert.ok(e.manoSotto<-.05,`${nome}: la mano sta sotto la palla: ${(e.manoSotto*100).toFixed(0)} cm`);
    assert.ok(e.testaY[0]>.04&&e.testaY[1]<.36,`${nome}: la testa resta fuori dall'acqua, senza saltare su: ${e.testaY.map(v=>v.toFixed(2)).join('-')}`);
    assert.ok(e.testaStorta<12,`${nome}: la testa resta dritta: ${e.testaStorta.toFixed(1)}°`);
    assert.ok(e.busto>.15,`${nome}: il busto si inclina via da chi lo marca: ${e.busto.toFixed(2)} m`);
    assert.ok(e.liberaVerso>.2&&e.liberaY<.03,`${nome}: il braccio libero sta in mezzo, verso chi lo marca, sott'acqua: ${e.liberaVerso.toFixed(2)} m, ${e.liberaY.toFixed(2)}`);
    assert.ok(e.ginocchia<-.2&&e.piedi<-.3,`${nome}: ginocchia e piedi restano sott'acqua: ${e.ginocchia.toFixed(2)} e ${e.piedi.toFixed(2)}`);
    assert.ok(e.vicino>.2&&e.pallaDif>.35,`${nome}: gambe e braccio libero non entrano nel corpo di chi marca, la palla resta lontana dalle sue mani: ${e.vicino.toFixed(2)} e ${e.pallaDif.toFixed(2)} m`);
    assert.ok(e.vicinoMani>.1,`${nome}: la mano libera e le gambe non entrano nelle braccia di chi marca (fra due polsi, almeno un palmo): ${e.vicinoMani.toFixed(2)} m`);
    assert.ok(e.cosce<80,`${nome}: niente spaccata nella sforbiciata: cosce aperte ${e.cosce.toFixed(0)}° (la bicicletta di prima e dopo arriva a ${e.cosceFuori.toFixed(0)}°)`);
    const S=e.scatti,lim={testa:1,bacino:1,gomiti:3.5,mani:3.5,ginocchia:4,piedi:4.5,palla:3.5};
    for(const k of Object.keys(lim))assert.ok(S[k][0]<lim[k],`${nome}: ${k} senza scatti da un fotogramma all'altro: ${S[k][0]} cm (limite ${lim[k]})`);
    assert.ok(S.testa[1]<3.5&&S.bacino[1]<3&&S.piedi[1]<14&&S.mani[1]<10,`${nome}: nessun punto corre troppo: ${JSON.stringify(S)}`);
    const P=e.scattiPassaggio;      // v2.59: limiti dimezzati, il braccio libero non scatta più e il busto comincia a girarsi piano
    assert.ok(P.testa[0]<2&&P.bacino[0]<2.5&&P.gomiti[0]<4.5&&P.mani[0]<5.5&&P.ginocchia[0]<6&&P.piedi[0]<6.5&&P.palla[0]<4.5,`${nome}: il passaggio parte senza strappi dopo lo scivolamento: ${JSON.stringify(P)}`);
  }
  console.log(`confronto, passaggio di chi è rimasto a proteggerla: ${JSON.stringify(r.senza.scattiPassaggio)}`);
  // 4. IL DISEGNO NON CAMBIA IL GIOCO: stessa scena in una pagina nuova con il disegno spento
  const n=await giro(true),N=n.corsa;
  assert.deepEqual(errori,[],'nessun errore nella pagina con il disegno spento');
  assert.equal(N.gioco.length,C.gioco.length,'le due corse durano uguale');
  let scarto=0;for(let i=0;i<C.gioco.length;i++)for(let k=0;k<C.gioco[i].length;k++)scarto=Math.max(scarto,Math.abs(C.gioco[i][k]-N.gioco[i][k]));
  console.log(`disegno spento: scarto massimo nel gioco ${scarto.toExponential(1)} (posti, fronte, palla, p.ballW, gesto) su ${C.gioco.length} fotogrammi; la palla disegnata resta a ${N.lontana>8?'—':N.lontana.toFixed(2)} m`);
  assert.ok(scarto<1e-9,`il disegno non cambia il gioco: posti, fronte, palla e p.ballW uguali con e senza: scarto ${scarto}`);
  assert.equal(N.gestoF,C.gestoF,'il passaggio parte nello stesso fotogramma');
  assert.ok(N.pieno===0,'a disegno spento lo scivolamento disegnato non c’è: è il controllo che la prova lo distingue');
  console.log('PASS scivolamento all’indietro: quando, come, disegno e gioco uguale');
}finally{ await browser.close();await server.close(); }
