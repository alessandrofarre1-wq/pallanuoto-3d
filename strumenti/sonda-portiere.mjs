// Sonda (v1.60, Ale: «i movimenti del portiere non sono molto lineari: a volte quando parte il tiro lascia scoperta la porta, oppure
// esce dai pali e poi torna indietro a nuoto, o rimane con le braccia alzate un sacco di tempo»). Partite computer contro computer:
// - tiri nello specchio: da che parte va il portiere, quanto è lontano dalla linea palla-porta al rilascio, chi vince;
// - difesa in corso (palla avversaria entro 12 m): quanto tempo sta disteso a stile libero, quanto dà le spalle alla palla, quanto
//   lontano sta dal suo posto, quanto impiega a rientrare dopo un'uscita;
// - braccia alte tutte e due (mani sopra le spalle): quanto durano senza interruzione e perché.
// Uso: node strumenti/sonda-portiere.mjs [--dist=dist] [--porta=4551] [--partite=4] [--tempo=480] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4551), partite=+(arg('partite')||4), tempo=arg('tempo')||'480';
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});pg.setDefaultTimeout(600000);
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },33+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(tempo=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,HL=12.5,GW=1.5,GH=.9;
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=true; H.senzaDisegno=true;
    const tiri=[], braccia=[], rientri=[], tot={difesa:0,disteso:0,spalle:0,spallePorta:0,lontano:0,scoperta:0}; let frame=0, tiro=null, voloPrima=0, gt=G.time;
    const S=new Map(H.teams.map(t=>[t.players[0],{alte:0,causa:null,fuoriDa:null}]));
    const punti=()=>H.teams.map(t=>t.score).join('-'); let pt=punti();
    // dove la palla passerebbe la linea di porta, senza acqua né tocchi
    const specchio=(gx,dir)=>{ const v=B.vx*dir; if(v<=.5)return null; const t=(gx-B.x)*dir/v; return {t,z:B.z+B.vz*t,y:B.y+B.vy*t-4.9*t*t}; };
    while(G.state!=='over'&&frame<60*60*80){
      window.__passo(); frame++; const dt=G.time-gt; gt=G.time;
      const nuovo=punti(), gol=nuovo!==pt; pt=nuovo;
      const vola=B.state==='flight'&&B.kind==='shot'&&B.daTiro&&B.shooter;
      if(tiro&&!tiro.esito){
        const c=B.contattoPortiere;
        if(gol)tiro.esito='gol'; else if(c&&c.t>=tiro.t)tiro.esito='parata'; else if(!vola)tiro.esito=B.toccoDifesa!=null&&!B.toccoPortiere?'muro':'fuori';
        const gk=tiro.gk, a=gk.tentativoPortiere;
        if(a&&!a.inAttesaLettura&&a.attiva&&tiro.letta===undefined){ tiro.letta=a.riuscita; tiro.lettaDopo=+(G.time-tiro.t).toFixed(3); tiro.prob=+a.probabilita.toFixed(2); }
        // da che parte va (mani e corpo insieme): spostamento verso il punto d'arrivo, positivo = dalla parte giusta
        const mani=a?.attiva?(a.sfere[24].centro[2]+a.sfere[25].centro[2])/2:gk.z;
        tiro.verso=(mani-tiro.mani0)*Math.sign(tiro.zArrivo-tiro.gkZ||1); tiro.corpo=(gk.z-tiro.gkZ)*Math.sign(tiro.zArrivo-tiro.gkZ||1);
        if(tiro.esito||!vola){ tiri.push(tiro); tiro=null; }
      }
      if(vola&&(!tiro||B.flightT<voloPrima)){
        const A=B.shooter.team, D=H.teams.find(o=>o!==A), gk=D.players[0], gx=HL*A.dir, p=specchio(gx,A.dir), qui=specchio(gk.x-.35*A.dir,A.dir);      // qui = dove passa la palla davanti al portiere
        if(p&&!B.rigore){
          const dx=gx-B.x, dz=-B.z, l=Math.hypot(dx,dz)||1, fuori=(gx-gk.x)*A.dir, a=gk.tentativoPortiere;
          tiro={ gk, t:G.time, d:l, tv:p.t, zArrivo:qui?qui.z:p.z, yArrivo:p.y, rasente:!qui, lob:!!B.lob, nello:Math.abs(p.z)<GW&&p.y<GH, gkZ:gk.z, fuori, vz:gk.vz,
            // distanza del portiere dalla linea palla-centro della porta (0 = copre)
            linea:Math.abs((gk.x-B.x)*dz-(gk.z-B.z)*dx)/l, oriz:gk.oriz||0, spalle:gk.fx*(B.x-gk.x)+gk.fz*(B.z-gk.z)<0,
            mani0:a?.attiva?(a.sfere[24].centro[2]+a.sfere[25].centro[2])/2:gk.z, esito:null };
        }
      }
      voloPrima=vola?B.flightT:0;
      const passo=1.1/60;
      for(const [gk,s] of S){
        // braccia alte: si guardano le giunture disegnate, anche a gioco fermo (tempo vero × ritmo della partita)
        { const a=gk.tentativoPortiere?.attiva?gk.tentativoPortiere:null, J=a?a.giunti:gk.J, h=B.holder;
          const alte=B.holder!==gk&&!gk.excluded&&J?.hR&&J.hR[1]-J.sR[1]>.2&&J.hL[1]-J.sL[1]>.2;
          const causa=G.state!=='play'?'gioco fermo':a?(a.fine!==undefined?'recupero':a.inAttesaLettura?'attesa':'parata'):h?.charging?'carica tenuta':h?.act&&!h.act.done?'gesto del tiro':'altro';
          if(alte){ s.alte+=passo; (s.cause||(s.cause={}))[causa]=(s.cause[causa]||0)+passo; }
          else if(s.alte>0){ braccia.push({s:s.alte,causa:Object.entries(s.cause).sort((x,y)=>y[1]-x[1])[0][0]}); s.alte=0; s.cause=null; } }
        if(G.state!=='play'||dt<=0)continue;
        const t=gk.team, ogx=-HL*t.dir, sotto=(B.x-ogx)*t.dir, h=B.holder, att=(h?.team||B.lastTeam||null), avversaria=att&&att!==t&&sotto<12;
        const fuori=(gk.x-ogx)*t.dir, d=Math.hypot(B.x-gk.x,B.z-gk.z)||1, coseno=(gk.fx*(B.x-gk.x)+gk.fz*(B.z-gk.z))/d;
        if(avversaria&&!G.penalty){
          tot.difesa+=dt; if((gk.oriz||0)>.5)tot.disteso+=dt; if(coseno<0)tot.spalle+=dt; if(coseno<.5&&sotto<9)tot.spallePorta+=dt;
          const dx=ogx-B.x, dz=-B.z, l=Math.hypot(dx,dz)||1; if(sotto<9){ if(Math.abs((gk.x-B.x)*dz-(gk.z-B.z)*dx)/l>.8)tot.scoperta+=dt; if(fuori>1.2)tot.lontano+=dt; }
        }
        // rientro dopo un'uscita: da quando la palla non è più di chi l'ha fatto uscire a quando è a 0,9 m dalla linea
        if(fuori>1.25&&s.fuoriDa===null)s.fuoriDa={t:G.time,max:fuori,torna:null,nuota:0,spalle:0};
        if(s.fuoriDa){ const f=s.fuoriDa; if(fuori>f.max)f.max=fuori; if(f.torna===null&&fuori<f.max-.12)f.torna=G.time;
          if(f.torna!==null){ if((gk.oriz||0)>.4)f.nuota+=dt; if(coseno<.2)f.spalle+=dt; }
          if(fuori<.95){ if(f.max<6)rientri.push({max:f.max,dura:f.torna===null?0:G.time-f.torna,nuota:f.nuota,spalle:f.spalle,avversaria:!!avversaria}); s.fuoriDa=null; } }
      }
    }
    return { tiri:tiri.map(({gk,...x})=>x), braccia, rientri, tot, gol:H.teams.map(t=>t.score) };
  },tempo);
  await pg.close(); return r;
}
const R=await Promise.all(Array.from({length:partite},(_,k)=>partita(k)));
await browser.close(); await server.httpServer.close();
if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(R));
const pc=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—', media=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN, quant=(a,q)=>a.length?a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(q*a.length))]:NaN;
const T=R.flatMap(x=>x.tiri), N=T.filter(x=>x.nello&&x.esito!=='muro'), F=R.flatMap(x=>x.braccia), E=R.flatMap(x=>x.rientri), somma=k=>R.reduce((s,x)=>s+x.tot[k],0);
console.log(`${partite} partite, gol ${R.map(x=>x.gol.join('-')).join(' ')} (${media(R.flatMap(x=>x.gol)).toFixed(1)} a squadra), tiri ${T.length}, nello specchio ${N.length}`);
console.log(`nello specchio: gol ${pc(N.filter(x=>x.esito==='gol').length,N.length)}, parate ${pc(N.filter(x=>x.esito==='parata').length,N.length)}`);
const V=N.filter(x=>Math.abs(x.zArrivo-x.gkZ)>.25&&x.letta!==undefined);
console.log(`palla a più di 25 cm dal portiere e letta: ${V.length}; mani dalla parte sbagliata (oltre 8 cm) ${pc(V.filter(x=>x.verso<-.08).length,V.length)}, corpo dalla parte sbagliata (oltre 5 cm) ${pc(V.filter(x=>x.corpo<-.05).length,V.length)}; lettura riuscita ${pc(V.filter(x=>x.letta).length,V.length)}`);
for(const [n,f] of [['lettura riuscita',x=>x.letta===true],['lettura sbagliata',x=>x.letta===false],['mai letta',x=>x.letta===undefined]]){ const a=N.filter(f); console.log(`  ${n}: ${a.length} · gol ${pc(a.filter(x=>x.esito==='gol').length,a.length)} · corpo spostato ${media(a.map(x=>x.corpo)).toFixed(2)} m, mani ${media(a.map(x=>x.verso)).toFixed(2)} m verso la palla`); }
console.log(`al rilascio: distanza dalla linea palla-porta mediana ${quant(T.map(x=>x.linea),.5).toFixed(2)} m, 90° percentile ${quant(T.map(x=>x.linea),.9).toFixed(2)}, oltre 0,8 m ${pc(T.filter(x=>x.linea>.8).length,T.length)}; di spalle ${pc(T.filter(x=>x.spalle).length,T.length)}; disteso ${pc(T.filter(x=>x.oriz>.5).length,T.length)}; fuori oltre 1,2 m ${pc(T.filter(x=>x.fuori>1.2).length,T.length)}`);
console.log(`palla avversaria entro 12 m: disteso a nuoto ${pc(somma('disteso'),somma('difesa'))}, spalle alla palla ${pc(somma('spalle'),somma('difesa'))}, fuori linea oltre 0,8 m ${pc(somma('scoperta'),somma('difesa'))}, oltre 1,2 m dalla porta ${pc(somma('lontano'),somma('difesa'))}`);
console.log(`rientri dopo un'uscita: ${E.length} (${(E.length/partite).toFixed(1)} a partita), durata mediana ${quant(E.map(x=>x.dura),.5).toFixed(2)} s, 90° ${quant(E.map(x=>x.dura),.9).toFixed(2)}; a nuoto ${media(E.map(x=>x.nuota)).toFixed(2)} s in media; con le spalle girate ${media(E.map(x=>x.spalle)).toFixed(2)} s; con palla avversaria ${E.filter(x=>x.avversaria).length}`);
console.log(`braccia alte: ${F.length} volte, ${(F.reduce((s,x)=>s+x.s,0)/partite).toFixed(0)} s a partita; mediana ${quant(F.map(x=>x.s),.5).toFixed(2)} s, 90° ${quant(F.map(x=>x.s),.9).toFixed(2)}, massimo ${quant(F.map(x=>x.s),1).toFixed(2)}; oltre 1 s ${F.filter(x=>x.s>1).length}, oltre 2 s ${F.filter(x=>x.s>2).length}`);
for(const c of new Set(F.map(x=>x.causa))){ const a=F.filter(x=>x.causa===c).map(x=>x.s); console.log(`  ${c}: ${a.length}, mediana ${quant(a,.5).toFixed(2)} s, massimo ${Math.max(...a).toFixed(2)} s, oltre 1 s ${a.filter(x=>x>1).length}`); }
