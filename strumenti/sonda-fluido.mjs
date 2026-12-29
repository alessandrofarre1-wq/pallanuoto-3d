// Sonda dei SALTI e dei TREMORI del corpo disegnato (Ale, 26/12: «ti chiedo di togliere i "salti" e "tremori", il movimento deve essere sempre fluido»).
// Partita computer contro computer; a ogni fotogramma (60 al secondo), per ogni giocatore in acqua, la posizione di testa, bacino, gomiti, mani, ginocchia e
// piedi rispetto al punto in cui sta il giocatore.
//  - SALTO: fra un fotogramma e l'altro la velocità di un punto cambia di colpo (testa e bacino oltre 1 m/s, gomiti e ginocchia oltre 3, mani e piedi oltre 4,5:
//    la frusta del tiro arriva a circa 3). Si contano per minuto di gioco e per «cosa stava facendo» il giocatore, con il passaggio da un movimento all'altro.
//    SALTO FORTE: oltre tre volte quel limite (testa e bacino che si spostano di 5 cm in un fotogramma, una mano di 22): è lo scatto che si vede a occhio.
//  - TREMORE: quante volte al secondo un punto inverte il verso in altezza dopo essersi spostato di almeno 3 mm (un corpo in acqua oscilla 1-3 volte al secondo).
// Uso: node strumenti/sonda-fluido.mjs [secondi=120] [seme=21] [--json=file] [--confronta=file] [--eventi=30]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),num=process.argv.slice(2).filter(a=>!a.startsWith('--')),opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const sec=+(num[0]||120),seme=+(num[1]||21),quanti=+(opz('eventi')||30);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(600000);page.on('pageerror',e=>console.log('ERRORE',e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),G=H.game,V=H.allPlayers[0].mesh.g.position.constructor;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const PUNTI=[['testa','testa',1],['bacino','bacino',1],['avamD','gomito',3],['avamS','gomito',3],['gambaD','ginocchio',3],['gambaS','ginocchio',3],['manoD','mano',4.5],['manoS','mano',4.5],['piedeD','piede',4.5],['piedeS','piede',4.5]];
    const cosa=p=>{const C=p.mesh.corpo,D=C.duello,P=C.pallaVideo,K=C.portiereVideo,g=p.act?.kind||(p.charging?'carica':'');
      if(p.isGK)return 'portiere '+(K?.modo||'-')+(g?' +'+g:'');
      if(D&&D.peso>0&&D.stato)return 'duello '+D.ruolo+' '+D.stato+(g?' +'+g:'');
      if(P&&P.peso>0&&P.stato)return 'palla '+P.stato+(g?' +'+g:'');
      return g?'gesto '+g:Math.hypot(p.vx||0,p.vz||0)>.6?'nuoto':'fermo';};
    const visti=new Map(),tab={},eventi=[];let quadri=0,stato=null;
    const riga=n=>tab[n]||(tab[n]={q:0,strappi:0,rovesci:0,salti:{},forti:{},giri:{testa:0,bacino:0,mano:0},vie:{testa:0,bacino:0,mano:0}});
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();const vivo=G.state==='play';if(G.state!==stato){stato=G.state;visti.clear();}if(!vivo)continue;quadri++;
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible){visti.delete(p);continue;}
        // v2.36: si misura nella vasca, come lo vede chi guarda (prima rispetto al punto del giocatore: uno spostamento di colpo del punto non si vedeva, uno compensato dal disegno sì)
        p.mesh.g.updateWorldMatrix(true,true);const O=C.ossa,base=p.mesh.g.position,pos=PUNTI.map(([k])=>O[k].getWorldPosition(new V())),n=cosa(p),m=visti.get(p);
        if(!m||m.i!==i-1||m.num!==p.num||Math.hypot(base.x-m.x,base.z-m.z)>.5){visti.set(p,{i,num:p.num,x:base.x,z:base.z,pos,vel:null,rot:p.mesh.g.rotation.y,gira:null,n,era:n,da:0,su:PUNTI.map(()=>({v:0,y:0}))});continue;}
        const vel=pos.map((v,k)=>v.clone().sub(m.pos[k]).multiplyScalar(60)),T=riga(n);T.q++;if(n!==m.n){m.era=m.n;m.da=i;}
        if(m.vel)PUNTI.forEach(([k,nome,lim],j)=>{const dv=vel[j].distanceTo(m.vel[j]);if(dv>lim){T.salti[nome]=(T.salti[nome]||0)+1;if(dv>3*lim)T.forti[nome]=(T.forti[nome]||0)+1;eventi.push([+dv.toFixed(1),i,p.uid,p.num,k,i-m.da<4?m.era+' → '+n:n,+(vel[j].length()).toFixed(1)]);}});
        PUNTI.forEach(([k,nome],j)=>{if(!(nome in T.giri))return;const s=m.su[j],y=pos[j].y,vy=y-m.pos[j].y;if(vy*s.v<0&&Math.abs(y-s.y)>.003){T.giri[nome]++;s.y=y;}if(vy)s.v=vy;T.vie[nome]++;});
        // il corpo intero: quanto cambia da un fotogramma all'altro la velocità con cui gira (strappo oltre 6 rad/s) e quando gira da una parte e subito dall'altra
        const rot=p.mesh.g.rotation.y,gira=Math.atan2(Math.sin(rot-m.rot),Math.cos(rot-m.rot))*60/1.1;
        if(m.gira!=null){if(Math.abs(gira-m.gira)>6)T.strappi++;if(gira*m.gira<0&&Math.min(Math.abs(gira),Math.abs(m.gira))>4)T.rovesci++;}
        Object.assign(m,{i,x:base.x,z:base.z,pos,vel,n,rot,gira});
      }
    }
    eventi.sort((a,b)=>b[0]-a[0]);
    return {quadri,tab,eventi:eventi.slice(0,400),tutti:eventi.length};
  },{sec});
}finally{await browser.close();await server.close();}
const nomi=['testa','bacino','gomito','ginocchio','mano','piede'],righe=Object.entries(r.tab).sort((a,b)=>b[1].q-a[1].q),min=q=>q/3600;
const tot={q:0,strappi:0,rovesci:0,salti:{},forti:{},giri:{testa:0,bacino:0,mano:0},vie:{testa:0,bacino:0,mano:0}};
for(const [,t] of righe){tot.q+=t.q;tot.strappi+=t.strappi;tot.rovesci+=t.rovesci;for(const k of nomi){tot.salti[k]=(tot.salti[k]||0)+(t.salti[k]||0);tot.forti[k]=(tot.forti[k]||0)+(t.forti[k]||0);}for(const k in tot.giri){tot.giri[k]+=t.giri[k];tot.vie[k]+=t.vie[k];}}
// v2.58: i salti forti dei portieri a parte: chi si butta su un tiro da vicino si sposta davvero di colpo, e quante volte succede cambia molto da una partita all'altra
const parte=portiere=>{const v=righe.filter(([n])=>n.startsWith('portiere')===portiere).map(([,t])=>t),q=min(v.reduce((s,t)=>s+t.q,0))||1;return Object.fromEntries(nomi.map(k=>[k,+(v.reduce((s,t)=>s+(t.forti[k]||0),0)/q).toFixed(2)]));};
const fmt=t=>nomi.map(k=>((t.salti[k]||0)/min(t.q)).toFixed(0).padStart(6)).join('')+' |'+nomi.map(k=>((t.forti[k]||0)/min(t.q)).toFixed(1).padStart(6)).join('')+' |'+Object.keys(t.giri).map(k=>(t.vie[k]?t.giri[k]/(t.vie[k]/60):0).toFixed(1).padStart(6)).join('')+' |'+(t.strappi/min(t.q)).toFixed(1).padStart(7)+(t.rovesci/min(t.q)).toFixed(1).padStart(7);
console.log(`${sec} s, seme ${seme}: ${r.quadri} fotogrammi di gioco, ${r.tutti} salti`);
console.log('salti e salti forti: quanti al minuto di quel movimento, per giocatore; inversioni: quante al secondo in altezza; corpo che gira: strappi e cambi di verso al minuto');
console.log('cosa fa'.padEnd(34)+'minuti'.padStart(7)+' |'+nomi.map(k=>k.slice(0,5).padStart(6)).join('')+' |'+nomi.map(k=>k.slice(0,5).padStart(6)).join('')+' | testa bacino mano | strappi rovesci');
console.log('TUTTO'.padEnd(34)+min(tot.q).toFixed(1).padStart(7)+' |'+fmt(tot));
for(const [n,t] of righe)if(t.q>=120)console.log(n.slice(0,33).padEnd(34)+min(t.q).toFixed(1).padStart(7)+' |'+fmt(t));
const per={};for(const e of r.eventi)per[e[5]]=(per[e[5]]||0)+1;
console.log('\nsalti più forti per movimento (fra i primi 400):');for(const [k,v] of Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,18))console.log(String(v).padStart(5),k);
console.log('\ni più forti: cambio di velocità (m/s) | fotogramma | giocatore | numero | punto | movimento | velocità');for(const e of r.eventi.slice(0,quanti))console.log(' ',e.join(' | '));
const sintesi={sec,seme,quadri:r.quadri,fortiGiocatori:parte(false),fortiPortieri:parte(true),giro:{strappi:+(tot.strappi/min(tot.q)).toFixed(2),rovesci:+(tot.rovesci/min(tot.q)).toFixed(2)},salti:Object.fromEntries(nomi.map(k=>[k,+((tot.salti[k]||0)/min(tot.q)).toFixed(2)])),forti:Object.fromEntries(nomi.map(k=>[k,+((tot.forti[k]||0)/min(tot.q)).toFixed(2)])),inversioni:Object.fromEntries(Object.keys(tot.giri).map(k=>[k,+(tot.giri[k]/(tot.vie[k]/60)).toFixed(2)])),
  movimenti:Object.fromEntries(righe.filter(([,t])=>t.q>=120).map(([n,t])=>[n,{minuti:+min(t.q).toFixed(2),salti:Object.fromEntries(nomi.map(k=>[k,+((t.salti[k]||0)/min(t.q)).toFixed(2)])),forti:Object.fromEntries(nomi.map(k=>[k,+((t.forti[k]||0)/min(t.q)).toFixed(2)])),inversioni:Object.fromEntries(Object.keys(t.giri).map(k=>[k,+(t.vie[k]?t.giri[k]/(t.vie[k]/60):0).toFixed(2)]))}]))};
if(opz('json'))fs.writeFileSync(opz('json'),JSON.stringify(sintesi,null,1));
if(opz('confronta')){const a=JSON.parse(fs.readFileSync(opz('confronta'),'utf8'));console.log('\nprima → dopo (salti al minuto di gioco per giocatore):');for(const k of nomi)console.log(' ',k.padEnd(10),String(a.salti[k]).padStart(7),'→',String(sintesi.salti[k]).padStart(7),'   forti',String(a.forti?.[k]??'-').padStart(6),'→',String(sintesi.forti[k]).padStart(6));console.log('inversioni al secondo:');for(const k in sintesi.inversioni)console.log(' ',k.padEnd(10),String(a.inversioni[k]).padStart(7),'→',String(sintesi.inversioni[k]).padStart(7));}
