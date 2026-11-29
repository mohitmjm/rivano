import { categories, listings, categorySlug } from './listings.js';
import { driveEnabled, readDriveFile } from './drive.js';
import { operations } from './operations.js';
import { home, browse, detail, sell, contact, confirmation, layout, escape, reviewPage } from './views.js';

function send(response, content, status = 200) {
  response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(content);
}

async function readBody(request, limit) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function fields(request) {
  const body = await readBody(request, 16384);
  return body && new URLSearchParams(body.toString('utf8'));
}

async function uploadFields(request) {
  const type = request.headers['content-type'] || '';
  if (!type.startsWith('multipart/form-data;')) return null;
  const body = await readBody(request, 3_150_000);
  if (!body) return null;
  try {
    return await new Response(body, { headers: { 'Content-Type': type } }).formData();
  } catch {
    return null;
  }
}

async function publicRead(enabled, resource, read) {
  if (!enabled) return { data: null, failed: false };
  try {
    return { data: await read(), failed: false };
  } catch (error) {
    console.error('Public storage read failed for ' + resource + ':', error.code || error.message);
    return { data: null, failed: true };
  }
}

async function handle(request, response, records, serveAsset, portal) {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  if (serveAsset && await serveAsset(pathname, request, response)) return;
  if (request.method === 'GET' && /^\/media\/[a-z0-9-]+\/[A-Za-z0-9_-]+$/.test(pathname)) {
    const [, , listingId, mediaId] = pathname.split('/');
    const row = records && await records.one('listing', listingId);
    const attachment = row?.data.status === 'Published' && row.data.media?.find(file => file.id === mediaId && file.type.startsWith('image/'));
    if (!attachment || !driveEnabled()) return send(response, confirmation('Image unavailable.', '/buy'), 404);
    const file = await readDriveFile(attachment.id);
    response.writeHead(200, { 'Content-Type': attachment.type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return response.end(Buffer.from(await file.arrayBuffer()));
  }
  if (await portal(request, response, pathname, searchParams)) return;
  const configured = Boolean(records);
  const propertyPage = pathname.startsWith('/property/');
  const categoryPage = pathname.startsWith('/category/');
  const [listingRead, settingsRead, reviewRead] = await Promise.all([
    publicRead(configured && (propertyPage || categoryPage || ['/', '/buy', '/enquire', '/visit', '/sitemap.xml'].includes(pathname)),
      'listings', () => records.all('listing')),
    publicRead(configured && (propertyPage || categoryPage || ['/', '/contact', '/about', '/enquire', '/visit'].includes(pathname)),
      'settings', () => records.one('settings', 'website')),
    publicRead(configured && pathname === '/', 'reviews', () => records.all('review')),
  ]);
  const published = (listingRead.data || []).filter(row => row.data.status === 'Published')
    .map(row => ({ ...row.data, id: row.key, created: row.created_at }));
  const showSamples = process.env.RIVANO_SHOW_SAMPLE_LISTINGS !== 'false' && (!process.env.VERCEL || process.env.RIVANO_SHOW_SAMPLE_LISTINGS === 'true');
  const inventory = published.length || !showSamples || listingRead.failed ? published.sort((a, b) => a.order - b.order) :
    listings.map(item => ({ ...item, sample: true, featured: true }));
  const settings = settingsRead.data?.data || {};

  if (request.method === 'POST' && request.headers['sec-fetch-site'] === 'cross-site') {
    return send(response, confirmation('Request blocked.', '/'), 403);
  }
  if (pathname === '/review') {
    if (request.method === 'GET') return send(response, reviewPage());
    if (request.method !== 'POST') return send(response, confirmation('Method not allowed.', '/'), 405);
    const form = await fields(request);
    const name = form?.get('name')?.trim();
    const message = form?.get('message')?.trim();
    const rating = Number(form?.get('rating'));
    if (!name || name.length > 120 || !message || message.length > 2000 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return send(response, reviewPage('Enter a name, rating and review.'), 422);
    }
    if (!records) return send(response, reviewPage('Reviews are temporarily unavailable.'), 503);
    try {
      const saved = await records.add('review', { name, message, rating, status: 'Pending' });
      if (!saved) throw new Error('Review insert did not return a record');
    } catch (error) {
      console.error('Review storage failed:', error.code || error.message);
      return send(response, reviewPage('Reviews are temporarily unavailable. We could not confirm receipt.'), 503);
    }
    return send(response, confirmation('Your review was submitted for moderation.', '/'));
  }
  if (request.method === 'POST' && ['/sell', '/contact', '/enquire', '/visit'].includes(pathname)) {
    const form = await fields(request);
    if (!form) return send(response, confirmation('The submission was too large.', '/'), 413);
    const get = name => (form.get(name) || '').trim();
    const name = get('name');
    const email = get('email');
    const phone = get('phone');
    const visiting = pathname === '/visit';
    const needsListing = pathname === '/enquire' || visiting;
    const property = needsListing ? inventory.find(item => item.id === get('property')) : null;
    if (needsListing && listingRead.failed) return send(response, confirmation('Listings are temporarily unavailable. Please try again.', '/buy'), 503);
    if (needsListing && (!property || (visiting && property.sample))) return send(response, confirmation('Listing not found.', '/buy'), 404);
    const selling = pathname === '/sell';
    const values = selling ? ['title', 'location', 'category', 'price'].map(get) : [];
    const message = get('message');
    const requestedVisit = visiting ? get('visit') : null;
    const invalidVisit = visiting && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(requestedVisit) ||
      !(Date.parse(requestedVisit + ':00+05:30') > Date.now()));
    const incomplete = selling && (values.some(value => !value || value.length > 160) ||
      !categories.includes(values[2]) || !/^[1-9][0-9]{0,11}$/.test(values[3]));
    if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^\+?[\d\s()-]{7,22}$/.test(phone) || phone.replace(/\D/g, '').length < 7 ||
        message.length > 2000 || incomplete || invalidVisit || (!message && !selling)) {
      const error = 'Check the required fields and enter valid contact details.';
      const draft = Object.fromEntries(form);
      return send(response, selling ? sell(error, draft) : property ? detail(property, error, draft, settings) : contact(error, draft), 422);
    }
    const storedMessage = selling ? JSON.stringify({ title: values[0], location: values[1], category: values[2], price: Number(values[3]), notes: message }) : message;
    try {
      if (!records) throw new Error('Storage unavailable');
      const saved = await records.add('lead', { kind: pathname.slice(1), name, email, phone,
        property_id: property?.id ?? null, message: storedMessage, requestedVisit, status: 'New' });
      if (!saved) throw new Error('Submission insert did not return a record');
    } catch (error) {
      console.error('Submission storage failed:', error.code || error.message);
      const message = 'Submissions are temporarily unavailable. We could not confirm receipt of your message.';
      const draft = Object.fromEntries(form);
      return send(response, selling ? sell(message, draft) : property ? detail(property, message, draft, settings) : contact(message, draft), 503);
    }
    response.writeHead(303, { Location: '/thanks?kind=' + pathname.slice(1) }).end();
    return;
  }

  if (request.method !== 'GET') return send(response, confirmation('Method not allowed.', '/'), 405);
  if (pathname === '/') {
    const reviews = (reviewRead.data || []).filter(row => row.data.status === 'Published').map(row => ({ ...row.data, date: row.created_at.slice(0, 10) })).sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || (a.order ?? 100) - (b.order ?? 100));
    return send(response, home(inventory, settings, reviews, listingRead.failed));
  }
  if (listingRead.failed && (propertyPage || categoryPage || ['/buy', '/sitemap.xml'].includes(pathname))) {
    return send(response, confirmation('Listings are temporarily unavailable. Please try again.', '/'), 503);
  }
  if (pathname === '/buy') return send(response, browse(searchParams, inventory));
  if (categoryPage) {
    const category = categories.find(item => '/category/' + categorySlug(item) === pathname);
    if (!category) return send(response, confirmation('Category not found.', '/buy'), 404);
    searchParams.set('category', category);
    return send(response, browse(searchParams, inventory, settings));
  }
  if (pathname === '/sitemap.xml') {
    const origin = process.env.RIVANO_PUBLIC_URL;
    if (!origin || !/^https:\/\/[a-z0-9.-]+$/i.test(origin)) return send(response, confirmation('Sitemap unavailable.', '/'), 404);
    const paths = ['/', '/buy', '/sell', '/about', '/contact',
      ...categories.map(category => '/category/' + categorySlug(category)),
      ...published.map(item => '/property/' + item.id)];
    response.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    return response.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map(path => '<url><loc>' + origin + path + '</loc></url>').join('') + '</urlset>');
  }
  if (pathname === '/sell') return send(response, sell());
  if (pathname === '/contact') return send(response, contact(undefined, {}, settings));
  if (pathname === '/about') return send(response, layout('About Rivano Realty', `<section class="wrap page"><h1>About Rivano Realty</h1><p>${escape(settings.about || 'Rivano Realty helps people discover, buy and sell property in India.')}</p>${settings.faq ? '<h2>Frequently asked questions</h2><p class="preserve-lines">' + escape(settings.faq) + '</p>' : ''}</section>`, settings));
  if (pathname === '/thanks') {
    const message = Object.assign(Object.create(null), { sell: 'Your property submission was received.', visit: 'Your site visit request was received. Our team will confirm availability.' })[searchParams.get('kind')] || 'Your enquiry was received.';
    return send(response, confirmation(message, '/buy'));
  }
  if (pathname.startsWith('/property/')) {
    const property = inventory.find(item => pathname === '/property/' + item.id);
    if (property) {
      if (records && !property.sample) {
        try {
          const row = await records.one('views', property.id);
          if (row) await records.update(row, { count: row.data.count + 1 });
          else await records.add('views', { count: 1 }, property.id);
        } catch {
          console.error('Property view counter unavailable');
        }
      }
      return send(response, detail(property, undefined, {}, settings));
    }
  }
  send(response, layout('Page not found', '<section class="wrap page"><h1>Page not found</h1><a href="/buy">Browse properties</a></section>'), 404);
}

export function createRequestHandler(records, serveAsset, secure = false) {
  const portal = operations(records, { fields, uploadFields, secure });
  return async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    try {
      await handle(request, response, records, serveAsset, portal);
    } catch (error) {
      console.error(error.code || error.message);
      if (!response.headersSent && !response.destroyed) send(response, confirmation('Something went wrong. Please try again.', '/'), 500);
      else response.destroy();
    }
  };
}
