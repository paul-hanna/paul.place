#!/usr/bin/env node
// Generate shareable, non-indexable pages under /preview/. The hash-based
// preview home remains the source for the shell and for existing bookmarks.
// Only --release writes public pages, the sitemap and the journal feed.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { summaries, videos } = require('./portfolio-metadata');
const domain = 'https://paul.place';
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const catalog = JSON.parse(read('preview/catalog.js').replace(/^const catalog = /, '').replace(/;\s*$/, ''));
const template = read('preview/index.html');
const assets = template.slice(template.indexOf('<link rel="stylesheet"'), template.indexOf('</head>'))
  .replace(' data-preview-only', '').trim();
const shell = template.split('<body>')[1].split('</body>')[0].trim();
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const clean = text => text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const excerpt = (text, length) => text.length <= length ? text :
  text.slice(0, length - 1).replace(/\s+\S*$/, '').replace(/[.,;:!?—]+$/, '') + '…';
const href = slug => slug ? '/' + slug + '/' : '/';
const absolute = slug => domain + href(slug);
const imageUrl = file => domain + '/' + file;
const ref = id => ({ '@id': id });
const home = absolute('');
const paul = ref(home + '#paulhanna');
const website = ref(home + '#website');
const about = catalog.about;
const person = {
  '@type': 'Person', ...paul, name: 'Paul Hanna', url: absolute('about'),
  jobTitle: ['Director', 'Writer', 'Artist'],
  description: about.bio.replace('director, writer, artist', 'director, writer, and artist'),
  image: imageUrl('preview/paul-polaroid.jpg'),
  homeLocation: { '@type': 'City', name: 'New York City' },
  alumniOf: about.education.map(x => ({ '@type': 'CollegeOrUniversity', name: x.school })),
  contactPoint: { '@type': 'ContactPoint', contactType: 'Representation',
    name: about.management.company, telephone: about.management.phone },
  sameAs: [
    ...about.links.filter(x => ['LinkedIn', 'Instagram', 'Substack'].includes(x.label)).map(x => x.href),
    'https://www.imdb.com/name/nm13039736/', 'https://github.com/paul-hanna',
    'https://x.com/paullhanna', 'https://www.youtube.com/@paullhanna',
    'https://vimeo.com/user206178305', 'https://laidlawscholars.network/users/404754-paul-hanna',
    'https://muckrack.com/paul-hanna-1', 'https://soundcloud.com/paul_hanna', 'https://paul.tube/',
    'https://orcid.org/0009-0000-8347-679X',
  ],
};
const site = {
  '@type': 'WebSite', ...website, name: 'Paul Hanna', alternateName: ['Paul’s Place', 'paul.place'],
  url: home, inLanguage: 'en', publisher: paul,
};

// Match the visible sections. Disposal has an old multimedia catalog entry,
// but belongs to Film. The five YouTube Help links are external articles.
const writing = catalog.writing.items.flatMap(group =>
  group.children.filter(x => x._slug).map(x => ({...x, group: group.title})));
const film = [...catalog.film.items, ...catalog.multimedia.items.filter(x => x._slug === 'disposal')];
const art = catalog.multimedia.items.filter(x => x._slug !== 'disposal');
const collections = { film, multimedia: art, writing };
const names = { '': 'Paul Hanna', film: 'Film', multimedia: 'Art', writing: 'Writing',
  guestbook: 'Guestbook', about: 'About Paul Hanna', reel: 'Director Reel' };
const titles = {
  '': 'Paul Hanna — Film, Art & Writing',
  film: 'Film, Commercials & Music Videos — Paul Hanna',
  multimedia: 'Art — Paul Hanna | Web Art, Video & Installations',
  writing: 'Writing — Paul Hanna | Poetry, Fiction & Journals',
  about: 'About Paul Hanna — Director, Writer & Artist',
  reel: 'Director Reel — Paul Hanna', guestbook: 'Guestbook — Paul Hanna',
};
const cards = {
  film: ['images/vellum-share.jpg', 'A painter at her easel in Vellum’s Find time for you.'],
  multimedia: ['images/share/art.jpg', 'Paul Hanna’s artworks in overlapping windows on a teal desktop.'],
  writing: ['images/share/writing.jpg', 'A magazine rack with Poetry, Fiction and Screenplays, Journals and Product Writing against a starry sky.'],
  about: ['images/share/about.jpg', 'A Polaroid of Paul Hanna holding a guitar in front of a mirror.'],
  guestbook: ['images/share/guestbook.jpg', 'A pixel-art frog and a red ribbon on the Guestbook page.'],
};
const altText = {
  'blind-side': 'A red player tackles a blue player on the white pitch in Blind Side.',
  'vellum-campaign-shoot': 'A woman talks on the phone and pours red wine in the Vellum campaign.',
  'rightwhereyouwantme': 'A model poses for a painting class in Issadora Ava’s music video.',
  'waiting-leaving': 'Blue water flows over rocks in Waiting, Leaving.',
  'news-tomorrow': 'Fish watch a bank of television screens in a lobby.',
  'geo-certification': 'Two speakers in leather chairs facing each other across a small table.',
  'everything-that-was-on-the-street': 'Karl in his bedroom, photographed by Adrienne Salinger.',
  'roach-motel': 'Black Flag Roach Motel box.',
};
// Use the cover and editorial stills actually shown on the Film pages.
function projectPoster(item) {
  if (item?._slug === 'fallout') return 'images/works/fallout-gallery-8.png';
  if (item?._slug === 'alchemical') return 'preview/editorial/alchemical-0128.jpg';
  return item?.image;
}
function gallery(item) {
  if (item?._slug === 'alchemical') return ['0061', '0069', '0118', '0051', '0082', '0107', '0130']
    .map(n => 'preview/editorial/alchemical-' + n + '.jpg');
  return (item?.images || []).filter(file => file !== projectPoster(item));
}
const images = new Map();
async function getImage(section, item) {
  let [file, alt] = cards[section] || cards.film;
  const image = projectPoster(item) || item?.images?.[0];
  if (image && item._slug !== 'vellum-find-time-for-you') {
    file = image;
    // Keep the originals in the gallery. Use the existing lightweight copies
    // for posters that are several megabytes in size.
    const thumb = image.replace('images/works/', 'images/thumbs/').replace(/\.\w+$/, '.webp');
    if (fs.statSync(path.join(__dirname, file)).size > 3500000 && fs.existsSync(path.join(__dirname, thumb))) file = thumb;
    alt = altText[item._slug] || (item.embed ? 'Still from ' : 'Image from ') + item.title;
  }
  if (!images.has(file)) {
    const { format, width, height } = await sharp(path.join(__dirname, file)).metadata();
    images.set(file, { url: imageUrl(file), width, height, mime: 'image/' + format });
  }
  return { ...images.get(file), alt };
}
function kind(item, section) {
  if (section === 'writing') {
    if (item.date) return 'Journal';
    return item.bodyType === 'poetry' ? 'Poem' : ({ Feature: 'Feature screenplay', 'TV Pilot': 'Television pilot' })[item.sub] || item.sub;
  }
  const tags = item.tags || [];
  if (section === 'multimedia') return ({
    'tower-of-babel': 'Interactive installation', translated: 'Experimental video',
    'america-kept-its-word': 'Archival video', 'i-know-it-when-i-see-it': 'Wearable sculpture',
    'spectrograms-of-my-mother-at-her-wedding': 'Video and sound',
    passage: 'Experimental video', locating: 'Unreal Engine film',
  })[item._slug] || (tags.includes('Interactive/Web Art') ? 'Web art' : 'Video art');
  return tags.includes('Short Film') ? 'Short film' : tags.includes('Music Video') ? 'Music video' :
    tags.includes('Photography') ? 'Photography' : tags.includes('Commercial') ? 'Commercial' :
    item._slug === 'free-money' ? 'Documentary' : 'Film';
}
function describe(slug, item, section) {
  if (summaries[slug]) return summaries[slug];
  if (item?.blurb) return item.blurb;
  if (item?.bodyType === 'poetry') {
    const opening = item.body.trim().split('\n').slice(0, 2).join(' / ');
    return `${item.title}, a poem by Paul Hanna${item.year ? ` (${item.year})` : ''}. “${excerpt(opening, 105)}”`;
  }
  const body = clean(item?.body || item?.description || item?.sub || '');
  if (!body) throw Error('Add a summary for ' + slug);
  return excerpt(kind(item, section) + ' · ' + body, 155);
}
function videoInfo(slug, embed) {
  const hosted = new URL(embed);
  const data = videos[slug];
  if (!data || !hosted.pathname.endsWith('/' + data.id)) throw Error('Verify video details for ' + slug);
  for (const key of [...hosted.searchParams.keys()]) if (key !== 'h') hosted.searchParams.delete(key);
  const seconds = data.seconds;
  return { uploadDate: data.uploadDate, duration: 'PT' + seconds + 'S',
    ...(slug === 'reel' ? { contentUrl: home + 'reel.mp4', sameAs: hosted.href } : { embedUrl: hosted.href }) };
}
function projectSchema({ slug, item, section, name, description, image }) {
  const url = absolute(slug);
  const work = {
    '@id': url + '#work', '@type': 'CreativeWork', name, url, description,
    mainEntityOfPage: ref(url + '#page'), image: image.url, genre: kind(item, section),
  };
  if (section === 'writing') {
    Object.assign(work, { author: paul, inLanguage: 'en', headline: item.title });
    if (item.date) Object.assign(work, { '@type': 'BlogPosting', datePublished: item.date,
      publisher: paul, articleSection: item.group });
    return work;
  }
  if (section === 'multimedia') {
    Object.assign(work, { '@type': 'VisualArtwork', creator: paul });
    if (!item.embed) work.artform = work.genre;
    if (slug === 'tower-of-babel') work.creator = [paul, { '@type': 'Person', name: 'Aida Razavilar' }];
    if (slug === 'i-know-it-when-i-see-it') work.artMedium = 'Resin cast, Sylvania television, antenna, foam';
  } else if (item.tags?.includes('Photography')) {
    work.hasPart = item.images.map(file => ({ '@type': 'Photograph', image: imageUrl(file),
      creator: { '@type': 'Person', name: 'Piers Greenan' } }));
  } else if (['free-money', 'our-hero-balthazar'].includes(slug)) work['@type'] = 'Movie';

  // A site credit does not imply authorship. Only claim the work's listed roles.
  const roles = item.roles || [];
  if (roles.length) work.creditText = 'Paul Hanna — ' + roles.join(', ');
  if (roles.includes('Director') && item.embed) work.director = paul;
  if (slug === 'geo-certification') {
    work['@type'] = 'Course';
    work.contributor = paul;
    work.provider = ['Sundogs', 'Creators Guild of America'].map(name => ({ '@type': 'Organization', name }));
  }
  if (roles.includes('Writer')) work.author = paul;
  if (roles.includes('Editor')) work.editor = paul;
  if (roles.includes('Producer')) work.producer = paul;
  if (roles.some(x => ['Production Coordinator', 'Associate Producer', 'Creative Director'].includes(x))) work.contributor = paul;
  if (slug === 'disposal') work.creator = [paul, { '@type': 'Person', name: 'Maya Castronovo' }];
  if (item.link?.startsWith('https://')) work.sameAs = item.link;
  if (item.embed) Object.assign(work, {
    '@type': 'VideoObject', thumbnailUrl: image.url, ...videoInfo(slug, item.embed),
  });
  // The local Spectrograms file has no verified first publication date.
  if (item.video) work.encoding = { '@type': 'MediaObject', contentUrl: home + item.video, encodingFormat: 'video/mp4' };
  return work;
}

function graph(page) {
  const { section, slug, name, title, item, description, image } = page;
  const url = absolute(slug);
  const node = {
    '@type': 'WebPage', '@id': url + '#page', name: title, url, description, inLanguage: 'en',
    isPartOf: website, publisher: paul,
    primaryImageOfPage: { '@type': 'ImageObject', url: image.url, width: image.width, height: image.height, caption: image.alt },
  };
  const nodes = [site, person, node];
  if (slug) {
    const crumbs = ['', ...(slug === section || !collections[section] ? [] : [section]), slug];
    node.breadcrumb = ref(url + '#breadcrumbs');
    nodes.push({ '@type': 'BreadcrumbList', ...node.breadcrumb,
      itemListElement: crumbs.map((key, i) => ({ '@type': 'ListItem', position: i + 1,
        name: names[key] || name, item: absolute(key) })) });
  }
  if (item) {
    const work = projectSchema(page);
    if (item.tags?.includes('Photography')) node['@type'] = 'ImageGallery';
    node.mainEntity = ref(work['@id']);
    nodes.push(work);
  } else if (slug === 'about') {
    node['@type'] = 'ProfilePage';
    node.mainEntity = paul;
  } else if (slug === 'reel') {
    node.mainEntity = { '@type': 'VideoObject', name: title, description, creator: paul,
      thumbnailUrl: image.url, ...videoInfo('reel', about.links.find(x => x.label === 'Director Reel').href) };
  } else if (collections[slug]) {
    node['@type'] = 'CollectionPage';
    node.mainEntity = { '@type': 'ItemList', name, numberOfItems: collections[slug].length,
      itemListElement: collections[slug].map((entry, index) => ({ '@type': 'ListItem',
        position: index + 1, name: entry.title, url: absolute(entry._slug) })) };
  } else node.about = paul;
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replaceAll('<', '\\u003c');
}

const link = (url, text) => `<a href="${escape(url)}">${escape(text)}</a>`;
function content(page, route) {
  const { section, slug, name, description, image, item } = page;
  const groupList = entries => '<ul>\n' + entries.map(entry => {
    const target = entry._slug ? route(entry._slug) : entry.link;
    return `<li>${link(target, entry.title)}${entry.sub ? ' · ' + escape(entry.sub) : ''}</li>`;
  }).join('\n') + '\n</ul>';
  const photo = `<img src="${escape(image.url)}" alt="${escape(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy">`;
  if (item) {
    const medium = kind(item, section);
    const credit = item.sub?.toLowerCase().startsWith(medium.toLowerCase())
      ? [item.sub] : [medium, item.sub].filter(Boolean);
    let body = `<p>${link(route(section), names[section])} · ${escape(credit.join(' · '))}</p>\n`;
    if (section === 'writing') {
      if (item.image) body += photo;
      body += item.bodyType === 'poetry' ? `<pre>${escape(item.body)}</pre>` :
        item.body.replace(/href="\/([\w-]+)\/?(#[^"]+)?"/g,
          (_, target, hash) => `href="${route(target)}${hash || ''}"`);
      return body;
    }
    body += `<p>${escape(description)}</p>\n${photo}`;
    if (item.link?.startsWith('https://')) body += `<p>${link(item.link, item.linkLabel || 'Open website')}</p>`;
    if (item.embed) body += `<p>${link(videoInfo(slug, item.embed).embedUrl, 'Watch ' + name)}</p>`;
    if (item.video) body += `<p>${link(home + item.video, 'Play ' + name)}</p>`;
    if (gallery(item).length) body += '<ul>' + gallery(item).map((file, i) =>
      `<li>${link(imageUrl(file), name + ', photo ' + (i + 1))}</li>`).join('') + '</ul>';
    return body;
  }
  let body = `<p>${escape(description)}</p>`;
  if (slug === 'about') {
    const { contact, management, links, resume } = about;
    return `<img src="/preview/paul-polaroid.jpg" alt="${escape(image.alt)}" width="402" height="488">
    <p>${escape(person.description)}</p><p>${link('mailto:' + contact, contact)}</p>
    <h2>Representation</h2><p>${escape(management.name)} · ${escape(management.company)} · ${escape(management.phone)}</p>
    <p>${[link('/' + resume, 'Résumé'), ...links.map(x => link(x.href, x.label))].join(' · ')}</p>`;
  }
  if (slug === 'reel') return body + link('/reel.mp4', 'Watch director reel');
  if (slug === 'guestbook') return body + '<p>Enable JavaScript to read or sign the guestbook.</p>';
  if (slug === 'writing') {
    for (const group of catalog.writing.items) {
      body += `\n<h2>${escape(group.title)}</h2>`;
      if (group._slug === 'product-writing') body += '<p>A small sample of articles I wrote for YouTube Help. Google publishes these articles without individual bylines.</p>';
      body += groupList(group.children);
    }
  } else if (collections[slug]) body += groupList(collections[slug]);
  else {
    const selected = ['fallout', 'rightwhereyouwantme', 'alchemical', 'vellum-find-time-for-you',
      'creative-liberties', 'vellum-product-launch', 'disposal', 'o-superman', 'vellum-campaign-shoot'];
    body += `<h2>Selected films and photography</h2>${groupList(selected.map(id => film.find(x => x._slug === id)))}`;
  }
  return body;
}

function render(page, preview) {
  const { slug, title, item, section, description, image } = page;
  const prefix = preview ? '/preview' : '';
  const route = key => prefix + href(key);
  const url = domain + route(slug);
  const shareDescription = slug ? description : 'paul’s place';
  const isWriting = item && section === 'writing';
  const type = isWriting ? 'article' : item?.embed || slug === 'reel' ? 'video.other' : 'website';
  const attributes = {
    'og:title': title, 'og:description': shareDescription, 'og:site_name': 'Paul Hanna',
    'og:locale': 'en_US', 'og:type': type, 'og:url': url, 'og:image': image.url,
    'og:image:type': image.mime, 'og:image:width': image.width, 'og:image:height': image.height,
    'og:image:alt': image.alt,
    ...(isWriting ? { 'article:author': absolute('about'), 'article:section': item.group } : {}),
    ...(item?.date ? { 'article:published_time': item.date } : {}),
  };
  const twitter = { card: 'summary_large_image', title, description: shareDescription,
    image: image.url, 'image:alt': image.alt };
  const navigation = ['film','multimedia','writing','reel','about','guestbook'].filter(k => k !== slug)
    .map(key => link(route(key), names[key])).join(' · ');
  const fallback = `<main><article class="plainPage">
    <h1>${escape(slug ? page.name : title)}</h1>
    ${content(page, route)}
    <nav aria-label="More from Paul Hanna">${navigation}</nav>
  </article></main>`;
  const body = shell.replace('href="#film" class="signature"', `href="${route('')}" class="signature"`)
    .replace('href="#film"', `href="${route('film')}"`)
    .replace('href="#art"', `href="${route('multimedia')}"`)
    .replace('href="#writing"', `href="${route('writing')}"`)
    .replace('<button data-about>About</button>', `<a href="${route('about')}" data-about>About</a>`)
    .replace('<button data-reel>Reel</button>', `<a href="${route('reel')}" data-reel>Reel</a>`)
    .replace('<main></main>', () => fallback);
  return `<!doctype html>
<html lang="en" data-live data-extras${preview ? ' data-site-root="/preview"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="/preview/">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="author" content="Paul Hanna">
<meta name="theme-color" content="#F8F7F4">
<meta name="robots" content="${preview ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'}">
<link rel="canonical" href="${absolute(slug)}">
<link rel="alternate" type="application/rss+xml" title="Paul Hanna — Journal" href="${home}feed.xml">
<link rel="icon" href="/frog_favicon.gif" type="image/gif">
${Object.entries(attributes).map(([k,v]) => `<meta property="${k}" content="${escape(v)}">`).join('\n')}
${Object.entries(twitter).map(([k,v]) => `<meta name="twitter:${k}" content="${escape(v)}">`).join('\n')}
<script type="application/ld+json">${graph(page)}</script>
${preview ? '' : `<script async src="https://www.googletagmanager.com/gtag/js?id=G-RD0WKDV1GD"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-RD0WKDV1GD');</script>`}
${assets}
<style>
.plainPage { padding: 2rem 5%; max-width: 50rem; margin: auto; line-height: 1.5; overflow-wrap: anywhere }
.plainPage :is(nav, h1, h2, p, ul, pre) { margin-block: 1em }
.plainPage img { max-width: 100%; height: auto }
.plainPage a { text-decoration: underline }
.plainPage pre { white-space: pre-wrap; font: inherit }
@media (scripting:none) { #mast button { display:none } }
</style>
</head>
<body>
${body}
</body>
</html>
`;
}

function feed() {
  const entries = writing.filter(item => item.date).sort((a, b) => b.date.localeCompare(a.date));
  // Keep the original GUIDs. Existing subscribers should not see duplicate posts.
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Paul Hanna — Journal</title>
<link>${absolute('writing')}</link>
<description>Journal entries by Paul Hanna — director, writer, artist.</description>
<language>en-us</language>
<atom:link href="${home}feed.xml" rel="self" type="application/rss+xml"/>
${entries.map(entry => `<item>
<title>${escape(entry.title)}</title>
<link>${absolute(entry._slug)}</link>
<guid>${home}${entry._slug}</guid>
<pubDate>${new Date(entry.date + 'T12:00:00Z').toUTCString()}</pubDate>
<description>${escape(describe(entry._slug, entry, 'writing'))}</description>
</item>`).join('\n')}
</channel>
</rss>
`;
}
// Only describe media actually shown with the work. Shared section graphics
// belong in link previews, not as photographs of individual stories or poems.
function sitemapEntry(page) {
  const {slug, item, image, title, description} = page;
  const lines = ['  <url>', '    <loc>' + absolute(slug) + '</loc>'];
  const pictures = new Set([projectPoster(item), ...gallery(item)].filter(Boolean));
  if (slug === 'about') pictures.add('preview/paul-polaroid.jpg');
  for (const file of pictures) {
    if (!fs.existsSync(path.join(__dirname, file))) throw Error('Missing gallery image: ' + file);
    lines.push('    <image:image><image:loc>' + escape(imageUrl(file)) + '</image:loc></image:image>');
  }
  if (item?.embed || slug === 'reel' || item?.video) {
    const video = item?.video ? {contentUrl: home + item.video} :
      videoInfo(slug, item?.embed || about.links.find(x => x.label === 'Director Reel').href);
    const fields = { thumbnail_loc: image.url, title, description,
      content_loc: video.contentUrl, player_loc: video.embedUrl, duration: videos[slug]?.seconds,
      publication_date: video.uploadDate };
    lines.push('    <video:video>');
    for (const [field, value] of Object.entries(fields)) {
      if (value) lines.push(`      <video:${field}>${escape(value)}</video:${field}>`);
    }
    lines.push('    </video:video>');
  }
  lines.push('  </url>');
  return lines.join('\n');
}

async function build() {
  const pages = Object.entries(names).map(([slug, name]) => ({ slug, section: slug, name, title: titles[slug] }));
  for (const [section, entries] of Object.entries(collections)) {
    for (const item of entries) {
      const name = item.title;
      const detail = section === 'writing' ? kind(item, section) :
        item.tags?.includes('Music Video') ? item.sub.split(' · ')[0] : '';
      const label = section === 'multimedia' && item.year ? `${name} (${item.year})` : name;
      const title = [label, detail, 'Paul Hanna'].filter(Boolean).join(' — ');
      pages.push({ slug: item._slug, name, section, item, title });
    }
  }
  const release = process.argv.includes('--release');
  const paths = new Map();
  const seen = new Set();
  for (const page of pages) {
    const {slug, section, item} = page;
    if ((slug !== '' && (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug))) || seen.has(slug))
      throw Error('Invalid or duplicate route: ' + slug);
    seen.add(slug);
    page.image = await getImage(section, item);
    page.description = describe(slug, item, section);
    if (slug) paths.set('preview/' + slug + '/index.html', render(page, true));
    if (release) paths.set(slug ? slug + '/index.html' : 'index.html', render(page, false));
  }
  if (release) {
    paths.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
 xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
 xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${pages.map(sitemapEntry).join('\n')}
</urlset>
`);
    paths.set('feed.xml', feed());
  }
  for (const field of ['title', 'description']) {
    if (new Set(pages.map(page => page[field])).size !== pages.length) {
      throw Error('Each page needs a distinct ' + field);
    }
  }
  for (const [file, source] of paths) {
    const dest = path.join(__dirname, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, source);
  }
  console.log(`Built ${pages.length - 1} direct preview links${release ? ' and ' + pages.length + ' public pages, sitemap and RSS.' : '. Public pages unchanged.'}`);
}
build().catch(error => { console.error(error); process.exitCode = 1; });
