const Studio=lazy(()=>import("./studio/Studio.jsx"));
const Quarter=lazy(()=>import("./q3/Quarter.jsx"));
const Live = lazy(()=>import("./pages/Live.jsx"));
import React, {Suspense, lazy, useEffect, useRef, useState} from "react";
import {Atom, BookOpen, Calculator, FlaskConical, Gamepad2, Home, Menu, Moon, Search, Sun, Table2, X} from "lucide-react";
import PlatformOverviewPage from "./pages/PlatformOverviewPage.jsx";
import AppErrorBoundary from "./components/common/AppErrorBoundary.jsx";
import {loadProgressState, playSoundEffect, saveProgressState} from "./engines/gameSoundEngine.js";
import {sections} from "./sections.jsx";
import "./styles/study.css";

const Find = lazy(() => import("./components/StudySearch.jsx"));
const links = [
  ["overview","Басты бет",Home], ["lab","Зертхана",FlaskConical],
  ["molecules","Молекулалар",Atom], ["periodic","Кесте",Table2],
  ["curriculum","Сабақтар",BookOpen], ["games","Ойындар",Gamepad2],
  ["reference","Есептер",Calculator],
];
const readRoute = () => location.hash.slice(1) || "overview";
function readTheme(){
  try { return localStorage.getItem("qazchem.theme")==="dark"?"dark":"light"; }
  catch {return "light";}
}

export default function App(){
  const [path,setPath] = useState(readRoute);
  const [theme,setTheme] = useState(readTheme);
  const [progress,setProgress] = useState(loadProgressState);
  const [layer,setLayer] = useState("");
  const trigger = useRef(null);
  const header = useRef(null);
  const [name, sub="", param=""] = path.split("/");
  const item = links.find(([id]) => id===name) || links[0];
  const route = item[0];
  const Section = sections[route==="lab" && sub==="room"?"room":route];
  const immersive = route==="lab" || route==="molecules";
  const dark=theme==="dark";

  useEffect(()=>{
    document.getElementById("boot")?.remove();
    window.__qazchemStarted=true;
    const change = () => {setPath(readRoute()); setLayer(""); window.scrollTo(0,0);};
    const key = e => {
      if(e.key==="Escape"){setLayer("");trigger.current?.focus();}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
        e.preventDefault();trigger.current=document.activeElement;setLayer("search");
      }
    };
    const outside = e => {if(!header.current?.contains(e.target))setLayer(v=>v==="nav"?"":v);};
    window.addEventListener("hashchange",change);
    window.addEventListener("keydown",key);
    document.addEventListener("pointerdown",outside);
    return ()=>{
      window.removeEventListener("hashchange",change);
      window.removeEventListener("keydown",key);
      document.removeEventListener("pointerdown",outside);
    };
  },[]);
  useEffect(()=>{document.title=item[1]+" · QazChem 3D";},[item]);
  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    try {localStorage.setItem("qazchem.theme",theme);}catch{/* private mode */}
  },[theme]);
  useEffect(()=>saveProgressState(progress),[progress]);
  function go(to) {
    setLayer("");
    if(to===path)window.scrollTo(0,0);
    else location.hash=to;
  }
  function finish(id){
    if(progress.completedLessons.includes(id))return;
    playSoundEffect("correct",false);
    setProgress(p=>p.completedLessons.includes(id)?p:{...p,xp:p.xp+50,completedLessons:[...p.completedLessons,id]});
  }
  const args={
    lab: sub==="room"?{initialProtocolId:param,onSwitchToWorkbench:()=>go("lab")}:
      {sub,param,initialStudioMode:sub==="beaker"?"beaker":"nobook",onSwitchToFullRoom:()=>go("lab/room")},
    molecules:{initialId:sub},
    periodic:{initialNumber:Number(sub)},
    curriculum:{
      initialGrade:/^(7|8|9|10|11)$/.test(sub)?sub:"7",initialLesson:param,
      initialTab:sub==="quiz"?"unt_quiz":"curriculum", completedLessons:progress.completedLessons,
      onToggleCompleteLesson:finish, onOpenLabProtocol:id=>go("lab/room/"+(id||"")),
      onOpenLessonGame:id=>go("games/"+(id||""))
    },
    games:{initialLessonId:sub,onEarnXp:pts=>setProgress(p=>({...p,xp:p.xp+pts,gamesPlayed:p.gamesPlayed+1}))},
  };
  function open(e,next){
    trigger.current=e.currentTarget;
    setLayer(layer===next?"":next);
  }
  if(name==="lab" && (!sub||sub==="studio"))return <Suspense fallback={<p>QazChem…</p>}><Studio id={param||"48"}/></Suspense>;
  if(name==="q3")return <Suspense fallback={<p>Жүктелуде…</p>}><Quarter id={sub}/></Suspense>;
  if(name==="live")return <Suspense fallback={<p>Жүктелуде…</p>}><Live key={sub} code={sub}/></Suspense>;
  return <div className="study-shell">
    <header className="study-top" ref={header}>
      <div className="study-width top-line">
        <a className="study-brand" href="#overview" onClick={()=>setLayer("")}>
          <img src="/qaz.svg" alt="" width="42" height="42"/>QazChem<em>3D</em>
        </a>
        <nav id="main-nav" className={layer==="nav"?"expanded":""} aria-label="Негізгі бөлімдер">
          {links.map(([id,text,Icon])=><a key={id} href={"#"+id} aria-current={route===id?"page":undefined}
            onClick={()=>setLayer("")}><Icon size={19}/>{text}</a>)}
        </nav>
        <div className="quick-actions">
          <button aria-label="Іздеу" title="Іздеу (Ctrl + K)" onClick={e=>open(e,"search")}><Search size={21}/></button>
          <button aria-label={dark?"Күндізгі режим":"Түнгі режим"} onClick={()=>setTheme(dark?"light":"dark")}>{dark?<Sun size={21}/>:<Moon size={21}/>}</button>
          <button aria-controls="main-nav" aria-expanded={layer==="nav"} aria-label="Мәзір" onClick={e=>open(e,"nav")}>{layer==="nav"?<X/>:<Menu/>}</button>
        </div>
      </div>
    </header>
    {layer==="search"&&<AppErrorBoundary><Suspense fallback={<div className="study-busy" role="status">Іздеу жүктелуде…</div>}>
      <Find links={links} go={go} close={()=>{setLayer("");trigger.current?.focus();}}/>
    </Suspense></AppErrorBoundary>}
    <main className={"page-container study-"+route+(immersive?" is-immersive":"")}>
      <AppErrorBoundary key={path}>
        <Suspense fallback={<div className="study-busy" role="status">{item[1]} жүктелуде…</div>}>
          {Section?<Section {...args[route]}/>:<PlatformOverviewPage progress={progress}/>}
        </Suspense>
      </AppErrorBoundary>
    </main>
  </div>;
}
