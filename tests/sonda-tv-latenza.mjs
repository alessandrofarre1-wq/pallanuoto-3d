// Prova manuale comparativa. Due finestre Chromium, un vero PeerConnection e lettura dei pixel ricevuti.
// --partita misura invece le cadenze del gioco e dei fotogrammi video ricevuti senza sovrapporre marcatori.
// node tests/sonda-tv-latenza.mjs [--secondi=12] [--giri=2] [--politica=prima|dopo|entrambe] [--rete=locale|limitata|entrambe]
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {setTimeout as attendi} from 'node:timers/promises';
import {createSocket} from 'node:dgram';
import {networkInterfaces} from 'node:os';

const argomento=(chiave,base)=>process.argv.find(a=>a.startsWith('--'+chiave+'='))?.split('=')[1]||base;
const secondi=Number(argomento('secondi','12'));
assert.ok(secondi>=4 && secondi<=90,'--secondi accetta da 4 a 90');
function scelte(arg,a,b){
  const valore=argomento(arg,'entrambe');assert.ok([a,b,'entrambe'].includes(valore),arg);
  return valore==='entrambe'?[a,b]:[valore];
}
const giri=Number(argomento('giri','1'));
assert.ok(Number.isInteger(giri)&&giri>=1&&giri<=5,'--giri accetta da 1 a 5');
const reti=scelte('rete','locale','limitata'),politiche=scelte('politica','prima','dopo');
const partita=process.argv.includes('--partita');
const server=await createServer({configFile:partita?undefined:false,logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
async function offerta(pcRicevente,descrizione){
  return pcRicevente.evaluate(async descrizione=>{
    const pc=window.prova.pc;
    if(descrizione)await pc.setRemoteDescription(descrizione);
    await pc.setLocalDescription(descrizione?await pc.createAnswer():await pc.createOffer());
    if(pc.iceGatheringState!=='complete'){
      await new Promise((ok,no)=>{
        const id=setTimeout(()=>no(Error('ICE non ha terminato la raccolta dei candidati')),8000);
        pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(id);ok();}});
      });
    }
    return pc.localDescription.toJSON();
  },descrizione);
}

// I candidati ICE scambiati puntano ai due ingressi di questo ponte. Anche STUN,
// DTLS, RTP, feedback e data channel attraversano gli stessi socket UDP locali.
async function ponteUDP(){
  const ip=Object.values(networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal)?.address||'127.0.0.1';
  const socket=[createSocket('udp4'),createSocket('udp4')],contatti=[],orologi=[0,0],byte=[0,0],persi=[0,0];
  const timer=new Set();let limita=false;
  await Promise.all(socket.map(s=>new Promise((ok,no)=>{s.once('error',no);s.bind(0,ip,ok);})));
  function consegna(lato,messaggio){
    const remoto=contatti[1-lato];if(!remoto)return;
    socket[1-lato].send(messaggio,remoto.port,remoto.address);
    byte[lato]+=messaggio.length;
  }
  for(const [lato,s] of socket.entries())s.on('message',(messaggio,da)=>{
    contatti[lato]=da;
    if(!limita){consegna(lato,messaggio);return;}
    const ora=performance.now(), bitAlSecondo=lato===0?950000:2000000;
    const fine=Math.max(ora,orologi[lato])+messaggio.length*8000/bitAlSecondo;
    if(fine-ora>120){persi[lato]++;return;}
    orologi[lato]=fine;
    const attesa=setTimeout(()=>{timer.delete(attesa);consegna(lato,messaggio);},35+fine-ora);
    timer.add(attesa);
  });
  return {
    descrizione(d,lato){
      // max-bundle usa la stessa coppia per video e dati. Scarta i candidati
      // alternativi affinché il browser non possa aggirare il ponte.
      let candidato=false;
      const righe=d.sdp.trimEnd().split(/\r?\n/).flatMap(riga=>{
        if(riga.startsWith('m='))candidato=false;
        if(!riga.startsWith('a=candidate:'))return [riga];
        if(candidato)return [];
        candidato=true;
        return [`a=candidate:1 1 udp 2122260223 ${ip} ${socket[lato].address().port} typ host`];
      });
      return {type:d.type,sdp:righe.join('\r\n')+'\r\n'};
    },
    limita(){limita=true;},stat(){return {byte:[...byte],persi:[...persi]};},
    chiudi(){for(const t of timer)clearTimeout(t);for(const s of socket)s.close();}
  };
}

async function misura(politica,rete){
  const mobile=await browser.newContext({hasTouch:true,viewport:{width:1280,height:720}});
  const sala=await browser.newContext({viewport:{width:1280,height:720}});
  const ponte=await ponteUDP();
  try{
    const [telefono,tv]=await Promise.all([mobile.newPage(),sala.newPage()]);
    const prepara=async pagina=>{
      await pagina.route('**/sonda-tv',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0}canvas,video{display:block;width:100vw;height:100vh;touch-action:none}</style>'}));
      await pagina.goto(new URL('sonda-tv',server.resolvedUrls.local[0]).href);
      await pagina.evaluate(()=>{window.prova={pc:new RTCPeerConnection({bundlePolicy:'max-bundle'}),momento:()=>performance.timeOrigin+performance.now()};});
    };
    await Promise.all([prepara(telefono),prepara(tv)]);
    await telefono.evaluate(async nuova=>{
      const cadenza=nuova?await import('/src/tv/cadenza.js'):null;
      const p=window.prova,c=document.createElement('canvas');c.width=1280;c.height=720;document.body.append(c);
      const pennello=c.getContext('2d',{alpha:false}),sfondo=document.createElement('canvas');
      sfondo.width=1408;sfondo.height=720;
      const fondo=sfondo.getContext('2d'),img=fondo.createImageData(sfondo.width,sfondo.height);
      let seme=22;
      for(let y=0;y<sfondo.height;y++)for(let x=0;x<sfondo.width;x++){
        seme=(Math.imul(seme,1664525)+1013904223)>>>0;
        const v=12*(seme/4294967296)+14*Math.sin(x*.018+y*.052)+20*Math.sin(y*.08-x*.032);
        const i=(y*sfondo.width+x)*4;
        img.data[i]=28+v*.5;img.data[i+1]=133+v;img.data[i+2]=165+v;img.data[i+3]=255;
      }
      fondo.putImageData(img,0,0);
      p.input=[];p.disegni=[];p.rtt=[];let numero=0,id=0;
      c.addEventListener('pointerdown',e=>{if(e.isTrusted)p.input.push({id:++id,t:performance.timeOrigin+e.timeStamp});});
      // Coppie bianco/nero complementari: scarta il primo quadro nero o una lettura indecifrabile.
      function banda(valore,riga){
        for(let i=0;i<16;i++){
          const acceso=!!(valore&(1<<i));
          for(let j=0;j<2;j++){
            pennello.fillStyle=acceso===(j===0)?'#fff':'#000';
            pennello.fillRect(16+i*32+j*16,16+riga*32,16,30);
          }
        }
      }
      function fotogramma(t){
        requestAnimationFrame(fotogramma);
        if(cadenza&&!cadenza.preparaFotogrammaTV(t))return;
        pennello.drawImage(sfondo,64+55*Math.sin(t*.00065),0,1280,720,0,0,1280,720);
        for(let n=0;n<18;n++){
          const x=75+n%6*215+42*Math.sin(t*.001+n),y=144+Math.floor(n/6)*212+33*Math.cos(t*.0012+n);
          pennello.fillStyle=n%2?'#e7e4c4':'#254e73';pennello.beginPath();pennello.arc(x,y,18,0,2*Math.PI);pennello.fill();
        }
        banda(id,0);banda(++numero,1);p.disegni.push({id,n:numero,t:p.momento()});
        cadenza?.fotogrammaDisegnatoTV();
      }
      const stream=c.captureStream(30);
      const traccia=stream.getVideoTracks()[0];
      p.fineCadenza=cadenza?.avviaFotogrammiTV(traccia);
      fotogramma(performance.now());p.pc.addTrack(traccia,stream);
      const eco=p.pc.createDataChannel('andata-ritorno',{ordered:false,maxRetransmits:0});
      const controllo=p.pc.createDataChannel('controller');
      controllo.onmessage=e=>p.regola?.segnalaRicezione(Number(e.data));
      eco.onopen=()=>{setInterval(()=>{if(eco.readyState==='open')eco.send(String(performance.now()));},200);};
      eco.onmessage=e=>p.rtt.push({t:p.momento(),ms:performance.now()-Number(e.data)});
    },politica==='dopo');
    await tv.evaluate(async nuova=>{
      const p=window.prova,video=document.createElement('video');video.muted=true;video.playsInline=true;document.body.append(video);
      const ricezione=nuova?await import('/src/tv/riproduzione.js'):null;
      p.pc.ontrack=e=>{
        ricezione?.preferisciDiretta(p.pc);
        p.ricezione??=ricezione?.osservaRicezione(p.pc,livello=>{
          if([1,2].includes(livello)&&p.controllo?.readyState==='open')p.controllo.send(String(livello));
        });
        video.srcObject=e.streams[0];void video.play();
      };
      p.pc.ondatachannel=e=>{
        if(e.channel.label==='controller')p.controllo=e.channel;
        else e.channel.onmessage=m=>e.channel.send(m.data);
      };
      const campione=document.createElement('canvas');campione.width=512;campione.height=64;
      const ctx=campione.getContext('2d',{willReadFrequently:true});p.presentati=[];
      function banda(pixel,y){
        let valore=0;
        for(let i=0;i<16;i++){
          const a=pixel[(y*512+i*32+8)*4],b=pixel[(y*512+i*32+24)*4];
          if(Math.abs(a-b)<80)return -1;
          if(a>b)valore|=1<<i;
        }
        return valore;
      }
      function leggi(ora,meta){
        const sx=video.videoWidth/1280,sy=video.videoHeight/720;
        ctx.drawImage(video,16*sx,16*sy,512*sx,64*sy,0,0,512,64);
        const pixel=ctx.getImageData(0,0,512,64).data;
        p.presentati.push({id:banda(pixel,15),n:banda(pixel,47),t:performance.timeOrigin+meta.expectedDisplayTime,
          contatore:meta.presentedFrames,larghezza:video.videoWidth});
        video.requestVideoFrameCallback(leggi);
      }
      video.requestVideoFrameCallback(leggi);
    },politica==='dopo');
    const proposta=await offerta(telefono,null);
    const risposta=await offerta(tv,ponte.descrizione(proposta,1));
    await telefono.evaluate(risposta=>window.prova.pc.setRemoteDescription(risposta),ponte.descrizione(risposta,0));
    await tv.waitForFunction(()=>window.prova.presentati.some(f=>f.n>0),null,{timeout:15000});
    if(rete==='limitata')ponte.limita();
    if(politica==='dopo')await telefono.evaluate(async()=>{
      const {regolaInvioVideo}=await import('/src/tv/qualita-diretta.js');
      window.prova.regola=regolaInvioVideo(window.prova.pc);
    });
    await attendi(2500);
    const reteInizio=ponte.stat();
    const inizio=await telefono.evaluate(()=>window.prova.momento()),fine=inizio+secondi*1000;
    for(let i=0;Date.now()<fine-330;i++){
      await telefono.touchscreen.tap(540+i%4*40,360);
      await attendi(238+(i%5)*7);
    }
    await attendi(Math.max(0,fine-Date.now()));
    const reteFine=ponte.stat();await attendi(650);
    const src=await telefono.evaluate(async()=>{
      const p=window.prova,stat=[...await p.pc.getStats()].map(([,s])=>s).find(s=>s.type==='outbound-rtp'&&s.kind==='video');
      p.regola?.chiudi();p.fineCadenza?.();
      return {input:p.input,disegni:p.disegni,rtt:p.rtt,limite:stat?.qualityLimitationReason};
    });
    const tutti=await tv.evaluate(()=>{window.prova.ricezione?.chiudi();return window.prova.presentati;}),dentro=f=>f.t>=inizio&&f.t<fine;
    const presentati=tutti.filter(dentro),input=src.input.filter(dentro),locale=[],trasporto=[],totale=[];
    for(const evento of input){
      const reso=src.disegni.find(f=>f.id===evento.id);
      const mostrato=tutti.find(f=>f.id===evento.id&&f.n>=reso?.n);
      if(!mostrato)continue;
      locale.push(reso.t-evento.t);trasporto.push(mostrato.t-reso.t);totale.push(mostrato.t-evento.t);
    }
    assert.ok(input.length>0&&totale.length>0&&presentati.length>1,'Nessun input riconosciuto nei pixel ricevuti');
    const sequenza=[inizio,...presentati.map(f=>f.t),fine],intervalli=sequenza.slice(1).map((t,i)=>t-sequenza[i]);
    const ultimo=presentati.at(-1),cadute=presentati.filter(f=>f.id<0||f.n<0).length;
    function percentili(a){
      if(!a.length)return null;
      const ordinati=a.toSorted((x,y)=>x-y),prendi=p=>+ordinati[Math.ceil(ordinati.length*p)-1].toFixed(1);
      return {mediana:prendi(.5),p95:prendi(.95)};
    }
    const rtt=percentili(src.rtt.filter(dentro).map(x=>x.ms));
    assert.ok(reteFine.byte[0]>reteInizio.byte[0]&&reteFine.byte[1]>reteInizio.byte[1],'Il media deve attraversare il ponte in entrambe le direzioni');
    if(rete==='limitata')assert.ok(rtt?.mediana>=65,'Il ping del canale dati deve verificare i 35 ms per tratta');
    return {rete,politica,secondi,tocchi:input.length,tocchiVisti:totale.length,inputVideoMs:percentili(totale),
      inputDisegnoMs:percentili(locale),disegnoVideoMs:percentili(trasporto),rttDatiMs:rtt,
      uscitaKbitS:Math.round((reteFine.byte[0]-reteInizio.byte[0])*8/1000/secondi),pacchettiScartati:reteFine.persi[0]-reteInizio.persi[0],
      fpsPresentati:+((ultimo.contatore-presentati[0].contatore)/(ultimo.t-presentati[0].t)*1000).toFixed(1),
      intervalliOltre100ms:intervalli.filter(ms=>ms>100).length,massimoIntervalloMs:+Math.max(...intervalli).toFixed(1),
      larghezzeRicevute:[...new Set(presentati.map(f=>f.larghezza))],quadriIlleggibili:cadute,limiteCodifica:src.limite};
  }finally{ponte.chiudi();await Promise.all([mobile.close(),sala.close()]);}
}
// Campione supplementare sulla partita effettiva: niente codice a barre o copie del
// framebuffer. Lo streaming usa lo stesso canvas WebGL e la traccia audio del gioco.
async function misuraPartita(){
  const mobile=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});
  // Come su due dispositivi, il decoder non condivide il processo GPU con la vasca.
  const ricevitore=await chromium.launch({args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  const sala=await ricevitore.newContext({viewport:{width:1280,height:720}});
  let telefono,tv;
  try{
    [telefono,tv]=await Promise.all([mobile.newPage(),sala.newPage()]);
    for(const pagina of [telefono,tv]){
      await pagina.route('**/sonda-partita',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0}iframe,video{position:fixed;inset:0;width:100%;height:100%;border:0}</style>'}));
      await pagina.goto(new URL('sonda-partita',server.resolvedUrls.local[0]).href);
      await pagina.evaluate(()=>{window.prova={pc:new RTCPeerConnection({bundlePolicy:'max-bundle'}),tempi:[]};});
    }
    await telefono.evaluate(()=>{
      localStorage.setItem('pallanuoto-qualita','fluida');
      const i=document.createElement('iframe');i.allow='autoplay; gamepad';i.src='./?schermo=telefono&telecronaca=0';document.body.append(i);
    });
    const gioco=telefono.frames().find(f=>f!==telefono.mainFrame());
    await gioco.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:150000});
    await telefono.evaluate(async()=>{
      const p=window.prova,frame=document.querySelector('iframe');
      p.diretta=await (await import('/src/tv/video.js')).creaTrasmissione(frame,()=>{});
      for(const t of p.diretta.stream.getTracks())p.pc.addTrack(t,p.diretta.stream);
      p.segnali=p.pc.createDataChannel('controller');
      p.segnali.onmessage=e=>p.regola?.segnalaRicezione(Number(e.data));
      const gioco=frame.contentWindow.__pallanuoto,render=gioco.renderer.render;
      gioco.renderer.render=function(...args){
        const reso=render.apply(this,args);p.tempi.push(performance.timeOrigin+performance.now());return reso;
      };
    });
    await tv.evaluate(async()=>{
      const p=window.prova,v=document.createElement('video');v.muted=true;v.playsInline=true;document.body.append(v);
      const {preferisciDiretta,osservaRicezione}=await import('/src/tv/riproduzione.js');
      p.pc.ondatachannel=e=>{p.segnali=e.channel;};
      p.pc.ontrack=e=>{
        preferisciDiretta(p.pc);
        p.ricezione??=osservaRicezione(p.pc,livello=>{
          if([1,2].includes(livello)&&p.segnali?.readyState==='open')p.segnali.send(String(livello));
        });
        if(!v.srcObject){v.srcObject=e.streams[0];void v.play();}
      };
      function conta(ora,m){
        p.tempi.push({t:performance.timeOrigin+m.expectedDisplayTime,numero:m.presentedFrames,w:v.videoWidth,h:v.videoHeight});
        v.requestVideoFrameCallback(conta);
      }
      v.requestVideoFrameCallback(conta);
    });
    const proposta=await offerta(telefono,null),risposta=await offerta(tv,proposta);
    await telefono.evaluate(r=>window.prova.pc.setRemoteDescription(r),risposta);
    await telefono.evaluate(async()=>{window.prova.regola=(await import('/src/tv/qualita-diretta.js')).regolaInvioVideo(window.prova.pc);});
    for(const s of ['#vHome .m-cta','#vSquadre .m-cta','#goBtn'])await gioco.locator(s).evaluate(b=>b.click());
    await gioco.waitForFunction(()=>window.__pallanuoto.game.state==='play',null,{timeout:90000});
    await tv.waitForFunction(()=>window.prova.tempi.length>1,null,{timeout:45000,polling:150});
    const inizio=Date.now();
    await attendi(secondi*1000);
    const fine=inizio+secondi*1000;
    const locali=await telefono.evaluate(()=>window.prova.tempi),ricevuti=await tv.evaluate(()=>window.prova.tempi);
    const resi=locali.filter(t=>t>=inizio&&t<fine),visti=ricevuti.filter(f=>f.t>=inizio&&f.t<fine);
    assert.ok(resi.length>0&&visti.length>0,'Nessun fotogramma reale durante la finestra');
    const sequenza=[inizio,...visti.map(f=>f.t),fine],intervalli=sequenza.slice(1).map((t,i)=>t-sequenza[i]);
    return {scena:'partita 3D, dettaglio Fluida, percorso di trasmissione pubblicato',secondi,
      risoluzioneCampo:await gioco.evaluate(()=>[window.__pallanuoto.renderer.domElement.width,window.__pallanuoto.renderer.domElement.height]),
      fpsRenderingLocale:+(resi.length/secondi).toFixed(1),fpsPresentati:+((visti.at(-1).numero-visti[0].numero+1)/secondi).toFixed(1),
      intervalliOltre100ms:intervalli.filter(ms=>ms>100).length,massimoIntervalloMs:+Math.max(...intervalli).toFixed(1),
      risoluzioniRicevute:[...new Set(visti.map(f=>f.w+'x'+f.h))]};
  }catch(causa){
    const diagnostica=async pagina=>{
      if(!pagina||pagina.isClosed())return {pagina:'chiusa'};
      try{
        return await Promise.race([pagina.evaluate(async()=>{
          const p=window.prova,frame=document.querySelector('iframe'),v=document.querySelector('video');
          const h=frame?.contentWindow?.__pallanuoto,stats=p?.pc?Array.from((await p.pc.getStats()).values()):[];
          return {statoGioco:h?.game?.state,timerGioco:h?.game?.timer,modelloPronto:h?.modelloPronto,visibilita:document.visibilityState,
            visibilitaGioco:frame?.contentDocument?.visibilityState,focusGioco:frame?.contentDocument?.hasFocus(),
            connessione:p?.pc.connectionState,ice:p?.pc.iceConnectionState,campioni:p?.tempi.length,
            lettore:v&&{paused:v.paused,readyState:v.readyState,tempo:v.currentTime,dimensioni:[v.videoWidth,v.videoHeight]},
            video:stats.filter(s=>s.kind==='video'&&['outbound-rtp','inbound-rtp'].includes(s.type)).map(s=>({
              tipo:s.type,bytes:s.bytesSent??s.bytesReceived,framesSent:s.framesSent,framesReceived:s.framesReceived,framesDecoded:s.framesDecoded
            }))};
        }),attendi(4000,{pagina:'diagnostica scaduta'},{ref:false})]);
      }catch(e){return {pagina:e.message};}
    };
    const [sorgente,ricezione]=await Promise.all([diagnostica(telefono),diagnostica(tv)]);
    throw Error('Sonda della partita interrotta. '+JSON.stringify({sorgente,ricezione}),{cause:causa});
  }finally{await Promise.all([mobile.close(),ricevitore.close()]);}
}
try{
  await server.listen();
  browser=await chromium.launch({args:[...(partita?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]),'--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  console.log(JSON.stringify({chromium:browser.version(),sorgente:partita?'partita 3D, viewport 844x390':'1280x720 a 30 fps',rete:partita?'ICE locale diretto':'ponte UDP locale o limitato a 950 kbit/s in invio, 2 Mbit/s in ritorno, 35 ms per tratta, coda massima 120 ms'}));
  if(partita)console.log(JSON.stringify(await misuraPartita()));
  else for(let giro=1;giro<=giri;giro++)for(const rete of reti)for(const politica of giro%2?politiche:[...politiche].reverse()){
    console.log(JSON.stringify({giro,...await misura(politica,rete)}));
  }
}finally{await browser?.close();await server.close();}
