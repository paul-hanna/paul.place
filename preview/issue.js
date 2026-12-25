function issue(order, header, { selectedLayout = false, deferStills = false } = {}) {
  function plate(item) {
    const w = selectedLayout ? item : works[item];
    let cover = w.src;
    if (selectedLayout && w.i === 1) cover = "../images/works/fallout-gallery-8.png";
    if (selectedLayout && w._slug === "vellum-campaign-shoot")
      cover = "../images/works/vellum-campaign-shoot-4.jpg";
    const mobileCover = selectedLayout && {
      "fallout": w.src,
      "rightwhereyouwantme": "../images/thumbs/rightwhereyouwantme.webp",
      "vellum-campaign-shoot": "../images/thumbs/vellum-campaign-shoot-4.webp",
    }[w._slug];
    const limit = !deferStills ? 760 : w.i === 1 ? 1450 : 2100;
    const photo = mobileCover
      ? `<picture><source media="(max-width:${limit}px)" srcset="${mobileCover}">${img(cover)}</picture>`
      : selectedLayout && w._slug === "vellum-find-time-for-you"
      ? `<img src="${cover}" srcset="${cover} 900w, ../${w.image} 3840w" sizes="(max-width: 760px) 94vw, 59vw" alt="">`
      : img(cover);
    const alternate = w.type === "Photography" ? null : frames(w)[1];
    const deferred = deferStills && alternate ? ` data-still="${alternate}"` : "";
    const still = !deferStills && alternate && (!selectedLayout || matchMedia("(hover: hover)").matches)
      ? img(alternate) : "";
    return link(
      w,
      `<figure${deferred}>${photo}${still}</figure><div><span>${w.title}</span><small>${w.client || w.type}</small></div>`,
    );
  }
  const [hero, upper, lower] = order;
  const lead = `<section class="lead">${plate(hero)}<div>${plate(upper)}${plate(lower)}</div></section>`;
  const middle = selectedLayout ? "" :
    `<section class="second"><div>${plate(5)}${plate(6)}</div>${plate(order[4])}<div>${plate(3)}${plate(7)}</div></section>`;
  const rest = order.slice(selectedLayout ? 3 : 8);
  return header + lead + middle + `<section class="closing">${rest.map(plate).join("")}</section>`;
}
function issueProject(photos,title,poster,end,header,still = src => img(src)){
    const paired =
      photos.length > 1
        ? `<div class="pair">${photos
            .splice(0, 2)
            .map(
              (path) =>
                `<button data-photo="${path}" aria-label="Enlarge still">${still(path, false)}</button>`,
            )
            .join("")}</div>`
        : "";
    const rest = photos
      .map(
        (path, i) =>
          `<button data-photo="${path}" aria-label="Enlarge still ${i + 3}">${still(path, true)}</button>`,
      )
      .join("");
    return (
      header +
      `<article class="project">${title}<section class="opening">${poster}${paired}</section><div class="sequence">${rest}</div>${end}</article>`
    );
  }
