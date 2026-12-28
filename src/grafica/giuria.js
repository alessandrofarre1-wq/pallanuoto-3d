import { Mesh, Vector3 } from 'three';

// Coordinate del GLB relative al centro della fila delle tre sedie. La posa
// sul referto, sulla tastiera e sui cronometri è già impressa nei vertici.
export function creaGiuria(scene,gltf,semiVascaZ){
  const livelli=['lontano','medio','vicino'].map(n=>gltf.scene.getObjectByName(n));
  const mesh=new Mesh(livelli[0].geometry,livelli[0].material);
  mesh.name='Giuria di gara';mesh.position.z=-semiVascaZ-2.25;
  mesh.userData.giuria={teste:gltf.scene.userData.teste,ruoli:['referto','segreteria','cronometro'],livello:'lontano'};
  scene.add(mesh);
  const centro=new Vector3();
  return function prepara(camera,altezza){
    const distanza=-centro.set(0,1.50,mesh.position.z).applyMatrix4(camera.matrixWorldInverse).z;
    const px=distanza>0?.95*altezza*camera.projectionMatrix.elements[5]/(2*distanza):0;
    const lod=px>98?2:px>43?1:0;
    mesh.geometry=livelli[lod].geometry;
    mesh.userData.giuria.livello=livelli[lod].name;
  };
}
