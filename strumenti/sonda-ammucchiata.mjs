// Sonda (v1.77, Ale: «non riesce a entrare perché non c'è spazio e si crea un'ammucchiata … in ogni caso meglio avere ordine che casino»):
// quante volte, a uomini pari e ad attacco schierato, tre o più attaccanti (e almeno sei atleti, portieri esclusi) stanno in un cerchio di
// 2 m di raggio vicino alla porta. Dice quanto dura, che cosa stava succedendo e chi c'è dentro. Partite computer contro computer.
// Uso: node strumenti/sonda-ammucchiata.mjs [--radice=cartella] [--partite=4] [--seme=11] [--minuti=4] [--raggio=2] [--difesa=2] [--dettagli]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)||d;
const root=path.resolve(arg('radice',path.join(path.dirname(fileURLToPath(import.meta.url)),'..')));
const partite=+arg('partite',4),seme=+arg('seme',11),minuti=+arg('minuti',4),raggio=+arg('raggio',2),difesa=arg('difesa','');
const server=await createServer({root,logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const gioca=async k=>{
  const pg=await browser.newPage();
  await pg.addInitScript(s0=>{ let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__ritmo=1; window.__passo=()=>{ now+=1000/60; window.__raf(now); }; },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}/?telecronaca=0`);
  await pg.waitForFunction('window.__pallanuoto?.modelloPronto && window.__raf',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async({minuti,raggio,difesa,coppia})=>{
    const [E,I]=await Promise.all([import('/src/entrate.js'),import('/src/ia.js')]);
    const H=window.__pallanuoto,g=H.game,b=H.ball; H.senzaDisegno=true; H.senzaCorpi=true; H.renderer.render=()=>{}; H.scegliSquadre(...coppia); H.imposta('len',String(minuti*60));
    document.getElementById('goBtn').click(); g.autoplay=true; for(let i=0;i<30;i++)window.__passo(); H.__setCtrl?.(null);
    const o={parita:0,strette:0,casi:[],entrate:0,serviti:0}; let caso=null,ultima=null,vuoto=0;
    for(let i=0;i<60*60*60&&g.state!=='over';i++){
      if(difesa!=='')for(const t of H.teams)t.defPlay=+difesa;
      window.__passo(); if(i%6)continue;
      const t=g.possTeam; if(g.state!=='play'||!t||t.contro||H.allPlayers.some(p=>p.excluded||p.uscendo)||b.holder?.isGK||Math.abs(12.5*t.dir-b.x)>10){ if(caso){ o.casi.push(caso); caso=null; } continue; }
      o.parita+=.1; const a=t.entrataAzione; if(a&&a!==ultima){ ultima=a; o.entrate++; }
      const gx=12.5*t.dir,campo=H.allPlayers.filter(p=>!p.isGK&&Math.abs(gx-p.x)<6); let meglio=null;
      for(const c of campo){ const dentro=campo.filter(p=>Math.hypot(p.x-c.x,p.z-c.z)<=raggio),att=dentro.filter(p=>p.team===t); if(att.length>=3&&dentro.length>=6&&(!meglio||dentro.length>meglio.length))meglio=dentro; }
      if(meglio){ o.strette+=.1; vuoto=0; const cen=E.centroAttacco(t);
        if(!caso)caso={d:0,perche:a?`schema ${a.tipo}`:t.players.some(p=>p.cut)?'taglio':t.rotazioneCentro?'falso centro':t.blocco?'blocco':'niente',difesa:(t===H.teams[0]?H.teams[1]:H.teams[0]).defPlay,chi:'',poss:28-g.shot,t:g.time};
        caso.d+=.1; caso.chi=meglio.filter(p=>p.team===t).map(p=>(p===b.holder?'PALLA':p===cen?'boa':a?.entrante===p?'entra':a?.mosse?.some(m=>m.p===p)?'mossa':p.cut?'taglia':'altro')+E.postoAttacco(p)).join(' '); }
      else if(caso&&++vuoto>3){ o.casi.push(caso); caso=null; }
    }
    return o;
  },{minuti,raggio,difesa,coppia:[['ITA','HUN'],['FTC','BAR'],['SRB','GRE'],['REC','OLY']][k%4]});
  await pg.close(); return r;
};
const R=[]; const coda=[...Array(partite).keys()]; await Promise.all([0,1].map(async()=>{ while(coda.length)R.push(await gioca(coda.shift())); }));
await browser.close(); await server.close();
const s=k=>R.reduce((n,r)=>n+r[k],0),casi=R.flatMap(r=>r.casi).filter(c=>c.d>=.3),lunghi=casi.filter(c=>c.d>=1);
console.log(`parità schierata ${s('parita').toFixed(0)} s, ammucchiate ${(100*s('strette')/s('parita')).toFixed(1)}% del tempo; ${casi.length} casi (${lunghi.length} di almeno 1 s) su ${s('entrate')} entrate, durata media ${(casi.reduce((n,c)=>n+c.d,0)/casi.length||0).toFixed(1)} s`);
const per={}; for(const c of casi){ const k=per[c.perche]??={n:0,d:0}; k.n++; k.d+=c.d; } console.log(Object.entries(per).sort((a,b)=>b[1].d-a[1].d).map(([k,v])=>`${k} ${v.n} (${v.d.toFixed(0)} s)`).join(', '));
if(process.argv.includes('--dettagli'))for(const c of lunghi.sort((a,b)=>b.d-a.d).slice(0,25))console.log(`${c.d.toFixed(1)} s · ${c.perche} · difesa ${c.difesa} · al ${c.poss.toFixed(0)}° s · ${c.chi}`);
