// v2.27, ATTORNO AL BRACCIO DEL DIFENSORE (Ale: «serie di finte e tiro a rimbalzo»). Gioco vero, un destro e un mancino con un uomo davanti a braccio alto: dopo le
// finte il braccio si allarga basso, la palla esce di lato, non tocca il braccio disegnato del difensore e rimbalza sull'acqua prima del portiere. Senza finte,
// senza nessuno davanti o con un altro uomo da quella parte il tiro resta quello di sempre. Si controlla anche che niente scatti, che la palla vera parta
// da dove la mano disegnata la lascia e che braccio e busto restino nella guida delle giunture.
// Uso: npm run aggira-muro [-- --misura [--quadri]]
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
    const H=window.__pallanuoto,St=await import('/src/stato.js'),In=await import('/src/input.js'),Re=await import('/src/regole.js'),Ti=await import('/src/tiri.js'),
      S=await import('/src/grafica/scena.js'),Gi=await import('/src/grafica/giunture.js'),G=H.game,B=H.ball;
    H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const V3=H.camera.position.constructor,Q=H.camera.quaternion.constructor,v=new V3(),t=H.teams[0],a=H.teams[1],gx=St.goalX(t),fx=t.dir;
    // tasto: fotogrammi con TIRO tenuto (78 = due finte); uomo: [davanti, di lato dalla parte del braccio] o null; portiere: z dalla parte del braccio
    const scena=({mano='D',dist=6.5,tasto=78,uomo=[1.4,0],altro=null,portiere=-.4,computer=false})=>{
      const h=t.players.filter(p=>!p.isGK&&!p.excluded)[3],[D,D2]=a.players.filter(p=>!p.isGK&&!p.excluded),vera=h.mano,lz=t.dir*(mano==='S'?-1:1),q=[];h.mano=mano;
      const o={mano,dist,q,lancio:null,vel:null,atto:null,stacco:null,tocca:null};let vy=0;
      const fermi=()=>{let k=0;const metti=(p,[x,z])=>{p.x=h.x+fx*x;p.z=h.z+lz*z;p.vx=p.vz=0;p.oriz=0;p.fx=-fx;p.fz=0;p.stunUntil=0;p.act=null;};
        for(const p of [...t.players,...a.players])if(p!==h&&!p.isGK&&!p.excluded){if(p===D&&uomo)metti(p,uomo);else if(p===D2&&altro)metti(p,altro);else{p.x=h.x-t.dir*(3+k*1.2);p.z=h.z-t.dir*8;p.vx=p.vz=0;k++;}}
        const gk=a.players[0];if(o.lancio===null){gk.x=gx-t.dir*.6;gk.z=lz*portiere;gk.vx=gk.vz=0;}G.shot=20;h.pressatoUntil=0;h.decideT=5;};
      for(const k in In.keys)In.keys[k]=false;
      G.state='play';G.penalty=null;h.x=gx-t.dir*dist;h.z=0;h.fx=fx;h.fz=0;Re.giveBall(h);Object.assign(h,{freeThrow:false,act:null,charging:false,stamina:1,oriz:0,vx:0,vz:0,fakeCount:0,ultimaFintaT:-9});
      St.setCtrl(h);t.human=true;G.autoplay=false;
      for(let i=0;i<45;i++){h.x=gx-t.dir*dist;h.z=0;h.vx=h.vz=0;h.fx=fx;h.fz=0;fermi();window.__passo();H.replay.interrompiReplay();}
      if(computer){t.human=false;St.setCtrl(null);}
      const O=h.mesh.corpo.ossa,OD=D.mesh.corpo.ossa,L=mano==='S'?'S':'D',A=mano==='S'?'D':'S',dal=u=>[(u.x-h.x)*fx,u.y,(u.z-h.z)*lz],rel=(k,W=O)=>{W[k].getWorldPosition(v);return dal(v);};
      for(let i=0;i<170;i++){
        fermi();
        if(!computer)In.keys.KeyK=i<tasto;
        else if(i===0){Object.assign(h,{fakeCount:1,ultimaFintaT:G.time});Ti.startAct(h,'shot',.3,()=>Ti.doShoot(h,.8,false,null));}
        window.__passo();H.replay.interrompiReplay();fermi();
        if(h.act&&h.act.kind!=='fake'&&!o.atto)o.atto={kind:h.act.kind,aggira:!!h.act.aggira,wind:h.act.wind,i};
        if(o.lancio!==null&&G.state!=='play')break;      // il fischio: da qui comincia l'esultanza o la ripresa, che hanno le loro prove
        const b=S.ball3d.position;
        if(B.state==='flight'&&o.lancio===null){o.lancio=i;o.vel=Math.hypot(B.vx,B.vy||0,B.vz);o.rimbalzo=!!B.rimbalzo;o.punto=B.tiroReplay?.origine||null;}
        // dove la palla tocca l'acqua: il primo punto in cui smette di scendere (metri dalla linea di porta)
        if(B.state==='flight'){if(o.tocca===null&&i>o.lancio&&vy<-.5&&B.vy>vy+.8)o.tocca=[(gx-B.x)*fx,B.y];vy=B.vy;}
        q.push({i,palla:dal(b),vera:dal(B),testa:rel('testa'),mano:rel('mano'+L),spalla:rel('brac'+L),altra:rel('mano'+A),bacino:rel('bacino'),
          uomo:uomo?['D','S'].map(l=>['brac','avam','mano'].map(k=>rel(k+l,OD))):null,testaUomo:uomo?rel('testa',OD):null,
          giri:['brac'+L,'avam'+L,'mano'+L].map(k=>O[k].getWorldQuaternion(new Q()).toArray()),fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(h.mesh.corpo))).map(f=>[f.quale,f.oltre])});
        if(o.lancio!==null&&i-o.lancio>26)break;
      }
      for(const k in In.keys)In.keys[k]=false;St.setCtrl(null);t.human=false;G.autoplay=true;h.act=null;h.charging=false;
      for(let i=0;i<50;i++){window.__passo();H.replay.interrompiReplay();}
      h.mano=vera;return o;
    };
    return {destro:scena({}),mancino:scena({mano:'S'}),vicino:scena({dist:5,uomo:[1.1,.1]}),lontano:scena({mano:'S',dist:7.8,uomo:[1.9,-.4],portiere:.4}),computer:scena({computer:true}),
      senzaFinte:scena({tasto:9}),senzaUomo:scena({uomo:null}),coperto:scena({altro:[.9,.8]}),lato:scena({uomo:[1.4,.7]})};
  });
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[],'nessun errore nella pagina');
const cm=x=>Math.round(x*100),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const segmento=(p,a,b)=>{const d=b.map((x,i)=>x-a[i]),l=d.reduce((s,x)=>s+x*x,0)||1,u=Math.max(0,Math.min(1,d.reduce((s,x,i)=>s+x*(p[i]-a[i]),0)/l));return dist(p,a.map((x,i)=>x+d[i]*u));};
const RAGGIO=.108,A=Object.fromEntries(Object.entries(r).map(([nome,o])=>{
  const q=o.q,da=o.atto?.i??0,prima=q.filter(f=>f.i>=da&&f.i<o.lancio),ultimo=prima.at(-1);
  let scatto=0,dove='',mano=0,presa=0,gira=0,braccio=9,corpi=9;const guida={};
  for(let k=1;k<q.length;k++)if(q[k].i>da){for(const n of ['testa','bacino','altra']){const s=dist(q[k][n],q[k-1][n]);if(s>scatto){scatto=s;dove=n+' '+(q[k].i-o.lancio);}}
    mano=Math.max(mano,dist(q[k].mano,q[k-1].mano));for(const n of [1,2])gira=Math.max(gira,2*Math.acos(Math.min(1,Math.abs(q[k].giri[n].reduce((t,x,j)=>t+x*q[k-1].giri[n][j],0)))));}
  for(const f of prima)presa=Math.max(presa,dist(f.palla,f.mano));
  // la palla disegnata in volo e il braccio del difensore: fra un fotogramma e l'altro fa mezzo metro, quindi si guarda tutto il tratto
  for(const f of q)if(f.uomo&&f.i>=o.lancio){const p=q.find(x=>x.i===f.i-1);if(p)for(let s=0;s<=20;s++){const u=f.palla.map((x,i)=>p.palla[i]+(x-p.palla[i])*s/20);for(const [b,a,m] of f.uomo)braccio=Math.min(braccio,segmento(u,b,a)-RAGGIO,segmento(u,a,m)-RAGGIO);braccio=Math.min(braccio,dist(u,f.testaUomo)-RAGGIO-.12);}}
  for(const f of q)if(f.uomo&&f.i>=da)for(const [b,a,m] of f.uomo)corpi=Math.min(corpi,segmento(f.mano,b,a),segmento(f.mano,a,m),dist(f.mano,f.testaUomo)-.12);
  for(const f of q)if(f.i>=da&&f.i<=o.lancio+20)for(const [n,x] of f.fuori)if(!(guida[n]?.[0]>=x))guida[n]=[x,f.i-o.lancio];
  // il punto di stacco: la palla vera nel primo fotogramma di volo, tornata indietro lungo il volo, e la mano disegnata
  const v0=q.find(f=>f.i===o.lancio).vera,v1=q.find(f=>f.i===o.lancio+1).vera,m0=ultimo.palla,m1=q.find(f=>f.i===o.lancio).mano;let stacco=9;
  for(let s=0;s<=1;s+=.05){const w=v0.map((x,i)=>x-(v1[i]-x)*s);for(let k=0;k<=1;k+=.1)stacco=Math.min(stacco,dist(w,m0.map((x,i)=>x+(m1[i]-x)*k)));}
  const fuori=ultimo.palla[2],alta=ultimo.palla[1],bassa=Math.min(...prima.slice(4).map(f=>f.palla[1])),pende=Math.atan2(ultimo.testa[2]-ultimo.bacino[2],ultimo.testa[1]-ultimo.bacino[1])*180/Math.PI;
  return [nome,{o,scatto,dove,mano,presa,gira,braccio,corpi,guida,stacco,fuori,alta,bassa,pende,dietro:Math.max(...prima.map(f=>f.testa[0]-f.palla[0]))}];
}));
if(misura)for(const [n,x] of Object.entries(A)){
  console.log(`${n.padEnd(11)} ${x.o.atto?.kind}${x.o.atto?.aggira?' ATTORNO':''} · ${x.o.vel?.toFixed(1)} m/s · allo stacco ${cm(x.fuori)} cm in fuori, ${cm(x.alta)} su, corpo ${Math.round(x.pende)}° · dietro ${cm(x.dietro)} · palla-braccio dell'uomo ${cm(x.braccio)} · mano-uomo ${cm(x.corpi)} · palla vera-mano ${cm(x.stacco)} · tocca l'acqua a ${x.o.tocca?.map(y=>y.toFixed(1))}`);
  console.log(`            scatto ${cm(x.scatto)} (${x.dove}) · mano ${cm(x.mano)} · palla in mano ${cm(x.presa)} · giro ${x.gira.toFixed(2)} · guida ${JSON.stringify(x.guida)}`);
  if(process.argv.includes('--quadri'))for(const f of x.o.q)if(f.i>=(x.o.atto?.i??0))console.log('   ',f.i-x.o.lancio,'palla',f.palla.map(cm).join(' '),'mano',f.mano.map(cm).join(' '),'testa',f.testa.map(cm).join(' '),'altra',f.altra.map(cm).join(' '),JSON.stringify(f.fuori));
}

for(const n of ['destro','mancino','vicino','lontano','computer']){
  const x=A[n],o=x.o;
  assert.ok(o.atto?.aggira&&o.lancio!==null,`${n}: dopo le finte, con un uomo davanti, il tiro gli gira attorno`);
  assert.ok(x.fuori>.75&&x.alta<.65,`${n}: la palla lascia la mano larga (${cm(x.fuori)} cm in fuori) e bassa (${cm(x.alta)} cm dall'acqua)`);
  assert.ok(x.pende>14&&x.pende<30,`${n}: il corpo si inclina dalla parte del braccio (${Math.round(x.pende)}°), senza cadere`);
  assert.ok(x.dietro>.38&&x.bassa>.12,`${n}: prima della frusta la palla va dietro (${cm(x.dietro)} cm) e non tocca l'acqua (${cm(x.bassa)} cm)`);
  assert.ok(x.braccio>.10,`${n}: la palla passa accanto al braccio alzato del difensore senza toccarlo (${cm(x.braccio)} cm)`);
  assert.ok(x.corpi>.25,`${n}: la mano di chi tira non entra nel difensore (${cm(x.corpi)} cm)`);
  // da meno di 6 metri il gioco non fa rimbalzare la palla (TRAIETTORIE_TIRO.rimbalzoDistanzaMin): resta un tiro basso
  if(n!=='vicino')assert.ok(o.rimbalzo&&o.tocca&&o.tocca[0]>.7&&o.tocca[0]<2.2&&o.tocca[1]<.2,`${n}: la palla rimbalza sull'acqua davanti al portiere (${JSON.stringify(o.tocca)})`);
  assert.ok(x.stacco<.21,`${n}: la palla vera parte dalla mano disegnata (${cm(x.stacco)} cm)`);
  assert.ok(x.presa<.16,`${n}: la palla resta nella mano (${cm(x.presa)} cm dal polso al centro della palla)`);
  assert.ok(x.scatto<.19&&x.mano<.31&&x.gira<.70,`${n}: niente scatti (${cm(x.scatto)} cm in un fotogramma, ${x.dove}; la mano ${cm(x.mano)}; giro ${x.gira.toFixed(2)} rad)`);
  // la spalla era già girata oltre la guida nella posa di chi tiene la palla, le gambe sono quelle della bicicletta (tests/tiro-caricato-v226.mjs)
  for(const [g,[v,i]] of Object.entries(x.guida))if(!/^(anca|ginocchio|caviglia|gambe)/.test(g))assert.ok(v<=(/^spallaGira/.test(g)?26:6),`${n}: ${g} oltre la guida di ${v}° al fotogramma ${i}`);
}
assert.ok(Math.abs(A.destro.fuori-A.mancino.fuori)<.04&&Math.abs(A.destro.pende-A.mancino.pende)<4,'il mancino fa lo stesso gesto allo specchio');
for(const [n,perche] of [['senzaFinte','senza finte'],['senzaUomo','senza nessuno davanti'],['coperto','con un altro uomo dalla parte del braccio'],['lato','con il difensore già da quella parte']])
  assert.ok(A[n].o.atto&&!A[n].o.atto.aggira&&A[n].fuori<.5,`${perche} il tiro resta quello di sempre (${cm(A[n].fuori)} cm in fuori)`);
console.log('OK attorno al braccio: '+['destro','mancino','computer'].map(n=>`${n} palla ${cm(A[n].fuori)} cm in fuori e ${cm(A[n].alta)} su, corpo ${Math.round(A[n].pende)}°, a ${cm(A[n].braccio)} cm dal braccio dell'uomo`).join('; '));
