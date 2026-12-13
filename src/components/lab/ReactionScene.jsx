import React, {useId} from "react";

const series=(n,draw)=>Array.from({length:n},(_,i)=>draw(i));
function Materials({uid}){
  const palette={
    alloy:["#455568","#e1ebff","#fff","#8a98ac","#445167","#a8b8c9"],
    edge:["#4e5d74","#bdcddd","#344158","#1a2230"],
    glass:["#e4f5ff95","#ffffff35","#bedfff10","#a9ddff09","#efffff20","#fff9"],
    white:["#939eac","#fdfef9","#fff","#d2d7d8","#898fa0"],
    spirit:["#b0cbe893","#d7f4ff99","#87b8dfa8","#6283acaa","#e4ffff99"],
    wire:["#883227","#ff8a74","#f25642","#982712"],
    brass:["#916228","#ffffb5","#d99c4b","#90663a"],
    heat:["#ffe168","#ffffe0","#ff9d00","#d44709","#fff1ab"],
  };
  return <defs>
    {Object.entries(palette).map(([name,list])=><linearGradient id={uid+name} key={name}>
      {list.map((c,i)=><stop key={i} offset={i/(list.length-1)} stopColor={c}/>)}
    </linearGradient>)}

    <radialGradient id={uid+"glow"}>
      <stop stopColor="#fff"/><stop offset=".25" stopColor="#fffec9"/><stop offset=".53" stopColor="#ff9d18" stopOpacity=".65"/><stop offset="1" stopColor="#fa5100" stopOpacity="0"/>
    </radialGradient>
    <radialGradient id={uid+"shade"}><stop stopOpacity=".6"/><stop offset="1" stopOpacity="0"/></radialGradient>
  </defs>;
}
const label=(x,y,t,sz=19)=><text x={x} y={y} textAnchor="middle" fill="#f1f6ff" fontSize={sz} fontWeight="500">{t}</text>;
function Bench({m,x=0,y=0,w=410}){
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cx={w/2} cy="403" rx={w*.7} ry="23" fill={m.shade}/>
    <path d={`M0 393 l24 -26 h${w-48} l24 26v8H0Z`} fill={m.edge} stroke="#abb8c9"/>
    <rect y="392" width={w} height="8" fill="#1e2c3a" stroke="#85929f"/>
    <rect x="52" y="28" width="12" height="355" rx="5" fill={m.alloy}/>
    <rect x="44" y="369" width="28" height="16" rx="3" fill={m.alloy}/>
  </g>;
}
function Clamp({m,x,y,w}){
  return <g transform={`translate(${x} ${y})`}>
    <rect x="-26" y="-5" width={w+26} height="10" rx="4" fill={m.alloy}/>
    <rect x="-14" y="-14" width="28" height="28" rx="4" fill={m.edge} stroke="#afbbcd"/>
    <circle r="9" fill={m.alloy}/><path stroke="#2c3543" strokeWidth="3" d="M-4 4L4 -4"/>
    <path stroke={m.alloy} strokeWidth="6" fill="none" d={`M${w} -12q-24 12 0 24`}/>
  </g>;
}
function Fire({color,h=99}){
  return <g transform={`scale(${h/100})`} className="qa-fire" style={{color}}>
    <ellipse cy="-48" rx="35" ry="70" opacity=".27" fill="currentColor"/>
    <path d="M0 0Q-38 -11 -9 -72L-1 -115Q5 -85 17 -59Q37 -9 0 0" fill="currentColor" opacity=".88"/>
    <path d="M0 0Q-21 -11 -7 -44L2 -85Q2 -60 10 -40Q22 -10 0 0" fill="#fffed2"/>
    <path d="M0 0Q-12 -4 0 -34Q10 -4 0 0" fill="#5ab7ff"/>
  </g>;
}
function FlameTest({m,s}){
  return [161,360,559].map((x,i)=><g key={i} transform={`translate(${x} 0)`}>
    <ellipse cy="364" rx="88" ry="15" fill={m.shade}/>
    <path d="M-59 360l8 -16 32 -15v-50h38v50l32 15 8 16z" fill={m.alloy}/>
    <rect x="-64" y="354" width="128" height="10" rx="4" fill={m.edge}/>
    <rect x="-15" y="227" width="30" height="92" fill={m.alloy}/>
    <rect x="-20" y="274" width="40" height="32" rx="6" fill={m.brass}/>
    <rect x="-11" y="283" width="22" height="10" rx="5" fill="#17202a"/>
    <ellipse cy="227" rx="15" ry="4" fill="#1b2130" stroke="#e9fcff"/>
    <g transform="translate(0 226)"><Fire h={s>i?131:59} color={s>i?["#ffad08","#cf8aff","#13e9ad"][i]:"#3d9aff"}/></g>
    {s>i&&<path d="M-83 137L0 174a8 4 0 1 0 1 0" stroke="#ffedbc" fill="none" strokeWidth="3"/>}
    {label(0,400,["NaCl","KCl","CuCl₂"][i],23)}
  </g>);
}
function Thermite({m,s}){
  const hot=s===2;
  return <>
    <Bench x={98} w={483} m={m}/>
    <Clamp x={156} y={191} w={99} m={m}/>
    <ellipse cx="340" cy="203" rx="94" ry="13" stroke={m.alloy} strokeWidth="10" fill="none"/>
    <path d="M225 150 Q245 270 340 270 T455 150Z" fill={m.white} stroke="white" strokeWidth="2"/>
    <ellipse cx="340" cy="150" rx="115" ry="22" fill="#c4c6c4" stroke="#fff" strokeWidth="5"/>
    {s===3?<><path d="M238 165Q266 260 340 260T442 165Z" fill="#ccae83"/>
      <path d="M265 218Q340 230 415 218Q346 302 265 218" fill={m.heat}/>
      <path d="M380 188H512M365 240H512" stroke="white"/>{label(556,194,"Al₂O₃")}{label(541,246,"Fe")}</>:
      <g opacity={s?1:.75}>
        <path d="M235 151 Q289 124 316 137Q349 107 386 134L444 152Q340 181 235 151" fill={hot?"#ff9900":"#b25229"}/>
        {series(175,i=><circle key={i} cx={340+Math.sin(i*38)*Math.sqrt(i)*7.2} cy={148+Math.sin(i*19)*14} r={1+i%4} fill={hot?["gold","#fff","orange"][i%3]:["#882f15","#cc7140","#eeebda","#8897a0"][i%4]}/>)}
      </g>}
    {hot&&<g transform="translate(340 149)">
      <ellipse rx="209" ry="144" fill={m.glow} className="qa-flash"/>
      {series(50,i=><g key={i} transform={`rotate(${i*37%162-80})`}><path d="M0 0v-11" stroke={i%2?"#ffbd41":"white"} strokeWidth={1+i%3} className="qa-spark" style={{animationDelay:-i*.137+"s"}}/></g>)}
    </g>}
    <ellipse cx="340" cy="356" rx="96" ry="9" fill="#293140" stroke={m.alloy} strokeWidth="5"/>
    <path d="M245 356q14 29 95 29t95 -29q-95 21 -190 0" fill={m.white}/>
    <path d="M90 369V26H603V369M100 42V335M596 83V190" stroke="#d2f5ff55" strokeWidth="3" fill="#c8efff06"/>
  </>;
}
function Bubbles({x,y,w,h=44,n=13}){
  return <g transform={`translate(${x} ${y})`}>
    {series(n,i=><circle key={i} className="qa-bubble" style={{"--rise":-h+"px",animationDelay:-i*.233+"s"}} cx={Math.sin(i*7)*w} r={2+i%5} stroke="#efffff" fill="#bbf6ff44"/>)}
  </g>;
}
function Ethene({m,s}){
  return <>
    <Bench m={m} x={38} w={343}/>
    <Clamp m={m} x={96} y={113} w={147}/>
    <Clamp m={m} x={96} y={290} w={179}/>
    <path d="M171 286H357L376 297H157Z" fill={m.alloy} stroke="#dbe5f1"/>
    {series(28,i=><path key={i} d={`M${171+6.6*i} 287l-6 9`} stroke="#33455b"/>)}
    <path d="M239 65v83a70 70 0 1 0 52 0V65Z" fill={m.glass} stroke="#d7e8ff" strokeWidth="3"/>
    <path d="M199 211a66 66 0 0 0 132 0Z" fill={m.spirit}/>
    <ellipse cx="265" cy="211" rx="66" ry="7" fill="#d9f9ff77" stroke="#f8ffff"/>
    <path d="M211 198Q214 177 236 166M216 235Q225 256 246 263M246 139V87" stroke="white" opacity=".76" strokeWidth="6" fill="none" strokeLinecap="round"/>
    <rect x="232" y="60" width="66" height="19" rx="4" fill={m.edge}/>
    <path d="M266 92V51Q266 30 288 30H481Q509 30 509 56V322" stroke="#d4e9ff" strokeWidth="12" fill="none"/>
    <path d="M266 92V51Q266 30 288 30H481Q509 30 509 56V322" stroke={s>=3?"#fff":"#657585"} strokeWidth="6" strokeDasharray={s>=3?"3 12":""} className="qa-stream" fill="none"/>
    <g transform="translate(265 384)">
      <path d="M-46 -26Q-36 -44 -12 -45V-58H12V-45Q55 -39 46 -8Q43 5 0 6T-46 -26Z" fill={m.spirit} stroke="white" strokeWidth="2"/>
      <ellipse cy="-25" rx="44" ry="5" fill="#ecffff77"/>
      <path d="M-12 -56H12" stroke={m.brass} strokeWidth="13"/><path d="M-3 -61v-8" stroke="#fff6e2" strokeWidth="6"/>
      {s>=2&&<g transform="translate(0 -68)"><Fire h={23} color="#ff9033"/></g>}
    </g>
    <Vessel m={m} width={158} x={509} fill="#72c6ff44" level={114}/>
    {s>0&&label(265,240,"C₂H₅OH",18)}
    {s>=2&&<Bubbles x={265} y={263} w={36}/>}
    {s===3&&<><Bubbles x={509} y={322} w={21} h={62}/>{label(563,176,"C₂H₄")}</>}
  </>;
}
function Vessel({m,x,width,fill,level=120,deposit}){
  const r=width/2;
  return <g transform={`translate(${x} 380)`}>
    <ellipse cy="4" rx={r+28} ry="13" fill={m.shade}/>
    <path d={`M${-r-12} -200q12 11 12 25V-16Q${-r} 0 0 0T${r} -16V-200Z`} fill={m.glass} stroke="#dcecf9" strokeWidth="3"/>
    <path d={`M${-r+3} -${level}V-18Q${-r} -4 0 -4T${r-3} -18V-${level}Z`} fill={fill} style={{transition:"fill .9s"}}/>
    <ellipse cy={-level} rx={r-2} ry="9" fill={fill} stroke="#dbfbffbd" strokeWidth="2"/>
    <ellipse cy="-200" cx="-6" rx={r+6} ry="10" fill="#dcf9ff19" stroke="#dcecf9" strokeWidth="3"/>
    {deposit&&series(112,i=><circle key={i} cx={Math.sin(i*17)*(r-11)} cy={-20-(i*13%79)} className={deposit===3?"qa-settle":"qa-float"} style={{"--end":-17-i%14+"px",animationDelay:(i%8)*.05+"s"}} r={4+i%6} fill={i%2?"#22b4fc":"#99e0ff"} opacity=".85"/>)}
    <path d={`M${-r+12} -180v142M${r-14} -172v56`} stroke="#fff9" strokeWidth="5" strokeLinecap="round"/>
    {series(10,i=><path key={i} d={`M${r-26} ${-40-14*i}h${i%2?11:19}`} stroke="white" strokeWidth="2"/>)}
  </g>;
}
function Pour({m,s}){
  const second=s===2;
  const jet=second?193:235;
  const tint=second?"#a1e4ffb0":"#009bdfdb";
  return <g transform={s?"translate(345 61)":"translate(345 135)"}>
    {s>0&&<g key={s} className="qa-jet">
      <path d={`M0 0Q-26 18 -29 ${jet}`} stroke={tint} strokeWidth="10" fill="none"/>
      <path d={`M0 0Q-27 17 -30 ${jet}`} stroke="white" opacity=".8" strokeWidth="2" fill="none"/>
      <ellipse cx="-29" cy={jet} rx="26" ry="6" stroke="#fbffffbd" fill="none"/>
    </g>}
    <g transform={s?"rotate(117)":"translate(95 28)"}>
      <g key={s} className={s?"qa-tip":""}>
        <path d="M-16 0V-26Q-48 -32 -48 -49V-132Q-48 -146 -37 -146H37Q48 -146 48 -132V-49Q48 -32 16 -26V0Z" fill={m.glass} stroke="#eaedfa" strokeWidth="3"/>
        <path d={s?"M-14 -6H14V-29Q44 -38 44 -50V-133Q44 -142 35 -142H-35Q-44 -142 -44 -133V-65L-14 -6Z":"M-44 -95L44 -95V-132Q44 -142 36 -142H-36Q-44 -142 -44 -132Z"} fill={tint}/>
        <rect x="-44" y="-117" width="88" height="54" rx="4" fill={m.white}/>
        <path d="M-44 -110H44M-44 -69H44" stroke={second?"#d5752d":"#2278cc"} strokeWidth="6"/>
        <text transform={s?"rotate(180 0 -90)":undefined} x="0" y="-84" textAnchor="middle" fill="#122333" fontSize="20" fontWeight="700">{second?"NaOH":"CuSO₄"}</text>
        <rect x="-20" y="-9" width="40" height="9" rx="4" fill={m.glass} stroke="white"/>
        <path d="M-38 -126V-48L-11 -28" stroke="#ffffffa0" strokeWidth="5" fill="none" strokeLinecap="round"/>
      </g>
    </g>
  </g>;
}
function Solution({m,s,ph}){
  const x=ph?182+Math.max(0,s-1)*178:345;
  const colors=["#fa3858ce","#20d88aac","#8557ebd1"];
  return <>
    {(ph?[182,360,538]:[345]).map((cx,i)=><g key={i}>
      <Vessel m={m} width={ph?124:220} x={cx} level={ph?119:s===1?84:s?126:0} fill={ph?(s>i?colors[i]:"#c5ebff40"):["transparent","#21b6ffa6","#7bd2fbbb","#c5ebff30"][s]} deposit={!ph&&s>=2?s:null}/>
      {ph&&label(cx,420,s>i?["pH 2","pH 7","pH 12"][i]:"?",22)}
    </g>)}
    {!ph&&s!==3&&<Pour m={m} s={s}/>}
    {ph&&<g transform={`translate(${x} 18)`}>
      <path d="M-12 35V102L-3 126H3L12 102V35Z" fill={m.glass} stroke="#f4faff" strokeWidth="2"/>
      <path d="M-9 62V100L0 124L9 100V62Z" fill="#ffc06a"/>
      <rect x="-16" y="0" width="32" height="46" rx="16" fill={m.wire}/>
      <rect x="-18" y="35" width="36" height="12" rx="3" fill={m.alloy}/>
      {s>0&&<path key={s} className="qa-drop" d="M0 122q-15 24 0 24t0 -24" fill="#ffc06a"/>}
    </g>}
    {!ph&&label(345,415,["","CuSO₄","Cu²⁺ + 2OH⁻","Cu(OH)₂ ↓"][s],22)}
  </>;
}
function Fuel({m,s}){
  return <>
    <ellipse cx="360" cy="387" rx="273" ry="20" fill={m.shade}/>
    <path d="M194 302V92H413M484 92H526V302" fill="none" stroke="#0c1520" strokeWidth="10"/>
    <path d="M194 302V92H413M484 92H526V302" fill="none" stroke="#d35344" strokeWidth="5"/>
    <rect x="398" y="92" width="103" height="12" rx="4" fill={m.white}/>
    <path d={s>=2?"M415 92L483 92":"M415 92L475 58"} stroke={m.brass} strokeWidth="9"/>
    {[415,483].map(x=><circle key={x} cx={x} cy="92" r="8" fill={m.brass}/>)}
    {s>=2&&<path d="M194 226V92H526V226" stroke="#ffec80" strokeWidth="7" fill="none" strokeDasharray="6 26" className="qa-stream"/>}
    <rect x="231" y="22" width="126" height="91" rx="7" fill={m.edge} stroke="#8193ac"/>
    <rect x="238" y="29" width="112" height="71" rx="4" fill="#f2efdf"/>
    {series(17,i=><path key={i} transform={`rotate(${-54+6.75*i} 294 93)`} d="M294 40v8" stroke="#303b47" strokeWidth={i%4?1:3}/>)}
    <text x="289" y="69" fontWeight="bold" fill="#293a4c">A</text>
    <path d="M294 93L294 43" transform={`rotate(${s>=2?30:-54} 294 93)`} stroke="#d74436" strokeWidth="3"/>
    <rect x="122" y="194" width="476" height="190" rx="8" fill={m.glass} stroke="#d6e6f2" strokeWidth="4"/>
    <rect x="127" y="242" width="466" height="137" fill="#6bbff84d"/>
    <path d="M126 242H595" stroke="#ecffff" strokeWidth="2"/>
    <rect x="351" y="195" width="18" height="185" fill={m.white}/>
    {[194,526].map((x,i)=><g key={i}>
      <rect x={x-11} y="168" width="22" height="190" fill={m.alloy}/>
      {label(x+(i?-52:52),167,i?"+":"−",27)}
      {label(i?650:70,212,i?"O₂":"H₂",23)}
      <path d={`M${i?674:46} 230h${i?-112:112}v119`} stroke="#cceaff" strokeWidth="10" fill="none"/>
      {s>0&&<Bubbles x={i?562:158} y={348} w={14} h={102}/>}
    </g>)}
    {s===3&&<>{series(4,i=><g key={i} transform={`translate(244 ${264+i*29})`}>
      <g className="qa-proton" style={{animationDelay:-i*.6+"s"}}><circle r="13" fill="#edf6ff"/><text x="-9" y="5" fontSize="14" fill="#203951">H⁺</text></g>
    </g>)}{label(483,307,"H₂O",20)}{label(382,66,"e⁻")}</>}
    {label(195,418,"Анод")}{label(526,418,"Катод")}
  </>;
}
export default function ReactionScene({id,s,preview=false}){
  const uid="chem"+useId().replace(/[^a-z0-9]/gi,"");
  const m=Object.fromEntries(["glass","alloy","white","spirit","edge","glow","shade","wire","brass","heat"].map(k=>[k,`url(#${uid+k})`]));
  return <svg aria-hidden="true" viewBox="0 0 720 440" className={"qa-scene"+(preview?" qa-preview":"")}>
    <Materials uid={uid}/>
    {id==="thermite"?<Thermite m={m} s={s}/>:id==="ethene"?<Ethene m={m} s={s}/>:id==="fuel"?<Fuel m={m} s={s}/>:id==="flame"?<FlameTest m={m} s={s}/>:<Solution m={m} ph={id==="ph"} s={preview&&id==="copper"?2:s}/>}
  </svg>;
}
