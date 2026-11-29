import { categories, listings } from './listings.js';

const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const price = amount => amount >= 10000000
  ? '₹' + (amount / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Cr'
  : '₹' + (amount / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Lakh';

export function layout(title, body) {
  return `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} | Rivano Realty</title><link rel="stylesheet" href="/style.css"></head>
<body><header class="header"><div class="wrap nav"><a class="brand" href="/" aria-label="Rivano Realty home"><span class="mark" aria-hidden="true">R</span><span>RIVANO<small>REALTY</small></span></a>
<nav aria-label="Main"><a href="/buy">Buy</a><a href="/sell">Sell</a><a href="/#categories">Categories</a><a href="/contact">Contact</a></nav><a class="button nav-action" href="/sell">List your property <span aria-hidden="true">↗</span></a></div></header>
<main>${body}</main><footer><div class="wrap footer"><a class="brand" href="/">RIVANO REALTY</a><span>Real estate in India</span><a href="/contact">Contact us ↗</a></div></footer></body></html>`;
}

function categoryOptions(selected = '') {
  return categories.map(category => `<option${selected === category ? ' selected' : ''}>${escape(category)}</option>`).join('');
}

function search(query = new URLSearchParams()) {
  return `<form class="search" action="/buy">
<label>Location<input name="location" placeholder="City or neighbourhood" value="${escape(query.get('location') || '')}"></label>
<label>Property type<select name="category"><option value="">All property types</option>${categoryOptions(query.get('category'))}</select></label>
<label>Min price (₹)<input name="min" type="number" min="0" placeholder="Any" value="${escape(query.get('min') || '')}"></label>
<label>Max price (₹)<input name="max" type="number" min="0" placeholder="Any" value="${escape(query.get('max') || '')}"></label>
<button class="button">Search properties <span aria-hidden="true">↗</span></button></form>`;
}

function cards(items) {
  if (!items.length) return '<p class="empty">No sample listings match these filters. <a href="/buy">Clear filters</a></p>';
  return `<div class="cards">${items.map(item => `<article class="card">
<a href="/property/${item.id}" class="card-photo" aria-label="View ${item.name}"><img src="/images/${item.image}.jpg" alt="" loading="lazy"><span>${escape(item.category)}</span></a>
<div class="card-content"><p class="location">${item.location}</p><h3><a href="/property/${item.id}">${item.name}</a></h3>
<p>${item.specs} · ${item.area}</p><div class="card-bottom"><strong>${price(item.price)}</strong><a href="/property/${item.id}">View details ↗</a></div></div></article>`).join('')}</div>`;
}

export function home() {
  return layout('Find your next property', `
<section class="hero"><div class="wrap hero-inner"><p class="eyebrow">REAL ESTATE IN INDIA</p>
<h1>Exceptional properties.<br><em>Endless possibilities.</em></h1>
<p class="hero-copy">Discover the right property, sell with confidence, and make your next move with Rivano Realty.</p>
<div class="hero-actions"><a class="button gold" href="/buy">Explore properties ↗</a><a class="button outline" href="/sell">Sell a property</a></div></div></section>
<div class="wrap home-search">${search()}</div>
<section class="wrap section"><div class="section-heading"><div><p class="eyebrow">THE PROPERTY COLLECTION</p><h2>Featured properties</h2><p class="muted">Sample listings to explore the buying experience.</p></div><a class="text-link" href="/buy">Browse all properties ↗</a></div>${cards(listings)}</section>
<section class="wrap section" id="categories"><h2>Explore by property type</h2><div class="categories">${categories.map(category => `<a href="/buy?category=${encodeURIComponent(category)}">${escape(category)} <span aria-hidden="true">↗</span></a>`).join('')}</div></section>
<section class="seller"><div class="wrap section-heading"><div><h2>Have a property to sell?</h2><p>Tell us about your property and how to reach you.</p></div><a class="button gold" href="/sell">List your property ↗</a></div></section>`);
}

export function browse(query) {
  const location = (query.get('location') || '').trim().toLowerCase();
  const category = query.get('category') || '';
  const min = Number(query.get('min') || 0);
  const max = Number(query.get('max') || Infinity);
  const results = listings.filter(item => item.location.toLowerCase().includes(location) &&
    (!category || item.category === category) && item.price >= min && item.price <= max);
  return layout('Buy property', `<section class="wrap page"><h1>${escape(categories.includes(category) ? category : 'Buy property')}</h1>${search(query)}<p class="results">${results.length} sample ${results.length === 1 ? 'listing' : 'listings'}</p>${cards(results)}</section>`);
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

export function contact(error, values = {}) {
  return layout('Contact', `<div class="wrap page split"><div><h1>Contact Rivano Realty</h1><p>Get in touch about buying or selling property in India.</p></div>${form('/contact', 'Get in touch', error, values)}</div>`);
}

export function detail(item, error, values = {}) {
  return layout(item.name, `<section class="wrap page"><a href="/buy" class="text-link">← All properties</a><div class="split detail">
<div><img class="detail-image" src="/images/${item.image}.jpg" alt=""><p class="eyebrow">SAMPLE LISTING · ${escape(item.category)}</p><h1>${item.name}</h1><p>${item.location}</p><p>${item.specs} · ${item.area}</p><p class="detail-price">${price(item.price)}</p><p>${item.description}</p></div>
${form('/enquire', 'Enquire about this property', error, values, `<input type="hidden" name="property" value="${item.id}">`)}</div></section>`);
}

export function confirmation(message, back) {
  return layout(message, `<section class="wrap page"><h1>${escape(message)}</h1><a class="button" href="${back}">Continue ↗</a></section>`);
}
