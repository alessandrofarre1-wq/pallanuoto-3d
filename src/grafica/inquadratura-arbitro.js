import { GH, GW, HL } from '../costanti.js';

const limita=(v,min,max)=>Math.min(max,Math.max(min,v));

// Minimo raccordato: resta sempre sotto entrambi i limiti e non introduce
// uno spigolo nel movimento quando la palla arriva sul bordo vicino.
function minimoMorbido(a,b,raggio){
  const d=Math.max(raggio-Math.abs(a-b),0);
  return Math.min(a,b)-d*d/(4*raggio);
}

// Stesso asse in circolazione, in controfuga e nell'attacco schierato.
export function asseTV(fx,far,segnale,altezzaGradi=39){
  const dx=-.08*fx, dz=9.8*far;
  const lookY=(.35+2.35*segnale)*far;
  const dy=Math.hypot(dx,dz)*Math.tan(altezzaGradi*Math.PI/180)-3.35*segnale*far;
  return {dx,dy,dz,lookY};
}

// Il carrello lascia spazio davanti alla palla e una fascia per il pollice.
export function inseguiTV(ball,{portrait,piccolo,touch,scatto,apertura,segnale}){
  const margine=portrait ? .30 : (scatto ? .22 : .06);
  const scala=(piccolo?(portrait?1.22:1.10):1)*(1+margine*apertura);
  const fx=touch&&!portrait
    ? limita(ball.x*.9+limita(ball.x,0,HL)*.12,-HL+4,HL-1.5)
    : limita(ball.x*.85,-HL+4,HL-4);
  const far=(portrait?1.9:1)*scala,sz=ball.z*.45/scala;
  const q=inquadraArbitro({far,fx,sz,ballX:ball.x,ballZ:ball.z,ballY:ball.y,ampiezza:segnale,portrait});
  return {pos:[q.cameraX,q.cameraY,q.cameraZ],look:[fx,q.lookY,q.lookZ],fov:q.fov};
}

// Carrello della TV in diretta. La diagonale di pochi gradi è la stessa
// durante l'avanzamento e davanti alla porta. Il raccordo sul segnale porta
// il bordo lontano in quadro conservando la fascia utile per la palla.
export function inquadraArbitro({far,fx,sz,ballX,ballZ,ballY=.3,ampiezza=0,portrait=false}){
  const u=limita(ampiezza,0,1);
  const cameraZ=11.7*far+sz, lookZ=1.9*far+sz;
  if(portrait)return {cameraX:fx*.65,cameraY:10*far,cameraZ,lookY:.35*far,lookZ,fov:62};

  const asse=asseTV(fx,far,u);
  const cameraX=fx+asse.dx, cameraY=asse.lookY+asse.dy;
  const distanza=Math.hypot(asse.dx,asse.dz),fov=40+2*u;
  function quotaPer(x,y,z,limite){
    const profondita=((cameraX-x)*asse.dx+(cameraZ-z)*asse.dz)/distanza;
    const angolo=Math.atan2(y-cameraY,profondita);
    return cameraY-distanza*Math.tan(Math.atan(limite*Math.tan(fov*Math.PI/360))-angolo);
  }
  let lookY=minimoMorbido(asse.lookY,quotaPer(ballX,ballY,ballZ,-.56),.12*far);
  const vicino=limita((Math.abs(ballX)-6)/3,0,1);
  if(vicino>0){
    const portaX=Math.sign(ballX)*HL;
    const quotaPali=Math.min(quotaPer(portaX,GH,-GW,-.53),quotaPer(portaX,GH,GW,-.53));
    lookY+=(minimoMorbido(lookY,quotaPali,.12*far)-lookY)*vicino*vicino*(3-2*vicino);
  }
  return {cameraX,cameraY,cameraZ,lookY,lookZ,fov};
}
