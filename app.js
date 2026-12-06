import { areaUnits, categories, listings, categorySlug } from './listings.js';
import { detectFile } from './drive.js';
import { canReadMedia, mediaEnabled, readMedia, uploadMedia } from './media.js';
import { operations } from './operations.js';
import { notifyStaff } from './notify.js';
import { answerChat } from './ai-chat.js';
import { activeDistricts, detailFields, regions } from './site-data.js';
import { home, browse, detail, sell, contact, confirmation, layout, escape, reviewPage, about, resourcesPage, legalPage,
  locationsPage, locationPage, siteSettings, slugify, consultPage } from './views.js';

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

async function fields(request, limit = 16384) {
  const body = await readBody(request, limit);
  return body && new URLSearchParams(body.toString('utf8'));
}

async function uploadFields(request, limit = 3_150_000) {
  const type = request.headers['content-type'] || '';
  if (!type.startsWith('multipart/form-data;')) return null;
  const body = await readBody(request, limit);
  if (!body) return null;
  try {
    return await new Response(body, { headers: { 'Content-Type': type } }).formData();
  } catch {
    return null;
  }
}

// Accepts either encoding and returns an object with get/has, or null when too large.
async function anyFields(request, uploadLimit) {
  return (request.headers['content-type'] || '').startsWith('multipart/form-data;') ? uploadFields(request, uploadLimit) : fields(request);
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

// Best-effort, per-instance limit on public form submissions. Configure platform
// firewall rules for a global limit.
const hits = new Map();
function limited(request, max = 15, windowMs = 10 * 60 * 1000, scope = 'public') {
  const ip = scope + ':' + String(request.headers['x-forwarded-for'] || request.socket?.remoteAddress || '').split(',')[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(time => now - time < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [key, times] of hits) if (now - times.at(-1) > windowMs) hits.delete(key);
  return recent.length > max;
}

const validEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPhone = phone => /^\+?[\d\s()-]{7,22}$/.test(phone) && phone.replace(/\D/g, '').length >= 7;

async function storeFiles(files, accept, maxCount) {
  const stored = [];
  for (const file of files.filter(file => file instanceof File && file.size).slice(0, maxCount)) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = detectFile(bytes);
    if (!type || !accept.includes(type)) throw Object.assign(new Error('Unsupported file'), { user: true });
    stored.push({ ...(await uploadMedia(bytes, type)), name: file.name.slice(0, 150) });
  }
  return stored;
}

function campaignSource(request, response, query) {
  const source = ['utm_source', 'utm_medium', 'utm_campaign'].map(key => (query.get(key) || '').replace(/[^a-z0-9 ._-]/gi, '').slice(0, 80)).filter(Boolean).join(' / ');
  if (source) {
    response.appendHeader('Set-Cookie', 'rivano_campaign=' + encodeURIComponent(source) + '; Path=/; Max-Age=604800; SameSite=Lax; HttpOnly' +
      (process.env.VERCEL ? '; Secure' : ''));
    return source;
  }
  const cookie = /(?:^|;\s*)rivano_campaign=([^;]+)/.exec(request.headers.cookie || '')?.[1];
  try { return decodeURIComponent(cookie || '').replace(/[^a-z0-9 ./_-]/gi, '').slice(0, 246); } catch { return ''; }
}

async function handle(request, response, records, serveAsset, portal) {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  if (serveAsset && await serveAsset(pathname, request, response)) return;
  if (request.method === 'GET' && (/^\/media\/[a-z0-9-]+\/[A-Za-z0-9_-]+$/.test(pathname) || /^\/review-photo\/[a-z0-9-]+$/.test(pathname))) {
    const parts = pathname.split('/');
    let file;
    if (parts[1] === 'media') {
      const row = records && await records.one('listing', parts[2]);
      file = row?.data.status === 'Published' && row.data.media?.find(item => item.id === parts[3] && item.type.startsWith('image/') && !item.private && item.review !== 'Rejected');
    } else {
      const row = records && await records.one('review', parts[2]);
      file = row?.data.status === 'Published' && row.data.photoFile?.type.startsWith('image/') && row.data.photoFile;
    }
    if (!canReadMedia(file)) return send(response, confirmation('Image unavailable.', '/buy'), 404);
    const media = await readMedia(file);
    // Recheck listing visibility before serving an attached photo.
    response.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': parts[1] === 'media' ? 'no-store' : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=600', 'X-Content-Type-Options': 'nosniff' });
    return response.end(Buffer.from(await media.arrayBuffer()));
  }
  if (request.method === 'GET' && /^\/asset\/[A-Za-z0-9_-]+$/.test(pathname)) {
    const settingsRow = records && await records.one('settings', 'website');
    const file = settingsRow?.data.assets?.find(item => item.id === pathname.slice(7) && item.type.startsWith('image/'));
    if (!canReadMedia(file)) return send(response, confirmation('Image unavailable.', '/'), 404);
    const media = await readMedia(file);
    response.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': 'public, max-age=3600, s-maxage=86400', 'X-Content-Type-Options': 'nosniff' });
    return response.end(Buffer.from(await media.arrayBuffer()));
  }
  if (await portal(request, response, pathname, searchParams)) return;
  const campaign = campaignSource(request, response, searchParams);
  const mobile = request.headers['sec-ch-ua-mobile'] === '?1' || /Mobile|Android/i.test(request.headers['user-agent'] || '');
  const configured = Boolean(records);
  const propertyPage = pathname.startsWith('/property/');
  const categoryPage = pathname.startsWith('/category/');
  const locationRoute = pathname === '/locations' || pathname.startsWith('/location/');
  const whatsappProperty = /^\/property-whatsapp\/([a-z0-9-]+)$/.exec(pathname)?.[1];
  const needsListings = propertyPage || categoryPage || locationRoute || whatsappProperty || pathname === '/consult' || ['/', '/buy', '/enquire', '/visit', '/sitemap.xml', '/chat-api'].includes(pathname);
  const [listingRead, settingsRead, reviewRead] = await Promise.all([
    publicRead(configured && needsListings, 'listings', () => records.all('listing')),
    publicRead(configured && (request.method === 'GET' || ['/enquire', '/visit', '/contact', '/consult', '/sell', '/review', '/chat-api'].includes(pathname)), 'settings', () => records?.one('settings', 'website')),
    publicRead(configured && pathname === '/', 'reviews', () => records.all('review')),
  ]);
  const allListings = listingRead.data || [];
  const published = allListings.filter(row => row.data.status === 'Published')
    .map(row => ({ ...row.data, id: row.key, created: row.created_at }));
  const showSamples = process.env.RIVANO_SHOW_SAMPLE_LISTINGS !== 'false' && (!process.env.VERCEL || process.env.RIVANO_SHOW_SAMPLE_LISTINGS === 'true');
  const inventory = published.length || !showSamples || listingRead.failed ? published.sort((a, b) => (a.order ?? 100) - (b.order ?? 100)) :
    listings.map(item => ({ ...item, sample: true, featured: true }));
  const settings = settingsRead.data?.data || {};
  const s = siteSettings(settings);
  async function recordSalesEvent(kind, propertyId) {
    try {
      await records?.add('sales-event', { kind, property_id: propertyId, campaign, device: mobile ? 'mobile' : 'other' });
    } catch (error) {
      console.warn('Website sales event could not be recorded:', error.message);
    }
  }
  if (mobile && request.method === 'GET') {
    if (pathname === '/') await recordSalesEvent('mobile-home');
    else if (pathname === '/buy' || categoryPage || pathname.startsWith('/location/')) await recordSalesEvent('mobile-search');
    else if (propertyPage && published.some(item => pathname === '/property/' + item.id)) {
      await recordSalesEvent('mobile-listing', pathname.slice(10));
    }
  }
  if (request.method === 'GET' && whatsappProperty) {
    const item = inventory.find(property => property.id === whatsappProperty && !property.sample);
    if (!item || !s.whatsapp) return redirect(response, '/buy');
    const origin = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.RIVANO_PUBLIC_URL || '') ? process.env.RIVANO_PUBLIC_URL : 'https://rivanorealty.in';
    const message = 'Hello Rivano Realty, I’m interested in ' + item.name + '. ' + origin + '/property/' + item.id;
    await recordSalesEvent('whatsapp', item.id);
    response.setHeader('Cache-Control', 'no-store');
    return redirect(response, 'https://wa.me/' + s.whatsapp + '?text=' + encodeURIComponent(message));
  }

  async function buyerLead(property) {
    const locality = property?.village || property?.locality || property?.location || '';
    const assigned = property?.broker ? await publicRead(true, 'lead advisor', () => records.one('account', property.broker)) : {};
    const active = assigned.data?.data.status === 'Active' && assigned.data.data.roles?.includes('broker');
    const tomorrow = new Date(Date.now() + 86_400_000 + 19_800_000).toISOString().slice(0, 10);
    return { property_id: property?.sample ? null : property?.id ?? null, propertyName: property?.name, locality, campaign,
      device: mobile ? 'mobile' : 'other', assigned: active ? assigned.data.key : undefined, followUp: tomorrow + 'T10:00' };
  }

  const uploads = mediaEnabled();

  if (request.method === 'POST' && request.headers['sec-fetch-site'] === 'cross-site') {
    return send(response, confirmation('Request blocked.', '/', settings), 403);
  }
  if (request.method === 'POST' && ['/review', '/sell', '/contact', '/enquire', '/visit', '/consult'].includes(pathname) && limited(request)) {
    return send(response, confirmation('Too many submissions. Please try again in a few minutes.', '/', settings), 429);
  }

  if (pathname === '/chat-api') {
    if (request.method !== 'POST') return send(response, confirmation('Method not allowed.', '/'), 405);
    const raw = await readBody(request, 16384);
    const listingsForChat = published.slice(0, 25).map(item => ({ id: item.id, name: item.name, category: item.category, price: item.price, area: item.area,
      place: [item.village || item.locality, item.taluka, item.district].filter(Boolean).join(', ') || item.location || '' }));
    const result = raw ? await answerChat(request, { body: raw.toString('utf8'), listings: listingsForChat, settings: { email: s.email, phone: s.phone } })
      : { status: 413, data: { error: 'too-large' } };
    response.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return response.end(JSON.stringify(result.data));
  }
  if (pathname === '/review') {
    if (request.method === 'GET') return send(response, reviewPage(undefined, {}, settings, uploads));
    if (request.method !== 'POST') return send(response, confirmation('Method not allowed.', '/'), 405);
    const form = await anyFields(request);
    if (!form) return send(response, reviewPage('The submission was too large.', {}, settings, uploads), 413);
    const get = name => String(form.get(name) || '').trim();
    const draft = Object.fromEntries(['name', 'city', 'contact', 'rating', 'service', 'category', 'message', 'consent'].map(key => [key, get(key)]));
    if (get('website')) return send(response, confirmation('Your review was submitted for moderation.', '/', settings));
    const rating = Number(get('rating'));
    const contactValue = get('contact');
    if (!draft.name || draft.name.length > 120 || !draft.message || draft.message.length > 2000 || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        draft.city.length > 80 || !(validEmail(contactValue) || validPhone(contactValue)) || !form.has('consent') ||
        (draft.category && !categories.includes(draft.category))) {
      return send(response, reviewPage('Enter your name, a valid email or phone number, a rating, your review and your permission to publish it.', draft, settings, uploads), 422);
    }
    if (!records) return send(response, reviewPage('Reviews are temporarily unavailable.', draft, settings, uploads), 503);
    let photoFile;
    try {
      const photo = form.get('photo');
      if (uploads && photo instanceof File && photo.size) {
        if (photo.size > 2_000_000) throw Object.assign(new Error('large'), { user: true });
        [photoFile] = await storeFiles([photo], ['image/jpeg', 'image/png', 'image/webp'], 1);
      }
    } catch (error) {
      return send(response, reviewPage(error.user ? 'Choose a JPEG, PNG or WebP photograph up to 2 MB.' : 'Your photograph could not be saved. Try again without it.', draft, settings, uploads), 422);
    }
    try {
      const role = draft.service === 'Bought a property' ? 'Buyer' : draft.service === 'Sold a property' ? 'Seller' : '';
      const saved = await records.add('review', { name: draft.name, city: draft.city, contact: contactValue, message: draft.message, rating,
        service: draft.service, category: draft.category, role, photoFile, consent: true, status: 'Pending' });
      if (!saved) throw new Error('Review insert did not return a record');
    } catch (error) {
      console.error('Review storage failed:', error.code || error.message);
      return send(response, reviewPage('Reviews are temporarily unavailable. We could not confirm receipt.', draft, settings, uploads), 503);
    }
    await notifyStaff({ subject: 'New review awaiting approval (' + rating + '/5)', path: '/admin/reviews',
      rows: [['Name', draft.name], ['City', draft.city], ['Rating', rating + ' / 5'], ['Service', draft.service], ['Private contact', contactValue], ['Review', draft.message]] }, settings.contact);
    return send(response, confirmation('Thank you. Your review was submitted for moderation.', '/', settings));
  }

  if (request.method === 'GET' && pathname === '/consult') {
    const topic = searchParams.get('topic');
    const property = topic === 'finance' && inventory.find(item => !item.sample && item.id === searchParams.get('property'));
    const prefill = Object.fromEntries(['location', 'category', 'budget'].map(key => [key, (searchParams.get(key) || '').slice(0, 160)]));
    if (property) Object.assign(prefill, { property: property.id, propertyName: property.name, location: property.location, category: property.category, district: property.district });
    return send(response, consultPage(undefined, { ...prefill, intent: topic === 'finance' ? 'Finance' : topic === 'shortlist' ? 'Shortlist' : 'Consultation' }, settings));
  }

  if (request.method === 'POST' && pathname === '/consult') {
    const form = await fields(request);
    if (!form) return send(response, confirmation('The submission was too large.', '/', settings), 413);
    const get = name => (form.get(name) || '').trim();
    if (get('website')) return redirect(response, '/thanks?kind=consult');
    if (limited(request, 15, 600_000, 'consult')) return send(response, confirmation('Please wait before submitting another request.', '/consult', settings), 429);
    const name = get('name');
    const phone = get('phone');
    const email = get('email');
    const intent = ['Buy', 'Sell', 'Consultation', 'Finance', 'Shortlist'].includes(get('intent')) ? get('intent') : 'Consultation';
    const property = intent === 'Finance' && inventory.find(item => item.id === get('property') && !item.sample);
    if (intent === 'Finance' && get('property') && !property) return send(response, confirmation('This property is unavailable.', '/buy', settings), listingRead.failed ? 503 : 404);
    const extra = ['category', 'district', 'location', 'budget'].map(key => [key, get(key).slice(0, 160)]);
    if (!name || name.length > 120 || !validPhone(phone) || (email && (email.length > 254 || !validEmail(email))) || get('message').length > 2000 || !form.has('consent')) {
      return send(response, consultPage('Enter your name, a valid mobile number and your consent to be contacted.', { ...Object.fromEntries(form), propertyName: property?.name }, settings), 422);
    }
    const message = [...extra.filter(([, v]) => v).map(([k, v]) => k[0].toUpperCase() + k.slice(1) + ': ' + v), get('message')].filter(Boolean).join('\n');
    try {
      if (!records) throw new Error('Storage unavailable');
      const kind = ['Buy', 'Shortlist'].includes(intent) ? 'enquire' : intent === 'Sell' ? 'sell' : 'consult';
      const saved = await records.add('lead', { kind, source: intent === 'Finance' ? 'home loan assistance' : intent === 'Shortlist' ? 'shortlist' : 'consultation', name, email, phone, ...(await buyerLead(property || null)), locality: property?.location || get('location').slice(0, 160) || get('district').slice(0, 160), message, status: 'New',
        requirement: Object.fromEntries(extra), consent: true });
      if (!saved) throw new Error('Submission insert did not return a record');
    } catch (error) {
      console.error('Consultation storage failed:', error.code || error.message);
      return send(response, confirmation('Submissions are temporarily unavailable. We could not confirm receipt of your message.', '/', settings), 503);
    }
    await notifyStaff({ subject: intent === 'Finance' ? 'New home loan enquiry' : 'New consultation request — ' + intent, path: '/admin/leads', replyTo: email,
      rows: [['Name', name], ['Phone', phone], ['Email', email], ['Interested in', intent], ...extra.map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v]), ['Requirements', get('message')]] }, settings.contact);
    return redirect(response, '/thanks?kind=' + (intent === 'Shortlist' ? 'shortlist' : 'consult'));
  }

  if (pathname === '/sell') {
    // Properties can only be listed from a partner account.
    const partner = await portal.partnerFor(request);
    response.writeHead(303, { Location: partner ? '/vendor/properties' : '/partner/register?next=/vendor/properties', 'Cache-Control': 'no-store' }).end();
    return;
  }
  if (request.method === 'POST' && ['/sell', '/contact', '/enquire', '/visit'].includes(pathname)) {
    const selling = pathname === '/sell';
    const form = selling ? await anyFields(request) : await fields(request);
    if (!form) return send(response, selling ? sell('The submission was too large. Photos must total less than 3 MB.', {}, settings, uploads) : confirmation('The submission was too large.', '/', settings), 413);
    const get = name => String(form.get(name) || '').trim();
    if (get('website')) return redirect(response, '/thanks?kind=' + pathname.slice(1));
    const name = get('name');
    const email = get('email');
    const phone = get('phone');
    const visiting = pathname === '/visit';
    const needsListing = pathname === '/enquire' || visiting;
    const property = needsListing ? inventory.find(item => item.id === get('property')) : null;
    if (needsListing && listingRead.failed) return send(response, confirmation('Listings are temporarily unavailable. Please try again.', '/buy', settings), 503);
    if (needsListing && (!property || (visiting && property.sample))) return send(response, confirmation('Listing not found.', '/buy', settings), 404);
    const message = get('message');
    const requestedVisit = visiting ? get('visit') : null;
    const invalidVisit = visiting && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(requestedVisit) ||
      !(Date.parse(requestedVisit + ':00+05:30') > Date.now()));
    let submission = null;
    let incomplete = false;
    if (selling) {
      const district = get('district');
      const state = regions[get('state')] ? get('state') : 'Maharashtra';
      const taluka = regions[state]?.[district]?.includes(get('taluka')) ? get('taluka') : '';
      const village = get('village').slice(0, 160);
      const location = get('location') || [village, taluka, district].filter(Boolean).join(', ');
      const areaValue = get('areaValue') === '' ? null : Number(get('areaValue'));
      const details = Object.fromEntries(detailFields.map(([key, , , list]) => [key, get('d_' + key).slice(0, 160)])
        .filter(([key, value]) => value && (!detailFields.find(f => f[0] === key)[3] || detailFields.find(f => f[0] === key)[3].includes(value))));
      submission = { title: get('title'), location, category: get('category'), price: Number(get('price')), notes: message,
        state, district: regions[state]?.[district] ? district : '', taluka, village, areaValue, areaUnit: areaUnits.includes(get('areaUnit')) ? get('areaUnit') : 'sq ft',
        sellerType: get('sellerType').slice(0, 60), details };
      incomplete = [submission.title, location].some(value => !value || value.length > 160) || !categories.includes(submission.category) ||
        !/^[1-9][0-9]{0,11}$/.test(get('price')) || (areaValue !== null && !(areaValue > 0 && areaValue < 1e9)) ||
        !form.has('consent');
    }
    if (!name || name.length > 120 || email.length > 254 || ((!needsListing || email) && !validEmail(email)) || !validPhone(phone) ||
        message.length > 2000 || incomplete || invalidVisit || (needsListing && get('consent') !== 'on') || (!message && !selling && !needsListing)) {
      const error = invalidVisit ? 'Choose a future date and time for your visit.' : 'Check the required fields and enter valid contact details.';
      const draft = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));
      return send(response, selling ? sell(error, draft, settings, uploads) : property ? detail(property, error, draft, settings) : contact(error, draft, settings), 422);
    }
    if (selling && uploads && form instanceof FormData) {
      try {
        const photos = await storeFiles(form.getAll('photos'), ['image/jpeg', 'image/png', 'image/webp'], 6);
        const documents = (await storeFiles(form.getAll('documents'), ['application/pdf'], 3)).map(file => ({ ...file, private: true }));
        submission.media = [...photos, ...documents];
      } catch (error) {
        const draft = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));
        return send(response, sell(error.user ? 'Photos must be JPEG, PNG or WebP and documents must be PDF.' : 'Your files could not be saved. Please try again.', draft, settings, uploads), error.user ? 422 : 503);
      }
    }
    const storedMessage = selling ? JSON.stringify(submission) : message;
    try {
      if (!records) throw new Error('Storage unavailable');
      const saved = await records.add('lead', { kind: pathname.slice(1), name, email, phone,
        ...(await buyerLead(property)), source: needsListing ? (visiting ? 'property visit form' : 'property enquiry form') : pathname.slice(1), consent: form.has('consent'), message: storedMessage, requestedVisit, visitType: visiting ? get('visitType').slice(0, 40) : undefined, status: 'New' });
      if (!saved) throw new Error('Submission insert did not return a record');
    } catch (error) {
      console.error('Submission storage failed:', error.code || error.message);
      const text = 'Submissions are temporarily unavailable. We could not confirm receipt of your message.';
      const draft = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));
      return send(response, selling ? sell(text, draft, settings, uploads) : property ? detail(property, text, draft, settings) : contact(text, draft, settings), 503);
    }
    const subjects = { sell: 'New property submission', contact: 'New contact enquiry', enquire: 'New property enquiry', visit: 'New site visit request' };
    await notifyStaff({ subject: subjects[pathname.slice(1)] + (property ? ' — ' + property.name : selling ? ' — ' + submission.title : ''), path: '/admin/leads', replyTo: email,
      rows: [['Name', name], ['Phone', phone], ['Email', email], ['Property', property && property.name + ' (' + property.id + ')'],
        ['Requested visit', requestedVisit && requestedVisit.replace('T', ' ') + ' IST'], ['Visit type', visiting && get('visitType')],
        ...(selling ? [['Category', submission.category], ['Location', submission.location], ['Area', submission.areaValue && submission.areaValue + ' ' + submission.areaUnit],
          ['Expected price', '₹' + submission.price.toLocaleString('en-IN')], ['Files uploaded', submission.media?.length]] : []), ['Message', message]] }, settings.contact);
    return redirect(response, '/thanks?kind=' + pathname.slice(1));
  }

  if (request.method !== 'GET') return send(response, confirmation('Method not allowed.', '/', settings), 405);
  if (pathname === '/') {
    const reviews = (reviewRead.data || []).filter(row => row.data.status === 'Published').map(row => ({ ...row.data,
      photo: row.data.photoFile ? '/review-photo/' + row.key : row.data.photo, date: row.data.date || row.created_at.slice(0, 10) }))
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || (a.order ?? 100) - (b.order ?? 100));
    const stats = { active: published.length, sold: allListings.filter(row => row.data.status === 'Sold').length,
      locations: new Set(published.map(item => (item.district || item.location || '').trim().toLowerCase()).filter(Boolean)).size };
    return send(response, home(inventory, settings, reviews, listingRead.failed, stats));
  }
  if (listingRead.failed && (propertyPage || categoryPage || locationRoute || ['/buy', '/sitemap.xml'].includes(pathname))) {
    return send(response, confirmation('Listings are temporarily unavailable. Please try again.', '/', settings), 503);
  }
  if (pathname === '/buy' && searchParams.get('intent') === 'sell') {
    const next = new URLSearchParams([...searchParams].filter(([key, value]) => ['category', 'village'].includes(key) && value));
    response.writeHead(303, { Location: '/sell' + (next.size ? '?' + next : '') }).end();
    return;
  }
  if (pathname === '/buy') return send(response, browse(searchParams, inventory, settings));
  if (pathname === '/robots.txt') {
    const origin = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.RIVANO_PUBLIC_URL || '') ? process.env.RIVANO_PUBLIC_URL : '';
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return response.end(['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /broker', 'Disallow: /vendor', 'Disallow: /partner',
      'Disallow: /thanks', 'Disallow: /media/', 'Disallow: /review-photo/', origin ? 'Sitemap: ' + origin + '/sitemap.xml' : ''].filter(Boolean).join('\n') + '\n');
  }
  if (categoryPage) {
    const category = categories.find(item => '/category/' + categorySlug(item) === pathname);
    if (!category) return send(response, confirmation('Category not found.', '/buy', settings), 404);
    searchParams.set('category', category);
    return send(response, browse(searchParams, inventory, settings));
  }
  if (pathname === '/locations') return send(response, locationsPage(inventory, settings));
  if (pathname.startsWith('/location/')) {
    const location = s.locations.find(item => '/location/' + item.slug === pathname) ||
      activeDistricts.map(name => ({ name, slug: slugify(name) })).find(item => '/location/' + item.slug === pathname);
    if (!location) return send(response, confirmation('Location not found.', '/locations', settings), 404);
    return send(response, locationPage(location, inventory, searchParams, settings));
  }
  if (pathname === '/sitemap.xml') {
    const origin = process.env.RIVANO_PUBLIC_URL;
    if (!origin || !/^https:\/\/[a-z0-9.-]+$/i.test(origin)) return send(response, confirmation('Sitemap unavailable.', '/'), 404);
    const paths = ['/', '/buy', '/sell', '/about', '/contact', '/resources', '/locations', '/review', '/privacy', '/terms',
      ...categories.map(category => '/category/' + categorySlug(category)),
      ...s.locations.map(item => '/location/' + item.slug)];
    const urls = paths.map(path => '<url><loc>' + escape(origin + path) + '</loc></url>').concat(published.map(item =>
      '<url><loc>' + escape(origin + '/property/' + item.id) + '</loc>' + (item.created ? '<lastmod>' + escape(String(item.created).slice(0, 10)) + '</lastmod>' : '') + '</url>'));
    response.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return response.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>');
  }
  if (pathname === '/sell') {
    const prefill = { category: categories.includes(searchParams.get('category')) ? searchParams.get('category') : '', village: (searchParams.get('village') || '').slice(0, 160) };
    return send(response, sell(undefined, prefill, settings, uploads));
  }
  if (pathname === '/contact') return send(response, contact(undefined, {}, settings));
  if (pathname === '/about') return send(response, about(settings));
  if (pathname === '/resources') return send(response, resourcesPage(settings));
  if (pathname === '/privacy' || pathname === '/terms') return send(response, legalPage(pathname.slice(1), settings));
  if (pathname === '/thanks') {
    const message = Object.assign(Object.create(null), {
      sell: 'Thank you. Your property submission was received and will be reviewed by our team.',
      visit: 'Visit request received. Your visit is awaiting confirmation. The Rivano team will contact you to confirm the time.',
      shortlist: 'Shortlist request received. A Rivano advisor will contact you to discuss suitable properties.',
      consult: 'Thank you. Your request was received and a property advisor will contact you.',
    })[searchParams.get('kind')] || 'Thank you. Your enquiry was received.';
    return send(response, confirmation(message, '/buy', settings));
  }
  if (propertyPage) {
    const property = inventory.find(item => pathname === '/property/' + item.id);
    const sold = !property && allListings.find(row => pathname === '/property/' + row.key && row.data.status === 'Sold');
    if (sold) {
      const available = inventory.filter(item => !item.sample);
      const similar = available.filter(item => item.category === sold.data.category);
      return send(response, browse(new URLSearchParams(), similar.length ? similar : available, settings,
        { title: 'This property is no longer available', text: similar.length ? 'Explore similar properties for sale.' : 'Explore other properties for sale.' }), 410);
    }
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
      const others = inventory.filter(item => item.id !== property.id);
      const similar = [...others.filter(item => item.category === property.category), ...others.filter(item => item.category !== property.category && item.district && item.district === property.district)].slice(0, 3);
      return send(response, detail(property, undefined, {}, settings, similar));
    }
  }
  send(response, layout('Page not found', '<section class="wrap page confirm"><h1>Page not found</h1><a class="button" href="/buy">Browse properties</a><p class="muted">Followed a broken link? Tell us at <a href="mailto:' + escape(s.emails.support) + '">' + escape(s.emails.support) + '</a>.</p></section>', settings), 404);
}

function redirect(response, location) {
  response.writeHead(303, { Location: location }).end();
}

export function createRequestHandler(records, serveAsset, secure = false) {
  const portal = operations(records, { fields, uploadFields, anyFields, secure });
  return async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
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
