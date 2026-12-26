const campaign = catalog.film.items.find((w) => w._slug === "vellum-campaign-shoot");
const selectedFilms = [
  ...[1, 2, 0, 3, 5, 7, 6, 9].map((i) => works[i]),
  { ...campaign, type: "Photography", src: "../" + campaign.image },
];
const films = [
  ...catalog.film.items,
  ...selectedFilms.filter(
    (w) => !catalog.film.items.some((f) => f._slug === w._slug),
  ),
]
  .map(
    (w) =>
      selectedFilms.find((f) => f._slug === w._slug) || {
        ...w,
        src: "../" + w.image,
      },
  )
  .sort((a, b) => (b.year || 0) - (a.year || 0));
let filmIndex = false;
let filmList = films;
function filmNav() {
  const reelLink = `<button type="button" data-reel class="mobileReel" aria-label="Play director reel">
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="currentColor"/><path d="M6 4.5v7L12 8z" fill="var(--paper)"/></svg>Reel</button>`;
  return `<nav class="viewSwitch filmViews" aria-label="Film view"><a href="${pageLink("film")}" ${!filmIndex ? 'aria-current="page"' : ""}>Selected</a><a href="${pageLink("film", "index")}" ${filmIndex ? 'aria-current="page"' : ""}>All work <sup>${films.length}</sup></a>${reelLink}</nav>`;
}
// Keep the visible order, the filters and project-to-project navigation in sync.
function collectionFilters(groups, label, update) {
  const controls = document.createElement("div");
  controls.className = "mediumFilters";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", label);
  const buttons = ["All", ...groups.map((g) => g.name)].map((name, i) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.setAttribute("aria-pressed", String(i === 0));
    button.onclick = () => {
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      update(groups[i - 1]);
      scrollTo(0, 0);
    };
    controls.append(button);
    return button;
  });
  main.querySelector(".viewSwitch").append(controls);
}
function filmContact() {
  const {contact, management} = catalog.about;
  const phone = management.phone.replaceAll(" ", "");
  return `<footer class="filmContact">
    <a href="mailto:${contact}">${contact}</a>
    ${previewFeatures ? `<nav class="filmElsewhere" aria-label="Explore more work">
      <a href="${pageLink("art")}">
        <img class="sectionIcon" src="monitor.svg" alt="">Art
        <img class="sectionPeek" src="../images/share/art.jpg" alt="" loading="lazy" fetchpriority="low">
      </a>
      <a href="${pageLink("writing")}">
        <img class="sectionIcon" src="magazine.svg" alt="">Writing
        <img class="sectionPeek" src="../images/share/writing.jpg" alt="" loading="lazy" fetchpriority="low">
      </a>
    </nav>` : ""}
    <span>Representation <a href="tel:${phone}">${management.name} · ${management.company}</a></span>
  </footer>`;
}

function filmRuntime(w) {
  if (!w.durationSeconds) return "";
  const two = n => String(n).padStart(2, "0");
  return " · " + two(Math.floor(w.durationSeconds / 60)) + ":" + two(w.durationSeconds % 60);
}

function filmThumb(src) {
  return src.startsWith("../images/works/")
    ? src.replace("/works/", "/thumbs/").replace(/\.[^.]+$/, ".webp")
    : src;
}

// Keep the original for the lightbox. Give the grid a smaller image when it fits.
function galleryStill(src, size, lower) {
  const small = filmThumb(src);
  const [width, height] = size;
  const sources = small === src ? "" :
    ` srcset="${small} 900w, ${src} ${width}w" sizes="${lower ? 'auto, 96vw' : '(max-width: 760px) 47vw, 37vw'}"`;
  return `<img alt="" width="${width}" height="${height}" src="${src}"${sources} decoding="async"${lower ? ' loading="lazy"' : ""}>`;
}

// Wait for intent before requesting the second frame on the Selected grid.
function prepareFilmHovers() {
  for (const figure of main.querySelectorAll("figure[data-still]")) {
    const anchor = figure.closest("a");
    function reveal() {
      if (!figure.dataset.still) return;
      const still = new Image();
      still.alt = "";
      still.onload = () => figure.append(still);
      still.src = figure.dataset.still;
      figure.dataset.still = "";
    }
    anchor.addEventListener("pointerenter", e => {
      if (e.pointerType !== "touch") reveal();
    });
    anchor.addEventListener("focus", () => {
      if (anchor.matches(":focus-visible")) reveal();
    });
  }
}

function filmDirectory() {
  const groups = ["Commercial", "Music videos", "Films", "Photography"].map(
    (name) => ({ name, items: [] }),
  );
  for (const w of films) {
    const i = w.tags.includes("Music Video")
      ? 1
      : w.tags.includes("Commercial")
        ? 0
        : w.tags.includes("Photography")
          ? 3
          : 2;
    groups[i].items.push(w);
  }
  const ordered = groups.flatMap((g) => g.items);
  filmList = ordered;
  const thumb = (w) => filmThumb(w.src);
  const credit = (w) => {
    const roles = w.roles?.join(", ");
    if (w.episodes) return `${roles}, ${w.episodes} episodes`;
    return [w.client, roles].filter(Boolean).join(" · ") || w.sub.split(" · ")[0];
  };
  const rows = groups
    .map(
      (g) =>
        `<section><h2>${g.name} <sup>${g.items.length}</sup></h2>${g.items.map((w) => `<a href="${url(w)}">${img(thumb(w))}<span>${safe(w.title)}<small>${safe(credit(w))}</small></span><time>${w.year || ""}</time></a>`).join("")}</section>`,
    )
    .join("");
  main.innerHTML =
    filmNav() +
    `<div class="filmLibrary"><div class="filmRows">${rows}</div><a class="previewStill" tabindex="-1" aria-hidden="true"></a></div>`;
  main.insertAdjacentHTML("beforeend", filmContact());
  const preview = main.querySelector(".previewStill");
  const links = [...main.querySelectorAll(".filmRows a")];
  const sections = main.querySelectorAll(".filmRows section");
  let active;
  function showFilm(w) {
    if (active === w) return;
    active = w;
    const src =
      w.i === 1
        ? "../images/works/fallout-gallery-8.png"
        : w.src.startsWith("../images/thumbs/")
          ? "../" + w.image
          : w.src;
    links.forEach((a, i) => a.classList.toggle("previewing", w === ordered[i]));
    preview.href = url(w);
    const frame = `<picture><source media="(max-width: 1600px)" srcset="${thumb(w)}">${img(src)}</picture>`;
    preview.innerHTML = `<div class="filmFrame">${frame}</div><div class="filmCaption"><strong>${safe(w.title)}</strong><p>${safe(w.sub)}</p></div>`;
  }
  links.forEach((a, i) => {
    a.onpointerenter = (e) => {
      if (e.pointerType === "mouse") showFilm(ordered[i]);
    };
    a.onfocus = () => showFilm(ordered[i]);
  });
  showFilm(ordered[0]);
  collectionFilters(groups, "Filter film work", (group) => {
    sections.forEach((s, i) => (s.hidden = !!group && groups[i] !== group));
    filmList = group ? group.items : ordered;
    showFilm(filmList[0]);
  });
}
const blueArt = new URLSearchParams(location.search).get("art") === "blue";
const artOrder = [
  "i-know-it-when-i-see-it",
  "tower-of-babel",
  "translated",
  "spectrograms-of-my-mother-at-her-wedding",
  "notes-from-underground",
  "waiting-leaving",
  "dispatch",
  "news-tomorrow",
  "placement",
  "panopticon",
  "fifth-amendment",
  "america-kept-its-word",
];
const artworks = catalog.multimedia.items
  .filter((w) => w._slug !== "disposal")
  .map((w) => ({
    ...w,
    src: w.image.endsWith(".gif")
      ? "../" + w.image
      : w._slug === artOrder[3]
        ? "../images/thumbs/spectrograms-of-my-mother-gallery-1.webp"
        : w.image
            .replace("images/works/", "../images/thumbs/")
            .replace(/\.[^.]+$/, ".webp"),
  }));
const texts = catalog.writing.items.flatMap((group) =>
  group.children.map((w) => ({ ...w, category: group.title })),
);
const orderedWorks = artOrder.map((id) => artworks.find((t) => t._slug === id));
const indexLead = [
  "blind-side",
  "placement",
  "waiting-leaving",
  "dispatch",
  "notes-from-underground",
  "translated",
  "tower-of-babel",
];
const indexWorks = [
  ...indexLead.map((id) => artworks.find((work) => work._slug === id)),
  ...orderedWorks.filter((work) => !indexLead.includes(work._slug)),
  ...artworks.filter((t) => !orderedWorks.includes(t) && !indexLead.includes(t._slug)),
];

const desktopWorks = [
  ...orderedWorks,
  artworks.find((w) => w._slug === "can-we-bring-them-back"),
  artworks.find((w) => w._slug === "blind-side"),
];
const mobileDesktopWorks = indexWorks.filter(w => desktopWorks.includes(w));
const narrowScreen = matchMedia("(max-width: 760px)");
function desktopSequence() {
  return narrowScreen.matches && !blueArt ? mobileDesktopWorks : desktopWorks;
}
let filteredWorks = indexWorks;
const sections = { film: films, art: artworks, writing: texts };
const viewer = document.querySelector("#viewer"),
  panel = document.querySelector("#infoPanel");
const moreMenu = document.querySelector("#moreMenu");
const extras = document.querySelector("#extras");
function closeExtras() {
  moreMenu.setAttribute("aria-expanded", "false");
}
moreMenu.onclick = () =>
  moreMenu.setAttribute(
    "aria-expanded",
    String(moreMenu.getAttribute("aria-expanded") !== "true"),
  );
document.addEventListener("click", (event) => {
  if (event.target === moreMenu) return;
  if (
    extras.contains(event.target) &&
    moreMenu.getAttribute("aria-expanded") === "true"
  )
    moreMenu.focus({ preventScroll: true });
  closeExtras();
});
document.addEventListener("focusin", (event) => {
  if (event.target !== moreMenu && !extras.contains(event.target))
    closeExtras();
});
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    moreMenu.getAttribute("aria-expanded") === "true"
  ) {
    event.preventDefault();
    closeExtras();
    moreMenu.focus();
  }
});
narrowScreen.addEventListener("change", () => {
  closeExtras();
  if (design === "art" && work && artView === "art") updateArtNavigation(work);
});
window.addEventListener("hashchange", closeExtras);
let design, work, pageKey;
let artView = "art";
let saverSequence = null;
const previewFeatures = document.documentElement.hasAttribute("data-extras");
const tealArt =
  new URLSearchParams(location.search).get("wallpaper") !== "image";
function viewSwitch() {
  return `<nav class="viewSwitch" aria-label="Art view"><a href="${pageLink("art")}" ${artView === "art" ? 'aria-current="page"' : ""}><svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M5 12H1V2H13V6M1 5H13"/><rect x="5" y="6" width="12" height="10"/><path d="M5 9H17"/></svg>Desktop</a><a href="${pageLink("art", "index")}" ${artView === "index" ? 'aria-current="page"' : ""}><svg aria-hidden="true" viewBox="0 0 18 18" fill="currentColor"><path d="M1 2h4v3H1zm6 0h10v3H7zM1 8h4v3H1zm6 0h10v3H7zM1 14h4v3H1zm6 0h10v3H7z"/></svg>Full index (${indexWorks.length})</a></nav>`;
}
const pages = new Map(),
  positions = new Map();
const safe = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const reserve = new URLSearchParams(location.search).get("writing") === "book";
let refreshWriting;
const newTabIcon = `&nbsp;<svg class="newTabIcon" role="img" aria-label="Opens in a new tab" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
  <title>Opens in a new tab</title>
  <path d="M7 3H2v11h11V9M7 9l7-7M9 2h5v5"/>
</svg>`;

// In the preview, reserve icons for Product Writing and opening artworks.
const secondaryIcon = previewFeatures ? "" : newTabIcon;
const newTabHint = secondaryIcon ? "" : ' aria-description="Opens in a new tab"';

// Keep the last word with its icon even when a long link wraps.
function externalLabel(label, icon = secondaryIcon) {
  if (!icon) return safe(label);
  return safe(label.trim()).replace(/\S+$/, word =>
    `<span class="linkEnd">${word}${icon}</span>`);
}

// Keep one place per piece, scoped to this tab. Anchor to the paragraph
// as well as its offset so that images loading above it don't move the reader.
const bookmarks = new Map();
function rememberReading() {
  if (design !== "writing" || !work) return;
  const pane = main.querySelector(".readingPane");
  if (!pane) return;
  const children = [...pane.firstElementChild.children];
  const top = pane.getBoundingClientRect().top;
  const index = children.findIndex(el => el.getBoundingClientRect().bottom > top);
  const mark = {
    finished: pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 4,
    top: pane.scrollTop,
    index,
    offset: index < 0 ? 0 : children[index].getBoundingClientRect().top - top,
  };
  const key = "reading:" + work._slug;
  bookmarks.set(key, mark);
  try { sessionStorage.setItem(key, JSON.stringify(mark)); } catch {}
}

function readingMark(piece) {
  const key = "reading:" + piece._slug;
  let mark = bookmarks.get(key);
  if (!mark) {
    try { mark = JSON.parse(sessionStorage.getItem(key)); } catch {}
  }
  return mark;
}
function resumeReading(pane, piece) {
  const mark = readingMark(piece);
  if (!mark?.top) return;
  const copy = pane.firstElementChild;
  const anchor = copy.children[mark.index];
  function restore() {
    pane.scrollTop = anchor
      ? pane.scrollTop + anchor.getBoundingClientRect().top - pane.getBoundingClientRect().top - mark.offset
      : mark.top;
  }
  restore();
  const pending = [...copy.querySelectorAll("img")].filter(img => !img.complete);
  if (!pending.length) return;
  const initial = pane.scrollTop;
  Promise.allSettled(pending.map(img => img.decode())).then(() => {
    if (pane.isConnected && anchor?.isConnected && pane.scrollTop === initial) restore();
  });
}
window.addEventListener("pagehide", rememberReading);

// An index preview is decorative. Keep the rack in place until the next print is ready.
function journalSnapshots(night, entries, links) {
  const rack = night.querySelector(".newsstand");
  if (!rack) return () => {};
  const print = document.createElement("div");
  print.className = "journalPrint";
  print.setAttribute("aria-hidden", "true");
  rack.append(print);
  let current;
  function clear() {
    current = null;
    rack.classList.remove("showPrint");
  }
  function preview(entry, i) {
    if (narrowScreen.matches || work || !rack.isConnected) return;
    const image = new Image();
    current = image;
    image.alt = "";
    image.onload = () => {
      if (current !== image || work || narrowScreen.matches || !rack.isConnected) return;
      print.replaceChildren(image);
      print.style.setProperty("--tilt", i % 2 ? "3deg" : "-3deg");
      rack.classList.add("showPrint");
    };
    image.onerror = () => { if (current === image) clear(); };
    image.src = entry;
  }
  entries.forEach((item, i) => {
    if (item.category !== "Journals") return;
    // Some journals, including Roach Motel, have inline photographs.
    const inline = item.body?.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1];
    const src = item.image ? "../" + item.image : inline;
    if (!src) return;
    const small = src.startsWith("../images/works/journal-") && !src.endsWith(".webp")
      ? filmThumb(src) : src;
    const a = links[i];
    a.addEventListener("pointerenter", e => {
      if (e.pointerType !== "touch") preview(small, i);
    });
    a.addEventListener("pointerleave", clear);
    a.addEventListener("focus", () => {
      if (a.matches(":focus-visible")) preview(small, i);
    });
    a.addEventListener("blur", clear);
  });
  narrowScreen.addEventListener("change", clear);
  return clear;
}

function markJournals(entries, links) {
  entries.forEach((item, i) => {
    if (item.category !== "Journals") return;
    const mark = readingMark(item);
    const resume = mark?.top > 0 && !mark.finished;
    const a = links[i];
    a.classList.toggle("inProgress", resume);
    a.setAttribute("aria-label", item.title + (resume ? ", continue reading" : ""));
  });
}

function contents() {
  const groups = catalog.writing.items;
  const substack = catalog.about.links.find(link => link.label === "Substack");
  const order = [1, 0, 2, 3];
  const genres = order.map((i) => groups[i]);
  const tabs = genres
    .map(
      (g, i) =>
        `<button aria-pressed="${i === 0}" data-category="${i}">${g.title}</button>`,
    )
    .join("");
  const entries = order
    .map((i) => {
      const group = groups[i];
      const links = group.children
        .map((w) => {
          const detail = w.sub || (w.link?.startsWith("https://support.google.com/youtube/") ? "YouTube Help" : "");
          const product = group.title === "Product Writing";
          const title = w._slug ? safe(w.title) : externalLabel(w.title, product ? newTabIcon : secondaryIcon);
          const row = `<span>${title}</span><small>${safe(detail)}</small>`;
          return w._slug
            ? link(w, row)
            : `<a href="${w.link}" target="_blank" rel="noopener"${product ? "" : newTabHint}>${row}</a>`;
        })
        .join("");
      const note = group.description ? `<p class="writingNote">${safe(group.description)}</p>` : "";
      return `<section data-group="${i + 1}"><h2>${group.title}</h2>${note}${links}</section>`;
    })
    .join("");
  main.innerHTML = `<div class="night"><div class="stars" aria-hidden="true"></div>
 <div class="sky ${reserve ? "" : "newsstand"}">${
   reserve
     ? `<button class="angel" aria-label="Open a random piece"><canvas width="480" height="300" aria-hidden="true"></canvas><span>✦ Surprise me! ✦</span></button>`
     : `<canvas width="530" height="560" aria-hidden="true"></canvas>`
 }</div>
 <nav class="genres" aria-label="Writing categories">${tabs}</nav>
 <div class="library"><div class="reader" hidden><nav aria-label="Reading controls"><a class="backIndex" href="${pageLink("writing")}"><span aria-hidden="true">☰</span> Index</a><button aria-label="Previous piece">◀</button><select aria-label="Choose a piece"></select><button aria-label="Next piece">▶</button></nav><div class="readerBody"><div class="readingPane" role="region" aria-label="Reading pane"><article class="copy"></article></div></div></div><div class="titles">${entries}</div>
 </div>
 <footer class="writingFooter">
   <span aria-hidden="true">✦</span>
   <a class="substackLink" href="${substack.href}" target="_blank" rel="noopener" aria-label="Substack (opens in a new tab)">Substack</a>
   <span aria-hidden="true">✦</span>
 </footer></div>`;
  const stars = main.querySelector(".stars");
  for (let i = 0; i < 115; i++) {
    const spark = document.createElement("i");
    spark.style.cssText = `left:${(i * 61.8034) % 100}%;top:${(i * 39.278 + i * i * 0.963) % 100}%;animation-delay:-${i * 0.39}s;--size:${i % 6 === 0 ? 3 : 1}px`;
    stars.append(spark);
  }
  const night = main.querySelector(".night"),
    reader = night.querySelector(".reader"),
    titles = night.querySelector(".titles"),
    menu = reader.querySelector("select");
  const all = order.flatMap((i) =>
    texts.filter((t) => t.category === groups[i].title),
  );
  let list,
    genre,
    paint,
    previous,
    returnY = 0;
  const readable = () => list.filter((t) => t.body);
  const tabsList = [...night.querySelectorAll("[data-category]")];
  const links = [...titles.querySelectorAll("a")];
  const hideSnapshot = journalSnapshots(night, all, links);
  const open = (t) => {
    if (t === work) scrollTo(0, 0);
    else if (t.body) navigate(url(t));
    else window.open(t.link, "_blank", "noopener");
  };
  function shelf() {
    paint?.(genres, genre, 0);
  }
  function indicate(g) {
    tabsList.forEach((tab, i) => tab.classList.toggle("lit", genres[i] === g));
  }
  function filter(g) {
    hideSnapshot();
    genre = g;
    list = all.filter((t) => t.category === g.title);
    tabsList.forEach((tab, i) =>
      tab.setAttribute("aria-pressed", String(genres[i] === g)),
    );
    for (const section of titles.children)
      section.hidden = section.querySelector("h2").textContent !== g.title;
    shelf();
  }
  function choose(g) {
    filter(g);
    returnY = 0;
    if (directLinks) navigate((previewFeatures ? pageLink("writing") : "/writing/") + "#" + g._slug);
    else if (work) navigate("#writing");
    else scrollTo(0, 0);
  }
  tabsList.forEach((tab, i) => {
    tab.onclick = () => choose(genres[i]);
    tab.onpointerenter = () => paint?.(genres, genres[i], 0);
    tab.onpointerleave = shelf;
    if (previewFeatures) {
      tab.onfocus = tab.onpointerenter;
      tab.onblur = shelf;
    }
  });
  filter(genres[0]);
  function step(delta) {
    const options = readable();
    open(
      options[
        (options.indexOf(work) + delta + options.length) % options.length
      ],
    );
  }
  reader
    .querySelectorAll("button")
    .forEach((btn, i) => (btn.onclick = () => step(i ? 1 : -1)));
  const updateTools = window.setupReaderTools?.(night, reader);
  const updateGuestbook = window.setupGuestbook?.(night);
  const backLink = reader.querySelector("nav a");
  let returningToCategories = false;
  backLink.onclick = (e) => {
    returningToCategories = narrowScreen.matches && !e.metaKey && !e.ctrlKey && !e.shiftKey;
  };
  menu.onchange = () => open(readable()[menu.selectedIndex]);
  document.addEventListener("keydown", (e) => {
    if (
      design !== "writing" ||
      !work ||
      viewer.open ||
      panel.open ||
      e.target === menu ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (e.key === "Escape" && !e.defaultPrevented) {
      if (night.classList.contains("maximized")) reader.querySelector(".readerMaximize").click();
      else navigate(pageLink("writing"));
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft")
      step(e.key === "ArrowRight" ? 1 : -1);
  });
  refreshWriting = () => {
    hideSnapshot();
    if (!work) markJournals(all, links);
    if (directLinks && !work) {
      const category = genres.find(g => "#" + g._slug === location.hash);
      if (category) filter(category);
    }
    if (work && !list.includes(work))
      filter(genres.find((g) => g.title === work.category));
    if (work && !previous) returnY = positions.get("writing") || 0;
    reader.hidden = !work;
    titles.hidden = !!work;
    night.classList.toggle("reading", !!work);
    updateTools?.(work);
    updateGuestbook?.();
    if (work) {
      if (
        document.activeElement !== document.body &&
        !reader.contains(document.activeElement)
      )
        reader.querySelector("nav a").focus({ preventScroll: true });
      menu.replaceChildren(
        ...readable().map(
          (t) => new Option(t.title, t._slug, false, t === work),
        ),
      );
      read(work);
      window.preparePrint?.(reader.querySelector(".copy"), work);
      const pane = reader.querySelector(".readingPane");
      pane.scrollTop = 0;
      reader.querySelector(".statementRail")?.remove();
      addStatementBar(pane);
      // Reopening a finished piece starts at the title. Resizing an open
      // reader still preserves its place, including the last paragraph.
      if (!previewFeatures || !readingMark(work)?.finished) resumeReading(pane, work);
      shelf();
      scrollTo(0, 0);
    } else {
      shelf();
      if (previous) {
        scrollTo(0, returningToCategories ? 0 : returnY);
        if (returningToCategories) {
          tabsList[genres.indexOf(genre)]?.focus({ preventScroll: true });
          returningToCategories = false;
        } else if (list.includes(previous) && !reserve) {
          links[all.indexOf(previous)]?.focus({ preventScroll: true });
        }
      }
    }
    previous = work;
  };
  if (!reserve) {
    const canvas = night.querySelector("canvas");
    import(previewFeatures ? "./rack.js?v=covers1" : "./rack.js?v=genres").then(({ rack }) => {
      paint = rack(canvas, indicate, choose);
      shelf();

      // Reuse the same accessible buttons as touch targets over the covers.
      // Leave them in their original position until the first successful draw.
      const stand = canvas.parentElement;
      const categories = night.querySelector(".genres");
      stand.classList.add("rackReady");
      function placeControls() {
        if (narrowScreen.matches) stand.append(categories);
        else stand.after(categories);
      }
      placeControls();
      narrowScreen.addEventListener("change", placeControls);
    }).catch(() => {
      canvas.parentElement.hidden = true;
    });
    return;
  }
  const angel = night.querySelector(".angel");
  angel.onclick = () => {
    const pieces = readable().length ? readable() : all.filter((w) => w.body);
    navigate(url(pieces[Math.floor(Math.random() * pieces.length)]));
  };
  const canvas = angel.querySelector("canvas");
  import("./flying-book.js")
    .then(({ fly }) => fly(canvas))
    .catch(() => {
      const fallback = new Image();
      fallback.alt = "";
      fallback.src = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "flying-book.png"
        : "flying-book.webp";
      canvas.replaceWith(fallback);
    });
}
function nextFilmLink(next) {
  const cover = next._slug === "vellum-campaign-shoot"
    ? "../images/works/vellum-campaign-shoot-4.jpg" : next.src;
  const small = cover.startsWith("../images/works/")
    ? cover.replace("/works/", "/thumbs/").replace(/\.[^.]+$/, ".webp") : cover;
  return `<a class="nextFilm" href="${url(next)}">
    <picture>
      <source media="(max-width: 760px)" srcset="${small}">
      <img src="${cover}" loading="lazy" alt="">
    </picture>
    <span><small>Next project</small><i>${safe(next.title)}</i></span>
    <svg viewBox="0 0 44 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 16h40M27 2l14 14-14 14"/></svg>
  </a>`;
}

function filmPage(w) {
  const photos = frames(w);
  if (w.i === 2) photos.push(photos.shift());
  // The home page uses lightweight thumbnails. Project posters use the same full-size source.
  const cover =
    w.i === 0
      ? photos.shift()
      : w.i === 1
        ? "../images/works/fallout-gallery-8.png"
        : w.src.startsWith("../images/thumbs/")
          ? "../" + w.image
          : w.src;
  const order = filmIndex ? filmList : selectedFilms;
  const sequence = order.includes(w) ? order : films;
  const next = sequence[(sequence.indexOf(w) + 1) % sequence.length];
  const back =
    filmIndex || !selectedFilms.includes(w)
      ? `<a href="${pageLink("film", "index")}">← All work</a>`
      : `<a href="${pageLink("film")}">← Selected</a>`;
  const heading = `<div class="credits"><h1>${w.title}</h1><p>${w.sub}</p></div>`;
  const watch = "Watch film" + filmRuntime(w);
  const dimensions = {
    fallout: [1600, 900], "rightwhereyouwantme": [1790, 1080],
    "movies-in-the-daytime": [1600, 900], alchemical: [2560, 912],
    "creative-liberties": [1920, 1012], "vellum-campaign-shoot": [2000, 2020],
  }[w._slug];
  const still = (src, lower) => dimensions
    ? galleryStill(src, dimensions, lower) : img(src);
  const poster = w.link
    ? `<a class="poster" href="${w.link}" target="_blank" rel="noopener"${newTabHint}>${img(cover, w.title)}<span class="filmPlay">Visit film website${secondaryIcon}</span></a>`
    : !w.embed && !w.video
      ? `<button class="poster" data-photo="${cover}" aria-label="Enlarge photograph">${img(cover)}</button>`
      : `<button class="poster" data-play aria-label="${watch} — ${safe(w.title)}">
    ${filmThumb(cover) !== cover
      ? `<picture><source media="(max-width: ${photos.length > 1 ? 1440 : 900}px)" srcset="${filmThumb(cover)}">${img(cover)}</picture>`
      : img(cover)}
    <span class="filmPlay"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="currentColor"/><path d="M19 14.5 34 24 19 33.5Z" fill="#171914"/></svg>${watch}</span>
  </button>`;
  const end = `<nav class="end">${back}${sequence.length > 1 ? nextFilmLink(next) : ""}</nav>`;
  if (w._slug === "geo-certification") {
    main.innerHTML = `<article class="project">${heading}
    <figure class="courseFilm">
     <img src="${cover}" alt="Two speakers in leather chairs facing each other across a small table">
     <figcaption><div><p>${safe(w.description)}</p></div><a href="${w.link}" target="_blank" rel="noopener"${newTabHint}>${externalLabel(w.linkLabel)}</a></figcaption>
    </figure>${end}</article>`;
    return;
  }
  if (!w.embed && !w.video && !w.link) {
    main.innerHTML = `<article class="project">${heading}<p class="campaignCredit">${safe(w.description)}</p><div class="campaign">${photos.map((src) => `<button data-photo="${src}" aria-label="Enlarge photograph">${still(src, true)}</button>`).join("")}</div>${end}</article>`;
    return;
  }
  main.innerHTML = issueProject(photos, heading, poster, end, "", still);
}
const artLabels = {
  "blind-side": ["Web art"],
  dispatch: ["Web art"],
  "waiting-leaving": [
    "Web art",
    "Interactive screenplay.",
  ],
  "notes-from-underground": [
    "Web art",
    "The United States's horrific paper trail from Abu Ghraib.",
  ],
  "news-tomorrow": [
    "Three.js",
    "A speculative news broadcast for an audience of fish.",
  ],
  panopticon: [
    "Webcam piece",
    "A surveillance feed from the viewer’s own webcam.",
  ],
  "fifth-amendment": [
    "Three.js",
    "Across the deposition table from Ghislaine Maxwell.",
  ],
  placement: [
    "Computer vision",
    "An uninterrupted cropped and sequenced stream composed entirely of product placements.",
  ],
  translated: [
    "Experimental Video",
    "FFMPEG text-to-video translations, OCR, spectrograms, and TTS.",
  ],
  "spectrograms-of-my-mother-at-her-wedding": [
    "Video & sound",
    "Three variations on a photograph from the family album.",
  ],
  locating: [
    "Unreal Engine film",
    "A study of scale in a computer-generated landscape.",
  ],
  "america-kept-its-word": [
    "Archival video",
    "Archival footage and accounts from Abu Ghraib.",
  ],
  "can-we-bring-them-back": [
    "Video art",
    "“I cried each time I saw a finch sprawled out in a field…”",
  ],
  passage: [
    "Experimental video",
    "A corridor seen from several positions at once.",
  ],
  "i-know-it-when-i-see-it": [
    "Sculpture",
    "Wearable sculpture. TV mask and remote sabre.",
  ],
  "tower-of-babel": [
    "Interactive installation",
    "The pidgin languages of New York City, district by district. Exhibited at BRIC during NYC Open Data Week.",
  ],
};

function workIcon(w) {
  if (w._slug === "panopticon") return "camera";
  if (w.video || w.embed || w._slug === "placement") return "film";
  return w.link ? "globe" : "cube";
}

function desktopDetails(windows) {
  const status = document.createElement("span");
  status.className = "workStatus";
  main.querySelector(".a-task").append(status);
  function describe(w) {
    status.textContent = w
      ? [w.title, artLabels[w._slug]?.[0], w.year].filter(Boolean).join(" · ")
      : "Ready";
  }
  let hovered, focused;
  describe(null);
  for (const [w, pane] of windows) {
    pane.dataset.icon = workIcon(w);
    pane.addEventListener("pointerenter", () => {
      hovered = w;
      describe(w);
    });
    pane.addEventListener("pointerleave", () => {
      hovered = null;
      describe(focused);
    });
    pane.addEventListener("focusin", () => {
      focused = w;
      describe(w);
    });
    pane.addEventListener("focusout", () => {
      focused = null;
      describe(hovered);
    });
    pane.querySelector(".a-title button").addEventListener("click", () => {
      hovered = focused = null;
      describe(null);
    });
  }
}

// Tiling only changes layout. Manual positions stay on the original windows.
function enableTiling(desk) {
  const task = desk.nextElementSibling;
  const reset = task.querySelector("[data-reset]");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "tileWindows";
  toggle.innerHTML = `<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <path d="M0 0h7v7H0zM8 0h7v7H8zM0 8h7v7H0zM8 8h7v7H8z"/>
    <path fill="white" d="M1 1h5v5H1zM9 1h5v5H9zM1 9h5v5H1zM9 9h5v5H9z"/>
    <path fill="navy" d="M1 1h5v2H1zM9 1h5v2H9zM1 9h5v2H1zM9 9h5v2H9z"/>
  </svg>Arrange windows`;
  reset.after(toggle);

  function setLayout(tiled) {
    desk.classList.toggle("tiled", tiled);
    toggle.lastChild.textContent = tiled ? "Overlap windows" : "Arrange windows";
    scrollTo(0, 0);
  }
  toggle.onclick = () => setLayout(!desk.classList.contains("tiled"));
  reset.addEventListener("click", () => {
    if (desk.classList.contains("tiled")) setLayout(false);
  });

  // When a keyboard user minimizes or restores a window, keep its counterpart in reach.
  desk.addEventListener("click", event => {
    const pane = event.target.closest(".a-window[hidden]");
    if (!pane || !desk.classList.contains("tiled")) return;
    const restore = task.querySelector("div button:last-child");
    if (!event.detail) restore.focus();
    restore.addEventListener("click", e => {
      if (!e.detail) pane.querySelector("a").focus();
    });
  });
}

function renderHome() {
  if (design === "film") {
    if (filmIndex) return filmDirectory();
    main.innerHTML = filmNav() + issue(selectedFilms, "", {
      selectedLayout: true, deferStills: true,
    });
    main.insertAdjacentHTML("beforeend", filmContact());
    prepareFilmHovers();
    return;
  }
  if (design === "writing") return contents();
  if (artView === "index") return directory();
  artworkStudy(blueArt ? 3 : 1, null, { order: desktopWorks, header: "" });
  const desk = main.querySelector(".a-desk");
  if (desk) {
    // Keep each window's original coordinates, drag state and minimize controls.
    const windows = new Map(desktopWorks.map((w, i) => [w, desk.children[i]]));
    desktopDetails(windows);
    enableTiling(desk);
    const arrange = () => desk.append(...desktopSequence().map(w => windows.get(w)));
    if (narrowScreen.matches) arrange();
    narrowScreen.addEventListener("change", arrange);
  }
  main.insertAdjacentHTML("afterbegin", viewSwitch());
  if (desk) window.setupScreenSaver?.(desk);
}
const chromeTitles = new URLSearchParams(location.search).get("titles") === "chrome";
function read(w) {
  main.querySelector(".copy").innerHTML =
    `<h1 class="${chromeTitles ? "chromeTitle" : ""}"><span>${safe(w.title)}</span></h1><small>${w.sub || w.category}</small>
 ${w.bodyType === "poetry" ? `<pre>${safe(w.body).replace(/^ +/gm, spaces =>
   `<span class="indent" style="--indent:${spaces.length * 0.55}vw">${spaces}</span>`)}</pre>` : w.body}
 <a href="${pageLink("writing")}">← Index</a>`;
  if (w.image) {
    const picture = new Image();
    picture.className = "writingImage";
    picture.alt = w.title;
    picture.src = "../" + w.image;
    main.querySelector(".copy > small").after(picture);
  }
  for (const a of main.querySelectorAll('.copy a[href^="/"]')) {
    if (a.dataset.note) {
      a.onclick = event => {
        event.preventDefault();
        const target = document.getElementById(a.dataset.note);
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center" });
      };
      continue;
    }
    if (a.classList.contains("printSource") || a.getAttribute("href") === pageLink("writing")) continue;
    const slug = pageSlug(a.pathname);
    a.href = texts.some((item) => item._slug === slug)
      ? pageLink("writing", slug)
      : "https://paul.place/" + slug;
  }
}
const photoControls = `<div class="photoControls">
    <button data-step="-1" aria-label="Previous photo">◀</button>
    <output aria-live="polite"></output>
    <button data-step="1" aria-label="Next photo">▶</button>
  </div>`;

function bindControls(container, step) {
  const surface = container.querySelector(".displayWork, .largePhoto");
  let start;
  surface.onpointerdown = (event) => {
    if (event.pointerType === "touch") start = event.isPrimary ? event : null;
  };
  surface.onpointercancel = () => (start = null);
  surface.onpointerup = (event) => {
    if (!start || event.pointerId !== start.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    step(dx < 0 ? 1 : -1);
    // A swipe on the preview must not also open the enlarged photo.
    const cancelClick = (click) => click.stopImmediatePropagation();
    surface.addEventListener("click", cancelClick, { capture: true, once: true });
    setTimeout(() => surface.removeEventListener("click", cancelClick, true), 350);
  };
  for (const button of container.querySelectorAll("[data-step]"))
    button.onclick = () => step(Number(button.dataset.step));
}

function openPhoto(button) {
  const photos = [...main.querySelectorAll("button[data-photo]")].map(el => el.dataset.photo);
  const browse = narrowScreen.matches || (previewFeatures && design === "film");
  if (!browse || photos.length < 2) {
    show(img(button.dataset.photo, work.title));
    return;
  }
  show(`<img class="largePhoto" alt="">${photoControls}`);
  let current = photos.indexOf(button.dataset.photo);
  const image = viewer.querySelector(".largePhoto");
  function step(delta) {
    current = (current + delta + photos.length) % photos.length;
    image.src = photos[current];
    image.alt = work.title + ", photo " + (current + 1);
    viewer.querySelector("output").textContent = `${current + 1} of ${photos.length}`;
  }
  step(0);
  bindControls(viewer, step);
}

function photoNavigator(pane, w) {
  // The cover for this series is also the last gallery photograph.
  const photos = [w.images.at(-1), ...w.images.slice(0, -1)];
  pane.insertAdjacentHTML("beforeend", `
    <button class="displayWork" aria-label="Enlarge selected photo"><img alt=""></button>
    <div class="photoTools">${photoControls}<button class="zoomPhoto">Enlarge +</button></div>
    <div class="photoStrip" role="group" aria-label="Photographs">
      ${photos.map((path, i) => `<button aria-label="Photo ${i + 1}">${img("../" + path)}</button>`).join("")}
    </div>`);
  const strip = pane.querySelector(".photoStrip");
  const thumbs = [...strip.children];
  let current = 0;
  function update(container) {
    const image = container.querySelector(".displayWork img, .largePhoto");
    image.src = thumbs[current].firstElementChild.src;
    image.alt = w.title + ", photo " + (current + 1);
    container.querySelector("output").textContent = `${current + 1} of ${photos.length}`;
  }
  function select(i) {
    current = (i + photos.length) % photos.length;
    update(pane);
    if (viewer.querySelector(".largePhoto")) update(viewer);
    thumbs.forEach((button, n) => button.setAttribute("aria-pressed", n === current));
    const active = thumbs[current];
    const left = active.offsetLeft - strip.scrollLeft;
    if (left < 0 || left + active.offsetWidth > strip.clientWidth)
      strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }
  const step = delta => select(current + delta);
  function enlarge() {
    show(`<img class="largePhoto" alt="">${photoControls}`);
    update(viewer);
    bindControls(viewer, step);
  }
  pane.querySelector(".displayWork").onclick = enlarge;
  pane.querySelector(".zoomPhoto").onclick = enlarge;
  thumbs.forEach((button, i) => button.onclick = () => select(i));
  bindControls(pane, step);
  select(0);
}

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey || panel.open) return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  if (!viewer.open && !event.target.closest(".photoNavigator")) return;
  const container = viewer.open ? viewer : main.querySelector(".photoNavigator");
  const button = container?.querySelector(`[data-step="${step}"]`);
  if (!button) return;
  event.preventDefault();
  button.click();
  if (event.target.closest(".photoStrip"))
    container.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});

// Arrow keys in the photo controls still page through the photographs.
function browseArt(event) {
  if (design !== "art" || !work || viewer.open || panel.open || event.defaultPrevented ||
      event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.isContentEditable || event.target.closest("input, textarea, select, video, audio")) return;
  const bar = main.querySelector(".studioBar");
  if (!bar) return;
  let target;
  if (event.key === "Escape") target = bar.firstElementChild;
  if (event.key === "ArrowLeft") target = bar.querySelector("div a:first-child");
  if (event.key === "ArrowRight") target = bar.querySelector("div a:last-child");
  if (!target) return;
  event.preventDefault();
  if (!event.repeat) target.click();
}
document.addEventListener("keydown", browseArt);

function artCollection() {
  return saverSequence || (artView === "index" ? filteredWorks : desktopSequence());
}

function updateArtNavigation(w) {
  const order = artCollection();
  const sequence = order.includes(w) ? order : indexWorks;
  const n = sequence.indexOf(w);
  const prev = sequence[(n + sequence.length - 1) % sequence.length],
    next = sequence[(n + 1) % sequence.length];
  main.querySelector(".studioBar div").innerHTML = `<a href="${url(prev)}" aria-label="Previous project">◀</a> ${n + 1} / ${sequence.length} <a href="${url(next)}" aria-label="Next project">▶</a>`;
}

function exhibit(w) {
  const playable = w.video || w.embed;
  const kind = w.link && w._slug !== "placement" ? "web" : playable ? "movie" : "object";
  const back = pageLink("art", artView === "index" ? "index" : null);
  const bar = (name, close = false) =>
    `<div class="a-title"><span>${name}</span>${close ? `<a href="${back}" aria-label="Close project">×</a>` : ""}</div>`;
  const poster = img("../" + w.image, w.title);
  const action = w.link
    ? `<a class="displayWork" href="${w.link}" target="_blank" rel="noopener">${poster}<span>${w._slug === "placement" ? w.linkLabel : "Open website"}${newTabIcon}</span></a>`
    : `<button class="displayWork" ${playable ? "data-play" : 'data-photo="../' + w.image + '"'}>${poster}<span>${playable ? "▶ Play work" : "Enlarge +"}</span></button>`;
  const navigatePhotos = w._slug === "i-know-it-when-i-see-it";
  const gallery = !navigatePhotos && w.images
    ?.map(
      (path, i) =>
        `<button data-photo="../${path}" aria-label="Enlarge image ${i + 1}">${img("../" + path)}</button>`,
    )
    .join("");
  main.innerHTML = `<article class="studio ${kind}" data-work="${w._slug}">
 <section class="a-window monitor${navigatePhotos ? " photoNavigator" : ""}">${bar(w.link ? new URL(w.link).hostname : playable ? "Player" : "Image viewer", true)}${navigatePhotos ? "" : action}</section>
 <div class="sideFiles">
 <section class="a-window notes">${bar("Project info")}<div><h1>${w.title}</h1><p>${w.sub || ""}</p>${w.description ? `<div class="statementWrap"><div class="statement" role="region" aria-label="Project description">${w.description}</div></div>` : ""}</div></section>
 ${gallery ? `<section class="a-window prints">${bar("Images (" + w.images.length + ")")}<div>${gallery}</div></section>` : ""}
 </div>
 </article>
 <nav class="studioBar"><a href="${back}">← ${artView === "index" ? "Index" : "Desktop"}</a><div></div></nav>`;
  for (const link of main.querySelectorAll('.statement a[target="_blank"]')) {
    if (secondaryIcon) link.innerHTML = externalLabel(link.textContent);
    else link.setAttribute("aria-description", "Opens in a new tab");
  }
  updateArtNavigation(w);
  main.insertAdjacentHTML("afterbegin", viewSwitch());
  main.querySelector(".monitor").dataset.icon = navigatePhotos ? "camera" : workIcon(w);
  main.querySelector(".notes").dataset.icon = workIcon(w);
  const prints = main.querySelector(".prints");
  if (prints) prints.dataset.icon = "camera";
  if (navigatePhotos) photoNavigator(main.querySelector(".photoNavigator"), w);
  addStatementBar(main.querySelector(".studio .statement"));
  let z = 1;
  for (const pane of main.querySelectorAll(".a-window")) {
    const grip = pane.querySelector(".a-title");
    pane.onpointerdown = pane.onfocusin = () => (pane.style.zIndex = ++z);
    grip.onpointerdown = (e) => {
      if (e.target.closest("a") || e.button !== 0 || innerWidth <= 760) return;
      grip.setPointerCapture(e.pointerId);
      const rect = pane.getBoundingClientRect();
      const x = parseFloat(pane.style.left) || 0,
        y = parseFloat(pane.style.top) || 0;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      grip.onpointermove = (ev) => {
        pane.style.left =
          Math.max(
            x - rect.left,
            Math.min(innerWidth - rect.right + x, ev.clientX - dx),
          ) + "px";
        pane.style.top =
          Math.max(
            document.querySelector("#mast").offsetHeight - rect.top + y,
            Math.min(innerHeight - 90 - rect.top + y, ev.clientY - dy),
          ) + "px";
      };
      grip.onlostpointercapture = () => (grip.onpointermove = null);
    };
  }
}
let statementObserver;
function addStatementBar(text) {
  if (!text) return;
  const rail = document.createElement("div");
  rail.className = "statementRail";
  rail.hidden = true;
  rail.innerHTML = `
    <button aria-label="Scroll text up">▲</button>
    <div class="statementTrack"><div class="statementThumb"></div></div>
    <button aria-label="Scroll text down">▼</button>`;
  text.after(rail);
  const [up, track, down] = rail.children;
  const thumb = track.firstElementChild;
  const range = () => text.scrollHeight - text.clientHeight;
  const travel = () => track.clientHeight - thumb.offsetHeight;
  function sync() {
    if (!rail.hidden) thumb.style.top = travel() * text.scrollTop / range() + "px";
  }
  function measure() {
    // Test at full width so the bar can't cause its own overflow.
    rail.hidden = true;
    text.tabIndex = range() > 0 ? 0 : -1;
    if (!range()) return;
    rail.hidden = false;
    thumb.style.height = 100 * text.clientHeight / text.scrollHeight + "%";
    sync();
  }
  up.onclick = () => text.scrollBy(0, -50);
  down.onclick = () => text.scrollBy(0, 50);
  rail.onwheel = (event) => {
    event.preventDefault();
    text.scrollBy(0, event.deltaY * (event.deltaMode === 1 ? 25 : 1));
  };
  track.onpointerdown = (event) => {
    if (event.button !== 0) return;
    if (event.target !== thumb) {
      const dir = event.clientY < thumb.getBoundingClientRect().top ? -1 : 1;
      text.scrollBy(0, dir * (text.clientHeight - 25));
      return;
    }
    const start = text.scrollTop, y = event.clientY;
    thumb.setPointerCapture(event.pointerId);
    thumb.onpointermove = (e) => {
      text.scrollTop = start + (e.clientY - y) * range() / travel();
    };
    thumb.onlostpointercapture = () => (thumb.onpointermove = null);
  };
  text.onscroll = sync;
  statementObserver = new ResizeObserver(measure);
  statementObserver.observe(text.parentElement);
  if (text.querySelector(".copy")) statementObserver.observe(text.firstElementChild);
  measure();
}
function render() {
  rememberReading();
  statementObserver?.disconnect();
  const [section, slug] = currentRoute().slice(1).split("/");
  if (design === "writing" && section === "writing") {
    if (!work) positions.set("writing", scrollY);
    work = texts.find((t) => t._slug === slug && t.body);
    document.title = previewFeatures
      ? (work?.title || "Writing") + " — Paul Hanna"
      : "Paul Hanna — " + (work?.title || "Writing");
    refreshWriting();
    return;
  }
  if (design && (!work || design === "writing")) {
    positions.set(pageKey, scrollY);
    const fragment = document.createDocumentFragment();
    fragment.append(...main.childNodes);
    pages.set(pageKey, fragment);
  }
  main.replaceChildren();
  design = Object.hasOwn(sections, section) ? section : "film";
  work = slug ? sections[design].find((w) => w._slug === slug) : null;
  if (design !== "art" || !work) saverSequence = null;
  else if (previewFeatures) {
    // A deep link may point to an index-only piece. Stay in that collection
    // when moving to a piece that also happens to be on the desktop.
    if (!artCollection().includes(work)) {
      saverSequence = null;
      filteredWorks = indexWorks;
      artView = "index";
    }
  }
  if (design === "art" && !work) artView = slug === "index" ? "index" : "art";
  if (design === "film" && !work) filmIndex = slug === "index";
  pageKey =
    design === "art"
      ? artView
      : design === "film" && filmIndex
        ? "filmIndex"
        : design;
  document.body.className = {
    film: "d8",
    art: work
      ? "artworkLab v1 studioPage"
      : artView === "index"
        ? "artworkLab v1 artIndex"
        : blueArt
          ? "artworkLab v3"
          : "artworkLab v1 artDesk",
    writing: "literary websky",
  }[design];
  for (const a of document.querySelectorAll("#mast nav a")) {
    if (a.getAttribute("href") === url()) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  const heading = work?.title || ({ index: "Art index", filmIndex: "Film index" })[pageKey] ||
    design[0].toUpperCase() + design.slice(1);
  document.title = !previewFeatures ? "Paul Hanna — " + heading
    : directLinks && location.pathname === siteRoot + "/"
      ? "Paul Hanna — Film, Art & Writing" : heading + " — Paul Hanna";
  if (work && design !== "writing") {
    if (design === "film") filmPage(work);
    if (design === "art") exhibit(work);
  } else if (pages.has(pageKey)) {
    main.append(pages.get(pageKey));
    pages.delete(pageKey);
  } else renderHome();
  if (design === "art" && tealArt) document.body.classList.add("teal");
  if (design === "writing") refreshWriting();
  scrollTo(0, work ? 0 : positions.get(pageKey) || 0);
}
function openPanel(body) {
  panel.querySelector("div").innerHTML = body;
  panel.showModal();
  panel.scrollTop = 0;
}
function directory() {
  const groups = [
    { name: "Web art", items: indexWorks.filter((w) => w.link && w._slug !== "placement") },
    {
      name: "Moving image",
      items: indexWorks
        .filter((w) => w.embed || w.video || w._slug === "placement")
        .sort((a, b) => (b.year || 0) - (a.year || 0)),
    },
    {
      name: "Objects & installations",
      items: indexWorks.filter(
        (w) => !w.link && !w.embed && !w.video && w._slug !== "placement",
      ),
    },
  ];
  function showEntries(items) {
    filteredWorks = items;
    index.innerHTML = items
      .map((w) => {
        const [kind, detail] = artLabels[w._slug] || [w.sub, ""];
        return `<a class="artEntry" href="${url(w)}">
       <div class="entryPhoto">${img(w.src)}</div>
       <div class="entryText">
         <small>${safe(kind)}${w.year ? `<time>${w.year}</time>` : ""}</small>
         <h2>${safe(w.title)}</h2>
         <p>${safe(w.blurb || detail)}</p>
       </div>
      </a>`;
      })
      .join("");
  }
  main.innerHTML = viewSwitch() + '<div class="visualIndex"></div>';
  const index = main.querySelector(".visualIndex");
  showEntries(indexWorks);
  collectionFilters(groups, "Filter artworks", (group) =>
    showEntries(group ? group.items : indexWorks),
  );
  index.onkeydown = (e) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    const vertical = e.key === "ArrowUp" || e.key === "ArrowDown";
    const sign = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
    const box = e.target.getBoundingClientRect();
    let best,
      score = Infinity;
    for (const a of index.querySelectorAll("a")) {
      const r = a.getBoundingClientRect();
      if (!r.width || a === e.target) continue;
      const x = (r.left + r.right - box.left - box.right) / 2,
        y = (r.top + r.bottom - box.top - box.bottom) / 2;
      const forward = sign * (vertical ? y : x),
        side = Math.abs(vertical ? x : y);
      if (forward > 1 && forward + side * 2 < score) {
        best = a;
        score = forward + side * 2;
      }
    }
    if (best) {
      e.preventDefault();
      best.focus();
    }
  };
}
function about() {
  const a = catalog.about;
  const agent = a.management;
  const reel = a.links.find((l) => l.label === "Director Reel");
  const profiles = a.links.filter((l) => l !== reel);
  const profileLink = ({ href, label }) =>
    `<a href="${href}" target="_blank" rel="noopener"${newTabHint}>${safe(label)}${secondaryIcon}</a>`;
  openPanel(`
    <article class="profile">
      <figure class="polaroid"><img src="paul-polaroid.jpg?v=sdr" alt="Paul Hanna holding a guitar in front of a mirror" width="804" height="976"></figure>
      <div class="profileText">
        <h2 id="profileName">Paul <i>Hanna</i></h2>
        <a class="email" href="mailto:${a.contact}">${a.contact}</a>
        <p class="bio">${safe(a.bio.replace("director, writer, artist", "director, writer, and artist"))}</p>
        <section class="agency">
          <h3>Representation</h3>
          <p>${agent.name} · ${agent.company}</p>
          <a href="tel:${agent.phone.replaceAll(" ", "")}">${agent.phone}</a>
        </section>
      </div>
      <nav class="profileLinks" aria-label="Résumé and links">
        <div><a href="../${a.resume}" target="_blank" rel="noopener">Résumé</a>${profileLink(reel)}</div>
        <div>${profiles.map(profileLink).join("")}</div>
      </nav>
    </article>`);
}
function show(content) {
  viewer.querySelector("div").innerHTML = content;
  viewer.showModal();
}
function playReel() {
  show('<video autoplay playsinline controls src="../reel.mp4"></video>');
}
viewer.onclose = () => viewer.querySelector("div").replaceChildren();
document.addEventListener("click", (event) => {
  const el = event.target.closest("button,a,dialog");
  if (!el) return;
  if (el.matches(".close") || event.target.matches("dialog"))
    el.closest("dialog").close();
  const data = el.dataset;

  if ("about" in data || "reel" in data) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button) return;
    event.preventDefault();
    if (directLinks && previewFeatures) linkedPages.open("about" in data ? "about" : "reel");
    else if ("about" in data) about();
    else playReel();
  }
  if (data.photo) openPhoto(el);
  if ("play" in data) {
    const w = films.find((item) => item._slug === data.play) || work;
    if (w.video)
      show(`<video autoplay controls playsinline src="../${w.video}"></video>`);
    else {
      const src = new URL(w.embed);
      src.searchParams.set("autoplay", "1");
      show(
        `<iframe src="${src}" title="${w.title}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`,
      );
    }
  }
});
// Match the selected project after scrolling, regardless of its position in the grid.
function projectTransitionTarget(hash) {
  let target;
  if (design === "film" && !filmIndex) {
    target = work
      ? main.querySelector(".poster, .campaign button")
      : [...main.querySelectorAll("section a")].find(a => a.getAttribute("href") === hash);
  } else if (design === "art") {
    const link = work
      ? main.querySelector(".displayWork")
      : [...main.querySelectorAll(".a-desk a, .a-sheet a, .artEntry")].find(a => a.getAttribute("href") === hash);
    // Capture the frame and image together whenever the artwork has a window.
    target = link?.closest(".a-window") ?? link?.querySelector("img");
  }
  if (!target) return;
  const rect = target.getBoundingClientRect();
  if (rect.bottom > 0 && rect.top < innerHeight) return target;
}

// Translate both older hash bookmarks and the static project URLs.
const siteRoot = document.documentElement.dataset.siteRoot || "";
const routes = new Map([["", "#film"], ["film", "#film"], ["multimedia", "#art"],
  ["writing", "#writing"], ["guestbook", "#writing/guestbook"],
  ["about", "#about"], ["reel", "#reel"]]);
for (const [key, entries] of Object.entries(sections)) {
  for (const entry of entries) {
    if (entry._slug) routes.set(entry._slug, "#" + key + "/" + entry._slug);
  }
}
function pageSlug(pathname) {
  if (siteRoot && pathname.startsWith(siteRoot + "/")) pathname = pathname.slice(siteRoot.length);
  return pathname.replace(/^\//, "").replace(/(?:\/|^)index\.html$/, "").replace(/\/$/, "");
}
function currentRoute() {
  if (!directLinks) return location.hash;
  const slug = pageSlug(location.pathname);
  if (!slug && location.hash) return location.hash;
  const route = routes.get(slug) || "#film";
  return location.hash === "#index" ? route + "/index" : route;
}
function navigate(href) {
  if (!directLinks) {
    location.hash = href;
    return;
  }
  if (location.pathname + location.hash === href) return;
  history.pushState(null, "", href);
  changePage();
}
history.scrollRestoration = "manual";
function changePage() {
  closeExtras();
  if (directLinks && previewFeatures && linkedPages.onChange()) return;
  viewer.close();
  if (location.hash === "#about") {
    history.replaceState(history.state, "", url(work));
    about();
    return;
  }
  panel.close();
  if (
    !(design === "writing" && currentRoute().split("/")[0] === "#writing") &&
    document.startViewTransition &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const [section, slug] = currentRoute().slice(1).split("/");
    const opening = !work && slug && slug !== "index";
    const closing = work && (!slug || slug === "index");
    const hash = pageLink(section, slug);
    const from = section === design && (opening || closing) && projectTransitionTarget(hash);
    if (!from) {
      document.startViewTransition(render);
      return;
    }
    const projectHash = opening ? hash : url(work);
    const transitionName = design === "art" ? "art-window" : "selected-project";
    from.style.viewTransitionName = transitionName;
    let to;
    const transition = document.startViewTransition(() => {
      from.style.removeProperty("view-transition-name");
      render();
      to = projectTransitionTarget(projectHash);
      if (to) to.style.viewTransitionName = transitionName;
    });
    transition.finished.finally(() => {
      to?.style.removeProperty("view-transition-name");
    });
  } else render();
}

if (directLinks) {
  for (const link of document.querySelectorAll('#mast a[href^="#"]')) {
    link.href = link.classList.contains("signature") ? siteRoot + "/" : pageLink(link.hash.slice(1));
  }
  // Let modified clicks, downloads, and links to standalone pages stay native.
  document.addEventListener("click", event => {
    const anchor = event.target.closest("a");
    if (!anchor || event.defaultPrevented || event.button || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || anchor.target ||
        anchor.hasAttribute("download") || anchor.origin !== location.origin ||
        !routes.has(pageSlug(anchor.pathname)) || anchor.search) return;
    event.preventDefault();
    navigate(anchor.pathname + anchor.hash);
  });
  window.addEventListener("popstate", changePage);
} else {
  window.addEventListener("hashchange", changePage);
}
// Keep the page-specific title in the HTML on a direct visit.
const initialTitle = document.title;
render();
if (directLinks && previewFeatures && !location.hash) document.title = initialTitle;

const initialRoute = currentRoute();
if (initialRoute === "#about" || initialRoute === "#reel") {
  if (directLinks && previewFeatures) linkedPages.showOverlay(initialRoute, true);
  else {
    const dialog = initialRoute === "#about" ? panel : viewer;
    if (!directLinks) history.replaceState(null, "", "#film");
    else dialog.addEventListener("close", () => {
      if (currentRoute() === initialRoute) history.replaceState(null, "", "/");
    }, { once: true });
    if (initialRoute === "#about") about();
    else playReel();
  }
}
