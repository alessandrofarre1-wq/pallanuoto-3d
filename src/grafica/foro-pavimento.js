// Bordo della piscina coperta del Foro Italico. Campioni nella stessa
// riga dell'atlante della sala; non servono immagini esterne né nuovi materiali.
import { quad } from './impianti-sale.js';

const FASCIA=[4,5,320,178], PESCI=[332,5,446,178], IPPOCAMPO=[786,5,674,178], CONCHIGLIA=[1468,5,568,178];
const PIETRA='#dcd4c4', BASALTO='#484139', BRUNO='#706455';

function zonaLocale([x,y], [u,v,w,h]){ return [x+u,y+v,w,h]; }

function pietra(c,w,h){
  c.fillStyle=PIETRA; c.fillRect(0,0,w,h);
  // Il bordo verso la vasca prosegue la griglia del troppo pieno;
  // verso la sala le figure sfumano nella stessa pietra del camminamento.
  c.fillStyle='#b8af9e'; c.fillRect(0,h-12,w,3);
}

function disegna(c,d,colore,spessore=0){
  const forma=new Path2D(d);
  if(spessore){ c.strokeStyle=colore; c.lineWidth=spessore; c.stroke(forma); }
  else{ c.fillStyle=colore; c.fill(forma); }
}

// Ippocampo romano: l'anteriore è equino e la coda termina in una pinna.
// Il disegno è originale. Occhio, ganascia e costole sono tessere di pietra chiara.
function ippocampo(c){
  disegna(c,'M16 91 C38 106 54 93 66 78 C87 51 115 56 134 65 C153 73 172 76 189 68 C198 61 202 45 212 32 L209 18 L218 24 L220 10 L226 23 C236 26 244 34 251 42 L264 50 Q266 57 258 61 L245 58 L238 52 Q228 52 224 66 C221 80 218 91 206 97 C190 106 169 105 145 93 C115 79 105 73 91 80 C76 87 70 107 49 109 C34 110 24 102 16 91 Z',BASALTO);
  disegna(c,'M121 71 Q142 75 153 72 Q173 68 191 64 Q203 62 211 47 Q220 48 218 67 Q220 84 207 94 Q189 111 164 101 Q147 96 137 87 Q132 78 121 71 Z',BASALTO);
  // Criniera frastagliata, pinne del fianco e le due zampe in scorcio.
  disegna(c,'M215 27 Q199 23 191 36 L202 34 L185 47 L194 46 L179 61 L194 58 L177 70 L196 66 Q204 51 215 27 Z',BASALTO);
  disegna(c,'M65 80 C63 62 57 52 43 45 Q46 59 50 62 Q38 59 32 53 Q35 73 60 87 Z',BASALTO);
  disegna(c,'M22 96 Q9 95 3 82 L1 70 Q10 73 15 79 L12 61 Q23 66 27 81 Z',BASALTO);
  disegna(c,'M124 84 Q116 97 120 104 Q99 95 101 79 M143 90 Q138 101 141 108 Q123 102 124 86',BASALTO);
  disegna(c,'M208 86 Q216 91 232 84 L249 80 L263 96 L271 96 L271 101 L259 101 L246 86 L224 101 Q208 109 197 99 Z',BASALTO);
  disegna(c,'M193 94 Q209 108 220 107 L242 103 L245 120 L253 121 L254 126 L241 125 L236 111 L219 116 Q202 118 186 102 Z',BASALTO);
  disegna(c,'M217 33 Q214 47 208 51 M226 37 Q232 35 235 39 M242 47 L250 52 M227 56 Q216 56 214 66 M207 71 Q202 86 191 93 M204 73 Q206 85 194 90 M193 72 Q192 84 176 91 M180 82 Q163 88 146 80 M134 76 Q119 67 106 68 M114 75 Q84 63 71 85 Q56 107 39 104',PIETRA,2.1);
  c.fillStyle=PIETRA; c.beginPath(); c.ellipse(232,40,2.6,1.8,-.25,0,Math.PI*2); c.fill();
  c.fillStyle=BASALTO; c.fillRect(232,39.4,1.2,1.1);
}

// Delfini e brevi increspature lasciano visibile il fondo di travertino.
function delfino(c,x,y,scala){
  c.save(); c.translate(x,y); c.scale(scala,scala);
  disegna(c,'M1 22 Q14 19 24 13 Q40 -1 64 6 Q56 1 54 -4 Q67 -2 73 8 Q87 10 92 19 L101 21 Q101 25 89 23 Q67 17 51 21 Q55 25 57 30 Q46 29 40 22 Q20 31 4 25 Q8 33 4 39 Q2 30 -6 28 Q-12 25 -17 22 Q-6 19 1 22 Z',BASALTO);
  disegna(c,'M24 19 Q42 7 59 10 M68 12 Q79 13 84 17',PIETRA,1.7);
  c.restore();
}
function conchiglia(c){
  // Conchiglia a ventaglio. Le costole schiarite convergono nella cerniera.
  disegna(c,'M-9 37 C-30 26 -58 8 -64 -10 Q-68 -20 -57 -23 Q-59 -34 -47 -34 Q-47 -45 -34 -41 Q-28 -50 -17 -44 Q-9 -54 0 -45 Q10 -54 18 -44 Q30 -51 35 -41 Q50 -44 49 -34 Q63 -35 60 -22 Q73 -19 66 -6 C57 13 30 30 9 37 L14 44 Q0 54 -14 44 Z',BASALTO);
  for(const [x,y] of [[-53,-17],[-43,-29],[-31,-36],[-16,-39],[0,-41],[17,-39],[33,-35],[46,-28],[57,-16]]){
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x*.7,6,x*.13,32);
    c.strokeStyle=PIETRA; c.lineWidth=2.3; c.stroke();
  }
}
function onde(c,x,y,l){
  c.save(); c.translate(x,y); c.scale(l,1);
  disegna(c,'M0 4 Q12 6 22 1 Q29 -2 36 1 Q30 0 25 5 Q15 11 0 7 Z',BRUNO);
  c.restore();
}

function campiona(c,area,figura){
  const [x,y,w,h]=area;
  c.save(); c.translate(x,y); c.beginPath(); c.rect(0,0,w,h); c.clip();
  pietra(c,w,h);
  c.lineCap='round'; c.lineJoin='round';
  figura?.(c);
  c.restore();

  // Ciascuna tessera prende il colore al proprio centro. La malta è poco
  // contrastata: il motivo resta leggibile anche col filtro dei mipmap.
  const imm=c.getImageData(x,y,w,h), dati=imm.data, colori=new Uint8ClampedArray(dati);
  const passo=2;
  for(let py=0;py<h;py+=passo){
    const fila=Math.floor(py/passo), sfalsa=fila%2;
    for(let px=-sfalsa;px<w;px+=passo){
      const centro=(Math.min(h-1,py+1)*w+Math.max(0,Math.min(w-1,px+1)))*4;
      const sale=Math.imul(px+49,0x1f1f1f1)^Math.imul(py+73,0x59d91);
      const mescola=Math.imul(sale^(sale>>>16),0x85ebca6b);
      const varia=((mescola^(mescola>>>13))&15)-7;
      const accanto=(Math.min(h-1,py)*w+Math.max(0,px))*4;
      const pietraChiara=colori[centro]>170, venatura=pietraChiara?varia*.045:varia;
      for(let j=py;j<Math.min(h,py+passo);j++)for(let i=Math.max(0,px);i<Math.min(w,px+passo);i++){
        const k=(j*w+i)*4;
        const fuga=(i===px||j===py)?(pietraChiara?.003:.075):0;
        for(let can=0;can<3;can++){
          const tessera=(colori[centro+can]*3+colori[accanto+can])*.25+venatura;
          dati[k+can]=tessera+(155-tessera)*fuga;
        }
      }
    }
  }
  c.putImageData(imm,x,y);
}

export function dipingiPavimentoForo(c,zona){
  // Gli spazi tra campioni contengono la stessa pietra: nelle viste basse
  // il filtro del bordo non raccoglie il colore delle altre carte dell'atlante.
  const [x,y,w,h]=zona;
  c.save(); c.translate(x,y); c.fillStyle=PIETRA; c.fillRect(0,0,w,h);
  c.translate(0,FASCIA[1]); pietra(c,w,FASCIA[3]); c.restore();
  campiona(c,zonaLocale(zona,FASCIA));
  campiona(c,zonaLocale(zona,PESCI),ctx=>{
    delfino(ctx,83,91,1.1); delfino(ctx,266,72,.72);
    onde(ctx,60,130,1.7); onde(ctx,192,105,1); onde(ctx,331,111,1.5);
  });
  campiona(c,zonaLocale(zona,IPPOCAMPO),ctx=>{
    ctx.save(); ctx.translate(168,25); ippocampo(ctx); ctx.restore();
    delfino(ctx,514,68,.70);
    onde(ctx,108,116,1.65); onde(ctx,220,148,1.4); onde(ctx,454,128,2); onde(ctx,579,102,.9);
  });
  campiona(c,zonaLocale(zona,CONCHIGLIA),ctx=>{
    ctx.save(); ctx.translate(283,90); conchiglia(ctx); ctx.restore();
    delfino(ctx,52,68,1.18);
    ctx.save(); ctx.translate(516,0); ctx.scale(-1,1); delfino(ctx,0,68,1.18); ctx.restore();
    onde(ctx,73,125,1.6); onde(ctx,191,139,1); onde(ctx,375,128,1.6);
  });
}

// Alle estremità di ciascun lato il bordo esterno è più lungo di quello
// interno. I due lati adiacenti condividono la stessa diagonale. Il filetto interno
// gira sul bordo e i motivi guardano chi sta dentro la vasca.
export function pavimentoForo(c,zona){
  const quota=.316, mezza=.65, xBordo=16.4, zBordo=14;
  // Dal bordo della griglia fino alle pareti la pietra è lo stesso impasto
  // della figurazione. Nessuna sovrapposizione fra i tratti del camminamento.
  const fondo=zonaLocale(zona,[FASCIA[0]+3,FASCIA[1]+28,FASCIA[2]-6,FASCIA[3]-56]);
  const rettangolo=(x,nord,sud)=>[[-x,quota,nord],[x,quota,nord],[x,quota,sud],[-x,quota,sud]];
  const interno=rettangolo(xBordo-mezza,-zBordo+mezza,zBordo-mezza);
  const esterno=rettangolo(xBordo+mezza,-zBordo-mezza,zBordo+mezza);
  function riempi(piccolo,grande){
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      c.dipinto(quad(piccolo[i],piccolo[j],grande[j],grande[i]),fondo);
    }
  }
  riempi(rettangolo(c.PX+.30,-c.PZ-.30,c.PZ+.30),interno);
  riempi(esterno,rettangolo(25,-25.3,17.5));
  function lato(asse,segno,passi,figure){
    const trasverso=asse==='x'?zBordo:xBordo;
    const punto=(i,verso)=>{
      let l=passi[i];
      if(i===0)l-=verso*mezza;
      if(i===passi.length-1)l+=verso*mezza;
      const t=segno*(trasverso+verso*mezza);
      return asse==='x'?[l,quota,t]:[t,quota,l];
    };
    const cresce=asse==='x'?segno<0:segno>0;
    for(let i=0;i<figure.length;i++){
      const inizio=cresce?i:i+1, fine=cresce?i+1:i;
      c.dipinto(quad(punto(inizio,-1),punto(fine,-1),punto(fine,1),punto(inizio,1)),zonaLocale(zona,figure[i]));
    }
  }
  const corsia=[-xBordo,-12.4,-8.2,-4.1,0,4.1,8.2,12.4,xBordo];
  lato('x',-1,corsia,[PESCI,CONCHIGLIA,FASCIA,IPPOCAMPO,PESCI,FASCIA,CONCHIGLIA,PESCI]);
  lato('x', 1,corsia,[PESCI,FASCIA,CONCHIGLIA,PESCI,IPPOCAMPO,CONCHIGLIA,FASCIA,PESCI]);
  const testa=[-zBordo,-9.6,-4.2,-2.4,2.4,4.2,9.6,zBordo];
  lato('z',-1,testa,[CONCHIGLIA,PESCI,FASCIA,IPPOCAMPO,FASCIA,PESCI,CONCHIGLIA]);
  lato('z', 1,testa,[PESCI,IPPOCAMPO,FASCIA,CONCHIGLIA,FASCIA,IPPOCAMPO,PESCI]);
}
