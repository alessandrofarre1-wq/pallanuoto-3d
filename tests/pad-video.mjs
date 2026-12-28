import assert from 'node:assert/strict';
import {inviaPadLocale} from '../src/tv/pad-video.js';

// Un controller fisico sulla TV comanda il gioco che gira sul telefono.
// Il telefono può continuare a giocare con il suo schermo quando il pad tace.
const windowFinto=new EventTarget(),doc=new EventTarget(),pad={connected:true,axes:[.02,0,0,0],buttons:Array(17).fill(0)};
doc.hidden=false;let adesso=0,id=0,gp=pad;const raf=new Map(),pacchetti=[];
const originali=new Map();
for(const [chiave,valore] of Object.entries({window:windowFinto,document:doc,navigator:{getGamepads:()=>[gp]},
  requestAnimationFrame:cb=>{raf.set(++id,cb);return id;},cancelAnimationFrame:id=>raf.delete(id)})){
  originali.set(chiave,Object.getOwnPropertyDescriptor(globalThis,chiave));
  Object.defineProperty(globalThis,chiave,{configurable:true,value:valore});
}
function avanza(ms){adesso+=ms;const callbacks=[...raf.values()];raf.clear();callbacks.forEach(cb=>cb(adesso));}
const pulito=p=>p&&p.tasti.every(n=>n===0)&&p.assi.every(n=>n===0);
let ponte;
try{
  ponte=inviaPadLocale(p=>pacchetti.push(p));avanza(1000);assert.equal(pacchetti.length,0);
  pad.axes[0]=.72;pad.buttons[2]=1;avanza(16);
  assert.deepEqual(pacchetti[0].assi,[.72,0,0,0]);assert.equal(pacchetti[0].tasti[2],1);
  avanza(80);assert.equal(pacchetti.length,1);avanza(60);assert.equal(pacchetti.length,2);
  pad.axes[0]=.03;pad.buttons[2]=0;avanza(16);
  assert.ok(pulito(pacchetti.at(-1)));avanza(1000);assert.equal(pacchetti.length,3);
  pad.buttons[9]=1;avanza(16);doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(pulito(pacchetti.at(-1)));const prima=pacchetti.length;
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));avanza(200);assert.equal(pacchetti.length,prima);
  pad.buttons[9]=0;avanza(16);pad.axes[2]=-.8;avanza(16);assert.equal(pacchetti.at(-1).assi[2],-.8);
  gp=null;windowFinto.dispatchEvent(new Event('gamepaddisconnected'));avanza(250);assert.ok(pulito(pacchetti.at(-1)));
  const fine=pacchetti.length;ponte.chiudi();avanza(500);assert.equal(pacchetti.length,fine);assert.equal(raf.size,0);
  console.log('Pad fisico TV in streaming: pressione, mira, heartbeat, rilascio e silenzio a riposo verificati.');
}finally{
  ponte?.chiudi();
  for(const [k,d] of originali){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
}
