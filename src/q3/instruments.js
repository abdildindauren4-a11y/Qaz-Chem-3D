import { rig } from "./rig";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export function instruments(canvas, id, onTap, ready) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.005, 3);
  let extra;
  const topic = !["weigh", "gasrig", "battery"].includes(id);
  const scales = id === "weigh",
    gas = id === "gasrig";
  const target = new T.Vector3(0, scales ? 0.048 : 0.072, 0);
  const orbit = new OrbitControls(camera, canvas);
  orbit.target.copy(target);
  orbit.enablePan = false;
  orbit.minPolarAngle = 0.32;
  orbit.maxPolarAngle = 1.53;
  orbit.minAzimuthAngle = -1.3;
  orbit.maxAzimuthAngle = 1.3;
  orbit.minDistance = 0.225;
  orbit.maxDistance = 0.75;
  const draw = () => renderer.render(scene, camera);
  function reset() {
    camera.position.set(0.01, scales ? 0.218 : 0.187, 0.43);
    orbit.update();
    draw();
  }
  reset();
  orbit.addEventListener("change", draw);
  const ro = new ResizeObserver(() => {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.zoom = Math.min(1.06, camera.aspect / 1.36);
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  });
  ro.observe(canvas);
  const sun = new T.DirectionalLight(0xfff4e2, 2.25);
  sun.position.set(-0.31, 0.52, 0.26);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -0.25,
    right: 0.25,
    top: 0.25,
    bottom: -0.25,
    near: 0.01,
    far: 1.4,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.00028;
  scene.add(sun, new T.HemisphereLight(0xe7f7ff, 0x8592ad, 1.6));
  let dead = false,
    root,
    state = {},
    renderState,
    frame,
    start,
    up;
  function release(o) {
    o.traverse((n) => {
      n.geometry?.dispose();
      n.material?.map?.dispose();
      n.material?.dispose();
    });
  }
  Promise.all([
    new GLTFLoader().loadAsync(topic ? "/q3/topics.glb" : "/q3/stations.glb"),
    new EXRLoader().loadAsync("/q3/studio.exr"),
  ])
    .then(([asset, env]) => {
      if (dead) {
        release(asset.scene);
        env.dispose();
        return;
      }
      scene.environment = env;
      env.mapping = T.EquirectangularReflectionMapping;
      root = asset.scene.getObjectByName(id);
      root.position.set(0, 0, 0);
      scene.add(root);
      release(asset.scene);
      const get = (name) => root.getObjectByName(name);
      root.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (["Glass", "Fluid", "BlueWater"].includes(m.name)) {
          const glass = m.name === "Glass";
          o.material = new T.MeshPhysicalMaterial({
            color: glass
              ? 0x8ccdd4
              : m.name === "BlueWater"
                ? 0x0074e6
                : 0x94d6ec,
            roughness: 0.12,
            transparent: true,
            opacity: glass ? 0.14 : 0.52,
            depthWrite: false,
            clearcoat: 1,
            side: T.DoubleSide,
          });
          if (glass) {
            o.material.onBeforeCompile = (s) => {
              s.fragmentShader = s.fragmentShader.replace(
                "#include <opaque_fragment>",
                "diffuseColor.a=0.075+0.68*pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.7);\n#include <opaque_fragment>",
              );
            };
          }
          o.renderOrder = glass ? 3 : 2;
        } else {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      const ray = new T.Raycaster();
      canvas.onpointerdown = (e) => {
        up = [e.clientX, e.clientY];
      };
      canvas.onpointerup = (e) => {
        if (!up || Math.hypot(up[0] - e.clientX, up[1] - e.clientY) > 8) return;
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(
          new T.Vector2(
            (2 * (e.clientX - r.left)) / r.width - 1,
            1 - (2 * (e.clientY - r.top)) / r.height,
          ),
          camera,
        );
        for (const hit of ray.intersectObject(root, true)) {
          let n = hit.object;
          while (n && n !== root) {
            if (
              topic &&
              (["ButtonA", "ButtonB", "Sample0", "Sample1", "Sample2"].includes(
                n.name,
              ) ||
                (!["isotopes", "spectra"].includes(id) && n.parent !== root))
            ) {
              onTap(n.name);
              return;
            }
            if (n.name === "Scale001" && scales) {
              onTap("Zero");
              return;
            }
            if (
              [
                "Zero",
                "Spoon",
                "Jar",
                "Trigger",
                "Flask",
                "SaltBridge",
                "Black",
                "Red",
                "Cell",
                "Cell001",
                "Cell_001",
              ].includes(n.name)
            ) {
              onTap(n.name);
              return;
            }
            n = n.parent;
          }
        }
      };
      if (topic) {
        extra = rig(id, root, draw);
        renderState = extra.update;
        renderState(state);
        ready(true);
        return;
      }
      let display;
      if (!gas) {
        const surface = document.createElement("canvas");
        surface.width = 512;
        surface.height = 148;
        const ctx = surface.getContext("2d"),
          map = new T.CanvasTexture(surface);
        map.colorSpace = T.SRGBColorSpace;
        const panel = new T.Mesh(
          new T.PlaneGeometry(scales ? 0.078 : 0.07, 0.022),
          new T.MeshBasicMaterial({ map, toneMapped: false }),
        );
        panel.position.set(
          scales ? -0.066 : 0,
          scales ? 0.024 : 0.14,
          scales ? 0.0615 : 0.0075,
        );
        scene.add(panel);
        display = (text) => {
          ctx.fillStyle = "#092d33";
          ctx.fillRect(0, 0, 512, 148);
          ctx.fillStyle = "#93ffd5";
          ctx.textAlign = "center";
          ctx.font = "bold 102px monospace";
          ctx.fillText(text, 256, 110);
          map.needsUpdate = true;
        };
      }
      const beads = [];
      if (gas) {
        const b = get("Bubble");
        b.visible = false;
        for (let i = 0; i < 40; i++) {
          let o = b.clone();
          o.visible = true;
          o.material = new T.MeshStandardMaterial({
            color: 0xcafaff,
            metalness: 0.52,
            roughness: 0.15,
          });
          scene.add(o);
          beads.push(o);
        }
      }
      const smooth = (v) => T.MathUtils.smoothstep(v, 0, 1);
      let previous = 0;
      renderState = (s) => {
        cancelAnimationFrame(frame);
        const old = previous;
        previous = s.grams;
        start = performance.now();
        const loop = () => {
          const t = (performance.now() - start) * 0.001;
          let again = false;
          if (scales) {
            const move = s.grams > old;
            const v = move ? Math.sin(Math.PI * Math.min(t, 1)) : 0;
            const spoon = get("Spoon");
            spoon.position.set(
              0.075 - 0.141 * v,
              0.065 + 0.062 * v,
              -0.022 * (1 - v),
            );
            spoon.rotation.z = v * 1.04;
            const grams = move && t < 0.49 ? old : s.grams;
            get("Heap").visible = grams > 0;
            get("Heap").scale.setScalar(Math.cbrt(grams / 10));
            display(((s.zero ? 0 : 12) + grams).toFixed(2) + " g");
            again = move && t < 1.03;
          } else if (gas) {
            const active = s.run,
              progress = active ? smooth((t - 1.4) / 3.5) : 0;
            get("Chalk").position.y =
              0.074 - (active ? 0.065 * smooth(t / 0.65) : 0);
            get("Trigger").position.y = active ? 0.126 : 0.133;
            const lime = get("Lime").material;
            lime.color.set(0x94d6ec).lerp(new T.Color(0xfffdf1), progress);
            lime.opacity = 0.49 + progress * 0.48;
            beads.forEach((o, i) => {
              const right = i >= 20,
                phase = (t * (right ? 0.84 : 1.5) + i * 0.612) % 1;
              o.visible =
                active && t > (right ? 1.35 : 0.52) && t < (right ? 6.4 : 5.7);
              o.position.set(
                (right ? 0.078 : -0.074) +
                  Math.sin(i * 3.7 + t) * (right ? 0.009 : 0.021),
                (right ? 0.034 : 0.01) + phase * (right ? 0.048 : 0.025),
                0.007 + 0.005 * Math.cos(i),
              );
              o.scale.setScalar(0.73 + (i % 6) * 0.27);
            });
            again = active && t < 6.45;
          } else {
            get("SaltBridge").position.set(
              0,
              s.bridge ? 0 : 0.065,
              s.bridge ? 0 : -0.045,
            );
            get("Black").position.y = s.black ? 0 : 0.026;
            get("Red").position.y = s.red ? 0 : 0.026;
            display(s.black && s.red && s.bridge ? "1.10 V" : "--.-- V");
          }
          draw();
          if (again) frame = requestAnimationFrame(loop);
        };
        loop();
      };
      renderState(state);
      ready(true);
    })
    .catch((e) => {
      console.error(e);
      if (!dead) ready(false);
    });
  return {
    update(s) {
      state = s;
      renderState?.(s);
    },
    reset,
    dispose() {
      dead = true;
      extra?.stop();
      cancelAnimationFrame(frame);
      ro.disconnect();
      orbit.dispose();
      canvas.onpointerdown = canvas.onpointerup = null;
      release(scene);
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
