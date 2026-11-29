import { categories, categorySlug } from './listings.js';

export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const price = amount => amount >= 10000000
  ? '₹' + (amount / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Cr'
  : '₹' + (amount / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Lakh';

function brand(location) {
  return `<a class="brand brand--${location}" href="/" aria-label="Rivano Realty home"><img src="/images/rivano-logo.webp" alt="" width="420" height="232"></a>`;
}

export function layout(title, body, settings = {}) {
  return `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Browse properties, request a site visit or sell your property with Rivano Realty."><title>${escape(title)} | Rivano Realty</title><link rel="stylesheet" href="/style.css"><link rel="icon" type="image/png" href="/images/rivano-icon.png"></head>
<body><header class="header"><div class="wrap nav">${brand("header")}
<nav class="desktop-nav" aria-label="Main"><a href="/buy">Buy</a><a href="/sell">Sell</a><a href="/#categories">Categories</a><a href="/about">About</a><a href="/contact">Contact</a></nav><a class="button nav-action" href="/sell">List your property <span aria-hidden="true">↗</span></a></div></header>
<main>${body}</main><footer><div class="wrap footer">${brand("footer")}<span>${escape(settings.footer || "Real estate in India")}</span><div class="footer-links"><a href="/about">About</a><a href="/contact">Contact</a><a href="/broker/login">Broker</a><a href="/vendor/login">Vendor</a>${settings.social ? `<a href="${escape(settings.social)}">Social profile</a>` : ""}</div></div></footer>
<nav class="phone-nav" aria-label="Quick links">
  <a href="/">Home</a><a href="/buy">Buy</a><a href="/sell">Sell</a><a href="/contact">Contact</a>
</nav></body></html>`;
}

function categoryOptions(selected = '') {
  return categories.map(category => `<option${selected === category ? ' selected' : ''}>${escape(category)}</option>`).join('');
}

function search(query = new URLSearchParams()) {
  return `<form class="search" action="/buy">
<label class="search-location">Location<input name="location" placeholder="City or neighbourhood" value="${escape(query.get('location') || '')}"></label>
<label class="search-category">Property type<select name="category"><option value="">All property types</option>${categoryOptions(query.get('category'))}</select></label>
<label>Min price (₹)<input name="min" type="number" min="0" placeholder="Any" value="${escape(query.get('min') || '')}"></label>
<label>Max price (₹)<input name="max" type="number" min="0" placeholder="Any" value="${escape(query.get('max') || '')}"></label>
<label class="search-sort">Sort<select name="sort"><option value="">Recommended</option><option value="price-low"${query.get('sort') === 'price-low' ? ' selected' : ''}>Lowest price</option><option value="price-high"${query.get('sort') === 'price-high' ? ' selected' : ''}>Highest price</option></select></label>
<button class="button">Search properties <span aria-hidden="true">↗</span></button></form>`;
}

function photo(item) {
  const first = item.media?.find(file => file.type.startsWith('image/'));
  return escape(item.photo || (first ? '/media/' + item.id + '/' + encodeURIComponent(first.id) : '') || (item.image ? '/images/' + item.image + '.jpg' : ''));
}

function whatsapp(item, settings) {
  return /^\d{8,15}$/.test(settings.whatsapp || '')
    ? `<a class="text-link" href="https://wa.me/${settings.whatsapp}?text=${encodeURIComponent('Hello Rivano Realty, I’m interested in ' + item.name + ' in ' + item.location + '.')}">Ask on WhatsApp ↗</a>` : '';
}

function cards(items, settings = {}) {
  if (!items.length) return '<p class="empty">No listings to show. <a href="/buy">Clear filters</a></p>';
  return `<div class="cards">${items.map(item => `<article class="card">
<a href="/property/${item.id}" class="card-photo" aria-label="View ${escape(item.name)}">${photo(item) ? `<img src="${photo(item)}" alt="" loading="lazy">` : '<div class="card-photo-empty" aria-hidden="true"></div>'}<span>${escape(item.category)}${item.sample ? " · Sample" : item.verified ? " · Verified" : ""}</span></a>
<div class="card-content"><p class="location">${escape(item.location)}</p><h3><a href="/property/${item.id}">${escape(item.name)}</a></h3>
<p>${escape(item.specs)} · ${escape(item.area)}</p><div class="card-bottom"><strong>${price(item.price)}</strong><a href="/property/${item.id}">View details ↗</a></div>${whatsapp(item, settings)}</div></article>`).join('')}</div>`;
}

export function home(items, settings = {}, reviews = [], listingsUnavailable = false) {
  const homepageListings = items.filter(item => !item.sample || item.image !== 'villa');
  const featured = homepageListings.filter(item => item.featured).slice(0, 6);
  const recent = homepageListings.filter(item => !item.sample && !featured.includes(item))
    .toSorted((a, b) => b.created.localeCompare(a.created)).slice(0, 3);

  return layout('Find your next property', `
${settings.banner ? `<p class="site-banner">${escape(settings.banner)}</p>` : ""}
<section class="hero">
<div class="wrap hero-inner">
  <div class="hero-content">
    <h1>${settings.headline ? escape(settings.headline) : "Find a place that <em>feels right.</em>"}</h1>
    <p class="hero-copy">${escape(settings.intro || "Explore homes, land and commercial property across India. When you’re ready to sell, tell us about your property.")}</p>
    <div class="hero-actions"><a class="button" href="/buy">Browse properties ↗</a><a class="text-link" href="/sell">List a property ↗</a></div>
  </div>
  <div class="hero-media"><img src="${escape(settings.hero || '/images/hero.jpg')}" alt="" fetchpriority="high" width="1550" height="872"></div>
</div>
</section>
<section class="wrap home-search" aria-label="Property search"><h2>Find a property</h2>${search()}</section>
<section class="wrap section" id="categories"><h2>Explore by property type</h2><div class="categories">${categories.map(category => `<a href="/category/${categorySlug(category)}">${escape(category)} <span aria-hidden="true">↗</span></a>`).join('')}</div></section>
${listingsUnavailable || featured.length ? `<section class="wrap section landing-listings"><div class="section-heading"><h2>Featured properties</h2><a class="text-link" href="/buy">Browse all properties ↗</a></div>${listingsUnavailable ? '<p role="status">Listings are temporarily unavailable. Please check back soon.</p>' : cards(featured, settings)}</section>` : ''}
${recent.length ? `<section class="wrap section landing-listings"><h2>Recently added</h2>${cards(recent, settings)}</section>` : ''}
<section class="wrap section"><h2>Happy Customers, Happy Homes</h2>${reviews.length ? `<div class="testimonials" tabindex="0" aria-label="Customer reviews">${reviews.map(review => `<article class="ops-card">${review.photo ? `<img class="review-avatar" src="${escape(review.photo)}" alt="" loading="lazy">` : ""}<h3>${escape(review.name)}</h3><p>${escape([review.service, review.date].filter(Boolean).join(" · "))}</p><p aria-label="${review.rating} out of 5">${'★'.repeat(review.rating)}</p><blockquote>${escape(review.message)}</blockquote></article>`).join('')}</div>` : ''}<p><a class="text-link" href="/review">Share your experience ↗</a></p></section>
<section class="seller"><div class="wrap section-heading"><div><h2>Have a property to sell?</h2><p>Tell us about your property and how to reach you.</p></div><a class="button gold" href="/sell">List your property ↗</a></div></section>`, settings);
}

export function browse(query, items, settings = {}) {
  const location = (query.get('location') || '').trim().toLowerCase();
  const category = query.get('category') || '';
  const min = Number(query.get('min') || 0);
  const max = Number(query.get('max') || Infinity);
  const results = items.filter(item => item.location.toLowerCase().includes(location) &&
    (!category || item.category === category) && item.price >= min && item.price <= max);
  if (query.get('sort') === 'price-low') results.sort((a, b) => a.price - b.price);
  if (query.get('sort') === 'price-high') results.sort((a, b) => b.price - a.price);
  return layout('Buy property', `<section class="wrap page"><h1>${escape(categories.includes(category) ? category : 'Buy property')}</h1>${settings.categories?.[categorySlug(category)] ? `<p class="preserve-lines">${escape(settings.categories[categorySlug(category)])}</p>` : ''}${search(query)}<p class="results">${results.length} ${results.length === 1 ? 'listing' : 'listings'}</p>${cards(results, settings)}</section>`, settings);
}

function field(name, label, value, type = 'text', attributes = '') {
  return `<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" ${attributes} required></label>`;
}

function form(action, title, error, values, extra = '', button = 'Send enquiry') {
  return `<form class="entry" method="post" action="${action}"><h2>${title}</h2>
${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}${extra}
${field('name', 'Full name', values.name, 'text', 'maxlength="120" autocomplete="name"')}
${field('email', 'Email', values.email, 'email', 'maxlength="254" autocomplete="email"')}
${field('phone', 'Phone', values.phone, 'tel', 'maxlength="22" autocomplete="tel"')}
<label>${action === '/sell' ? 'Additional notes (optional)' : 'Message'}<textarea name="message" maxlength="2000" rows="4" ${action === '/sell' ? '' : 'required'}>${escape(values.message)}</textarea></label>
<button class="button">${button} ↗</button></form>`;
}

export function sell(error, values = {}) {
  const extra = field('title', 'Property title', values.title, 'text', 'maxlength="160"') +
    field('location', 'City or neighbourhood', values.location, 'text', 'maxlength="160"') +
    `<label>Property type<select name="category" required><option value="">Select a type</option>${categoryOptions(values.category)}</select></label>` +
    field('price', 'Asking price (₹)', values.price, 'number', 'min="1" max="999999999999"');
  return layout('Sell property', `<div class="wrap page split"><div><h1>Sell your property</h1><p>Share the basics about your property and leave your contact details for follow-up.</p></div>
${form('/sell', 'Property submission', error, values, extra, 'Submit property')}</div>`);
}

export function contact(error, values = {}, settings = {}) {
  const email = escape(settings.contact || 'contact@rivanorealty.in');
  return layout('Contact', `<div class="wrap page split"><div><h1>Contact Rivano Realty</h1><p>Get in touch about buying or selling property in India.</p><a href="mailto:${email}">${email}</a></div>${form('/contact', 'Get in touch', error, values)}</div>`, settings);
}

export function detail(item, error, values = {}, settings = {}) {
  return layout(item.name, `<section class="wrap page"><a href="/buy" class="text-link">← All properties</a><div class="split detail">
<div>${photo(item) ? `<img class="detail-image" src="${photo(item)}" alt="">` : ""}<p class="eyebrow">${item.sample ? "SAMPLE LISTING · " : item.verified ? "VERIFIED · " : ""}${escape(item.category)}</p><h1>${escape(item.name)}</h1><p>${escape(item.location)}</p><p>${escape(item.specs)} · ${escape(item.area)}</p><p class="detail-price">${price(item.price)}</p><p>${escape(item.description)}</p>${item.rera ? `<p>RERA: ${escape(item.rera)}</p>` : ""}${whatsapp(item, settings)}${item.media?.length ? `<div class="listing-gallery">${item.media.filter(file => file.type.startsWith('image/')).map(file =>
  `<img loading="lazy" src="/media/${item.id}/${encodeURIComponent(file.id)}" alt="Property photo">`).join('')}</div>` : ''}</div><div class="ops-body">
${form('/enquire', 'Enquire about this property', error, values, `<input type="hidden" name="property" value="${item.id}">`)}
${!item.sample ? form('/visit', 'Request a site visit', error, values, `<input type="hidden" name="property" value="${item.id}">` + field('visit', 'Preferred date and time (IST)', values.visit, 'datetime-local'), 'Request visit') : ''}</div></div></section>`, settings);
}

export function confirmation(message, back) {
  return layout(message, `<section class="wrap page"><h1>${escape(message)}</h1><a class="button" href="${back}">Continue ↗</a></section>`);
}

export function reviewPage(error) {
  return layout('Share your experience', `<section class="wrap page split"><div><h1>Share your experience</h1><p>Tell us about your experience with Rivano Realty.</p></div>
<form class="entry" action="/review" method="post">${error ? `<p role="alert">${escape(error)}</p>` : ''}
${field('name', 'Name to display', '', 'text', 'maxlength="120"')}
${field('rating', 'Rating out of 5', '', 'number', 'min="1" max="5"')}
<label>Review<textarea name="message" rows="5" required maxlength="2000"></textarea></label>
<button class="button">Submit review</button></form></section>`);
}
