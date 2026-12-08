/* ============================================================================
 * Photorealistic Studio Glass Photography Engine (Three.js)
 * - Dual-Softbox Studio Equirectangular Environment Map (creates real glass streaks!)
 * - Custom Fresnel Rim + Specular Borosilicate 3.3 Shader Material
 * - Etched Volumetric Graduation Scale Textures (50..350 mL)
 * - Soft Volumetric Steam, Vapor & Multi-Zone Alcohol/Bunsen Flame Sprites
 * ============================================================================ */
import * as THREE from "three";

/**
 * Generates a high-contrast studio photography equirectangular environment map
 * with two tall vertical softboxes + overhead strip light. This is the secret
 * that makes 3D glass look like real studio photography instead of flat gray!
 */
export function createStudioSoftboxEnv(renderer, mode = "dark") {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // Studio cyclorama base
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === "light") {
    bg.addColorStop(0, "#cbd5e1");
    bg.addColorStop(0.5, "#f1f5f9");
    bg.addColorStop(1, "#94a3b8");
  } else {
    bg.addColorStop(0, "#0f172a");
    bg.addColorStop(0.48, "#1e293b");
    bg.addColorStop(0.52, "#0b1120");
    bg.addColorStop(1, "#090d16");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Left & Right Tall Vertical Photography Softboxes (creates iconic glass rim streaks!)
  const drawSoftbox = (x, y, bw, bh, intensity = 1.0) => {
    const g = ctx.createLinearGradient(x, y, x + bw, y);
    g.addColorStop(0, `rgba(255,255,255,0)`);
    g.addColorStop(0.2, `rgba(255,255,255,${0.95 * intensity})`);
    g.addColorStop(0.8, `rgba(240,249,255,${0.95 * intensity})`);
    g.addColorStop(1, `rgba(255,255,255,0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, bw, bh);
  };

  drawSoftbox(58, 22, 46, 165, 1.0);
  drawSoftbox(195, 30, 24, 145, 0.75);
  drawSoftbox(340, 22, 52, 165, 1.0);
  drawSoftbox(445, 36, 22, 130, 0.65);

  // Overhead softbox strip
  const topG = ctx.createLinearGradient(0, 4, 0, 34);
  topG.addColorStop(0, "rgba(255,255,255,0.95)");
  topG.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = topG;
  ctx.fillRect(90, 4, 330, 30);

  // Dark refractive edge bands (crucial for white-background glass contrast like BEAKER!)
  if (mode === "light") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(118, 35, 16, 155);
    ctx.fillRect(398, 35, 16, 155);
  }

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromEquirectangular(equirect).texture;
  equirect.dispose();
  pmrem.dispose();
  return envTex;
}

/**
 * Photorealistic Borosilicate 3.3 Glass Material with custom Fresnel edge shader:
 * Crystal-clear in the center (so liquid, precipitates & bubbles shine vividly),
 * with gleaming refractive rim edges!
 */
export function createBorosilicateMaterial({
  tint = 0xf8fafc,
  lightBackground = false,
  thickness = 1.0,
} = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    roughness: 0.03,
    metalness: 0.0,
    transparent: true,
    opacity: lightBackground ? 0.19 : 0.12,
    reflectivity: 1.0,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: lightBackground ? 2.15 : 2.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLightBg = { value: lightBackground ? 1.0 : 0.0 };
    shader.uniforms.uRimStrength = { value: thickness };
    shader.fragmentShader =
      `uniform float uLightBg;\nuniform float uRimStrength;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      #include <opaque_fragment>
      vec3 viewDir = normalize(vViewPosition);
      float ndv = abs(dot(normal, viewDir));
      float fresnel = pow(1.0 - ndv, 2.2) * uRimStrength;
      if (uLightBg > 0.5) {
        // Photographic dark refractive borosilicate edge caustic + crisp inner specular band on white studio!
        float innerBand = smoothstep(0.32, 0.52, 1.0 - ndv) * (1.0 - smoothstep(0.62, 0.80, 1.0 - ndv));
        vec3 rimTint = mix(vec3(0.08, 0.12, 0.19), vec3(0.98, 0.99, 1.0), innerBand * 0.85);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, rimTint, clamp(fresnel * 0.88, 0.0, 0.90));
        gl_FragColor.a = clamp(gl_FragColor.a + fresnel * 0.78, 0.08, 0.94);
      } else {
        // Bright gleaming crystal rim on dark slate NOBOOK bench!
        gl_FragColor.rgb += vec3(0.86, 0.94, 1.0) * fresnel * 0.66;
        gl_FragColor.a = clamp(gl_FragColor.a + fresnel * 0.80, 0.07, 0.95);
      }
      `
    );
  };
  mat.customProgramCacheKey = () => `borosilicate_v2_${lightBackground ? "L" : "D"}_${thickness}`;
  return mat;
}

/**
 * Upgrade any loaded .glb apparatus glass meshes to Photorealistic Borosilicate!
 */
export function upgradeGlbGlassMaterials(root, lightBackground = false) {
  const glassMat = createBorosilicateMaterial({ lightBackground });
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const nm = o.name || "";
    const isLiq = /Liquid|Liq_|_Liq|Electrolyte|KMnO4|Acid|Coolant|Distillate|Buffer_pH|Agar|Filtrate|Solvent|Phase_|Supernatant/i.test(nm);
    if (!isLiq && (o.material.transmission > 0 || (o.material.transparent && o.material.opacity < 0.55) || /Glass|Flask|Beaker|Tube|Funnel|Globe|Chamber|Shield/i.test(nm))) {
      // Keep amber glass tinted if originally warm
      const c = o.material.color;
      const hsl = { h: 0, s: 0, l: 1 };
      c?.getHSL?.(hsl);
      if (hsl.s > 0.35 && hsl.l < 0.65) {
        o.material = createBorosilicateMaterial({ tint: c.getHex(), lightBackground, thickness: 1.15 });
      } else {
        o.material = glassMat;
      }
      o.renderOrder = 3;
    } else if (isLiq) {
      if (o.material.transmission > 0) {
        const c = o.material.color ? o.material.color.clone() : new THREE.Color(0xdbeafe);
        const hsl = { h: 0, s: 0, l: 1 };
        c.getHSL(hsl);
        o.material = new THREE.MeshPhysicalMaterial({
          color: c,
          roughness: 0.06,
          metalness: 0,
          transparent: true,
          opacity: hsl.s > 0.25 && hsl.l < 0.78 ? 0.78 : 0.44,
          clearcoat: 1.0,
          depthWrite: false,
        });
      }
      o.renderOrder = 2;
    }
  });
}

/**
 * Crisp Etched Volumetric Scale Texture (50..250 mL or 50..350 mL) like NOBOOK & BEAKER!
 */
export function createGraduationScaleTexture({
  maxMl = 250,
  stepMl = 50,
  labelTitle = "250 mL",
  subBrand = "BORO 3.3",
  darkInk = false,
} = {}) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 512);

  const ink = darkInk ? "rgba(30, 41, 59, 0.82)" : "rgba(248, 250, 252, 0.88)";
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 3.5;

  // Left capacity print
  ctx.font = "700 28px 'Golos Text', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(labelTitle, 18, 96);
  ctx.font = "600 17px 'JetBrains Mono', monospace";
  ctx.globalAlpha = 0.72;
  ctx.fillText(subBrand, 18, 124);
  ctx.globalAlpha = 1.0;

  // Vertical ladder spine + horizontal graduation ticks
  const spineX = 152;
  const yBottom = 468;
  const yTop = 86;
  ctx.beginPath();
  ctx.moveTo(spineX, yTop);
  ctx.lineTo(spineX, yBottom);
  ctx.stroke();

  const minorStep = stepMl / 2;
  for (let ml = minorStep; ml <= maxMl; ml += minorStep) {
    const frac = ml / maxMl;
    const y = yBottom - frac * (yBottom - yTop);
    const isMajor = ml % stepMl === 0;
    const tickLen = isMajor ? 34 : 18;
    ctx.beginPath();
    ctx.moveTo(spineX, y);
    ctx.lineTo(spineX + tickLen, y);
    ctx.stroke();

    if (isMajor) {
      ctx.font = "700 22px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(String(ml), spineX + tickLen + 8, y + 7);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Soft Gaussian Radial Puff Texture (for silky realistic steam, NO2, I2 vapor & sparks!)
 */
export function createSoftPuffTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  g.addColorStop(0.32, "rgba(255, 255, 255, 0.52)");
  g.addColorStop(0.68, "rgba(255, 255, 255, 0.14)");
  g.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/**
 * Realistic Multi-Zone Alcohol / Bunsen Flame Sprite Texture (Blue core + White heart + Glowing orange crown — exact match to v3_06s.jpg!)
 */
export function createRealisticFlameTexture(customCrownHex = null) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");

  // Outer warm halo / custom cation flame test color
  const outer = ctx.createRadialGradient(64, 148, 6, 64, 126, 98);
  if (customCrownHex) {
    outer.addColorStop(0, "#ffffff");
    outer.addColorStop(0.35, customCrownHex);
    outer.addColorStop(0.75, customCrownHex + "66");
    outer.addColorStop(1, "rgba(0,0,0,0)");
  } else {
    outer.addColorStop(0, "rgba(255, 250, 220, 0.98)");
    outer.addColorStop(0.32, "rgba(255, 168, 36, 0.92)");
    outer.addColorStop(0.65, "rgba(234, 88, 12, 0.42)");
    outer.addColorStop(1, "rgba(234, 88, 12, 0)");
  }

  ctx.save();
  ctx.translate(64, 132);
  ctx.scale(0.54, 1.15);
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.restore();
  ctx.fillStyle = outer;
  ctx.fill();

  // Blue reducing inner cone at base of wick/barrel (just like v3_06s.jpg!)
  const inner = ctx.createRadialGradient(64, 198, 2, 64, 192, 36);
  inner.addColorStop(0, "rgba(224, 242, 254, 0.98)");
  inner.addColorStop(0.45, "rgba(56, 189, 248, 0.92)");
  inner.addColorStop(0.85, "rgba(37, 99, 235, 0.48)");
  inner.addColorStop(1, "rgba(37, 99, 235, 0)");
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.ellipse(64, 194, 22, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
