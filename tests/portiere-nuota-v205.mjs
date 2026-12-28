// v2.05, il portiere torna in porta a nuoto (video di Ale del 26/12). Ale: «il portiere dopo lo scatto iniziale raggiunge la porta senza nuotare con le
// braccia e non è normale». Partita vera dal fischio d'inizio: i due portieri partono a 3,75 m dal centro della porta, si distendono, nuotano verso il loro
// posto, si rialzano a PORTIERE_FELINO.arriva metri e finiscono di gambe; poi, fra i pali, restano in verticale come prima. Uso: npm run portiere-nuota
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[];
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:640,height:300}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let s=33;window.__rnd=()=>{ s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296; };
    let now=0;performance.now=()=>now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{now+=1000/60;window.__raf(now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,G=H.game,{PORTIERE_FELINO:F}=await import('/src/taratura.js'),{pallaVagante}=await import('/src/ia.js');
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();G.autoplay=true;for(const t of H.teams)t.human=false;H.renderer.render=()=>{};
    const portieri=H.teams.map(t=>t.players.find(p=>p.isGK)),serie=[];let via=-1;
    for(let n=0;n<60*40;n++){
      window.__passo();
      if(via<0&&G.state==='play')via=n;
      if(via<0)continue;
      serie.push(portieri.map(p=>({z:p.z,x:p.x,o:p.oriz||0,v:Math.hypot(p.vx,p.vz),dir:p.team.dir,fz:p.fz,tiro:!!p.tentativoPortiere?.attiva,palla:H.ball.holder===p,vagante:pallaVagante()})));
      if(n-via>60*30)break;
    }
    return {serie,F,errori:[]};
  });
  const n=v=>v.toFixed(2),f=60;
  for(const k of [0,1]){
    const s=r.serie.map(q=>q[k]),nome=k?'portiere di destra':'portiere di sinistra';
    assert.ok(Math.abs(Math.abs(s[0].z)-3.75)<.01&&s[0].o===0,`${nome}: parte dalla linea, a 3,75 m dal centro della porta (${n(s[0].z)})`);
    const disteso=s.findIndex(q=>q.o>.9),arrivo=s.findIndex(q=>Math.abs(q.z)<.1&&q.v<.3),rialzato=s.findIndex((q,i)=>i>disteso&&q.o<.05);
    assert.ok(disteso>0&&disteso<.5*f,`${nome}: si distende subito a stile libero (${n(disteso/f)} s)`);
    // finché è lontano più di «arriva» metri resta disteso e guarda dove va, cioè lungo la linea di porta
    const lontano=s.slice(disteso,arrivo).filter(q=>Math.abs(q.z)>r.F.arriva+.15);
    assert.ok(lontano.length>.6*f&&lontano.every(q=>q.o>.9&&Math.abs(q.fz)>.9&&q.v>.8),`${nome}: nuota per ${n(lontano.length/f)} s guardando avanti (assetto minimo ${n(Math.min(...lontano.map(q=>q.o)))})`);
    assert.ok(rialzato>0&&Math.abs(s[rialzato].z)<r.F.arriva+.1,`${nome}: si rialza vicino al suo posto (a ${n(Math.abs(s[rialzato].z))} m)`);
    assert.ok(arrivo>0&&arrivo<2.8*f,`${nome}: è al suo posto in ${n(arrivo/f)} s`);
    // la velocità non salta: mai più di 0,6 m/s fra un fotogramma e l'altro, nemmeno quando si rialza
    const salto=Math.max(...s.slice(1,arrivo+30).map((q,i)=>Math.abs(q.v-s[i].v)));
    assert.ok(salto<.6,`${nome}: velocità continua (salto massimo ${n(salto)} m/s per fotogramma)`);
    // poi, fra i pali e senza la palla in mano, si muove in verticale come prima (v1.60). Non conta quando la palla è vagante: se ci arriva prima degli altri
    // esce a prenderla a nuoto (RESPINTA.portiere, ia.js chiVaSullaPalla), e per quei passi si distende anche se è ancora vicino alla linea
    const dopo=s.slice(arrivo+30).filter(q=>!q.palla&&!q.vagante&&Math.abs(q.z)<1.6&&Math.abs(Math.abs(q.x)-12.5)<1.6),distesi=dopo.filter(q=>q.o>.3).length;
    assert.ok(dopo.length>10*f&&distesi===0,`${nome}: fra i pali resta in verticale (${distesi} fotogrammi disteso su ${dopo.length})`);
    console.log(`${nome}: disteso dopo ${n(disteso/f)} s, nuota ${n(lontano.length/f)} s, si rialza a ${n(Math.abs(s[rialzato].z))} m, al posto in ${n(arrivo/f)} s, salto di velocità ${n(salto)} m/s; poi in verticale per ${dopo.length} fotogrammi`);
  }
  assert.deepEqual(errori,[],'nessun errore di pagina');
  console.log('portiere-nuota: OK');
}finally{ await browser.close();await server.close(); }
