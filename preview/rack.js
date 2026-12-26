import * as T from "./vendor/three/three.module.min.js";

function cover(title, index) {
  const page = document.createElement("canvas");
  page.width = 300;
  page.height = 390;
  const c = page.getContext("2d");
  const [paper, ink, accent] = [
    ["#ff799c", "#310843", "#ffef78"],
    ["#ffec9e", "#b91c03", "#ff7228"],
    ["#18141e", "#fff5cc", "#ff491b"],
    ["#b3fcfb", "#151eac", "#fff"],
    ["#b7ff5c", "#051f1c", "#04826f"],
    ["#6d2cad", "#ffefb1", "#ff8ccc"],
  ][index % 6];
  c.fillStyle = paper;
  c.fillRect(0, 0, 300, 390);
  c.fillStyle = ink;
  c.font = "bold 14px monospace";
  c.fillText("Nº " + String(index + 1).padStart(2, "0"), 14, 22);
  c.fillText("✦    ✦    ✦", 190, 22);
  c.fillRect(14, 28, 272, 2);
  c.textAlign = "center";
  let size = 68,
    lines = [];
  do {
    c.font =
      (index % 2 ? "bold " : "italic bold ") +
      size +
      "px " +
      (index % 3 === 1 ? "Arial" : "Times");
    lines = [""];
    for (const word of title.split(" ")) {
      const trial = (lines.at(-1) + " " + word).trim();
      if (lines.at(-1) && c.measureText(trial).width > 275) lines.push(word);
      else lines[lines.length - 1] = trial;
    }
    if (lines.length * size <= 128) break;
    size -= 2;
  } while (size > 20);
  lines.forEach((l, i) =>
    c.fillText(
      l,
      150,
      100 + (i - (lines.length - 1) / 2) * size * 0.92 + size * 0.28,
      276,
    ),
  );
  c.translate(150, 257);
  function oval(x, y, w, h, col, r = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  switch (index % 6) {
    case 0:
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6);
        oval(0, -59, 18, 47, ink);
      }
      oval(0, 0, 38, 38, accent);
      break;
    case 1:
      for (let y = -3; y < 5; y++)
        for (let x = -5; x < 5; x++)
          if ((x + y) % 2) c.fillRect(x * 31, y * 31, 31, 31);
      oval(0, 0, 77, 77, accent);
      oval(0, 0, 44, 44, paper);
      break;
    case 2:
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.translate(i * 76, 0);
        c.rotate(i * 0.23);
        c.fillStyle = ink;
        c.fillRect(-6, 0, 12, 130);
        oval(0, -15, 16, 27, accent);
        oval(0, -43, 18, 46, "#ff7b15");
        oval(0, -37, 11, 29, "#fffc96");
        c.restore();
      }
      break;
    case 3:
      for (let i = 0; i < 15; i++)
        oval(0, 0, 140 - i * 9, 89 - i * 6, i % 2 ? paper : ink, -0.38);
      oval(0, 0, 44, 44, accent);
      oval(0, 0, 23, 23, ink);
      break;
    case 4:
      for (let i = 0; i < 18; i++) {
        c.rotate(Math.PI / 9);
        oval(0, -55, 9, 43, i % 2 ? accent : ink, 0.6);
      }
      break;
    case 5:
      for (let i = -3; i <= 3; i++) {
        oval(i * 38, 20, 39, 73, accent, i * 0.2);
        oval(i * 38, 35, 24, 52, ink, i * 0.2);
      }
      break;
  }
  return page;
}

// Orthographic projection keeps the covers affine. Paint the Three.js scene
// in shelf order so the same animation works without a GPU context.
export function rack(canvas, preview, open) {
  const ctx = canvas.getContext("2d"),
    W = canvas.width,
    H = canvas.height;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.65, 2.65, 2.8, -2.8, 0.1, 50);
  camera.position.set(0, 1.85, 12);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const stand = new T.Group(),
    front = new T.Group();
  scene.add(stand);
  stand.add(front);
  front.rotation.x = -0.24;
  const mags = Array.from({ length: 4 }, (_, i) => {
    const m = new T.Mesh(new T.BoxGeometry(1.55, 2, 0.09));
    m.position.set(i % 2 ? 0.84 : -0.84, 0.9 - Math.floor(i / 2) * 1.82, 0.14);
    front.add(m);
    return m;
  });
  const point = (obj, x, y, z) => {
    const v = new T.Vector3(x, y, z)
      .applyMatrix4(obj.matrixWorld)
      .project(camera);
    return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2];
  };
  function tube(a, b, d) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]),
      dx = (Math.sin(angle) * d) / 2,
      dy = (-Math.cos(angle) * d) / 2;
    const g = ctx.createLinearGradient(
      a[0] - dx,
      a[1] - dy,
      a[0] + dx,
      a[1] + dy,
    );
    [
      "#18204c",
      "#677ab1",
      "#fff",
      "#acbde2",
      "#32345c",
      "#e7ffff",
      "#fff",
    ].forEach((col, i) => g.addColorStop(i / 6, col));
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = d;
    ctx.lineCap = "round";
    ctx.strokeStyle = g;
    ctx.stroke();
  }
  const p = (...a) => point(front, ...a);
  const rail = (y, z, d) => tube(p(-1.78, y, z), p(1.78, y, z), d);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(min-width: 761px)");
  const emphasizeCovers = document.documentElement.hasAttribute("data-extras");
  let cards = [],
    active,
    hover,
    frame,
    last = -100;
  function draw(t) {
    const time = reduce.matches ? 0 : t * 0.001;
    const rise = emphasizeCovers && desktop.matches ? 0.84 : 0.32;
    stand.rotation.y = 0.12 * Math.cos(time * 1.17) + 0.055;
    stand.position.y = 0.03 * Math.sin(time * 2);
    mags.forEach((m, i) => {
      const lift = cards[i] && cards[i].item === (hover || active) ? 1 : 0;
      m.position.z +=
        (0.14 + lift * 0.3 - m.position.z) * (reduce.matches ? 1 : 0.55);
      m.position.y =
        0.9 - Math.floor(i / 2) * 1.82 + (m.position.z - 0.14) * rise;
      m.rotation.z = (i % 2 ? 1 : -1) * (0.018 + (m.position.z - 0.14) * 0.12);
      m.visible = !!cards[i];
    });
    scene.updateMatrixWorld();
    ctx.clearRect(0, 0, W, H);
    for (const x of [-1.78, 1.78]) {
      tube(p(x, 1.75, 0), p(x, -1.79, -1.81), 14);
      tube(p(x, -2.22, 0.43), p(x, -1.79, -1.81), 19);
    }
    rail(1.94, 0, 18);
    for (const x of [-1.78, 1.78]) tube(p(x, 2.05, 0), p(x, -2.22, 0), 17);
    for (let row = 0; row < 2; row++) {
      const y = -0.1 - row * 1.82;
      rail(y, 0.14, 12);
      for (let i = row * 2; i < row * 2 + 2; i++) {
        if (!cards[i]) continue;
        const m = mags[i],
          a = point(m, -0.775, 1, 0.045),
          b = point(m, 0.775, 1, 0.045),
          c = point(m, -0.775, -1, 0.045);
        ctx.save();
        ctx.transform(
          (b[0] - a[0]) / 300,
          (b[1] - a[1]) / 300,
          (c[0] - a[0]) / 390,
          (c[1] - a[1]) / 390,
          ...a,
        );
        ctx.fillStyle = "#bab9d7";
        ctx.fillRect(-6, -4, 312, 396);
        ctx.drawImage(cards[i].image, 0, 0);
        ctx.restore();
      }
      for (const x of [-1.78, 1.78])
        tube(p(x, y + 0.27, 0), p(x, y + 0.27, 0.34), 7);
      rail(y + 0.27, 0.34, 8);
    }
    for (let i = 0; i < 4; i++) {
      const [x, y] = p(i % 2 ? 1.78 : -1.78, 1.94 - i * 1.28, 0.25);
      const r = 22 * Math.pow(Math.max(0, Math.cos(time * 3 + i * 1.5)), 6);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        let s = j % 2 ? r * 0.16 : r;
        ctx.lineTo(
          x + s * Math.cos((j * Math.PI) / 4),
          y + s * Math.sin((j * Math.PI) / 4),
        );
      }
      ctx.fill();
    }
  }
  function animate(t) {
    if (t - last >= 80) {
      draw(t);
      last = t;
    }
    if (!reduce.matches) frame = requestAnimationFrame(animate);
  }
  function restart() {
    cancelAnimationFrame(frame);
    if (canvas.isConnected && canvas.getClientRects().length) {
      draw(performance.now());
      if (!reduce.matches) frame = requestAnimationFrame(animate);
    }
  }
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) restart();
    else cancelAnimationFrame(frame);
  }).observe(canvas);
  reduce.onchange = restart;
  const ray = new T.Raycaster();
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) * 2) / r.width - 1,
        1 - ((e.clientY - r.top) * 2) / r.height,
      ),
      camera,
    );
    const target = ray.intersectObjects(mags.filter((m) => m.visible))[0]
      ?.object;
    return cards[mags.indexOf(target)]?.item;
  }
  canvas.onpointermove = (e) => {
    if (e.pointerType === "touch") return;
    const item = hit(e);
    if (item !== hover) {
      hover = item;
      canvas.style.cursor = item ? "pointer" : "";
      preview(item);
      if (reduce.matches) draw(0);
    }
  };
  canvas.onpointerleave = () => {
    hover = null;
    preview(null);
    if (reduce.matches) draw(0);
  };
  canvas.onclick = (e) => {
    const item = hit(e);
    if (item) open(item);
  };
  return (items, chosen, offset) => {
    if (
      items.some((item, i) => item !== cards[i]?.item) ||
      cards.length !== items.length
    ) {
      cards = items.map((item, i) => ({
        item,
        image: cover(item.title, offset + i),
      }));
      hover = null;
    }
    active = chosen;
    draw(performance.now());
  };
}
