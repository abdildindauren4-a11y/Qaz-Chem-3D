import React,{useState} from 'react';
import {Pause,Play,RotateCcw,Focus} from 'lucide-react';
import {watch} from '../../data/lab/watch.js';

export default function ProcessDock({exp,state,call,launch}){
 const [speed,setSpeed]=useState(1);
 const snap=state.snap, apparatus=!!exp.apparatus;
 const total=(exp.actions||exp.steps).length;
 const index=apparatus?snap?.stepIdx??0:state.step;
 const done=apparatus?snap?.done:index===total;
 const active=apparatus?!!snap&&!done:state.busy||state.autoplay;
 const paused=apparatus?snap?.paused:state.paused;
 const progress=done?1:(index+(apparatus?snap?.stepProgress||0:state.fraction||0))/total;
 const replay=()=>call("reset");
 const action=()=>{
   if(done)return replay();
   if(apparatus){
     if(!snap)launch.current?.();
     else call('command',paused?'resume':'pause',exp);
   }else if(active)call('pause');
   else call('run',index);
 };
 const main=done?'Қайта бастау':paused?'Жалғастыру':active?'Кідірту':apparatus?'Бастау':index?'Келесі қадам':'Бастау';
 const Icon=done?RotateCcw:active&&!paused?Pause:Play;
 const desc=done?(exp.actions?.at(-1)[2]||watch[exp.id]):apparatus?(snap?.waiting||snap?.doType==='hold'||snap?.doType==='shake'?snap.hint:snap?.stepText)||watch[exp.id]:state.busy?exp.actions[index][2]:index?exp.actions[index-1][2]:watch[exp.id];
 return <section className="process-dock" aria-label="Процесті бақылау">
   <div className="process-line"><b>{done?"Қорытынды":(index+1)+" / "+total+"  ·  "+(paused?"Кідіріс":apparatus?snap?.waiting?"Сіздің әрекетіңіз":"Бақылау":exp.actions[index][0])}</b>
     {snap?.readings?.length>0&&<span>{snap.readings.slice(0,2).map(row=>row.join(" ")).join(" · ")}</span>}
   </div>
   <div className="process-meter"><i style={{width:100*progress+'%'}}/></div>
   <div className="process-info" aria-live={apparatus?"off":"polite"} key={index}>{desc}</div>
   <div className="process-row">
    <button className="process-go" onClick={action}><Icon/>{main}</button>
    <select value={speed} aria-label="Көрсетілім жылдамдығы" onChange={e=>{setSpeed(+e.target.value);call('speed',+e.target.value)}}>
     {[.25,.5,1,1.5].map(n=><option key={n} value={n}>{n}×</option>)}
    </select>
    {exp.kind&&<button aria-label="Стақанды жақыннан көрсету" title="Стақанды жақыннан көрсету" onClick={()=>call('detail')}><Focus/><span>Стақан</span></button>}
    {!apparatus&&!state.busy&&!state.autoplay&&index>0&&<button onClick={()=>call('repeat',index-1)} title="Соңғы қадамды қайталау" aria-label="Соңғы қадамды қайталау"><RotateCcw/></button>}
   </div>
 </section>
}
