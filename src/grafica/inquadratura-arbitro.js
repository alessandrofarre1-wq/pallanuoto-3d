const limita=(v,min,max)=>Math.min(max,Math.max(min,v));

// Minimo raccordato: resta sempre sotto entrambi i limiti e non introduce
// uno spigolo nel movimento quando la palla arriva sul bordo vicino.
function minimoMorbido(a,b,raggio){
  const d=Math.max(raggio-Math.abs(a-b),0);
  return Math.min(a,b)-d*d/(4*raggio);
}

// Quote della sola vista TV. La regia fornisce un'ampiezza già raccordata
// nel tempo; nessuna posizione della palla o dell'arbitro viene modificata.
// far, fx e sz sono quelli della telecamera ordinaria in render.js.
export function inquadraArbitro({far,fx,sz,ballX,ballZ,ballY=.3,ampiezza=0,portrait=false}){
  const u=limita(ampiezza,0,1);
  if(portrait)return {cameraY:10*far,lookY:.35*far,fov:62};

  const cameraY=(10-u)*far,fov=40+2*u;
  const desiderata=(.35+2.35*u)*far;
  // Il pitch può salire finché il centro della palla resta sopra il 78%
  // dello schermo. La profondità tiene conto della diagonale verso la porta.
  const dx=fx*.35,dz=-9.8*far,distanza=Math.hypot(dx,dz);
  const profondita=((ballX-fx*.65)*dx+(ballZ-(11.7*far+sz))*dz)/distanza;
  const angoloPalla=Math.atan2(ballY-cameraY,profondita);
  const pitchMinimo=Math.atan(-.56*Math.tan(fov*Math.PI/360))-angoloPalla;
  const limiteLook=cameraY-distanza*Math.tan(pitchMinimo);
  const lookY=minimoMorbido(desiderata,limiteLook,.12*far);
  return {cameraY,lookY,fov};
}
