// Sonda (v1.26, punti 06 e 07 della consegna): come difende il computer e come gioca ogni situazione numerica.
// Gioca partite computer contro computer (ITA–HUN) e ogni 0,1 s di gioco vivo guarda la squadra in difesa:
// - situazione numerica dagli effettivi di movimento (6v6, 6v5, 6v4, 5v4, 5v5, 4v4...), contata dalla parte di chi attacca;
// - a difesa schierata (palla entro 10 m dalla porta, possesso da almeno 4 s): attaccanti entro 7 m senza un difensore entro 2 m
//   dalla parte della porta («liberi»), di questi quelli entro 5 m; doppie marcature (due difensori entro 1,6 m dallo stesso
//   attaccante mentre un altro attaccante entro 7 m è libero); tre o più difensori entro 2,5 m dalla palla;
// - (v1.29) 6v6 schierata, affollamento: giocatori di movimento delle due squadre entro 3 m dalla palla (cinque o più = mucchio),
//   compagni del portatore entro 3 m, difensori entro 3 m; portatore entro 8 m che nuota verso la porta (oltre 0,5 m/s) con il
//   difensore più vicino non dalla parte della porta («in scia»); solo con la palla in mano a un attaccante; nei mucchi (4 o più) che cosa succede: palla al centroboa, blocco,
//   taglio, compagno in appoggio, aiuto o raddoppio della difesa, oppure niente di voluto («altro»);
// - con la difesa in meno: pali scoperti (attaccante entro 3,2 m dalla linea di porta e a meno di 3,6 m dal centro, nessun
//   difensore entro 1,5 m) e, con la palla da un lato, quanti difensori stanno dal lato opposto;
// - entrate (attaccante con `cut`): distanza dal difensore più vicino quando arriva a 4 m dalla porta, ricezioni libere;
// - passaggi ricevuti entro 6,5 m dalla porta: libero (nessun difensore entro 2 m) o marcato, tiro entro 1,5 s, gol;
// - per ogni episodio di superiorità: tempo fino al primo tiro, tiri, gol.
// Solo misura: nessuna soglia. Uso: node strumenti/sonda-difesa-numeri.mjs [--dist=dist] [--porta=4521] [--partite=8]
//   [--paralleli=3] [--tempo=480] [--json=file]
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4521), partite=+(arg('partite')||8), paralleli=+(arg('paralleli')||3);
const tempo=arg('tempo')||'480', json=arg('json');
const server=await preview({root,logLevel:'warn',build:{outDir:path.resolve(root,dist)},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});

async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },33+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(tempo=>{
    const H=window.__pallanuoto, B=H.ball, G=H.game;
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=true; H.senzaDisegno=true;
    const vivi=t=>t.players.filter(p=>!p.isGK&&!p.excluded);
    const gx=t=>12.5*t.dir, dPorta=(t,p)=>Math.hypot(gx(t)-p.x,p.z), dLinea=(t,p)=>Math.abs(gx(t)-p.x);
    const sit={}, S=k=>sit[k]||(sit[k]={t:0,schierata:0,liberi:0,liberi5:0,doppie:0,mucchio:0,paliScoperti:0,latoDebole:0,latoN:0,
      tiri:0,gol:0,episodi:0,conTiro:0,tempoTiro:0,golEp:0});
    const entrate=new Map(), ricezioni={libere:0,marcate:0,tiroLibere:0,tiroMarcate:0,golLibere:0,golMarcate:0}, entr={n:0,liberi:0,dist:0,ricevute:0,ricevuteLibere:0};
    let ep=null, ultimoTiro=null, volo=null, attesaPresa=null, ultimaRic=null, frame=0;
    H.cronaca.ascoltatori.push(tipo=>{
      if(tipo!=='gol'||!ultimoTiro) return;
      S(ultimoTiro.sit).gol++;
      if(ultimoTiro.ep&&!ultimoTiro.ep.gol){ ultimoTiro.ep.gol=true; S(ultimoTiro.ep.sit).golEp++; }
      if(ultimaRic&&G.time-ultimaRic.t<4) ricezioni[ultimaRic.libero?'golLibere':'golMarcate']++;
      ultimoTiro=null;
    });
    const rot={n:0,ricevute:0,libere:0,scambiati:0}; let rotUltima=null, rotCorrente=null;
    const doppieMot={}, motivi={}, da0=a=>dPorta(A0,a); let A0=null;
    const aff={t:0,cinque:0,quattro:0,compagni:0,difensori:0,verso:0,scia:0}, perMucchio={}, chiMucchio={};
    const vicino=(p,lista)=>{ let b=null,bd=Infinity; for(const q of lista){ const d=Math.hypot(q.x-p.x,q.z-p.z); if(d<bd){bd=d;b=q;} } return [b,bd]; };
    while(G.state!=='over'&&frame<60*60*80){
      window.__passo(); frame++;
      if(G.state!=='play'||!G.possTeam) { continue; }
      const A=G.possTeam, D=H.teams.find(t=>t!==A); A0=A; const att=vivi(A), dif=vivi(D), chiave=att.length+'v'+dif.length;
      // episodi di situazione numerica (dall'inizio della situazione al cambio di possesso o di situazione)
      if(!ep||ep.A!==A||ep.sit!==chiave||ep.possT!==G.possT){
        if(ep&&!ep.chiuso) ep.chiuso=true;
        ep={A,sit:chiave,t0:G.time,possT:G.possT,tiro:null,gol:false}; S(chiave).episodi++;
      }
      // tiri e passaggi (come nelle prove del ritmo)
      const ch=B.state==='flight'?B.shooter?.uid+':'+Math.round((G.time-B.flightT)*1000):null;
      if(B.state==='flight'&&B.kind==='shot'&&B.shooter?.team===A&&volo!==ch){
        S(chiave).tiri++; ultimoTiro={sit:chiave,ep};
        if(!ep.tiro){ ep.tiro=G.time-ep.t0; S(chiave).conTiro++; S(chiave).tempoTiro+=ep.tiro; }
        if(ultimaRic&&G.time-ultimaRic.t<1.5&&ultimaRic.p===B.shooter) ricezioni[ultimaRic.libero?'tiroLibere':'tiroMarcate']++;
      }
      if(B.state==='flight'&&B.kind==='pass'&&B.shooter?.team===A&&volo!==ch) attesaPresa={p:B.target,t:G.time,cut:!!B.target?.cut};
      volo=B.state==='flight'?ch:null;
      if(attesaPresa&&B.state==='held'&&B.holder){
        const p=B.holder, inEntrata=attesaPresa.cut&&attesaPresa.p===p; attesaPresa=null;
        if(p.team===A&&!p.isGK&&dPorta(A,p)<6.5){
          const [,dd]=vicino(p,dif), libero=dd>2;
          ricezioni[libero?'libere':'marcate']++; ultimaRic={p,t:G.time,libero};
          if(inEntrata){ entr.ricevute++; if(dd>1.5) entr.ricevuteLibere++; }
        }
      }
      // falso centro: rotazione del centro avviata dall'attacco (entrate.js ruotaCentro); poi la boa vera riceve? libera? tiro?
      const rc=A.rotazioneCentro;
      if(rc&&rc.t0!==rotUltima){ rotUltima=rc.t0; rot.n++; rotCorrente={boa:rc.boa,t0:G.time,possT:G.possT,ricevuta:false}; }
      if(rotCorrente&&(G.possT!==rotCorrente.possT||G.time-rotCorrente.t0>6)) rotCorrente=null;
      if(rotCorrente&&!rotCorrente.ricevuta&&B.state==='held'&&B.holder===rotCorrente.boa){
        rotCorrente.ricevuta=true; rot.ricevute++;
        const [,dd]=vicino(rotCorrente.boa,dif); if(dd>1.5) rot.libere++;
        const m=D.players.find(d=>D.accoppiamenti?.uomini?.[d.i]===rotCorrente.boa); if(m&&m.scambiatoFino>G.time) rot.scambiati++;
      }
      if(frame%6) continue;
      const s=S(chiave); s.t+=0.1;
      const h=B.holder, palla=h||B;
      if(!(G.time-G.possT>=4&&Math.abs(gx(A)-palla.x)<10)) continue;
      s.schierata+=0.1;
      const lib=[];
      for(const a of att){
        const da=dPorta(A,a); if(da>=7) continue;
        // coperto: un difensore entro 2 m dalla parte della porta, oppure addosso (entro 1,2 m, anche in anticipo davanti)
        const coperto=dif.some(d=>{ const m=Math.hypot(d.x-a.x,d.z-a.z); return m<1.2||m<2&&dPorta(A,d)<=da+0.3; });
        if(!coperto) lib.push(a);
      }
      // liberi: tempo con almeno un libero entro 7 m; liberi5: con un libero entro 5 m
      if(lib.length) s.liberi+=0.1;
      if(lib.some(a=>dPorta(A,a)<5)) s.liberi5+=0.1;
      // 6v6: chi è il libero entro 5 m e dove sta il suo marcatore (solo lettura delle consegne, nessuna chiamata che le ripari)
      if(chiave==='6v6') for(const a of lib){
        if(dPorta(A,a)>=5) continue;
        const cat=a===h?'portatore':a.cut?'entrata':a===H.prova.centroAttacco(A)?'centro':'altro';
        const m=D.players.find(d=>!d.isGK&&!d.excluded&&D.accoppiamenti?.uomini?.[d.i]===a);
        const stato=!m?'nessuno':D.aiutoStato?.p===m?'aiuta':(m.scambiatoFino||0)>G.time?'consegna':
          dPorta(A,m)>da0(a)+0.65?'battuto':'staccato';
        motivi[cat+' / '+stato]=(motivi[cat+' / '+stato]||0)+0.1;
      }
      if(lib.length&&att.some(a=>dif.filter(d=>Math.hypot(d.x-a.x,d.z-a.z)<1.6).length>=2)){
        s.doppie+=0.1;
        // 6v6: chi è raddoppiato e perché (l'aiuto di squadra, una consegna in corso o due difensori solo vicini)
        if(chiave==='6v6') for(const a of att){
          const due=dif.filter(d=>Math.hypot(d.x-a.x,d.z-a.z)<1.6); if(due.length<2) continue;
          const cat=a===h?'portatore':a.cut?'entrata':a===H.prova.centroAttacco(A)?'centro':'altro';
          const perche=due.some(d=>D.aiutoStato?.p===d)?'aiuto':due.some(d=>(d.scambiatoFino||0)>G.time)?'consegna':
            D.doubleP&&due.includes(D.doubleP)?'raddoppio':'vicini';
          doppieMot[cat+' / '+perche]=(doppieMot[cat+' / '+perche]||0)+0.1; break;
        }
      }
      if(h&&h.team===A&&dif.filter(d=>Math.hypot(d.x-h.x,d.z-h.z)<2.5).length>=3) s.mucchio+=0.1;
      if(chiave==='6v6'&&h&&h.team===A){
        const vic=q=>q!==h&&Math.hypot(q.x-palla.x,q.z-palla.z)<3, nc=att.filter(vic).length, nd=dif.filter(vic).length, n=nc+nd+(h?1:0);
        aff.t+=0.1; aff.compagni+=nc*0.1; aff.difensori+=nd*0.1; if(n>=5) aff.cinque+=0.1; if(n>=4) aff.quattro+=0.1;
        if(n>=4){
          const vc=att.filter(vic), vd=dif.filter(vic), bl=A.blocco;
          const cat=h&&h===H.prova.centroAttacco(A)?'palla al centroboa':bl&&[bl.chi,bl.entrante].some(q=>vc.includes(q)||q===h)?'blocco':
            vc.some(q=>q.cut)||h?.cut?'taglio':A.appoggioChiesto&&vc.includes(A.appoggioChiesto.chi)?'appoggio chiesto':
            D.doubleP&&vd.includes(D.doubleP)?'raddoppio':D.aiutoStato&&vd.includes(D.aiutoStato.p)?'aiuto':
            vc.includes(H.prova.centroAttacco(A))?'centroboa vicino':'altro';
          perMucchio[cat]=(perMucchio[cat]||0)+0.1;
          const centro=H.prova.centroAttacco(A),ea=A.entrataAzione;
          for(const q of vc){
            const r=q.cut?'att: taglio':bl&&(bl.chi===q||bl.entrante===q)?'att: blocco':A.appoggioChiesto?.chi===q?'att: appoggio':
              ea&&[ea.entrante,ea.appoggio,ea.uscente].includes(q)?'att: schema':q===centro?'att: centroboa':'att: compagno';
            chiMucchio[r]=(chiMucchio[r]||0)+0.1;
          }
          for(const d of vd){
            const u=D.accoppiamenti?.uomini?.[d.i];
            const r=u===h?'dif: marca il portatore':D.aiutoStato?.p===d?'dif: aiuto':u&&Math.hypot(u.x-palla.x,u.z-palla.z)<3?'dif: marca uno vicino':
              u&&Math.hypot(u.x-palla.x,u.z-palla.z)<4.5?'dif: marca uno a 3-4,5 m':'dif: staccato dal suo uomo';
            chiMucchio[r]=(chiMucchio[r]||0)+0.1;
          }
        }
        if(h&&h.team===A&&dPorta(A,h)<8){
          const ux=(gx(A)-h.x)/dPorta(A,h), uz=-h.z/dPorta(A,h);
          if((h.vx||0)*ux+(h.vz||0)*uz>0.5){
            aff.verso+=0.1; const [d]=vicino(h,dif);
            if(d&&dPorta(A,d)>dPorta(A,h)) aff.scia+=0.1;
          }
        }
      }
      if(dif.length<att.length){
        if(att.some(a=>dLinea(A,a)<3.2&&Math.abs(a.z)<3.6&&!dif.some(d=>Math.hypot(d.x-a.x,d.z-a.z)<1.5))) s.paliScoperti+=0.1;
        if(Math.abs(palla.z)>2){ s.latoN++; s.latoDebole+=dif.filter(d=>Math.sign(d.z)===-Math.sign(palla.z)&&Math.abs(d.z)>1).length; }
      }
      // entrate: la prima volta che chi taglia arriva a 4 m dalla porta
      for(const a of att){
        if(!a.cut) continue;
        const key=a.uid+':'+(a.cutT??0);
        if(entrate.has(key)||dPorta(A,a)>4) continue;
        const [,dd]=vicino(a,dif); entrate.set(key,dd); entr.n++; entr.dist+=dd; if(dd>1.5) entr.liberi++;
      }
    }
    return {sit,ricezioni,entr,motivi,rot,doppieMot,aff,perMucchio,chiMucchio,score:H.teams.map(t=>t.score)};
  },tempo);
  await pg.close();
  return r;
}

const tutti=[];
for(let i=0;i<partite;i+=paralleli){
  const lotto=await Promise.all(Array.from({length:Math.min(paralleli,partite-i)},(_,j)=>partita(i+j)));
  for(const [j,r] of lotto.entries()) console.log(`partita ${i+j+1}: Italia ${r.score[0]} - Ungheria ${r.score[1]}`);
  tutti.push(...lotto);
}
await browser.close(); await server.httpServer.close();

const somma={}, ric={}, entr={};
for(const r of tutti){
  for(const [k,v] of Object.entries(r.sit)){ const s=somma[k]||(somma[k]={}); for(const [c,x] of Object.entries(v)) s[c]=(s[c]||0)+x; }
  for(const [c,x] of Object.entries(r.ricezioni)) ric[c]=(ric[c]||0)+x;
  for(const [c,x] of Object.entries(r.entr)) entr[c]=(entr[c]||0)+x;
}
const pc=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—', f1=x=>x.toFixed(1);
console.log(`\n${partite} partite ITA–HUN, tempi da ${tempo} s (situazione = attaccanti v difensori di movimento)`);
console.log('situazione  tempo(s/partita) schierata  con un libero  libero <5m  doppie  3+ sulla palla  pali scoperti  dif. lato debole  episodi  con tiro  1° tiro(s)  tiri  gol');
for(const k of Object.keys(somma).sort((a,b)=>somma[b].t-somma[a].t)){
  const s=somma[k];
  console.log(`${k.padEnd(11)} ${f1(s.t/partite).padStart(8)} ${f1(s.schierata/partite).padStart(14)} ${pc(s.liberi,s.schierata).padStart(10)} ${pc(s.liberi5,s.schierata).padStart(11)} ${pc(s.doppie,s.schierata).padStart(7)} ${pc(s.mucchio,s.schierata).padStart(10)} ${pc(s.paliScoperti,s.schierata).padStart(14)} ${(s.latoN?(s.latoDebole/s.latoN).toFixed(2):'—').padStart(12)} ${String(s.episodi).padStart(10)} ${pc(s.conTiro,s.episodi).padStart(9)} ${(s.conTiro?(s.tempoTiro/s.conTiro).toFixed(1):'—').padStart(9)} ${String(s.tiri).padStart(6)} ${String(s.gol).padStart(4)}`);
}
console.log(`\nricezioni entro 6,5 m: libere ${ric.libere} (tiro entro 1,5 s ${pc(ric.tiroLibere,ric.libere)}, gol ${ric.golLibere}), marcate ${ric.marcate} (tiro ${pc(ric.tiroMarcate,ric.marcate)}, gol ${ric.golMarcate})`);
console.log(`entrate arrivate a 4 m: ${entr.n}, libere oltre 1,5 m ${pc(entr.liberi,entr.n)}, distanza media dal difensore ${entr.n?(entr.dist/entr.n).toFixed(2):'—'} m; ricevute ${entr.ricevute}, libere ${entr.ricevuteLibere}`);
const mot={}; for(const r of tutti) for(const [c,x] of Object.entries(r.motivi||{})) mot[c]=(mot[c]||0)+x;
const s66=somma['6v6']?.schierata||0, rt={}; for(const r of tutti) for(const [c,x] of Object.entries(r.rot||{})) rt[c]=(rt[c]||0)+x;
console.log(`falso centro (rotazioni del centro): ${rt.n||0}, boa vera servita entro 6 s ${rt.ricevute||0}, libera oltre 1,5 m ${rt.libere||0}, con consegna difensiva ${rt.scambiati||0}`);
console.log('6v6 schierata, liberi entro 5 m (chi / dove sta il suo marcatore), quota del tempo schierato: '+
  Object.entries(mot).sort((a,b)=>b[1]-a[1]).map(([c,x])=>`${c} ${pc(x,s66)}`).join(' · '));
const dm={}; for(const r of tutti) for(const [c,x] of Object.entries(r.doppieMot||{})) dm[c]=(dm[c]||0)+x;
console.log('6v6 schierata, doppie con un libero (chi è raddoppiato / perché): '+
  Object.entries(dm).sort((a,b)=>b[1]-a[1]).map(([c,x])=>`${c} ${pc(x,s66)}`).join(' · '));
const af={}; for(const r of tutti) for(const [c,x] of Object.entries(r.aff||{})) af[c]=(af[c]||0)+x;
console.log(`6v6 schierata con la palla in mano, affollamento entro 3 m dal portatore: 4 o più giocatori ${pc(af.quattro||0,af.t)}, 5 o più ${pc(af.cinque||0,af.t)}; `+
  `in media ${(af.compagni/af.t||0).toFixed(2)} compagni del portatore e ${(af.difensori/af.t||0).toFixed(2)} difensori; portatore entro 8 m che nuota verso la porta `+
  `${pc(af.verso||0,af.t)} del tempo, con il difensore più vicino dietro di lui (in scia) ${pc(af.scia||0,af.verso)}`);
const pm={}; for(const r of tutti) for(const [c,x] of Object.entries(r.perMucchio||{})) pm[c]=(pm[c]||0)+x;
console.log('6v6 schierata, mucchi (4 o più entro 3 m) per che cosa succede, quota del tempo schierato: '+
  Object.entries(pm).sort((a,b)=>b[1]-a[1]).map(([c,x])=>`${c} ${pc(x,af.t)}`).join(' · '));
const cm={}; for(const r of tutti) for(const [c,x] of Object.entries(r.chiMucchio||{})) cm[c]=(cm[c]||0)+x;
console.log('6v6 schierata, chi c\'è nei mucchi oltre al portatore (presenze per secondo di mucchio): '+
  Object.entries(cm).sort((a,b)=>b[1]-a[1]).map(([c,x])=>`${c} ${(x/Math.max(0.1,af.quattro||0)).toFixed(2)}`).join(' · '));
if(json) fs.writeFileSync(json,JSON.stringify({partite,tempo,somma,ric,entr,tutti},null,1));
