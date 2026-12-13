import React,{lazy,useState,useRef,useEffect,useSyncExternalStore} from "react";
import {ArrowLeft, ArrowUpRight, Bookmark, Box, Check, CirclePlay, FlaskConical, Search, X, Pause, Play, RotateCcw, ZoomIn, ZoomOut, Pipette, Flame, ScanSearch, Timer, Wind, ToggleRight, TestTube, Microscope, Crosshair} from "lucide-react";
import {APPARATUS_EXPERIMENTS,APPARATUS_LIST} from "../data/lab/apparatusExperiments.js";
import {journalStore} from "../data/lab/apparatusJournal.js";
import {visualTrials} from "../data/lab/visualTrials.js";
import ReactionScene from "../components/lab/ReactionScene.jsx";
import "../styles/labGallery.css";

const Bench=lazy(()=>import("../components/three/InteractiveWorkbench3D.jsx"));
const apparatus=Object.fromEntries(APPARATUS_LIST.map(a=>[a.id,a]));
const presets={fuel:"exp_fuel_cell",thermite:"exp_thermite"};
const all=[...visualTrials,...APPARATUS_EXPERIMENTS];
const icons={sample:Microscope,light:Flame,lens:ScanSearch,gas:Wind,switch:ToggleRight,salt:TestTube,drop:Pipette,time:Timer,flask:FlaskConical};
function getList(key){
  try {const v=JSON.parse(localStorage.getItem(key));return Array.isArray(v)?v:[];}catch{return [];}
}
function useList(key){
  const [ids,set]=useState(()=>getList(key));
  return [ids,next=>{set(next);try{localStorage.setItem(key,JSON.stringify(next));}catch{/* session only */}}];
}
function norm(v){
  return v.toLowerCase().replace(/[₀-₉]/g,c=>c.charCodeAt(0)-8320).replace(/\s/g,"");
}
function Catalogue({saved,bookmark,finished,query,setQuery,tab,setTab}){
  const journal=useSyncExternalStore(journalStore.subscribe,journalStore.get,journalStore.get);
  const complete=new Set([...finished,...journal.runs.map(r=>r.expId)]);
  const tabs=[["Барлығы",all],["Көрнекі тәжірибелер",visualTrials],["3D аспаптар",APPARATUS_EXPERIMENTS],["Сақталған",all.filter(x=>saved.includes(x.id))],["Аяқталған",all.filter(x=>complete.has(x.id))]];
  const items=tabs[tab][1].filter(e=>norm([e.title,e.goal,e.eq,apparatus[e.apparatus]?.title_kk,...(e.actions||[]).map(a=>a[0])].join(" ")).includes(norm(query)));
  return <section className="qa-library">
    <div className="qa-heading"><h1>Тәжірибелер каталогы</h1>
      <div><a href="#lab/free"><Box size={18}/>Еркін зертхана</a><a href="#lab/room">3D зал <ArrowUpRight size={18}/></a></div>
    </div>
    <div className="qa-filter">
      <div role="group" aria-label="Тәжірибе түрі">{tabs.map(([name,list],i)=><button key={name} aria-pressed={i===tab} onClick={()=>setTab(i)}>{name} <span>{list.length}</span></button>)}</div>
      <label><Search size={19}/><input type="search" placeholder="Атауы, формуласы, аспабы" aria-label="Тәжірибені іздеу" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Тазарту" onClick={()=>setQuery("")}><X size={18}/></button>}</label>
    </div>
    <div className="qa-grid">
      {items.map(e=>{
        const a=apparatus[e.apparatus];
        const pinned=saved.includes(e.id);
        return <article key={e.id}>
          <a href={"#lab/experiment/"+e.id}>
            <div className="qa-thumb">
              {a?<img loading="lazy" src={"/illustrations/apparatus/"+a.glb+".webp"} alt={a.title_kk}/>:<ReactionScene id={e.id} s={e.id==="thermite"?2:3} preview/>}
              {complete.has(e.id)&&<span><Check size={15}/>Аяқталды</span>}
            </div>
            <div className="qa-caption">
              <small>{a?<Box size={16}/>:<CirclePlay size={16}/>}{a?a.title_kk:e.demo?"Виртуалды көрсетілім":"Интерактивті үлгі"} <b>·</b> {(e.actions||e.steps).length} қадам</small>
              <h2>{e.title}</h2><p>{e.goal}</p>
            </div>
          </a>
          <button className="qa-save" aria-pressed={pinned} aria-label={e.title+(pinned?" · сақталғаннан алып тастау":" · сақтау")} onClick={()=>bookmark(e.id)}><Bookmark size={18} fill={pinned?"currentColor":"none"}/></button>
        </article>;
      })}
    </div>
    {!items.length&&<div className="qa-none"><FlaskConical/><h2>{query?"Тәжірибе табылмады":tab===3?"Сақталған тәжірибе жоқ":"Әлі бірде-бір тәжірибе аяқталмады"}</h2>
      <button onClick={()=>{setTab(0);setQuery("");}}>Барлық тәжірибені көру</button></div>}
  </section>;
}
function Simulation({exp,finish}){
  const [step,setStep]=useState(0);
  const [auto,setAuto]=useState(false);
  const [scale,zoom]=useState(1);
  const [notice,say]=useState("");
  const [answer,setAnswer]=useState(null);
  const [drag,setDrag]=useState(null);
  const board=useRef(null), mark=useRef(null),pointer=useRef(null);
  const done=step===exp.actions.length;
  const active=exp.actions[step];
  const isQuiz=answer===exp.correct;
  function advance(i){
    if(done||auto)return;
    if(i!==step){say("Алдымен «"+active[0]+"» қадамын орындаңыз.");return;}
    say("");setStep(step+1);
    if(step+1===exp.actions.length)finish(exp.id);
  }
  function reset(){setAuto(false);setStep(0);zoom(1);say("");setAnswer(null);setDrag(null);pointer.current=null;}
  useEffect(()=>{
    if(!auto||done)return;
    const timer=setTimeout(()=>{
      if(step+1===exp.actions.length){finish(exp.id);setAuto(false);}
      setStep(step+1);
    },step===0?1100:4400);
    return ()=>clearTimeout(timer);
  },[auto,step,done,exp,finish]);
  function move(e){
    const p=pointer.current;
    if(!p||p.pointer!==e.pointerId)return;
    if(p.moved||Math.hypot(p.x-e.clientX,p.y-e.clientY)>7){
      e.currentTarget.dataset.moved="true";p.moved=true;setDrag({i:p.i,x:e.clientX,y:e.clientY});
    }
  }
  function release(e){
    const p=pointer.current;
    if(!p||p.pointer!==e.pointerId)return;
    setDrag(null);pointer.current=null;
    if(!p.moved)return;
    const b=board.current.getBoundingClientRect(),t=mark.current?.getBoundingClientRect();
    if(!t)return;
    const radius=Math.max(52,b.width*.135);
    if(Math.hypot(e.clientX-t.x-t.width/2,e.clientY-t.y-t.height/2)<=radius)advance(p.i);
    else say("Құралды дөңгелек белгіге апарып жіберіңіз.");
  }
  const dx=active?50-active[2]/7.2:0, dy=active?50-active[3]/4.4:0;
  return <div className="qa-sim">
    <div className="qa-left">
      <div className="qa-stage">
        <div className="qa-board" ref={board} style={{transform:`translate(${dx*(scale-1)}%,${dy*(scale-1)}%) scale(${scale})`}}>
          <ReactionScene id={exp.id} s={step}/>
          {active&&!auto&&<button ref={mark} aria-label={"Орындау · "+active[0]} className="qa-mark" style={{left:active[2]/7.2+"%",top:active[3]/4.4+"%",transform:"translate(-50%,-50%) scale("+1/scale+")"}} onClick={()=>advance(step)}><Crosshair size={23}/></button>}
        </div>
      </div>
      <div className="qa-controls">
        <button onClick={()=>{if(done)reset();say("");setAuto(!auto);}}>{auto?<Pause/>:<Play/>}{auto?"Кідірту":done?"Қайта көрсету":step?"Жалғастыру":"Көрсетілім"}</button>
        <button aria-label="Бастапқы күйге қайтару" onClick={reset}><RotateCcw/></button>
        <div/>
        <button aria-label="Кішірейту" disabled={scale===1} onClick={()=>zoom(scale-.25)}><ZoomOut/></button>
        <button aria-label="Нақты өлшем" onClick={()=>zoom(1)}>{scale*100}%</button>
        <button aria-label="Үлкейту" disabled={scale===2} onClick={()=>zoom(scale+.25)}><ZoomIn/></button>
      </div>
    </div>
    <aside>
      <div className="qa-progress"><strong>{done?"Нәтиже":"Қадам "+(step+1)+" / "+exp.actions.length}</strong>
        {exp.actions.map(([name],i)=><span key={name} className={step>i?"filled":step===i?"current":""}/>)}</div>
      <div aria-live="polite" className="qa-copy"><p>{notice||(!step?exp.goal:exp.actions[step-1][4])}</p></div>
      {!done?<><h3>{exp.demo?"Бақылау реті":"Құралдар мен әрекеттер"}</h3>
        <div className="qa-rack">{exp.actions.map(([name,type],i)=>{
          const Icon=icons[type];
          return <button key={name} disabled={i<step||auto} aria-current={i===step?"step":undefined}
            onPointerDown={e=>{
              if(exp.demo||!e.isPrimary||e.button!==0)return;
              delete e.currentTarget.dataset.moved;
              e.currentTarget.setPointerCapture(e.pointerId);
              pointer.current={pointer:e.pointerId,i,x:e.clientX,y:e.clientY};
            }}
            onPointerMove={move} onPointerUp={release} onPointerCancel={()=>{setDrag(null);pointer.current=null;}}
            onClick={e=>{if(!e.detail||exp.demo)advance(i);else if(!e.currentTarget.dataset.moved)advance(i);}}
          >{step>i?<Check/>:<Icon/>}{name}</button>;
        })}</div>
        <small>{exp.demo?"Кезеңді таңдап, өзгерісті бақылаңыз. Бұл қауіпті реакцияның виртуалды үлгісі.":auto?"Қадамдар автоматты түрде ауысады.":"Белсенді құралды нысанаға сүйреңіз немесе оны бір рет басыңыз."}</small>
      </>:<><p className="qa-result">{exp.result}</p><h3>{exp.question}</h3>
        <div className="qa-answers">{exp.options.map((o,i)=><button disabled={isQuiz} key={o} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{o}</button>)}</div>
        <p role="status">{answer===null?"":isQuiz?"Дұрыс жауап!":"Қайта ойланып көріңіз."}</p>
        <button className="qa-retry" onClick={reset}><RotateCcw size={17}/> Қайталау</button></>}
      {Object.hasOwn(presets,exp.id)&&<a className="qa-open-model" href={"#lab/free/"+exp.id}><Box size={18}/>3D үстелде ашу <ArrowUpRight size={16}/></a>}
      {drag&&<div className="qa-ghost" style={{left:drag.x,top:drag.y}}>{exp.actions[drag.i][0]}</div>}
    </aside>
  </div>;
}
// Restore the last catalogue view on return from the bench, without persisting a stale search on reload.
let catalogView={query:"",tab:0,scroll:0};
export default function LabPage({sub,param,...props}){
  const [query,setQuery]=useState(catalogView.query),[tab,setTab]=useState(catalogView.tab);
  useEffect(()=>{
    if(sub)return;
    const frame=requestAnimationFrame(()=>window.scrollTo(0,catalogView.scroll));
    const remember=()=>{if(location.hash==="#lab")catalogView.scroll=window.scrollY;};
    window.addEventListener("scroll",remember);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",remember);};
  },[sub]);
  useEffect(()=>{catalogView.query=query;catalogView.tab=tab;},[query,tab]);
  const [saved,setSaved]=useList("qazchem.bookmark.v1");
  const [finished,setFinished]=useList("qazchem.visual.v1");
  const exp=sub==="experiment"&&all.find(e=>e.id===param);
  if(sub&&sub!=="experiment")return <Bench key={sub} {...props} presetId={sub==="free"&&Object.hasOwn(presets,param)?presets[param]:null}/>;
  if(!exp)return <Catalogue {...{saved,finished,query,setQuery,tab,setTab}} bookmark={id=>setSaved(saved.includes(id)?saved.filter(x=>x!==id):[...saved,id])}/>;
  const next=all[(all.indexOf(exp)+1)%all.length];
  return <section className="qa-work" key={exp.id}>
    <div className="qa-nav"><a href="#lab"><ArrowLeft size={18}/>Каталог</a><h1>{exp.title}</h1>
      <a href={"#lab/experiment/"+next.id}>Келесі <ArrowLeft size={18} style={{transform:"rotate(180deg)"}}/></a></div>
    {exp.apparatus?<Bench {...props} focusTrial={exp}/>:<>
      <div className="qa-formula">{exp.eq}</div>
      <Simulation exp={exp} finish={id=>{if(!finished.includes(id))setFinished([...finished,id]);}}/>
    </>}
  </section>;
}
