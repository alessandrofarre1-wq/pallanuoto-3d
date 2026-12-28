// Le scocche dell'arena sono larghe 52 cm. I numeri indicano sedili reali,
// con comitive e qualche posto libero tra i gruppi, anche dietro le porte.
const comitive=[
  [0,2,4,7,9,13,15,17,21,23],
  [1,3,7,9,11,14,16,20,22,24],
  [0,2,5,7,11,13,15,18,20,23],
];
const bacino=[.1017,.1907,.1076,.1042]; // avanzamento del bacino nelle pose sedute dei quattro GLB

export function postiTridimensionali(piena=false){
  const posti=[];
  function fila(settore,r,centro,larghezza,verso){
    const laterale=verso!==0;
    const ultimo=Math.floor(larghezza/.52-.5);
    const sedili=piena?Array.from({length:ultimo+1},(_,i)=>i).filter(i=>(i+2*r+settore)%13!==0):comitive[(settore+Math.floor(r/2))%comitive.length];
    for(const [i,indice] of sedili.entries()){
      // La fila può partire dal lato opposto; appoggio sempre al centro di una scocca intera.
      const id=(r+settore)%2?ultimo-indice:indice;
      const lungo=-larghezza/2+(id+.5)*.52;
      const tipo=(r*7+i+settore+Math.floor(i/3))%4;
      const seduto=piena&&[1,4,7].includes(r)?false:laterale||r===0||(r===3?(i+settore*2)%11!==0:(i+settore)%5!==0);
      const fase=((r*139+i*89+settore*173+(i+3)*(settore+2)*11)%509)/509;
      const gruppo=(Math.floor(id/5)*13+r*11+settore*7)%17;
      const x=laterale?verso*(17.8+(r+.5)*.82+bacino[tipo]):centro+lungo;
      const y=laterale?.34+(r+1)*.34:.3+(r+1)*.52;
      const z=laterale?centro-verso*lungo:-17.9-r*.82-(seduto?.19+bacino[tipo]:.10);
      const casa=x<0?0:1, squadra=gruppo===0?1-casa:gruppo===1||fase<.13?2:casa;
      posti.push({x,y,z,ry:-verso*Math.PI/2,seduto,tipo,fase,squadra});
    }
  }
  for(const r of piena?[0,1,3,4,6,7]:[0,3,6]){
    fila(0,r,-15.1,13.8,0);fila(1,r,0,13.2,0);fila(2,r,15.1,13.8,0);
  }
  for(const verso of [-1,1])for(const r of [0,2])fila(verso<0?3:4,r,-1.75,12.9,verso);
  return posti;
}

// Due lati lunghi a Napoli e a Torino. Rimangono 130 persone: gli stessi modelli,
// abiti e reazioni cambiano posto senza caricare un'altra folla. I gruppi
// hanno spaziature diverse sulle due tribune, separate dai vani delle scale.
export function postiSuDueTribune(posti){
  const nord=posti.filter(p=>p.ry===0);
  return posti.map((p,i)=>{
    const sud=i%2===1, fila=nord[(Math.floor(i/2)*37+(sud?11:0))%nord.length];
    const r=Math.round((fila.y-.3)/.52)-1;
    const dalCampo=17.9+r*.82+(p.seduto?.19+bacino[p.tipo]:.10);
    // Le due gradinate mantengono il settore di casa verso x negativo.
    // Chi è neutrale o accompagna la tifoseria avversaria mantiene la scelta.
    const cambiaSettore=(p.x<0)!==(fila.x<0);
    const squadra=cambiaSettore && p.squadra<2?1-p.squadra:p.squadra;
    return {x:fila.x,y:fila.y,z:sud?dalCampo:-dalCampo,ry:sud?Math.PI:0,squadra};
  });
}
