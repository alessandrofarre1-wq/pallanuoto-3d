import './crediti.css';

const perPagina = 16;
let sezioni, indice, caricamento, scorrimento = 0;
const trova = id => document.getElementById(id);
const normalizza = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('it');
const quanti = (n, singolare, plurale) => n + ' ' + (n===1 ? singolare : plurale);
function nodo(tag, classe, testo) {
  const el=document.createElement(tag);
  if(classe)el.className=classe;
  if(testo)el.textContent=testo;
  return el;
}

function pagine(padre, lista, elementi, crea, etichetta) {
  const avanti=nodo('button','crediti-azione',etichetta);
  avanti.type='button';
  let mostrati=0;
  function aggiungi(daPulsante) {
    const nuovi=elementi.slice(mostrati,mostrati+perPagina).map(crea);
    lista.append(...nuovi);
    mostrati+=nuovi.length;
    avanti.hidden=mostrati===elementi.length;
    if(daPulsante)nuovi[0]?.querySelector('a,h3')?.focus();
  }
  padre.append(lista,avanti);
  avanti.addEventListener('click',()=>aggiungi(true));
  aggiungi(false);
}

function fonte(f) {
  const li=nodo('li');
  const a=nodo('a','',f.titolo);
  a.href=f.url;
  if(a.protocol!=='https:' && a.protocol!=='http:'){li.textContent=f.titolo;return li;}
  a.target='_blank';a.rel='noopener noreferrer';
  li.append(a);
  return li;
}

function apribile(titolo, classe, apri) {
  const dettagli=nodo('details',classe);
  const sommario=nodo('summary');
  sommario.append(...titolo);
  dettagli.append(sommario);
  dettagli.addEventListener('toggle',()=>{
    if(dettagli.open && !sommario.nextElementSibling)apri(dettagli);
  });
  return dettagli;
}

function contributo(v) {
  const riga=nodo('article','crediti-voce');
  const nome=nodo('h3','',v.nome);nome.tabIndex=-1;
  riga.append(nome);
  if(v.contributo)riga.append(nodo('p','',v.contributo));
  if(v.fonti.length) {
    riga.append(apribile([quanti(v.fonti.length,'fonte','fonti')],'crediti-fonti',d=>{
      pagine(d,nodo('ul'),v.fonti,fonte,'Mostra altre fonti');
    }));
  }
  return riga;
}

function cercaVoci(cerca) {
  if(!cerca)return sezioni;
  indice ??= sezioni.map(s=>({titolo:s.titolo,voci:s.voci.map(voce=>{
    const testo=normalizza([s.titolo,voce.nome,voce.contributo].join(' '));
    return {voce,testo,fonti:voce.fonti.map(fonte=>({fonte,testo:normalizza(fonte.titolo+' '+fonte.url)}))};
  })}));
  const parole=cerca.split(/\s+/);
  const coincide=testo=>parole.every(p=>testo.includes(p));
  return indice.map(s=>{
    const voci=[];
    for(const v of s.voci) {
      if(coincide(v.testo)){voci.push(v.voce);continue;}
      const fonti=v.fonti.filter(f=>coincide(f.testo)).map(f=>f.fonte);
      if(fonti.length)voci.push({...v.voce,fonti});
    }
    return {titolo:s.titolo,voci};
  });
}

function disegna() {
  const cerca=normalizza(trova('cercaCrediti').value.trim());
  const gruppi=[];
  let totale=0;
  for(const {titolo,voci} of cercaVoci(cerca)) {
    if(!voci.length)continue;
    totale+=voci.length;
    const gruppo=apribile([nodo('span','',titolo),nodo('span','crediti-conto',quanti(voci.length,'voce','voci'))],
      'crediti-gruppo',d=>pagine(d,nodo('div','crediti-voci'),voci,contributo,'Mostra altre voci'));
    gruppi.push(gruppo);
  }
  trova('sezioniCrediti').replaceChildren(...gruppi);
  if(gruppi.length===1)gruppi[0].open=true;
  trova('statoCrediti').textContent=cerca ? totale ? quanti(totale,'voce trovata','voci trovate') : 'Nessun risultato' : '';
}

async function carica() {
  if(sezioni || caricamento)return;
  const cerca=trova('cercaCrediti'), stato=trova('statoCrediti'), riprova=trova('riprovaCrediti');
  stato.textContent='Caricamento dei crediti…';
  riprova.hidden=true;
  try {
    caricamento=import('./crediti-catalogo.js');
    const {sezioniCrediti}=await caricamento;
    sezioni=sezioniCrediti;
    cerca.disabled=false;
    cerca.oninput=disegna;
    disegna();
  } catch {
    stato.textContent='Caricamento dei crediti non riuscito.';
    riprova.hidden=false;riprova.onclick=carica;
  } finally { caricamento=null; }
}

export function apriCrediti() {
  trova('titoloCrediti').focus({preventScroll:true});
  trova('corpoCrediti').scrollTop=scorrimento;
  carica();
}
export function sospendiCrediti() { scorrimento=trova('corpoCrediti').scrollTop; }
