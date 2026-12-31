// OSSA E PELLE IN PARTITA (v2.85; Ale, 31/12: «è come se i corpi per te fossero dei palloncini riempiti d'aria che se si arrotolano si restringono… Una
// spalla invece è attaccata al resto del corpo»; «Sembra uno straccio strizzato»; «fallo per tutte le ossa»; «La mano entra dentro la spalla»).
// Quaranta secondi di ITA–HUN giocati dal computer. A ogni fotogramma, per ogni giocatore in acqua: di quanto ogni osso di braccia e gambe è girato su sé
// stesso (quello che la pelle deve distribuire), se si ribalta da un fotogramma all'altro, se mano e avambraccio stanno dentro il corpo, quante giunture
// sono oltre il limite di una persona (src/grafica/giunture.js). Ogni mezzo secondo la pelle letta dalla scheda grafica: quanta carne resta attorno
// all'osso a spalle, gomiti e ginocchia rispetto al corpo a riposo (tests/pelle-sezioni.mjs).
// Uso: npm run ossa-partita [-- --secondi=40]
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),sec=+(process.argv.find(a=>a.startsWith('--secondi='))?.split('=')[1]||40);
// i limiti, con accanto quello che si misura oggi → e quello che si misurava con le ossa e la pelle di prima (stessa partita)
const LIMITI={
  ribaltaAvambraccio:.5,   // ribaltamenti (oltre 40° in un fotogramma) per giocatore al minuto: 0,00-0,05 → 2,0-2,4
  ribaltaBraccio:1,        // 0,15-0,41 → 0,55-0,63
  ribaltaGamba:.05,        // coscia e polpaccio: 0 → 0,12
  braccioGirato:1,         // % delle pose con l'omero girato oltre 120° dal riposo: 0,3-0,4 → 1,4-1,9
  cosciaMassimo:100,       // gradi: 90 → 172
  polpaccioMassimo:60,     // gradi: 24 → 180 (lo stinco avvitato sul ginocchio)
  dentroCorpo:.15,         // % delle pose con una mano o un avambraccio più di 2 cm dentro il corpo: 0,02 → 0,33 nella posa
  giuntureGravi:1.5,       // % delle pose con una giuntura oltre il limite di più di 20°: 0,4-0,5 → 6,5
  spallaStretta:1,         // % delle pose lette con meno dell'80% della carne attorno alla spalla: 0 → 46
  ginocchioStretto:1,      // 0 → 12
  gomitoStretto:12,        // 6,5-8,2 → 32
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
    const {torsionePelle}=await import('/src/grafica/pelle-atleta.js'),OV=await import('/src/grafica/ossa-vere.js'),GI=await import('/src/grafica/giunture.js'),{anelliPelle,lettorePelle,misuraPelle,ossaPosa}=await import('/tests/pelle-sezioni.mjs');
    const G=H.game,vero=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};      // la partita non si disegna: si disegna solo la pelle che si legge
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const m=new T.Matrix4(),ossa={},prima=new Map(),zone={};let pose=0,minuti=0,dentroPosa=0,dentro=0,gravi=0,anelli=null,lettore=null,lette=0;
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
        const M=OV.misureOssa(C),D=OV.corpoDentro(C);if(Math.max(M[0]?.dentro||0,M[1]?.dentro||0)>.02)dentroPosa++;if(Math.max(D[0],D[1])>.02)dentro++;
        if(GI.fuoriGiunture(GI.misuraGiunture(GI.leggiCorpo(C))).some(f=>f.oltre>20))gravi++;
        if(i%30)continue;
        if(!anelli){anelli=anelliPelle(T,C);lettore=lettorePelle(T,H.renderer,C,vero);}
        const per={};lette++;
        for(const x of misuraPelle(T,anelli,lettore.leggi(C),ossaPosa(T,C)))per[x.nome]=Math.min(per[x.nome]??9,x.spessore);
        for(const k in per){const z=zone[k]||(zone[k]={q:0,stretti:0,min:9});z.q++;if(per[k]<.8)z.stretti++;z.min=Math.min(z.min,per[k]);}
      }
    }
    lettore?.chiudi();
    return {pose,minuti,ossa,dentroPosa,dentro,gravi,zone,lette};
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
entro(pc(r.dentro,r.pose),LIMITI.dentroCorpo,'pose con mano o avambraccio più di 2 cm dentro il corpo, %',2);
if(r.dentroPosa>20&&!(r.dentro<=r.dentroPosa*.6))errori.push(`il passo non tira più fuori dal corpo le braccia: ${r.dentroPosa} pose dentro prima del passo, ${r.dentro} dopo`);
entro(pc(r.gravi,r.pose),LIMITI.giuntureGravi,'pose con una giuntura oltre il limite di più di 20 gradi, %');
for(const [zona,limite] of [['spalla',LIMITI.spallaStretta],['ginocchio',LIMITI.ginocchioStretto],['gomito',LIMITI.gomitoStretto]]){
  const z=r.zone[zona];if(!z){errori.push(`la pelle di ${zona} non è stata misurata`);continue;}
  entro(pc(z.stretti,z.q),limite,`${zona} con meno dell’80% della carne attorno all’osso, % delle pose lette (minimo ${Math.round(100*z.min)}%)`);
}
const riga=`${r.pose} pose in ${sec} s · ribaltamenti al minuto: braccio ${dice(alMinuto('upperarm'),2)}, avambraccio ${dice(alMinuto('lowerarm'),2)}, coscia ${dice(alMinuto('thigh'),2)}, polpaccio ${dice(alMinuto('calf'),2)} · braccio oltre 120°: ${dice(pc(O.upperarm.oltre120,O.upperarm.q))}% · coscia al massimo ${Math.round(O.thigh.max)}°, stinco ${Math.round(O.calf.max)}° · braccia dentro il corpo ${dice(pc(r.dentroPosa,r.pose),2)}% → ${dice(pc(r.dentro,r.pose),2)}% · giunture gravi ${dice(pc(r.gravi,r.pose))}% · pelle sotto l’80%: ${['spalla','gomito','ginocchio'].map(k=>r.zone[k]?`${k} ${dice(pc(r.zone[k].stretti,r.zone[k].q))}% (minimo ${Math.round(100*r.zone[k].min)}%)`:k+' ?').join(', ')}`;
if(errori.length){console.error(riga+'\nERRORI:\n - '+errori.join('\n - '));process.exit(1);}
console.log('OK ossa e pelle in partita: '+riga);
