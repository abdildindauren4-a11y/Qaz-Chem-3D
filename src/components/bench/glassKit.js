// Шыны ыдыс, сұйық/мениск және жалын пішіндері.
// Даурен жазған chemistry-lab жобасынан (kakarabuzer3-art/chemistry-lab, src/lib/beaker-engine.js:
// createBorosilicateGlassMaterials, buildTestTubeModelAssets, createLiquidMesh, createFlameShapeGeometry)
// бөліп алынды: ғаламдық күйсіз, кэшсіз, тек осы үстелге керек параметрлермен.

import * as THREE from "three";

// Боросиликат 3.3 шыны (n = 1,474): ортасы мөлдір, шеті Шлик-Френель бойынша жарқырайды.
// lightBg — жарық үстел: шеттің жарқылы ақ фонда көрінуі үшін сәл күңгірттеу.
export function createGlassMaterial({ lightBg = true } = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xdff8f5,
    metalness: 0.06,
    roughness: 0.015,
    ior: 1.474,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
    clearcoat: 1.0,
    clearcoatRoughness: 0.012,
  });
  const rim = lightBg ? "vec3(0.30, 0.52, 0.60)" : "vec3(0.46, 0.84, 0.90)";
  const gain = lightBg ? "0.35" : "0.62";
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
      vec3 gV = normalize(vViewPosition);
      vec3 gN = normalize(vNormal);
      float gFresnel = pow(1.0 - clamp(abs(dot(gN, gV)), 0.0, 1.0), 2.1);
      gl_FragColor.rgb += mix(vec3(0.0), ${rim}, gFresnel) * ${gain};
      gl_FragColor.a = clamp(mix(0.06, 0.72, gFresnel), 0.05, 0.8);`,
    );
  };
  mat.customProgramCacheKey = () => `bench_boro_glass_${lightBg ? "l" : "d"}`;
  return mat;
}

// Пробирка: жарты шар түбі (U-түбі) + бүйірі + оралған ерні. Түбінің ең төменгі нүктесі y = 0.
export function testTubeGeometry(r, h) {
  const pts = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.sin(th) * r, r * (1 - Math.cos(th))));
  }
  pts.push(
    new THREE.Vector2(r, h * 0.91),
    new THREE.Vector2(r * 1.12, h * 0.962),
    new THREE.Vector2(r * 1.18, h * 0.984),
    new THREE.Vector2(r * 1.13, h * 0.998),
    new THREE.Vector2(r * 1.03, h * 0.99),
  );
  const g = new THREE.LatheGeometry(pts, 48);
  g.computeVertexNormals();
  return g;
}

// Пробиркадағы сұйық: U-түбі + ойыс (вогнутый) мениск. fill 0..1 — пайдалы көлемнің үлесі.
// Қайтарады: { geometry, topY } — topY беттің ортасы (көпіршіктер осы деңгейде жарылады).
export function testTubeLiquidGeometry(r, h, fill) {
  const rLiq = r * 0.92;
  const base = r * 0.04;
  const fullH = h * 0.82 - base;
  const curH = Math.max(0.002, fullH * Math.max(0, Math.min(1, fill)));
  const topY = base + curH;
  const rise = Math.min(curH * 0.35, Math.max(0.003, rLiq * 0.11));
  const capH = Math.min(curH, rLiq);
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const th = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.sin(th) * rLiq * Math.min(1, curH / Math.max(0.004, rLiq)), base + capH * (1 - Math.cos(th))));
  }
  if (curH > capH + 0.001) pts.push(new THREE.Vector2(rLiq, topY + rise));
  else pts[pts.length - 1] = new THREE.Vector2(rLiq, topY + rise);
  pts.push(new THREE.Vector2(rLiq * 0.85, topY + rise * 0.35), new THREE.Vector2(rLiq * 0.62, topY + rise * 0.06), new THREE.Vector2(0, topY));
  const g = new THREE.LatheGeometry(pts, 40);
  g.computeVertexNormals();
  return { geometry: g, topY };
}

export function createLiquidMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.02,
    ior: 1.333,
    clearcoat: 1.0,
    clearcoatRoughness: 0.012,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// Жалын тілі: төменде кең, жоғарыда жіңішке (айналу денесі)
export function flameGeometry(height = 1, radius = 0.08) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const r = radius * Math.pow(Math.sin(Math.min(1, t * 1.05) * Math.PI), 0.72) * (1 - t * 0.36);
    pts.push(new THREE.Vector2(Math.max(0.0005, r), t * height));
  }
  return new THREE.LatheGeometry(pts, 12);
}
