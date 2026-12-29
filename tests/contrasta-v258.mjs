// v2.58 (Ale 29/12: «CONTRASTA fa alzare solo il braccio al giocatore in difesa e se lo tappo per la terza volta allora fa quel salto e nel caso sia messo bene ruba la palla oppure
// l'arbitro fischia il fallo»). La regola (contrasto, messoBene, momentoSalto, chiudiSalto in regole.js, SALTO_PALLA in taratura.js) e il gesto disegnato (DISTURBO_VIDEO in palla-video.js).
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),misura=process.argv.includes('--misura');
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];let r;
try{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=20;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async ()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Re=await import('/src/regole.js'),Ta=await import('/src/taratura.js'),In=await import('/src/input.js'),Gi=await import('/src/grafica/giunture.js');
    const G=H.game,B=H.ball,S=Ta.SALTO_PALLA,V3=H.camera.position.constructor,v=new V3(),out={regola:{},gesto:{}};H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const D=H.teams[0],A=H.teams[1],gx=St.goalX(A),dir=A.dir,tutti=[...D.players,...A.players],pari={...D.players[3].s};
    const libero=t=>t.players.filter(p=>!p.isGK&&!p.excluded&&p.mano!=='S'),d=libero(D)[2],c=libero(A)[2];
    // chi ha la palla è fermo di fronte alla porta, chi difende a un metro nella posizione chiesta (avanti e verso la sua mano, nel suo riferimento)
    const metti=(avanti,mano)=>{const m=c.mano==='S'?-1:1;G.shot=20;G.clock=200;c.x=gx-dir*8;c.z=2;c.fx=dir;c.fz=0;c.vx=c.vz=0;c.oriz=0;c.stunUntil=0;c.act=null;c.charging=false;d.x=c.x+c.fx*avanti;d.z=c.z+c.fx*mano*m;
      const L=Math.hypot(d.x-c.x,d.z-c.z)||1;d.fx=(c.x-d.x)/L;d.fz=(c.z-d.z)/L;d.vx=d.vz=0;d.oriz=0;d.act=null;let k=0;for(const q of tutti)if(q!==c&&q!==d&&!q.isGK){q.x=c.x-dir*(6+k*1.1);q.z=-7;q.vx=q.vz=0;q.act=null;k++;}};
    const da_capo=(avanti,mano)=>{for(const q of tutti)Object.assign(q,{excluded:false,uscendo:false,freeThrow:false,saltoPalla:null,colpi:[],stunUntil:0,tackleCD:0,fintaC:0,manoFianco:null,pressatoUntil:0});
      Object.assign(G,{state:'play',penalty:null,rigoreDifferito:null,after:null,fermoFallo:null});metti(avanti,mano);Re.giveBall(c);c.freeThrow=false;G.time+=2;c.s={...c.s,frz:70,pas:70};d.s={...d.s,dif:70,frz:70,dis:70};};
    const conta=(quante,avanti,mano,f)=>{const e={};for(let i=0;i<quante;i++){da_capo(avanti,mano);const esito=f();e[esito]=(e[esito]||0)+1;}return e;};
    const tre=()=>{const a=Re.contrasto(d,c);if(a!=='disturbo')return 'subito '+a;G.time+=.3;d.tackleCD=0;const b=Re.contrasto(d,c);if(b!=='disturbo')return 'subito '+b;G.time+=.3;const s=Re.contrasto(d,c);if(s!=='salto'||G.state!=='play'||B.holder!==c)return 'terzo '+s;
      if(Re.chiudiSalto(d)!==null)return 'esito prima della mano';G.time+=S.arriva+.01;return Re.chiudiSalto(d);};
    G.autoplay=false;St.setCtrl(d);      // con il gioco automatico nessuno è comandato
    out.regola.manoSua=conta(400,-.2,.95,tre);out.regola.davanti=conta(400,1,0,tre);out.regola.altra=conta(400,0,-1,tre);out.regola.dietro=conta(400,-1,0,tre);
    out.regola.via=conta(20,-.2,.95,()=>{Re.contrasto(d,c);Re.contrasto(d,c);const s=Re.contrasto(d,c);if(s!=='salto')return 'subito '+s;Re.giveBall(A.players.find(q=>q!==c&&!q.isGK));G.time+=S.arriva+.01;const e=Re.chiudiSalto(d);return e+(d.stunUntil>G.time?' e resta un attimo fermo':'');});
    // la stessa cosa sul lato della mano, con qualità diverse
    const rubate=(dif,pas)=>conta(400,-.2,.95,()=>{d.s={...d.s,dif};c.s={...c.s,frz:pas,pas};return tre();}).rubata||0;out.regola.forte=rubate(95,60);out.regola.debole=rubate(55,90);
    G.autoplay=true;St.setCtrl(null);out.regola.computer=conta(400,-.2,.95,tre);G.autoplay=false;St.setCtrl(d);
    // il segnale d'oro
    const oro=(avanti,mano,tocchi)=>{da_capo(avanti,mano);d.colpi=Array.from({length:tocchi},(_,i)=>G.time-.3*(i+1));return Re.momentoSalto(d,c);};
    out.regola.oro={dueTocchi:oro(-.2,.95,2),unTocco:oro(-.2,.95,1),davanti:oro(1,0,2),dietro:oro(-1,0,2)};
    // --- il gesto: due tocchi e il terzo, dal lato e da davanti
    // v2.59: la terza volta parte con il braccio alzato dalla parte sbagliata, quello che mura il tiro: al primo tocco si scambiano
    for(const [nome,avanti,mano,altro] of [['di fronte',1.1,0],['dalla parte della mano',.35,1.05],['con l’altro braccio alzato',.35,1.05,true]]){
      for(const k in In.keys)In.keys[k]=false;da_capo(avanti,mano);G.autoplay=false;D.human=true;A.human=false;const q=[];let prima=null,esito=null;
      const O=d.mesh.corpo.ossa,L=c.mesh.corpo.ossa,s=d.mesh.corpo.pallaVideo,pos=(X,k)=>X[k].getWorldPosition(v).clone();
      const seg=(p,z,x)=>{const n=z.clone().sub(p),k=Math.max(0,Math.min(1,x.clone().sub(p).dot(n)/(n.lengthSq()||1)));return p.clone().addScaledVector(n,k).distanceTo(x);};
      for(let i=0;i<150;i++){
        metti(avanti,mano);c.decideT=5;B.holdTime=.05;if(d.saltoPalla&&d.saltoPalla.fino-G.time<.03){d.saltoPalla=null;esito=i;}      // qui si guarda solo il gesto
        if(altro&&i<20)s.perPalla=0;
        if(i===80||i===101||i===122)Re.contrasto(d,c);window.__passo();H.replay.interrompiReplay();
        const alto=s.lato>0?1:0,mani=[pos(O,'manoD'),pos(O,'manoS')],gomiti=[pos(O,'avamD'),pos(O,'avamS')],spalle=[pos(O,'bracD'),pos(O,'bracS')],testa=pos(L,'testa'),sua=pos(O,'testa'),palla=new V3(...(c.ballVistaW||[B.x,B.y,B.z])),punti=[...mani,...gomiti,pos(O,'piedeD'),pos(O,'piedeS')];
        q.push({i,lato:s.lato,caviglie:pos(O,'piedeD').distanceTo(pos(O,'piedeS')),stato:s.stato,affondo:s.affondo>=0,spalle:(spalle[0].y+spalle[1].y)/2,bacino:pos(O,'bacino').y,mano:mani[alto].y,verso:mani[alto].distanceTo(palla),testa:Math.min(seg(spalle[alto],gomiti[alto],testa),seg(gomiti[alto],mani[alto],testa)),
          faccia:seg(gomiti[alto],mani[alto],sua),passo:prima?Math.max(...punti.map((p,k)=>p.distanceTo(prima[k]))):0,fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(d.mesh.corpo))).map(f=>f.quale+' '+f.oltre)});prima=punti;
      }
      D.human=false;G.autoplay=true;out.gesto[nome]={q,esito};
    }
    return out;
  });
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[]);
const R=r.regola,cm=x=>Math.round(x*100),grave=e=>(e.fallo||0)+(e.espulsione||0)+(e.rigore||0),subito=e=>Object.entries(e).filter(([k])=>k.startsWith('subito')).reduce((n,[,x])=>n+x,0);
if(misura)console.log(JSON.stringify(R));
for(const [nome,e] of Object.entries(R))if(typeof e==='object'&&nome!=='oro'&&nome!=='via')assert.ok(Object.keys(e).every(k=>['fallo','espulsione','rigore','rubata','subito rubata'].includes(k))&&subito(e)<40,`${nome}: i primi due tocchi disturbano, il terzo è un salto con il suo esito: ${JSON.stringify(e)}`);
const quota=e=>(e.rubata||0)/(400-subito(e));
assert.ok(quota(R.manoSua)>.6&&quota(R.manoSua)<.8,`messo bene la ruba circa sette volte su dieci: ${quota(R.manoSua).toFixed(2)}`);
assert.ok(quota(R.computer)>.13&&quota(R.computer)<.33,`il computer due volte su dieci: ${quota(R.computer).toFixed(2)}`);
for(const nome of ['davanti','altra','dietro'])assert.ok(quota(R[nome])<.12&&grave(R[nome])>320,`${nome}: messo male è fallo: ${JSON.stringify(R[nome])}`);
assert.ok(R.forte>R.debole+60,`conta la bravura: ${R.debole} e ${R.forte} su 400`);
assert.deepEqual(R.via,{'vuoto e resta un attimo fermo':20},'se la palla è già partita salta a vuoto, senza fallo');
assert.deepEqual(R.oro,{dueTocchi:true,unTocco:false,davanti:false,dietro:false},'oro solo dopo due tocchi e messo bene');
const righe=[];
for(const [nome,{q,esito}] of Object.entries(r.gesto)){
  const tra=(a,b)=>q.filter(e=>e.i>=a&&e.i<b),max=(l,f)=>Math.max(...l.map(f)),min=(l,f)=>Math.min(...l.map(f)),fermo=tra(72,80),due=tra(80,122),terzo=tra(122,150);
  if(misura)for(const e of q)if(e.i>=76&&e.i%3===0)console.log(nome,e.i,e.stato,e.affondo,'spalle',cm(e.spalle),'mano',cm(e.mano),'dalla palla',cm(e.verso),'testa',cm(e.testa),'faccia',cm(e.faccia),'passo',cm(e.passo),e.fuori.join());
  assert.ok(q.slice(70).every(e=>e.stato==='marca')&&esito,nome+': sta marcando disteso');
  const base=max(fermo,e=>e.spalle),su=max(due,e=>e.spalle)-base,salta=max(terzo,e=>e.spalle)-base;
  assert.ok(due.every(e=>!e.affondo)&&su<.05,`${nome}: ai primi due tocchi il corpo non salta, spalle su di ${cm(su)} cm`);
  assert.ok(terzo.some(e=>e.affondo)&&salta>.18,`${nome}: al terzo salta: ${cm(salta)} cm`);
  // il braccio invece si muove tutte e due le volte: prima si alza, poi scende verso la palla
  for(const da of [80,101]){const g=tra(da,da+21),alta=g.reduce((m,e)=>e.mano>m.mano?e:m),vicina=min(g.filter(e=>e.i>alta.i),e=>e.verso),riposo=min(fermo,e=>e.verso);
    assert.ok(alta.mano-min(g,e=>e.mano)>.08,`${nome}: il braccio si alza e scende: ${cm(alta.mano)} e ${cm(min(g,e=>e.mano))} cm`);assert.ok((alta.verso-vicina>.12||riposo-vicina>.3)&&vicina<riposo,`${nome}: e va verso la palla: da ${cm(alta.verso)} a ${cm(vicina)} cm (fermo ${cm(riposo)})`);}
  assert.ok(min(tra(80,150),e=>e.testa)>.16,`${nome}: il braccio passa accanto alla sua testa: ${cm(min(tra(80,150),e=>e.testa))} cm`);
  assert.ok(min(tra(80,150),e=>e.faccia)>.3,`${nome}: e non davanti alla propria faccia: ${cm(min(tra(80,150),e=>e.faccia))} cm dal centro della testa`);
  assert.ok(max(due,e=>e.passo)<.1&&max(terzo,e=>e.passo)<.18,`${nome}: senza scatti: ${cm(max(due,e=>e.passo))} e ${cm(max(terzo,e=>e.passo))} cm per fotogramma`);
  const oltre=Math.max(0,...q.slice(76).flatMap(e=>e.fuori.map(f=>+f.split(' ').at(-1))));assert.ok(oltre<=15,`${nome}: giunture ${oltre} gradi oltre la guida`);
  assert.ok(new Set(tra(90,150).map(e=>e.lato)).size===1,`${nome}: il braccio è sempre lo stesso`);
  assert.ok(min(tra(80,150),e=>e.caviglie)>.35,`${nome}: le gambe non si incrociano: caviglie a ${cm(min(tra(80,150),e=>e.caviglie))} cm`);
  if(nome.startsWith('con')){const accanto=r.gesto['dalla parte della mano'].q,v=l=>min(l.filter(e=>e.i>=101&&e.i<122),e=>e.verso);
    assert.ok(fermo.every(e=>e.lato===-q.at(-1).lato)&&v(q)<v(accanto)+.05,`${nome}: passa a quello dalla parte della palla: a ${cm(v(q))} cm, come chi l'aveva già alzato (${cm(v(accanto))})`);}
  righe.push(`${nome}: due tocchi con il corpo fermo (${cm(su)} cm), al terzo sale di ${cm(salta)} cm, giunture al massimo ${oltre} gradi oltre la guida`);
}
console.log(`OK CONTRASTA: DUE TOCCHI DI BRACCIO, IL TERZO SALTA · dalla parte della sua mano la ruba ${Math.round(quota(R.manoSua)*100)} volte su 100, da davanti ${Math.round(quota(R.davanti)*100)}, da dietro ${Math.round(quota(R.dietro)*100)}; ${righe.join(' · ')}`);
