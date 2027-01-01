// v2.13, scivolamento di fianco per il tiro al volo (video di Ale del 26/12). Ale: «questo è un movimento che viene usato per effettuare il tiro al volo.
// Il giocatore scivola per eludere la marcatura e poi riceve e tira». Due parti. La prima, con i moduli veri del gioco senza browser: quando parte e quando
// no (prima del giro palla, contro la zona a M, con l'uomo in più, durante un altro movimento, senza un marcatore addosso, a pochi secondi dalla fine, due
// volte nella stessa azione o troppo vicine), chi lo fa, dove va, e come finisce nel gioco vero (il marcatore resta indietro, chi ha la palla lo serve, lui
// tira al volo). La seconda nel browser, sul corpo disegnato: disteso sul fianco con le anche avanti e la testa fuori, ginocchia e piedi sempre sott'acqua,
// nessuna giuntura che salta, niente dentro il marcatore, la palla mai nella testa, e il gioco identico con e senza il disegno.
// Uso: npm run scivolo-fianco (legge src: non serve la build)
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { avviaMotoreNode } from './motore-node.mjs';

// ======================================================= 1. IL GIOCO (moduli veri, senza browser) =======================================================
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7,fisso=null;window.__rnd=()=>{ if(fisso!==null)return fisso;seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296; };
const {ball:B,fight,game:G,teams,setCtrl,goalX,allPlayers}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema,numeroPosizione}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const E=await import('../src/entrate.js');
const SF=await import('../src/scivolo-fianco.js');
const ST=await import('../src/statistiche.js');
const TI=await import('../src/tiri.js');
const {update}=await import('../src/partita.js');
const {SCIVOLO_FIANCO:S}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const [att,dif]=teams,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),passo=1/60,n=(v,c=2)=>Number(v).toFixed(c);
const mediana=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:NaN;
// attacco schierato alla pari, ognuno al suo posto con il marcatore addosso («stretto» metri, dalla parte della porta), azione aperta da «eta» secondi
const POSTI={1:[2.6,0],2:[2.2,-5.5],3:[2.2,5.5],4:[5.8,-4.6],5:[5.8,4.6],6:[7.2,0]};      // [metri dalla porta, lato]: centroboa, 1, 5, 2, 4, 3
function vasca({dir=1,seme:s=1,umano=false,eta=19,difesa=2,stretto=1.15,posti=POSTI}={}){
  seme=s*7919+13;att.dir=dir;dif.dir=-dir;
  Object.assign(G,{state:'play',time:Math.max(300,G.time)+60,period:1,clock:180,shot:12,passaggi:6,after:null,penalty:null,rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,arcade:null,possTeam:att,autoplay:!umano,sfida:null,rimessaLaterale:null});
  G.possT=G.time-eta;att.human=umano;dif.human=false;fight.active=false;
  for(const t of teams){ applicaSchema(t,copiaSchema('arco'));E.resetDisposizioneTattica(t);
    Object.assign(t,{coda:[],cambio:null,prossimoControllo:Infinity,contro:null,timeouts:0,stacco:null,anticipatoDal:undefined,smarca:null,entrataAzione:null,preparaEntrata:null,blocco:null,rotazioneCentro:null,
      chiamataAttacco:null,appoggioChiesto:null,scivolo:null,scivoloNota:null,entrataDopo:G.time+30,schemaStato:{possT:G.possT,schema:t.schema,next:Infinity,entrata:0}}); }
  for(const p of allPlayers)Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,girata:null,scarto:null,mezzaRipensa:0,bloccatoSpalla:0,perno:false,pernoDa:null,oriz:0,stamina:.9,
    pressatoUntil:0,pressatoDa:null,stunUntil:0,tackleCD:9,colpi:[],freeThrow:false,turnedUntil:0,ricevutoPassaggio:false,alVolo:false,decideT:9,reazioneT:9,ricevutoT:G.time,mezzaBracciata:0,contactT:0,
    fx:p.team.dir,fz:0,vx:0,vz:0,x:-dir*(5+(p.i%4)),z:p.team===att?-9+p.i*.1:9-p.i*.1});
  setCtrl(null);dif.defPlay=difesa;
  const gx=goalX(att);
  for(const [i,[m,z]] of Object.entries(posti))Object.assign(att.players[i],{x:gx-m*dir,z:z*dir});
  Object.assign(att.players[0],{x:-gx+dir*.7,z:0});Object.assign(dif.players[0],{x:gx-dir*.7,z:0});
  for(const p of att.players)if(!p.isGK){ const d=E.difensoreEntrata(p),L=Math.hypot(gx-p.x,p.z),k=p===E.centroAttacco(att)?.9:typeof stretto==='function'?stretto(p):stretto;
    if(d)Object.assign(d,{x:p.x+(gx-p.x)/L*k,z:p.z-p.z/L*k,fx:-dir,fz:0}); }
  ST.apriAzione(att);ST.azioneAperta().t0=G.time-eta;
}
const palla=p=>{ giveBall(p);Object.assign(B,{state:'held',holder:p,x:p.x,z:p.z,holdTime:.5});p.tackleCD=9;p.act=null; };
const posizione=p=>numeroPosizione(E.postoAttacco(p));
// la squadra ci prova (il caso dice sì) per un secondo e mezzo: parte uno scivolamento?
function prova(o={},f){
  vasca(o);palla(att.players[o.palla??5]);f?.();fisso=o.caso??.01;
  for(let k=0;k<90;k++){ G.time+=passo;B.holdTime=.5;SF.aggiornaScivolo(att); }
  fisso=null;return att.scivolo;
}

// ---------- quando parte, chi lo fa, dove va ----------
for(const dir of [1,-1])for(const chi of [4,5,6]){
  const s=prova({dir,palla:chi}),h=att.players[chi],gx=goalX(att);
  assert.ok(s&&!s.fine,`dir ${dir}, palla alla posizione ${posizione(h)}: dopo il giro palla, marcato stretto, parte`);
  const p=s.p,pos=posizione(p),dg=Math.hypot(gx-s.x0,s.z0),fx=(gx-s.x0)/dg,fz=-s.z0/dg,sx=s.x-s.x0,sz=s.z-s.z0;
  assert.ok([2,3,4].includes(pos)&&p!==h&&!p.isGK&&p!==E.centroAttacco(att),`lo fa un esterno senza palla (posizione ${pos})`);
  assert.ok(Math.abs(Math.hypot(sx,sz)-S.lato)<1e-6&&Math.abs(sx*fx+sz*fz)<1e-6,`scivola di lato rispetto alla porta per ${S.lato} m (${n(Math.hypot(sx,sz))} m, verso la porta ${n(sx*fx+sz*fz,3)})`);
  const versoPalla=((h.x-s.x0)*sx+(h.z-s.z0)*sz)/(dist(h,{x:s.x0,z:s.z0})*S.lato);
  assert.ok(versoPalla>=S.versoPalla,`con le anche verso la palla (${n(versoPalla)})`);
  assert.ok(Math.abs(gx-s.x)/Math.hypot(gx-s.x,s.z)>=S.vede,'dal punto d’arrivo vede la porta');
  assert.ok(dif.players.every(q=>q.isGK||q===s.def||Math.hypot(q.x-s.x,q.z-s.z)>=S.acqua)&&att.players.every(q=>q===p||Math.hypot(q.x-s.x,q.z-s.z)>=S.compagni),'verso acqua libera, lontano da avversari e compagni');
  assert.ok(dist(s.def,{x:s.x0,z:s.z0})<=S.stretto,'il suo marcatore gli era addosso');
  assert.ok(SF.suFianco(p)&&SF.scivoloDi(p)===s&&SF.scivoloPrecede(att),'è disteso di fianco e gli altri movimenti aspettano');
  const [vx,vz]=SF.fronteFianco(p);assert.ok(Math.abs(vx*sx+vz*sz)<1e-6&&vx*(gx-p.x)>0,'il petto resta verso la porta, di traverso alla strada');
  const tg=SF.targetScivolo(p);assert.ok((tg.x-s.x0)*sx+(tg.z-s.z0)*sz>S.lato*S.lato,'punta oltre il punto d’arrivo, per non rallentare nell’ultimo metro');
}
console.log(`parte: dopo il giro palla, a un esterno marcato stretto, ${S.lato} m di lato verso la palla e l'acqua libera`);

// ---------- quando non parte ----------
{
  const no=(nome,o,f)=>assert.ok(!prova(o,f),`non parte: ${nome}`),si=(nome,o,f)=>{ const s=prova(o,f);assert.ok(s,`parte: ${nome}`);return s; };
  si('il caso buono');
  no('prima del giro palla (azione di 6 secondi)',{eta:6});
  no('contro la zona a M',{difesa:3});
  si('contro le zone 1-4, dove chi non torna resta in pressing',{difesa:1});si('contro la difesa a uomo',{difesa:0});
  no('con l’uomo in più',{},()=>Object.assign(dif.players[2],{excluded:true,exclUntil:G.time+18}));
  no('con un uomo in meno',{},()=>Object.assign(att.players[2],{excluded:true,exclUntil:G.time+18}));
  no('durante un’entrata',{},()=>{ att.entrataAzione={possT:G.possT}; });
  no('mentre si prepara un’entrata',{},()=>{ att.preparaEntrata={possT:G.possT}; });
  no('durante un blocco',{},()=>{ att.blocco={possT:G.possT}; });
  no('durante uno schema chiamato',{},()=>{ att.chiamataAttacco={possT:G.possT}; });
  no('durante un taglio',{},()=>{ att.players[4].cut={x:0,z:0}; });
  no('in controfuga',{},()=>{ att.contro={t0:G.time,fino:G.time+9,schema:'base'}; });
  no('durante uno smarcamento',{},()=>{ att.smarca={possT:G.possT,fine:false}; });
  no('durante lo stacco del centroboa',{},()=>{ att.stacco={possT:G.possT,fine:false}; });
  no('quando è chiesto un appoggio',{},()=>{ att.appoggioChiesto={possT:G.possT,fino:G.time+5}; });
  no('senza nessuno marcato stretto (marcatori a 2,2 m)',{stretto:2.2});
  no('a meno di '+S.resta+' secondi dalla fine dell’azione',{},()=>{ G.shot=S.resta-1; });
  no('con chi ha la palla pressato',{},()=>{ const h=att.players[5],d=E.difensoreEntrata(h);Object.assign(d,{x:h.x+(d.x-h.x)*.6,z:h.z+(d.z-h.z)*.6}); });
  no('con chi ha la palla che sta già passando',{},()=>{ att.players[5].act={kind:'pass',t:0,wind:.15,done:false}; });
  no('sul tiro libero',{},()=>{ att.players[5].freeThrow=true; });
  no('quando il caso dice no (un’azione su '+n(1/(1-S.voglia),0)+')',{caso:.99});
  no('a rigore o a gioco fermo',{},()=>{ G.state='stop'; });
  // le posizioni 1 e 5: ferme sui 2 metri non vedono la porta; più alte e larghe sì
  const soloAli=p=>[1,5].includes(posizione(p))?1.15:2.4;
  no('le posizioni 1 e 5 ferme sui 2 metri (da lì non vedono la porta)',{stretto:soloAli});
  { const s=si('la posizione 5 più alta, che dal punto d’arrivo vede la porta',{stretto:soloAli,posti:{...POSTI,3:[4.6,5.4],5:[5.8,1.2],6:[7.4,0]},palla:6});assert.equal(posizione(s.p),5); }
  // una volta per azione, e con una pausa fra due
  { const s=prova();assert.ok(s);s.fine='attesa';fisso=.01;for(let k=0;k<120;k++){ G.time+=passo;B.holdTime=.5;SF.aggiornaScivolo(att); }fisso=null;
    assert.ok(att.scivolo===s,'una volta sola nella stessa azione');
    const dopo=sec=>{ G.time+=sec;G.possT=G.time-19;G.shot=12;ST.apriAzione(att);ST.azioneAperta().t0=G.time-19;fisso=.01;for(let k=0;k<90;k++){ G.time+=passo;B.holdTime=.5;SF.aggiornaScivolo(att); }fisso=null;return att.scivolo!==s; };
    assert.ok(!dopo(3),`azione nuova ${n(3+1.5+2+1.5,0)} secondi dopo: ancora no (pausa ${S.pausa} s)`);assert.ok(dopo(S.pausa),'passata la pausa: sì'); }
  // la squadra di chi gioca: i compagni lo fanno da soli dopo «eta» secondi d'azione; chi è guidato no
  si('i compagni di chi gioca, dopo '+S.eta+' secondi d’azione',{umano:true,eta:S.eta+1});
  no('i compagni di chi gioca, prima',{umano:true,eta:S.eta-3});
  { const s=si('chi gioca');const scelto=s.p,t=prova({umano:true,eta:S.eta+1},()=>setCtrl(scelto));assert.ok(!t||t.p!==scelto,'chi è guidato da chi gioca non scivola da solo');setCtrl(null); }
  // chi gioca ha la palla: nessun tasto nuovo. L'anello oro va sul compagno quando si alza (non prima) e PASSA senza levetta va a lui
  { const s=si('i compagni di chi gioca',{umano:true,eta:S.eta+1}),h=B.holder,p=s.p;
    assert.equal(TI.liberatoDalloSchema(h),null,'finché è disteso lontano dal punto d’arrivo niente anello oro');
    Object.assign(p,{x:s.x,z:s.z});s.su=G.time;
    assert.ok(TI.liberatoDalloSchema(h)===p&&TI.humanPassTarget(h,0,0)===p,'quando si alza: anello oro su di lui e PASSA va a lui'); }
  console.log('non parte: prima del giro palla, contro la M, con l’uomo in più o in meno, durante entrate, blocchi, schemi, tagli, controfuga, smarcamento, stacco, senza marcatore addosso, a fine azione, due volte per azione, entro la pausa');
}

// ---------- come finisce nel gioco vero ----------
{
  const N=60;let partiti=0,serviti=0,presi=0,alVolo=0,fermi=0;const strade=[],tempi=[],velo=[],aFine=[],aPresa=[],marcati=[],quando=[],fini={};
  for(let k=0;k<N;k++){
    const dir=k%2?1:-1;vasca({dir,seme:k+1,difesa:k%4<2?2:0});palla(att.players[[5,4,6][k%3]]);for(const p of allPlayers)Object.assign(p,{decideT:1.2,reazioneT:0,tackleCD:2});
    let s=null,preso=false,tiro=false,vmax=0,lungo=0,t1=0,su=false,d0=null;window.__logTiri=[];
    for(let f=0;f<60*6;f++){
      update(passo);if(G.possTeam!==att&&B.kind!=='shot'||G.penalty||G.state!=='play'&&!tiro)break;
      if(att.scivolo&&!s){ s=att.scivolo;partiti++;d0={x:s.def.x,z:s.def.z}; }
      if(!s)continue;
      const p=s.p,gx=goalX(att);
      if(SF.suFianco(p)){
        vmax=Math.max(vmax,Math.hypot(p.vx,p.vz));lungo=Math.hypot(p.x-s.x0,p.z-s.z0);t1=G.time-s.t0;
        assert.ok(p.oriz<.5,'scivola in verticale, senza mettersi a nuotare');
        if(t1>.4)assert.ok((p.fx*(gx-p.x)-p.fz*p.z)/Math.hypot(gx-p.x,p.z)>.8,'guarda la porta mentre scivola');
        assert.ok(!att.entrataAzione&&!att.blocco&&!att.chiamataAttacco&&!att.players.some(q=>q.cut)&&!(att.smarca&&!att.smarca.fine&&att.smarca.possT===G.possT)&&!(att.stacco&&!att.stacco.fine&&att.stacco.possT===G.possT),'mentre scivola non parte nessun altro movimento');
        if(G.time<s.reagisce)fermi=Math.max(fermi,Math.hypot(s.def.x-d0.x,s.def.z-d0.z));
      } else if(!su){ su=true;aFine.push(dist(p,s.def)); }
      if(B.kind==='pass'&&B.state==='flight'&&B.target===p&&!s.visto){ s.visto=true;serviti++;assert.ok(B.tipoPassaggio==='teso'&&!B.sullAcqua,'servito alla mano, con un passaggio teso'); }
      if(s.visto&&B.holder===p&&!preso){ preso=true;presi++;s.preso=G.time;aPresa.push(dist(p,s.def));marcati.push(TI.situazioneTiro(p).marcato);quando.push(G.time-s.t0); }
      if(preso&&!tiro&&B.kind==='shot'&&B.shooter===p){ tiro=true;
        if(window.__logTiri.at(-1)?.m==='scivolamento di fianco'){ alVolo++;assert.ok(G.time-s.preso<S.tira+.6,`tira al volo subito dopo la presa (${n(G.time-s.preso)} s)`); } }
      if(s.fine&&!s.contato){ s.contato=true;fini[s.fine]=(fini[s.fine]||0)+1; }
    }
    if(s){ strade.push(lungo);tempi.push(t1);velo.push(vmax); }
  }
  console.log(`nel gioco: ${partiti} scivolamenti su ${N} azioni, ${n(mediana(strade))} m in ${n(mediana(tempi))} s (massimo ${n(Math.max(...velo))} m/s); il marcatore resta fermo ${n(S.reagisce[0]-S.reagisce[1]*.87)} s, a fine scivolamento è a ${n(mediana(aFine))} m; `+
    `serviti ${serviti}, presi ${presi} dopo ${n(mediana(quando))} s con il marcatore a ${n(mediana(aPresa))} m (marcato ${n(mediana(marcati))}), tiri al volo ${alVolo}; come finisce ${JSON.stringify(fini)}`);
  assert.ok(partiti>=N*.5,`parte in almeno metà delle azioni buone (${partiti} su ${N})`);
  assert.ok(mediana(strade)>=1&&mediana(strade)<=S.lato+.2&&mediana(tempi)>=.9&&mediana(tempi)<=S.dura,`come nel video: poco più di un metro in poco più di un secondo (${n(mediana(strade))} m in ${n(mediana(tempi))} s)`);
  assert.ok(Math.max(...velo)<1.5,`mai più veloce di una nuotata lenta (${n(Math.max(...velo))} m/s)`);
  assert.ok(fermi<.3,`il marcatore, sorpreso, resta dov’era finché non se ne accorge (${n(fermi)} m)`);
  assert.ok(mediana(aFine)>=1.4,`a fine scivolamento il marcatore è rimasto indietro (${n(mediana(aFine))} m)`);
  assert.ok(serviti>=partiti*.35&&presi>=serviti*.9,`chi ha la palla lo serve e lui la prende (${serviti} serviti, ${presi} presi su ${partiti})`);
  assert.ok(alVolo>=presi*.5,`presa la palla tira al volo (${alVolo} su ${presi})`);
}

// ---------- il tiro al volo «da scivolamento» vale solo per la ricezione che lo chiude ----------
// In una partita di prova uno scivolamento finito per un fischio dopo 0,95 s aveva dato, 3 secondi dopo, un tiro al volo «da scivolamento» alla prima palla
// ricevuta nella stessa azione: chi non è stato servito in tempo, o riceve una seconda volta, riceve come tutti gli altri.
{
  const riceve=p=>{ Object.assign(B,{state:'flight',kind:'pass',target:p,shooter:att.players[5],holder:null});giveBall(p);B.holdTime=.1; };
  const dopo=sec=>{ for(let k=0;k<sec*60;k++){ G.time+=passo;B.holdTime=.5;SF.aggiornaScivolo(att); } };
  { const s=prova(),p=s.p;riceve(p);SF.aggiornaScivolo(att);
    assert.ok(s.fine==='presa'&&SF.daScivolo(p),`servito mentre scivola: la presa chiude lo scivolamento e può tirare al volo (${s.fine})`);
    G.time+=.2;riceve(att.players[5]);G.time+=.2;riceve(p);SF.aggiornaScivolo(att);
    assert.ok(!SF.daScivolo(p),'se nella stessa azione la riceve una seconda volta non è più «da scivolamento»'); }
  { const s=prova(),p=s.p;dopo(S.dura+S.aspetta+.5);
    assert.equal(s.fine,'attesa','non servito in tempo: lo scivolamento finisce');
    riceve(p);SF.aggiornaScivolo(att);assert.ok(!SF.daScivolo(p),'chi non è stato servito in tempo e riceve dopo non tira «da scivolamento»'); }
  { const s=prova(),p=s.p,h=B.holder;h.freeThrow=true;dopo(.1);
    assert.equal(s.fine,'fischio','con un fischio lo scivolamento finisce');
    h.freeThrow=false;G.time+=.3;riceve(p);SF.aggiornaScivolo(att);assert.ok(!SF.daScivolo(p),'dopo un fischio la palla ricevuta non è «da scivolamento»'); }
  console.log('da scivolamento: solo la ricezione che lo chiude; non dopo un’attesa a vuoto, un fischio o una seconda ricezione');
}
assert.ok(Object.isFrozen(S));
console.log('OK IL GIOCO');

// ======================================================= 2. IL DISEGNO (browser, Chromium senza GPU) =======================================================
// Una scena sola: il 4 scivola di «lato» (+1 alla sua destra) con il marcatore davanti, il compagno con la palla dalla parte in cui va lo serve, lui prende e
// tira al volo. Il gioco avanza con update, il disegno con render, come nel ciclo vero (SPEED 1,1); si leggono le ossa del modello a ogni fotogramma.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],porta=+(process.argv.find(a=>a.startsWith('--porta='))?.slice(8)||0);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:!!porta,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  // una pagina nuova per ogni elenco: il primo caso di due pagine parte dallo stesso stato, fino all'ultima cifra
  const pagina=async elenco=>{
    const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
    await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__seme=v=>{seed=v;};
      window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;}; });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
    const r=await page.evaluate(async elenco=>{
      const H=window.__pallanuoto,G=H.game,B=H.ball,[A,D]=H.teams;H.renderer.render=()=>{};
      const {render}=await import('/src/grafica/render.js'),{update}=await import('/src/partita.js'),{SCIVOLO_FIANCO:S}=await import('/src/taratura.js');
      const SF=await import('/src/scivolo-fianco.js'),ST=await import('/src/statistiche.js'),TI=await import('/src/tiri.js');
      const V3=H.allPlayers[0].mesh.g.position.constructor,Q4=H.allPlayers[0].mesh.g.quaternion.constructor,w=o=>o.getWorldPosition(new V3());
      const ossa=p=>{ p.mesh.g.updateWorldMatrix(true,true);const O=p.mesh.corpo.ossa,r={};for(const k in O){ const v=w(O[k]);r[k]=[+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4)]; } return r; };
      function prova(o){
        window.__seme(21);window.__logTiri=[];
        const dir=o.dir||1,gx=12.5*dir,fps=o.fps||60,c=A.players[3],q=D.players[3],m=A.players[2],scena=new Set([D.players[0],c,m]);
        A.dir=dir;D.dir=-dir;H.__setCtrl(null);H.replay.interrompiReplay();H.fight.active=false;
        Object.assign(G,{state:'play',time:G.time+60,period:1,clock:200,shot:20,after:null,penalty:null,possTeam:A,autoplay:true,sfida:null,fermoFallo:null,rimessaLaterale:null});G.possT=G.time-20;
        for(const t of H.teams){ t.human=false;Object.assign(t,{contro:null,stacco:null,smarca:null,entrataAzione:null,preparaEntrata:null,blocco:null,scivolo:null,scivoloNota:null,chiamataAttacco:null});
          let i=0;for(const p of t.players){ Object.assign(p,{x:-dir*(4+(i%6)*1.4),z:t===A?8.6:-8.6,fx:t.dir,fz:0,vx:0,vz:0,act:null,cut:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,contactT:0,excluded:false,uscendo:false,
            freeThrow:false,voloPronto:false,stamina:1,stunUntil:0,fakeUntil:0,girata:null,scarto:null,J:null,palmi:null,giuntiVista:null,bracciaVista:null,spina:null,pesca:null,fintaPronto:0,fiancoV:null,ricevutoT:-9,pressatoUntil:0,tackleCD:9,colpi:[],target:null});i++; } }
        // in acqua solo chi serve: gli altri restano lontani, a bordo vasca
        const via=()=>{ let i=0;for(const p of H.allPlayers)if(!scena.has(p)){ p.x=-dir*(4+(i%6)*1.4);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;p.cut=null;i++; } };
        c.mano=o.mano==='S'?'S':'D';
        Object.assign(c,{x:gx-dir*7,z:.3*dir});Object.assign(m,{x:gx-dir*6.4,z:o.lato*dir*4.6+.3*dir});Object.assign(D.players[0],{x:gx-dir*.7,z:0,fx:-dir});
        if(!o.senzaMarcatore){ scena.add(q);Object.assign(q,{x:gx-dir*5.9,z:.25*dir,fx:-dir,fz:0}); }
        H.regole.giveBall(m);B.holdTime=.5;ST.apriAzione(A);ST.azioneAperta().t0=G.time-20;
        const dt=1.1/fps,serie=[],gioco=[];let t0=null,presa=-1,tiro=-1;
        // senzaDisegno: il gioco è lo stesso, ma mentre si disegna lo scivolamento non c'è
        const passo=()=>{ const n=Math.max(1,Math.ceil(dt/1.1/.02));for(let i=0;i<n;i++)update(dt/n);H.replay.interrompiReplay();
          const tiene=A.scivolo;if(o.senzaDisegno){ A.scivolo=null;c.fiancoV=null; }
          render(dt,G.time*1000);if(o.senzaDisegno)A.scivolo=tiene; };
        const fermi=[c,m,...(o.senzaMarcatore?[]:[q])].map(p=>[p,p.x,p.z,p.fx,p.fz]);
        for(let f=0;f<fps/2;f++){ via();for(const [p,x,z,fx,fz] of fermi)Object.assign(p,{x,z,fx,fz,vx:0,vz:0,oriz:0});G.shot=20;G.clock=200;B.holdTime=.5;m.act=null;A.scivoloNota={possT:G.possT,vuole:false,fino:0,poi:0};passo(); }      // fermi, dritti, in attesa
        for(let f=0;f<fps*3.2;f++){
          if(f===0){ const fx=dir,fz=0,lato=o.lato,x=c.x-fz*lato*S.lato,z=c.z+fx*lato*S.lato;t0=G.time;
            A.scivolo={p:c,def:o.senzaMarcatore?D.players[0]:q,x,z,lato,fx,fz,x0:c.x,z0:c.z,t0:G.time,su:G.time+S.dura,possT:G.possT,fine:false,reagisce:G.time+.65}; }
          via();G.shot=20;G.clock=200;if(G.state!=='play')G.state='play';
          if(o.presto&&f===o.presto&&B.holder===m){ m.act=null;TI.doPass(m,c); }      // chi gioca può servirlo quando vuole, anche mentre è ancora disteso
          passo();
          if(presa<0&&B.holder===c)presa=f;
          if(tiro<0&&B.kind==='shot'&&B.shooter===c)tiro=f;
          gioco.push([c.x,c.z,c.fx,c.fz,c.oriz||0,q.x,q.z,m.x,m.z,B.x,B.y,B.z,B.state==='held'?1:0,...(c.ballW||[0,0,0])]);
          const V=c.fiancoV,qt=c.mesh.corpo.ossa.testa.getWorldQuaternion(new Q4()),su=new V3(0,1,0).applyQuaternion(qt),qp=c.mesh.corpo.ossa.collo.parent.getWorldQuaternion(new Q4());
          serie.push({w:V?V.w:0,disteso:SF.suFianco(c),x:c.x,z:c.z,o:ossa(c),m:o.senzaMarcatore?null:ossa(q),palla:[H.ball3d.position.x,H.ball3d.position.y,H.ball3d.position.z],
            volo:B.state==='flight'&&B.target===c,atto:c.act?.kind||'',dritta:su.y,testaGiro:c.testaGiro||0,collo:qt.angleTo(qp)});
        }
        return {o,serie:o.senzaDisegno?[]:serie,gioco,presa,tiro,motivo:window.__logTiri.at(-1)?.m||'',fine:A.scivolo?.fine||'',resta:!!c.fiancoV};
      }
      return elenco.map(prova);
    },elenco);
    await page.close();return r;
  };
  const casi=[{lato:1,mano:'D'},{lato:-1,mano:'D'},{lato:1,mano:'S'},{lato:-1,mano:'S'},{lato:1,mano:'D',dir:-1},{lato:-1,mano:'D',fps:30},{lato:1,mano:'D',senzaMarcatore:true}];
  const r=await pagina(casi),senza=await pagina([{...casi[0],senzaDisegno:true}]),presto=await pagina([{lato:1,mano:'D',senzaMarcatore:true,presto:40},{lato:-1,mano:'S',presto:30}]);
  assert.deepEqual(errori,[]);
  const meno=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],lungo=a=>Math.hypot(a[0],a[1],a[2]),gradi=(a,b)=>Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(lungo(a)*lungo(b)||1))))*180/Math.PI;
  const TRONCO=['bacino','collo','testa','bracS','bracD'],GIU=[0,-1,0],righe=[],SOGLIA_COLPO=1.9;
  // (revisione) distanza di un punto da un tratto, e il punto che prolunga a-b oltre b di k volte
  const tratto=(H,A,B)=>{ const d=meno(B,A),t=Math.max(0,Math.min(1,((H[0]-A[0])*d[0]+(H[1]-A[1])*d[1]+(H[2]-A[2])*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1)));return lungo(meno(H,[A[0]+d[0]*t,A[1]+d[1]*t,A[2]+d[2]*t])); };
  const oltre=(a,b,k)=>[b[0]+(b[0]-a[0])*k,b[1]+(b[1]-a[1])*k,b[2]+(b[2]-a[2])*k];
  for(const e of r){
    const o=e.o,Z=e.serie,fps=o.fps||60,dir=o.dir||1,lato=o.lato,verso=dir*lato,sop=lato>0?'D':'S',sot=lato>0?'S':'D',mano=o.mano==='S'?'manoS':'manoD';
    const nome=`${lato>0?'a destra':'a sinistra'}, ${o.mano==='S'?'mancino':'destro'}${dir<0?', verso l’altra porta':''}${o.fps?`, ${o.fps} fotogrammi al secondo`:''}${o.senzaMarcatore?', senza marcatore':''}`;
    // --- continua nel gesto che c'era: prende e tira al volo
    assert.ok(e.presa>0&&e.fine==='presa',`${nome}: servito, la prende (${e.presa}, ${e.fine})`);
    assert.ok(e.tiro>e.presa&&e.motivo==='scivolamento di fianco'&&(e.tiro-e.presa)/fps*1.1<.5,`${nome}: tira al volo (${e.motivo||'nessun tiro'}, ${n((e.tiro-e.presa)/fps*1.1)} s dopo la presa)`);
    const su=Z.findIndex(z=>!z.disteso),volo=Z.findIndex(z=>z.volo),atto=Z.findIndex(z=>z.atto==='shot'),alla=Z[e.presa],pieno=Z.filter(z=>z.disteso&&z.w>=1);
    assert.ok(su>0&&volo>su&&e.presa>volo&&atto>e.presa&&atto-e.presa<=fps*.1+1,`${nome}: prima si alza, poi parte il passaggio, poi la presa e subito il tiro (${su}, ${volo}, ${e.presa}, ${atto})`);
    assert.ok(alla.w===0&&!e.resta,`${nome}: alla presa il corpo è già dritto e alla fine del disegno non resta niente (${n(alla.w)}, ${e.resta})`);
    // --- disteso sul fianco come nel video: anche e gambe avanti, testa indietro, dritta e fuori, la spalla dalla parte in cui va di sopra
    assert.ok(pieno.length>=fps*.5,`${nome}: resta disteso (${pieno.length} fotogrammi)`);
    const tra=(f,a,b,cosa)=>{ const v=pieno.map(f),lo=Math.min(...v),hi=Math.max(...v);assert.ok(lo>=a&&hi<=b,`${nome}: ${cosa} (${n(lo)}…${n(hi)}, deve stare fra ${a} e ${b})`);return (lo+hi)/2; };
    const coscia=(z,l)=>meno(z.o['gamba'+l],z.o['coscia'+l]),gamba=(z,l)=>meno(z.o['piede'+l],z.o['gamba'+l]);
    const busto=tra(z=>gradi(meno(z.o.collo,z.o.bacino),[0,1,0]),55,75,'busto coricato, gradi dalla verticale');
    const anche=tra(z=>(z.o.bacino[2]-z.o.testa[2])*verso,.3,.6,'anche avanti alla testa verso dove va, metri');
    tra(z=>z.o['brac'+sop][1]-z.o['brac'+sot][1],.25,.55,'la spalla dalla parte in cui va è quella di sopra, metri');
    tra(z=>90-gradi(coscia(z,sop),GIU),5,25,'la gamba di sopra è lunga, poco sotto l’orizzontale, gradi');
    tra(z=>coscia(z,sop)[2]*verso/lungo(coscia(z,sop)),.85,1,'la gamba di sopra punta dove va');
    tra(z=>gradi(coscia(z,sop),gamba(z,sop)),0,20,'ginocchio di sopra quasi disteso, gradi');
    tra(z=>gradi(coscia(z,sot),gamba(z,sot)),15,120,'ginocchio di sotto sempre piegato, mai al contrario, gradi');
    tra(z=>gradi(coscia(z,sop),coscia(z,sot)),20,45,'cosce aperte a forbice, mai una spaccata, gradi');
    tra(z=>z.o['mano'+sot][1],-.4,-.08,'la mano di sotto è sott’acqua');
    tra(z=>(z.o['brac'+sot][2]-z.o['mano'+sot][2])*verso,.35,.6,'il braccio di sotto è disteso dalla parte da cui viene, metri');
    tra(z=>z.o['mano'+sop][1]-z.o.testa[1],-.3,.02,'la mano di sopra resta sotto il mento, niente davanti al viso');
    tra(z=>z.o['avam'+sop][1],-.4,0,'il gomito di sopra è sott’acqua');
    tra(z=>z.testaGiro*-lato,.5,1.2,'la testa è girata verso la palla, rad');
    // --- dall'inizio alla presa: ginocchia e piedi sotto il pelo dell'acqua, testa fuori e dritta
    const prima=Z.slice(0,e.presa+1),massimo=(k)=>Math.max(...prima.map(z=>z.o[k][1]));
    for(const l of ['D','S'])assert.ok(massimo('gamba'+l)<-.25&&massimo('piede'+l)<-.35&&massimo('punta'+l)<-.35,`${nome}: ginocchio, caviglia e punta ${l} sempre sott’acqua (${n(massimo('gamba'+l))}, ${n(massimo('piede'+l))}, ${n(massimo('punta'+l))} m)`);
    const testaGiu=Math.min(...prima.map(z=>z.o.testa[1])),storta=Math.max(...prima.map(z=>Math.acos(Math.min(1,z.dritta))*180/Math.PI));
    assert.ok(testaGiu>-.06&&storta<8,`${nome}: la testa resta fuori e dritta (${n(testaGiu)} m, ${n(storta,1)}°)`);
    // --- nessun saltello: velocità delle giunture rispetto al corpo, in metri al secondo vero
    const corre=(da,a,ossa)=>{ let v=0;for(let i=Math.max(1,da);i<a;i++)for(const k of ossa){ const p=Z[i-1],q=Z[i];v=Math.max(v,lungo(meno([q.o[k][0]-q.x,q.o[k][1],q.o[k][2]-q.z],[p.o[k][0]-p.x,p.o[k][1],p.o[k][2]-p.z]))*fps); } return v; };
    const ARTI=Object.keys(Z[0].o).filter(k=>!TRONCO.includes(k)),tronco=corre(0,volo,TRONCO),sale=corre(volo,e.presa+1,TRONCO),arti=corre(0,e.presa+1,ARTI);
    assert.ok(tronco<2.6,`${nome}: il busto si corica e si rialza piano (${n(tronco,1)} m/s)`);
    assert.ok(sale<4.6,`${nome}: con la palla in volo sale alla presa senza saltelli (${n(sale,1)} m/s)`);
    assert.ok(arti<13,`${nome}: braccia e gambe senza scatti fino alla presa (${n(arti,1)} m/s)`);
    // con la palla in volo testa e bacino non cambiano velocità di colpo: prima della revisione, nel fotogramma in cui partiva il passaggio, erano 2,3-2,8 m/s
    // di cambio (la salita alla presa partiva a velocità piena); ora 0,8-1,6, e 0,7 sono dell'attesa al volo che c'era già (npm run fluido conta da 1 m/s)
    const rel=(i,k)=>[Z[i].o[k][0]-Z[i].x,Z[i].o[k][1],Z[i].o[k][2]-Z[i].z],vel=(i,k)=>meno(rel(i,k),rel(i-1,k)).map(v=>v*fps);
    let colpo=0,doveColpo=0;for(let i=volo;i<e.presa;i++)for(const k of ['testa','bacino']){ const v=lungo(meno(vel(i,k),vel(i-1,k)));if(v>colpo){ colpo=v;doveColpo=i-volo; } }
    assert.ok(colpo<SOGLIA_COLPO,`${nome}: con la palla in volo testa e bacino salgono senza colpi (${n(colpo,1)} m/s di cambio in un fotogramma, ${doveColpo} fotogrammi dopo il via)`);
    // --- niente dentro il marcatore, la palla mai nella testa, la mano sulla palla
    let vicino=9;if(!o.senzaMarcatore)for(const z of prima)for(const k in z.o)for(const j in z.m)vicino=Math.min(vicino,lungo(meno(z.o[k],z.m[j])));
    assert.ok(vicino>.15,`${nome}: nessuna giuntura dentro il marcatore (${n(vicino)} m)`);
    // (revisione) la mano di sopra, dal polso alle dita, non tocca le braccia di chi lo marca: mentre si distendeva gli passava sopra il braccio teso, a 4-7 cm
    // fra gli assi (le superfici si toccavano); ora si scansa (scansaMarcatore) e resta ad almeno 8
    let scansa=9;if(!o.senzaMarcatore)for(const z of prima){ const w=z.o['mano'+sop],dita=oltre(z.o['avam'+sop],w,.8);
      for(const l of ['D','S']){ const A=z.m['brac'+l],B=z.m['avam'+l],C=z.m['mano'+l],D=oltre(B,C,.8);
        for(let t=0;t<=1;t+=.25){ const H=[0,1,2].map(i=>w[i]+(dita[i]-w[i])*t);scansa=Math.min(scansa,tratto(H,A,B),tratto(H,B,C),tratto(H,C,D)); } } }
    // v2.92: chi lo marca è disteso più piatto e le sue braccia sono 4 mm più vicine: nel caso più stretto 7,3 cm (prima 7,7, e il limite era 7,5); gli altri da 10,8 a 28,7
    assert.ok(scansa>.07,`${nome}: la mano di sopra non tocca le braccia di chi lo marca (${n(scansa,3)} m fra gli assi)`);
    // (revisione) la testa, dritta e girata verso la palla sopra un busto coricato, non gira rispetto al petto oltre il possibile (1,3 rad, il limite dello
    // scivolamento indietro): dall'inizio alla presa
    const collo=Math.max(...prima.map(z=>z.collo));
    assert.ok(collo<1.3,`${nome}: la testa non è girata oltre il possibile rispetto al petto (${n(collo)} rad)`);
    const faccia=Math.min(...Z.slice(0,e.tiro).map(z=>lungo(meno(z.palla,z.o.testa)))),inMano=i=>lungo(meno(Z[i].palla,Z[i].o[mano]));
    assert.ok(faccia>.3,`${nome}: la palla non entra nella testa (${n(faccia)} m)`);
    assert.ok(inMano(e.presa)<.45&&inMano(e.presa+Math.round(fps*.1))<.17,`${nome}: la mano arriva sulla palla (${n(inMano(e.presa))} m alla presa, ${n(inMano(e.presa+Math.round(fps*.1)))} dopo 0,1 s)`);
    assert.ok(alla.o.testa[1]>.33,`${nome}: la prende alto sull’acqua (testa a ${n(alla.o.testa[1])} m)`);
    righe.push(`${nome}: busto ${n(busto,0)}°, anche ${n(anche)} m avanti, busto ${n(tronco,1)} e ${n(sale,1)} m/s (colpo ${n(colpo,1)} al ${doveColpo}), arti ${n(arti,1)} m/s, marcatore a ${o.senzaMarcatore?'-':n(vicino)} m (mano di sopra-sue braccia ${o.senzaMarcatore?'-':n(scansa,3)}), collo ${n(collo)} rad, palla-testa ${n(faccia)} m, testa alla presa ${n(alla.o.testa[1])} m`);
  }
  // --- servito presto, mentre è ancora disteso: si alza con la palla in volo, la prende e dopo la presa non ricade (prima della revisione la testa scendeva
  // di 16 cm in tre fotogrammi e poi risaliva per il tiro)
  { const e=presto[0],Z=e.serie,volo=Z.findIndex(z=>z.volo);
    assert.ok(Z[volo].disteso||Z[volo-1].disteso,'servito presto: il passaggio parte mentre è ancora disteso');
    assert.ok(e.presa>volo&&e.fine==='presa'&&e.tiro>e.presa&&e.motivo==='scivolamento di fianco',`servito presto: la prende e tira al volo (${e.presa}, ${e.fine}, ${e.motivo||'nessun tiro'})`);
    const alla=Z[e.presa].o.testa[1],giu=Math.min(...Z.slice(e.presa,e.presa+8).map(z=>z.o.testa[1]));
    assert.ok(alla>.33&&alla-giu<.08,`servito presto: la prende alto e dopo la presa non ricade (testa a ${n(alla)} m, poi al minimo ${n(giu)})`);
    for(const l of ['D','S'])assert.ok(Math.max(...Z.slice(0,e.presa+1).map(z=>Math.max(z.o['gamba'+l][1],z.o['piede'+l][1])))<-.2,`servito presto: ginocchio e piede ${l} sott’acqua`);
    // (revisione) con la palla in volo le braccia lasciano la posa del fianco prima del busto: la mano restava tirata sotto il mento ed era a 37 cm dalla
    // palla alla presa (ora 20)
    const mano=lungo(meno(Z[e.presa].palla,Z[e.presa].o.manoD));
    assert.ok(mano<.3,`servito presto: la mano arriva sulla palla (${n(mano)} m alla presa)`);
    righe.push(`servito presto (dopo ${n(40/60*1.1)} s): presa al fotogramma ${e.presa}, testa a ${n(alla)} m, dopo la presa scende al massimo di ${n(alla-giu)} m, mano a ${n(mano)} m dalla palla`); }
  // (revisione) servito ancora prima (0,55 s), mancino, a sinistra, con il marcatore: la mano era a 64 cm dalla palla alla presa e la palla, andando alla mano,
  // gli passava davanti al viso (a 30 cm dal centro della testa, all'altezza degli occhi)
  { const e=presto[1],Z=e.serie,volo=Z.findIndex(z=>z.volo);
    assert.ok(volo>0&&Z[volo-1].disteso&&e.presa>volo&&e.fine==='presa'&&e.tiro>e.presa&&e.motivo==='scivolamento di fianco',`servito prestissimo: la prende e tira al volo (${volo}, ${e.presa}, ${e.fine}, ${e.motivo||'nessun tiro'})`);
    const mano=lungo(meno(Z[e.presa].palla,Z[e.presa].o.manoS)),viso=Math.min(...Z.slice(e.presa,e.tiro).map(z=>lungo(meno(z.palla,z.o.testa))));
    assert.ok(mano<.4&&viso>.38,`servito prestissimo: la mano arriva sulla palla e la palla non gli passa davanti al viso (mano a ${n(mano)} m alla presa, palla a ${n(viso)} m dalla testa)`);
    righe.push(`servito prestissimo (dopo ${n(30/60*1.1)} s, mancino, a sinistra): presa al fotogramma ${e.presa}, mano a ${n(mano)} m dalla palla, palla mai a meno di ${n(viso)} m dalla testa`); }
  // --- solo disegno: la stessa scena con e senza il corpo disteso dà lo stesso gioco fino all'ultima cifra (posizioni, fronte, assetto, palla, p.ballW)
  assert.equal(senza[0].gioco.length,r[0].gioco.length);
  assert.deepEqual(senza[0].gioco,r[0].gioco,'il disegno non cambia il gioco');
  assert.ok(senza[0].presa===r[0].presa&&senza[0].tiro===r[0].tiro,`presa e tiro negli stessi fotogrammi (${senza[0].presa} ${r[0].presa}, ${senza[0].tiro} ${r[0].tiro})`);
  console.log(righe.join('\n'));
  console.log('OK IL DISEGNO');
}finally{ await browser.close();await server.close(); }
console.log('OK scivolo-fianco v2.13');
process.exit(0);
