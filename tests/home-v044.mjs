// Home e testi di gioco su iPhone, con barre Safari e margini sicuri simulati.
// Uso: node tests/home-v044.mjs [--foto] [--url=http://127.0.0.1:4454]
// Il server di sviluppo evita di sovrascrivere dist mentre girano le prove del motore.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const FOTO=process.argv.includes('--foto');
const urlArg=process.argv.find(s=>s.startsWith('--url='));
const server=urlArg?null:await createServer({root:ROOT,logLevel:'warn',server:{host:'127.0.0.1',port:4455,strictPort:true}});
if(server) await server.listen();
const url=urlArg?urlArg.slice(6):'http://127.0.0.1:4455';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[];
const fotoDir=path.join(ROOT,'docs/immagini');
if(FOTO) fs.mkdirSync(fotoDir,{recursive:true});
const inVista=(page,sel,sb=0)=>page.locator(sel).evaluateAll((elements,bottom)=>elements.every(e=>{
  const r=e.getBoundingClientRect();return r.x>=-1&&r.right<=innerWidth+1&&r.y>=-1&&r.bottom<=innerHeight-bottom+1;
}),sb);
const pronta=page=>page.waitForFunction(()=>window.__pallanuoto,null,{polling:100,timeout:120000});
async function apri(viewport,touch=true){
  const context=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  await context.addInitScript(()=>{
    performance.now=()=>0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
  });
  const page=await context.newPage();page.on('pageerror',e=>errori.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});await pronta(page);
  // Le schermate provate hanno un fondo opaco. Il canvas coperto non serve alle foto DOM;
  // nasconderlo evita di aspettare il compositore WebGL dopo ogni rotazione simulata.
  await page.addStyleTag({content:'canvas{display:none!important} *{animation:none!important;transition:none!important}'});
  return page;
}
try{
  const touchPage=await apri({width:393,height:852});
  for(const [width,height] of [[393,852],[852,393],[667,320],[667,300]]){
    const page=touchPage;await page.setViewportSize({width,height});
    assert.match(await page.locator('#vHome .home-titolo').textContent(),/CONQUISTA\s+LA COPPA/,'home: obiettivo sportivo chiaro');
    assert.equal(await page.locator('#vHome [data-competizione="mondiali"] small').count(),0,'home: a «Mondiali» basta il nome (v1.81)');
    for(const [sl,sr,st,sb] of height>width?[[0,0,0,0],[0,0,59,34]]:[[0,0,0,0],[44,44,0,21],[59,0,0,21]]){
      await page.evaluate(values=>{
        for(const [name,value] of Object.entries(values)) document.documentElement.style.setProperty(name,value+'px');
      },{'--sl':sl,'--sr':sr,'--st':st,'--sb':sb});
      assert.ok(await inVista(page,'#vHome .modalita-home button',sb),`${width}×${height} safe ${sl}/${sr}/${st}/${sb}: tre scelte visibili`);
      assert.ok(await inVista(page,'#vHome .home-link button',sb),`${width}×${height}: Bacheca, Comandi, Informazioni e Crediti sopra il margine sicuro`);
      assert.ok(await page.locator('#vHome .h-azioni').evaluate(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth;}),`${width}×${height}: scelte e testo contenuti in larghezza`);
      if(height>width){
        const image=await page.locator('#vHome .eroe img').evaluate(e=>{
          const r=e.getBoundingClientRect(),scale=Math.min(r.width/e.naturalWidth,r.height/e.naturalHeight);
          const paintedWidth=e.naturalWidth*scale;
          return {centro:r.x+r.width/2,sinistra:r.x+(r.width-paintedWidth)/2,destra:r.x+(r.width+paintedWidth)/2};
        });
        assert.ok(Math.abs(image.centro-width/2)<1&&image.sinistra>=0&&image.destra<=width,'portrait: immagine centrata e nessun taglio laterale di volto, braccio o pallone');
      }
      console.log(`PASS home ${width}×${height} · margini ${sl}/${sr}/${st}/${sb}`);
      if(FOTO&&sl===0&&sr===0&&st===0&&sb===0&&height>320) await page.screenshot({path:path.join(fotoDir,`v044-home-${width}x${height}.png`),timeout:120000});
    }
  }
  // v1.51-v1.53: aperto dalla schermata Home di iPhone 14 Pro (iOS 26, fascia dell'orologio 59 px). La pagina si vede solo per
  // 100dvh = 852 - 59 = 793 px: la striscia in fondo WebKit non la disegna, mentre 100lvh vale lo schermo intero. Qui la pagina è
  // alta 793 e il menu, come sul telefono, 852. La v1.51 allungava le schermate a 852 e Bacheca · Comandi · Informazioni e il
  // CONTINUA delle squadre finivano nella striscia invisibile (foto di Ale della v1.52, Pro Recco salvata).
  {
    const page=touchPage;await page.setViewportSize({width:393,height:793});
    await page.addStyleTag({content:'#menu{height:852px!important}'});
    await page.evaluate(()=>{const d=document.documentElement;d.classList.add('ios-installata');d.style.setProperty('--st','59px');d.style.setProperty('--sb','34px');
      d.style.setProperty('--fondo','0px');});      // sul telefono 100lvh - 100dvh = 59: la striscia in fondo è già fuori dalla pagina
    const misura=()=>page.evaluate(()=>{const v=document.getElementById('vHome'),r=s=>document.querySelector(s).getBoundingClientRect();
      return {vista:v.getBoundingClientRect().height,scorre:v.scrollHeight-v.clientHeight,logo:r('#vHome .h-logo'),eroe:r('#vHome .eroe'),titolo:r('#vHome .home-titolo'),link:r('#vHome .home-link'),alto:innerHeight};});
    const m=await misura();
    assert.ok(Math.abs(m.vista-m.alto)<1,'dalla Home: la schermata è alta quanto la parte che si vede '+JSON.stringify([m.vista,m.alto]));
    assert.ok(m.logo.top>=88,'dalla Home: logo sotto la fascia dell’orologio '+m.logo.top);
    assert.ok(m.eroe.top>=m.logo.bottom&&m.eroe.top-m.logo.bottom<20,'dalla Home: giocatore subito sotto il logo '+JSON.stringify([m.logo.bottom,m.eroe.top]));
    assert.ok(m.titolo.top>m.eroe.top+m.eroe.height*.5,'dalla Home: il titolo non copre viso e palla '+JSON.stringify([m.eroe.top,m.titolo.top]));
    assert.ok(m.link.bottom<=m.alto&&m.link.bottom>m.alto-50,'dalla Home: Informazioni in vista e niente vuoto in fondo '+JSON.stringify([m.link.bottom,m.alto]));
    // con uno, due o quattro tornei salvati (v1.52: le schede «Continua» su due colonne) tutto resta nello schermo senza scorrere
    for(const n of [1,2,4]){
      const pieno=await page.evaluate(async n=>{
        for(const k of Object.keys(localStorage)) if(k.startsWith('pallanuoto-torneo-')) localStorage.removeItem(k);
        const M=await import('/src/menu.js');
        for(const [tipo,cod] of [['a1','PRO'],['champions','OLY'],['mondiali','ESP'],['europei','ESP']].slice(0,n)) M.creaCampagna(tipo,cod,7);
        M.vai('home');
        const v=document.getElementById('vHome'),r=s=>document.querySelector(s).getBoundingClientRect(),carte=[...document.querySelectorAll('#continuaTornei .continua-torneo')];
        return {carte:carte.length,colonne:new Set(carte.map(c=>Math.round(c.getBoundingClientRect().left))).size,scorre:v.scrollHeight-v.clientHeight,
          logo:r('#vHome .h-logo').top,eroe:r('#vHome .eroe'),titolo:r('#vHome .home-titolo').top,link:r('#vHome .home-link').bottom,alto:innerHeight};
      },n);
      assert.equal(pieno.carte,n,'dalla Home: tornei salvati '+n);
      if(n>1) assert.equal(pieno.colonne,2,'dalla Home: tornei salvati su due colonne '+JSON.stringify(pieno));
      assert.ok(pieno.scorre<=1&&pieno.link<=pieno.alto&&pieno.logo>=88,`dalla Home: con ${n} tornei salvati tutto nello schermo, Informazioni compresa `+JSON.stringify(pieno));
      assert.ok(pieno.titolo>pieno.eroe.top+pieno.eroe.height*.5,`dalla Home: con ${n} tornei il titolo resta sul petto `+JSON.stringify(pieno));
    }
    // Nuova partita: Strategie, Uomo in più e CONTINUA restano sopra la striscia invisibile
    await page.evaluate(async()=>(await import('/src/menu.js')).vai('squadre'));
    const sq=await page.evaluate(()=>({vista:document.getElementById('vSquadre').getBoundingClientRect().bottom,fondo:document.querySelector('#vSquadre .m-fondo').getBoundingClientRect().bottom,alto:innerHeight}));
    assert.ok(Math.abs(sq.vista-sq.alto)<1&&sq.fondo<=sq.alto,'dalla Home: CONTINUA della scelta squadre in vista '+JSON.stringify(sq));
    // v1.54: Ale: «il tap non è preciso, come se tutto fosse shiftato di un tasto». La radice chiede l'altezza dello schermo intero
    // (qui senza margine in alto vale la pagina: nessuno scorrimento) e nelle Opzioni la prova del tocco mostra dove arriva il dito.
    const radice=await page.evaluate(()=>({min:document.documentElement.getBoundingClientRect().height,regola:getComputedStyle(document.documentElement).minHeight,alto:innerHeight,scroll:document.scrollingElement.scrollHeight}));
    assert.ok(/^min\(/.test(radice.regola)&&Math.abs(radice.min-radice.alto)<=1&&radice.scroll<=radice.alto+1,'dalla Home: radice alta quanto lo schermo, pagina ferma '+JSON.stringify(radice));
    await page.evaluate(async()=>(await import('/src/menu.js')).vai('opzioni'));
    await page.locator('#opProve>summary').click();await page.locator('#vaiProvaTocco').click();
    assert.ok(await page.locator('#provaTocco').isVisible(),'prova del tocco: si apre');
    await page.touchscreen.tap(120,300);
    const tocco=await page.evaluate(()=>{const c=document.querySelector('#provaTocco .pt-croce'),o=c.querySelector('i').getBoundingClientRect(),v=c.querySelector('b').getBoundingClientRect();
      return {oriz:o.top+o.height/2,vert:v.left+v.width/2,testo:document.querySelector('#provaTocco .pt-misure').textContent};});
    assert.ok(Math.abs(tocco.oriz-300)<=1&&Math.abs(tocco.vert-120)<=1,'prova del tocco: croce sotto il dito '+JSON.stringify(tocco));
    assert.match(tocco.testo,/^v\d+\.\d+ · app (sì|no)\nschermo \d+ × \d+ · pagina 393 × 793\ndvh \d+ · lvh \d+ · svh \d+\nmargini su \d+ · giù \d+\nscorrimento 0 · vista [\d—/]+\ncorpi [^\n]+\nultimo tocco: x 120 · y 300$/,'prova del tocco: misure dello schermo '+tocco.testo);
    if(FOTO) await page.screenshot({path:path.join(fotoDir,'v154-prova-tocco.png')});
    await page.locator('#provaTocco .pt-chiudi').click();
    assert.ok(await page.locator('#provaTocco').isHidden(),'prova del tocco: si chiude');
    // v1.56 (Ale: «la regola della homepage la devi usare in tutte le schermate, così evito di avere i tasti dove c'è quella
    // trasparenza»). Ogni schermata, con la pagina corta (793, la striscia in fondo è già fuori) e con quella intera (852, sotto c'è
    // la linea Home): nessun tasto sopra gli 88 px o nella fascia in fondo, all'inizio e a fine scorrimento.
    for(const [alto,fondo] of [[793,0],[852,34]]){
      await page.setViewportSize({width:393,height:alto});
      const esiti=await page.evaluate(async fondo=>{
        document.documentElement.style.setProperty('--fondo',fondo+'px');
        const M=await import('/src/menu.js'),H=window.__pallanuoto,out=[];
        const viste=[...document.querySelectorAll('#menu .vista')].map(v=>v.id);
        const nomi={vNazionale:'nazionale',vClub:'club',vCarriera:'carriera',vTorneo:'torneo',vConvocazione:'convocazione',vBacheca:'bacheca',vSquadre:'squadre',vImpostazioni:'impostazioni',
          vStrategie:'strategie',vUomo:'uomo',vComandi:'comandi',vInfo:'info',vOpzioni:'opzioni',vProvaTasti:'provatasti',vPausa:'pausa',vIntervallo:'intervallo',vTattiche:'tattiche',vPanchina:'panchina',vFine:'fine'};
        for(const id of viste){
          if(id==='vHome'||id==='vCerimonia') continue;      // la home ha già la sua prova; la premiazione solo il tasto Salta, qui sotto
          try{ M.vai(nomi[id]); }catch(e){ /* schermata senza dati: si guarda solo la cornice */ document.querySelectorAll('#menu .vista.on').forEach(v=>v.classList.remove('on')); document.getElementById(id).classList.add('on'); }
          const v=document.getElementById(id),r=v.getBoundingClientRect(),fuori=[];
          for(const giu of [false,true]){
            v.scrollTop=giu?v.scrollHeight:0;
            for(const b of v.querySelectorAll('button,select,input,a')){
              const q=b.getBoundingClientRect(); if(!q.width||!q.height||!b.checkVisibility()) continue;      // anche dentro un riquadro chiuso
              const su=Math.max(q.top,r.top), sotto=Math.min(q.bottom,r.bottom);      // la parte che si vede: la schermata taglia il resto
              if(sotto<=su) continue;
              if(su<88) fuori.push(['alto',b.id||b.textContent.trim().slice(0,20),Math.round(su)]);
              if(giu&&q.top<innerHeight-fondo&&q.bottom>innerHeight-Math.max(fondo,0)+.5) fuori.push(['fondo',b.id||b.textContent.trim().slice(0,20),Math.round(q.bottom)]);
            }
          }
          out.push({id,su:r.top,giu:r.bottom,fuori});
        }
        document.getElementById('vCerimonia').classList.add('on');
        const salta=document.querySelector('.salta-cerimonia').getBoundingClientRect().top;
        document.getElementById('vCerimonia').classList.remove('on');
        return {out,salta,alto:innerHeight};
      },fondo);
      assert.ok(esiti.out.length>=18,'dalla Home: tutte le schermate '+esiti.out.length);
      for(const e of esiti.out){
        assert.ok(e.su>=88&&e.giu<=esiti.alto+.5,`dalla Home ${alto}: ${e.id} sotto la sfocatura e dentro la pagina `+JSON.stringify([e.su,e.giu]));
        assert.deepEqual(e.fuori,[],`dalla Home ${alto}: ${e.id} senza tasti nelle fasce di iPhone`);
      }
      assert.ok(esiti.salta>=88,'dalla Home: Salta della premiazione sotto la sfocatura '+esiti.salta);
    }
    console.log('PASS tutte le schermate dalla schermata Home · 393×793 e 393×852');
    await page.setViewportSize({width:393,height:793});
    // i tornei di prova si cancellano e la pagina riparte pulita (senza la schermata ridotta di Safari né la classe della Home)
    await page.evaluate(()=>{ for(const k of Object.keys(localStorage)) if(k.startsWith('pallanuoto-torneo-')) localStorage.removeItem(k); });
    await page.reload(); await pronta(page);
    await page.addStyleTag({content:'canvas{display:none!important} *{animation:none!important;transition:none!important}'});
    assert.equal(await page.locator('#continuaTornei .continua-torneo').count(),0,'dalla Home: tornei di prova cancellati');
    console.log('PASS home dalla schermata Home 393×852 · si vedono 793 px');
    // v1.51: la versione del prototipo non è più in fondo alla home ma in Informazioni.
    assert.equal(await page.locator('#vHome .h-versione').count(),0,'home: niente riga della versione');
    assert.match(await page.locator('#vInfo #sub').textContent(),/^Prototipo v\d+\.\d+$/,'Informazioni: versione del prototipo');
  }
  // L'archivio entra con la pagina dei crediti. Un ritorno rapido alla home
  // durante la richiesta non deve rubare il focus né riaprire la vista.
  const linkCrediti=touchPage.locator('#creditiHome'), compaiono=touchPage.locator('#sezioniCrediti .crediti-gruppo');
  let riprendiCatalogo;
  const attesaCatalogo=new Promise(resolve=>{riprendiCatalogo=resolve;});
  let richieste=0;
  await touchPage.route(/\/crediti-catalogo[^/]*\.js(?:\?.*)?$/,async route=>{
    richieste++; await attesaCatalogo; await route.continue();
  });
  const primaRichiesta=touchPage.waitForRequest(/\/crediti-catalogo[^/]*\.js(?:\?.*)?$/);
  await linkCrediti.click();
  await primaRichiesta;
  await touchPage.locator('#vCrediti [data-indietro]').click();
  riprendiCatalogo();
  await touchPage.waitForFunction(()=>!document.getElementById('cercaCrediti').disabled,null,{polling:100});
  assert.ok(await linkCrediti.evaluate(el=>document.activeElement===el),'Uscire durante il caricamento restituisce il focus');
  const crediti=touchPage.locator('#vCrediti'), cerca=touchPage.getByRole('searchbox',{name:'Cerca nei crediti'});
  for(const [width,height] of [[320,568],[667,375],[1280,800]]){
    await touchPage.setViewportSize({width,height});
    await linkCrediti.press('Enter');
    assert.ok(await crediti.isVisible());
    assert.ok(await touchPage.locator('#titoloCrediti').evaluate(el=>document.activeElement===el));
    assert.ok(await compaiono.count()>1);
    assert.ok(await crediti.locator('a').count()===0,'All’ingresso si aprono gli argomenti, senza materializzare i collegamenti');
    assert.ok(await crediti.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'I crediti rientrano nella pagina '+width);
    await cerca.press('Escape');
    assert.ok(await linkCrediti.evaluate(el=>document.activeElement===el),'Ritorno alla voce Crediti');
  }
  assert.equal(richieste,1,'L’archivio viene richiesto alla prima apertura e poi riutilizzato');
  await linkCrediti.click();
  let primaFonte;
  for(const gruppo of await compaiono.all()){
    await gruppo.locator(':scope > summary').press('Enter');
    await gruppo.locator('.crediti-voci').waitFor();
    assert.ok(await gruppo.locator('.crediti-voce').count()<=16);
    const fonti=gruppo.locator('.crediti-fonti').first();
    if(await fonti.count()){
      await fonti.locator('summary').press('Enter');
      const link=fonti.locator('a').first();
      await link.waitFor();
      primaFonte=await link.getAttribute('href');
      assert.ok(await link.getAttribute('target')==='_blank' && (await link.getAttribute('rel')).includes('noopener'));
      assert.ok(await fonti.locator('a').count()<=16,'Anche la singola bibliografia si apre a pagine');
      break;
    }
  }
  assert.ok(primaFonte,'È disponibile almeno una fonte consultabile');
  await cerca.fill('zzzz-nessun-credito-zzzz');
  assert.equal(await touchPage.locator('#statoCrediti').textContent(),'Nessun risultato');
  await cerca.fill(primaFonte);
  assert.ok(await compaiono.count()>0 && !(await touchPage.locator('#statoCrediti').textContent()).includes('Nessun'));
  await cerca.press('Escape');
  await linkCrediti.click();
  assert.equal(await cerca.inputValue(),primaFonte,'Il ritorno conserva la ricerca');
  await touchPage.locator('#vCrediti [data-indietro]').click();
  console.log('PASS Crediti per argomento · telefono e tablet, tastiera, paginazione delle fonti e ritorno rapido');
  // v1.81: quattro momenti della partita, per ogni tasto una frase breve; il comando si riconosce da solo
  await touchPage.locator('#vHome [data-va="comandi"]').click();
  assert.equal(await touchPage.locator('#vComandi').getAttribute('data-modo'),'touch','touch: si apre la scheda Telefono');
  const righe=async p=>p.locator('#cmElenco li').evaluateAll(l=>l.map(e=>e.innerText.replace(/\s+/g,' ').trim()));
  const attacco=(await righe(touchPage)).join('\n');
  assert.match(attacco,/TIRO Tocca per un tiro rapido\..*tirare al volo/,'touch: tiro rapido, finte e tiro al volo');
  assert.doesNotMatch(attacco,/TAGLIO|Spazio/,'touch: niente tasto TAGLIO (tolto dal touch) né tastiera');
  await touchPage.locator('#vComandi [data-momento="rigori"]').click();
  const rigori=(await righe(touchPage)).join('\n');
  // v2.29: un solo movimento per chi tira, il cerchio e la spinta delle gambe per chi para
  assert.match(rigori,/TIRI TU .*Tieni premuto.*levetta.*Rilascia.*anello.*fuori/s,'touch: mira, precisione e che cosa succede se si aspetta troppo');
  assert.match(rigori,/IN PORTA .*cerchio.*levetta.*dito sulla porta.*verde.*TUFFO/s,'touch: il portiere sposta il cerchio e si lancia quando è verde');
  await touchPage.context().close();
  const page=await apri({width:852,height:393},false);
  await page.locator('#vHome [data-va="comandi"]').click();
  assert.equal(await page.locator('#vComandi').getAttribute('data-modo'),'tastiera','desktop: si apre la scheda Tastiera');
  assert.match((await righe(page)).join('\n'),/Spazio Tiro.*D Passaggio/s,'tastiera: tiro e passaggio');
  await page.locator('#vComandi [data-momento="squadra"]').click();
  // v1.28: Q W E chiamano le tre chiamate mostrate a rotazione (non più A, B, C fissi), 4 o R il blocco
  assert.match((await righe(page)).join('\n'),/Q W E Schemi.*4 Blocco/s,'tastiera: schemi e blocco');
  await page.locator('#vComandi .cm-modi [data-modo="pad"]').click();await page.locator('#vComandi [data-momento="attacco"]').click();
  assert.match((await righe(page)).join('\n'),/X Tiro.*A Passaggio/s,'controller: scheda con tiro e passaggio');
  await page.locator('#vComandi [data-indietro]').click();
  await page.locator('#vHome .m-cta').click();await page.locator('#btStrategieSquadre').click();
  await page.locator('#tatticaPrima [data-scheda-tattica="difesa"]').click();await page.locator('#tatticaPrima [data-tattica="difesa"][data-schema="1"]').click();
  assert.match(await page.locator('#tatticaPrima .tp-spiega').textContent(),/Chi tira da fuori ha più spazio/,'tattica: la zona dice che cosa costa');
  await page.locator('#schemaIndietro').click();await page.locator('#vSquadre .m-cta').click();await page.locator('#goBtn').click();
  await page.evaluate(()=>window.__pallanuoto.pausa());
  await page.locator('#vPausa [data-va="tattiche"]').click();
  // v1.81: una domanda alla volta (attacco, difesa, centroboa davanti), con una lavagna sola e la spiegazione della voce scelta
  assert.equal(await page.locator('#tattichePausa [data-scheda-tattica]').count(),3,'pausa: tre domande');
  assert.equal(await page.locator('#tattichePausa svg').count(),1,'pausa: una lavagna');
  await page.locator('#tattichePausa [data-scheda-tattica="centroboa"]').click();
  assert.deepEqual(await page.locator('#tattichePausa .tp-carta').allInnerTexts(),['Zona M','Rientro'],'pausa: le due difese quando il centroboa passa davanti');
  assert.match(await page.locator('#tattichePausa .tp-carta.on').innerText(),/Zona M/,'pausa: zona M di partenza');
  assert.ok(await inVista(page,'#riprendiTattiche'),'pausa: Riprendi sempre visibile');
  if(FOTO) await page.screenshot({path:path.join(fotoDir,'v044-pausa-tattiche-852x393.png'),timeout:120000});
  await page.context().close();assert.deepEqual(errori,[],'nessun errore JavaScript');
  console.log('PASS UI v0.44: home, margini sicuri, comandi touch/tastiera e tattica.');
}finally{
  await browser.close();if(server) await server.close();
}
