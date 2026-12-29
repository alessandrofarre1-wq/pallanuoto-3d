// v2.43: chi difende arriva addosso a chi ha la palla con le due mani fuori dall'acqua e la gambata a rana (DUEMANI_VIDEO); se si butta e la palla è dalla parte
// lontana torna indietro con una bracciata a dorso, si gira tutto e se lo ritrova davanti (RITORNO_VIDEO in grafica/palla-video.js). Solo disegno: la palla
// resta all'avversario. Dalla v2.46 (Ale 28/12) il giro lo fa solo chi marca il centroboa in pressing ed è rimasto dietro di lui; gli altri, nella stessa scena, si raccolgono e
// restano sull'uomo senza girarsi.
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),misura=process.argv.includes('--misura');
const PALLA=2,PROVA=120,FINE=260,PARTE=3,VICINO=1.15,VELOCITA=1.9;      // fotogrammi: riceve la palla, si butta, fine; metri da cui arriva e dove si ferma, m/s
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];let r;
try{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=20;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async ({PALLA,PROVA,FINE,PARTE,VICINO,VELOCITA})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Re=await import('/src/regole.js'),In=await import('/src/input.js'),En=await import('/src/entrate.js'),Ce=await import('/src/centroboa.js'),Gi=await import('/src/grafica/giunture.js');
    const G=H.game,V3=H.camera.position.constructor,out={};H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const t=H.teams[0],a=H.teams[1],gx=St.goalX(t),v=new V3();
    const segmento=(p,q,x)=>{const d=q.clone().sub(p),k=Math.max(0,Math.min(1,x.clone().sub(p).dot(d)/(d.lengthSq()||1)));return p.clone().addScaledVector(d,k).distanceTo(x);};
    for(const [lato,centro] of [[1,true],[-1,true],[1,false],[-1,false]]){
      const boa=En.centroAttacco(t),marca=Ce.difensoreCentro(boa),h=centro?boa:t.players.find(p=>!p.isGK&&!p.excluded&&p!==boa);h.mano=lato<0?'S':'D';a.defPlay=2;
      const d=centro?marca:a.players.find(p=>!p.isGK&&!p.excluded&&p!==marca),amico=t.players.find(q=>!q.isGK&&!q.excluded&&q!==h&&q!==boa),z=lato*2.5;
      let m=PARTE;      // quanto è lontano: gli nuota incontro e si ferma alla distanza di chi marca. L'avversario gli dà le spalle: la palla è dalla parte lontana
      const pin=()=>{h.x=gx-t.dir*7.5;h.z=z;h.vx=h.vz=0;h.fx=-t.dir;h.fz=0;h.target=null;h.pressatoUntil=h.stunUntil=0;d.x=h.x+t.dir*m;d.z=z;d.vx=m>VICINO?-t.dir*VELOCITA:0;d.vz=0;d.fx=-t.dir;d.fz=0;h.oriz=0;if(m<=VICINO)d.oriz=0;d.act=null;
        let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&q!==amico&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(6+k*1.3);q.z=-z-t.dir*5;q.vx=q.vz=0;k++;}amico.x=h.x-t.dir*3;amico.z=h.z+3;amico.vx=amico.vz=0;amico.oriz=0;};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;pin();Re.giveBall(amico);G.time+=1;Object.assign(h,{freeThrow:false,act:null,charging:false,chargeT:0});St.setCtrl(amico);t.human=true;G.autoplay=false;d.fintaC=0;d.saltoPalla=null;
      const O=d.mesh.corpo.ossa,A=h.mesh.corpo.ossa,s=d.mesh.corpo.pallaVideo,q=[],pos=(X,k)=>X[k].getWorldPosition(v).clone();let prima=null;
      for(let i=0;i<FINE;i++){
        if(i===PALLA){Re.giveBall(h);St.setCtrl(h);}if(i===PROVA)d.saltoPalla={a:h,fino:G.time+.35};else if(d.saltoPalla&&d.saltoPalla.fino-G.time<.03)d.saltoPalla=null;      // v2.58: il terzo tocco di CONTRASTA
        if(i>PALLA)m=Math.max(VICINO,m-VELOCITA*1.1/60);
        pin();a.defPlay=2;window.__passo();H.replay.interrompiReplay();
        const mani=[pos(O,'manoD'),pos(O,'manoS')],piedi=[pos(O,'piedeD'),pos(O,'piedeS')],spalle=[pos(O,'bracD'),pos(O,'bracS')],c=spalle[0].clone().add(spalle[1]).multiplyScalar(.5),bacino=pos(O,'bacino'),
          petto=pos(A,'bracD').add(pos(A,'bracS')).multiplyScalar(.5),anche=pos(A,'bacino'),punti=[...mani,...piedi],busto=c.clone().sub(bacino),
          fronte=new V3(0,1,0).cross(spalle[1].clone().sub(spalle[0])),testa=pos(O,'testa'),alto=s.lato>0?1:0;      // dove guarda il petto: dalla spalla destra alla sinistra, un quarto di giro
        q.push({i,stato:s.stato,peso:s.peso,mix:s.mix,f:s.affondo,torna:s.ritorno,ha:H.ball.holder===h,quota:c.y,busto:Math.asin(busto.y/busto.length())*57.3,petto:Math.atan2(fronte.z,fronte.x),largo:Math.hypot(fronte.x,fronte.z),alta:mani[alto].y,avanti:Math.hypot(mani[1-alto].x-h.x,mani[1-alto].z-h.z),spalleLui:Math.hypot(c.x-h.x,c.z-h.z),
          bracciata:mani[alto].clone().sub(c).setY(0).dot(new V3(c.x-h.x,0,c.z-h.z).normalize()),manoTorna:mani[alto].y,
          tocca:Math.min(...[...punti,testa].map(p=>segmento(anche,petto,p))),larghe:piedi[0].distanceTo(piedi[1]),piedi:Math.max(...piedi.map(p=>p.y)),passo:prima?Math.max(...punti.map((p,k)=>p.distanceTo(prima[k]))):0,
          fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(d.mesh.corpo))).map(f=>f.quale+' '+f.oltre)});
        prima=punti;
      }
      t.human=false;out[(centro?'centroboa':'un altro')+(lato>0?', da un lato':', dall’altro')]=q;
    }
    return out;
  },{PALLA,PROVA,FINE,PARTE,VICINO,VELOCITA});
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const esiti=[],cm=x=>Math.round(x*100);
for(const [nome,q] of Object.entries(r)){
  const max=(l,f)=>Math.max(...l.map(f)),min=(l,f)=>Math.min(...l.map(f));let giro=0;const suBoa=nome.startsWith('centroboa');q.forEach((e,k)=>{if(k&&(suBoa?e.torna>=0&&q[k-1].torna>=0:e.i>PROVA))giro+=Math.atan2(Math.sin(e.petto-q[k-1].petto),Math.cos(e.petto-q[k-1].petto));});giro=Math.abs(giro)*57.3;
  if(misura)for(const e of q)if(e.i%5===0||e.fuori.length)console.log(nome,e.i,e.stato,'affondo',e.f.toFixed(0),'ritorno',e.torna.toFixed(0),'spalle',cm(e.quota),'busto',e.busto.toFixed(0),'petto',(e.petto*57.3).toFixed(0),'mano alta',cm(e.alta),'da lui',cm(e.spalleLui),'braccio',cm(e.bracciata),'tocca',cm(e.tocca),'piedi',cm(e.larghe),cm(e.piedi),'passo',cm(e.passo),e.fuori.join(' '));
  assert.ok(q.every(e=>e.ha===(e.i>=PALLA)),`${nome}: la palla resta all'avversario, è solo disegno`);
  // arriva: disteso, un braccio alto e l'altro avanti verso di lui, la gambata a rana apre e chiude le gambe
  const arriva=q.filter(e=>e.stato==='duemani'&&e.peso===1&&e.mix===1);assert.ok(arriva.length>25,`${nome}: gli arriva addosso a due mani per ${(arriva.length/60).toFixed(2)} s`);
  assert.ok(min(arriva,e=>e.alta)>.2&&max(arriva,e=>e.busto)<56,`${nome}: disteso con la mano alta: ${cm(min(arriva,e=>e.alta))} cm, busto ${max(arriva,e=>e.busto).toFixed(0)} gradi`);
  assert.ok(max(arriva,e=>e.avanti-e.spalleLui)<-.35,`${nome}: l'altra mano va verso di lui`);
  const apre=max(arriva,e=>e.larghe),chiude=min(arriva,e=>e.larghe);assert.ok(apre>.75&&chiude<apre*.6,`${nome}: gambata a rana: ${cm(apre)} cm aperte, ${cm(chiude)} chiuse`);
  // chi non marca il centroboa: si butta, si raccoglie e resta disteso sull'uomo, senza giri (v2.46)
  const via=q.filter(e=>e.torna>=0);
  if(!suBoa){
    const prova=q.filter(e=>e.i>PROVA);assert.ok(prova.some(e=>e.f>10)&&!via.length,`${nome}: si butta sulla palla e non torna a dorso`);
    let piu=0,somma=0;for(let k=1;k<prova.length;k++){somma+=Math.atan2(Math.sin(prova[k].petto-prova[k-1].petto),Math.cos(prova[k].petto-prova[k-1].petto));piu=Math.max(piu,Math.abs(somma)*57.3);}
    assert.ok(piu<100,`${nome}: resta girato verso l'uomo: ${piu.toFixed(0)} gradi`);
    assert.ok(q.slice(-15).every(e=>e.stato==='marca')&&max(q.slice(-15),e=>e.busto)<50,`${nome}: è di nuovo disteso su di lui`);
    const poi=q.filter(e=>e.i>=30),passo=max(poi,e=>e.passo);assert.ok(min(poi,e=>e.tocca)>.12&&max(poi,e=>e.piedi)<-.05&&passo<.25,`${nome}: corpi separati, piedi sott'acqua, niente scatti: ${cm(min(poi,e=>e.tocca))}, ${cm(max(poi,e=>e.piedi))}, ${cm(passo)} cm`);
    esiti.push(`${nome}: dopo l'affondo resta sull'uomo, girato al massimo di ${piu.toFixed(0)} gradi, passo più lungo ${cm(passo)} cm`);continue;
  }
  // torna: bracciata a dorso, un giro intero, di nuovo disteso davanti a lui
  assert.ok(via.length&&via.length===via.at(-1).i-via[0].i+1,`${nome}: torna una volta sola`);
  const durata=via.length/60;assert.ok(durata>.7&&durata<1.5,`${nome}: torna in ${durata.toFixed(2)} s, più svelto del video (2,2 s)`);
  assert.ok(giro>330&&giro<390,`${nome}: si gira tutto: ${giro.toFixed(0)} gradi`);
  const dorso=via.filter(e=>e.torna<16);assert.ok(max(dorso,e=>e.manoTorna)>.1&&max(dorso,e=>e.bracciata)>.4,`${nome}: il braccio passa sopra l'acqua e va indietro: ${cm(max(dorso,e=>e.manoTorna))} e ${cm(max(dorso,e=>e.bracciata))} cm`);
  const dopo=q.filter(e=>e.i>via.at(-1).i+15);assert.ok(dopo.length>15&&dopo.every(e=>e.stato==='marca')&&max(dopo,e=>e.busto)<50&&min(dopo,e=>e.alta)>.25,`${nome}: è di nuovo disteso su di lui con il braccio alto`);
  const tutto=q.filter(e=>e.i>=30);
  assert.ok(min(tutto,e=>e.tocca)>.12,`${nome}: mani, piedi e testa non gli entrano nel busto: ${cm(min(tutto,e=>e.tocca))} cm dal centro`);
  assert.ok(max(tutto,e=>e.piedi)<-.05,`${nome}: i piedi restano sott'acqua: ${cm(max(tutto,e=>e.piedi))} cm`);
  const scatto=max(tutto,e=>e.passo),quando=tutto.find(e=>e.passo===scatto).i;assert.ok(scatto<.25,`${nome}: mani e piedi senza scatti: ${cm(scatto)} cm nel fotogramma ${quando}`);
  // mentre l'avambraccio passa dalla bracciata alla posa (un quarto di secondo) il braccio che nuotava può girare di più, per 1-4 fotogrammi
  const entra=q.findIndex(e=>e.stato==='duemani'),limite=i=>i-q[entra].i<16&&i>=q[entra].i?25:8;
  const fuori=q.flatMap(e=>e.fuori.map(x=>[x.split(' ')[0],+x.split(' ')[1],e.i]));assert.ok(fuori.every(x=>x[1]<limite(x[2])),`${nome}: nessuna giuntura oltre la guida: ${JSON.stringify(fuori.filter(x=>x[1]>=limite(x[2])).slice(0,5))}`);
  esiti.push(`${nome}: a due mani per ${(arriva.length/60).toFixed(2)} s, gambe da ${cm(apre)} a ${cm(chiude)} cm; torna in ${durata.toFixed(2)} s girandosi di ${giro.toFixed(0)} gradi, passo più lungo ${cm(scatto)} cm, giunture al massimo ${Math.max(0,...fuori.filter(x=>limite(x[2])===8).map(x=>x[1])).toFixed(0)} gradi oltre la guida`);
}
console.log('OK CHI DIFENDE ARRIVA A DUE MANI E TORNA A DORSO · '+esiti.join(' · '));
