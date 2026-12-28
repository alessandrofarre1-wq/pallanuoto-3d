// Training center (v1.71, v1.72): gioca le sfide da sole, per tarare tempi, posti e stelle (ALLENAMENTO in taratura.js, SFIDE in allenamento.js).
// Uomo in più, Uomo in meno, Controfuga, Rientro e Ultimo attacco: li gioca il computer al posto del giocatore. Nelle altre dita finte sui
// tasti veri, con tre mani: «prima volta» (tempi a caso), «discreta», «pratica». «fermo»: chi difende non tocca niente.
// Uso: node strumenti/sonda-sfide.mjs [--sfide=rigori,uomo] [--volte=8] [--squadra=ITA] [--seme=23] [--radice=<copia del progetto>]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const volte=+arg('volte',8), squadra=arg('squadra','ITA'), seme=+arg('seme',23);
const quali=arg('sfide','rigori,porta,finta,dribbling,volo,palombella,alza,boa,contrasto,fianco,uomo,meno,controfuga,rientro,schemi,centro,emme,ultimo').split(',');
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[];
const MANI={ uomo:[null], ultimo:[null], controfuga:[null,0,1], meno:[null,'fermo'], rientro:[null,'fermo'], contrasto:['fermo',0,1,2], fianco:['fermo',0,1,2] }, soloMano=arg('mano',null);
const lavori=quali.flatMap(id=>(MANI[id]||[0,1,2]).map(mano=>({id,mano}))).filter(l=>soloMano===null||String(l.mano)===soloMano);
const righe=[];
async function lavora(){
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(s=>{
    let seed=s,bot=s*7+1;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__caso=()=>{bot=(Math.imul(bot,1664525)+1013904223)>>>0;return(bot+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  },seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(q=>{ const H=window.__pallanuoto;H.senzaDisegno=true;H.senzaCorpi=true;H.renderer.render=()=>{};H.scegliSquadre(q,'HUN'); },squadra);
  while(lavori.length){
    const L=lavori.shift(); const t=Date.now();
    const r=await page.evaluate(async({id,mano,volte})=>{
      const H=window.__pallanuoto,G=H.game,c=window.__caso,prove=[],motivi={},[St,En,Ch]=await Promise.all(['stato','entrate','chiamate-attacco'].map(n=>import(`/src/${n}.js`))),Fi=await import('/src/palla-a-fianco.js').catch(()=>null);
      const tasto=(code,giu)=>window.dispatchEvent(new KeyboardEvent(giu?'keydown':'keyup',{code,key:code,bubbles:true}));
      const giu=new Set(),tieni=(code,si)=>{ if(si===giu.has(code)) return; si?giu.add(code):giu.delete(code); tasto(code,si); };
      const gauss=()=>c()+c()+c()-1.5;
      for(let n=0;n<volte;n++){
        document.querySelector('[data-va="allenamento"]').click();G.autoplay=mano===null;document.querySelector(`.sf-sfida[data-sfida="${id}"]`).click();
        let P=null,chi=null,passi=0,esiti=0;
        while(G.sfida&&G.sfida.fase!=='finita'&&passi++<60*60*6){
          window.__passo();
          const S=G.sfida; if(!S) break;
          if(S.esiti.length>esiti){ esiti=S.esiti.length; const m=S.ultimoMotivo||''; motivi[m]=(motivi[m]||0)+1; }
          if(mano===null||mano==='fermo') continue;
          const ora=passi/60*1.1;      // la serie dei rigori non fa avanzare game.time
          const A=G.arcade,chiave=['rigori','porta'].includes(id)?G.rigoriFinali?.tiro:S.tentativo;
          if(chiave!==chi){ chi=chiave; P=null; for(const k of [...giu]) tieni(k,false); }
          if(id==='finta'){
            if(S.fase!=='gioco'){ for(const k of [...giu]) tieni(k,false); P=null; continue; }
            const s=H.ball.holder; if(!s||s.team!==H.teams[0]) { tieni('KeyK',false); continue; }
            // prima volta: tiro diretto; discreta: tiene TIRO e rilascia quando capita; pratica: rilascia appena il portiere abbocca, dall'altra parte
            P||={inizio:G.time+.2+c()*.5,tieni:mano===0?.1+c()*.5:.9+c()*1.6,lato:c()<.5?-1:1};
            const gk=H.teams[1].players[0],abbocca=(gk.abboccaT||0)>=S.t0;
            tieni(P.lato<0?'ArrowUp':'ArrowDown',mano>0&&G.time>P.inizio);
            tieni('KeyK',G.time>P.inizio&&(mano===2?!(abbocca&&G.time-gk.abboccaT>.05)&&G.time<P.inizio+4:G.time<P.inizio+P.tieni));
          }else if(id==='controfuga'){
            // prima volta: nuota dritto e tira dai 6-7 metri; discreta: attira il difensore, passa a chi è libero e tira da vicino
            const s=H.ball.holder,[t,o]=H.teams,via=()=>{ for(const k of [...giu]) tieni(k,false); };
            if(S.fase!=='gioco'||s?.team!==t){ via(); P=null; continue; }
            if(P?.s!==s) { via(); P={s,da:G.time,tiro:mano?4.6+c()*1.2:5.5+c()*1.5}; }
            const gx=t.dir*12.5,d=Math.hypot(gx-s.x,s.z),campo=o.players.filter(p=>!p.isGK&&!p.excluded),verso=(x,z)=>{ const n=Math.hypot(x,z)||1; x/=n;z/=n;
              tieni('ArrowRight',x>.38);tieni('ArrowLeft',x<-.38);tieni('ArrowDown',z>.38);tieni('ArrowUp',z<-.38); };
            const libero=(p,r)=>campo.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>r),m=t.players.filter(p=>p!==s&&!p.isGK&&(gx-p.x)*t.dir<(gx-s.x)*t.dir+1.5&&(gx-p.x)*t.dir>2&&libero(p,2.2)).sort((a,b)=>Math.abs(a.z)-Math.abs(b.z))[0];
            const chiuso=campo.some(q=>(q.x-s.x)*t.dir>-.3&&Math.hypot(q.x-s.x,q.z-s.z)<2.4);
            if(P.k){ tieni('KeyK',G.time<P.k); if(G.time>P.k+.4) P.k=0; continue; }
            if(P.d){ tieni('KeyD',G.time<P.d); if(G.time>P.d+.5) P.d=0; continue; }
            if(mano&&m&&chiuso&&G.time-P.da>.5){ verso(m.x-s.x,m.z-s.z); P.d=G.time+.08; tieni('KeyD',true); continue; }
            if(d<P.tiro||mano&&G.time-S.t0>9){ verso(0,s.z>0?-1:1); P.k=G.time+(mano?.35:.15); tieni('KeyK',true); continue; }
            verso(gx-s.x,-s.z*.5); tieni('KeyS',Math.floor(G.time*8)%2===0);
          }else if(['dribbling','volo','palombella','alza','boa','contrasto','fianco','schemi','centro','emme'].includes(id)&&!A){
            const via=()=>{ for(const k of [...giu]) tieni(k,false); },B=H.ball,h=B.holder,[t,o]=H.teams,gx=t.dir*12.5,gk=o.players[0];
            if(S.fase!=='gioco'||G.state!=='play'){ via(); P=null; continue; }
            P||={da:G.time,lato:c()<.5?-1:1,a:c(),b:c(),prossimo:0};
            const verso=(x,z,soglia=.38)=>{ const n=Math.hypot(x,z)||1; x/=n;z/=n; tieni('ArrowRight',x>soglia);tieni('ArrowLeft',x<-soglia);tieni('ArrowDown',z>soglia);tieni('ArrowUp',z<-soglia); };
            const mira=z=>{ tieni('ArrowRight',false);tieni('ArrowLeft',false);tieni('ArrowDown',z>0);tieni('ArrowUp',z<0); }, contro=mano===2?-Math.sign(gk.z||P.lato):P.lato;
            const premi=(k,s)=>{ P.k=k;P.fine=G.time+s;tieni(k,true); };
            if(P.k){ if(P.mira) mira(P.mira); if(G.time>=P.fine){ tieni(P.k,false);P.k=null;P.pausa=G.time+.12; } continue; }
            if(G.time<(P.pausa||0)) continue;
            const eta=G.time-P.da;
            if(id==='dribbling'){
              // prima volta: dritto in porta, SPRINT a caso; discreta: SPRINT quando gli è vicino, da un lato a caso; pratica: da circa un metro e mezzo, dalla parte dove c'è più acqua
              if(h?.team!==t) continue;
              const q=o.players.find(p=>!p.isGK&&!S.fermi.has(p)&&!p.excluded),d=Math.hypot(gx-h.x,h.z),l=q?Math.hypot(q.x-h.x,q.z-h.z):9,avanti=q&&(q.x-h.x)*t.dir>.2,lato=mano===2?-Math.sign(q?.z||P.lato):P.lato;
              if(d<(mano?5.2:6+P.a)&&(!avanti||l>1.6||eta>6)){ mira(contro);premi('KeyK',mano?.3:.1+P.b*.5);continue; }
              const vicino=avanti&&l<[1.9,2,1.75][mano]&&l>[0,.8,1.1][mano];
              if(vicino&&mano) verso(gx-h.x,-h.z*.3+lato*Math.abs(gx-h.x)*.9); else verso(gx-h.x,-h.z*.5);
              const saltato=mano&&h.scarto?.deciso&&h.scarto.riesce&&h.scarto.t0>=S.t0;      // saltato l'uomo si nuota forte verso la porta
              if(mano===0||saltato?G.time>=P.prossimo:vicino&&G.time>=P.prossimo){ P.prossimo=G.time+(mano===0?.3+c()*.5:saltato?.2:.6);premi('KeyS',.07); }
            }else if(id==='volo'){
              if(h?.team===t&&!P.pass){ if(eta>.3+P.a*.6){ P.pass=G.time;P.chi=h;premi('KeyD',.08); } continue; }
              if(P.pass&&!P.tiro){ mira(contro); if(mano===0?G.time-P.pass>.3+P.b*1.4:B.state==='flight'&&G.time-P.pass>.15+P.b*.2){ P.tiro=1;premi('KeyK',mano===0?.1+P.b*.4:.12); } }
            }else if(id==='palombella'){
              if(h?.team!==t) continue;
              const fuori=Math.abs(gx-gk.x),d=Math.hypot(gx-h.x,h.z);
              if(mano&&h.qte?.tipo==='lob'&&(mano===1?d<7.4-P.a:fuori>1.6&&d<5.6-P.a*.5)){ via();premi('KeyL',.08);continue; }
              if(d<(mano?4.2:5+P.a*2)){ mira(contro);premi('KeyK',mano?.35:.1+P.b*.5);continue; }
              verso(gx-h.x,-h.z*.5);
            }else if(id==='alza'){
              if(h?.team!==t) continue;
              if(h.freeThrow&&eta>[.3+P.a*.9,.15+P.a*.35,.05+P.a*.15][mano]){ premi('KeyK',[.1+P.b*1.1,.1+P.b*.3,.08][mano]); P.mira=mano===1?P.lato:contro; }
            }else if(id==='boa'){
              if(h?.team!==t) continue;
              const d=St.fight.def||o.players.find(q=>!S.fermi.has(q)&&!q.isGK), libero=-Math.sign(d.z-h.z)||1;
              mira(mano===2?libero:P.lato); if(eta>(mano===0?.3+P.a*1.5:.25+P.a*.3)) premi('KeyK',mano===0?.1+P.b*.6:mano===1?.1+P.b*.3:.08);
            }else if(id==='contrasto'){
              const me=St.ctrl; if(!h||!me||h.team===t) { via();continue; }
              const og=-t.dir*12.5,dx=og-h.x,dz=-h.z,n=Math.hypot(dx,dz)||1,tx=h.x+dx/n*.9,tz=h.z+dz/n*.9;
              const d=Math.hypot(tx-me.x,tz-me.z); if(d>.2) verso(tx-me.x,tz-me.z); else via(); if(d>1.2) tieni('KeyS',Math.floor(G.time*8)%2===0); else tieni('KeyS',false);
              if(Math.hypot(h.x-me.x,h.z-me.z)<1.3&&G.time>=P.prossimo){ P.prossimo=G.time+[.35+c()*.7,.72+c()*.35,.8+c()*.08][mano]; tieni('KeyD',true);P.d=G.time+.06; } else if(G.time>(P.d||0)) tieni('KeyD',false);
            }else if(id==='fianco'){
              // prima volta: gli va addosso e tocca a caso; discreta: si mette alla sua altezza e tocca quando capita; pratica: aspetta il segnale d'oro (0,2-0,3 s per reagire)
              const me=St.ctrl; if(!me) { via();continue; }
              if(!h){ verso(B.x+B.vx*.3-me.x,B.z+B.vz*.3-me.z); continue; }
              if(h.team===t) { via();continue; }
              const lato=Math.sign(-(me.x-h.x)*h.fz+(me.z-h.z)*h.fx)||1,av=mano?.35:-.1,di=mano===2?.9:.95,tx=h.x+h.fx*av-h.fz*lato*di+h.vx*.25,tz=h.z+h.fz*av+h.fx*lato*di+h.vz*.25;
              if(mano) verso(tx-me.x,tz-me.z,.3); else verso(h.x-me.x,h.z-me.z); tieni('KeyS',Math.floor(G.time*8)%2===0);
              const oro=Fi?.momentoFianco(me,h); if(!oro) P.oro=null; else P.oro??=G.time+.22+c()*.1;
              const tocca=mano===2?P.oro&&G.time>=P.oro:mano===1?Fi?.affiancato(me,h)&&G.time>=P.prossimo:Math.hypot(h.x-me.x,h.z-me.z)<1.3&&G.time>=P.prossimo;
              if(tocca&&G.time>P.prossimo){ P.prossimo=G.time+[.3+c()*.6,.6+c()*.4,.35][mano]; tieni('KeyD',true);P.d=G.time+.06; } else if(G.time>(P.d||0)) tieni('KeyD',false);
            }else if(id==='schemi'||id==='centro'||id==='emme'){
              if(h?.team!==t){ if(mano===2&&B.target&&B.target===P.per) tieni('KeyK',false); mira(contro); continue; }
              const d=Math.hypot(gx-h.x,h.z),boa=En.centroAttacco(t);
              const tira=()=>{ mira(contro); premi('KeyK',mano===0?.1+P.b*.7:mano===1?.35:.1); };
              if(id==='centro'){
                if(h===boa){ if(B.holdTime>(mano?.2:.4+P.a*1.2)) tira(); continue; }
                // si gira la palla una volta e poi si serve il centro (prima volta: quando capita)
                if(eta>[.3+P.a*4,.4+P.b*1.5,.3][mano]&&B.holdTime>.2){ verso(boa.x-h.x,boa.z-h.z); premi('KeyD',.08); }
              }else if(id==='emme'){
                // prima volta: tira dopo un po' da dove si trova; le altre due mani chiamano il doppio centroboa, girano la palla quando sono
                // pressate e servono chi ha l'anello oro
                const vicino=q=>Math.min(...o.players.filter(d=>!d.isGK&&!d.excluded).map(d=>Math.hypot(d.x-q.x,d.z-q.z))),attesa=mano===2?.12:.45;
                if(mano===0){ if(B.holdTime>1.2+P.a*1.5) tira(); else if(B.holdTime>.5&&P.b<.5&&!P.passata){ P.passata=true;via();premi('KeyD',.08); } continue; }
                if(!P.schema&&!document.getElementById('chiamateAttacco').hidden&&eta>.3){ const n=[...document.querySelectorAll('#chiamateAttacco button')].findIndex(b=>b.dataset.chiamata==='W'&&!b.disabled); if(n>=0){ via();P.schema=G.time;premi(['KeyQ','KeyW','KeyE'][n],.08);continue; } }
                if((d<4.6||h===boa||h===t.doppio?.dentro)&&B.holdTime>(mano===2?.12:.35)){ tira(); continue; }
                if(S.libero&&B.holdTime>attesa){ via();premi('KeyD',.08);continue; }
                if(B.holdTime>(mano===2?.5:1)&&vicino(h)<1.5){ via();premi('KeyD',.08);continue; }
                if(d>5&&vicino(h)>1.6) verso(gx-h.x,-h.z); else mira(contro);
                if(eta>16) tira();
              }else{
                const chiama=Ch.etichettaChiamata(t)||'';
                if(S.schema&&B.holdTime>(mano===2?.12:.4)){ tira(); continue; }
                if(S.libero&&B.holdTime>(mano===2?.1:.4)){ via();premi('KeyD',.08);continue; }
                // «appoggia alla 2» e «servi la 3»: un tocco di PASSA senza levetta serve chi lo schema aspetta
                if(/appoggia|servi/.test(chiama)&&B.holdTime>.3){ via();premi('KeyD',.08);continue; }
                if(!P.schema&&eta>(mano===0?.5+P.a*3:.4+P.a*.6)&&!document.getElementById('chiamateAttacco').hidden){
                  const n=[...document.querySelectorAll('#chiamateAttacco button')].findIndex(b=>!b.disabled&&(mano===0||b.classList.contains('giusto')));
                  if(n>=0){ via();P.schema=G.time;premi(['KeyQ','KeyW','KeyE'][n],.08);continue; }
                }
                if(P.schema&&G.time-P.schema>7||eta>13) tira(); else if(!P.schema&&B.holdTime>2.5){ via();premi('KeyD',.08); }
              }
            }
          }else if(A?.fase==='mira'){
            // v2.29, un solo movimento: si preme, si mira mentre il braccio sale e si lascia a braccio alto (1,045 s), con l'errore della mano
            const err=[.32,.14,.06][mano],d=A.s.team.dir,st=H.arcade.stato();
            P||={x:(c()<.5?-1:1)*[.8,1.05,1.15][mano]+gauss()*err*.4,y:c()<.5?.24:.7,inizio:ora+.4+c()*.5,lascia:1.045+gauss()*err*.8};
            const verso=(x,y)=>{ const dx=x-A.mira.z*d,dy=y-A.mira.y;tieni('ArrowRight',dx>.06);tieni('ArrowLeft',dx<-.06);tieni('ArrowUp',dy>.04);tieni('ArrowDown',dy<-.04);return Math.hypot(dx,dy)<.16; };
            if(id!=='porta'){
              verso(P.x,P.y);tieni('KeyK',ora>P.inizio&&(!A.inizio||A.tenuto<P.lascia));
            }else{
              // in porta: prima volta e discreta tirano a indovinare; chi ha pratica legge il corpo (pieno a 0,825 s) in 0,2-0,35 s, sbagliando lato
              // 15 volte su 100 e altezza 20. Il tuffo: a caso, vicino al verde, nel verde
              P.reazione??=.2+c()*.15;P.sbaglia??=c()<.15;P.su??=mano===2?(A.tiratore.bersaglio.y>.45)===(c()>.2):c()<.5;
              const b=A.tiratore.bersaglio.z*d,x=mano===2?(Math.abs(b)<.35?0:Math.sign(b)*(P.sbaglia?-1:1)*1.12):P.x;
              const via=mano===2?.825+P.reazione:.3,arrivato=A.inizio&&A.tenuto>via&&verso(x,P.su?.7:.23);
              P.scatto??=mano===0?.7+c()*.8:null;P.dopo??=.06+c()*.12+(mano===1?gauss()*.12:0);
              if(st.gambe?.fase==='verde')P.verde??=A.tenuto;
              tieni('KeyK',!!A.inizio&&(mano===0?A.tenuto>P.scatto:P.verde!==undefined&&A.tenuto>P.verde+P.dopo&&(mano===1||arrivato)));
            }
          }else for(const k of [...giu]) tieni(k,false);
        }
        for(const k of [...giu]) tieni(k,false);
        prove.push({punti:G.sfida?.punti??null,secondi:Math.round(passi/60),esiti:(G.sfida?.esiti||[]).join('')});
        G.autoplay=false; document.getElementById('altreSfide').click(); await new Promise(r=>setTimeout(r,0));
      }
      return {prove,motivi};
    },{...L,volte});
    const p=r.prove.map(x=>x.punti),ord=[...p].sort((a,b)=>a-b);
    righe.push({...L,testo:`${L.id.padEnd(11)}${(L.mano===null?'computer':L.mano==='fermo'?'fermo':['prima volta','discreta','pratica'][L.mano]).padEnd(13)}media ${(p.reduce((a,b)=>a+b,0)/p.length).toFixed(1).padStart(4)}  da ${ord[0]} a ${ord.at(-1)}  [${p.join(' ')}]  ${Math.round(r.prove.reduce((a,x)=>a+x.secondi,0)/volte)} s a prova  ${JSON.stringify(r.motivi)}  (${((Date.now()-t)/1000).toFixed(0)} s)`});
    console.log(righe.at(-1).testo);
  }
}
await Promise.all([lavora(),lavora(),lavora()]);
await browser.close();await server.close();
if(errori.length){ console.log('ERRORI',[...new Set(errori)]);process.exitCode=1; }
