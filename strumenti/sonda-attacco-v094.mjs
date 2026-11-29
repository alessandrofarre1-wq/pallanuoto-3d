// Diagnosi accoppiata: due gare ITA-HUN, semi33/40, quattro tempi da180s.
// Il RAF originale aggiorna fisica, rig, gesti e camera a ogni tick; solo GPU sospesa.
// Uso: node strumenti/sonda-attacco-v094.mjs --dist=dist --salva=/tmp/esito.json [--porta=4794] [--foto=/tmp/foto]
// Non modifica palla, coordinate, score o scelte IA. Campione diagnostico, non bilanciamento generale.
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const arg=(k,d='')=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=arg('dist','dist'),salva=arg('salva'),foto=arg('foto'),semi=[33,40],started=Date.now();
// La ricezione chiude p.cut prima del tiro: collega il seguito nella stessa vera
// possessione, senza richiedere altri fotogrammi o alterare gli eventi registrati.
function completaSeguito(r){
  for(const m of r.movimenti){
    const poss=r.possessi.find(p=>p.squadra===m.giocatore.id.split(':')[0]&&p.inizio.periodo===m.inizio.periodo&&p.inizio.tempo<=m.inizio.tempo&&p.fine.tempo>=m.inizio.tempo);
    const ricezione=m.ricezioni.at(-1);
    m.seguito=null;
    if(!poss||ricezione==null)continue;
    const fine=Math.min(poss.fine.tempo,ricezione+2.5);
    const tiro=poss.tiri.find(t=>t.tiratore?.id===m.giocatore.id&&t.tempo>=ricezione&&t.tempo<=fine);
    const scarico=poss.passaggi.find(p=>p.da.id===m.giocatore.id&&p.tempo>=ricezione&&p.tempo<=fine);
    m.seguito={da:ricezione,fino:fine,tiro:tiro??null,scarico:scarico??null,esito:tiro?'tiro':scarico?'scarico':'nessuno-sbocco-entro2,5s'};
  }
  r.riepilogo.entrateConTiro=r.movimenti.filter(m=>m.tiri.length||m.seguito?.tiro).length;
  r.riepilogo.entrateConScarico=r.movimenti.filter(m=>m.seguito?.scarico).length;
}
if(arg('rielabora')){
  const f=arg('rielabora'),d=JSON.parse(fs.readFileSync(f,'utf8'));
  d.partite.forEach(completaSeguito);fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n');
  console.log(JSON.stringify(d.partite.map(p=>({seme:p.seme,...p.riepilogo}))));process.exit(0);
}
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:+arg('porta',4794),host:'127.0.0.1',strictPort:true}});
const out={versioneSonda:'0.95',dist,semi,secondiPerTempo:180,metodo:{
  simulazione:'RAF originale 60Hz; rig a ogni tick; solo GPU sospesa. Nessuna scena imposta.',
  schierata:'parita senza uscenti, almeno6s di possesso e palla entro9,2m dalla linea di porta',
  ritorno:'due passaggi consecutivi A-B-A entro3,5s; secondo ricevente non guadagna almeno0,7m verso porta e non e boa/entrante',
  compagni:'tempo integrato con almeno una coppia sotto1m/1,6m e somma coppie-secondi, solo schierata',
  posti:'indice occupantiAttacco; fallback indice atleta se tabella non ancora inizializzata (non numero calotta)',
  foto:'v0.95: primo servizio CPU reale a uno dei due partecipanti di un blocco, a difesa schierata; cinque foto a0/0,25/0,5/1/2s di RAF. Si segue ricezione/conclusione senza imporle. Camera originale e rig a ogni tick; GPU solo per snapshot. Tempo effettivo separato dal RAF. Se manca il servizio, nessuna sequenza viene inventata.',
},partite:[],foto:[]};
let browser;
let fotoPrenotate=false;
try{
  const executablePath=fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined;
  browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(let k=0;k<semi.length;k++){
    const pg=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
    const errori=[];pg.on('pageerror',e=>errori.push(e.message));
    pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errori.push(m.text().slice(0,400));});
    await pg.addInitScript(seme=>{
      let s=seme,now=0;window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
      performance.now=()=>now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.cancelAnimationFrame=()=>{};
      window.__passoAttacco=()=>{now+=1000/60;window.__raf(now);};
    },semi[k]);
    await pg.goto(server.resolvedUrls.local[0]);
    await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
    if(foto)fs.mkdirSync(foto,{recursive:true});
    await pg.evaluate(({seme,cercaFoto})=>{
      const H=window.__pallanuoto,g=H.game,B=H.ball,T=H.teams,n=x=>+x.toFixed(4);
      H.scegliSquadre('ITA','HUN');H.imposta('len','180');g.autoplay=true;T.forEach(t=>t.human=false);document.getElementById('goBtn').click();
      if(g.clock!==180)throw Error(`Clock iniziale ${g.clock}, atteso180`);
      H.senzaCorpi=false;const disegna=H.renderer.render;H.renderer.render=()=>{};
      const r={seme,clockInizialeVerificato:g.clock,frame:0,possessi:[],azioni:[],movimenti:[],blocchi:[],preparazioni:[],
        secondiSchierata:0,secondiCoppiaSotto1:0,secondiCoppiaSotto16:0,coppieSecondiSotto1:0,coppieSecondiSotto16:0,
        massimoCoppieSotto1:0,massimoCoppieSotto16:0,esempiSovrapposizione:[]};
      const id=p=>p?`${p.team.short}:${p.scheda?.id??p.uid}`:null;
      const posto=p=>p?(p.isGK?0:Math.max(1,p.team.occupantiAttacco?.indexOf(p)??p.i)):null;
      const dp=p=>Math.hypot(p.team.dir*12.5-p.x,p.z);
      const punto=p=>p?{id:id(p),uid:p.uid,num:p.num,nome:p.name,posto:posto(p),x:n(p.x),z:n(p.z),distanzaPorta:n(dp(p))}:null;
      const stat=()=>({periodo:g.period,clock:n(g.clock),shot:n(g.shot),tempo:n(g.time),punteggio:T.map(t=>t.score)});
      let poss=null,key='',azione=null,recAz=null,prevPass=0,prevBallKind=null,prevBallState=null,prevShooter=null,ultimaFoto=-99;
      const tagli=new Map(),bloccati=new Map(),preparazioni=new Map();
      let sequenzaFoto=null;
      const schierata=t=>g.state==='play'&&g.possTeam===t&&g.time-g.possT>=6&&
        !T.some(s=>s.players.some(p=>p.excluded||p.uscendo))&&Math.abs(t.dir*12.5-B.x)<=9.2;
      const marcatore=p=>T[1-p.team.idx].players.find(d=>!d.isGK&&!d.excluded&&d.team.accoppiamenti?.uomini[d.i]===p)||null;
      const descrivi=p=>p?{...punto(p),escluso:!!p.excluded,uscendo:!!p.uscendo,vx:n(p.vx),vz:n(p.vz),
        target:p.target?{x:n(p.target.x),z:n(p.target.z),sprint:!!p.target.sprint,nuota:!!p.target.nuota}:null,
        gesto:p.act?{tipo:p.act.kind,tempo:n(p.act.t),concluso:!!p.act.done}:null,motivoTiro:p.motivoTiro??null,pressione:p.pressatoUntil>g.time,stordito:p.stunUntil>g.time,
        tiroDopoFinta:!!p.shootNext,entrata:p.cut?{tipo:p.cut.tipo??'libera',fase:p.cut.phase,tratto:p.cut.tratto??null,
          t0:n(p.cut.t0),x:n(p.cut.x),z:n(p.cut.z),guarda:id(p.cut.guarda),via:p.cut.via?{...p.cut.via}:null}:null}:null;
      function prenotaFoto(){
        if(!cercaFoto||sequenzaFoto||g.clock<7)return;
        const t=g.possTeam;if(!t||!schierata(t))return;
        const b=t.blocco;
        for(const p of t.players){
          const servizio=cercaFoto==='servito'&&b&&B.state==='flight'&&B.kind==='pass'&&B.target===p&&[b.chi,b.entrante].includes(p);
          if(cercaFoto==='servito'&&!servizio||!p.cut&&!servizio||p.excluded||p.uscendo)continue;
          const d=marcatore(p),vantaggio=d?(p.x-d.x)*t.dir:99,spazio=Math.min(...T[1-t.idx].players.filter(q=>!q.isGK&&!q.excluded).map(q=>Math.hypot(q.x-p.x,q.z-p.z)));
          const blocco=b?.entrante===p&&['blocco','rilascio','uscita'].includes(b.fase??'blocco');
          const effettivo=dp(p)<6&&(vantaggio>=.8||spazio>=2);
          if(!servizio&&!blocco&&!effettivo&&g.time<300)continue;
          sequenzaFoto={frame0:r.frame,tempo0:g.time,prossima:0,offset:servizio?[0,15,30,60,120]:[0,60,120,180,300],t,entrante:p,
            iniziale:{...stat(),frame:r.frame,giocatore:punto(p),motivo:servizio?'servizio-blocco':blocco?'blocco-reale':effettivo?'vantaggio-reale':'prima-entrata-disponibile-dopo300s',
              ruoloSequenza:servizio&&p===b.chi?'uscita':'tagliante',secondoDalTaglio:p.cut?n(g.time-p.cut.t0):null,vantaggio:n(vantaggio),spazio:n(spazio),marcatore:punto(d),passaggi:g.passaggi||0},
            ricevutoPrima:p.ricevutoT};
          break;
        }
      }
      const chiudiPoss=()=>{if(!poss)return;poss.fine=stat();poss.durata=n(g.time-poss.inizio.tempo);r.possessi.push(poss);poss=null;};
      const chiudiAz=()=>{if(!recAz)return;const ultima=H.v046.ultimaAzioneChiusa();recAz.fine=stat();recAz.durata=n(g.time-recAz.inizio.tempo);recAz.esito=ultima?.a===azione?ultima.esito:'annullata';r.azioni.push(recAz);recAz=null;};
      const termine=(s,motivo)=>{s.fine=stat();s.durata=n(g.time-s.inizio.tempo);s.esito=motivo;s.giocatoreFine=punto(s.p);delete s.p;};
      window.__sondaAttacco={
        avanza(quanti){
          for(let i=0;i<quanti&&g.state!=='over'&&r.frame<60*60*20;i++){
            const prima=g.time;window.__passoAttacco();r.frame++;const dt=Math.max(0,g.time-prima),az=H.v046.azioneAperta();
            if(az!==azione){chiudiAz();azione=az;if(az)recAz={squadra:az.t.short,tipo:az.tipo,inizio:stat(),passaggi:0,tiri:0};}
            if(recAz&&az)recAz.tipo=az.tipo;
            const kk=g.possTeam?`${g.period}:${g.possT}:${g.possTeam.idx}`:'';
            if(kk!==key){chiudiPoss();key=kk;prevPass=0;if(g.possTeam)poss={squadra:g.possTeam.short,inizio:stat(),passaggi:[],tiri:[],ricezioni:[],entrate:0,blocchi:0};}
            if(poss&&(g.passaggi||0)>prevPass&&B.state==='flight'&&B.kind==='pass'){
              const m=B.target,p=m?.daChi;
              if(p&&m){const e={...stat(),da:punto(p),a:punto(m),boa:m===H.prova.centroAttacco(p.team),entrata:!!m.cut,rischio:n(H.prova.passLaneRisk(p,m))};
                const prec=poss.passaggi.at(-1);e.ritorno=!!prec&&prec.da.id===e.a.id&&prec.a.id===e.da.id&&e.tempo-prec.tempo<3.5;
                e.ritornoSenzaProgresso=e.ritorno&&!e.boa&&!e.entrata&&e.a.distanzaPorta>=prec.da.distanzaPorta-.7;
                poss.passaggi.push(e);if(recAz)recAz.passaggi++;
                for(const t of tagli.values())if(t.giocatore.id===e.a.id)t.servizi.push({tempo:e.tempo,passaggio:poss.passaggi.length-1});
                for(const b of bloccati.values())if([b.chi.id,b.entrante.id].includes(e.a.id))b.servizi.push({tempo:e.tempo,ricevente:e.a.id,fase:b.ref.fase});
              }
            }
            prevPass=g.passaggi||0;
            if(poss&&B.state==='held'&&prevBallState!=='held'&&B.holder?.ricevutoPassaggio){
              const e={...stat(),giocatore:punto(B.holder),inEntrata:!!B.holder.ricevutoInEntrata};poss.ricezioni.push(e);
              for(const t of tagli.values())if(t.giocatore.id===e.giocatore.id)t.ricezioni.push(e.tempo);
              for(const b of bloccati.values())if([b.chi.id,b.entrante.id].includes(e.giocatore.id))b.ricezioni.push({tempo:e.tempo,ricevente:e.giocatore.id});
            }
            if(poss&&B.state==='flight'&&B.kind==='shot'&&(prevBallKind!=='shot'||prevBallState!=='flight'||B.shooter!==prevShooter)){
              const p=B.shooter,e={...stat(),tiratore:punto(p),motivo:p?.motivoTiro,tipo:B.tipoTiro};poss.tiri.push(e);if(recAz)recAz.tiri++;
              for(const t of tagli.values())if(t.giocatore.id===id(p))t.tiri.push(e.tempo);
              for(const b of bloccati.values())if([b.chi.id,b.entrante.id].includes(id(p)))b.tiri.push({tempo:e.tempo,tiratore:id(p)});
            }
            for(const t of T)for(const p of t.players){
              const old=tagli.get(p),c=p.cut;
              if(old&&c!==old.ref){termine(old,g.possTeam===t?'fine-movimento':'perdita');delete old.ref;r.movimenti.push(old);tagli.delete(p);}
              if(c&&!tagli.has(p)&&g.possTeam===t){const v={ref:c,p,giocatore:punto(p),inizio:stat(),tipo:c.tipo??'libera',obiettivo:{x:n(c.x),z:n(c.z)},servizi:[],ricezioni:[],tiri:[]};tagli.set(p,v);if(poss)poss.entrate++;}
            }
            for(const t of T){
              const b=t.blocco,old=bloccati.get(t);
              if(old&&(b!==old.ref||g.possTeam!==t)){old.fine=stat();old.durata=n(g.time-old.inizio.tempo);old.fatto=!!old.ref.fatto;delete old.ref;r.blocchi.push(old);bloccati.delete(t);}
              if(b&&!bloccati.has(t)&&g.possTeam===t){bloccati.set(t,{ref:b,chiamata:b.chiamata??null,inizio:stat(),chi:punto(b.chi),entrante:punto(b.entrante),difensore:punto(b.su),servizi:[],ricezioni:[],tiri:[]});if(poss)poss.blocchi++;}
              const c=t.chiamataAttacco?.tipo==='P'?t.chiamataAttacco:null,prep=preparazioni.get(t);
              if(prep&&(prep.ref!==c||g.possTeam!==t)){
                prep.fine=stat();prep.esito=g.possTeam!==t?'persa':b?.chiamata==='P'&&id(b.entrante)===prep.entrante.id?'avviata':'annullata';
                prep.ultimoPortatore=punto(B.holder);delete prep.ref;r.preparazioni.push(prep);preparazioni.delete(t);
              }
              if(c&&g.possTeam===t&&!preparazioni.has(t))preparazioni.set(t,{ref:c,inizio:stat(),entrante:punto(c.p),bloccante:punto(c.m),copertura:punto(c.copertura)});
            }
            if(g.state==='play'&&g.possTeam&&g.time-g.possT>=6&&!T.some(t=>t.players.some(p=>p.excluded||p.uscendo))&&Math.abs(g.possTeam.dir*12.5-B.x)<=9.2){
              const a=g.possTeam.players.filter(p=>!p.isGK),coppie=[];let sotto1=0,sotto16=0;
              for(let a0=0;a0<a.length;a0++)for(let b0=a0+1;b0<a.length;b0++){const d=Math.hypot(a[a0].x-a[b0].x,a[a0].z-a[b0].z);if(d<1)sotto1++;if(d<1.6){sotto16++;coppie.push({a:punto(a[a0]),b:punto(a[b0]),d:n(d)});}}
              r.secondiSchierata+=dt;r.coppieSecondiSotto1+=dt*sotto1;r.coppieSecondiSotto16+=dt*sotto16;
              if(sotto1)r.secondiCoppiaSotto1+=dt;if(sotto16)r.secondiCoppiaSotto16+=dt;
              r.massimoCoppieSotto1=Math.max(r.massimoCoppieSotto1,sotto1);r.massimoCoppieSotto16=Math.max(r.massimoCoppieSotto16,sotto16);
              if(sotto1&&g.time-ultimaFoto>=20&&r.esempiSovrapposizione.length<12){r.esempiSovrapposizione.push({...stat(),coppie});ultimaFoto=g.time;}
            }
            prevBallKind=B.kind;prevBallState=B.state;prevShooter=B.shooter;
            prenotaFoto();
            if(sequenzaFoto&&sequenzaFoto.prossima<5&&r.frame>=sequenzaFoto.frame0+sequenzaFoto.offset[sequenzaFoto.prossima])
              return{fine:false,foto:true,frame:r.frame,periodo:g.period};
          }
          return{fine:g.state==='over'||r.frame>=60*60*20,frame:r.frame,periodo:g.period};
        },
        foto(){
          const s=sequenzaFoto;if(!s||s.prossima>=5)throw Error('Nessuna foto in attesa');
          const t=s.t,b=t.blocco,d=marcatore(s.entrante);
          H.renderer.info.reset();H.renderer.render=disegna;
          let png;try{H.__ridisegna();png=H.renderer.domElement.toDataURL('image/png');}finally{H.renderer.render=()=>{};}
          const dati={iniziale:s.iniziale,offsetSecondi:s.offset[s.prossima]/60,offsetGioco:n(g.time-s.tempo0),frame:r.frame,...stat(),stato:g.state,
            replayAttivo:!!H.replay.statoReplay(),possesso:g.possTeam?.short??null,stessoPossesso:poss?.squadra===t.short&&poss.inizio.tempo<=s.tempo0,
            entrante:descrivi(s.entrante),marcatore:descrivi(d),vantaggio:d?n((s.entrante.x-d.x)*t.dir):null,
            ricezioneDopoT0:!!s.entrante.ricevutoPassaggio&&s.entrante.ricevutoT>s.ricevutoPrima,
            blocco:b?{fase:b.fase??null,fatto:!!b.fatto,fino:n(b.fino),chi:descrivi(b.chi),entrante:id(b.entrante),difensore:descrivi(b.su),
              punto:b.punto??null,via:b.via??null,uscita:b.uscita??null}:null,
            palla:{stato:B.state,tipo:B.kind,x:n(B.x),y:n(B.y),z:n(B.z),vx:n(B.vx),vy:n(B.vy),vz:n(B.vz),
              portatore:id(B.holder),tiratore:id(B.shooter),destinatario:id(B.target),tx:Number.isFinite(B.tx)?n(B.tx):null,tz:Number.isFinite(B.tz)?n(B.tz):null},
            attaccanti:t.players.map(descrivi),difensori:T[1-t.idx].players.map(descrivi),
            eventiPossesso:poss?{passaggi:poss.passaggi.filter(p=>p.tempo>=s.tempo0),ricezioni:poss.ricezioni.filter(p=>p.tempo>=s.tempo0),tiri:poss.tiri.filter(p=>p.tempo>=s.tempo0)}:null,
            camera:{posizione:H.camera.position.toArray(),quaternion:H.camera.quaternion.toArray(),fov:H.camera.fov},
            budget:{chiamate:H.renderer.info.render.calls,triangoli:H.renderer.info.render.triangles,corpiCompleti:!H.senzaCorpi}};
          s.prossima++;return{png,dati};
        },
        risultato(){
          chiudiPoss();chiudiAz();for(const t of tagli.values()){termine(t,'fine-gara');delete t.ref;r.movimenti.push(t);}for(const b of bloccati.values()){b.fine=stat();b.fatto=!!b.ref.fatto;delete b.ref;r.blocchi.push(b);}
          for(const p of preparazioni.values()){p.fine=stat();p.esito='fine-gara';delete p.ref;r.preparazioni.push(p);}
          r.statoFinale=g.state;r.squadre=T.map((t,i)=>({squadra:t.short,gol:t.score,tiri:H.v046.statPartita.squadre[i].tiri,statistiche:H.v046.statPartita.squadre[i]}));
          r.sequenzaFoto=sequenzaFoto?{iniziale:sequenzaFoto.iniziale,fotogrammi:sequenzaFoto.prossima}:null;
          for(const k of ['secondiSchierata','secondiCoppiaSotto1','secondiCoppiaSotto16','coppieSecondiSotto1','coppieSecondiSotto16'])r[k]=n(r[k]);
          r.riepilogo={possessi:r.possessi.length,azioni:r.azioni.length,passaggi:r.possessi.reduce((s,p)=>s+p.passaggi.length,0),ritorni:r.possessi.reduce((s,p)=>s+p.passaggi.filter(e=>e.ritorno).length,0),ritorniSenzaProgresso:r.possessi.reduce((s,p)=>s+p.passaggi.filter(e=>e.ritornoSenzaProgresso).length,0),scadenze:r.azioni.filter(a=>a.esito==='tempo').length,passaggiUltimi3s:r.possessi.reduce((s,p)=>s+p.passaggi.filter(e=>Math.min(e.shot,e.clock)<3).length,0),entrate:r.movimenti.length,entrateRicevute:r.movimenti.filter(e=>e.ricezioni.length).length,entrateConTiro:r.movimenti.filter(e=>e.tiri.length).length,blocchi:r.blocchi.length,blocchiFatti:r.blocchi.filter(b=>b.fatto).length,blocchiConRicezione:r.blocchi.filter(b=>b.ricezioni.length).length,blocchiConTiro:r.blocchi.filter(b=>b.tiri.length).length,passaggiBoa:r.possessi.reduce((s,p)=>s+p.passaggi.filter(e=>e.boa).length,0)};
          r.riepilogo.chiamateP=r.blocchi.filter(b=>b.chiamata==='P').length;
          r.riepilogo.preparazioniAnnullate=r.preparazioni.filter(p=>p.esito!=='avviata').length;
          return r;
        },
      };
    },{seme:semi[k],cercaFoto:foto&&!fotoPrenotate?'servito':false});
    let fine=false,periodo=0;while(!fine){
      const s=await pg.evaluate(()=>window.__sondaAttacco.avanza(600));fine=s.fine;
      if(s.periodo!==periodo){periodo=s.periodo;console.log(`Seme${semi[k]}: ${periodo}°tempo`);}
      if(s.foto){const f=await pg.evaluate(()=>window.__sondaAttacco.foto());fotoPrenotate=true;
        const nome=`seme-${semi[k]}-entrata-t${f.dati.offsetSecondi}.png`;fs.writeFileSync(path.join(foto,nome),Buffer.from(f.png.split(',')[1],'base64'));
        out.foto.push({seme:semi[k],file:nome,...f.dati});
      }
    }
    const r=await pg.evaluate(()=>window.__sondaAttacco.risultato());r.errori=[...new Set(errori)];completaSeguito(r);out.partite.push(r);
    console.log(JSON.stringify({seme:semi[k],stato:r.statoFinale,...r.riepilogo,squadre:r.squadre.map(t=>({squadra:t.squadra,gol:t.gol,tiri:t.tiri})),errori:r.errori}));await pg.close();
  }
}finally{if(browser)await browser.close();await new Promise(r=>server.httpServer.close(r));}
out.secondiReali=+((Date.now()-started)/1000).toFixed(2);out.esitoTecnico=out.partite.length===2&&out.partite.every(p=>p.statoFinale==='over'&&!p.errori.length)?'completo':'incompleto';
if(salva){fs.mkdirSync(path.dirname(path.resolve(salva)),{recursive:true});fs.writeFileSync(salva,JSON.stringify(out,null,2)+'\n');}
if(foto)fs.writeFileSync(path.join(foto,'sequenza.json'),JSON.stringify({metodo:out.metodo.foto,foto:out.foto,nota:out.foto.length?'Esito reale riportato nelle foto e negli eventi; nessun tiro o gol garantito.':'Nessuna sequenza idonea osservata, nessuna scena imposta.'},null,2)+'\n');
console.log(`Sonda${out.esitoTecnico} in${out.secondiReali}s${salva?' · '+salva:''}`);if(out.esitoTecnico!=='completo')process.exitCode=1;
