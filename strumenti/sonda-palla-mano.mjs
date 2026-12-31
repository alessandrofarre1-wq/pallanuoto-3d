// SONDA: dove sta la palla disegnata rispetto alla mano di chi la tiene (v2.86; Ale 31/12: «la palla che a volte sta sul dorso della mano anziché sotto il palmo»).
// In una partita del computer, per ogni fotogramma con la palla in mano: la mano più vicina alla palla davvero disegnata, la distanza dal punto della presa e
// da che parte del palmo sta (in raggi di palla), divisi per movimento; in più l'angolo dell'avambraccio della guida (oltre 110 la mano «si legge» al contrario).
// --spento misura senza il passo palla-nel-palmo.js. Con --esempi e --foto salva le foto dei casi (solo immagini del gioco).
// Uso: npm run sonda-palla-mano -- [secondi=120] [seme=21] [--spento] [--esempi=0 --di=testo --tipo=dorso|lato|lontana|girata --foto=prefisso --passo=60]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),num=process.argv.slice(2).filter(a=>!a.startsWith('--')),opz=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const sec=+(num[0]||120),seme=+(num[1]||21),esempi=+(opz('esempi')||0),di=opz('di')||'',tipo=opz('tipo')||'dorso',passo=+(opz('passo')??60);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:opz('foto')?{width:560,height:420}:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>console.log('ERRORE',e.message));
  await page.addInitScript(sm=>{let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};},seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec,di,esempi,foto,tipo,passo,per,spento})=>{
    const THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'));
    const H=window.__pallanuoto,St=await import('/src/stato.js'),{leggiCorpo,misuraGiunture}=await import('/src/grafica/giunture.js'),S=await import('/src/grafica/scena.js'),{raggioVistaPalla:RP}=await import('/src/grafica/dimensioni-palla.js'),G=H.game,Cam=H.camera,vero=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};
    (await import('/src/grafica/palla-nel-palmo.js')).SPENTA.si=spento;H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const cosa=p=>{const C=p.mesh.corpo,D=C.duello,P=C.pallaVideo,K=C.portiereVideo,g=p.act?.kind||(p.charging?'carica':'');
      if(p.isGK)return 'portiere '+(K?.modo||'-')+(g?' +'+g:'');
      if(D&&D.peso>0&&D.stato)return 'duello '+D.ruolo+' '+D.stato+(g?' +'+g:'');
      if(P&&P.peso>0&&P.stato)return 'palla '+P.stato+(g?' +'+g:'');
      return g?'gesto '+g:Math.hypot(p.vx||0,p.vz||0)>.6?'nuoto':'fermo';};
    const tab={},visti=[],perNome={};let quadri=0,ultimo=-999;const m=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Quaternion(),b=new THREE.Vector3();
    const scatta=p=>{const B=S.ball3d.position,g=p.mesh.g.position,x=B.x*.5+g.x*.5,z=B.z*.5+g.z*.5,an=p.mesh.g.rotation.y,d=1.7+1.3*Math.hypot(B.x-g.x,B.z-g.z),out=[];
      for(const a of [an+.5,an+2.3,null]){if(a===null){Cam.position.set(x+.01,d*1.25,z);Cam.up.set(Math.sin(an),0,Math.cos(an));}else{Cam.up.set(0,1,0);Cam.position.set(x+Math.sin(a)*d,.6,z+Math.cos(a)*d);}Cam.fov=30;Cam.updateProjectionMatrix();Cam.lookAt(x,.15,z);Cam.updateMatrixWorld(true);vero(S.scene,Cam);out.push(H.renderer.domElement.toDataURL('image/jpeg',.85));}Cam.up.set(0,1,0);return out;};
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||i%2)continue;quadri++;
      const BL=St.ball,p=BL.state==='held'?BL.holder:null;if(!p||!p.ballVistaW||!p.mesh?.corpo||!p.mesh.g.visible)continue;
      const C=p.mesh.corpo;p.mesh.g.updateWorldMatrix(true,true);b.copy(S.ball3d.position);const arrivo=!!BL.raccordoPresa,scarto=Math.hypot(b.x-p.ballVistaW[0],b.y-p.ballVistaW[1],b.z-p.ballVistaW[2])/RP;
      let best=null;
      for(const lato of ['D','S']){const presa=C.prese?.[lato];if(!presa||!C.normaliPrese?.[lato])continue;presa.getWorldPosition(m);presa.getWorldQuaternion(q);n.copy(C.normaliPrese[lato]).applyQuaternion(q).normalize();
        const fuori=(C.distanzeSuperficiePrese?.[lato]||0)*Math.abs(presa.getWorldScale(new THREE.Vector3()).x),vx=b.x-m.x,vy=b.y-m.y,vz=b.z-m.z,d=Math.hypot(vx,vy,vz),lt=(vx*n.x+vy*n.y+vz*n.z);
        if(!best||d/RP<best.d)best={lato,d:d/RP,lt:lt/RP,fuori:fuori/RP,ny:n.y};}
      if(!best)continue;
      const M=misuraGiunture(leggiCorpo(C)),av=Math.abs(M['avambraccio'+best.lato]);
      const nome=cosa(p),T=tab[nome]||(tab[nome]={q:0,palmo:0,arrivo:0,acqua:0,acquaDorso:0,dorso:0,lato:0,lontana:0,girata:0,sopra:0});T.q++;
      // la palla tocca la mano se il centro è entro 1,5 raggi dal punto della presa; nel palmo se sta dalla parte del palmo di almeno mezzo raggio
      const nelPalmo=best.d<1.35&&best.lt>.55,cl=nelPalmo?'palmo':arrivo?'arrivo':b.y<.17?(best.d>1.45?'acqua':best.lt>.45&&best.d>.75?'palmo':'acquaDorso'):best.d>1.5?'lontana':best.lt<-.15?'dorso':'lato';T[cl]=(T[cl]||0)+1;const gir=av>110;if(gir)T.girata++;
      // mano sopra la palla (palmo in giù) o sotto (palmo in su): solo per le palle nel palmo
      if(cl==='palmo'&&best.ny<-.3)T.sopra++;
      const preso=tipo==='porta'?(p.palmoPalla||0)>.3&&(p.davantiPalla||0)>.12&&b.y>.17:tipo==='girata'?gir&&cl==='palmo':tipo==='aria'?cl==='dorso'||cl==='lato'||cl==='lontana':cl===tipo;
      if(visti.length<esempi&&nome.includes(di)&&i-ultimo>passo&&preso&&(perNome[nome]=(perNome[nome]||0)+1)<=per){ultimo=i;visti.push({i,num:p.num,nome,best,av,scarto,by:b.y,foto:foto?scatta(p):null,st:{dv:p.davantiPalla,guardia:p.guardiaPalla,oriz:p.oriz,v:Math.hypot(p.vx||0,p.vz||0),act:p.act?.kind||null,car:!!p.charging,pv:C.pallaVideo?{s:C.pallaVideo.stato,w:C.pallaVideo.peso}:null,pesca:p.pesca?1:0,scarto:p.scarto?.tipo||null,k:p.palmoPalla,fase:((p.phase||0)/(2*Math.PI)%1).toFixed(2),manc:!!p.mancino,chiavi:Object.keys(p).filter(k=>/palla|pesca|alz|riparte|via/i.test(k)).join(',')}});}
    }
    return {quadri,tab,visti,RP};
  },{sec,di,esempi,foto:!!opz('foto'),tipo,passo,per:+(opz('per')||99),spento:process.argv.includes('--spento')});
}finally{await browser.close();await server.close();}
const voci=Object.entries(r.tab).sort((a,b)=>b[1].q-a[1].q),somma=k=>voci.reduce((s,[,t])=>s+t[k],0),tot=somma('q'),pc=(a,b)=>(100*a/(b||1)).toFixed(1).padStart(7),aria=t=>t.dorso+t.lato+t.lontana;
console.log(`palla e mano · ${sec} s di partita, seme ${seme} · ${tot} fotogrammi con la palla in mano (raggio ${r.RP.toFixed(3)}): nel palmo ${pc(somma('palmo'),tot).trim()}% · in arrivo alla mano dopo la presa ${pc(somma('arrivo'),tot).trim()}% · a galla sull'acqua con la mano lontana ${pc(somma('acqua'),tot).trim()}% · SULL'ACQUA CON LA MANO CHE LA TOCCA DAL DORSO O DA DENTRO ${pc(somma('acquaDorso'),tot).trim()}% · IN ARIA FUORI DAL PALMO ${pc(voci.reduce((s,[,t])=>s+aria(t),0),tot).trim()}% (sul dorso ${pc(somma('dorso'),tot).trim()}, di lato ${pc(somma('lato'),tot).trim()}, lontana ${pc(somma('lontana'),tot).trim()}) · mano girata oltre il limite ${pc(somma('girata'),tot).trim()}%`);
console.log('movimento'.padEnd(30)+'quadri'.padStart(7)+' palmo% arrivo%  acqua% ACQ.DORSO ARIA%  (dorso   lato lontana) girata%');
for(const [nome,t] of voci)console.log(nome.padEnd(30).slice(0,30)+String(t.q).padStart(7)+pc(t.palmo,t.q)+pc(t.arrivo,t.q)+pc(t.acqua,t.q)+pc(t.acquaDorso,t.q)+pc(aria(t),t.q)+'  '+pc(t.dorso,t.q)+pc(t.lato,t.q)+pc(t.lontana,t.q)+'  '+pc(t.girata,t.q));
r.visti.forEach((e,k)=>{if(e.foto)e.foto.forEach((u,j)=>fs.writeFileSync(`${opz('foto')}-${k+1}${'abc'[j]}.jpg`,Buffer.from(u.split(',')[1],'base64')));});
for(const e of r.visti)console.log(`#${e.num} ${e.nome} quadro ${e.i}: mano ${e.best.lato} distanza ${e.best.d.toFixed(2)} raggi, lato palmo ${e.best.lt.toFixed(2)}, avambraccio ${e.av.toFixed(0)}, palla a quota ${e.by.toFixed(2)}, scarto dal punto calcolato ${e.scarto.toFixed(2)} raggi ${JSON.stringify(e.st)}`);
