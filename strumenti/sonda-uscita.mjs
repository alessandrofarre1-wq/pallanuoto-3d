// Sonda (v1.91): il portiere mandato fuori da Ale sul passaggio in acqua in controfuga. Controfughe preparate del computer (chi passa è il suo
// portiere o un compagno a metà campo, un compagno è scappato con un difensore alle spalle), stessa scena con momenti diversi del tasto:
// mai, oppure tanti secondi dopo il lancio (negativi = prima). Dice chi prende la palla e come finisce entro 8 s.
// Uso: node strumenti/sonda-uscita.mjs [--scene=60] [--tasto=mai,-0.6,0,0.3,0.6,0.9] [--seme=5] [--radice=<copia del progetto>] [--traccia=N]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const scene=+arg('scene',60), seme=+arg('seme',5), traccia=+arg('traccia',0), tasti=arg('tasto','mai,-9,oro,oro+0.4,oro+0.7,0.4').split(',');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function prova(tasto){
  const pg=await browser.newPage({viewport:{width:320,height:180}}); pg.setDefaultTimeout(600000); pg.on('pageerror',e=>console.log('ERRORE',e.message));
  await pg.addInitScript(()=>{ window.__seme=1; window.__rnd=()=>{ window.__seme=window.__seme+0x6D2B79F5|0; const s=window.__seme; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); }; });
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async({tasto,scene,seme,traccia})=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,{setCtrl}=await import('/src/stato.js'),U=await import('/src/uscita-portiere.js').catch(()=>null);
    H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click(); H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    for(let i=0;i<120;i++)window.__passo();
    const [D,A]=H.teams, out=[], righe=[]; const rnd=()=>window.__rnd();
    for(let k=1;k<=(traccia||scene);k++){
      if(traccia&&k!==traccia)continue;
      window.__seme=seme*1000+k; H.replay?.interrompiReplay?.();
      const dir=A.dir,gx=12.5*dir,dalPortiere=k%2===0; let n0=0;
      Object.assign(G,{state:'play',after:null,penalty:null,period:2,clock:400,shot:28,fermoFallo:null,rimessaLaterale:null,autoplay:false}); D.human=true; A.human=false; H.fight.active=false; H.fight.boa=H.fight.def=null;
      for(const t of H.teams) Object.assign(t,{cambio:null,coda:[],prossimoControllo:G.time+60,contro:null,occupantiAttacco:null,blocco:null,schemaStato:null,uscita:null,defPlay:2});
      for(const q of H.allPlayers) Object.assign(q,{act:null,charging:false,tackleCD:.5,colpi:[],excluded:false,uscendo:false,cut:null,fintaPronto:0,shootNext:false,stunUntil:0,vx:0,vz:0,oriz:0,freeThrow:false,pressatoUntil:0,stamina:.9,pf:0,decideT:.3,uscitaPortiere:null,tentativoPortiere:null});
      const metti=(q,d,z,v=0)=>Object.assign(q,{x:gx-dir*d,z:z*dir,lagX:gx-dir*d,lagZ:z*dir,vx:dir*v,vz:0,oriz:v?1:0,fx:dir*(v?1:-1),fz:0});
      const m=A.players[4],p=dalPortiere?A.players[0]:A.players[5],avanti=8.5+rnd()*4.5,zm=(rnd()-.5)*8,dietro=1.8+rnd()*1.8;
      A.players.slice(1).forEach((q,i)=>{if(q!==m)metti(q,20+i*.6,-5+i*2);}); D.players.slice(1).forEach((q,i)=>metti(q,21+i*.5,-5.5+i*2.1));
      metti(A.players[0],24.3,0); if(!dalPortiere)metti(p,avanti+7+rnd()*3,zm*-.4+(rnd()-.5)*3); metti(m,avanti,zm,2); metti(D.players[2],avanti+dietro,zm+(rnd()-.5),2); metti(D.players[0],.8,0);
      setCtrl(D.players[6]); G.possTeam=D; Object.assign(B,{x:p.x,y:.15,z:p.z,vx:0,vz:0}); H.regole.giveBall(p); p.decideT=.25+rnd()*.5;
      const r={k,lancio:null,visto:null,premuto:null,preso:null,esito:null,fuori:0},s0=[D.score,A.score]; let fine=null,atto=null;
      for(let f=0;f<60*12;f++){
        const T=f/60; if(U?.uscitaOfferta(D)&&r.visto===null)r.visto=T;
        if(atto===null&&p.act?.kind==='pass')atto=T;
        if(r.lancio===null&&B.state==='flight'&&B.sullAcqua?.modo==='corsa'&&B.target===m&&(gx-B.tx)*dir<7.5){ r.lancio=T; r.dove=(gx-B.tx)*dir; r.pre=r.visto===null?null:T-r.visto; }
        const ora=tasto==='mai'||tasto.startsWith('oro')?false:+tasto<0?r.visto!==null&&(tasto==='-9'?T>=r.visto:T>=r.visto+Math.max(0,.5+ +tasto)):r.lancio!==null&&T-r.lancio>=+tasto;
        const oro=r.lancio!==null&&!!U?.uscitaGiusta?.(D); if(oro){ r.oro??=T-r.lancio; r.finoOro=T-r.lancio; }
        if((tasto.startsWith('oro')?r.oro!==undefined&&T-r.lancio>=r.oro+(+tasto.slice(3)||0):ora)&&!r.premuto){ const giusta=oro; if(U.comandaUscita(D)){ r.premuto=T; r.giusta=giusta; } }
        window.__passo(); const g=D.players[0]; r.fuori=Math.max(r.fuori,(gx-g.x)*dir);
        if(traccia&&f%6===0)righe.push(`${T.toFixed(2)} palla ${((gx-B.x)*dir).toFixed(1)}/${B.z.toFixed(1)} ${B.state}${B.sullAcqua?' acqua:'+B.sullAcqua.modo:''} portiere ${((gx-g.x)*dir).toFixed(1)}/${g.z.toFixed(1)} scappato ${((gx-m.x)*dir).toFixed(1)}/${m.z.toFixed(1)} tasto ${U?.uscitaOfferta(D)} uscita ${!!D.uscita} ${B.holder?B.holder.team.short||B.holder.team.idx:''}#${B.holder?.num??''} ${B.holder?.act?.kind||''} ${G.state}`);
        if(r.lancio!==null&&r.preso===null&&B.state==='held'){ r.preso=B.holder===g?'portiere':B.holder===m?'scappato':B.holder.team===D?'difensore':'altro'; r.quando=T-r.lancio; r.portiere=(gx-g.x)*dir; }
        if(A.score>s0[1]){ r.esito='gol'; break; }
        if(r.preso&&(G.possTeam===D||G.state==='over')){ r.esito=r.preso==='portiere'||r.preso==='difensore'?'nostra':'salvata'; break; }
        if(G.penalty){ r.esito='rigore'; break; }
        if(r.lancio!==null&&T-r.lancio>8){ r.esito='continua'; break; }
        if(r.lancio===null&&T>6)break;
      }
      out.push(r);
    }
    return {out,righe};
  },{tasto,scene,seme,traccia});
  await pg.close(); return {tasto,...r};
}
const R=[]; for(let i=0;i<tasti.length;i+=3) R.push(...await Promise.all(tasti.slice(i,i+3).map(prova)));
await browser.close(); await server.close();
if(traccia){ for(const x of R)console.log('tasto '+x.tasto+'\n'+x.righe.join('\n')); process.exit(0); }
if(process.argv.includes('--elenco'))for(const x of R)console.log(x.tasto,x.out.filter(r=>r.lancio!==null).map(r=>`${r.k}:${r.preso}/${r.esito}`).join(' '));
const med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:NaN, pc=(a,f)=>a.length?Math.round(100*a.filter(f).length/a.length)+'%':'—';
for(const x of R){ const L=x.out.filter(r=>r.lancio!==null);
  console.log(`tasto ${x.tasto.padStart(5)}: lanci in acqua ${L.length} su ${x.out.length}, a ${med(L.map(r=>r.dove)).toFixed(1)} m dalla porta, tasto visibile ${med(L.map(r=>r.pre??0)).toFixed(2)} s prima del lancio e premuto ${pc(L,r=>r.premuto)}; la prende il portiere ${pc(L,r=>r.preso==='portiere')}, lo scappato ${pc(L,r=>r.preso==='scappato')} dopo ${med(L.filter(r=>r.preso==='scappato').map(r=>r.quando)).toFixed(2)} s, un difensore ${pc(L,r=>r.preso==='difensore')}; gol ${pc(L,r=>r.esito==='gol')} (tutte le scene ${pc(x.out,r=>r.esito==='gol')}), portiere fuori al massimo ${med(L.map(r=>r.fuori)).toFixed(1)} m`);
  const G=L.filter(r=>r.premuto&&r.giusta),N=L.filter(r=>r.premuto&&!r.giusta); console.log(`      oro in ${pc(L,r=>r.oro!==undefined)} dei lanci, da ${med(L.filter(r=>r.oro!==undefined).map(r=>r.oro)).toFixed(2)} a ${med(L.filter(r=>r.oro!==undefined).map(r=>r.finoOro)).toFixed(2)} s; premuto con l'oro ${G.length}: la prende il portiere ${pc(G,r=>r.preso==='portiere')}, gol ${pc(G,r=>r.esito==='gol')}; senza oro ${N.length}: ${pc(N,r=>r.preso==='portiere')}, gol ${pc(N,r=>r.esito==='gol')}`); }
