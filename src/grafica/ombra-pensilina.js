// Intersezione del raggio verso il sole (-10,30,14) con il tetto della tribuna.
// La penombra di 70 cm raccorda le file illuminate e quelle sotto la copertura.
export function ombraPensilina(x,y,z,mezzoZ){
  const quota=6.9-y;
  if(quota<=.6)return 0;
  const xTetto=x-quota/3,zTetto=z+quota*14/30;
  const bordo=Math.min(22.4-Math.abs(xTetto),-mezzoZ-7.85-zTetto,zTetto+mezzoZ+12.31);
  const t=Math.max(0,Math.min(1,(bordo+.35)/.7));
  return t*t*(3-2*t);
}
