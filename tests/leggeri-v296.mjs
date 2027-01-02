// GIOCATORI PIÙ LEGGERI NELLA VISTA LARGA E ACQUA COME NELLA PARTITA VERA (v2.96). Ale, 1/1: «la testa la riduci però attento ai replay in cui la
// definizione deve essere alta. Per le gambe, secondo me la fisica del movimento delle gambe sotto l'acqua la devi considerare ma magari le puoi
// alleggerire nella grafica»; e sull'acqua: «devi sfumare ancora le gambe facendole diventare un'ombra, non devono essere così delineate».
// e, tolte le gambe: «Se togli le gambe devi capire come gestire la schiuma altrimenti sembra tutto piatto».
// Questa prova tiene ferme sette cose:
// 1. LA LISTA LEGGERA È QUELLA CHE LO STRUMENTO RICAVA DAL MODELLO: stessi punti, meno triangoli solo in testa, mani e gambe; braccia, busto e
//    bocca hanno tutti i loro triangoli (strumenti/campo-leggero.mjs, src/grafica/modelli/campo-indici.json).
// 2. NELLA VISTA LARGA chi è piccolo sullo schermo si disegna leggero, chi è grande completo, e sulla soglia non si cambia modello a ogni immagine.
// 3. NELL'ESULTANZA E NEL REPLAY nessuno si disegna leggero, mai.
// 4. FUORI DAL DISEGNO il modello è sempre quello completo: il pubblico disegnato è lo stesso di prima e i triangoli tolti sono tolti davvero.
// 5. LE GAMBE SI VEDONO COME UN'OMBRA (v2.97; Ale, 1/1, vista la v2.96 dove sparivano: «Sembrano mezzi busti che nuotano»): dove sta un ginocchio
//    o un piede immerso si vede la gamba, azzurra e più scura dell'acqua, mai del colore della pelle; con ?senza=ombra torna del colore della
//    pelle. Le ossa delle gambe restano quelle (le pose non passano di qui: npm run aspetto).
// 6. ATTORNO A OGNI GIOCATORE L'ACQUA È MOSSA: vista da sopra, senza i corpi, attorno a chi è in acqua c'è schiuma; il film prima della gara, che
//    usa il materiale del contatto con pezzi suoi, resta con il contatto di prima.
//    Che la schiuma non copra la palla né la testa lo misura npm run acqua-effetti (palla visibile almeno al 90%).
// 7. GLI INTERRUTTORI PER MISURARE: ?senza=leggeri, ?senza=ombra e ?senza=schiuma rimettono il modello completo, l'acqua di prima e il solo contatto.
// 8. CHI È LONTANO NON FA I CONTI CHE NON SI VEDONO (v2.97; Ale, 1/1: «nella vista larga salta le correzioni che non si vedono … Tienile nei
//    replay e nei primi piani»): sotto 15 puntini di testa (tutta la vista TV), solo mentre si disegna, è portato dalle ossa da sole
//    (pelleSemplice) e senza le forme del viso; a media distanza (da 17 puntini) pelle e viso restano, e sulla soglia non si cambia a ogni
//    immagine; nell'esultanza e nel replay nessuno, mai; ?senza=larga rimette pelle e viso anche da lontano.
//    v2.99 (Ale, 2/1, con la tabella della prova dei tempi sul suo iPhone: l'interruttore pelleSemplice sul telefono toglie poco): chi è
//    lontano si disegna con un programma suo (corpo.js, materialeLontano, CORPO_LONTANO) dove il conto della pelle e la luce della piega del
//    gomito non ci sono proprio; il materiale si mette solo per il disegno e poi torna quello di tutti. Ha anche la lista corta
//    (modelli/lontano-indici.json: 2.465 triangoli invece di 4.243, sul telefono di Ale 2,7 millesimi in meno per immagine). Con la grafica
//    Alta nessuno è lontano (Ale, 2/1: «telefoni o tablet più performanti devono avere la possibilità di giocare con una grafica migliore»):
//    lo misura npm run prova-tempi.
// Uso: npm run leggeri
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
import {NodeIO} from '@gltf-transform/core';
import {costruisciCampoLeggero,parteDelCorpo} from '../strumenti/campo-leggero.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],note=[];
// azzurro: di quanto il blu supera il rosso dove si vede una gamba immersa (misurato 140-153; con l'acqua di prima, color pelle, al massimo 40)
const LIMITI={triangoli:4300,testa:1300,mani:500,gambe:600,vistaLarga:110000,tolti:40000,chiamate:100,schiuma:.04,schiumaPiu:2.5,azzurro:90};

// 1. la lista salvata è quella dello strumento, e tocca solo testa, mani e gambe
{ const salvato=JSON.parse(fs.readFileSync(path.join(root,'src/grafica/modelli/campo-indici.json'),'utf8')),rifatto=await costruisciCampoLeggero();
  if(salvato.sha256!==rifatto.sha256)errori.push('campo-indici.json è di un altro modello: rifarlo con npm run campo-leggero');
  else if(salvato.indici.length!==rifatto.indici.length||salvato.indici.some((v,i)=>v!==rifatto.indici[i]))errori.push('campo-indici.json non è quello che lo strumento ricava dal modello: rifarlo con npm run campo-leggero');
  if(salvato.indici.some(i=>!(i>=0&&i<salvato.vertici)))errori.push('la lista leggera nomina punti che il modello non ha');
  if(salvato.triangoli>LIMITI.triangoli)errori.push(`il corpo leggero ha ${salvato.triangoli} triangoli (limite ${LIMITI.triangoli})`);
  for(const k of ['testa','mani','gambe'])if(!(salvato.parti[k].dopo<=LIMITI[k]))errori.push(`${k}: ${salvato.parti[k].dopo} triangoli nel corpo leggero (limite ${LIMITI[k]})`);
  // braccia, busto e bocca: tutti i triangoli del modello completo ci sono ancora
  const doc=await new NodeIO().read(path.join(root,'src/grafica/modelli/pallanuotista.glb')),p=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const ossa=doc.getRoot().listSkins()[0].listJoints().map(j=>j.getName()),J=p.getAttribute('JOINTS_0').getArray(),W=p.getAttribute('WEIGHTS_0').getArray(),I=p.getIndices().getArray(),bocca=p.getAttribute('_BOCCA')?.getArray();
  const di=v=>{let k=0;for(let i=1;i<4;i++)if(W[4*v+i]>W[4*v+k])k=i;return parteDelCorpo(ossa[J[4*v+k]]);},chiave=(a,b,c)=>[a,b,c].sort((x,y)=>x-y).join();
  const leggeri=new Set();for(let t=0;t<salvato.indici.length;t+=3)leggeri.add(chiave(salvato.indici[t],salvato.indici[t+1],salvato.indici[t+2]));
  let fermi=0,persi=0;
  for(let t=0;t<I.length;t+=3){
    const q=[I[t],I[t+1],I[t+2]],parti=q.map(di),daTenere=parti.some(x=>x==='braccia'||x==='busto')||(bocca&&q.every(v=>bocca[v]>=.5));
    if(daTenere){fermi++;if(!leggeri.has(chiave(...q)))persi++;}
  }
  if(persi)errori.push(`${persi} triangoli di braccia, busto o bocca mancano nel corpo leggero: lì il modello deve restare com'è`);
  if(!bocca)errori.push('il modello non ha più il dato della bocca: lo strumento non saprebbe cosa lasciare stare');
  note.push(`corpo leggero ${salvato.triangoli} triangoli su ${salvato.triangoliOriginali} (testa ${salvato.parti.testa.dopo}, mani ${salvato.parti.mani.dopo}, gambe ${salvato.parti.gambe.dopo}); ${fermi} di braccia, busto e bocca intatti`); }

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function pagina(cerca){
  // un telefono in orizzontale: è lì che i triangoli contano, e lì i riflessi stanno nel materiale dell'acqua (nessun secondo passaggio di disegno)
  const page=await (await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})).newPage();page.setDefaultTimeout(300000);const guasti=[];page.on('pageerror',e=>guasti.push(e.message));
  await page.addInitScript(()=>{let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;const f=window.__raf;window.__raf=null;f&&f(window.__now);};
    // l'acqua mossa: da sopra ogni giocatore, senza corpi e senza macchie, quanti puntini del quadrato attorno a lui (1,6 m di lato) sono più
    // chiari con lo strato del contatto che senza; in più i valori del lavoro delle gambe
    window.__acquaMossa=(H,S,vero,campo)=>{
      const gl=H.renderer.getContext(),W=H.renderer.domElement.width,Hh=H.renderer.domElement.height,L=Math.min(200,Hh-2)&~1,con=new Uint8Array(L*L*4),senza=new Uint8Array(L*L*4);
      const C=new H.camera.constructor(30,H.camera.aspect,.05,80),visibili=campo().map(p=>p.mesh.g.visible),ombre=S.scene.children.filter(x=>x.userData.ombraDallaPosa),v=new H.camera.position.constructor();
      for(const p of campo())p.mesh.g.visible=false;for(const x of ombre)x.visible=false;
      let chiari=0,tutti=0,giocatori=0;
      campo().forEach((p,k)=>{
        if(!visibili[k]||giocatori>=10)return;
        p.mesh.corpo.ossa.bacino.getWorldPosition(v);C.position.set(v.x,6,v.z);C.up.set(0,0,-1);C.lookAt(v.x,0,v.z);C.updateMatrixWorld();
        const leggi=(si,dove)=>{S.contatti.visible=si;vero(S.scene,C);gl.readPixels(Math.floor((W-L)/2),Math.floor((Hh-L)/2),L,L,gl.RGBA,gl.UNSIGNED_BYTE,dove);};
        leggi(true,con);leggi(false,senza);S.contatti.visible=true;
        for(let i=0;i<con.length;i+=4)if(con[i]+con[i+1]+con[i+2]-senza[i]-senza[i+1]-senza[i+2]>60)chiari++;
        tutti+=L*L;giocatori++;
      });
      campo().forEach((p,k)=>{p.mesh.g.visible=visibili[k];});for(const x of ombre)x.visible=true;
      const lavoro=Array.from(S.contatti.geometry.attributes.aLavoro.array);
      return {chiari,tutti,giocatori,inAcqua:visibili.filter(Boolean).length,conLavoro:lavoro.filter(x=>x>0).length,fuoriMisura:lavoro.filter(x=>!(x>=0&&x<=1)).length};
    };});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${cerca}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  return {page,guasti};
}
const QUADRO_FOTO=450;
try{
  // ---- la partita com'è: vista TV su un telefono in orizzontale
  { const {page,guasti}=await pagina('');
    const r=await page.evaluate(async({QUADRO_FOTO})=>{
      const H=window.__pallanuoto,St=await import('/src/stato.js'),S=await import('/src/grafica/scena.js'),D=await import('/src/grafica/dettaglio-giocatori.js'),A=await import('/src/grafica/sottacqua.js'),G=St.game;
      const vero=H.renderer.render.bind(H.renderer),campo=()=>H.allPlayers.filter(p=>p.mesh?.corpo?.maglia&&!p.mesh.riserva);
      const leggero=K=>K.maglia.geometry===K.geometriaCampo||K.maglia.geometry===K.geometriaLontana;
      const leggeriOra=()=>campo().filter(p=>leggero(p.mesh.corpo)).length;
      // v2.97: chi è lontano (nella TV tutti) è portato dalle ossa da sole (pelleSemplice) e non ha le forme del viso, solo durante il disegno
      const sempliciOra=()=>campo().filter(p=>p.mesh.corpo.u.pelleSemplice.value===1).length,lontaniOra=()=>campo().filter(p=>p.mesh.corpo.maglia.geometry===p.mesh.corpo.geometriaLontana).length;
      // v2.99: e si disegna con il programma di chi è lontano, anche questo solo durante il disegno
      const programmaOra=()=>campo().filter(p=>p.mesh.corpo.maglia.material===p.mesh.corpo.materialeLontano).length;
      let nelDisegno=-1,sempliciNelDisegno=-1,lontaniNelDisegno=-1,programmaNelDisegno=-1,disegni=0;const finto=()=>{nelDisegno=leggeriOra();sempliciNelDisegno=sempliciOra();lontaniNelDisegno=lontaniOra();programmaNelDisegno=programmaOra();disegni++;};H.renderer.render=finto;
      H.replay.forzaRegistrazione=true;      // le immagini qui non si disegnano davvero: il replay si registra lo stesso
      H.scegliSquadre('ITA','HUN');H.imposta('len','480');H.imposta('visuale','tv');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
      const o={diretta:{quadri:0,tuttiLeggeri:0,sbagliati:0,pelleDiversa:0},esultanza:{quadri:0,leggeri:0,semplici:0},replay:{quadri:0,leggeri:0,semplici:0},rimastiAddosso:0,pelleRimasta:0,foto:null,cambi:0};
      const Vec=H.camera.position.constructor,v=new Vec(),prima=new Map();
      for(let i=0;i<14000;i++){
        const fatti=disegni;window.__passo();
        if(disegni===fatti)continue;
        const s=H.replay.osservaReplay?.(),fase=s?.fase==='replay'?'replay':s?.esultanza?'esultanza':'diretta';
        if(leggeriOra())o.rimastiAddosso++;if(sempliciOra()||programmaOra())o.pelleRimasta++;
        if(fase!=='diretta'){o[fase].quadri++;o[fase].leggeri=Math.max(o[fase].leggeri,nelDisegno);o[fase].semplici=Math.max(o[fase].semplici,sempliciNelDisegno,programmaNelDisegno);}
        else if(G.state==='play'){
          // la regola, rifatta qui: sotto 21 puntini di testa leggero, da 24 in su completo
          const alt=H.renderer.domElement.clientHeight,scala=alt/(2*Math.tan(H.camera.fov*Math.PI/360));let visti=0,leggeri=0;
          for(const p of campo()){
            if(!p.mesh.g.visible)continue;
            const K=p.mesh.corpo;K.ossa.testa.getWorldPosition(v).applyMatrix4(H.camera.matrixWorldInverse);const px=v.z<0?.24*scala/-v.z:Infinity;
            visti++;if(K.campoLeggero)leggeri++;
            if((px<D.DETTAGLIO_CAMPO.leggero-.01&&!K.campoLeggero)||(px>=D.DETTAGLIO_CAMPO.pieno+.01&&K.campoLeggero))o.diretta.sbagliati++;
            if(prima.has(p)&&prima.get(p)!==!!K.campoLeggero)o.cambi++;prima.set(p,!!K.campoLeggero);
          }
          o.diretta.quadri++;if(visti&&leggeri===visti&&nelDisegno===visti)o.diretta.tuttiLeggeri++;if(sempliciNelDisegno!==nelDisegno||lontaniNelDisegno!==nelDisegno||programmaNelDisegno!==nelDisegno)o.diretta.pelleDiversa++;
          if(i>=QUADRO_FOTO&&!o.foto){
            // triangoli disegnati davvero: come li vede chi gioca, con tutti i modelli completi, e senza giocatori (pubblico e piscina)
            const conta=f=>{H.renderer.info.reset();f();return {tri:H.renderer.info.render.triangles,chiamate:H.renderer.info.render.calls};};
            H.renderer.render=vero;
            const gioco=conta(()=>H.__ridisegna()),completi=conta(()=>vero(S.scene,H.camera));
            const visibili=campo().map(p=>p.mesh.g.visible),ombre=S.scene.children.filter(x=>x.userData.ombraDallaPosa);
            for(const p of campo())p.mesh.g.visible=false;for(const x of ombre)x.visible=false;
            const senzaGiocatori=conta(()=>vero(S.scene,H.camera));campo().forEach((p,k)=>{p.mesh.g.visible=visibili[k];});for(const x of ombre)x.visible=true;
            // le gambe: per ogni giocatore una camera vicina, alta e di lato; si guarda il puntino dove stanno ginocchia e piedi immersi,
            // con i corpi e senza: se è uguale la gamba non si vede. La macchia si calcola con i giocatori al loro posto, poi si tolgono i corpi.
            const gl=H.renderer.getContext(),W=H.renderer.domElement.width,Hh=H.renderer.domElement.height,punto=new Uint8Array(4);
            const C=new H.camera.constructor(30,H.camera.aspect,.05,80),nuova={...A.ombraCorpi.value},SPENTA={x:0,y:0,z:0,w:0};
            const mostra=si=>campo().forEach((p,k)=>{p.mesh.g.visible=si&&visibili[k];});
            const diverso=(a,c)=>a.filter((q,k)=>Math.max(Math.abs(q[0]-c[k][0]),Math.abs(q[1]-c[k][1]),Math.abs(q[2]-c[k][2]))>12).length;
            let punti=0,siVedonoOra=0,siVedevanoPrima=0;const gambe=[];
            for(const p of campo().filter((p,k)=>visibili[k]).slice(0,10)){
              const O=p.mesh.corpo.ossa,qui=[];
              O.bacino.getWorldPosition(v);const cx=v.x,cz=v.z;
              C.position.set(cx+2.6,3.4,cz+2.6);C.lookAt(cx,-.3,cz);C.updateMatrixWorld();
              for(const nome of ['gambaD','gambaS','piedeD','piedeS']){
                O[nome].getWorldPosition(v);if(v.y>-.45)continue;const giu=-v.y;
                v.project(C);if(Math.abs(v.x)>.9||Math.abs(v.y)>.9)continue;
                qui.push([Math.round((v.x+1)/2*W),Math.round((v.y+1)/2*Hh),giu]);
              }
              if(!qui.length)continue;
              const scatta=(acqua,corpi)=>{
                Object.assign(A.ombraCorpi.value,acqua);mostra(true);S.aggiornaOmbreAcqua(H.allPlayers,null,C);mostra(corpi);vero(S.scene,C);
                return qui.map(([x,y])=>{gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,punto);return [punto[0],punto[1],punto[2]];});
              };
              const conOra=scatta(nuova,true),acquaOra=scatta(nuova,false),conPrima=scatta(SPENTA,true),acquaPrima=scatta(SPENTA,false);
              punti+=qui.length;siVedonoOra+=diverso(conOra,acquaOra);siVedevanoPrima+=diverso(conPrima,acquaPrima);
              qui.forEach((q,k)=>gambe.push({giu:+q[2].toFixed(2),con:conOra[k],acqua:acquaOra[k],prima:conPrima[k]}));
            }
            mostra(true);Object.assign(A.ombraCorpi.value,nuova);S.aggiornaOmbreAcqua(H.allPlayers,null,H.camera);
            const mossa=window.__acquaMossa(H,S,vero,campo);
            // il film prima della gara (pregara.js, lottoAcqua): pezzi suoi con il materiale del contatto, senza il lavoro delle gambe. Lì il
            // contatto deve essere quello di prima: uguale a un pezzo con lavoro 0, diverso da uno con l'acqua mossa
            const Geo=Object.getPrototypeOf(Object.getPrototypeOf(S.contatti.geometry)).constructor,Attr=S.contatti.geometry.attributes.aForza.constructor,Lotto=S.contatti.constructor,M4=S.contatti.matrixWorld.constructor;
            const pezzo=(lavoro,lato)=>{const g=new Geo();g.setIndex(S.contatti.geometry.index);for(const k of ['position','uv'])g.setAttribute(k,S.contatti.geometry.getAttribute(k));
              g.setAttribute('aForza',new Attr(new Float32Array([.8]),1));g.setAttribute('aVel',new Attr(new Float32Array([.2]),1));if(lavoro!==null)g.setAttribute('aLavoro',new Attr(new Float32Array([lavoro]),1));
              const m=new Lotto(g,S.contatti.material,1);m.frustumCulled=false;m.setMatrixAt(0,new M4().makeScale(lato,1,lato).setPosition(0,.016,0));return m;};
            const scena2=new S.scene.constructor(),C2=new H.camera.constructor(30,H.camera.aspect,.05,80);C2.position.set(0,5,0);C2.up.set(0,0,-1);C2.lookAt(0,0,0);C2.updateMatrixWorld();
            const L2=Math.min(240,Hh-2)&~1,foto2=m=>{scena2.add(m);vero(scena2,C2);scena2.remove(m);const b=new Uint8Array(L2*L2*4);gl.readPixels(Math.floor((W-L2)/2),Math.floor((Hh-L2)/2),L2,L2,gl.RGBA,gl.UNSIGNED_BYTE,b);m.geometry.dispose();return b;};
            const delFilm=foto2(pezzo(null,.5)),fermo=foto2(pezzo(0,.5)),mosso=foto2(pezzo(.8,.5*S.ACQUA_MOSSA.ampio));
            const diversi=(a,c)=>{let n=0;for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-c[k])+Math.abs(a[k+1]-c[k+1])+Math.abs(a[k+2]-c[k+2])>6)n++;return n;};
            const film={daFermo:diversi(delFilm,fermo),daMosso:diversi(delFilm,mosso),acceso:diversi(delFilm,new Uint8Array(delFilm.length).fill(delFilm[0])),punti:L2*L2};
            // il programma dei corpi: la dissolvenza è davvero dentro il disegno
            const sorgenti=H.renderer.info.programs.map(pr=>gl.getShaderSource(pr.fragmentShader)||'');
            // v2.99: i programmi dei corpi. Quello di tutti ha il conto della pelle; quello di chi è lontano (CORPO_LONTANO) non deve avere né la pelle,
            // né il suo interruttore, né la luce della piega del gomito, né le forme del viso: solo il fisico del giocatore
            const vertici=H.renderer.info.programs.map(pr=>gl.getShaderSource(pr.vertexShader)||'').filter(x=>/uFisicoAtleta/.test(x)&&/scartoFisicoAtleta\(position/.test(x)),diLontano=vertici.filter(x=>/#define CORPO_LONTANO/.test(x));
            o.foto={quadro:i,gioco,completi,senzaGiocatori,punti,siVedonoOra,siVedevanoPrima,gambe,mossa,film,programmi:{conPelle:vertici.filter(x=>!/#define CORPO_LONTANO/.test(x)&&/bool pelleViva=pelleSemplice<\.5;/.test(x)&&/indiceBraccio/.test(x)).length,
              lontani:diLontano.length,lontaniPesanti:diLontano.filter(x=>/pelleTavole|pelleSemplice|pelleViva|indiceBraccio|#define USE_MORPHTARGETS/.test(x)).length},
              dissolvenza:sorgenti.filter(x=>/void main\(\)[\s\S]*dissolviCorpo\(vPosAcqua\);/.test(x)).length,acqua:nuova};
            H.renderer.render=finto;
          }
        }
        if(o.replay.quadri>60&&fase==='diretta'&&o.foto)break;
      }
      // la soglia, a mano: vicino completo, lontano leggero, in mezzo resta quello di prima
      const p=campo().find(q=>q.mesh.g.visible),K=p.mesh.corpo,C=new H.camera.constructor(32,844/390,.05,200),scala=390/(2*Math.tan(16*Math.PI/180)),testa=new Vec();
      K.ossa.testa.getWorldPosition(testa);
      const a=px=>{C.position.copy(testa).add(new Vec(0,.3,1).normalize().multiplyScalar(.24*scala/px));C.lookAt(testa);C.updateMatrixWorld();D.vestiLeggeri([p],null,C,390,false);const l=leggero(K);D.svestiLeggeri();return l;};
      o.soglia={lontano:a(12),inMezzoDaLontano:a(22.5),vicino:a(40),inMezzoDaVicino:a(22.5),lontanoDiNuovo:a(12)};
      // v2.97, il terzo livello: sotto 15 puntini lontano (ossa da sole, niente viso), da 17 in su leggero con pelle e viso, in mezzo resta com'era
      const livello=px=>{C.position.copy(testa).add(new Vec(0,.3,1).normalize().multiplyScalar(.24*scala/px));C.lookAt(testa);C.updateMatrixWorld();D.vestiLeggeri([p],null,C,390,false);
        const g=K.maglia.geometry,nome=(g===K.geometriaLontana?'lontano':g===K.geometriaCampo?'leggero':'pieno')+(K.u.pelleSemplice.value?'+ossa':'')+(K.maglia.material===K.materialeLontano?'+programma':'');D.svestiLeggeri();
        return nome+(K.maglia.material===K.materialeLontano||K.materialeVero?' (materiale rimasto)':'');};
      o.livelli=[livello(12),livello(16),livello(19),livello(16),livello(12)];
      D.vestiLeggeri(campo(),null,H.camera,390,true);o.tuttoPieno=leggeriOra();D.svestiLeggeri();o.dopoSvesti=leggeriOra();
      o.limiti=D.DETTAGLIO_CAMPO;o.campo=campo().length;o.stato=G.state;
      o.forme={completa:K.geometriaCompleta.morphAttributes.position?.length||0,leggera:K.geometriaCampo.morphAttributes.position?.length||0,lontana:K.geometriaLontana.morphAttributes.position?.length||0,
        stessiPunti:K.geometriaLontana.attributes.position===K.geometriaCampo.attributes.position,triangoliLontani:K.geometriaLontana.index.count/3,triangoliLeggeri:K.geometriaCampo.index.count/3};
      return o;
    },{QUADRO_FOTO});
    await page.close();
    if(guasti.length)errori.push('errori nella pagina: '+guasti.slice(0,3).join(' | '));
    const f=r.foto;
    if(!f)errori.push('nessuna immagine di gioco misurata');
    else{
      note.push(`vista TV: ${f.gioco.tri} triangoli disegnati (con i modelli completi ${f.completi.tri}), ${f.gioco.chiamate} chiamate; gambe viste in ${f.siVedonoOra} punti su ${f.punti} (con l'acqua di prima ${f.siVedevanoPrima})`);
      if(!(f.gioco.tri<LIMITI.vistaLarga))errori.push(`vista TV: ${f.gioco.tri} triangoli disegnati (limite ${LIMITI.vistaLarga})`);
      if(!(f.completi.tri-f.gioco.tri>=LIMITI.tolti))errori.push(`con il modello leggero si tolgono solo ${f.completi.tri-f.gioco.tri} triangoli (attesi almeno ${LIMITI.tolti})`);
      if(!(f.gioco.chiamate<LIMITI.chiamate))errori.push(`vista TV: ${f.gioco.chiamate} chiamate di disegno (limite ${LIMITI.chiamate})`);
      if(f.gioco.chiamate!==f.completi.chiamate)errori.push(`il modello leggero cambia il numero di chiamate di disegno: ${f.completi.chiamate} → ${f.gioco.chiamate}`);
      if(f.dissolvenza<1)errori.push('nel programma che disegna i corpi manca la dissolvenza sott’acqua (dissolviCorpo): three.js ha cambiato nome a clipping_planes_fragment?');
      if(f.punti<12)errori.push(`solo ${f.punti} ginocchia e piedi immersi nell'immagine di prova: non basta per giudicare l'acqua`);
      else{
        // qualche puntino resta diverso per forza: davanti a un ginocchio può passare un braccio, o un altro giocatore
        // dove passa altro davanti (un braccio, una corsia) il colore è lo stesso con l'acqua di adesso e con quella di prima: quei punti non contano
        const gambe=f.gambe.filter(g=>g.con.some((c,k)=>Math.abs(c-g.prima[k])>3)),somma=c=>c[0]+c[1]+c[2];
        const viste=gambe.filter(g=>Math.max(...g.con.map((c,k)=>Math.abs(c-g.acqua[k])))>12),ombre=viste.filter(g=>g.con[2]-g.con[0]>=LIMITI.azzurro&&somma(g.con)<somma(g.acqua));
        note.push(`gambe immerse: viste in ${viste.length} punti su ${gambe.length}, in ${ombre.length} come un'ombra azzurra più scura dell'acqua`);
        if(!(viste.length>=gambe.length*.5))errori.push(`sott'acqua le gambe non si vedono (mezzi busti): viste solo in ${viste.length} punti su ${gambe.length}`);
        if(!(ombre.length>=viste.length*.9))errori.push(`sott'acqua le gambe non sono un'ombra: solo ${ombre.length} punti su ${viste.length} sono azzurri e più scuri dell'acqua`);
        if(!(f.siVedevanoPrima>=f.punti*.6))errori.push(`la prova non distingue le gambe: con l'acqua di prima le vede solo in ${f.siVedevanoPrima} punti su ${f.punti}`);
      }
    }
    if(f){
      // l'acqua mossa attorno ai giocatori e il contatto del film
      const m=f.mossa;
      note.push(`acqua mossa: chiara in ${(100*m.chiari/m.tutti).toFixed(1)}% del quadrato attorno a ${m.giocatori} giocatori; lavoro delle gambe su ${m.conLavoro} di ${m.inAcqua} in acqua`);
      if(m.conLavoro!==m.inAcqua)errori.push(`acqua mossa: il lavoro delle gambe è su ${m.conLavoro} giocatori, in acqua ce ne sono ${m.inAcqua}`);
      if(m.fuoriMisura)errori.push(`acqua mossa: ${m.fuoriMisura} valori del lavoro fuori da 0-1`);
      if(!(m.giocatori>=8&&m.chiari>=m.tutti*LIMITI.schiuma))errori.push(`attorno ai giocatori l'acqua è piatta: chiara solo in ${(100*m.chiari/m.tutti).toFixed(1)}% del quadrato attorno a ${m.giocatori} giocatori (attesi almeno ${100*LIMITI.schiuma}%)`);
      if(!(f.film.acceso>50))errori.push('il pezzo di contatto della prova non si disegna: la prova sul film non vale');
      else if(f.film.daFermo)errori.push(`il contatto del film prima della gara non è più quello di prima: ${f.film.daFermo} puntini su ${f.film.punti} diversi dal contatto senza acqua mossa`);
      if(!(f.film.daMosso>200))errori.push(`la prova non distingue l'acqua mossa dal contatto di prima (${f.film.daMosso} puntini diversi)`);
    }
    if(!(r.diretta.quadri>300))errori.push(`solo ${r.diretta.quadri} immagini di gioco viste`);
    if(r.diretta.sbagliati)errori.push(`${r.diretta.sbagliati} scelte del modello contro la regola (sotto ${r.limiti.leggero} puntini leggero, da ${r.limiti.pieno} completo)`);
    if(!(r.diretta.tuttiLeggeri>=r.diretta.quadri*.8))errori.push(`nella vista TV solo ${r.diretta.tuttiLeggeri} immagini su ${r.diretta.quadri} hanno tutti i giocatori leggeri`);
    if(!(r.cambi<=r.diretta.quadri*.05))errori.push(`${r.cambi} cambi di modello in ${r.diretta.quadri} immagini: i giocatori sulla soglia cambiano modello di continuo`);
    if(!(r.esultanza.quadri>20&&r.replay.quadri>60))errori.push(`esultanza e replay non visti (${r.esultanza.quadri} e ${r.replay.quadri} immagini): la prova non ha controllato la definizione alta`);
    if(r.esultanza.leggeri||r.replay.leggeri)errori.push(`modello leggero nell'esultanza (${r.esultanza.leggeri}) o nel replay (${r.replay.leggeri}): lì la definizione deve restare alta`);
    if(r.rimastiAddosso)errori.push(`in ${r.rimastiAddosso} immagini il modello leggero è rimasto addosso dopo il disegno: il resto del gioco deve trovare quello completo`);
    // 8. chi è lontano salta la pelle attaccata alle ossa e le forme del viso, solo nel disegno
    if(r.diretta.pelleDiversa)errori.push(`in ${r.diretta.pelleDiversa} immagini della vista TV i giocatori leggeri non sono tutti lontani, portati dalle ossa da sole e senza le forme del viso`);
    if(r.esultanza.semplici||r.replay.semplici)errori.push(`pelle spenta nell'esultanza (${r.esultanza.semplici}) o nel replay (${r.replay.semplici}): lì le correzioni devono restare`);
    if(r.pelleRimasta)errori.push(`in ${r.pelleRimasta} immagini la pelle è rimasta spenta, o il programma di chi è lontano addosso, dopo il disegno`);
    if(!(r.forme.completa>0&&r.forme.leggera===r.forme.completa&&r.forme.lontana===0&&r.forme.stessiPunti))errori.push(`forme del viso: ${r.forme.completa} nel modello completo, ${r.forme.leggera} in quello leggero (le stesse), ${r.forme.lontana} in quello lontano (nessuna); stessi punti: ${r.forme.stessiPunti}`);
    // v2.99: chi è lontano ha la lista corta (modelli/lontano-indici.json), almeno un terzo di triangoli in meno di quella leggera
    if(!(r.forme.triangoliLontani>0&&r.forme.triangoliLontani<.65*r.forme.triangoliLeggeri))errori.push(`chi è lontano ha ${r.forme.triangoliLontani} triangoli, il modello leggero ${r.forme.triangoliLeggeri}: attesa la lista corta`);
    if(r.livelli.join(' ')!=='lontano+ossa+programma lontano+ossa+programma leggero leggero lontano+ossa+programma')errori.push('il terzo livello non tiene (teste di 12, 16, 19, 16, 12 puntini): '+r.livelli.join(' '));
    if(f&&!(f.programmi.lontani>=1&&f.programmi.lontaniPesanti===0&&f.programmi.conPelle>=1))errori.push(`programmi dei corpi: ${f.programmi.conPelle} con la pelle (almeno uno), ${f.programmi.lontani} di chi è lontano (almeno uno), di cui ${f.programmi.lontaniPesanti} con dentro ancora la pelle, la luce del gomito o le forme del viso (nessuno)`);
    note.push(`chi è lontano: programma suo senza pelle, luce del gomito e forme del viso, solo nel disegno (${r.forme.completa} forme nel modello completo e in quello leggero, ${r.forme.lontana} in quello lontano); teste di 12, 16, 19, 16, 12 puntini: ${r.livelli.join(', ')}`);
    const s=r.soglia;
    if(!(s.lontano&&s.inMezzoDaLontano&&!s.vicino&&!s.inMezzoDaVicino&&s.lontanoDiNuovo))errori.push('la soglia non tiene: '+JSON.stringify(s));
    if(r.tuttoPieno||r.dopoSvesti)errori.push(`con la definizione alta chiesta ${r.tuttoPieno} giocatori restano leggeri; dopo il disegno ${r.dopoSvesti}`);
    note.push(`gioco: ${r.diretta.tuttiLeggeri} immagini su ${r.diretta.quadri} con tutti leggeri, ${r.cambi} cambi di modello; esultanza ${r.esultanza.quadri} e replay ${r.replay.quadri} immagini, leggeri ${r.esultanza.leggeri} e ${r.replay.leggeri}`);
    // ---- gli interruttori: il modello completo e l'acqua di prima, e il pubblico identico
    const {page:p2,guasti:g2}=await pagina('?senza=leggeri,ombra,schiuma');
    const q=await p2.evaluate(async({quadro})=>{
      const H=window.__pallanuoto,St=await import('/src/stato.js'),S=await import('/src/grafica/scena.js'),A=await import('/src/grafica/sottacqua.js'),G=St.game;
      const vero=H.renderer.render.bind(H.renderer),campo=()=>H.allPlayers.filter(p=>p.mesh?.corpo?.maglia&&!p.mesh.riserva);
      let massimo=0;H.renderer.render=()=>{massimo=Math.max(massimo,campo().filter(p=>p.mesh.corpo.maglia.geometry!==p.mesh.corpo.geometriaCompleta).length);};
      H.replay.forzaRegistrazione=true;
      H.scegliSquadre('ITA','HUN');H.imposta('len','480');H.imposta('visuale','tv');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
      for(let i=0;i<=quadro;i++)window.__passo();
      const conta=f=>{H.renderer.info.reset();f();return H.renderer.info.render.triangles;};
      H.renderer.render=vero;const gioco=conta(()=>H.__ridisegna());
      // il resto della scena (pubblico, piscina, arbitro, palla): senza i giocatori e senza le loro ombre e macchie, che qui sono di meno
      const visibili=campo().map(p=>p.mesh.g.visible),ombre=S.scene.children.filter(x=>x.userData.ombraDallaPosa);
      for(const p of campo())p.mesh.g.visible=false;for(const x of ombre)x.visible=false;
      const senzaGiocatori=conta(()=>vero(S.scene,H.camera));campo().forEach((p,k)=>{p.mesh.g.visible=visibili[k];});for(const x of ombre)x.visible=true;
      const mossa=window.__acquaMossa(H,S,vero,campo);
      return {massimo,gioco,senzaGiocatori,mossa,acqua:{...A.ombraCorpi.value},senza:{...H.misura.senza},stato:G.state};
    },{quadro:f?.quadro??QUADRO_FOTO});
    await p2.close();
    if(g2.length)errori.push('errori nella pagina con gli interruttori: '+g2.slice(0,3).join(' | '));
    if(!q.senza.leggeri||!q.senza.ombra||!q.senza.schiuma)errori.push('?senza=leggeri,ombra,schiuma non accende gli interruttori');
    if(q.mossa.conLavoro)errori.push(`con ?senza=schiuma ${q.mossa.conLavoro} giocatori hanno ancora l'acqua mossa`);
    if(f&&!(f.mossa.chiari/f.mossa.tutti>=LIMITI.schiumaPiu*q.mossa.chiari/q.mossa.tutti))errori.push(`l'acqua mossa non si distingue dal solo contatto: chiara in ${(100*f.mossa.chiari/f.mossa.tutti).toFixed(1)}% del quadrato, con ?senza=schiuma in ${(100*q.mossa.chiari/q.mossa.tutti).toFixed(1)}%`);
    else if(f)note.push(`con ?senza=schiuma resta il contatto di prima: chiaro in ${(100*q.mossa.chiari/q.mossa.tutti).toFixed(1)}% del quadrato`);
    if(q.massimo)errori.push(`con ?senza=leggeri ${q.massimo} giocatori si disegnano ancora leggeri`);
    // ?senza=larga: leggeri sì, ma con la pelle e le forme del viso come nella v2.96
    { const {page:p3,guasti:g3}=await pagina('?senza=larga');
      const l=await p3.evaluate(async({quadro})=>{
        const H=window.__pallanuoto,St=await import('/src/stato.js'),G=St.game,campo=()=>H.allPlayers.filter(p=>p.mesh?.corpo?.maglia&&!p.mesh.riserva);
        let leggeri=0,semplici=0;H.renderer.render=()=>{leggeri=Math.max(leggeri,campo().filter(p=>p.mesh.corpo.maglia.geometry===p.mesh.corpo.geometriaCampo).length);semplici=Math.max(semplici,campo().filter(p=>p.mesh.corpo.u.pelleSemplice.value===1||p.mesh.corpo.maglia.geometry===p.mesh.corpo.geometriaLontana||p.mesh.corpo.maglia.material===p.mesh.corpo.materialeLontano).length);};
        H.scegliSquadre('ITA','HUN');H.imposta('len','480');H.imposta('visuale','tv');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
        for(let i=0;i<=quadro;i++)window.__passo();
        return {leggeri,semplici,forme:campo()[0].mesh.corpo.geometriaCampo.morphAttributes.position?.length||0,senza:{...H.misura.senza}};
      },{quadro:f?.quadro??QUADRO_FOTO});
      await p3.close();
      if(g3.length)errori.push('errori nella pagina con ?senza=larga: '+g3.slice(0,3).join(' | '));
      if(!l.senza.larga)errori.push('?senza=larga non accende l’interruttore');
      if(!(l.leggeri>0&&l.semplici===0&&l.forme>0))errori.push(`con ?senza=larga: ${l.leggeri} leggeri nel disegno (devono esserci), ${l.semplici} lontani o con la pelle spenta (nessuno), ${l.forme} forme del viso (devono esserci)`);
      else note.push(`con ?senza=larga ${l.leggeri} leggeri nel disegno, tutti con la pelle e le ${l.forme} forme del viso`); }
    if(q.acqua.x||q.acqua.z||q.acqua.w)errori.push('con ?senza=ombra l’acqua non è quella di prima: '+JSON.stringify(q.acqua));
    if(f){
      if(q.senzaGiocatori!==f.senzaGiocatori.tri)errori.push(`pubblico e piscina non sono gli stessi di prima: ${f.senzaGiocatori.tri} triangoli senza i giocatori, ${q.senzaGiocatori} con il modello completo`);
      else note.push(`pubblico e piscina identici con e senza il modello leggero (${q.senzaGiocatori} triangoli senza i giocatori)`);
    }
  }
}finally{await browser.close();await server.close();}
for(const n of note)console.log('  '+n);
if(errori.length){console.error('\nGIOCATORI LEGGERI E ACQUA: '+errori.length+' problemi');for(const e of errori)console.error(' - '+e);process.exit(1);}
console.log('OK  giocatori leggeri solo nella vista larga, senza i conti che non si vedono; completi nell’esultanza e nel replay; sott’acqua le gambe sono un’ombra e attorno al corpo l’acqua è mossa');
