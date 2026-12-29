// v2.42: chi difende disteso e prova a rubare la palla si butta: raccoglie le ginocchia, sale con una gambata a rana e il braccio teso alla palla, ricade in avanti,
// si raccoglie e torna disteso (AFFONDO_VIDEO in grafica/palla-video.js, marcaVideo in grafica/pose.js). Solo disegno: la palla resta all'avversario.
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),misura=process.argv.includes('--misura');
const PROVA=110,INSISTE=120,FINE=230;      // fotogrammi: prova a rubarla, tocca di nuovo mentre è ancora in volo (non deve ricominciare), fine
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];let r;
try{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=20;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async ({PROVA,INSISTE,FINE})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Re=await import('/src/regole.js'),In=await import('/src/input.js'),Gi=await import('/src/grafica/giunture.js');
    const G=H.game,V3=H.camera.position.constructor,out={};H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),v=new V3();
    const segmento=(p,q,x)=>{const d=q.clone().sub(p),k=Math.max(0,Math.min(1,x.clone().sub(p).dot(d)/(d.lengthSq()||1)));return p.clone().addScaledVector(d,k).distanceTo(x);};
    for(const lato of [1,-1]){
      const h=t.players.find(p=>!p.isGK&&!p.excluded&&(p.mano==='S')===(lato<0))||t.players.find(p=>!p.isGK&&!p.excluded);
      const d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0],amico=t.players.find(q=>!q.isGK&&!q.excluded&&q!==h),z=lato*2.5;
      const pin=()=>{h.x=gx-t.dir*7.5;h.z=z;h.vx=h.vz=0;h.fx=t.dir;h.fz=0;h.target=null;h.pressatoUntil=h.stunUntil=0;d.x=h.x+t.dir*1.15;d.z=z;d.vx=d.vz=0;d.fx=-t.dir;d.fz=0;d.oriz=h.oriz=0;d.act=null;
        let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(6+k*1.3);q.z=-z-t.dir*5;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;pin();Re.giveBall(h);Object.assign(h,{freeThrow:false,act:null,charging:false,chargeT:0});St.setCtrl(h);t.human=true;G.autoplay=false;d.fintaC=0;d.saltoPalla=null;
      const O=d.mesh.corpo.ossa,A=h.mesh.corpo.ossa,s=d.mesh.corpo.pallaVideo,q=[],pos=(X,k)=>X[k].getWorldPosition(v).clone();let prima=null;
      for(let i=0;i<FINE;i++){
        // v2.58: ci si butta sulla palla al terzo tocco di CONTRASTA (saltoPalla); l'esito si toglie, qui si guarda solo il gesto
        if(i===PROVA||i===INSISTE)d.saltoPalla={a:h,fino:G.time+.35};else if(d.saltoPalla&&d.saltoPalla.fino-G.time<.03)d.saltoPalla=null;
        pin();window.__passo();H.replay.interrompiReplay();
        const mani=[pos(O,'manoD'),pos(O,'manoS')],piedi=[pos(O,'piedeD'),pos(O,'piedeS')],gomiti=[pos(O,'avamD'),pos(O,'avamS')],spalle=[pos(O,'bracD'),pos(O,'bracS')],c=spalle[0].clone().add(spalle[1]).multiplyScalar(.5),
          bacino=pos(O,'bacino'),lui=pos(A,'bracD').add(pos(A,'bracS')).multiplyScalar(.5),testa=pos(A,'testa'),alto=s.lato>0?1:0,palla=new V3(...(h.ballVistaW||[H.ball.x,H.ball.y,H.ball.z])),punti=[...mani,...piedi],busto=c.clone().sub(bacino);
        q.push({i,stato:s.stato,f:s.affondo,ha:H.ball.holder===h,quota:c.y,anche:bacino.y,busto:Math.asin(busto.y/busto.length())*57.3,vicino:Math.hypot(c.x-lui.x,c.z-lui.z),mano:mani[alto].y,braccio:mani[alto].distanceTo(spalle[alto])/(gomiti[alto].distanceTo(spalle[alto])+mani[alto].distanceTo(gomiti[alto])),
          palla:mani[alto].distanceTo(palla),testa:Math.min(segmento(spalle[alto],gomiti[alto],testa),segmento(gomiti[alto],mani[alto],testa)),larghe:piedi[0].distanceTo(piedi[1]),piedi:Math.max(...piedi.map(p=>p.y)),
          passo:prima?Math.max(...punti.map((p,k)=>p.distanceTo(prima[k]))):0,fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(d.mesh.corpo))).map(f=>f.quale+' '+f.oltre)});
        prima=punti;
      }
      t.human=false;out[lato>0?'da un lato':'dall’altro']=q;
    }
    return out;
  },{PROVA,INSISTE,FINE});
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const esiti=[],cm=x=>Math.round(x*100);
for(const [nome,q] of Object.entries(r)){
  const tra=(a,b)=>q.filter(e=>e.i>=a&&e.i<b),max=(l,f)=>Math.max(...l.map(f)),min=(l,f)=>Math.min(...l.map(f));
  if(misura)for(const e of q)if(e.i>=PROVA-5&&e.i%4===0)console.log(nome,e.i,'fotogramma',e.f.toFixed(0),'spalle',cm(e.quota),'anche',cm(e.anche),'busto',e.busto.toFixed(0),'da lui',cm(e.vicino),'mano',cm(e.mano),'teso',e.braccio.toFixed(2),'dalla palla',cm(e.palla),'dalla testa',cm(e.testa),'piedi',cm(e.larghe),'passo',cm(e.passo),e.fuori.join(', '));
  assert.ok(q.every(e=>e.ha),`${nome}: la palla resta all'avversario, è solo disegno`);
  const prima=tra(PROVA-20,PROVA),via=q.filter(e=>e.f>=0),sale=via.filter(e=>e.f<=20),fine=via.at(-1).i,dopo=tra(fine+15,FINE);
  assert.ok(via.length===fine-via[0].i+1&&via[0].i===PROVA,`${nome}: un affondo solo, anche se tocca di nuovo mentre è in volo`);
  const durata=via.length/60;assert.ok(durata>.8&&durata<1.6,`${nome}: dura ${durata.toFixed(2)} s, più svelto del video (2,7 s)`);
  const colmo=sale.reduce((m,e)=>e.quota>m.quota?e:m),su=colmo.quota-max(prima,e=>e.quota);
  assert.ok(su>.15&&(colmo.i-PROVA)/60<.45,`${nome}: il corpo sale di ${cm(su)} cm in ${((colmo.i-PROVA)/60).toFixed(2)} s`);
  const teso=sale.filter(e=>e.f>8&&e.f<16);assert.ok(max(teso,e=>e.braccio)>.93,`${nome}: il braccio è teso: ${max(teso,e=>e.braccio).toFixed(2)}`);
  const lontana=min(prima,e=>e.palla),arriva=min(sale,e=>e.palla);assert.ok(arriva<lontana-.2&&arriva>.12,`${nome}: la mano va alla palla senza entrarci: da ${cm(lontana)} a ${cm(arriva)} cm dal centro`);
  const aperte=max(prima,e=>e.larghe),chiuse=min(sale,e=>e.larghe),riaperte=max(via.filter(e=>e.f>35),e=>e.larghe);
  assert.ok(chiuse<aperte*.5&&riaperte>aperte*.75,`${nome}: la gambata chiude le gambe a meno della metà e poi si riaprono: ${cm(aperte)}, ${cm(chiuse)}, ${cm(riaperte)} cm`);
  assert.ok(min(via,e=>e.vicino)>.4,`${nome}: non gli entra dentro: spalle a ${cm(min(via,e=>e.vicino))} cm`);
  assert.ok(min(via,e=>e.testa)>.16,`${nome}: il braccio passa accanto alla sua testa: ${cm(min(via,e=>e.testa))} cm dal centro`);
  assert.ok(max(via,e=>e.piedi)<-.05,`${nome}: i piedi restano sott'acqua: ${cm(max(via,e=>e.piedi))} cm`);
  assert.ok(dopo.length>20&&dopo.every(e=>e.stato==='marca')&&max(dopo,e=>e.busto)<50&&min(dopo,e=>e.anche)>-.5&&min(dopo,e=>e.mano)>.3,`${nome}: torna disteso con il braccio fuori: busto ${max(dopo,e=>e.busto).toFixed(0)} gradi, anche ${cm(min(dopo,e=>e.anche))} cm, mano ${cm(min(dopo,e=>e.mano))} cm`);
  const scatto=max(tra(40,FINE),e=>e.passo),quando=q.find(e=>e.i>=40&&e.passo===scatto).i;assert.ok(scatto<.22,`${nome}: mani e piedi senza scatti: ${cm(scatto)} cm nel fotogramma ${quando}`);
  const fuori=via.flatMap(e=>e.fuori.map(x=>[x.split(' ')[0],+x.split(' ')[1],e.f]));assert.ok(fuori.every(x=>x[1]<12),`${nome}: nessuna giuntura oltre la guida: ${JSON.stringify(fuori.filter(x=>x[1]>=12).slice(0,5))}`);
  esiti.push(`${nome}: sale di ${cm(su)} cm, mano da ${cm(lontana)} a ${cm(arriva)} cm dalla palla, ${durata.toFixed(2)} s, spalle a ${cm(min(via,e=>e.vicino))} cm da lui, braccio a ${cm(min(via,e=>e.testa))} cm dalla testa, passo più lungo ${cm(scatto)} cm`);
}
console.log('OK CHI PROVA A RUBARLA SI BUTTA SULLA PALLA · '+esiti.join(' · '));
