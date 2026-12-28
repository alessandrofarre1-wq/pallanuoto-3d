function zoneAnatomiche(T,disegna,regioni) {
  const maschera=new T.MeshBasicMaterial({toneMapped:false});
  maschera.customProgramCacheKey=()=>regioni;
  maschera.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 qSonda;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nqSonda=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 qSonda;')
      .replace('#include <dithering_fragment>',`
        float x=abs(qSonda.x+.004), y=qSonda.y, z=qSonda.z, zona=0.;
        ${regioni}
        gl_FragColor=vec4(zona/255.,0.,0.,1.);`);
  };
  const indici=disegna(maschera);
  maschera.dispose();
  return indici;
}

// La maschera segue il volto originale quando le ossa lo spostano.
// I campioni sono interni a ciascuna zona, lontani dai bordi fra pelle e labbra.
export function misuraBarbaEPelle(T, disegna, volto) {
  const zone=zoneAnatomiche(T,disegna,`
    if(z>.025){
      if(x>.012 && x<.024 && y>1.565 && y<1.572) zona=1.;
      if(x<.019 && y>1.510 && y<1.530) zona=2.;
      if(x>.048 && x<.064 && y>1.540 && y<1.557) zona=3.;
      if(x<.022 && y>1.555 && y<1.559) zona=4.;
      if(x>.040 && x<.059 && y>1.603 && y<1.617) zona=5.;
    }`);
  const campioni = [[],[],[],[],[],[]];
  for (let i=0; i<zone.length; i+=4) if (zone[i]) campioni[zone[i]].push(i);
  const [,baffo,mento,guancia,labbra,zigomo] = campioni;
  function copertura(a,b,zona) {
    const cambiati = zona.filter(i=>Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])))>=12).length;
    return cambiati/zona.length;
  }
  const rasato = volto('nessuna',2), barba = {};
  for (const taglio of ['barba_leggera','barba_corta','barba_piena','baffi','pizzetto']) {
    const fotogramma = volto(taglio,2);
    barba[taglio] = Object.fromEntries(Object.entries({baffo,mento,guancia,labbra,zigomo})
      .map(([nome,zona])=>[nome,copertura(rasato,fotogramma,zona)]));
  }
  const carnagioni=[];
  for (const tono of [0,2,4,6]) {
    const foto=volto('nessuna',tono);
    carnagioni.push(zigomo.reduce((somma,i)=>somma+.2126*foto[i]+.7152*foto[i+1]+.0722*foto[i+2],0)/zigomo.length);
  }
  return {campioni:campioni.slice(1).map(z=>z.length), barba, carnagioni};
}

// Misura sulla pelle scoperta in costume. La stessa maglia e la stessa luce
// servono per tutti gli stili, inclusi i controlli su volto e tessuto.
export function misuraPeluria(T, disegna, corpo) {
  const zone=zoneAnatomiche(T,disegna,`
    if(y>1.28 && y<1.36 && x>.025 && x<.090 && z>.055) zona=1.;
    if(y>1.06 && y<1.16 && x<.018 && z>.050) zona=2.;
    if(y>1.35 && y<1.40 && x>.53 && x<.67 && z>-.12 && z<.005) zona=3.;
    if(y>.56 && y<.73 && z>-.03) zona=4.;
    if(y>1.53 || y<.084 || x>.74 || (y>.87 && y<.94 && x<.075)) zona=5.;`);
  const base=corpo('glabro'), n=[0,0,0,0,0,0];
  for(let i=0;i<zone.length;i+=4)n[zone[i]]++;
  const misure={};
  for(const stile of ['petto','petto_addome','diffusa','arti']){
    const foto=corpo(stile), cambiati=[0,0,0,0,0,0];
    for(let i=0;i<zone.length;i+=4){
      if(Math.max(Math.abs(foto[i]-base[i]),Math.abs(foto[i+1]-base[i+1]),Math.abs(foto[i+2]-base[i+2]))>=5) cambiati[zone[i]]++;
    }
    const [,petto,addome,braccio,coscia,protetti]=cambiati;
    misure[stile]={petto,addome,braccio,coscia,protetti};
  }
  return {campioni:n.slice(1),misure};
}
