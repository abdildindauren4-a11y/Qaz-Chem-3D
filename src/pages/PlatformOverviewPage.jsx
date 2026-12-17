import React from "react";
import {ArrowRight, ArrowUpRight, FlaskConical, Box, Trophy, CheckCircle2} from "lucide-react";
import {lastVisit,experiments} from "../data/lab/studyIndex.js";
import MoleculeSpotlight from "../components/MoleculeSpotlight.jsx";

const tools=[
  ["table","periodic","Периодтық кесте","118 элементтің қасиеттері"],
  ["books","curriculum","Сабақтар","7–11-сынып бағдарламасы"],
  ["game","games","Ойындар","Сыныппен бірге ойна"],
  ["calc","reference","Есептер","Калькуляторлар мен кестелер"]
];
const grades = [
  [7, "Қоспалар мен ерітінділер"],
  [8, "Химиялық байланыс және кристалдық тор"],
  [9, "Иондар және сапалық талдау"],
  [10, "Атомдық орбитальдар"],
  [11, "Органикалық химия және биомолекулалар"],
];
export default function PlatformOverviewPage({progress}){
  const recent=lastVisit();
  return <div className="study-width dashboard">
    <section className="welcome">
      <div className="welcome-text">
        <h1>Химияны<br/><span>3D-де</span> зертте</h1>
        <p>Ерітінділерді араластыр, реакцияны бақыла және нәтижені тәжірибе журналына жаз.</p>
        <div className="welcome-actions">
          <a href="#lab/free"><FlaskConical size={20}/>Еркін зертхана</a>
          <a href="#lab"><Box size={20}/>Каталог · {experiments.length}</a>
        </div>
      </div>
      <MoleculeSpotlight/>
    </section>
    <section aria-labelledby="experiments-title">
      <div className="dashboard-line"><h2 id="experiments-title">3D тәжірибелер</h2>
        <a href="#lab">Барлық тәжірибе <ArrowRight size={18}/></a>
      </div>
      <div className="study-picks">{[
        ["lab/free/ph","Индикатор және pH","Еркін зертхана",1],
        ["lab/experiment/copper","Көк тұнбаның түзілуі","Қадаммен орындау",0],
        ["lab/experiment/flame","Жалынның түсі","Қадаммен орындау",2]
      ].map(([route,title,detail,i])=><a href={"#"+route} key={route}>
        <span style={{backgroundPosition:i*50+"% 0%"}}/><div><small>{detail}</small><h3>{title}</h3></div>
        <ArrowUpRight size={18}/></a>)}</div>
      {recent&&<a className="study-last" href={"#"+recent[0]}><FlaskConical size={18}/>Соңғы жұмыс · {recent[1]}<ArrowRight size={18}/></a>}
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
      <div className="grade-links">{grades.map(([grade, topic]) =>
        <a key={grade} href={`#curriculum/${grade}`}>
          <img src={`/study/grade-${grade}.webp`} alt="" width="764" height="338" />
          <b>{grade}-сынып<ArrowRight size={17} aria-hidden="true" /></b>
          <p>{topic}</p>
        </a>
      )}</div>
    </section>
    <footer className="study-foot"><b>QazChem 3D</b><a href="#lab/room">Зертхана залы</a><a href="#lab/beaker">BEAKER 3D</a></footer>
  </div>;
}
