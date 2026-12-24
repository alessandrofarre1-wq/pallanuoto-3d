// Sonda (v1.65): quanto premia uno schema in parità se il giocatore lo chiama e serve davvero chi si è smarcato (Ale, 22/12: «se uno
// schema viene chiamato nel momento giusto e si passa veramente la palla al giocatore smarcato, le probabilità di fare gol aumentano»).
// Un «giocatore modello» usa i comandi veri (PASSA e TIRO) da un attacco schierato con le statistiche vere: chiama lo schema, aspetta
// che qualcuno si smarchi, lo serve, tira appena riceve. Confronto: stessa scena senza schema (passa a chi PASSA propone e tira).
// I comandi arrivano da un finto controller (levetta, PASSA, TIRO) letto da input.js come quello vero, con la camera TV ferma. Per ogni
// schema e difesa: quante volte si apre un uomo, dopo quanto, tiri e gol. --letta=1: la difesa riconosce sempre lo schema, 0: mai.
// Uso: node strumenti/sonda-schemi-giocatore.mjs [--prove=40] [--schemi=A,B,C,P,U,T,I,G,V] [--difese=2,1,3] [--paralleli=4] [--letta=0|1]
//      [--salva=file.json] [--radice=cartella]  (difesa 1.1, 1.2, 1.3, 1.4 = le quattro zone)
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const PROVE=+arg('prove',40),PAR=+arg('paralleli',4),DIFESE=arg('difese','2,1,3').split(',').map(Number),SCHEMI=arg('schemi','A,B,C,P,U,T,I,G,V').split(',');
const REAZIONE=+arg('reazione',.35);      // s fra quando un compagno si libera e il tocco di PASSA
const LETTA=arg('letta',null);
const root=arg('radice',process.cwd());
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const lavori=[];
for(const difesa of DIFESE){ for(const schema of [...SCHEMI,'senza'])for(let da=0;da<PROVE;da+=20)lavori.push({schema,difesa,da,a:Math.min(PROVE,da+20)}); }
const esiti=[];let prossimo=0;
async function pagina(){
  const pg=await browser.newPage({viewport:{width:844,height:390}});pg.setDefaultTimeout(900000);
  pg.on('pageerror',e=>console.log('ERRORE',e.message));
  await pg.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.__seme=1;
    // il controller finto: assi della levetta e tasti PASSA (0) e TIRO (2)
    const premuto=[];window.__pad={axes:[0,0,0,0],premuto,buttons:Array.from({length:16},(_,i)=>({get pressed(){return !!premuto[i];},value:0}))};
    navigator.getGamepads=()=>[window.__pad];
    window.__rnd=()=>{let s=window.__seme=window.__seme+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};});
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  await pg.evaluate(async()=>{
    const [S,P,A,E,T,Q,R,I,V,C,D]=await Promise.all(['stato','partita','ia','entrate','tiri','schemi','regole','input','replay','chiamate-attacco','grafica/direzione-camera'].map(n=>import('/src/'+n+'.js')));
    window.__pallanuoto.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    const G=S.game,B=S.ball,cam=window.__pallanuoto.camera;let numero=0;
    const mettiCamera=dir=>{cam.fov=36;cam.aspect=844/390;cam.updateProjectionMatrix();cam.position.set(dir*5.5,13,18);cam.lookAt(dir*5.5,0,0);cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();};
    const setup=({dir,portatore,difesa,umano=true})=>{
      mettiCamera(dir);V.interrompiReplay();const [t,o]=S.teams;
      Object.assign(G,{state:'play',time:300+(++numero)*60,possT:294+numero*60,passaggi:2,possTeam:t,shot:21,clock:180,period:1,autoplay:!umano,penalty:null,
        rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,after:null,scattando:false});
      t.dir=dir;o.dir=-dir;t.human=umano;o.human=false;S.setCtrl(null);S.fight.active=false;
      for(const team of S.teams){
        Q.applicaSchema(team,Q.copiaSchema('arco'));E.resetDisposizioneTattica(team);
        Object.assign(team,{coda:[],cambio:null,prossimoControllo:Infinity,contro:null,timeouts:0,fugaFino:0,postiT:-1,postiAssegnati:null,rotazioneChiamate:null,
          giroSchemi:0,schemiPossesso:null,uomo:null,uomoPossT:null,schemaStato:{possT:G.possT,schema:team.schema,next:Infinity,entrata:0}});
      }
      o.defPlay=Math.floor(difesa);o.zonaScelta=Math.round(difesa%1*10)||null;o.zona=null;
      for(const p of S.allPlayers){
        Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,girata:null,oriz:0,stamina:.85,pf:0,pressatoUntil:0,pressatoDa:null,
          stunUntil:0,tackleCD:1,colpi:[],areaT:0,freeThrow:false,turnedUntil:0,fakeUntil:0,ricevutoInEntrata:false,ricevutoPassaggio:false,alVolo:false,shootNext:false,
          decideT:1,reazioneT:0,appoggio:null,fx:p.team.dir,fz:0,perno:false,scivolaAI:false,lunge:0,rientro:null,vx:0,vz:0});
        delete p.ballW;delete p.ballVistaW;
      }
      const r=()=>(window.__rnd()-.5)*1.2;
      for(const p of t.players){const [d,z]=p.isGK?[24.3,0]:t.schema.attacco[p.i-1];p.x=(12.5-d-(p.isGK?0:r()*.6))*dir;p.z=(z+(p.isGK?0:r()))*dir;}
      Object.assign(o.players[0],{x:(12.5-.8)*dir,z:0});
      E.occupanteAttacco(t,1);
      for(const d of o.players)if(!d.isGK){const a=A.uomoDi(d),gx=12.5*dir,dx=gx-a.x,dz=-a.z,l=Math.hypot(dx,dz)||1;d.x=a.x+dx/l*1.3;d.z=a.z+dz/l*1.3;}
      const h=t.players[portatore];R.giveBall(h);B.holdTime=.4;B.x=h.x;B.z=h.z;if(umano)S.setCtrl(h);
      for(const p of S.allPlayers){const a=A.uomoDi(p);if(a){p.lagX=a.x;p.lagZ=a.z;}}
      return {t,o,h};
    };
    const premi={},pad=window.__pad;
    const step=()=>{const q=premi.x||premi.z?D.direzioneSulloSchermo(cam,premi.x||0,premi.z||0,{}):{x:0,z:0};pad.axes[0]=q.x;pad.axes[1]=q.z;
      pad.premuto[0]=!!premi.pass;pad.premuto[2]=!!premi.shoot;P.update(1/60);V.interrompiReplay();};
    const tocca=k=>{premi[k]=true;step();step();premi[k]=false;step();};
    // chi si è smarcato grazie allo schema: tagliante o ala che sale (destinatarioEntrata), tagliante o uscita del blocco (destinatarioBlocco)
    const passabile=(a,m,taglio)=>!m.excluded&&!m.uscendo&&(!taglio||T.entrataPronta(m))&&T.laneClear(a,m.x,m.z,a.team,.55)&&T.passLaneRisk(a,m)<.25&&T.openness(m)>1.1;
    const smarcato=(t,p,visti)=>{const a=E.destinatarioEntrata(p,passabile)||A.destinatarioBlocco(p)||(t.doppio?T.liberatoDalloSchema(p):null);if(a)return a;
      return t.players.find(m=>visti.has(m)&&m!==p&&!m.isGK&&passabile(p,m,!!m.cut)&&T.liberoDavanti(m))||null;};
    window.__modello=({schema,difesa,da,a,reazione,letta})=>{
      const out=[];
      for(let k=da;k<a;k++){
        window.__seme=k*7919+Math.floor(difesa)*101+17;
        const portatore={A:6,B:6,C:4}[schema]??[5,4,6][k%3];
        const {t,o,h}=setup({dir:k%2?1:-1,portatore,difesa});o.schemiVisti=null;
        const r={portatore,schema,difesa,k,chiamato:false,aperto:null,ruolo:null,passato:false,ricevuto:false,tiro:false,gol:false,metri:null,spazio:null,persa:false},gol0=t.score,visti=new Set();
        let chi=null,tiroT=null,fase='attesa',fallo=null;
        premi.shoot=premi.pass=false;
        for(let f=0;f<60*13;f++){
          step();
          const x=t.entrataAzione,b=t.blocco;
          if(letta!=null&&x?.mosse)x.letta=letta==='1';if(x?.letta)r.letta=true;
          if(x||b)r.partito??=+(G.time-(r.t0??G.time)).toFixed(1);
          if(x)for(const q of x.mosse?x.mosse.map(m=>m.p):[x.entrante,x.ala])if(q)visti.add(q);
          if(b){visti.add(b.entrante);visti.add(b.chi);}
          if(t.score>gol0){r.gol=true;break;}
          if(G.state!=='play'){fallo??=G.state;if(!['goal','whistle','fallo'].includes(G.state)&&f>600)break;}
          if(fase==='tirato'){if(B.state!=='flight'&&G.time-tiroT>.4&&G.possTeam!==t||G.time-tiroT>3)break;continue;}
          if(G.possTeam!==t){r.persa=true;break;}
          if(B.state==='flight'&&B.kind==='shot'&&B.shooter?.team===t){r.tiro=true;tiroT=G.time;fase='tirato';continue;}
          if(f<50)continue;
          const p=B.holder;
          if(schema!=='senza'&&!r.chiamato){
            if(p!==h||f>200)break;
            const giusto=C.momentoGiusto(t,schema);
            if(C.chiamaAttacco(t,schema)){r.chiamato=true;r.giusto=giusto;r.t0=G.time;}
            continue;
          }
          if(!p||p.team!==t||p.act&&!p.act.done)continue;
          if(fase==='riceve'&&p===chi){
            r.ricevuto=true;r.metri??=+Math.hypot(S.goalX(t)-p.x,p.z).toFixed(1);r.spazio??=+T.openness(p).toFixed(1);
            // tira appena ha la palla: da vicino di polso, da più lontano con mezza carica
            const da=r.metri<4?.1:.45;premi.shoot=true;for(let i=0;i<da*60&&B.holder===p;i++)step();premi.shoot=false;step();fase='tira';continue;
          }
          if(fase==='tira'||fase==='riceve')continue;
          if(schema==='senza'){if(f<90)continue;chi=T.humanPassTarget(p,0,0,{camera:cam});if(!chi)continue;}
          else{
            const c=E.chiamataAttuale(t);
            if(c&&c.tipo!=='P'&&c.p===p){if(f%12===0&&E.passaggioChiamato(p,(a,m)=>!m.excluded&&!m.uscendo&&T.laneClear(a,m.x,m.z,a.team,.55)&&T.passLaneRisk(a,m)<.3)){t.preparaEntrata=null;const d=Math.hypot(c.m.x-p.x,c.m.z-p.z);premi.x=(c.m.x-p.x)/d;premi.z=(c.m.z-p.z)/d;tocca('pass');delete premi.x;delete premi.z;r.apertura??=+(G.time-r.t0).toFixed(1);}continue;}      // il passaggio che apre A, B e C
            chi=smarcato(t,p,visti);
            // tempo umano: lo vede libero, poi tocca; se intanto si è richiuso o la palla ha cambiato mano, ricomincia a guardare
            if(chi&&reazione){if(r.visto!==chi.uid){r.visto=chi.uid;r.vistoT=G.time;r.primo??=+(G.time-r.t0).toFixed(1);}if(G.time-r.vistoT<reazione)continue;}else if(!chi)r.visto=null;
            // v1.83, doppio centroboa: se nessuno dei due è libero si avanza con la palla finché un difensore esce; arrivati vicino si tira
            if(!chi&&schema==='W'&&G.time-r.t0>2.2){const gx=S.goalX(t)-p.x,l=Math.hypot(gx,p.z);if(l<5&&T.openness(p)>1.2){r.daSolo=true;r.metri=+l.toFixed(1);r.spazio=+T.openness(p).toFixed(1);premi.x=premi.z=0;
              premi.shoot=true;for(let i=0;i<27&&B.holder===p;i++)step();premi.shoot=false;step();fase='tira';continue;}premi.x=gx/l;premi.z=-p.z/l;}else if(schema==='W')premi.x=premi.z=0;
            // chi è pressato la dà al compagno più libero e si continua: contro la M la palla deve girare
            if(!chi&&schema==='W'&&T.openness(p)<1.35&&G.time-(r.giraT??-9)>.5&&B.state==='held'){
              const q=t.players.filter(m=>m!==p&&!m.isGK&&[2,3,4,5,6].includes(E.postoAttacco(m))&&m!==t.doppio?.dentro&&m!==x?.entrante&&passabile(p,m,false)&&T.openness(m)>1.6).sort((a,b)=>T.openness(b)-T.openness(a))[0];
              if(q){r.giraT=G.time;const d=Math.hypot(q.x-p.x,q.z-p.z);premi.x=(q.x-p.x)/d;premi.z=(q.z-p.z)/d;tocca('pass');premi.x=premi.z=0;continue;}}
            if(!chi){if(G.time-r.t0>9)break;continue;}
            r.aperto=+(G.time-r.t0).toFixed(1);const z=t.entrataAzione;r.ruolo=chi===(z?.entrante||b?.entrante)?'entrante':chi===z?.uscente?'uscente':chi===b?.chi?'blocco':'altro';
          }
          const bersaglio=T.humanPassTarget(p,0,0,{camera:cam});r.assist=bersaglio===chi;r.passato=true;
          if(r.assist)tocca('pass');else{const d=Math.hypot(chi.x-p.x,chi.z-p.z);premi.x=(chi.x-p.x)/d;premi.z=(chi.z-p.z)/d;tocca('pass');delete premi.x;delete premi.z;}
          fase='riceve';
        }
        r.fallo=fallo;out.push(r);
      }
      return out;
    };
  });
  return pg;
}
await Promise.all(Array.from({length:PAR},async()=>{const pg=await pagina();for(let i=prossimo++;i<lavori.length;i=prossimo++)esiti.push(...await pg.evaluate(l=>window.__modello(l),{...lavori[i],reazione:REAZIONE,letta:LETTA}));}));
await browser.close();await server.close();
const salva=arg('salva','');if(salva)fs.writeFileSync(salva,JSON.stringify(esiti)+'\n');
const pc=(n,d)=>`${Math.round(100*n/Math.max(1,d))}%`.padStart(5),med=l=>{const s=l.filter(Number.isFinite).sort((a,b)=>a-b);return s.length?s[s.length>>1].toFixed(1):'—';};
const NOME=['a uomo','a zona','in pressing','a M'],nome=d=>NOME[Math.floor(d)]+(d%1?' '+Math.round(d%1*10):'');
for(const d of DIFESE){
  console.log(`\nDifesa ${nome(d)}: schema, prove, parte, si apre un uomo, dopo s, riceve, tira, GOL per schema, gol per tiro, m dalla porta, spazio, palla persa; gol nel momento giusto e no`);
  for(const s of [...SCHEMI,'senza']){const l=esiti.filter(r=>r.difesa===d&&r.schema===s&&(s==='senza'||r.chiamato));if(!l.length){console.log(`  ${s}: mai possibile`);continue;}
    const n=q=>l.filter(q).length;
    const ruoli={};for(const r of l)if(r.ruolo)ruoli[r.ruolo]=(ruoli[r.ruolo]||0)+1;
    console.log(`  ${s.padEnd(6)} ${String(l.length).padStart(3)}  ${pc(n(r=>r.partito!=null),l.length)} ${pc(n(r=>r.aperto!=null),l.length)}  ${med(l.map(r=>r.aperto)).padStart(4)}  ${pc(n(r=>r.ricevuto),l.length)} ${pc(n(r=>r.tiro),l.length)} ${pc(n(r=>r.gol),l.length)} ${pc(n(r=>r.gol),n(r=>r.tiro))}  ${med(l.map(r=>r.metri))}  ${med(l.map(r=>r.spazio))} ${pc(n(r=>r.persa),l.length)}  ${JSON.stringify(ruoli)}  ${[true,false].map(g=>{const m=l.filter(r=>r.giusto===g);return m.length?`${g?'sì':'no'} ${pc(m.filter(r=>r.gol).length,m.length).trim()} di ${m.length}`:'';}).filter(Boolean).join(', ')}`);}
}
