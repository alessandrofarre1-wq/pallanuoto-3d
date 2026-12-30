// v2.74 IL RIGORE COME NEL VIDEO E LA PALLA CHE PARTE DRITTA. Sul modello davvero disegnato, destro e mancino, chi gioca e computer:
//  - aspetta di lato, spalla libera verso la porta, braccio disteso in acqua con la mano sopra la palla, senza entrarci;
//  - si alza solo quando si lascia TIRO, fino al costume, e dal dito alla palla passa sempre lo stesso tempo: non resta mai fermo in alto;
//  - gira e chiude le spalle, si butta in avanti e il polso si chiude; il mancino fa lo stesso gesto allo specchio;
//  - nessuna giuntura fuori dalla guida e nessuno scatto, anche con fotogrammi di durata diversa;
//  - tiri, rigori e passaggi escono dalla mano in linea retta (Ale: «è come se colpisse uno scalino per poi proseguire»).
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { restaUscita, stradaUscita, USCITA_PALLA } from '../src/grafica/uscita-palla.js';

// ---- la strada della palla, senza browser
assert.equal(restaUscita(0,6),1); assert.equal(restaUscita(6,6),0); assert.equal(restaUscita(9,6),0);
{ const passi=Array.from({length:61},(_,i)=>restaUscita(i/10,6));
  assert.ok(passi.every((v,i)=>!i||v<=passi[i-1]),'la distanza dalla strada vera cala sempre'); }
{ const tira={i:1,team:'A'}, palla={vx:20,vz:0,vy:0,x:5,y:1.2,z:0,kind:'shot',shooter:tira}, o=[5,1.2,0];
  const libera=stradaUscita(palla,o,[tira]), portiere=stradaUscita(palla,o,[tira,{x:12,z:.5,isGK:true,team:'B'}]), muro=stradaUscita(palla,o,[tira,{x:8,z:.2,team:'B'}]), lontano=stradaUscita(palla,o,[tira,{x:8,z:3,team:'B'}]);
  assert.ok(libera>4&&libera<7.6,'si unisce prima della porta '+libera); assert.ok(portiere<=7-USCITA_PALLA.portiere+1e-9&&portiere<=libera,'prima del portiere');
  assert.ok(muro<=3-USCITA_PALLA.difensore+1e-9,'prima di chi può toccarla '+muro); assert.equal(lontano,libera,'chi è lontano non conta'); }

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[];
async function pagina(ritmo,seme=73){
  const page=await browser.newPage({viewport:{width:640,height:300}}); page.setDefaultTimeout(170000); page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(({ritmo,seme})=>{ if(ritmo)window.__ritmo=ritmo; let s=seme; window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;}; window.__passo=()=>{now+=1000/60;window.__raf(now);}; },{ritmo,seme});
  await page.goto(server.resolvedUrls.local[0]+'?telecronaca=0');
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  return page;
}
// Un rigore intero: `tieni` fotogrammi con TIRO premuto, oppure lo tira il computer.
const rigore=(page,caso)=>page.evaluate(async({mano,tieni,computer})=>{
  const H=window.__pallanuoto,Gi=await import('/src/grafica/giunture.js'),G=H.game,B=H.ball; H.renderer.render=()=>{};
  if(!window.__avviato){ window.__avviato=true; H.scegliSquadre('ITA','HUN'); document.getElementById('goBtn').click(); for(let i=0;i<420;i++)window.__passo(); }
  const t=H.teams[computer?1:0]; H.replay?.interrompiReplay?.(); G.autoplay=false; H.teams[0].human=true; H.teams[1].human=false;
  Object.assign(G,{state:'play',after:null,penalty:null}); for(const q of H.allPlayers)Object.assign(q,{act:null,excluded:false,charging:false,chargeT:0,stamina:1});
  const s=t.players[4], era=s.mano; s.mano=mano; H.regole.setupPenalty(t,s); G.state='play'; G.timer=0; G.after=null;
  const O=s.mesh.corpo.ossa, L=mano, d=t.dir, lato=mano==='S'?-1:1, V=o=>o.getWorldPosition(o.position.clone()), gradi=180/Math.PI;
  const tasto=t=>window.dispatchEvent(new KeyboardEvent(t,{code:'KeyK'})), f=[]; let rilascio=null, dito=null;
  for(let i=0;i<420&&(rilascio===null||i<rilascio+34);i++){
    if(!computer&&i===45)tasto('keydown'); if(!computer&&i===45+tieni){ tasto('keyup'); dito=i; }
    window.__passo(); s.mesh.g.updateWorldMatrix(true,true);
    if(rilascio===null&&B.state==='flight'&&B.shooter===s)rilascio=i;
    const sD=V(O.bracD),sS=V(O.bracS),bac=V(O.bacino),sp=V(O['brac'+L]),go=V(O['avam'+L]),ma=V(O['mano'+L]),pa=H.ball3d.position,petto=sD.clone().add(sS).multiplyScalar(.5).sub(bac);
    const q=O['mano'+L].getWorldQuaternion(O.manoD.quaternion.clone()),av=ma.clone().sub(go).normalize(),mani=s.mesh.corpo.rigoreMani?.[L];
    f.push({ i, tiene:B.holder===s, alza:!!G.arcade?.presa, giro:Math.atan2(-(sD.x-sS.x)*d*lato,Math.abs(sD.z-sS.z)*Math.sign((sD.z-sS.z)*d))*gradi, bacino:bac.y, testa:V(O.testa).y, busto:Math.atan2(petto.x*d,petto.y)*gradi,
      gomito:sp.clone().sub(go).angleTo(ma.clone().sub(go))*gradi, polso:mani?Math.asin(Math.max(-1,Math.min(1,-av.dot(mani.normale.clone().applyQuaternion(q)))))*gradi:null,
      palmo:s.mesh.corpo.prese[L].getWorldPosition(pa.clone()).distanceTo(pa), sopra:V(s.mesh.corpo.prese[L]).y-pa.y, palla:pa.toArray(), mano:ma.toArray(), gomitoDove:go.toArray(), testaDove:V(O.testa).toArray(),
      fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(s.mesh.corpo))).filter(x=>!computer||i>2).map(x=>[x.quale,Math.round(x.oltre)]) });
  }
  s.mano=era; G.penalty=null; G.after=null; for(let i=0;i<30;i++)window.__passo(); H.replay?.interrompiReplay?.();
  return { f, rilascio, dito, mano };
},caso);
const L3=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
// angolo massimo fra due passi di seguito della palla e scarto dalla retta, nei primi `n` fotogrammi fuori dalla mano
const linea=(p,n=10)=>{ const w=p.slice(0,n+1), passi=w.slice(1).map((q,i)=>q.map((v,k)=>v-w[i][k])), l=a=>Math.hypot(...a), dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
  let piega=0,scarto=0; for(let i=1;i<passi.length;i++)piega=Math.max(piega,Math.acos(Math.max(-1,Math.min(1,dot(passi[i-1],passi[i])/l(passi[i-1])/l(passi[i]))))*180/Math.PI);
  const D=w.at(-1).map((v,k)=>v-w[0][k]), q=l(D); for(const x of w){ const e=x.map((v,k)=>v-w[0][k]), t=dot(e,D)/q/q; scarto=Math.max(scarto,l(e.map((v,k)=>v-D[k]*t))); }
  return { piega, scarto }; };
// tiri e passaggi di una partita fra computer
async function volate(){
  const page=await pagina(0,33);
  const voli=await page.evaluate(async()=>{ const H=window.__pallanuoto,St=await import('/src/stato.js'),G=H.game,B=H.ball; H.renderer.render=()=>{}; H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    G.autoplay=true; St.setCtrl(null); for(const t of H.teams)t.human=false;
    const voli=[]; let v=null,prima=null,rev=null;
    for(let i=0;i<60*90;i++){ window.__passo(); H.replay.interrompiReplay(); const P=H.ball3d.position.toArray();
      if(G.state==='play'&&B.state==='flight'&&(B.kind==='shot'||B.kind==='pass')&&!B.toccoDifesa&&!B.toccoPortiere){ if(rev!==B.revisioneTiro){ rev=B.revisioneTiro; v=prima&&{kind:B.kind,p:[prima]}; if(v)voli.push(v); } if(v)v.p.push(P); }
      else v=null; prima=P; }
    return voli.filter(v=>v.p.length>9); });
  await page.close();
  for(const kind of ['pass','shot']){ const q=voli.filter(v=>v.kind===kind).map(v=>linea(v.p,9)), med=k=>q.map(x=>x[k]).sort((x,y)=>x-y)[Math.floor((q.length-1)/2)];
    console.log(`${kind==='pass'?'passaggi':'tiri'}: ${q.length}, piega ${med('piega')?.toFixed(1)}°, scarto dalla retta ${(med('scarto')*100).toFixed(1)} cm`);
    assert.ok(q.length>=(kind==='pass'?20:3)&&med('piega')<3&&med('scarto')<.055,'la palla esce dalla mano in linea retta: '+kind); }
}
try{
  const giri={}, partita=volate(); partita.catch(()=>{});
  for(const ritmo of [0,1]){
    const page=await pagina(ritmo), passo=ritmo?1/66:1/60;      // con __ritmo un fotogramma vale 1/60 di secondo di gioco, cioè 1/66 di gesto
    for(const caso of [{mano:'D',tieni:41},{mano:'S',tieni:41},{mano:'D',tieni:3},{mano:'D',computer:true},{mano:'S',computer:true}]){
      const r=await rigore(page,caso), nome=`${caso.computer?'computer':'chi gioca'} ${caso.mano}${caso.tieni?' tenuto '+caso.tieni:''}, fotogramma ${ritmo?'1/66':'1/60'}`;
      assert.ok(r.rilascio,'la palla parte: '+nome);
      const F=r.f, a=t=>F[r.rilascio+Math.round(t/passo)], n=(x,c=0)=>+x.toFixed(c), attesa=F[40], mentre=F.filter(x=>x.tiene&&x.i>38&&x.i<=(r.dito??r.rilascio-Math.round(.84/passo)));
      const dito=r.dito===null?null:(r.rilascio-r.dito)*passo, dopo=F.slice(r.rilascio,r.rilascio+30), tiene=F.filter(x=>x.tiene&&x.i>25);
      const cambio=k=>{ let m=0; for(let i=28;i<Math.min(F.length,r.rilascio+30);i++){ const v=F[i][k].map((x,j)=>(x-2*F[i-1][k][j]+F[i-2][k][j])/passo); m=Math.max(m,Math.hypot(...v)); } return m; };
      const fuori=Math.max(0,...F.slice(26).flatMap(x=>x.fuori.map(g=>g[1]))), uscita=linea(F.slice(r.rilascio-1).map(x=>x.palla));
      const m={ attesa:n(attesa.giro), gomito:n(attesa.gomito), altoPrima:n(Math.max(...mentre.map(x=>x.testa))-attesa.testa,2), palmo:[n(Math.min(...tiene.map(x=>x.palmo)),3),n(Math.max(...tiene.map(x=>x.palmo)),3)], sopra:n(Math.min(...mentre.map(x=>x.sopra)),3), dito:dito===null?null:n(dito,2),
        bacino:n(Math.max(...F.map(x=>x.bacino)),2), stacco:n(a(0).giro), chiuso:n(Math.min(...dopo.map(x=>x.giro))), busto:n(Math.max(...dopo.map(x=>x.busto))), polso:n(Math.max(...F.slice(r.rilascio,r.rilascio+8).map(x=>x.polso))),
        fuori, testa:n(cambio('testaDove'),1), mano:n(cambio('mano'),1), piega:n(uscita.piega,1), scarto:n(uscita.scarto*100,1) };
      console.log(nome.padEnd(44),JSON.stringify(m)); const c=nome+' '+JSON.stringify(m);
      assert.ok(m.attesa>65&&m.attesa<95,'aspetta di lato con la spalla libera verso la porta: '+c); assert.ok(m.gomito>140,'braccio disteso in acqua: '+c);
      assert.ok(m.altoPrima<.09,'finché si tiene TIRO il corpo resta in acqua: '+c); assert.ok(m.sopra>.025&&m.palmo[0]>.1&&m.palmo[1]<.115,'mano sopra la palla, senza entrarci e senza staccarsi: '+c);
      assert.ok(dito===null||Math.abs(dito-.82)<.05,'dal dito alla palla passa sempre lo stesso tempo: '+c);
      assert.ok(m.bacino>-.12,'esce fino al costume: '+c); assert.ok(m.stacco<-30&&m.chiuso<-60&&m.chiuso>-100,'le spalle girano e chiudono il tiro: '+c);
      assert.ok(m.busto>17,'il corpo si butta in avanti: '+c); assert.ok(m.polso>60&&m.polso<90,'il polso si chiude: '+c);
      assert.ok(m.fuori<=11,'giunture dentro la guida (di passaggio, per due fotogrammi): '+c); assert.ok(m.testa<2.6&&m.mano<12,'nessuno scatto: '+c); assert.ok(m.piega<4&&m.scarto<8,'la palla esce dritta (4 cm sono la caduta per il peso): '+c);
      if(!caso.computer&&caso.tieni===41)(giri[ritmo]??={})[caso.mano]=[-.4,-.25,-.12,0,.1,.2].map(t=>[a(t).giro,a(t).busto,a(t).gomito,a(t).bacino*100]);
    }
    await page.close();
  }
  for(const [ritmo,g] of Object.entries(giri))g.D.forEach((x,i)=>x.forEach((v,k)=>assert.ok(Math.abs(v-g.S[i][k])<8,`mancino allo specchio (${ritmo}, istante ${i}, misura ${k}): ${v.toFixed(1)} e ${g.S[i][k].toFixed(1)}`)));
  await partita;
  assert.deepEqual(errori,[]);
  console.log('PASS rigore come nel video: destro, mancino e computer; palla che esce dritta dalla mano.');
}finally{ await browser.close(); await server.close(); }
