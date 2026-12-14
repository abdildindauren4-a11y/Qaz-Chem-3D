import React,{useEffect,useRef,useState} from "react";
import {ArrowLeft,ArrowRight,ChevronDown,Download,Focus,Undo2,RotateCcw,FlaskConical,NotebookText,Plus,Minus,Trash2,Move,Maximize,Minimize} from "lucide-react";
import {systems,stock,letters,capacity,initial,combine,empty,reading,concentration} from "../../engines/aqueous.js";
import {mountSolution} from "../three/solutionScene.js";
import "../../styles/solutions.css";

const fmt=n=>Number(n.toFixed(3)).toLocaleString("kk-KZ");
const key=s=>"qazchem.solutions.2."+s.id;
const start=s=>({cups:initial(s),log:[]});
function load(s){
  try{
    const v=JSON.parse(localStorage.getItem(key(s)));
    if(v?.cups?.length===3&&Array.isArray(v.log)&&v.cups.every(c=>Object.keys(empty()).every(k=>Number.isFinite(c[k])&&c[k]>=0)&&c.ml<=capacity))return v;
  }catch{/* offline session */}
  return start(s);
}
function exportLog(s,log){
  const file=new Blob(["\ufeff",["№;Әрекет;Нәтиже;Теңдеу",...log.map((r,i)=>[i+1,r.action,r.result,s.eq].map(t=>'"'+String(t).replace(/"/g,'""')+'"').join(";"))].join("\r\n")],{type:"text/csv;charset=utf-8"});
  const link=document.createElement("a");link.download="QazChem-"+s.id+".csv";link.href=URL.createObjectURL(file);
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
function IconButton({title,run,children,disabled}){
  return <button type="button" title={title} aria-label={title} disabled={disabled} onClick={run}>{children}</button>
}
export default function SolutionLab({id}){
  const s=systems.find(x=>x.id===id)||systems[0];
  const [data,set]=useState(()=>load(s)),[focus,pick]=useState(0),[amount,dose]=useState(50);
  const [history,track]=useState([]),[busy,lock]=useState(false),[tab,show]=useState("mix"),[notice,tell]=useState("");
  const [error,fail]=useState(false),[attempt,retry]=useState(0),[large,expand]=useState(false);
  const host=useRef(null),scene=useRef(null),action=useRef(null);
  const {cups,log}=data;
  function commit(next,row){
    track(h=>[...h.slice(-29),{data,focus}]);
    set({cups:next,log:[...log.slice(-199),row]});tell("");
  }
  function transfer(from,to){
    if(busy)return;
    try{
      const {cups:next,made}=combine(s,cups,from,to,amount);
      const src=letters[from]||stock[from][0],r=reading(s,next[to]);
      const result=[next[to].ml+" мл",made?s.name+" +"+fmt(made)+" ммоль":"",r.ph!=null?"pH "+fmt(r.ph):"",s.id==="dilute"?fmt(next[to].x/next[to].ml*1000)+" мМ":""].filter(Boolean).join(" · ");
      if(!scene.current)return;
      const ok=scene.current.animate(next,from,to,made,()=>{
        commit(next,{action:src+" → "+letters[to]+" · "+amount+" мл",result});
        pick(to);lock(false);
      });
      if(ok){lock(true);tell("")}
    }catch(e){tell(e.message)}
  }
  useEffect(()=>{action.current=transfer});
  useEffect(()=>{
    try{localStorage.setItem(key(s),JSON.stringify(data))}catch{queueMicrotask(()=>tell("Сақтау қолжетімсіз. Журналды жүктеп ал."))}
  },[data,s]);
  useEffect(()=>{
    try{
      const instance=mountSolution(host.current,{focus:i=>{pick(i);tell("")},transfer:(...a)=>action.current(...a),lost:()=>{fail(true);lock(false)}});
      scene.current=instance;
      return ()=>{instance.destroy();scene.current=null};
    }catch{queueMicrotask(()=>fail(true))}
  },[attempt]);
  useEffect(()=>{scene.current?.render({s,cups,focus})},[cups,focus,s,attempt]);
  useEffect(()=>{
    const escape=e=>{if(e.key==="Escape")expand(false)};
    window.addEventListener("keydown",escape);return ()=>window.removeEventListener("keydown",escape);
  },[]);
  function undo(){if(history.length){const previous=history[history.length-1];set(previous.data);pick(previous.focus);track(history.slice(0,-1));tell("")}}
  function reset(){
    track(h=>[...h.slice(-29),{data,focus}]);set(start(s));pick(0);dose(50);tell("");scene.current?.reset();
  }
  const active=cups[focus],read=reading(s,active);
  const last=log[log.length-1],details=read.ph!=null?"pH "+fmt(read.ph):active.solid?fmt(active.solid)+" ммоль "+s.name:active.ml&&active.x+active.y>0?fmt((active.x+active.y)/active.ml*1000)+" ммоль/л":"";
  return <section className={"sol"+(large?" sol-big":"")}>
    <div className="sol-top">
      <a href="#lab"><ArrowLeft/>Каталог</a><h1>Еркін зертхана</h1>
      <label className="sol-choice"><FlaskConical/><select aria-label="Тәжірибе" value={s.id} disabled={busy} onChange={e=>location.hash="lab/free/"+e.target.value}>
        {systems.map(o=><option key={o.id} value={o.id}>{o.title}</option>)}</select><ChevronDown/></label>
    </div>
    <div className="sol-grid">
      <div className="sol-left">
        <div className="sol-view">
          <div ref={host} className="sol-host"/>
          <div className="sol-eq">{s.eq}</div>
          <div className="sol-viewtools">
            <IconButton title={large?"Кішірейту":"Толық экран"} run={()=>expand(!large)}>{large?<Minimize/>:<Maximize/>}</IconButton>
            <IconButton title="Жақындату" disabled={busy} run={()=>scene.current?.zoom(.81)}><Plus/></IconButton>
            <IconButton title="Алыстату" disabled={busy} run={()=>scene.current?.zoom(1.22)}><Minus/></IconButton>
            <IconButton title="Камераны қайтару" disabled={busy} run={()=>scene.current?.home()}><Focus/></IconButton>
          </div>
          {error?<div className="sol-error">WebGL 2 іске қосылмады.<button onClick={()=>{fail(false);retry(attempt+1)}}>Қайта ашу</button></div>:
          <div role="status" className="sol-status"><Move/>{notice||(busy?"Құйылып жатыр…":last?last.action+" · "+last.result:"Құю үшін стақанды екіншісіне сүйре")}</div>}
        </div>
        <div className="sol-cups">{cups.map((c,i)=>{
          const d=reading(s,c);
          return <button key={i} aria-pressed={i===focus} disabled={busy} onClick={()=>{pick(i);tell("")}}>
            <b style={{"--fluid":d.color,"--level":(c.ml/capacity*100)+"%"}}>{letters[i]}</b>
            <span>{d.label}<small>{c.ml} мл{d.ph!=null?" · pH "+fmt(d.ph):c.solid?" · ↓":""}</small></span>
          </button>})}</div>
      </div>
      <aside>
        <div className="sol-tabs"><button aria-pressed={tab==="mix"} onClick={()=>show("mix")}><FlaskConical/>Тәжірибе</button>
          <button aria-pressed={tab==="log"} onClick={()=>show("log")}><NotebookText/>Журнал · {log.length}</button></div>
        {tab==="mix"?<div className="sol-panel">
          <p>{s.tip} {s.indicator==="universal"?"Түс әмбебап индикаторға сәйкес.":""}</p>
          <div className="sol-row"><strong>{letters[focus]} · {read.label}</strong><span>{details}</span>
            <IconButton title="Стақанды босату" disabled={busy||(!active.ml&&!active.solid)} run={()=>{
              const next=cups.slice();next[focus]=empty();commit(next,{action:letters[focus]+" босатылды",result:"0 мл"});
            }}><Trash2/></IconButton></div>
          <label htmlFor="volume" className="sol-row">Құю көлемі <strong>{amount} мл</strong></label>
          <input id="volume" aria-label="Құю көлемі" type="range" disabled={busy} min="5" max="150" step="5" value={amount} onChange={e=>{dose(+e.target.value);tell("")}}/>
          <div className="sol-doses">{[5,10,25,50,100].map(n=><button key={n} disabled={busy} aria-pressed={amount===n} onClick={()=>{dose(n);tell("")}}>{n}</button>)}</div>
          <div className="sol-transfer">{letters.map((l,i)=>i!==focus&&<button key={i} disabled={busy||error||!active.ml} onClick={()=>transfer(focus,i)}>{letters[focus]} <ArrowRight/> {l} құю</button>)}</div>
          <strong>{letters[focus]} стақанына қосу</strong>
          <div className="sol-stock">{[...new Set([s.a,s.b,"water"])].map(k=><button key={k} disabled={busy||error} onClick={()=>transfer(k,focus)}>
            <span style={{background:stock[k][2]}}/><div>{stock[k][0]} <small>{concentration(k)?fmt(concentration(k))+" M":""}</small><small>{stock[k][1]}</small></div><Plus/></button>)}</div>
          <small>25 °C · Жеңілдетілген оқу моделі. Қосылатын ерітінділер осы тәжірибеге сай таңдалған. Құйғанда тұнба стақанда қалады.</small>
        </div>:<div className="sol-panel">
          <strong>{s.title}</strong><p>Осы тәжірибенің соңғы 200 әрекеті браузерде сақталады.</p>
          <button className="sol-download" disabled={!log.length} onClick={()=>exportLog(s,log)}><Download/>CSV жүктеу</button>
          {!log.length&&<p>Алғашқы өлшеу үшін ерітінді құй.</p>}
          {[...log].reverse().map((r,i)=><div className="sol-entry" key={log.length-i}><strong>{log.length-i}. {r.action}</strong><small>{r.result}</small></div>)}
        </div>}
        <div className="sol-footer"><button disabled={busy||!history.length} onClick={undo}><Undo2/>Болдырмау</button><button disabled={busy} onClick={reset}><RotateCcw/>Қайта бастау</button></div>
      </aside>
    </div>
  </section>
}
