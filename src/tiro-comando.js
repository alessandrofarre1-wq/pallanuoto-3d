// Un solo gesto per touch, tastiera e controller. Nessuna finestra da inseguire.
export const TIRO_COMANDO=Object.freeze({
  tocco:.16, polso:.36, carica:.9, primaFinta:.25
});
export function prontezzaTiro(p){
  return p?.charging?Math.max(0,Math.min(1,(p.chargeT||0)/TIRO_COMANDO.carica)):0;
}

// Coordinate Z in metri sulla linea di porta, le stesse della fisica del tiro.
export function miraComandoZ(z){
  return z==null?null:Math.max(-1.28,Math.min(1.28,z*1.28));
}
export function latoTiroAlPortiere(p,gk,gx,miraZ){
  if(!Number.isFinite(miraZ)||!gk)return null;
  const dx=gx-p.x,u=Math.abs(dx)<.001?1:Math.max(0,Math.min(1,(gk.x-p.x)/dx));
  const scarto=p.z+u*(miraZ-p.z)-gk.z;
  // Il polso accenna il lato soltanto fuori dai 12 cm centrali. La guida
  // raggiunge la piena escursione per una traiettoria a 90 cm dal portiere.
  const ampiezza=Math.min(1,Math.max(0,(Math.abs(scarto)-.12)/(.9-.12)));
  return ampiezza===0?0:Math.sign(scarto)*ampiezza;
}
