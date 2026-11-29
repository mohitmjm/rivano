import { authFor, checkPassword, hashPassword } from './auth.js';
import { detectFile, driveEnabled, readDriveFile, uploadToDrive } from './drive.js';
import { categories, categorySlug } from './listings.js';
import { escape, layout } from './views.js';

const roles = ['admin', 'broker', 'vendor'];
const leadStatuses = ['New', 'Assigned', 'Contacted', 'Interested', 'Follow-up Scheduled', 'Site Visit Scheduled', 'Negotiation', 'Converted', 'Lost', 'Closed'];
const listingStatuses = ['Draft', 'Pending', 'Published', 'Rejected', 'Sold', 'Archived'];
const response = (res, status, title, body) => {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(layout(title, '<section class="wrap page workspace"><h1>' + escape(title) + '</h1>' + body + '</section>'));
};
const redirect = (res, location, headers = {}) => res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...headers }).end();
const input = (name, title, value = '', type = 'text', attributes = 'required') =>
  `<label>${title}<input name="${name}" type="${type}" value="${escape(value)}" ${attributes}></label>`;
const options = (name, title, values, selected) =>
  `<label>${title}<select name="${name}">${values.map(value => `<option${value === selected ? ' selected' : ''}>${escape(value)}</option>`).join('')}</select></label>`;
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${escape(value)}">`;
const form = (path, body, button, csrf) =>
  `<form class="entry" method="post" action="${path}">${csrf ? hidden('csrf', csrf) : ''}${body}<button class="button">${button}</button></form>`;
const text = (name, title, value = '') =>
  `<label>${title}<textarea name="${name}" maxlength="2000" rows="3">${escape(value)}</textarea></label>`;
const card = (title, body) => `<article class="ops-card"><h3>${escape(title)}</h3>${body}</article>`;
const dateInput = (name, label, value = '') => input(name, label, value, 'datetime-local', '');
const info = value => '<p>' + escape(value || '—') + '</p>';
const versionField = row => hidden('version', row.version);
const slug = value => /^[a-z0-9-]{1,100}$/.test(value);

export function operations(records, { secure = false, fields, uploadFields }) {
  const secret = process.env.RIVANO_SESSION_SECRET;
  const auth = authFor(secret, secure);
  const adminEmail = process.env.RIVANO_ADMIN_EMAIL?.trim().toLowerCase();

  function canAccess(user, role) {
    return user?.data.status === 'Active' && user.data.roles.includes(role);
  }

  async function userFor(req) {
    const session = auth.session(req);
    return [session, session ? await records.one('account', session.email) : null];
  }

  function loginPage(res, role, error = '') {
    response(res, error ? 401 : 200, role + ' sign in', (error ? info(error) : '') +
      form('/' + role + '/login', input('email', 'Email', '', 'email', 'required autocomplete="username"') +
        input('password', 'Password', '', 'password', 'required autocomplete="current-password"'), 'Sign in') +
      (role === 'admin' ? '' : `<p><a href="/${role}/register">Apply for access</a></p>`));
  }

  function applyPage(res, role) {
    response(res, 200, role + ' registration', form('/' + role + '/register',
      input('name', 'Full name') + input('email', 'Email', '', 'email') + input('phone', 'Phone', '', 'tel') +
      input('company', 'Business or agency') + input('location', 'Operating location') +
      text('profile', 'Experience, specialisations and registration details') +
      input('password', 'Password (at least 12 characters)', '', 'password', 'required minlength="12" autocomplete="new-password"'),
      'Submit application'));
  }

  function listingForm(role, csrf, row) {
    const item = row?.data || {};
    const editable = role === 'admin' ? listingStatuses : ['Draft', 'Pending', 'Sold'];
    return form('/' + role + '/property', (row ? hidden('id', row.key) + versionField(row) : '') +
      input('name', 'Property name', item.name) + input('location', 'Location', item.location) +
      options('category', 'Category', categories, item.category) + input('price', 'Price in INR', item.price, 'number', 'required min="1"') +
      input('area', 'Area with units', item.area) + input('specs', 'Specifications', item.specs, 'text', '') +
      input('photo', 'Cover photo HTTPS URL', item.photo, 'url', '') +
      input('rera', 'RERA registration number, where applicable', item.rera, 'text', '') +
      text('description', 'Description', item.description) + options('status', 'Status', editable, item.status) +
      (role === 'admin' ? input('owner', 'Vendor account email', item.owner, 'email', '') +
        input('order', 'Display order', item.order ?? 100, 'number', 'required min="0"') +
        '<label><span><input type="checkbox" name="featured"' + (item.featured ? ' checked' : '') + '> Featured</span></label>' +
        '<label><span><input type="checkbox" name="verified"' + (item.verified ? ' checked' : '') + '> Verified</span></label>' : ''),
      row ? 'Save changes' : 'Add property', csrf);
  }

  function mediaForm(role, csrf, row) {
    if (!driveEnabled()) return '';
    const files = (row.data.media || []).map(file =>
      `<li><a href="/${role}/media?id=${row.key}&file=${encodeURIComponent(file.id)}">${escape(file.name)}</a></li>`).join('');
    return `${files ? '<ul>' + files + '</ul>' : ''}<form class="entry" method="post" enctype="multipart/form-data" action="/${role}/media">
      ${hidden('csrf', csrf)}${hidden('id', row.key)}
      <label>Upload JPEG, PNG, WebP or PDF (up to 3 MB)<input name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" required></label>
      <button class="button">Upload to Drive</button></form>`;
  }

  function leadCard(row, role, csrf, brokers, duplicate) {
    const lead = row.data;
    const contacts = [lead.name, lead.email, lead.phone].filter(Boolean).join(' · ');
    const assignment = role === 'admin'
      ? options('assigned', 'Assigned broker', ['', ...brokers], lead.assigned) : '';
    const commission = role === 'admin' ? '<fieldset><legend>Commission (INR)</legend>' +
      ['dealValue', 'brokerCommission', 'rivanoCommission'].map((key, index) =>
        input(key, ['Deal value', 'Broker commission', 'Rivano commission'][index], lead.commission?.[key], 'number', 'min="0" max="999999999999"')).join('') +
      options('payment', 'Payment status', ['Unrecorded', 'Pending', 'Part paid', 'Paid'], lead.commission?.payment) + '</fieldset>' : '';
    return card(lead.kind + ' · ' + lead.status, info(contacts) + info(lead.message) +
      (duplicate ? info('Possible duplicate based on contact details.') : '') +
      (role === 'admin' && lead.kind === 'sell' && !lead.listing
        ? form('/admin/seller-draft', hidden('id', row.key) + versionField(row), 'Create property draft', csrf) : '') +
      (lead.listing ? info('Draft property ID: ' + lead.listing) : '') +
      (lead.property_id ? info('Property: ' + lead.property_id) : '') +
      (lead.requestedVisit ? info('Requested visit: ' + lead.requestedVisit.replace('T', ' ') + ' IST') : '') +
      (lead.visit ? info('Visit: ' + lead.visit.replace('T', ' ') + ' IST') : '') +
      ((lead.activity || []).map(entry => info([entry.at, entry.status, entry.note].filter(Boolean).join(' · '))).join('')) +
      form('/' + role + '/lead', hidden('id', row.key) + versionField(row) + assignment + commission +
        options('status', 'Lead status', leadStatuses, lead.status) + text('note', 'Activity note') +
        dateInput('followUp', 'Follow-up (IST)', lead.followUp) + dateInput('visit', 'Site visit (IST)', lead.visit || lead.requestedVisit),
        'Save lead', csrf));
  }

  async function dashboard(res, role, user, csrf, page, search) {
    const admin = role === 'admin';
    const vendor = role === 'vendor';
    const links = admin ? ['dashboard', 'leads', 'properties', 'accounts', 'reviews', 'content'] :
      vendor ? ['dashboard', 'properties', 'profile'] : ['dashboard', 'leads', 'properties', 'site-visits', 'follow-ups', 'profile'];
    const nav = '<nav class="ops-nav">' + links.map(item => `<a href="/${role}/${item}">${item.replace('-', ' ')}</a>`).join('') +
      '</nav>' + form('/' + role + '/logout', '', 'Sign out', csrf);
    const leadRows = vendor ? [] : (await records.all('lead')).filter(row => admin || row.data.assigned === user.key);
    const itemRows = (await records.all('listing')).filter(row => admin || (vendor ? row.data.owner === user.key : row.data.status === 'Published'));
    const accounts = admin ? await records.all('account') : [];
    const brokers = accounts.filter(row => canAccess(row, 'broker')).map(row => row.key);
    let body;
    if (page === 'properties') {
      const viewCounts = admin || vendor ? new Map((await records.all('views')).map(row => [row.key, row.data.count])) : new Map();
      const enquiryCounts = vendor || admin ? await records.all('lead') : [];
      body = (admin || vendor ? card('Add property', listingForm(role, csrf)) : '') + itemRows.map(row =>
        card(row.data.name, info(row.data.status) + (admin || vendor
          ? info(enquiryCounts.filter(lead => lead.data.property_id === row.key).length + ' enquiries · ' + (viewCounts.get(row.key) || 0) + ' views') + listingForm(role, csrf, row) + mediaForm(role, csrf, row)
          : `<a href="/property/${row.key}">View listing</a>`))).join('');
    } else if (page === 'leads' || page === 'site-visits' || page === 'follow-ups') {
      const filter = search.get('q')?.trim().toLowerCase();
      const rows = leadRows.filter(row => {
        if (page === 'site-visits' && !row.data.visit) return false;
        if (page === 'follow-ups' && !row.data.followUp) return false;
        return !filter || [row.data.name, row.data.email, row.data.phone, row.data.status].some(value => value?.toLowerCase().includes(filter));
      });
      const counts = new Map();
      const identity = lead => [lead.email?.trim().toLowerCase(), lead.phone?.replace(/\D/g, '').slice(-10)].filter(Boolean);
      if (admin) for (const row of leadRows) for (const key of identity(row.data)) counts.set(key, (counts.get(key) || 0) + 1);
      body = `<form action="/${role}/leads" class="entry">${input('q', 'Search leads', filter || '', 'search', '')}<button class="button">Search</button></form>` +
        (admin ? '<p><a href="/admin/export">Export CSV</a></p>' + card('Add lead', form('/admin/lead',
          options('kind', 'Type', ['enquire', 'sell']) + input('name', 'Name') + input('email', 'Email', '', 'email') +
          input('phone', 'Phone', '', 'tel') + text('message', 'Requirements'), 'Add lead', csrf)) : '') +
        (rows.length ? rows.map(row => leadCard(row, role, csrf, brokers, admin && identity(row.data).some(key => counts.get(key) > 1))).join('') : info('No matching leads.'));
    } else if (page === 'accounts' && admin) {
      body = accounts.filter(row => row.key !== adminEmail).map(row => card(row.data.name, info(row.key) +
        info([row.data.phone, row.data.company, row.data.location, row.data.profile].filter(Boolean).join(' · ')) +
        form('/admin/account', hidden('email', row.key) + versionField(row) + options('status', 'Account status', ['Pending', 'Active', 'Suspended', 'Rejected'], row.data.status) +
          ['broker', 'vendor'].map(item => `<label><span><input type="checkbox" name="${item}"${row.data.roles.includes(item) ? ' checked' : ''}> ${item}</span></label>`).join(''),
        'Save account', csrf))).join('') || info('No partner applications.');
    } else if (page === 'reviews' && admin) {
      body = card('Add a customer review', form('/admin/review',
        input('name', 'Public customer name') + input('rating', 'Rating out of 5', '', 'number', 'required min="1" max="5"') +
        text('message', 'Customer review') + input('service', 'Property category or service', '', 'text', '') +
        input('photo', 'Customer photo HTTPS URL, with consent', '', 'url', '') +
        options('status', 'Review status', ['Pending', 'Published']) + input('order', 'Display order', 100, 'number', 'min="0"'),
        'Add review', csrf)) + (await records.all('review')).map(row => card(row.data.name, info(row.data.rating + ' / 5') + info(row.data.message) +
        form('/admin/review', hidden('id', row.key) + versionField(row) + options('status', 'Review status', ['Pending', 'Published', 'Rejected', 'Archived'], row.data.status) +
          input('order', 'Display order', row.data.order ?? 100, 'number', 'min="0"') +
          '<label><span><input type="checkbox" name="feature"' + (row.data.featured ? ' checked' : '') + '> Feature review</span></label>',
          'Save review', csrf))).join('') || info('No customer reviews.');
    } else if (page === 'content' && admin) {
      const settings = await records.one('settings', 'website');
      const content = settings?.data || {};
      body = form('/admin/content', (settings ? versionField(settings) : '') + input('headline', 'Homepage headline', content.headline, 'text', '') +
        text('intro', 'Homepage introduction', content.intro) + text('about', 'About Rivano', content.about) +
        text('faq', 'Frequently asked questions', content.faq) + input('contact', 'Public contact email', content.contact, 'email', '') +
        input('whatsapp', 'WhatsApp number with country code', content.whatsapp, 'tel', '') +
        input('hero', 'Hero image HTTPS URL', content.hero, 'url', '') +
        input('social', 'Public social profile HTTPS URL', content.social, 'url', '') +
        text('banner', 'Homepage banner', content.banner) + text('footer', 'Footer text', content.footer) +
        categories.map(category => text('category-' + categorySlug(category), category + ' introduction',
          content.categories?.[categorySlug(category)])).join(''), 'Save website content', csrf);
    } else if (page === 'profile') {
      body = info(user.data.name) + info(user.key) + info(user.data.company) + info(user.data.location);
    } else {
      const viewCounts = admin ? await records.all('views') : [];
      const mostViewed = viewCounts.toSorted((a, b) => b.data.count - a.data.count).slice(0, 5);
      body = '<div class="ops-grid">' + [
        ['Properties', itemRows.length], ['Published properties', itemRows.filter(row => row.data.status === 'Published').length],
        ['Pending listings', itemRows.filter(row => row.data.status === 'Pending').length],
        ...(!vendor ? [['Buyer leads', leadRows.filter(row => row.data.kind !== 'sell').length], ['Seller leads', leadRows.filter(row => row.data.kind === 'sell').length],
          ['Follow-ups', leadRows.filter(row => row.data.followUp).length], ['Site visits', leadRows.filter(row => row.data.visit).length],
          ['Converted leads', leadRows.filter(row => row.data.status === 'Converted').length]] : []),
        ...(admin ? [['Active brokers', brokers.length], ['Active vendors', accounts.filter(row => canAccess(row, 'vendor')).length]] : []),
      ].map(([label, count]) => card(label, info(String(count)))).join('') + '</div>' +
        (admin ? card('Most-viewed properties', mostViewed.map(item => info((itemRows.find(row => row.key === item.key)?.data.name || item.key) + ' · ' + item.data.count + ' views')).join('') || info('No recorded property views.')) +
          card('Lead conversion rate', info((leadRows.length ? (100 * leadRows.filter(row => row.data.status === 'Converted').length / leadRows.length).toFixed(1) : '0') + '%')) : '');
    }
    response(res, 200, role + ' workspace', nav + '<div class="ops-body">' + body + '</div>');
  }

  return async function handleOperations(req, res, pathname, search) {
    const [, role, page = 'dashboard', trailing] = pathname.split('/');
    if (!roles.includes(role)) return false;
    if (trailing !== undefined) return response(res, 404, 'Page not found', ''), true;
    if (!records || !secret || secret.length < 32) return response(res, 503, 'Portal setup required', info('Contact the site administrator.')), true;
    const isPost = req.method === 'POST';
    if (!isPost && req.method !== 'GET') return response(res, 405, 'Method not allowed', ''), true;
    if (isPost && (req.headers['sec-fetch-site'] === 'cross-site' ||
      (req.headers.origin && req.headers.origin !== (secure ? 'https://' : 'http://') + req.headers.host))) {
      return response(res, 403, 'Request blocked', ''), true;
    }
    const [session, user] = await userFor(req);
    const publicAccess = page === 'login' || (page === 'register' && role !== 'admin');
    if (!publicAccess && !canAccess(user, role)) {
      if (user) response(res, 403, 'Access denied', '');
      else redirect(res, '/' + role + '/login');
      return true;
    }
    const body = isPost ? await (page === 'media' && role !== 'broker' ? uploadFields(req) : fields(req)) : null;
    if (isPost && !body) return response(res, 413, 'Request too large', ''), true;
    const get = (name, limit = 2000) => String(body.get(name) || '').trim().slice(0, limit);
    const fail = (message, status = 422) => response(res, status, message, `<a href="/${role}/dashboard">Return to workspace</a>`);
    if (page === 'login') {
      if (!isPost) return loginPage(res, role), true;
      const email = get('email', 254).toLowerCase();
      const password = body.get('password') || '';
      let account = email ? await records.one('account', email) : null;
      if (!account && role === 'admin' && email && email === adminEmail && process.env.RIVANO_ADMIN_PASSWORD?.length >= 12 &&
          await checkPassword(password.slice(0, 256), await hashPassword(process.env.RIVANO_ADMIN_PASSWORD))) {
        await records.add('account', { name: 'Administrator', roles: ['admin'], status: 'Active', password: await hashPassword(password) }, email);
        account = await records.one('account', email);
      }
      if (password.length <= 256 && await checkPassword(password, account?.data.password) && canAccess(account, role)) {
        redirect(res, '/' + role + '/dashboard', { 'Set-Cookie': auth.cookie(email) });
      } else loginPage(res, role, 'Sign-in failed. Check your credentials or account approval.');
      return true;
    }

    if (page === 'register' && role !== 'admin') {
      if (!isPost) return applyPage(res, role), true;
      const email = get('email', 254).toLowerCase();
      const password = body.get('password') || '';
      const name = get('name', 120);
      if (!name || !/^[^\s@,()]+@[^\s@,()]+\.[^\s@,()]+$/.test(email) || password.length < 12 || password.length > 256 ||
          !get('phone', 30) || !get('company', 160) || !get('location', 160) || email === adminEmail) {
        return fail('Check your application details'), true;
      }
      await records.add('account', { name, phone: get('phone', 30), company: get('company', 160), location: get('location', 160),
        profile: get('profile'), password: await hashPassword(password), roles: [role], status: 'Pending' }, email);
      response(res, 202, 'Application received', info('An administrator reviews partner applications before access is enabled.'));
      return true;
    }

    if (page === 'media' && role !== 'broker') {
      if (!driveEnabled()) return fail('Google Drive is unavailable', 503), true;
      if (isPost && get('csrf') !== session.csrf) return fail('Session check failed', 403), true;
      const itemId = isPost ? get('id', 100) : search.get('id') || '';
      const item = slug(itemId) && await records.one('listing', itemId);
      if (!item || (role === 'vendor' && item.data.owner !== user.key)) return fail('Property not found', 404), true;
      if (!isPost) {
        const file = item.data.media?.find(entry => entry.id === search.get('file'));
        if (!file) return fail('File not found', 404), true;
        const resource = await readDriveFile(file.id);
        res.writeHead(200, { 'Content-Type': file.type, 'Content-Disposition': 'attachment', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(Buffer.from(await resource.arrayBuffer()));
        return true;
      }
      const file = body.get('file');
      if (!(file instanceof File) || file.size > 3_000_000 || !file.size || (item.data.media?.length || 0) >= 20) return fail('Choose a file up to 3 MB. A listing may contain 20 files.'), true;
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = detectFile(bytes);
      if (!type) return fail('Choose a JPEG, PNG, WebP or PDF'), true;
      let uploaded;
      try {
        uploaded = await uploadToDrive(bytes, type);
      } catch {
        return fail('Drive could not save the file', 503), true;
      }
      const status = role === 'vendor' && item.data.status === 'Published' ? 'Pending' : item.data.status;
      const attached = await records.update(item, { ...item.data, status, media: [...(item.data.media || []), { ...uploaded, name: file.name.slice(0, 150) }] });
      if (!attached) return fail('The file was uploaded to Drive, but the listing changed before it could be attached.', 409), true;
      return redirect(res, '/' + role + '/properties'), true;
    }
    if (!isPost && page === 'export' && role === 'admin') {
      const cell = value => '"' + String(value ?? '').replace(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/, match => "'" + match).replaceAll('"', '""') + '"';
      const columns = ['kind', 'name', 'email', 'phone', 'property_id', 'message', 'status', 'assigned'];
      const rows = await records.all('lead');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="rivano-leads.csv"', 'Cache-Control': 'no-store' });
      res.end([columns.join(','), ...rows.map(row => columns.map(column => cell(row.data[column])).join(','))].join('\r\n'));
      return true;
    }
    if (!isPost) {
      const pages = role === 'admin' ? ['dashboard', 'leads', 'properties', 'accounts', 'reviews', 'content'] :
        role === 'vendor' ? ['dashboard', 'properties', 'profile'] : ['dashboard', 'leads', 'properties', 'site-visits', 'follow-ups', 'profile'];
      if (!pages.includes(page)) return fail('Page not found', 404), true;
      await dashboard(res, role, user, session.csrf, page, search);
      return true;
    }
    if (get('csrf') !== session.csrf) return fail('Session check failed', 403), true;
    if (page === 'logout') return redirect(res, '/' + role + '/login', { 'Set-Cookie': auth.cookie() }), true;

    if (role === 'admin' && page === 'seller-draft') {
      const key = get('id', 100);
      const lead = slug(key) && await records.one('lead', key);
      if (!lead || lead.data.kind !== 'sell') return fail('Seller submission not found', 404), true;
      if (get('version') !== String(lead.version)) return fail('This record changed. Reload and try again.', 409), true;
      let submission;
      try { submission = JSON.parse(lead.data.message); } catch { return fail('This lead has no structured property submission'), true; }
      if (!submission?.title || !categories.includes(submission.category)) return fail('This lead has no structured property submission'), true;
      const listing = 'seller-' + key;
      await records.add('listing', { name: submission.title, location: submission.location, category: submission.category,
        price: submission.price, description: submission.notes, status: 'Draft', order: 100 }, listing);
      await records.update(lead, { ...lead.data, listing });
      return redirect(res, '/admin/properties'), true;
    }

    let row;
    let value;
    let bucket;
    let next;
    const id = get('id', 100);
    if (id && !slug(id)) return fail('Invalid record'), true;
    if (page === 'property' && role !== 'broker') {
      bucket = 'listing';
      next = 'properties';
      row = id ? await records.one(bucket, id) : null;
      if (id && (!row || (role === 'vendor' && row.data.owner !== user.key))) return fail('Property not found', 404), true;
      const status = get('status');
      const price = Number(get('price'));
      const photo = get('photo');
      if (!get('name') || !get('location') || !get('area') || !get('description') ||
          !Number.isSafeInteger(price) || price < 1 || !categories.includes(get('category')) ||
          !listingStatuses.includes(status) || (role === 'vendor' && !['Draft', 'Pending', 'Sold'].includes(status)) ||
          (photo && !validHttps(photo))) return fail('Check the property details'), true;
      value = { media: row?.data.media || [], name: get('name', 160), location: get('location', 160), category: get('category'), price, area: get('area', 80),
        specs: get('specs', 160), description: get('description'), rera: get('rera', 120), photo, status, owner: role === 'vendor' ? user.key : get('owner', 254).toLowerCase(),
        featured: role === 'admin' && body.has('featured'), verified: role === 'admin' && body.has('verified'),
        order: role === 'admin' ? Math.max(0, Number(get('order')) || 0) : row?.data.order ?? 100 };
    } else if (page === 'lead' && role !== 'vendor') {
      bucket = 'lead';
      next = 'leads';
      row = id ? await records.one(bucket, id) : null;
      if (id && (!row || (role === 'broker' && row.data.assigned !== user.key))) return fail('Lead not found', 404), true;
      if (!row) {
        if (role !== 'admin' || !['enquire', 'sell'].includes(get('kind')) || !get('name') || !get('email') || !get('phone')) return fail('Check the lead details'), true;
        value = { kind: get('kind'), name: get('name', 120), email: get('email', 254), phone: get('phone', 30), message: get('message'), status: 'New' };
      } else {
        const assigned = role === 'admin' ? get('assigned', 254) : row.data.assigned;
        if (role === 'admin' && assigned && !canAccess(await records.one('account', assigned), 'broker')) return fail('Choose an active broker'), true;
        const status = get('status');
        const visit = get('visit', 20);
        const followUp = get('followUp', 20);
        if (!leadStatuses.includes(status) || [visit, followUp].some(date => date && !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date))) return fail('Check the lead status and dates'), true;
        let commission = row.data.commission;
        if (role === 'admin') {
          const payment = get('payment') || 'Unrecorded';
          const amounts = Object.fromEntries(['dealValue', 'brokerCommission', 'rivanoCommission'].map(key =>
            [key, get(key) === '' ? null : Number(get(key))]));
          if (!['Unrecorded', 'Pending', 'Part paid', 'Paid'].includes(payment) ||
              Object.values(amounts).some(amount => amount !== null && (!Number.isSafeInteger(amount) || amount < 0 || amount > 999999999999))) return fail('Check the commission details'), true;
          commission = { ...amounts, payment };
        }
        value = { ...row.data, assigned, status, visit, followUp, commission,
          activity: [...(row.data.activity || []), { actor: user.key, at: new Date().toISOString(), status, assigned, note: get('note') }] };
      }
    } else if (role === 'admin' && page === 'account') {
      bucket = 'account';
      next = 'accounts';
      const email = get('email', 254);
      row = email && await records.one(bucket, email);
      const status = get('status');
      const permissions = ['broker', 'vendor'].filter(item => body.has(item));
      if (!row || row.data.roles.includes('admin') || !['Pending', 'Active', 'Suspended', 'Rejected'].includes(status) || !permissions.length) return fail('Check the account details'), true;
      value = { ...row.data, status, roles: permissions };
    } else if (role === 'admin' && page === 'review') {
      bucket = 'review';
      next = 'reviews';
      row = id ? await records.one(bucket, id) : null;
      const status = get('status');
      if ((id && !row) || !['Pending', 'Published', 'Rejected', 'Archived'].includes(status)) return fail('Review not found', 404), true;
      let review = row?.data;
      if (!review) {
        const rating = Number(get('rating'));
        if (!get('name') || !get('message') || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
            (get('photo') && !validHttps(get('photo')))) return fail('Check the review details'), true;
        review = { name: get('name', 120), rating, message: get('message'), service: get('service', 160), photo: get('photo') };
      }
      value = { ...review, status, order: Math.max(0, Number(get('order')) || 0), featured: body.has('feature') };
    } else if (role === 'admin' && page === 'content') {
      bucket = 'settings';
      next = 'content';
      row = await records.one(bucket, 'website');
      value = Object.fromEntries(['headline', 'intro', 'about', 'faq', 'contact', 'whatsapp', 'hero', 'footer', 'social', 'banner'].map(item => [item, get(item)]));
      value.categories = Object.fromEntries(categories.map(category => {
        const key = categorySlug(category);
        return [key, get('category-' + key)];
      }));
      if ((value.social && !validHttps(value.social)) || (value.whatsapp && !/^\d{8,15}$/.test(value.whatsapp)) || (value.hero && !validHttps(value.hero))) return fail('Check the WhatsApp number and hero image'), true;
    } else return fail('Page not found', 404), true;
    if (row && get('version') !== String(row.version)) return fail('This record changed. Reload and try again.', 409), true;
    const result = row ? await records.update(row, value) : await records.add(bucket, value, bucket === 'settings' ? 'website' : undefined);
    if (!result) fail('This record changed. Reload and try again.', 409);
    else redirect(res, '/' + role + '/' + next);
    return true;
  };
}

export function validHttps(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
