// v2.24, DIFENSORE E PORTIERE MENTRE L'AVVERSARIO TIRA, come nelle azioni di partite vere mandate da Ale («puoi vedere […] 1) come si comporta il portiere
// 2) come si comporta il difensore»). Gioco vero, uno che tira da 7 metri con il difensore dritto a un metro davanti e il portiere in porta. Si controlla
// che il difensore abbia un braccio teso in alto quando la palla parte, nel tiro e nell'alza e tira, e che lo tenga finché è passata; che non lo alzi
// quando l'avversario tiene soltanto la palla, nemmeno con il tiro libero; che salga un braccio solo e senza scatti; e che il portiere salga insieme al
// braccio di chi tira, con le mani basse, senza scatti, e da lì vada sulla palla senza riabbassarsi. Solo disegno.
// Uso: npm run guardia-alta [-- --no-build] [--misura]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],misura=process.argv.includes('--misura');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),In=await import('/src/input.js'),Re=await import('/src/regole.js'),Ti=await import('/src/tiri.js'),
      Ta=await import('/src/taratura.js'),G=H.game,B=H.ball;
    H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),V3=H.camera.position.constructor,v=new V3(),usati=new Set(),PRIMA=40,out={};
    // una scena: `libero` = chi ha la palla ha il tiro libero; `tira` = al fotogramma 0 parte il tiro del computer (se no tiene soltanto la palla)
    const scena=(nome,{libero=false,tira=true,metri=7})=>{
      const h=t.players.find(p=>!p.isGK&&!p.excluded&&!usati.has(p)&&p.mano!=='S');usati.add(h);
      const d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0],gk=a.players.find(p=>p.isGK);
      // il difensore è tenuto dritto al suo posto: da solo nuoterebbe verso il suo uomo, che qui è stato spostato
      // (a più di un metro, così non contrasta: il contrasto qui non c'entra)
      const fermo=()=>{d.x=h.x+t.dir*1.05;d.z=h.z*.86;d.vx=d.vz=0;d.oriz=0;};
      const metti=()=>{h.x=gx-t.dir*metri;h.z=1;h.vx=h.vz=0;h.fx=t.dir;h.fz=0;h.target=null;h.pressatoUntil=0;h.stunUntil=0;fermo();};
      const via=()=>{let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(1+k*1.2);q.z=h.z-t.dir*7;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;metti();Re.giveBall(h);
      Object.assign(h,{freeThrow:libero,autobattuta:null,falloDa:null,falloT:G.time,act:null,charging:false,chargeT:0,dopoTiro:null});St.setCtrl(h);t.human=true;G.autoplay=false;
      const y=(p,k)=>{p.mesh.corpo.ossa[k].getWorldPosition(v);return v.y;},pos=(p,k)=>{p.mesh.corpo.ossa[k].getWorldPosition(v);return [v.x-p.x,v.y,v.z-p.z];},q=[];let lancio=null;
      for(let i=0;i<PRIMA+80;i++){
        if(i<=PRIMA||!tira){metti();if(B.holder!==h)break;}else fermo();
        if(i===PRIMA&&tira)Ti.startAct(h,libero?Ti.shotKind(h):'shot',libero?Ta.ALZA_TIRA.carica:.45,()=>Ti.doShoot(h,.9,false,null));
        via();window.__passo();H.replay.interrompiReplay();via();
        if(B.state==='flight'&&lancio==null&&B.shooter===h)lancio=i-PRIMA;
        q.push({i:i-PRIMA,mD:y(d,'manoD'),mS:y(d,'manoS'),pD:pos(d,'manoD'),pS:pos(d,'manoS'),w:d.guardiaVista?.w||0,gT:y(gk,'testa'),gM:Math.max(y(gk,'manoD'),y(gk,'manoS')),palla:Math.abs(B.x-gx),st:B.state});
        if(lancio!=null&&i-PRIMA>lancio+50||!tira&&i>PRIMA+50)break;
      }
      for(const k in In.keys)In.keys[k]=false;t.human=false;
      out[nome]={lancio,q};
    };
    scena('tiro',{});
    scena('alza e tira',{libero:true});
    scena('tiene',{tira:false});
    scena('tiene con il tiro libero',{libero:true,tira:false});
    return out;
  });
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const cm=x=>Math.round(x*100),passo=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),esiti=[];
for(const [nome,{lancio,q}] of Object.entries(r)){
  const alta=e=>Math.max(e.mD,e.mS),bassa=e=>Math.min(e.mD,e.mS),a=k=>q.find(e=>e.i===k);
  if(misura)for(const e of q)if(e.i>=-6&&(e.i%3===0||e.i>lancio-3&&e.i<lancio+14))console.log(`${nome} ${String(e.i).padStart(3)} | difensore: mani ${cm(e.mD)} ${cm(e.mS)} guardia ${e.w.toFixed(2)} | portiere: testa ${cm(e.gT)} mani ${cm(e.gM)} | ${e.st}`);
  // quanto si spostano le mani del difensore da un fotogramma all'altro mentre il braccio è in guardia, da quando la scena è ferma (dopo il tiro il difensore si gira verso la palla
  // con il braccio ancora alto: è lì il passo più lungo, 13 cm, come prima con il braccio del muro)
  const scatto=Math.max(0,...q.slice(1).map((e,k)=>e.i>-20&&(e.w>0||q[k].w>0)?Math.max(passo(e.pD,q[k].pD),passo(e.pS,q[k].pS)):0));
  if(misura)console.log(nome,'passi più lunghi:',q.slice(1).map((e,k)=>[e.i,cm(passo(e.pD,q[k].pD)),cm(passo(e.pS,q[k].pS))]).filter(e=>e[0]>-20).sort((x,y)=>Math.max(y[1],y[2])-Math.max(x[1],x[2])).slice(0,6).map(e=>e.join('/')).join('  '));
  if(nome==='tiro'||nome==='alza e tira'){
    assert.ok(lancio>0,`${nome}: il tiro parte`);
    const L=a(lancio),dopo=q.filter(e=>e.i>lancio&&e.i<=lancio+10),fine=q.at(-1);
    assert.ok(alta(L)>.45,`${nome}: quando la palla parte il braccio del difensore è alto: mano a ${cm(alta(L))} cm sull'acqua`);
    assert.ok(bassa(L)<.2,`${nome}: è alto un braccio solo: l'altra mano a ${cm(bassa(L))} cm`);
    assert.ok(Math.min(...dopo.map(alta))>.4,`${nome}: resta alto finché la palla è passata: ${cm(Math.min(...dopo.map(alta)))} cm nei 10 fotogrammi dopo`);
    assert.ok(alta(fine)<.3&&fine.w===0,`${nome}: poi lo riabbassa: ${cm(alta(fine))} cm dopo ${fine.i-lancio} fotogrammi`);
    assert.ok(scatto<.15,`${nome}: il braccio sale e scende senza scatti: ${cm(scatto)} cm in un fotogramma`);
    if(nome==='tiro'){
      // il portiere sale insieme al braccio di chi tira, con le mani basse, e da lì va sulla palla
      const prima=a(-6),sale=q.filter(e=>e.i>=0&&e.i<=lancio),gs=Math.max(...sale.slice(1).map((e,k)=>Math.abs(e.gT-sale[k].gT)));
      assert.ok(L.gT-prima.gT>.08,`il portiere sale mentre l'avversario carica: testa da ${cm(prima.gT)} a ${cm(L.gT)} cm`);
      assert.ok(Math.max(...sale.map(e=>e.gM))<.2,`e tiene le mani basse: al massimo a ${cm(Math.max(...sale.map(e=>e.gM)))} cm`);
      assert.ok(gs<.03,`senza scatti: testa ${cm(gs)} cm in un fotogramma`);
      // partita la palla va sulla parata da dov'è, senza riabbassarsi prima
      const poi=q.filter(e=>e.i>=lancio&&e.i<=lancio+10),giu=Math.max(...poi.map((e,k)=>Math.max(...poi.slice(0,k+1).map(o=>o.gT))-e.gT));
      assert.ok(giu<.015,`e da lì va sulla palla senza riabbassarsi: ${cm(giu)} cm`);
      esiti.push(`portiere: testa da ${cm(prima.gT)} a ${cm(L.gT)} cm`);
    }
    esiti.push(`${nome}: mano a ${cm(alta(L))} cm allo stacco, ${cm(Math.min(...dopo.map(alta)))} dopo, scatto ${cm(scatto)}`);
  }else{
    const w=Math.max(...q.map(e=>e.w));
    assert.ok(q.length>60&&w===0,`${nome}: il braccio non va in guardia (${w.toFixed(2)})`);
    // v2.41: chi difende disteso tiene il braccio teso fuori dall'acqua (46 cm), sotto quello della guardia che ferma il tiro
    assert.ok(Math.max(...q.filter(e=>e.i>=0).map(alta))<.52,`${nome}: resta a metà: ${cm(Math.max(...q.filter(e=>e.i>=0).map(alta)))} cm`);
    esiti.push(`${nome}: niente guardia`);
  }
}
console.log('OK guardia alta · '+esiti.join(' · '));
