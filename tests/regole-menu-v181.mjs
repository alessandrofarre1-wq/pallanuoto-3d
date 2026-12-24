// Regole uniche delle schermate (v1.81). Ale: «io non ho un design system del gioco ma ti devi mettere delle regole, altrimenti sembra tutto
// diverso», «basta considerare quali sono i testi essenziali». In piedi e in orizzontale: tasti alti 52 (voci e passo avanti) o 44 (tutto il
// resto), quattro misure di testo, poche parole, niente sottotitoli sotto i nomi che si capiscono, niente nomi inventati.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const server=await createServer({logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// riquadri con dentro una foto, un giocatore, una squadra o una sfida: la loro altezza la fa quello che mostrano
const RIQUADRI='.es,.fig,.nazionale-card,.sf-sfida,.uomo-slot,.uomo-carta,.uomo-carta *,.op-visuali button,.continua-torneo,.card-sq,.card-sq *,.cambio-lati,#panchinaBox *,#rosa .pc-g';
// parole al massimo per schermata, contate su quelle della v1.81 con poco margine; il training center ha una sfida in più (v1.83), SPRINT due usi in più (v1.84)
const PAROLE={home:45,squadre:80,impostazioni:55,club:15,opzioni:55,pausa:45,info:235,bacheca:25,attacco:60,difesa:60,centroboa:45,uomo:75,panchina:45,allenamento:240,'touch-attacco':105,'touch-difesa':70,'touch-rigori':80,'touch-squadra':75,'tastiera-attacco':122,'pad-squadra':95};
const INVENTATE=/\b(Mezzo destro|Mezzo sinistro|Punto\b|Ala destra|Ala sinistra|Arco e appoggi|appoggi\b|Falso centro|perimetro|scarico|Strategie|Mai provata)/i;
try{
  for(const [verso,width,height,largo] of [['in piedi',390,844],['in orizzontale',844,390],['in orizzontale, carattere largo',844,390,true]]){
    const c=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1}),page=await c.newPage(),errori=[];page.setDefaultTimeout(60000);page.on('pageerror',e=>errori.push(e.message));
    await page.addInitScript(()=>{ window.__rnd=()=>.37;let ora=0;performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
      window.__passi=n=>{const R=window.__pallanuoto.renderer,v=R.render;R.render=()=>{};for(let i=0;i<n;i++){ora+=1000/60;window.__raf(ora);}R.render=v;}; });
    await page.goto(server.resolvedUrls.local[0]);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:90000});
    // il carattere lo mette il telefono: con uno più largo (così è nella prova su GitHub) una voce può andare a capo, ma il tasto resta alto uguale
    await page.addStyleTag({content:'canvas{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}'+(largo?'html,body,#menu,#menu *{font-family:"DejaVu Sans",Verdana,sans-serif!important}':'')});
    await page.evaluate(async()=>{ window.__menu=await import('/src/menu.js'); });
    const guarda=async nome=>{
      const r=await page.evaluate(riquadri=>{
        const v=document.querySelector('#menu .vista.on'),vede=e=>{ const q=e.getBoundingClientRect();return q.width>0&&q.height>0&&e.checkVisibility({checkVisibilityCSS:true}); },home=v.id==='vHome';
        const tasti=[...v.querySelectorAll('button,select,a[href],summary,input:not([type=checkbox]):not([type=range])')].filter(e=>vede(e)&&!e.matches(riquadri)).map(e=>[Math.round(e.getBoundingClientRect().height),e.id||e.textContent.trim().slice(0,24)]);
        const misure=[];let parole=0;const giro=document.createTreeWalker(v,NodeFilter.SHOW_TEXT);
        while(giro.nextNode()){ const n=giro.currentNode,p=n.parentElement;if(!n.data.trim()||!vede(p)||p.closest('svg,option,script,style')) continue;parole+=n.data.trim().split(/\s+/).length;if(p.closest('.freccia,.eroe,.modo-num')||/^[‹›✕★♜\s]+$/.test(n.data)||p.closest('.titolone,.cs-nome,.pausa-squadre strong')) continue;misure.push([parseFloat(getComputedStyle(p).fontSize),n.data.trim().slice(0,24)]); }
        return {id:v.id,home,tasti,misure,testo:v.innerText,parole,fuori:[...v.querySelectorAll('button,select,h2,h3,p,b,small')].filter(e=>vede(e)&&!e.closest('.elenco-sq,.eroe')).map(e=>[e.getBoundingClientRect(),e]).filter(([q])=>q.left<-1||q.right>innerWidth+1).map(([,e])=>e.id||e.textContent.trim().slice(0,24)),
          sotto:[...v.querySelectorAll('.m-voce small,.m-cta small')].filter(vede).map(e=>e.textContent.trim())}; },RIQUADRI);
      const dove=`${nome} ${verso}`;
      assert.deepEqual(r.tasti.filter(([h])=>![44,52].includes(h)&&!(r.home&&h>52)),[],`${dove}: tasti alti 44 o 52`);
      if(!r.home) assert.deepEqual(r.misure.filter(([m])=>![11,13,16,19,26].includes(m)),[],`${dove}: testi da 11, 13, 16 e 19 (26 il titolo)`);
      assert.deepEqual(r.fuori,[],`${dove}: niente esce di lato`);
      assert.doesNotMatch(r.testo,INVENTATE,`${dove}: solo parole della pallanuoto`);
      if(PAROLE[nome]) assert.ok(r.parole<=PAROLE[nome],`${dove}: ${r.parole} parole, al massimo ${PAROLE[nome]}`);
      return r;
    };
    const vai=v=>page.evaluate(v=>window.__menu.vai(v),v),clic=s=>page.locator(s).evaluate(e=>e.click());
    const home=await guarda('home');
    assert.deepEqual(home.sotto,['Serie A1 e Champions'],'home: un sottotitolo solo, dove il nome non basta');
    for(const v of ['impostazioni','squadre','club','info','bacheca','allenamento','carriera','provatasti','opzioni']) await guarda((await vai(v),v));
    // formazione (v1.83): aperta, e con un giocatore toccato
    await vai('squadre');await page.evaluate(()=>{ document.getElementById('rosaBox').open=true; });await guarda('formazione');await clic('#rosa [data-posto="4"]');await guarda('formazione con un giocatore');await clic('#rosa [data-posto="4"]');await page.evaluate(()=>{ document.getElementById('rosaBox').open=false; });
    // opzioni: le visuali si scelgono dalla foto, i suoni con lo stesso interruttore della telecronaca
    await clic('#vOpzioni [data-visuale="arena"]');assert.equal(await page.evaluate(()=>localStorage.getItem('pallanuoto-visuale')),'arena');await clic('#vOpzioni [data-visuale="tv"]');
    assert.ok(await page.locator('#tcScelte').isHidden(),'telecronaca spenta: niente volume né altre scelte');
    assert.equal(await page.locator('#vOpzioni input[role=switch]').evaluateAll(l=>new Set(l.map(e=>e.className)).size),1,'acceso o spento: sempre lo stesso interruttore');
    // comandi: per ogni tasto poche parole, frasi intere
    await vai('comandi');
    for(const modo of ['touch','tastiera','pad']) for(const momento of ['attacco','difesa','rigori','squadra']){
      await clic(`#vComandi .cm-modi [data-modo="${modo}"]`);await clic(`#vComandi [data-momento="${momento}"]`);await guarda(`${modo}-${momento}`);
      const frasi=await page.locator('#cmElenco p').allInnerTexts();
      for(const f of frasi){ assert.match(f,/^[A-ZÈ].*\.$/s,`frase intera: ${f}`);assert.ok(f.split(/\s+/).length<=20,`frase breve: ${f}`); }
    }
    // tattica: una domanda alla volta; ogni voce ha una frase vera
    await vai('squadre');await clic('#btStrategieSquadre');
    for(const domanda of ['attacco','difesa','centroboa']){
      await clic(`#tatticaPrima [data-scheda-tattica="${domanda}"]`);await guarda(domanda);
      for(let i=0;i<await page.locator('#tatticaPrima .tp-carta').count();i++){
        await page.locator('#tatticaPrima .tp-carta').nth(i).evaluate(e=>e.click());
        const [nome,frase]=await page.evaluate(()=>[document.querySelector('#tatticaPrima .tp-carta.on b').textContent,document.querySelector('#tatticaPrima .tp-spiega p').textContent]);
        assert.match(frase,/^[A-ZÈ].*\.$/s,`${nome}: ${frase}`);assert.ok(frase.split(/\s+/).length<=22,`${nome}: ${frase.split(/\s+/).length} parole`);
      }
    }
    await clic('#tatticaPrima [data-scheda-tattica="attacco"]');await clic('#btUomoStrategie');await guarda('uomo');
    // le cose che si capiscono dal disegno: tre posti, uno acceso; frecce sul giocatore da trascinare; difensori da accendere
    assert.deepEqual(await page.locator('#uomoScelti [data-posto]').evaluateAll(l=>l.map(e=>e.getAttribute('aria-selected'))),['true','false','false']);
    await clic('#uomoNuovo');assert.equal(await page.locator('#uomoPiscina .maniglie').count(),1,'frecce intorno al giocatore toccato');await guarda('uomo-crea');await clic('#uomoAnnulla');await clic('#uomoIndietro');
    await clic('#tatticaPrima [data-scheda-tattica="difesa"]');await clic('#tatticaPrima .tp-carta[data-schema="2"]');await clic('#tatticaPrima [data-apri="aiuti"]');
    const aiuti=()=>page.locator('#tatticaPrima [data-aiuto]').evaluateAll(l=>l.map(e=>[e.dataset.aiuto,e.getAttribute('aria-pressed')]).filter(x=>x[1]==='true').map(x=>x[0]).sort().join());
    const primaAiuti=await aiuti();assert.equal(await page.locator('#tatticaPrima [data-aiuto]').count(),5,'cinque difensori da accendere');assert.equal(await page.locator('#tatticaPrima .aiuta').count(),primaAiuti.split(',').length,'una freccia per ogni difensore acceso');
    await page.locator('#tatticaPrima [data-aiuto="1"]').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.notEqual(await aiuti(),primaAiuti);
    assert.ok((await page.locator('#tatticaPrima [data-aiuto] .tocco').evaluateAll(l=>Math.min(...l.map(e=>e.getBoundingClientRect().width))))>=43.5,'difensori grandi abbastanza per il dito');
    await clic('#tatticaPrima [data-scheda-tattica="centroboa"]');assert.equal(await page.locator('#tatticaPrima .tp-quando .tp-tasto b').innerText(),await page.locator('#tatticaPrima .tp-carta.on b').innerText(),'il tasto disegnato è quello che compare in partita');
    // torneo: il tasto per partire si vede senza scorrere
    await vai('home');await clic('[data-competizione=mondiali]');await guarda('nazionale');
    assert.ok(await page.locator('#sorteggiaTorneo').evaluate(e=>{ const q=e.getBoundingClientRect();return q.bottom<=innerHeight&&q.top>0; }),'Sorteggia sempre in vista');
    await clic('#sorteggiaTorneo');await guarda('torneo');
    // pausa e intervallo: i nomi bastano; in orizzontale si vedono tutte le voci
    await vai('home');await page.evaluate(()=>{ window.__pallanuoto.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();window.__passi(300);window.__pallanuoto.pausa(); });
    const pausa=await guarda('pausa');assert.deepEqual(pausa.sotto,[],'pausa: niente sottotitoli');
    assert.ok(await page.locator('#esciPartita').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),`pausa ${verso}: tutte le voci in vista`);
    for(const v of ['intervallo','tattiche']) await guarda((await vai(v),v));
    await vai('pausa');await clic('#vaiPanchina');await guarda('panchina');
    assert.deepEqual(errori,[]);await c.close();
    console.log(`Regole dei menu v1.81 ${verso}: PASS`);
  }
}finally{await browser.close();await server.close();}
