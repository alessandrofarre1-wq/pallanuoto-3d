// Sonda (v1.20, Ale 10/12: «giocatori del computer in attacco che rimangono con la palla in mano per 5 o 10 secondi senza passarla,
// soprattutto 1 e 5. Oppure se la passano tra 1 e 2 o 4 e 5, senza provocare nessuna reazione sulla difesa»; «passaggi a giocatori che
// sono appena entrati dal cambio con dei retro passaggi di metri»; «ricevono sotto porta e non tirano e la rimandano al compagno
// indietro»). In partite computer contro computer (ITA–HUN) registra, solo in parità e ad attacco arrivato (palla nella metà avversaria):
// 1. ogni palla tenuta (dalla presa al rilascio): durata, posto (1-6 con i numeri di Ale, schemi.js POSIZIONI_PARITA), distanza dalla porta, avversario più vicino, come finisce; per
//    quelle oltre 3 s, ogni mezzo secondo, se il computer aveva un compagno a cui passare (bestPassTarget) e perché aspettava;
// 2. ogni passaggio: da che posto a che posto, lunghezza, quanto torna indietro, se va a chi è appena entrato dal cambio (entro 10 s),
//    il margine di chi riceve alla presa e un secondo dopo (il difensore ha reagito?) e cosa fa chi riceve;
// 3. ogni ricezione entro 5 m dalla porta: tiro, passaggio indietro o in avanti, palla persa o fallo, con i motivi possibili (tiro libero
//    dentro i 6 m, centroboa in lotta, marcato, angolo).
// --umano: l'Italia è la squadra di Ale (t.human, difesa scelta nel menu per tutta la partita, nessun cambio automatico a zona) ma la
// guida il computer; si misura solo l'attacco dell'Ungheria, come nelle partite di Ale contro il computer.
// --pressa (con --umano): quando l'Ungheria attacca, il difensore dell'Italia lo guida un «Ale simulato» con la levetta del telefono:
// prende il difensore più vicino a chi ha la palla (CAMBIA) e gli sta addosso tra lui e la porta; --contrasta: in più tocca CONTRASTA
// ogni «--ogni» secondi (1,2) quando è entro 1,3 m. Quando attacca l'Italia gioca il computer (autoplay).
// Uso: node strumenti/sonda-decisioni-attacco.mjs [--partite=4] [--paralleli=2] [--secondi=480] [--porta=4521] [--umano] [--pressa]
//      [--contrasta] [--ogni=1.2]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root='/home/user/pallanuoto-3d';
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const pressa=process.argv.includes('--pressa')||process.argv.includes('--contrasta'), contrasta=process.argv.includes('--contrasta');
const umano=process.argv.includes('--umano')||pressa, ogni=+(arg('ogni')||1.2);
const partite=+(arg('partite')||4), paralleli=+(arg('paralleli')||2), secondi=+(arg('secondi')||480), porta=+(arg('porta')||4521);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:true,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  pg.on('pageerror',e=>console.log('ERR',e.message));
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },33+k*7);
  await pg.goto(`http://127.0.0.1:${porta}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:180000,polling:100});
  const r=await pg.evaluate(async ([secondi,umano,pressa,contrasta,ogni])=>{
    const [E0,T,R,IA,S,I,SC,SCH,DC]=await Promise.all(['entrate','tiri','regole','ia','stato','input','grafica/scena','schemi','difesa-cambi'].map(n=>import('/src/'+n+'.js')));
    // i posti con i numeri di Ale (1 destra ai 2 m, 2 destra fuori, 3 centro fuori, 4 sinistra fuori, 5 sinistra ai 2 m, 6 centroboa)
    const E={...E0,postoAttacco:p=>SCH.numeroPosizione(E0.postoAttacco(p))??0};
    const H=window.__pallanuoto,B=H.ball,G=H.game,F=H.fight;
    H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; if(umano) H.teams[0].human=true; H.renderer.render=()=>{};
    const other=t=>H.teams.find(x=>x!==t), gx=t=>S.goalX(t), dGoal=p=>Math.hypot(gx(p.team)-p.x,p.z);
    const vicino=p=>{ let d=99; for(const o of other(p.team).players) if(!o.excluded&&!o.isGK) d=Math.min(d,Math.hypot(o.x-p.x,o.z-p.z)); return d; };
    const parita=t=>!t.players.some(q=>q.excluded)&&!other(t).players.some(q=>q.excluded);
    const inAttacco=p=>(gx(p.team)-p.x)*p.team.dir<12.5&&!(umano&&p.team.human);
    const entrata=new Map(), scheda=new Map();
    const tenute=[],passaggi=[],ricezioni=[];
    let tenuta=null,giro=B.revisioneTiro,ultimoPass=null,prevHold=0,precPass=null;
    const chiudi=(fine)=>{ if(!tenuta) return; tenuta.durata=G.time-tenuta.t0; tenuta.fine=fine; tenute.push(tenuta); tenuta=null; };
    let ultimoTocco=-9,ultimoCambio=-9,premuti={}; const pil={con:0,vicino:0,tocchi:0};
    // «Ale simulato»: levetta verso il punto tra chi ha la palla e la nostra porta (0,9 m), CAMBIA sul difensore più vicino, CONTRASTA
    const pilota=()=>{
      const A=H.teams[0], difende=G.state==='play'&&G.possTeam&&G.possTeam!==A;
      for(const k in premuti){ I.touch.btn[k]=false; delete premuti[k]; }
      G.autoplay=!difende; if(!difende){ I.touch.x=I.touch.z=0; return; }
      const c=S.ctrl, porta=B.holder&&B.holder.team!==A?B.holder:null, rif=porta||B;
      const vicini=A.players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo).sort((a,b)=>Math.hypot(a.x-rif.x,a.z-rif.z)-Math.hypot(b.x-rif.x,b.z-rif.z));
      if(c&&vicini[0]&&c!==vicini[0]&&G.time-ultimoCambio>1&&Math.hypot(c.x-rif.x,c.z-rif.z)>Math.hypot(vicini[0].x-rif.x,vicini[0].z-rif.z)+1.5){ I.touch.btn.sw=premuti.sw=true; ultimoCambio=G.time; }
      if(!c){ I.touch.x=I.touch.z=0; return; }
      const og=S.ownGoalX?S.ownGoalX(A):-gx(A), ux=og-rif.x, uz=-rif.z, ul=Math.hypot(ux,uz)||1;
      const tx=rif.x+ux/ul*(porta?0.9:0), tz=rif.z+uz/ul*(porta?0.9:0), wx=tx-c.x, wz=tz-c.z, wl=Math.hypot(wx,wz);
      const e=SC.camera.matrixWorld.elements,L=Math.hypot(e[0],e[2])||1,rx=e[0]/L,rz=e[2]/L;
      const k=wl>0.25?Math.min(1,wl/0.8)/wl:0, X=wx*k, Z=wz*k;
      I.touch.x=X*rx+Z*rz; I.touch.z=-X*rz+Z*rx;
      if(porta){ pil.con++; if(Math.hypot(c.x-porta.x,c.z-porta.z)<1.3) pil.vicino++; }
      if(contrasta&&porta&&Math.hypot(c.x-porta.x,c.z-porta.z)<1.3&&G.time-ultimoTocco>ogni){ I.touch.btn.pass=premuti.pass=true; ultimoTocco=G.time; pil.tocchi++; }
    };
    const fonte=new Map();window.__fontePassaggio=(p,m,st)=>fonte.set(p,st.split('\n').slice(2,4).map(x=>x.trim().replace(/\(http[^)]*\/src\//,'(').replace(/^at /,'')).join(' < '));
    for(let i=0;i<60*secondi&&G.state!=='over';i++){
      if(pressa) pilota();
      prevHold=B.state==='held'?B.holdTime:prevHold;
      window.__passo();
      if(pressa){ G.menuTempi=null; if(G.state==='paused'&&G.motivoPausa){ G.state=G.prevState; G.motivoPausa=null; } }
      for(const p of H.allPlayers){ if(scheda.get(p)!==p.scheda){ if(scheda.has(p)) entrata.set(p,G.time); scheda.set(p,p.scheda); } }
      // lancio (passaggio o tiro): chiude la palla tenuta
      if(B.revisioneTiro!==giro){ giro=B.revisioneTiro;
        const p=B.shooter;
        if(tenuta&&tenuta.p===p) chiudi(B.kind==='pass'?'passaggio':'tiro');
        for(const x of ricezioni) if(x.p===p&&!x.esito&&G.time-x.t0<4){
          if(B.kind==='shot') x.esito='tiro';
          else { const m=B.target; x.esito=m&&dGoal(m)>x.dg+1?'passaggio indietro':m&&dGoal(m)<x.dg-0.5?'passaggio avanti':'passaggio di lato'; x.verso=m?+(dGoal(m)-x.dg).toFixed(1):null; x.tenuta=+(G.time-x.t0).toFixed(2); }
        }
        if(B.kind==='pass'&&p&&!p.isGK&&B.target&&parita(p.team)&&inAttacco(p)&&!p.team.contro){
          const m=B.target,e=entrata.get(m);
          ultimoPass={da:E.postoAttacco(p),a:E.postoAttacco(m),lung:+Math.hypot(m.x-p.x,m.z-p.z).toFixed(1),indietro:+(dGoal(m)-dGoal(p)).toFixed(1),
            appenaEntrato:e!=null&&G.time-e<10?+(G.time-e).toFixed(1):null,fonte:fonte.get(p)||'?',lontanoRegola:DC.sostitutoLontano(m),daChi:p.freeThrow?'tiro libero':p.sblocco&&!p.sblocco.libero?'sblocco':prevHold>=2.8?'tenuta lunga':'circolazione',mFuori:+((gx(m.team)-m.x)*m.team.dir).toFixed(1),m,t0:G.time,preso:false,margine:null,margine1:null,poi:null};
          ultimoPass.ritorno=!!precPass&&precPass.poss===G.possT&&precPass.p===m&&precPass.m===p;
          precPass={p,m,poss:G.possT};
          passaggi.push(ultimoPass);
        }
      }
      // presa: nuova palla tenuta
      const h=B.state==='held'?B.holder:null;
      if(h&&(!tenuta||tenuta.p!==h)){
        if(tenuta) chiudi(tenuta.p.team===h.team?'altro':'persa');
        if(!h.isGK&&parita(h.team)&&inAttacco(h)&&G.state==='play'&&!h.team.contro){
          tenuta={p:h,t0:G.time,posto:E.postoAttacco(h),dg:+dGoal(h).toFixed(1),vicino:+vicino(h).toFixed(1),centro:E.centroAttacco(h.team)===h,ft:R.tiroLiberoVietato(h)||!!h.freeThrow,difesa:other(h.team).defPlay,campioni:[]};
          if(dGoal(h)<5) ricezioni.push({p:h,t0:G.time,dg:+dGoal(h).toFixed(1),posto:E.postoAttacco(h),centro:E.centroAttacco(h.team)===h,lotta:F.active&&F.boa===h,
            ft:R.tiroLiberoVietato(h),vicino:+vicino(h).toFixed(1),angolo:+(Math.abs(gx(h.team)-h.x)/Math.max(.1,dGoal(h))).toFixed(2),linea:T.laneClear(h,gx(h.team),0,h.team,0.6),esito:null});
        }
        if(ultimoPass&&ultimoPass.m===h&&!ultimoPass.preso){ ultimoPass.preso=true; ultimoPass.margine=+vicino(h).toFixed(1); ultimoPass.tPresa=G.time; }
      }
      if(!h&&tenuta&&B.state!=='held') chiudi(G.state!=='play'?'fischio':'altro');
      if(G.state!=='play'&&tenuta) chiudi('fischio');
      for(const x of ricezioni) if(!x.esito&&G.time-x.t0>0.05&&(B.holder!==x.p)&&!(B.state==='flight'&&B.shooter===x.p)){ x.esito=G.state!=='play'?'fischio':B.holder&&B.holder.team!==x.p.team?'persa':'altro'; }
      if(ultimoPass?.preso&&ultimoPass.margine1===null&&G.time-ultimoPass.tPresa>=1){ ultimoPass.margine1=B.holder===ultimoPass.m?+vicino(ultimoPass.m).toFixed(1):null; }
      // perché aspetta: ogni mezzo secondo dopo i 3 s
      if(tenuta&&G.time-tenuta.t0>3&&tenuta.campioni.length<20&&Math.round((G.time-tenuta.t0)*60)%30===0){
        const p=tenuta.p,m=T.bestPassTarget(p,false),m2=T.bestPassTarget(p);
        tenuta.campioni.push({t:+(G.time-tenuta.t0).toFixed(1),compagno:!!(m||m2),pressato:p.pressatoUntil>G.time,vicino:+vicino(p).toFixed(1),dg:+dGoal(p).toFixed(1),
          fintaPronto:G.time<(p.fintaPronto||0),act:p.act?.kind||null,lotta:F.active&&F.boa===p,attesa:typeof IA.attesaEntrata==='function'?null:null,
          posto:E.postoAttacco(p),shot:+G.shot.toFixed(1)});
      }
    }
    chiudi('fine');
    const pul=x=>{ const {p,m,...r}=x; return r; };
    return {tenute:tenute.map(pul),passaggi:passaggi.map(pul),ricezioni:ricezioni.map(pul),pilota:[pil]};
  },[secondi,umano,pressa,contrasta,ogni]);
  await pg.close(); return r;
}
const tutti={tenute:[],passaggi:[],ricezioni:[],pilota:[]};
for(let k=0;k<partite;k+=paralleli){ const giro=[];for(let j=k;j<Math.min(partite,k+paralleli);j++)giro.push(partita(j)); for(const r of await Promise.all(giro)) for(const c in tutti) tutti[c].push(...r[c]); }
await browser.close(); await server.close();
const pc=(a,n)=>n?(100*a/n).toFixed(0)+'%':'-', media=a=>a.length?(a.reduce((s,x)=>s+x,0)/a.length).toFixed(2):'-';
const conta=(l,f)=>{const c={};for(const x of l){const k=f(x);c[k]=(c[k]||0)+1;}return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${v} (${pc(v,l.length)})`).join(' · ');};
const T=tutti.tenute.filter(x=>x.durata>0.05);
if(pressa){ const P0=tutti.pilota; console.log(`Ale simulato: addosso (entro 1,3 m) a chi ha la palla ${pc(P0.reduce((s,x)=>s+x.vicino,0),P0.reduce((s,x)=>s+x.con,0))} del tempo, ${P0.reduce((s,x)=>s+x.tocchi,0)} contrasti`); }
console.log(`${partite} partite${umano?' · attacco del computer contro la squadra di Ale (Italia, difesa fissa'+(pressa?', Ale simulato che pressa'+(contrasta?' e contrasta ogni '+ogni+' s':''):'')+')':''} · parità, attacco arrivato\n\n1. PALLA TENUTA: ${T.length} prese, media ${media(T.map(x=>x.durata))} s; oltre 3 s ${pc(T.filter(x=>x.durata>3).length,T.length)}, oltre 5 s ${pc(T.filter(x=>x.durata>5).length,T.length)}, oltre 8 s ${pc(T.filter(x=>x.durata>8).length,T.length)}`);
for(let posto=1;posto<=6;posto++){ const l=T.filter(x=>x.posto===posto); console.log(`  posto ${posto}: ${l.length} prese, media ${media(l.map(x=>x.durata))} s, oltre 5 s ${l.filter(x=>x.durata>5).length} (${pc(l.filter(x=>x.durata>5).length,l.length)}), massimo ${Math.max(0,...l.map(x=>x.durata)).toFixed(1)} s`); }
const lunghe=T.filter(x=>x.durata>5);
console.log('  oltre 5 s, come finisce: '+conta(lunghe,x=>x.fine));
const nomeDif=d=>({1:'zona',2:'pressing',3:'zona a M'})[d]||String(d);
console.log('  difesa avversaria, tutte: '+conta(T,x=>nomeDif(x.difesa))+'; oltre 5 s: '+conta(lunghe,x=>nomeDif(x.difesa)));
const camp=lunghe.flatMap(x=>x.campioni);
console.log(`  oltre 5 s, ogni mezzo secondo dopo i 3 s (${camp.length} campioni): compagno a cui passare ${pc(camp.filter(c=>c.compagno).length,camp.length)}, pressato ${pc(camp.filter(c=>c.pressato).length,camp.length)}, avversario entro 1,5 m ${pc(camp.filter(c=>c.vicino<1.5).length,camp.length)}, in finta ${pc(camp.filter(c=>c.act==='fake'||c.fintaPronto).length,camp.length)}, in lotta al centro ${pc(camp.filter(c=>c.lotta).length,camp.length)}; distanza dalla porta media ${media(camp.map(c=>c.dg))} m`);
console.log('  esempi oltre 5 s: '+lunghe.slice(0,8).map(x=>`posto ${x.posto} ${x.durata.toFixed(1)} s a ${x.dg} m (${x.fine}${x.centro?', centro':''}${x.ft?', tiro libero':''})`).join('; '));
const P=tutti.passaggi;
console.log(`\n2. PASSAGGI: ${P.length}; lunghezza media ${media(P.map(x=>x.lung))} m; indietro di oltre 3 m ${pc(P.filter(x=>x.indietro>3).length,P.length)}`);
const lat=P.filter(x=>(x.da===1&&x.a===2)||(x.da===2&&x.a===1)||(x.da===4&&x.a===5)||(x.da===5&&x.a===4));
console.log(`  tra 1-2 e 4-5: ${lat.length} (${pc(lat.length,P.length)}); margine di chi riceve alla presa ${media(lat.filter(x=>x.margine!=null).map(x=>x.margine))} m, un secondo dopo ${media(lat.filter(x=>x.margine1!=null).map(x=>x.margine1))} m; chi riceve libero oltre 2 m ${pc(lat.filter(x=>x.margine>2).length,lat.length)}`);
const rit=P.filter(x=>x.ritorno);
console.log(`  ritorni subito a chi l'ha passata: ${rit.length} (${pc(rit.length,P.length)}), di cui tra 1-2 e 4-5 ${rit.filter(x=>[x.da,x.a].sort().join('')==='12'||[x.da,x.a].sort().join('')==='45').length}`);
console.log(`  al centroboa (6): ${P.filter(x=>x.a===6).length} (${pc(P.filter(x=>x.a===6).length,P.length)}); dalle ali (1, 5) ${P.filter(x=>x.da===1||x.da===5).length}, alle ali ${P.filter(x=>x.a===1||x.a===5).length}`);
console.log('  da posto a posto: '+conta(P,x=>`${x.da}→${x.a}`).split(' · ').slice(0,12).join(' · '));
const nuovi=P.filter(x=>x.appenaEntrato!=null);
{ const pp=P.filter(x=>{const k=[x.da,x.a].sort().join('');return k==='12'||k==='45';}),conta={};
  for(const x of pp){conta[x.fonte]=(conta[x.fonte]||0)+1;}
  console.log('  FONTI 1-2/4-5: '+Object.entries(conta).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>v+' '+k).join('\n    '));
  const tutte={}; for(const x of P){tutte[x.fonte]=(tutte[x.fonte]||0)+1;}
  console.log('  FONTI tutte: '+Object.entries(tutte).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>v+' '+k).join('\n    '));}
console.log(`  a chi è entrato dal cambio da meno di 10 s: ${nuovi.length} (${pc(nuovi.length,P.length)}); indietro media ${media(nuovi.map(x=>x.indietro))} m, lunghezza media ${media(nuovi.map(x=>x.lung))} m, ricevente a ${media(nuovi.map(x=>x.mFuori))} m dalla porta; esempi: `+nuovi.slice(0,6).map(x=>`${x.lung} m, indietro ${x.indietro} m, entrato da ${x.appenaEntrato} s (${x.daChi})`).join('; '));
console.log(`  di questi: indietro di oltre 3 m ${nuovi.filter(x=>x.indietro>3).length}, ricevente oltre 8,5 m dalla porta ${nuovi.filter(x=>x.mFuori>8.5).length}; vietati dalla regola del cambio volante (sostitutoLontano) ${P.filter(x=>x.lontanoRegola).length}`);
const RC=tutti.ricezioni;
console.log(`\n3. RICEZIONI ENTRO 5 m: ${RC.length}; esito `+conta(RC,x=>x.esito||'aperta'));
const noCentro=RC.filter(x=>!x.centro);
console.log('  non centroboa ('+noCentro.length+'): '+conta(noCentro,x=>x.esito||'aperta'));
const indietro=RC.filter(x=>x.esito==='passaggio indietro');
console.log(`  con la linea di tiro libera ${RC.filter(x=>x.linea).length}: `+conta(RC.filter(x=>x.linea),x=>x.esito||'aperta'));
console.log(`  passaggi indietro (${indietro.length}): tiro libero dentro i 6 m ${indietro.filter(x=>x.ft).length}, centroboa ${indietro.filter(x=>x.centro).length} (in lotta ${indietro.filter(x=>x.lotta).length}), avversario entro 1 m ${indietro.filter(x=>x.vicino<1).length}, angolo stretto (<0,5) ${indietro.filter(x=>x.angolo<0.5).length}, liberi (oltre 1,5 m, angolo buono, senza tiro libero) ${indietro.filter(x=>x.vicino>1.5&&x.angolo>=0.5&&!x.ft).length}; palla tenuta media ${media(indietro.map(x=>x.tenuta||0))} s`);
