import React from "react";
import {ArrowRight, ArrowUpRight, FlaskConical, Box, Trophy, CheckCircle2} from "lucide-react";
import MoleculeSpotlight from "../components/MoleculeSpotlight.jsx";

const tools=[
  ["table","periodic","Периодтық кесте","118 элементтің қасиеттері"],
  ["books","curriculum","Сабақтар","7–11-сынып бағдарламасы"],
  ["game","games","Ойындар","Сыныппен бірге ойна"],
  ["calc","reference","Есептер","Калькуляторлар мен кестелер"]
];
const grades=["Заттар мен қоспалар","Атом және байланыс","Химиялық реакциялар","Термодинамика","Органикалық химия"];
export default function PlatformOverviewPage({progress}){
  return <div className="study-width dashboard">
    <section className="welcome">
      <div className="welcome-text">
        <h1>Химияны<br/><span>3D-де</span> зертте</h1>
        <p>Молекулаларды айналдырып қара, тәжірибе жаса және химиялық реакцияларды өз көзіңмен көр.</p>
        <div className="welcome-actions">
          <a href="#lab"><FlaskConical size={20}/>Зертханаға кіру</a>
          <a href="#molecules"><Box size={20}/>Молекулалар</a>
        </div>
      </div>
      <MoleculeSpotlight/>
    </section>
    <section aria-labelledby="tools-title">
      <div className="dashboard-line"><h2 id="tools-title">Оқу құралдары</h2>
        <a href="#curriculum/quiz"><Trophy size={17}/>ҰБТ-ға дайындық<ArrowRight size={17}/></a>
      </div>
      <div className="tools-grid">{tools.map(([image,to,name,caption])=>
        <a href={"#"+to} key={to} className={"tool-link tool-"+image}>
          <img src={"/study/"+image+".webp"} alt="" width="132" height="116"/>
          <ArrowUpRight className="tool-arrow" size={20}/>
          <h3>{name}</h3><p>{caption}</p>
        </a>
      )}</div>
    </section>
    <section aria-labelledby="grades-title">
      <div className="dashboard-line"><h2 id="grades-title">Сыныбыңды таңда</h2>
        {progress.completedLessons.length>0&&<span><CheckCircle2 size={17}/>Аяқталған сабақтар · {progress.completedLessons.length}</span>}
      </div>
      <div className="grade-links">{grades.map((g,i)=>
        <a key={g} href={"#curriculum/"+(i+7)}><b>{i+7}-сынып</b><ArrowRight size={17}/><p>{g}</p></a>
      )}</div>
    </section>
    <footer className="study-foot"><b>QazChem 3D</b><a href="#lab/room">Зертхана залы</a><a href="#lab/beaker">BEAKER 3D</a></footer>
  </div>;
}
