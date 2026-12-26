// The server sends complete metadata on a first load. On an in-page visit,
// keep the address bar, tab title and link data in sync with that same HTML.
// Navigation can finish before the metadata request returns.
const linkedPages = (() => {
  // Lock relative artwork and media paths before the preview changes URL.
  if (directLinks && !document.querySelector('base')) {
    const base = document.createElement('base');
    base.href = '/preview/';
    document.head.prepend(base);
  }
  const selector = [
    'link[rel="canonical"]', 'meta[name="description"]', 'meta[property^="og:"]',
    'meta[property^="article:"]', 'meta[name^="twitter:"]', 'script[type="application/ld+json"]',
  ].join(',');
  let loaded = location.pathname;
  let pending;
  async function updateHead() {
    pending?.abort();
    const target = location.pathname;
    if (target === loaded) return;
    const request = pending = new AbortController();
    try {
      const response = await fetch(target, {signal: request.signal, priority: 'low'});
      if (!response.ok) return;
      const html = await response.text();
      if (request.signal.aborted || target !== location.pathname) return;
      const head = new DOMParser().parseFromString(html.split('</head>')[0] + '</head>', 'text/html').head;
      if (!head.querySelector('link[rel="canonical"]')) return;
      document.head.querySelectorAll(selector).forEach(tag => tag.remove());
      document.head.append(...head.querySelectorAll(selector));
      loaded = target;
      if (!location.hash) document.title = head.querySelector('title').textContent;
    } catch {
      // Offline navigation and quick consecutive clicks still work.
    }
  }

  // Opening an overlay must not lose the scroll position, current filter or
  // bookmark in the page underneath it. Back and Close dismiss the same view.
  let returnTo, previousTitle;
  function showOverlay(route, initial = false) {
    returnTo = initial ? null : history.state?.overlayFrom;
    previousTitle = document.title;
    const isAbout = route === '#about';
    const dialog = isAbout ? panel : viewer;
    if (!initial) document.title = isAbout ? 'About Paul Hanna' : 'Director Reel — Paul Hanna';
    if (isAbout) about();
    else playReel();
    dialog.addEventListener('close', () => {
      if (currentRoute() !== route) return;
      if (history.state?.overlayFrom) history.back();
      else {
        history.replaceState(null, '', siteRoot + '/');
        document.title = 'Paul Hanna — Film, Art & Writing';
        updateHead();
      }
    }, { once: true });
  }
  function onChange() {
    updateHead();
    const route = currentRoute();
    if (route === '#about' || route === '#reel') {
      showOverlay(route);
      return true;
    }
    if (!returnTo) return false;
    const restored = returnTo === location.href;
    returnTo = null;
    viewer.close();
    panel.close();
    if (restored) document.title = previousTitle;
    return restored;
  }
  function open(name) {
    history.pushState({overlayFrom: location.href}, '', pageLink(name));
    onChange();
  }
  return { onChange, showOverlay, open };
})();
