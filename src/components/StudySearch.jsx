import React, {useEffect, useRef, useState} from "react";
import {Search, X, ArrowUpRight} from "lucide-react";
import {ELEMENTS_118} from "../data/elementsEncyclopedia118.js";
import {MOLECULES_3D_CATALOG} from "../data/moleculesAndCrystalsData.js";
import {EXTRA_ORGANIC_MOLECULES} from "../data/organicStudyFetchMolecules.js";
import {FULL_LESSONS_7_TO_11} from "../data/fullCurriculum7to11AndGames.js";

import {searchRows} from "../data/lab/studyIndex.js";
const clean = s => String(s).toLowerCase().replace(/[₀-₉]/g,c=>String(c.charCodeAt(0)-8320)).replace(/\s+/g," ").trim();
const catalog = [
  ...searchRows,
  ...ELEMENTS_118.map(e=>["periodic/"+e.number,e.name_kk,"Элемент · "+e.symbol,[e.symbol,e.name_en,e.name_ru]]),
  ...[...new Map([...MOLECULES_3D_CATALOG,...EXTRA_ORGANIC_MOLECULES].map(m=>[m.id,m])).values()]
    .map(m=>["molecules/"+m.id,m.name_kk,"3D · "+m.formula,[m.formula,m.iupac_en]]),
  ...FULL_LESSONS_7_TO_11.map(l=>["curriculum/"+l.grade+"/"+l.id,l.title_kk,l.grade+"-сынып",[l.grade+" сынып"]])
];
export default function StudySearch({links,go,close}){
  const [value,setValue]=useState("");
  const [active,setActive]=useState(0);
  const panel=useRef(null);
  const term=clean(value);
  const shortcuts=[...links.slice(1).map(([id,title])=>[id,title,"Бөлім",[]]),
    ["curriculum/quiz","ҰБТ және олимпиада","Тест",[]],["lab/room","Зертхана залы","3D",[]],
    ["lab/free","Еркін зертхана","3D",["араластыру"]],["lab/classic","Конструктор","3D",[]],["lab/beaker","BEAKER 3D","3D",[]]];
  const matches = !term ? shortcuts : [...shortcuts,...catalog].map(row=>{
    const fields=[row[1],...row[3]].filter(Boolean).map(clean);
    const score=fields.includes(term)?3:fields.some(f=>f.startsWith(term))?2:fields.some(f=>f.includes(term))?1:0;
    return {row,score};
  }).filter(r=>r.score).sort((a,b)=>b.score-a.score).map(r=>r.row);
  useEffect(()=>{
    const prev=document.body.style.overflow;
    document.body.style.overflow="hidden";
    panel.current.querySelector("input").focus();
    return ()=>{document.body.style.overflow=prev;};
  },[]);
  function keys(e){
    if(e.key==="Tab"){
      const buttons=panel.current.querySelectorAll("button");
      if(e.shiftKey && e.target.tagName==="INPUT"){e.preventDefault();buttons[buttons.length-1]?.focus();}
      else if(!e.shiftKey && e.target===buttons[buttons.length-1]){e.preventDefault();panel.current.querySelector("input").focus();}
    }
    if(e.target.tagName!=="INPUT"||!matches.length)return;
    if(e.key==="Enter")go(matches[active][0]);
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      e.preventDefault();
      const i=(active+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length;
      setActive(i);
      document.getElementById("match-"+i)?.scrollIntoView({block:"nearest"});
    }
  }
  return <div className="find-back" onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div className="find" role="dialog" aria-modal="true" aria-label="Сайттан іздеу" ref={panel} onKeyDown={keys}>
      <div className="find-field"><Search size={22}/>
        <input aria-label="Іздеу" placeholder="Тәжірибе, элемент, формула немесе сабақ" value={value}
          onChange={e=>{setActive(0);setValue(e.target.value);panel.current.querySelector(".matches").scrollTop=0;}}/>
        <button onClick={close} aria-label="Жабу"><X/></button>
      </div>
      <div className="matches">
        <p role="status">{term?(matches.length?"Табылды · "+matches.length:"Ештеңе табылмады. «Темір» немесе «H2O» деп іздеп көріңіз."):"Жылдам өту"}</p>
        {matches.map(([id,label,kind],i)=><button key={id} id={"match-"+i} className={i===active?"chosen":""}
          onClick={()=>go(id)}><span>{label}</span><small>{kind}</small><ArrowUpRight size={16}/></button>)}
      </div>
    </div>
  </div>
}
