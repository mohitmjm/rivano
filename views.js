import { areaUnits, categories, categoryKind, categorySlug, categoryTabs, toSqft, unitPrice } from './listings.js';
import { activeDistricts, advantages, defaultLocations, emailDefinitions, detailFields, glossary, homeSections, regions, resources, services, statDefinitions } from './site-data.js';

// Changes on every deploy so browsers fetch fresh CSS and JS.
const assetVersion = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || String(Date.now())).slice(0, 12);

export const escape = (value = '') => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export const price = amount => !amount ? 'Price on request' : amount >= 10000000
  ? '₹' + (amount / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Cr'
  : amount >= 100000 ? '₹' + (amount / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Lakh'
    : '₹' + Math.round(amount).toLocaleString('en-IN');

export const slugify = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const propertyRef = item => item.ref || (item.sample ? 'SAMPLE' : 'RR-' + String(item.id).replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase());
const lines = value => String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
const digits = value => String(value || '').replace(/\D/g, '');

/* ---------- Settings ---------- */

const pipeRows = value => Array.isArray(value) ? value : lines(value).map(line => line.split('|').map(part => part.trim()));

export function siteSettings(raw = {}) {
  const s = { ...raw };
  s.services = services.map(item => ({ ...item, on: raw.services?.[item.key]?.on ?? item.on, text: raw.services?.[item.key]?.text || item.text }));
  s.stats = Object.fromEntries(statDefinitions.map(([key, , auto]) => [key, { mode: raw.stats?.[key]?.mode || (auto ? 'auto' : 'hidden'), value: raw.stats?.[key]?.value || '' }]));
  s.sections = homeSections.map(([key, label], index) => ({ key, label, on: raw.sections?.[key]?.on ?? true, order: Number(raw.sections?.[key]?.order ?? (index + 1) * 10) }))
    .sort((a, b) => a.order - b.order);
  s.locations = (raw.locations ? pipeRows(raw.locations) : defaultLocations.map(name => [name]))
    .map(([name, image = '', text = '']) => ({ name, slug: slugify(name), image, text })).filter(item => item.name && item.slug);
  s.extraLinks = pipeRows(raw.extraLinks).map(([title, url, text = '']) => ({ title, url, text })).filter(item => item.title && /^https:\/\//.test(item.url));
  s.videos = pipeRows(raw.videos).map(([title, url]) => ({ title, url })).filter(item => item.title && /^https:\/\//.test(item.url));
  s.socials = [['Instagram', raw.instagram], ['YouTube', raw.youtube], ['Facebook', raw.facebook], ['Social profile', raw.social]]
    .filter(([, url]) => /^https:\/\//.test(url || ''));
  s.whatsapp = /^\d{8,15}$/.test(raw.whatsapp || '') ? raw.whatsapp : '';
  s.phone = raw.phone || '';
  const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '') ? value : '';
  s.emails = Object.fromEntries(emailDefinitions.map(([key, , fallback]) => [key, validEmail(key === 'contact' ? raw.contact : raw.emails?.[key]) || fallback]));
  s.email = s.emails.contact;
  return s;
}

/* ---------- Layout ---------- */

function brand(location, settings) {
  return `<a class="brand brand--${location}" href="/" aria-label="Rivano Realty home"><img src="${escape(settings.logo || '/images/rivano-logo.webp')}" alt="" width="420" height="232"></a>`;
}

function menu(label, items, className = '') {
  return `<details class="menu ${className}"><summary>${label}<span class="caret" aria-hidden="true"></span></summary><div class="menu-panel">${items.map(([title, href, note]) =>
    `<a href="${escape(href)}"${/^https:/.test(href) ? ' rel="noopener" target="_blank"' : ''}>${escape(title)}${note ? `<small>${escape(note)}</small>` : ''}</a>`).join('')}</div></details>`;
}

function navigation(s) {
  const propertyItems = [['All properties', '/buy'], ...categories.map(category => [category, '/category/' + categorySlug(category)])];
  const serviceItems = s.services.filter(item => item.on).map(item => [item.title, item.href]);
  const linkItems = [...resources.slice(0, 6).map(item => [item.title, item.url]), ['All property resources', '/resources']];
  return { propertyItems, serviceItems, linkItems };
}

export function layout(title, body, settings = {}, meta = {}) {
  const s = settings.services && Array.isArray(settings.services) ? settings : siteSettings(settings);
  const { propertyItems, serviceItems, linkItems } = navigation(s);
  const origin = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.RIVANO_PUBLIC_URL || '') ? process.env.RIVANO_PUBLIC_URL : '';
  const description = meta.description || 'Homes, plots, farmhouses, agricultural land and commercial property with Rivano Realty.';
  const image = meta.image ? (meta.image.startsWith('/') ? origin + meta.image : meta.image) : origin + '/images/hero.jpg';
  const call = s.phone ? `tel:${escape(s.phone.replace(/[^\d+]/g, ''))}` : '/contact';
  return `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${escape(title)} | Rivano Realty</title><meta name="description" content="${escape(description)}">
${origin && meta.path ? `<link rel="canonical" href="${escape(origin + meta.path)}">` : ''}
<meta property="og:site_name" content="Rivano Realty"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="${meta.type || 'website'}">${image.startsWith('http') ? `<meta property="og:image" content="${escape(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="#183D32"><link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css?v=${assetVersion}"><link rel="icon" type="image/png" href="/images/rivano-icon.png">
${meta.jsonld ? `<script type="application/ld+json">${JSON.stringify(meta.jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/site.js?v=${assetVersion}" defer></script><script src="/language.js?v=${assetVersion}" defer></script>${meta.chat === false ? '' : `<script src="/chat.js?v=${assetVersion}" defer></script>`}</head>
<body class="${meta.bodyClass || ''}"><a class="skip" href="#main">Skip to content</a>
${s.banner ? `<p class="site-banner">${escape(s.banner)}</p>` : ''}
<header class="header"><div class="wrap nav">${brand('header', s)}
<nav class="desktop-nav" aria-label="Main"><a href="/">Home</a>${menu('Properties', propertyItems)}${serviceItems.length ? menu('Services', serviceItems) : ''}${menu('Important Links', linkItems)}<a href="/locations">Locations</a><a href="/about">About Us</a><a href="/contact">Contact Us</a></nav>
<div class="nav-end">${menu('Partner Login', [['Broker login', '/broker/login', 'Assigned leads & site visits'], ['Vendor login', '/vendor/login', 'Your listings & enquiries']], 'menu--right partner')}<a class="button nav-action" href="/sell">${icon('plus')}List Your Property</a>
<details class="menu menu--right language-menu" hidden>
  <summary aria-label="Change language">${icon('globe')}<span class="language-label" lang="en">Language</span><span class="caret" aria-hidden="true"></span></summary>
  <div class="menu-panel language-options" role="group" aria-label="Choose language">
    <button type="button" lang="en" data-language="en" aria-pressed="true">English</button>
    <button type="button" lang="hi" data-language="hi" aria-pressed="false">हिन्दी</button>
    <button type="button" lang="mr" data-language="mr" aria-pressed="false">मराठी</button>
    <button type="button" lang="hi-Latn" data-language="hi-Latn" aria-pressed="false">Hinglish</button>
  </div>
</details>
<details class="mobile-menu"><summary aria-label="Open menu"><span></span><span></span><span></span></summary><div class="mobile-panel">
<a href="/">Home</a><details><summary>Properties</summary>${propertyItems.map(([t, h]) => `<a href="${h}">${escape(t)}</a>`).join('')}</details>
${serviceItems.length ? `<details><summary>Services</summary>${serviceItems.map(([t, h]) => `<a href="${h}">${escape(t)}</a>`).join('')}</details>` : ''}
<a href="/resources">Important Links</a><a href="/locations">Locations</a><a href="/about">About Us</a><a href="/contact">Contact Us</a>
<div class="mobile-partners"><a href="/broker/login">Broker login</a><a href="/vendor/login">Vendor login</a></div>
<a class="button" href="/sell">List Your Property</a></div></details></div></div></header>
<main id="main">${body}</main>
${footer(s)}
${meta.bodyClass?.includes('has-actionbar') ? '' : `<nav class="phone-nav" aria-label="Quick links"><a href="/">${icon('home')}<span>Home</span></a><a href="/buy">${icon('search')}<span>Buy</span></a><a href="/sell">${icon('key')}<span>Sell</span></a><a href="${call}">${icon(s.phone ? 'phone' : 'mail')}<span>${s.phone ? 'Call' : 'Contact'}</span></a></nav>`}
${meta.chat === false ? '' : chatWidget()}
</body></html>`;
}

function chatWidget() {
  return `<aside class="property-chat" data-chat aria-label="Property assistant" hidden>
<button type="button" class="chat-launch" aria-controls="property-chat-panel" aria-haspopup="dialog">${icon('chat')}<span data-chat-label></span></button>
<dialog class="chat-panel" id="property-chat-panel" aria-labelledby="property-chat-title">
  <header class="chat-header"><h2 id="property-chat-title"></h2><button type="button" data-chat-close>${icon('close')}</button></header>
  <div class="chat-log" role="log" aria-live="polite" aria-relevant="additions" tabindex="0"></div>
  <div class="chat-topics"></div>
  <form class="chat-form"><input name="question" maxlength="300" autocomplete="off" required><button type="submit" class="button"></button></form>
</dialog></aside>`;
}

function footer(s) {
  const locations = s.locations.slice(0, 6);
  return `<footer class="site-footer"><div class="wrap footer-grid">
<div class="footer-brand">${brand('footer', s)}<p>${escape(s.footer || 'Rivano Realty helps families and investors discover, buy and sell homes, plots, farmhouses and land.')}</p>
${s.socials.length ? `<div class="socials">${s.socials.map(([name, url]) => `<a href="${escape(url)}" rel="noopener" target="_blank">${escape(name)}</a>`).join('')}</div>` : ''}</div>
<div><h2>Properties</h2>${categories.map(category => `<a href="/category/${categorySlug(category)}">${escape(category)}</a>`).join('')}</div>
<div><h2>Services</h2>${s.services.filter(item => item.on).map(item => `<a href="${item.href}">${escape(item.title)}</a>`).join('')}<a href="/review">Share your experience</a></div>
<div><h2>Resources</h2>${resources.slice(0, 5).map(item => `<a href="${item.url}" rel="noopener" target="_blank">${escape(item.title)}</a>`).join('')}<a href="/resources">All resources</a>
${locations.length ? `<h2 class="footer-sub">Locations</h2>${locations.map(item => `<a href="/location/${item.slug}">${escape(item.name)}</a>`).join('')}` : ''}</div>
<div><h2>Contact</h2>${s.phone ? `<a href="tel:${escape(s.phone.replace(/[^\d+]/g, ''))}">${escape(s.phone)}</a>` : ''}<a href="mailto:${escape(s.email)}">${escape(s.email)}</a>
<a href="mailto:${escape(s.emails.sales)}"><small class="footer-label">Buying</small>${escape(s.emails.sales)}</a><a href="mailto:${escape(s.emails.listings)}"><small class="footer-label">Selling</small>${escape(s.emails.listings)}</a>
${s.whatsapp ? `<a href="https://wa.me/${s.whatsapp}" rel="noopener" target="_blank">WhatsApp</a>` : ''}${s.address ? `<p class="preserve-lines">${escape(s.address)}</p>` : ''}
<h2 class="footer-sub">Partners</h2><a href="/broker/login">Broker login</a><a href="/vendor/login">Vendor login</a><a href="mailto:${escape(s.emails.partners)}">${escape(s.emails.partners)}</a></div>
</div><div class="wrap footer-legal"><p>© ${new Date().getFullYear()} Rivano Realty.${s.disclosures ? ' ' + escape(s.disclosures) : ''}</p><div><a href="mailto:${escape(s.emails.support)}?subject=${encodeURIComponent('Website issue on rivanorealty.in')}">Report a website issue</a><a href="/privacy">Privacy policy</a><a href="/terms">Terms &amp; conditions</a><a href="/sitemap.xml">Sitemap</a></div></div></footer>`;
}

/* ---------- Shared pieces ---------- */

export const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${({
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4.5 4.5"/>',
  sliders: '<path d="M4 7h6m4 0h6M4 17h10m4 0h2M10 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm4 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  previous: '<path d="m15 6-6 6 6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  board: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16m-9 0v10"/>',
  chart: '<path d="M4 4v16h16M8 16v-4m4 4V8m4 8v-6"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  home: '<path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-4 4 3 3"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', bank: '<path d="M3 9 12 4l9 5M5 10v8m4.7-8v8m4.6-8v8M19 10v8M3 20h18"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9c0 3 3 6 6 6"/>', arrow: '<path d="M7 17 17 7M9 7h8v8"/>', check: '<path d="m5 12 4.5 4.5L19 7"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  rupee: '<path d="M6 4h12M6 9h12M9 4c6 0 6 10 0 10H7l8 7"/>',
  partners: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M14 14.6c.8-.4 1.6-.6 2.5-.6 2.8 0 5 2 5 5"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  bug: '<rect x="7.5" y="8" width="9" height="12" rx="4.5"/><path d="M12 8v12M9 8.5 7.5 5M15 8.5 16.5 5M7.5 12H3.5M20.5 12h-4M7.5 16.5l-3.5 2M16.5 16.5l3.5 2"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 8 7.5 9 4.3-1 7.5-4.5 7.5-9V6z"/><path d="m9 12 2 2 4-4"/>', expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
}[name] || '')}</svg>`;

function photos(item) {
  const list = [];
  if (item.photo) list.push(item.photo);
  for (const file of item.media || []) if (file.type?.startsWith('image/') && !file.private) list.push('/media/' + item.id + '/' + encodeURIComponent(file.id));
  if (!list.length && item.image) list.push('/images/' + item.image + '.jpg');
  return list;
}

function waLink(s, text) {
  return s.whatsapp ? `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}` : '';
}

const place = item => [item.village || item.locality, item.taluka, item.district].filter(Boolean).join(', ') || item.location || '';
const areaLabel = item => item.areaValue && item.areaUnit ? Number(item.areaValue).toLocaleString('en-IN') + ' ' + item.areaUnit : item.area || '';
const unitLabel = item => { const unit = unitPrice(item); return unit ? price(unit.amount) + ' / ' + unit.unit : ''; };

function cards(items, s, empty = true) {
  if (!items.length) return empty ? emptyState(s) : '';
  return `<div class="cards">${items.map(item => card(item, s)).join('')}</div>`;
}

function card(item, s) {
  const cover = photos(item)[0];
  const wa = waLink(s, `Hello Rivano Realty, I’m interested in ${item.name} (${propertyRef(item)}) in ${place(item)}.`);
  return `<article class="card" data-category="${escape(item.category)}">
<a href="/property/${escape(item.id)}" class="card-photo" tabindex="-1" aria-hidden="true">${cover ? `<img src="${escape(cover)}" alt="" loading="lazy" decoding="async" width="768" height="540">` : '<span class="card-photo-empty"></span>'}
<span class="badges"><span class="badge">${escape(item.category)}</span>${item.featured && !item.sample ? '<span class="badge badge--gold">Featured</span>' : ''}${item.sample ? '<span class="badge badge--muted">Sample</span>' : ''}</span></a>
<div class="card-content"><p class="card-meta"><span>${escape(propertyRef(item))}</span>${item.verified ? `<span class="verified">${icon('check')}Verified</span>` : ''}</p>
<h3><a href="/property/${escape(item.id)}">${escape(item.name)}</a></h3><p class="location">${icon('pin')}${escape(place(item))}</p>
<dl class="card-facts"><div><dt>Area</dt><dd>${escape(areaLabel(item) || '—')}</dd></div>${unitLabel(item) ? `<div><dt>Rate</dt><dd>${unitLabel(item)}</dd></div>` : ''}</dl>
<div class="card-bottom"><strong class="card-price">${price(item.price)}</strong><span class="card-actions">${wa ? `<a class="icon-link" href="${escape(wa)}" rel="noopener" target="_blank" aria-label="WhatsApp enquiry about ${escape(item.name)}">${icon('wa')}</a>` : ''}<a class="text-link" href="/property/${escape(item.id)}">View details</a></span></div></div></article>`;
}

function emptyState(s, text = 'No properties match yet.', clear = true) {
  return `<div class="empty"><h3>${escape(text)}</h3><p>Tell us what you are looking for and our team will get in touch when a suitable property becomes available.</p>
<div class="actions"><a class="button" href="/#consult">Share your requirement</a>${s.whatsapp ? `<a class="button button--ghost" href="https://wa.me/${s.whatsapp}" rel="noopener" target="_blank">WhatsApp us</a>` : ''}${clear ? '<a class="text-link" href="/buy">Clear filters</a>' : ''}</div></div>`;
}

function sectionHead(eyebrow, title, text = '', action = '') {
  return `<div class="section-head"><div>${eyebrow ? `<p class="eyebrow">${escape(eyebrow)}</p>` : ''}<h2>${title}</h2>${text ? `<p class="lede">${escape(text)}</p>` : ''}</div>${action}</div>`;
}

function options(list, selected, any) {
  return (any !== undefined ? `<option value="">${escape(any)}</option>` : '') + list.map(value => {
    const [v, label] = Array.isArray(value) ? value : [value, value];
    return `<option value="${escape(v)}"${String(selected ?? '') === String(v) ? ' selected' : ''}>${escape(label)}</option>`;
  }).join('');
}

const budgets = [[500000, '₹5 Lakh'], [1000000, '₹10 Lakh'], [2000000, '₹20 Lakh'], [5000000, '₹50 Lakh'], [10000000, '₹1 Cr'], [20000000, '₹2 Cr'], [50000000, '₹5 Cr'], [100000000, '₹10 Cr']];

/* ---------- Search ---------- */

function locationSelects(q, prefix = '', required = false) {
  const state = q.get(prefix + 'state') || 'Maharashtra';
  const districts = Object.keys(regions[state] || {}).filter(d => activeDistricts.includes(d));
  const district = q.get(prefix + 'district') || '';
  const talukas = Object.entries(regions[state] || {}).filter(([d]) => activeDistricts.includes(d)).flatMap(([d, list]) => list.map(t => [d, t]));
  return `<label>State<select name="${prefix}state" data-state>${options(Object.keys(regions), state)}</select></label>
<label>District<select name="${prefix}district" data-district${required ? ' required' : ''}>${options(districts, district, 'Any district')}</select></label>
<label>Taluka<select name="${prefix}taluka" data-taluka><option value="">Any taluka</option>${talukas.map(([d, t]) =>
    `<option data-district="${escape(d)}" value="${escape(t)}"${q.get(prefix + 'taluka') === t ? ' selected' : ''}${district && d !== district ? ' hidden disabled' : ''}>${escape(t)}</option>`).join('')}</select></label>`;
}

function kindFilters(q, kind) {
  const group = (k, html) => `<div class="filter-group" data-kind="${k}"${kind === k ? '' : ' hidden'}>${html}</div>`;
  const sel = (name, label, list) => `<label>${label}<select name="${name}">${options(list, q.get(name), 'Any')}</select></label>`;
  const field = key => detailFields.find(f => f[0] === key);
  return group('agri', sel('irrigation', 'Irrigation', field('irrigation')[3]) + sel('roadAccess', 'Road access', field('roadAccess')[3]) + sel('electricity', 'Electricity', field('electricity')[3])) +
    group('flat', sel('bhk', 'BHK', field('bhk')[3]) + sel('furnishing', 'Furnishing', field('furnishing')[3]) + sel('parking', 'Parking', [['yes', 'Required']]) +
      `<label>Min carpet area (sq ft)<input name="carpet" type="number" min="0" inputmode="numeric" value="${escape(q.get('carpet') || '')}"></label>`) +
    group('plot', sel('landUse', 'Land-use status', field('landUse')[3]) + `<label>Dimensions<input name="dimensions" placeholder="e.g. 30 x 40" value="${escape(q.get('dimensions') || '')}"></label>`);
}

export function searchForm(q = new URLSearchParams(), villages = [], compact = false) {
  const category = q.get('category') || '';
  const kind = categoryKind[category] || '';
  return `<form class="search${compact ? ' search--compact' : ''}" action="/buy" data-search>
<div class="search-main">
<label>Property category<select name="category" data-category>${options(categories, category, 'All categories')}</select></label>
${locationSelects(q)}
<label>Village or locality<input name="village" list="village-list" placeholder="Any" value="${escape(q.get('village') || q.get('location') || '')}"><datalist id="village-list">${villages.map(v => `<option value="${escape(v)}">`).join('')}</datalist></label>
</div>
<details class="search-more"${['min', 'max', 'amin', 'amax', 'sort', 'irrigation', 'roadAccess', 'electricity', 'bhk', 'furnishing', 'parking', 'carpet', 'landUse', 'dimensions'].some(key => q.get(key)) || (!compact && categoryKind[category]) ? ' open' : ''}><summary>${icon('sliders')}Budget, area &amp; more filters</summary><div class="search-extra">
<label>Min budget<select name="min">${options(budgets, q.get('min'), 'No minimum')}</select></label>
<label>Max budget<select name="max">${options(budgets, q.get('max'), 'No maximum')}</select></label>
<label>Min area<input name="amin" type="number" min="0" step="any" inputmode="decimal" placeholder="Any" value="${escape(q.get('amin') || '')}"></label>
<label>Max area<input name="amax" type="number" min="0" step="any" inputmode="decimal" placeholder="Any" value="${escape(q.get('amax') || '')}"></label>
<label>Area unit<select name="unit">${options(['sq ft', 'acre', 'guntha', 'sq m'], q.get('unit') || (kind === 'agri' ? 'acre' : 'sq ft'))}</select></label>
<label>Sort by<select name="sort">${options([['', 'Recommended'], ['new', 'Newest'], ['price-low', 'Price: low to high'], ['price-high', 'Price: high to low']], q.get('sort') || '')}</select></label>
${kindFilters(q, kind)}</div></details>
<button class="button search-submit">${icon('search')}Search properties</button></form>`;
}

export function filterListings(items, q) {
  const text = (q.get('village') || q.get('location') || '').trim().toLowerCase();
  const category = q.get('category') || '';
  const min = Number(q.get('min') || 0);
  const max = Number(q.get('max') || Infinity);
  const unit = q.get('unit') || 'sq ft';
  const amin = q.get('amin') ? toSqft(q.get('amin'), unit) : 0;
  const amax = q.get('amax') ? toSqft(q.get('amax'), unit) : Infinity;
  const eq = (a, b) => !b || String(a || '').toLowerCase() === b.toLowerCase();
  const inc = (a, b) => !b || String(a || '').toLowerCase().includes(b.toLowerCase());
  const d = item => item.details || {};
  const results = items.filter(item => {
    const where = [item.location, item.village, item.locality, item.taluka, item.district].join(' ').toLowerCase();
    if (text && !where.includes(text)) return false;
    if (category && item.category !== category) return false;
    if (q.get('district') && !(eq(item.district, q.get('district')) || (!item.district && inc(item.location, q.get('district'))))) return false;
    if (q.get('taluka') && !(eq(item.taluka, q.get('taluka')) || (!item.taluka && inc(item.location, q.get('taluka'))))) return false;
    if (item.price && (item.price < min || item.price > max)) return false;
    if ((amin || amax !== Infinity)) {
      const size = toSqft(item.areaValue, item.areaUnit);
      if (!size || size < amin || size > amax) return false;
    }
    for (const key of ['irrigation', 'roadAccess', 'electricity', 'bhk', 'furnishing', 'landUse']) if (q.get(key) && !eq(d(item)[key], q.get(key))) return false;
    if (q.get('parking') && !d(item).parking) return false;
    if (q.get('carpet') && !(Number(d(item).carpetArea) >= Number(q.get('carpet')))) return false;
    if (q.get('dimensions') && !inc(d(item).dimensions, q.get('dimensions').replace(/\s+/g, ' '))) return false;
    return true;
  });
  const sort = q.get('sort');
  if (sort === 'price-low') results.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
  if (sort === 'price-high') results.sort((a, b) => (b.price || 0) - (a.price || 0));
  if (sort === 'new') results.sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  return results;
}

const villagesOf = items => [...new Set(items.flatMap(item => [item.village, item.locality]).filter(Boolean))].sort();

/* ---------- Home ---------- */

export function home(items, rawSettings = {}, reviews = [], listingsUnavailable = false, stats = {}) {
  const s = siteSettings(rawSettings);
  const real = items.filter(item => !item.sample);
  const featured = items.filter(item => item.featured).slice(0, 6);
  const latest = real.toSorted((a, b) => String(b.created).localeCompare(String(a.created))).slice(0, 9);
  const regionLabels = (s.regionLabels ? s.regionLabels.split(',') : s.locations.map(l => l.name)).map(x => x.trim()).filter(Boolean).slice(0, 6);
  const searchOn = s.sections.find(section => section.key === 'search')?.on;
  const hero = `<section class="hero">
<img class="hero-bg" src="${escape(s.hero || '/images/hero.jpg')}" alt="${escape(s.heroAlt || '')}" fetchpriority="high" width="1550" height="872">
<div class="wrap hero-inner">
<div class="hero-copy"><p class="eyebrow eyebrow--light">${escape(s.heroEyebrow || 'Rivano Realty' + (regionLabels.length ? ' · Vidarbha, Maharashtra' : ''))}</p>
<h1>${escape(s.headline || 'Your Vision. Your Property. Your Future.').replace(/\.\s+/g, '.<br>').replace(/<br>([^<]*)$/, '<br><em>$1</em>')}</h1>
<p class="lede">${escape(s.intro || 'Discover exceptional homes, plots, farmhouses and investment opportunities with Rivano Realty.')}</p>
<div class="hero-actions"><a class="button button--gold" href="/buy">Explore Properties</a><a class="button button--ghost-light" href="/sell">Sell Your Property</a><a class="quiet-link quiet-link--light" href="#consult">${icon('chat')}Speak to a Property Expert</a></div></div>
${regionLabels.length ? `<aside class="hero-regions" aria-label="Regions served"><span class="region-title">${icon('pin')}${escape(s.heroCaption || 'Serving')}</span>${regionLabels.map((l, i) => `<a href="/location/${slugify(l)}"><span>0${i + 1}</span>${escape(l)}</a>`).join('')}</aside>` : ''}
</div>
${searchOn ? `<div class="wrap hero-search" id="search">${searchForm(new URLSearchParams(), villagesOf(real), true)}</div>` : ''}
</section>
<div class="ticker" aria-hidden="true"><div class="ticker-track">${[0, 1].map(() => `<span>${[...categories, ...s.locations.map(l => l.name)].map(t => `<b>${escape(t)}</b>`).join('<i>✦</i>')}<i>✦</i></span>`).join('')}</div></div>`;

  const blocks = {
    stats: () => {
      const values = statDefinitions.map(([key, label]) => {
        const conf = s.stats[key];
        const value = conf.mode === 'manual' ? conf.value : conf.mode === 'auto' ? stats[key] : null;
        return value && Number(String(value).replace(/[^\d.]/g, '')) > 0 ? [label, String(value)] : null;
      }).filter(Boolean);
      return values.length ? `<section class="stats" aria-label="Rivano Realty in numbers"><div class="wrap stats-row">${values.map(([label, value]) => {
        const n = String(value).match(/^([\d,.]+)(.*)$/);
        return `<div class="stat"><strong${n ? ` data-count="${escape(n[1].replace(/,/g, ''))}" data-suffix="${escape(n[2])}"` : ''}>${escape(value)}</strong><span>${escape(label)}</span></div>`;
      }).join('')}</div></section>` : '';
    },
    search: () => '',
    categories: () => {
      // Sample photos (Unsplash licence) until Rivano's own photography is uploaded.
      const tiles = [['Villas', '/images/villa.jpg'], ['Flats & Apartments', '/images/apartment.jpg'], ['Farms & Agricultural Land', '/images/plot.jpg'],
        ['NA Plots', 'https://images.unsplash.com/photo-1669003152631-c953ac9f3ed3?auto=format&fit=crop&w=900&q=70'], ['Farmhouses', 'https://images.unsplash.com/photo-1626573173521-59d4d6defd11?auto=format&fit=crop&w=900&q=70'],
        ['Independent Houses', 'https://images.unsplash.com/photo-1722421492323-eaf9c401befe?auto=format&fit=crop&w=900&q=70'], ['Commercial Properties', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=70']];
      const count = category => real.filter(item => item.category === category).length;
      return `<section class="wrap section reveal">${sectionHead('Property types', 'Find your kind of place.', 'From city apartments to irrigated farmland — explore by what you are looking for.', '<a class="text-link" href="/buy">All properties ' + icon('arrow') + '</a>')}
<div class="bento">${tiles.map(([category, image], i) => `<a class="tile${image ? ' tile--photo' : ''} tile--${i + 1}" href="/category/${categorySlug(category)}">${image ? `<img src="${escape(image)}" alt="" loading="lazy" decoding="async">` : ''}
<span class="tile-body"><small>${count(category) ? count(category) + (count(category) === 1 ? ' listing' : ' listings') : 'Explore'}</small><strong>${escape(category)}</strong><span class="tile-arrow">${icon('arrow')}</span></span></a>`).join('')}</div></section>`;
    },
    sellcta: () => `<section class="sell-band reveal"><div class="wrap sell-grid"><figure class="sell-media"><img src="/images/villa.jpg" alt="" loading="lazy"><figcaption>${icon('check')}Every submission reviewed before listing</figcaption></figure>
<div><p class="eyebrow">For owners</p><h2>Your property deserves the right buyer.</h2><p class="lede">List your home, plot or farmland with Rivano Realty. We review it, present it beautifully and work with approved brokers to find serious buyers.</p>
<ol class="mini-steps"><li><span>1</span>Share details &amp; photos</li><li><span>2</span>We review &amp; publish</li><li><span>3</span>Meet interested buyers</li></ol>
<a class="button" href="/sell">List Your Property</a></div></div></section>`,
    services: () => {
      const list = s.services.filter(item => item.on);
      const icons = { buy: 'home', sell: 'key', consult: 'chat', docs: 'doc', loan: 'bank' };
      return list.length ? `<section class="section section--tint"><div class="wrap">${sectionHead('Services', 'Real Estate Solutions, Built Around You.')}
<div class="services">${list.map((item, i) => `<article class="service"><span class="service-no">${String(i + 1).padStart(2, '0')}</span>${icon(icons[item.key])}<h3>${escape(item.title)}</h3><p>${escape(item.text)}</p><a class="text-link" href="${item.href}">${escape(item.button)} ${icon('arrow')}</a></article>`).join('')}</div></div></section>` : '';
    },
    featured: () => listingsUnavailable ? `<section class="wrap section"><p role="status">Listings are temporarily unavailable. Please check back soon.</p></section>` :
      featured.length ? `<section class="wrap section">${sectionHead('Curated selection', 'Featured Properties', '', '<a class="text-link" href="/buy">View all properties ' + icon('arrow') + '</a>')}${cards(featured, s).replace('class="cards"', 'class="cards cards--feature"')}</section>` : '',
    latest: () => listingsUnavailable ? '' : `<section class="wrap section" data-tabs>${sectionHead('Just listed', 'Latest Properties')}
${latest.length ? `<div class="tabs" role="tablist" aria-label="Filter by category">${categoryTabs.map(([label, cats], i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-tab="${escape(cats.join('|'))}">${escape(label)}</button>`).join('')}</div>` : ''}
${latest.length ? cards(latest, s) : emptyState(s, 'New listings are on their way.', false)}<p class="tab-empty" hidden>No recent listings in this category. <a class="text-link" href="/buy">Browse all properties</a></p></section>`,
    advantage: () => `<section class="section section--dark"><div class="wrap advantage">${sectionHead('Why Rivano', 'The Rivano Advantage', 'How we work with every buyer, seller and partner.')}
<ol class="advantages">${(s.advantages ? pipeRows(s.advantages) : advantages).map(([title, text], i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><h3>${escape(title)}</h3><p>${escape(text || '')}</p></li>`).join('')}</ol></div></section>`,
    locations: () => s.locations.length ? `<section class="wrap section">${sectionHead('Regions', 'Explore Properties Near You', '', '<a class="text-link" href="/locations">All locations ' + icon('arrow') + '</a>')}${locationCards(s, real)}</section>` : '',
    videos: () => videoSection(s, real),
    reviews: () => reviewSection(reviews),
    resources: () => `<section class="wrap section">${sectionHead('Know before you buy', 'Important Property Resources', 'Official Maharashtra land-record and registration portals, with a short guide to the documents you will hear about.', '<a class="text-link" href="/resources">Read the guide ' + icon('arrow') + '</a>')}
<div class="resource-strip">${resources.slice(0, 6).map(item => `<a href="${item.url}" rel="noopener" target="_blank"><strong>${escape(item.title)}</strong><span>${escape(item.text)}</span></a>`).join('')}</div></section>`,
    consult: () => consultSection(s),
  };
  const body = hero + s.sections.filter(section => section.on).map(section => blocks[section.key]?.() || '').join('');
  return layout('Homes, plots, farmhouses & land', body, s, {
    path: '/', description: s.intro || 'Discover homes, plots, farmhouses, agricultural land and investment property with Rivano Realty.',
    jsonld: { '@context': 'https://schema.org', '@type': 'RealEstateAgent', name: 'Rivano Realty', email: s.email, ...(s.phone ? { telephone: s.phone } : {}),
      areaServed: s.locations.map(l => l.name), ...(process.env.RIVANO_PUBLIC_URL ? { url: process.env.RIVANO_PUBLIC_URL, logo: process.env.RIVANO_PUBLIC_URL + '/images/rivano-logo.webp' } : {}) },
  });
}

function locationCards(s, items) {
  const count = name => items.filter(item => [item.district, item.taluka, item.location].some(v => String(v || '').toLowerCase().includes(name.toLowerCase()))).length;
  return `<div class="locations">${s.locations.map(loc => {
    const n = count(loc.name);
    const image = loc.image || photos(items.find(item => String(item.district || item.location || '').toLowerCase().includes(loc.name.toLowerCase())) || {})[0];
    return `<a class="location-card${image ? '' : ' location-card--plain'}" href="/location/${loc.slug}">${image ? `<img src="${escape(image)}" alt="" loading="lazy">` : ''}
<span class="location-info"><strong>${escape(loc.name)}</strong><span>${n ? n + (n === 1 ? ' property' : ' properties') : 'Enquire for properties'}</span><span class="location-cta">Explore properties ${icon('arrow')}</span></span></a>`;
  }).join('')}</div>`;
}

function youtubeId(url) {
  return String(url).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)?.[1];
}

function videoTile({ title, url }) {
  const id = youtubeId(url);
  const kind = id ? 'YouTube' : /instagram\.com/.test(url) ? 'Instagram' : /drive\.google\.com/.test(url) ? 'Video' : 'Video';
  return `<a class="video" href="${escape(url)}" rel="noopener" target="_blank">${id ? `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy">` : '<span class="video-plain"></span>'}<span class="video-play">${icon('play')}</span><span class="video-title"><small>${kind}</small>${escape(title)}</span></a>`;
}

function videoSection(s, items) {
  const list = [...s.videos, ...items.filter(item => item.details?.videoUrl).slice(0, 4).map(item => ({ title: item.name + ' walkthrough', url: item.details.videoUrl }))].slice(0, 8);
  if (!list.length) return '';
  const insta = s.socials.find(([n]) => n === 'Instagram');
  return `<section class="wrap section">${sectionHead('Video tours', 'Explore Before You Visit.', 'Walkthroughs, drone footage and reels of properties we represent.', insta ? `<a class="text-link" href="${escape(insta[1])}" rel="noopener" target="_blank">Follow on Instagram ${icon('arrow')}</a>` : '')}
<div class="videos">${list.map(videoTile).join('')}</div></section>`;
}

function stars(n) {
  return `<span class="stars" role="img" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<span class="stars-off">${'★'.repeat(5 - n)}</span></span>`;
}

function reviewSection(reviews) {
  const initials = name => name.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase();
  return `<section class="section section--tint"><div class="wrap">${sectionHead('Client stories', 'Happy Customers. Lasting Relationships.', 'Every property journey has a story. Discover the experiences of people who trusted Rivano Realty.',
    '<a class="button button--ghost" href="/review">Share Your Experience</a>')}
${reviews.length ? `<div class="carousel" data-carousel><div class="carousel-track" tabindex="0" aria-label="Customer reviews">${reviews.map(r => `<figure class="testimonial">
<div class="testimonial-top">${stars(r.rating)}${r.verified ? `<span class="verified">${icon('check')}Verified customer</span>` : ''}</div>
<blockquote>${escape(r.message)}</blockquote><figcaption>${r.photo ? `<img class="avatar" src="${escape(r.photo)}" alt="" loading="lazy">` : `<span class="avatar">${escape(initials(r.name))}</span>`}
<span><strong>${escape(r.name)}</strong><small>${escape([r.city, r.role, r.category || r.service].filter(Boolean).join(' · '))}</small>${r.showDate !== false && r.date ? `<small>${escape(r.date)}</small>` : ''}</span></figcaption></figure>`).join('')}</div>
<div class="carousel-controls"><button type="button" class="round" data-prev aria-label="Previous reviews">${icon('previous')}</button><button type="button" class="round" data-next aria-label="Next reviews">${icon('next')}</button></div></div>`
    : '<p class="muted">Reviews from our customers will appear here once they have been shared and approved.</p>'}</div></section>`;
}

function consultSection(s, values = {}, error = '') {
  return `<section class="section consult" id="consult"><div class="wrap consult-grid">
<div><p class="eyebrow">Consultation</p><h2>Let’s Find the Right Property for You.</h2>
<p class="lede">Share your requirement and a Rivano Realty property advisor will contact you${s.freeConsult ? '. Initial consultations are free of charge' : ''}.</p>
<div class="contact-actions">${s.phone ? `<a class="button button--light" href="tel:${escape(s.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}Call ${escape(s.phone)}</a>` : ''}${s.whatsapp ? `<a class="button button--ghost-light" href="https://wa.me/${s.whatsapp}" rel="noopener" target="_blank">${icon('wa')}WhatsApp</a>` : ''}<a class="quiet-link" href="mailto:${escape(s.emails.sales)}">${escape(s.emails.sales)}</a></div></div>
<form class="entry consult-form" method="post" action="/consult">${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}${honeypot()}
<div class="grid-2"><label>Full name<input name="name" required maxlength="120" autocomplete="name" value="${escape(values.name)}"></label>
<label>Mobile number<input name="phone" type="tel" required maxlength="22" autocomplete="tel" inputmode="tel" value="${escape(values.phone)}"></label></div>
<label>Email <span class="optional">(optional)</span><input name="email" type="email" maxlength="254" autocomplete="email" value="${escape(values.email)}"></label>
<div class="grid-2"><label>I am interested in<select name="intent" required>${options([['Buy', 'Buying'], ['Sell', 'Selling'], ['Consultation', 'A consultation']], values.intent)}</select></label>
<label>Property category<select name="category">${options(categories, values.category, 'Any category')}</select></label></div>
<div class="grid-2"><label>Preferred district<select name="district">${options(activeDistricts, values.district, 'Any district')}</select></label>
<label>Preferred location<input name="location" maxlength="160" value="${escape(values.location)}"></label></div>
<label>Budget<select name="budget">${options(['Under ₹20 Lakh', '₹20 Lakh – ₹50 Lakh', '₹50 Lakh – ₹1 Cr', '₹1 Cr – ₹5 Cr', 'Above ₹5 Cr', 'Not decided'], values.budget, 'Select budget')}</select></label>
<label>Additional requirements<textarea name="message" rows="3" maxlength="2000">${escape(values.message)}</textarea></label>
<label class="check"><input type="checkbox" name="consent" required> I agree to be contacted by Rivano Realty about my enquiry. See our <a href="/privacy">privacy policy</a>.</label>
<button class="button">Request a call back</button></form></div></section>`;
}

export function consultPage(error, values = {}, settings = {}) {
  const s = siteSettings(settings);
  return layout('Request a consultation', consultSection(s, values, error), s, { path: '/consult' });
}

const honeypot = () => '<label class="hp" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>';

/* ---------- Listing pages ---------- */

export function browse(query, items, settings = {}, heading) {
  const s = siteSettings(settings);
  const results = filterListings(items, query);
  const category = query.get('category') || '';
  const intro = s.categories?.[categorySlug(category)];
  const title = heading?.title || (categories.includes(category) ? category : 'Properties for sale');
  return layout(title, `<section class="page-head"><div class="wrap"><p class="eyebrow">${escape(heading?.eyebrow || 'Properties')}</p><h1>${escape(title)}</h1>${intro || heading?.text ? `<p class="lede preserve-lines">${escape(heading?.text || intro)}</p>` : ''}</div></section>
<section class="wrap section section--tight">${searchForm(query, villagesOf(items))}<p class="results" role="status">${results.length} ${results.length === 1 ? 'property' : 'properties'} found</p>${cards(results, s)}</section>`, s,
  { path: heading?.path || (categories.includes(category) ? '/category/' + categorySlug(category) : '/buy'), description: (heading?.text || intro || `${title} with Rivano Realty — browse verified listings with price, area and location details.`).slice(0, 160) });
}

export function locationsPage(items, settings = {}) {
  const s = siteSettings(settings);
  return layout('Locations', `<section class="page-head"><div class="wrap"><p class="eyebrow">Regions we serve</p><h1>Explore Properties Near You</h1><p class="lede">Browse published listings by district and town.</p></div></section>
<section class="wrap section section--tight">${locationCards(s, items)}</section>`, s, { path: '/locations' });
}

export function locationPage(location, items, query, settings = {}) {
  query.delete('district');
  const q = new URLSearchParams(query);
  const district = Object.keys(regions.Maharashtra).find(d => d.toLowerCase() === location.name.toLowerCase());
  if (district) q.set('district', district); else if (!q.get('village')) q.set('village', location.name);
  return browse(q, items, settings, { eyebrow: 'Location', title: 'Properties in ' + location.name, path: '/location/' + location.slug,
    text: location.text || `Homes, plots, farmhouses and agricultural land for sale in and around ${location.name}.` });
}

/* ---------- Property detail ---------- */

function detailRows(pairs) {
  const shown = pairs.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');
  return shown.length ? `<dl class="facts">${shown.map(([k, v]) => `<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>` : '';
}

function block(id, title, html) {
  return html ? `<section class="detail-block" id="${id}"><h2>${title}</h2>${html}</section>` : '';
}

const listHtml = value => lines(value).length ? `<ul class="ticks">${lines(value).map(l => `<li>${icon('check')}${escape(l)}</li>`).join('')}</ul>` : '';

export function detail(item, error, values = {}, settings = {}, similar = []) {
  const s = siteSettings(settings);
  const d = item.details || {};
  const kind = categoryKind[item.category];
  const gallery = photos(item);
  const ref = propertyRef(item);
  const call = s.phone ? `tel:${s.phone.replace(/[^\d+]/g, '')}` : '';
  const wa = waLink(s, `Hello Rivano Realty, I’m interested in ${item.name} (${ref}).`);
  const specFields = detailFields.filter(([key, , kinds]) => key !== 'availability' && (kinds.includes('*') || kinds.includes(kind)));
  const kindTitle = { agri: 'Agricultural land details', farmhouse: 'Farmhouse details', flat: 'Apartment details', plot: 'Plot details', house: 'Home details', commercial: 'Property details' }[kind] || 'Specifications';
  const media = gallery.map((src, i) => ({ src, alt: `${item.name} — photo ${i + 1}` }));
  const videos = [['Video walkthrough', d.videoUrl], ['Drone footage', d.droneUrl]].filter(([, url]) => /^https:\/\//.test(url || ''));
  const mapUrl = /^https:\/\//.test(d.mapUrl || '') ? d.mapUrl : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place(item) + ', ' + (item.state || 'Maharashtra'));

  const galleryHtml = media.length ? `<div class="gallery" data-photos="${Math.min(5, media.length)}" data-gallery='${escape(JSON.stringify(media))}'>
${media.slice(0, 5).map((m, i) => `<button type="button" class="gallery-item${i === 0 ? ' gallery-item--main' : ''}" data-open="${i}" aria-label="Open photo ${i + 1} of ${media.length}"><img src="${escape(m.src)}" alt="${escape(m.alt)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></button>`).join('')}
<button type="button" class="button button--light gallery-all" data-open="0">${icon('expand')}View all ${media.length} photo${media.length === 1 ? '' : 's'}</button></div>` : '<div class="gallery gallery--empty"><p>Photographs available on request.</p></div>';

  const overview = detailRows([['Property ID', ref], ['Category', item.category], ['District', item.district], ['Taluka', item.taluka], ['Village / locality', item.village || item.locality || (!item.district ? item.location : '')],
    ['Total area', areaLabel(item)], ['Asking price', price(item.price)], ['Price per unit', unitLabel(item)], ['Availability', d.availability || (item.status === 'Sold' ? 'Sold' : 'Available')],
    ['Verification', item.verified ? 'Verified by Rivano Realty' : ''], ['RERA', item.rera]]);
  const body = `
<section class="wrap detail-top"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/buy">Properties</a><span>/</span><a href="/category/${categorySlug(item.category)}">${escape(item.category)}</a></nav>
<div class="detail-title"><div><p class="eyebrow">${item.sample ? 'Sample listing · ' : ''}${escape(item.category)} · ${escape(ref)}</p><h1>${escape(item.name)}</h1><p class="location">${icon('pin')}${escape(place(item))}</p></div>
<div class="title-badges">${item.verified ? `<span class="verified">${icon('check')}Verified</span>` : ''}${item.featured && !item.sample ? '<span class="badge badge--gold">Featured</span>' : ''}</div></div>
${galleryHtml}</section>
<div class="wrap detail-layout"><div class="detail-main">
${block('overview', 'Overview', overview)}
${block('about', 'About the property', item.description ? `<p class="preserve-lines">${escape(item.description)}</p>${item.specs ? `<p class="muted">${escape(item.specs)}</p>` : ''}` : '')}
${block('highlights', 'Property highlights', listHtml(d.highlights))}
${block('specs', kindTitle, detailRows(specFields.map(([key, label]) => [label, d[key]])))}
${block('investment', 'Investment details', d.investment ? `<p class="preserve-lines">${escape(d.investment)}</p>` : '')}
${block('connectivity', 'Distances &amp; connectivity', listHtml(d.connectivity))}
${block('uses', 'Suitable uses', listHtml(d.uses))}
${block('location', 'Location', `<p>${escape(place(item))}${item.state ? ', ' + escape(item.state) : ''}</p><a class="button button--ghost" href="${escape(mapUrl)}" rel="noopener" target="_blank">${icon('pin')}Open in Google Maps</a>`)}
${block('videos', 'Video walkthrough', videos.length ? `<div class="videos videos--detail">${videos.map(([title, url]) => videoTile({ title, url })).join('')}</div>` : '')}
<section class="detail-block" id="enquire"><h2>Enquire about this property</h2>
${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}
<div class="enquiry-forms">${leadForm('/enquire', item, values, 'Request information', 'Send enquiry')}
${!item.sample ? leadForm('/visit', item, values, 'Schedule a site visit', 'Request visit',
    `<div class="grid-2"><label>Preferred date &amp; time (IST)<input name="visit" type="datetime-local" required value="${escape(values.visit)}"></label>
<label>Visit type<select name="visitType">${options(['In person', 'Virtual (video call)'], values.visitType)}</select></label></div>`, 'visit') : ''}</div></section>
</div>
<aside class="detail-aside"><div class="sticky-card"><p class="eyebrow">Asking price</p><p class="aside-price">${price(item.price)}</p>${unitLabel(item) ? `<p class="muted">${unitLabel(item)}</p>` : ''}
<dl class="aside-facts"><div><dt>Area</dt><dd>${escape(areaLabel(item) || '—')}</dd></div><div><dt>ID</dt><dd>${escape(ref)}</dd></div></dl>
<a class="button" href="#enquire">Request Information</a>${!item.sample ? '<a class="button button--ghost" href="#visit">Schedule Site Visit</a>' : ''}
<div class="aside-row">${call ? `<a class="button button--quiet" href="${escape(call)}">${icon('phone')}Call now</a>` : ''}${wa ? `<a class="button button--quiet" href="${escape(wa)}" rel="noopener" target="_blank">${icon('wa')}WhatsApp</a>` : ''}</div><a class="aside-mail" href="mailto:${escape(s.emails.sales)}?subject=${encodeURIComponent(item.name + ' (' + ref + ')')}">${icon('chat')}Email ${escape(s.emails.sales)}</a></div></aside></div>
${similar.length ? `<section class="wrap section">${sectionHead('You may also like', 'Similar properties')}${cards(similar, s, false)}</section>` : ''}
<div class="action-bar"><div><strong>${price(item.price)}</strong><small>${escape(areaLabel(item))}</small></div>${call ? `<a class="round" href="${escape(call)}" aria-label="Call now">${icon('phone')}</a>` : ''}${wa ? `<a class="round" href="${escape(wa)}" rel="noopener" target="_blank" aria-label="WhatsApp enquiry">${icon('wa')}</a>` : ''}<a class="button" href="#enquire">Enquire</a></div>
<dialog class="lightbox" aria-label="Property photos"><div class="lightbox-bar"><span data-counter></span><button type="button" class="round" data-close aria-label="Close">${icon('close')}</button></div>
<div class="lightbox-stage"><button type="button" class="round lightbox-prev" data-prev aria-label="Previous photo">${icon('previous')}</button><div class="lightbox-frame"><img alt=""></div><button type="button" class="round lightbox-next" data-next aria-label="Next photo">${icon('next')}</button></div></dialog>`;
  const origin = process.env.RIVANO_PUBLIC_URL || '';
  return layout(item.name, body, s, {
    path: '/property/' + item.id, type: 'article', image: gallery[0], bodyClass: 'has-actionbar',
    description: `${item.category} in ${place(item)} · ${areaLabel(item)} · ${price(item.price)}. ${String(item.description || '').slice(0, 90)}`,
    jsonld: { '@context': 'https://schema.org', '@type': 'RealEstateListing', name: item.name, description: item.description, url: origin + '/property/' + item.id,
      ...(gallery[0] ? { image: gallery.map(src => src.startsWith('/') ? origin + src : src) } : {}), ...(item.created ? { datePosted: String(item.created).slice(0, 10) } : {}),
      offers: { '@type': 'Offer', price: item.price, priceCurrency: 'INR', availability: 'https://schema.org/InStock' },
      contentLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: item.village || item.taluka || item.location, addressRegion: item.state || 'Maharashtra', addressCountry: 'IN' } } },
  });
}

function leadForm(action, item, values, title, button, extra = '', id = '') {
  return `<form class="entry" method="post" action="${action}"${id ? ` id="${id}"` : ''}><h3>${title}</h3><input type="hidden" name="property" value="${escape(item.id)}">${honeypot()}
<label>Full name<input name="name" required maxlength="120" autocomplete="name" value="${escape(values.name)}"></label>
<div class="grid-2"><label>Phone<input name="phone" type="tel" required maxlength="22" autocomplete="tel" value="${escape(values.phone)}"></label>
<label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" value="${escape(values.email)}"></label></div>${extra}
<label>Message<textarea name="message" rows="3" required maxlength="2000">${escape(values.message || (action === '/visit' ? 'I would like to visit this property.' : `I’m interested in ${item.name}. Please share more details.`))}</textarea></label>
<button class="button">${button}</button></form>`;
}

/* ---------- Sell ---------- */

export function sell(error, values = {}, settings = {}, uploads = false) {
  const s = siteSettings(settings);
  const kind = categoryKind[values.category] || '';
  const q = new URLSearchParams(Object.entries(values).filter(([, v]) => typeof v === 'string'));
  const specInputs = detailFields.filter(([key]) => !['availability', 'amenities', 'nearbyVillages'].includes(key)).map(([key, label, kinds, list]) =>
    `<label class="spec" data-kinds="${kinds.join(' ')}"${kind && !kinds.includes(kind) && !kinds.includes('*') ? ' hidden' : ''}>${escape(label)}${list ? `<select name="d_${key}">${options(list, values['d_' + key], 'Select')}</select>` : `<input name="d_${key}" maxlength="160" value="${escape(values['d_' + key])}">`}</label>`).join('');
  const steps = [
    ['Your details', `<div class="grid-2"><label>Full name<input name="name" required maxlength="120" autocomplete="name" value="${escape(values.name)}"></label>
<label>Mobile number<input name="phone" type="tel" required maxlength="22" autocomplete="tel" value="${escape(values.phone)}"></label></div>
<div class="grid-2"><label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" value="${escape(values.email)}"></label>
<label>You are the<select name="sellerType">${options(['Owner', 'Co-owner', 'Family member of owner', 'Authorised representative'], values.sellerType)}</select></label></div>`],
    ['Property & location', `<div class="grid-2"><label>Property category<select name="category" required data-category>${options(categories, values.category, 'Select a category')}</select></label>
<label>Property title<input name="title" required maxlength="160" placeholder="e.g. 5 acre irrigated farm near Hingna" value="${escape(values.title)}"></label></div>
<div class="grid-3">${locationSelects(q, '', true)}</div>
<label>Village or locality<input name="village" required maxlength="160" value="${escape(values.village || values.location)}"></label>`],
    ['Specifications & price', `<div class="grid-3"><label>Total area<input name="areaValue" type="number" step="any" min="0" required inputmode="decimal" value="${escape(values.areaValue)}"></label>
<label>Area unit<select name="areaUnit">${options(areaUnits, values.areaUnit || (kind === 'agri' ? 'acre' : 'sq ft'))}</select></label>
<label>Expected price (₹)<input name="price" type="number" min="1" max="999999999999" required inputmode="numeric" value="${escape(values.price)}"></label></div>
<div class="grid-3 specs">${specInputs}</div>
<label>About the property <span class="optional">(optional)</span><textarea name="message" rows="4" maxlength="2000">${escape(values.message)}</textarea></label>`],
    ['Photos & documents', uploads ? `<label>Property photographs <span class="optional">(JPEG, PNG or WebP · up to 6 files, 3 MB in total)</span><input name="photos" type="file" accept=".jpg,.jpeg,.png,.webp" multiple></label>
<label>Supporting documents <span class="optional">(optional PDF such as 7/12 extract · kept private)</span><input name="documents" type="file" accept=".pdf" multiple></label>
<p class="muted">Files are stored privately in Rivano Realty’s Google Drive. Documents are never shown on the public website.</p>` :
      '<p class="muted">Our team will request photographs and documents after reviewing your submission.</p>'],
    ['Consent', `<label class="check"><input type="checkbox" name="consent" required${values.consent ? ' checked' : ''}> I confirm I am authorised to sell or represent this property and agree to be contacted by Rivano Realty. Submitted properties are reviewed before publication. See our <a href="/privacy">privacy policy</a>.</label>`],
  ];
  return layout('Sell your property', `<section class="page-head page-head--split"><div class="wrap"><div><p class="eyebrow">For property owners</p><h1>Your Property Deserves the Right Buyer.</h1>
<p class="lede">Submit your property in a few minutes. Our team reviews every submission before it is listed.</p></div>
<ol class="journey">${['Submit property details', 'Rivano Realty reviews the submission', 'Approved property gets listed', 'Authorised brokers assist interested buyers', 'Rivano Realty coordinates the transaction']
    .map((step, i) => `<li><span>${i + 1}</span>${step}</li>`).join('')}</ol><p class="journey-help">Questions before you list? Email <a href="mailto:${escape(s.emails.listings)}">${escape(s.emails.listings)}</a></p></div></section>
<section class="wrap section section--tight"><form class="entry stepper" method="post" action="/sell"${uploads ? ' enctype="multipart/form-data"' : ''} data-stepper>${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}${honeypot()}
<ol class="stepper-nav" aria-hidden="true">${steps.map(([title], i) => `<li data-step-label="${i}">${escape(title)}</li>`).join('')}</ol>
${steps.map(([title, html], i) => `<fieldset data-step="${i}"><legend>${i + 1}. ${escape(title)}</legend>${html}</fieldset>`).join('')}
<div class="stepper-actions"><button type="button" class="button button--ghost" data-back hidden>Back</button><button type="button" class="button" data-forward hidden>Continue</button><button class="button" data-submit>Submit property</button></div></form></section>`, s, { path: '/sell', description: 'List your home, plot, farmhouse or agricultural land with Rivano Realty. Every submission is reviewed before publication.' });
}

/* ---------- Other pages ---------- */

export function contact(error, values = {}, settings = {}) {
  const s = siteSettings(settings);
  return layout('Contact', `<section class="page-head"><div class="wrap"><p class="eyebrow">Contact</p><h1>Speak to Rivano Realty</h1><p class="lede">Questions about buying, selling or a listing — we are happy to help.</p></div></section>
<div class="wrap section section--tight split"><div class="contact-list">${s.phone ? `<a href="tel:${escape(s.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}<span><small>Call</small>${escape(s.phone)}</span></a>` : ''}
${[['contact', 'General enquiries', 'mail'], ['sales', 'Buying a property', 'rupee'], ['listings', 'Selling a property', 'key'], ['partners', 'Broker & vendor partnerships', 'partners'], ['hello', 'Just saying hello', 'smile'], ['support', 'Website issues', 'bug']]
  .map(([key, label, glyph]) => `<a href="mailto:${escape(s.emails[key])}" class="contact-card contact-card--${key}"><span class="contact-icon">${icon(glyph)}</span><span><small>${label}</small>${escape(s.emails[key])}</span></a>`).join('')}${s.whatsapp ? `<a href="https://wa.me/${s.whatsapp}" rel="noopener" target="_blank">${icon('wa')}<span><small>WhatsApp</small>Message us</span></a>` : ''}
${s.address ? `<p class="preserve-lines">${icon('pin')}<span>${escape(s.address)}</span></p>` : ''}</div>
<form class="entry" method="post" action="/contact"><h2>Get in touch</h2>${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}${honeypot()}
<label>Full name<input name="name" required maxlength="120" autocomplete="name" value="${escape(values.name)}"></label>
<div class="grid-2"><label>Phone<input name="phone" type="tel" required maxlength="22" autocomplete="tel" value="${escape(values.phone)}"></label>
<label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" value="${escape(values.email)}"></label></div>
<label>Message<textarea name="message" rows="4" required maxlength="2000">${escape(values.message)}</textarea></label><button class="button">Send enquiry</button></form></div>`, s, { path: '/contact' });
}

export function about(settings = {}) {
  const s = siteSettings(settings);
  return layout('About Rivano Realty', `<section class="page-head"><div class="wrap"><p class="eyebrow">About us</p><h1>About Rivano Realty</h1></div></section>
<section class="wrap section section--tight prose"><p class="lede preserve-lines">${escape(s.about || 'Rivano Realty helps people discover, buy and sell homes, plots, farmhouses and land.')}</p>
<p>We would love to hear from you — write to <a href="mailto:${escape(s.emails.hello)}">${escape(s.emails.hello)}</a>.</p>
${s.faq ? '<h2>Frequently asked questions</h2><p class="preserve-lines">' + escape(s.faq) + '</p>' : ''}</section>
<section class="section section--dark"><div class="wrap advantage">${sectionHead('Why Rivano', 'The Rivano Advantage')}<ol class="advantages">${advantages.map(([t, x], i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><h3>${escape(t)}</h3><p>${escape(x)}</p></li>`).join('')}</ol></div></section>`, s, { path: '/about' });
}

export function resourcesPage(settings = {}) {
  const s = siteSettings(settings);
  const all = [...resources, ...s.extraLinks];
  return layout('Property resources', `<section class="page-head"><div class="wrap"><p class="eyebrow">Important links</p><h1>Property Resources</h1><p class="lede">Official portals and a plain-language guide to the land and property documents used in Maharashtra.</p></div></section>
<section class="wrap section section--tight"><h2 class="h3">Official portals</h2><div class="resource-grid">${all.map(item => `<a class="resource" href="${escape(item.url)}" rel="noopener" target="_blank"><strong>${escape(item.title)} ${icon('arrow')}</strong><span>${escape(item.text)}</span><small>${escape(new URL(item.url).hostname)}</small></a>`).join('')}</div>
<h2 class="h3 spaced">Understanding property documents</h2><dl class="glossary">${glossary.map(([t, x]) => `<div><dt>${escape(t)}</dt><dd>${escape(x)}</dd></div>`).join('')}</dl>
<p class="note">Rivano Realty is not affiliated with any government authority. Links open the official websites, whose services and fees may change. This page is general information, not legal advice — consult a qualified advocate for title verification and legal opinions.</p></section>`, s, { path: '/resources', description: 'Official links for Mahabhulekh 7/12 extracts, BhuNaksha maps, MahaRERA and IGR Maharashtra, with a guide to property documents.' });
}

export function legalPage(kind, settings = {}) {
  const s = siteSettings(settings);
  const title = kind === 'privacy' ? 'Privacy policy' : 'Terms & conditions';
  const fallback = kind === 'privacy'
    ? 'Rivano Realty collects the contact details and property information you submit through this website so that our team and authorised brokers can respond to your enquiry. We do not sell your personal information. Customer contact details are shared only with the Rivano Realty staff member or approved broker assigned to your enquiry. Property documents you upload are stored privately and are not published. To access, correct or delete your information, contact us using the details on this website.'
    : 'Listings are published on the basis of information supplied by owners and partners. Buyers should independently verify title, approvals and all property details before entering into a transaction. Prices, availability and details may change without notice. Information on this website is general and is not legal, financial or investment advice.';
  return layout(title, `<section class="page-head"><div class="wrap"><h1>${escape(title)}</h1></div></section><section class="wrap section section--tight prose"><p class="preserve-lines">${escape(s[kind] || fallback)}</p>${kind === 'privacy' ? `<p>For privacy or data requests, email <a href="mailto:${escape(s.emails.privacy)}">${escape(s.emails.privacy)}</a>.</p>` : ''}</section>`, s, { path: '/' + kind });
}

export function confirmation(message, back, settings = {}) {
  return layout(message, `<section class="wrap page confirm"><span class="confirm-mark">${icon('check')}</span><h1>${escape(message)}</h1><a class="button" href="${back}">Continue</a></section>`, settings);
}

export function reviewPage(error, values = {}, settings = {}, uploads = false) {
  const s = siteSettings(settings);
  const rating = Number(values.rating) || 0;
  return layout('Share your experience', `<section class="page-head"><div class="wrap"><p class="eyebrow">Client stories</p><h1>Share Your Experience</h1><p class="lede">Tell others what it was like to buy or sell with Rivano Realty. Reviews are published after a short moderation check.</p></div></section>
<section class="wrap section section--tight narrow"><form class="entry" action="/review" method="post"${uploads ? ' enctype="multipart/form-data"' : ''}>${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}${honeypot()}
<div class="grid-2"><label>Your name<input name="name" required maxlength="120" autocomplete="name" value="${escape(values.name)}"></label><label>City<input name="city" maxlength="80" value="${escape(values.city)}"></label></div>
<label>Email or phone <span class="optional">(private — used only to verify your review)</span><input name="contact" required maxlength="254" value="${escape(values.contact)}"></label>
<fieldset class="rating" data-rating><legend>Your rating</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" id="star${n}" name="rating" value="${n}"${rating === n ? ' checked' : ''} required><label for="star${n}" title="${n} star${n > 1 ? 's' : ''}"><span class="sr">${n} star${n > 1 ? 's' : ''}</span>★</label>`).join('')}</fieldset>
<div class="grid-2"><label>Service used<select name="service">${options(['Bought a property', 'Sold a property', 'Property consultation', 'Site visit', 'Other'], values.service)}</select></label>
<label>Property category<select name="category">${options(categories, values.category, 'Select')}</select></label></div>
<label>Your review<textarea name="message" rows="5" required maxlength="2000">${escape(values.message)}</textarea></label>
${uploads ? '<label>Your photograph <span class="optional">(optional · JPEG, PNG or WebP up to 2 MB)</span><input name="photo" type="file" accept=".jpg,.jpeg,.png,.webp"></label>' : ''}
<label class="check"><input type="checkbox" name="consent" required${values.consent ? ' checked' : ''}> I give Rivano Realty permission to display my name, city, photograph and review publicly.</label>
<button class="button">Submit review</button></form></section>`, s, { path: '/review' });
}
