// v2.44: se il suo uomo non ha la palla ma è a un passaggio, chi difende alza il braccio dalla parte della palla e gira le anche verso di lei; quando la palla cambia
// parte passa dall'altra con le anche (LINEA_VIDEO). Se un passaggio passa a portata e davanti c'è acqua libera, salta in avanti e la mano è alta quando la palla passa
// (SALTA_VIDEO in grafica/palla-video.js). Solo disegno: il passaggio arriva lo stesso a chi doveva riceverlo.
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),misura=process.argv.includes('--misura');
const CAMBIA=110,FINE=210,PASSA=70,DOPO=170;      // fotogrammi: la palla va dall'altra parte, fine; parte il passaggio, fine
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];let r;
try{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=20;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async ({CAMBIA,FINE,PASSA,DOPO})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Re=await import('/src/regole.js'),In=await import('/src/input.js'),Ti=await import('/src/tiri.js'),Gi=await import('/src/grafica/giunture.js');
    const G=H.game,B=H.ball,V3=H.camera.position.constructor,out=[];H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),v=new V3(),pos=(X,k)=>X[k].getWorldPosition(v).clone(),angolo=(a,b,c)=>a.clone().sub(b).angleTo(c.clone().sub(b))*57.3;
    const vivi=t.players.filter(p=>!p.isGK&&!p.excluded),h=vivi[0],a1=vivi[1],a2=vivi[2],d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0];
    // scena: linea (il suo uomo è lì, la palla di lato), salto (davanti acqua libera), chiuso (fra lui e il passaggio c'è il suo uomo)
    for(const [scena,lato] of [['linea',1],['linea',-1],['salto',1],['salto',-1],['chiuso',1]]){
      const salto=scena!=='linea',z=lato*2.5,x=gx-t.dir*6.35,quanti=salto?DOPO:FINE;
      const pin=()=>{d.x=x;d.z=z;d.vx=d.vz=0;d.fx=-t.dir;d.fz=0;d.oriz=0;d.act=null;d.fintaC=0;h.x=x-t.dir*(scena==='salto'?2.75:1.15);h.z=z;h.fx=t.dir;h.fz=0;h.oriz=0;h.vx=h.vz=0;h.target=null;h.act=null;h.pressatoUntil=h.stunUntil=0;
        [a1,a2].forEach((q,k)=>{const s=(k?-1:1)*lato;q.x=x-t.dir*(scena==='chiuso'?1.7:1.3);q.z=z+s*3.5;q.vx=q.vz=0;q.oriz=0;q.fx=0;q.fz=-s;if(!salto||k)q.act=null;});
        let k=0;for(const q of [...t.players,...a.players])if(![h,d,a1,a2].includes(q)&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(6+k*1.3);q.z=z-t.dir*9;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;pin();Re.giveBall(a1);G.time+=1;for(const p of vivi)Object.assign(p,{freeThrow:false,charging:false,chargeT:0});St.setCtrl(a1);t.human=true;G.autoplay=false;
      const O=d.mesh.corpo.ossa,A=h.mesh.corpo.ossa,s=d.mesh.corpo.pallaVideo,q=[];let prima=null;
      const tratto=(X,l)=>{const g=pos(X,'avam'+l),m=pos(X,'mano'+l);return [g,m.clone().addScaledVector(m.clone().sub(g),.5)];},
        fra=(P,[g,m])=>{const u=m.clone().sub(g),k=Math.max(0,Math.min(1,P.clone().sub(g).dot(u)/u.lengthSq()));return P.distanceTo(g.clone().addScaledVector(u,k));};
      for(let i=0;i<quanti;i++){
        if(!salto&&i===CAMBIA){Re.giveBall(a2);St.setCtrl(a2);}
        if(salto&&i===PASSA)Ti.startAct(a1,'pass',.16,()=>Ti.doPass(a1,a2),[a2.x,a2.z]);
        pin();window.__passo();H.replay.interrompiReplay();
        const mani=[pos(O,'manoD'),pos(O,'manoS')],piedi=[pos(O,'piedeD'),pos(O,'piedeS')],spalle=[pos(O,'bracD'),pos(O,'bracS')],c=spalle[0].clone().add(spalle[1]).multiplyScalar(.5),bacino=pos(O,'bacino'),busto=c.clone().sub(bacino),
          coscia=[pos(O,'cosciaD'),pos(O,'cosciaS')],gamba=[pos(O,'gambaD'),pos(O,'gambaS')],alto=s.lato>0?1:0,punti=[...mani,...piedi],lui=[pos(A,'bracD'),pos(A,'bracS')],verso=Math.sign(B.z-z),palla=new V3(B.x,B.y,B.z);
        let braccia=9;for(const l of ['D','S'])for(const k of ['D','S']){const a=tratto(O,l),b=tratto(A,k);for(let f=0;f<=1;f+=.25)braccia=Math.min(braccia,fra(a[0].clone().lerp(a[1],f),b),fra(b[0].clone().lerp(b[1],f),a));}
        q.push({i,stato:s.stato,mix:s.mix,peso:s.peso,f:s.f,vola:B.state==='flight',ha:B.holder===a2?2:B.holder===a1?1:0,busto:Math.asin(busto.y/busto.length())*57.3,alta:mani[alto].y,bassa:mani[1-alto].y,parte:Math.sign(mani[alto].z-mani[1-alto].z)*verso,
          spalla:Math.min(...lui.map(p=>p.distanceTo(mani[1-alto]))),fianco:Math.asin((spalle[alto].y-spalle[1-alto].y)/spalle[0].distanceTo(spalle[1]))*57.3,anche:Math.asin((coscia[alto].y-coscia[1-alto].y)/coscia[0].distanceTo(coscia[1]))*57.3,
          ginocchia:Math.min(...[0,1].map(k=>angolo(coscia[k],gamba[k],piedi[k]))),pancia:Math.min(...[0,1].map(k=>angolo(c,coscia[k],gamba[k]))),piedi:Math.max(...piedi.map(p=>p.y)),braccia,avanti:Math.abs(c.x-x),testa:Math.min(...['D','S'].map(l=>fra(pos(A,'testa').add(new V3(0,.06,0)),tratto(O,l)))),
          collo:pos(O,'testa').y,palla:Math.min(...mani.map(m=>m.distanceTo(palla))),lontana:Math.hypot(B.x-x,B.z-z),passo:prima?Math.max(...punti.map((p,k)=>p.distanceTo(prima[k]))):0,
          fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(d.mesh.corpo))).map(f=>f.quale+' '+f.oltre)});
        prima=punti;
      }
      t.human=false;out.push([scena,scena+(lato>0?' da un lato':' dall’altro'),q]);
    }
    return out;
  },{CAMBIA,FINE,PASSA,DOPO});
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const esiti=[],cm=x=>Math.round(x*100),max=(l,f)=>Math.max(...l.map(f)),min=(l,f)=>Math.min(...l.map(f));
for(const [scena,nome,q] of r){
  if(misura)for(const e of q)if(e.i%4===0||e.fuori.length)console.log(nome,e.i,e.stato,e.f.toFixed(0),'mix',e.mix.toFixed(1),'palla',e.ha,e.vola?'vola':'','busto',e.busto.toFixed(0),'mani',cm(e.alta),cm(e.bassa),'parte',e.parte,'dalla spalla',cm(e.spalla),'fianco',e.fianco.toFixed(0),e.anche.toFixed(0),'ginocchia',e.ginocchia.toFixed(0),'pancia',e.pancia.toFixed(0),'piedi',cm(e.piedi),'braccia',cm(e.braccia),'testa',cm(e.testa),'avanti',cm(e.avanti),'mano-palla',cm(e.palla),'passo',cm(e.passo),e.fuori.join(' '));
  const vista=q.filter(e=>e.i>=45),scatto=max(vista,e=>e.passo),quando=vista.find(e=>e.passo===scatto).i,fuori=vista.flatMap(e=>e.fuori.map(x=>[x,e.i])).filter(([x])=>+x.split(' ')[1]>8);
  assert.ok(scatto<.24,`${nome}: mani e piedi senza scatti: ${cm(scatto)} cm nel fotogramma ${quando}`);
  assert.deepEqual(fuori,[],`${nome}: nessuna giuntura oltre la guida`);
  assert.ok(max(vista,e=>e.piedi)<-.08,`${nome}: i piedi restano sott'acqua: ${cm(max(vista,e=>e.piedi))} cm`);
  if(scena==='linea'){
    assert.ok(q.every(e=>e.stato==='marca'||e.i<20),`${nome}: resta sul suo uomo`);
    const prima=q.filter(e=>e.i>=60&&e.i<CAMBIA),dopo=q.filter(e=>e.i>=FINE-40),passa=q.filter(e=>e.i>CAMBIA&&e.i<FINE-40);
    for(const [n,l] of [['con la palla da una parte',prima],['con la palla dall’altra',dopo]]){
      assert.ok(min(l,e=>e.alta)>.3&&min(l,e=>e.parte)===1,`${nome}, ${n}: il braccio alto è quello dalla parte della palla: ${cm(min(l,e=>e.alta))} cm`);
      assert.ok(max(l,e=>e.bassa)<.15&&max(l,e=>e.spalla)<.4,`${nome}, ${n}: l'altra mano resta su di lui, fra spalla e braccio: a ${cm(max(l,e=>e.spalla))} cm`);
      assert.ok(max(l,e=>e.busto)<50&&min(l,e=>(e.fianco+e.anche)/2)>8,`${nome}, ${n}: disteso con le anche girate verso la palla: ${min(l,e=>(e.fianco+e.anche)/2).toFixed(0)} gradi`);
      assert.ok(min(l,e=>e.collo)>.05,`${nome}, ${n}: la testa resta fuori dall'acqua: ${cm(min(l,e=>e.collo))} cm`);
      assert.ok(min(l,e=>e.braccia)>.12,`${nome}, ${n}: le braccia non entrano in quelle dell'avversario: ${cm(min(l,e=>e.braccia))} cm`);
    }
    // passa dall'altra parte raccogliendo le ginocchia verso la pancia
    const raccolte=min(passa,e=>e.pancia),distese=prima.reduce((s,e)=>s+e.pancia,0)/prima.length;assert.ok(raccolte<distese-20,`${nome}: passa con le ginocchia vicine alla pancia: ${raccolte.toFixed(0)} gradi contro ${distese.toFixed(0)}`);
    esiti.push(`${nome}: mano ${cm(min(prima,e=>e.alta))} e ${cm(min(dopo,e=>e.alta))} cm, anche girate di ${min(prima,e=>(e.fianco+e.anche)/2).toFixed(0)}, collo a ${cm(min([...prima,...dopo],e=>e.collo))} cm dall'acqua, passa a ${raccolte.toFixed(0)} gradi, passo più lungo ${cm(scatto)} cm`);
  }else{
    assert.ok(q.at(-1).ha===2,`${nome}: il passaggio arriva lo stesso al compagno, è solo disegno`);
    const vola=q.filter(e=>e.stato==='salta');if(scena==='chiuso'){assert.equal(vola.length,0,`${nome}: con un altro davanti non salta`);continue;}
    assert.ok(vola.length&&vola.at(-1).i-vola[0].i===vola.length-1&&vola.length<60,`${nome}: salta una volta sola, ${(vola.length/60).toFixed(2)} s`);
    const passa=vola.reduce((s,e)=>e.lontana<s.lontana?e:s),carica=vola.filter(e=>e.i<passa.i);
    assert.ok(passa.alta>.5&&passa.ginocchia>125&&passa.busto<62,`${nome}: quando la palla passa è tutto disteso con la mano alta: ${cm(passa.alta)} cm, ginocchia ${passa.ginocchia.toFixed(0)} gradi, busto ${passa.busto.toFixed(0)}`);
    assert.ok(min(carica,e=>e.ginocchia)<105,`${nome}: prima raccoglie le ginocchia: ${min(carica,e=>e.ginocchia).toFixed(0)} gradi`);
    assert.ok(passa.avanti>.25&&passa.palla<.85,`${nome}: va avanti di ${cm(passa.avanti)} cm, la mano a ${cm(passa.palla)} cm dalla palla`);
    const dopo=q.slice(-25);assert.ok(dopo.every(e=>e.stato==='aspetta'||e.stato==='marca'),`${nome}: poi torna a difendere`);
    esiti.push(`${nome}: mano ${cm(passa.alta)} cm quando passa la palla, a ${cm(passa.palla)} cm, avanti ${cm(passa.avanti)}, ginocchia da ${min(carica,e=>e.ginocchia).toFixed(0)} a ${passa.ginocchia.toFixed(0)} gradi, passo più lungo ${cm(scatto)} cm`);
  }
}
console.log('OK CHI DIFENDE COPRE LA LINEA E SALTA SUL PASSAGGIO · '+esiti.join(' · '));
