// Registra dal gioco vero i due tiri del riscaldamento in acqua del prepartita (v2.80): un alza e tira che finisce in gol
// e un passaggio con tiro al volo parato. Le scene sono quelle del training center («Alza e tira» e «Tiro al volo»), con i
// comandi di chi gioca; si salvano le ossa disegnate di chi tira, di chi passa e del portiere e il pallone, 60 volte al secondo.
//   node strumenti/registra-tiri-prepartita.mjs --prova [--semi=1,2,3]      solo gli esiti, per scegliere il seme
//   node strumenti/registra-tiri-prepartita.mjs --scrivi                    riscrive src/grafica/dati/tiri-prepartita.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const prova=process.argv.includes('--prova'), scrivi=process.argv.includes('--scrivi'), grezzo=arg('grezzo');
const foto=arg('foto');      // cartella dove salvare una foto ogni sei fotogrammi, per guardare le riprese
// Le due riprese scelte: seme del caso, tentativo della sfida, mira (freccia tenuta) e fotogrammi di TIRO.
export const SCELTE={
  alza:{ sfida:'alza', seme:+(arg('seme-alza')||6), tentativo:+(arg('tentativo-alza')||0), mira:arg('mira-alza')||'ArrowUp', tasto:+(arg('tasto-alza')||4), esito:'gol' },
  volo:{ sfida:'volo', seme:+(arg('seme-volo')||2), tentativo:+(arg('tentativo-volo')||0), mira:arg('mira-volo')||'ArrowDown', tasto:4, esito:'parata' },
};
// posti del tiro al volo (metri dalla porta, metri di lato): chi passa, chi tira
const POSTI_VOLO=(arg('posti-volo')||'5.7,-0.3,6.2,2.6').split(',').map(Number).reduce((a,v,i)=>(i%2?a[a.length-1].push(v):a.push([v]),a),[]);
const POSTO_ALZA=(arg('posto-alza')||'6.6,-2.2').split(',').map(Number);
const PRIMA=42, PRIMA_ALZA=22, DOPO=96;      // fotogrammi registrati prima del comando e dopo l'esito

async function ripresa(browser,porta,{sfida,seme,tentativo,mira,tasto}){
  const page=await (await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage(),errori=[];
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(seme=>{
    let seed=seme;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{ for(let i=0;i<n;i++){window.__now+=1000/60;window.__raf(window.__now);window.__dopoPasso?.();} };
    window.__finche=(f,max=1500)=>{ let n=0;while(!f()&&n<max){window.__passi(1);n++;} if(n>=max)throw new Error('mai successo: '+f);return n; };
    window.__tasto=(c,giu)=>window.dispatchEvent(new KeyboardEvent(giu?'keydown':'keyup',{code:c,key:c,bubbles:true}));
  },seme);
  await page.goto(`http://127.0.0.1:${porta}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:90000});
  await page.addStyleTag({content:'#menu *,.vista{animation:none!important;transition:none!important}'});
  await page.evaluate(()=>{ const H=window.__pallanuoto;window.__disegna=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{}; });
  await page.locator('#vHome [data-va="allenamento"]').tap();
  const r=await page.evaluate(async({sfida,tentativo,mira,tasto,PRIMA,PRIMA_ALZA,DOPO,foto,POSTI_VOLO,POSTO_ALZA})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Sc=await import('/src/grafica/scena.js'),G=H.game,B=H.ball,[t,o]=H.teams;
    document.querySelector(`.sf-sfida[data-sfida="${sfida}"]`).click();window.__finche(()=>G.sfida.fase==='gioco');
    for(let k=0;k<tentativo;k++){ const n=G.sfida.tentativo;window.__tasto('KeyK',true);window.__passi(3);window.__tasto('KeyK',false);window.__finche(()=>G.sfida.tentativo>n&&G.sfida.fase==='gioco',1500); }
    const gk=o.players[0], primo=St.ctrl, altro=sfida==='volo'?t.players.find(p=>p!==primo&&!p.isGK&&p.mesh.g.visible):null, dif=sfida==='alza'?o.players[6]:null;
    const atleti=[primo,altro,gk].filter(Boolean), ruoli=sfida==='volo'?['passa','tira','portiere']:['tira','portiere'];
    const V3=H.camera.position.constructor,Q4=H.camera.quaternion.constructor,v=new V3(),q=new Q4();
    const ossa=atleti.map(p=>{ const L=[];p.mesh.g.traverse(x=>{ if(x.isBone)L.push(x); });return L; });
    const bacino=atleti.map(p=>p.mesh.corpo.ossa.bacino);
    const fuoriBacino=ossa.map((L,i)=>L.filter(x=>{ let y=x;while(y&&y!==bacino[i])y=y.parent;return !y; }).map(x=>x.name));
    const quadri=[],eventi={},scatti=[];
    const via=()=>{ if(dif){ dif.x=primo.x-t.dir*9;dif.z=-9*Math.sign(primo.z||1);dif.vx=dif.vz=0; } };
    window.__dopoPasso=()=>{
      const f={t:G.time,stato:B.state,tipo:B.kind||'',tiene:atleti.indexOf(B.holder),a:[]};
      atleti.forEach((p,i)=>{ const g=p.mesh.g,b=bacino[i];g.updateWorldMatrix(true,true);
        b.getWorldPosition(v);b.getWorldQuaternion(q);
        const r=[g.position.x,g.position.y,g.position.z,g.quaternion.x,g.quaternion.y,g.quaternion.z,g.quaternion.w,v.x,v.y,v.z,q.x,q.y,q.z,q.w];
        p.mesh.corpo.prese[p.mano==='S'?'S':'D'].getWorldPosition(v);r.push(v.x,v.y,v.z);
        for(const x of ossa[i])if(x!==b)r.push(x.quaternion.x,x.quaternion.y,x.quaternion.z,x.quaternion.w);
        f.a.push(r); });
      const b3=Sc.ball3d;f.palla=[b3.position.x,b3.position.y,b3.position.z,b3.quaternion.x,b3.quaternion.y,b3.quaternion.z,b3.quaternion.w];
      if(f.tiene>=0){ const p=atleti[f.tiene],C=p.mesh.corpo,m=p.mano==='S'?'S':'D',presa=C.prese?.[m];
        if(presa){ presa.getWorldPosition(v);presa.getWorldQuaternion(q);f.mano=m;f.presa=[v.x,v.y,v.z,q.x,q.y,q.z,q.w]; } }
      quadri.push(f);
      const n=quadri.length-1;
      { const chi=B.holder?(B.holder===gk?'portiere':'atleta'):'',voce=B.state+':'+(B.kind||'')+':'+chi+(B.respintaDa?':respinta':'');
        if(eventi.comando!=null&&voce!==eventi.ultima){ (eventi.passi=eventi.passi||[]).push(n+' '+voce);eventi.ultima=voce; } }
      if(eventi.comando!=null){
        if(eventi.tiro==null&&B.state==='flight'&&B.kind!=='pass'&&B.shooter&&!B.shooter.isGK)eventi.tiro=n;
        if(eventi.passaggio==null&&B.state==='flight'&&B.kind==='pass')eventi.passaggio=n;
        if(eventi.presa==null&&eventi.passaggio!=null&&B.holder===altro)eventi.presa=n;
        if(eventi.esito==null&&G.sfida.fase==='esito'){eventi.esito=n;eventi.motivo=G.sfida.ultimoMotivo;}
        if(eventi.tiro!=null&&eventi.parata==null&&(B.toccoPortiere||B.holder===gk))eventi.parata=n;
        if(eventi.tiro!=null&&eventi.legno==null&&B.kind==='rebound'&&!B.toccoPortiere&&eventi.parata==null)eventi.legno=n;
        if(foto&&n>=eventi.comando-12&&n%6===0&&n<(eventi.esito??1e9)+50){ const C=H.camera,gx=St.goalX(t);C.position.set(gx-t.dir*9.2,2.5,5.6);C.fov=38;C.updateProjectionMatrix();C.lookAt(gx-t.dir*3.4,.45,-.4);C.updateMatrixWorld(true);
          window.__disegna(Sc.scene,C);scatti.push([n,H.renderer.domElement.toDataURL('image/jpeg',.85)]); }
      }
      via();
    };
    // nella sfida dell'alza e tira il portiere comincia fuori posto: qui aspetta fra i pali, come in un riscaldamento
    if(sfida==='alza'){ gk.x=St.goalX(t)-t.dir*.95;gk.z=.1;gk.vx=gk.vz=0;gk.oriz=0;gk.fx=-t.dir;gk.fz=0; }
    // e chi tira sta dove serve al filmato (la sfida lo mette al centro)
    if(sfida==='alza'){ const x=St.goalX(t)-t.dir*POSTO_ALZA[0],z=POSTO_ALZA[1]*t.dir;Object.assign(primo,{x,z,vx:0,vz:0,fx:t.dir,fz:0,lagX:x,lagZ:z}); }
    // nel tiro al volo chi passa e chi tira si scambiano di lato rispetto alla sfida: nel filmato chi tira è dalla parte della camera
    if(sfida==='volo'){ const gx=St.goalX(t),posa=(p,[metri,lato])=>{ const x=gx-t.dir*metri,z=lato*t.dir;Object.assign(p,{x,z,vx:0,vz:0,fx:t.dir,fz:0,lagX:x,lagZ:z}); };
      posa(primo,POSTI_VOLO[0]);posa(altro,POSTI_VOLO[1]); }
    via();
    // la freccia della mira si tiene solo insieme a TIRO: tenuta prima, chi ha la palla si gira e si sposta
    const tira=()=>{ if(mira==='nessuna')mira=null;if(mira)window.__tasto(mira,true);window.__passi(1);window.__tasto('KeyK',true);window.__passi(tasto);window.__tasto('KeyK',false);window.__passi(2);if(mira)window.__tasto(mira,false); };
    // nel tiro libero si aspetta meno: dopo mezzo secondo il gioco lo batte da solo
    window.__passi(sfida==='alza'?PRIMA_ALZA:PRIMA);eventi.comando=quadri.length;
    if(sfida==='alza')tira();
    else { window.__tasto('KeyD',true);window.__passi(4);window.__tasto('KeyD',false);window.__finche(()=>B.state==='flight'&&B.kind==='pass',90);tira(); }
    let n=0;while(eventi.esito==null&&n++<420)window.__passi(1);
    window.__passi(DOPO);
    window.__dopoPasso=null;
    return {scatti,quadri,eventi,ruoli,nomi:ossa.map((L,i)=>L.filter(x=>x!==bacino[i]).map(x=>x.name)),fuoriBacino,mani:atleti.map(p=>p.mano==='S'?'S':'D'),porta:St.goalX(t),dir:t.dir,
      gesto:G.sfida.gesto,posti:atleti.map(p=>[+(St.goalX(t)-p.x).toFixed(2)*t.dir,+p.z.toFixed(2)])};
  },{sfida,tentativo,mira,tasto,PRIMA,PRIMA_ALZA,DOPO,foto:!!foto,POSTI_VOLO,POSTO_ALZA});
  if(foto){ fs.mkdirSync(foto,{recursive:true});for(const [n,u] of r.scatti)fs.writeFileSync(path.join(foto,`${sfida}-q${String(n).padStart(3,'0')}.jpg`),Buffer.from(u.split(',')[1],'base64')); }
  delete r.scatti;
  await page.context().close();
  return {...r,errori};
}

// ---------- dal grezzo ai dati del gioco ----------
// Fotogrammi tenuti di ogni ripresa (a 60 al secondo), poi uno ogni due: 30 al secondo.
const FINESTRE={ alza:[0,160], volo:[0,210] };
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];
const gradi=(a,b)=>2*Math.acos(Math.min(1,Math.abs(dot(a,b))))*180/Math.PI;
function slerp(a,b,u){ let d=dot(a,b),s=1;if(d<0){d=-d;s=-1;}
  let x=1-u,y=u;if(d<.9995){ const th=Math.acos(d),k=Math.sin(th);x=Math.sin((1-u)*th)/k;y=Math.sin(u*th)/k; }
  const q=[0,1,2,3].map(i=>x*a[i]+s*y*b[i]),n=Math.hypot(...q);return q.map(v=>v/n); }
const dolce=u=>u*u*(3-2*u);
// SCATTI. Anche in partita qualche osso cambia posa in un fotogramma solo: tutto il corpo nell'istante del gol (il gioco si ferma
// e il disegno riparte da capo) e il braccio del portiere che va sul pallone. Qui quel salto si distende su sei fotogrammi (un
// decimo di secondo): dopo il salto per chi tira, prima per il portiere, che così arriva sul pallone nell'istante giusto.
function senzaScatti(traccia,misura,mescola,soglia,prima){
  const K=6;let tolti=0;
  for(let giro=0;giro<3;giro++){
    const passo=traccia.map((q,n)=>n?misura(traccia[n-1],q):0);
    for(let n=4;n<traccia.length-4;n++){
      const vicini=Math.max(...passo.slice(n-3,n),...passo.slice(n+1,n+4),soglia/25);
      if(passo[n]<soglia||passo[n]<2.5*vicini)continue;
      if(prima){ const da=Math.max(0,n-K-1),a=traccia[da],b=traccia[n];for(let j=da+1;j<n;j++)traccia[j]=mescola(a,b,dolce((j-da)/(n-da))); }
      else { const fino=Math.min(traccia.length-1,n+K),a=traccia[n-1],b=traccia[fino];for(let j=n;j<fino;j++)traccia[j]=mescola(a,b,dolce((j-n+1)/(fino-n+1))); }
      tolti++;n+=K;
    }
  }
  return tolti;
}
// RAFFICHE. Quando parte il passaggio, in partita, il braccio libero di chi riceve cambia posa di 55° in quattro fotogrammi: non è
// un salto di un fotogramma solo, ma a 30 fotogrammi al secondo la mano fa 20 cm in un colpo. Dove un osso gira più di TETTO gradi
// in un sessantesimo di secondo (540° al secondo) il movimento si distende sui fotogrammi vicini, metà prima e metà dopo, finché
// rientra: i movimenti più lenti restano identici. Non vale per il braccio che tira o passa né per le braccia del portiere, che
// devono arrivare sul pallone nell'istante registrato.
const TETTO=9;
function senzaRaffiche(traccia,misura,mescola,tetto){
  let giri=0;
  for(;giri<60;giri++){
    const veloci=new Set();
    for(let n=1;n<traccia.length;n++)if(misura(traccia[n-1],traccia[n])>tetto)for(let j=n-3;j<=n+2;j++)if(j>0&&j<traccia.length-1)veloci.add(j);
    if(!veloci.size)break;
    const nuova=new Map();
    for(const j of veloci)nuova.set(j,mescola(mescola(traccia[j-1],traccia[j+1],.5),traccia[j],.5));
    for(const [j,q] of nuova)traccia[j]=q;
  }
  return giri;
}
const braccio=(nome,lato)=>/^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/.test(nome)&&(!lato||nome.endsWith(lato));
const lerp=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u), metri=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function impacchetta(esce){
  const clips={},blocchi=[];let lunghezza=0;
  for(const [nome,r] of Object.entries(esce)){
    const [da,a]=FINESTRE[nome],Q=r.quadri.slice(da,a+1),ev=r.eventi,atleti=[];
    if(Q.length<a-da+1)throw new Error(`${nome}: registrati solo ${r.quadri.length} fotogrammi`);
    r.ruoli.forEach((ruolo,i)=>{
      const A=Q.map(f=>f.a[i]),nomi=r.nomi[i],prima=ruolo==='portiere';let tolti=0;
      // tracce: figura (x, z, giro), bacino nel mondo, mano che tira, poi le ossa
      const giro=A.map(v=>2*Math.atan2(v[4],v[6]));for(let n=1;n<giro.length;n++){ while(giro[n]-giro[n-1]>Math.PI)giro[n]-=2*Math.PI;while(giro[n]-giro[n-1]<-Math.PI)giro[n]+=2*Math.PI; }
      const figura=A.map((v,n)=>[v[0],v[2],giro[n]]),bacinoP=A.map(v=>v.slice(7,10)),bacinoQ=A.map(v=>v.slice(10,14)),mano=A.map(v=>v.slice(14,17));
      const ossa=nomi.map((_,b)=>A.map(v=>v.slice(17+4*b,21+4*b)));
      tolti+=senzaScatti(bacinoP,metri,lerp,.04,prima)+senzaScatti(bacinoQ,gradi,slerp,8,prima);
      // la mano resta quella vera: serve solo a tenere il pallone sulla mano disegnata (pallone registrato + mano disegnata − mano registrata)
      for(const t of ossa)tolti+=senzaScatti(t,gradi,slerp,12,prima);
      const lato=ruolo==='portiere'?null:r.mani[i]==='S'?'_l':'_r';let distesi=0;
      ossa.forEach((t,b)=>{ if(!braccio(nomi[b],lato)&&senzaRaffiche(t,gradi,slerp,TETTO))distesi++; });
      if(senzaRaffiche(bacinoQ,gradi,slerp,TETTO))distesi++;
      const ferme={},vive=[];
      nomi.forEach((n,b)=>{ if(Math.max(...ossa[b].map(q=>gradi(ossa[b][0],q)))<.5)ferme[n]=ossa[b][0].map(v=>+v.toFixed(4));else vive.push(b); });
      atleti.push({ruolo,mano:r.mani[i],ossa:vive.map(b=>nomi[b]),ferme,scattiTolti:tolti,ossaDistese:distesi,_:{figura,bacinoP,bacinoQ,mano,ossa:vive.map(b=>ossa[b])}});
    });
    const palla=Q.map(f=>f.palla),tiene=Q.map(f=>f.tiene),n30=[];for(let n=0;n<Q.length;n+=2)n30.push(n);
    const mm=v=>Math.round(v*1000),q16=v=>Math.round(v*32767),riga=[];
    for(const n of n30){
      for(const at of atleti){ const T=at._;
        riga.push(mm(T.figura[n][0]),mm(T.figura[n][1]),Math.round(T.figura[n][2]*5000),...T.bacinoP[n].map(mm),...T.bacinoQ[n].map(q16),...T.mano[n].map(mm));
        for(const o of T.ossa)riga.push(...o[n].map(q16)); }
      riga.push(...palla[n].slice(0,3).map(mm),...palla[n].slice(3).map(q16),tiene[n]);
    }
    if(riga.some(v=>!Number.isFinite(v)||Math.abs(v)>32767))throw new Error(nome+': un valore non sta in 16 bit');
    const sec=k=>ev[k]==null?null:+((ev[k]-da)/60).toFixed(3);
    clips[nome]={inizio:lunghezza,quadri:n30.length,porta:r.porta,dir:r.dir,
      eventi:{comando:sec('comando'),passaggio:sec('passaggio'),presa:sec('presa'),tiro:sec('tiro'),parata:sec('parata'),gol:nome==='alza'?sec('esito'):null},
      atleti:atleti.map(({_,...resto})=>resto)};
    blocchi.push(riga);lunghezza+=riga.length;
  }
  const tutto=new Int16Array(lunghezza);let o=0;for(const b of blocchi){tutto.set(b,o);o+=b.length;}
  return {fps:30,origine:Object.fromEntries(Object.entries(SCELTE).map(([k,v])=>[k,{sfida:v.sfida,seme:v.seme,tentativo:v.tentativo,mira:v.mira}])),clips,packed:Buffer.from(tutto.buffer).toString('base64')};
}

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const porta=server.httpServer.address().port;
  if(prova){
    const semi=(arg('semi')||'1,2,3,4,5,6').split(',').map(Number),quali=(arg('scene')||'alza,volo').split(',');
    for(const nome of quali)for(const seme of semi){
      const r=await ripresa(browser,porta,{...SCELTE[nome],seme});
      const A=r.quadri.map(f=>f.a[0]),sp=(a,b)=>Math.hypot(A[b][0]-A[a][0],A[b][2]-A[a][2]).toFixed(2);
      console.log(nome,'seme',seme,'mira',SCELTE[nome].mira,'tentativo',SCELTE[nome].tentativo,'spostato',sp(0,r.eventi.comando),JSON.stringify(r.eventi),'quadri',r.quadri.length,'ossa',r.nomi.map(n=>n.length).join('/'),'fuori dal bacino',JSON.stringify(r.fuoriBacino[0]),'posti',JSON.stringify(r.posti),'mani',r.mani.join(''),JSON.stringify(r.gesto||{}),r.errori.slice(0,2).join(' | '));
    }
  }else{
    const esce={};
    for(const nome of Object.keys(SCELTE)){
      const r=await ripresa(browser,porta,SCELTE[nome]);
      if(r.errori.length)throw new Error(r.errori.join('\n'));
      const esito=r.eventi.motivo==='gol'?'gol':r.eventi.parata!=null?'parata':r.eventi.motivo;
      if(esito!==SCELTE[nome].esito)throw new Error(`${nome}: esito ${esito}, atteso ${SCELTE[nome].esito}`);
      esce[nome]=r;console.log(nome,JSON.stringify(r.eventi),'quadri',r.quadri.length);
    }
    if(grezzo)fs.writeFileSync(grezzo,JSON.stringify(esce));
    if(scrivi){ const file=path.join(root,'src/grafica/dati/tiri-prepartita.js'),dati=impacchetta(esce);
      fs.writeFileSync(file,'// Generato da strumenti/registra-tiri-prepartita.mjs: i due tiri del riscaldamento in acqua registrati dal gioco vero. Non modificare a mano.\nexport default '+JSON.stringify(dati)+';\n');
      console.log('scritto',path.relative(root,file),Math.round(fs.statSync(file).size/1024),'KB'); }
  }
}finally{ await browser.close();await server.close(); }
