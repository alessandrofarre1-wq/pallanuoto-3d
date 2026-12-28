// Accessori e sedute condividono l'atlante e la mesh dell'arena.
// Le coordinate del piano di lavoro corrispondono alle mani degli ufficiali.
import * as THREE from 'three';

export const FINITURE_GIURIA = {
  referto: [5,.07], tastiera:[14,.28], console:[18,.35], monitor:[34,.65], plastica:[15,.27], pianoGiuria:[16,.23], targaGiuria:[14,.22],
};

export function atlanteGiuria(x,celle) {
  function parte(nome, a, b, w, h, fondo, disegna) {
    celle[nome]=[512+a+2,512+b+2,w-4,h-4];
    x.save(); x.translate(a,b); x.fillStyle=fondo; x.fillRect(0,0,w,h);
    disegna?.(); x.restore();
  }
  parte('referto',0,0,96,128,'#f1efe6',()=>{
    x.fillStyle='#42647b'; x.fillRect(10,12,71,5); x.fillRect(10,24,44,2);
    x.fillStyle='#a5b2b9';
    for(let i=0;i<9;i++)x.fillRect(10,38+i*8,76,1);
    for(const i of [10,23,53,70,85])x.fillRect(i,38,1,65);
  });
  parte('tastiera',96,0,152,86,'#626b72',()=>{
    x.fillStyle='#232b33';
    for(let r=0;r<4;r++)for(let c=0;c<12;c++)x.fillRect(8+c*11.4+(r%2)*2,7+r*10,8.5,6.6);
    x.fillRect(41,49,66,5); x.fillStyle='#78838b'; x.fillRect(57,61,40,16);
  });
  parte('console',0,132,158,112,'#314454',()=>{
    x.fillStyle='#142936'; x.fillRect(9,8,138,39);
    x.fillStyle='#6dc9bb'; x.fillRect(18,19,23,3); x.fillRect(18,30,58,2);
    for(let j=0;j<2;j++)for(let i=0;i<5;i++){
      x.fillStyle=i===4?(j?'#dca55f':'#72bda3'):'#b9bec2';
      x.fillRect(12+i*28,57+j*21,20,14);
    }
  });
  parte('monitor',160,132,96,100,'#1c313d',()=>{
    x.fillStyle='#adc7d0'; x.fillRect(8,10,57,4);
    for(let i=0;i<5;i++){x.fillStyle=i%2?'#547780':'#42616a'; x.fillRect(8,25+12*i,76,7);}
  });
  parte('pianoGiuria',98,92,51,28,'#dde0dc');
  parte('targaGiuria',160,235,94,21,'#304655',()=>{
    x.font='600 13px sans-serif';x.textAlign='center';x.fillStyle='#f0f3f4';x.fillText('GIURIA',47,15);
  });
  parte('plastica',166,92,55,33,'#485764');
  // Piccola tinta usata dalle due figure lontane nella versione statica dell'arena.
  parte('pelle',228,92,24,28,'#deb18a');
}

export function creaTavoloGiuria(PZ,{pezzo,scatola,piano}) {
  const z=-PZ-1.70, seduta=-PZ-2.25;
  scatola(3.2,.08,.82,'pianoGiuria',0,1.04,z);
  for(const x of [-1.32,1.32]) {
    for(const dz of [-.25,.25])scatola(.045,.70,.045,'plastica',x,.65,z+dz);
    scatola(.065,.032,.57,'plastica',x,.32,z);
  }
  scatola(3.12,.54,.045,'plastica',0,.72,z+.38);
  pezzo(new THREE.PlaneGeometry(.76,.165),'targaGiuria',0,.77,z+.405);

  for(const x of [-1,0,1]){
    scatola(.44,.045,.42,'plastica',x,.7375,seduta);
    pezzo(new THREE.BoxGeometry(.41,.30,.04),'plastica',x,1.04,seduta-.22,-.11);
    for(const dx of [-.17,.17]){
      scatola(.027,.43,.027,'acciaio',x+dx,.51,seduta+.15);
      scatola(.027,.63,.027,'acciaio',x+dx,.615,seduta-.16);
    }
  }
  const referto=-PZ-1.83;
  scatola(.24,.012,.33,'plastica',-1.13,1.086,referto);
  piano(.215,.295,'referto',-1.13,1.094,referto);
  scatola(.10,.012,.025,'acciaio',-1.13,1.10,referto+.14);
  // Il pennino termina sul foglio, l'impugnatura sale verso la mano.
  pezzo(new THREE.CylinderGeometry(.006,.003,.095,6),'scuro',-1.13,1.136,referto,-.42,0,-.28);

  const base=-PZ-1.86;
  scatola(.42,.018,.25,'plastica',0,1.089,base);
  piano(.389,.222,'tastiera',0,1.100,base);
  const cerniera=base+.12;
  pezzo(new THREE.BoxGeometry(.42,.255,.014),'plastica',0,1.224,cerniera+.020,.16);
  pezzo(new THREE.PlaneGeometry(.389,.222),'monitor',0,1.224, cerniera+.011,.16,Math.PI,0);

  const comandi=-PZ-1.80;
  pezzo(new THREE.BoxGeometry(.46,.065,.27),'plastica',1.0,1.119,comandi,-.12);
  pezzo(new THREE.PlaneGeometry(.425,.23),'console',1.0,1.155,comandi,-Math.PI/2-.12);
}
