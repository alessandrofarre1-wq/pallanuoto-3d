// Schermata «Comandi» (v1.81). Ale: «basta considerare quali sono i testi essenziali. Tendi a descrivere troppo le cose». Quattro momenti
// della partita; per ognuno il tasto com'è in campo e una frase che dice solo quello che non si vede dal nome. Ogni frase va controllata sul
// gioco: controllo.js (tasti), gesto-rigore.js e rigore-arcade.js (rigori), chiamate-attacco.js (schemi), emergenza-boa.js, input.js.
import { comandoInUso } from './comando-in-uso.js';
import { EMERGENZE } from './emergenza-boa.js';
import { game, teams } from './stato.js';
const $=id=>document.getElementById(id);

// colore del tasto: gli stessi dei tasti in partita (stile.css, --tb-c)
const TASTI={
  nuota:   { nome:'Nuoto', touch:'LEVETTA', tastiera:'Frecce', pad:'Levetta' },
  tiro:    { nome:'Tiro', touch:'TIRO', tastiera:'Spazio', pad:'X', colore:'#ff8a1f' },
  passa:   { nome:'Passaggio', touch:'PASSA', tastiera:'D', pad:'A', colore:'#6d86ff' },
  contrasta:{ nome:'Contrasto', touch:'CONTRASTA', tastiera:'D', pad:'A', colore:'#ff7cc8' },
  sprint:  { nome:'Scatto', touch:'SPRINT', tastiera:'S', pad:'RB o RT', colore:'#4fe393' },
  lob:     { nome:'Palombella', touch:'PALOMB.', tastiera:'L', pad:'Y', colore:'#c7a0ff' },
  portiere:{ nome:'Portiere', touch:'PORTIERE', tastiera:'L', pad:'Y', colore:'#c7a0ff' },
  cambia:  { nome:'Cambio di giocatore', touch:'CAMBIA', tastiera:'C', pad:'LB' },
  entrata: { nome:'Fai entrare un compagno', tastiera:'F', pad:'B' },
  girata:  { nome:'Fai girare il centroboa', tastiera:'F', pad:'B' },
  aiuto:   { nome:'Raddoppio', tastiera:'F', pad:'B' },
  emergenza:{ nome:'Difesa sul centroboa', touch:'ZONA M', tastiera:'Q', pad:'Croce su', colore:'#ffc93c' },
  tiri:    { touch:'TIRI TU', tastiera:'TIRI TU', pad:'TIRI TU', colore:'#ff8a1f' },
  porta:   { touch:'IN PORTA', tastiera:'IN PORTA', pad:'IN PORTA', colore:'#c7a0ff' },
  schemi:  { nome:'Schemi', touch:'SCHEMI', tastiera:'Q W E', pad:'Croce', colore:'#5cc8ff' },
  blocco:  { nome:'Blocco', tastiera:'4', pad:'Croce a sinistra', colore:'#5cc8ff' },
  cambi:   { nome:'Cambio consigliato', touch:'CAMBI', tastiera:'B', pad:'View', colore:'#ffc93c' },
  timeout: { nome:'Time-out', touch:'T.O.', tastiera:'T', pad:'LT' },
  tattica: { touch:'ATT · DIF', tastiera:'ATT · DIF', pad:'ATT · DIF' },
  pausa:   { nome:'Pausa', touch:'II', tastiera:'P', pad:'Start' }
};
// Una frase uguale per tutti è un testo; se cambia con il comando è { touch, tastiera, pad }; se manca, per quel comando la riga non serve.
const MOMENTI={
  attacco:[
    ['nuota',{ touch:'Per nuotare trascina il pollice nella metà sinistra.' }],
    ['tiro',{ touch:'Tocca per un tiro rapido. Tieni premuto per fintare e caricare, poi lascia.', tastiera:'Premi per un tiro rapido. Tieni premuto per fintare e caricare, poi lascia.', pad:'Premi per un tiro rapido. Tieni premuto per fintare e caricare, poi lascia.' }],
    ['tiro','Premilo mentre arriva un passaggio per tirare al volo.'],
    ['tiro',{ touch:'Quando è oro toccalo: ti giri e tiri.', tastiera:'Se compare «Girata» premi e lascia: ti giri e tiri.', pad:'Se compare «Girata» tieni RB e premi X: ti giri e tiri.' }],
    ['passa',{ touch:'Indica il compagno con la levetta. Durante una finta scivola con il pollice da TIRO a PASSA.', tastiera:'Indica il compagno con le frecce.', pad:'Indica il compagno con la levetta.' }],
    ['sprint','Ogni tocco allunga lo scatto.'],
    ['sprint',{ touch:'Con un avversario davanti parte il dribbling dal lato della levetta; con uno alle spalle, la sforbiciata.', tastiera:'Con un avversario davanti parte il dribbling dal lato delle frecce; con uno alle spalle, la sforbiciata.', pad:'Con un avversario davanti parte il dribbling dal lato della levetta; con uno alle spalle, la sforbiciata.' }],
    ['lob',{ touch:'Compare quando il portiere è lontano dai pali.', tastiera:'Solo quando il portiere è lontano dai pali.', pad:'Solo quando il portiere è lontano dai pali.' }],
    ['entrata',{ tastiera:'Punta un compagno con le frecce: nuota verso la porta e riceve.', pad:'Punta un compagno con la levetta: nuota verso la porta e riceve.' }],
    ['girata',{ tastiera:'Con la palla, spalle alla porta, si gira.', pad:'Con la palla, spalle alla porta, si gira.' }]
  ],
  difesa:[
    ['contrasta','Disturba chi ha la palla. Il terzo tocco di fila è fallo.'],
    ['contrasta',{ touch:'Quando il tasto è oro puoi rubare la palla nuotando a fianco.', tastiera:'Quando l’anello sulla palla è oro puoi rubarla nuotando a fianco.', pad:'Quando l’anello sulla palla è oro puoi rubarla nuotando a fianco.' }],
    ['portiere',{ touch:'Esce sulla palla: toccalo quando è oro.', tastiera:'Esce sulla palla: premi quando è oro.', pad:'Esce sulla palla: premi quando è oro.' }],
    ['cambia','Passi al compagno più vicino alla palla.'],
    ['aiuto','Un compagno viene ad aiutarti su chi ha la palla.'],
    ['emergenza',{ touch:'Compare quando il centroboa avversario ti passa davanti: la squadra torna a chiuderlo.', tastiera:'Quando il centroboa avversario ti passa davanti, la squadra torna a chiuderlo.', pad:'Quando il centroboa avversario ti passa davanti, la squadra torna a chiuderlo.' }]
  ],
  rigori:[
    ['tiri',{ touch:'Tieni premuto: il braccio parte e non si ferma più. Con la levetta scegli l’angolo.', tastiera:'Tieni Spazio: il braccio parte e non si ferma più. Con le frecce scegli l’angolo.', pad:'Tieni R2 o X: il braccio parte e non si ferma più. Con la levetta sinistra scegli l’angolo.' }],
    ['tiri','Rilascia quando l’anello è più stretto. Troppo tardi e la palla va fuori.'],
    ['porta',{ touch:'Sposta il cerchio con la levetta o con il dito sulla porta.', tastiera:'Sposta il cerchio con le frecce.', pad:'Sposta il cerchio con la levetta destra.' }],
    ['porta',{ touch:'Quando è verde tocca TUFFO, oppure alza il dito.', tastiera:'Quando è verde premi Spazio.', pad:'Quando è verde premi R2, oppure lascia la levetta.' }]
  ],
  squadra:[
    ['schemi',{ touch:'Toccane uno quando attacchi. Con il bordo oro è il momento giusto.', tastiera:'Chiamano i tre schemi in alto, nell’ordine. Con il bordo oro è il momento giusto.', pad:'Su, destra e giù chiamano i tre schemi in alto. Con il bordo oro è il momento giusto.' }],
    ['blocco','Un compagno blocca un difensore, poi scegli a chi passare.'],
    ['passa',{ touch:'Senza toccare la levetta, la palla va al compagno con l’anello oro.', tastiera:'Senza toccare le frecce, la palla va al compagno con l’anello oro.', pad:'Senza toccare la levetta, la palla va al compagno con l’anello oro.' }],
    ['cambi','Fa entrare la riserva consigliata.'],
    ['timeout','Due a partita, quando hai la palla.'],
    ['tattica','Tocca per cambiare tattica.'],
    ['pausa',{ touch:'Ferma la partita.' }]
  ]
};
const testo=([,frase],modo)=>typeof frase==='string'?frase:frase[modo]||'';
let modo='touch', momento='attacco';
function disegna(){
  const v=$('vComandi'); v.dataset.modo=modo; v.dataset.momento=momento;
  for(const b of v.querySelectorAll('[data-modo]')) if(b!==v){ const on=b.dataset.modo===modo; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }
  for(const b of v.querySelectorAll('[data-momento]')) if(b!==v){ const on=b.dataset.momento===momento; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); }
  const ul=$('cmElenco'); ul.replaceChildren();
  let prima='';
  for(const voce of MOMENTI[momento]){
    const T=TASTI[voce[0]], t=testo(voce,modo); if(!T[modo]||!t&&!(modo!=='touch'&&T.nome)) continue;      // «Nuoto» o «Pausa» si capiscono dal nome
    const p=document.createElement('p'); p.textContent=t;
    if(prima===voce[0]){ if(t) ul.lastElementChild.lastElementChild.append(p); continue; }      // lo stesso tasto fa due cose: una riga sola
    const li=document.createElement('li'), k=document.createElement('kbd'), d=document.createElement('div');
    li.dataset.tasto=prima=voce[0]; k.textContent=voce[0]==='emergenza'&&modo==='touch'?EMERGENZE[teams[0].emergenza===1?1:3].nome.toUpperCase():T[modo]; if(T.colore) k.style.setProperty('--c',T.colore);
    // sul telefono il nome è già scritto sul tasto; «Y» o «F» da soli non dicono che cosa fanno
    if(modo!=='touch'&&T.nome){ const b=document.createElement('b'); b.textContent=T.nome; d.append(b); }
    if(t) d.append(p); li.append(k,d); ul.append(li);
  }
  if(modo==='pad'&&momento==='squadra'){
    const li=document.createElement('li'); li.className='cm-nota'; const b=document.createElement('button');
    b.type='button'; b.className='azione-secondaria cm-prova'; b.textContent='Prova i tasti'; b.onclick=()=>$('vaiProvaTasti').click(); li.append(b); ul.append(li);
  }
}
// All'apertura: il comando con cui si sta giocando e, in pausa, il momento in cui ci si è fermati.
export function apriComandi(){
  let pad=false; try{ pad=[...(navigator.getGamepads?navigator.getGamepads():[])].some(g=>g&&g.connected); }catch(e){ pad=false; }
  const uso=comandoInUso();      // v1.70: chi gioca con la tastiera su un tablet trova la sua scheda
  modo=uso!=='dito'?uso:pad?'pad':document.body.classList.contains('touch')?'touch':'tastiera';
  momento=game.state!=='paused'?'attacco':game.arcade||game.rigoriFinali?'rigori':game.possTeam&&game.possTeam!==teams[0]?'difesa':'attacco';
  disegna();
}
const v=$('vComandi');
if(v){
  v.addEventListener('click',e=>{
    const m=e.target.closest('.cm-modi [data-modo]'), q=e.target.closest('.cm-momenti [data-momento]');
    if(m) modo=m.dataset.modo; else if(q) momento=q.dataset.momento; else return;
    disegna();
  });
  apriComandi();
}
