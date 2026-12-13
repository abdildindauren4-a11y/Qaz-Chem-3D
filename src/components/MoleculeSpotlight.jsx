import React, {useEffect, useRef, useState} from "react";
import {ChevronLeft,ChevronRight,Maximize2,Rotate3D} from "lucide-react";
import {MOLECULES_3D_CATALOG} from "../data/moleculesAndCrystalsData.js";
const featured = [
  ["mol_ethanol","Этанол",.54,-.13,-.23],
  ["mol_h2o","Су",.25,-.29,.22],
  ["mol_ch4","Метан",.31,.28,-.1],
  ["mol_nh3","Аммиак",.37,.29,.15]
].map(([id,label,...pose])=>({...MOLECULES_3D_CATALOG.find(m=>m.id===id),label,pose}));
const palette={C:[12,102,111], O:[249,47,41], H:[237,249,255], N:[42,98,225]};
const sprites={};
// A tiny reflection map on a sphere. Cache each finish so dragging only projects coordinates.
function atomSprite(symbol){
  if(sprites[symbol])return sprites[symbol];
  const tile=document.createElement("canvas"),n=384;
  tile.width=tile.height=n;
  const g=tile.getContext("2d"), img=g.createImageData(n,n);
  const rgb=palette[symbol], white=symbol==="H";
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(2*i+1)/n-1,y=(2*j+1)/n-1,d=x*x+y*y;
    if(d>1)continue;
    const z=Math.sqrt(1-d),v=(j*n+i)*4;
    const diffuse=Math.max(0,-.48*x-.75*y+.46*z);
    const refX=2*x*z,refY=2*y*z;
    const window=Math.exp(-(((refX+.53)/.32)**4+((refY+.62)/.15)**4))*Math.min(1,z*2);
    const edge=Math.exp(-(((x-.82)/.055)**2+((y+.23)/.38)**2));
    const spec=Math.exp(-16*((x+.32)**2+(y+.43)**2));
    const rim=(1-z)**2;
    const bounce=Math.exp(-52*(y-.85)**2)*.26;
    for(let k=0;k<3;k++){
      const shade=(white ? .68 : .29)+diffuse*(white ? .38 : .93)+bounce;
      const light=rgb[k]*shade+spec*64+window*184+edge*142+rim*118;
      img.data[v+k]=light+([0,18,27][k])*(1-diffuse);
    }
    img.data[v+3]=Math.min(255,(1-d)*n*76);
  }
  g.putImageData(img,0,0);sprites[symbol]=tile;return tile;
}

function paint(canvas,m,[yaw,pitch,tilt]){
  const g=canvas.getContext("2d");
  const w=canvas.width,h=canvas.height;
  const rot=(a,b,t)=>[a*Math.cos(t)-b*Math.sin(t),a*Math.sin(t)+b*Math.cos(t)];
  const atoms=m.atoms.map(({x,y,z,el})=>{
    [x,z]=rot(x,z,yaw);[y,z]=rot(y,z,pitch);[x,y]=rot(x,y,tilt);
    const p=8/(8-z);
    return {x:x*p,y:-y*p,z,r:p*(el==="H" ? .325 : el==="O" ? .503 : .54),el};
  });
  const range=k=>[Math.min(...atoms.map(a=>a[k]-a.r)),Math.max(...atoms.map(a=>a[k]+a.r))];
  const [x0,x1]=range("x"),[y0,y1]=range("y");
  const scale=Math.min(.92*w/(x1-x0),.91*h/(y1-y0),h*.52);
  g.clearRect(0,0,w,h);g.save();
  g.translate(w/2-scale*(x1+x0)/2,h/2-scale*(y1+y0)/2);
  g.scale(scale,scale);
  const stack=atoms.map(a=>({z:a.z,draw(){
    g.drawImage(atomSprite(a.el),a.x-a.r,a.y-a.r,a.r*2,a.r*2);
  }}));
  for(const [i,j] of m.bonds){
    const a=atoms[i],b=atoms[j];
    stack.push({z:(a.z+b.z)/2-.0001,draw(){
      g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
      const len=Math.hypot(b.x-a.x,b.y-a.y);
      const metal=g.createLinearGradient(0,-.098,0,.098);
      ["#648c92","#d2e6e9","#fff","#b4c8cd","#73949e","#536c73","#a4c7cb"].forEach((c,k)=>metal.addColorStop(k/6,c));
      // The visible shaft begins where it exits the atom, not at its centre.
      const length3D=Math.hypot(len,b.z-a.z);
      const start=len*Math.min(.46,a.r/length3D)*.94;
      const end=len*(1-Math.min(.46,b.r/length3D)*.94);
      g.beginPath();
      g.moveTo(start,-.098);g.lineTo(end,-.098);
      g.quadraticCurveTo(end+.085,0,end,.098);g.lineTo(start,.098);
      g.quadraticCurveTo(start-.085,0,start,-.098);
      g.clip();
      g.fillStyle=metal;g.fillRect(0,-.098,len,.196);
      const shadow=g.createLinearGradient(0,0,Math.max(len,.001),0);
      shadow.addColorStop(0,"#092a39aa");shadow.addColorStop(.5,"#08233100");shadow.addColorStop(1,"#092a39aa");
      g.fillStyle=shadow;g.fillRect(0,-.098,len,.196);g.restore();
    }});
  }
  stack.sort((a,b)=>a.z-b.z).forEach(s=>s.draw());g.restore();
}

export default function MoleculeSpotlight(){
  const [index,set]=useState(0);
  const m=featured[index];
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current,pose=[...m.pose];
    let last=null;
    const redraw=()=>paint(canvas,m,pose);
    const size=()=>{
      const scale=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.round(canvas.clientWidth*scale);canvas.height=Math.round(canvas.clientHeight*scale);
      redraw();
    };
    size();window.addEventListener("resize",size);
    canvas.onpointerdown=e=>{last=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove=e=>{
      if(!last)return;
      pose[0]+=(e.clientX-last[0])*.012;pose[1]+=(e.clientY-last[1])*.012;
      last=[e.clientX,e.clientY];redraw();
    };
    canvas.onlostpointercapture=()=>{last=null;};
    canvas.onkeydown=e=>{
      if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))return;
      e.preventDefault();pose[["ArrowUp","ArrowDown"].includes(e.key)?1:0]+=e.key==="ArrowUp"||e.key==="ArrowLeft"?-.16:.16;redraw();
    };
    return ()=>{window.removeEventListener("resize",size);canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=canvas.onkeydown=null;};
  },[m]);
  return <div className="spot">
    <div className="spot-orbits" aria-hidden="true"><i/><i/><i/></div>
    <canvas ref={ref} tabIndex="0" role="img" aria-label={m.label+". Сүйреп немесе бағыт пернелерімен айналдырыңыз."}/>
    <a className="view-large" href={"#molecules/"+m.id} aria-label="3D студияда ашу" title="3D студияда ашу"><Maximize2 size={18}/></a>
    <div className="spot-picker">
      <button onClick={()=>set((index+featured.length-1)%featured.length)} aria-label="Алдыңғы молекула"><ChevronLeft size={20}/></button>
      <a href={"#molecules/"+m.id} aria-live="polite"><Rotate3D size={18}/>{m.label} <span>{m.formula}</span></a>
      <button onClick={()=>set((index+1)%featured.length)} aria-label="Келесі молекула"><ChevronRight size={20}/></button>
    </div>
  </div>;
}
