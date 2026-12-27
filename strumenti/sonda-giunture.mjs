// Sonda delle GIUNTURE (v2.18; Ale, 27/12: «una guida che ti indichi quali sono i movimenti che le giunture di un corpo umano non possono fare»).
// Partita computer contro computer; ogni due fotogrammi, per ogni giocatore in acqua, lo scheletro disegnato passa dalla guida (src/grafica/giunture.js) e si
// conta, per «cosa stava facendo», quante volte una giuntura è oltre il limite di una persona e di quanti gradi al massimo.
// «gravi»: oltre il limite di più di 20 gradi, cioè quello che si vede a occhio. Con --esempi=N stampa N pose gravi del movimento scelto con --di, giuntura per giuntura,
// e con --foto=prefisso le fotografa da due lati (file prefisso-1.jpg, -2.jpg...).
// Uso: node strumenti/sonda-giunture.mjs [secondi=120] [seme=21] [--json=file] [--solo=testo nel nome del movimento] [--righe=40] [--esempi=0 --di=testo nel nome --foto=prefisso --soglia=20 --passo=90 --corto]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),num=process.argv.slice(2).filter(a=>!a.startsWith('--')),opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const sec=+(num[0]||120),seme=+(num[1]||21),solo=opz('solo')||'',righe=+(opz('righe')||40),esempi=+(opz('esempi')||0),di=opz('di')||solo,soglia=+(opz('soglia')??20),passo=+(opz('passo')??90),corto=process.argv.includes('--corto');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:opz('foto')?{width:560,height:420}:{width:320,height:180}});page.setDefaultTimeout(600000);page.on('pageerror',e=>console.log('ERRORE',e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec,di,esempi,foto,soglia,passo})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),S=await import('/src/grafica/scena.js'),G=H.game,Cam=H.camera,vero=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const cosa=p=>{const C=p.mesh.corpo,D=C.duello,P=C.pallaVideo,K=C.portiereVideo,g=p.act?.kind||(p.charging?'carica':'');
      if(p.isGK)return 'portiere '+(K?.modo||'-')+(g?' +'+g:'');
      if(D&&D.peso>0&&D.stato)return 'duello '+D.ruolo+' '+D.stato+(g?' +'+g:'');
      if(P&&P.peso>0&&P.stato)return 'palla '+P.stato+(g?' +'+g:'');
      return g?'gesto '+g:Math.hypot(p.vx||0,p.vz||0)>.6?'nuoto':'fermo';};
    const tab={},visti=[];let quadri=0,ultimo=-999;
    const scatta=p=>{const x=p.mesh.g.position.x,z=p.mesh.g.position.z,an=p.mesh.g.rotation.y,out=[];for(const a of [an+.5,an+2.3,an+4.2]){Cam.position.set(x+Math.sin(a)*2.3,.55,z+Math.cos(a)*2.3);Cam.fov=30;Cam.updateProjectionMatrix();Cam.lookAt(x,-.12,z);Cam.updateMatrixWorld(true);vero(S.scene,Cam);out.push(H.renderer.domElement.toDataURL('image/jpeg',.85));}return out;};
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||i%2)continue;quadri++;
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible)continue;
        p.mesh.g.updateWorldMatrix(true,true);const n=cosa(p),T=tab[n]||(tab[n]={q:0,fuori:0,gravi:0,giunture:{}}),M=misuraGiunture(leggiCorpo(C)),F=fuoriGiunture(M);T.q++;if(F.length)T.fuori++;if(F.some(f=>f.oltre>20))T.gravi++;
        if(visti.length<esempi&&n.includes(di)&&i-ultimo>passo&&F.some(f=>f.oltre>soglia)){ultimo=i;visti.push({i,num:p.num,n,f:C.duello?.f,F,M,foto:foto?scatta(p):null});}
        for(const f of F){const k=f.quale.replace(/[DS]$/,''),g=T.giunture[k]||(T.giunture[k]={n:0,gravi:0,max:0});g.n++;if(f.oltre>20)g.gravi++;g.max=Math.max(g.max,f.oltre);}
      }
    }
    return {quadri,tab,visti};
  },{sec,di,esempi,foto:!!opz('foto'),soglia,passo});
}finally{await browser.close();await server.close();}
if(opz('json'))fs.writeFileSync(opz('json'),JSON.stringify(r));
const voci=Object.entries(r.tab).filter(([n])=>n.includes(solo)).sort((a,b)=>b[1].gravi-a[1].gravi),somma=k=>voci.reduce((s,[,t])=>s+t[k],0),tot=somma('q');
console.log(`giunture oltre il limite di una persona · ${sec} s di partita, seme ${seme} · ${tot} pose guardate: ${(100*somma('fuori')/tot).toFixed(1)}% con una giuntura fuori, ${(100*somma('gravi')/tot).toFixed(1)}% gravi (oltre 20 gradi)`);
console.log('movimento'.padEnd(30)+'pose'.padStart(7)+' fuori% gravi%  giunture gravi (quota delle pose · gradi oltre al massimo)');
for(const [n,t] of voci.slice(0,righe))console.log(n.padEnd(30).slice(0,30)+String(t.q).padStart(7)+(100*t.fuori/t.q).toFixed(1).padStart(7)+(100*t.gravi/t.q).toFixed(1).padStart(7)+'  '+Object.entries(t.giunture).filter(([,g])=>g.gravi).sort((a,b)=>b[1].gravi-a[1].gravi).slice(0,6).map(([k,g])=>`${k} ${(100*g.gravi/t.q).toFixed(0)}%·${g.max.toFixed(0)}°`).join('  '));
r.visti.forEach((e,k)=>{if(e.foto)e.foto.forEach((u,j)=>fs.writeFileSync(`${opz('foto')}-${k+1}${'abc'[j]}.jpg`,Buffer.from(u.split(',')[1],'base64')));});
for(const e of r.visti)console.log(`\n#${e.num} ${e.n} quadro ${e.i}${e.f!==undefined?' f'+e.f.toFixed(1):''}: `+e.F.map(f=>`${f.quale} ${f.valore} (limite ${f.limite})`).join(' · ')+(corto?'':'\n   '+Object.entries(e.M).filter(([,v])=>typeof v==='number'&&Number.isFinite(v)).map(([k,v])=>k+' '+v.toFixed(0)).join(' ')));
