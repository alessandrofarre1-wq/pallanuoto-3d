// Il controller usa la stessa disposizione standard Gamepad API del gioco.
// In diretta le transizioni dei tasti arrivano alla simulazione una alla
// volta: anche un tocco completato tra due fotogrammi ha pressione e rilascio.
import './input-gioco.css';

const NUM_TASTI=17, SCADENZA=650;
const controlli='button:not(:disabled),a[href],input:not(:disabled):not([type=hidden]),select:not(:disabled),summary,[role=button]:not([aria-disabled=true]),#regChiudi';
const vuoto={assi:[0,0,0,0],tasti:0};
const attivo=p=>!!p.tasti||Math.hypot(p.assi[0],p.assi[1])>.18||Math.hypot(p.assi[2],p.assi[3])>.12;
const premuto=(tasti,i)=>!!(tasti&(1<<i));
const valido=(v,n,min,max)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(x=>Number.isFinite(x)&&x>=min&&x<=max);
function bit(tasti){return tasti.reduce((v,t,i)=>t>.5?v|(1<<i):v,0);}
function padLocale(gp){
  if(!gp)return vuoto;
  return {assi:Array.from({length:4},(_,i)=>gp.axes[i]||0),tasti:gp.buttons.slice(0,NUM_TASTI).reduce((v,b,i)=>b?.pressed?v|(1<<i):v,0)};
}
function unisci(a,b){
  const assi=[];
  for(const i of [0,2]){
    const v=Math.hypot(a.assi[i],a.assi[i+1])>Math.hypot(b.assi[i],b.assi[i+1])?a:b;
    assi.push(v.assi[i],v.assi[i+1]);
  }
  return {assi,tasti:a.tasti|b.tasti};
}

function vistaAperta(){
  const dialogo=document.getElementById('pwaDialogo');
  if(dialogo?.open)return dialogo;
  const registro=document.getElementById('registro');
  if(registro?.classList.contains('vis'))return registro;
  const menu=document.getElementById('menu');
  if(menu&&menu.style.display!=='none')return menu.querySelector('.vista.on');
  for(const id of ['pregaraTV','replayOverlay']){
    const el=document.getElementById(id);if(el&&!el.hidden)return el;
  }
  return null;
}
function elementi(vista){
  return [...vista.querySelectorAll(controlli)].filter(e=>{
    const chiuso=e.closest('details:not([open])');
    if(chiuso&&!chiuso.querySelector(':scope > summary')?.contains(e))return false;
    return e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]');
  });
}
function evidenzia(el){
  if(!el)return;
  if(el.id==='regChiudi'&&!el.hasAttribute('tabindex'))el.tabIndex=0;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
function principale(vista){
  const pulsanti=elementi(vista);
  return pulsanti.find(b=>b.matches('.m-cta:not([hidden]),#pregaraSalta,#replaySalta'))||pulsanti[0];
}
function direzione(pad){
  const t=pad.tasti, [x,y]=pad.assi;
  if(premuto(t,12))return 'su';if(premuto(t,13))return 'giu';
  if(premuto(t,14))return 'sinistra';if(premuto(t,15))return 'destra';
  if(Math.max(Math.abs(x),Math.abs(y))<.55)return '';
  if(Math.abs(x)>Math.abs(y))return x<0?'sinistra':'destra';
  return y<0?'su':'giu';
}
function sposta(vista,da,dir){
  if(!da||!vista.contains(da)){evidenzia(principale(vista));return;}
  const orizz=dir==='destra'||dir==='sinistra',segno=dir==='destra'||dir==='giu'?1:-1;
  const centro=b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
  const [x,y]=centro(da);
  let migliore=null,minimo=Infinity;
  for(const b of elementi(vista)){
    if(b===da)continue;
    const [cx,cy]=centro(b),avanti=segno*(orizz?cx-x:cy-y),lato=Math.abs(orizz?cy-y:cx-x);
    if(avanti<3)continue;
    const peso=avanti+lato*2.7+lato*lato/Math.max(1,avanti);
    if(peso<minimo){minimo=peso;migliore=b;}
  }
  evidenzia(migliore);
}
function regola(campo,delta){
  if(campo.tagName==='SELECT'){
    const lista=[...campo.options].filter(o=>!o.disabled);
    const indice=lista.indexOf(campo.selectedOptions[0]);
    const op=lista[Math.max(0,Math.min(lista.length-1,indice+delta))];if(!op||op.selected)return;
    campo.value=op.value;
  }else if(campo.type==='range'){
    const prima=campo.value;delta<0?campo.stepDown():campo.stepUp();if(prima===campo.value)return;
  }else return;
  campo.dispatchEvent(new Event('input',{bubbles:true}));campo.dispatchEvent(new Event('change',{bubbles:true}));
}

export function collegaInputTV({televisore,locale,reset,stato,pausa}){
  let remoto=vuoto,ultimoRemoto=vuoto,fisico=vuoto,ultimoSegnale=-Infinity,timer=0;
  const coda=[];
  let navigazione=televisore;
  function usaNavigazione(on){navigazione=on;document.documentElement.classList.toggle('controllo-tv',on);}
  let daRilasciare=0;
  let vista,ultimiTasti=0,bloccati=0,bloccaAssi=[false,false],verso='',ripeti=0,modifica=null;
  let firma='',contestoDa=0,ultimaLettura=0;
  const pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:NUM_TASTI},()=>({pressed:false,value:0}))};
  function blocca(){
    const presente=unisci(fisico,remoto);
    bloccati|=presente.tasti;ultimiTasti=0;coda.length=0;ultimoRemoto=remoto;
    bloccaAssi=[0,2].map(i=>Math.hypot(presente.assi[i],presente.assi[i+1])>.3);
    verso='';modifica?.removeAttribute('data-tv-regola');modifica=null;
  }
  function scollega(esplicita=false){
    const interrompe=esplicita||attivo(remoto)||attivo(ultimoRemoto);
    daRilasciare|=remoto.tasti;
    clearTimeout(timer);timer=0;ultimoSegnale=-Infinity;remoto=ultimoRemoto=vuoto;coda.length=0;
    // Il neutro finale di un pad sulla TV non deve cancellare, 650 ms dopo,
    // un gesto già in corso sullo schermo del telefono.
    if(interrompe){blocca();reset();}
    if(esplicita&&!vistaAperta()&&['play','countdown','stop'].includes(stato().fase))pausa();
  }
  function controllaScadenza(){
    const resta=SCADENZA-(performance.now()-ultimoSegnale);
    if(resta<=0){scollega();return;}
    timer=setTimeout(controllaScadenza,Math.ceil(resta));
  }
  addEventListener('message',e=>{
    if(e.source!==window.parent||e.origin!==location.origin||e.data?.waterpoloTV!==1)return;
    const d=e.data;
    if(d.tipo==='scollega'){scollega(true);return;}
    if(d.tipo!=='pad'||!valido(d.assi,4,-1,1)||!valido(d.tasti,NUM_TASTI,0,1))return;
    if(performance.now()-ultimoSegnale>SCADENZA&&ultimoSegnale!==-Infinity)scollega();
    const ricevuti=bit(d.tasti);daRilasciare&=ricevuti;
    const tasti=ricevuti&~daRilasciare,diverso=tasti!==remoto.tasti;
    remoto={assi:d.assi,tasti};ultimoSegnale=performance.now();
    if(!navigazione&&(tasti||d.assi.some(x=>Math.abs(x)>.5)))usaNavigazione(true);
    if(diverso){if(coda.length>=32){blocca();reset();}else coda.push(remoto);}
    if(!timer)timer=setTimeout(controllaScadenza,SCADENZA);
  });
  function preleva(){
    ultimoRemoto=coda.shift()||remoto;
    const stato=unisci(fisico,ultimoRemoto);
    bloccati&=stato.tasti;stato.tasti&=~bloccati;
    for(const [j,i] of [0,2].entries())if(bloccaAssi[j]){
      if(Math.hypot(stato.assi[i],stato.assi[i+1])<=.3)bloccaAssi[j]=false;
      stato.assi[i]=stato.assi[i+1]=0;
    }
    return stato;
  }
  function leggi(){
    if(vista||!padConnesso&&ultimoSegnale===-Infinity)return null;
    const prossimo=preleva();pad.axes=prossimo.assi;
    for(let i=0;i<NUM_TASTI;i++){const b=pad.buttons[i];b.pressed=premuto(prossimo.tasti,i);b.value=Number(b.pressed);}
    return pad;
  }
  function scegli(){
    const attivo=vista.contains(document.activeElement)?document.activeElement:principale(vista);
    if(!attivo)return;
    if(attivo.matches('select,input[type=range]')){
      if(modifica){modifica.removeAttribute('data-tv-regola');modifica=null;}
      else{modifica=attivo;modifica.setAttribute('data-tv-regola','');}return;
    }
    const sq=attivo.dataset.sq;
    attivo.click();
    if(!attivo.isConnected&&sq)evidenzia([...vista.querySelectorAll('[data-sq]')].find(e=>e.dataset.sq===sq));
  }
  function indietro(){
    if(modifica){modifica.removeAttribute('data-tv-regola');modifica=null;return;}
    const dettaglio=document.activeElement?.closest('details[open]');
    if(dettaglio&&vista.contains(dettaglio)){dettaglio.open=false;evidenzia(dettaglio.querySelector('summary'));return;}
    const b=vista.querySelector('#pwaChiudi,#pregaraSalta,#replaySalta,#regChiudi,[data-indietro],#riprendi,#riprendiIntervallo,[data-home]');
    b?.click();
  }
  function naviga(p,ora){
    const nuovi=p.tasti&~ultimiTasti;ultimiTasti=p.tasti;
    if(premuto(nuovi,1)){indietro();return;}
    if(premuto(nuovi,9)&&['vPausa','vIntervallo'].includes(vista.id)){pausa();return;}
    if(premuto(nuovi,0)){scegli();return;}
    const d=direzione(p);
    if(!d){verso='';return;}
    if(d===verso&&ora<ripeti)return;
    ripeti=ora+(verso===d?145:375);verso=d;
    const attivo=document.activeElement,dx=d==='sinistra'||d==='su'?-1:1;
    if(modifica)regola(modifica,dx);
    else if(attivo?.matches('select,input[type=range]')&&['sinistra','destra'].includes(d))regola(attivo,dx);
    else sposta(vista,attivo,d);
  }
  function cambiaVista(prossima){
    if(prossima===vista)return;
    vista=prossima;blocca();if(navigazione)reset();
    if(vista&&navigazione)evidenzia(principale(vista));
  }
  usaNavigazione(televisore);
  if(!televisore)document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')usaNavigazione(false);},true);
  addEventListener('keydown',e=>{
    if(!vista||!navigazione||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('.tv-audio-locale'))return;
    const dirs={ArrowLeft:'sinistra',ArrowRight:'destra',ArrowDown:'giu',ArrowUp:'su'};
    if(!dirs[e.key]&&!['Enter','Escape','Backspace','BrowserBack'].includes(e.key))return;
    if(e.target.matches('input:not([type=range]):not([type=checkbox]),textarea')&&!['Escape','BrowserBack'].includes(e.key))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(dirs[e.key]){
      if(modifica)regola(modifica,['sinistra','su'].includes(dirs[e.key])?-1:1);
      else sposta(vista,document.activeElement,dirs[e.key]);
    }else if(!e.repeat){if(e.key==='Enter')scegli();else indietro();}
  },true);
  addEventListener('pagehide',()=>scollega());
  let padConnesso=false;
  function fotogramma(){
    const ora=performance.now(),gp=locale(),usavaFisico=attivo(fisico);
    fisico=padLocale(gp);
    if(!navigazione&&(fisico.tasti||fisico.assi.some(x=>Math.abs(x)>.5)))usaNavigazione(true);
    if(!gp&&padConnesso&&usavaFisico){blocca();reset();}padConnesso=!!gp;
    if(ultimoSegnale!==-Infinity&&ora-ultimoSegnale>=SCADENZA)scollega();
    cambiaVista(vistaAperta());
    if(vista&&navigazione){
      do{naviga(preleva(),ora);cambiaVista(vistaAperta());}while(vista&&coda.length);
      if(vista&&!vista.contains(document.activeElement)&&!document.activeElement?.matches('.tv-audio-locale'))evidenzia(principale(vista));
    }
    if(ora>=ultimaLettura){
      ultimaLettura=ora+80;
      const dati=stato(),prossima=JSON.stringify([vista?.id,dati]);
      if(prossima!==firma||ora>=contestoDa){
        firma=prossima;contestoDa=ora+450;
        window.parent.postMessage({waterpoloTV:1,tipo:'stato',menu:!!vista,vista:vista?.id||null,...dati},location.origin);
      }
    }
  }
  fotogramma();
  return {fotogramma,leggi,blocca};
}
