#!/usr/bin/env node
// build-seo.js — Generate SEO-optimized HTML pages, sitemap.xml, and robots.txt
// Run: node build-seo.js
//
// This reads the sections data from preview/catalog.js and generates:
//   - Per-item HTML pages (e.g. /fallout/index.html) with proper meta tags + noscript content
//   - Section index pages (/film/, /multimedia/, /writing/, /about/)
//   - sitemap.xml
//   - robots.txt

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DOMAIN = 'https://paul.place';
const GA_ID = 'G-RD0WKDV1GD';
const PORTRAIT = 'images/works/paul-portrait.png';
const OG_IMAGE = 'images/vellum-share.jpg';

// Read the same project data the portfolio renders.
const catalogSource = fs.readFileSync(path.join(ROOT, 'preview/catalog.js'), 'utf8');
const sections = new Function(catalogSource + '\nreturn catalog;')();
const slugMap = Object.create(null);
for (const [sectionKey, section] of Object.entries(sections)) {
  (section.items || []).forEach((item, itemIdx) => {
    if (item.group) {
      item.children.forEach((child, childIdx) => {
        if (child._slug) slugMap[child._slug] = {sectionKey, groupIdx: itemIdx, childIdx};
      });
    } else if (item._slug) slugMap[item._slug] = {sectionKey, itemIdx};
  });
}

// ── 2. Helpers ────────────────────────────────────────────────────────────────

function stripHtml(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#\d+;/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Remove the "For all professional inquiries" contact paragraph before schema/meta use
function stripContactParagraph(html) {
  if (!html) return html;
  return html.replace(/<p[^>]*>For all professional inquiries[\s\S]*?<\/p>/gi, '').trim();
}

// Extract ISO upload date from item — prefer structured date/year fields
function extractUploadDate(item) {
  if (item.date) return item.date;
  if (item.year) return item.year + '-01-01';
  if (item.sub) {
    const m = item.sub.match(/\b(20\d{2})\b/);
    if (m) return m[1] + '-01-01';
  }
  return null;
}

function truncate(str, len) {
  if (!str) return '';
  if (str.length <= len) return str;
  return str.slice(0, len).replace(/\s+\S*$/, '') + '...';
}

function esc(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDescription(item) {
  if (item.description) return truncate(stripHtml(stripContactParagraph(item.description)), 160);
  if (item.body) return truncate(stripHtml(stripContactParagraph(item.body)), 160);
  if (item.blurb) return item.blurb;
  if (item.sub) return item.sub;
  return 'By Paul Hanna — director, writer, artist based in NYC.';
}

function getImage(item) {
  return item.image || (item.images && item.images[0]) || OG_IMAGE;
}

function titleForSlug(slug) {
  const e = slugMap[slug];
  if (!e) return slug;
  const it = e.childIdx !== undefined
    ? sections[e.sectionKey].items[e.groupIdx].children[e.childIdx]
    : sections[e.sectionKey].items[e.itemIdx];
  return it.title;
}

// ── 3. Shared schema ─────────────────────────────────────────────────────────

const PERSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Paul Hanna",
  "jobTitle": "Director, writer, artist",
  "url": DOMAIN,
  "@id": DOMAIN + "#paulhanna",
  "image": DOMAIN + '/' + OG_IMAGE,
  "sameAs": [
    "https://www.linkedin.com/in/paulhanna361/",
    "https://github.com/paul-hanna",
    "https://www.imdb.com/name/nm13039736/",
    "https://www.instagram.com/p.aulhanna/",
    "https://x.com/paullhanna",
    "https://substack.com/@paulsplace",
    "https://www.youtube.com/@paullhanna",
    "https://vimeo.com/user206178305",
    "https://laidlawscholars.network/users/404754-paul-hanna",
    "https://muckrack.com/paul-hanna-1",
    "https://soundcloud.com/paul_hanna",
    "https://paul.tube/",
    "https://www.wikidata.org/wiki/Q139032793",
    "https://orcid.org/0009-0000-8347-679X"
  ],
  "description": "NYC-based director, writer, artist.",
  "birthDate": "2001-02-02",
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "representative",
    "name": "Lit Entertainment Group",
    "telephone": "+1-310-988-7700",
    "areaServed": "US"
  }
}, null, 2);

function getSchemaType(sectionKey, item) {
  if (item.tags?.includes('Photography')) return 'ImageGallery';
  if (sectionKey === 'film') return 'VideoObject';
  if (sectionKey === 'multimedia' && item.embed) return 'VideoObject';
  if (sectionKey === 'writing' && item.bodyType === 'poetry') return 'Poem';
  if (sectionKey === 'writing') return 'BlogPosting';
  return 'CreativeWork';
}

function getOgType(sectionKey, item) {
  if (getSchemaType(sectionKey, item) === 'VideoObject') return 'video.other';
  if (sectionKey === 'writing') return 'article';
  return 'article';
}

// Short search descriptions for films without on-page prose. Published copy takes precedence.
const FILM_VIDEO_DESCRIPTIONS = {
  'vellum-find-time-for-you': '“Find time for you” is a one-minute commercial I wrote, directed, and produced for Vellum in 2026.',
  'vellum-product-launch': 'I wrote, directed, and scored Vellum’s 2026 product launch film.',
  'fallout': 'I directed, produced, and edited the black-and-white music video for Low.bō’s “FALLOUT” (2025).',
  'rightwhereyouwantme': 'A model poses for a painting class in Issadora Ava’s 2025 music video for “rightwhereyouwantme.”',
  'movies-in-the-daytime': 'I directed, produced, and edited the music video for Isa Bruder’s “Movies in the Daytime” (2025).',
  'alchemical': 'I directed and edited the music video for Rachel Bochner’s “Alchemical” (2024).',
  'creative-liberties': 'I directed, produced, and edited the music video for Rachel Bochner’s “Creative Liberties” (2024).',
  'absence': '“Absence” is a two-minute narrative short I wrote, directed, and edited in 2024.',
  'o-superman': 'I wrote, directed, produced, and edited “O Superman,” a 2023 narrative short film.',
  'hallway': '“Hallway” is an experimental short film I wrote, directed, and edited in 2023.',
  'the-unavailable-memory-of': '“The Unavailable Memory of” is a 2022 narrative short film that screened at the Camera Obscura Film Festival.',
  'circonstances': '“Circonstances” is a 2022 short film I directed, shot, and edited.',
  'monday': '“Monday” is a 2021 narrative short I wrote, directed, produced, and edited.',
  'our-hero-balthazar': 'I worked as an associate producer on the narrative film “Our Hero, Balthazar” (2026).',
  'jersey-in-july': 'I coordinated production on the music video for Dom Innarella’s “Jersey in July” (2025).',
  'proud-of-me': 'I produced the 2023 music video for Eva Westphal’s “Proud of Me.”',
  'you-me-and-her': 'I produced the music video for “You, Me, and Her” by Black Hibiscus (2023).',
  'free-money': '“Free Money” is a feature documentary that screened at the 2022 Toronto International Film Festival.',
  'angel-numbers': 'I directed and edited the official visualizer for Rachel Bochner’s “Angel Numbers” (2024).',
};

function itemLd(item, slug, sectionKey) {
  const type = getSchemaType(sectionKey, item);
  const ld = {
    "@context": "https://schema.org",
    "@type": type,
    "name": item.title,
    "url": DOMAIN + '/' + slug,
    "author": { "@type": "Person", "name": "Paul Hanna", "@id": DOMAIN + "#paulhanna" },
    "inLanguage": "en"
  };
  if ((type === 'VideoObject' || type === 'Film') &&
      (sectionKey !== 'film' || item.roles?.includes('Director'))) {
    ld.director = { "@type": "Person", "name": "Paul Hanna", "@id": DOMAIN + "#paulhanna" };
  }
  if (type === 'VideoObject') {
    ld['@id'] = DOMAIN + '/' + slug + '#video';
    const up = extractUploadDate(item);
    if (up) ld.uploadDate = up;
  }
  if (type === 'BlogPosting') ld.headline = item.title;
  const cleanBody = stripContactParagraph(item.body);
  // VideoObject: only use a real prose description — credit lines (sub) are not descriptions
  let desc;
  if (type === 'VideoObject') {
    const prose = item.description || (sectionKey === 'film' && FILM_VIDEO_DESCRIPTIONS[slug]);
    desc = prose ? truncate(stripHtml(stripContactParagraph(prose)), 300) : null;
    if (!desc) console.warn(`  ⚠  Missing description on VideoObject: /${slug}`);
  } else {
    desc = item.description ? truncate(stripHtml(stripContactParagraph(item.description)), 300)
         : cleanBody ? truncate(stripHtml(cleanBody), 300)
         : item.sub || null;
  }
  if (desc) ld.description = desc;
  const itemImage = (item.image || (item.images && item.images[0]));
  ld.image = DOMAIN + '/' + (itemImage || OG_IMAGE);
  if (type === 'VideoObject') ld.thumbnailUrl = DOMAIN + '/' + (itemImage || OG_IMAGE);
  if (item.embed) ld.embedUrl = item.embed.replace(/\?autoplay=1/, '');
  if (type === 'Poem' && cleanBody) ld.text = stripHtml(cleanBody);
  if (type === 'BlogPosting' && cleanBody) ld.articleBody = truncate(stripHtml(cleanBody), 500);
  return JSON.stringify(ld, null, 2);
}

function breadcrumbLd(sectionKey, sectionTitle, itemTitle, slug) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Paul Hanna", "item": DOMAIN + "/" },
      { "@type": "ListItem", "position": 2, "name": sectionTitle, "item": DOMAIN + "/" + sectionKey },
      { "@type": "ListItem", "position": 3, "name": itemTitle, "item": DOMAIN + "/" + slug }
    ]
  }, null, 2);
}

function itemListLd(sectionKey, section) {
  const items = [];
  let position = 1;
  if (section.items) {
    for (const item of section.items) {
      if (item.group && item.children) {
        for (const child of item.children) {
          const url = item.external ? child.link : child._slug && DOMAIN + '/' + child._slug;
          if (url) {
            items.push({ "@type": "ListItem", "position": position++, "url": url, "name": child.title });
          }
        }
      } else if (item._slug) {
        items.push({ "@type": "ListItem", "position": position++, "url": DOMAIN + '/' + item._slug, "name": item.title });
      }
    }
  }
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": section.title,
    "url": DOMAIN + '/' + sectionKey,
    "itemListElement": items
  }, null, 2);
}

// ── 4. HTML template ──────────────────────────────────────────────────────────

// Reuse the preview shell and assets, retaining crawlable URLs on the live site.
const template = fs.readFileSync(path.join(ROOT, 'preview/index.html'), 'utf8');
const assets = template.slice(template.indexOf('<link rel="stylesheet"'), template.indexOf('</head>'))
  .split('\n').filter(line => !line.includes('data-preview-only')).join('\n').trim()
  // A preview deployment must not change the live shell's cache keys.
  .replace(/([\w-]+\.(?:css|js))\?v=[\w-]+/g, (tag, file) => {
    const live = {
      'practice.css': 'portfolio56362ba', 'selection.js': 'launch',
      'reader.js': 'visitor1', 'saver.js': 'visitor1', 'saver.css': 'visitor1',
      'guestbook.js': 'visitor4', 'guestbook.css': 'visitor3', 'practice.js': 'guestbook1',
    };
    return live[file] ? file + '?v=' + live[file] : tag;
  });
const SPA_BODY = template.split('<body>')[1].split('</body>')[0].trim()
  .replace('href="#film" class="signature"', 'href="/" class="signature"')
  .replace('href="#film"', 'href="/film"')
  .replace('href="#art"', 'href="/multimedia"')
  .replace('href="#writing"', 'href="/writing"');

function pageHtml({ title, description, canonical, ogImage, ogType, extraLds, noscriptContent }) {
  const ldBlocks = (extraLds || []).map(ld => `<script type="application/ld+json">\n${ld}\n</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en" data-live>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<base href="/preview/">
<title>${esc(title)}</title>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');</script>
<script type="application/ld+json">
${PERSON_LD}
</script>
${ldBlocks}
<meta name="description" content="${esc(description)}">
<meta name="author" content="Paul Hanna">
<meta name="theme-color" content="#F8F7F4">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonical}">
<link rel="alternate" type="application/rss+xml" title="Paul Hanna — Journal" href="${DOMAIN}/feed.xml">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${ogType || 'article'}">
<meta property="og:url" content="${canonical}">
<meta property="og:site_name" content="paul.place">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${DOMAIN}/${ogImage || OG_IMAGE}">
<meta property="og:image:alt" content="${esc(title)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${DOMAIN}/${ogImage || OG_IMAGE}">
<meta name="twitter:site" content="@paullhanna">
<meta name="twitter:creator" content="@paullhanna">
<link rel="icon" href="/frog_favicon.gif" type="image/gif">
${assets}
</head>
<body>
<noscript>
<div style="max-width:680px;margin:2rem auto;padding:1rem;font-family:system-ui,sans-serif;color:#1a1a1a">
${noscriptContent}
<hr style="margin:2rem 0;border:none;border-top:1px solid #ccc">
<p><a href="/">← paul.place</a></p>
</div>
</noscript>
${SPA_BODY}
</body>
</html>`;
}

fs.writeFileSync(path.join(ROOT, 'index.html'), pageHtml({
  title: 'Paul Hanna — Film, Art & Writing',
  description: 'paul’s place',
  canonical: DOMAIN + '/',
  ogImage: OG_IMAGE,
  ogType: 'website',
  noscriptContent: '<h1>Paul Hanna</h1><a href="/film">Film</a> · <a href="/multimedia">Art</a> · <a href="/writing">Writing</a> · <a href="/about">About</a> · <a href="/reel">Reel</a>',
}));

// ── 5. Generate item pages ────────────────────────────────────────────────────

let generated = 0;
const allUrls = [{ loc: DOMAIN + '/', priority: '1.0', changefreq: 'weekly' }];

for (const [slug, entry] of Object.entries(slugMap)) {
  const section = sections[entry.sectionKey];
  let item;

  if (entry.childIdx !== undefined) {
    const group = section.items[entry.groupIdx];
    item = group.children[entry.childIdx];
  } else {
    item = section.items[entry.itemIdx];
  }

  if (!item || item.group) continue;

  // Build noscript content
  let nsc = `<h1>${esc(item.title)}</h1>\n`;
  if (item.sub) nsc += `<p><em>${esc(item.sub)}</em></p>\n`;
  if (item.image) nsc += `<img src="/${item.image}" alt="${esc(item.title)}" style="max-width:100%;height:auto">\n`;
  if (item.description) nsc += `<p>${item.description}</p>\n`;
  else if (item.blurb) nsc += `<p>${esc(item.blurb)}</p>\n`;
  if (item.body) {
    if (item.bodyType === 'poetry') {
      nsc += `<pre style="white-space:pre-wrap;font-family:system-ui,sans-serif">${esc(item.body)}</pre>\n`;
    } else {
      nsc += item.body + '\n';
    }
  }
  if (item.link) {
    nsc += `<p><a href="${item.link}">${item.linkLabel || 'View project'} →</a></p>\n`;
  }
  if (item.related && item.related.length) {
    const rels = item.related.filter(r => slugMap[r]);
    if (rels.length) {
      nsc += '<p>See also: ' + rels.map(r => `<a href="/${r}">${esc(titleForSlug(r))}</a>`).join(', ') + '</p>\n';
    }
  }

  const sectionKey = entry.sectionKey;
  const dir = path.join(ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), pageHtml({
    title: item.title + ' — Paul Hanna',
    description: getDescription(item),
    canonical: DOMAIN + '/' + slug,
    ogImage: getImage(item),
    ogType: getOgType(sectionKey, item),
    extraLds: [
      itemLd(item, slug, sectionKey),
      breadcrumbLd(sectionKey, sections[sectionKey].title, item.title, slug)
    ],
    noscriptContent: nsc,
  }));

  // Warn about related links that don't resolve
  if (item.related) {
    for (const r of item.related) {
      if (!slugMap[r]) console.warn(`  ⚠  Unknown related slug "${r}" on /${slug}`);
    }
  }

  allUrls.push({ loc: DOMAIN + '/' + slug, priority: '0.7', changefreq: 'monthly' });
  generated++;
}

console.log(`Generated ${generated} item pages`);

// ── 6. Generate section index pages ───────────────────────────────────────────

const sectionPages = {
  film: {
    title: 'Film — Paul Hanna',
    desc: 'Narrative, experimental, and commercial directing work by Paul Hanna. Music videos, short films, and commercial projects.',
  },
  multimedia: {
    title: 'Multimedia — Paul Hanna',
    desc: 'Experimental video, web art, installation, and interactive work by Paul Hanna.',
  },
  writing: {
    title: 'Writing — Paul Hanna',
    desc: 'Poetry, journals, fiction, and screenplays by Paul Hanna. Published in the Michigan Quarterly Review.',
  },
};

for (const [key, meta] of Object.entries(sectionPages)) {
  const section = sections[key];
  let nsc = `<h1>${esc(section.title)}</h1>\n`;
  if (section.description) nsc += `<p>${esc(section.description)}</p>\n`;
  nsc += '<ul>\n';

  if (section.items) {
    for (const item of section.items) {
      if (item.group && item.children) {
        nsc += `<li id="${esc(item._slug)}"><strong>${esc(item.title)}</strong>\n`;
        if (item.description) nsc += `<p>${esc(item.description)}</p>\n`;
        nsc += '<ul>\n';
        for (const child of item.children) {
          const url = item.external ? child.link : '/' + child._slug;
          nsc += `  <li><a href="${esc(url)}">${esc(child.title)}</a>`;
          if (child.sub) nsc += ` — ${esc(child.sub)}`;
          nsc += `</li>\n`;
        }
        nsc += '</ul></li>\n';
      } else {
        const s = item._slug;
        nsc += `<li><a href="/${s}">${esc(item.title)}</a>`;
        if (item.sub) nsc += ` — ${esc(item.sub)}`;
        nsc += `</li>\n`;
      }
    }
  }
  nsc += '</ul>\n';

  const dir = path.join(ROOT, key);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), pageHtml({
    title: meta.title,
    description: meta.desc,
    canonical: DOMAIN + '/' + key,
    ogType: 'website',
    extraLds: [itemListLd(key, section)],
    noscriptContent: nsc,
  }));

  allUrls.push({ loc: DOMAIN + '/' + key, priority: '0.8', changefreq: 'weekly' });
}

// About page
const about = sections.about;
let aboutNsc = `<h1>About Paul Hanna</h1>\n`;
if (about.portrait) aboutNsc += `<img src="/${about.portrait}" alt="Paul Hanna" style="max-width:200px">\n`;
aboutNsc += `<p>${esc(about.bio)}</p>\n`;
aboutNsc += '<h2>Education</h2>\n<ul>\n';
for (const e of about.education) {
  aboutNsc += `<li><strong>${esc(e.school)}</strong> — ${esc(e.degree)}</li>\n`;
}
aboutNsc += '</ul>\n';
aboutNsc += '<h2>Links</h2>\n<ul>\n';
for (const l of about.links) {
  aboutNsc += `<li><a href="${l.href}">${esc(l.label)}</a></li>\n`;
}
aboutNsc += '</ul>\n';
aboutNsc += `<p>Contact: <a href="mailto:${about.contact}">${about.contact}</a></p>\n`;

const aboutDir = path.join(ROOT, 'about');
fs.mkdirSync(aboutDir, { recursive: true });
fs.writeFileSync(path.join(aboutDir, 'index.html'), pageHtml({
  title: 'About — Paul Hanna',
  description: 'Paul Hanna is a first-generation Iraqi-Assyrian-American director, writer, artist based in New York City.',
  canonical: DOMAIN + '/about',
  ogImage: OG_IMAGE,
  ogType: 'profile',
  extraLds: [],
  noscriptContent: aboutNsc,
}));

allUrls.push({ loc: DOMAIN + '/about', priority: '0.8', changefreq: 'monthly' });
console.log('Generated 4 section pages (film, multimedia, writing, about)');

// Reel page
const reelDir = path.join(ROOT, 'reel');
fs.mkdirSync(reelDir, { recursive: true });
fs.writeFileSync(path.join(reelDir, 'index.html'), pageHtml({
  title: 'Director Reel — Paul Hanna',
  description: 'Director reel of Paul Hanna — narrative, commercial, and music video work.',
  canonical: DOMAIN + '/reel',
  ogType: 'video.other',
  extraLds: [JSON.stringify({
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "name": "Paul Hanna — Director Reel",
    "url": DOMAIN + '/reel',
    "embedUrl": "https://player.vimeo.com/video/1135207939",
    "director": { "@type": "Person", "name": "Paul Hanna", "@id": DOMAIN + "#paulhanna" },
    "author": { "@type": "Person", "name": "Paul Hanna", "@id": DOMAIN + "#paulhanna" },
    "@id": DOMAIN + '/reel#video',
    "description": "Director reel of Paul Hanna — narrative, commercial, and music video work.",
    "image": DOMAIN + '/' + OG_IMAGE,
    "thumbnailUrl": DOMAIN + '/' + OG_IMAGE
  }, null, 2)],
  noscriptContent: '<h1>Director Reel</h1>\n<p><a href="https://vimeo.com/1135207939">Watch on Vimeo →</a></p>\n',
}));
allUrls.push({ loc: DOMAIN + '/reel', priority: '0.9', changefreq: 'monthly' });

// The guestbook has its own URL, separate from the pieces in the reader.
const guestbookDir = path.join(ROOT, 'guestbook');
fs.mkdirSync(guestbookDir, { recursive: true });
fs.writeFileSync(path.join(guestbookDir, 'index.html'), pageHtml({
  title: 'Guestbook — Paul Hanna',
  description: 'Read and sign the guestbook at Paul’s Place.',
  canonical: DOMAIN + '/guestbook',
  ogType: 'website',
  noscriptContent: '<h1>Guestbook</h1><p>Enable JavaScript to read or sign the guestbook.</p><a href="/writing">Back to Writing</a>',
}));
allUrls.push({ loc: DOMAIN + '/guestbook', priority: '0.5', changefreq: 'weekly' });

// ── 7. Generate sitemap.xml ───────────────────────────────────────────────────

let sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n`;
sitemap += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

for (const u of allUrls) {
  sitemap += `  <url>\n`;
  sitemap += `    <loc>${u.loc}</loc>\n`;
  sitemap += `    <changefreq>${u.changefreq}</changefreq>\n`;
  sitemap += `    <priority>${u.priority}</priority>\n`;
  sitemap += `  </url>\n`;
}

sitemap += `</urlset>\n`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);
console.log(`Generated sitemap.xml with ${allUrls.length} URLs`);

// ── 8. Generate robots.txt ────────────────────────────────────────────────────

const robots = `User-Agent: *
Allow: /

Sitemap: ${DOMAIN}/sitemap.xml

# Block aggressive crawlers (matching existing Cargo site config)
User-Agent: CuteStat
Disallow: /

User-Agent: SemrushBot-BA
Disallow: /

User-Agent: SemrushBot-SI
Disallow: /

User-Agent: SemrushBot-SWA
Disallow: /

User-Agent: SemrushBot-CT
Disallow: /

User-Agent: SemrushBot-COUB
Disallow: /

User-Agent: MJ12bot
Disallow: /

User-Agent: PetalBot
Disallow: /

User-Agent: SiteAuditBot
Disallow: /

User-Agent: SplitSignalBot
Disallow: /

User-Agent: rogerbot
Disallow: /

User-Agent: dotbot
Disallow: /
`;

fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots);
console.log('Generated robots.txt');

// ── 9. Generate RSS feed (journal) ───────────────────────────────────────────

const journalGroup = (sections.writing.items || []).find(i => i.group && /journal/i.test(i.title));
if (journalGroup) {
  const entries = journalGroup.children
    .map(c => {
      // prefer ISO date field; fall back to MM.DD.YYYY sub
      let iso = c.date;
      if (!iso && c.sub && /^\d{2}\.\d{2}\.\d{4}$/.test(c.sub)) {
        const [mm, dd, yyyy] = c.sub.split('.');
        iso = `${yyyy}-${mm}-${dd}`;
      }
      if (!iso) console.warn(`  ⚠  Journal entry missing date: ${c.title}`);
      return { item: c, iso };
    })
    .filter(e => e.iso)
    .sort((a, b) => b.iso.localeCompare(a.iso));

  let rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n`;
  rss += `<title>Paul Hanna — Journal</title>\n<link>${DOMAIN}/writing</link>\n`;
  rss += `<description>Journal entries by Paul Hanna — director, writer, artist.</description>\n`;
  rss += `<language>en-us</language>\n`;
  rss += `<atom:link href="${DOMAIN}/feed.xml" rel="self" type="application/rss+xml"/>\n`;
  for (const { item, iso } of entries) {
    const url = `${DOMAIN}/${item._slug}`;
    rss += `<item>\n<title>${esc(item.title)}</title>\n<link>${url}</link>\n<guid>${url}</guid>\n`;
    rss += `<pubDate>${new Date(iso + 'T12:00:00Z').toUTCString()}</pubDate>\n`;
    rss += `<description>${esc(truncate(stripHtml(item.body || ''), 300))}</description>\n</item>\n`;
  }
  rss += `</channel>\n</rss>\n`;
  fs.writeFileSync(path.join(ROOT, 'feed.xml'), rss);
  console.log(`Generated feed.xml with ${entries.length} entries`);
}

console.log('\nDone! Run "node build-seo.js" again after updating content in preview/catalog.js.');
