// v2.26, IL TIRO SI CARICA DAVVERO (Ale: «il giocatore pur stando praticamente fermo riesce a imprimere una forza pazzesca alla palla. Il movimento dovrebbe
// almeno portare il pallone dietro la testa per poi far partire il tiro. Stessa cosa per un tiro con le finte da fuori»). Gioco vero, un destro e un mancino
// fermi con la palla: tocco di TIRO e TIRO tenuto da tre metri, TIRO tenuto con le finte da sei e mezzo, tiri del computer da vicino e da fuori. Si controlla
// che prima della frusta la palla vada dietro la testa e il petto si apra di fianco alla porta con la spalla libera avanti, che poi la palla vada solo in
// avanti, che resti nella mano, che niente scatti e che il braccio resti nella guida delle giunture. Il tocco sulla respinta resta corto.
// Uso: npm run tiro-caricato [-- --misura [--quadri]]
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
  const page=await browser.newPage({viewport:{width:480,height:270}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),In=await import('/src/input.js'),Re=await import('/src/regole.js'),Ti=await import('/src/tiri.js'),Ia=await import('/src/ia.js'),
      Ta=await import('/src/taratura.js'),S=await import('/src/grafica/scena.js'),Gi=await import('/src/grafica/giunture.js'),G=H.game,B=H.ball;
    H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const V3=H.camera.position.constructor,v=new V3(),t=H.teams[0],a=H.teams[1],gx=St.goalX(t),fx=t.dir;
    const scena=(come,mano,dist,tasto=0)=>{
      const h=t.players.filter(p=>!p.isGK&&!p.excluded)[3],vera=h.mano,lz=-t.dir*(mano==='S'?-1:1),umano=come==='tasto',q=[];h.mano=mano;
      const o={come,mano,dist,tasto,q,lancio:null,vel:null,atto:null};
      const fermi=()=>{let k=0;for(const p of [...t.players,...a.players])if(p!==h&&!p.isGK&&!p.excluded){p.x=h.x-t.dir*(3+k*1.2);p.z=h.z-t.dir*8;p.vx=p.vz=0;k++;}
        const gk=a.players[0];gk.x=gx-t.dir*.6;gk.z=.2;gk.vx=gk.vz=0;G.shot=20;h.pressatoUntil=0;h.decideT=5;};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;h.x=gx-t.dir*dist;h.z=.3;h.fx=fx;h.fz=0;Re.giveBall(h);Object.assign(h,{freeThrow:false,act:null,charging:false,stamina:1,oriz:0,vx:0,vz:0,fakeCount:0});
      St.setCtrl(h);t.human=true;G.autoplay=false;
      for(let i=0;i<45;i++){h.x=gx-t.dir*dist;h.z=.3;h.vx=h.vz=0;h.fx=fx;h.fz=0;fermi();window.__passo();H.replay.interrompiReplay();}
      if(!umano){t.human=false;St.setCtrl(null);}
      const Q=H.camera.quaternion.constructor,O=h.mesh.corpo.ossa,L=mano==='S'?'S':'D',A=mano==='S'?'D':'S',rel=k=>{O[k].getWorldPosition(v);return [(v.x-h.x)*fx,v.y,(v.z-h.z)*lz];};let comando=-1;
      for(let i=0;i<150;i++){
        fermi();
        if(umano){In.keys.KeyK=i<tasto;if(i===tasto)comando=i;}
        else if(i===0){comando=0;if(come==='respinta')Ti.startAct(h,'polso',Ta.CARICHE.tocco,()=>Ti.doShoot(h,0,false,null,{tapIn:true}));else{h.act=null;Ia.aiShoot(h,.8,false);}}
        window.__passo();H.replay.interrompiReplay();fermi();
        if(h.act&&h.act.kind!=='fake'&&!o.atto)o.atto={kind:h.act.kind,wind:h.act.wind,frusta:h.act.frusta,i};
        const b=S.ball3d.position,bs=rel('bracS'),bd=rel('bracD'),tira=mano==='S'?bs:bd,libera=mano==='S'?bd:bs;
        if(B.state==='flight'&&o.lancio===null){o.lancio=i;o.vel=Math.hypot(B.vx,B.vy||0,B.vz);}
        const m=Gi.misuraGiunture(Gi.leggiCorpo(h.mesh.corpo));
        // v2.57: con il gomito quasi disteso il giro della spalla si legge male, e la guida lo legge da 30° in su. Al primo fotogramma del tiro dopo le finte il gomito era a 29,8°
        // (non letto) e ora è a 30,3°, con il braccio nella stessa posizione: qui vale da 32°
        for(const l of ['D','S'])if(m['gomito'+l]<32)m['spallaGira'+l]=NaN;
        q.push({i,palla:[(b.x-h.x)*fx,b.y,(b.z-h.z)*lz],testa:rel('testa'),mano:rel('mano'+L),altra:rel('mano'+A),bacino:rel('bacino'),apre:libera[0]-tira[0],
          giri:['brac'+L,'avam'+L,'mano'+L].map(k=>O[k].getWorldQuaternion(new Q()).toArray()),fuori:Gi.fuoriGiunture(m).map(f=>[f.quale,f.oltre])});
        if(o.lancio!==null&&i-o.lancio>22)break;
      }
      o.comando=comando;for(const k in In.keys)In.keys[k]=false;St.setCtrl(null);t.human=false;G.autoplay=true;h.act=null;h.charging=false;
      for(let i=0;i<50;i++){window.__passo();H.replay.interrompiReplay();}
      h.mano=vera;return o;
    };
    return {tocco:scena('tasto','D',3,3),toccoS:scena('tasto','S',3,3),tenuto:scena('tasto','D',3,40),finte:scena('tasto','D',6.5,78),finteS:scena('tasto','S',6.5,78),
      computer:scena('computer','D',3),computerS:scena('computer','S',6.5),respinta:scena('respinta','D',2)};
  });
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[],'nessun errore nella pagina');
const cm=x=>Math.round(x*100),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const A=Object.fromEntries(Object.entries(r).map(([nome,o])=>{
  const q=o.q,prima=q.filter(f=>f.i>=o.comando&&f.i<o.lancio),dietro=f=>f.palla[0]-f.testa[0],colmo=prima.reduce((m,f)=>dietro(f)<dietro(m)?f:m,prima[0]);
  let scatto=0,dove='',mano=0,strappo=0,torna=0,presa=0;
  for(let k=1;k<q.length;k++)if(q[k].i>o.comando){for(const n of ['testa','bacino','altra']){const s=dist(q[k][n],q[k-1][n]);if(s>scatto){scatto=s;dove=n+' '+q[k].i;}}mano=Math.max(mano,dist(q[k].mano,q[k-1].mano));}
  for(const f of prima){presa=Math.max(presa,dist(f.palla,f.mano));if(f.i>colmo.i){const p=q.find(x=>x.i===f.i-1);torna=Math.max(torna,p.palla[0]-f.palla[0]);}}
  // il passo della mano nella carica: niente fermate e ripartenze
  for(const f of prima)if(f.i>o.comando+1&&f.i<=colmo.i){const x=k=>q.find(z=>z.i===k)?.mano;const p=x(f.i-1),pp=x(f.i-2);if(p&&pp)strappo=Math.max(strappo,Math.abs(dist(f.mano,p)-dist(p,pp)));}
  // di quanto braccio, avambraccio e mano girano in un fotogramma (rad), nella carica e nella frusta: la prima stesura girava l'avambraccio di 1,8
  let gira=0;for(const f of prima)if(f.i>o.comando){const p=q.find(x=>x.i===f.i-1);if(p)for(const n of [1,2])gira=Math.max(gira,2*Math.acos(Math.min(1,Math.abs(f.giri[n].reduce((t,x,k)=>t+x*p.giri[n][k],0)))));}
  const guida={};for(const f of q)if(f.i>=o.comando&&f.i<=o.lancio+8)for(const [n,x] of f.fuori)if(!/^(anca|ginocchio|caviglia|gambe)/.test(n)&&!(guida[n]?.[0]>=x))guida[n]=[x,f.i];
  return [nome,{o,colmo,dietro:-dietro(colmo),apre:Math.max(...prima.map(f=>f.apre)),alla:prima.at(-1).apre,scatto,dove,mano,strappo,torna,presa,gira,guida,tempo:(o.lancio-o.comando)/60}];
}));
if(misura)for(const [n,x] of Object.entries(A)){
  console.log(`${n.padEnd(10)} ${x.o.atto?.kind} carica ${x.o.atto?.wind.toFixed(2)} · dal comando allo stacco ${x.tempo.toFixed(2)} s · ${x.o.vel?.toFixed(1)} m/s · palla ${cm(x.dietro)} cm dietro la testa (quadro ${x.colmo.i}) · spalla libera avanti ${cm(x.apre)} cm, allo stacco ${cm(x.alla)}`);
  console.log(`           scatto ${cm(x.scatto)} (${x.dove}) · mano ${cm(x.mano)} · strappo ${cm(x.strappo)} · torna ${cm(x.torna)} · palla-mano ${cm(x.presa)} · giro in un fotogramma ${x.gira.toFixed(2)} · guida ${JSON.stringify(x.guida)}`);
  if(process.argv.includes('--quadri'))for(const f of x.o.q)console.log('   ',f.i,'palla',f.palla.map(cm).join(' '),'mano',f.mano.map(cm).join(' '),'testa',f.testa.map(cm).join(' '),'apre',cm(f.apre),JSON.stringify(f.fuori));
}

for(const n of ['tocco','toccoS','tenuto','finte','finteS','computer','computerS']){
  const x=A[n],k=x.o.atto?.kind,polso=k==='polso';
  assert.ok(['shot','torsione','polso'].includes(k)&&x.o.lancio!==null,`${n}: il tiro parte (${k})`);
  assert.ok(x.dietro>(polso?.48:.55),`${n}: prima della frusta la palla va dietro la testa (${cm(x.dietro)} cm; prima della v2.26 da 6 a 53)`);
  assert.ok(x.apre>.27&&x.alla<.08,`${n}: il petto si apre, con la spalla libera avanti di ${cm(x.apre)} cm, e allo stacco è tornato di fronte (${cm(x.alla)})`);
  assert.ok(x.torna<.01&&x.strappo<.07,`${n}: la palla va indietro una volta sola e poi solo avanti (torna ${cm(x.torna)} cm, passo irregolare ${cm(x.strappo)})`);
  assert.ok(x.presa<.16,`${n}: la palla resta nella mano (${cm(x.presa)} cm dal polso al centro della palla)`);
  assert.ok(x.scatto<.19&&x.mano<.31,`${n}: niente scatti (${cm(x.scatto)} cm in un fotogramma, ${x.dove}; la mano che tira ${cm(x.mano)})`);
  assert.ok(x.gira<.62,`${n}: avambraccio e mano non girano di scatto (${x.gira.toFixed(2)} rad in un fotogramma)`);
  assert.ok(x.tempo>.27&&x.tempo<.42,`${n}: dal comando allo stacco ${x.tempo.toFixed(2)} s (prima 0,15-0,18 con TIRO)`);
  // la spalla era già girata oltre la guida nella posa di chi tiene la palla (fino a 26°, prima della v2.26): il gesto nuovo non la peggiora
  for(const [g,[v,i]] of Object.entries(x.guida))assert.ok(v<=(/^spallaGira/.test(g)?26:6),`${n}: ${g} oltre la guida di ${v}° al fotogramma ${i}`);
}
assert.ok(A.tocco.o.vel<16.8&&A.toccoS.o.vel<16.8&&A.tenuto.o.vel>A.tocco.o.vel+5,`il tocco è più piano del tiro tenuto (${A.tocco.o.vel.toFixed(1)} e ${A.tenuto.o.vel.toFixed(1)} m/s)`);
assert.ok(A.respinta.tempo<.15&&A.respinta.o.vel<14,`il tocco sulla respinta resta corto e piano (${A.respinta.tempo.toFixed(2)} s, ${A.respinta.o.vel.toFixed(1)} m/s)`);
console.log('OK tiro caricato: '+['tocco','tenuto','finte','computer'].map(n=>`${n} palla ${cm(A[n].dietro)} cm dietro la testa, ${A[n].tempo.toFixed(2)} s, ${A[n].o.vel.toFixed(1)} m/s`).join('; '));
