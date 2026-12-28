// Le falangi sono solo visuali: non cambiano la presa fisica, il lancio o il caso.
import * as THREE from 'three';

const DITA=['Thumb','Index','Middle','Ring','Pinky'];
const X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1);
const rotazione=new THREE.Quaternion();
const riposo=[.10,.15,.07],coppa=[.08,.12,.05],presa=[.20,.28,.13],presaPollice=[.14,.20,.13];
const limita=x=>Math.max(0,Math.min(1,x));
const sfuma=x=>{x=limita(x);return x*x*(3-2*x);};
// Flessioni in gradi relative al bind del GLB, misurate sulla superficie
// della palla in mano. Le dita lunghe la avvolgono con una curvatura decrescente.
const noccaCoppa={Index:25,Middle:26.5,Ring:26.25,Pinky:23};
const gradi=Math.PI/180;

export function preparaMani(radice){
  const mani=[];
  for(const [lato,prefisso] of [['S','left'],['D','right']]){
    const dita=[];
    for(const nome of DITA){
      const ossa=[1,2,3].map(i=>radice.getObjectByName(prefisso+'Hand'+nome+i));
      if(ossa.some(o=>!o))return null;
      const base=ossa.map(o=>o.quaternion.clone()),pollice=nome==='Thumb';
      const bersagli=base.map((q,i)=>{
        const angolo=pollice?[-12,12,6][i]:noccaCoppa[nome]*[1,.7,.35][i];
        const curva=q.clone().multiply(rotazione.setFromAxisAngle(X,angolo*gradi));
        if(pollice&&i===0)curva.multiply(rotazione.setFromAxisAngle(Z,(lato==='S'?9:-9)*gradi));
        return curva;
      });
      dita.push({nome,ossa,riposo:base,angoli:new Float32Array(3),opposizione:0,
        coppa:bersagli,ultimaCoppa:base.map(q=>q.clone())});
    }
    mani.push({lato,dita,presa:0,caricaCoppa:0,rientroCoppa:0});
  }
  return mani;
}

// Ultimo strato locale sulle falangi. Il palmo, il polso e il lancio sono
// già nella posa definitiva. In uscita si parte dalle dita davvero mostrate
// e si ritrova la posa del gesto successivo entro il distacco della palla.
export function presaFintaPolso(C,p,T,memoria,stile,dt){
  if(!C.mani)return;
  const dominante=T.manoS?'S':'D',passo=Math.max(0,dt);
  const finta=memoria.hold&&T.ballHand&&!p.isGK&&!(T.ballDavanti>.01)&&!(T.pescaPalla>.01)&&
    (stile==='polso'||stile==='polsoTeso');
  for(const mano of C.mani){
    if(mano.scheda!==p.scheda||mano.numero!==p.num||memoria.gameTime<mano.ultimoTempo||memoria.gameTime-mano.ultimoTempo>.25){
      mano.caricaCoppa=mano.rientroCoppa=0;
    }
    mano.scheda=p.scheda;mano.numero=p.num;mano.ultimoTempo=memoria.gameTime;
    if(finta&&mano.lato===dominante){
      mano.caricaCoppa=Math.min(1,mano.caricaCoppa+passo/.20);
      mano.rientroCoppa=0;
      const peso=sfuma(mano.caricaCoppa);
      for(const dito of mano.dita){
        // Nella carica registrata il pollice è già opposto sul pannello.
        // La posa procedurale del computer riceve la sua opposizione.
        const quota=dito.nome==='Thumb'?peso*(1-(C.tiroRegistrato?.peso||0)):peso;
        for(let i=0;i<3;i++){
          const q=dito.ossa[i].quaternion;
          q.slerp(dito.coppa[i],quota);dito.ultimaCoppa[i].copy(q);
        }
      }
    }else{
      if(mano.caricaCoppa>0){mano.caricaCoppa=0;mano.rientroCoppa=1;}
      if(mano.rientroCoppa<=0)continue;
      const a=p.act,restano=a&&a.kind!=='fake'?Math.max(0,a.wind+a.frusta-a.t):.14;
      mano.rientroCoppa=Math.max(0,Math.min(mano.rientroCoppa-passo/.14,restano/.14));
      const peso=sfuma(mano.rientroCoppa);
      for(const dito of mano.dita)for(let i=0;i<3;i++)dito.ossa[i].quaternion.slerp(dito.ultimaCoppa[i],peso);
    }
  }
}

export function aggiornaMani(mani,p,T,dt,C=null){
  if(!mani)return;
  const dominante=T.manoS?'S':'D';
  let tiene=T.ballHand?(1-limita((T.ballDavanti||0)*(1-(T.pallaAlzata||0))))*(1-limita(T.pescaPalla||0)):0;
  const atto=p.act;
  if(atto&&atto.kind!=='fake'){
    const frusta=atto.frusta||.09,progresso=(atto.t-atto.wind)/frusta;
    tiene*=1-sfuma((progresso-.78)/.30);
  }
  const k=1-Math.exp(-22*Math.max(0,dt));
  for(const mano of mani){
    let afferra=mano.lato===dominante?tiene:0;
    if(T.chiusuraPortiere>0){
      const parata=T.parataSagoma,chiude=parata.dueMani||mano.lato===(T.latoPresaPortiere>0?'D':'S');
      afferra+=((chiude?1:0)-afferra)*T.chiusuraPortiere;
    }
    if(C?.dueMani?.peso>0)afferra=Math.max(afferra,sfuma(C.dueMani.peso));      // v2.31: presa a due mani
    mano.presa=afferra;
    const cinque=p.cinqueCambio;
    const saluta=Math.max(0,(T.aperturaSaluto||0)*(mano.lato==='D'?1:-1));
    const aperta=T.portiereAperto||!!T.alzato||(cinque&&(cinque.mano>0?'D':'S')===mano.lato&&cinque.u>.12&&cinque.u<.85);
    for(const dito of mano.dita){
      const pollice=dito.nome==='Thumb';
      for(let i=0;i<3;i++){
        const libera=aperta?.015:T.swim?coppa[i]:riposo[i]*(1-.80*saluta);
        const carica=pollice?presaPollice[i]:presa[i];
        const target=libera+(carica-libera)*afferra;
        dito.angoli[i]+=(target-dito.angoli[i])*k;
        dito.ossa[i].quaternion.copy(dito.riposo[i]).multiply(rotazione.setFromAxisAngle(X,dito.angoli[i]));
      }
      if(pollice){
        // Il primo asse del pollice attraversa la base tenar: opposizione
        // lieve verso le dita, speculare fra le due mani, senza torcere il palmo.
        const target=(mano.lato==='S'?-1:1)*.12*afferra;
        dito.opposizione+=(target-dito.opposizione)*k;
        dito.ossa[0].quaternion.multiply(rotazione.setFromAxisAngle(Z,dito.opposizione));
      }
    }
  }
}
