// Pacchetto standard condiviso con il pannello del telefono. Al rilascio
// l'ultimo neutro libera il gioco; un pad fermo sulla TV non manda heartbeat.
export const neutro=()=>({tipo:'pad',assi:[0,0,0,0],tasti:Array(17).fill(0)});
export function padLocale(){
  try{return Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected!==false)||null;}
  catch{return null;}
}
export function letturaPad(gp){
  const p=neutro();if(!gp)return p;
  const limita=(n,min,max)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):0;
  p.assi=p.assi.map((_,i)=>limita(gp.axes[i],-1,1));
  p.tasti=p.tasti.map((_,i)=>{
    const b=gp.buttons[i];return limita(typeof b==='number'?b:b?.value||(b?.pressed?1:0),0,1);
  });
  return p;
}
export function cambiato(a,b){return !b||a.assi.some((v,i)=>v!==b.assi[i])||a.tasti.some((v,i)=>v!==b.tasti[i]);}

export function inviaPadLocale(invia){
  const eventi=new AbortController(),opzioni={signal:eventi.signal};
  let raf,ultimo=null,quando=0,daRilasciare=false,attivo=!document.hidden,chiuso=false;
  function rilascia(){
    if(ultimo){invia(neutro());ultimo=null;}
  }
  function pausa(){attivo=false;daRilasciare=true;rilascia();}
  function riprendi(){attivo=!document.hidden;}
  function leggi(ora){
    if(chiuso)return;
    const gp=attivo&&padLocale();
    if(gp){
      const p=letturaPad(gp);
      // Usa le stesse zone morte della nuotata e della mira del portiere.
      for(const i of [0,2])if(Math.hypot(p.assi[i],p.assi[i+1])<=(i===0?.18:.12))p.assi[i]=p.assi[i+1]=0;
      const inUso=p.assi.some(Boolean)||p.tasti.some(v=>v>.5);
      if(!inUso){daRilasciare=false;rilascia();}
      else if(!daRilasciare&&(cambiato(p,ultimo)||ora-quando>=120)){ultimo=p;quando=ora;invia(p);}
    }else rilascia();
    raf=requestAnimationFrame(leggi);
  }
  window.addEventListener('blur',pausa,opzioni);
  window.addEventListener('focus',riprendi,opzioni);
  document.addEventListener('visibilitychange',()=>document.hidden?pausa():riprendi(),opzioni);
  window.addEventListener('pagehide',pausa,opzioni);
  window.addEventListener('gamepaddisconnected',rilascia,opzioni);
  raf=requestAnimationFrame(leggi);
  return {chiudi(){if(chiuso)return;chiuso=true;cancelAnimationFrame(raf);eventi.abort();rilascia();}};
}
