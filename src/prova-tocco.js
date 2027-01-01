// PROVA DEL TOCCO (v1.54). Ale, dall'app della schermata Home in verticale: «il tap non è preciso, come se tutto fosse shiftato di un
// tasto». In Chromium il tocco cade dove si disegna, quindi qui si misura SUL TELEFONO: linee ogni 50 px con la quota, una croce gialla
// dove il gioco riceve il dito e le misure dello schermo (pagina, schermo, dvh/lvh/svh, margini sicuri, scorrimento). Se la croce non
// compare sotto il dito, la foto dice di quanto e in che verso. Solo lettura: non cambia nulla del gioco né dei salvataggi.
import { rigaPelle } from './grafica/pelle-prova.js';
let el=null;
const DIDASCALIA='Tocca una linea: la croce gialla deve comparire sotto il dito.';

function misura(unita){
  if(!CSS.supports?.('height',`100${unita}`)) return '—';
  const s=document.createElement('div');
  s.style.cssText=`position:fixed;left:0;top:0;width:1px;height:100${unita};visibility:hidden;pointer-events:none`;
  document.body.appendChild(s); const h=Math.round(s.getBoundingClientRect().height); s.remove(); return h;
}
function margini(){
  const s=document.createElement('div');
  s.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
  document.body.appendChild(s); const c=getComputedStyle(s),r=[parseFloat(c.paddingTop)||0,parseFloat(c.paddingBottom)||0].map(Math.round); s.remove(); return r;
}
// testo delle misure, anche per le prove automatiche
export function misureSchermo(){
  const vv=window.visualViewport,[su,giu]=margini();
  const app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
  return [
    `${(document.getElementById('sub')?.textContent||'').replace('Prototipo ','')} · app ${app?'sì':'no'}`,
    `schermo ${screen.width} × ${screen.height} · pagina ${innerWidth} × ${innerHeight}`,
    `dvh ${misura('dvh')} · lvh ${misura('lvh')} · svh ${misura('svh')}`,
    `margini su ${su} · giù ${giu}`,
    `scorrimento ${Math.round(scrollY)} · vista ${vv?`${Math.round(vv.offsetTop)}/${Math.round(vv.height)}`:'—'}`,
    rigaPelle()      // v2.91: come questa scheda grafica disegna i corpi (pelle-prova.js)
  ];
}
function aggiorna(tocco){
  const righe=misureSchermo();
  if(tocco) righe.push(`ultimo tocco: x ${Math.round(tocco.x)} · y ${Math.round(tocco.y)}`);
  el.querySelector('.pt-misure').textContent=righe.join('\n');
}
function tocca(e){
  if(e.target.closest('.pt-chiudi')) return;
  e.preventDefault();
  const c=el.querySelector('.pt-croce'); c.hidden=false;
  c.style.setProperty('--x',e.clientX+'px'); c.style.setProperty('--y',e.clientY+'px');
  aggiorna({x:e.clientX,y:e.clientY});
}
export function apriProvaTocco(){
  if(!el){
    el=document.createElement('div'); el.id='provaTocco'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Prova del tocco');
    const quote=[];
    for(let y=50;y<=1400;y+=50) quote.push(`<span class="pt-quota${y%100?'':' forte'}" style="top:${y}px">${y}</span>`);
    el.innerHTML=`<div class="pt-righe">${quote.join('')}</div><div class="pt-croce" hidden><i></i><b></b></div>
      <div class="pt-testo"><p>${DIDASCALIA}</p><pre class="pt-misure"></pre></div>
      <button type="button" class="pt-chiudi">Chiudi la prova</button>`;
    el.addEventListener('pointerdown',tocca);
    el.querySelector('.pt-chiudi').addEventListener('click',chiudiProvaTocco);
    window.addEventListener('resize',()=>{ if(el&&!el.hidden) aggiorna(); });
    document.body.appendChild(el);
  }
  el.hidden=false; el.querySelector('.pt-croce').hidden=true; aggiorna();
}
export function chiudiProvaTocco(){ if(el) el.hidden=true; }
