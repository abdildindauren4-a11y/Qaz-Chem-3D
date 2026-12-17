import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export function rig(canvas, pins, ready) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(1.6, devicePixelRatio));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(33, 1, 0.005, 4),
    controls = new OrbitControls(cam, canvas);
  const gen = new T.PMREMGenerator(r),
    room = new RoomEnvironment(),
    env = gen.fromScene(room, 0.04);
  scene.environment = env.texture;
  room.dispose();
  gen.dispose();
  scene.environmentIntensity = 0.7;
  const sun = new T.DirectionalLight(0xfff4e2, 1.6);
  sun.position.set(-0.3, 0.5, 0.26);
  scene.add(sun, new T.HemisphereLight(0xe7f7ff, 0x8592ad, 1.15));
  controls.enablePan = false;
  controls.minPolarAngle = 0.85;
  controls.maxPolarAngle = 1.53;
  controls.minAzimuthAngle = -0.65;
  controls.maxAzimuthAngle = 0.65;
  controls.target.set(0, 0.078, 0);
  let root,
    dead = false,
    show = () => {};
  function draw() {
    r.render(scene, cam);
    pins.forEach((el, i) => {
      const v = new T.Vector3(i ? 0.078 : -0.068, i ? 0.128 : 0.131, 0).project(
        cam,
      );
      el.style.left = (1 + v.x) * 50 + "%";
      el.style.top = (1 - v.y) * 50 + "%";
    });
  }
  function home() {
    const a = canvas.clientWidth / canvas.clientHeight;
    if (!a) return;
    r.setSize(canvas.clientWidth, canvas.clientHeight, false);
    cam.aspect = a;
    cam.updateProjectionMatrix();
    const d = Math.max(0.392, 0.58 / a);
    cam.position.set(0.008, 0.078 + d * 0.23, d);
    controls.minDistance = 0.77 * d;
    controls.maxDistance = 1.35 * d;
    controls.update();
    draw();
  }
  const ro = new ResizeObserver(home);
  ro.observe(canvas);
  controls.addEventListener("change", draw);
  home();
  const release = (o) =>
    o.traverse((n) => {
      n.geometry?.dispose();
      n.material?.dispose();
    });
  const url =
    typeof __CARBON_FILE__ === "string" ? __CARBON_FILE__ : "/q3/stations.glb";
  new GLTFLoader()
    .loadAsync(url)
    .then(({ scene: asset }) => {
      if (dead) {
        release(asset);
        return;
      }
      root = asset.getObjectByName("gasrig");
      root.position.set(0, 0, 0);
      scene.add(root);
      release(asset);
      const get = (n) => root.getObjectByName(n);
      root.children
        .filter((n) => n.position.z > 0.055)
        .forEach((n) => (n.visible = false));
      root.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.material.name,
          glass = name === "Glass";
        if (glass || name === "Fluid") {
          o.material = new T.MeshPhysicalMaterial({
            color: glass ? 0x85cddc : 0x74bddb,
            transparent: true,
            opacity: glass ? 0.12 : 0.55,
            roughness: 0.13,
            depthWrite: false,
            clearcoat: 0.85,
            side: T.DoubleSide,
          });
          o.renderOrder = glass ? 3 : 2;
          if (glass)
            o.material.onBeforeCompile = (s) => {
              s.fragmentShader = s.fragmentShader.replace(
                "#include <opaque_fragment>",
                "diffuseColor.a=0.058+0.65*pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.9);\n#include <opaque_fragment>",
              );
            };
        }
      });
      get("Bubble").visible = false;
      const chalk = get("Chalk"),
        lime = get("Lime").material,
        pipe = get("Delivery");
      const glass = new T.Mesh(
        new T.SphereGeometry(0.009, 36, 24),
        new T.MeshPhysicalMaterial({
          color: 0x558ebf,
          metalness: 0.12,
          roughness: 0.08,
          transparent: true,
          opacity: 0.84,
          clearcoat: 1,
        }),
      );
      get("Flask").add(glass);
      const sphere = new T.SphereGeometry(1, 12, 10);
      function bead(m) {
        const b = new T.Mesh(sphere, m);
        root.add(b);
        b.renderOrder = 4;
        return b;
      }
      const bubbles = Array.from({ length: 56 }, () =>
        bead(
          new T.MeshStandardMaterial({
            color: 0xcdfaff,
            metalness: 0.5,
            roughness: 0.06,
          }),
        ),
      );
      const marker = Array.from({ length: 6 }, () =>
        bead(new T.MeshBasicMaterial({ color: 0xf9bd38 })),
      );
      const path = new T.CatmullRomCurve3(
        [
          [-68, 115],
          [-68, 149],
          [-56, 157],
          [65, 157],
          [78, 148],
          [78, 33],
        ].map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0)),
      );
      const suspended = Array.from({ length: 85 }, () =>
        bead(
          new T.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.6,
          }),
        ),
      );
      show = (sample, t, connected, trace) => {
        const reacts = sample === 0,
          cloud = reacts ? T.MathUtils.smoothstep(t, 2.5, 7.8) : 0;
        pipe.visible = connected;
        chalk.visible = reacts;
        glass.visible = sample === 1;
        const y = 0.074 - 0.064 * T.MathUtils.smoothstep(t, 0, 0.75);
        chalk.position.y = y;
        chalk.scale.setScalar(1 - 0.31 * T.MathUtils.smoothstep(t, 1, 7));
        glass.position.y = y + 0.004;
        get("Trigger").position.y = t > 0 ? 0.126 : 0.133;
        lime.color.set(0x71bbdd).lerp(new T.Color(0xfffdf4), cloud);
        lime.opacity = 0.48 + 0.5 * cloud;
        bubbles.forEach((b, i) => {
          const right = i >= 28,
            v = (t * (right ? 0.9 : 1.22) + i * 0.618) % 1;
          b.visible =
            reacts && t > (right ? 2.4 : 0.58) && t < (right ? 8.9 : 7.5);
          b.position.set(
            (right ? 0.078 : -0.074) +
              Math.sin(3.2 * i + t) * (right ? 0.009 : 0.021),
            (right ? 0.034 : 0.011) + v * (right ? 0.046 : 0.023),
            0.005 + 0.005 * Math.cos(i),
          );
          b.scale.setScalar(0.00082 + (i % 5) * 0.00032);
        });
        marker.forEach((b, i) => {
          const u = (t - 0.7 - i * 0.34) * 0.58;
          b.visible = trace && reacts && u >= 0 && u <= 3.99 && t < 8.5;
          path.getPointAt(Math.max(0, u % 1), b.position);
          b.position.z += 0.0036;
          b.scale.setScalar(0.00275);
        });
        suspended.forEach((b, i) => {
          b.visible = cloud > 0;
          b.position.set(
            0.078 + 0.012 * Math.sin(i * 1.96),
            0.029 + ((i * 0.611 + t * 0.04) % 1) * 0.051,
            0.004 + 0.005 * Math.cos(i * 7),
          );
          b.scale.setScalar(0.00085 * cloud);
        });
        draw();
      };
      ready(true);
    })
    .catch((e) => {
      if (!dead) {
        console.error(e);
        ready(false);
      }
    });
  return {
    home,
    update(...args) {
      show(...args);
    },
    dispose() {
      dead = true;
      ro.disconnect();
      controls.dispose();
      release(scene);
      env.dispose();
      r.dispose();
    },
  };
}
