// Sonda dello STACCO della palla nel tiro (v2.20; Ale, 27/12: «vorrei che il tiro fosse più realista … per quando la palla si stacca dalla mano e quindi viene
// definita la traiettoria»). Gioca una partita del computer e per ogni tiro guarda i fotogrammi attorno allo stacco: mano, gomito, spalla, palla disegnata e
// palla del gioco, con le misure della guida delle giunture per il braccio che tira.
// Uso: node strumenti/sonda-stacco.mjs [secondi=240] [seme=33] [--tabella=N] [--json=file]
//      [--scatta=<quadro> --foto=<file.jpg> --prima=10 --dopo=9 --vista=<gradi: 0 di lato, 90 davanti, -90 dietro> --dist=4.2 --alta=.75 --avanti=.9]
// --tabella=N: per i primi N tiri tesi, fotogramma per fotogramma, velocità di mano e palla e la mano rispetto alla spalla lungo la linea del tiro
// [avanti, su, in fuori]; --scatta/--foto: fotografie del tiro partito a quel quadro (scrive <nome>-<quadro>-<stato>.jpg).
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),num=process.argv.slice(2).filter(a=>!a.startsWith('--')),opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const sec=+(num[0]||240),seme=+(num[1]||33),scatta=+(opz('scatta')||0),prima=+(opz('prima')||10),dopo=+(opz('dopo')||9);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:scatta?{width:520,height:420}:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>console.log('ERRORE',e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec,scatta,prima,dopo,vista,dist,alta,avanti})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),GU=await import('/src/grafica/giunture.js'),S=await import('/src/grafica/scena.js'),G=H.game,B=H.ball,Cam=H.camera,vero=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const P=o=>{const v=o.getWorldPosition(o.position.clone());return [v.x,v.y,v.z];};
    const leggi=(p,i)=>{const O=p.mesh.corpo.ossa;p.mesh.g.updateWorldMatrix(true,true);const b=H.ball3d.position;return {i,t:G.time,st:B.state,palla:[b.x,b.y,b.z],gioco:[B.x,B.y,B.z],manoD:P(O.manoD),manoS:P(O.manoS),avamD:P(O.avamD),avamS:P(O.avamS),bracD:P(O.bracD),bracS:P(O.bracS),testa:P(O.testa),bacino:P(O.bacino),gui:(()=>{const M=GU.misuraGiunture(GU.leggiCorpo(p.mesh.corpo)),o={};for(const k in M)if(/spalla|gomito|avambraccio|polso/.test(k)&&Number.isFinite(M[k]))o[k]=Math.round(M[k]);o.fuori=GU.fuoriGiunture(M).filter(f=>f.oltre>0).map(f=>f.quale+'+'+Math.round(f.oltre)).join(' ');return o;})(),at:p.act?.t,wind:p.act?.wind,frusta:p.act?.frusta,kind:p.act?.kind};};
    const tiri=[],foto=[];let coda=[],chi=null,vivo=null,cam=null;
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'){coda=[];chi=null;if(vivo&&vivo.dopo.length<3)vivo=null;continue;}
      if(B.state==='held'&&B.holder?.mesh?.corpo&&!B.holder.isGK){if(chi!==B.holder){chi=B.holder;coda=[];}coda.push(leggi(chi,i));if(coda.length>22)coda.shift();}
      else if(B.state==='flight'&&B.kind==='shot'&&chi&&B.shooter===chi&&!vivo&&coda.length>6&&coda[coda.length-1].i===i-1){
        vivo={i,motivo:chi.motivoTiro||'',libero:!!chi.freeThrow,num:chi.num,squadra:chi.team?.code,mano:chi.mano,x:chi.x,z:chi.z,fx:chi.fx,fz:chi.fz,lob:!!B.lob,target:B.target&&[B.target.x,B.target.y,B.target.z],prima:coda.slice(),dopo:[],p:chi};coda=[];}
      if(vivo){if(B.state==='flight'&&B.shooter===vivo.p&&vivo.dopo.length<12)vivo.dopo.push(leggi(vivo.p,i));else{delete vivo.p;tiri.push(vivo);vivo=null;chi=null;}}
      else if(B.state!=='held')chi=null;
      if(scatta&&i>=scatta-prima&&i<=scatta+dopo){
        const p=B.holder||B.shooter;if(p&&!cam)cam={x:p.x,z:p.z,fx:p.fx,fz:p.fz};
        if(cam){const lx=-cam.fz,lz=cam.fx,an=vista*Math.PI/180,ca=Math.cos(an),sa=Math.sin(an),cx=cam.x+cam.fx*avanti,cz=cam.z+cam.fz*avanti;Cam.position.set(cx+(lx*ca+cam.fx*sa)*dist,alta,cz+(lz*ca+cam.fz*sa)*dist);Cam.fov=30;Cam.updateProjectionMatrix();Cam.lookAt(cx,.6,cz);Cam.updateMatrixWorld(true);vero(S.scene,Cam);foto.push({i,st:B.state,u:H.renderer.domElement.toDataURL('image/jpeg',.85)});}
      }
    }
    return {tiri,foto};
  },{sec,scatta,prima,dopo,vista:+(opz('vista')||0),dist:+(opz('dist')||4.2),alta:+(opz('alta')||.75),avanti:+(opz('avanti')||.9)});
}finally{await browser.close();await server.close();}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],lung=a=>Math.hypot(...a),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],uni=a=>{const l=lung(a)||1;return a.map(x=>x/l);},gr=x=>x*180/Math.PI,ang=(a,b)=>gr(Math.acos(Math.max(-1,Math.min(1,dot(uni(a),uni(b))))));
if(opz('json'))fs.writeFileSync(opz('json'),JSON.stringify(r.tiri));
const righe=[];
for(const T of r.tiri){
  const u=T.prima[T.prima.length-1],L=lung(sub(u.manoD,u.palla))<lung(sub(u.manoS,u.palla))?'D':'S',m=q=>q['mano'+L],g=q=>q['avam'+L],s=q=>q['brac'+L];
  const gomito=q=>ang(sub(g(q),s(q)),sub(m(q),g(q))),n=T.prima.length,a=T.prima[n-4],dtm=(u.t-a.t)||1e-6;
  const vm=sub(m(u),m(a)).map(x=>x/dtm),d1=T.dopo[0],d4=T.dopo[Math.min(4,T.dopo.length-1)],vp=sub(d4.gioco,d1.gioco).map(x=>x/((d4.t-d1.t)||1e-6));
  const dir=uni([vp[0],0,vp[2]]),fine=T.dopo[T.dopo.length-1],segue=sub(m(fine),m(u));
  righe.push({i:T.i,motivo:T.motivo,num:T.num,sq:T.squadra,mano:L,lob:T.lob,gomito:gomito(u),gomito3:gomito(a),alta:m(u)[1],spalla:s(u)[1],testa:u.testa[1],bacino:u.bacino[1],avanti:dot(sub(m(u),s(u)),dir),vMano:lung(vm),vPalla:lung(vp),
    scarto:ang(vm,vp),scartoPiano:ang([vm[0],0,vm[2]],[vp[0],0,vp[2]]),saleMano:gr(Math.atan2(vm[1],Math.hypot(vm[0],vm[2]))),salePalla:gr(Math.atan2(vp[1],Math.hypot(vp[0],vp[2]))),
    salto:lung(sub(d1.palla,u.palla)),passo:lung(vp)*(d1.t-u.t),segueAvanti:dot(segue,dir),segueSu:segue[1],segueScarto:ang(segue,vp),manoPalla:T.dopo.slice(0,6).map(q=>lung(sub(q.palla,m(q))).toFixed(2)).join(' '),
    fase:u.at!==undefined?(u.at-u.wind)/(u.frusta||1):NaN,tempi:[u.wind,u.frusta]});
}
const f=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'  .';
console.log('quadro  #  mano gomito(-3)  manoY spallaY testaY bacinoY  avanti  vMano vPalla  scarto piano  saleMano salePalla  salto/passo  segue av/su/scarto  mano-palla dopo');
for(const x of righe)console.log(String(x.i).padStart(6),x.motivo==='alza e tira'?'AT':'  ',String(x.num).padStart(2),x.sq,x.mano,x.lob?'lob':'   ',f(x.gomito,0).padStart(4),'('+f(x.gomito3,0)+')',f(x.alta).padStart(6),f(x.spalla).padStart(6),f(x.testa).padStart(6),f(x.bacino).padStart(6),f(x.avanti).padStart(6),f(x.vMano,1).padStart(6),f(x.vPalla,1).padStart(6),f(x.scarto,0).padStart(6),f(x.scartoPiano,0).padStart(5),f(x.saleMano,0).padStart(7),f(x.salePalla,0).padStart(7),' ',f(x.salto),'/',f(x.passo),' ',f(x.segueAvanti),f(x.segueSu),f(x.segueScarto,0).padStart(4),' ',x.manoPalla);
const med=k=>{const v=righe.filter(x=>!x.lob).map(x=>x[k]).filter(Number.isFinite).sort((a,b)=>a-b);return v.length?v[v.length>>1]:NaN;};
console.log(`\n${righe.length} tiri (${righe.filter(x=>x.lob).length} palombelle) · mediane dei tiri tesi: gomito ${f(med('gomito'),0)}° · mano a ${f(med('alta'))} m (spalla ${f(med('spalla'))}, testa ${f(med('testa'))}, bacino ${f(med('bacino'))}) · mano ${f(med('avanti'))} m davanti alla spalla · mano ${f(med('vMano'),1)} m/s, palla ${f(med('vPalla'),1)} m/s · fra dove va la mano e dove va la palla ${f(med('scarto'),0)}° (in piano ${f(med('scartoPiano'),0)}°) · la mano sale di ${f(med('saleMano'),0)}°, la palla di ${f(med('salePalla'),0)}° · dopo, la mano avanza di ${f(med('segueAvanti'))} m e sale di ${f(med('segueSu'))} m`);
if(scatta&&opz('foto')){fs.mkdirSync(path.dirname(opz('foto')),{recursive:true});r.foto.forEach(q=>fs.writeFileSync(opz('foto').replace(/\.jpg$/,'')+`-${q.i}-${q.st}.jpg`,Buffer.from(q.u.split(',')[1],'base64')));console.log('foto',r.foto.length);}
// tabella dei primi tiri tesi, attorno allo stacco
const N=+(opz('tabella')||0);
if(N){
let n=0;
for(const t of r.tiri){if(t.lob)continue;const u=t.prima[t.prima.length-1],L=lung(sub(u.manoD,u.palla))<lung(sub(u.manoS,u.palla))?'D':'S',Q=[...t.prima,...t.dopo],k=t.prima.length;
  const b0=t.dopo[1].palla,b1=t.dopo[4].palla,d=sub(b1,b0),dh=Math.hypot(d[0],d[2]),ax=[d[0]/dh,0,d[2]/dh],lat=[-ax[2],0,ax[0]].map(v=>v*(L==='S'?-1:1));
  const v=Q.slice(1).map((q,i)=>lung(sub(q['mano'+L],Q[i]['mano'+L]))/((q.t-Q[i].t)||1e-6)),vb=Q.slice(1).map((q,i)=>lung(sub(q.palla,Q[i].palla))/((q.t-Q[i].t)||1e-6));
  // direzione della mano allo stacco rispetto alla palla
  const hm=sub(Q[k-1]['mano'+L],Q[k-2]['mano'+L]),ang=Math.acos((hm[0]*d[0]+hm[1]*d[1]+hm[2]*d[2])/lung(hm)/lung(d))*57.3;
  console.log('#'+t.num,'quadro',t.i,'lato',L,'frusta',u.frusta?.toFixed(3),'· palla sale',(Math.atan2(d[1],dh)*57.3).toFixed(0)+'° · mano/palla',ang.toFixed(0)+'°');
  console.log('  mano  ',v.map((x,i)=>(i===k-1?'|':' ')+x.toFixed(1).padStart(4)).join(''));
  console.log('  palla ',vb.map((x,i)=>(i===k-1?'|':' ')+x.toFixed(1).padStart(4)).join(''));
  if(n++<N)for(let i=k-9;i<Math.min(Q.length,k+12);i++){const q=Q[i],s=q['brac'+L],m=sub(q['mano'+L],s),g=sub(q['avam'+L],s),pl=sub(q.palla,s);
    const f=v=>[(v[0]*ax[0]+v[2]*ax[2]).toFixed(2),v[1].toFixed(2),(v[0]*lat[0]+v[2]*lat[2]).toFixed(2)].join(' ');
    const e=sub(q['mano'+L],q['avam'+L]),a=sub(q['brac'+L],q['avam'+L]),piega=180-Math.acos((e[0]*a[0]+e[1]*a[1]+e[2]*a[2])/lung(e)/lung(a))*57.3;
    console.log((i===k?'>':' ')+String(i-k).padStart(3),'mano',f(m),'| gomito',f(g),'| piega',piega.toFixed(0).padStart(3),'| palla',f(pl),'| spalla y',s[1].toFixed(2),'| mano-palla',lung(sub(q['mano'+L],q.palla)).toFixed(2),q.gui?`| gira ${q.gui['spallaGira'+L]??'-'} dietro ${q.gui['spallaDietro'+L]??'-'} avam ${q.gui['avambraccio'+L]??'-'} polso ${q.gui['polso'+L]??'-'}/${q.gui['polsoLato'+L]??'-'} · ${q.gui.fuori}`:'');}
}
}
