// Sonda (v2.72, Ale 30/12: «io comando un giocatore in difesa che attacca l'uomo con la palla e il difensore comandato dall'AI viene a difendere con me
// sullo stesso uomo e perde il suo; a volte non riesco a ripassare tra l'uomo e la porta ma ci rimango a fianco; nelle entrate gli uomini tra di loro si
// scontrano e si crea un ammasso di corpi»). Un pollice finto comanda chi difende: va sull'uomo con la palla e poi si mette fra lui e la porta.
// Uso: node strumenti/sonda-difesa-giocatore.mjs [--seme=1] [--difesa=2] [--modo=cambia|stesso|computer] [--minuti=6] [--src=cartella/src]
import fs from 'node:fs';
import path from 'node:path';
import { avviaMotoreNode } from '../tests/motore-node.mjs';
const arg=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const seme=+arg('seme',1),difesa=+arg('difesa',2),modo=arg('modo','cambia'),minuti=+arg('minuti',6),radice=arg('src',''),sorgenti={};
if(radice)for(const nome of fs.readdirSync(radice,{recursive:true}))if(nome.endsWith('.js')&&!nome.startsWith('_tmp'))sorgenti[nome]=path.join(radice,nome);
for(const k of ['grafica/modello.js','grafica/costumi.js','grafica/scena.js','cronaca.js','input.js','menu.js'])delete sorgenti[k];
avviaMotoreNode(sorgenti);
globalThis.window=globalThis; let casuale=seme;
window.__rnd=()=>{ casuale=(casuale+0x6d2b79f5)|0; let r=Math.imul(casuale^(casuale>>>15),1|casuale); r=(r+Math.imul(r^(r>>>7),61|r))^r; return ((r^(r>>>14))>>>0)/4294967296; };
const S=await import('../src/stato.js'),{game:G,ball:B,teams,ownGoalX,allPlayers,fight}=S;
const {dist}=await import('../src/costanti.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const E=await import('../src/entrate.js'),I=await import('../src/ia.js');
const {kickoff}=await import('../src/regole.js'),{update}=await import('../src/partita.js');
const {inp}=await import('../src/input.js'),{azzeraStatistiche}=await import('../src/statistiche.js');
const {piuVicinoAllaPalla}=await import('../src/controllo.js');
const coppie=[['ITA','HUN'],['FTC','BAR'],['SRB','GRE'],['ESP','CRO']];
applicaSquadre(...coppie[seme%4]);
const [io,lui]=teams, umano=modo!=='computer';
for(const t of teams){ applicaSchema(t,copiaSchema('arco')); E.resetDisposizioneTattica(t); Object.assign(t,{human:umano&&t===io,score:0,defPlay:2,atkPlay:0,timeouts:0,coda:[],cambio:null}); }
Object.assign(G,{period:1,clock:minuti*60,shot:28,time:0,possT:0,possTeam:null,autoplay:!umano}); azzeraStatistiche(); kickoff();
const o={schierata:0,mia:0,doppio:0,doppioLibero:0,perche:{},episodi:0,libero:0,fuori:0,fuoriN:0,tornato:[],mai:0,gol:0,entrate:0,entrataS:0,urti:0,mucchio:0,mucchioS:0,perEntrata:[]};
let ultimoPort=null,visto=0,ep=0,fuoriDa=null,fuoriSu=null,entra=null,cont=null;
const DT=1/60;
for(let f=0;f<60*60*20&&G.period===1&&G.state!=='over';f++){
  io.defPlay=difesa; if(!umano)lui.defPlay=difesa; io.stamina=1;
  // quando attacca la squadra di chi gioca ci pensa il computer: qui si guarda solo la difesa
  if(umano){ const att=G.possTeam===io; if(att){ if(S.ctrl)S.setCtrl(null); G.autoplay=true; } else G.autoplay=false; }
  const h=B.holder,c=S.ctrl; inp.x=inp.z=0; inp.sprint=false;
  if(umano&&h&&h.team===lui&&!h.isGK&&G.state==='play'){
    if(h!==ultimoPort){ ultimoPort=h; visto=G.time; }
    if(G.time-visto>.35){
      if(modo==='cambia'&&c&&dist(c,h)>2.4&&!(c.cambiatoT>G.time-1)){ const b=piuVicinoAllaPalla(io,c); if(b&&dist(b,h)<dist(c,h)-.6){ S.setCtrl(b); b.cambiatoT=G.time; } }
      const p=S.ctrl; if(p&&!p.excluded&&!p.isGK){
        const gx=ownGoalX(io)-h.x,gz=-h.z,gl=Math.hypot(gx,gz)||1,d=dist(p,h);
        // il pollice va dritto sull'uomo; vicino punta al posto fra lui e la porta
        const tx=d>1.9?h.x:h.x+gx/gl*.85,tz=d>1.9?h.z:h.z+gz/gl*.85,dx=tx-p.x,dz=tz-p.z,l=Math.hypot(dx,dz);
        if(l>.12){ const k=Math.min(1,l/.35); inp.x=dx/l*k; inp.z=dz/l*k; } inp.sprint=d>3.2;
      }
    }
  }
  const prima=[io.score,lui.score].join(); update(DT); if([io.score,lui.score].join()!==prima)o.gol++;
  const p=S.ctrl,q=B.holder,dif=umano?io:G.possTeam===io?lui:io,att=dif===io?lui:io;
  const buona=G.state==='play'&&G.possTeam===att&&q&&q.team===att&&!q.isGK&&!allPlayers.some(a=>a.excluded||a.uscendo)&&Math.abs(ownGoalX(dif)-q.x)<9&&!att.contro&&!I.inRientro?.(dif);
  if(!buona){ ep=0; if(G.state!=='play'||G.possTeam!==att){ fuoriDa=null; entra=null; if(cont){ o.perEntrata.push(cont); cont=null; } } continue; }
  o.schierata+=DT; const ogx=ownGoalX(dif),D=dif.players.filter(d=>!d.isGK),A=att.players.filter(a=>!a.isGK);
  const liberi=A.filter(a=>a!==q&&Math.hypot(ogx-a.x,a.z)<8&&!D.some(d=>dist(d,a)<2.2));
  if(liberi.length)o.libero+=DT;
  if(umano&&p&&!p.isGK&&dist(p,q)<1.8){
    o.mia+=DT; const altri=D.filter(d=>d!==p&&dist(d,q)<1.8);
    if(altri.length){ o.doppio+=DT; const suo=altri.map(d=>({d,u:I.uomoDi(d)})),perde=suo.find(({d,u})=>u===q||dist(d,u)>2.2);
      if(perde&&liberi.length){ o.doppioLibero+=DT; ep+=DT; const k=q===E.centroAttacco(att)?'sul centroboa':perde.u===q?'è rimasto sul portatore':dif.aiutoStato?.p===perde.d?'aiuto automatico':dif.doubleP===perde.d?'raddoppio':perde.u===E.centroAttacco(att)?'marca il centroboa':dist(perde.d,E.centroAttacco(att))<2?'davanti al centroboa':'altro'; o.perche[k]=(o.perche[k]||0)+DT; }
      else { if(ep>1)o.episodi++; ep=0; } } else { if(ep>1)o.episodi++; ep=0; }
    // fuori posto: non è fra l'uomo e la porta
    const gx=ogx-q.x,gz=-q.z,gl=Math.hypot(gx,gz)||1,dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1,dentro=(dx*gx+dz*gz)/(l*gl)>.5;
    if(!dentro){ o.fuori+=DT; if(fuoriDa===null||fuoriSu!==q){ fuoriDa=G.time; fuoriSu=q; o.fuoriN++; } }
    else if(fuoriDa!==null){ if(fuoriSu===q)o.tornato.push(G.time-fuoriDa); fuoriDa=null; }
  } else { if(ep>1)o.episodi++; ep=0; if(fuoriDa!==null){ if(G.time-fuoriDa>.8)o.mai++; fuoriDa=null; } }
  // entrate: chi tocca chi (corpi a meno di 95 cm che non sono la coppia uomo-marcatore) e corpi uno addosso all'altro
  const a=att.entrataAzione,taglia=A.some(x=>x.cut)||!!a;
  if(taglia){ if(!cont){ cont={d:0,urti:0,mucchio:0,max:0}; o.entrate++; } const C=[...A,...D]; let u=0; const vic=new Map(C.map(x=>[x,[]]));
    for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){ const m=dist(C[i],C[j]); if(m<1.15){ vic.get(C[i]).push(C[j]); vic.get(C[j]).push(C[i]); }
      if(m<.95){ const d=C[i].team===dif?C[i]:C[j],x=d===C[i]?C[j]:C[i]; if(!(d.team===dif&&x.team===att&&I.uomoDi(d)===x))u++; } }
    let max=1; const v=new Set(); for(const x of C){ if(v.has(x))continue; let n=0; const co=[x]; v.add(x); while(co.length){ const y=co.pop(); n++; for(const w of vic.get(y))if(!v.has(w)){ v.add(w); co.push(w); } } max=Math.max(max,n); }
    cont.d+=DT; o.entrataS+=DT; if(u){ o.urti+=DT*u; cont.urti+=DT*u; } if(max>=4){ o.mucchioS+=DT; cont.mucchio+=DT; } cont.max=Math.max(cont.max,max);
  } else if(cont){ o.perEntrata.push(cont); cont=null; }
}
if(process.argv.includes('--json')){ console.log(JSON.stringify(o)); process.exit(0); }
const n=x=>Math.round(x*10)/10,pc=(a,b)=>n(100*a/(b||1))+'%';
console.log(`difesa ${difesa} · ${modo} · schierata ${n(o.schierata)} s · sul portatore ${n(o.mia)} s · in due ${pc(o.doppio,o.mia)} · in due e un uomo libero ${pc(o.doppioLibero,o.mia)} (${o.episodi} volte oltre 1 s) ${JSON.stringify(Object.fromEntries(Object.entries(o.perche).map(([k,v])=>[k,n(v)])))}`);
console.log(`  fuori posto ${pc(o.fuori,o.mia)} · ${o.fuoriN} volte, torna in media ${n(o.tornato.reduce((a,b)=>a+b,0)/(o.tornato.length||1))} s (${o.tornato.filter(t=>t>1.5).length} oltre 1,5 s), mai ${o.mai}`);
console.log(`  uomo libero ${pc(o.libero,o.schierata)} · entrate ${o.entrate}, ${n(o.entrataS)} s · urti ${n(o.urti/(o.entrataS||1))} per volta · mucchi di 4 o più ${pc(o.mucchioS,o.entrataS)} · gol ${o.gol}`);
