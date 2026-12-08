/* ============================================================================
 * Photorealistic Modular 3D Glassware & Apparatus Builders
 * Matches NOBOOK (v2_12s, v3_06s) & BEAKER/CHEMIST (v4_06s) studio photography!
 * ============================================================================ */
import * as THREE from "three";
import {
  createBorosilicateMaterial,
  createGraduationScaleTexture,
} from "./borosilicateGlass.js";

function makeWireGauzeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#334155";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // White ceramic heat-diffuser circle in center (exact v3_06s wire gauze!)
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 86);
  g.addColorStop(0, "rgba(248, 250, 252, 0.95)");
  g.addColorStop(0.82, "rgba(226, 232, 240, 0.88)");
  g.addColorStop(1, "rgba(226, 232, 240, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 1. Chrome Retort Stand + Bosshead Clamp + Woven Wire-Mesh Asbestos Ring (v3_06s & v2_12s) */
export function buildPhotorealRetortStand() {
  const group = new THREE.Group();
  group.name = "RetortStand3D";

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.14,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.68,
    roughness: 0.28,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.35,
  });

  // Beveled Rectangular Steel Base
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.15), baseMat);
  base.position.set(0.05, 0.007, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Vertical Chrome Rod (left side of base)
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.48, 24), chromeMat);
  rod.position.set(-0.045, 0.245, 0);
  rod.castShadow = true;
  group.add(rod);

  // Lower Iron Ring + Woven Wire Gauze at y = 0.148 (alcohol lamp fits right underneath!)
  const ringBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 18), darkMetal);
  ringBoss.position.set(-0.045, 0.148, 0);
  const ringArm = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.095, 12), chromeMat);
  ringArm.rotation.z = Math.PI / 2;
  ringArm.position.set(0.0, 0.148, 0);
  const ironRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0038, 12, 36), darkMetal);
  ironRing.rotation.x = Math.PI / 2;
  ironRing.position.set(0.055, 0.148, 0);

  const gauzeMat = new THREE.MeshStandardMaterial({
    map: makeWireGauzeTexture(),
    roughness: 0.65,
    metalness: 0.25,
    emissive: new THREE.Color(0x000000),
  });
  const gauze = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.0025, 0.138), gauzeMat);
  gauze.position.set(0.055, 0.150, 0);
  group.add(ringBoss, ringArm, ironRing, gauze);

  // Upper Flask Neck Clamp at y = 0.275
  const upperBoss = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.024), darkMetal);
  upperBoss.position.set(-0.045, 0.275, 0);
  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 14), chromeMat);
  upperArm.rotation.z = Math.PI / 2;
  upperArm.position.set(0.002, 0.275, 0);
  const jawCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.023, 0.0055, 12, 28, Math.PI * 1.55),
    chromeMat
  );
  jawCollar.rotation.x = Math.PI / 2;
  jawCollar.rotation.z = -Math.PI * 0.28;
  jawCollar.position.set(0.055, 0.275, 0);
  group.add(upperBoss, upperArm, jawCollar);

  group.userData = {
    gauzeMat,
    snapPoint: new THREE.Vector3(0.055, 0.152, 0),
    lampPoint: new THREE.Vector3(0.055, 0, 0),
  };
  return group;
}

/** 2. Photorealistic Glass Alcohol Lamp with Twisted Cotton Wick & Flame (exact v3_06s.jpg!) */
export function buildPhotorealAlcoholLamp(lightBg = false, flameTex) {
  const group = new THREE.Group();
  group.name = "AlcoholLamp3D";

  const glassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.15 });

  // Faceted / curved bulbous glass alcohol lamp profile (LatheGeometry)
  const pts = [
    new THREE.Vector2(0.0, 0.002),
    new THREE.Vector2(0.036, 0.002),
    new THREE.Vector2(0.042, 0.010),
    new THREE.Vector2(0.054, 0.036),
    new THREE.Vector2(0.050, 0.056),
    new THREE.Vector2(0.024, 0.074),
    new THREE.Vector2(0.017, 0.078),
    new THREE.Vector2(0.017, 0.094),
  ];
  const bulbGeo = new THREE.LatheGeometry(pts, 40);
  const bulb = new THREE.Mesh(bulbGeo, glassMat);
  bulb.name = "AlcoholLamp3D_Bulb";
  group.add(bulb);

  // Liquid ethanol inside bulb
  const ethPts = [
    new THREE.Vector2(0.0, 0.005),
    new THREE.Vector2(0.034, 0.005),
    new THREE.Vector2(0.049, 0.034),
    new THREE.Vector2(0.045, 0.048),
    new THREE.Vector2(0.0, 0.048),
  ];
  const ethMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.06,
    transparent: true,
    opacity: 0.42,
    ior: 1.36,
  });
  const ethanol = new THREE.Mesh(new THREE.LatheGeometry(ethPts, 32), ethMat);
  group.add(ethanol);

  // White Ceramic Wick Holder Collar
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.018, 24), collarMat);
  collar.position.y = 0.095;
  collar.name = "AlcoholLamp3D_Collar";
  group.add(collar);

  // Curved Braided White Cotton Wick (inside reservoir + protruding wick tip — exact v3_06s!)
  const wickCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.018, 0.009, 0.005),
    new THREE.Vector3(0.014, 0.028, -0.004),
    new THREE.Vector3(-0.004, 0.062, 0),
    new THREE.Vector3(0.0, 0.095, 0),
    new THREE.Vector3(0.0, 0.112, 0),
  ]);
  const wick = new THREE.Mesh(
    new THREE.TubeGeometry(wickCurve, 28, 0.0038, 10, false),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
  );
  wick.name = "AlcoholLamp3D_Wick";
  group.add(wick);

  // Multi-Zone Glowing Flame Sprite (Blue core + Orange crown!)
  const spriteMat = new THREE.SpriteMaterial({
    map: flameTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameSprite = new THREE.Sprite(spriteMat);
  flameSprite.position.set(0, 0.132, 0);
  flameSprite.scale.set(0.056, 0.082, 1);
  flameSprite.visible = false;
  group.add(flameSprite);

  // Removable Glass Snuffer Cap (parked beside lamp when lit)
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.021, 0.038, 24),
    glassMat
  );
  cap.position.set(0.068, 0.019, 0.02);
  cap.name = "AlcoholLamp3D_Cap";
  group.add(cap);

  group.userData = { flameSprite, spriteMat, cap };
  return group;
}

/** 3. Photorealistic Graduated Borosilicate Beaker (250 mL / 350 mL — v2_12s & v4_06s!) */
export function buildPhotorealBeaker({
  radius = 0.054,
  height = 0.138,
  maxMl = 350,
  lightBg = false,
} = {}) {
  const group = new THREE.Group();
  group.name = "MainBeaker3D";

  const glassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.1 });

  // Outer Cylinder Wall (open-ended so top looks crisp!) + Thick Glass Base Disc + Rolled Lip Torus
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.985, height, 48, 1, true),
    glassMat
  );
  wall.position.y = height / 2 + 0.004;
  wall.name = "MainBeaker3D_Wall";
  wall.renderOrder = 4;

  const bottomDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.985, radius * 0.96, 0.006, 48),
    createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.45 })
  );
  bottomDisc.position.y = 0.003;
  bottomDisc.renderOrder = 3;

  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.0024, 14, 48),
    createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.5 })
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = height + 0.004;
  lip.renderOrder = 5;

  // Etched Volumetric Scale Overlay (50..350 mL)
  const scaleTex = createGraduationScaleTexture({
    maxMl,
    stepMl: maxMl === 350 ? 50 : 50,
    labelTitle: `${maxMl} мл`,
    subBrand: "QAZCHEM 3.3",
    darkInk: lightBg,
  });
  const scaleMat = new THREE.MeshBasicMaterial({
    map: scaleTex,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const scaleCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radius + 0.0005,
      radius * 0.985 + 0.0005,
      height * 0.88,
      40,
      1,
      true,
      -Math.PI * 0.34,
      Math.PI * 0.68
    ),
    scaleMat
  );
  scaleCyl.position.y = height * 0.49;
  scaleCyl.renderOrder = 6;

  // Internal Refractive Liquid Body + Glistening Meniscus Surface Disc!
  const liqMaxH = height * 0.88;
  const liqGeo = new THREE.CylinderGeometry(radius * 0.955, radius * 0.945, liqMaxH, 44);
  // Shift geometry origin to bottom (y = 0..liqMaxH) so scaling y grows strictly upward!
  liqGeo.translate(0, liqMaxH / 2, 0);

  const liqMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xdbeafe),
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: lightBg ? 0.52 : 0.46,
    ior: 1.333,
    reflectivity: 0.9,
    clearcoat: 1.0,
  });
  const liquid = new THREE.Mesh(liqGeo, liqMat);
  liquid.position.y = 0.006;
  liquid.renderOrder = 2;

  // Bright Meniscus Rim Ring (rides right on top of liquid!)
  const meniscusMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const meniscus = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.952, 44), meniscusMat);
  meniscus.rotation.x = -Math.PI / 2;
  meniscus.position.y = 0.05;
  meniscus.renderOrder = 3;

  // Soft Studio Contact Shadow Disc right beneath the thick glass base (crucial on white BEAKER floor!)
  const sc = document.createElement("canvas");
  sc.width = 128;
  sc.height = 128;
  const sctx = sc.getContext("2d");
  const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sg.addColorStop(0, lightBg ? "rgba(15, 23, 42, 0.34)" : "rgba(0, 0, 0, 0.42)");
  sg.addColorStop(0.58, lightBg ? "rgba(15, 23, 42, 0.14)" : "rgba(0, 0, 0, 0.18)");
  sg.addColorStop(1, "rgba(15, 23, 42, 0)");
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.38, 40),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(sc),
      transparent: true,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.0006;
  shadowDisc.renderOrder = 1;

  group.add(shadowDisc, bottomDisc, liquid, meniscus, wall, lip, scaleCyl);
  group.userData = {
    liquid,
    liqMat,
    meniscus,
    meniscusMat,
    wall,
    scaleCyl,
    liqMaxH,
    radius,
    height,
  };
  return group;
}

/** 4. Overhead Burette Tip with Blue PTFE Stopcock (exact v4_06s.jpg BEAKER dispenser!) */
export function buildOverheadStopcockDispenser(lightBg = true) {
  const group = new THREE.Group();
  group.name = "OverheadBurette3D";

  const glassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.2 });
  const bluePtfe = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.28,
    metalness: 0.08,
  });

  // Upper glass funnel/burette barrel
  const upperTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.008, 0.14, 28, 1, true),
    glassMat
  );
  upperTube.position.y = 0.095;

  // Stopcock glass sleeve
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0095, 0.0095, 0.044, 24),
    glassMat
  );
  sleeve.rotation.z = Math.PI / 2;
  sleeve.position.y = 0.022;

  // Iconic Blue PTFE Stopcock Plug + Handle (rotates when pouring!)
  const plugGroup = new THREE.Group();
  plugGroup.position.y = 0.022;
  const plug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0078, 0.0078, 0.072, 24),
    bluePtfe
  );
  plug.rotation.z = Math.PI / 2;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.006), bluePtfe);
  handle.position.x = -0.036;
  plugGroup.add(plug, handle);
  plugGroup.name = "OverheadStopcockPlug";

  // Lower capillary drip tip
  const lowerTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0065, 0.0028, 0.056, 24, 1, true),
    glassMat
  );
  lowerTip.position.y = -0.022;

  group.add(upperTube, sleeve, plugGroup, lowerTip);
  group.userData = { plugGroup, tipOffsetY: -0.05 };
  return group;
}

/** 5. Red-Silicone Bulb Glass Dropper Pipette (exact v2_12s.jpg!) */
export function buildPhotorealDropper(lightBg = false) {
  const group = new THREE.Group();
  group.name = "Dropper3D";

  const glassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.2 });
  const bulbMat = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    roughness: 0.32,
    clearcoat: 0.4,
  });

  // Red/Orange Silicone Squeeze Bulb
  const bulbPts = [
    new THREE.Vector2(0.007, 0.092),
    new THREE.Vector2(0.012, 0.104),
    new THREE.Vector2(0.011, 0.128),
    new THREE.Vector2(0.005, 0.140),
    new THREE.Vector2(0.0, 0.142),
  ];
  const bulb = new THREE.Mesh(new THREE.LatheGeometry(bulbPts, 24), bulbMat);
  bulb.name = "Dropper3D";

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 20), bulbMat);
  collar.position.y = 0.090;
  collar.name = "Dropper3D";

  // Tapered Glass Pipette Tube
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0052, 0.0018, 0.09, 20, 1, true),
    glassMat
  );
  tube.position.y = 0.045;
  tube.name = "Dropper3D";

  // Liquid column inside dropper tip
  const liqGeo = new THREE.CylinderGeometry(0.0042, 0.0015, 0.055, 16);
  liqGeo.translate(0, 0.0275, 0);
  const liqMat = new THREE.MeshPhysicalMaterial({
    color: 0xec4899,
    transparent: true,
    opacity: 0.82,
    roughness: 0.1,
  });
  const tipLiq = new THREE.Mesh(liqGeo, liqMat);
  tipLiq.position.y = 0.004;
  tipLiq.visible = false;

  group.add(bulb, collar, tube, tipLiq);
  group.userData = { bulb, tipLiq, liqMat, loadedChem: null };
  return group;
}

/** 6. Printed Wooden Matchbox ("Matches / СІРІҢКЕ") + Draggable Matchstick (exact v2_02s.jpg!) */
export function buildPhotorealMatchbox(flameTex) {
  const boxGroup = new THREE.Group();
  boxGroup.name = "Matchbox3D";

  // Top Printed Cover Texture
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fef3c7";
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = "#b91c1c";
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 136);
  ctx.fillStyle = "#991b1b";
  ctx.font = "700 30px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("СІРІҢКЕ", 128, 78);
  ctx.font = "600 18px sans-serif";
  ctx.fillStyle = "#78350f";
  ctx.fillText("SAFETY MATCHES", 128, 108);
  const topTex = new THREE.CanvasTexture(c);
  topTex.colorSpace = THREE.SRGBColorSpace;

  const strikerMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.55 });

  const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.020, 0.048), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    strikerMat,
    strikerMat,
  ]);
  boxMesh.position.y = 0.010;
  boxMesh.castShadow = true;
  boxMesh.name = "Matchbox3D";
  boxGroup.add(boxMesh);

  // Separate Draggable Matchstick
  const stickGroup = new THREE.Group();
  stickGroup.name = "Matchstick3D";
  const wood = new THREE.Mesh(
    new THREE.BoxGeometry(0.058, 0.0032, 0.0032),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.75 })
  );
  const redHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.0044, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  );
  redHead.scale.set(1.35, 1, 1);
  redHead.position.x = 0.03;

  const mFlame = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flameTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  mFlame.position.set(0.03, 0.022, 0);
  mFlame.scale.set(0.032, 0.048, 1);
  mFlame.visible = false;

  stickGroup.add(wood, redHead, mFlame);
  stickGroup.traverse((o) => {
    o.name = "Matchstick3D";
  });

  return { boxGroup, stickGroup, matchFlame: mFlame };
}

/** 7. Photorealistic Ground-Glass Stoppered Reagent Bottle (exact v2_12s.jpg "Litmus" bottle!) */
export function buildPhotorealStopperedBottle(chem, lightBg = false) {
  const group = new THREE.Group();
  group.name = `Bottle3D_${chem.id}`;
  group.userData = { kind: "reagent_bottle", chemId: chem.id, chem };

  const isSolid = chem.phase === "solid";
  const isAmber = chem.id === "HNO3" || chem.id === "AgNO3" || chem.id === "KMnO4";
  const glassMat = createBorosilicateMaterial({
    tint: isAmber ? 0x92400e : 0xf8fafc,
    lightBackground: lightBg,
    thickness: 1.15,
  });

  // Classic Lab Reagent Bottle Lathe Profile
  const r = isSolid ? 0.033 : 0.030;
  const h = 0.082;
  const neckR = isSolid ? 0.021 : 0.013;
  const pts = [
    new THREE.Vector2(0.0, 0.002),
    new THREE.Vector2(r * 0.94, 0.002),
    new THREE.Vector2(r, 0.008),
    new THREE.Vector2(r, h),
    new THREE.Vector2(r * 0.88, h + 0.012),
    new THREE.Vector2(neckR, h + 0.022),
    new THREE.Vector2(neckR, h + 0.040),
    new THREE.Vector2(neckR * 1.12, h + 0.043),
  ];
  const bottleMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), glassMat);
  bottleMesh.renderOrder = 4;
  group.add(bottleMesh);

  // Ground-Glass Flat-Head Stopper (lifts off when pouring!)
  const frostedMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    transparent: true,
    opacity: 0.72,
  });
  const stopperGroup = new THREE.Group();
  const plug = new THREE.Mesh(
    new THREE.CylinderGeometry(neckR * 0.92, neckR * 0.82, 0.022, 20),
    frostedMat
  );
  plug.position.y = h + 0.036;
  const flatFin = new THREE.Mesh(
    new THREE.CylinderGeometry(neckR * 1.35, neckR * 1.35, 0.008, 24),
    frostedMat
  );
  flatFin.position.y = h + 0.050;
  stopperGroup.add(plug, flatFin);
  group.add(stopperGroup);

  // Refractive Contents inside Bottle
  const fillH = h * 0.66;
  const contentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isSolid ? chem.color || "#cbd5e1" : chem.swatch || "#38bdf8"),
    roughness: isSolid ? 0.48 : 0.08,
    metalness: chem.cat === "neutrals" && chem.id !== "S" ? 0.72 : 0.0,
    transparent: !isSolid,
    opacity: isSolid ? 1.0 : 0.65,
  });
  const contents = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.92, r * 0.92, fillH, 28),
    contentMat
  );
  contents.position.y = fillH / 2 + 0.005;
  contents.renderOrder = 2;
  group.add(contents);

  // Crisp Framed White Lab Label (exact NOBOOK "Litmus" label style!)
  const lc = document.createElement("canvas");
  lc.width = 256;
  lc.height = 140;
  const ctx = lc.getContext("2d");
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.fillRect(6, 6, 244, 128);
  ctx.strokeStyle = chem.swatch || "#2563eb";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 120);

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 42px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText(chem.symbol, 128, 72);

  ctx.fillStyle = "#475569";
  ctx.font = "600 20px 'Golos Text', sans-serif";
  ctx.fillText(String(chem.name_kk || "").split("(")[0].trim().slice(0, 16), 128, 108);

  const labelTex = new THREE.CanvasTexture(lc);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  const labelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      r + 0.0007,
      r + 0.0007,
      h * 0.54,
      28,
      1,
      true,
      -Math.PI * 0.38,
      Math.PI * 0.76
    ),
    new THREE.MeshBasicMaterial({ map: labelTex, transparent: true })
  );
  labelMesh.position.y = h * 0.48;
  labelMesh.renderOrder = 5;
  group.add(labelMesh);

  group.userData.cap = stopperGroup;
  group.userData.mouthLocal = new THREE.Vector3(0, h + 0.042, 0);
  return group;
}

/**
 * 8. Photorealistic Standing Jagged Broken Lower Beaker Crown (exact video_4 00:16–00:20!)
 * Remains standing on the studio table after an exothermic blast with sharp irregular glass spikes!
 */
export function buildJaggedBrokenBeakerCrown({
  radius = 0.062,
  height = 0.152,
  lightBg = true,
} = {}) {
  const group = new THREE.Group();
  group.name = "BrokenBeakerCrown3D";

  const glassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.45 });

  // Contact shadow disc
  const sc = document.createElement("canvas");
  sc.width = 128;
  sc.height = 128;
  const sctx = sc.getContext("2d");
  const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sg.addColorStop(0, lightBg ? "rgba(15, 23, 42, 0.36)" : "rgba(0, 0, 0, 0.45)");
  sg.addColorStop(0.6, lightBg ? "rgba(15, 23, 42, 0.14)" : "rgba(0, 0, 0, 0.18)");
  sg.addColorStop(1, "rgba(15, 23, 42, 0)");
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.42, 40),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.0006;

  // Heavy surviving glass base disc
  const bottomDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.985, radius * 0.96, 0.007, 48),
    createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.6 })
  );
  bottomDisc.position.y = 0.0035;

  // Procedural jagged fractured cylinder wall (sharp triangular glass peaks & deep fracture valleys!)
  const segs = 56;
  const positions = [];
  const indices = [];
  const edgePts = [];

  // Realistic sharp multi-tooth fracture silhouette matching video_4 00:18
  const spikePattern = [
    0.26, 0.34, 0.48, 0.31, 0.22, 0.39, 0.56, 0.41,
    0.24, 0.19, 0.36, 0.52, 0.33, 0.27, 0.45, 0.29,
  ];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const theta = u * Math.PI * 2;
    const pIdx = i % spikePattern.length;
    const nextIdx = (i + 1) % spikePattern.length;
    const frac = (i * 1.37) % 1;
    const jag = spikePattern[pIdx] * (1 - frac * 0.35) + spikePattern[nextIdx] * (frac * 0.35);
    const topY = 0.005 + height * jag;

    const xBot = Math.cos(theta) * radius * 0.985;
    const zBot = Math.sin(theta) * radius * 0.985;
    const xTop = Math.cos(theta) * radius;
    const zTop = Math.sin(theta) * radius;

    positions.push(xBot, 0.004, zBot);
    positions.push(xTop, topY, zTop);
    if (i < segs) edgePts.push(new THREE.Vector3(xTop, topY, zTop));
  }

  for (let i = 0; i < segs; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    indices.push(b0, b1, t0);
    indices.push(t0, b1, t1);
  }

  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  wallGeo.setIndex(indices);
  wallGeo.computeVertexNormals();

  const jaggedWall = new THREE.Mesh(wallGeo, glassMat);
  jaggedWall.renderOrder = 4;

  // Crisp glistening fracture rim line catching studio light along every broken tooth!
  const rimCurveGeo = new THREE.BufferGeometry().setFromPoints([...edgePts, edgePts[0]]);
  const rimLine = new THREE.Line(
    rimCurveGeo,
    new THREE.LineBasicMaterial({
      color: lightBg ? 0x1e293b : 0xe0f2fe,
      transparent: true,
      opacity: lightBg ? 0.72 : 0.85,
    })
  );
  rimLine.renderOrder = 6;

  // Surviving lower graduation marks ("50", "100") on the standing broken glass
  const lowScaleTex = createGraduationScaleTexture({
    maxMl: 100,
    stepMl: 50,
    labelTitle: "",
    subBrand: "",
    darkInk: lightBg,
  });
  const lowScale = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radius + 0.0005,
      radius * 0.985 + 0.0005,
      height * 0.25,
      32,
      1,
      true,
      -Math.PI * 0.28,
      Math.PI * 0.56
    ),
    new THREE.MeshBasicMaterial({ map: lowScaleTex, transparent: true, depthWrite: false })
  );
  lowScale.position.y = height * 0.14;
  lowScale.renderOrder = 5;

  group.add(shadowDisc, bottomDisc, jaggedWall, rimLine, lowScale);
  return group;
}

/**
 * 9. Curved Cylindrical Borosilicate Glass Wall Shard (for realistic table-scattered shatter!)
 */
export function buildCurvedGlassShard({
  radius = 0.062,
  arc = 0.46,
  shardH = 0.044,
  lightBg = true,
  glassMat = null,
} = {}) {
  const mat = glassMat || createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.55 });
  const geo = new THREE.CylinderGeometry(radius, radius, shardH, 7, 2, true, -arc / 2, arc);
  // Skew vertices into an irregular sharp glass shard wedge and center its origin
  const pos = geo.attributes.position;
  const cx = 0;
  const cz = Math.cos(0) * radius * 0.88;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const u = (x / (radius * arc || 0.03)) * 0.5;
    if (y > 0) y *= 0.45 + Math.abs(Math.sin(i * 1.9)) * 0.85;
    else y *= 0.5 + Math.abs(Math.cos(i * 2.3)) * 0.75;
    pos.setXYZ(i, x - cx, y + u * 0.012, z - cz);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return mesh;
}

/**
 * 10. Glazed Porcelain Evaporating Dish for Thermite (2500 °C) & Flame Test Fireworks (video_3 00:04!)
 */
export function buildPhotorealEvaporatingDish() {
  const group = new THREE.Group();
  group.name = "EvaporatingDish3D";

  const pts = [
    new THREE.Vector2(0.0, 0.002),
    new THREE.Vector2(0.024, 0.002),
    new THREE.Vector2(0.046, 0.014),
    new THREE.Vector2(0.058, 0.032),
    new THREE.Vector2(0.062, 0.036),
    new THREE.Vector2(0.056, 0.036),
    new THREE.Vector2(0.043, 0.017),
    new THREE.Vector2(0.021, 0.006),
    new THREE.Vector2(0.0, 0.006),
  ];
  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.85,
  });
  const dish = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), porcelainMat);
  dish.castShadow = true;
  group.add(dish);

  // Golden quartz sand bed + Rust-red Thermite mound inside dish
  const sand = new THREE.Mesh(
    new THREE.ConeGeometry(0.044, 0.016, 28),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.78 })
  );
  sand.position.y = 0.013;

  const powderMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.65,
    emissive: new THREE.Color(0x000000),
  });
  const powder = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.018, 24), powderMat);
  powder.position.y = 0.020;

  group.add(sand, powder);
  group.userData = { powder, powderMat };
  return group;
}

/**
 * 11. Photorealistic 3D Acidic H2-O2 Fuel Cell with Analog Galvanometer G, Knife Switch,
 *     Red Copper Wires, Racing Yellow Electrons e-, and Migrating 3D H+ / H2O Molecules (video_3 00:08–00:09!)
 */
export function buildPhotorealFuelCell3D(lightBg = false) {
  const group = new THREE.Group();
  group.name = "FuelCell3D";

  const glassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.18 });
  const elecLiqMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.05,
    transparent: true,
    opacity: 0.34,
    ior: 1.34,
    depthWrite: false,
  });

  // Left (Anode H2) & Right (Cathode O2) Borosilicate Half-Cells
  const cellR = 0.046;
  const cellH = 0.118;
  const leftX = -0.078;
  const rightX = 0.078;

  const makeHalfCell = (xPos) => {
    const cg = new THREE.Group();
    cg.position.set(xPos, 0, 0);
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(cellR, cellR * 0.985, cellH, 40, 1, true),
      glassMat
    );
    wall.position.y = cellH / 2 + 0.004;
    wall.renderOrder = 4;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(cellR * 0.985, cellR * 0.96, 0.005, 40),
      createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.45 })
    );
    base.position.y = 0.0025;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(cellR, 0.002, 12, 40), glassMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = cellH + 0.004;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(cellR * 0.95, cellR * 0.94, cellH * 0.74, 36), elecLiqMat);
    liq.position.y = (cellH * 0.74) / 2 + 0.005;
    liq.renderOrder = 2;
    cg.add(base, liq, wall, lip);
    return cg;
  };

  group.add(makeHalfCell(leftX), makeHalfCell(rightX));

  // Horizontal Glass Ion-Exchange Bridge + Frosted Proton-Exchange Membrane (PEM)
  const bridgeLen = rightX - leftX - cellR * 1.4;
  const bridgeGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, bridgeLen + 0.03, 24, 1, true),
    glassMat
  );
  bridgeGlass.rotation.z = Math.PI / 2;
  bridgeGlass.position.set(0, 0.052, 0);
  bridgeGlass.renderOrder = 4;

  const bridgeLiq = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0135, 0.0135, bridgeLen + 0.028, 20),
    elecLiqMat
  );
  bridgeLiq.rotation.z = Math.PI / 2;
  bridgeLiq.position.set(0, 0.052, 0);
  bridgeLiq.renderOrder = 2;

  const pemDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0148, 0.0148, 0.003, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.3 })
  );
  pemDisc.rotation.z = Math.PI / 2;
  pemDisc.position.set(0, 0.052, 0);
  group.add(bridgeLiq, pemDisc, bridgeGlass);

  // Lateral Glass Gas Inlet Tubes (H2 on left, O2 on right)
  const makeGasInlet = (side, label, badgeHex) => {
    const ig = new THREE.Group();
    const horiz = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.065, 16, 1, true), glassMat);
    horiz.rotation.z = Math.PI / 2;
    horiz.position.set(side * (0.078 + 0.062), 0.102, 0);
    const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.072, 16, 1, true), glassMat);
    vert.position.set(side * 0.095, 0.068, 0);

    // Crisp 3D Gas Badge Sprite ("H₂ →" / "← O₂")
    const bc = document.createElement("canvas");
    bc.width = 140;
    bc.height = 56;
    const bctx = bc.getContext("2d");
    bctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    bctx.beginPath();
    bctx.roundRect(4, 4, 132, 48, 14);
    bctx.fill();
    bctx.strokeStyle = badgeHex;
    bctx.lineWidth = 3;
    bctx.stroke();
    bctx.fillStyle = "#f8fafc";
    bctx.font = "800 24px 'JetBrains Mono', monospace";
    bctx.textAlign = "center";
    bctx.fillText(label, 70, 37);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthTest: false })
    );
    sp.scale.set(0.065, 0.026, 1);
    sp.position.set(side * 0.168, 0.104, 0);
    ig.add(horiz, vert, sp);
    return ig;
  };
  group.add(makeGasInlet(-1, "H₂ →", "#38bdf8"), makeGasInlet(1, "← O₂", "#f87171"));

  // Brushed Platinum (Pt) Electrodes + Brass Binding Posts
  const ptMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 });
  const anodePt = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.105, 0.004), ptMat);
  anodePt.position.set(leftX + 0.012, 0.078, 0);
  const cathodePt = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.105, 0.004), ptMat);
  cathodePt.position.set(rightX - 0.012, 0.078, 0);

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.014, 14), brassMat);
  postL.position.set(leftX + 0.012, 0.136, 0);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.014, 14), brassMat);
  postR.position.set(rightX - 0.012, 0.136, 0);
  group.add(anodePt, cathodePt, postL, postR);

  // 3D Analog Pointer Galvanometer ("G") Housing + Printed Scale + Deflecting Red Needle!
  const galvoGroup = new THREE.Group();
  galvoGroup.position.set(-0.036, 0.215, 0);
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.066, 0.026),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.35 })
  );
  const dc = document.createElement("canvas");
  dc.width = 256;
  dc.height = 192;
  const dctx = dc.getContext("2d");
  dctx.fillStyle = "#ffffff";
  dctx.fillRect(0, 0, 256, 192);
  dctx.strokeStyle = "#334155";
  dctx.lineWidth = 4;
  dctx.beginPath();
  dctx.arc(128, 152, 92, Math.PI * 1.18, Math.PI * 1.82);
  dctx.stroke();
  for (let a = -32; a <= 32; a += 8) {
    const rad = ((a - 90) * Math.PI) / 180;
    dctx.beginPath();
    dctx.moveTo(128 + Math.cos(rad) * 82, 152 + Math.sin(rad) * 82);
    dctx.lineTo(128 + Math.cos(rad) * (a % 16 === 0 ? 98 : 91), 152 + Math.sin(rad) * (a % 16 === 0 ? 98 : 91));
    dctx.stroke();
  }
  dctx.fillStyle = "#0f172a";
  dctx.font = "800 34px 'Golos Text', sans-serif";
  dctx.textAlign = "center";
  dctx.fillText("G", 128, 128);
  dctx.font = "700 20px monospace";
  dctx.fillText("−", 56, 86);
  dctx.fillText("0", 128, 52);
  dctx.fillText("+", 200, 86);

  const dialFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.056, 0.042),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dc) })
  );
  dialFace.position.set(0, 0.008, 0.0135);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, -0.008, 0.0145);
  const needleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.0022, 0.028, 0.0015),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  needleMesh.position.y = 0.014;
  needlePivot.add(needleMesh);

  // Slim Acrylic Stand Pillar holding Galvanometer cleanly
  const galvoPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0025, 0.0025, 0.145, 10),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.3 })
  );
  galvoPillar.position.set(0, -0.11, -0.008);

  galvoGroup.add(housing, dialFace, needlePivot, galvoPillar);
  group.add(galvoGroup);

  // Clickable 3D Knife Switch ("KnifeSwitch3D")
  const switchGroup = new THREE.Group();
  switchGroup.name = "FuelCellSwitch3D";
  switchGroup.position.set(0.048, 0.196, 0);
  const swBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.010, 0.022),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  const bladePivot = new THREE.Group();
  bladePivot.position.set(-0.018, 0.007, 0);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, 0.0035, 0.005),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.88, roughness: 0.18 })
  );
  blade.position.x = 0.019;
  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.010, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  );
  knob.rotation.z = Math.PI / 2;
  knob.position.x = 0.039;
  bladePivot.add(blade, knob);
  switchGroup.add(swBase, bladePivot);
  switchGroup.traverse((o) => {
    o.name = "FuelCellSwitch3D";
  });
  group.add(switchGroup);

  // 3D Red Copper Circuit Wires + Full Electron Path Curve
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.25 });
  const wire1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(leftX + 0.012, 0.142, 0),
    new THREE.Vector3(leftX + 0.012, 0.195, 0),
    new THREE.Vector3(-0.068, 0.198, 0),
  ]);
  const wire2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.004, 0.198, 0),
    new THREE.Vector3(0.022, 0.198, 0),
  ]);
  const wire3 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.068, 0.198, 0),
    new THREE.Vector3(rightX - 0.012, 0.195, 0),
    new THREE.Vector3(rightX - 0.012, 0.142, 0),
  ]);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(wire1, 18, 0.0022, 8, false), wireMat),
    new THREE.Mesh(new THREE.TubeGeometry(wire2, 10, 0.0022, 8, false), wireMat),
    new THREE.Mesh(new THREE.TubeGeometry(wire3, 18, 0.0022, 8, false), wireMat)
  );

  const electronCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(leftX + 0.012, 0.142, 0.003),
    new THREE.Vector3(leftX + 0.012, 0.198, 0.003),
    new THREE.Vector3(-0.036, 0.200, 0.014),
    new THREE.Vector3(0.048, 0.200, 0.006),
    new THREE.Vector3(rightX - 0.012, 0.198, 0.003),
    new THREE.Vector3(rightX - 0.012, 0.142, 0.003),
  ]);

  // 8 Glowing Yellow 3D Electrons (e-) racing from Anode to Cathode
  const electrons = [];
  const eGeo = new THREE.SphereGeometry(0.0044, 14, 14);
  const eMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  for (let i = 0; i < 8; i++) {
    const em = new THREE.Mesh(eGeo, eMat);
    em.userData = { u: i / 8 };
    group.add(em);
    electrons.push(em);
  }

  // 8 Migrating Sky-Blue 3D H+ Proton Spheres inside Electrolyte Bridge!
  const protons = [];
  const hPlusGeo = new THREE.SphereGeometry(0.0052, 14, 14);
  const hPlusMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.15,
  });
  for (let i = 0; i < 8; i++) {
    const pm = new THREE.Mesh(hPlusGeo, hPlusMat);
    pm.userData = { u: i / 8, lane: (i % 3 - 1) * 0.006 };
    group.add(pm);
    protons.push(pm);
  }

  // 5 Bent 3D H2O Triatomic Molecules forming at the Right Pt Cathode!
  const waterMols = [];
  const oMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2 });
  const hMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  for (let i = 0; i < 5; i++) {
    const wg = new THREE.Group();
    const oSphere = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 12, 12), oMat);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 10), hMat);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 10), hMat);
    h1.position.set(-0.0042, -0.0034, 0);
    h2.position.set(0.0042, -0.0034, 0);
    wg.add(oSphere, h1, h2);
    wg.userData = { phase: (i / 5) * Math.PI * 2, u: i / 5 };
    group.add(wg);
    waterMols.push(wg);
  }

  // Half-Reaction Floating 3D Equation Plates (exact video_3 00:08!)
  const makeEqSprite = (txt, tint) => {
    const ec = document.createElement("canvas");
    ec.width = 340;
    ec.height = 54;
    const ectx = ec.getContext("2d");
    ectx.fillStyle = "rgba(15, 23, 42, 0.80)";
    ectx.beginPath();
    ectx.roundRect(4, 4, 332, 46, 12);
    ectx.fill();
    ectx.strokeStyle = tint;
    ectx.lineWidth = 2.5;
    ectx.stroke();
    ectx.fillStyle = "#ffffff";
    ectx.font = "800 21px 'JetBrains Mono', monospace";
    ectx.textAlign = "center";
    ectx.fillText(txt, 170, 35);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(ec), transparent: true, depthTest: false })
    );
    sp.scale.set(0.135, 0.022, 1);
    return sp;
  };
  const anodeEq = makeEqSprite("H₂ − 2e⁻ → 2H⁺", "#38bdf8");
  anodeEq.position.set(leftX - 0.015, 0.156, 0.02);
  const cathodeEq = makeEqSprite("O₂ + 4e⁻ + 4H⁺ → 2H₂O", "#f87171");
  cathodeEq.position.set(rightX + 0.022, 0.156, 0.02);
  group.add(anodeEq, cathodeEq);

  group.userData = {
    needlePivot,
    bladePivot,
    electronCurve,
    electrons,
    protons,
    waterMols,
    leftX,
    rightX,
  };
  return group;
}

