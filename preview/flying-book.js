import * as THREE from "./vendor/three/three.module.min.js";

export function fly(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
  });
  renderer.setSize(480, 300, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1.6, 0.1, 50);
  camera.position.set(0, 0, 10);
  const book = new THREE.Group();
  scene.add(book);
  scene.add(new THREE.HemisphereLight(0xfffaff, 0x929bff, 1.9));
  const sun = new THREE.DirectionalLight(0xfff0ce, 2.5);
  sun.position.set(-4, 6, 5);
  scene.add(sun);
  const material = (color, shine = 18) =>
    new THREE.MeshPhongMaterial({
      color,
      shininess: shine,
      side: THREE.DoubleSide,
    });
  const gold = material(0xffbc11, 65),
    ivory = material(0xfffbea),
    blue = material(0x25329a),
    red = material(0xdd1e35);
  function add(parent, geometry, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function paperTexture(side) {
    const page = document.createElement("canvas");
    page.width = 256;
    page.height = 360;
    const ctx = page.getContext("2d");
    const gradient = ctx.createLinearGradient(
      side === 1 ? 0 : 256,
      0,
      side === 1 ? 256 : 0,
      0,
    );
    gradient.addColorStop(0, "#968669");
    gradient.addColorStop(0.18, "#e5ddbf");
    gradient.addColorStop(0.57, "#fffef6");
    gradient.addColorStop(1, "#fff6d5");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 360);
    ctx.fillStyle = "#27307c";
    ctx.textAlign = "center";
    ctx.font = "italic bold 36px Times";
    ctx.fillText(side === 1 ? "☾" : "☀", 128, 65);
    for (let i = 0; i < 15; i++) {
      ctx.fillRect(
        32,
        93 + 14 * i,
        i % 5 === 4 ? 113 : 185 + Math.cos(i * 3) * 10,
        4,
      );
    }
    ctx.fillStyle = "#b85c22";
    ctx.font = "26px Times";
    ctx.fillText("✦", 128, 335);
    const map = new THREE.CanvasTexture(page);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshPhongMaterial({ map, side: THREE.DoubleSide });
  }
  const wings = [];
  for (const side of [-1, 1]) {
    const half = new THREE.Group();
    book.add(half);
    half.rotation.y = -side * 0.35;
    add(
      half,
      new THREE.BoxGeometry(1.92, 2.6, 0.115),
      blue,
      side * 0.95,
      0,
      -0.17,
    );
    add(
      half,
      new THREE.BoxGeometry(1.83, 2.51, 0.22),
      ivory,
      side * 0.91,
      0,
      0,
    );
    for (let i = 0; i < 4; i++)
      add(
        half,
        new THREE.BoxGeometry(1.84, 2.52, 0.012),
        gold,
        side * 0.91,
        0,
        -0.09 + i * 0.048,
      );
    const page = new THREE.PlaneGeometry(1.83, 2.5, 24, 1);
    const v = page.attributes.position;
    for (let i = 0; i < v.count; i++)
      v.setZ(i, 0.17 * Math.cos((v.getX(i) * Math.PI) / 1.83));
    page.computeVertexNormals();
    add(half, page, paperTexture(side), side * 0.915, 0, 0.12);
    const wing = new THREE.Group();
    book.add(wing);
    wing.position.set(side * 1.65, 0.1, 0.22);
    wings.push(wing);
    for (let i = 0; i < 7; i++) {
      const length = 2.85 - i * 0.23,
        angle = 0.83 - i * 0.19;
      const feather = add(
        wing,
        new THREE.SphereGeometry(1, 18, 10),
        i % 2 ? material(0xdde8ff) : ivory,
        (side * Math.cos(angle) * length) / 2,
        (Math.sin(angle) * length) / 2 - i * 0.061,
        0.056 * i,
      );
      feather.scale.set(length / 2, 0.235, 0.14);
      feather.rotation.z = side * angle;
    }
    for (let i = 0; i < 5; i++) {
      const a = 0.68 - i * 0.3;
      const f = add(
        wing,
        new THREE.SphereGeometry(1, 16, 10),
        ivory,
        side * 0.61 * Math.cos(a),
        0.68 * Math.sin(a) - 0.08,
        0.43,
      );
      f.scale.set(0.81, 0.25, 0.16);
      f.rotation.z = side * a;
    }
  }
  add(
    book,
    new THREE.BoxGeometry(0.14, 0.8, 0.04),
    red,
    0.16,
    -1.35,
    0.25,
  ).rotation.z = -0.13;
  const leaf = new THREE.Group();
  book.add(leaf);
  leaf.position.z = 0.15;
  const turning = add(
    leaf,
    new THREE.PlaneGeometry(1.83, 2.5, 24, 1),
    paperTexture(1),
    0.915,
  );
  const halo = add(
    book,
    new THREE.TorusGeometry(0.82, 0.065, 12, 64),
    gold,
    0,
    2.02,
    -0.35,
  );
  halo.rotation.x = 1.43;
  const stars = [];
  for (let i = 0; i < 9; i++) {
    const shape = new THREE.Shape();
    for (let j = 0; j < 10; j++) {
      const r = j % 2 ? 0.49 : 1,
        a = Math.PI * 0.5 + (j * Math.PI) / 5;
      shape[j ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a));
    }
    shape.closePath();
    const star = add(
      scene,
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.26,
        bevelThickness: 0.08,
        bevelSize: 0.055,
        bevelSegments: 2,
      }),
      gold,
    );
    star.scale.setScalar(0.09 + (i % 3) * 0.047);
    stars.push(star);
  }
  let active = false,
    frame,
    previous = -100,
    mouse = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  canvas.onpointermove = (e) => {
    mouse = e.offsetX / canvas.clientWidth - 0.5;
  };
  canvas.onpointerleave = () => (mouse = 0);
  function draw(now) {
    if (!active) return;
    if (!reduced.matches) frame = requestAnimationFrame(draw);
    if (now - previous < 78) return;
    previous = now;
    const t = reduced.matches ? 0 : now * 0.001;
    book.position.y = -0.12 + Math.sin((t * Math.PI * 2) / 3.6) * 0.14;
    book.rotation.set(
      -0.38 + 0.07 * Math.sin((t * Math.PI * 2) / 3.6),
      0.18 * Math.sin((t * Math.PI * 2) / 3.6) + mouse * 0.7,
      0.07 * Math.sin((t * Math.PI * 2) / 3.6),
    );
    wings.forEach(
      (wing, i) =>
        (wing.rotation.z =
          (i ? 1 : -1) * (0.23 * Math.sin((t * Math.PI * 4) / 3.6) + 0.03)),
    );
    const progress = THREE.MathUtils.smoothstep(t % 3.6, 1.95, 3.29);
    leaf.rotation.y = -0.35 - progress * (Math.PI - 0.7);
    turning.visible = progress > 0 && progress < 1;
    const v = turning.geometry.attributes.position;
    for (let i = 0; i < v.count; i++)
      v.setZ(
        i,
        0.32 *
          Math.sin(progress * Math.PI) *
          Math.cos((v.getX(i) * Math.PI) / 1.83),
      );
    v.needsUpdate = true;
    stars.forEach((star, i) => {
      const a =
        (i * Math.PI * 2) / stars.length +
        Math.sin((t * Math.PI * 2) / 3.6) * 0.17;
      star.position.set(4.12 * Math.cos(a), 2.26 * Math.sin(a), -0.8);
      star.rotation.set(0.2, (t * Math.PI * 2) / 3.6 + i, a);
    });
    renderer.render(scene, camera);
    canvas.classList.add("ready");
  }
  function start() {
    cancelAnimationFrame(frame);
    previous = -100;
    draw(performance.now());
  }
  reduced.addEventListener("change", start);
  const observer = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    start();
  });
  observer.observe(canvas);
}
