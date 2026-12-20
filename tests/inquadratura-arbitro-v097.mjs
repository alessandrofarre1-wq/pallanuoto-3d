import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.window={};
const { inquadraArbitro }=await import('../src/grafica/inquadratura-arbitro.js');

const limita=(v,min,max)=>Math.min(max,Math.max(min,v));
const vicino=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} / ${b}`);
const schermo=(camera,x,y,z)=>{
  const p=new THREE.Vector3(x,y,z).project(camera);
  return {x:(p.x+1)/2,y:(1-p.y)/2,z:p.z};
};
const cameraPer=(s,ampiezza)=>{
  const q=inquadraArbitro({...s,ampiezza});
  const c=new THREE.PerspectiveCamera(q.fov,s.w/s.h,.1,300);
  c.position.set(q.cameraX,q.cameraY,q.cameraZ);
  c.lookAt(s.fx,q.lookY,q.lookZ);c.updateMatrixWorld();
  return c;
};

let casi=0,minTesta=1,maxTesta=0,maxPalla=0,arbitriLaterali=0;
for(const [w,h] of [[844,390],[667,300]])for(const largo of [0,1]){
  // Stessi fattori di campo largo e diagonale del render su telefono touch.
  const k=1.1*(1+.06*largo),far=k;
  for(const ballX of [-12,0,12])for(const ballZ of [-7,0,7]){
    const fx=limita(ballX*.9+limita(ballX,0,12.5)*.12,-8.5,11),sz=ballZ*.45/k;
    const s={w,h,far,fx,sz,ballX,ballZ};
    const prima=JSON.stringify(s);
    const riposo=inquadraArbitro({...s,ampiezza:0});
    const laterale=Math.abs(riposo.cameraX-fx), bordo=riposo.cameraZ-riposo.lookZ;
    const pitch=Math.atan2(riposo.cameraY-riposo.lookY,Math.hypot(laterale,bordo))*180/Math.PI;
    vicino(pitch,39);assert.ok(Math.atan2(laterale,bordo)*180/Math.PI<5,'diagonale della TV contenuta');
    vicino(riposo.fov,40);
    const segnale=inquadraArbitro({...s,ampiezza:1});
    vicino(segnale.cameraY,riposo.cameraY-far);vicino(segnale.fov,42);
    assert.ok(segnale.lookY>riposo.lookY&&segnale.lookY<=2.7*far);
    for(const ampiezza of [0,.1,.25,.5,.75,.9,1]){
      const c=cameraPer(s,ampiezza),p=schermo(c,ballX,.3,ballZ);
      assert.ok(p.y<=.780000001&&p.y>0,`palla nella fascia libera: ${JSON.stringify({...s,ampiezza,p})}`);
      assert.ok(p.x>.1&&p.x<.9&&p.z>-1&&p.z<1,'palla nel volume visibile');
      // La diagonale continua a guardare verso la porta, senza roll.
      vicino(new THREE.Vector3(1,0,0).applyQuaternion(c.quaternion).y,0);
      maxPalla=Math.max(maxPalla,p.y);casi++;
    }
    const c=cameraPer(s,1),ordinaria=cameraPer(s,0);
    for(const x of [-11,0,11]){
      const testa=schermo(c,x,2.1,-13.55),prima=schermo(ordinaria,x,2.1,-13.55);
      assert.ok(testa.y>0&&testa.y<1,`testa dell’arbitro entro i margini verticali: ${JSON.stringify({...s,x,testa})}`);
      if(x===0||Math.sign(x)===Math.sign(ballX))assert.ok(testa.x>0&&testa.x<1,'arbitro centrale o sul lato dell’azione nel viewport');
      if(testa.x<=0||testa.x>=1){
        arbitriLaterali++;
        assert.ok(x*ballX<0,'solo l’arbitro rimasto all’estremità opposta può uscire lateralmente');
      }
      assert.ok(testa.y>prima.y+.15,'il raccordo rende visibile il bordo lontano');
      minTesta=Math.min(minTesta,testa.y);maxTesta=Math.max(maxTesta,testa.y);casi++;
    }
    // La porta attaccata resta leggibile nei casi vicino alla linea di fondo.
    if(ballX!==0)for(const z of [-1.5,1.5]){
      const palo=schermo(c,Math.sign(ballX)*12.5,.9,z);
      assert.ok(palo.x>.1&&palo.x<.9&&palo.y>0&&palo.y<.78,`traversa della porta attaccata visibile: ${JSON.stringify({s,palo})}`);casi++;
    }
    assert.equal(JSON.stringify(s),prima,'gli ingressi non vengono modificati');
    assert.deepEqual(inquadraArbitro({...s,ampiezza:-2}),riposo);
    assert.deepEqual(inquadraArbitro({...s,ampiezza:2}),segnale);
  }
}

const verticale={far:2.318,fx:0,sz:0,ballX:0,ballZ:0,portrait:true};
assert.deepEqual(inquadraArbitro({...verticale,ampiezza:1}),inquadraArbitro({...verticale,ampiezza:0}),'verticale conserva la propria vista larga');
console.log(`${casi} proiezioni TV: testa y=${minTesta.toFixed(3)}…${maxTesta.toFixed(3)}, palla y≤${maxPalla.toFixed(3)}. ${arbitriLaterali} arbitri all’estremità opposta fuori lateralmente; la fascia HUD resta da valutare nel DOM.`);
