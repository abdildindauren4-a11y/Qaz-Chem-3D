/* ============================================================================
 * Live 3D Apparatus Mechanics Engine (Three.js + GSAP + cannon-es)
 * Brings all 22 Blender PBR .glb chemistry instruments to life via direct 3D
 * clicks & drags — zero dead statues, zero text-button crutches!
 * ============================================================================ */
import * as THREE from "three";
import gsap from "gsap";
import { drawLiveDisplay, makeLiveDisplay } from "./labUpgrades.js";
import { playLabSound } from "../../engines/labSoundEffects.js";

function findNode(root, pattern) {
  let found = null;
  root.traverse((o) => {
    if (!found && pattern.test(o.name || "")) found = o;
  });
  return found;
}

function findNodes(root, pattern) {
  const list = [];
  root.traverse((o) => {
    if (pattern.test(o.name || "")) list.push(o);
  });
  return list;
}

function recordBaseY(mesh) {
  if (!mesh) return null;
  if (!mesh.geometry?.boundingBox) mesh.geometry?.computeBoundingBox?.();
  const minY = mesh.geometry?.boundingBox?.min.y ?? 0;
  return {
    posY: mesh.position.y,
    scaleY: mesh.scale.y,
    minY,
  };
}

function setLiquidFill(mesh, base, frac) {
  if (!mesh || !base) return;
  const f = Math.max(0.02, Math.min(1.35, frac));
  mesh.visible = frac > 0.025;
  mesh.scale.y = base.scaleY * f;
  mesh.position.y = base.posY + base.minY * base.scaleY * (1 - f);
}

function makeBubbleEmitter(count = 24, radius = 0.022, height = 0.11, color = 0xf8fafc) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.0032, 8, 8);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
  });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    const r = Math.sqrt(Math.random()) * radius;
    const a = Math.random() * Math.PI * 2;
    m.position.set(Math.cos(a) * r, Math.random() * height, Math.sin(a) * r);
    m.userData = { speed: 0.05 + Math.random() * 0.08, height, r, a };
    group.add(m);
  }
  group.visible = false;
  return group;
}

/**
 * Attach interactive 3D state & animations to any apparatus root (either inside
 * chemlab_room.glb with prefixes like `Kipp_`, `Instr_Hoffmann_`, `Balance_`,
 * or standalone `.glb` scenes on the 3D Workbench!).
 */
export function attachLiveMechanics(root, sceneForParticles) {
  const state = {
    kippOpen: false,
    kippLevel: 0, // 0 = closed (acid up), 1 = open (acid touches Zn, H2 bubbles)
    hoffmannOn: false,
    hoffmannProgress: 0, // 0..1 (H2 = 2x O2!)
    sepShaken: false,
    sepOpen: false,
    sepDrained: 0, // 0..1
    buchnerOn: false,
    buchnerProgress: 0,
    rotavapOn: false,
    rotavapProgress: 0,
    soxhletOn: false,
    soxhletCycle: 0,
    uvIndex: 0,
    uvScanning: false,
    centrifugeOpen: false,
    centrifugeOn: false,
    centrifugeRpm: 0,
    calorimeterFired: false,
    calorimeterTemp: 22.0,
    mortarGrinding: 0,
    crucibleHeated: false,
    dewarOpen: false,
    balanceOpen: false,
    balanceMass: 0.0,
    balanceTared: true,
    distillOn: false,
    distillProgress: 0,
    refs: {},
    lcds: {},
    emitters: [],
    // Тәжірибе параметрлері (дайын тәжірибелер өз мәндерін береді; әйтпесе әдепкі мәндер)
    p: {},
  };

  // 1. KIPP'S APPARATUS (Zn + 2HCl -> ZnCl2 + H2↑)
  const kippValve = findNode(root, /Gas_ValveHandle|Gas_Stopcock/);
  const kippUpper = findNode(root, /Kipps_AcidUpper/);
  const kippLower = findNode(root, /Kipps_AcidLower/);
  if (kippValve || kippUpper) {
    const bUp = recordBaseY(kippUpper);
    const bLo = recordBaseY(kippLower);
    let bubbles = null;
    if (kippLower && sceneForParticles) {
      const box = new THREE.Box3().setFromObject(kippLower);
      const c = box.getCenter(new THREE.Vector3());
      bubbles = makeBubbleEmitter(28, 0.038, 0.12, 0xe2e8f0);
      bubbles.position.set(c.x, box.min.y + 0.02, c.z);
      sceneForParticles.add(bubbles);
      state.emitters.push(bubbles);
    }
    state.refs.kipp = { kippValve, kippUpper, kippLower, bUp, bLo, bubbles };
  }

  // 2. HOFFMANN VOLTAMETER (2H2O -> 2H2↑ + O2↑, 2:1 volume!)
  const hoffH2 = findNode(root, /Electrolyte_Cathode_H2/);
  const hoffO2 = findNode(root, /Electrolyte_Anode_O2/);
  const hoffRes = findNode(root, /Reservoir_Liq/);
  const hoffLcdMesh = findNode(root, /PSU_LCD/);
  if (hoffH2 && hoffO2) {
    const bH2 = recordBaseY(hoffH2);
    const bO2 = recordBaseY(hoffO2);
    const bRes = recordBaseY(hoffRes);
    if (hoffLcdMesh) state.lcds.hoffmann = makeLiveDisplay(hoffLcdMesh, "V");
    let bubH2 = null;
    let bubO2 = null;
    if (sceneForParticles) {
      const box1 = new THREE.Box3().setFromObject(hoffH2);
      const c1 = box1.getCenter(new THREE.Vector3());
      bubH2 = makeBubbleEmitter(26, 0.008, 0.16, 0xf8fafc);
      bubH2.position.set(c1.x, box1.min.y + 0.01, c1.z);
      const box2 = new THREE.Box3().setFromObject(hoffO2);
      const c2 = box2.getCenter(new THREE.Vector3());
      bubO2 = makeBubbleEmitter(13, 0.008, 0.16, 0xbae6fd);
      bubO2.position.set(c2.x, box2.min.y + 0.01, c2.z);
      sceneForParticles.add(bubH2, bubO2);
      state.emitters.push(bubH2, bubO2);
    }
    state.refs.hoffmann = { hoffH2, hoffO2, hoffRes, bH2, bO2, bRes, bubH2, bubO2 };
  }

  // 3. SEPARATORY FUNNEL (Liquid-Liquid Extraction I2 in CCl4)
  const sepHandle = findNode(root, /Sep_StopcockHandle|Sep_StopcockPlug/);
  const sepLower = findNode(root, /Phase_Lower_CCl4_I2/);
  const sepUpper = findNode(root, /Phase_Upper_Aqueous/);
  const sepOut = findNode(root, /Extracted_Organic/);
  const sepBody = findNode(root, /SepFunnel_Body/);
  if (sepLower || sepBody) {
    const bLow = recordBaseY(sepLower);
    const bOut = recordBaseY(sepOut);
    if (sepOut && bOut) setLiquidFill(sepOut, bOut, 0.08);
    state.refs.sepFunnel = { sepHandle, sepLower, sepUpper, sepOut, sepBody, bLow, bOut };
  }

  // 4. BUCHNER VACUUM FILTRATION (PbI2 golden filter cake + clear filtrate)
  const buchFiltrate = findNode(root, /Clear_Filtrate/);
  const buchCake = findNode(root, /PbI2_FilterCake/);
  if (buchFiltrate || buchCake) {
    const bFil = recordBaseY(buchFiltrate);
    const bCake = recordBaseY(buchCake);
    if (buchFiltrate && bFil) setLiquidFill(buchFiltrate, bFil, 0.12);
    if (buchCake && bCake) setLiquidFill(buchCake, bCake, 0.08);
    state.refs.buchner = { buchFiltrate, buchCake, bFil, bCake };
  }

  // 5. ROTARY EVAPORATOR (Spinning flask + LCD + distillate)
  const rotaFlask = findNode(root, /Evaporating_Flask/);
  const rotaSolvent = findNode(root, /Evap_SolventGold/);
  const rotaRec = findNode(root, /Recovered_Distillate/);
  const rotaLcd = findNode(root, /Rotavap_LCD/);
  if (rotaFlask) {
    const bSol = recordBaseY(rotaSolvent);
    const bRec = recordBaseY(rotaRec);
    if (rotaLcd) state.lcds.rotavap = makeLiveDisplay(rotaLcd, "RPM");
    if (rotaRec && bRec) setLiquidFill(rotaRec, bRec, 0.1);
    state.refs.rotavap = { rotaFlask, rotaSolvent, rotaRec, bSol, bRec };
  }

  // 6. SOXHLET EXTRACTOR
  const soxMantle = findNode(root, /Sox_Mantle/);
  const soxBoil = findNode(root, /Sox_ExtractBoiling/);
  const soxSample = findNode(root, /Botanical_Sample/);
  if (soxMantle || soxBoil) {
    state.refs.soxhlet = { soxMantle, soxBoil, soxSample };
  }

  // 7. UV-VIS SPECTROPHOTOMETER (Beer-Lambert A = e*c*l across 4 cuvettes!)
  const uvCarriage = findNode(root, /Cuvette_Carriage/);
  const uvBeam = findNode(root, /Optical_Beam_525nm/);
  const uvLcd = findNode(root, /Spectro_LCD/);
  const uvCuvettes = findNodes(root, /Quartz_Cuvette_\d|Cuvette_Sol_\d/);
  if (uvCarriage || uvLcd) {
    if (uvLcd) state.lcds.uv = makeLiveDisplay(uvLcd, "ABS");
    const baseX = uvCarriage ? uvCarriage.position.x : 0;
    const baseZ = uvCarriage ? uvCarriage.position.z : 0;
    state.refs.uv = { uvCarriage, uvBeam, uvCuvettes, baseX, baseZ };
  }

  // 8. LAB CENTRIFUGE (4000 RPM spinning rotor + safety lid + LCD)
  const centLid = findNode(root, /Safety_DomeLid/);
  const centRotor = findNode(root, /Rotor_Hub_6Place/);
  const centTubes = findNodes(root, /FalconTube_\d|Supernatant_\d|FalconCap_\d/);
  const centLcd = findNode(root, /Centrifuge_LCD/);
  if (centRotor || centLid) {
    if (centLcd) state.lcds.centrifuge = makeLiveDisplay(centLcd, "RPM");
    state.refs.centrifuge = {
      centLid,
      centRotor,
      centTubes,
      lidBaseRotX: centLid ? centLid.rotation.x : 0,
      lidBaseY: centLid ? centLid.position.y : 0,
      lidBaseX: centLid ? centLid.position.x : 0,
    };
  }

  // 9. BOMB CALORIMETER (Combustion ΔH + Stirrer + ΔT LCD)
  const calStirrer = findNode(root, /Stirrer_Shaft|Stirrer_Grip/);
  const calLcd = findNode(root, /Calorimeter_LCD/);
  if (calStirrer || calLcd) {
    if (calLcd) state.lcds.calorimeter = makeLiveDisplay(calLcd, "°C");
    state.refs.calorimeter = {
      calStirrer,
      baseY: calStirrer ? calStirrer.position.y : 0,
    };
  }

  // 10. MORTAR & PESTLE + CRUCIBLE
  const pestle = findNode(root, /Porcelain_Pestle/);
  const powder = findNode(root, /CuSO4_PowderBed/);
  const crucible = findNode(root, /Porcelain_Crucible/);
  const crucibleLid = findNode(root, /Crucible_Lid/);
  if (pestle || crucible) {
    state.refs.mortar = {
      pestle,
      powder,
      crucible,
      crucibleLid,
      pestlePos: pestle ? pestle.position.clone() : new THREE.Vector3(),
      pestleRot: pestle ? pestle.rotation.clone() : new THREE.Euler(),
    };
  }

  // 11. DEWAR LIQUID NITROGEN (-196 °C cryo mist + removable stopper)
  const dewarStopper = findNode(root, /Insulated_Stopper/);
  const dewarMists = findNodes(root, /Cryo_Mist_\d/);
  if (dewarStopper || dewarMists.length) {
    dewarMists.forEach((m) => {
      if (m.material) {
        m.material = m.material.clone();
        m.material.transparent = true;
      }
      m.userData.basePos = m.position.clone();
      m.userData.phase = Math.random() * Math.PI * 2;
    });
    state.refs.dewar = {
      dewarStopper,
      dewarMists,
      stopperBaseY: dewarStopper ? dewarStopper.position.y : 0,
    };
  }

  // 12. ANALYTICAL BALANCE (0.0001 g LCD + sliding glass draft shield + crystals)
  const balDoorR = findNode(root, /Shield_Right/);
  const balDoorL = findNode(root, /Shield_Left/);
  const balLcd = findNode(root, /Balance_LCD|Apparatus_BalanceLCD/);
  const balCrystals = findNodes(root, /Crystal_\d+/);
  if (balDoorR || balLcd) {
    if (balLcd) state.lcds.balance = makeLiveDisplay(balLcd, "g");
    state.balanceMass = 12.4805;
    state.refs.balance = {
      balDoorR,
      balDoorL,
      balCrystals,
      doorRBaseZ: balDoorR ? balDoorR.position.z : 0,
      doorLBaseZ: balDoorL ? balDoorL.position.z : 0,
    };
  }

  // 13. LIEBIG DISTILLATION
  const distMantle = findNode(root, /Heating_Mantle|Dist_HeatingMantle/);
  const distBoil = findNode(root, /Dist_BoilingLiquid|Boiling_Liquid/);
  const distPure = findNode(root, /Dist_Distillate|Distillate_Pure/);
  if (distMantle || distBoil) {
    const bBoil = recordBaseY(distBoil);
    const bPure = recordBaseY(distPure);
    state.refs.distill = { distMantle, distBoil, distPure, bBoil, bPure };
  }

  return state;
}

/**
 * Handle a direct 3D click/tap on any mesh inside the room or workbench.
 * Returns a concise Kazakh telemetry toast string if an apparatus reacted, or null.
 */
export function triggerApparatusClick(state, hitNames = [], muted = false) {
  if (!state || !hitNames.length) return null;
  // Тек ең алдыңғы тиген бөлік шешеді: бұрын барлық 5 тиген атау бірге тексерілетін, сондықтан
  // калориметрді басқанда артындағы ротавапор қосылатын
  for (const name of hitNames) {
    const r = handleApparatusHit(state, name, muted);
    if (r) return r;
  }
  return null;
}

function handleApparatusHit(state, joined, muted) {
  // 1. Kipp's Apparatus
  if (/Kipp_|Kipps_|Gas_Valve|Gas_Stopcock|Granule_/.test(joined) && state.refs.kipp) {
    state.kippOpen = !state.kippOpen;
    const { kippValve } = state.refs.kipp;
    if (kippValve) {
      gsap.to(kippValve.rotation, { y: state.kippOpen ? Math.PI / 2 : 0, duration: 0.35, ease: "power2.out" });
    }
    playLabSound(state.kippOpen ? "fizz" : "drop_solid", muted, 0.5);
    return state.kippOpen
      ? "Кипп шүмегі ашылды: HCl мырышқа жетті → Zn + 2HCl → ZnCl₂ + H₂↑"
      : "Кипп шүмегі жабылды: H₂ қысымы қышқылды жоғарғы шарға ығыстырды";
  }

  // 2. Hoffmann Voltameter
  if (/Hoffmann|Hoff_|GasTube_|Electrolyte_Cathode|Electrolyte_Anode|DC_PowerSupply|PSU_LCD|Tap_/.test(joined) && state.refs.hoffmann) {
    if (/Tap_/.test(joined)) {
      state.hoffmannProgress = 0;
      playLabSound("fizz", muted, 0.3);
      return "Гофман шүмектері ашылып, жиналған H₂ мен O₂ газдары шығарылды";
    }
    state.hoffmannOn = !state.hoffmannOn;
    playLabSound("fizz", muted, 0.5);
    return state.hoffmannOn
      ? "Электролиз қосылды (12 В): 2H₂O → 2H₂↑ (катод, 2 көлем) + O₂↑ (анод, 1 көлем)"
      : "Гофман электролизері тоқтатылды";
  }

  // 3. Separatory Funnel
  if (/SepFunnel|Sep_|Phase_Lower|Phase_Upper|Extracted_Organic/.test(joined) && state.refs.sepFunnel) {
    const { sepHandle, sepBody, sepLower, sepUpper } = state.refs.sepFunnel;
    if (/Sep_Stopcock/.test(joined) || state.sepShaken) {
      state.sepOpen = !state.sepOpen;
      if (sepHandle) {
        gsap.to(sepHandle.rotation, { z: state.sepOpen ? Math.PI / 2 : 0, duration: 0.3 });
      }
      playLabSound("pour", muted, 0.5);
      return state.sepOpen
        ? "Бөлгіш воронка шүмегі ашылды: төменгі тығыз органикалық фаза (I₂/CCl₄) стақанға ағуда"
        : "Шүмек жабылды: екі сұйық фаза шекарасынан дәл бөлінді";
    }
    state.sepShaken = true;
    if (sepBody) {
      gsap.fromTo(sepBody.rotation, { z: -0.18 }, { z: 0, duration: 0.7, ease: "elastic.out(1.2, 0.3)" });
    }
    if (sepLower?.material) sepLower.material.color.set("#9333ea");
    if (sepUpper?.material) sepUpper.material.color.set("#bae6fd");
    playLabSound("pour", muted, 0.7);
    return "Экстракция: шайқағанда I₂ судан CCl₄ органикалық қабатына өтті (күлгін түс). Енді шүмекті басыңыз!";
  }

  // 4. Buchner Vacuum Filtration
  if (/Buchner|Vacuum_|Clear_Filtrate|PbI2_FilterCake|Filter_Paper/.test(joined) && state.refs.buchner) {
    state.buchnerOn = !state.buchnerOn;
    if (state.buchnerProgress >= 0.95) state.buchnerProgress = 0.08;
    playLabSound("pour", muted, 0.4);
    return state.buchnerOn
      ? "Вакуумдық сүзу іске қосылды: PbI₂↓ сары тұнбасы сүзгіде қалып, мөлдір фильтрат жиналуда"
      : "Вакуум сорғышы өшірілді";
  }

  // 5. Rotary Evaporator
  if (/Rotavap|Evaporating_Flask|Evap_Solvent|Condenser_Helix|WaterBath/.test(joined) && state.refs.rotavap) {
    state.rotavapOn = !state.rotavapOn;
    if (state.rotavapProgress >= 0.95) state.rotavapProgress = 0.05;
    playLabSound("pour", muted, 0.3);
    return state.rotavapOn
      ? "Ротавапор қосылды (60 °C · 180 айн/мин): колба айналып, еріткіш вакуумда айдалуда"
      : "Ротавапор тоқтатылды";
  }

  // 6. Soxhlet Extractor
  if (/Soxhlet|Sox_|Allihn_|Cellulose_Thimble|Botanical_Sample/.test(joined) && state.refs.soxhlet) {
    state.soxhletOn = !state.soxhletOn;
    playLabSound("fizz", muted, 0.4);
    return state.soxhletOn
      ? "Сокслет экстракциясы: еріткіш қайнап, кері тоңазытқыштан үлгіге тамып, сифонмен айналуда"
      : "Сокслет қыздырғышы өшірілді";
  }

  // 7. UV-Vis Spectrophotometer
  if (/UVVis|Spectro_|Cuvette|Optical_Beam/.test(joined) && state.refs.uv) {
    state.uvIndex = (state.uvIndex + 1) % 4;
    const { uvCarriage, baseZ } = state.refs.uv;
    if (uvCarriage) {
      gsap.to(uvCarriage.position, { z: baseZ + (state.uvIndex - 1.5) * 0.018, duration: 0.35, ease: "power2.out" });
    }
    const concs = ["0.000 М (Бос)", "0.020 М", "0.040 М", "0.060 М"];
    const absVals = ["0.000", "0.284", "0.568", "0.852"];
    playLabSound("drop_solid", muted, 0.8);
    return `УФ-Спектрофотометр (λ = 525 нм): Кювета #${state.uvIndex + 1} (${concs[state.uvIndex]}) → A = ${absVals[state.uvIndex]}`;
  }

  // 8. Centrifuge
  if (/Centrifuge|Rotor_|FalconTube|Safety_DomeLid/.test(joined) && state.refs.centrifuge) {
    const { centLid, lidBaseRotX } = state.refs.centrifuge;
    if (/Safety_DomeLid/.test(joined) && !state.centrifugeOn) {
      state.centrifugeOpen = !state.centrifugeOpen;
      if (centLid) {
        gsap.to(centLid.rotation, { x: lidBaseRotX + (state.centrifugeOpen ? -0.85 : 0), duration: 0.45, ease: "power2.out" });
      }
      playLabSound("drop_solid", muted, 0.5);
      return state.centrifugeOpen ? "Центрифуга қақпағы ашылды" : "Центрифуга қақпағы жабылды";
    }
    state.centrifugeOpen = false;
    if (centLid) gsap.to(centLid.rotation, { x: lidBaseRotX, duration: 0.3 });
    state.centrifugeOn = !state.centrifugeOn;
    playLabSound("fizz", muted, 0.6);
    return state.centrifugeOn
      ? "Центрифуга қосылды (4000 айн/мин): центрден тепкіш күш тұнбаны сынауық түбіне тығыздауда"
      : "Центрифуга тежелуде";
  }

  // 9. Bomb Calorimeter
  if (/Calorimeter|Stirrer_|Thermometer_Head|Ignition_Post/.test(joined) && state.refs.calorimeter) {
    state.calorimeterFired = !state.calorimeterFired;
    if (!state.calorimeterFired) state.calorimeterTemp = 22.0;
    playLabSound(state.calorimeterFired ? "match_strike" : "drop_solid", muted, 0.5);
    return state.calorimeterFired
      ? "Калориметрде жану іске қосылды: ΔT = +5.84 °C → Q = C·ΔT (ΔH° = −393.5 кДж/моль)"
      : "Калориметр бастапқы 22.00 °C күйіне қайтарылды";
  }

  // 10. Mortar & Pestle / Crucible
  if (/Mortar|Porcelain_|CuSO4_Powder|Crucible|Evaporating_Dish/.test(joined) && state.refs.mortar) {
    if (/Crucible/.test(joined)) {
      state.crucibleHeated = !state.crucibleHeated;
      const { crucibleLid } = state.refs.mortar;
      if (crucibleLid) {
        gsap.to(crucibleLid.position, { y: crucibleLid.position.y + (state.crucibleHeated ? 0.035 : -0.035), duration: 0.35 });
      }
      playLabSound("drop_solid", muted, 0.6);
      return state.crucibleHeated
        ? "Фарфор тигель ашылды: CuSO₄·5H₂O (көк) → CuSO₄ (ақ сусыз тұз) + 5H₂O↑"
        : "Тигель қақпағы жабылды";
    }
    state.mortarGrinding = 2.4;
    const { powder } = state.refs.mortar;
    if (powder) {
      gsap.to(powder.scale, { x: 1.12, z: 1.12, y: 0.72, duration: 0.8, yoyo: true, repeat: 1 });
    }
    playLabSound("match_strike", muted, 0.4);
    return "Келі-келсап: CuSO₄·5H₂O кристалдары ұсақ ұнтаққа үгітілуде (жанасу беті ұлғаяды)";
  }

  // 11. Dewar Liquid Nitrogen
  if (/Dewar|Cryo_|Insulated_Stopper|Canister_Stem/.test(joined) && state.refs.dewar) {
    state.dewarOpen = !state.dewarOpen;
    const { dewarStopper, stopperBaseY } = state.refs.dewar;
    if (dewarStopper) {
      gsap.to(dewarStopper.position, { y: stopperBaseY + (state.dewarOpen ? 0.14 : 0), duration: 0.45, ease: "power2.out" });
    }
    playLabSound("fizz", muted, 0.2);
    return state.dewarOpen
      ? "Дьюар ыдысы ашылды: сұйық азот N₂(с) қайнап (−196 °C), криогендік тұман бөлінуде!"
      : "Дьюар тығыны жабылды";
  }

  // 12. Analytical Balance
  if (/Balance|Shield_|Weighing_Pan|Watch_Glass|Crystal_/.test(joined) && state.refs.balance) {
    const { balDoorR, doorRBaseZ, balCrystals } = state.refs.balance;
    if (/Watch_Glass|Crystal_|Weighing_Pan/.test(joined)) {
      state.balanceMass = Number(((state.balanceMass + 1.25) % 18.5 + 1.1204).toFixed(4));
      balCrystals.forEach((c, idx) => {
        c.visible = idx < Math.round(state.balanceMass);
      });
      playLabSound("drop_solid", muted, 0.7);
      return `Аналитикалық таразы: сағат әйнегіндегі реактив массасы = ${state.balanceMass.toFixed(4)} г`;
    }
    if (/Balance_FrontConsole|Balance_LCD/.test(joined)) {
      state.balanceMass = 0.0;
      playLabSound("drop_solid", muted, 0.9);
      return "Таразы «TARE» (0.0000 г) нөлге келтірілді";
    }
    state.balanceOpen = !state.balanceOpen;
    if (balDoorR) {
      gsap.to(balDoorR.position, { z: doorRBaseZ + (state.balanceOpen ? -0.11 : 0), duration: 0.4, ease: "power2.out" });
    }
    if (!state.balanceOpen && state.balanceMass === 0) state.balanceMass = 12.4805;
    playLabSound("drop_solid", muted, 0.5);
    return state.balanceOpen
      ? "Таразының шыны есігі ашылды: үлгіні салу үшін табақшаны басыңыз"
      : `Шыны желқалқа жабылды: дәл масса = ${state.balanceMass.toFixed(4)} г`;
  }

  // 13. Liebig Distillation
  if (/Dist_|Boiling_RBF|Condenser_|Heating_Mantle|Receiving_Flask/.test(joined) && state.refs.distill) {
    state.distillOn = !state.distillOn;
    playLabSound("fizz", muted, 0.5);
    return state.distillOn
      ? "Либих айдау қондырғысы қосылды (100 °C): бу тоңазытқышта конденсацияланып, таза дистиллят жиналуда"
      : "Либих қыздырғышы өшірілді";
  }

  return null;
}

/**
 * Per-frame 60 FPS animation update for all active 3D apparatus mechanics.
 */
export function updateApparatusMechanics(state, dt, elapsed) {
  if (!state) return;

  // Update bubble emitters
  for (const em of state.emitters) {
    if (!em.visible) continue;
    for (const b of em.children) {
      b.position.y += b.userData.speed * dt * 1.5;
      b.position.x = Math.cos(b.userData.a + elapsed * 3) * b.userData.r;
      if (b.position.y > b.userData.height) b.position.y = 0.004;
    }
  }

  // 1. Kipp's Apparatus
  if (state.refs.kipp) {
    const { kippUpper, kippLower, bUp, bLo, bubbles } = state.refs.kipp;
    const target = state.kippOpen ? 1 : 0;
    state.kippLevel += (target - state.kippLevel) * Math.min(1, dt * 2.5);
    setLiquidFill(kippUpper, bUp, 1.0 - state.kippLevel * 0.55);
    setLiquidFill(kippLower, bLo, 0.45 + state.kippLevel * 0.65);
    if (bubbles) bubbles.visible = state.kippLevel > 0.35;
  }

  // 2. Hoffmann Voltameter (2:1 H2:O2 gas displacement!)
  if (state.refs.hoffmann) {
    const { hoffH2, hoffO2, hoffRes, bH2, bO2, bRes, bubH2, bubO2 } = state.refs.hoffmann;
    if (state.hoffmannOn) {
      state.hoffmannProgress = Math.min(1, state.hoffmannProgress + dt * (state.p.hoffRate ?? 0.09));
    }
    setLiquidFill(hoffH2, bH2, 1.0 - state.hoffmannProgress * 0.68); // 2 volumes H2!
    setLiquidFill(hoffO2, bO2, 1.0 - state.hoffmannProgress * 0.68 * (state.p.hoffAnodeRatio ?? 0.5)); // 1 volume O2!
    setLiquidFill(hoffRes, bRes, 0.55 + state.hoffmannProgress * 0.45);
    if (bubH2) bubH2.visible = state.hoffmannOn && state.hoffmannProgress < 0.99;
    if (bubO2) bubO2.visible = state.hoffmannOn && state.hoffmannProgress < 0.99;
    if (state.lcds.hoffmann) {
      const full = state.p.hoffFullMl ?? 24;
      const h2Ml = (state.hoffmannProgress * full).toFixed(1);
      const o2Ml = (state.hoffmannProgress * full * (state.p.hoffAnodeRatio ?? 0.5)).toFixed(1);
      drawLiveDisplay(
        state.lcds.hoffmann,
        state.hoffmannOn ? `${(state.p.hoffVolt ?? 12).toFixed(1)} V` : "0.0 V",
        `H2:${h2Ml} ${state.p.hoffAnodeGas || "O2"}:${o2Ml}mL`
      );
    }
  }

  // 3. Separatory Funnel
  if (state.refs.sepFunnel) {
    const { sepLower, sepOut, bLow, bOut } = state.refs.sepFunnel;
    if (state.sepOpen && state.sepDrained < 1) {
      state.sepDrained = Math.min(1, state.sepDrained + dt * 0.32);
      if (state.sepDrained >= 1) state.sepOpen = false;
    }
    setLiquidFill(sepLower, bLow, 1.0 - state.sepDrained * 0.94);
    setLiquidFill(sepOut, bOut, 0.08 + state.sepDrained * 0.88);
  }

  // 4. Buchner Filtration
  if (state.refs.buchner) {
    const { buchFiltrate, buchCake, bFil, bCake } = state.refs.buchner;
    if (state.buchnerOn && state.buchnerProgress < 1) {
      state.buchnerProgress = Math.min(1, state.buchnerProgress + dt * (state.p.buchRate ?? 0.25));
    }
    setLiquidFill(buchFiltrate, bFil, 0.12 + state.buchnerProgress * 0.85);
    setLiquidFill(buchCake, bCake, 0.08 + state.buchnerProgress * 0.92);
  }

  // 5. Rotary Evaporator
  if (state.refs.rotavap) {
    const { rotaFlask, rotaSolvent, rotaRec, bSol, bRec } = state.refs.rotavap;
    if (state.rotavapOn) {
      if (rotaFlask) rotaFlask.rotation.y += dt * 7.5 * ((state.p.rotaRpm ?? 180) / 180);
      state.rotavapProgress = Math.min(1, state.rotavapProgress + dt * (state.p.rotaRate ?? 0.1));
    }
    setLiquidFill(rotaSolvent, bSol, 1.0 - state.rotavapProgress * 0.55);
    setLiquidFill(rotaRec, bRec, 0.1 + state.rotavapProgress * 0.85);
    if (state.lcds.rotavap) {
      drawLiveDisplay(
        state.lcds.rotavap,
        state.rotavapOn ? `${state.p.rotaRpm ?? 180}` : "OFF",
        state.rotavapOn ? `${state.p.rotaBath ?? 60}°C · ${state.p.rotaMbar ?? 120}mbar` : "STANDBY"
      );
    }
  }

  // 6. Soxhlet Extractor
  if (state.refs.soxhlet) {
    const { soxMantle, soxBoil } = state.refs.soxhlet;
    if (soxMantle?.material?.emissive) {
      const glow = state.soxhletOn ? 0.65 + Math.sin(elapsed * 4) * 0.1 : 0;
      soxMantle.material.emissive.setRGB(glow, glow * 0.22, 0.02);
    }
    if (soxBoil && state.soxhletOn) {
      soxBoil.rotation.y += dt * 3.5;
    }
  }

  // 7. UV-Vis Spectrophotometer
  if (state.refs.uv) {
    const { uvBeam } = state.refs.uv;
    const absVals = state.p.uvAbs || ["0.000", "0.284", "0.568", "0.852"];
    if (uvBeam?.material) {
      uvBeam.material.opacity = 0.45 + Math.sin(elapsed * 8) * 0.18;
    }
    if (state.lcds.uv) {
      const shown = state.p.uvLive != null ? state.p.uvLive : absVals[state.uvIndex];
      drawLiveDisplay(state.lcds.uv, `A=${shown}`, `${state.p.uvNm ?? 525}nm · #${state.uvIndex + 1}`);
    }
  }

  // 8. Lab Centrifuge
  if (state.refs.centrifuge) {
    const { centRotor, centTubes } = state.refs.centrifuge;
    const targetRpm = state.centrifugeOn ? state.p.centRpm ?? 4000 : 0;
    state.centrifugeRpm += (targetRpm - state.centrifugeRpm) * Math.min(1, dt * 2.2);
    if (state.centrifugeRpm > 5) {
      const angVel = (state.centrifugeRpm / 4000) * 26 * dt;
      // теңгерілмеген ротор — бүкіл аспап дірілдейді
      if (state.p.centImbalance && state.refs.centrifuge.centLid) {
        state.refs.centrifuge.centLid.position.x = state.refs.centrifuge.lidBaseX + Math.sin(elapsed * 60) * 0.004 * (state.centrifugeRpm / 1500);
      }
      if (centRotor) centRotor.rotation.y += angVel;
      centTubes.forEach((t) => {
        if (t.parent !== centRotor) t.rotation.y += angVel;
      });
    }
    if (state.lcds.centrifuge) {
      drawLiveDisplay(
        state.lcds.centrifuge,
        `${Math.round(state.centrifugeRpm)}`,
        state.p.centImbalance && state.centrifugeRpm > 300 ? "IMBALANCE!" : state.centrifugeOpen ? "LID OPEN" : "RPM · RCF"
      );
    }
  }

  // 9. Bomb Calorimeter
  if (state.refs.calorimeter) {
    const { calStirrer, baseY } = state.refs.calorimeter;
    if (state.calorimeterFired) {
      state.calorimeterTemp += ((state.p.calTarget ?? 27.84) - state.calorimeterTemp) * Math.min(1, dt * (state.p.calRate ?? 1.4));
      if (calStirrer) {
        calStirrer.position.y = baseY + Math.sin(elapsed * 10) * 0.012;
      }
    }
    if (state.lcds.calorimeter) {
      drawLiveDisplay(
        state.lcds.calorimeter,
        `${state.calorimeterTemp.toFixed(2)}°`,
        state.calorimeterFired ? `dT +${(state.calorimeterTemp - (state.p.calStart ?? 22)).toFixed(2)} K` : "READY"
      );
    }
  }

  // 10. Mortar & Pestle Grinding
  if (state.refs.mortar && state.mortarGrinding > 0) {
    state.mortarGrinding = Math.max(0, state.mortarGrinding - dt);
    const { pestle, pestlePos } = state.refs.mortar;
    if (pestle) {
      pestle.position.x = pestlePos.x + Math.cos(elapsed * 12) * 0.016;
      pestle.position.z = pestlePos.z + Math.sin(elapsed * 12) * 0.016;
      pestle.rotation.z = Math.sin(elapsed * 12) * 0.18;
    }
  }

  // 11. Dewar Cryogenic Mist (-196 °C)
  if (state.refs.dewar) {
    const { dewarMists } = state.refs.dewar;
    dewarMists.forEach((m, idx) => {
      const bp = m.userData.basePos;
      if (state.dewarOpen) {
        m.visible = true;
        const wave = ((elapsed * 0.7 + idx * 0.22) % 1);
        m.position.y = bp.y + 0.04 + wave * 0.14;
        m.scale.setScalar(1 + wave * 1.45);
        if (m.material) m.material.opacity = 0.52 * (1 - wave * 0.75);
      } else {
        m.position.copy(bp);
        m.scale.setScalar(0.85);
        if (m.material) m.material.opacity = 0.16;
      }
    });
  }

  // 12. Analytical Balance LCD
  if (state.lcds.balance) {
    const jitter = state.balanceOpen ? (Math.sin(elapsed * 9) * 0.0018) : 0;
    const shown = Math.max(0, state.balanceMass + jitter).toFixed(4);
    drawLiveDisplay(
      state.lcds.balance,
      `${shown} g`,
      state.balanceOpen ? "SHIELD OPEN" : "STABLE · 0.1mg"
    );
  }

  // 13. Liebig Distillation
  if (state.refs.distill) {
    const { distMantle, distBoil, distPure, bBoil, bPure } = state.refs.distill;
    if (state.distillOn) {
      state.distillProgress = Math.min(1, state.distillProgress + dt * (state.p.distRate ?? 0.12));
    }
    if (distMantle?.material?.emissive) {
      const g = state.distillOn ? 0.7 : 0;
      distMantle.material.emissive.setRGB(g, g * 0.2, 0.02);
    }
    setLiquidFill(distBoil, bBoil, 1.0 - state.distillProgress * 0.45);
    setLiquidFill(distPure, bPure, 0.15 + state.distillProgress * 0.85);
  }
}
