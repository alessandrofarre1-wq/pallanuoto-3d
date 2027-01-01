// SONDA: braccia dentro il proprio corpo (v2.86; Ale 31/12: «La mano entra dentro la spalla», «le mani nel corpo»).
// In una partita del computer, per ogni giocatore in acqua: di quanti centimetri la mano o l'avambraccio sono dentro busto, testa, spalla, l'altro braccio o
// le cosce (le forme di grafica/mani-fuori.js), divisi per movimento: quota delle pose oltre 2 e oltre 4 cm e il massimo.
// --lascia misura senza il passo mani-fuori.js. Con --esempi e --foto salva le foto dei casi (solo immagini del gioco).
// Uso: npm run sonda-mani-dentro -- [secondi=120] [seme=21] [--lascia] [--esempi=N --di=testo --foto=prefisso --passo=60 --soglia=3]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),num=process.argv.slice(2).filter(a=>!a.startsWith('--')),opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const sec=+(num[0]||120),seme=+(num[1]||21),esempi=+(opz('esempi')||0),di=opz('di')||'',passo=+(opz('passo')??60),soglia=+(opz('soglia')??3),lascia=process.argv.includes('--lascia');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:opz('foto')?{width:560,height:420}:{width:320,height:180}});page.setDefaultTimeout(600000);page.on('pageerror',e=>console.log('ERRORE',e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec,di,esempi,foto,soglia,passo,lascia})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),MF=await import('/src/grafica/mani-fuori.js'),S=await import('/src/grafica/scena.js'),G=H.game,Cam=H.camera,vero=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};
    MF.DENTRO.lascia=lascia;
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const cosa=p=>{const C=p.mesh.corpo,D=C.duello,P=C.pallaVideo,K=C.portiereVideo,g=p.act?.kind||(p.charging?'carica':'');
      if(p.isGK)return 'portiere '+(K?.modo||'-')+(g?' +'+g:'');
      if(D&&D.peso>0&&D.stato)return 'duello '+D.ruolo+' '+D.stato+(g?' +'+g:'');
      if(P&&P.peso>0&&P.stato)return 'palla '+P.stato+(g?' +'+g:'');
      return g?'gesto '+g:Math.hypot(p.vx||0,p.vz||0)>.6?'nuoto':'fermo';};
    const tab={},visti=[],d=[0,0];let ultimo=-999;
    const scatta=p=>{const x=p.mesh.g.position.x,z=p.mesh.g.position.z,an=p.mesh.g.rotation.y,out=[];for(const a of [an+.5,an+2.3,an+4.2]){Cam.position.set(x+Math.sin(a)*2.3,.55,z+Math.cos(a)*2.3);Cam.fov=30;Cam.updateProjectionMatrix();Cam.lookAt(x,-.12,z);Cam.updateMatrixWorld(true);vero(S.scene,Cam);out.push(H.renderer.domElement.toDataURL('image/jpeg',.85));}return out;};
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||i%2)continue;
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible)continue;
        MF.maniDentro(p.mesh,d);const cm=Math.max(d[0],d[1])*100,n=cosa(p),T=tab[n]||(tab[n]={q:0,due:0,quattro:0,max:0});T.q++;if(cm>2)T.due++;if(cm>4)T.quattro++;T.max=Math.max(T.max,cm);
        if(visti.length<esempi&&n.includes(di)&&i-ultimo>passo&&cm>soglia){ultimo=i;visti.push({i,num:p.num,n,cm,lato:d[0]>d[1]?'D':'S',foto:foto?scatta(p):null});}
      }
    }
    return {tab,visti};
  },{sec,di,esempi,foto:!!opz('foto'),soglia,passo,lascia});
}finally{await browser.close();await server.close();}
const voci=Object.entries(r.tab).sort((a,b)=>b[1].due-a[1].due),somma=k=>voci.reduce((s,[,t])=>s+t[k],0),tot=somma('q');
console.log(`braccia dentro il proprio corpo${lascia?' (passo spento)':''} · ${sec} s, seme ${seme} · ${tot} pose: oltre 2 cm ${(100*somma('due')/tot).toFixed(2)}% · oltre 4 cm ${(100*somma('quattro')/tot).toFixed(2)}% · massimo ${Math.max(...voci.map(v=>v[1].max)).toFixed(1)} cm (misure del modello)`);
for(const [n,t] of voci.slice(0,14))console.log(n.padEnd(28).slice(0,28)+String(t.q).padStart(7)+(100*t.due/t.q).toFixed(2).padStart(8)+'%'+(100*t.quattro/t.q).toFixed(2).padStart(8)+'%'+t.max.toFixed(1).padStart(7)+' cm');
r.visti.forEach((v,k)=>{console.log(`#${v.num} ${v.n} quadro ${v.i}: braccio ${v.lato} dentro ${v.cm.toFixed(1)} cm`);if(v.foto)v.foto.forEach((f,j)=>fs.writeFileSync(`${opz('foto')}-${k+1}${'abc'[j]}.jpg`,Buffer.from(f.split(',')[1],'base64')));});
