// Simplified equilibrium estimate using catalogued temperatures in kelvins.
// Unknown transition temperatures are not replaced by arbitrary thresholds.
const phases={
  Solid:{name:"Қатты",code:"Қ",color:"var(--phase-solid)"},
  Liquid:{name:"Сұйық",code:"С",color:"var(--phase-liquid)"},
  Gas:{name:"Газ",code:"Г",color:"var(--phase-gas)"},
  Unknown:{name:"Дерек жеткіліксіз",code:"—",color:"var(--ink-muted)"}
};
export function elementPhase(el,t){
  if (!el) return phases.Unknown;
  if (t===298 && Object.hasOwn(phases,el.phase)) return phases[el.phase];
  if (el.boil>0 && t>=el.boil) return phases.Gas;
  if (el.melt>0 && t<el.melt) return phases.Solid;
  if (el.melt>0 && el.boil>0) return phases.Liquid;
  if (el.phase==="Gas" && t>298) return phases.Gas;
  if (el.phase==="Solid" && t<298) return phases.Solid;
  return phases.Unknown;
}
