// Sonda della PELLE (v2.85): in una partita computer contro computer, ogni mezzo secondo, legge dalla scheda grafica la pelle di ogni giocatore in acqua e
// misura quanta sezione resta a spalle, gomiti, polsi, anche, ginocchia e caviglie rispetto al corpo a riposo (tests/pelle-sezioni.mjs).
// «strizzato»: attorno all'osso resta meno dell'80% della carne che c'è a riposo; «a nastro»: da un lato ne resta meno del 60%.
// Con --esempi=N elenca (e con --foto fotografa) i casi peggiori delle zone scelte; --scatta rifotografa gli stessi istanti, per il prima e dopo.
// Uso: node strumenti/sonda-pelle.mjs [secondi=120] [seme=21] [--json=file] [--confronta=file] [--ogni=30] [--esempi=0 --zona=spalla,gomito] [--scatta=quadro:uid:osso,…] [--foto=prefisso]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),num=process.argv.slice(2).filter(a=>!a.startsWith('--')),opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const sec=+(num[0]||120),seme=+(num[1]||21),ogni=+(opz('ogni')||30),esempi=+(opz('esempi')||0),zona=(opz('zona')||'spalla,gomito').split(','),da=(opz('scatta')||'').split(',').filter(Boolean);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:opz('foto')?{width:560,height:420}:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>console.log('ERRORE',e.message));page.on('console',m=>{if(m.type()==='error')console.log('ERRORE nella pagina',m.text().slice(0,1500));});
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const cb=window.__raf;if(cb)cb(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec,ogni,esempi,zona,da,foto})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),T=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js')),{anelliPelle,lettorePelle,misuraPelle,ossaPosa}=await import('/tests/pelle-sezioni.mjs'),S=await import('/src/grafica/scena.js'),G=H.game,Cam=H.camera,vero=H.renderer.render.bind(H.renderer);
    H.renderer.render=()=>{};      // la partita non si disegna: si disegna solo quello che si legge o si fotografa
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const cosa=p=>{const C=p.mesh.corpo,D=C.duello,P=C.pallaVideo,K=C.portiereVideo,g=p.act?.kind||(p.charging?'carica':'');
      if(p.isGK)return 'portiere '+(K?.modo||'-')+(g?' +'+g:'');
      if(D&&D.peso>0&&D.stato)return 'duello '+D.ruolo+' '+D.stato+(g?' +'+g:'');
      if(P&&P.peso>0&&P.stato)return 'palla '+P.stato+(g?' +'+g:'');
      return g?'gesto '+g:Math.hypot(p.vx||0,p.vz||0)>.6?'nuoto':'fermo';};
    // tre foto attorno a un osso del giocatore (la giuntura da guardare), da vicino
    const scatta=(p,osso)=>{const b=p.mesh.corpo.maglia.skeleton.bones.find(o=>o.name===osso),c=new T.Vector3().setFromMatrixPosition(b.matrixWorld),an=p.mesh.g.rotation.y,out=[];
      for(const a of [an+.6,an+2.6,an+4.5]){Cam.position.set(c.x+Math.sin(a)*1.25,Math.max(.35,c.y+.45),c.z+Math.cos(a)*1.25);Cam.fov=26;Cam.updateProjectionMatrix();Cam.lookAt(c.x,c.y,c.z);vero(S.scene,Cam);out.push(H.renderer.domElement.toDataURL('image/jpeg',.85));}
      return out;};
    let anelli=null,lettore=null,pose=0;const tempi=[0,0,0],tz=Date.now();const zone={},mov={},peggiori={},scatti=[];for(const z of zona)peggiori[z]=[];
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||i%ogni)continue;
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible)continue;
        p.mesh.g.updateWorldMatrix(true,true);
        if(!anelli){anelli=anelliPelle(T,C);lettore=lettorePelle(T,H.renderer,C,vero);}
        const t0=Date.now(),sup=lettore.leggi(C),t1=Date.now(),M=misuraPelle(T,anelli,sup,ossaPosa(T,C)),n=cosa(p),V=mov[n]||(mov[n]={q:0,stretti:0,nastri:0});tempi[0]+=t1-t0;tempi[1]+=Date.now()-t1;pose++;V.q++;
        const per={},peggio={};
        for(const m of M){const z=per[m.nome]||(per[m.nome]={sp:9,tondo:9,sot:9});z.sp=Math.min(z.sp,m.spessore);z.sot=Math.min(z.sot,m.sottile);z.tondo=Math.min(z.tondo,m.tondo);if(!peggio[m.nome]||m.spessore<peggio[m.nome].spessore)peggio[m.nome]=m;}
        let stretto=false,nastro=false;
        for(const k in per){const z=zone[k]||(zone[k]={q:0,s80:0,s60:0,n60:0,n40:0,minS:9,minN:9,somma:0});z.q++;z.somma+=per[k].sp;if(per[k].sp<.8){z.s80++;stretto=true;}if(per[k].sp<.6)z.s60++;if(per[k].sot<.6){z.n60++;nastro=true;}if(per[k].sot<.4)z.n40++;z.minS=Math.min(z.minS,per[k].sp);z.minN=Math.min(z.minN,per[k].sot);}
        if(stretto)V.stretti++;if(nastro)V.nastri++;
        const OSSO={spalla:'upperarm',gomito:'lowerarm',polso:'hand',anca:'thigh',ginocchio:'calf',caviglia:'foot'};
        if(esempi)for(const z of zona){const g=peggio[z],L=peggiori[z];if(!g)continue;
          L.push({i,uid:p.uid,num:p.num,n,voto:g.spessore,dove:g.osso+' a '+g.s,mira:(OSSO[z]||'upperarm')+g.osso.slice(-2),spessore:g.spessore,sottile:g.sottile,foto:null,p});L.sort((a,b)=>a.voto-b.voto);
          // i peggiori, ma di momenti diversi
          for(let a=0;a<L.length;a++)for(let b=L.length-1;b>a;b--)if(L[b].uid===L[a].uid&&Math.abs(L[b].i-L[a].i)<240)L.splice(b,1);
          L.length=Math.min(L.length,esempi);
          const e=L.find(x=>x.i===i&&x.p===p);if(e&&foto)e.foto=scatta(p,e.mira);}
        for(const d of da){const [qi,qu,osso]=d.split(':');if(+qi===i&&+qu===p.uid){const m=M.filter(x=>x.nome===Object.keys(OSSO).find(k=>OSSO[k]===osso.slice(0,-2))&&x.osso.endsWith(osso.slice(-2)));
          scatti.push({i,uid:p.uid,num:p.num,n,osso,spessore:Math.min(...m.map(x=>x.spessore)),sottile:Math.min(...m.map(x=>x.sottile)),foto:scatta(p,osso)});}}
      }
    }
    lettore?.chiudi();
    tempi[2]=Date.now()-tz;
    return {tempi,pose,zone,mov,scatti,peggiori:Object.fromEntries(Object.entries(peggiori).map(([z,L])=>[z,L.map(({p,...e})=>e)])),anelli:anelli.length};
  },{sec,ogni,esempi,zona,da,foto:!!opz('foto')});
}finally{await browser.close();await server.close();}
if(opz('json'))fs.writeFileSync(opz('json'),JSON.stringify({...r,scatti:undefined,peggiori:Object.fromEntries(Object.entries(r.peggiori).map(([z,L])=>[z,L.map(({foto,...e})=>e)]))}));
const pc=(a,b)=>(100*a/b).toFixed(1).padStart(7),prima=opz('confronta')&&fs.existsSync(opz('confronta'))?JSON.parse(fs.readFileSync(opz('confronta'),'utf8')):null;
if(process.argv.includes('--tempi'))console.log('millisecondi: lettura',r.tempi[0],'misura',r.tempi[1],'tutto',r.tempi[2]);
console.log(`pelle · ${sec} s di partita, seme ${seme} · ${r.pose} pose lette dalla scheda grafica, ${r.anelli} anelli per corpo`);
console.log('zona'.padEnd(13)+' spessore medio  <80%   <60%  minimo | lato più sottile <60%   <40%  minimo'+(prima?'   | prima: spessore <80%, minimo · lato sottile <60%, minimo':''));
for(const [k,z] of Object.entries(r.zone)){const v=prima?.zone[k];
  console.log(k.padEnd(13)+pc(z.somma,z.q)+'%      '+pc(z.s80,z.q)+pc(z.s60,z.q)+(100*z.minS).toFixed(0).padStart(7)+'% |               '+pc(z.n60,z.q)+pc(z.n40,z.q)+(100*z.minN).toFixed(0).padStart(7)+'%'+(v?`   | ${pc(v.s80,v.q)} ${(100*v.minS).toFixed(0).padStart(4)}% · ${pc(v.n60,v.q)} ${(100*v.minN).toFixed(0).padStart(4)}%`:''));}
console.log('\nmovimento'.padEnd(31)+'pose  strizzati%  a nastro%');
for(const [n,t] of Object.entries(r.mov).sort((a,b)=>(b[1].stretti+b[1].nastri)-(a[1].stretti+a[1].nastri)).slice(0,+(opz('righe')||14)))console.log(n.padEnd(30).slice(0,30)+String(t.q).padStart(6)+pc(t.stretti,t.q)+'     '+pc(t.nastri,t.q));
const salva=(e,nome)=>e.foto?.forEach((u,j)=>fs.writeFileSync(`${opz('foto')}-${nome}${'abc'[j]}.jpg`,Buffer.from(u.split(',')[1],'base64')));
for(const [z,L] of Object.entries(r.peggiori)){if(!L.length)continue;console.log('\ni peggiori: '+z);L.forEach((e,k)=>{salva(e,z+(k+1));console.log(`#${k+1} quadro ${e.i} giocatore ${e.num} (${e.n}): ${e.dove}, spessore ${(100*e.spessore).toFixed(0)}%, lato sottile ${(100*e.sottile).toFixed(0)}%`);});
  console.log('per rifotografarli: --scatta='+L.map(e=>`${e.i}:${e.uid}:${e.mira}`).join(','));}
for(const e of r.scatti){salva(e,`${e.i}-${e.uid}-${e.osso}`);console.log(`quadro ${e.i} giocatore ${e.num} (${e.n}) ${e.osso}: spessore ${(100*e.spessore).toFixed(0)}%, lato sottile ${(100*e.sottile).toFixed(0)}%`);}
