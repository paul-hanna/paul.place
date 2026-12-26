const music = "Music video",
  film = "Film",
  art = "Multimedia",
  ad = "Commercial";
const items = [
  ["alchemical", music, "editorial/alchemical-0118.jpg"],
  ["fallout", music, "fallout-gallery-8"],
  ["rightwhereyouwantme", music, "../images/works/rightwhereyouwantme.png"],
  ["vellum-find-time-for-you", ad],
  [
    "spectrograms-of-my-mother-at-her-wedding",
    art,
    "spectrograms-of-my-mother-gallery-1",
  ],
  ["creative-liberties", music, "editorial/creative-liberties-0009.jpg"],
  ["disposal", film],
  ["vellum-product-launch", ad],
  ["translated", art],
  ["o-superman", film],
  ["absence", film],
  ["hallway", film],
];
const catalogItems = [...catalog.film.items, ...catalog.multimedia.items];
const works = items.map(([slug, type, cover], i) => {
  const w = catalogItems.find((item) => item._slug === slug);
  const src = cover?.includes("/")
    ? cover
    : "../images/thumbs/" + (cover || slug) + ".webp";
  return { ...w, i, type, src };
});
const main = document.querySelector("main");
// Keep existing hash bookmarks and local design options working. New preview
// visits use the same shareable page addresses as a release.
const directLinks = document.documentElement.hasAttribute("data-live") ||
  (document.documentElement.hasAttribute("data-site-root") && !location.hash && !location.search);
function pageLink(section, slug) {
  const siteRoot = document.documentElement.dataset.siteRoot || "";
  const slash = document.documentElement.hasAttribute("data-extras") ? "/" : "";
  if (!directLinks) return "#" + section + (slug ? "/" + slug : "");
  if (slug && slug !== "index") return siteRoot + "/" + slug + slash;
  const path = section === "art" ? "multimedia" : section;
  return siteRoot + "/" + path + (slug ? "/#index" : slash);
}
const url = (w) => pageLink(design, w?._slug);
const img = (src, alt = "") => `<img src="${src}" alt="${alt}">`;
const link = (w, body) => {
  const project = design === "film" ? ` data-project="${w._slug}"` : "";
  return `<a href="${url(w)}"${project} aria-label="${w.title}">${body}</a>`;
};
const label = (w) => `<span>${w.title}</span><small>${w.type}</small>`;
const info = '<a href="mailto:paul@paul.place">Contact ↗</a>';
const reel = "<button data-reel>Reel</button>";
function frames(w) {
  const images = (w.images || [])
    .map((path) => "../" + path)
    .filter((path) => !path.endsWith("/" + w.src));
  if (w.i === 0)
    return (
      design === 3
        ? [128, 61, 82, 51, 69, 107, 118, 130]
        : [128, 61, 69, 118, 51, 82, 107, 130]
    ).map(
      (n) => "editorial/alchemical-" + String(n).padStart(4, "0") + ".jpg",
    );
  if (w.i === 1)
    return images.filter((path) => !path.includes("fallout-gallery-8."));
  return images;
}
