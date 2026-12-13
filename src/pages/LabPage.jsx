import React,{lazy,useState,useEffect,useSyncExternalStore} from "react";
import {ArrowLeft, ArrowUpRight, Bookmark, Box, Check, FlaskConical, Search, X} from 'lucide-react';
import {APPARATUS_EXPERIMENTS,APPARATUS_LIST} from "../data/lab/apparatusExperiments.js";
import {journalStore} from "../data/lab/apparatusJournal.js";
import {visualTrials} from "../data/lab/visualTrials.js";
const ExperimentBench=lazy(()=>import("../components/lab/ExperimentBench.jsx"));
import "../styles/labGallery.css";

const Bench=lazy(()=>import("../components/three/InteractiveWorkbench3D.jsx"));
const apparatus=Object.fromEntries(APPARATUS_LIST.map(a=>[a.id,a]));
const presets={fuel:"exp_fuel_cell",thermite:"exp_thermite"};
const all=[...visualTrials,...APPARATUS_EXPERIMENTS];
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
  const tabs=[["Барлығы",all],["Реакциялар мен құбылыстар",visualTrials],["Аспаппен жұмыс",APPARATUS_EXPERIMENTS],["Сақталған",all.filter(x=>saved.includes(x.id))],["Аяқталған",all.filter(x=>complete.has(x.id))]];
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
              {a?<img loading="lazy" src={"/illustrations/apparatus/"+a.glb+".webp"} alt={a.title_kk}/>:<div className="bx-shot" style={{backgroundPosition:(visualTrials.indexOf(e)%3)*50+"% "+Math.floor(visualTrials.indexOf(e)/3)*20+"%"}}/>}
              {complete.has(e.id)&&<span><Check size={15}/>Аяқталды</span>}
            </div>
            <div className="qa-caption">
              <small><Box size={16}/>{a?a.title_kk:e.demo?"3D көрсетілім":"3D тәжірибе"} <b>·</b> {(e.actions||e.steps).length} қадам</small>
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
    <ExperimentBench exp={exp} finish={id=>{if(!finished.includes(id))setFinished([...finished,id]);}}/>
  </section>;
}
