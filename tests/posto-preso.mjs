// POSTO PRESO (v2.77, ia.js `postoPreso`, POSTO_PRESO in taratura.js). Ale: «se con un giocatore in attacco che comando io va in posizione 1
// anche se dovrebbe ricoprire la posizione 2, non ha senso che il giocatore di posizione 1 mi venga addosso. Ma dovrebbe rimanere in
// posizione 2 … oppure per quell'azione l'attacco rimane quello», «vale … sia per quando lo comando io, sia quando lo comanda l'AI».
// Si gioca davvero, con le frecce: chi porta palla va sul posto di un compagno e si guarda dove finisce il compagno.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    let ora=0,seme=277;
    window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
    performance.now=()=>ora;window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__avanza=n=>{const H=window.__pallanuoto,disegna=H.renderer.render;H.renderer.render=()=>{};
      try{for(let i=0;i<n;i++){ora+=1000/60;window.__raf(ora);}}finally{H.renderer.render=disegna;}};
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  await page.evaluate(async()=>{
    const [I,C,E,Q,R]=await Promise.all(['input','controllo','entrate','schemi','regole'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=H.game,B=H.ball;let n=0;
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    // numero della posizione (manuale FIN) → indice dell'atleta che la occupa alla partenza
    const NUM={1:2,2:4,3:6,4:5,5:3,6:1};
    window.__s={
      punto(num){const t=this.a,f=Q.schemaSquadra(t).attacco[NUM[num]-1];return {x:12.5*t.dir-t.dir*f[0],z:f[1]*t.dir};},
      // tutti al loro posto nell'attacco schierato (o «lontano» m più indietro, in ripartenza); i difensori fermi a un metro e mezzo
      prepara({mio=2,computer=false,lontano=0,menoUno=false,sulPosto=0}={}){
        I.resetInput();C.resetTap();H.replay.interrompiReplay();
        const a=H.teams[computer?1:0],d=H.teams[computer?0:1];
        Object.assign(G,{state:'play',autoplay:false,time:100+ ++n*60,clock:300,shot:28,period:1,after:null,fermoFallo:null,penalty:null,rigoriFinali:null,
          possTeam:a,possT:100+n*60-6,passaggi:0,scattando:false,sfida:null});
        H.fight.active=false;
        for(const t of H.teams){E.resetDisposizioneTattica(t);Q.applicaSchema(t,Q.copiaSchema('arco'));
          Object.assign(t,{human:t.idx===0,dir:t.idx===0?1:-1,timeouts:0,cambio:null,coda:[],prossimoControllo:Infinity,contro:null,postoPreso:null});}
        for(const q of H.allPlayers)Object.assign(q,{vx:0,vz:0,fx:q.team.dir,fz:0,act:null,cut:null,girata:null,charging:false,chargeT:0,oriz:0,excluded:false,uscendo:false,
          stamina:1,pressatoUntil:0,stunUntil:0,tackleCD:0,colpi:[],freeThrow:false,autobattuta:null,qte:null});
        const gx=12.5*a.dir;
        for(const q of a.players){ if(q.isGK){q.x=-gx+a.dir*.8;q.z=0;continue;} const f=Q.schemaSquadra(a).attacco[q.i-1];q.x=gx-a.dir*(f[0]+lontano);q.z=f[1]*a.dir; }
        for(const q of d.players){ if(q.isGK){q.x=gx-a.dir*.7;q.z=0;continue;} const u=a.players[q.i];
          const f=Q.schemaSquadra(a).attacco[u.i-1],ux=gx-a.dir*f[0],uz=f[1]*a.dir,l=Math.hypot(gx-ux,uz)||1;q.x=ux+(gx-ux)/l*1.5;q.z=uz-uz/l*1.5;q.stunUntil=G.time+100; }
        if(menoUno){const e=d.players[3];e.excluded=true;e.exclUntil=G.time+18;e.x=-gx;e.z=9;}
        const p=a.players[NUM[mio]];this.a=a;this.p=p;
        if(sulPosto){const P=this.punto(sulPosto);p.x=P.x;p.z=P.z;p.stunUntil=G.time+3;const b=a.players[NUM[sulPosto]];b.x=P.x-a.dir*3;b.z=P.z;}
        R.giveBall(p);B.x=p.x;B.z=p.z;G.possT=G.time-6;B.holdTime=.3;
        a.contro=lontano?{t0:G.time,fino:G.time+12,schema:'base'}:null;
        if(!computer)H.__setCtrl(p);
        return this.stato();
      },
      stato(){const a=this.a,p=this.p,o={t:G.time,posti:{},scambi:a.postoPreso?.scambi||0,gioco:G.state==='play'&&B.holder===p,contro:!!a.contro};
        for(const q of a.players)if(!q.isGK)o.posti[q.i]={n:Q.numeroPosizione(E.postoAttacco(q)),x:q.x,z:q.z};
        o.io=o.posti[p.i];o.dallaPorta=Math.abs(12.5*a.dir-p.x);return o;}
    };
  });
  const NUM={1:2,2:4,3:6,4:5,5:3,6:1},tasti={};
  const premi=async(k,giu)=>{if(!!tasti[k]===giu)return;tasti[k]=giu;await page.keyboard[giu?'down':'up'](k);};
  const guida=async(dx,dz)=>{const l=Math.hypot(dx,dz),va=l>.25;      // freccia destra = verso la porta di destra, freccia su = z negativo
    await premi('ArrowRight',va&&dx/l>.38);await premi('ArrowLeft',va&&dx/l<-.38);await premi('ArrowDown',va&&dz/l>.38);await premi('ArrowUp',va&&dz/l<-.38);};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // gioca una scena: «tappe» = punti da toccare senza fermarsi, poi ci si ferma sul posto «verso»
  async function gioca({nome,verso,tappe=[],secondi=9,...opzioni}){
    await page.evaluate(o=>window.__s.prepara(o),opzioni);
    const arrivo=verso?await page.evaluate(v=>window.__s.punto(v),verso):null,coda=[...tappe];
    let ultimo=null,primoScambio=null,vicino=0,pausa=0;
    for(let k=0;k<secondi*10;k++){
      const st=await page.evaluate(()=>{window.__avanza(6);return window.__s.stato();});
      assert.ok(st.gioco,nome+': la palla resta a chi la porta '+JSON.stringify(st));
      if(coda.length&&dist(st.io,coda[0])<.9)pausa=(coda.shift().ferma||0)*10;
      const meta=coda[0]||arrivo;
      if(pausa-->0)await guida(0,0);else if(meta)await guida(meta.x-st.io.x,meta.z-st.io.z);
      if(st.scambi&&!primoScambio)primoScambio={t:st.t,dallaPorta:st.dallaPorta,contro:st.contro};
      const altri=Object.values(st.posti).filter(q=>q!==st.io).map(q=>dist(q,st.io));
      if(primoScambio&&st.t-primoScambio.t>2.5&&Math.min(...altri)<1.5)vicino++;
      ultimo=st;
    }
    for(const k of Object.keys(tasti))await premi(k,false);
    return {nome,...ultimo,primoScambio,vicinoDopo:vicino/10,arrivo,posto:n=>Object.values(ultimo.posti).find(q=>q.n===n),di:num=>ultimo.posti[NUM[num]]};
  }
  const P=async(num,o={})=>{await page.evaluate(o=>window.__s.prepara(o),o);return page.evaluate(v=>window.__s.punto(v),num);};
  const esiti=[];
  // 1. attacco schierato: chi ha la posizione 2 porta la palla sulla 1; il compagno della 1 prende la 2 e ci resta
  for(const [mio,verso] of [[2,1],[3,4],[1,2]]){
    const r=await gioca({nome:`schierato ${mio}→${verso}`,mio,verso}),ex=r.di(verso),punto=await P(mio);
    assert.equal(r.scambi,1,r.nome+': un solo scambio');
    assert.equal(r.io.n,verso,r.nome+': chi porta palla tiene il posto dove si è messo');
    assert.equal(ex.n,mio,r.nome+': il compagno prende il posto rimasto libero');
    for(const k of [1,2,3,4,5,6])if(k!==mio&&k!==verso)assert.equal(r.di(k).n,k,r.nome+': gli altri non cambiano posto');
    assert.ok(dist(ex,punto)<1.5,r.nome+': il compagno è arrivato al posto libero '+JSON.stringify([ex,punto]));
    assert.ok(dist(ex,r.io)>3,r.nome+': e non sta addosso a chi ha la palla '+dist(ex,r.io).toFixed(2));
    assert.equal(r.vicinoDopo,0,r.nome+': dopo lo scambio nessun compagno resta entro 1,5 m');
    esiti.push(`${r.nome}: ${dist(ex,r.io).toFixed(1)} m`);
  }
  // 2. a catena: dalla 3 ci si ferma sulla 2 e poi si va sulla 1; ognuno si sposta di un posto solo (chi aveva la 1 non attraversa fino alla 3)
  { const p2=await P(2),r=await gioca({nome:'a catena 3→2→1',mio:3,verso:1,tappe:[{x:p2.x-.6,z:p2.z-.9,ferma:1.2}],secondi:13}),p3=await P(3);
    assert.equal(r.scambi,2,r.nome+': due scambi');
    assert.equal(r.io.n,1);assert.equal(r.di(1).n,2,r.nome+': chi aveva la 1 prende la 2');assert.equal(r.di(2).n,3,r.nome+': chi aveva la 2 prende la 3');
    assert.ok(dist(r.di(1),p2)<1.5&&dist(r.di(2),p3)<1.5,r.nome+': tutti e due arrivati '+JSON.stringify([r.di(1),r.di(2)]));
    for(const k of [4,5,6])assert.equal(r.di(k).n,k,r.nome+': gli altri non cambiano posto'); }
  // 3. il centroboa resta il centroboa
  { const r=await gioca({nome:'verso il centro',mio:3,verso:6,secondi:6});
    assert.equal(r.scambi,0,r.nome+': nessuno scambio');assert.equal(r.di(6).n,6);assert.equal(r.io.n,3); }
  // 4. con l'uomo in più i posti sono quelli dello schema di superiorità: non si tocca niente
  { const r=await gioca({nome:'uomo in più',mio:2,verso:1,menoUno:true,secondi:6});
    assert.equal(r.scambi,0,r.nome+': nessuno scambio'); }
  // 5. ripartenza: chi porta palla nuota nella corsia della 1; il compagno prende la 2 già in viaggio, oltre i 10 m dalla porta
  { const p1=await P(1),r=await gioca({nome:'ripartenza nella corsia della 1',mio:2,verso:1,lontano:9,tappe:[{x:p1.x-12,z:6},{x:p1.x-7,z:6}],secondi:13}),ex=r.di(1),punto=await P(2);
    assert.ok(r.primoScambio?.contro&&r.primoScambio.dallaPorta>10,r.nome+': lo scambio avviene in viaggio '+JSON.stringify(r.primoScambio));
    assert.equal(r.scambi,1,r.nome+': un solo scambio');
    assert.equal(r.io.n,1);assert.equal(ex.n,2);
    assert.ok(dist(ex,punto)<1.5&&dist(ex,r.io)>3,r.nome+': il compagno è al posto libero '+JSON.stringify([ex,punto]));
    esiti.push(`${r.nome}: scambio a ${r.primoScambio.dallaPorta.toFixed(0)} m dalla porta`); }
  // 6. vale anche per il computer, con più prudenza: prende il posto solo chi si è fermato lì da più di un secondo (POSTO_PRESO.computer)
  //    (qui la palla gli resta in mano: da solo il computer la passa dopo mezzo secondo, e allora non cambia niente)
  const tieni=n=>page.evaluate(n=>{const B=window.__pallanuoto.ball;for(let k=0;k<n;k++){B.holdTime=0;window.__avanza(5);}return window.__s.stato();},n);
  { await page.evaluate(()=>window.__s.prepara({mio:2,computer:true,sulPosto:1}));
    const presto=await tieni(8);
    assert.ok(presto.gioco,'computer: ha ancora la palla '+JSON.stringify(presto));
    assert.equal(presto.scambi,0,'computer: non subito '+JSON.stringify(presto));
    const st=await tieni(14);
    assert.equal(st.scambi,1,'computer: scambio fatto '+JSON.stringify(st));
    assert.equal(st.io.n,1);assert.equal(st.posti[NUM[1]].n,2,'computer: il compagno prende il posto libero'); }
  // 7. in ripartenza il computer la corsia l'ha già scelta al recupero: nuotando in quella di un compagno non cambia posto
  { await page.evaluate(()=>{const s=window.__s;s.prepara({mio:2,computer:true,lontano:9});s.p.z=6*s.a.dir;window.__pallanuoto.ball.z=s.p.z;});
    const st=await tieni(18);
    assert.ok(st.gioco&&st.contro&&st.dallaPorta>10&&Math.abs(Math.abs(st.io.z)-6)<1.2,'computer in ripartenza: ancora in viaggio '+JSON.stringify(st.io)+' '+st.dallaPorta);
    assert.equal(st.scambi,0,'computer in ripartenza: nessuno scambio per corsia');assert.equal(st.io.n,2); }
  assert.deepEqual(errori,[]);
  console.log('PASS posto preso v2.77: '+esiti.join('; ')+'; a catena, centroboa, uomo in più e computer');
}finally{await browser.close();await server.close();}
