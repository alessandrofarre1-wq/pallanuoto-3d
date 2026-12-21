// Installazione dal browser, indipendente da partita, salvataggi e rendering.
// Il gioco resta online: niente service worker/cache o ricaricamenti automatici.
export function attivaInstallazione({finestra=window,doc=document,nav=navigator}={}){
  const guida=doc.getElementById('pwaGuida'),bottone=doc.getElementById('pwaInstalla'),stato=doc.getElementById('pwaStato');
  if(!guida||!bottone||!stato)return ()=>{};
  const media=['standalone','fullscreen'].map(m=>finestra.matchMedia(`(display-mode: ${m})`));
  let proposta=null,installata=false,inCorso=false;
  const autonoma=()=>nav.standalone===true||media.some(m=>m.matches);
  function aggiorna(){
    const aperta=autonoma();
    doc.documentElement.classList.toggle('ios-installata',nav.standalone===true);
    guida.hidden=aperta||installata;
    bottone.hidden=aperta||installata||!proposta;
    bottone.disabled=inCorso;
    if(aperta)stato.textContent='WATERPOLO 7 è aperto come app.';
    else if(installata)stato.textContent='App installata. Aprila dalla schermata Home per giocare senza le barre del browser.';
  }
  function disponibile(e){e.preventDefault();proposta=e;aggiorna();}
  function completata(){installata=true;proposta=null;aggiorna();}
  async function installa(){
    if(inCorso||!proposta||autonoma()||installata)return;
    const e=proposta;proposta=null;inCorso=true;aggiorna();stato.textContent='';
    try{
      await e.prompt();
      const scelta=await e.userChoice;
      if(!installata&&!autonoma())stato.textContent=scelta?.outcome==='accepted'
        ?'Installazione richiesta. Al termine apri WATERPOLO 7 dalla schermata Home.'
        :'Puoi installare il gioco in seguito dal menu del browser.';
    }catch{if(!installata&&!autonoma())stato.textContent='Per installare il gioco usa il menu del browser descritto qui sopra.';}
    finally{inCorso=false;aggiorna();}
  }
  // v1.54: dalla schermata Home di iPhone la radice chiede l'altezza dello schermo intero (stile.css) per avere tutto lo schermo; se
  // iOS non allunga la pagina, la radice resta più alta e qualcosa potrebbe farla scorrere: la pagina torna sempre in cima
  function inCima(){if(nav.standalone===true&&(finestra.scrollY||finestra.scrollX))finestra.scrollTo(0,0);}
  finestra.addEventListener('scroll',inCima,{passive:true});
  finestra.addEventListener('beforeinstallprompt',disponibile);
  finestra.addEventListener('appinstalled',completata);
  bottone.addEventListener('click',installa);
  for(const m of media){if(m.addEventListener)m.addEventListener('change',aggiorna);else m.addListener?.(aggiorna);}
  aggiorna();
  return ()=>{
    finestra.removeEventListener('scroll',inCima);finestra.removeEventListener('beforeinstallprompt',disponibile);finestra.removeEventListener('appinstalled',completata);
    bottone.removeEventListener('click',installa);
    for(const m of media){if(m.removeEventListener)m.removeEventListener('change',aggiorna);else m.removeListener?.(aggiorna);}
  };
}
if(typeof document!=='undefined')attivaInstallazione();
