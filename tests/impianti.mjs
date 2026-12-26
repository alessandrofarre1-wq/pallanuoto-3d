// Impianti nel gioco (v1.47) su un iPhone in orizzontale: la tendina Piscina monta l'impianto alla partenza; ogni
// impianto, in tutte e quattro le visuali, resta sotto i limiti di Ale (<100 chiamate, <150.000 triangoli) con la vasca in vista
// (la camera lontana non resta chiusa dietro una parete o un soffitto); un solo oggetto per i dintorni, mai più triangoli di quelli
// del mare; il ritorno «Sul mare» rimette l'oggetto, le luci e i colori di sempre; due giri completi non lasciano geometrie o
// immagini in memoria. Nelle competizioni la piscina la decide la squadra di casa e la tendina è bloccata.
// La partita usa un seme fisso (--seme=N per provarne altri): con Math.random la regia inquadrava ogni volta un'azione diversa e
// la quota d'acqua cambiava da un giro all'altro (35% una volta su GitHub). Se la vasca non è in vista la foto va in
// tests/screenshot/impianti/, nell'artefatto della CI.
// Uso: node tests/impianti.mjs [--no-build] [--foto=<cartella>] [--seme=N] [--impianto=id] [--dist=<cartella>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { misuraCampoInTV } from './impianti-vista-tv.mjs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { IMPIANTI, IMPIANTO_CLUB } from '../src/dati/impianti.js';
const outDir=process.argv.find(a=>a.startsWith('--dist='))?.slice(7)||'dist';
if(!process.argv.includes('--no-build')) await build({logLevel:'warn',build:{outDir}});
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:4396}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out=process.argv.find(a=>a.startsWith('--foto='))?.slice(7), seme=+(process.argv.find(a=>a.startsWith('--seme='))?.slice(7)||1);
const cartellaErrori='tests/screenshot/impianti';
if(out)fs.mkdirSync(out,{recursive:true});
const ID=IMPIANTI.map(i=>i.id), singolo=process.argv.find(a=>a.startsWith('--impianto='))?.slice(11);
if(singolo) assert.ok(ID.includes(singolo),'impianto da verificare presente nel catalogo');
const selezionati=singolo?[singolo]:ID, VISTE=['tv','arena','porta','regia'];
try{
  const context=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  await context.addInitScript(seme=>{
    let a=seme; window.__rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    performance.now=()=>0;window.__f=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__step=n=>{const R=window.__pallanuoto.renderer,draw=R.render;R.render=()=>{};try{for(let i=0;i<n;i++)window.__raf(++window.__f*1000/60);}finally{R.render=draw;}};
    // stato dell'impianto montato: oggetto dei dintorni, luci, foschia, toni, memoria della scheda grafica
    window.__leggi=()=>{
      const H=window.__pallanuoto; let s=H.ball3d; while(s.parent) s=s.parent;
      const luoghi=s.children.filter(o=>/^(Dintorni|Impianto)/.test(o.name)), emi=s.children.find(o=>o.isHemisphereLight);
      const tri=o=>(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;
      const arena=s.children.find(o=>o.name.startsWith('Arena —')), pareti=s.getObjectByName('Pareti della vasca');
      const riflesso=s.getObjectByName('Superficie della vasca').material.uniforms;
      return { asseRiflesso:riflesso.uAsseSala.value, cartaRiflessa:riflesso.uCartaSala.value===luoghi[0]?.material.map,
        bordo:arena.geometry.drawRange.start<arena.userData.primoVerticeTribune, pareti:pareti.visible, attuale:H.impianti.attuale(), luoghi:luoghi.map(o=>o.name), triangoli:luoghi.map(tri),
        cielo:[emi.color.getHex(),emi.groundColor.getHex(),+emi.intensity.toFixed(3)],
        direzionali:s.children.filter(o=>o.isDirectionalLight).map(l=>[l.color.getHex(),+l.intensity.toFixed(3)]),
        nebbia:[s.fog.color.getHex(),s.fog.near,s.fog.far], esposizione:H.renderer.toneMappingExposure, ambiente:s.environmentIntensity,
        sfondo:H.renderer.getClearColor(s.fog.color.clone()).getHex(), memoria:{...H.renderer.info.memory} };
    };
    // fuori dalle riprese del gol e dalle esultanze, che hanno le loro inquadrature (si saltano come farebbe il giocatore)
    window.__calma=()=>{
      const H=window.__pallanuoto;
      for(let i=0;i<80;i++){ const s=H.replay.statoReplay(); if(!s) return true; H.replay.richiediSaltoReplay(); window.__step(30); }
      return false;
    };
    // quota di pixel d'acqua in una foto piccola della tela: la vasca deve occupare buona parte del quadro
    window.__acqua=()=>{
      const H=window.__pallanuoto; H.__ridisegna();
      const r=H.renderer.info.render, c=document.createElement('canvas'); c.width=84; c.height=39;
      const x=c.getContext('2d'); x.drawImage(H.renderer.domElement,0,0,84,39);
      const d=x.getImageData(0,0,84,39).data; let n=0;
      for(let i=0;i<d.length;i+=4) if(d[i+2]>d[i]+40&&d[i+1]>d[i]+10) n++;
      return { calls:r.calls, triangoli:r.triangles, acqua:n/(84*39) };
    };
  },seme);
  let page=await context.newPage();
  const errori=[], registraErrore=e=>{errori.push(e.message);console.error(e.stack);};
  page.on('pageerror',registraErrore);
  const foto=async(nome,cartella=out)=>{ if(!cartella) return; fs.mkdirSync(cartella,{recursive:true}); const d=await page.evaluate(()=>{const H=window.__pallanuoto;H.__ridisegna();return H.renderer.domElement.toDataURL('image/png');}); fs.writeFileSync(`${cartella}/${nome}.png`,Buffer.from(d.split(',')[1],'base64')); };
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  const iniziale=await page.evaluate(()=>window.__leggi());
  assert.equal(iniziale.attuale,'mare','all’avvio la piscina di sempre');
  assert.equal(iniziale.luoghi.length,1,'un solo oggetto per i dintorni');
  assert.match(iniziale.luoghi[0],/^Dintorni/,'all’avvio i dintorni del mare');

  // ---------- partita veloce: la tendina sceglie e la partenza monta ----------
  await page.locator('#vHome .m-cta').click(); await page.locator('#vSquadre .m-cta').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'impostazioni');
  assert.equal(await page.locator('#selPiscina').isDisabled(),false,'partita veloce: la tendina si usa');
  assert.deepEqual(await page.locator('#selPiscina option').evaluateAll(o=>o.map(x=>x.value)),ID,'catalogo completo nella tendina');
  await page.selectOption('#selPiscina','storica');
  assert.equal(await page.evaluate(()=>localStorage.getItem('pallanuoto-piscina')),'storica','la scelta resta salvata');
  assert.equal(await page.evaluate(()=>window.__pallanuoto.impianti.attuale()),'mare','la tendina da sola non monta niente');
  await page.locator('#goBtn').click();
  const storica=await page.evaluate(()=>window.__leggi());
  assert.equal(storica.attuale,'storica','alla partenza la piscina scelta');
  assert.equal(storica.luoghi.length,1); assert.match(storica.luoghi[0],/storica/);

  // ---------- gli impianti in tutte le visuali ----------
  const misure={}, triangoliMare=iniziale.triangoli[0];
  await page.evaluate(()=>window.__step(120));
  if(out){
    const inquadrature={
      'foro-italico':[[12.6,4.35,1.1],[-22.4,5.25,.1]], 'stadio-roma':[[14,7.8,11],[-16,4.5,-18]],
      bianchi:[[13.7,7.15,-15.8],[-13.2,3.8,11.3]], monumentale:[[13.8,4.6,-7.2],[-19,5.1,1.3]],
      scandone:[[9,4.2,3.3],[-25,5.2,-4]], sciorba:[[10,3.8,8],[-8,4.6,-20]],
      sella:[[-5.5,4.2,5],[6,3.4,-38]], 'su-siccu':[[13,4.3,9],[-24,3.8,-9]],
    };
    for(const [id,vista] of Object.entries(inquadrature)){
      if(!selezionati.includes(id)) continue;
      await page.evaluate(id=>window.__pallanuoto.impianti.imposta(id),id);
      const d=await page.evaluate(async([posizione,mira])=>{
        const H=window.__pallanuoto;
        let scena=H.ball3d; while(scena.parent) scena=scena.parent;
        await scena.children.find(o=>o.userData.panoramaPronto)?.userData.panoramaPronto;
        // Lo stesso istante e il normale aggiornamento camera/persone, così
        // anche i tifosi che rientrano nell'inquadratura vengono disegnati.
        const precedente=H.vista, ora=window.__f*1000/60;
        try{
          H.vista={pos:posizione,look:mira,fov:61};
          window.__raf(ora);
          return H.renderer.domElement.toDataURL('image/jpeg',.93);
        }finally{
          H.vista=precedente;window.__raf(ora);
        }
      },vista);
      fs.writeFileSync(out+'/'+id+'-impianto.jpg',Buffer.from(d.split(',')[1],'base64'));
    }
  }
  for(const id of selezionati){
    let dettagliSpaccato;
    await page.evaluate(id=>window.__pallanuoto.impianti.imposta(id),id);
    if(id==='foro-italico'||id==='sella'){
      const dipinto=await page.evaluate(()=>{
        let scena=window.__pallanuoto.ball3d;
        while(scena.parent) scena=scena.parent;
        return scena.children.find(o=>o.userData.panoramaPronto)?.userData.panoramaPronto;
      });
      assert.equal(dipinto,true,id+': decorazione locale decodificata e dipinta sull’atlante');
    }
    if(id==='foro-italico'||id==='monumentale'){
      // Stessa scena e stesso istante: il controcampo guarda la torre,
      // la camera del portiere guarda il gioco da dietro quelle stesse pedane.
      const spaccato=await page.evaluate(()=>{
        const H=window.__pallanuoto;
        let scena=H.ball3d;while(scena.parent) scena=scena.parent;
        const luogo=scena.children.find(o=>o.name.startsWith('Impianto')), intera=luogo.geometry;
        const tipo=intera.attributes.aTipo, senzaTorre=intera.clone(), indici=[];
        const n=intera.index?.count??tipo.count;
        for(let i=0;i<n;i++){
          const v=intera.index?intera.index.getX(i):i;
          if(tipo.getX(v)!==4&&tipo.getX(v)!==5)indici.push(v);
        }
        senzaTorre.setIndex(indici);
        const camera=H.camera.clone(), stampa=document.createElement('canvas');
        stampa.width=240;stampa.height=Math.round(240/camera.aspect);
        const ctx=stampa.getContext('2d',{willReadFrequently:true});
        function fotogramma(geometria){
          luogo.geometry=geometria;H.renderer.render(scena,camera);
          ctx.drawImage(H.renderer.domElement,0,0,stampa.width,stampa.height);
          return ctx.getImageData(0,0,stampa.width,stampa.height).data;
        }
        function confronto(posizione,bersaglio,fov){
          camera.position.set(...posizione);camera.lookAt(...bersaglio);camera.fov=fov;
          camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
          const prima=fotogramma(intera), dopo=fotogramma(senzaTorre);
          let differenti=0, acqua=0;
          for(let i=0;i<prima.length;i+=4){
            if(Math.abs(prima[i]-dopo[i])+Math.abs(prima[i+1]-dopo[i+1])+Math.abs(prima[i+2]-dopo[i+2])>18)differenti++;
            if(prima[i+2]>prima[i]+40&&prima[i+1]>prima[i]+10)acqua++;
          }
          return {differenti,pixel:prima.length/4,acqua:acqua*4/prima.length};
        }
        try{
          return {fronte:confronto([2.4,4.0,1.0],[-22.4,5.25,.1],50),
            campo:confronto([-25.6,7.3,0],[.5,.1,0],40),vertici:n-indici.length};
        }finally{
          luogo.geometry=intera;senzaTorre.dispose();H.__ridisegna();
        }
      });
      assert.ok(spaccato.vertici>0&&spaccato.fronte.differenti>spaccato.fronte.pixel*.005,
        id+': torre visibile dalla vasca '+JSON.stringify(spaccato));
      // Il bordo antialias lascia qualche pixel differente tra una mesh con
      // e senza indice. Ammetti al massimo 6 pixel su 10.000 e comunque
      // meno di un ottantesimo dell'effetto reale misurato davanti alla torre.
      const tolleranza=Math.min(spaccato.campo.pixel*.0006,spaccato.fronte.differenti/80);
      assert.ok(spaccato.campo.differenti<=tolleranza&&spaccato.campo.acqua>.30,
        id+': tuffi fuori dal quadro dietro porta '+JSON.stringify(spaccato));
      dettagliSpaccato={pixel:spaccato.campo.pixel,torreVisibile:spaccato.fronte.differenti,
        residuiDietroPorta:spaccato.campo.differenti,acquaDietroPorta:spaccato.campo.acqua};
    }
    if(id==='scandone'||id==='monumentale'){
      // La geometria delle due tribune è simile, l'atlante dell'impianto
      // deve però arrivare al materiale: alla Scandone blu/rosso, a Torino bianco.
      const colori=await page.evaluate(()=>{
        let scena=window.__pallanuoto.ball3d;while(scena.parent) scena=scena.parent;
        const carta=scena.children.find(o=>o.name.startsWith('Impianto')).material.map.image;
        const x=carta.getContext('2d'), blu=x.getImageData(157,761,890,1).data;
        const rosso=x.getImageData(1091,761,940,1).data, tab=x.getImageData(1234,530,1,1).data;
        const conta=(d,colore)=>{
          let n=0;
          for(let i=0;i<d.length;i+=4) if(d[i+3]>220&&colore(d[i],d[i+1],d[i+2]))n++;
          return n;
        };
        return {blu:conta(blu,(r,g,b)=>b>r+35&&g>r+18),rosso:conta(rosso,(r,g,b)=>r>g+32&&r>b+25),
          bianco:conta(blu,(r,g,b)=>Math.min(r,g,b)>184&&Math.max(r,g,b)-Math.min(r,g,b)<35),tabellone:tab[3]>220&&Math.max(...tab.slice(0,3))<70};
      });
      if(id==='scandone') assert.ok(colori.blu>400&&colori.rosso>400&&colori.tabellone,'Napoli: settori blu e rossi e tabellone nell’atlante');
      else assert.ok(colori.bianco>320&&colori.blu===0,'Torino: poltroncine bianche sui due lati');
    }
    if(id==='monumentale'){
      const testata=await page.evaluate(()=>{
        let scena=window.__pallanuoto.ball3d;while(scena.parent) scena=scena.parent;
        const p=scena.children.find(o=>o.name.startsWith('Impianto')).geometry.attributes.position;
        const pedane=new Set(), finestre=new Set();
        for(let i=0;i<p.count;i+=3){
          const vertici=[i,i+1,i+2], z=vertici.map(j=>p.getZ(j)), y=p.getY(i);
          // Piani calpestabili che si sporgono dalla torre e ne attraversano l’asse.
          if(vertici.every(j=>p.getX(j)>-24&&p.getX(j)<-17&&Math.abs(p.getY(j)-y)<.005)&&
            Math.min(...z)<-1&&Math.max(...z)>1&&Math.abs(Math.round(y)-y)<.025)pedane.add(Math.round(y));
          // I finestroni scendono quasi alla loggia e arrivano sopra la pedana alta.
          const quote=vertici.map(j=>p.getY(j));
          if(vertici.every(j=>p.getX(j)<-28.5&&Math.abs(p.getZ(j))>5&&Math.abs(p.getZ(j))<14)&&
            Math.min(...quote)<4&&Math.max(...quote)>11)finestre.add(Math.sign(z[0]));
        }
        return {pedane:[...pedane].sort((a,b)=>a-b),finestre:[...finestre].sort((a,b)=>a-b)};
      });
      assert.deepEqual(testata,{pedane:[3,5,10],finestre:[-1,1]},'Torino: torre a 3, 5 e 10 m tra i due finestroni di testata');
    }
    if(id==='foro-italico'){
      // Legge la mesh già montata: solo le due testate usano grandi gruppi figurati.
      const muri=await page.evaluate(()=>{
        let scena=window.__pallanuoto.ball3d;
        while(scena.parent) scena=scena.parent;
        const {position,uv,aTipo}=scena.children.find(o=>o.userData.panoramaPronto).geometry.attributes;
        const pareti=new Set(), laterali=[];
        for(let i=0;i<position.count;i+=3){
          if(aTipo.getX(i)!==1)continue;
          const vertici=[i,i+1,i+2];
          const u=vertici.reduce((v,j)=>v+uv.getX(j),0)*2048/3;
          const v=(1-vertici.reduce((v,j)=>v+uv.getY(j),0)/3)*1024;
          // Fregio fra 354 e 570 px, figure singole accanto al campione del soffitto.
          if(!(v>354&&v<570)&&!(u>1003&&v>585&&v<832))continue;
          if(vertici.every(j=>position.getX(j)<-24.8))pareti.add('tuffi');
          else if(vertici.every(j=>position.getX(j)>24.8))pareti.add('opposta');
          else for(const j of vertici)laterali.push([position.getX(j),position.getY(j),position.getZ(j)]);
        }
        return {pareti:[...pareti].sort(),laterali};
      });
      assert.deepEqual(muri.pareti,['opposta','tuffi'],'mosaici grandi sulle due testate');
      assert.ok(muri.laterali.length&&muri.laterali.every(([x,y,z])=>x<-21&&y>9&&z<-25),
        'sul lato finestrato: solo il piccolo gruppo in alto vicino alla pedana');
    }
    const stato=await page.evaluate(()=>window.__leggi());
    assert.equal(stato.attuale,id); assert.equal(stato.luoghi.length,1,`${id}: un solo oggetto per i dintorni`);
    assert.ok(stato.triangoli[0]<=triangoliMare,`${id}: ${stato.triangoli[0]} triangoli, non più dei dintorni del mare (${triangoliMare})`);
    assert.equal(stato.bordo,id!=='sella',id+' bordo o pontili');
    assert.equal(stato.pareti,id!=='sella',id+' vasca o mare aperto');
    const asseRiflesso={scandone:1,bianchi:2,monumentale:2}[id]||0;
    assert.equal(stato.asseRiflesso,asseRiflesso,id+' orientamento della parete riflessa');
    assert.equal(stato.cartaRiflessa,asseRiflesso!==0,id+' il riflesso usa la parete dell’impianto attivo');
    misure[id]={triangoli:stato.triangoli[0]};
    if(['foro-italico','bianchi','monumentale','scandone'].includes(id)){
      const campo=await page.evaluate(misuraCampoInTV);
      assert.ok(campo.campioni>2000&&campo.coperti/campo.campioni<.01,
        id+': campo visibile in TV sotto la volta '+JSON.stringify(campo));
      misure[id].campoTV=campo;
    }
    if(dettagliSpaccato)misure[id].spaccato=dettagliSpaccato;
    for(const v of VISTE){
      await page.evaluate(v=>{ const s=document.getElementById('selVisuale'); s.value=v; s.dispatchEvent(new Event('change',{bubbles:true})); },v);
      await page.evaluate(()=>window.__step(45));
      assert.ok(await page.evaluate(()=>window.__calma()),`${id} ${v}: partita in diretta per la foto`);
      const m=await page.evaluate(()=>window.__acqua());
      misure[id][v]=`${m.calls}/${m.triangoli} acqua ${Math.round(m.acqua*100)}%`;
      assert.ok(m.calls<100&&m.triangoli<150000,`${id} ${v}: ${m.calls} chiamate / ${m.triangoli} triangoli (limiti <100 / <150000)`);
      if(m.acqua<=0.4) await foto(`${id}-${v}-acqua-${Math.round(m.acqua*100)}`,cartellaErrori);
      assert.ok(m.acqua>0.4,`${id} ${v}: vasca in vista (${Math.round(m.acqua*100)}% di acqua nel quadro)`);
      await foto(`${id}-${v}`);
    }
  }
  console.log(JSON.stringify(misure,null,1));

  // ---------- ritorno sul mare e memoria ----------
  await page.evaluate(()=>window.__pallanuoto.impianti.imposta('mare'));
  const tornato=await page.evaluate(()=>window.__leggi());
  for(const k of ['luoghi','triangoli','cielo','direzionali','nebbia','esposizione','ambiente','sfondo'])
    assert.deepEqual(tornato[k],iniziale[k],`sul mare di nuovo: ${k} come all’avvio`);
  const giro=async()=>{ for(const id of [...selezionati.filter(id=>id!=='mare'),'mare']) await page.evaluate(id=>{ window.__pallanuoto.impianti.imposta(id); window.__pallanuoto.__ridisegna(); },id); return (await page.evaluate(()=>window.__leggi())).memoria; };
  const primo=await giro(), secondo=await giro();
  assert.deepEqual(secondo,primo,`due giri degli impianti: memoria ferma (${JSON.stringify(primo)})`);

  // ---------- competizione: piscina della squadra di casa, tendina bloccata ----------
  await page.close(); // libera il contesto WebGL e conserva il salvataggio nella stessa sessione
  page=await context.newPage(); page.on('pageerror',registraErrore);
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'commit',timeout:120000});
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  await page.locator('#vHome [data-va="club"]').click();
  await page.locator('#vClub [data-competizione="a1"]').click();
  await page.locator('#nazionaliTorneo [data-nazionale="BRE"]').click();
  await page.locator('#sorteggiaTorneo').click();
  await page.locator('#torneoGioca').click();
  assert.equal(await page.locator('#menu').getAttribute('data-vista'),'impostazioni');
  const tendina=await page.evaluate(()=>{
    const t=JSON.parse(localStorage.getItem('pallanuoto-torneo-a1')), s=document.getElementById('selPiscina');
    const m=t.partite.find(p=>p.golCasa==null&&(p.casa==='BRE'||p.ospite==='BRE'));
    return { valore:s.value, bloccata:s.disabled, nota:document.getElementById('notaPiscina').textContent, casa:m.casa };
  });
  assert.ok(tendina.bloccata,'nelle competizioni la tendina è bloccata');
  assert.match(tendina.nota,/competizione/);
  assert.equal(tendina.valore,IMPIANTO_CLUB[tendina.casa],`A1: piscina della squadra di casa (${tendina.casa})`);
  await page.locator('#goBtn').click();
  assert.equal(await page.evaluate(()=>window.__pallanuoto.impianti.attuale()),tendina.valore,'alla partenza la piscina di casa');
  assert.equal(await page.evaluate(()=>localStorage.getItem('pallanuoto-piscina')),'storica','la scelta della partita veloce resta quella');

  assert.deepEqual(errori,[],'nessun errore nella pagina');
  console.log(`impianti: ok (${selezionati.length} impianti × ${VISTE.length} visuali, seme ${seme})`);
}finally{ await browser.close(); await new Promise(r=>server.httpServer.close(r)); }
