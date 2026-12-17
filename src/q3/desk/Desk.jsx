import React, { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import "./desk.css";
export function Desk({
  grade,
  title,
  solo,
  game,
  slug,
  keys,
  children,
  play,
  goal,
}) {
  const [g, G] = useState(false),
    d = useRef();
  return (
    <main className="studyQ">
      <div className="innerQ">
        <header>
          {!solo && <a href="#q3">← Каталог</a>}
          <b>QazChem</b>
          <small>{grade}-сынып · III тоқсан</small>
          <button onClick={() => d.current.showModal()}>Жауап кілті</button>
        </header>
        <h1>{title}</h1>
        <nav>
          <button aria-pressed={!g} onClick={() => G(false)}>
            3D зерттеу
          </button>
          <button aria-pressed={g} onClick={() => G(true)}>
            {game}
          </button>
          {!solo && <a href={"#live/" + slug}>QR · 8 сұрақ</a>}
        </nav>
        <div hidden={g}>{children}</div>
        <div hidden={!g}>{play}</div>
        <footer>Оқу мақсаты · {goal}</footer>
        <dialog
          ref={d}
          onClick={(e) => {
            if (e.target === d.current) d.current.close();
          }}
        >
          <button onClick={() => d.current.close()}>Жабу</button>
          <h2>Жауап кілті</h2>
          {keys}
        </dialog>
      </div>
    </main>
  );
}
export function Scene({ draw, label, select }) {
  const ref = useRef(),
    cb = useRef(),
    reset = useRef(),
    [err, E] = useState(false);
  cb.current = select;
  useEffect(() => {
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      E(true);
      return;
    }
    const host = ref.current,
      el = renderer.domElement,
      s = new T.Scene(),
      cam = new T.PerspectiveCamera(35, 1, 0.05, 100);
    host.append(el);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    cam.position.z = 10;
    let controls = new OrbitControls(cam, el);
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 18;
    const shine = new T.DirectionalLight(0xfff6df, 2.3);
    shine.position.set(-3, 6, 5);
    const rim = new T.DirectionalLight(0x90eaff, 3);
    rim.position.set(4, 1, -4);
    s.add(shine, rim, new T.HemisphereLight(0xf2fcff, 0x8196be, 1.7));
    function mesh(geo, c, x, y, z, id, extra = {}) {
      let m = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ color: c, roughness: 0.32, ...extra }),
      );
      m.position.set(x, y, z);
      m.userData.id = id;
      s.add(m);
      return m;
    }
    function ball(x, y, z, r, c, id, extra) {
      return mesh(new T.SphereGeometry(r, 36, 24), c, x, y, z, id, extra);
    }
    function link(a, b, r = 0.07, c = 0xd7e6ef, id) {
      let A = new T.Vector3(...a),
        B = new T.Vector3(...b),
        M = A.clone().lerp(B, 0.5),
        m = mesh(
          new T.CylinderGeometry(r, r, A.distanceTo(B), 24),
          c,
          M.x,
          M.y,
          M.z,
          id,
        );
      m.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        B.sub(A).normalize(),
      );
      return m;
    }
    draw({ T, s, mesh, ball, link });
    function render() {
      renderer.render(s, cam);
    }
    function size() {
      if (!host.clientWidth) return;
      cam.aspect = host.clientWidth / host.clientHeight;
      cam.position
        .normalize()
        .multiplyScalar(10 * Math.max(1, 1.1 / cam.aspect));
      cam.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
      render();
    }
    let obs = new ResizeObserver(size);
    obs.observe(host);
    size();
    controls.addEventListener("change", render);
    reset.current = () => {
      controls.reset();
      size();
    };
    let down;
    el.onpointerdown = (e) => (down = e);
    el.onpointerup = (e) => {
      if (
        !down ||
        Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 6
      )
        return;
      let b = el.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - b.x)) / b.width - 1,
          y: 1 - (2 * (e.clientY - b.y)) / b.height,
        },
        cam,
      );
      let hit = ray
        .intersectObjects(s.children)
        .find((h) => h.object.userData.id != null);
      if (hit) cb.current?.(hit.object.userData.id);
    };
    el.onkeydown = (e) => {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        cam.position.applyAxisAngle(
          new T.Vector3(
            ...(["ArrowUp", "ArrowDown"].includes(e.key)
              ? [1, 0, 0]
              : [0, 1, 0]),
          ),
          ["ArrowUp", "ArrowLeft"].includes(e.key) ? 0.2 : -0.2,
        );
        controls.update();
      }
    };
    el.tabIndex = 0;
    el.setAttribute("aria-label", label);
    return () => {
      controls.dispose();
      obs.disconnect();
      s.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
      el.remove();
      renderer.dispose();
    };
  }, [draw]);
  return (
    <div className="qview">
      <div ref={ref} />
      <strong>{label}</strong>
      <button onClick={() => reset.current?.()} aria-label="Бастапқы ракурс">
        ↺
      </button>
      <span>
        {err
          ? "WebGL 2 қолдайтын браузерде қайта ашыңыз"
          : "Бұру үшін сырғытыңыз · Масштабты екі саусақпен өзгертіңіз"}
      </span>
    </div>
  );
}
