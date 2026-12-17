import * as T from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {APPARATUS_LIST} from "../../data/lab/apparatusExperiments.js";
import {APPARATUS_CATALOG} from "../../data/lab/apparatusCatalog.js";
import {createStudioSoftboxEnv,upgradeGlbGlassMaterials} from "./borosilicateGlass.js";
import {attachLiveMechanics,updateApparatusMechanics,triggerApparatusClick} from "./liveApparatusMechanics.js";
import {createApparatusRunner} from "./apparatusRunner.js";
import {buildTrial} from "./trialModels.js";

const V=(...v)=>new T.Vector3(...v);
function bounds(g){
  const b=new T.Box3();
  g.updateWorldMatrix(true,true);
  g.traverseVisible(o=>{
    if(!o.isMesh||o.userData.ignoreBounds||o.name==="selector"||o.name==="shadow")return;
    const geo=o.isInstancedMesh?o:o.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    b.union(geo.boundingBox.clone().applyMatrix4(o.matrixWorld));
  });
  return b;
}
const clamp=T.MathUtils.clamp;
const size=b=>b.getSize(V());
function dispose(root){
  const resources=new Set();
  root.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry)resources.add(o.geometry);
    for(const m of [].concat(o.material||[])){
      resources.add(m);
      for(const prop of Object.values(m))if(prop?.isTexture)resources.add(prop);
    }
  });
  resources.forEach(r=>r.dispose());
}
function texture(paint){
  const c=document.createElement("canvas");c.width=c.height=512;
  const ctx=c.getContext("2d");paint(ctx);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function studio(scene,renderer){
  scene.environment=createStudioSoftboxEnv(renderer,"dark");
  scene.environmentIntensity=1.25;
  scene.background=texture(ctx=>{
    const g=ctx.createRadialGradient(233,225,10,256,256,351);
    g.addColorStop(0,"#51647c");g.addColorStop(.64,"#29394e");g.addColorStop(1,"#142035");
    ctx.fillStyle=g;ctx.fillRect(0,0,512,512);
  });
  const top=texture(ctx=>{
    const g=ctx.createRadialGradient(244,248,3,256,256,280);
    g.addColorStop(0,"#566e83");g.addColorStop(.56,"#384b60");g.addColorStop(1,"#1e2b3d");
    ctx.fillStyle=g;ctx.fillRect(0,0,512,512);
    for(let i=0;i<48000;i++){
      ctx.fillStyle=i%2?"#a9b8bc0b":"#17293b0b";
      ctx.fillRect(Math.random()*512,Math.random()*512,1,1);
    }
  });
  const surface=new T.Mesh(new T.BoxGeometry(3,.036,1.54),new T.MeshStandardMaterial({map:top,metalness:.26,roughness:.45}));
  surface.position.y=-.018;scene.add(surface);
  const key=new T.DirectionalLight(0xfff6ed,2.25),rim=new T.DirectionalLight(0xbedfff,2.45);
  key.position.set(-2,4,3);rim.position.set(2,2,-4);
  scene.add(key,rim,new T.HemisphereLight(0xf2f8ff,0x6888ac,1.45));
}
function shade(g,w,d){
  const shadow=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    color:0x061424,map:texture(c=>{
      const grad=c.createRadialGradient(256,256,0,256,256,256);
      grad.addColorStop(0,"#ffffffed");grad.addColorStop(.46,"#ffffff98");grad.addColorStop(.73,"#ffffff31");grad.addColorStop(1,"#ffffff00");
      c.fillStyle=grad;c.fillRect(0,0,512,512);
    }),transparent:true,depthWrite:false,opacity:.93}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.00035;shadow.name="shadow";g.add(shadow);
  return shadow;
}
export function mountBench(container,exp,notify){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  const canvas=renderer.domElement;
  renderer.localClippingEnabled=true;
  container.append(canvas);
  canvas.tabIndex=0;canvas.setAttribute("aria-label","3D үстел. Көріністі бұру үшін бос кеңістікті сүйреңіз.");
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.002,16);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.99;
  studio(scene,renderer);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;controls.dampingFactor=.14;controls.minDistance=.058;controls.maxDistance=3.4;
  controls.minPolarAngle=.08;controls.maxPolarAngle=1.49;controls.zoomSpeed=.86;controls.rotateSpeed=.68;
  const loader=new GLTFLoader(), items=[],homes=new Map(),fx=new T.Group();
  scene.add(fx);
  let dead=false,stage=null,runner=null,mechanics=null,selected=null,drag=null,job=null;
  let phase=0,seconds=0,last=performance.now(),report=0,raf,paused=false,ready=false,dose=.8,mode="use";
  let rate=1,adding=false,autoplay=false,wait=0,dirty=true;
  const invalidate=()=>{dirty=true;};
  controls.addEventListener("change",invalidate);
  const ray=new T.Raycaster(),table=new T.Plane(V(0,1,0),0);
  const valid=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
  const actor=()=>stage?.actors[Math.floor(phase)];
  function place(title,x,z,extra=false){
    const g=new T.Group();g.name=title;g.position.set(x,0,z);
    g.userData.extra=extra;scene.add(g);items.push(g);homes.set(g,g.position.clone());return g;
  }
  function finishItem(g){
    const b=bounds(g),s=size(b),c=b.getCenter(V()).sub(g.position);
    g.userData.initial=g.position.clone();
    g.userData.surface=b.clone();
    const w=Math.max(.045,s.x),d=Math.max(.045,s.z);
    const sh=shade(g,w*1.62,d*1.75);sh.position.x=c.x;sh.position.z=c.z;
    const halo=new T.Mesh(new T.RingGeometry(.94,1,84),new T.MeshBasicMaterial({color:0x53f6d0,transparent:true,opacity:.89,depthWrite:false,side:T.DoubleSide}));
    halo.name="selector";halo.rotation.x=-Math.PI/2;
    halo.position.set(c.x,.001,c.z);halo.scale.set(w*.6,d*.65,1);g.add(halo);
    g.userData.halo=halo;g.userData.shadow=sh;
  }
  function itemBounds(g){
    const b=g.userData.surface;
    return b?b.clone().translate(g.position.clone().sub(g.userData.initial)):bounds(g);
  }
  function frame(g=null,top=false){
    invalidate();
    const b=new T.Box3();
    for(const o of g?[g]:items)b.union(itemBounds(o));
    if(b.isEmpty())return;
    if(!g&&stage&&exp.kind)b.max.y=Math.max(.29,b.max.y);
    if(!g&&exp.id==="flame"){b.max.y=.32;b.max.x+=.08;}
    if(!g&&exp.id==="ph")b.max.y=.27;
    if(!g&&exp.apparatus==="dewar")b.max.y+=size(b).y*.25;
    const dim=size(b),center=b.getCenter(V());
    const width=dim.x+.16*dim.z,height=top?dim.z:dim.y+.21*dim.z;
    const dist=Math.max(width/camera.aspect,height)*.61/Math.tan(camera.fov*Math.PI/360)+(top?dim.y:dim.z)*.48;
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(top?V(.001,1,.09):V(.105,.27,1),Math.max(.15,dist));
    controls.update();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=container;
    if(w<1||h<1)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(1450000/(w*h))));
    renderer.setSize(w,h,false);if(ready)frame();
  }
  const ro=new ResizeObserver(resize);ro.observe(container);resize();
  function choose(o){
    invalidate();selected=o;
    notify({selected:o?.name||"",extra:!!o?.userData.extra,items:items.map(x=>x.name)});
  }
  function hit(e,onlyPlane=false){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
    if(onlyPlane)return {pos:ray.ray.intersectPlane(table,V())};
    const hits=ray.intersectObjects(items,true).filter(h=>valid(h.object)&&!["selector","shadow"].includes(h.object.name));
    let g=hits[0]?.object;
    while(g&&g.parent!==scene)g=g.parent;
    return {g,names:hits.map(h=>h.object.name).filter(Boolean),pos:ray.ray.intersectPlane(table,V())};
  }
  const alert=note=>notify({note});
  function run(i,automatic=false){
    if(!stage||job||phase>=3||!ready||drag)return;
    if(i!==phase){alert("Алдымен «"+exp.actions[phase][0]+"» қадамын орындаңыз.");return;}
    paused=false;autoplay=automatic;wait=0;
    const o=actor();choose(o);
    if(stage.receiver&&phase<2){
      homes.set(o,o.position.clone());
      o.rotation.y=0;
    }
    job={i,time:0,duration:exp.demo?3.1:phase===2?2.6:2.3};
    notify({busy:true,fraction:0,paused:false,autoplay,note:""});
  }
  function down(e){
    if(!ready||job||mode==="orbit"||e.button!==0)return;
    if(!e.isPrimary){cancel();return;}
    const {g,names,pos}=hit(e);
    if(!g||!pos)return;
    canvas.focus({preventScroll:true});
    choose(g);
    const capture=mode==="use"&&g===items[0]&&runner?.pointerDown(names);
    drag={g,id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,origin:g.position.clone(),offset:g.position.clone().sub(pos),names,capture,moved:false};
    controls.enabled=false;canvas.setPointerCapture(e.pointerId);
    e.stopImmediatePropagation();
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    invalidate();const {g,x,y,offset}=drag;
    if(drag.capture){runner.pointerMove(e.clientX-drag.px);drag.px=e.clientX;return;}
    if(Math.hypot(e.clientX-x,e.clientY-y)<5&&!drag.moved)return;
    drag.moved=true;
    const pos=hit(e,true).pos;if(!pos)return;
    pos.add(offset);
    g.position.x=clamp(pos.x,-1.05,1.05);g.position.z=clamp(pos.z,-.57,.57);
    const receiver=stage?.receiver;
    if(mode==="use"&&receiver&&receiver!==g){
      const r=canvas.getBoundingClientRect();
      const center=receiver.position.clone().add(V(0,.084,0)).project(camera);
      const dx=e.clientX-r.left-r.width*(center.x+1)/2,dy=e.clientY-r.top-r.height*(1-center.y)/2;
      drag.over=g.position.distanceTo(receiver.position)<.095||Math.hypot(dx,dy*.76)<Math.max(35,r.width*.09);
    }
    if(drag.over){g.userData.halo.material.color.set(g===actor()?0x5bffb8:0xfaa834);}
  }
  function cancel(){
    if(!drag)return;
    if(drag.capture)runner.pointerUp();
    drag.g.position.copy(drag.origin);drag.g.userData.halo.material.color.set(0x53f6d0);
    invalidate();drag=null;controls.enabled=true;
  }
  function up(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {g,capture,moved,over,names,origin}=drag;
    invalidate();controls.enabled=true;drag=null;g.userData.halo.material.color.set(0x53f6d0);
    if(capture){runner.pointerUp();return;}
    if(moved){
      if(over){g.position.copy(origin);run(stage.actors.indexOf(g));}
      else if(items.some(o=>o!==g&&o.position.distanceTo(g.position)<.07)){
        g.position.copy(origin);alert("Орын бос емес. Құралды сәл әрі жылжытыңыз.");
      }
      return;
    }
    if(mode!=="use")return;
    if(stage&&g===actor())run(phase);
    else if(g.userData.mech){
      const msg=triggerApparatusClick(g.userData.mech,names,true);if(msg)alert(msg);
    }else if(runner?.active){
      if(!runner.click(names)&&runner.manualActive)alert(runner.snapshot().hint||"Қадамның аяқталуын күтіңіз.");
    }else if(runner)alert("Алдымен жүргізу тәсілін таңдап, тәжірибені бастаңыз.");
    else if(stage&&phase<3)alert("Келесі әрекет — "+exp.actions[phase][0]);
  }
  function keydown(e){
    if(!ready||job||drag)return;
    const key=e.key;
    const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(key==="Home")frame();
    else if(key==="+"||key==="="||key==="-"){
      camera.position.sub(controls.target).multiplyScalar(key==="-"?1.15:.86).add(controls.target);
    }else if(key==="Enter"&&selected&&selected===actor())run(phase);
    else if(key==="Delete"&&selected?.userData.extra)remove(selected);
    else if(Object.hasOwn(arrows,key)&&selected){
      const [x,z]=arrows[key],inc=e.shiftKey?.04:.012;
      selected.position.x=clamp(selected.position.x+x*inc,-1.05,1.05);
      selected.position.z=clamp(selected.position.z+z*inc,-.57,.57);
    }else return;
    e.preventDefault();invalidate();
  }
  const events={keydown,pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel,lostpointercapture:cancel};
  for(const [type,fn] of Object.entries(events))canvas.addEventListener(type,fn,true);
  async function loadModel(meta,extra=false){
    const {scene:model}=await loader.loadAsync(window.studioFiles?.[meta.glb] || meta.glb.replace("/models/apparatus/","/studio/"));
    if(dead){dispose(model);return;}
    upgradeGlbGlassMaterials(model);
    const b=bounds(model),c=b.getCenter(V());
    model.position.sub(V(c.x,b.min.y,c.z));
    const holder=place(meta.title_kk,0,0,extra);
    holder.add(model);
    const m=attachLiveMechanics(model,holder);
    if(extra){
      holder.userData.mech=m;
      const hw=size(bounds(model)).x/2;
      const left=Math.min(...items.slice(0,-1).map(x=>itemBounds(x).min.x));
      const right=Math.max(...items.slice(0,-1).map(x=>itemBounds(x).max.x));
      holder.position.x=right<=-left?right+hw+.035:left-hw-.035;
      if(Math.abs(holder.position.x)+hw>1.42){
        remove(holder);throw Error("Үстелде орын жетпейді. Бір аспапты алып тастаңыз.");
      }
      homes.set(holder,holder.position.clone());finishItem(holder);choose(holder);frame();
    }else{
      mechanics=m;
      runner=createApparatusRunner(m,holder);
      finishItem(holder);
    }
  }
  function remove(o){
    if(!o?.userData.extra)return;
    items.splice(items.indexOf(o),1);homes.delete(o);scene.remove(o);
    delete o.userData.mech;dispose(o);choose(null);
  }
  function reset(){
    cancel();job=null;phase=0;seconds=0;paused=false;autoplay=false;wait=0;
    for(const g of items){homes.set(g,g.userData.initial.clone());g.position.copy(g.userData.initial);g.rotation.set(0,0,0);}
    runner?.stop();
    stage?.update(0,0,homes,dose);
    choose(actor()||items[0]);frame();
    notify({busy:false,fraction:0,step:0,autoplay:false,paused:false,snap:null,note:""});
  }
  function tick(now){
    if(dead)return;
    raf=requestAnimationFrame(tick);
    const dt=rate*Math.min(.25,Math.max(0,(now-last)/1000));last=now;
    if(!ready||document.hidden)return;
    controls.update();
    const current=runner?.active?runner.snapshot():null;
    const dynamic=job||autoplay||(current&&!current.paused&&!current.done)||items.some(o=>o.userData.extra)||
      (stage&&phase>0&&["fuel","ethene","thermite","flame"].includes(exp.id))||
      (phase===2&&exp.kind&&exp.kind!=="metal");
    if(!dirty&&(!dynamic||paused))return;
    dirty=false;
    if(!paused&&!current?.paused){
      seconds+=dt;
      if(job){
        job.time+=dt;
        const u=clamp(job.time/job.duration,0,1);
        if(now-report>85&&u<1){report=now;notify({fraction:u});}
        if(u>=1){
          if(stage.receiver&&job.i<2&&!(exp.kind==="metal"&&job.i===1)){
            const obj=stage.actors[job.i];obj.rotation.z=0;obj.position.copy(homes.get(obj));
          }
          phase=job.i+1;job=null;
          wait=2.6;
          if(phase===3)autoplay=false;
          choose(actor()||null);
          notify({step:phase,fraction:0,busy:false,autoplay,note:""});
        }
      }else if(autoplay&&!drag&&(wait-=dt)<=0)run(phase,true);
      const snap=current;
      if(snap&&!snap.paused&&!snap.done){
        const n=Math.max(1,Math.ceil(dt/.04));
        for(let i=0;i<n;i++){runner.update(dt/n);updateApparatusMechanics(mechanics,dt/n,seconds);}
        if(now-report>110||runner.snapshot().done){report=now;notify({snap:runner.snapshot()});}
      }
      for(const o of items)if(o.userData.mech)updateApparatusMechanics(o.userData.mech,dt,seconds);
    }
    stage?.update(seconds,phase+(job?job.time/job.duration:0),homes,dose);
    for(const g of items){
      g.userData.halo.visible=!job&&(g===selected||g===actor()&&mode==="use");
      g.userData.shadow.visible=!job||g!==actor()||!stage?.receiver;
    }
    renderer.render(scene,camera);
  }
  async function start(){
    if(exp.apparatus){
      const id=APPARATUS_LIST.find(a=>a.id===exp.apparatus).glb;
      await loadModel(APPARATUS_CATALOG.find(a=>a.id===id));
    }else{stage=buildTrial(exp,place,fx);stage.update(0,0,homes,dose);items.forEach(finishItem);}
    if(dead)return;
    ready=true;reset();notify({ready:true});
    raf=requestAnimationFrame(tick);
  }
  start().catch(err=>{if(!dead)notify({error:err.message||"3D модель ашылмады"});});
  return {
    run,reset,frame,
    speed(n){rate=clamp(n,.25,1.5);},
    detail(){if(stage?.receiver)frame(stage.receiver);},
    repeat(i){
      if(!stage||job||autoplay||i<0||i>=phase)return;
      cancel();
      phase=i;wait=0;paused=false;
      for(const o of items){o.position.copy(homes.get(o));o.rotation.z=0;}
      stage.update(seconds,i,homes,dose);
      notify({step:i,fraction:0,paused:false,note:""});
      run(i);
    },
    mode(m){cancel();mode=m;notify({mode:m,note:""});},
    zoom(r){camera.position.sub(controls.target).multiplyScalar(r).add(controls.target);controls.update();},
    focus(){frame(selected);},
    turn(angle){if(selected&&!job){selected.rotation.y+=angle;invalidate();}},
    select(i){choose(items[i]);},
    remove(){remove(selected);frame();},
    dose(v){dose=v;},
    async add(meta){
      if(adding||dead||job||items.length>=9){alert("Алдымен үстелден артық аспапты алып тастаңыз.");return;}
      adding=true;notify({adding:true});
      try{await loadModel(meta,true);}catch(e){alert(e.message);}
      finally{adding=false;if(!dead)notify({adding:false});}
    },
    pause(){
      if(!job&&!autoplay){run(phase,true);return;}
      paused=!paused;notify({paused});
    },
    command(cmd,e,opts){
      if(!runner)return;
      invalidate();
      if(cmd==="start")runner.start(e.id,opts);
      if(cmd==="stop")runner.stop();
      if(cmd==="param")runner.setParam(opts.key,opts.val);
      if(cmd==="skip")runner.skip();
      if(cmd==="pause"||cmd==="resume")runner.setPaused(cmd==="pause");
      notify({snap:runner.active?runner.snapshot():null,note:""});
    },
    destroy(){
      dead=true;cancelAnimationFrame(raf);ro.disconnect();
      for(const [type,fn] of Object.entries(events))canvas.removeEventListener(type,fn,true);
      controls.dispose();runner?.stop();dispose(scene);
      scene.environment.dispose();scene.background.dispose();renderer.dispose();canvas.remove();
    }
  };
}
