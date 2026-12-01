// Pure Chemical Mixture Resolution Engine for QazChem 3D Virtual Lab

import { LAB_REAGENTS } from './reagentsCatalog.js';
import { PRECIPITATION_AND_COMPLEX_REACTIONS } from './reactionsPrecipitationAndComplex.js';
import { ACID_BASE_AND_GAS_REACTIONS } from './reactionsAcidBaseAndGas.js';
import { REDOX_AND_METAL_REACTIONS } from './reactionsRedoxAndMetals.js';

export const CHEMICAL_REACTIONS_DB = [
  ...PRECIPITATION_AND_COMPLEX_REACTIONS,
  ...ACID_BASE_AND_GAS_REACTIONS,
  ...REDOX_AND_METAL_REACTIONS,
];

const REAGENT_BY_ID = new Map(LAB_REAGENTS.map((r) => [r.id, r]));

const INDICATOR_IDS = new Set([
  'Phenolphthalein',
  'MethylOrange',
  'Litmus',
  'Starch',
]);

function makeSetKey(ids) {
  return [...new Set(ids)].sort().join('||');
}

const REACTION_INDEX = new Map();
for (const rxn of CHEMICAL_REACTIONS_DB) {
  const key = makeSetKey(rxn.reactants);
  if (!REACTION_INDEX.has(key)) {
    REACTION_INDEX.set(key, []);
  }
  REACTION_INDEX.get(key).push(rxn);
}

function hexToRgb(hex) {
  const clean = (hex || '#f8fafc').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, 'f');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function blendHexColors(hexList) {
  if (!hexList || hexList.length === 0) return '#f8fafc';
  const rgbs = hexList.map(hexToRgb);
  const sum = rgbs.reduce(
    (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b }),
    { r: 0, g: 0, b: 0 }
  );
  return rgbToHex({
    r: sum.r / rgbs.length,
    g: sum.g / rgbs.length,
    b: sum.b / rgbs.length,
  });
}

function evaluateIndicatorOverlay(indicatorId, ph, hasFreeIodine = false) {
  if (indicatorId === 'Phenolphthalein') {
    if (ph >= 10.0) {
      return { color_hex: '#db2777', label_kk: 'Фенолфталеин: қанық таңқурай (сілтілік орта, pH ≥ 10.0)' };
    }
    if (ph >= 8.2) {
      return { color_hex: '#f472b6', label_kk: 'Фенолфталеин: ашық қызғылт (әлсіз сілтілік, pH 8.2–10.0)' };
    }
    return { color_hex: null, label_kk: 'Фенолфталеин: түссіз (қышқылдық немесе бейтарап орта, pH < 8.2)' };
  }
  if (indicatorId === 'MethylOrange') {
    if (ph <= 3.1) {
      return { color_hex: '#ef4444', label_kk: 'Метилоранж: қызыл (күшті қышқылдық орта, pH ≤ 3.1)' };
    }
    if (ph < 4.4) {
      return { color_hex: '#fb923c', label_kk: 'Метилоранж: қызғылт-сары (ауысу аймағы, pH 3.1–4.4)' };
    }
    return { color_hex: '#eab308', label_kk: 'Метилоранж: сары (бейтарап не сілтілік орта, pH ≥ 4.4)' };
  }
  if (indicatorId === 'Litmus') {
    if (ph <= 5.0) {
      return { color_hex: '#ef4444', label_kk: 'Лакмус: қызыл (қышқылдық орта, pH ≤ 5.0)' };
    }
    if (ph >= 8.0) {
      return { color_hex: '#2563eb', label_kk: 'Лакмус: көк (сілтілік орта, pH ≥ 8.0)' };
    }
    return { color_hex: '#8b5cf6', label_kk: 'Лакмус: күлгін (бейтарап орта, pH 5.0–8.0)' };
  }
  if (indicatorId === 'Starch') {
    if (hasFreeIodine) {
      return { color_hex: '#1e1b4b', label_kk: 'Крахмал: қою сия-көк амилоза-йод клатрат кешені ([I₂·Крахмал])' };
    }
    return { color_hex: null, label_kk: 'Крахмал: түс өзгеріссіз (ерітіндіде бос молекулалық I₂ жоқ)' };
  }
  return { color_hex: null, label_kk: null };
}

function estimateMixturePh(reagents, options = {}) {
  const aqueous = reagents.filter((r) => typeof r.ph_approx === 'number' && !INDICATOR_IDS.has(r.id));
  if (aqueous.length === 0) return 7.0;
  let netProton = 0;
  let totalVol = 0;
  for (const r of aqueous) {
    const vol = (options.volumesMl && options.volumesMl[r.id]) || 10.0;
    totalVol += vol;
    if (r.id === 'H2O') continue;
    if (r.ph_approx < 6.95) {
      netProton += Math.pow(10, -r.ph_approx) * vol;
    } else if (r.ph_approx > 7.05) {
      const poh = 14.0 - r.ph_approx;
      netProton -= Math.pow(10, -poh) * vol;
    }
  }
  if (totalVol <= 0 || Math.abs(netProton) < 1e-9) return 7.0;
  if (netProton > 0) {
    return Math.max(0.0, Math.min(7.0, -Math.log10(netProton / totalVol)));
  }
  const ohConc = Math.abs(netProton) / totalVol;
  return Math.max(7.0, Math.min(14.0, 14.0 + Math.log10(ohConc)));
}

function estimatePostReactionPh(rxn, reagents, options = {}) {
  if (options.excessReagentId && REAGENT_BY_ID.has(options.excessReagentId)) {
    const ex = REAGENT_BY_ID.get(options.excessReagentId);
    if (typeof ex.ph_approx === 'number') return ex.ph_approx;
  }
  const eq = rxn.equation_molecular || '';
  if (eq.includes('NaOH') && !rxn.reactants.includes('NaOH')) return 13.0;
  if (eq.includes('KOH') && !rxn.reactants.includes('KOH')) return 13.2;
  if (rxn.category_kk.includes('бейтараптану')) {
    if (rxn.reactants.includes('CH3COOH')) return 8.87;
    if (rxn.reactants.includes('NH4OH')) return 5.12;
    return 7.0;
  }
  return estimateMixturePh(reagents, options);
}

function pickConditionMatch(candidates, options = {}) {
  if (!candidates || candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  if (options.heated) {
    const thermal = candidates.find((c) => c.catalyst_or_condition.includes('Δ') || c.catalyst_or_condition.includes('Қыздыру'));
    if (thermal) return thermal;
  }
  if (options.concentrated) {
    const conc = candidates.find((c) => c.catalyst_or_condition.toLowerCase().includes('конц'));
    if (conc) return conc;
  }
  return candidates[0];
}

export function resolveReagentMixture(selectedReagentIds = [], options = {}) {
  const uniqueIds = [...new Set((selectedReagentIds || []).filter(Boolean))];
  const reagents = uniqueIds.map((id) => REAGENT_BY_ID.get(id)).filter(Boolean);

  if (reagents.length === 0) {
    return {
      matched: false,
      reaction_type: 'empty',
      reaction_id: null,
      title_kk: 'Реагенттер таңдалмаған',
      category_kk: 'Бастапқы күй',
      reactants: [],
      catalyst_or_condition: '298 K',
      equation_molecular: '—',
      equation_ionic_full: '—',
      equation_ionic_net: '—',
      thermodynamics: {
        delta_h_kj: 0.0,
        delta_g_kj: 0.0,
        delta_s_j_k: 0.0,
        is_exothermic: false,
        activation_energy_kj: 0.0,
      },
      visuals: {
        initial_color: '#f8fafc',
        final_color: '#f8fafc',
        precipitate: { present: false, formula: null, name_kk: null, color_hex: null, morphology_kk: null },
        gas: { present: false, formula: null, name_kk: null, color_hex: null, test_kk: null },
        flame: { present: false, color_hex: null, label_kk: null },
        delta_temp_c: 0.0,
      },
      ph_estimated: 7.0,
      indicator_state_kk: null,
      mechanism_kk: 'Тәжірибені бастау үшін зертханалық сөреден кемінде 2 реагентті (немесе термиялық ыдырату үшін 1 затты) таңдаңыз.',
      observation_kk: 'Реакциялық ыдыс бос.',
      safety_kk: 'Жұмыс алдында қорғаныш көзілдірігі мен халат киюді ұмытпаңыз.',
      recommended_station: 'Station_Analytical',
    };
  }

  // 1. Direct exact match (1, 2, or 3 reagents)
  const exactCandidates = REACTION_INDEX.get(makeSetKey(uniqueIds));
  if (exactCandidates && (uniqueIds.length >= 2 || options.heated !== false)) {
    const rxn = pickConditionMatch(exactCandidates, options);
    const phEst = estimatePostReactionPh(rxn, reagents, options);
    const indId = uniqueIds.find((id) => INDICATOR_IDS.has(id));
    const hasI2 = rxn.equation_molecular.includes('I₂');
    const indOverlay = indId ? evaluateIndicatorOverlay(indId, phEst, hasI2) : { color_hex: null, label_kk: null };

    return {
      matched: true,
      reaction_type: 'chemical_reaction',
      reaction_id: rxn.id,
      title_kk: rxn.title_kk,
      category_kk: rxn.category_kk,
      reactants: [...rxn.reactants],
      catalyst_or_condition: rxn.catalyst_or_condition,
      equation_molecular: rxn.equation_molecular,
      equation_ionic_full: rxn.equation_ionic_full,
      equation_ionic_net: rxn.equation_ionic_net,
      thermodynamics: { ...rxn.thermodynamics },
      visuals: {
        ...rxn.visuals,
        precipitate: { ...rxn.visuals.precipitate },
        gas: { ...rxn.visuals.gas },
        flame: { ...rxn.visuals.flame },
      },
      ph_estimated: Number(phEst.toFixed(2)),
      indicator_state_kk: indOverlay.label_kk,
      mechanism_kk: rxn.mechanism_kk,
      observation_kk: rxn.observation_kk,
      safety_kk: rxn.safety_kk,
      recommended_station: rxn.recommended_station,
    };
  }

  // 2. 3-reagent composite match: core 2-reagent reaction + indicator or H2O solvent
  if (uniqueIds.length === 3) {
    const indicators = uniqueIds.filter((id) => INDICATOR_IDS.has(id));
    const coreWithoutInd = uniqueIds.filter((id) => !INDICATOR_IDS.has(id));
    const coreWithoutWater = uniqueIds.filter((id) => id !== 'H2O');

    const trySubsets = [];
    if (indicators.length === 1 && coreWithoutInd.length === 2) {
      trySubsets.push({ core: coreWithoutInd, indId: indicators[0], diluted: false });
    }
    if (uniqueIds.includes('H2O') && coreWithoutWater.length === 2) {
      trySubsets.push({ core: coreWithoutWater, indId: indicators[0] || null, diluted: true });
    }

    for (const sub of trySubsets) {
      const subCandidates = REACTION_INDEX.get(makeSetKey(sub.core));
      if (subCandidates) {
        const rxn = pickConditionMatch(subCandidates, options);
        const coreReagents = sub.core.map((id) => REAGENT_BY_ID.get(id)).filter(Boolean);
        const phEst = estimatePostReactionPh(rxn, coreReagents, options);
        const hasI2 = rxn.equation_molecular.includes('I₂');
        const indOverlay = sub.indId
          ? evaluateIndicatorOverlay(sub.indId, phEst, hasI2)
          : { color_hex: null, label_kk: null };
        const finalColor = indOverlay.color_hex || rxn.visuals.final_color;

        return {
          matched: true,
          reaction_type: sub.indId ? 'reaction_with_indicator' : 'reaction_in_aqueous_medium',
          reaction_id: rxn.id,
          title_kk: sub.indId
            ? `${rxn.title_kk} (${REAGENT_BY_ID.get(sub.indId).name_kk} қатысында)`
            : `${rxn.title_kk} (сулы сұйылту ортасында)`,
          category_kk: rxn.category_kk,
          reactants: uniqueIds,
          catalyst_or_condition: rxn.catalyst_or_condition,
          equation_molecular: rxn.equation_molecular,
          equation_ionic_full: rxn.equation_ionic_full,
          equation_ionic_net: rxn.equation_ionic_net,
          thermodynamics: { ...rxn.thermodynamics },
          visuals: {
            ...rxn.visuals,
            final_color: finalColor,
            precipitate: { ...rxn.visuals.precipitate },
            gas: { ...rxn.visuals.gas },
            flame: { ...rxn.visuals.flame },
            delta_temp_c: sub.diluted ? Number((rxn.visuals.delta_temp_c * 0.72).toFixed(1)) : rxn.visuals.delta_temp_c,
          },
          ph_estimated: Number(phEst.toFixed(2)),
          indicator_state_kk: indOverlay.label_kk,
          mechanism_kk: sub.indId
            ? `${rxn.mechanism_kk} Индикатор ретінде қосылған ${REAGENT_BY_ID.get(sub.indId).name_kk} соңғы ортаның pH ≈ ${phEst.toFixed(1)} мәніне сәйкес түс береді.`
            : rxn.mechanism_kk,
          observation_kk: indOverlay.label_kk
            ? `${rxn.observation_kk} ${indOverlay.label_kk}.`
            : rxn.observation_kk,
          safety_kk: rxn.safety_kk,
          recommended_station: rxn.recommended_station,
        };
      }
    }
  }

  // 3. No chemical reaction: synthesize scientifically accurate physical mixture / indicator pH / passivation / Beketov explanation
  const phEst = estimateMixturePh(reagents, options);
  const indId = uniqueIds.find((id) => INDICATOR_IDS.has(id));
  const indOverlay = indId ? evaluateIndicatorOverlay(indId, phEst, false) : { color_hex: null, label_kk: null };
  const liquidColors = reagents
    .filter((r) => r.state === 'aqueous' || r.state === 'liquid')
    .map((r) => r.color_hex);
  const baseColor = blendHexColors(liquidColors);
  const finalColor = indOverlay.color_hex || baseColor;

  const hasCopper = uniqueIds.includes('Cu_turnings');
  const hasNonOxAcid = uniqueIds.some((id) => ['HCl', 'CH3COOH', 'H3PO4'].includes(id)) ||
    (uniqueIds.includes('H2SO4') && !options.concentrated);

  if (hasCopper && hasNonOxAcid) {
    return {
      matched: false,
      reaction_type: 'no_reaction_electrochem_barrier',
      reaction_id: null,
      title_kk: 'Мыс тотықтырмайтын қышқылдармен әрекеттеспейді (E° > 0 В)',
      category_kk: 'Химиялық реакция жүрмейді (Бекетов қатары)',
      reactants: uniqueIds,
      catalyst_or_condition: '298 K',
      equation_molecular: 'Cu + H⁺(сұйыт.) → реакция жүрмейді (ΔG° > 0)',
      equation_ionic_full: 'Cu⁰ + 2H⁺ ↛ (E°(Cu²⁺/Cu) = +0.34 В > E°(2H⁺/H₂) = 0.00 В)',
      equation_ionic_net: 'Реакция жүрмейді',
      thermodynamics: {
        delta_h_kj: 64.9,
        delta_g_kj: 65.5,
        delta_s_j_k: -2.0,
        is_exothermic: false,
        activation_energy_kj: 0.0,
      },
      visuals: {
        initial_color: baseColor,
        final_color: finalColor,
        precipitate: { present: false, formula: null, name_kk: null, color_hex: null, morphology_kk: null },
        gas: { present: false, formula: null, name_kk: null, color_hex: null, test_kk: null },
        flame: { present: false, color_hex: null, label_kk: null },
        delta_temp_c: 0.0,
      },
      ph_estimated: Number(phEst.toFixed(2)),
      indicator_state_kk: indOverlay.label_kk,
      mechanism_kk: 'Металдардың электрохимиялық кернеу қатарында мыс сутектен кейін орналасқан (E° = +0.34 В), сондықтан H⁺ иондарын сутекке дейін тотықсыздандыра алмайды.',
      observation_kk: 'Қызғылт мыс жоңқасы қышқыл түбінде өзгеріссіз жатады, газ көпіршіктері бөлінбейді.',
      safety_kk: 'Мысты еріту үшін тек тотықтырғыш қышқылдар (HNO₃ немесе ыстық конц. H₂SO₄) қажет.',
      recommended_station: 'Station_Analytical',
    };
  }

  if (indId && reagents.length >= 2) {
    const nonIndNames = reagents.filter((r) => r.id !== indId).map((r) => r.formula).join(' + ');
    return {
      matched: true,
      reaction_type: 'indicator_ph_response',
      reaction_id: `ind_${makeSetKey(uniqueIds).replace(/\|\|/g, '_')}`,
      title_kk: `${REAGENT_BY_ID.get(indId).name_kk} арқылы ${nonIndNames} ортасының pH мәнін сынау`,
      category_kk: 'Индикаторлық pH анықтау',
      reactants: uniqueIds,
      catalyst_or_condition: '298 K',
      equation_molecular: `${nonIndNames} + ${REAGENT_BY_ID.get(indId).formula} → pH ≈ ${phEst.toFixed(2)}`,
      equation_ionic_full: 'HIn ⇄ H⁺ + In⁻ (қышқыл-негіздік индикатор тепе-теңдігі)',
      equation_ionic_net: 'HIn ⇄ H⁺ + In⁻',
      thermodynamics: {
        delta_h_kj: -4.2,
        delta_g_kj: -5.1,
        delta_s_j_k: 3.0,
        is_exothermic: true,
        activation_energy_kj: 4.0,
      },
      visuals: {
        initial_color: baseColor,
        final_color: finalColor,
        precipitate: { present: false, formula: null, name_kk: null, color_hex: null, morphology_kk: null },
        gas: { present: false, formula: null, name_kk: null, color_hex: null, test_kk: null },
        flame: { present: false, color_hex: null, label_kk: null },
        delta_temp_c: 0.1,
      },
      ph_estimated: Number(phEst.toFixed(2)),
      indicator_state_kk: indOverlay.label_kk,
      mechanism_kk: `Ерітіндінің сутектік көрсеткіші pH ≈ ${phEst.toFixed(2)} құрайды; индикатордың протондану дәрежесі Гендерсон–Гассельбах теңдеуімен анықталады.`,
      observation_kk: indOverlay.label_kk || 'Ерітінді түсі ортаның pH деңгейін көрсетеді.',
      safety_kk: reagents.map((r) => r.hazard_kk).join(' '),
      recommended_station: 'Station_Analytical',
    };
  }

  const hasWaterDilution = uniqueIds.includes('H2O') && uniqueIds.length >= 2;
  const formulaJoin = reagents.map((r) => r.formula).join(' + ');

  return {
    matched: false,
    reaction_type: hasWaterDilution ? 'physical_dilution' : 'ionic_equilibrium_no_reaction',
    reaction_id: null,
    title_kk: hasWaterDilution
      ? `${formulaJoin} — физикалық сұйылту және гидратация`
      : `${formulaJoin} — қайтымсыз ион алмасу белгілері жоқ`,
    category_kk: hasWaterDilution ? 'Физикалық ерітінді / Сұйылту' : 'Иондық қоспа (реакция жүрмейді)',
    reactants: uniqueIds,
    catalyst_or_condition: '298 K',
    equation_molecular: `${formulaJoin} ⇄ иондық тепе-теңдік (тұнба↓, газ↑ немесе әлсіз электролит түзілмейді)`,
    equation_ionic_full: 'Барлық иондар гидратталған бос күйінде ерітіндіде қалады',
    equation_ionic_net: 'Қысқартылған иондық теңдеуі жоқ',
    thermodynamics: {
      delta_h_kj: hasWaterDilution && uniqueIds.includes('H2SO4') ? -42.5 : -0.8,
      delta_g_kj: -2.4,
      delta_s_j_k: 5.4,
      is_exothermic: true,
      activation_energy_kj: 2.0,
    },
    visuals: {
      initial_color: baseColor,
      final_color: finalColor,
      precipitate: { present: false, formula: null, name_kk: null, color_hex: null, morphology_kk: null },
      gas: { present: false, formula: null, name_kk: null, color_hex: null, test_kk: null },
      flame: { present: false, color_hex: null, label_kk: null },
      delta_temp_c: hasWaterDilution && uniqueIds.includes('H2SO4') ? 9.5 : 0.1,
    },
    ph_estimated: Number(phEst.toFixed(2)),
    indicator_state_kk: null,
    mechanism_kk: hasWaterDilution
      ? 'Еріген электролит иондарының молярлық концентрациясы сұйылту заңына (C₁V₁ = C₂V₂) сәйкес төмендейді; H₂SO₄ болса күшті экзотермиялық гидратация жүреді.'
      : 'Бертолле ережесі бойынша ион алмасу реакциясы аяғына дейін жүруі үшін тұнба, газ немесе аз диссоциацияланатын зат түзілуі шарт. Бұл жүйеде барлық ықтимал тұздар суда жақсы ериді.',
    observation_kk: hasWaterDilution && uniqueIds.includes('H2SO4')
      ? 'Ерітінді мөлдір күйінде қалады, бірақ күкірт қышқылы иондарының гидраттануынан стақан қатты қызады!'
      : 'Ерітінділер біртекті араласады; тұнба түзілуі немесе газ көпіршіктері байқалмайды.',
    safety_kk: uniqueIds.includes('H2SO4') && hasWaterDilution
      ? 'ЕСКЕРТУ: Тек қышқылды суға жіңішке ағынмен шыны таяқша бойымен құю керек!'
      : 'Жалпы зертханалық қауіпсіздік ережелерін сақтаңыз.',
    recommended_station: 'Station_Analytical',
  };
}
