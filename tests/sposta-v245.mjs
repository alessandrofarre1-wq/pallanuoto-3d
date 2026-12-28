// v2.45, secondo video della difesa: chi difende si sposta nelle quattro direzioni restando nella posizione di base, con le anche alte. Di lato la coscia dalla parte in cui va è
// più aperta e più alta dell'altra; indietro il corpo è quasi piatto, in avanti un po' più disteso che da fermo (SPOSTA_VIDEO in grafica/palla-video.js). Chi difende e il suo uomo
// si spostano insieme, piano: avanti, indietro, a destra e a sinistra, con una pausa in mezzo.
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),misura=process.argv.includes('--misura');
const PRIMA=100,VA=90,FERMO=60,VERSI=['avanti','indietro','destra','sinistra'];      // fotogrammi: fermi all'inizio, ogni spostamento, la pausa
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];let r;
try{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=20;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async ({PRIMA,VA,FERMO,VERSI})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Re=await import('/src/regole.js'),In=await import('/src/input.js'),Gi=await import('/src/grafica/giunture.js');
    const G=H.game,V3=H.camera.position.constructor,out=[];H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),v=new V3(),pos=(X,k)=>X[k].getWorldPosition(v).clone();
    for(const lato of [1,-1])for(const palla of [false,true]){
      const h=t.players.find(p=>!p.isGK&&!p.excluded),amico=t.players.find(q=>!q.isGK&&!q.excluded&&q!==h),d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0];
      let x=gx-t.dir*7.5,z=lato*2.5,vx=0,vz=0;
      const pin=()=>{G.shot=20;G.clock=200;h.x=x;h.z=z;h.vx=vx;h.vz=vz;h.fx=t.dir;h.fz=0;h.target=null;h.pressatoUntil=h.stunUntil=0;d.x=x+t.dir*1.15;d.z=z;d.vx=vx;d.vz=vz;d.fx=-t.dir;d.fz=0;d.oriz=h.oriz=0;d.act=null;d.fintaC=0;
        let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&!q.isGK&&!q.excluded){q.x=gx-t.dir*(16+k*1.3);q.z=-lato*7;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;pin();Re.giveBall(palla?h:amico);St.setCtrl(palla?h:amico);t.human=true;G.autoplay=false;Object.assign(h,{freeThrow:false,act:null,charging:false,chargeT:0});
      const O=d.mesh.corpo.ossa,s=d.mesh.corpo.pallaVideo,q=[];let prima=null;
      for(let i=0;i<PRIMA+VERSI.length*(VA+FERMO);i++){
        const j=i-PRIMA,n=Math.floor(j/(VA+FERMO)),va=j>=0&&j-n*(VA+FERMO)<VA?VERSI[n]:null,[f,l]={avanti:[1,0],indietro:[-1,0],destra:[0,1],sinistra:[0,-1]}[va]||[0,0];
        // chi difende guarda verso -t.dir: la sua destra (+z nel suo sistema) nella vasca
        const giro=d.mesh.g.getWorldQuaternion(d.mesh.g.quaternion.clone()),m=new V3(f,0,l).applyQuaternion(giro);m.y=0;vx=m.x*.7;vz=m.z*.7;x+=vx/60;z+=vz/60;
        pin();window.__passo();H.replay.interrompiReplay();
        const mani=[pos(O,'manoD'),pos(O,'manoS')],piedi=[pos(O,'piedeD'),pos(O,'piedeS')],gin=[pos(O,'gambaD'),pos(O,'gambaS')],anca=[pos(O,'cosciaD'),pos(O,'cosciaS')],b=pos(O,'bacino'),sp=pos(O,'bracD').add(pos(O,'bracS')).multiplyScalar(.5),busto=sp.clone().sub(b),
          destra=new V3(0,0,1).applyQuaternion(giro),cosce=[0,1].map(k=>gin[k].clone().sub(anca[k])),punti=[...mani,...piedi];
        q.push({i,va,n:va?j-n*(VA+FERMO):-1,fermo:!va&&(j<0?i>=45:j-n*(VA+FERMO)>=VA+30),stato:s.stato,lato:s.vaLato,avanti:s.vaAvanti,disteso:s.disteso,busto:Math.asin(busto.y/busto.length())*57.3,anche:b.y,piedi:Math.max(...piedi.map(p=>p.y)),collo:pos(O,'testa').y,
          // coscia destra e sinistra: gradi sotto l'orizzontale e di quanto si apre verso fuori
          sotto:cosce.map(c=>Math.asin(-c.y/c.length())*57.3),fuori:cosce.map((c,k)=>Math.asin(c.dot(destra)*(k?-1:1)/c.length())*57.3),incrocia:Math.min(gin[0].clone().sub(gin[1]).dot(destra),piedi[0].clone().sub(piedi[1]).dot(destra)),
          passo:prima?Math.max(...punti.map((p,k)=>Math.hypot(p.x-prima[k].x-vx/60,p.y-prima[k].y,p.z-prima[k].z-vz/60))):0,giunture:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(d.mesh.corpo))).map(f=>f.quale+' '+f.oltre)});
        prima=punti;
      }
      t.human=false;out.push([`${lato>0?'da un lato':'dall’altro'}, ${palla?'lui con la palla':'lui senza palla'}`,q]);
    }
    return out;
  },{PRIMA,VA,FERMO,VERSI});
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const cm=x=>Math.round(x*100),max=(l,f)=>Math.max(...l.map(f)),min=(l,f)=>Math.min(...l.map(f)),media=(l,f)=>l.reduce((s,e)=>s+f(e),0)/l.length,esiti=[];
for(const [nome,q] of r){
  const fermo=q.filter(e=>e.fermo),tratto=n=>q.filter(e=>e.va===n&&e.n>=30),B=media(fermo,e=>e.busto),riga=[];
  if(misura){console.log(nome,'fermo: busto',B.toFixed(0),'anche',cm(media(fermo,e=>e.anche)),'sotto',[0,1].map(k=>media(fermo,e=>e.sotto[k]).toFixed(0)).join('/'),'fuori',[0,1].map(k=>media(fermo,e=>e.fuori[k]).toFixed(0)).join('/'),'piedi',cm(max(fermo,e=>e.piedi)),'collo',cm(min(fermo,e=>e.collo)));
    for(const n of VERSI){const l=tratto(n);console.log('  ',n,[...new Set(l.map(e=>e.stato))].join('+'),'lato',l[0].lato.toFixed(2),'avanti',l[0].avanti.toFixed(2),'busto',media(l,e=>e.busto).toFixed(0),'anche',cm(media(l,e=>e.anche)),'sotto D/S',[0,1].map(k=>media(l,e=>e.sotto[k]).toFixed(0)).join('/'),'fuori D/S',[0,1].map(k=>media(l,e=>e.fuori[k]).toFixed(0)).join('/'),'piedi',cm(max(l,e=>e.piedi)),'collo',cm(min(l,e=>e.collo)),'incrocia',cm(min(l,e=>e.incrocia)),'passo',cm(max(q.filter(e=>e.va===n),e=>e.passo)),[...new Set(q.filter(e=>e.va===n).flatMap(e=>e.giunture.map(x=>x.split(' ')[0])))].join(','),'max',Math.max(0,...q.filter(e=>e.va===n).flatMap(e=>e.giunture.map(x=>+x.split(' ')[1]))));}}
  assert.ok(q.every(e=>e.stato==='marca'||e.i<30),`${nome}: resta sul suo uomo per tutta la scena`);
  assert.ok(B>38&&B<52,`${nome}: da fermo è nella posizione di base: busto a ${B.toFixed(0)} gradi`);
  for(const n of VERSI){
    const l=tratto(n),b=media(l,e=>e.busto),h=media(l,e=>e.anche),tutto=q.filter(e=>e.va===n),passo=max(tutto,e=>e.passo),oltre=tutto.flatMap(e=>e.giunture).filter(x=>+x.split(' ')[1]>5);
    assert.ok(b<B-7&&h>media(fermo,e=>e.anche)+.06,`${nome}, ${n}: si distende e le anche salgono: busto ${b.toFixed(0)} gradi (fermo ${B.toFixed(0)}), anche ${cm(h)} cm`);
    assert.ok(max(tutto,e=>e.piedi)<-.06,`${nome}, ${n}: i piedi restano sott'acqua: ${cm(max(tutto,e=>e.piedi))} cm`);
    assert.ok(min(tutto,e=>e.collo)>.04,`${nome}, ${n}: la testa resta fuori: ${cm(min(tutto,e=>e.collo))} cm`);
    assert.ok(min(tutto,e=>e.incrocia)>.3,`${nome}, ${n}: le gambe non si incrociano: ${cm(min(tutto,e=>e.incrocia))} cm`);
    assert.ok(passo<.13,`${nome}, ${n}: senza scatti: ${cm(passo)} cm`);
    assert.deepEqual(oltre,[],`${nome}, ${n}: nessuna giuntura oltre la guida`);
    if(n==='indietro')assert.ok(b<27,`${nome}: indietro è quasi piatto: ${b.toFixed(0)} gradi`);
    if(n==='destra'||n==='sinistra'){
      const k=n==='destra'?0:1,su=media(l,e=>e.sotto[k]),giu=media(l,e=>e.sotto[1-k]),apre=media(l,e=>e.fuori[k]),chiude=media(l,e=>e.fuori[1-k]);
      assert.ok(su<28&&giu>su+12&&apre>chiude+5,`${nome}, ${n}: la coscia dalla parte in cui va è più alta e più aperta: ${su.toFixed(0)} gradi sotto l'orizzontale contro ${giu.toFixed(0)}, aperta di ${apre.toFixed(0)} contro ${chiude.toFixed(0)}`);
      riga.push(`${n} coscia a ${su.toFixed(0)} e ${giu.toFixed(0)} gradi`);
    }else riga.push(`${n} busto ${b.toFixed(0)}`);
  }
  esiti.push(`${nome}: fermo ${B.toFixed(0)}, ${riga.join(', ')}`);
}
console.log('OK CHI DIFENDE SI SPOSTA DA DISTESO NELLE QUATTRO DIREZIONI · '+esiti.join(' · '));
