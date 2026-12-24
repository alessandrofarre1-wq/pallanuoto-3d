// Portiere visto da davanti e sott'acqua, senza la superficie (v1.85): un foglio per caso (scivola, alto, basso, centro) ai fotogrammi chiesti.
// Uso: [FILM=1] node strumenti/portiere-foglio.mjs <cartella> [scivola,alto,basso,centro] [porta] [fotogrammi] [gradi]; con FILM=1 salva ogni fotogramma.
// Si disegnano solo i fotogrammi fotografati: il foglio esce in una decina di secondi
import { chromium } from 'playwright'; import { createServer } from 'vite'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),uscita=process.argv[2]; fs.mkdirSync(uscita,{recursive:true});
const server=await createServer({root:ROOT,logLevel:'error',server:{port:+(process.argv[4]||4641),host:'127.0.0.1',strictPort:true,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const pg=await browser.newPage({viewport:{width:960,height:540}}); pg.on('pageerror',e=>console.log('errore',e.message));
await pg.addInitScript(()=>{ let s=61; window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;}; window.__passo=()=>{now+=1000/60;window.__raf(now);}; });
await pg.goto(server.resolvedUrls.local[0]); await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
const FOV=+process.argv[6]||30; await pg.evaluate(async FOV=>{ const H=window.__pallanuoto; window.__vero=H.renderer.render.bind(H.renderer); H.renderer.render=()=>{}; H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click(); for(const t of H.teams)t.human=false; H.game.autoplay=true; for(let i=0;i<240;i++)window.__passo(); window.__S=await import('/src/grafica/scena.js'); window.__T=await import('/src/tiri.js'); window.__fov=FOV; },FOV);
const p2=await browser.newPage({viewport:{width:1920,height:400}});
const casi=(process.argv[3]||'scivola,alto,basso').split(','),PORTA=+(process.argv[4]||4641),SCATTI=process.argv[5];
for(const caso of casi){
  const r=await pg.evaluate(({caso,SCATTI,LATO})=>{ const H=window.__pallanuoto,S=window.__S,A=H.teams[0],D=H.teams[1],B=H.ball,R=H.regole,C=H.camera,g=H.game,d=A.dir,gx=12.5*d,k=D.players[0];
    H.replay.interrompiReplay(); g.penalty=null;g.after=null;g.state='play';H.fight.active=false;A.contro=D.contro=null;g.possTeam=A;g.possT=g.time;
    for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0});
    const c=A.players[4],e=A.players[5]; const via=()=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==k&&p!==e){p.x=-d*(4+(i%6)*1.4);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}};
    k.x=gx-d*.7;k.z=0; Object.assign(c,{x:gx-d*5.2,z:caso==='scivola'?-5.4:0,fx:d,fz:0}); Object.assign(e,{x:gx-d*5.2,z:5.4,fx:d,fz:0}); R.giveBall(c); const out=[],mis=[];
    const n=caso==="scivola"?200:176, quando=SCATTI?SCATTI.split(',').map(Number):caso==='scivola'?[60,66,72,78,84,90,96,104,112,120,130,140]:[70,78,84,88,92,96,99,102,106,112,120,130];
    for(let f=0;f<=n;f++){ via(); g.shot=25; if(g.state!=='play'&&f<90)g.state='play'; c.vx=c.vz=0; e.vx=e.vz=0; c.decideT=e.decideT=9;
      if(caso==='scivola'){ if(f===60)R.giveBall(e); Object.assign(c,{x:gx-d*5.2,z:-5.4});Object.assign(e,{x:gx-d*5.2,z:5.4}); }
      else { Object.assign(c,{x:gx-d*5.2,z:0}); if(f===72){ const T=window.__T; T.launch(c,gx,caso==='sopra'?.82:caso==='alto'?.72:caso==='centro'?.55:.2,caso==='centro'||caso==='sopra'?.1*LATO:1.2*LATO,.50,'shot',0); Object.assign(B,{distTiro:5.2,tipoTiro:'perimetro',crossZ:1.2,shotPower:.73,angoloTiro:1,marcato:0,gkZ0:k.z,gkVz0:0,gkFuoriPosto:0,sorpresa:0,lob:false}); } }
      window.__passo(); H.replay.interrompiReplay();
      const ossa=k.mesh.corpo.ossa,v=C.position.clone(),pt=n=>{ossa[n]?.getWorldPosition(v);return [v.x,v.y,v.z].map(x=>+x.toFixed(2));};
      if(window.__alto===undefined)window.__alto=0; if(f>=54)mis.push({f,modo:k.mesh.corpo.portiereVideo?.modo,b:pt('bacino'),c:pt('collo'),pS:pt('piedeS'),pD:pt('piedeD'),stato:B.state,z:+k.z.toFixed(3),x:+k.x.toFixed(2),y:+(k.mesh.g.position.y).toFixed(2)});
      if(quando.includes(f)){ for(const p of H.allPlayers){if(p.mesh.spr)p.mesh.spr.visible=false;} const nasc=[S.acqua,S.ring,S.freccia,S.mirino,S.passMark,S.shadow]; const mesh=nasc.map(o=>o?.visible!==undefined?o:o?.mesh).filter(Boolean),vi=mesh.map(o=>o.visible);mesh.forEach(o=>o.visible=false); for(const p of H.allPlayers)if(p!==k){p.__v=p.mesh.g.visible;p.mesh.g.visible=false;}
        C.position.set(gx-d*6,.05,0);C.fov=+(window.__fov||30);C.updateProjectionMatrix();C.lookAt(gx,.05,0);C.updateMatrixWorld(true); window.__vero(S.scene,C); out.push({f,img:H.renderer.domElement.toDataURL('image/jpeg',.85),stato:`${B.state} z ${k.z.toFixed(2)}`,ossa:Object.keys(ossa)}); mesh.forEach((o,i)=>o.visible=vi[i]); for(const p of H.allPlayers)if(p!==k)p.mesh.g.visible=p.__v; } }
    return {out,mis}; },{caso,SCATTI,LATO:+(process.env.LATO||1)});
  await p2.setContent(`<body style="margin:0;background:#0b1b29;color:#fff;font:600 16px system-ui"><div>${caso}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px">${r.out.map(o=>`<div>${o.f} ${o.stato}<img src="${o.img}" style="width:100%;display:block"></div>`).join('')}</div>`); await p2.waitForTimeout(150); await p2.screenshot({path:path.join(uscita,caso+'.jpg'),fullPage:true,type:'jpeg',quality:82}); fs.writeFileSync(path.join(uscita,caso+'.json'),JSON.stringify(r.mis)); if(process.env.FILM)for(const o of r.out){fs.mkdirSync(path.join(uscita,'film-'+caso),{recursive:true});fs.writeFileSync(path.join(uscita,'film-'+caso,String(o.f).padStart(4,'0')+'.jpg'),Buffer.from(o.img.split(',')[1],'base64'));}console.log(caso,r.out.length,r.out[0]?.ossa.join(','));
}
await browser.close();await server.close();process.exit(0);
