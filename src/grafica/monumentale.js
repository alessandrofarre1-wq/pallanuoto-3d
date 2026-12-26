// Stadio Monumentale di Torino, vasca coperta in assetto gara.
// La sezione trasversale è comune alla volta, alle costole e alle due testate.
import * as THREE from 'three';
import { pavimento, quad, scatola } from './impianti-sale.js';

export const VETRATA_MONUMENTALE=Object.freeze({
  zona:[8,8,504,174], xMin:-29, xMax:29, ripetizioni:8, z:28.75, yMin:7.30, yMax:9.95,
});
const X=29, Z=28.8;
const LUCERNARIO=[536,8,504,174], FINESTRONE=[1066,8,296,174], SCHERMO=[1390,8,334,174];
const VARCO=[1754,8,128,174], BANDIERA=[1905,8,127,174], FACCIATA=[5,201,2038,352];
const PANNELLO_VOLTA=[8,558,390,16], CALCE=[430,558,48,16], SOTTOPEDANA=[510,558,48,16];
const CREMA=0xf5eddc, CEMENTO=0xbbc5b7, AZZURRO=0x75b9ad;
const VOLTA=[[-Z,10.4],[-24.9,13.75],[-17,15.68],[-8.3,16.75],[0,17.05],
  [8.3,16.75],[17,15.68],[24.9,13.75],[Z,10.4]];

// Lo stipite e il davanzale proseguono sull'attacco alla campata contigua.
function vetro(x,[a,b,w,h],colonne,righe,alto=false){
  const cielo=x.createLinearGradient(0,b,0,b+h);
  cielo.addColorStop(0,alto?'#f8f9ec':'#dce7e2');cielo.addColorStop(.52,alto?'#e4f0e9':'#c4d6d1');
  cielo.addColorStop(1,alto?'#cedbd5':'#9fafa6');
  x.fillStyle='#74837a';x.fillRect(a-3,b-3,w+6,h+6);
  x.fillStyle=cielo;x.fillRect(a+2,b+3,w-4,h-6);
  x.save();x.beginPath();x.rect(a+2,b+3,w-4,h-6);x.clip();
  if(!alto){
    x.fillStyle='rgba(85,107,94,.20)';
    for(let i=0;i<24;i++){
      const cx=a+i*w/23, cy=b+h*(.86+.038*Math.cos(i*.9));
      x.beginPath();x.ellipse(cx,cy,w*.055,h*(.05+.03*(1+Math.sin(i*2.9))),0,0,Math.PI*2);x.fill();
    }
  }
  for(let i=1;i<colonne;i++){
    const u=a+i*w/colonne;const sp=(i*2===colonne?4:2.5);
    x.fillStyle=alto?'#98a99e':'#75847e';x.fillRect(u-sp/2,b,sp,h);
    x.fillStyle='#dce6db';x.fillRect(u+sp/2,b,1.3,h);
  }
  for(let i=1;i<righe;i++){
    const v=b+i*h/righe;x.fillStyle=alto?'#a1afa6':'#808f87';x.fillRect(a,v-1,w,2.4);
  }
  x.restore();
}
export function dipingiMonumentale(x){
  // Campate longitudinali verniciate: la luce diffusa dei lucernari raggiunge
  // anche il rovescio del solaio. Una sola striscia sull'atlante già in uso.
  for(const [zona,tinta] of [[PANNELLO_VOLTA,'#d2dcd8'],[CALCE,'#e6e5db'],[SOTTOPEDANA,'#aecbd0']]){
    const [a,b,w,h]=zona;x.fillStyle=tinta;x.fillRect(a-3,b-3,w+6,h+6);
  }
  x.fillStyle='rgba(104,121,118,.18)';
  for(let i=1;i<32;i++)x.fillRect(PANNELLO_VOLTA[0]+PANNELLO_VOLTA[2]*i/32,555,1,22);
  vetro(x,VETRATA_MONUMENTALE.zona,6,2);
  vetro(x,LUCERNARIO,6,1,true);
  vetro(x,FINESTRONE,5,8);
  vetro(x,VARCO,4,3);
  const [a,b,w,h]=FACCIATA, g=x.createLinearGradient(0,b,0,b+h);
  g.addColorStop(0,'#e1e4d7');g.addColorStop(.55,'#e9e9dc');g.addColorStop(1,'#c7cdbc');
  x.fillStyle=g;x.fillRect(a-4,b-4,w+8,h+8);
  for(let i=1;i<12;i++){
    x.fillStyle='rgba(121,132,116,.15)';x.fillRect(a+w*i/12,b,1,h);
  }
  const [sx,sy,sw,sh]=SCHERMO;
  x.fillStyle='#373e3b';x.fillRect(sx-3,sy-3,sw+6,sh+6);
  const display=x.createLinearGradient(sx,sy,sx+sw,sy+sh);
  display.addColorStop(0,'#18262c');display.addColorStop(1,'#0c161b');
  x.fillStyle=display;x.fillRect(sx+4,sy+4,sw-8,sh-8);
  const [fx,fy,fw,fh]=BANDIERA;
  x.fillStyle='#e7bb46';x.fillRect(fx-3,fy-3,fw+6,fh+6);
  x.fillStyle='#284a76';x.fillRect(fx-3,fy+fh*.5,fw+6,fh*.5+3);
  for(let i=0;i<5;i++){
    const ombra=x.createLinearGradient(fx+i*fw/5,0,fx+(i+1)*fw/5,0);
    ombra.addColorStop(0,'rgba(255,255,255,.10)');ombra.addColorStop(.70,'rgba(0,0,0,0)');ombra.addColorStop(1,'rgba(0,0,0,.13)');
    x.fillStyle=ombra;x.fillRect(fx+i*fw/5,fy,fw/5,fh);
  }
}
function lastra(c,a,b,d,e,colore){c.muro(quad(a,b,d,e),'pietra',colore);}
function parete(c,x,za,zb,base,alto,zona,colore=0xffffff){
  c.dipinto(quad([x,base,za],[x,base,zb],[x,alto,zb],[x,alto,za]),zona,colore);
}
// La nervatura appoggia sull'intradosso. Le tre facce visibili in ogni
// campata conservano il proprio verso anche se guardate dall'altra testata.
function nervatura(c,x){
  const pos=[],uv=[],ind=[];
  function faccia(a,b,d,e,inv=false){
    const i=pos.length/3;pos.push(...a,...b,...d,...e);uv.push(0,0,1,0,1,1,0,1);
    ind.push(...(inv?[i,i+2,i+1,i,i+3,i+2]:[i,i+1,i+2,i,i+2,i+3]));
  }
  const sx=x-.25, dx=x+.25;
  for(let i=1;i<VOLTA.length;i++){
    const [za,ya]=VOLTA[i-1],[zb,yb]=VOLTA[i],da=.48+.31*Math.abs(za/Z),db=.48+.31*Math.abs(zb/Z);
    faccia([sx,ya,za],[sx,ya-da,za],[sx,yb-db,zb],[sx,yb,zb]);
    faccia([dx,ya,za],[dx,ya-da,za],[dx,yb-db,zb],[dx,yb,zb],true);
    faccia([sx,ya-da,za],[dx,ya-da,za],[dx,yb-db,zb],[sx,yb-db,zb]);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();c.muro(g,'pietra',CEMENTO);
}
function tetto(c){
  const v=VETRATA_MONUMENTALE;
  for(let i=1;i<VOLTA.length;i++){
    const [za,ya]=VOLTA[i-1],[zb,yb]=VOLTA[i];
    c.dipinto(quad([-X,ya,za],[X,ya,za],[X,yb,zb],[-X,yb,zb]),PANNELLO_VOLTA);
  }
  // Il lucernario segue l'inclinazione della copertura, sopra al nastro verticale.
  for(let i=0;i<v.ripetizioni;i++){
    const a=v.xMin+(v.xMax-v.xMin)*i/v.ripetizioni+.19,b=a+(v.xMax-v.xMin)/v.ripetizioni-.38;
    for(const s of [-1,1]){
      c.dipinto(quad([a,v.yMin,s*v.z],[b,v.yMin,s*v.z],[b,v.yMax,s*v.z],[a,v.yMax,s*v.z]),v.zona);
      c.dipinto(quad([a,10.46,s*28.62],[b,10.46,s*28.62],[b,13.57,s*24.99],[a,13.57,s*24.99]),LUCERNARIO);
    }
  }
  for(const x of [-21.75,-7.25,7.25,21.75])nervatura(c,x);
  for(const lato of [-1,1])c.condottoLaterale(parte=>condotto(parte,lato));
}
function condotto(c,lato){
  const z=lato*20.55,y=12.99;
  const g=new THREE.CylinderGeometry(.50,.50,56.9,10,1,true);
  g.rotateZ(Math.PI/2);g.translate(0,y,z);c.muro(g,'metallo',0x9ca99e);
  for(const x of [-21.75,-7.25,7.25,21.75]){
    for(const dz of [-.32,.32]){
      const u=z+dz;
      lastra(c,[x-.057,y+.37,u],[x+.057,y+.37,u],[x+.057,14.36,u],[x-.057,14.36,u],0x819188);
    }
  }
}
function torre(c){
  const faccia=-22.42, schiena=-24.65, fianco=1.28;
  const livello3=3, livello5=5, livello10=10, fusto=0xb6b9b0;
  // Il nucleo in calcestruzzo comprende un vero varco incassato al 5 m.
  // Il fondo scuro e gli imbotti rimangono distinguibili di scorcio nei replay.
  for(const z of [-fianco,fianco]){
    c.dipinto(quad([schiena,.30,z],[faccia,.30,z],[faccia,11.93,z],[schiena,11.93,z]),CALCE,0x9ca49a);
  }
  for(const [a,b] of [[-fianco,-.42],[.42,fianco]])parete(c,faccia,a,b,.30,11.93,CALCE,fusto);
  parete(c,faccia,-.42,.42,.30,livello5,CALCE,fusto);
  parete(c,faccia,-.42,.42,livello5+1.70,11.93,CALCE,fusto);
  const dentro=faccia-.65;
  for(const z of [-.42,.42])c.dipinto(quad([dentro,livello5,z],[faccia,livello5,z],
    [faccia,livello5+1.70,z],[dentro,livello5+1.70,z]),CALCE,0xb2b1a0);
  parete(c,dentro,-.42,.42,livello5,livello5+1.70,CALCE);
  // Il serramento arretrato è protetto dalla pensilina superiore.
  c.dipinto(quad([dentro+.01,livello5,-.4],[dentro+.01,livello5,.4],
    [dentro+.01,livello5+1.59,.4],[dentro+.01,livello5+1.59,-.4]),CALCE,0x6a6b60);
  for(const [base,alto] of [[.33,2.52],[livello3,4.18],[livello10,11.45]]){
    c.dipinto(quad([faccia+.01,base,-.4],[faccia+.01,base,.4],
      [faccia+.01,alto,.4],[faccia+.01,alto,-.4]),CALCE,0x74796f);
  }
  for(const z of [-4.18,-2.36,2.36,4.18]){
    const g=new THREE.CylinderGeometry(.13,.16,2.42,5,1,true);
    g.translate(-21.22,1.51,z);c.muro(g,'pietra',CREMA);
  }
  for(const [livello,largh,punta] of [[livello3,9.20,-17.65],[livello5,2.65,-18.48],[livello10,3.54,-18.65]]){
    const quota=livello-.19;
    const coda=-23.59,centro=(punta+coda)/2;
    scatola(c,punta-coda,.38,largh,centro,quota,0,'pietra',CREMA,3);
    c.dipinto(quad([coda,quota-.196,largh/2],[punta,quota-.196,largh/2],
      [punta,quota-.196,-largh/2],[coda,quota-.196,-largh/2]),SOTTOPEDANA,0xffffff,new THREE.Vector3(0,100,0));
    // Fascia chiara e piano antiscivolo verde acqua.
    lastra(c,[punta+.01,quota-.12,-largh/2],[punta+.01,quota-.12,largh/2],
      [punta+.01,quota+.12,largh/2],[punta+.01,quota+.12,-largh/2],AZZURRO);
    lastra(c,[coda,quota+.194,-largh/2],[punta,quota+.194,-largh/2],
      [punta,quota+.194,largh/2],[coda,quota+.194,largh/2],0x8ac5b9);
    for(const s of [-1,1]){
      const z=s*(largh/2-.11), h=quota+.94;
      lastra(c,[coda,h-.065,z],[punta-.38,h-.065,z],[punta-.38,h,z],[coda,h,z],0xae9e71);
      for(const x of [coda+.12,punta-.46])lastra(c,[x,quota+.19,z],[x+.075,quota+.19,z],[x+.075,h,z],[x,h,z],0xae9e71);
    }
  }
  for(const z of [-5.55,5.55]){
    const piede=new THREE.CylinderGeometry(.31,.38,1.05,4,1,true,Math.PI/4);
    piede.translate(-19.35,.86,z);c.muro(piede,'pietra',CREMA);
    scatola(c,3.76,.14,.67,-18.75,1.45,z,'pietra',0x72ad9e);
  }
}
function testate(c){
  for(const s of [-1,1]){
    const x=s*X;
    parete(c,x,-Z,Z,.27,10.4,FACCIATA);
    for(let i=1;i<VOLTA.length;i++){
      const [za,ya]=VOLTA[i-1],[zb,yb]=VOLTA[i];
      c.dipinto(quad([x,10.39,za],[x,10.39,zb],[x,yb,zb],[x,ya,za]),CALCE);
    }
    for(const z of [-16,-7.4,0,7.4,16])parete(c,x-s*.05,z-1.42,z+1.42,.34,2.8,VARCO);
  }
  for(const z of [-9.3,9.3])parete(c,-X+.095,z-2.67,z+2.67,3.65,11.44,FINESTRONE);
  // Loggia sulla testata opposta; il drappo gialloblù è appeso alla balaustra.
  const x=X-2.05;
  scatola(c,2.06,.32,37.4,X-1.03,4.00,0,'pietra',CREMA);
  parete(c,x-.02,-18.7,18.7,4.12,4.61,FACCIATA);
  for(let z=-18;z<=18;z+=3)lastra(c,[x,4.61,z],[x,4.61,z+.08],[x,5.31,z+.08],[x,5.31,z],0x899990);
  lastra(c,[x,5.26,-18.7],[x,5.26,18.7],[x,5.34,18.7],[x,5.34,-18.7],0x8a9b91);
  parete(c,x-.075,-2.62,2.62,3.07,5.29,BANDIERA);
  c.torreInTestata(torre);
}
export function monumentale(c){
  pavimento(c,c.PX,c.PZ,[X,-Z,Z],'ceramica',0xd1d5ca,2);
  for(const s of [-1,1]){
    const z=s*Z;
    lastra(c,[-X,.28,z],[X,.28,z],[X,10.4,z],[-X,10.4,z],0xe6eadc);
    const zs=s*25.60;
    c.dipinto(quad([-3.16,7.4,zs],[3.16,7.4,zs],[3.16,10.5,zs],[-3.16,10.5,zs]),SCHERMO);
  }
  tetto(c);testate(c);
  return 14.6;
}
