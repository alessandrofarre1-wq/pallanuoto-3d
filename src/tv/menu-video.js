// Il flusso video cattura la vasca. I menu HTML viaggiano sul canale dati,
// così il televisore può mostrare la scelta effettiva anche senza WebGL.
import {vicini,vistaAperta} from './menu-gamepad.js';

const pulisci=s=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,100):'';
const nomiVista={vHome:'Menu principale',vPausa:'Pausa',vFine:'Risultato finale',registro:'Eventi della partita',
  pregaraTV:'Prepartita',replayOverlay:'Replay'};
const direzioni={su:'↑',sinistra:'←',destra:'→',giu:'↓'};

function nome(campo){
  if(campo.id==='regChiudi')return 'Chiudi eventi';
  const etichetta=campo.labels?.[0];
  const nome=campo.getAttribute('aria-label')||campo.ownerDocument.getElementById(campo.getAttribute('aria-labelledby'))?.textContent||
    etichetta?.querySelector('b')?.textContent||etichetta?.childNodes[0]?.nodeValue?.trim()||etichetta?.innerText||
    campo.getAttribute('title')||campo.querySelector(':scope > title')?.textContent||campo.querySelector('b')?.textContent||
    campo.innerText||campo.placeholder||campo.textContent||'';
  const lato=campo.closest('.card-sq')?.querySelector('.cs-lab');
  return pulisci(nome+(lato?' · '+lato.textContent:''));
}

function valore(campo){
  if(campo.tagName==='SELECT')return pulisci(campo.selectedOptions[0]?.textContent);
  if(campo.type==='range')return pulisci(campo.getAttribute('aria-valuetext')||campo.value);
  if(['radio','checkbox'].includes(campo.type))return campo.checked?'Attivo':'Disattivo';
  return '';
}

export function leggiMenuVideo(doc){
  const scelta=doc.activeElement;
  if(!scelta?.hasAttribute('data-tv-fuoco')||!doc.documentElement.classList.contains('controllo-tv'))return;
  const vista=vistaAperta(doc);
  if(!vista?.contains(scelta))return;
  const titolo=nomiVista[vista.id]||vista.getAttribute('aria-label')||
    doc.getElementById(vista.getAttribute('aria-labelledby'))?.textContent||vista.querySelector('h2,#intervalloTitolo .soprattitolo')?.textContent||'Menu';
  const scheda={titolo:pulisci(titolo),scelta:nome(scelta),valore:valore(scelta),direzioni:{}};
  if(vista.id==='pregaraTV'||vista.id==='replayOverlay'){
    scheda.compatta=true;
    return scheda;
  }
  if(vista.id==='vSquadre')scheda.squadre=[...vista.querySelectorAll('.cs-nome')].map(e=>pulisci(e.textContent)).join(' – ');
  for(const [dir,el] of Object.entries(vicini(vista,scelta)))scheda.direzioni[dir]=nome(el);
  if(scelta.matches('select,input[type=range]')){
    let prima='Diminuisci',dopo='Aumenta';
    if(scelta.tagName==='SELECT'){
      const opzioni=[...scelta.options].filter(o=>!o.disabled);
      const indice=opzioni.indexOf(scelta.selectedOptions[0]);
      prima=pulisci(opzioni[indice-1]?.textContent);dopo=pulisci(opzioni[indice+1]?.textContent);
    }else{
      if(+scelta.value<=(Number(scelta.min)||0))prima='';
      if(+scelta.value>=(scelta.max===''?100:Number(scelta.max)))dopo='';
    }
    Object.assign(scheda.direzioni,{sinistra:prima,destra:dopo});
    if(scelta.hasAttribute('data-tv-regola'))Object.assign(scheda.direzioni,{su:prima,giu:dopo});
  }
  return scheda;
}

export function montaMenuVideo(crea){
  const menu=crea('section','tv-diretta-menu'),titolo=crea('h2','tv-menu-titolo'),squadre=crea('p','tv-menu-squadre');
  const scelte=crea('div','tv-menu-scelte'),attivo=crea('div','tv-menu-attivo'),scelta=crea('strong','tv-menu-scelta'),valore=crea('span','tv-menu-valore');
  menu.setAttribute('aria-label','Menu del gamepad');attivo.setAttribute('aria-current','true');
  attivo.append(scelta,valore);scelte.append(attivo);
  const vicini={};
  for(const [dir,simbolo] of Object.entries(direzioni)){
    const voce=crea('div','tv-menu-vicino tv-menu-'+dir), freccia=crea('span','tv-menu-freccia'),testo=crea('span','tv-menu-testo');
    freccia.textContent=simbolo;freccia.setAttribute('aria-hidden','true');
    voce.append(freccia,testo);scelte.append(voce);vicini[dir]={voce,testo};
  }
  menu.append(titolo,squadre,scelte);menu.hidden=true;
  function aggiorna(dati){
    menu.hidden=!pulisci(dati?.scelta);
    if(menu.hidden)return;
    menu.classList.toggle('tv-menu-compatto',dati.compatta===true);
    titolo.textContent=pulisci(dati.titolo);
    scelta.textContent=pulisci(dati.scelta);valore.textContent=pulisci(dati.valore);valore.hidden=!valore.textContent;
    squadre.textContent=pulisci(dati.squadre);squadre.hidden=!squadre.textContent;
    for(const [dir,{voce,testo}] of Object.entries(vicini)){
      testo.textContent=pulisci(dati.direzioni?.[dir]);voce.hidden=!testo.textContent;
    }
  }
  return {menu,aggiorna};
}
