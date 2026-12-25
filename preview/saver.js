// The little star-field monitor is an explicit launch control, never an idle timer.
function setupScreenSaver(desk) {
  const task = desk.nextElementSibling;
  const bar = desk.previousElementSibling;
  const start = document.createElement("button");
  start.type = "button";
  start.className = "startSaver";
  start.title = "Start art screensaver";
  start.setAttribute("aria-label", start.title);
  start.innerHTML = `<svg viewBox="0 0 20 16" aria-hidden="true" shape-rendering="crispEdges">
    <path d="M1 0h18v13h-6v1h3v2H4v-2h3v-1H1z"/>
    <path fill="#808080" d="M1 0h17v12H1zM7 12h5v2H7zM4 14h11v1H4z"/>
    <path fill="white" d="M1 0h17v1H2v11H1zM4 14h10v1H4z"/>
    <path d="M3 2h13v8H3z"/><path fill="lime" d="M14 11h2v1h-2z"/>
    <path fill="aqua" d="M6 3h1v1H6zM14 8h1v1h-1zM4 7h1v1H4z"/>
    <path fill="#ffff70" d="M11 3h1v5h-1zM9 5h5v1H9z"/><path fill="#fff" d="M5 8h2v1H5zM14 3h1v1h-1z"/>
  </svg>`;
  const position = () => (narrowScreen.matches ? bar : task).append(start);
  position();
  narrowScreen.addEventListener("change", position);
  start.onclick = startArtSaver;
}

function startArtSaver() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slides = indexWorks.filter(w => !still || !w.image.endsWith(".gif"));
  show(`<section class="artSaver" aria-label="Art screensaver" tabindex="-1">
    <div class="saverStage"></div>
    <div class="saverLabel"><small></small><span></span></div>
    <div class="saverControls">
      <button aria-label="Previous artwork" title="Previous artwork (←)">◀</button>
      <button></button>
      <button aria-label="Next artwork" title="Next artwork (→)">▶</button>
      <button aria-label="Exit screensaver" title="Exit screensaver (Esc)">×</button>
    </div>
  </section>`);
  const screen = viewer.querySelector(".artSaver");
  const stage = screen.querySelector(".saverStage");
  const [back, play, next, exit] = screen.querySelectorAll("button");
  const events = new AbortController();
  const options = {signal: events.signal};
  let index = 0, pending, advance, idle, paused = still, entered = false;
  function wake() {
    clearTimeout(idle);
    screen.classList.remove("idle");
    if (!paused) idle = setTimeout(() => screen.classList.add("idle"), 3500);
  }
  function schedule() {
    clearTimeout(advance);
    if (!paused && !document.hidden && viewer.open)
      advance = setTimeout(() => display(1), 10000);
  }
  function display(step) {
    clearTimeout(advance);
    index = (index + step + slides.length) % slides.length;
    const w = slides[index];
    const frame = document.createElement("figure");
    pending = frame;
    // Show the print series as triptychs when there is room to see the details.
    const paths = w.images?.length >= 3 && innerWidth > innerHeight
      ? w.images.slice(0, 3).map(src => "../" + src)
      : [narrowScreen.matches ? w.src : "../" + w.image];
    for (const path of paths) {
      const image = new Image();
      image.alt = "";
      image.src = path;
      frame.append(image);
    }
    Promise.allSettled([...frame.children].map(img => img.decode())).then(() => {
      if (frame !== pending || !viewer.open || !screen.isConnected) return;
      for (const img of [...frame.children]) if (!img.naturalWidth) img.remove();
      if (!frame.childElementCount) return schedule();
      const old = stage.lastChild;
      if (stage.childElementCount > 1) stage.firstChild.remove();
      stage.append(frame);
      if (old) {
        if (still) old.remove();
        else frame.addEventListener("animationend", () => old.remove(), {once: true});
      }
      screen.querySelector("small").textContent = String(index + 1).padStart(2, "0") + " / " + slides.length;
      screen.querySelector(".saverLabel span").textContent = [w.title, w.year].filter(Boolean).join(" · ");
      schedule();
    });
  }
  function transport() {
    play.textContent = paused ? "▶" : "❚❚";
    const name = paused ? "Play" : "Pause";
    play.setAttribute("aria-label", name);
    play.title = name + " (Space)";
    wake();
    schedule();
  }
  back.onclick = () => display(-1);
  next.onclick = () => display(1);
  play.onclick = () => { paused = !paused; transport(); };
  exit.onclick = () => viewer.close();
  stage.onclick = () => viewer.close();
  screen.onpointermove = screen.onpointerdown = screen.onfocusin = wake;
  screen.onkeydown = e => {
    wake();
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const action = e.key === "ArrowLeft" ? back : e.key === "ArrowRight" ? next :
      e.key === " " && e.target === screen ? play : null;
    if (!action) return;
    e.preventDefault();
    if (!e.repeat) action.click();
  };
  document.addEventListener("visibilitychange", schedule, options);
  viewer.addEventListener("close", () => {
    events.abort();
    clearTimeout(advance);
    clearTimeout(idle);
    if (entered && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, {once: true});
  screen.focus({preventScroll: true});
  transport();
  display(0);
  // Native fullscreen is optional. The dialog fills the viewport on iOS too.
  if (document.fullscreenEnabled && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.addEventListener("fullscreenchange", () => {
      if (document.fullscreenElement) entered = true;
      else if (entered) viewer.close();
    }, options);
    document.documentElement.requestFullscreen().then(() => {
      if (!viewer.open && document.fullscreenElement) return document.exitFullscreen();
    }).catch(() => {});
  }
}
