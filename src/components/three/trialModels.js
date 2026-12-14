import * as T from "three";
import {buildPhotorealFuelCell3D} from "./nobookGlassware3D.js";

const pi=Math.PI, tau=2*pi, clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const v=(...args)=>new T.Vector3(...args);
const coat=(color,metalness=0,roughness=.28,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
function add(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o;}
const mesh=(g,shape,mat,...p)=>add(g,new T.Mesh(shape,mat),...p);
const group=(g,...p)=>add(g,new T.Group(),...p);
const cyl=(g,r,h,m,...p)=>mesh(g,new T.CylinderGeometry(r,r,h,48),m,...p);
const box=(g,w,h,d,m,...p)=>mesh(g,new T.BoxGeometry(w,h,d),m,...p);
const turn=(g,pts,mat,...p)=>mesh(g,new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),64),mat,...p);
const ring=(g,r,t,m,y)=>{
  const o=mesh(g,new T.TorusGeometry(r,t,8,64),m,0,y,0);o.rotation.x=pi/2;return o;
};
function tube(g,pts,r,m){
  const curve=new T.CatmullRomCurve3(pts.map(p=>v(...p)));
  return mesh(g,new T.TubeGeometry(curve,64,r,12),m);
}
function print(w,h,paint){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d");paint(ctx,w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});
}
function wrap(g,r,h,y,span,mat){
  const shape=new T.CylinderGeometry(r,r,h,64,1,true,-span/2,span);
  const m=mesh(g,shape,mat,0,y,0);m.renderOrder=7;return m;
}
function paper(g,r,y,text,accent="#007d75",h=.045){
  const mat=print(512,256,(c,w,b)=>{
    c.fillStyle="#f5f3e9";c.fillRect(0,0,w,b);
    c.fillStyle=accent;c.fillRect(0,0,w,50);c.fillRect(0,b-18,w,18);
    c.fillStyle="white";c.textAlign="center";c.font="bold 30px sans-serif";c.fillText("Q A Z C H E M    /    LAB",w/2,36);
    c.fillStyle="#112237";c.font="bold 75px sans-serif";c.fillText(text,w/2,151,420);
    c.font="bold 27px monospace";c.fillText("•    3D    •",w/2,211);
  });
  wrap(g,r+.0005,h,y,2.24,mat);
}
// Thin optical shells keep the fluid and scale legible from either side of the bench.
function glass(){
  return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec3 N,V; void main(){ vec4 p=modelViewMatrix*vec4(position,1.);
      N=normalMatrix*normal; V=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 N,V; void main(){
      vec3 n=normalize(N), eye=normalize(V);
      float f=pow(1.-abs(dot(eye,n)),2.75);
      vec3 r=reflect(-eye,n);
      float key=smoothstep(.925,.987,dot(r,normalize(vec3(-.83,.24,.52))));
      float a=atan(r.x,r.z);
      float stripes=(.9*exp(-190.*pow(abs(a+1.08),2.))+.48*exp(-950.*pow(abs(a+1.30),2.))+
        .68*exp(-78.*pow(abs(a-1.86),2.))+.54*exp(-430.*pow(abs(a-.61),2.)))*(1.-smoothstep(.15,.95,abs(r.y)));
      float s=clamp(key*.48+stripes*.62+f,0.,1.);
      gl_FragColor=vec4(mix(vec3(.46,.73,.84),vec3(.95,.99,1.),s),(.038+s*.83)*(gl_FrontFacing?1.:.52));
      #include <colorspace_fragment>
    }`});
}
const fluid=(color,opacity=.7)=>coat(color,.04,.13,{transparent:true,opacity,depthWrite:false,side:T.DoubleSide,envMapIntensity:.68});
function fill(g,r,color){
  const column=cyl(g,r,1,fluid(color),0,.001,0);column.renderOrder=1;
  const top=cyl(g,r,.0006,fluid(color,.83));top.renderOrder=2;
  const edge=ring(g,r-.0006,.00065,fluid(0xeaffff,.55),0);edge.renderOrder=3;
  return (height,shade=color,opacity=.67,start=.005,tilt=0)=>{
    column.visible=top.visible=edge.visible=height>.0003;
    column.position.y=height/2+start;column.scale.y=Math.max(.0001,height);
    top.position.y=edge.position.y=height+start;
    top.rotation.z=tilt;edge.rotation.y=tilt;
    column.material.color.set(shade);top.material.color.copy(column.material.color).lerp(new T.Color(0xe0ffff),.14);
    column.material.opacity=opacity;top.material.opacity=Math.min(.91,opacity+.17);
  };
}
function beaker(g,r=.049,h=.14){
  const m=glass();
  const body=turn(g,[[0,.001],[r-.005,.001],[r,.004],[r,h-.006],[r+.0015,h],[r-.0007,h],[r-.0018,h-.006],[r-.0018,.006],[0,.005]],m);
  // Shape a pouring lip in the rim and outer wall.
  const lip=o=>{
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const f=clamp((p.getY(i)-h+.018)/.016)*Math.exp(-((p.getZ(i)/r)**2)*24);
      if(p.getX(i)<0)p.setX(i,p.getX(i)-.011*f);
    }
    o.geometry.computeVertexNormals();o.renderOrder=4;
  };
  lip(body);
  const edge=ring(g,r,.0013,m,h);edge.geometry.rotateX(pi/2);edge.geometry.translate(0,h,0);edge.rotation.x=0;edge.position.y=0;lip(edge);
  ring(g,r-.002,.0023,m,.004).renderOrder=4;
  const scale=print(512,512,(c,w,H)=>{
    c.fillStyle="#f4fbff";c.font="bold 24px sans-serif";
    for(let i=1;i<=20;i++){
      const y=H-i*23-10;
      c.fillRect(277,y,i%5?48:93,i%5?2:4);
      if(i%5===0)c.fillText(String(i*25),380,y+8);
    }
    c.font="bold 29px sans-serif";c.fillText("500 mL",56,92);
    c.font="21px sans-serif";c.fillText("BORO 3.3",56,120);
  });
  wrap(g,r+.0003,h*.9,h*.5,2.8,scale);
  return fill(g,r-.002,0xc2ebfa);
}
function bottle(g,label,color,index){
  const m=glass(),r=.035,neck=.151;
  turn(g,[[0,.001],[.03,.001],[r,.005],[r,.102],[.034,.11],[.031,.115],[.020,.124],[.015,.129],[.015,.146],[.017,.149],[.017,neck],[.013,neck],[.013,.131],[.032,.104],[.032,.006],[0,.006]],m).renderOrder=4;
  ring(g,.0155,.0017,m,neck).renderOrder=5;
  ring(g,.032,.002,m,.005);
  paper(g,r,.061,label,index?"#b9531e":"#056e82");
  const cap=group(g,0,.153,0), plastic=coat(index?0xe36626:0x127391,.06,.4);
  cyl(cap,.019,.023,plastic,0,.004,0);
  ring(cap,.0185,.0015,plastic,-.010);
  const ribs=new T.InstancedMesh(new T.BoxGeometry(.0014,.017,.0012),plastic,44);
  for(let i=0;i<44;i++){
    const a=i*tau/44;
    ribs.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(.019*Math.sin(a),.004,.019*Math.cos(a)));
  }
  cap.add(ribs);
  // Solve the fill plane in world space from circular cross-sections of a tilted bottle.
  const plane=new T.Plane(v(0,-1,0),0);
  const inner=turn(g,[[0,.005],[.032,.005],[.032,.103],[.031,.11],[.013,.128],[.013,.15],[0,.15]],fluid(color));
  inner.material.clippingPlanes=[plane];inner.renderOrder=1;
  const level=mesh(g,new T.PlaneGeometry(.32,.099),new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color)}},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`uniform mat4 localSurface; varying vec3 pt;void main(){vec4 p=modelMatrix*vec4(position,1.);
      pt=(localSurface*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 pt;uniform vec3 tint;void main(){
      if(pt.y<.005||pt.y>.15||length(pt.xz)>mix(.032,.013,clamp((pt.y-.109)/.019,0.,1.)))discard;
      gl_FragColor=vec4(mix(tint,vec3(.96),.18),.75);
      #include <colorspace_fragment>
    }`
  }));
  level.renderOrder=2;level.userData.ignoreBounds=true;
  const transform=new T.Matrix4();
  level.material.uniforms.localSurface={value:transform};
  let prevAngle,prevHeight,loLast;
  function liquid(h,shade,opacity){
    const angle=g.rotation.z;
    inner.material.opacity=opacity;
    if(prevAngle===angle&&prevHeight===h){plane.constant=g.position.y+loLast;return;}
    prevAngle=angle;prevHeight=h;
    const co=Math.cos(angle),sn=Math.sin(angle);
    let lo=-.18,hi=.18;
    for(let k=0;k<12;k++){
      const y=(lo+hi)/2;
      let volume=0;
      for(let i=0;i<42;i++){
        const u=.005+.145*(i+.5)/42,radius=.032-.019*clamp((u-.109)/.019);
        const a=Math.max(-1,Math.min(1,(y-u*co)/(Math.abs(sn)*radius+1e-8)));
        volume+=radius**2*(Math.acos(-a)+a*Math.sqrt(1-a*a));
      }
      if(volume*.145/42<pi*.032**2*h)lo=y;else hi=y;
    }
    loLast=lo;plane.constant=g.position.y+lo;
    level.position.set(lo*sn,lo*co,0);
    level.quaternion.setFromAxisAngle(v(0,0,1),-angle).multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),-pi/2));
    level.updateMatrix();transform.copy(level.matrix);
  }
  return {cap,liquid,color,neck};
}
function clouds(g,color,n,r,style){
  const solid=style==="solid";
  const mat=coat(color,style==="gas"?.15:0,solid?.84:.19,{transparent:true,depthWrite:false,opacity:solid?.71:.66});
  const p=new T.InstancedMesh(solid?new T.IcosahedronGeometry(1,1):new T.SphereGeometry(1,10,8),mat,n);
  g.add(p);p.userData.ignoreBounds=true;p.frustumCulled=false;p.renderOrder=2;
  const obj=new T.Object3D();
  // Independent seeded coordinates prevent a diagonal band in the suspension.
  let seed=821;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const specs=Array.from({length:n},()=>[rand(),rand()*tau,Math.sqrt(rand()),rand(),rand(),rand()]);
  return (t,amt,h,settled=0,y=.008)=>{
    p.visible=amt>.001;if(!p.visible)return;
    p.count=Math.ceil(n*clamp(amt));
    for(let i=0;i<p.count;i++){
      const [u,angle,dist,speed,grain,jitter]=specs[i];
      const drift=1-settled;
      const a=angle+drift*.21*Math.sin(t*1.4+speed*8+u*4);
      const rad=r*dist;
      const settling=ease(settled*(1+.33*grain));
      const q=solid?u*(1-settling)+settling*(.008+.05*jitter):(u+t*(.27+.37*speed))%1;
      const size=(solid?.00235:.00165)*(.38+1.27*grain);
      obj.scale.set(size,solid?size*(.18+.35*speed):size,solid?size*.61:size);
      obj.position.set(rad*Math.cos(a),y+q*h,rad*Math.sin(a));
      obj.rotation.set(solid?drift*Math.sin(t+angle)*1.2:i,angle,solid?drift*(jitter-.5)*3:i*.7);
      obj.updateMatrix();p.setMatrixAt(i,obj.matrix);
    }
    p.instanceMatrix.needsUpdate=true;
  };
}
function stream(parent,color){
  const g=group(parent);g.visible=false;
  const col=cyl(g,.0026,1,fluid(color,.86));col.renderOrder=6;
  const tail=cyl(g,.0011,1,fluid(0xffffff,.67),-.001,0,.0018);tail.renderOrder=7;
  return (x,y,z,bottom,weight)=>{
    g.visible=weight>.001;
    g.scale.set(weight,Math.max(y-bottom,.0001),weight);
    g.position.set(x,(y+bottom)/2,z);
  };
}
function pourMotion(g,home,to,p,bottleInfo,flow,base,dose){
  const {neck,cap,liquid,color}=bottleInfo;
  const side=home.x<to.x?-1:1, up=ease((p-.10)/.20)-ease((p-.70)/.19);
  const angle=side*2.09*(ease((p-.14)/.19)-ease((p-.66)/.2));
  const mouth=v(0,neck,0).applyAxisAngle(v(0,0,1),angle);
  const weight=ease((p-.29)/.06)-ease((p-.655)/.066);
  const poured=ease((p-.29)/.43);
  const rise=.172;
  g.rotation.z=angle;
  g.position.copy(home).lerp(v(to.x-mouth.x,0,to.z),up);
  g.position.y=(ease(p/.16)-ease((p-.84)/.16))*Math.max(.125,rise-mouth.y);
  cap.visible=up<.08;
  liquid(.091-.054*dose*poured,color,color===0xafe1f5?.42:.84);
  flow(g.position.x+mouth.x,g.position.y+mouth.y,g.position.z,to.y+base,weight);
  return poured;
}
function fire(g,x,y,z){
  const node=group(g,x,y,z);
  const flame=(r,h,c)=>turn(node,[[0,0],[r*.76,.004],[r,.016],[r*.60,h*.5],[r*.33,h*.8],[0,h]],new T.MeshBasicMaterial({color:c,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false}));
  const outer=flame(.014,.09,0x2785ff),core=flame(.007,.057,0xfff4a1);
  const halo=flame(.021,.094,0xff6600);halo.material.opacity=.12;
  const light=add(node,new T.PointLight(0xff911c,.013,.2),0,.04,0);
  return (t,c,intensity)=>{
    node.visible=intensity>.01;if(!node.visible)return;
    outer.material.color.set(c);halo.material.color.set(c);light.color.set(c);
    core.scale.y=.87+Math.sin(17*t)*.08;
    node.scale.y=intensity*(1+.05*Math.sin(23*t));
    node.rotation.z=Math.sin(t*13)*.064;
  };
}
function burner(g){
  const metal=coat(0xb8ccdd,.9,.24),dark=coat(0x253b48,.66),brass=coat(0xe8b061,.82);
  turn(g,[[0,.001],[.046,.001],[.046,.006],[.043,.01],[.019,.016],[.016,.026],[0,.026]],dark);
  cyl(g,.012,.102,metal,0,.072,0);
  cyl(g,.015,.031,brass,0,.042,0);
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    box(g,.006,.014,.001,dark,.015*Math.sin(a),.043,.015*Math.cos(a)).rotation.y=a;
  }
  ring(g,.011,.0015,metal,.124);cyl(g,.01,.001,dark,0,.123,0);
  return fire(g,0,.124,0);
}
function plaque(g,text){
  const flat=print(384,120,c=>{
    c.fillStyle="#122133";c.fillRect(0,0,384,120);c.fillStyle="#ecfbff";c.textAlign="center";c.font="bold 58px sans-serif";c.fillText(text,192,80,350);
  });
  mesh(g,new T.PlaneGeometry(.093,.029),flat,0,.012,.077).rotation.x=-.65;
}
function comparison(e,place){
  const ph=e.id==="ph",names=ph?["pH 2","pH 7","pH 12"]:["NaCl","KCl","CuCl₂"];
  const colors=ph?[0xf51737,0x0cbe69,0x7045fa]:[0xff8900,0x992aff,0x00ffc0];
  const tools=names.map((name,i)=>{
    const o=place(name,(i-1)*.171,0);
    plaque(o,name);
    const update=ph?beaker(o):burner(o);
    const wand=group(o,0,.221,0);
    if(ph){
      cyl(wand,.005,.061,glass(),0,.03,0);
      cyl(wand,.003,.04,fluid(0xeeb025),0,.023,0);
      cyl(wand,.009,.028,coat(0x242a3c),0,.075,0);
    }else{
      cyl(wand,.001,.092,coat(0xd8e6ff,.86),0,.045,0);
      cyl(wand,.005,.058,coat(0x8d4d2c),0,.112,0);
      ring(wand,.005,.0012,coat(0xe7b867,.76),0);
    }
    const drop=mesh(o,new T.SphereGeometry(.004,16,12),fluid(0xffb238,.85));
    return {o,update,wand,drop};
  });
  return {actors:tools.map(a=>a.o),update(t,phase){
    tools.forEach(({update,wand,drop},i)=>{
      const p=clamp(phase-i),color=colors[i];
      const u=ease(p*4)-ease((p-.66)*3);
      wand.visible=ph?u>0:p>0;
      wand.rotation.z=ph?-.25:-1.08;
      wand.position.y=ph?.195-.036*u:.24-.07*ease(p*2.6);
      drop.visible=ph&&p>.25&&p<.52;drop.position.y=.16-.088*clamp((p-.25)/.27)**2;
      if(ph)update(.075,new T.Color(0xc7eaff).lerp(new T.Color(color),ease((p-.49)*2.2)),.37+.47*ease((p-.49)*2.2));
      else update(t+i,p>.34?color:0x226dff,p>.34?1.14:.54);
    });
  }};
}
function liquids(e,place,fx){
  const [a,b,c]=e.colors,kind=e.kind;
  const target=place("Стақан",0,.03);
  const main=beaker(target);
  const second=fill(target,.046,c);
  const holders=e.reagents.map((n,i)=>place(n,i?.17:-.17,-.012));
  const nail=kind==="metal";
  const info=holders.map((o,i)=>i&&nail?null:bottle(o,e.reagents[i],e.colors[i],i));
  const flows=[stream(fx,a),stream(fx,b)];
  const metal=coat(0xa3abb7,.78);
  if(nail){
    const rod=holders[1];
    cyl(rod,.006,.105,metal,0,.06,0);cyl(rod,.011,.005,metal,0,.114,0);
    cyl(rod,.019,.007,coat(0x324152),0,.003,0);
  }
  const cloud=clouds(target,kind==="gas"?0xf5ffff:c,kind==="solid"?1350:160,.041,kind);
  const tint=new T.Color();
  const actors=[...holders,target];
  return {actors,receiver:target,dose:kind==="dilution",update(t,phase,homes,dose){
    const p=clamp(phase),q=clamp(phase-1),r=clamp(phase-2);
    const poured=ease((p-.29)/.43),mixed=nail?ease(q):ease((q-.29)/.43);
    const first=.066*poured,more=(kind==="dilution"?.066*dose:kind==="diffusion"?.005:.042)*mixed;
    const h=first+more;
    const ret=target.position;
    holders.forEach((o,i)=>{
      const home=homes.get(o);
      const u=i?q:p;
      if(!info[i]){
        flows[i](0,0,0,0,0);
        if(u>0){
          o.position.copy(home).lerp(ret,ease((u-.23)*3));
          o.position.y=.178*(ease(u*4)-ease((u-.48)*2));
          o.rotation.z=-.23*ease(u*2);
        }
        metal.color.set(0xa3abb7).lerp(new T.Color(0xcd693b),ease(r+mixed*.29));
      }else if(u>0&&u<1){
        pourMotion(o,home,ret,u,info[i],flows[i],.005+(i?h:first),i&&kind==="dilution"?dose:1);
      }else{
        info[i].cap.visible=true;
        info[i].liquid(u===1?.038:.091,e.colors[i],e.colors[i]===0xafe1f5?.42:.84);
        flows[i](0,0,0,0,0);
      }
    });
    const solid=kind==="solid",oil=kind==="layers",d=kind==="diffusion";
    const amount=d?(.08*mixed+.92*r):kind==="dilution"?mixed*dose:oil?0:mixed;
    tint.set(a).lerp(new T.Color(c),amount);
    if(solid)tint.lerp(new T.Color(0xc4e6f7),ease(r));
    main(oil?first:h,tint,solid?.44+.08*mixed-.29*r:kind==="gas"||oil?.42:.77,.005,.018*Math.sin(t*12)*mixed*(1-r));
    second(oil?more:0,c,.87,.005+first);
    cloud(t,solid?mixed:kind==="gas"?mixed*(1-r*r):d||oil?mixed*(1-r):0,Math.max(.001,h-.012),solid?r:0);
  }};
}
function gasRig(place){
  const g=place("Колба және газ жинағыш",0,0);
  const alloy=coat(0xc6d2de,.86),base=coat(0x365069,.55);
  box(g,.25,.011,.16,base,-.107,.006,0);
  cyl(g,.006,.372,alloy,-.205,.195,0);
  cyl(g,.006,.13,alloy,-.141,.293,0).rotation.z=pi/2;
  const flask=group(g,-.064,.226,0);
  mesh(flask,new T.SphereGeometry(.066,64,40),glass()).renderOrder=4;
  cyl(flask,.019,.089,glass(),0,.102,0).renderOrder=4;
  ring(flask,.021,.003,alloy,.067);
  cyl(flask,.02,.019,base,0,.143,0);
  const liquid=mesh(flask,new T.SphereGeometry(.063,48,28,0,tau,pi/2,pi/2),fluid(0xf2d593));
  liquid.renderOrder=1;cyl(flask,.063,.001,fluid(0xfae9b7));
  const heat=burner(group(g,-.064,.012,0));
  const tubePath=[[-.064,.37,0],[-.064,.401,0],[-.04,.409,0],[.13,.409,0],[.161,.393,0],[.161,.34,0],[.161,.026,0]];
  tube(g,tubePath,.005,glass()).renderOrder=4;
  tube(g,tubePath,.0022,fluid(0xb8e9fc,.42));
  const jar=group(g,.161,0,0);beaker(jar)(.087,0x7bc9ea,.55);
  const vapour=clouds(flask,0xfffeed,30,.029,"gas"),gas=clouds(jar,0xecffff,24,.016,"gas");
  return {actors:[g,g,g],update(t,p){
    heat(t,0x297cff,clamp(p-1)*.31);
    vapour(t,clamp(p-1),.037,0,-.042);
    gas(t,clamp(p-2),.06,0,.03);
  }};
}
function heatDemo(place){
  const g=place("Қорғалған тигель",0,0);
  const alloy=coat(0xabbac9,.9),white=coat(0xe8e5db,0,.2,{side:T.DoubleSide});
  box(g,.37,.015,.22,coat(0x46596e,.75),0,.008,0);
  cyl(g,.009,.31,alloy,-.156,.17,0);
  cyl(g,.007,.081,alloy,-.11,.193,0).rotation.z=pi/2;
  ring(g,.077,.004,alloy,.193);
  turn(g,[[0,.12],[.036,.12],[.058,.14],[.08,.2],[.083,.21],[.076,.21],[.069,.195],[.05,.144],[0,.13]],white);
  const melt=coat(0x94361a,.36);
  cyl(g,.065,.01,melt,0,.184,0);
  const pile=new T.InstancedMesh(new T.IcosahedronGeometry(.004),melt,360);
  g.add(pile);
  for(let i=0;i<360;i++)pile.setMatrixAt(i,new T.Matrix4().makeTranslation(.062*Math.sqrt(i/360)*Math.cos(i*2.4),.19+.019*(1-i/360),.062*Math.sqrt(i/360)*Math.sin(i*2.4)));
  const heat=add(g,new T.PointLight(0xff6b16,0,.45),0,.228,0);
  const particles=new T.InstancedMesh(new T.SphereGeometry(.0015,6,4),new T.MeshBasicMaterial({color:0xffeba2}),120);g.add(particles);
  const spark=new T.Object3D();
  const shield=box(g,.39,.331,.003,glass(),0,.181,.118);shield.renderOrder=5;
  for(const x of [-.19,.19])cyl(g,.003,.34,alloy,x,.174,.118);
  return {actors:[g,g,g],update(t,p){
    const hot=ease(p-1)*(1-ease(p-2));
    heat.intensity=.147*hot;
    melt.emissive.set(0xff5705).multiplyScalar(6*hot);
    melt.color.set(0x913818).lerp(new T.Color(0x999597),clamp(p-2));
    particles.visible=hot>.03;
    if(particles.visible)for(let i=0;i<120;i++){
      const q=(t*(.75+i%5*.086)+i*.097)%1;
      spark.position.set(Math.cos(i)*q*.127,.197+hot*q*(1-q)*(.24+.48*Math.abs(Math.sin(i))),Math.sin(i)*q*.08);
      spark.rotation.z=Math.cos(i)*(q-.6)*2;spark.scale.y=1+3*(1-q);spark.updateMatrix();
      particles.setMatrixAt(i,spark.matrix);
    }
    particles.instanceMatrix.needsUpdate=true;
  }};
}
function fuel(place){
  const g=place("Отын элементі",0,0);
  const model=buildPhotorealFuelCell3D(false);g.add(model);
  const f=model.userData;
  return {actors:[g,g,g],update(t,p){
    f.needlePivot.rotation.z=-.55*clamp(p-1);
    f.bladePivot.rotation.z=.9*(1-clamp(p-1));
    f.electrons.forEach((o,i)=>{o.visible=p>1.5;f.electronCurve.getPointAt((i/f.electrons.length+t*.2)%1,o.position);});
    f.protons.forEach((o,i)=>{
      o.visible=p>2;const u=(i/f.protons.length+t*.2)%1;
      o.position.set(T.MathUtils.lerp(f.leftX,f.rightX,u),.052+o.userData.lane*.6,o.userData.lane);
    });
    f.waterMols.forEach((o,i)=>{o.visible=p>2;o.position.set(f.rightX+Math.cos(i)*.014,.03+.057*((t*.3+i*.23)%1),Math.sin(i)*.016);});
  }};
}
export function buildTrial(exp,place,fx){
  if(exp.kind)return liquids(exp,place,fx);
  if(exp.id==="thermite")return heatDemo(place);
  if(exp.id==="ethene")return gasRig(place);
  if(exp.id==="fuel")return fuel(place);
  if(exp.id==="ph"||exp.id==="flame")return comparison(exp,place);
  throw Error(exp.id);
}

