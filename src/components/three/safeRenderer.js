/* three.js (r163+) тек WebGL2-мен жұмыс істейді. Ескі интерактивті тақталарда, ескі Android
 * WebView-де немесе видеокарта драйвері бұғатталған компьютерде WebGL2 болмауы мүмкін —
 * сонда `new THREE.WebGLRenderer()` қате лақтырып, бүкіл бетті құлатады.
 * Бұл көмекші рендерерді қауіпсіз жасайды: сәтсіз болса, 3D орнына түсіндірме көрсетіп, null қайтарады.
 */
import * as THREE from "three";

let webgl2Cached = null;

export function hasWebGL2() {
  if (webgl2Cached !== null) return webgl2Cached;
  try {
    const canvas = document.createElement("canvas");
    webgl2Cached = Boolean(window.WebGL2RenderingContext && canvas.getContext("webgl2"));
  } catch {
    webgl2Cached = false;
  }
  return webgl2Cached;
}

function showNo3D(container) {
  container.innerHTML = "";
  const box = document.createElement("div");
  box.className = "no-webgl-note";
  box.innerHTML =
    "<strong>3D көрініс бұл құрылғыда ашылмады</strong>" +
    "<span>Браузер WebGL2 қолдамайды. Chrome, Edge, Firefox немесе Safari-дің жаңа нұсқасын " +
    "қолданыңыз немесе Android System WebView-ті жаңартыңыз. Беттің қалған бөлігі жұмыс істей береді.</span>";
  container.appendChild(box);
}

/**
 * @param {HTMLElement} container 3D кенеп салынатын элемент
 * @param {object} options THREE.WebGLRenderer параметрлері
 * @returns {THREE.WebGLRenderer | null}
 */
export function createSafeRenderer(container, options) {
  if (!hasWebGL2()) {
    showNo3D(container);
    return null;
  }
  try {
    return new THREE.WebGLRenderer(options);
  } catch (err) {
    console.warn("WebGL рендерер жасалмады:", err);
    showNo3D(container);
    return null;
  }
}
