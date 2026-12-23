// Each room uses the same films, but a different way of handling an image.
function artworkStudy(variant, work, options = {}) {
  const order =
    options.order ??
    [1, 2, 0, 5, 3, 4, 7, 8, 6, 10, 9, 11].map((i) => works[i]);
  const header =
    options.header ??
    `<header><a href="${url()}">Paul Hanna</a><nav>${work ? `<a href="${url()}">All work</a>` : ""}${reel}<a href="./#about">About</a>${info}</nav></header>`;
  const nav = (w) =>
    link(order[(order.indexOf(w) + 1) % order.length], "Next work →");
  const full = (src, i) =>
    `<button data-photo="${src}" aria-label="Enlarge still ${i + 1}">${img(src)}</button>`;
  const events = new AbortController();
  const listen = (el, type, fn) =>
    el.addEventListener(type, fn, { signal: events.signal });
  if (work) {
    const stills = frames(work).filter((src) => src !== work.src);
    const player = `<button class="a-screen" data-play aria-label="Play ${work.title}">${img(work.src)}<span>▶ Play film</span></button>`;
    const title = `<div class="a-credit"><h1>${work.title}</h1><p>${work.sub || work.type}</p></div>`;
    const gallery = `<section class="a-stills">${stills.map(full).join("")}</section>`;
    const end = `<footer><a href="${url()}">← All work</a>${nav(work)}</footer>`;
    const details = [
      `<div class="a-window"><div class="a-title">${work.title}<a href="${url()}" aria-label="Close project">×</a></div>${player}${title}</div>${gallery}`,
      `${title}<div class="a-altar">${player}</div>${gallery}`,
      `<div class="a-proof">${title}${player}</div>${gallery}`,
    ];
    main.innerHTML =
      header +
      `<article class="a-project">${details[variant - 1]}${end}</article>`;
    return;
  }
  function desktop() {
    const places = [
      [33, 5, 19],
      [49, 13, 16],
      [66, 2, 24],
      [20, 37, 30],
      [68, 39, 24],
      [50, 29, 16],
      [2, 67, 23],
      [40, 68, 19],
      [75, 69, 22],
      [83, 16, 15],
      [1, 35, 17],
      [55, 62, 19],
      [21.5, 71.5, 19],
      [1.5, 3, 30],
    ];
    const files = order
      .map((w, i) => {
        const [x, y, width] = places[i];
        return `<section class="a-window" style="--x:${x}%;--y:${y}%;--w:${width}%"><div class="a-title"><span>${w.title}</span><button aria-label="Minimize ${w.title}">−</button></div>${link(w, img(w.src))}</section>`;
      })
      .join("");
    main.innerHTML =
      header +
      `<div class="a-desk">${files}</div><nav class="a-task"><button data-reset>Restore windows</button><div></div></nav>`;
    const desk = main.querySelector(".a-desk");
    const minimized = main.querySelector(".a-task div");
    let z = 1;
    const windows = [...desk.children];
    windows.forEach((pane, i) => {
      const grip = pane.querySelector(".a-title");
      listen(pane, "pointerdown", () => (pane.style.zIndex = ++z));
      listen(pane, "focusin", () => (pane.style.zIndex = ++z));
      const cover = pane.querySelector("a");
      let dragged = false;
      listen(cover, "dragstart", (event) => event.preventDefault());
      listen(cover, "click", (event) => {
        if (dragged && event.detail > 0) event.preventDefault();
        dragged = false;
      });
      listen(pane, "pointerdown", (e) => {
        if (!e.isPrimary) return;
        dragged = false;
        if (
          e.target.closest("button") ||
          e.button !== 0 ||
          getComputedStyle(pane).position !== "absolute"
        )
          return;
        const handle = e.target.closest("a") || grip;
        handle.setPointerCapture(e.pointerId);
        const x = e.clientX - pane.offsetLeft,
          y = e.clientY - pane.offsetTop;
        handle.onpointermove = (move) => {
          if (move.pointerId !== e.pointerId) return;
          if (!dragged) {
            if (Math.hypot(move.clientX - e.clientX, move.clientY - e.clientY) < 5) return;
            dragged = true;
            pane.classList.add("dragging");
          }
          pane.style.left =
            Math.max(
              0,
              Math.min(desk.clientWidth - pane.offsetWidth, move.clientX - x),
            ) + "px";
          pane.style.top =
            Math.max(
              0,
              Math.min(desk.clientHeight - pane.offsetHeight, move.clientY - y),
            ) + "px";
        };
        handle.onlostpointercapture = () => {
          pane.classList.remove("dragging");
          handle.onpointermove = null;
          handle.onlostpointercapture = null;
        };
      });
      listen(grip.querySelector("button"), "click", () => {
        pane.hidden = true;
        const restore = document.createElement("button");
        restore.textContent = order[i].title;
        restore.onclick = () => {
          pane.hidden = false;
          pane.style.zIndex = ++z;
          restore.remove();
        };
        minimized.append(restore);
      });
    });
    listen(main.querySelector("[data-reset]"), "click", () => {
      windows.forEach((pane) => {
        pane.hidden = false;
        pane.style.left = pane.style.top = pane.style.zIndex = "";
      });
      minimized.replaceChildren();
    });
  }
  function cloister() {
    const sequence = [4, 1, 5, 0, 2, 8, 6, 3, 7, 10, 11, 9].map(
      (i) => works[i],
    );
    const bays = sequence
      .map((w) =>
        link(
          w,
          `<figure>${img(w.src)}<figcaption>${w.title}</figcaption></figure>`,
        ),
      )
      .join("");
    main.innerHTML =
      header +
      `<section class="a-loggia">${bays}</section><nav class="a-procession"><button aria-label="Previous works">⟵</button><output></output><button aria-label="Next works">⟶</button></nav>`;
    const track = main.querySelector(".a-loggia");
    const buttons = main.querySelectorAll(".a-procession button");
    function step(sign) {
      const max = track.scrollWidth - track.clientWidth;
      const left =
        sign === 1 && track.scrollLeft >= max - 1
          ? 0
          : sign === -1 && track.scrollLeft <= 1
            ? max
            : track.scrollLeft + sign * track.clientWidth * 0.72;
      track.scrollTo({
        left,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
    buttons.forEach((b, i) => listen(b, "click", () => step(i ? 1 : -1)));
    const out = main.querySelector("output");
    function count() {
      const panes = [...track.children]
        .map((a) => a.getBoundingClientRect())
        .filter((r) => r.right > 20 && r.left < track.clientWidth - 20);
      const first =
        [...track.children].findIndex(
          (a) => a.getBoundingClientRect().right > 20,
        ) + 1;
      out.textContent =
        first + "–" + (first + panes.length - 1) + " / " + sequence.length;
    }
    count();
    listen(track, "scroll", count);
    listen(window, "resize", count);
  }
  function blue() {
    const montage = order
      .map((w, i) =>
        link(
          w,
          `<div class="a-ink">${img(w.src)}</div>${img(w.src)}<span>${w.title}</span>`,
        ),
      )
      .join("");
    main.innerHTML =
      header +
      `<section class="a-sheet">${montage}</section><button class="a-develop" aria-pressed="false">Develop in color</button>`;
    const sheet = main.querySelector(".a-sheet");
    const develop = main.querySelector(".a-develop");
    listen(develop, "click", () => {
      const color = sheet.classList.toggle("a-color");
      develop.setAttribute("aria-pressed", String(color));
      develop.textContent = color ? "Return to blue" : "Develop in color";
    });
    for (const el of sheet.children) {
      listen(el, "pointermove", (e) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--cx", e.clientX - rect.left + "px");
        el.style.setProperty("--cy", e.clientY - rect.top + "px");
      });
    }
  }
  [desktop, cloister, blue][variant - 1]();
  return () => events.abort();
}
