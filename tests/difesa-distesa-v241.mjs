// v2.41: chi difende sul suo uomo sta quasi disteso con le anche alte, una mano sulla sua spalla e, quando lui ha la palla, l'altro braccio teso fuori dall'acqua.
// Quando l'avversario carica il tiro si raddrizza con il braccio alto, poi le anche risalgono (PRESSA_VIDEO in grafica/palla-video.js, marcaVideo in grafica/pose.js).
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),misura=process.argv.includes('--misura');
const PALLA=60,CARICA=140,FINE=190;      // fotogrammi: l'avversario riceve la palla, comincia a caricare, la palla va a un compagno
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];let r;
try{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=20;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async ({PALLA,CARICA,FINE})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Re=await import('/src/regole.js'),In=await import('/src/input.js'),Mu=await import('/src/muro.js'),Gi=await import('/src/grafica/giunture.js');
    const G=H.game,V3=H.camera.position.constructor,out={};H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),v=new V3(),w=new V3();
    for(const lato of [1,-1]){
      const h=t.players.find(p=>!p.isGK&&!p.excluded&&(p.mano==='S')===(lato<0)&&!out['destro'+p.num])||t.players.find(p=>!p.isGK&&!p.excluded);
      const d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0],amico=t.players.find(q=>!q.isGK&&!q.excluded&&q!==h),z=lato*2.5;
      const pin=()=>{h.x=gx-t.dir*7.5;h.z=z;h.vx=h.vz=0;h.fx=t.dir;h.fz=0;h.target=null;h.pressatoUntil=h.stunUntil=0;d.x=h.x+t.dir*1.15;d.z=z;d.vx=d.vz=0;d.fx=-t.dir;d.fz=0;d.oriz=h.oriz=0;d.act=null;d.fintaC=0;
        let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(6+k*1.3);q.z=-z-t.dir*5;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;pin();Re.giveBall(amico);St.setCtrl(amico);t.human=true;G.autoplay=false;
      // quanto stanno vicini un braccio e l'altro, dal gomito alla punta delle dita (m)
      const tratto=(X,l)=>{const g=pos(X,'avam'+l,new V3()),m=pos(X,'mano'+l,new V3());return [g,m,m.clone().addScaledVector(m.clone().sub(g),.5)];},
        lontano=(P,[g,,m])=>{const u=m.clone().sub(g),k=Math.max(0,Math.min(1,P.clone().sub(g).dot(u)/u.lengthSq()));return P.distanceTo(g.clone().addScaledVector(u,k));},
        braccia=()=>{let m=9;for(const l of ['D','S'])for(const k of ['D','S']){const x=tratto(O,l),y=tratto(A,k);for(let f=0;f<=1;f+=.25)m=Math.min(m,lontano(x[1].clone().lerp(x[2],f),y),lontano(y[1].clone().lerp(y[2],f),x));}return m;};
      const O=d.mesh.corpo.ossa,A=h.mesh.corpo.ossa,s=d.mesh.corpo.pallaVideo,q=[],pos=(X,k,x)=>X[k].getWorldPosition(x);let prima=null;
      for(let i=0;i<FINE+80;i++){
        if(i===PALLA){Re.giveBall(h);Object.assign(h,{freeThrow:false,act:null,charging:false,chargeT:0});St.setCtrl(h);}
        if(i===FINE){Object.assign(h,{charging:false,act:null,chargeT:0});Re.giveBall(amico);St.setCtrl(amico);In.keys.KeyK=false;}
        if(i===CARICA)In.keys.KeyK=true;
        pin();window.__passo();H.replay.interrompiReplay();
        const b=pos(O,'bacino',v).clone(),sp=pos(O,'bracD',v).clone().add(pos(O,'bracS',w)).multiplyScalar(.5),busto=sp.clone().sub(b),mani=['manoD','manoS'].map(k=>pos(O,k,v).clone()),spalle=['bracD','bracS'].map(k=>pos(A,k,v).clone()),punti=[...mani,pos(O,'piedeD',v).clone(),pos(O,'piedeS',v).clone()];
        q.push({braccia:braccia(),i,stato:s.stato,busto:Math.asin(busto.y/busto.length())*57.3,anche:b.y,mano:mani.map(m=>m.y),spalla:mani.map(m=>Math.min(...spalle.map(x=>x.distanceTo(m)))),piedi:Math.max(punti[2].y,punti[3].y),
          lato:s.lato,muro:Mu.braccioMuro(d,h),carica:!!h.charging,ha:H.ball.holder===h,passo:prima?Math.max(...punti.map((p,k)=>p.distanceTo(prima[k]))):0,
          fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(d.mesh.corpo))).map(f=>f.quale+' '+f.oltre)});
        prima=punti;
      }
      for(const k in In.keys)In.keys[k]=false;t.human=false;out[lato>0?'da un lato':'dall’altro']=q;
    }
    return out;
  },{PALLA,CARICA,FINE});
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const esiti=[],cm=x=>Math.round(x*100);
for(const [nome,q] of Object.entries(r)){
  const tra=(a,b)=>q.filter(e=>e.i>=a&&e.i<b),max=(l,f)=>Math.max(...l.map(f)),min=(l,f)=>Math.min(...l.map(f));
  if(misura)for(const e of q)if(e.i%10===0)console.log(nome,e.i,e.stato,'busto',e.busto.toFixed(0),'anche',cm(e.anche),'mani',e.mano.map(cm).join('/'),'dalla spalla',e.spalla.map(cm).join('/'),'lato',e.lato,e.muro,e.carica?'carica':'',e.ha?'palla':'',e.fuori.join(', '));
  const senza=tra(45,PALLA),con=tra(PALLA+45,CARICA-2),su=tra(CARICA+30,FINE),dopo=tra(FINE+58,FINE+80),alto=con[0].lato>0?1:0,basso=1-alto;
  assert.ok(con.every(e=>e.ha)&&su.every(e=>e.carica),`${nome}: l'avversario tiene la palla e poi carica`);
  for(const [n,l] of [['senza palla',senza],['con la palla',con],['quando la palla va via',dopo]]){
    assert.ok(l.every(e=>e.stato==='marca'),`${nome}, ${n}: marca`);
    assert.ok(max(l,e=>e.busto)<50&&min(l,e=>e.busto)>20,`${nome}, ${n}: il busto è quasi disteso: ${min(l,e=>e.busto).toFixed(0)}-${max(l,e=>e.busto).toFixed(0)} gradi`);
    assert.ok(min(l,e=>e.anche)>-.5,`${nome}, ${n}: le anche sono alte: ${cm(min(l,e=>e.anche))} cm`);
    assert.ok(max(l,e=>e.piedi)<-.25,`${nome}, ${n}: i piedi restano sott'acqua: ${cm(max(l,e=>e.piedi))} cm`);
  }
  assert.ok(max(senza,e=>Math.max(...e.mano))<.15,`${nome}: finché lui non ha la palla le braccia restano basse: ${cm(max(senza,e=>Math.max(...e.mano)))} cm`);
  assert.equal(con[0].lato,con[0].muro==='S'?1:-1,`${nome}: esce il braccio che poi mura (v0.30)`);
  assert.ok(min(con,e=>e.mano[alto])>.3,`${nome}: con la palla un braccio è teso fuori dall'acqua: ${cm(min(con,e=>e.mano[alto]))} cm`);
  assert.ok(max(con,e=>e.mano[basso])<.15&&max(con,e=>e.spalla[basso])<.3,`${nome}: l'altra mano sta sulla sua spalla: a ${cm(max(con,e=>e.spalla[basso]))} cm`);
  // le braccia non finiscono dentro quelle dell'altro, che remano davanti (prima del 28/12 sera 6-10 cm fra gli assi)
  assert.ok(Math.min(...con.map(e=>e.braccia))>.12,`${nome}: le braccia non entrano in quelle dell'avversario: ${cm(Math.min(...con.map(e=>e.braccia)))} cm`);
  assert.ok(min(su,e=>e.busto)>60&&min(su,e=>Math.max(...e.mano))>.45,`${nome}: quando lui carica si raddrizza con il braccio alto: ${min(su,e=>e.busto).toFixed(0)} gradi, mano a ${cm(min(su,e=>Math.max(...e.mano)))} cm`);
  // da quando la scena è ferma: nei primi fotogrammi i due giocatori sono appena stati spostati qui
  const passi=tra(25,FINE+80),scatto=max(passi,e=>e.passo),quando=passi.find(e=>e.passo===scatto).i;
  if(misura)console.log('passi più lunghi',[...passi].sort((a,b)=>b.passo-a.passo).slice(0,8).map(e=>e.i+' '+cm(e.passo)).join(' · '));
  assert.ok(scatto<.2,`${nome}: mani e piedi senza scatti: ${cm(scatto)} cm nel fotogramma ${quando}`);
  const fuori=[...senza,...con,...dopo].flatMap(e=>e.fuori);assert.deepEqual(fuori,[],`${nome}: disteso, nessuna giuntura oltre la guida`);
  esiti.push(`${nome}: busto ${min(con,e=>e.busto).toFixed(0)}-${max(con,e=>e.busto).toFixed(0)} gradi, anche ${cm(min(con,e=>e.anche))} cm, braccio ${cm(min(con,e=>e.mano[alto]))} cm, mano a ${cm(max(con,e=>e.spalla[basso]))} cm dalla spalla, dritto ${min(su,e=>e.busto).toFixed(0)} gradi`);
}
console.log('OK CHI DIFENDE STA DISTESO SULL’UOMO · '+esiti.join(' · '));
