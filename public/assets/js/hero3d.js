// GHOST ARENA — flor 3D real (WebGL / Three.js) para el hero.
// El logo está trazado en capas (base negra, pétalos dorados, detalles blancos) en /assets/img/flower3d.json
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const toShapes = (polys) =>
  polys.map((p) => {
    const s = new THREE.Shape(p.o.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const h of p.h) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
    return s;
  });

function glowTexture(color, inner = 0.0, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d"), r = size / 2;
  const grd = g.createRadialGradient(r, r, r * inner, r, r, r);
  grd.addColorStop(0, color);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function initHero3D(canvas, { onReady } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  // ---------- flor ----------
  const data = await (await fetch("/assets/img/flower3d.json")).json();
  const flower = new THREE.Group();
  const bevel = { bevelEnabled: true, bevelSegments: 3, curveSegments: 6 };
  const mats = {
    base: new THREE.MeshPhysicalMaterial({ color: 0x0c0b0a, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4aa36, metalness: 1, roughness: 0.26, emissive: 0x2a1d02, emissiveIntensity: 0.4 }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xf4f2ec, metalness: 0.05, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 })
  };
  const geos = {};
  const layer = (key, depth, z, bt, bs, parent) => {
    geos[key] ||= new THREE.ExtrudeGeometry(toShapes(data[key]), { ...bevel, depth, bevelThickness: bt, bevelSize: bs });
    const m = new THREE.Mesh(geos[key], mats[key]);
    m.position.z = z;
    parent.add(m);
  };
  layer("base", 0.2, -0.1, 0.035, 0.02, flower);
  // cara delantera y trasera (la trasera es la misma, girada 180°) para que se vea bien al girar
  for (const back of [false, true]) {
    const face = new THREE.Group();
    layer("gold", 0.05, 0.13, 0.02, 0.008, face);
    layer("white", 0.04, 0.13, 0.015, 0.006, face);
    if (back) face.scale.z = -1; // espejo en profundidad: queda alineada con la silueta por detrás
    flower.add(face);
  }
  flower.scale.setScalar(1.08);
  scene.add(flower);

  // halo dorado detrás
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(200,160,42,0.9)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  halo.scale.set(5.2, 5.2, 1);
  halo.position.z = -0.8;
  scene.add(halo);

  // partículas de polvo dorado
  const N = small ? 260 : 700;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = 1.8 + Math.random() * 3.6, a = Math.random() * Math.PI * 2, y = (Math.random() - 0.5) * 4.2;
    pos.set([Math.cos(a) * r, y, Math.sin(a) * r - 1], i * 3);
    seed[i] = Math.random();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({
    size: small ? 0.05 : 0.04, map: glowTexture("rgba(255,214,110,1)", 0, 64), color: 0xffffff,
    transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  scene.add(dust);

  // luces
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.PointLight(0xc8a02a, 30, 12); rim.position.set(-2.5, -1.5, -1.5); scene.add(rim);
  const rim2 = new THREE.PointLight(0xffe2a0, 18, 10); rim2.position.set(2.8, 2, 1.5); scene.add(rim2);

  // ---------- interacción ----------
  let mx = 0, my = 0, tx = 0, ty = 0, scroll = 0, visible = true, running = true;
  const hero = canvas.closest(".hero") || document.body;
  addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  addEventListener("scroll", () => { scroll = Math.min(1, scrollY / Math.max(1, hero.offsetHeight)); }, { passive: true });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);
  document.addEventListener("visibilitychange", () => (running = !document.hidden));

  // dónde va la flor: a la derecha en escritorio, arriba en móvil
  let baseX = 0, baseY = 0;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = w / h;
    camera.aspect = a;
    if (a < 0.9) {
      // móvil: flor al 60% del ancho, centrada a ~230px del borde superior
      const halfW = (2.4 / 0.6) / 2, halfH = halfW / a;
      camera.position.z = halfH / Math.tan(THREE.MathUtils.degToRad(16));
      baseX = 0; baseY = halfH * (1 - (2 * Math.min(240, h * 0.3)) / h);
    }
    else { camera.position.z = 6.2; const halfW = Math.tan(THREE.MathUtils.degToRad(16)) * 6.2 * a; baseX = Math.min(halfW * 0.5, 2.3); baseY = 0.05; }
    halo.position.x = baseX; halo.position.y = baseY;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  const clock = new THREE.Clock();
  let first = true;
  renderer.setAnimationLoop(() => {
    if (!visible || !running) return;
    const t = clock.getElapsedTime();
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    flower.rotation.y = t * 0.32 + tx * 0.55;
    flower.rotation.x = ty * 0.35 + Math.sin(t * 0.7) * 0.08 + scroll * 0.6;
    flower.rotation.z = Math.sin(t * 0.4) * 0.05;
    flower.position.x = baseX;
    flower.position.y = baseY + Math.sin(t * 1.1) * 0.08 + scroll * 0.9;
    halo.material.opacity = 0.42 + Math.sin(t * 1.6) * 0.1;
    dust.rotation.y = t * 0.04 + tx * 0.1;
    dust.position.y = Math.sin(t * 0.3) * 0.1;
    dust.position.x = baseX * 0.6;
    rim.position.x = Math.cos(t * 0.6) * 2.8;
    renderer.render(scene, camera);
    if (first) { first = false; onReady?.(); }
  });
  return { renderer, scene };
}
