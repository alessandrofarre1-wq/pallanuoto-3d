// Posizione raggiunta dalla TV in partita: a Torino l'obiettivo sfiorava
// il condotto della volta. Confronta la sala montata con la medesima vasca
// vista da quella posizione, togliendo il solo involucro e fermando il tempo.
export function misuraCampoInTV(){
  const H=window.__pallanuoto, camera=H.camera.clone();
  let scena=H.ball3d;
  while(scena.parent) scena=scena.parent;
  const sala=scena.children.find(o=>o.name.startsWith('Impianto'));
  const visibile=sala.visible;
  camera.position.set(0,14.067323,21.614791);
  camera.lookAt(0,14.067323-.580703,21.614791-.814116);
  camera.fov=36;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const c=document.createElement('canvas');
  c.width=120;c.height=Math.round(c.width/camera.aspect);
  const ctx=c.getContext('2d',{willReadFrequently:true});
  function foto(conSala){
    sala.visible=conSala;
    H.renderer.render(scena,camera);
    ctx.drawImage(H.renderer.domElement,0,0,c.width,c.height);
    return ctx.getImageData(0,0,c.width,c.height).data;
  }
  try{
    const con=foto(true), senza=foto(false);
    const raggio=camera.position.clone();
    let campioni=0, coperti=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      raggio.set(2*(x+.5)/c.width-1,1-2*(y+.5)/c.height,.5).unproject(camera).sub(camera.position);
      if(raggio.y>=0)continue;
      raggio.multiplyScalar(-camera.position.y/raggio.y).add(camera.position);
      // Campo 25 × 20 m: mezzo metro di margine esclude corsie e specchi di porta.
      if(Math.abs(raggio.x)>12||Math.abs(raggio.z)>9.5)continue;
      const i=4*(y*c.width+x);
      campioni++;
      if(Math.abs(con[i]-senza[i])+Math.abs(con[i+1]-senza[i+1])+Math.abs(con[i+2]-senza[i+2])>30)coperti++;
    }
    return {campioni,coperti};
  }finally{
    sala.visible=visibile;
    H.__ridisegna();
  }
}
