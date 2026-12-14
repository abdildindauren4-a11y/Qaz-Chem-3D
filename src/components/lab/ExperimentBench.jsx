import React,{useEffect,useRef,useState} from "react";
import {MousePointer2,Move,Orbit,RotateCcw,RotateCw,Focus,ZoomIn,ZoomOut,Maximize,Minimize,Play,Pause,Check,Scan,Trash2,FlaskConical,Boxes,ChevronRight,Search} from "lucide-react";
import {mountBench} from "../three/benchScene.js";
import ApparatusExperimentsPanel from "./ApparatusExperimentsPanel.jsx";
import {APPARATUS_CATALOG} from "../../data/lab/apparatusCatalog.js";
import "../../styles/experimentBench.css";

import ProcessDock from "./ProcessDock.jsx";
import {watch} from "../../data/lab/watch.js";
import {systems} from "../../engines/aqueous.js";
const modes=[["use","Әрекет",MousePointer2],["move","Жылжыту",Move],["orbit","Камера",Orbit]];
const initial={ready:false,mode:"use",items:[],step:0,busy:false};
function Tool({icon:Icon,label,action,disabled}){
  return <button title={label} aria-label={label} onClick={action} disabled={disabled}><Icon size={18}/></button>;
}
function Steps({exp,state,call,dose,setDose}){
  const [answer,reply]=useState(null);
  const {step,busy,autoplay,paused}=state;
  const done=step===exp.actions.length;

  return <div className="bx-guide">
    <div className="bx-eq">{exp.eq}</div>
    <h3>{done?"Қорытынды":"Қадам "+(step+1)+" / "+exp.actions.length}</h3>
    <p aria-live="polite">{done?exp.result:step>0||busy?watch[exp.id]:exp.goal}</p>
    {done?<div className="bx-question"><strong>{exp.question}</strong>
      {exp.options.map((a,i)=><button key={a} disabled={answer===exp.correct} aria-pressed={answer===i} onClick={()=>reply(i)}>{a}</button>)}
      <p role="status">{answer==null?"":answer===exp.correct?"Дұрыс жауап!":"Қайта ойланып көріңіз."}</p>
      <button className="bx-primary" onClick={()=>call("reset")}><RotateCcw/> Қайталау</button>
    </div>:<>
    <div className="bx-list">
      {exp.actions.map(([title],i)=><button key={title} aria-current={i===step?"step":undefined} disabled={busy||i!==step||autoplay}
        onClick={()=>call("run",i)}><span>{i<step?<Check size={17}/>:i+1}</span>{title}{i===step&&<ChevronRight size={18}/>}</button>)}
    </div>
    <small>{state.mode==="move"?"Затты сүйреңіз немесе бағыттауыш пернелерді пайдаланыңыз. Әрекетке оралып, тәжірибені жалғастырыңыз.":state.mode==="orbit"?"Көріністі сүйреп бұрыңыз. Масштабты екі саусақпен немесе тінтуір дөңгелегімен реттеңіз.":exp.demo?"Қауіпті реакцияның виртуалды көрсетілімі. Кезеңді таңдап, өзгерісті бақылаңыз.":exp.kind&&step<2?"Белгіленген үлгіні стақанға сүйреңіз немесе қадамды басыңыз.":"Белгіленген нысанды немесе қадамды басыңыз."}</small>
    <button className="bx-primary" onClick={()=>call("pause")}>{paused?<Play/>:autoplay||busy?<Pause/>:<Play/>}{paused?"Жалғастыру":autoplay||busy?"Кідірту":"Автоматты көрсетілім"}</button>
    </>}
    {exp.kind==="dilution"&&<label className="bx-volume">Қосылатын су · {Math.round(dose*250)} мл
      <input type="range" min=".2" max="1" step=".1" disabled={busy||step>=2} value={dose} onChange={e=>{const n=+e.target.value;setDose(n);call("dose",n);}}/>
      <small>Бастапқы ерітінді 250 мл · c₂ / c₁ = {(1/(1+dose)).toFixed(2)}</small></label>}
    {systems.some(s=>s.id===exp.id)&&<a className="qa-try" href={"#lab/free/"+exp.id}><FlaskConical size={18}/>Көлемді өзім таңдаймын<ChevronRight size={17}/></a>}
  </div>;
}
function Shelf({state,call}){
  const [q,search]=useState("");
  const found=APPARATUS_CATALOG.filter(m=>[m.title_kk,m.group_kk,m.id].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  return <div className="bx-shelf">
    <h3>Үстелдегі заттар</h3>
    <div>{state.items.map((name,i)=><button key={i} aria-pressed={name===state.selected} onClick={()=>call("select",i)}>{name}</button>)}</div>
    {state.extra&&<button onClick={()=>call("remove")}><Trash2/> Алып тастау</button>}
    <label><Search/><input type="search" placeholder="Аспап іздеу" aria-label="Аспап іздеу" value={q} onChange={e=>search(e.target.value)}/></label>
    <small>Суретті бассаңыз, аспап үстелге қосылады. Қосымша аспаптар тәжірибе есебіне кірмейді.</small>
    <div className="bx-tools">
      {found.map(m=><button key={m.id} disabled={state.adding||state.busy} onClick={()=>call("add",m)}>
        <img src={m.thumb} alt="" loading="lazy"/>{m.title_kk}</button>)}
    </div>
    {!found.length&&<p>Аспап табылмады.</p>}
  </div>;
}
export default function ExperimentBench({exp,finish}){
  const launch=useRef(null),host=useRef(null),api=useRef(null),lastFinish=useRef(finish);
  const [state,set]=useState(initial),[shelf,open]=useState(false),[large,enlarge]=useState(false),[version,reload]=useState(0),[dose,setDose]=useState(.8);
  useEffect(()=>{lastFinish.current=finish;},[finish]);
  useEffect(()=>{
    let live=true;

    try{
      api.current=mountBench(host.current,exp,change=>{
        if(!live)return;
        if(change.step===exp.actions?.length&&change.step!=null)lastFinish.current(exp.id);
        set(s=>({...s,...change}));
      });
    }catch{queueMicrotask(()=>{if(live)set({...initial,error:"Браузерде WebGL 2 іске қосылмады."});});}
    return ()=>{live=false;api.current?.destroy();api.current=null;};
  },[exp,version]);
  useEffect(()=>{
    if(!state.note)return;
    const t=setTimeout(()=>set(s=>({...s,note:""})),3500);
    return ()=>clearTimeout(t);
  },[state.note]);
  useEffect(()=>{
    if(!large)return;
    const close=e=>{if(e.key==="Escape")enlarge(false);};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[large]);
  const call=(key,...args)=>api.current?.[key](...args);
  return <div className={"bx"+(large?" bx-large":"")} data-trial={exp.id}>
    <div className="process-left"><div className="bx-stage">
      <div className="bx-canvas" ref={host}/>
      {!state.ready?<div className="bx-wait" role="status">{state.error?<>{state.error}<button onClick={()=>{set(initial);reload(version+1);}}>Қайталау</button></>:"3D үстел дайындалуда…"}</div>:<>
        <div className="bx-modes">{modes.map(([id,name,Icon])=><button key={id} aria-pressed={state.mode===id} onClick={()=>call("mode",id)}><Icon/>{name}</button>)}</div>
        <div className="bx-view"><Tool icon={large?Minimize:Maximize} label={large?"Кішірейту":"Толық экран"} action={()=>enlarge(!large)}/>
          <Tool icon={ZoomIn} label="Жақындату" action={()=>call("zoom",.78)}/>
          <Tool icon={ZoomOut} label="Алыстату" action={()=>call("zoom",1.29)}/>
          <Tool icon={Focus} label="Таңдалған затты үлкейту" action={()=>call("focus")}/>
          <Tool icon={Scan} label="Үстелді толық көрсету" action={()=>call("frame")}/>
        </div>
        <div className="bx-foot">
          <button onClick={()=>call("reset")} title="Басынан бастау"><RotateCcw/> Қайта бастау</button>
          {state.selected&&<div><span>{state.selected}</span><Tool icon={RotateCw} label="Затты бұру" action={()=>call("turn",Math.PI/6)} disabled={state.busy}/></div>}
        </div>
        {(state.note||state.adding)&&<div className="bx-note" role="status">{state.adding?"Аспап жүктелуде…":state.note}</div>}
      </>}
    </div>
    {state.ready&&<ProcessDock {...{exp,state,call,launch}}/>}</div>
    <aside>
      <div className="bx-tabs">
        <button aria-pressed={!shelf} onClick={()=>open(false)}><FlaskConical/>Тәжірибе</button>
        <button aria-pressed={shelf} onClick={()=>open(true)}><Boxes/>Аспаптар · {APPARATUS_CATALOG.length}</button>
      </div>
      {state.ready&&<>
        <div className="bx-body" hidden={shelf}>
          {exp.apparatus?<ApparatusExperimentsPanel launch={launch} apparatusId={exp.apparatus} expId={exp.id} snap={state.snap} onCommand={(...args)=>call("command",...args)} focused/>:
          <Steps key={state.step===exp.actions?.length?"result":"steps"} exp={exp} state={state} call={call} dose={dose} setDose={setDose}/>}
        </div>
        {shelf&&<div className="bx-body"><Shelf state={state} call={call}/></div>}
      </>}
    </aside>
  </div>;
}
