function setupReaderTools(night, reader) {
  const bar = reader.querySelector("nav");
  const pane = reader.querySelector(".readingPane");
  const printer = `
    <path d="M4 0h9v5h1v1h2v7h-3v3H3v-3H0V6h2V5h2z"/>
    <path fill="#fff" d="M5 1h7v4H5zM2 6h12v1H2zM1 7h1v4H1z"/>
    <path fill="#a7acb3" d="M2 7h13v4H2z"/>
    <path fill="#636872" d="M1 11h14v1H1zM14 7h1v4h-1z"/>
    <path fill="#035f27" d="M3 8h2v1H3z"/>
    <path d="M3 10h10v3H3z"/>
    <path fill="#fff" d="M4 11h8v4H4z"/>
    <path fill="#626976" d="M5 12h6v1H5zM5 14h4v1H5z"/>`;
  const maximize = '<path fill-rule="evenodd" d="M1 1h14v14H1zM3 5h10v8H3z"/>';
  const restore = '<path fill-rule="evenodd" d="M5 1h10v10h-3V9h1V4H7v1H5zM1 5h11v10H1zM3 8h7v5H3z"/>';
  function tool(className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "readerTool " + className;
    bar.append(button);
    return button;
  }
  function label(button, name, icon) {
    button.title = name;
    button.setAttribute("aria-label", name);
    button.innerHTML = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges">${icon}</svg>`;
  }
  const print = tool("readerPrint");
  const toggle = tool("readerMaximize");
  label(print, "Print", printer);
  print.onclick = () => window.print();

  function setMaximized(on) {
    night.classList.toggle("maximized", on);
    label(toggle, on ? "Restore reader" : "Maximize reader", on ? restore : maximize);
  }
  toggle.onclick = () => {
    if (!work || narrowScreen.matches) return;
    rememberReading();
    setMaximized(!night.classList.contains("maximized"));
    resumeReading(pane, work);
  };
  narrowScreen.addEventListener("change", () => {
    if (narrowScreen.matches) setMaximized(false);
  });
  setMaximized(false);
  return piece => {
    if (!piece && night.classList.contains("maximized")) setMaximized(false);
  };
}

// Keep the print details inside the existing dateline so reading anchors stay stable.
function preparePrint(copy, piece) {
  const dateline = copy.querySelector(":scope > small");
  const byline = document.createElement("span");
  byline.className = "printByline";
  byline.textContent = "Paul Hanna · ";
  const source = document.createElement("a");
  source.className = "printSource";
  source.href = source.textContent = "https://paul.place/" + piece._slug + (document.documentElement.hasAttribute("data-extras") ? "/" : "");
  dateline.prepend(byline);
  dateline.append(source);
}
