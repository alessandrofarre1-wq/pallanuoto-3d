import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {registerHooks} from 'node:module';
import {avviaMotoreNode} from './motore-node.mjs';

const opzione=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3);
const prima=opzione('sorgenti');
const src=new URL('../src/',import.meta.url),input=new URL('input.js',src);
avviaMotoreNode(prima?Object.fromEntries(['controllo.js','fisica.js','partita.js'].map(n=>[n,path.join(prima,n)])):{});
// I tasti del telefono passano da input.js, dalla rotazione della telecamera e da pollInput.
// Solo finestre, vibrazione e disegno sono periferiche sostituite in Node.
const periferiche=new Set(['./grafica/scena.js','./hud.js','./menu.js','./cronaca.js']);
const ui='data:text/javascript,'+encodeURIComponent('export const camera={matrixWorld:{elements:[1,0,0]}},renderer={domElement:globalThis.campo},$=()=>globalThis.bottone,apriSchemi=()=>{},annuncia=()=>{},apriTatticaInCampo=()=>{},togglePause=()=>{},apriRegistro=()=>{},chiudiRegistro=()=>{},registroAperto=()=>false;');
registerHooks({
  resolve(s,c,next){return c.parentURL===input.href&&periferiche.has(s)?{url:ui,shortCircuit:true}:next(s,c);},
  load(url,c,next){return url===input.href?{format:'module',shortCircuit:true,source:fs.readFileSync(input,'utf8')}:next(url,c);},
});
globalThis.window=globalThis;
window.__rnd=()=>.79;
globalThis.addEventListener=()=>{};
const classe={contains:()=>false,add(){},remove(){}};
globalThis.innerWidth=844;globalThis.campo={};
globalThis.bottone={addEventListener(){},offsetWidth:100,offsetHeight:100,style:{},classList:classe};
globalThis.document=new EventTarget();
function pulsante(nome){
  const b=new EventTarget();
  return Object.assign(b,{dataset:{b:nome},classList:{...classe,toggle(){}}});
}
const sprint=pulsante('sprint'),contrasta=pulsante('pass');
Object.assign(document,{querySelectorAll:q=>q==='.tb'?[sprint,contrasta]:[],body:{classList:classe}});
function dito(tipo,x,z){
  const e=new Event(tipo,{cancelable:true});
  e.changedTouches=[{identifier:1,target:globalThis.campo,clientX:150+x*56,clientY:180+z*56}];
  document.dispatchEvent(e);
}
const S=await import('../src/stato.js');
const I=await import('../src/input.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {resetDisposizioneTattica}=await import('../src/entrate.js');
const {azzeraStatistiche,stat}=await import('../src/statistiche.js');
const {giveBall}=await import('../src/regole.js');
const {update}=await import('../src/partita.js');
const dt=1/60;
// Passa --salva=... per le traiettorie; --sorgenti=... carica i vecchi controllo/fisica/partita sugli stessi input.
function metti(p,x,z){
  Object.assign(p,{x,z,vx:0,vz:0,lagX:x,lagZ:z,fx:p.team.dir,fz:0});
}
function prova(dir,lato,caso,conPalla){
  applicaSquadre('ITA','CRO');azzeraStatistiche();S.fight.active=false;I.resetInput();
  const [dif,att]=S.teams;
  Object.assign(S.game,{state:'play',time:100,period:2,clock:110,shot:27,possT:95,after:null,scattando:false,
    autoplay:false,rigoriFinali:null,penalty:null,cambiLiberi:false,fermoFallo:null,rimessaLaterale:null,rigoreDifferito:null});
  for(const t of S.teams){
    t.dir=t===dif?dir:-dir;applicaSchema(t,copiaSchema('arco'));resetDisposizioneTattica(t);
    Object.assign(t,{human:t===dif,defPlay:2,prossimoControllo:Infinity,coda:[],cambio:null,score:0,contro:null,vuoleTimeout:false});
    for(const q of t.players){
      metti(q,q.isGK?S.ownGoalX(t)+.55*t.dir:(2+q.i*.9)*dir,(-8+q.i*2.35)*(t===dif?1:-1));
      Object.assign(q,{excluded:false,uscendo:false,cut:null,act:null,charging:false,stamina:1,oriz:0,contactT:0,
        freeThrow:false,stunUntil:0,sfondaT:0,decideT:99,pressatoUntil:0,tackleCD:0,colpi:[],turnedUntil:0,rientro:null,scivolaAI:false});
    }
  }
  const nuoto=caso==='nuotoSprint'||caso==='nuotoNormale';
  const p=dif.players[5],a=att.players[5],gk=att.players[0],x=(nuoto?.5:-5.4)*dir;
  metti(a,x,lato*(caso==='bordo'?8.55:.2));metti(gk,S.ownGoalX(att)+.55*att.dir,0);
  const ang=caso==='fianco'||nuoto?.72:0;
  metti(p,a.x+.82*Math.cos(ang)*dir,a.z+.82*Math.sin(ang)*lato);
  if(caso==='chiusa'){
    // Due avversari affiancati chiudono i due lati del corpo centrale.
    for(const [q,offset] of [[att.players[2],.80],[att.players[3],-.80]]){
      metti(q,p.x,p.z+offset);q.stunUntil=110;
    }
  }
  const h=conPalla?a:att.players[6];
  if(nuoto){S.game.possTeam=dif;S.ball.lastTeam=dif;S.ball.state='free';}
  giveBall(h);
  Object.assign(S.ball,{x:h.x,z:h.z,holder:h,state:'held',holdTime:.45,inRete:false,afterShot:false,kind:null});
  S.setCtrl(p);
  // Isola due secondi di marcatura dalla scelta del tiro. Nei casi statici l’avversario si sposta lentamente;
  // nei casi in nuoto riceve un rilancio o taglia nella corsia libera e conserva la sua velocità reale.
  h.fintaPronto=110;
  a.stunUntil=nuoto?0:110;
  p.fintaPronto=0;
  if(nuoto){
    a.oriz=1;a.fx=-dir;a.fz=0;a.vx=-dir*1.35;
    p.oriz=1;p.fx=-dir;p.fz=0;p.vx=-dir*1.35;
    if(!conPalla)a.cut={x:-10*dir,z:a.z,phase:0,t0:S.game.time};
  }
  const frame=[],r={caso,dir,lato,portaX:S.ownGoalX(dif),conPalla,frame,recupero:null,contattoMin:10,maxPasso:0,contatto:0};
  const ingresso=caso==='laterale'?[0,lato]:['ferma','contrasto'].includes(caso)?[0,0]:[-dir,caso==='bordo'?-.12*lato:0];
  const modulo=Math.hypot(...ingresso)||1;dito('touchstart',0,0);dito('touchmove',ingresso[0]/modulo,ingresso[1]/modulo);
  const distanza=()=>Math.hypot(p.x-a.x,p.z-a.z);
  function rileva(t){
    const g=S.ownGoalX(dif),lx=g-a.x,lz=-a.z,L=Math.hypot(lx,lz);
    const vantaggio=((p.x-a.x)*lx+(p.z-a.z)*lz)/L;
    if(t&&r.recupero===null&&vantaggio>=.15&&distanza()<1.45)r.recupero=t;
    if(t&&distanza()<=.84)r.contatto+=dt;
    r.contattoMin=Math.min(r.contattoMin,distanza());
    const campione={t,d:[p.x,p.z],a:[a.x,a.z],input:[I.inp.x,I.inp.z],sprint:!!I.inp.sprint,vantaggio};
    if(caso==='ferma')campione.compagni=dif.players.filter(d=>d!==p).map(d=>[d.x,d.z]);
    frame.push(campione);
  }
  rileva(0);
  for(let i=1;i<=120;i++){
    const x0=p.x,z0=p.z;
    if(caso==='nuotoSprint'){
      if(i%14===1)sprint.dispatchEvent(new Event('touchstart',{cancelable:true}));
      if(i%14===2)sprint.dispatchEvent(new Event('touchend',{cancelable:true}));
    }
    if(caso==='contrasto'){
      if([1,22,44].includes(i))contrasta.dispatchEvent(new Event('touchstart',{cancelable:true}));
      if([2,23,45].includes(i))contrasta.dispatchEvent(new Event('touchend',{cancelable:true}));
    }
    if(caso==='rilascio'&&i===25)dito('touchend',0,0);
    update(dt);
    if(caso==='contrasto'&&S.game.state==='stop'){r.fischio=i*dt;break;}
    assert.ok(S.ctrl===p,'controllo '+S.ctrl?.name+' anziché '+p.name+' in '+caso+' a '+i);assert.equal(S.game.state,'play',caso+' '+i);
    assert.ok(S.ball.holder===h,'possesso '+S.ball.holder?.name+' anziché '+h.name+' in '+caso+' a '+i);
    r.maxPasso=Math.max(r.maxPasso,Math.hypot(p.x-x0,p.z-z0));
    rileva(i*dt);
  }
  if(caso==='contrasto')contrasta.dispatchEvent(new Event('touchend',{cancelable:true}));
  r.falli=stat.squadre.reduce((n,t)=>n+t.falli+t.espulsioni+t.rigori,0);
  return r;
}
const scene=[];
for(const dir of [1,-1])for(const lato of [-1,1])for(const conPalla of [true,false]){
  for(const caso of ['dietro','fianco','bordo','chiusa','nuotoSprint','nuotoNormale','ferma','laterale','rilascio'])scene.push(prova(dir,lato,caso,conPalla));
}
for(const dir of [1,-1])scene.push(prova(dir,1,'contrasto',true));
if(opzione('salva'))fs.writeFileSync(opzione('salva'),JSON.stringify({scene}));
const distanza=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(const r of scene){
  const f=r.frame,start=f[0],fine=f.at(-1),chi=r.caso+' '+r.dir+'/'+r.lato+' palla='+r.conPalla;
  if(r.caso==='contrasto'){
    assert(r.fischio>=44*dt&&r.falli>0,chi+' il terzo contrasto volontario resta fallo');
    continue;
  }
  assert.equal(r.falli,0,chi+' guidare la levetta non commette fallo');
  assert(r.contattoMin>.74&&r.maxPasso<.055,chi+' separazione dei corpi e moto continuo');
  if(['dietro','fianco','bordo'].includes(r.caso)){
    assert(r.recupero!==null&&r.recupero<=1.85,chi+' torna a marcare fra avversario e porta');
    assert(r.contatto<1.1,chi+' esce dal contatto');
    assert(f.slice(1).every(q=>q.input[0]*r.dir<-.98),chi+' levetta diretta alla porta');
  }else if(r.caso==='chiusa'){
    assert.equal(r.recupero,null,chi);
    assert(r.contatto>1.3,chi+' la coppia laterale chiude la corsia');
  }else if(r.caso.startsWith('nuoto')){
    assert((start.a[0]-fine.a[0])*r.dir>1,chi+' avversario in nuoto verso porta');
    assert.equal(f.at(-1).sprint,r.caso==='nuotoSprint',chi+' sprint realmente premuto o rilasciato');
    if(r.caso==='nuotoSprint'&&r.conPalla)assert(r.recupero!==null&&r.recupero<1.35,chi+' recupero in scatto sul portatore');
    if(r.caso==='nuotoNormale'&&!r.conPalla){
      assert(distanza(start.a,fine.a)>distanza(start.d,fine.d),chi+' il taglio ha una velocità effettiva superiore');
      assert.equal(r.recupero,null,chi+' nessun recupero automatico sul taglio veloce');
    }
  }else if(r.caso==='laterale'){
    assert(f.slice(1).every(q=>r.lato*q.input[1]>.99),chi);
    assert((fine.d[1]-start.d[1])*r.lato>2&&Math.abs(fine.d[0]-start.d[0])<.2,chi+' si allontana sul lato scelto');
  }else if(r.caso==='rilascio'){
    assert(f.slice(25).every(q=>Math.hypot(...q.input)===0),chi);
    assert(distanza(f[75].d,fine.d)<.03,chi+' la nuotata si ferma dopo il rilascio');
  }else{
    assert(f.every(q=>Math.hypot(...q.input)===0),chi);
    assert(distanza(start.d,fine.d)<.15,chi+' nessuna partenza automatica');
  }
}
if(opzione('confronta')){
  const prima=JSON.parse(fs.readFileSync(opzione('confronta'),'utf8')).scene;
  for(const s of scene.filter(r=>r.caso==='ferma')){
    const vecchia=prima.find(r=>r.caso===s.caso&&r.lato===s.lato&&r.dir===s.dir&&r.conPalla===s.conPalla);
    assert.deepEqual(s.frame.map(q=>q.compagni),vecchia.frame.map(q=>q.compagni),'a levetta ferma stessi movimenti dei sei compagni IA');
  }
}
console.log('PASS recupero del difensore controllato, '+scene.length+' scene touch e partita a 60 Hz.');
