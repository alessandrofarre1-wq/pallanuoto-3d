// OSSA E PELLE IN PARTITA (v2.85; Ale, 31/12: «è come se i corpi per te fossero dei palloncini riempiti d'aria che se si arrotolano si restringono… Una
// spalla invece è attaccata al resto del corpo»; «Sembra uno straccio strizzato»; «fallo per tutte le ossa»).
// Quaranta secondi di ITA–HUN giocati dal computer. A ogni fotogramma, per ogni giocatore in acqua: il passo sulle ossa (src/grafica/ossa-vere.js) non
// deve spostare nessuna giuntura né girare mano, piede, testa e bacino rispetto alla posa; di quanto ogni osso di braccia e gambe è girato su sé stesso
// (quello che la pelle deve distribuire) e se si ribalta da un fotogramma all'altro. Ogni mezzo secondo la pelle letta dalla scheda grafica: quanta carne
// resta attorno all'osso a spalle, gomiti e ginocchia rispetto al corpo a riposo (tests/pelle-sezioni.mjs).
// Uso: npm run ossa-partita [-- --secondi=40]
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),sec=+(process.argv.find(a=>a.startsWith('--secondi='))?.split('=')[1]||40);
// i limiti, con accanto quello che si misura oggi → e quello che si misurava con le ossa e la pelle di prima (stessa partita)
const LIMITI={
  spostato:.0001,          // metri: la giuntura che il passo sposta di più rispetto alla posa (0)
  girato:.05,              // gradi: mano, piede, testa o bacino che il passo gira di più rispetto alla posa (0)
  ribaltaAvambraccio:.3,   // ribaltamenti (oltre 40° in un fotogramma) per giocatore al minuto: 0 → 2,0-2,4
  ribaltaBraccio:.3,       // 0 → 0,55-0,63
  ribaltaGamba:.05,        // coscia e polpaccio: 0 → 0,12
  braccioGirato:1.2,       // % delle pose con l'omero girato oltre 120° dal riposo: 0,9 → 1,4-1,9
  cosciaMassimo:80,        // gradi: 75 → 172
  polpaccioMassimo:65,     // gradi: 61 → 180 (lo stinco avvitato sul ginocchio; il limite del passo è 55, la pelle conta da uno zero diverso di qualche grado)
  toccate:[.05,30],        // % di braccia e di gambe che il passo tocca (10,8 e 0,2): non zero, se no non serve, e non la regola, perché una posa buona esce identica
  spallaStretta:1,         // % delle pose lette con meno dell'80% della carne attorno alla spalla: 0 → 46
  ginocchioStretto:1,      // 0,1 → 12
  gomitoStretto:12,        // 9,4 → 32
};
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;const errPagina=[];
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>errPagina.push(e.message));
  await page.addInitScript(()=>{let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const cb=window.__raf;if(cb)cb(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async({sec})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),T=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'));
    const {torsionePelle}=await import('/src/grafica/pelle-atleta.js'),OV=await import('/src/grafica/ossa-vere.js'),{anelliPelle,lettorePelle,misuraPelle,ossaPosa}=await import('/tests/pelle-sezioni.mjs');
    const G=H.game,vero=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};      // la partita non si disegna: si disegna solo la pelle che si legge
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const m=new T.Matrix4(),ossa={},prima=new Map(),zone={};let pose=0,minuti=0,spostato=0,girato=0,anelli=null,lettore=null,lette=0;const arti={braccia:[0,0],gambe:[0,0]};
    // la posa com'è prima del passo: dove sta ogni giuntura e come sono girati mano, piede, testa e bacino
    const FERMI=['bacino','testa','manoD','manoS','piedeD','piedeS'],posa=new Map(),v3=()=>new T.Vector3(),q4=()=>new T.Quaternion();
    OV.SPENTE.prima=C=>{C.radice.updateWorldMatrix(true,true);const P={dove:{},verso:{}};for(const k in C.ossa)P.dove[k]=C.ossa[k].getWorldPosition(v3());for(const k of FERMI)P.verso[k]=C.ossa[k].getWorldQuaternion(q4());posa.set(C,P);};
    for(let i=0;i<60*sec;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'){prima.clear();continue;}
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded||p.fuori||!p.mesh.g.visible){prima.delete(p);continue;}
        pose++;minuti+=1/3600;p.mesh.g.updateWorldMatrix(true,true);
        const sk=C.maglia.skeleton,tav=C.pelle,X=sk.bones.map((o,k)=>m.multiplyMatrices(o.matrixWorld,sk.boneInverses[k]).toArray()),ora=[],era=prima.get(p);
        for(let t=1;t<tav.tratti.length;t++){
          const nome=tav.tratti[t].nome.replace(/_[lr]$/,''),g=torsionePelle(tav,t,X)*180/Math.PI,o=ossa[nome]||(ossa[nome]={q:0,oltre120:0,max:0,ribalta:0}),a=Math.abs(g);
          ora.push(g);o.q++;if(a>120)o.oltre120++;if(a>o.max)o.max=a;
          if(era){let d=g-era[t-1];d-=360*Math.round(d/360);if(Math.abs(d)>40)o.ribalta++;}
        }
        prima.set(p,ora);
        for(const M of OV.misureOssa(C))if(M){const a=arti[M.gamba?'gambe':'braccia'];a[0]++;if(M.toccato)a[1]++;}
        const P=posa.get(C);
        if(P){for(const k in P.dove)spostato=Math.max(spostato,P.dove[k].distanceTo(C.ossa[k].getWorldPosition(v3())));for(const k of FERMI)girato=Math.max(girato,P.verso[k].angleTo(C.ossa[k].getWorldQuaternion(q4()))*180/Math.PI);}
        if(i%30)continue;
        if(!anelli){anelli=anelliPelle(T,C);lettore=lettorePelle(T,H.renderer,C,vero);}
        const per={};lette++;
        for(const x of misuraPelle(T,anelli,lettore.leggi(C),ossaPosa(T,C)))per[x.nome]=Math.min(per[x.nome]??9,x.spessore);
        for(const k in per){const z=zone[k]||(zone[k]={q:0,stretti:0,min:9});z.q++;if(per[k]<.8)z.stretti++;z.min=Math.min(z.min,per[k]);}
      }
    }
    lettore?.chiudi();
    return {pose,minuti,ossa,spostato,girato,posate:posa.size,zone,lette,arti};
  },{sec});
}finally{await browser.close();await server.close();}
const errori=[],O=r.ossa,pc=(a,b)=>100*a/Math.max(1,b),alMinuto=n=>O[n].ribalta/r.minuti,dice=(x,d=1)=>x.toFixed(d).replace('.',',');
const entro=(valore,limite,cosa,d=1)=>{if(!(valore<=limite))errori.push(`${cosa}: ${dice(valore,d)} (limite ${dice(limite,d)})`);};
if(errPagina.length)errori.push('errori nella pagina: '+errPagina.slice(0,3).join(' | '));
if(r.pose<5000)errori.push(`la partita di prova ha dato solo ${r.pose} pose: troppo poche per giudicare`);
if(r.lette<150)errori.push(`la pelle è stata letta solo ${r.lette} volte`);
entro(alMinuto('lowerarm'),LIMITI.ribaltaAvambraccio,'avambraccio che si ribalta in un fotogramma, volte per giocatore al minuto',2);
entro(alMinuto('upperarm'),LIMITI.ribaltaBraccio,'braccio che si ribalta in un fotogramma, volte per giocatore al minuto',2);
entro(alMinuto('thigh'),LIMITI.ribaltaGamba,'coscia che si ribalta in un fotogramma, volte per giocatore al minuto',2);
entro(alMinuto('calf'),LIMITI.ribaltaGamba,'polpaccio che si ribalta in un fotogramma, volte per giocatore al minuto',2);
entro(pc(O.upperarm.oltre120,O.upperarm.q),LIMITI.braccioGirato,'pose con l’osso del braccio girato su sé stesso oltre 120 gradi, %');
entro(O.thigh.max,LIMITI.cosciaMassimo,'giro massimo della coscia su sé stessa, gradi',0);
entro(O.calf.max,LIMITI.polpaccioMassimo,'giro massimo dello stinco sul ginocchio, gradi',0);
for(const k of ['braccia','gambe']){const x=pc(r.arti[k][1],r.arti[k][0]);if(!(x>=LIMITI.toccate[0]&&x<=LIMITI.toccate[1]))errori.push(`${k} che il passo sulle ossa tocca: ${dice(x)}% (da ${dice(LIMITI.toccate[0])} a ${dice(LIMITI.toccate[1])})`);}
if(r.posate<14)errori.push(`la posa prima del passo è stata letta solo per ${r.posate} corpi`);
entro(r.spostato*1000,LIMITI.spostato*1000,'giuntura che il passo sulle ossa sposta di più rispetto alla posa, mm',2);
entro(r.girato,LIMITI.girato,'mano, piede, testa o bacino che il passo sulle ossa gira di più rispetto alla posa, gradi',3);
for(const [zona,limite] of [['spalla',LIMITI.spallaStretta],['ginocchio',LIMITI.ginocchioStretto],['gomito',LIMITI.gomitoStretto]]){
  const z=r.zone[zona];if(!z){errori.push(`la pelle di ${zona} non è stata misurata`);continue;}
  entro(pc(z.stretti,z.q),limite,`${zona} con meno dell’80% della carne attorno all’osso, % delle pose lette (minimo ${Math.round(100*z.min)}%)`);
}
const riga=`${r.pose} pose in ${sec} s · il passo sposta al massimo ${dice(r.spostato*1000,2)} mm e gira mani, piedi, testa e bacino di ${dice(r.girato,3)}° e tocca il ${dice(pc(r.arti.braccia[1],r.arti.braccia[0]))}% delle braccia e il ${dice(pc(r.arti.gambe[1],r.arti.gambe[0]))}% delle gambe · ribaltamenti al minuto: braccio ${dice(alMinuto('upperarm'),2)}, avambraccio ${dice(alMinuto('lowerarm'),2)}, coscia ${dice(alMinuto('thigh'),2)}, polpaccio ${dice(alMinuto('calf'),2)} · braccio oltre 120°: ${dice(pc(O.upperarm.oltre120,O.upperarm.q))}% · coscia al massimo ${Math.round(O.thigh.max)}°, stinco ${Math.round(O.calf.max)}° · pelle sotto l’80%: ${['spalla','gomito','ginocchio'].map(z=>r.zone[z]?`${z} ${dice(pc(r.zone[z].stretti,r.zone[z].q))}% (minimo ${Math.round(100*r.zone[z].min)}%)`:z+' ?').join(', ')}`;
if(errori.length){console.error(riga+'\nERRORI:\n - '+errori.join('\n - '));process.exit(1);}
console.log('OK ossa e pelle in partita: '+riga);
