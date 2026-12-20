// v1.19 (consegna, punti 04, 05 e 09): boa, passaggio e gioco senza palla.
// A. Il rischio del passaggio usa il volo vero: un passaggio morbido (più lento) dà al difensore più tempo di uno teso.
// B. Blocco: se il tagliante riceve prima della sosta, chi ha bloccato rilegge il punto d'uscita lontano da lui.
// D. Mira sul touch: la boa puntata con un errore di 10,5° verso un compagno in fila dietro di lei (14° più in là) riceve (cono della
//    boa, MIRA_PASSAGGIO conoBoa e scartoBoa; con i 10° di tutti andava al compagno); il compagno dietro la boa puntato con precisione
//    (9°, precisoBoa) e quello ben separato (20°) restano i destinatari.
// C. Duello al centro: la Forza conta. Il centroboa forte guadagna più espulsioni e fa meno falli in attacco, il marcatore forte
//    il contrario; nel contatto il più forte cede meno posizione e il marcatore aggira più piano un centroboa forte.
// Uso: npm run boa-passaggi
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    let s=119;window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    window.requestAnimationFrame=()=>1;
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:120000});
  const r=await page.evaluate(async()=>{
    const [S,T,F,L,C,A,E]=await Promise.all(['stato','tiri','fisica','lotta','centroboa','ia','entrate'].map(n=>import('/src/'+n+'.js')));
    const {game:G,ball:B,teams,allPlayers}=S,dt=1/60;let scena=0;
    function prepara(){
      Object.assign(G,{state:'play',autoplay:true,time:300+(++scena)*20,possT:scena,possTeam:teams[0],penalty:null,shot:20,clock:300,period:2,after:null,rimessaLaterale:null,fermoFallo:null});
      for(const q of allPlayers){
        Object.assign(q,{x:-9+q.i*2.7,z:q.team.idx?9:-9,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,oriz:0,girata:null,turnedUntil:0,stamina:1,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,stunUntil:0,contactT:0,charging:false,chargeT:0,cut:null});
        q.team.human=false;q.team.defPlay=1;q.team.blocco=null;
      }
      S.fight.active=false;S.fight.possT=-1;S.setCtrl(null);
      const t=teams[0];B.state='held';B.holder=t.players[4];B.holdTime=0;
      return t;
    }
    // A. rischio con il volo vero
    const t0=prepara(),dir=t0.dir,p=t0.players[4],m=t0.players[3],o=teams[1].players[3];
    Object.assign(p,{x:S.goalX(t0)-dir*8,z:3});Object.assign(m,{x:S.goalX(t0)-dir*8,z:-3});B.x=p.x;B.z=p.z;
    Object.assign(o,{x:p.x+dir*1.0,z:0,vx:-dir*1.2,vz:0});      // a 1 m dalla linea, verso di lei: il corridoio di 0,9 m resta libero
    const morbido={tipo:T.tipoPassaggio(p,m,6),rischio:T.passLaneRisk(p,m),volo:T.tempoVoloPassaggio(p,m)};
    G.shot=5;      // ultimi secondi: si passa teso
    const teso={tipo:T.tipoPassaggio(p,m,6),rischio:T.passLaneRisk(p,m),volo:T.tempoVoloPassaggio(p,m)};
    // B. blocco con il tagliante servito prima della sosta
    const t=prepara(),chi=t.players[5],e=t.players[2],su=teams[1].players.find(q=>!q.isGK&&q.i===2)||teams[1].players[2];
    const gx=S.goalX(t),lato=1;
    Object.assign(e,{x:gx-t.dir*3,z:lato*2});Object.assign(chi,{x:gx-t.dir*4.5,z:lato*2.6});Object.assign(su,{x:gx-t.dir*3.6,z:lato*2.4});
    const uscitaIniziale={x:gx-t.dir*4.15,z:lato*3.1};
    t.blocco={chi,su,entrante:e,punto:{x:chi.x,z:chi.z},via:{x:chi.x,z:chi.z+1.3},uscita:{...uscitaIniziale},ux:t.dir,uz:0,possT:G.possT,t0:G.time,fino:G.time+3,fase:'blocco',fatto:true,chiamata:null};
    e.cut=null;B.holder=e;B.x=e.x;B.z=e.z;
    A.aggiornaSchemi(t);
    const b=t.blocco,blocco={fase:b?.fase,uscita:b?.uscita,chiusa:b?.uscitaChiusa,daTagliante:b?Math.hypot(b.uscita.x-e.x,b.uscita.z-e.z):null,
      iniziale:Math.hypot(uscitaIniziale.x-e.x,uscitaIniziale.z-e.z),rivista:b?Math.hypot(b.uscita.x-uscitaIniziale.x,b.uscita.z-uscitaIniziale.z)>.05:false};
    // D. mira sul touch alla boa (senza telecamera: angoli sull'acqua)
    function mira(scarto,errore){
      const t=prepara(),boa=E.centroAttacco(t),dir=t.dir,gx=S.goalX(t);
      const pas=t.players.find(q=>!q.isGK&&q!==boa),ala=t.players.find(q=>!q.isGK&&q!==boa&&q!==pas);
      const verso=a=>[dir*Math.cos(a),Math.sin(a)],a0=30*Math.PI/180,g=Math.PI/180;
      Object.assign(pas,{x:gx-dir*8,z:-2});B.holder=pas;B.x=pas.x;B.z=pas.z;
      const vb=verso(a0),va=verso(a0+scarto*g);
      Object.assign(boa,{x:pas.x+vb[0]*5.5,z:pas.z+vb[1]*5.5});Object.assign(ala,{x:pas.x+va[0]*9.5,z:pas.z+va[1]*9.5});
      const vm=verso(a0+errore*g),scelto=T.humanPassTarget(pas,vm[0],vm[1]);
      return scelto===boa?'boa':scelto===ala?'ala':scelto?'altro':'nessuno';
    }
    const miraBoa={errore:mira(14,10.5),preciso:mira(9,9),separato:mira(20,20)};
    // C. duello al centro
    function duello(fb,fd){
      const t=prepara(),bb=t.players[1],d=C.difensoreCentro(bb),dir=t.dir;
      bb.s={...bb.s,frz:fb};d.s={...d.s,frz:fd};
      Object.assign(bb,{x:S.goalX(t)-dir*3,z:0,fx:-dir,fz:0});Object.assign(d,{x:bb.x+dir*.9,z:0,fx:-dir,fz:0});
      return {t,bb,d,h:t.players[4],dir};
    }
    // Il fischio assegna il tiro libero prima che la palla raggiunga chi deve
    // battere. La misura del duello termina al fischio, come per un'espulsione.
    const controfallo=t=>G.rimessaLaterale?.tipo==='controfallo'&&G.rimessaLaterale.battitore.team!==t;
    const esiti={};
    for(const [fb,fd] of [[96,60],[60,96]]){
      const c={espulsione:0,'fallo in attacco':0,rubata:0,prove:0,minutiSenza:0,espSenza:0,controSenza:0,anticipo:0};
      for(let k=0;k<160;k++){
        const {t,bb,d}=duello(fb,fd);B.holder=bb;B.x=bb.x;B.z=bb.z;c.prove++;
        for(let i=0;i<360;i++){G.time+=dt;B.holdTime+=dt;L.updateFight(dt);
          if(d.excluded){c.espulsione++;break;}
          if(controfallo(t)){c['fallo in attacco']++;break;}
          if(B.holder&&B.holder.team!==t){c.rubata++;break;}
          if(bb.freeThrow||bb.act||bb.girata||B.holder!==bb)break;}
      }
      for(let k=0;k<160;k++){
        const {t,d,h}=duello(fb,fd);h.x=S.goalX(t)-t.dir*7;h.z=2;B.holder=h;B.x=h.x;B.z=h.z;
        for(let i=0;i<240;i++){G.time+=dt;c.minutiSenza+=dt/60;L.updateFight(dt);
          if(d.excluded){c.espSenza++;break;} if(h.freeThrow)break; if(controfallo(t)){c.controSenza++;break;}}
      }
      for(let k=0;k<24;k++){
        const {t,bb,d,h,dir}=duello(fb,fd);d.team.defPlay=2;d.x=bb.x+dir*.9;d.z=(k%2?1:-1)*.3;h.x=S.goalX(t)-dir*7;h.z=2;
        for(let i=0;i<180;i++){G.time+=dt;
          Object.assign(S.fight,{active:true,boa:bb,def:d,forza:L.forzaDuello(bb,d)});
          for(const [q,tg] of [[bb,C.centroTarget(bb)],[d,C.anticipoTarget(d,bb)]]){const dx=tg.x-q.x,dz=tg.z-q.z,l=Math.hypot(dx,dz);F.movePlayer(q,l>.05?dx/l:0,l>.05?dz/l:0,false,dt);}
          F.separate();if(C.leggiCentro(bb,d,h).tipo==='anticipo')c.anticipo+=dt;
        }
        S.fight.active=false;
      }
      const {bb,d}=duello(fb,fd);c.forza=L.forzaDuello(bb,d);c.inverso=L.forzaDuello(d,bb);
      esiti[`${fb}-${fd}`]=c;
    }
    // separazione: due corpi sovrapposti, il centroboa forte si sposta meno
    const {bb,d}=duello(96,60);bb.x=0;bb.z=0;d.x=.5;d.z=0;
    Object.assign(S.fight,{active:true,boa:bb,def:d,forza:L.forzaDuello(bb,d)});F.separate();
    const separa={boa:Math.abs(bb.x),difensore:Math.abs(d.x-.5)};S.fight.active=false;
    return {morbido,teso,blocco,miraBoa,esiti,separa};
  });
  console.log(JSON.stringify(r,null,1));
  assert.deepEqual(errori,[],'pagina senza errori');
  // A
  assert.equal(r.morbido.tipo,'morbido');assert.equal(r.teso.tipo,'teso');
  assert.ok(r.morbido.volo>r.teso.volo,'il morbido vola più a lungo');
  assert.ok(r.morbido.rischio>r.teso.rischio+.05,`rischio del morbido più alto: ${r.morbido.rischio} contro ${r.teso.rischio}`);
  // B
  assert.equal(r.blocco.fase,'uscita','il blocco passa all’uscita');
  assert.ok(r.blocco.iniziale<2,'la scena parte con l’uscita addosso al tagliante');
  assert.ok(r.blocco.chiusa||r.blocco.rivista&&r.blocco.daTagliante>=2,`uscita riletta lontano dal tagliante: ${JSON.stringify(r.blocco)}`);
  // D
  assert.equal(r.miraBoa.errore,'boa','la boa puntata con 10,5° di errore verso il compagno dietro riceve');
  assert.equal(r.miraBoa.preciso,'ala','il compagno a 9° dietro la boa puntato con precisione riceve');
  assert.equal(r.miraBoa.separato,'ala','il compagno a 20° dalla boa puntato esattamente riceve');
  // C
  const forte=r.esiti['96-60'],debole=r.esiti['60-96'];
  assert.ok(forte.forza>.3&&debole.forza<-.3,'vantaggio di forza con il segno giusto');
  assert.ok(Math.abs(forte.forza+forte.inverso)<.25,'a ruoli invertiti il vantaggio cambia segno');
  assert.ok(forte.espulsione>debole.espulsione,`con la palla: più espulsioni al centroboa forte (${forte.espulsione} contro ${debole.espulsione})`);
  assert.ok(forte['fallo in attacco']<debole['fallo in attacco'],'con la palla: meno falli in attacco al centroboa forte');
  assert.ok(forte.espSenza/forte.minutiSenza>debole.espSenza/debole.minutiSenza,'senza palla: più espulsioni al minuto al centroboa forte');
  assert.ok(forte.controSenza/forte.minutiSenza<debole.controSenza/debole.minutiSenza,'senza palla: meno falli in attacco al centroboa forte');
  assert.ok(forte.anticipo<debole.anticipo*.9,`il marcatore debole passa davanti più tardi (${forte.anticipo.toFixed(1)} s contro ${debole.anticipo.toFixed(1)} s)`);
  assert.ok(r.separa.boa<r.separa.difensore,'nel contatto il centroboa forte cede meno posizione');
  console.log(`PASS boa e passaggi v1.19: boa puntata con 10,5° di errore servita, compagni dietro la boa puntati con precisione serviti; rischio morbido ${r.morbido.rischio.toFixed(2)} contro teso ${r.teso.rischio.toFixed(2)}; uscita del blocco a ${r.blocco.daTagliante?.toFixed(1)} m dal tagliante (prima ${r.blocco.iniziale.toFixed(1)}); `+
    `espulsioni con palla ${forte.espulsione}/${forte.prove} contro ${debole.espulsione}/${debole.prove}, falli in attacco ${forte['fallo in attacco']} contro ${debole['fallo in attacco']}; anticipo ${forte.anticipo.toFixed(1)} s contro ${debole.anticipo.toFixed(1)} s`);
}finally{
  await browser.close();await server.close();
}
