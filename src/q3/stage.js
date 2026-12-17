import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
const palette = {
  O: 0xec3b29,
  H: 0xffffff,
  C: 0x263041,
  N: 0x1455ca,
  Na: 0x936bed,
  Cl: 0x28af56,
};
function molecule(group, src, id) {
  const atoms = [],
    bonds = [];
  function atom(e, x, y, z) {
    const a = src("Atom").clone();
    a.material = new T.MeshStandardMaterial({
      color: palette[e],
      roughness: 0.25,
    });
    a.position.set(x, y, z).multiplyScalar(0.001);
    a.scale.setScalar(
      e === "H" ? 0.66 : e === "Cl" ? 1.08 : e === "Na" ? 0.82 : 1.22,
    );
    a.userData.element = e;
    group.add(a);
    atoms.push(a);
    return a;
  }
  function bond(a, b, n = 1) {
    for (let j = 0; j < n; j++) {
      const o = src("Bond").clone(),
        v = b.position.clone().sub(a.position);
      o.position.copy(a.position);
      o.position.y += (j - (n - 1) / 2) * 0.005;
      o.scale.y = v.length() / 0.02;
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
      group.add(o);
      bonds.push(o);
    }
  }
  if (id === "salt") {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++)
          atom((i + j + k) % 2 ? "Na" : "Cl", i * 23, j * 23, k * 23);
  } else if (id === "water") {
    const a = atom("O", 0, -7, 0);
    for (const x of [-1, 1]) bond(a, atom("H", x * 24, 11.6, 0));
  } else if (id === "ammonia") {
    const a = atom("N", 0, 11, 0);
    for (let i = 0; i < 3; i++)
      bond(
        a,
        atom("H", 27 * Math.cos(i * 2.0944), -1, 27 * Math.sin(i * 2.0944)),
      );
  } else if (id === "methane") {
    const a = atom("C", 0, 0, 0);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) bond(a, atom("H", 17 * x, 17 * y, 17 * x * y));
  } else if (["ethane", "ethanol"].includes(id)) {
    const l = atom("C", -15, 0, 0),
      r = atom("C", 15, 0, 0);
    bond(l, r);
    for (const f of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const t = ((2 * j + (f < 0 ? 1 : 0)) * Math.PI) / 3;
        const oh = f > 0 && j === 0 && id === "ethanol",
          a = atom(oh ? "O" : "H", 24 * f, 25 * Math.cos(t), 25 * Math.sin(t));
        bond(f > 0 ? r : l, a);
        if (oh) bond(a, atom("H", 47, 25, 0));
      }
  } else {
    const e = id === "oxygen" ? "O" : "N";
    bond(atom(e, -17, 0, 0), atom(e, 17, 0, 0), e === "N" ? 3 : 2);
  }
  group.rotation.set(
    id === "ammonia" ? 0.94 : 0.28,
    id === "ammonia" ? 0.22 : -0.43,
    0.16,
  );
  return (dense) => {
    atoms.forEach((o) => {
      o.scale.setScalar(
        (o.userData.element === "H"
          ? 0.66
          : o.userData.element === "Na"
            ? 0.82
            : o.userData.element === "Cl"
              ? 1.08
              : 1.22) * (dense ? 1.55 : 1),
      );
    });
    bonds.forEach((o) => (o.visible = !dense));
  };
}
export function stage(canvas, lab, onDose, ready, lock) {
  let background,
    dead = false,
    frame,
    env,
    controls,
    count = 0,
    from = 0.043,
    action = 0,
    tip,
    change,
    stageRoot,
    drag,
    zoom = 1;
  const model = lab.kind === "model",
    clock = () => performance.now() / 1000;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36.6, 1, 0.002, 2);
  scene.add(new T.HemisphereLight(0xffffff, 0xb0c8d4, 1.38));
  const sun = new T.DirectionalLight(0xfffaf0, 2.15);
  sun.position.set(-0.3, 0.55, 0.28);
  scene.add(sun);
  scene.fog = new T.FogExp2(0xd2e2e3, 0.84);
  const focus = new T.Vector3(0, model ? 0 : 0.081, 0);
  function resize() {
    const w = canvas.clientWidth || 400,
      h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = zoom * Math.min(1, camera.aspect / (model ? 1 : 0.81));
    camera.updateProjectionMatrix();
    if (background) {
      const rh = Math.min(1, 1 / camera.zoom),
        rw = Math.min(1, camera.aspect / 2.4 / camera.zoom);
      background.repeat.set(rw, rh);
      background.offset.set((1 - rw) / 2, (1 - rh) / 2);
    }
  }
  const ro = new ResizeObserver(() => {
    resize();
    renderer.render(scene, camera);
  });
  ro.observe(canvas);
  resize();
  const start = () => {
    camera.position.set(0, model ? 0.009 : 0.157, model ? 0.168 : 0.316);
    camera.lookAt(focus);
  };
  start();
  function dose() {
    if (!tip || action || count >= 5 || model) return;
    from = tip.position.x;
    lock(true);
    action = clock();
  }
  function clear(o) {
    o.traverse((c) => {
      c.geometry?.dispose();
      if (c.material) {
        c.material.map?.dispose();
        c.material.dispose();
      }
    });
  }
  async function load() {
    const [{ scene: root }, hdr, bg] = await Promise.all([
      new GLTFLoader().loadAsync("/q3/apparatus.glb"),
      new EXRLoader().loadAsync("/q3/studio.exr"),
      model ? null : new T.TextureLoader().loadAsync("/q3/bench.webp"),
    ]);
    if (dead) {
      clear(root);
      hdr.dispose();
      bg?.dispose();
      return;
    }
    env = hdr;
    env.mapping = T.EquirectangularReflectionMapping;
    scene.environment = env;
    scene.environmentIntensity = 0.9;
    const src = (n) => root.getObjectByName(n);
    stageRoot = root;
    const ray = new T.Raycaster(),
      vec = new T.Vector2();
    if (model) {
      const group = new T.Group();
      scene.add(group);
      change = molecule(group, src, lab.id);
      controls = new OrbitControls(camera, canvas);
      controls.enablePan = false;
      controls.minDistance = 0.118;
      controls.maxDistance = 0.32;
      controls.enableDamping = true;
      controls.addEventListener("change", () => renderer.render(scene, camera));
      function draw() {
        frame = requestAnimationFrame(draw);
        controls.update();
      }
      draw();
      ro.observe(canvas);
      renderer.render(scene, camera);
      ready(true);
      return;
    }
    background = bg;
    bg.colorSpace = T.SRGBColorSpace;
    scene.background = bg;
    resize();
    scene.add(root);
    src("Tools").visible = false;
    const glass = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
  varying vec3 N,V;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 N,V;
  void main(){vec3 n=normalize(N);vec3 r=reflect(-normalize(V),n);
  float f=pow(1.-abs(dot(normalize(V),n)),2.7);
  float t=atan(r.x,r.z);
  float s=.85*exp(-pow(abs(t+1.15)*7.,6.))+.6*exp(-pow(abs(t-1.53)*18.,4.))+.6*exp(-pow(abs(t+.86)*36.,4.));
  s*=smoothstep(-.95,-.4,r.y);
  float rim=smoothstep(.45,.95,abs(n.y));
  vec3 col=mix(vec3(.25,.56,.63),vec3(.025,.14,.19),f);
  col=mix(col,vec3(1.),clamp(s+rim*.84,0.,1.));
  gl_FragColor=vec4(col,.025+f*.63+s*.42+rim*.31);
  #include <colorspace_fragment>
  }`,
    });
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name === "Glass") {
        o.material = glass;
        o.renderOrder = 5;
      }
      if (o.material.name === "Ink") o.renderOrder = 7;
    });
    tip = src("Pipette");
    const solution = src("Solution"),
      drop = src("Drop"),
      reagent = src("Dose");
    const liquid = new T.MeshPhysicalMaterial({
      color: lab.start,
      roughness: 0.14,
      metalness: 0.02,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      clearcoat: 0.7,
      side: T.DoubleSide,
    });
    const verts = solution.geometry.attributes.position,
      initial = verts.array.slice();
    solution.material = liquid;
    solution.renderOrder = 3;
    drop.material = reagent.material = new T.MeshStandardMaterial({
      color:
        lab.id === "redox"
          ? "#0084ed"
          : lab.id === "starch"
            ? "#8a3705"
            : lab.id === "litmus"
              ? "#814aac"
              : "#98cfe8",
      roughness: 0.12,
    });
    const base = new T.Color(lab.start),
      dest = new T.Color(lab.color);
    function clone(name, mat) {
      const o = src(name).clone();
      o.material = mat;
      scene.add(o);
      return o;
    }
    const pigment = new T.MeshStandardMaterial({
      color: lab.color,
      roughness: 0.48,
    });
    const deposit = clone("Deposit", pigment);
    deposit.position.y = 0.016;
    const strip = clone("Strip", src("Strip").material.clone());
    strip.position.set(0.013, 0.031, 0);
    strip.rotation.y = 0.38;
    strip.visible = ["redox", "metal"].includes(lab.id);
    if (lab.id === "chalk")
      for (let j = 0; j < 6; j++) {
        const o = clone("Grain", src("Grain").material);
        o.scale.set(5, 4, 4);
        o.position.set(0.013 * Math.cos(j), 0.019, 0.012 * Math.sin(j));
      }
    const gas = lab.kind === "gas",
      sed = lab.kind === "precip";
    const parts = new T.InstancedMesh(
      src("Particle").geometry,
      gas
        ? new T.MeshStandardMaterial({
            color: "#ecfcff",
            roughness: 0.08,
            metalness: 0.46,
          })
        : pigment,
      gas ? 66 : 270,
    );
    scene.add(parts);
    parts.frustumCulled = false;
    const dummy = new T.Object3D();
    const shadow = document.createElement("canvas");
    shadow.width = shadow.height = 128;
    const ctx = shadow.getContext("2d"),
      grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "#102735c0");
    grad.addColorStop(0.62, "#13293774");
    grad.addColorStop(1, "#12242a00");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(shadow);
    for (const [x, z, y, w] of [[0, 0, 13, 79]]) {
      const o = new T.Mesh(
        new T.PlaneGeometry(w * 0.001, w * 0.001),
        new T.MeshBasicMaterial({
          map: tex,
          depthWrite: false,
          transparent: true,
        }),
      );
      o.position.set(x * 0.001, y * 0.001 + 0.0001, z * 0.001);
      o.rotation.x = -Math.PI / 2;
      scene.add(o);
    }
    let last = 0,
      fall = -99;
    function draw() {
      frame = requestAnimationFrame(draw);
      const now = clock();
      if (now - last < 0.028) return;
      if (!action && !drag && now - fall > 5 && last > 0) return;
      last = now;
      const t = action ? now - action : 0;
      if (action) {
        tip.position.x =
          from * (1 - T.MathUtils.smoothstep(t, 0, 0.52)) +
          0.043 * T.MathUtils.smoothstep(t, 1.48, 2);
        if (t > 1.05 && fall < action) {
          fall = now;
          count++;
          onDose(count);
        }
        if (t > 2) {
          lock(false);
          action = 0;
          tip.position.x = 0.043;
        }
      }
      const age = now - fall,
        v = count - 1 + T.MathUtils.smoothstep(age, 0, 0.68);
      const amount = Math.max(0, v);
      solution.scale.y =
        ((50 + amount * (lab.kind === "tint" ? 0.05 : 5)) * 0.5012) / 25;
      if (age < 4) {
        for (let j = 0; j < verts.count; j++) {
          const k = j * 3 + 1;
          if (initial[k] < 0.022) continue;
          const radius = Math.hypot(initial[k - 1], initial[k + 1]);
          verts.setY(
            j,
            initial[k] +
              0.0016 * Math.sin(radius * 360 - age * 16) * Math.exp(-age * 2),
          );
        }
        verts.needsUpdate = true;
        solution.geometry.computeVertexNormals();
      }
      const portion =
        lab.kind === "dilution"
          ? amount / (2 + amount)
          : lab.kind === "ph" && lab.id === "buffer"
            ? amount * 0.08
            : lab.kind === "tint"
              ? Math.min(1, 0.68 * amount + 0.06 * amount)
              : Math.min(1, amount);
      liquid.color
        .copy(base)
        .lerp(
          dest,
          portion * (sed ? 0.43 : gas || lab.kind === "metal" ? 0 : 1),
        );
      liquid.opacity =
        gas || lab.kind === "metal"
          ? 0.22
          : sed
            ? 0.32
            : 0.68 + Math.min(1, amount) * 0.16;
      if (sed && count)
        liquid.color.copy(base).lerp(dest, 0.8 * Math.max(0.1, 1 - age / 4));
      if (lab.kind === "metal")
        strip.material.color
          .copy(src("Strip").material.color)
          .lerp(dest, Math.min(1, amount * 0.91));
      drop.visible = t > 0.52 && t < (lab.kind === "tint" ? 1.07 : 1.48);
      drop.position.y =
        -0.001 -
        (0.047 - amount * (lab.kind === "tint" ? 0.000025 : 0.0025)) *
          (lab.kind === "tint"
            ? ((t - 0.52) / 0.55) ** 2
            : (((t - 0.52) * 5) % 1) ** 2);
      reagent.scale.y =
        1 -
        0.55 * T.MathUtils.smoothstep(t, 0.52, 1.45) +
        0.55 * T.MathUtils.smoothstep(t, 1.5, 2);
      deposit.visible = sed && count > 0;
      deposit.scale.y = amount * 0.62 * T.MathUtils.smoothstep(age, 0, 3.7);
      parts.visible = (gas || sed) && count > 0 && age < 4;
      if (parts.visible) {
        for (let i = 0; i < parts.count; i++) {
          const u = (i * 0.75487766) % 1,
            r = 0.021 * Math.sqrt((i * 0.56984029) % 1),
            a = i * 2.4 + 0.15 * Math.sin(i + age);
          const f = gas ? (u + age * 0.79) % 1 : Math.max(0, u * (1 - age / 4));
          dummy.position.set(
            r * Math.cos(a),
            0.017 + f * (0.024 + amount * 0.0025),
            r * Math.sin(a),
          );
          dummy.scale.setScalar(
            (gas ? 0.6 + u : 0.43 + 0.59 * u) * Math.min(1, (4 - age) * 2),
          );
          dummy.updateMatrix();
          parts.setMatrixAt(i, dummy.matrix);
        }
        parts.instanceMatrix.needsUpdate = true;
      }
      renderer.render(scene, camera);
    }
    function xAt(e) {
      const box = canvas.getBoundingClientRect();
      vec.set(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2,
      );
      ray.setFromCamera(vec, camera);
      return ray.ray.at(
        -ray.ray.origin.z / ray.ray.direction.z,
        new T.Vector3(),
      ).x;
    }
    canvas.onpointerdown = (e) => {
      if (action) return;
      const x = xAt(e);
      if (
        Math.abs(x - tip.position.x) < 0.017 &&
        e.clientY <
          canvas.getBoundingClientRect().top + canvas.clientHeight * 0.57
      ) {
        drag = { id: e.pointerId, x };
        canvas.setPointerCapture(e.pointerId);
      }
    };
    canvas.onpointermove = (e) => {
      if (drag?.id === e.pointerId)
        tip.position.x = T.MathUtils.clamp(xAt(e), -0.056, 0.063);
    };
    canvas.onpointerup = (e) => {
      if (drag?.id === e.pointerId) {
        const ok =
          Math.abs(xAt(e)) < 0.024 || Math.abs(xAt(e) - drag.x) < 0.004;
        drag = null;
        last = 0;
        if (ok && count < 5) dose();
        else tip.position.x = 0.043;
      }
    };
    canvas.onpointercancel = () => {
      drag = null;
      tip.position.x = 0.043;
      last = 0;
    };
    draw();
    ready(true);
  }
  load().catch((e) => {
    console.error(e);
    if (!dead) ready(false);
  });
  return {
    dose,
    change(v) {
      change?.(v);
      renderer.render(scene, camera);
    },
    zoom(n) {
      zoom = model ? n : Math.max(1, n);
      resize();
      renderer.render(scene, camera);
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls?.dispose();
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
          null;
      clear(scene);
      if (stageRoot) clear(stageRoot);
      background?.dispose();
      env?.dispose();
      renderer.dispose();
    },
  };
}
