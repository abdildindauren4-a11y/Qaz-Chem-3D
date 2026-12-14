import {APPARATUS_EXPERIMENTS,APPARATUS_LIST} from "./apparatusExperiments.js";
import {visualTrials} from "./visualTrials.js";
import {systems,stock} from "../../engines/aqueous.js";

export const materials=Object.fromEntries(APPARATUS_LIST.map(a=>[a.id,a]));
export const experiments=[...visualTrials,...APPARATUS_EXPERIMENTS];
const groups=[
  ["Тұнба және иондар",/^(copper|iron|carbonate|magnesium|complex|buch_|cent_)/],
  ["Ерітінділер және pH",/^(ph|pink|acid|dilute|diffusion|starch|bal_|uv_)/],
  ["Қоспаларды бөлу",/^(oil|sep_|rota_|sox_|liebig_)/],
  ["Газдар және электр тогы",/^(soda|fuel|ethene|kipp_|hoff_)/],
  ["Энергия және зат қасиеттері",/^(flame|nail|thermite|mortar_|dewar_|cal_)/],
];
export const topics=groups.map(([label,re])=>[label,experiments.filter(x=>re.test(x.id))]);
export const modes=Object.fromEntries(systems.map(s=>[s.id,s]));
export function keywords(e){
  const s=modes[e.id];
  return [e.title,e.goal,e.eq,materials[e.apparatus]?.title_kk,...(e.actions||[]).map(a=>a[0]),
    ...(s?[...stock[s.a],...stock[s.b],s.title]:[])].filter(Boolean);
}
export const searchRows=[
 ...systems.map(s=>["lab/free/"+s.id,s.title,"Еркін зертхана",[s.eq,...stock[s.a],...stock[s.b]]]),
 ...experiments.map(e=>["lab/experiment/"+e.id,e.title,"3D тәжірибе",keywords(e)])
];
export function lastVisit(){
  try{
    const id=localStorage.getItem("qazchem.lastLab");
    return searchRows.find(row=>row[0]===id);
  }catch{return null}
}
