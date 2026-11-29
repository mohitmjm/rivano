import { categories, listings } from './listings.js';
import { home, browse, detail, sell, contact, confirmation, layout } from './views.js';

function send(response, content, status = 200) {
  response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(content);
}

async function fields(request) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 16384) return null;
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

async function handle(request, response, saveRequest, serveAsset) {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  if (serveAsset && await serveAsset(pathname, request, response)) return;
  if (request.method === 'POST' && ['/sell', '/contact', '/enquire'].includes(pathname)) {
    const form = await fields(request);
    if (!form) return send(response, confirmation('The submission was too large.', '/'), 413);
    const get = name => (form.get(name) || '').trim();
    const name = get('name');
    const email = get('email');
    const phone = get('phone');
    const property = pathname === '/enquire' ? listings.find(item => item.id === get('property')) : null;
    if (pathname === '/enquire' && !property) return send(response, confirmation('Listing not found.', '/buy'), 404);
    const selling = pathname === '/sell';
    const values = selling ? ['title', 'location', 'category', 'price'].map(get) : [];
    const message = get('message');
    const incomplete = selling && (values.some(value => !value || value.length > 160) ||
      !categories.includes(values[2]) || !/^[1-9][0-9]{0,11}$/.test(values[3]));
    if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^\+?[\d\s()-]{7,22}$/.test(phone) || phone.replace(/\D/g, '').length < 7 ||
        message.length > 2000 || incomplete || (!message && !selling)) {
      const error = 'Check the required fields and enter valid contact details.';
      const draft = Object.fromEntries(form);
      return send(response, selling ? sell(error, draft) : property ? detail(property, error, draft) : contact(error, draft), 422);
    }
    const storedMessage = selling ? JSON.stringify({ title: values[0], location: values[1], category: values[2], price: Number(values[3]), notes: message }) : message;
    try {
      await saveRequest({ kind: pathname.slice(1), name, email, phone, property_id: property?.id ?? null, message: storedMessage });
    } catch (error) {
      console.error('Submission storage failed:', error.code || error.name);
      const message = 'Submissions are temporarily unavailable. We could not confirm receipt of your message.';
      const draft = Object.fromEntries(form);
      return send(response, selling ? sell(message, draft) : property ? detail(property, message, draft) : contact(message, draft), 503);
    }
    response.writeHead(303, { Location: '/thanks?kind=' + pathname.slice(1) }).end();
    return;
  }

  if (request.method !== 'GET') return send(response, confirmation('Method not allowed.', '/'), 405);
  if (pathname === '/') return send(response, home());
  if (pathname === '/buy') return send(response, browse(searchParams));
  if (pathname === '/sell') return send(response, sell());
  if (pathname === '/contact') return send(response, contact());
  if (pathname === '/thanks') {
    const message = searchParams.get('kind') === 'sell' ? 'Your property submission was received.' : 'Your enquiry was received.';
    return send(response, confirmation(message, '/buy'));
  }
  if (pathname.startsWith('/property/')) {
    const property = listings.find(item => pathname === '/property/' + item.id);
    if (property) return send(response, detail(property));
  }
  send(response, layout('Page not found', '<section class="wrap page"><h1>Page not found</h1><a href="/buy">Browse properties</a></section>'), 404);
}

export function createRequestHandler(saveRequest, serveAsset) {
  return async (request, response) => {
    try {
      await handle(request, response, saveRequest, serveAsset);
    } catch (error) {
      console.error(error.code || error.name);
      if (!response.headersSent && !response.destroyed) send(response, confirmation('Something went wrong. Please try again.', '/'), 500);
      else response.destroy();
    }
  };
}
