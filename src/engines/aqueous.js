// Amounts in mmol and volumes in mL. Each experiment has one defined reaction.
// Ideal solutions at 25 °C. Gas escapes, precipitate remains in the original cup.
export const stock = {
  water:["H₂O","Дистилденген су","#bce2f3"],
  acid:["HCl","Тұз қышқылы","#c7e6f5"],
  base:["NaOH","Натрий гидроксиді","#c7e6f5"],
  copper:["CuSO₄","Мыс(II) сульфаты","#0087df"],
  iron:["FeCl₃","Темір(III) хлориді","#dc9220"],
  magnesium:["MgCl₂","Магний хлориді","#c7e6f5"],
  calcium:["CaCl₂","Кальций хлориді","#c7e6f5"],
  carbonate:["Na₂CO₃","Натрий карбонаты","#c7e6f5"],
  soda:["NaHCO₃","Натрий гидрокарбонаты","#c7e6f5"],
  dye:["KMnO₄","Калий перманганаты","#8528b6"]
};
export const concentration = key => key==="dye" ? 0.001 : key==="water" ? 0 : 0.1;
export const letters=["A","B","C"];
export const capacity=250;
export const empty=()=>({ml:0,x:0,y:0,solid:0,product:0});
export const systems=[
  {id:"copper",title:"Көк тұнба",a:"copper",b:"base",ratio:2,eq:"Cu²⁺ + 2OH⁻ → Cu(OH)₂↓",solid:"#229ce0",name:"Cu(OH)₂",tip:"A стақанындағы мыс ерітіндісін B стақанына құй. Көк тұнба түбіне шөгеді."},
  {id:"ph",title:"Бейтараптану",a:"acid",b:"base",eq:"H⁺ + OH⁻ → H₂O",name:"H₂O",indicator:"universal",tip:"C стақанына A мен B-ден бірдей көлем құйып, pH мәнін салыстыр."},
  {id:"soda",title:"Газ бөлінуі",a:"soda",b:"acid",eq:"HCO₃⁻ + H⁺ → CO₂↑ + H₂O",gas:true,name:"CO₂",tip:"A мен B ерітінділерін араластыр. Көпіршіктер мен бөлінген CO₂ мөлшерін бақыла."},
  {id:"iron",title:"Қоңыр тұнба",a:"iron",b:"base",ratio:3,eq:"Fe³⁺ + 3OH⁻ → Fe(OH)₃↓",solid:"#a54a1d",name:"Fe(OH)₃",tip:"B стақанынан A-ға сілті қос. Бір моль Fe³⁺ ионына қанша моль OH⁻ керек?"},
  {id:"carbonate",title:"Ақ тұнба",a:"calcium",b:"carbonate",eq:"Ca²⁺ + CO₃²⁻ → CaCO₃↓",solid:"#f8fafb",name:"CaCO₃",tip:"Екі түссіз ерітіндіні C стақанында араластырып, ақ тұнбаны бақыла."},
  {id:"magnesium",title:"Магний ионы",a:"magnesium",b:"base",ratio:2,eq:"Mg²⁺ + 2OH⁻ → Mg(OH)₂↓",solid:"#f1f8fc",name:"Mg(OH)₂",tip:"B стақанындағы сілтіні A-ға құйып, тұнба мөлшерін салыстыр."},
  {id:"pink",title:"Фенолфталеин",a:"acid",b:"base",indicator:"pink",eq:"H⁺ + OH⁻ → H₂O",name:"H₂O",tip:"B стақанына қышқыл қос. Сілті бейтараптанғанда қызғылт түс жоғалады."},
  {id:"dilute",title:"Сұйылту",a:"dye",b:"water",eq:"c₁V₁ = c₂V₂",tip:"A стақанына су қосып, ерітіндінің түсі мен концентрациясын салыстыр."}
];
export function sample(s,key,ml){
  if(![s.a,s.b,"water"].includes(key))throw Error("Қолжетімсіз реагент");
  const n=concentration(key)*ml;
  return {...empty(),ml,x:key===s.a?n:0,y:key===s.b?n:0};
}
export function initial(s){
  return [sample(s,s.a,100),sample(s,s.b,150),empty()];
}
export function combine(s,cups,from,to,ml){
  const dst=cups[to], src=typeof from==="number"?cups[from]:sample(s,from,ml);
  if(!src||!dst||from===to||!Number.isFinite(ml)||ml<=0)throw Error("Екі бөлек стақанды таңда.");
  if(ml>src.ml)throw Error("Бастапқы ерітінді жеткіліксіз. Көлемді азайт.");
  if(ml+dst.ml>capacity)throw Error("Стақанға сыймайды. Көлемді азайт.");
  const moved=ml/src.ml, next=cups.slice();
  const x=dst.x+src.x*moved,y=dst.y+src.y*moved,r=s.ratio||1;
  const made=Math.min(x,y/r);
  const clean=v=>v<1e-9?0:v;
  if(typeof from==="number")next[from]={...src,ml:src.ml-ml,x:clean(src.x*(1-moved)),y:clean(src.y*(1-moved)),product:src.product*(1-moved)};
  next[to]={ml:dst.ml+ml,x:clean(x-made),y:clean(y-made*r),
    solid:dst.solid+(s.solid?made:0),product:dst.product+src.product*moved+made};
  return {cups:next,made:clean(made)};
}
const palette=["#e82b4d","#ef3841","#f85b2b","#fd8820","#ffbe28","#ebdc31","#9fc733","#18b778","#04b1b3","#1686d3","#3855c9","#6431cb","#7739ba","#7c1ba2","#8c199e"];
export function reading(s,c){
  const {ml,x,y,product}=c;
  if(!ml)return {label:c.solid?"Тұнба":"Бос",color:stock.water[2]};
  const key=x?s.a:y?s.b:product?"salt":"water";
  const label=key==="salt"?(s.id==="copper"?"Na₂SO₄":"NaCl"):stock[key][0];
  if(s.indicator){
    const ph=7-Math.asinh((x-y)/ml/2e-7)/Math.LN10;
    const color=s.indicator==="pink"?(ph>8.2?"#f20b8a":stock.water[2]):palette[Math.round(ph)];
    return {label,color,ph};
  }
  return {label,color:stock[key==="salt"?"water":key][2],strength:key==="water"||key==="salt"?0:(x+y)/ml/concentration(key)};
}
