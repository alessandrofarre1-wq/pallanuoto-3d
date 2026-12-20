// Una ricezione sull'ala vicina con un cambio volante in corso. La scena usa
// HUD, ossa, camera, gesto e volo della partita. Le posizioni iniziali sono fisse.
import assert from 'node:assert/strict';

export async function verificaCameraComandi(page,foto){
  const scene=[];
  for(const [width,height] of [[844,390],[667,375]])for(const dir of [1,-1]){
    await page.setViewportSize({width,height});
    await page.evaluate(async dir=>{
      const {S,T,U,setup,vista}=window.__chiamate,{t,h,m}=setup('A',dir,dir>0?'D':'S');
      const {camera,ball3d}=await import('/src/grafica/scena.js');
      const {raggioVistaPalla}=await import('/src/grafica/dimensioni-palla.js');
      const {updateBall}=await import('/src/fisica.js');
      const {chiediCambio,annullaCambio,aggiornaPanchina}=await import('/src/panchina.js');
      const {aggiornaPulsanteCambi}=await import('/src/panchinaVista.js');
      const B=S.ball,G=S.game,dt=1/60;
      for(const k of ['--sl','--sr'])document.documentElement.style.setProperty(k,'0px');
      G.cambiLiberi=false;G.possT=G.time-7;
      Object.assign(h,{x:4.3*dir,z:.3});Object.assign(m,{x:7.05*dir,z:8.7});
      Object.assign(t.players[1],{x:10*dir,z:.15});
      const difesa=[[11.95,0],[9.1,.3],[10.3,4.7],[10,-5.7],[8.95,8.05],[8,-4.45],[5.3,-1.2]];
      for(const p of S.teams[1].players){p.x=difesa[p.i][0]*dir;p.z=difesa[p.i][1];}
      const esce=t.players[3],entra=t.rosa.find(g=>!g.inAcqua&&!g.fuori&&g.ruolo!==0);
      const cambia=()=>{
        if(!chiediCambio(t,esce,entra,true))throw Error('riserva indisponibile');
        aggiornaPanchina(dt,false);aggiornaPulsanteCambi(true);U.updateHUD();
      };
      cambia();
      const cambio=document.querySelector('#tCambi'),riga=document.querySelector('#chiamateAttacco');
      const visibile=e=>e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility==='visible';
      const nessunaSovrapposizione={palla:Infinity,mano:Infinity,calotta:Infinity};
      let massimoPasso=0,avevaSchemi=false,avevaCambio=false,precedente=null,riservati=[];
      const fasi={};
      const passo=()=>{
        G.time+=dt;T.updateActs(dt);updateBall(dt);U.updateHUD();vista.render(dt,G.time*1000);
        if(precedente)massimoPasso=Math.max(massimoPasso,camera.position.distanceTo(precedente));
        precedente=camera.position.clone();
      };
      const attendiLayout=()=>new Promise(r=>setTimeout(r,40));
      function misura(fase){
        const schemi=visibile(riga),cambi=visibile(cambio);
        if(schemi)riservati=[...riga.querySelectorAll('button')].map(e=>e.getBoundingClientRect());
        const rettangoli=[...riservati];
        if(cambi)rettangoli.push(cambio.getBoundingClientRect());
        const ossa=m.mesh.corpo.ossa, v=camera.position.clone();
        const oggetti={palla:[ball3d.position,raggioVistaPalla],mano:[ossa['mano'+m.mano].getWorldPosition(v.clone()),.085],calotta:[ossa.testa.getWorldPosition(v.clone()),.14]};
        const proietta=p=>{const a=p.clone().project(camera);return [(1+a.x)*innerWidth/2,(1-a.y)*innerHeight/2];};
        for(const [nome,[p,r]] of Object.entries(oggetti)){
          const [x,y]=proietta(p);
          const bordo=p.clone().add(v.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(r));
          const raggio=Math.abs(proietta(bordo)[0]-x);
          const margini=rettangoli.map(b=>{
            const dx=Math.max(b.left-x,0,x-b.right),dy=Math.max(b.top-y,0,y-b.bottom);
            return dx||dy?Math.hypot(dx,dy)-raggio:-Math.min(x-b.left,b.right-x,y-b.top,b.bottom-y)-raggio;
          });
          const distanza=Math.min(x,y,innerWidth-x,innerHeight-y,...margini);
          nessunaSovrapposizione[nome]=Math.min(nessunaSovrapposizione[nome],distanza);
        }
        fasi[fase]={schemi,cambi,stato:B.state};
      }
      window.__avanzaCampo=async fase=>{
        if(fase==='partenza'){
          await attendiLayout();
          for(let i=0;i<130;i++)passo();
          massimoPasso=0;avevaSchemi=visibile(riga);avevaCambio=cambio.dataset.stato==='corso'&&visibile(cambio);misura(fase);
        }else if(fase==='volo'){
          T.startAct(h,'pass',.12,()=>T.doPass(h,m),[m.x,m.z]);
          for(let i=0;i<60&&B.holder===h;i++)passo();
          if(B.state!=='flight'||B.target!==m)throw Error('passaggio non partito');
          await attendiLayout();
          for(let i=0;i<9;i++){passo();misura(fase);}
        }else if(fase==='ricezione'){
          for(let i=0;i<90&&B.holder!==m;i++){passo();if(B.holder!==m)misura('volo');}
          if(B.holder!==m)throw Error('ala non ha ricevuto');
          await attendiLayout();for(let i=0;i<5;i++){passo();misura(fase);}
        }else if(fase==='tiro'){
          annullaCambio(t);aggiornaPulsanteCambi(true);U.updateHUD();
          await attendiLayout();passo();misura('chiusura');
          cambia();await attendiLayout();passo();misura('riapertura');
          T.startAct(m,'shot',.19,()=>T.doShoot(m,.82,false,0),[12.5*dir,0]);
          for(let i=0;i<70&&B.holder===m;i++){passo();misura(fase);}
          if(B.kind!=='shot'||B.shooter!==m||B.state!=='flight')throw Error('tiro non partito');
        }
        return {fasi,avevaSchemi,avevaCambio,minimi:nessunaSovrapposizione,massimoPasso};
      };
    },dir);
    let risultato;
    for(const fase of ['partenza','volo','ricezione','tiro']){
      risultato=await page.evaluate(f=>window.__avanzaCampo(f),fase);
      if(foto&&width===844&&(fase==='volo'||fase==='ricezione')){
        await page.evaluate(()=>window.__chiamate.ridisegna());
        await page.screenshot({path:foto+'/camera-'+dir+'-'+fase+'.jpg',quality:86,timeout:15000});
      }
    }
    const {avevaCambio,avevaSchemi,minimi,fasi,massimoPasso}=risultato;
    console.log('CAMERA',width,dir,JSON.stringify(risultato));
    scene.push({width,height,dir,minimi,massimoPasso,avevaCambio,avevaSchemi,fasi});
  }
  for(const {minimi,massimoPasso,avevaCambio,avevaSchemi,fasi} of scene){
    assert.ok(!fasi.volo.schemi&&fasi.volo.cambi&&fasi.volo.stato==='flight','la riga schemi attende, CAMBI resta visibile durante il volo');
    assert.ok(avevaCambio&&avevaSchemi&&fasi.ricezione.schemi&&fasi.ricezione.cambi,'entrambi i pannelli alla partenza e alla ricezione');
    assert.ok(!fasi.chiusura.cambi&&fasi.riapertura.cambi,'CAMBI scompare e ricompare durante il possesso');
    assert.ok(Object.values(minimi).every(v=>v>4),'palla, mano e calotta fuori dai comandi durante la sequenza');
    assert.ok(massimoPasso<.38,'camera continua anche quando i pannelli cambiano');

  }
  return scene;
}
