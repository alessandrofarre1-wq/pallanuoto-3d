// Sonda (v2.06): il marcatore del centroboa in pressing, fotogramma per fotogramma (Ale, 26/12: «si muove in modo un po' scattoso»). Partite del computer contro
// il computer con la difesa tenuta in pressing; per ogni fotogramma in cui il centroboa è entro 5,5 m dalla porta e il suo marcatore entro 2,4 m da lui si
// guardano il gioco (posto cercato attorno al centroboa, distanza, strappi di velocità, quanto sta davanti) e il disegno (testa del marcatore disteso di
// fianco, distanza fra le due teste, quante volte si stende e si rialza, quanto in fretta cambia assetto, i due corpi che si avvicinano).
// Uso: node strumenti/sonda-marcatore.mjs [secondi=200] [--semi=21,57,33,88] [--umano] [--porta=0] [--radice=cartella] [--salva=misure.json] [--quadri=file.json]
// --umano: la squadra di casa è comandata (un altro giocatore, fermo), come nel video di Ale; --radice: un'altra copia del gioco, per il prima e il dopo.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1],num=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const root=opz('radice')?path.resolve(opz('radice')):path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sec=+(num[0]||200),semi=(opz('semi')||'21,57,33,88').split(',').map(Number),porta=+(opz('porta')||0),umano=process.argv.includes('--umano'),out=opz('salva'),hyp=Math.hypot;
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:!!porta,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(seme){
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(600000);page.on('pageerror',e=>console.log('ERRORE',e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async({sec,umano})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),CB=await import('/src/centroboa.js'),G=H.game,B=H.ball,F=H.fight,V=H.allPlayers[0].mesh.g.position.constructor;H.renderer.render=()=>{};
    const {centroAttacco}=H.prova;
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();
    if(!umano){G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;}
    const n3=x=>Math.round(x*1000)/1000,quadri=[],v=new V(),pos=(O,k)=>{O[k].getWorldPosition(v);return [n3(v.x),n3(v.y),n3(v.z)];},v2=new V(),meta=O=>{O.bracD.getWorldPosition(v);O.bracS.getWorldPosition(v2);v.add(v2).multiplyScalar(.5);return [n3(v.x),n3(v.y),n3(v.z)];};
    let giocati=0;
    for(let i=0;i<60*sec;i++){
      for(const t of H.teams)if(G.possTeam&&G.possTeam!==t&&t.defPlay!==2)t.defPlay=2;
      if(umano){      // come Ale: comanda un altro, lontano dal centro, e lo lascia fermo
        const c=H.ctrl,boaA=G.possTeam&&G.possTeam!==H.teams[0]?centroAttacco(G.possTeam):null,m=boaA&&CB.difensoreCentro(boaA);
        if(c&&m&&c===m){const altro=H.teams[0].players.find(q=>!q.isGK&&!q.excluded&&q!==m);if(altro)St.setCtrl(altro);}
      }
      window.__passo();H.replay.interrompiReplay();
      if(G.state!=='play')continue;giocati++;
      const A=G.possTeam;if(!A||G.penalty)continue;
      const D=H.teams.find(t=>t!==A);if(umano&&D!==H.teams[0])continue;
      if(A.players.some(q=>q.excluded)||D.players.some(q=>q.excluded))continue;
      const boa=centroAttacco(A),def=boa&&CB.difensoreCentro(boa);if(!boa||!def||boa.excluded||def.excluded||def.isGK)continue;
      const gx=12.5*A.dir,d=Math.hypot(def.x-boa.x,def.z-boa.z);if(Math.abs(gx-boa.x)>5.5||d>2.4)continue;
      const gb=def.giraBoa,tg=CB.anticipoTarget(def,boa);def.giraBoa=gb;      // il bersaglio di adesso, senza toccare il gioco
      const Cd=def.mesh.corpo,Cb=boa.mesh.corpo,S=Cd?.duello,Sb=Cb?.duello;def.mesh.g.updateWorldMatrix(true,true);boa.mesh.g.updateWorldMatrix(true,true);
      quadri.push({i,t:n3(G.time),dir:A.dir,def:[def.uid,n3(def.x),n3(def.z),n3(def.vx),n3(def.vz),n3(def.fx),n3(def.fz),n3(def.oriz||0),def.scivolaAI?1:0,def.giraBoa>G.time?1:0,n3(Math.max(0,def.contactT||0)),def===H.ctrl?1:0],
        boa:[boa.uid,n3(boa.x),n3(boa.z),n3(boa.vx),n3(boa.vz),n3(boa.fx),n3(boa.fz),n3(boa.oriz||0),boa.cut?1:0,boa.girata?1:0],
        palla:[n3(B.x),n3(B.z),B.state,B.holder===boa?'boa':B.holder?'altro':'-',B.target===boa?1:0],
        tg:[n3(tg.x),n3(tg.z),tg.deciso?1:0,tg.sprint?1:0],entra:A.players.some(q=>q!==boa&&q.cut)?1:0,
        lotta:[F.active&&F.def===def?1:0,F.stato||''],
        vista:S?[S.stato||'',n3(S.peso),n3(S.mix),S.lato||0,n3(S.scosta||0),n3(def.lottaVivaW||0),n3(Math.hypot(...(def.lottaOff||[0,0]))),n3(def.mesh.g.rotation.y),n3(def.mesh.g.position.x),n3(def.mesh.g.position.z)]:null,
        vistaBoa:Sb?[Sb.stato||'',n3(Sb.peso),n3(boa.lottaVivaW||0),n3(boa.mesh.g.position.x),n3(boa.mesh.g.position.z)]:null,
        ossa:Cd&&Cb?{td:pos(Cd.ossa,'testa'),bd:pos(Cd.ossa,'bacino'),tb:pos(Cb.ossa,'testa'),bb:pos(Cb.ossa,'bacino'),cd:pos(Cd.ossa,'collo'),cb:pos(Cb.ossa,'collo'),sd:meta(Cd.ossa),sb:meta(Cb.ossa)}:null,
        clip:S?[n3(S.f||0),n3(S.altezza||0),Cd.pallaVideo?.stato||'',n3(Cd.pallaVideo?.peso||0)]:null});
    }
    return {giocati,quadri,gol:H.teams.map(t=>t.score)};
  },{sec,umano});
  await page.close();console.log(`  seme ${seme}: ${r.giocati} fotogrammi di gioco, ${r.quadri.length} con marcatore e centroboa vicini, gol ${r.gol.join('-')}`);return r.quadri;
}
const partite=[];
try{ for(const seme of semi)partite.push(await partita(seme)); }finally{ await browser.close();await server.close(); }
if(opz('quadri'))fs.writeFileSync(opz('quadri'),JSON.stringify(partite));
const ang=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function inversioni(s,h){let n=0,verso=0,hi=s[0],lo=s[0];for(let k=1;k<s.length;k++){const x=s[k];
  if(verso>0){if(x>hi)hi=x;else if(hi-x>h){n++;verso=-1;lo=x;}}else if(verso<0){if(x<lo)lo=x;else if(x-lo>h){n++;verso=1;hi=x;}}
  else{hi=Math.max(hi,x);lo=Math.min(lo,x);if(hi-x>h){verso=-1;lo=x;}else if(x-lo>h){verso=1;hi=x;}}}return n;}
const finestre=(s,n)=>{const r=[];for(let k=0;k+n<=s.length;k+=n>>1){let a=Infinity,b=-Infinity;for(let j=k;j<k+n;j++){a=Math.min(a,s[j]);b=Math.max(b,s[j]);}r.push(b-a);}return r;};
const el=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:NaN;
const T={fot:0,salti:0,saltiMotivo:0,grandi:0,grandiMotivo:0,invOff:0,invRad:0,rientri:0,invD:0,acc:0,dist:[],davanti:0,conPallaFuori:0,
  fianco:0,invAlt:0,altPP:[],invTeste:0,invTeste10:0,testePP:[],spallePP:[],minTeste:9,sotto:0,conOssa:0,entra:0,esce:0,brevi:0,tempi:[],velTesta:[],inclVel:[],duelloFot:0,invRadici:0,invSpalle:0,stesi:[]};
function misura(Q){
  const ep=[];let cur=null;
  for(const q of Q){if(!cur||q.i!==cur.at(-1).i+1||q.def[0]!==cur[0].def[0]||q.boa[0]!==cur[0].boa[0]){cur=[];ep.push(cur);}cur.push(q);}
  for(const e of ep){if(e.length<45)continue;T.fot+=e.length;
    const d=e.map(q=>hyp(q.def[1]-q.boa[1],q.def[2]-q.boa[2])),rt=e.map(q=>hyp(q.tg[0]-q.boa[1],q.tg[1]-q.boa[2]));
    T.invD+=inversioni(d,.08);for(const x of d)T.dist.push(x);
    let motivo=-99;
    for(let k=1;k<e.length;k++){const a=e[k-1],b=e[k];
      // un motivo nel gioco: la palla parte o arriva, cambia chi la tiene, un compagno del centroboa comincia o finisce di entrare
      if(a.palla[2]!==b.palla[2]||a.palla[3]!==b.palla[3]||a.entra!==b.entra||hyp(b.palla[0]-a.palla[0],b.palla[1]-a.palla[1])>.5)motivo=k;
      if(Math.abs(rt[k]-rt[k-1])>.1){T.salti++;if(k-motivo<=24)T.saltiMotivo++;}
      if(Math.abs(rt[k]-rt[k-1])>.3){T.grandi++;if(k-motivo<=24)T.grandiMotivo++;}
      const ac=hyp(b.def[3]-a.def[3],b.def[4]-a.def[4])*60/1.1;if(ac>6)T.acc++;
      if(b.palla[3]!=='boa'){T.conPallaFuori++;if(Math.abs(ang(Math.atan2(b.def[2]-b.boa[2],b.def[1]-b.boa[1]),Math.atan2(b.palla[1]-b.boa[2],b.palla[0]-b.boa[1])))<Math.PI/3)T.davanti++;}}
    // DISEGNO
    const O=e.filter(q=>q.ossa&&q.vista);if(O.length<e.length)continue;T.duelloFot+=e.length;
    const teste=e.map(q=>hyp(q.ossa.td[0]-q.ossa.tb[0],q.ossa.td[1]-q.ossa.tb[1],q.ossa.td[2]-q.ossa.tb[2])),incl=e.map(q=>{const v=[q.ossa.cd[0]-q.ossa.bd[0],q.ossa.cd[1]-q.ossa.bd[1],q.ossa.cd[2]-q.ossa.bd[2]];return Math.acos(Math.max(-1,Math.min(1,v[1]/hyp(...v))))*180/Math.PI;});
    for(const x of teste){T.conOssa++;T.minTeste=Math.min(T.minTeste,x);if(x<.264)T.sotto++;}
    // quanto i due corpi disegnati si avvicinano e si allontanano oltre a quello che fa il gioco
    T.invOff+=inversioni(e.map(q=>q.vista[6]),.03);
    T.invRad+=inversioni(e.map(q=>q.vistaBoa?hyp(q.vista[8]-q.vistaBoa[3],q.vista[9]-q.vistaBoa[4]):hyp(q.def[1]-q.boa[1],q.def[2]-q.boa[2])),.08);
    // tratti in cui il marcatore è disteso di fianco per intero
    let da=-1,steso=-1,uscito=-999;
    for(let k=0;k<=e.length;k++){const pieno=k<e.length&&e[k].vista[0]==='fianco'&&e[k].vista[1]>=1&&e[k].vista[2]>=1;
      if(pieno&&da<0)da=k;if(!pieno&&da>=0){const n=k-da;
        if(n>=40){T.fianco+=n;const alt=e.slice(da,k).map(q=>q.ossa.td[1]),tt=teste.slice(da,k);
          T.invAlt+=inversioni(alt,.02);T.altPP.push(...finestre(alt,36));T.invTeste+=inversioni(tt,.05);T.invTeste10+=inversioni(tt,.10);T.testePP.push(...finestre(tt,60));
          // le due linee di spalle lungo la linea che unisce i due: quanto una va e viene rispetto all'altra
          const sp=e.slice(da,k).map(q=>{const ux=q.boa[1]-q.def[1],uz=q.boa[2]-q.def[2],l=hyp(ux,uz)||1;return ((q.ossa.sb[0]-q.ossa.sd[0])*ux+(q.ossa.sb[2]-q.ossa.sd[2])*uz)/l-l;});
          T.spallePP.push(...finestre(sp,60));T.invSpalle+=inversioni(sp,.05);}
        da=-1;}
      // quanto resta disteso ogni volta (peso oltre metà)
      const giu=k<e.length&&e[k].vista[1]>.5&&(e[k].vista[0]==='fianco'||e[k].vista[0]==='cambio'||e[k].vista[0]==='anche');
      if(giu&&steso<0){steso=k;if(k>0){T.entra++;if(k-uscito<120)T.rientri++;}}if(!giu&&steso>=0){if(k<e.length){T.esce++;uscito=k;T.stesi.push((k-steso)/60);if(k-steso<90)T.brevi++;}steso=-1;}}
    // quanto in fretta cambia assetto: il tempo più corto in cui il busto fa 30 gradi
    for(let k=1;k<e.length;k++){T.inclVel.push(Math.abs(incl[k]-incl[k-1])*60);
      const a=e[k-1],b=e[k],va=[(b.ossa.td[0]-b.vista[8])-(a.ossa.td[0]-a.vista[8]),b.ossa.td[1]-a.ossa.td[1],(b.ossa.td[2]-b.vista[9])-(a.ossa.td[2]-a.vista[9])];T.velTesta.push(hyp(...va)*60);}
    for(let k=0;k<e.length;k++){let j=k+1;while(j<e.length&&j-k<90&&Math.abs(incl[j]-incl[k])<30)j++;if(j<e.length&&j-k<90)T.tempi.push((j-k)/60);}
  }
}
for(const Q of partite)misura(Q);
const s=T.fot/60,sf=T.fianco/60,f2=x=>(+x).toFixed(2),R={
  secondi:+s.toFixed(1),
  gioco:{saltiBersaglio:+f2(T.salti/s),saltiSenzaMotivo:+f2((T.salti-T.saltiMotivo)/s),saltiGrandi:+f2(T.grandi/s),saltiGrandiSenzaMotivo:+f2((T.grandi-T.grandiMotivo)/s),inversioniDistanza8cm:+f2(T.invD/s),strappi6ms2:+f2(T.acc/s),distanzaMediana:+f2(el(T.dist,.5)),distanza10:+f2(el(T.dist,.1)),distanza90:+f2(el(T.dist,.9)),oltre112:+f2(T.dist.filter(x=>x>1.12).length/T.dist.length),davanti60:+f2(T.davanti/T.conPallaFuori)},
  disegno:{secondiDisteso:+sf.toFixed(1),testaSuGiu2cm:+f2(T.invAlt/sf),testaAltezzaPP:+f2(el(T.altPP,.5)),testeInversioni5cm:+f2(T.invTeste/sf),testeInversioni10cm:+f2(T.invTeste10/sf),testePP1s:+f2(el(T.testePP,.5)),testePP1s90:+f2(el(T.testePP,.9)),spallePP1s:+f2(el(T.spallePP,.5)),spalleInversioni5cm:+f2(T.invSpalle/sf),
    avvicinamentoInversioni3cm:+f2(T.invOff/(T.duelloFot/60)),distanzaDisegnataInversioni8cm:+f2(T.invRad/(T.duelloFot/60)),rialzaERidistende:+f2(T.rientri/(T.duelloFot/3600)),
    testeMinimo:+f2(T.minTeste),testeAContatto:+f2(T.sotto/T.conOssa),siStende:+f2(T.entra/(T.duelloFot/3600)),siRialza:+f2(T.esce/(T.duelloFot/3600)),distesoMenoDi1s5:+f2(T.brevi/(T.duelloFot/3600)),distesoMediana:+f2(el(T.stesi,.5)),
    trentaGradiIn:+f2(el(T.tempi,.02)),trentaGradiMinimo:+f2(el(T.tempi,0)),bustoGradiAlSecondo99:+el(T.inclVel,.99).toFixed(0),testaVelocita99:+f2(el(T.velTesta,.99)),testaVelocitaMax:+f2(el(T.velTesta,1))}};
console.log(`${semi.length} partite da ${sec} s${umano?', squadra di casa comandata':''}`);
console.log(`GIOCO, ${R.secondi} s con il marcatore entro 2,4 m dal centroboa`);
console.log(`  bersaglio che cambia distanza di oltre 10 cm in un fotogramma: ${R.gioco.saltiBersaglio} al secondo, senza un motivo nel gioco ${R.gioco.saltiSenzaMotivo}`);
console.log(`  bersaglio che salta di oltre 30 cm: ${R.gioco.saltiGrandi} al secondo, senza un motivo nel gioco ${R.gioco.saltiGrandiSenzaMotivo}`);
console.log(`  distanza fra i due: avanti e indietro di oltre 8 cm ${R.gioco.inversioniDistanza8cm} volte al secondo; mediana ${R.gioco.distanzaMediana} m (10°-90°: ${R.gioco.distanza10}-${R.gioco.distanza90}), oltre 1,12 m ${(R.gioco.oltre112*100).toFixed(0)}% del tempo`);
console.log(`  strappi di velocità oltre 6 m/s²: ${R.gioco.strappi6ms2} al secondo; davanti al centroboa (entro 60° dalla palla): ${(R.gioco.davanti60*100).toFixed(0)}%`);
console.log(`DISEGNO, ${R.disegno.secondiDisteso} s disteso di fianco per intero`);
console.log(`  testa del marcatore: su e giù di oltre 2 cm ${R.disegno.testaSuGiu2cm} volte al secondo, ${(R.disegno.testaAltezzaPP*100).toFixed(0)} cm in 0,6 s`);
console.log(`  distanza fra le due teste: avanti e indietro di oltre 5 cm ${R.disegno.testeInversioni5cm}/s, oltre 10 cm ${R.disegno.testeInversioni10cm}/s; in un secondo cambia di ${(R.disegno.testePP1s*100).toFixed(0)} cm (90°: ${(R.disegno.testePP1s90*100).toFixed(0)})`);
console.log(`  spalle del centroboa rispetto a quelle del marcatore, tolto lo spostamento del gioco: ${(R.disegno.spallePP1s*100).toFixed(0)} cm in un secondo, inversioni oltre 5 cm ${R.disegno.spalleInversioni5cm}/s`);
console.log(`  i due corpi disegnati: l'avvicinamento va e viene di oltre 3 cm ${R.disegno.avvicinamentoInversioni3cm} volte al secondo; distanza disegnata avanti e indietro di oltre 8 cm ${R.disegno.distanzaDisegnataInversioni8cm}/s; si rialza e si ridistende entro 2 s ${R.disegno.rialzaERidistende} volte al minuto`);
console.log(`  teste: minimo ${R.disegno.testeMinimo} m, a contatto (sotto 26 cm) ${(R.disegno.testeAContatto*100).toFixed(1)}%`);
console.log(`  si stende ${R.disegno.siStende} volte al minuto e si rialza ${R.disegno.siRialza}; resta disteso meno di 1,5 s ${R.disegno.distesoMenoDi1s5} volte al minuto (mediana ${R.disegno.distesoMediana} s)`);
console.log(`  busto: 30 gradi nei casi più svelti in ${R.disegno.trentaGradiIn} s (minimo ${R.disegno.trentaGradiMinimo}), 99° ${R.disegno.bustoGradiAlSecondo99} gradi/s; testa rispetto al suo punto: 99° ${R.disegno.testaVelocita99} m/s, massimo ${R.disegno.testaVelocitaMax}`);
if(out)fs.writeFileSync(out,JSON.stringify(R,null,1));
