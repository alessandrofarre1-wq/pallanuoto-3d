// La croce del controller e i suggerimenti sul televisore usano gli stessi bersagli.
const controlli='button:not(:disabled),a[href],input:not(:disabled):not([type=hidden]),select:not(:disabled),summary,[role=button]:not([aria-disabled=true]),#regChiudi';

export function vistaAperta(doc=document){
  const dialogo=doc.getElementById('pwaDialogo');
  if(dialogo?.open)return dialogo;
  const registro=doc.getElementById('registro');
  if(registro?.classList.contains('vis'))return registro;
  const menu=doc.getElementById('menu');
  if(menu&&menu.style.display!=='none')return menu.querySelector('.vista.on');
  for(const id of ['pregaraTV','replayOverlay']){
    const el=doc.getElementById(id);
    if(el&&!el.hidden)return el;
  }
  return null;
}

export function elementi(vista){
  return [...vista.querySelectorAll(controlli)].filter(e=>{
    const chiuso=e.closest('details:not([open])');
    if(chiuso&&!chiuso.querySelector(':scope > summary')?.contains(e))return false;
    return e.getClientRects().length&&e.ownerDocument.defaultView.getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]');
  });
}

export function principale(vista){
  const pulsanti=elementi(vista);
  return pulsanti.find(b=>b.matches('.m-cta:not([hidden]),#pregaraSalta,#replaySalta'))||pulsanti[0];
}

export function vicini(vista,da){
  const scelte={}, pesi={};
  if(!da||!vista.contains(da))return scelte;
  const centro=b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
  const [x,y]=centro(da);
  function considera(dir,avanti,lato,b){
    if(avanti<3)return;
    const peso=avanti+lato*2.7+lato*lato/avanti;
    if(peso<(pesi[dir]??Infinity)){pesi[dir]=peso;scelte[dir]=b;}
  }
  for(const b of elementi(vista)){
    if(b===da)continue;
    const [cx,cy]=centro(b), dx=cx-x, dy=cy-y;
    considera(dx<0?'sinistra':'destra',Math.abs(dx),Math.abs(dy),b);
    considera(dy<0?'su':'giu',Math.abs(dy),Math.abs(dx),b);
  }
  return scelte;
}

export function destinazione(vista,da,dir){
  return da&&vista.contains(da)?vicini(vista,da)[dir]:principale(vista);
}
