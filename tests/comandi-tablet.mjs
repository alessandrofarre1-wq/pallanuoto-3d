// Partita disegnata in WebGL e tocchi nativi Chromium. --prima misura anche
// una build precedente. --prove=cartella conserva le immagini e le geometrie.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const root=fileURLToPath(new URL('../',import.meta.url));
const opzione=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.split('=').slice(1).join('=');
const cartella=opzione('prove'), outDir=opzione('dist')||'dist', prima=process.argv.includes('--prima');
if(cartella)await mkdir(cartella,{recursive:true});
if(!process.argv.includes('--no-build'))await build({root,logLevel:'warn',build:{outDir}});
const server=await preview({root,logLevel:'warn',build:{outDir},preview:{host:'127.0.0.1',port:4397}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profili=[
  {id:'tablet-standalone',w:1400,h:876,schermo:876,dpr:2,tablet:true,app:true},
  {id:'tablet-chrome',w:1400,h:780,schermo:876,dpr:2,tablet:true},
  {id:'tablet-compatto',w:1120,h:622,schermo:701,dpr:2.5,tablet:true},
  {id:'tablet-960',w:960,h:540,schermo:600,dpr:2,tablet:true},
  {id:'iphone',w:844,h:390,schermo:390,dpr:3},
  {id:'desktop',w:1440,h:900,schermo:900,dpr:1,desktop:true}
];
const android='Mozilla/5.0 (Linux; Android 13; SM-T970) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';
const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const rapporti=[],errori=[];
const precedente=opzione('confronta')?JSON.parse(await readFile(opzione('confronta'),'utf8')):[];

function geometrie(){
  const leggi=(id,selettore)=>{
    const el=document.querySelector(selettore), r=el?.getBoundingClientRect();
    if(!r?.width||getComputedStyle(el).visibility!=='visible')return null;
    const x=r.x+r.width/2,y=r.y+r.height/2;
    const centra=(dx,dy)=>el.contains(document.elementFromPoint(x+dx,y+dy));
    // Viene interrogato il risultato del browser, compresa l'area ::before.
    const estremita=(dx,dy)=>{
      let a=0,b=Math.max(r.width,r.height)+24;
      for(let i=0;i<13;i++){const m=(a+b)/2;if(centra(dx*m,dy*m))a=m;else b=m;}
      return a;
    };
    const l=estremita(-1,0),d=estremita(1,0),u=estremita(0,-1),b=estremita(0,1);
    const visibile=n=>n.getClientRects().length&&n.textContent.trim();
    const label=[...el.querySelectorAll('b')].find(visibile)||[...el.querySelectorAll('span')].find(visibile);
    return {id,x,y,w:r.width,h:r.height,hitW:l+d,hitH:u+b,sx:x-l,dx:x+d,su:y-u,giu:y+b,
      font:label?parseFloat(getComputedStyle(label).fontSize):null,centro:centra(0,0)};
  };
  return Object.fromEntries([...['shoot','pass','sprint','sw','lob'].map(k=>[k,'.tb[data-b="'+k+'"]']),
    ['joy','#joy'],['cambi','#tCambi'],['emergenza','#emergenzaBoa'],
    ...[...document.querySelectorAll('#chiamateAttacco button')].map((_,i)=>['schema'+i,'#chiamateAttacco button:nth-child('+(i+1)+')'])]
    .map(([k,s])=>[k,leggi(k,s)]).filter(([,v])=>v));
}
const distanza=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-(a.hitW+b.hitW)/2;
function controllaTablet(tasti,v,profilo){
  for(const k of ['shoot','pass','sw','sprint','lob','joy','cambi','schema0']){
    const b=tasti[k];assert.ok(b?.centro,profilo+' centro tappabile '+k);
    assert.ok(v.h-b.giu>=34,profilo+' fascia inferiore invasa da '+k);
    assert.ok(b.sx>=15&&v.w-b.dx>=15,profilo+' bordo laterale invaso da '+k);
  }
  for(const k of ['shoot','pass'])assert.ok(tasti[k].w>=84&&tasti[k].font>=13,profilo+' leggibilità '+k);
  for(const k of ['sw','sprint','lob'])assert.ok(tasti[k].w>=66&&tasti[k].font>=11,profilo+' dimensioni '+k);
  assert.ok(tasti.joy.w>=144&&tasti.cambi.h>=52&&tasti.schema0.h>=52,profilo+' leva, cambi e schemi');
  const cerchi=['shoot','pass','sw','sprint','lob'].map(k=>tasti[k]);
  for(const [i,a] of cerchi.entries()){
    for(const b of cerchi.slice(i+1))assert.ok(distanza(a,b)>=1,profilo+' bersagli sovrapposti '+a.id+' / '+b.id);
    for(const b of Object.values(tasti).filter(k=>k.id==='cambi'||k.id.startsWith('schema'))){
      const vx=Math.max(b.sx-a.x,0,a.x-b.dx),vy=Math.max(b.su-a.y,0,a.y-b.giu);
      assert.ok(Math.hypot(vx,vy)>a.hitW/2,profilo+' pulsante su '+b.id+' / '+a.id);
    }
  }
  for(const b of Object.values(tasti).filter(k=>k.id.startsWith('schema')))assert.ok(b.giu<tasti.cambi.su,profilo+' schema sopra CAMBI');
}

try{
  for(const p of profili.filter(p=>!opzione('profilo')||p.id===opzione('profilo'))){
    const viewport={width:p.w,height:p.h};
    const ctx=await browser.newContext({viewport,screen:{width:p.w,height:p.schermo},deviceScaleFactor:p.dpr,
      isMobile:!p.desktop,hasTouch:!p.desktop,...(p.desktop?{}:{userAgent:p.tablet?android:iphone})});
    try{
      const pg=await ctx.newPage();pg.on('pageerror',e=>errori.push(p.id+': '+e.message));
      const cdp=await ctx.newCDPSession(pg);
      if(p.app){
        await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'display-mode',value:'standalone'}]});
        if(!await pg.evaluate(()=>matchMedia('(display-mode:standalone)').matches)){
          // Chromium headless non avvia una finestra PWA installata.
          await pg.addInitScript(()=>{
            const nativa=window.matchMedia.bind(window);
            window.matchMedia=q=>{
              const m=nativa(q);
              if(q.replace(/\s/g,'')==='(display-mode:standalone)')Object.defineProperty(m,'matches',{value:true});
              return m;
            };
          });
        }
      }
      await pg.addInitScript(()=>{
        let seme=89,ora=0;
        window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return seme/4294967296;};
        performance.now=()=>ora;
        window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
        const osservati=new Set();window.__osservatiTablet=osservati;
        const Originale=window.ResizeObserver;
        window.ResizeObserver=class extends Originale{
          observe(el,opts){osservati.add(el.id||el.dataset.b);return super.observe(el,opts);}
        };
        window.__passiTablet=(n,disegna=false)=>{
          const R=window.__pallanuoto.renderer,render=R.render;
          if(!disegna)R.render=()=>{};
          try{for(let i=0;i<n;i++)window.__raf(ora+=1000/60);}finally{R.render=render;}
        };
      });
      await pg.goto(server.resolvedUrls.local[0]);
      await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
      const v=await pg.evaluate(()=>{
        const H=window.__pallanuoto;
        H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();window.__passiTablet(420);
        H.replay.interrompiReplay();
        const t=H.teams[0],o=H.teams[1];
        Object.assign(H.game,{state:'play',scattando:false,period:1,clock:80,shot:20,penalty:null,after:null,autoplay:false});
        for(const [i,[avanti,lato]] of [[.45,0],[10,5.7],[7.3,4.4],[6.3,0],[7.5,-4],[10,-5.7],[10.4,.15]].entries()){
          if(i===0)continue;
          Object.assign(t.players[i],{x:t.dir*avanti,z:lato,vx:0,vz:0,fx:t.dir,fz:0,act:null,excluded:false});
          Object.assign(o.players[i],{x:t.dir*(avanti+1),z:lato*.97,vx:0,vz:0,fx:-t.dir,fz:0,act:null,excluded:false});
        }
        const att=t.players[2];H.regole.giveBall(att);H.__setCtrl(att);H.game.possT=H.game.time-4;
        window.__passiTablet(12);window.__passiTablet(1,true);
        const bordo=document.createElement('i');bordo.style.cssText='position:fixed;bottom:env(safe-area-inset-bottom,0px)';document.body.append(bordo);
        const safe=parseFloat(getComputedStyle(bordo).bottom);bordo.remove();
        return {w:innerWidth,h:innerHeight,dpr:devicePixelRatio,coarse:matchMedia('(pointer:coarse)').matches,
          standalone:matchMedia('(display-mode:standalone)').matches,safe,possesso:H.ball.holder?.name,tempo:H.game.clock};
      });
      assert.equal(v.w,p.w);assert.equal(v.h,p.h);assert.equal(v.dpr,p.dpr);assert.equal(v.coarse,!p.desktop);
      assert.equal(v.standalone,!!p.app);assert.ok(v.possesso);
      const attacco=await pg.evaluate(geometrie);
      if(cartella)await pg.screenshot({path:path.join(cartella,p.id+'.jpg'),type:'jpeg',quality:83,scale:'css'});
      const hud=await pg.locator('#hud').evaluate(el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height];});
      const r={id:p.id,v,attacco,hud};
      const primaR=precedente.find(b=>b.id===p.id);
      if(primaR&&!p.tablet){
        assert.deepEqual(hud,primaR.hud,p.id+' posizione tabellone conservata');
        for(const [k,b] of Object.entries(attacco)){
          const a=primaR.attacco[k];assert.ok(a&&['x','y','w','h'].every(d=>Math.abs(a[d]-b[d])<.1),p.id+' posizione o misura '+k+' cambiata');
        }
      }
      if(p.desktop){
        assert.ok(!attacco.shoot&&!attacco.joy,'desktop mouse senza controlli touch');
      }else{
        // La scena di gioco sopra è reale. Qui si combinano gli stati HUD
        // per misurare anche le finestre contestuali nella configurazione più densa.
        await pg.evaluate(()=>{
          document.body.classList.add('palomba','chiamate-visibili');
          const cambi=document.getElementById('tCambi');cambi.dataset.stato='consiglio';
          const nomeCambio=cambi.querySelector('.tc-testo b');if(nomeCambio)nomeCambio.textContent='Bruni → Condemi';
          const box=document.getElementById('chiamateAttacco');box.hidden=false;
          if(!box.children.length)for(const nome of ['Ala','3 → 5','2 al palo']){
            const b=document.createElement('button'),piccolo=document.createElement('small'),testo=document.createElement('b');
            piccolo.textContent='Entrata';testo.textContent=nome;b.append(piccolo,testo);box.append(b);
          }
        });
        r.affollata=await pg.evaluate(geometrie);
        if(!prima&&p.tablet){
          controllaTablet(r.affollata,v,p.id);
          const osservati=await pg.evaluate(()=>[...window.__osservatiTablet]);
          for(const k of ['joy','shoot','pass','chiamateAttacco','tCambi'])assert.ok(osservati.includes(k),p.id+' rettangolo camera osservato '+k);
        }
        await pg.evaluate(()=>{
          const H=window.__pallanuoto;H.regole.giveBall(H.teams[1].players[2]);window.__passiTablet(4);
          document.querySelector('#chiamateAttacco').hidden=true;
          document.querySelector('#emergenzaBoa').hidden=false;document.querySelector('#emergenzaBoa').classList.add('sopra-cambi');
          document.querySelector('#tCambi').dataset.stato='consiglio';
        });
        r.difesa=await pg.evaluate(geometrie);
        assert.equal(await pg.locator('.tb[data-b="pass"] b.et-contrasta').isVisible(),true,p.id+' CONTRASTA in difesa');
        if(!prima&&p.tablet)assert.ok(r.difesa.emergenza.giu<r.difesa.cambi.su&&r.difesa.emergenza.centro,p.id+' aiuto difensivo e CAMBI');
        await pg.evaluate(()=>{
          const H=window.__pallanuoto,p=H.teams[0].players[2];
          H.regole.giveBall(p);H.__setCtrl(p);window.__passiTablet(2);
        });
        const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
        const punto=(a,id)=>({x:a.x,y:a.y,id,radiusX:2,radiusY:2});
        const j=punto(attacco.joy,1),t=punto(attacco.shoot,2),pass=punto(attacco.pass,2);
        for(const [nome,x,y] of [['bordoSinistro',2,v.h*.68],['bordoBasso',v.w*.13,v.h-3]]){
          await touch('touchStart',[{x,y,id:1}]);r[nome]=await pg.locator('#joy').evaluate(el=>el.classList.contains('on'));
          await touch('touchEnd',[]);
          if(!prima&&p.tablet)assert.equal(r[nome],false,p.id+' gesto Android intercettato '+nome);
        }
        await touch('touchStart',[j]);await touch('touchMove',[{...j,x:j.x+attacco.joy.w*.32}]);
        await touch('touchStart',[{...j,x:j.x+attacco.joy.w*.32},t]);
        const input=()=>pg.evaluate(()=>{window.__passiTablet(1);const H=window.__pallanuoto;return {tiro:H.inp.shoot,passa:H.inp.pass,leva:H.inp.schermoX,joy:document.querySelector('#joy').classList.contains('on')};});
        r.tiro=await input();
        await touch('touchMove',[{...j,x:j.x,y:v.h-3},t]);
        r.levaTrascinata=await pg.evaluate(()=>{window.__passiTablet(1);return document.querySelector('#joy').classList.contains('on')&&window.__pallanuoto.inp.schermoY>.5;});
        await touch('touchEnd',[]);
        if(!prima&&p.tablet)assert.ok(r.levaTrascinata,p.id+' trascinamento mantenuto fino al bordo');
        await touch('touchStart',[pass]);r.passaggio=await input();await touch('touchEnd',[]);
        assert.ok(r.tiro.tiro&&r.tiro.joy&&r.tiro.leva>.25&&r.passaggio.passa,p.id+' joystick + TIRO e tocco PASSA');
        if(!prima&&p.id==='tablet-chrome'){
          const tocca=async sel=>{
            const xy=await pg.locator(sel).evaluate(el=>{
              el.scrollIntoView({block:'center'});
              const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
              return {x,y,libero:el.contains(document.elementFromPoint(x,y))};
            });
            assert.ok(xy.libero,'opzione raggiungibile '+sel);await pg.touchscreen.tap(xy.x,xy.y);
          };
          await tocca('#tPause');await pg.evaluate(()=>window.__passiTablet(1));
          for(const [voce,id] of [['#vPausa [data-va="opzioni"]','vOpzioni'],['#vaiPanchina','vPanchina']]){
            await tocca(voce);
            assert.ok(await pg.locator('#'+id).isVisible());
            assert.ok(!await pg.locator('.tb[data-b="shoot"]').isVisible(),'TIRO nascosto nel menu');
            if(id==='vPanchina'){
              await tocca('#panchinaBox [data-campo="2"]');
              assert.ok(await pg.locator('#panchinaBox [data-campo="2"].scelto').isVisible(),'scelta in panchina');
            }else assert.ok(await pg.locator('#vOpzioni [data-visuale="tv"]').isVisible(),'scelta visuale');
            await tocca('#'+id+' [data-indietro]');
          }
          await tocca('#riprendi');assert.equal(await pg.evaluate(()=>window.__pallanuoto.game.state),'play');
          r.menuPausa=true;
        }
      }
      rapporti.push(r);
      if(cartella)await writeFile(path.join(cartella,'misure.json'),JSON.stringify(rapporti,null,2));
      console.log(p.id,v.w+'×'+v.h,'DPR '+v.dpr,'TIRO / leva:',attacco.shoot?.w||0,attacco.joy?.w||0);
    }finally{await ctx.close();}
  }
  assert.deepEqual(errori,[]);
  console.log((prima?'BASELINE ':'PASS ')+rapporti.length+' profili, eventi touch verificati in gioco.');
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
