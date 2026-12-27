// v2.24, sonda: in una partita del computer (ITA–HUN), a ogni tiro, dov'è la mano del difensore più vicino davanti a chi tira e quanto è fuori dall'acqua il
// portiere, prima dello stacco, allo stacco e dopo. È la misura da cui è nata la guardia alta (GUARDIA_ALTA in grafica/pose.js) e la salita del portiere
// (PORTIERE_VIDEO.prepara): prima il braccio era sopra i 35 cm allo stacco in 2 tiri su 12 e la testa del portiere era a 10 cm, come nell'attesa.
// Uso: node strumenti/sonda-difesa-tiro.mjs [secondi di gioco, 300]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),SEC=+(process.argv[2]||300);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>console.log('ERR',e.message));
  await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async SEC=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),G=H.game,B=H.ball,V3=H.camera.position.constructor,v=new V3();
    H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const y=(p,k)=>{p.mesh.corpo.ossa[k].getWorldPosition(v);return v.y;},N=50,storia=[],tiri=[],aperti=[];let prima='';
    for(let i=0;i<60*SEC&&G.state!=='over';i++){
      window.__passo();H.replay.interrompiReplay();
      // mano più alta e testa di tutti, fotogramma per fotogramma, negli ultimi N
      const f=new Map();for(const p of H.allPlayers)if(p.mesh?.corpo&&!p.excluded)f.set(p,{m:Math.max(y(p,'manoD'),y(p,'manoS')),t:y(p,'testa')});
      storia.push(f);if(storia.length>N)storia.shift();
      for(const a of aperti){a.k++;const fd=a.d&&f.get(a.d),fg=f.get(a.gk);if(fd&&a.k<=12)a.dDopo=Math.max(a.dDopo,fd.m);if(fg&&a.k<=30)a.gDopo=Math.max(a.gDopo,fg.t);}
      while(aperti.length&&aperti[0].k>30)tiri.push(aperti.shift());
      const st=B.state+(B.kind||'');
      if(B.state==='flight'&&B.kind!=='pass'&&prima!==st&&B.shooter&&G.state==='play'){
        const h=B.shooter,opp=H.teams.find(t=>t!==h.team),gk=opp.players.find(p=>p.isGK&&!p.excluded);
        // il difensore più vicino entro 1,9 m, dalla parte della porta
        const d=opp.players.filter(p=>!p.isGK&&!p.excluded&&(p.x-h.x)*h.team.dir>-.2).map(p=>[Math.hypot(p.x-h.x,p.z-h.z),p]).filter(e=>e[0]<1.9).sort((a,b)=>a[0]-b[0])[0];
        const serie=(p,k)=>storia.map(m=>m.get(p)?.[k]??null);
        if(gk)aperti.push({t:+G.time.toFixed(1),metri:+Math.abs(h.x-St.goalX(h.team)).toFixed(1),d:d?.[1]||null,gk,k:0,dDopo:-9,gDopo:-9,dist:d?d[0]:null,dM:d?serie(d[1],'m'):null,gT:serie(gk,'t'),gM:serie(gk,'m')});
      }
      prima=st;
    }
    return [...tiri,...aperti].map(o=>({t:o.t,metri:o.metri,dist:o.dist,dAllo:o.dM?o.dM.at(-1):null,dPrima10:o.dM?o.dM.at(-11):null,dPrima20:o.dM?o.dM.at(-21):null,dDopo:o.dDopo,
      gPrima30:o.gT.at(-31),gPrima10:o.gT.at(-11),gAllo:o.gT.at(-1),gDopo:o.gDopo,gManoAllo:o.gM.at(-1)}));
  },SEC);
  const n=x=>x==null?'   -':(x*100).toFixed(0).padStart(4);
  console.log('tiro (s, metri) | difensore: distanza; mano 20 fotogrammi prima, 10 prima, allo stacco, dopo (cm) | portiere: testa 30 prima, 10 prima, allo stacco, massimo dopo; mano allo stacco (cm)');
  for(const e of r)console.log(`${String(e.t).padStart(6)} ${String(e.metri).padStart(4)} | ${e.dist==null?'nessuno vicino'.padEnd(26):`${e.dist.toFixed(2)} ${n(e.dPrima20)} ${n(e.dPrima10)} ${n(e.dAllo)} ${n(e.dDopo)}`.padEnd(26)} | ${n(e.gPrima30)} ${n(e.gPrima10)} ${n(e.gAllo)} ${n(e.gDopo)}  ${n(e.gManoAllo)}`);
  const con=r.filter(e=>e.dist!=null),alto=con.filter(e=>e.dAllo>.35),med=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
  console.log(`\n${r.length} tiri, ${con.length} con un difensore entro 1,9 m davanti: mano sopra 35 cm allo stacco in ${alto.length}, in media a${n(med(con.map(e=>e.dAllo)))} cm`);
  console.log(`portiere: testa in media a${n(med(r.map(e=>e.gPrima30)))} cm mezzo secondo prima,${n(med(r.map(e=>e.gAllo)))} allo stacco,${n(med(r.map(e=>e.gDopo)))} al massimo dopo; mano a${n(med(r.map(e=>e.gManoAllo)))} allo stacco`);
}finally{await browser.close();await server.close();}
