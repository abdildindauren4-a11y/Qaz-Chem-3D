import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createStudioSoftboxEnv,createBorosilicateMaterial } from "./borosilicateGlass.js";
import { letters,reading,stock } from "../../engines/aqueous.js";

const point=(...a)=>new T.Vector3(...a);
const {clamp,lerp}=T.MathUtils;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const path=(pairs,n=80)=>new T.LatheGeometry(pairs.map(([r,h])=>new T.Vector2(r,h)),n);
const mat=(color,props)=>new T.MeshStandardMaterial({color,...props});
function add(root,geo,material,x=0,y=0,z=0,order=0){
  const m=new T.Mesh(geo,material);
  m.position.set(x,y,z);m.renderOrder=order;root.add(m);return m;
}
function texture(w,h,paint){
  const c=document.createElement("canvas"); c.width=w;c.height=h;
  paint(c.getContext("2d",{willReadFrequently:true}),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function ring(root,r,y,color,thickness=.016,order=4){
  const m=add(root,new T.TorusGeometry(r,thickness,8,96),new T.MeshBasicMaterial({color,transparent:true,opacity:.78,depthWrite:false}),0,y,0,order);
  m.rotation.x=Math.PI/2;return m;
}
function environment(scene){
  const back=texture(2048,640,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,"#244764");g.addColorStop(.48,"#52758a");g.addColorStop(1,"#163244");
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let i=0;i<19;i++){
      const x=i*116-40;
      ctx.fillStyle=i%6<2?"#c2e3f8":"#294a62";ctx.fillRect(x,-20,102,h);
      ctx.fillStyle="#152d40";ctx.fillRect(x,0,9,h);
    }
    for(let y=110;y<640;y+=176){
      for(let i=0;i<38;i++){
        if((i*47)%10<3)continue;
        const x=i*55,b=54+(i*13+y)%42;
        ctx.fillStyle=["#8fb0be","#603c29","#537882","#227daa","#d0dce6"][i%5];
        ctx.fillRect(x,y-b,43,b);ctx.fillRect(x+9,y-b-17,25,20);
        ctx.fillStyle="#112539";ctx.fillRect(x+6,y-b-24,31,14);
        ctx.fillStyle="#e2f1f5";ctx.fillRect(x,y-b*.72,42,29);
      }
      ctx.fillStyle="#142836";ctx.fillRect(0,y,w,22);ctx.fillStyle="#92adbd";ctx.fillRect(0,y+19,w,5);
    }
  });
  const bg=back.image.getContext("2d");bg.filter="blur(12px)";bg.drawImage(back.image,0,0);
  add(scene,new T.PlaneGeometry(38,12),new T.MeshBasicMaterial({map:back}),0,3.6,-9);
  const surface=texture(512,512,(ctx,w,h)=>{
    ctx.fillStyle="#345268";ctx.fillRect(0,0,w,h);
    for(let i=0;i<50000;i++){
      ctx.fillStyle=i%2?"#fff1":"#0001";
      ctx.fillRect(Math.random()*w,Math.random()*h,1.6,1);
    }
  });
  surface.wrapS=surface.wrapT=T.RepeatWrapping;surface.repeat.set(6,4);
  add(scene,new T.BoxGeometry(30,.22,18),mat(0xffffff,{map:surface,roughness:.48,metalness:.25}),0,-.11,3);
  const shadow=texture(256,256,ctx=>{
    const g=ctx.createRadialGradient(128,128,0,128,128,128);
    for(const [v,c] of [[0,"#011425eb"],[.42,"#011425d0"],[.55,"#00182f68"],[1,"#00172f00"]])g.addColorStop(v,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
  });
  function shade(x,z,w,h){
    const m=add(scene,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),x,.004,z,-2);
    m.rotation.x=-Math.PI/2;return m;
  }
  // Steel rack and test tubes on the back shelf.
  const rack=new T.Group();scene.add(rack);rack.position.set(-4.3,0,-3.8);
  const steel=mat(0xbed1db,{metalness:.72,roughness:.3});
  const glass=createBorosilicateMaterial({});
  for(const x of [-1.24,1.24])add(rack,new T.CylinderGeometry(.047,.047,1.32),steel,x,.66);
  for(const h of [.08,.55,1.27])add(rack,new T.BoxGeometry(2.66,.06,.56),steel,0,h);
  for(let i=0;i<6;i++){
    const x=-1+i*.4;
    add(rack,path([[0,.11],[.09,.14],[.139,.23],[.14,1.69],[.16,1.71],[.16,1.75],[.129,1.74],[.129,.25]],32),glass,x,0,0,3);
    add(rack,path([[0,.13],[.085,.16],[.124,.23],[.124,.78+.15*(i%4)],[0,.78+.15*(i%4)]],32),mat([0x138cd9,0xe4aa29,0x0ca89c,0xd87151,0x3a9ecd,0x93cadd][i],{roughness:.16}),x);
  }
  shade(-4.3,-3.8,4,1.2);
  for(let i=0;i<4;i++){
    const x=3.4+i*.91,h=i%2?1.52:1.12;
    const bottle=new T.Group();scene.add(bottle);bottle.position.set(x,0,-3.75);
    add(bottle,path([[0,0],[.36,0],[.4,.06],[.4,h],[.38,h+.08],[.22,h+.19],[.17,h+.24],[.17,h+.46],[0,h+.46]],48),mat(i%2?0x864720:0x59859c,{roughness:.13,metalness:.22}));
    add(bottle,new T.CylinderGeometry(.205,.205,.23,48),mat(0x112739),0,h+.4);
    add(bottle,new T.CylinderGeometry(.403,.403,.64,48),mat(0xc7dce7),0,.54);
    for(let j=0;j<3;j++)add(bottle,new T.CylinderGeometry(.405,.405,j?.014:.06,48),steel,0,.71-j*.12);
    shade(x,-3.75,1.6,1.6);
  }
  return shade;
}
const R=.72,H=2.08,base=.095,unit=.00715;
function vessel(scene,i,shade){
  const root=new T.Group();scene.add(root);
  root.position.set((i-1)*2.38,0,i===1?.44:0);
  const wall=path([[0,0],[.65,0],[.71,.02],[.748,.065],[.75,.12],[.75,2.025],[.758,2.05],[.78,2.076],[.77,2.1],[.739,2.089],[.72,2.05],[.72,.13],[.69,.096],[0,.095]],128);
  const pos=wall.attributes.position;
  for(let j=0;j<pos.count;j++){
    const amount=smooth((pos.getY(j)-1.81)/.25)*smooth((pos.getX(j)-.686)/.064);
    pos.setX(j,pos.getX(j)+.145*amount);
  }
  wall.computeVertexNormals();
  const skin=createBorosilicateMaterial({thickness:1.11});skin.opacity=.058;skin.envMapIntensity=1.02;
  const mesh=add(root,wall,skin,0,0,0,4);
  ring(root,.733,.073,0xe6f7ff,.024);ring(root,.701,.126,0xb5e6ff,.011);
  const lip=new T.CatmullRomCurve3(Array.from({length:128},(_,k)=>{
    const a=k*Math.PI/64,x=.762*Math.cos(a);
    return point(x+.145*smooth((x-.686)/.064),2.084,.762*Math.sin(a));
  }),true);
  add(root,new T.TubeGeometry(lip,128,.014,6,true),new T.MeshBasicMaterial({color:0xdaf6ff,transparent:true,opacity:.91}),0,0,0,6);
  const scale=texture(768,1024,(c,w,h)=>{
    c.fillStyle="#f5fdff"; c.textBaseline="middle";
    c.shadowBlur=4;c.shadowColor="#183045";
    c.font="bold 46px Arial";c.textAlign="right";
    for(let ml=25;ml<=250;ml+=25){
      const y=h*(1-(base+unit*ml)/H);
      c.fillRect(183,y,ml%50?61:114,5);
      if(!(ml%50))c.fillText(ml,164,y);
    }
    c.textAlign="center";c.font="bold 44px Arial";c.fillText("250 mL",503,157);
    c.font="32px Arial";c.fillText("QazChem",503,215);
    c.beginPath();c.arc(502,493,98,0,2*Math.PI);c.fillStyle="#f0fbff";c.fill();
    c.fillStyle="#183752";c.font="bold 135px Arial";c.fillText(letters[i],502,505);
  });
  add(root,new T.CylinderGeometry(.754,.754,H,96,1,true,-1.04,2.08),new T.MeshBasicMaterial({map:scale,transparent:true,depthWrite:false}),0,H/2,0,7);
  const halo=ring(scene,.91,.016,0x51ffe2,.019);
  const shadow=shade(root.position.x,root.position.z,3.22,3.22);
  const liquidMat=new T.MeshBasicMaterial({color:0x169fed,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide});
  liquidMat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 vLabNormal;varying vec3 vLabView;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvLabNormal=normalMatrix*normal;vLabView=-mvPosition.xyz;");
    shader.fragmentShader="varying vec3 vLabNormal;varying vec3 vLabView;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      float edge=abs(dot(normalize(vLabNormal),normalize(vLabView)));
      outgoingLight*=0.52+0.48*edge;
      outgoingLight+=vec3(.035,.065,.09)*pow(1.-edge,2.);
      #include <opaque_fragment>
    `);
  };
  const body=add(root,new T.CylinderGeometry(R,R,1,96,1,true),liquidMat,0,0,0,1);
  const top=add(root,new T.CircleGeometry(R,96),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.91,side:T.DoubleSide,depthWrite:false}),0,0,0,2);
  top.rotation.x=-Math.PI/2;
  const line=ring(root,R,0,0xf5ffff,.009,3);
  const deposit=add(root,new T.CylinderGeometry(R*.99,R*.99,1,64),mat(0xffffff,{roughness:.93}),0,0,0);
  // Tilt the free surface toward the spout. Clip each vertical strip to the wall.
  function fill(s,c,angle=0,wave=0){
    const data=reading(s,c),color=new T.Color(data.color);
    color.lerp(new T.Color(0xbcdff4),1-Math.sqrt(data.strength??1));
    liquidMat.color.copy(color);liquidMat.opacity=data.color==="#c7e6f5"||data.color==="#bce2f3"?.49:.95;
    top.material.color.copy(color).lerp(new T.Color(0xffffff),.06);
    top.material.opacity=liquidMat.opacity;
    const depth=Math.min(.32,c.solid*.042);
    deposit.visible=!!depth;deposit.material.color.set(s.solid||0xffffff);
    deposit.scale.y=depth;deposit.position.y=base+depth/2;
    top.visible=body.visible=line.visible=!!c.ml;
    if(!c.ml)return;
    const slope=Math.tan(angle)+wave;
    let level=c.ml*unit;
    if(Math.abs(slope)>.025){
      let lo=-R*Math.abs(slope),hi=H-base+R*Math.abs(slope);
      for(let pass=0;pass<13;pass++){
        const mid=(lo+hi)/2;let total=0,weight=0;
        for(let k=-31;k<=31;k++){
          const w=Math.sqrt(1-(k/32)**2);
          total+=w*clamp(mid+slope*R*k/32,0,H-base);weight+=w;
        }
        if(total/weight<level)lo=mid;else hi=mid;
      }
      level=(lo+hi)/2;
    }
    const height=x=>base+clamp(level+slope*x,.001,H-base);
    for(const o of [body,top,line]){
      const p=o.geometry.attributes.position;
      if(!o.userData.orig)o.userData.orig=p.array.slice();
      for(let j=0;j<p.count;j++){
        const a=o.userData.orig,x=a[j*3],y=a[j*3+1],z=a[j*3+2];
        if(o===top){
          const left=slope>0?clamp(-level/slope,-R,R):-R;
          const xx=left+(x+R)*(R-left)/(2*R);
          const yy=y*Math.sqrt(Math.max(0,(R*R-xx*xx)/(R*R-x*x+1e-7)));
          p.setXYZ(j,xx,yy,height(xx));
        }
        else p.setY(j,o===body&&y<0?base:height(x)+(o===line?y:0));
        if(o===line){p.setY(j,y);p.setZ(j,z-height(x))}
      }
      p.needsUpdate=true;o.frustumCulled=false;
    }
    top.geometry.computeVertexNormals();
  }
  return {root,mesh,fill,shadow,halo};
}
export function mountSolution(host,events){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.05,70);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  const canvas=renderer.domElement;
  host.append(canvas);canvas.setAttribute("aria-label","3D үстел. Стақанды сүйреп жылжытыңыз.");
  scene.background=new T.Color("#537690");
  scene.environment=createStudioSoftboxEnv(renderer,"dark");
  scene.environmentIntensity=.86;
  scene.add(new T.HemisphereLight(0xf2faff,0x82a6be,1.54));
  const sun=new T.DirectionalLight(0xfffaf2,1.85);sun.position.set(-5,9,4);scene.add(sun);
  const rim=new T.PointLight(0x98dcff,38,16);rim.position.set(3,4,-3);scene.add(rim);
  const shade=environment(scene);
  const glasses=letters.map((_,i)=>vessel(scene,i,shade));
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;controls.minPolarAngle=.18;controls.maxPolarAngle=1.53;
  controls.minAzimuthAngle=-1.25;controls.maxAzimuthAngle=1.25;
  const ray=new T.Raycaster(),plane=new T.Plane(point(0,1,0),0);
  let drag=null,over=-1,frame=0,state,job,dist,disposed=false;
  const stream=add(scene,new T.CylinderGeometry(.043,.066,1,18),mat("#a8e3ff",{transparent:true,opacity:.88,roughness:.09}),0,0,0,5);
  stream.visible=false;
  const dispenser=new T.Group();scene.add(dispenser);dispenser.visible=false;
  const nozzle=mat(0xc1cfdc,{metalness:.88,roughness:.23});
  add(dispenser,path([[.025,0],[.049,.03],[.05,.38],[.108,.47],[.108,.73],[.18,.77],[.2,.91],[.2,2.3]],36),nozzle);
  add(dispenser,new T.CylinderGeometry(.205,.205,.84,36),mat(0xe8f4f8),0,1.23);
  add(dispenser,new T.CylinderGeometry(.21,.21,.12,36),mat(0x009888),0,.9);
  const beads=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat(0xffffff,{transparent:true,opacity:.76,depthWrite:false,roughness:.2}),110);
  beads.visible=false;beads.renderOrder=3;beads.frustumCulled=false;scene.add(beads);
  const dummy=new T.Object3D();
  function draw(){
    if(disposed||!state)return;
    glasses.forEach(({root,halo,shadow},i)=>{
      halo.visible=!job&&(i===state.focus||i===over);
      halo.material.color.set(i===over?0xffd070:0x4dffdc);
      for(const m of [shadow,halo]){m.position.x=root.position.x;m.position.z=root.position.z}
      shadow.material.opacity=1/(1+root.position.y*3);
    });
    renderer.render(scene,camera);
  }
  function home(){
    controls.target.set(0,1.23,0);camera.position.set(0,1.23+dist*.352,dist*.936);
    controls.update();draw();
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    dist=Math.max(8.3,13.75/camera.aspect);
    controls.minDistance=3.2;controls.maxDistance=Math.max(dist*1.45,16);home();
  }
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  controls.addEventListener("change",draw);
  function cast(e){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
    return ray.intersectObjects(glasses.map(g=>g.mesh),false).map(h=>glasses.findIndex(g=>g.mesh===h.object));
  }
  function down(e){
    if(job||drag||!e.isPrimary||e.button!==0)return;
    const i=cast(e)[0];if(i===undefined)return;
    controls.enabled=false;canvas.setPointerCapture(e.pointerId);
    const origin=glasses[i].root.position.clone();
    plane.constant=-Math.min(1,camera.position.y*.55);
    const p=ray.ray.intersectPlane(plane,point())||origin;
    drag={i,origin,offset:origin.clone().sub(p),x:e.clientX,y:e.clientY,id:e.pointerId};
    canvas.style.cursor="grabbing";events.focus(i);
  }
  function move(e){
    if(job)return;
    if(!drag){if(!e.buttons)canvas.style.cursor=cast(e).length?"grab":"move";return}
    if(e.pointerId!==drag.id)return;
    const hits=cast(e);
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    drag.moved=true;
    const p=ray.ray.intersectPlane(plane,point());
    if(!p)return;
    p.add(drag.offset);p.set(clamp(p.x,-3,3),.13,clamp(p.z,-1.65,1.65));
    over=hits.find(i=>i!==drag.i)??-1;
    glasses[drag.i].root.position.copy(p);
    glasses[drag.i].fill(state.s,state.cups[drag.i],0,Math.sin(e.timeStamp*.017)*.04);
    draw();
  }
  function up(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {i,origin,moved}=drag,to=over;drag=null;over=-1;
    const g=glasses[i],p=g.root.position;p.y=0;
    const clash=glasses.some((o,k)=>k!==i&&o.root.position.distanceTo(p)<1.76);
    if(clash||to>=0||e.type!=="pointerup")p.copy(origin);
    g.fill(state.s,state.cups[i]);controls.enabled=true;canvas.style.cursor="grab";
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    draw();
    if(moved&&to>=0&&e.type==="pointerup")events.transfer(i,to);
  }
  const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,webglcontextlost:events.lost};
  for(const [k,fn] of Object.entries(handlers))canvas.addEventListener(k,fn,true);
  function render(data){
    state=data;
    if(!job){glasses.forEach((g,i)=>g.fill(state.s,state.cups[i]));draw()}
  }
  function animate(next,from,to,made,finish){
    if(job||drag)return false;
    const g=glasses[from],sink=glasses[to],end=sink.root.position.clone(),start=g?.root.position.clone();
    const sign=start&&start.x>end.x?-1:1;
    const before=state,begin=performance.now();
    const ms=matchMedia("(prefers-reduced-motion: reduce)").matches?120:g?2080:1150;
    const diff=next[to].ml-before.cups[to].ml;
    if(g&&(camera.position.distanceTo(controls.target)<dist*.92||Math.abs(controls.getAzimuthalAngle())>.62))home();
    const target=point(0,1.23,0);
    const original=controls.target.clone();controls.enabled=false;job=true;
    stream.material.color.set(g?reading(state.s,state.cups[from]).color:stock[from][2]);
    beads.material.color.set(state.s.solid||"#ffffff");
    function tick(time){
      const t=clamp((time-begin)/ms,0,1),lift=smooth(t/.29)-smooth((t-.68)/.27);
      const flow=g?smooth((t-.27)/.42):smooth((t-.16)/.53);
      const a=before.cups[to],b=next[to],c={};
      for(const k in b)c[k]=lerp(a[k],b[k],flow);
      if(g){
        const ml=before.cups[from].ml-diff*flow;
        const tilt=Math.atan2(H-base-ml*unit,Math.max(.09,R*Math.min(1,ml/88)))*lift;
        const angle=tilt*sign;
        const offset=point(.87*sign,H,0).applyAxisAngle(point(0,0,1),-angle);
        const tip=end.clone().add(point(-.21*sign,2.62,.02));
        g.root.rotation.set(0,sign===1?0:Math.PI,-angle,"ZXY");
        g.root.position.lerpVectors(start,tip.sub(offset),lift);
        g.root.position.y+=Math.sin(lift*Math.PI)*1.25;
        g.fill(state.s,{...before.cups[from],ml,x:before.cups[from].x*ml/before.cups[from].ml,y:before.cups[from].y*ml/before.cups[from].ml},tilt);
        target.y=1.23+.84*lift;
        camera.position.add(target).sub(controls.target);controls.target.copy(target);
        const top=g.root.position.clone().add(offset),low=end.clone().add(point(-sign*.16,base+c.ml*unit,.02));
        stream.visible=flow>0&&flow<1;
        stream.position.lerpVectors(low,top,.5);
        stream.scale.set(1,low.distanceTo(top),1);
        stream.quaternion.setFromUnitVectors(point(0,1,0),top.sub(low).normalize());
      }else{
        const open=smooth(t/.16)-smooth((t-.7)/.25);
        dispenser.position.copy(end);dispenser.position.y=2.42+(1-open)*5;
        dispenser.visible=t<.95;
        const bottom=base+c.ml*unit;
        stream.visible=flow>0&&flow<1;
        stream.position.copy(end);stream.position.y=(dispenser.position.y+bottom)/2;
        stream.quaternion.identity();stream.scale.set(.6,dispenser.position.y-bottom,.6);
      }
      sink.fill(state.s,c,0,Math.sin(t*43)*.055*Math.sin(flow*Math.PI));
      beads.visible=!!(made>0&&(state.s.gas||state.s.solid)&&flow>0&&t<1);
      if(beads.visible){
        for(let i=0;i<beads.count;i++){
          const f=(i*.618+3*flow+t)%1,r=.56*Math.sqrt((i*.7259)%1);
          const height=state.s.gas?f:(1-f)*(1-smooth((t-.65)/.35));
          dummy.position.set(end.x+r*Math.cos(i*4+t),base+height*c.ml*unit,end.z+r*Math.sin(i*4+t));
          dummy.scale.setScalar((.016+.026*(i%5)/5)*Math.min(1,(1-t)*6,flow*6));
          dummy.updateMatrix();beads.setMatrixAt(i,dummy.matrix);
        }
        beads.instanceMatrix.needsUpdate=true;
      }
      draw();
      if(t<1){frame=requestAnimationFrame(tick);return}
      if(g){g.root.position.copy(start);g.root.rotation.set(0,0,0)}
      controls.target.copy(original);controls.enabled=true;job=false;
      render({...before,cups:next,focus:to});finish();
    }
    frame=requestAnimationFrame(tick);return true;
  }
  return {render,animate,home,zoom(k){
    camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update();
  },reset(){
    glasses.forEach(({root},i)=>root.position.set((i-1)*2.38,0,i===1?.44:0));home();
  },destroy(){
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
    for(const [k,fn] of Object.entries(handlers))canvas.removeEventListener(k,fn,true);
    const seen=new Set([scene.environment,beads]);
    scene.traverse(o=>{if(o.geometry)seen.add(o.geometry);if(o.material){seen.add(o.material);if(o.material.map)seen.add(o.material.map)}});
    seen.forEach(o=>o.dispose());renderer.dispose();canvas.remove();
  }};
}
