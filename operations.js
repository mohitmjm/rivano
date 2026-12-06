import { createHash, randomUUID } from 'node:crypto';
import { authFor, checkPassword, hashPassword } from './auth.js';
import { detectFile, driveEnabled, readDriveFile, uploadToDrive } from './drive.js';
import { canReadMedia, deleteMedia, mediaEnabled, readMedia, uploadMedia } from './media.js';
import { areaUnits, categories, categoryKind, categorySlug } from './listings.js';
import { detailFields, emailDefinitions, homeSections, regions, services, statDefinitions } from './site-data.js';
import { escape, icon, layout } from './views.js';
import { notifyStaff, notifyVendorApproval } from './notify.js';

const roles = ['admin', 'broker', 'vendor'];
const leadStatuses = ['New', 'Assigned', 'Contacted', 'Interested', 'Follow-up Scheduled', 'Site Visit Scheduled', 'Site Visit Completed', 'Negotiation', 'Converted', 'Lost', 'Closed'];
const listingPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'];
const listingPhotoLimit = 6;
const listingPhotoBytes = 4_000_000;
const listingUploadBodyBytes = 4_350_000;
const removedListing = item => ['Deleting', 'Deleted'].includes(item.status);
const listingStatuses = ['Draft', 'Pending', 'Published', 'Corrections requested', 'Rejected', 'Sold', 'Archived'];
const partnerPages = {
  admin: ['dashboard', 'leads', 'properties', 'vendors', 'accounts', 'reviews', 'content', 'activity'],
  broker: ['dashboard', 'leads', 'lead-pool', 'properties', 'site-visits', 'follow-ups', 'commissions', 'profile'],
  vendor: ['dashboard', 'properties', 'buyer-interest', 'performance', 'profile'],
};
const workspaceIcons = {
  dashboard: 'board', properties: 'home', 'buyer-interest': 'chat', performance: 'chart', profile: 'partners',
  vendors: 'partners', accounts: 'shield', leads: 'mail', 'lead-pool': 'search', 'site-visits': 'calendar',
  'follow-ups': 'clock', commissions: 'rupee', reviews: 'smile', content: 'doc', activity: 'chart',
};
const vendorActions = {
  Pending: [['Active', 'Approve vendor'], ['Rejected', 'Reject application']],
  Active: [['Suspended', 'Suspend access']],
  Suspended: [['Active', 'Restore access']],
  Rejected: [['Active', 'Approve vendor']],
};
const partnerTabs = [
  { key: 'properties', role: 'vendor', label: 'My Properties', glyph: 'home' },
  { key: 'leads', role: 'broker', label: 'My Leads', glyph: 'mail' },
];
// Unified partner workspace: the same tabs for every partner. Pages keep their
// server-side role checks; a tab the account cannot use yet shows an approval note.
const partnerMenu = [
  ['dashboard', 'partner', 'Dashboard'], ['properties', 'vendor', 'My Properties'], ['buyer-interest', 'vendor', 'Buyer Interest'],
  ['performance', 'vendor', 'Performance'], ['leads', 'broker', 'Leads'], ['lead-pool', 'broker', 'Lead Pool'],
  ['site-visits', 'broker', 'Site Visits'], ['follow-ups', 'broker', 'Follow-ups'], ['commissions', 'broker', 'Commissions'],
  ['profile', 'partner', 'Profile'],
];
const verifiedDocsLimit = 5;
const partnerPasswordMinimum = 8;
const partnerPasswordHint = 'at least ' + partnerPasswordMinimum + ' characters';
const newPasswordAttributes = `required minlength="${partnerPasswordMinimum}" maxlength="256" autocomplete="new-password"`;
const dateTime = value => value && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) && Number.isFinite(Date.parse(value + ':00+05:30'));
const response = (res, status, title, body) => {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(layout(title, '<section class="wrap page workspace"><h1>' + escape(title) + '</h1>' + body + '</section>', {}, { chat: false }));
};
const redirect = (res, location, headers = {}) => res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...headers }).end();
const input = (name, title, value = '', type = 'text', attributes = 'required') =>
  `<label>${title}<input name="${name}" type="${type}" value="${escape(value)}" ${attributes}></label>`;
const options = (name, title, values, selected) =>
  `<label>${title}<select name="${name}">${values.map(value => `<option${value === selected ? ' selected' : ''}>${escape(value)}</option>`).join('')}</select></label>`;
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${escape(value)}">`;
const form = (path, body, button, csrf, multipart = false, actions = '') =>
  `<form class="entry" method="post" action="${path}"${multipart ? ' enctype="multipart/form-data"' : ''}>${csrf ? hidden('csrf', csrf) : ''}${body}${actions || `<button class="button">${button}</button>`}</form>`;
const text = (name, title, value = '', required = false) =>
  `<label>${title}<textarea name="${name}" maxlength="2000" rows="3"${required ? ' required' : ''}>${escape(value)}</textarea></label>`;
const card = (title, body) => `<article class="ops-card"><h3>${escape(title)}</h3>${body}</article>`;
const dateInput = (name, label, value = '') => input(name, label, value, 'datetime-local', '');
const info = value => '<p>' + escape(value || '—') + '</p>';
const versionField = row => hidden('version', row.version);
const slug = value => /^[a-z0-9-]{1,100}$/.test(value);

export function operations(records, { secure = false, fields, uploadFields, anyFields }) {
  const secret = process.env.RIVANO_SESSION_SECRET;
  const auth = authFor(secret, secure);
  const adminEmail = process.env.RIVANO_ADMIN_EMAIL?.trim().toLowerCase();

  function roleStatus(account, role) {
    if (!account?.data.roles.includes(role)) return null;
    return role === 'vendor' ? account.data.vendorStatus ?? account.data.status : account.data.status;
  }

  function canAccess(user, role) {
    return roleStatus(user, role) === 'Active';
  }

  async function approvalMail(previous, updated) {
    const activeVendor = canAccess({ data: updated }, 'vendor');
    const wasActive = canAccess(previous, 'vendor');
    const accountApproved = previous.data.status === 'Pending' && updated.status === 'Active';
    if (!activeVendor || (wasActive && !accountApproved)) return '';
    return await notifyVendorApproval(previous.key, updated.name) ? '?approvalEmail=sent' : '?approvalEmail=failed';
  }

  // One shared partner workspace: a suspension on either side closes it.
  function partnerAccess(user) {
    const statuses = partnerTabs.map(({ role }) => roleStatus(user, role));
    return !statuses.includes('Suspended') && statuses.some(status => ['Active', 'Pending'].includes(status));
  }

  function profileRole(user) {
    return user?.data.roles.includes('broker') ? 'broker' : 'vendor';
  }

  function partnerNavigation(user, active, csrf) {
    const href = (key, role) => key === 'dashboard' ? '/partner/dashboard' : '/' + (role === 'partner' ? profileRole(user) : role) + '/' + key;
    return '<div class="ops-tools"><nav class="ops-nav partner-tabs" aria-label="Partner workspace">' + partnerMenu.map(([key, role, label]) =>
      `<a href="${href(key, role)}"${active === key ? ' aria-current="page"' : ''}>${icon(workspaceIcons[key])}${label}${role !== 'partner' && !canAccess(user, role) ? '<small class="tab-lock">Pending</small>' : ''}</a>`).join('') +
      '</nav>' + form('/partner/logout', '', 'Sign out', csrf) + '</div>';
  }

  function lockedTab(res, user, csrf, role, page) {
    const leads = role === 'broker';
    const status = roleStatus(user, role);
    response(res, 200, 'Partner workspace', partnerNavigation(user, page, csrf) + '<div class="ops-body">' +
      card(leads ? 'Lead tools are awaiting approval' : 'Property tools are not enabled yet',
        info(leads ? 'Customer leads include private contact details, so Rivano opens these tools after verifying your partner account.' :
          'Rivano has not enabled property tools for this account yet.') +
        info(status === 'Suspended' || status === 'Rejected' ? 'This part of your account is ' + status.toLowerCase() + '. Contact Rivano for help.' :
          'Add your details and verification documents in your profile to speed up approval.') +
        `<a class="button" href="/${profileRole(user)}/profile">Complete your profile</a>`) + '</div>');
  }

  async function userFor(req) {
    const session = auth.session(req);
    const account = session ? await records.one('account', session.email) : null;
    if (!account || (session.credentialVersion ?? 0) !== (account.data.credentialVersion ?? 0)) return [null, null];
    return [session, account];
  }

  function profileFields(role, data = {}) {
    const vendor = role !== 'broker';
    return input('name', 'Full name', data.name) + input('phone', 'Phone', data.phone, 'tel') +
      input('company', vendor ? 'Business name (optional)' : 'Company or agency', data.company, 'text', vendor ? '' : 'required') +
      input('location', vendor ? 'Operating location (optional)' : 'Operating location', data.location, 'text', vendor ? '' : 'required') +
      input('registration', 'Business or RERA registration number (optional)', data.registration, 'text', '') +
      (vendor ? input('specialisations', 'Property types or developments (optional)', data.specialisations, 'text', '') :
        input('experience', 'Years of experience', data.experience, 'number', 'min="0" max="80"') +
        input('specialisations', 'Areas of specialisation', data.specialisations, 'text', '')) +
      text('profile', 'Additional information (optional)', data.profile);
  }

  const safeNext = value => /^\/(vendor|broker|partner)\/[a-z-]+(\?[a-z=0-9&-]*)?$/.test(value || '') ? value : '';
  function loginPage(res, role, error = '', next = '') {
    const signIn = (error ? '<p class="error" role="alert">' + escape(error) + '</p>' : '') +
      (next ? info('Sign in or create a partner account to list your property.') : '') +
      form('/' + role + '/login', (next ? hidden('next', next) : '') + input('email', 'Email', '', 'email', 'required autocomplete="username"') +
        input('password', 'Password', '', 'password', 'required autocomplete="current-password"'), 'Sign in');
    const signUp = role === 'admin' ? '' : `<div class="partner-signup">
      <span>New to Rivano?</span><a class="button button--ghost" href="/partner/register">Become a Partner</a>
    </div>`;
    const content = signIn + signUp;
    response(res, error ? 401 : 200, role === 'partner' ? 'Partner Login' : role + ' sign in',
      role === 'partner' ? '<div class="partner-signin">' + content + '</div>' : content);
  }

  function applyPage(res, role) {
    const vendor = role !== 'broker';
    response(res, 200, 'Become a Rivano Partner',
      info('One partner account for brokers, owners, developers and agencies. List properties as soon as you sign up; buyer leads open after Rivano verifies your account.') +
      form('/' + role + '/register',
        input('email', 'Email', '', 'email', 'required autocomplete="email"') + profileFields(role) +
        input('password', 'Password (' + partnerPasswordHint + ')', '', 'password', newPasswordAttributes) +
        '<label><span><input name="consent" type="checkbox" required> I agree that Rivano may use my application details to verify my account and manage portal access.</span></label>',
        'Create partner account') +
      '<p><a href="/partner/login">Back to Partner Login</a></p>');
  }

  function listingForm(role, csrf, row, item = row?.data || {}, submission = randomUUID()) {
    const d = item.details || {};
    const adminCreate = role === 'admin' && !row;
    const actions = adminCreate ? '<div class="actions"><button class="button" name="status" value="Published">Publish property</button>' +
      '<button class="button button--ghost" name="status" value="Draft">Save draft</button></div>' : '';
    const editable = role === 'admin' ? listingStatuses : ['Draft', 'Pending', 'Sold'];
    const districts = Object.keys(regions.Maharashtra);
    const talukas = Object.values(regions.Maharashtra).flat();
    const kind = categoryKind[item.category];
    const uploads = mediaEnabled();
    const specs = detailFields.map(([key, label, kinds, list]) =>
      `<div class="spec" data-kinds="${kinds.join(' ')}"${kind && !kinds.includes('*') && !kinds.includes(kind) ? ' hidden' : ''}>` +
      (list ? options('d_' + key, label, ['', ...list], d[key]) : input('d_' + key, label, d[key], 'text', 'maxlength="160"')) + '</div>').join('');
    return form('/' + role + '/property', (row ? hidden('id', row.key) + versionField(row) : hidden('submission', submission)) +
      '<fieldset><legend>Basics</legend>' +
      input('name', 'Property name', item.name) + options('category', 'Category', categories, item.category).replace('<select', '<select data-category') +
      input('price', 'Total asking price in INR', item.price, 'number', 'required min="1"') +
      text('description', 'About the property', item.description, true) + input('specs', 'Short summary (e.g. 3 beds · 2 baths)', item.specs, 'text', '') +
      input('rera', 'RERA registration number, where applicable', item.rera, 'text', '') + '</fieldset>' +
      '<fieldset><legend>Location</legend>' + input('location', 'Display location (e.g. Hingna, Nagpur)', item.location) +
      options('state', 'State', Object.keys(regions), item.state || 'Maharashtra') + options('district', 'District', ['', ...districts], item.district) +
      options('taluka', 'Taluka', ['', ...talukas], item.taluka) + input('village', 'Village or locality', item.village, 'text', 'maxlength="160"') +
      input('mapUrl', 'Google Maps link (HTTPS)', d.mapUrl, 'url', '') + '</fieldset>' +
      '<fieldset><legend>Area</legend>' + input('areaValue', 'Total area (required unless entered below)', item.areaValue, 'number', 'step="any" min="0"') +
      options('areaUnit', 'Area unit', areaUnits, item.areaUnit || 'sq ft') + input('area', 'Area as displayed (optional when the number is given)', item.area, 'text', '') + '</fieldset>' +
      '<fieldset><legend>Category details — only relevant fields are shown</legend>' + specs + '</fieldset>' +
      '<fieldset><legend>Highlights &amp; investment</legend>' + text('highlights', 'Highlights (one per line)', d.highlights) +
      text('connectivity', 'Distances &amp; connectivity (one per line)', d.connectivity) + text('uses', 'Suitable uses (one per line)', d.uses) +
      text('investment', 'Investment details', d.investment) + '</fieldset>' +
      '<fieldset><legend>Media</legend>' +
      (uploads ? '<label class="listing-photo-upload">Upload property photos (optional)' +
        '<input type="file" name="photos" accept="' + listingPhotoTypes.join(',') +
        '" data-photo-limit="' + listingPhotoLimit + '" data-photo-bytes="' + listingPhotoBytes + '" multiple>' +
        '<span class="muted">Choose up to ' + listingPhotoLimit + ' JPEG, PNG or WebP photos. Large photos are sized for upload automatically.</span>' +
        '<span role="status" data-photo-status></span></label>' : '') +
      input('photo', 'Cover photo URL (optional)', item.photo, 'url', '') +
      input('videoUrl', 'Video walkthrough link', d.videoUrl, 'url', '') +
      input('droneUrl', 'Drone video link', d.droneUrl, 'url', '') + '</fieldset>' +
      (role === 'vendor' && row?.data.status === 'Published' ? info('Save your edits, then publish them from My Properties. To upload photos while keeping this listing published, use Photos and files.') : '') +
      (adminCreate ? '' : options('status', 'Status', editable, role === 'vendor' && item.status === 'Published' ? 'Pending' : item.status)) +
      (role === 'admin' ? input('owner', 'Vendor account email', item.owner, 'email', '') +
        input('broker', 'Assigned broker email', item.broker, 'email', '') +
        text('feedback', 'Private review feedback for vendor', item.feedback) + input('order', 'Display order', item.order ?? 100, 'number', 'required min="0"') +
        '<label><span><input type="checkbox" name="featured"' + (item.featured ? ' checked' : '') + '> Featured</span></label>' +
        '<label><span><input type="checkbox" name="verified"' + (item.verified ? ' checked' : '') + '> Verified</span></label>' : ''),
      row ? 'Save changes' : 'Add property', csrf, uploads, actions);
  }

  function mediaForm(role, csrf, row) {
    if (!mediaEnabled()) return '';
    const documents = driveEnabled();
    const files = (row.data.media || []).map(file => {
      const src = `/${role}/media?id=${row.key}&file=${encodeURIComponent(file.id)}`;
      const state = file.private ? 'Private document' : file.review === 'Rejected' ? 'Hidden' : 'Attached';
      return `<li class="media-item">${file.type?.startsWith('image/') ? `<img src="${src}&inline=1" alt="" loading="lazy">` : '<span class="media-doc">PDF</span>'}
<span><a href="${src}">${escape(file.name)}</a><small class="chip chip--${state.toLowerCase().replace(/\s+/g, '-')}">${escape(state)}</small></span></li>`;
    }).join('');
    return `${files ? '<ul class="media-list">' + files + '</ul>' : ''}<p class="muted">Photos appear automatically while the property is published.</p><form class="entry" method="post" enctype="multipart/form-data" action="/${role}/media">
      ${hidden('csrf', csrf)}${hidden('id', row.key)}
      <label>Upload JPEG, PNG or WebP${documents ? ', or a PDF up to 3 MB' : ''}<input name="file" type="file" accept=".jpg,.jpeg,.png,.webp${documents ? ',.pdf' : ''}" data-photo-limit="1" data-photo-bytes="${listingPhotoBytes}" required><span role="status" data-photo-status></span></label>
      <button class="button">Upload file</button></form>`;
  }

  function verificationForm(role, csrf, account) {
    const docs = account.data.documents || [];
    const files = docs.map(file => `<li><a href="/${role}/verification?email=${encodeURIComponent(account.key)}&file=${encodeURIComponent(file.id)}">${escape(file.name)}</a></li>`).join('');
    return (files ? '<ul>' + files + '</ul>' : '') + (role !== 'admin' && driveEnabled()
      ? `<form class="entry" method="post" enctype="multipart/form-data" action="/${role}/verification">
        ${hidden('csrf', csrf)}<label>Verification document (PDF, JPEG, PNG or WebP)<input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.webp"></label>
        <button class="button">Upload private document</button></form>` : '');
  }

  function poolSummary(lead) {
    return lead.pool && lead.pool.location && lead.pool.category ? lead.pool : null;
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
    const pool = role === 'admin' ? '<fieldset><legend>Broker lead pool</legend><p>These fields are visible to active brokers before assignment. Leave customer names and contact details out.</p>' +
      input('poolLocation', 'Public location', lead.pool?.location, 'text', '') +
      options('poolCategory', 'Public category', ['', ...categories], lead.pool?.category) +
      input('poolBudget', 'Approximate budget in INR', lead.pool?.budget, 'number', 'min="1"') + '</fieldset>' : '';
    let message = lead.message;
    try {
      const sub = JSON.parse(lead.message);
      if (sub && typeof sub === 'object') message = [sub.title, sub.category, [sub.village, sub.taluka, sub.district].filter(Boolean).join(', ') || sub.location,
        sub.areaValue ? sub.areaValue + ' ' + sub.areaUnit : '', sub.price ? 'Expected ₹' + Number(sub.price).toLocaleString('en-IN') : '', sub.sellerType,
        ...Object.entries(sub.details || {}).map(([k, v]) => k + ': ' + v), sub.media?.length ? sub.media.length + ' file(s) in Drive' : '', sub.notes].filter(Boolean).join(' · ');
    } catch {}
    const kindLabel = { enquire: 'Buyer enquiry', visit: 'Site visit request', sell: 'Seller submission', contact: 'Contact', consult: 'Consultation' }[lead.kind] || lead.kind;
    return card(kindLabel + ' · ' + lead.status, info(contacts) + `<p class="preserve-lines">${escape(message || '—')}</p>` +
      (lead.source ? info('Source: ' + lead.source) : '') + (lead.campaign ? info('Campaign: ' + lead.campaign) : '') +
      (lead.locality ? info('Locality: ' + lead.locality) : '') + (lead.visitType ? info('Visit type: ' + lead.visitType) : '') +
      (duplicate ? info('Possible duplicate based on contact details.') : '') +
      (role === 'admin' && lead.kind === 'sell' && !lead.listing
        ? form('/admin/seller-draft', hidden('id', row.key) + versionField(row), 'Create property draft', csrf) : '') +
      (lead.listing ? info('Draft property ID: ' + lead.listing) : '') +
      (lead.property_id ? info('Property: ' + (lead.propertyName || lead.property_id)) : '') +
      (lead.requestedVisit ? info('Requested visit: ' + lead.requestedVisit.replace('T', ' ') + ' IST') : '') +
      (lead.visit ? info('Visit: ' + lead.visit.replace('T', ' ') + ' IST') : '') +
      ((lead.activity || []).map(entry => info([entry.at, entry.status, entry.note].filter(Boolean).join(' · '))).join('')) +
      form('/' + role + '/lead', hidden('id', row.key) + versionField(row) + assignment + commission +
        options('status', 'Lead status', leadStatuses, lead.status) + text('note', 'Activity note') +
        dateInput('followUp', 'Follow-up (IST)', lead.followUp) + dateInput('visit', 'Site visit (IST)', lead.visit || lead.requestedVisit) + pool,
        'Save lead', csrf));
  }

  async function buyerInterest(items, selectedId) {
    if (!items.length && selectedId) return null;
    if (!items.length) return card('No listings yet', info('Add a property to start tracking buyer interest.') +
      '<a class="button" href="/vendor/properties">Add a property</a>');
    const item = selectedId ? items.find(row => row.key === selectedId) : items[0];
    if (!item) return null;

    const activity = await records.listingInterest(item.key);
    const dateFormat = new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
    });
    const dates = activity.recent.map(entry => {
      // Legacy local imports use SQLite timestamps without a timezone.
      const date = new Date(entry.date.includes('T') ? entry.date : entry.date.replace(' ', 'T') + 'Z');
      return '<li><strong>' + (entry.kind === 'visit' ? 'Site visit requested' : 'Buyer enquiry received') +
        '</strong><time datetime="' + date.toISOString() + '">' + escape(dateFormat.format(date)) + ' IST</time></li>';
    });
    const picker = `<form class="entry" method="get" action="/vendor/buyer-interest">
      <label>Property<select name="property">${items.map(row => `<option value="${escape(row.key)}"${row.key === item.key ? ' selected' : ''}>${escape(row.data.name)} · ${escape(row.data.location)}</option>`).join('')}</select></label>
      <button class="button">View activity</button>
    </form>`;
    return picker + '<div class="ops-grid">' +
      card('Buyer enquiries', info(String(activity.enquiries))) +
      card('Site visit requests', info(String(activity.visits))) + '</div>' +
      card('Recent activity', (dates.length ? '<ul class="interest-events">' + dates.join('') + '</ul>' :
        info('No buyer enquiries or site visit requests have been recorded for this property yet.')) +
        info('For help responding to buyer interest, contact the Rivano team.') +
        '<a class="text-link" href="/contact">Contact Rivano ↗</a>');
  }

  async function partnerDashboard(res, user, csrf) {
    const properties = canAccess(user, 'vendor');
    const leadsOpen = canAccess(user, 'broker');
    const [listingRows, leads] = await Promise.all([
      properties ? records.all('listing', { field: 'owner', value: user.key }) : [],
      leadsOpen ? records.all('lead', { field: 'assigned', value: user.key }) : [],
    ]);
    const listings = listingRows.filter(row => !removedListing(row.data));
    const stat = (label, value, href) => `<a class="ops-card stat-card" href="${href}"><h3>${escape(label)}</h3><p>${value}</p></a>`;
    const pending = [];
    if (!properties) pending.push('property tools');
    if (!leadsOpen) pending.push('lead tools');
    const body = (pending.length ? card('Approval pending', info('Rivano is reviewing your account before opening ' + pending.join(' and ') + '.') +
        `<a class="text-link" href="/${profileRole(user)}/profile">Complete your profile ↗</a>`) : '') +
      '<div class="ops-grid">' + [
        stat('My properties', properties ? listings.length : '—', '/vendor/properties'),
        stat('Published', properties ? listings.filter(row => row.data.status === 'Published').length : '—', '/vendor/properties'),
        stat('Awaiting review', properties ? listings.filter(row => ['Pending', 'Corrections requested'].includes(row.data.status)).length : '—', '/vendor/properties'),
        stat('Assigned leads', leadsOpen ? leads.length : '—', '/broker/leads'),
        stat('Site visits', leadsOpen ? leads.filter(row => row.data.visit).length : '—', '/broker/site-visits'),
        stat('Follow-ups', leadsOpen ? leads.filter(row => row.data.followUp).length : '—', '/broker/follow-ups'),
        stat('Converted', leadsOpen ? leads.filter(row => row.data.status === 'Converted').length : '—', '/broker/commissions'),
      ].join('') + '</div>' +
      '<div class="ops-grid partner-actions">' +
      card('List a property', info('Add a property and publish it when ready.') + '<a class="button" href="/vendor/properties">Add a property</a>') +
      card('Buyer interest', info('Enquiries and visit requests for your properties.') + '<a class="button button--ghost" href="/vendor/buyer-interest">View buyer interest</a>') +
      card('Lead pool', info('Claim open opportunities that match your area.') + '<a class="button button--ghost" href="/broker/lead-pool">Open lead pool</a>') + '</div>';
    response(res, 200, 'Partner workspace', partnerNavigation(user, 'dashboard', csrf) + '<div class="ops-body">' + body + '</div>');
  }

  // Admin home: everything that needs a decision first, then the business at a glance.
  async function adminOverview(listings, leads, accounts, csrf) {
    const reviews = await records.all('review');
    const viewRows = await records.all('views');
    const views = new Map(viewRows.map(row => [row.key, row.data.count]));
    const pendingListings = listings.filter(row => row.data.status === 'Pending');
    const pendingPartners = accounts.filter(row => !row.data.roles.includes('admin') && (row.data.status === 'Pending' || row.data.vendorStatus === 'Pending'));
    const pendingReviews = reviews.filter(row => row.data.status === 'Pending');
    const newLeads = leads.filter(row => row.data.status === 'New');
    const thumb = (row, file) => `/admin/media?id=${row.key}&file=${encodeURIComponent(file.id)}&inline=1`;
    const cover = row => { const image = (row.data.media || []).find(file => file.type?.startsWith('image/') && !file.private); return image ? thumb(row, image) : row.data.photo || ''; };
    const when = value => value ? escape(String(value).slice(0, 10)) : '';
    const decide = (path, fields, label, cls = 'button', extra = '') => `<form method="post" action="/admin/${path}" class="inline-form">${hidden('csrf', csrf)}${Object.entries(fields).map(([k, v]) => hidden(k, v)).join('')}${extra}<button class="${cls}">${label}</button></form>`;
    const kpi = (label, value, href, urgent = false) => `<a class="kpi${urgent && value ? ' kpi--urgent' : ''}" href="${href}"><span>${escape(label)}</span><strong>${value}</strong></a>`;
    const awaiting = pendingListings.length + pendingPartners.length + pendingReviews.length;

    const propertyQueue = pendingListings.map(row => {
      const item = row.data;
      return `<article class="approval-card">
<div class="approval-media">${cover(row) ? `<img src="${escape(cover(row))}" alt="" loading="lazy">` : '<span>No photo yet</span>'}</div>
<div class="approval-body"><p class="approval-meta">${escape(item.category || '')} · submitted ${when(row.created_at)}${item.owner ? ' · by ' + escape(item.owner) : ''}</p>
<h3>${escape(item.name)}</h3><p>${escape(item.location || '')}${item.price ? ' · ₹' + Number(item.price).toLocaleString('en-IN') : ''}${item.area ? ' · ' + escape(item.area) : ''}</p>
${item.description ? `<p class="muted approval-desc">${escape(String(item.description).slice(0, 220))}</p>` : ''}
<div class="approval-actions">${decide('listing-decision', { id: row.key, version: row.version, decision: 'approve' }, 'Approve &amp; publish')}
<details class="approval-more"><summary>Request changes or reject</summary>
${decide('listing-decision', { id: row.key, version: row.version, decision: 'corrections' }, 'Request corrections', 'button button--ghost', '<label>Note to the partner<textarea name="feedback" rows="2" maxlength="1000" required></textarea></label>')}
${decide('listing-decision', { id: row.key, version: row.version, decision: 'reject' }, 'Reject property', 'button button--danger', '<label>Reason (optional)<textarea name="feedback" rows="2" maxlength="1000"></textarea></label>')}
</details><a class="text-link" href="/admin/properties">Edit full details</a></div></div></article>`;
    }).join('') || '<p class="queue-empty">No properties are waiting for review.</p>';

    const partnerList = pendingPartners.map(row => `<li><div><strong>${escape(row.data.name || row.key)}</strong><span>${escape(row.key)}${row.data.phone ? ' · ' + escape(row.data.phone) : ''}${row.data.documents?.length ? ' · ' + row.data.documents.length + ' document(s)' : ''}</span></div>
<div class="row-actions">${decide('partner-decision', { email: row.key, version: row.version, decision: 'approve' }, 'Approve partner', 'button button--small')}${decide('partner-decision', { email: row.key, version: row.version, decision: 'reject' }, 'Reject', 'button button--small button--ghost')}<a class="text-link" href="/admin/accounts">Details</a></div></li>`).join('');

    const recentLeads = leads.toSorted((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 6).map(row => `<li><div><strong>${escape(row.data.name || 'Lead')}</strong><span>${escape({ enquire: 'Buyer enquiry', visit: 'Site visit', sell: 'Seller', contact: 'Contact', consult: 'Consultation' }[row.data.kind] || row.data.kind)} · ${escape(row.data.status)} · ${when(row.created_at)}</span></div><a class="text-link" href="/admin/leads?q=${encodeURIComponent(row.data.email || row.data.phone || '')}">Open</a></li>`).join('');
    const mostViewed = viewRows.toSorted((a, b) => b.data.count - a.data.count).slice(0, 5).map(row => `<li><div><strong>${escape(listings.find(item => item.key === row.key)?.data.name || row.key)}</strong><span>${row.data.count} views</span></div></li>`).join('');
    const converted = leads.filter(row => row.data.status === 'Converted').length;

    return `<section class="admin-hero"><div><p class="eyebrow">Admin overview</p><h2>${awaiting ? awaiting + ' item' + (awaiting === 1 ? '' : 's') + ' need your decision' : 'Everything is up to date'}</h2>
<p class="muted">Manage property reviews, partner accounts and leads.</p></div><a class="button" href="/admin/properties?add=1#add-property">Add a property</a></section>
<div class="kpi-row">${kpi('Properties to review', pendingListings.length, '#approvals', true)}${kpi('Partners to approve', pendingPartners.length, '#partners', true)}${kpi('Reviews to moderate', pendingReviews.length, '/admin/reviews', true)}
${kpi('New leads', newLeads.length, '/admin/leads?status=New')}${kpi('Published', listings.filter(row => row.data.status === 'Published').length, '/admin/properties')}${kpi('Conversion', leads.length ? (100 * converted / leads.length).toFixed(1) + '%' : '0%', '/admin/leads')}</div>
<section class="admin-section" id="approvals"><header class="admin-section-head"><h2>Properties awaiting approval</h2><span class="count">${pendingListings.length}</span></header><div class="approval-list">${propertyQueue}</div></section>
<div class="admin-columns">
<section class="admin-section" id="partners"><header class="admin-section-head"><h2>Partner sign-ups</h2><span class="count">${pendingPartners.length}</span></header>${partnerList ? '<ul class="admin-list">' + partnerList + '</ul>' : '<p class="queue-empty">No partners are waiting.</p>'}</section>
<section class="admin-section"><header class="admin-section-head"><h2>Latest leads</h2><a class="text-link" href="/admin/leads">All leads</a></header>${recentLeads ? '<ul class="admin-list">' + recentLeads + '</ul>' : '<p class="queue-empty">No leads yet.</p>'}</section>
<section class="admin-section"><header class="admin-section-head"><h2>Most viewed</h2></header>${mostViewed ? '<ul class="admin-list">' + mostViewed + '</ul>' : '<p class="queue-empty">No property views recorded yet.</p>'}</section>
<section class="admin-section"><header class="admin-section-head"><h2>Quick links</h2></header><ul class="admin-list admin-links">${[['Manage properties', '/admin/properties'], ['Leads & assignments', '/admin/leads'], ['Partner accounts', '/admin/accounts'], ['Customer reviews', '/admin/reviews'], ['Website content', '/admin/content'], ['Activity log', '/admin/activity'], ['Export leads (CSV)', '/admin/export']].map(([label, href]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></section>
</div>`;
  }

  async function dashboard(res, role, user, csrf, page, search, partner = null) {
    const admin = role === 'admin';
    const vendor = role === 'vendor';
    const links = roleStatus(user, role) === 'Pending' ? ['profile'] : partnerPages[role];
    const partnerLink = !admin && !partner ? '<a href="/partner/dashboard">' + icon('board') + 'Partner dashboard</a>' : '';
    const nav = !admin ? partnerNavigation(user, page, csrf) :
      '<div class="ops-tools"><nav class="ops-nav" aria-label="Workspace">' + partnerLink + links.map(item =>
      `<a href="/${role}/${item}"${page === item ? ' aria-current="page"' : ''}>${icon(workspaceIcons[item])}${item.replace('-', ' ')}</a>`).join('') +
      '</nav>' + form('/admin/logout', '', 'Sign out', csrf) + '</div>';
    const leadPage = ['dashboard', 'leads', 'site-visits', 'follow-ups', 'commissions'].includes(page);
    const listingPage = ['dashboard', 'properties', 'performance', 'buyer-interest'].includes(page);
    const [leadRows, listingRows, accounts, assignedListings] = await Promise.all([
      !vendor && leadPage ? records.all('lead', admin ? undefined : { field: 'assigned', value: user.key }) : [],
      listingPage ? records.all('listing', admin ? undefined : vendor ? { field: 'owner', value: user.key } : { field: 'status', value: 'Published' }) : [],
      admin && ['dashboard', 'leads', 'accounts', 'vendors'].includes(page) ? records.all('account') : [],
      role === 'broker' && page === 'properties' ? records.all('listing', { field: 'broker', value: user.key }) : [],
    ]);
    const itemRows = listingRows.filter(row => !removedListing(row.data) || (page === 'properties' && row.data.status === 'Deleting'));
    const brokers = accounts.filter(row => canAccess(row, 'broker')).map(row => row.key);
    let body;
    if (page === 'buyer-interest') {
      body = await buyerInterest(itemRows, search.get('property'));
      if (body === null) {
        response(res, 404, 'Property not found', nav + '<p><a href="/vendor/buyer-interest">See your listings</a></p>');
        return;
      }
    } else if (page === 'properties' || page === 'performance') {
      const metrics = admin || vendor ? await Promise.allSettled(itemRows.map(async row => {
        const [views, enquiries] = await Promise.all([records.one('views', row.key),
          records.count('lead', { field: 'property_id', value: row.key })]);
        return enquiries + (vendor ? ' buyer requests · ' : ' enquiries · ') + (views?.data.count || 0) + ' views';
      })) : [];
      if (metrics.some(metric => metric.status === 'rejected')) console.warn('Property activity metrics unavailable');
      const properties = itemRows.concat(assignedListings.filter(row => row.data.status !== 'Published' && !removedListing(row.data)));
      const editable = page === 'properties' && (admin || vendor);
      const uploads = editable && mediaEnabled();
      const savedKey = search.get('saved');
      const mediaKey = search.get('media');
      const submittedKey = search.get('submitted');
      const publishedKey = search.get('published');
      const rows = properties.map((row, index) => {
        const item = row.data;
        const key = escape(row.key);
        const deletion = editable ? form('/' + role + '/property-delete', hidden('id', row.key) + versionField(row) +
          '<label class="check"><input type="checkbox" name="confirm" required> Delete this property and its uploaded files permanently.</label>',
          item.status === 'Deleting' ? 'Retry file deletion' : 'Delete property and files', csrf).replace('class="button"', 'class="button button--danger"') : '';
        if (item.status === 'Deleting') {
          return `<article class="ops-card" id="listing-${key}"><h3>${escape(item.name)}</h3><p>The listing has been removed. Some uploads still need to be deleted.</p>${deletion}</article>`;
        }
        const published = item.status === 'Published' ? `<a class="text-link" href="/property/${key}">View public listing ↗</a>` : '';
        const editor = editable ? '<details class="ops-details"><summary>Edit property</summary>' +
          listingForm(role, csrf, row) + '</details>' : '';
        const media = uploads ? `<details class="ops-details"${mediaKey === row.key ? ' open' : ''}><summary>Photos and files (${item.media?.length || 0})</summary>` +
          mediaForm(role, csrf, row) + '</details>' : '';
        const assignment = role === 'broker' && item.broker === user.key ? info('Assigned to you') : '';
        const publishDirectly = vendor && ['Draft', 'Pending'].includes(item.status) && !item.feedback;
        const listingFields = hidden('id', row.key) + versionField(row);
        const reviewAction = editable && (publishDirectly || ['Draft', 'Corrections requested'].includes(item.status)) ?
          '<div class="property-availability">' + (publishDirectly
            ? form('/vendor/property-publish', listingFields, 'Publish property', csrf)
            : form('/' + role + '/property-submit', listingFields, 'Submit for review', csrf)) + '</div>' : '';
        const notice = publishedKey === row.key && item.status === 'Published' ? 'Property published.' :
          submittedKey === row.key && item.status === 'Pending' ? 'Submitted for review.' :
          savedKey === row.key ? 'Property saved.' : mediaKey === row.key ? 'File attached.' : '';
        const metric = metrics[index];
        const lastCheck = item.availabilityCheckedAt;
        const stale = !lastCheck || Date.now() - Date.parse(lastCheck) >= 30 * 86_400_000;
        const availability = editable && item.status === 'Published' ? '<div class="property-availability">' +
          info(stale ? 'Availability needs review' : 'Availability confirmed on ' + lastCheck.slice(0, 10)) +
          form('/' + role + '/property-availability', hidden('id', row.key) + versionField(row), 'Confirm still available', csrf) + '</div>' : '';
        const status = item.status === 'Pending' ? 'Pending review' : item.status;
        return `<article class="ops-card property-record" id="listing-${key}"><div class="property-record-header"><h3>${escape(item.name)}</h3><span class="ops-status">${escape(status)}</span></div>` +
          (notice ? `<p class="property-save-notice" role="status">${notice}</p>` : '') + info(item.location) +
          (metric ? `<p class="muted">${escape(metric.status === 'fulfilled' ? metric.value : 'Activity counts temporarily unavailable')}</p>` : '') +
          (item.feedback && (admin || vendor) ? info('Review feedback: ' + item.feedback) : '') +
          assignment + published + (vendor ? `<p><a class="text-link" href="/vendor/buyer-interest?property=${encodeURIComponent(row.key)}">View buyer interest ↗</a></p>` : '') +
          reviewAction + availability + editor + media +
          (deletion ? '<details class="ops-details"><summary>Delete property</summary>' + deletion + '</details>' : '') + '</article>';
      });
      body = (editable ? '<details class="ops-card ops-details" id="add-property"' + (!rows.length || (admin && search.get('add') === '1') ? ' open' : '') + '><summary>Add a property</summary>' +
        listingForm(role, csrf) + '</details>' : '') + (search.get('deleted') === '1' ? '<p class="property-save-notice" role="status">Property and uploaded files deleted.</p>' : '') + (rows.join('') || info('No properties yet.'));
    } else if (page === 'lead-pool') {
      const pool = (await records.all('lead', { field: 'poolOpen', value: 'yes' }))
        .filter(row => !row.data.assigned && poolSummary(row.data));
      body = pool.map(row => {
        const summary = poolSummary(row.data);
        return card(row.data.kind === 'sell' ? 'Seller opportunity' : 'Buyer opportunity',
          info(summary.category + ' · ' + summary.location) + (summary.budget ? info('Approximate budget ₹' + summary.budget.toLocaleString('en-IN')) : '') +
          form('/broker/claim', hidden('id', row.key) + versionField(row), 'Claim lead', csrf));
      }).join('') || info('No unassigned opportunities are available.');
    } else if (page === 'commissions') {
      body = leadRows.filter(row => row.data.commission?.brokerCommission != null).map(row =>
        card(row.data.name, info('Broker commission ₹' + row.data.commission.brokerCommission.toLocaleString('en-IN')) +
          info(row.data.commission.payment))).join('') || info('No recorded commissions for your assigned leads.');
    } else if (page === 'leads' || page === 'site-visits' || page === 'follow-ups') {
      const filter = search.get('q')?.trim().toLowerCase();
      const status = search.get('status') || '';
      const type = search.get('type') || '';
      const rows = leadRows.filter(row => {
        if (status && row.data.status !== status) return false;
        if (type && (row.data.kind === 'sell' ? 'Seller' : 'Buyer') !== type) return false;
        if (page === 'site-visits' && !row.data.visit && !row.data.requestedVisit) return false;
        if (page === 'follow-ups' && !row.data.followUp) return false;
        return !filter || [row.data.name, row.data.email, row.data.phone, row.data.status].some(value => value?.toLowerCase().includes(filter));
      });
      const counts = new Map();
      const identity = lead => [lead.email?.trim().toLowerCase(), lead.phone?.replace(/\D/g, '').slice(-10)].filter(Boolean);
      if (admin) for (const row of leadRows) for (const key of identity(row.data)) counts.set(key, (counts.get(key) || 0) + 1);
      body = `<form action="${partner ? '/partner/dashboard' : '/' + role + '/' + page}" class="entry">${partner ? hidden('tab', page) : ''}${input('q', 'Search leads', filter || '', 'search', '')}${options('status', 'Status', ['', ...leadStatuses], status)}
        ${options('type', 'Lead type', ['', 'Buyer', 'Seller'], type)}<button class="button">Search</button></form>` +
        (admin ? '<p><a href="/admin/export">Export CSV</a></p>' + card('Add lead', form('/admin/lead',
          options('kind', 'Type', ['enquire', 'sell']) + input('name', 'Name') + input('email', 'Email', '', 'email') +
          input('phone', 'Phone', '', 'tel') + text('message', 'Requirements'), 'Add lead', csrf)) : '') +
        (rows.length ? rows.map(row => leadCard(row, role, csrf, brokers, admin && identity(row.data).some(key => counts.get(key) > 1))).join('') : info('No matching leads.'));
    } else if (page === 'vendors' && admin) {
      const vendors = accounts.filter(row => roleStatus(row, 'vendor') && !row.data.roles.includes('admin'));
      const requested = search.get('status') || '';
      const filter = Object.hasOwn(vendorActions, requested) ? requested : '';
      const visible = vendors.filter(row => !filter || roleStatus(row, 'vendor') === filter)
        .sort((a, b) => Number(roleStatus(b, 'vendor') === 'Pending') - Number(roleStatus(a, 'vendor') === 'Pending'));
      const pending = vendors.filter(row => roleStatus(row, 'vendor') === 'Pending').length;
      body = `<p>${pending} pending ${pending === 1 ? 'application' : 'applications'}</p>
        <form class="entry" method="get" action="/admin/vendors">${options('status', 'Vendor status', ['', ...Object.keys(vendorActions)], filter)}
        <button class="button">Filter vendors</button></form>` +
        (visible.length ? visible.map(row => {
          const status = roleStatus(row, 'vendor');
          const actions = (vendorActions[status] || []).map(([value, label]) => form('/admin/vendor-access',
            hidden('email', row.key) + versionField(row) + hidden('status', value), label, csrf)).join('');
          return card(row.data.company || row.data.name, `<span class="ops-status">${escape(status)}</span>` +
            info(row.data.name + ' · ' + row.key) +
            info([row.data.phone, row.data.location, row.data.registration, row.data.specialisations, row.data.profile].filter(Boolean).join(' · ')) +
            verificationForm('admin', csrf, row) + '<div class="vendor-review-actions">' + actions + '</div>');
        }).join('') : info('No vendors match this filter.'));
    } else if (page === 'accounts' && admin) {
      body = accounts.filter(row => row.key !== adminEmail).map(row => card(row.data.name, info(row.key) +
        info([row.data.phone, row.data.company, row.data.location, row.data.profile].filter(Boolean).join(' · ')) +
        (roleStatus(row, 'vendor') ? info('Vendor access: ' + roleStatus(row, 'vendor')) : '') +
        verificationForm('admin', csrf, row) + form('/admin/account', hidden('email', row.key) + versionField(row) + options('status', 'Account status', ['Pending', 'Active', 'Suspended', 'Rejected'], row.data.status) +
          ['broker', 'vendor'].map(item => `<label><span><input type="checkbox" name="${item}"${row.data.roles.includes(item) ? ' checked' : ''}> ${item}</span></label>`).join(''),
        'Save account', csrf))).join('') || info('No partner applications.');
    } else if (page === 'reviews' && admin) {
      body = card('Add a customer review', form('/admin/review',
        input('name', 'Public customer name') + input('rating', 'Rating out of 5', '', 'number', 'required min="1" max="5"') +
        text('message', 'Customer review') + input('service', 'Property category or service', '', 'text', '') +
        input('photo', 'Customer photo HTTPS URL, with consent', '', 'url', '') +
        options('status', 'Review status', ['Pending', 'Published']) + input('order', 'Display order', 100, 'number', 'min="0"'),
        'Add review', csrf)) + (await records.all('review')).toSorted((a, b) => Number(b.data.status === 'Pending') - Number(a.data.status === 'Pending')).map(row => card(row.data.name + ' · ' + row.data.status,
        info(row.data.rating + ' / 5 · ' + [row.data.city, row.data.role, row.data.service, row.data.category].filter(Boolean).join(' · ')) + info(row.data.message) +
        (row.data.contact ? info('Private verification contact: ' + row.data.contact) : '') +
        (row.data.photoFile ? `<p><a href="/admin/review-photo?id=${row.key}">Download submitted photograph</a></p>` : '') +
        info(row.data.consent ? 'Customer consented to public display.' : 'Added by staff.') + info('Submitted ' + row.created_at.slice(0, 10)) +
        form('/admin/review', hidden('id', row.key) + versionField(row) + options('status', 'Review status', ['Pending', 'Published', 'Rejected', 'Archived'], row.data.status) +
          input('order', 'Display order', row.data.order ?? 100, 'number', 'min="0"') +
          '<label><span><input type="checkbox" name="feature"' + (row.data.featured ? ' checked' : '') + '> Feature review</span></label>' +
          '<label><span><input type="checkbox" name="verified"' + (row.data.verified ? ' checked' : '') + '> Verified customer (confirmed against our records)</span></label>' +
          '<label><span><input type="checkbox" name="hideDate"' + (row.data.showDate === false ? ' checked' : '') + '> Hide review date</span></label>',
          'Save review', csrf))).join('') || info('No customer reviews.');
    } else if (page === 'content' && admin) {
      const settings = await records.one('settings', 'website');
      const content = settings?.data || {};
      const check = (name, label, on) => `<label class="check"><input type="checkbox" name="${name}"${on ? ' checked' : ''}> ${label}</label>`;
      const group = (title, html, open = false) => `<details class="admin-group"${open ? ' open' : ''}><summary>${title}</summary><div class="admin-group-body">${html}</div></details>`;
      const assets = content.assets || [];
      body = (mediaEnabled() ? card('Website images', info('Upload a logo, hero or location photograph, then paste its address into a field below.') +
        (assets.length ? '<ul class="asset-list">' + assets.map(a => `<li><img src="/asset/${escape(a.id)}" alt="" loading="lazy"><code>/asset/${escape(a.id)}</code> ${escape(a.name)}</li>`).join('') + '</ul>' : '') +
        `<form class="entry" method="post" enctype="multipart/form-data" action="/admin/asset">${hidden('csrf', csrf)}<label>Image (JPEG, PNG or WebP up to 3 MB)<input name="file" type="file" accept=".jpg,.jpeg,.png,.webp" required></label><button class="button">Upload image</button></form>`) : '') +
        form('/admin/content', (settings ? versionField(settings) : '') +
        group('Homepage hero', input('headline', 'Headline', content.headline, 'text', 'placeholder="Your Vision. Your Property. Your Future."') +
          text('intro', 'Introduction', content.intro) + input('heroEyebrow', 'Small label above the headline', content.heroEyebrow, 'text', '') +
          input('hero', 'Hero photograph (HTTPS URL or /asset/… address)', content.hero, 'text', '') + input('heroAlt', 'Hero photograph description (for screen readers)', content.heroAlt, 'text', '') +
          input('heroCaption', 'Region card title', content.heroCaption, 'text', 'placeholder="Serving"') +
          input('regionLabels', 'Region labels, comma separated (defaults to service locations)', content.regionLabels, 'text', '') +
          input('logo', 'Logo image (HTTPS URL or /asset/… address; leave empty for the default)', content.logo, 'text', '') +
          text('banner', 'Announcement banner (leave empty to hide)', content.banner), true) +
        group('Homepage sections — visibility and order', '<p class="muted">Lower numbers appear first. Untick a section to hide it until it has content.</p><div class="admin-grid">' +
          homeSections.map(([key, label]) => `<div class="admin-row">${check('sec-on-' + key, escape(label), content.sections?.[key]?.on ?? true)}${input('sec-order-' + key, 'Order', content.sections?.[key]?.order ?? (homeSections.findIndex(s => s[0] === key) + 1) * 10, 'number', 'min="0" max="999"')}</div>`).join('') + '</div>') +
        group('Business statistics', '<p class="muted">Only show numbers you can support. “Automatic” counts come from published listings; hidden or zero values are not displayed.</p><div class="admin-grid">' +
          statDefinitions.map(([key, label, auto]) => `<div class="admin-row">${options('stat-mode-' + key, escape(label), auto ? ['hidden', 'auto', 'manual'] : ['hidden', 'manual'], content.stats?.[key]?.mode || (auto ? 'auto' : 'hidden'))}${input('stat-value-' + key, 'Approved value (e.g. 120+)', content.stats?.[key]?.value, 'text', 'maxlength="20"')}</div>`).join('') + '</div>') +
        group('Services', '<p class="muted">Only enable services Rivano Realty actually provides.</p>' + services.map(item => `<div class="admin-row">${check('svc-on-' + item.key, 'Show ' + escape(item.title), content.services?.[item.key]?.on ?? item.on)}${text('svc-text-' + item.key, 'Description', content.services?.[item.key]?.text || item.text)}</div>`).join('') +
          check('freeConsult', 'Advertise free initial consultations (only if approved)', content.freeConsult)) +
        group('Service locations', text('locations', 'One location per line: Name | image address (optional) | short description (optional)', content.locations || 'Nagpur')) +
        group('Email addresses', '<p class="muted">Each address is shown where it is most useful. All @rivanorealty.in addresses arrive in the same inbox.</p>' +
          emailDefinitions.map(([key, label, fallback, where]) => input(key === 'contact' ? 'contact' : 'email-' + key, label + ' — ' + where,
            key === 'contact' ? content.contact : content.emails?.[key], 'email', 'placeholder="' + fallback + '"')).join('')) +
        group('Contact details',  input('phone', 'Public phone number', content.phone, 'tel', '') +
          input('whatsapp', 'WhatsApp number with country code, digits only (e.g. 919800000000)', content.whatsapp, 'tel', '') + text('address', 'Office address', content.address)) +
        group('Social media &amp; videos', input('instagram', 'Instagram profile (HTTPS)', content.instagram, 'url', '') + input('youtube', 'YouTube channel (HTTPS)', content.youtube, 'url', '') +
          input('facebook', 'Facebook page (HTTPS)', content.facebook, 'url', '') + input('social', 'Other social profile (HTTPS)', content.social, 'url', '') +
          text('videos', 'Approved videos, one per line: Title | HTTPS link (YouTube, Instagram reel or Drive)', content.videos)) +
        group('Important links', text('extraLinks', 'Additional official links, one per line: Title | HTTPS link | description', content.extraLinks)) +
        group('About, footer &amp; legal', text('about', 'About Rivano', content.about) + text('faq', 'Frequently asked questions', content.faq) +
          text('advantages', 'Rivano Advantage points, one per line: Title | description (leave empty for defaults)', content.advantages) +
          text('footer', 'Footer company description', content.footer) + text('disclosures', 'Registration disclosures (e.g. MahaRERA agent number)', content.disclosures) +
          text('privacy', 'Privacy policy', content.privacy) + text('terms', 'Terms and conditions', content.terms)) +
        group('Category introductions', categories.map(category => text('category-' + categorySlug(category), category + ' introduction',
          content.categories?.[categorySlug(category)])).join('')), 'Save website content', csrf);
    } else if (page === 'activity' && admin) {
      const entries = (await records.all('audit')).slice(0, 200);
      body = entries.length ? '<table class="audit"><thead><tr><th>When (UTC)</th><th>Who</th><th>Action</th><th>Record</th></tr></thead><tbody>' +
        entries.map(row => `<tr><td>${escape(row.data.at.replace('T', ' ').slice(0, 16))}</td><td>${escape(row.data.actor)}</td><td>${escape(row.data.action)}</td><td>${escape(row.data.target || '')}</td></tr>`).join('') +
        '</tbody></table>' : info('No administrator activity recorded yet.');
    } else if (page === 'profile') {
      body = card('Account', info(user.key) + info(roleStatus(user, role)) +
        form('/' + role + '/profile', versionField(user) + profileFields(role, user.data), 'Save profile', csrf)) +
        card('Verification documents', verificationForm(role, csrf, user) || info('Document upload is currently unavailable.')) +
        card('Change password', form('/' + role + '/password', versionField(user) +
          input('currentPassword', 'Current password', '', 'password', 'required maxlength="256" autocomplete="current-password"') +
          input('newPassword', 'New password (' + partnerPasswordHint + ')', '', 'password', newPasswordAttributes),
          'Change password', csrf));
    } else if (admin) {
      body = await adminOverview(itemRows, leadRows, accounts, csrf);
      try {
        const [clicks, homeViews, searchViews, listingViews] = await Promise.all(['whatsapp', 'mobile-home', 'mobile-search', 'mobile-listing']
          .map(value => records.count('sales-event', { field: 'kind', value })));
        const mobilePropertyLeads = leadRows.filter(({ data }) => data.device === 'mobile' && data.property_id && ['enquire', 'visit'].includes(data.kind)).length;
        body += card('Website leads', info(leadRows.filter(row => ['visit', 'enquire'].includes(row.data.kind)).length + ' property and shortlist requests') +
          info(leadRows.filter(row => row.data.kind === 'visit').length + ' site visit requests') +
          info(leadRows.filter(({ data }) => data.status === 'Site Visit Completed' || data.activity?.some(entry => entry.status === 'Site Visit Completed')).length + ' completed visits') + info(clicks + ' WhatsApp clicks') +
          info('Mobile traffic since tracking began: ' + homeViews + ' homepage views, ' + searchViews + ' search views, ' + listingViews + ' listing views') +
          info(mobilePropertyLeads + ' mobile property enquiries and visit requests'));
      } catch (error) {
        console.warn('Website sales counts unavailable:', error.message);
      }
    } else {
      const viewCounts = admin ? await records.all('views') : [];
      const mostViewed = viewCounts.toSorted((a, b) => b.data.count - a.data.count).slice(0, 5);
      body = (admin ? card('Vendor approvals', info('Review vendor applications and manage portal access.') +
        '<a class="button" href="/admin/vendors">Manage vendors</a>') : '') +
        (vendor ? card('Buyer interest', info('See enquiries and visit requests for the properties you’ve submitted.') +
        '<a class="button" href="/vendor/buyer-interest">View buyer interest</a>') : '') + '<div class="ops-grid">' + [
        ['Properties', itemRows.length], ['Published properties', itemRows.filter(row => row.data.status === 'Published').length],
        ['Pending listings', itemRows.filter(row => row.data.status === 'Pending').length],
        ...(!vendor ? [['Assigned leads', leadRows.filter(row => row.data.assigned).length], ['Buyer leads', leadRows.filter(row => row.data.kind !== 'sell').length], ['Seller leads', leadRows.filter(row => row.data.kind === 'sell').length],
          ['Follow-ups', leadRows.filter(row => row.data.followUp).length], ['Site visits', leadRows.filter(row => row.data.visit).length],
          ['Converted leads', leadRows.filter(row => row.data.status === 'Converted').length],
          ['Closed deals', leadRows.filter(row => row.data.status === 'Closed').length]] : []),
        ...(admin ? [['Active brokers', brokers.length], ['Active vendors', accounts.filter(row => canAccess(row, 'vendor')).length]] : []),
      ].map(([label, count]) => card(label, info(String(count)))).join('') + '</div>' +
        (admin ? card('Most-viewed properties', mostViewed.map(item => info((itemRows.find(row => row.key === item.key)?.data.name || item.key) + ' · ' + item.data.count + ' views')).join('') || info('No recorded property views.')) +
          card('Lead conversion rate', info((leadRows.length ? (100 * leadRows.filter(row => row.data.status === 'Converted').length / leadRows.length).toFixed(1) : '0') + '%')) : '');
    }
    const emailStatus = admin && ['dashboard', 'vendors', 'accounts'].includes(page) && search.get('approvalEmail');
    const emailNotice = emailStatus === 'sent' ? '<p role="status" class="property-save-notice">Vendor access approved. Approval email sent.</p>' :
      emailStatus === 'failed' ? '<p role="status" class="property-save-notice">Vendor access approved. Email could not be sent. Check the Resend configuration or notify the vendor manually.</p>' : '';
    response(res, 200, admin ? role + ' ' + page.replace('-', ' ') : 'Partner workspace',
      nav + '<div class="ops-body">' + emailNotice + (partner?.status || '') + body + '</div>');
  }

  async function partnerFor(req) {
    const [, user] = await userFor(req);
    return user && partnerAccess(user) ? user : null;
  }

  const handle = async function handleOperations(req, res, pathname, search) {
    let [, role, page = 'dashboard', trailing] = pathname.split('/');
    if (!roles.includes(role) && role !== 'partner') return false;
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (trailing !== undefined) return response(res, 404, 'Page not found', ''), true;
    if (!records || !secret || secret.length < 32) return response(res, 503, 'Portal setup required', info('Contact the site administrator.')), true;
    const isPost = req.method === 'POST';
    if (!isPost && req.method !== 'GET') return response(res, 405, 'Method not allowed', ''), true;
    if (isPost && (req.headers['sec-fetch-site'] === 'cross-site' ||
      (req.headers.origin && req.headers.origin !== (secure ? 'https://' : 'http://') + req.headers.host))) {
      return response(res, 403, 'Request blocked', ''), true;
    }
    const [session, user] = await userFor(req);
    if (role === 'partner' && page !== 'login') {
      if (page === 'register') {
        if (!isPost) return applyPage(res, 'partner'), true;
        role = 'partner';
      }
      if (page === 'logout' && isPost) {
        const form = await fields(req);
        if (!session || form?.get('csrf') !== session.csrf) return response(res, 403, 'Session check failed', ''), true;
        return redirect(res, '/partner/login', { 'Set-Cookie': auth.cookie() }), true;
      }
      if (page !== 'register') {
        if (page !== 'dashboard' || isPost) return response(res, 404, 'Page not found', ''), true;
        if (!user) return redirect(res, '/partner/login'), true;
        if (!partnerAccess(user)) return response(res, 403, 'Partner access unavailable',
          '<a href="/partner/login">Return to Partner Login</a>'), true;
        await partnerDashboard(res, user, session.csrf);
        return true;
      }
    }
    const audit = (action, target = '') => role === 'admin' && user
      ? records.add('audit', { actor: user.key, action, target: String(target).slice(0, 254), at: new Date().toISOString() }).catch(() => null) : null;
    const ownPending = role !== 'admin' && roleStatus(user, role) === 'Pending';
    const pendingAccess = ownPending && ['profile', 'password', 'verification', 'logout'].includes(page);
    const publicAccess = page === 'login' || (page === 'register' && role !== 'admin');
    if (!publicAccess && !pendingAccess && !canAccess(user, role)) {
      if (user && !isPost && role !== 'admin' && partnerAccess(user) && partnerPages[role]?.includes(page)) return lockedTab(res, user, session.csrf, role, page), true;
      if (user) response(res, 403, 'Access denied', '');
      else redirect(res, role === 'admin' ? '/admin/login' : '/partner/login');
      return true;
    }
    const body = isPost ? await (page === 'property' ? anyFields(req, listingUploadBodyBytes) : page === 'media' ? uploadFields(req, listingUploadBodyBytes) : page === 'verification' || (page === 'asset' && role === 'admin') ? uploadFields(req) : fields(req, page === 'content' ? 65536 : 16384)) : null;
    if (isPost && !body) {
      if (['property', 'media'].includes(page)) {
        return response(res, 413, 'The upload could not be processed', '<p>Go back to the form and try uploading fewer photos at a time.</p>'), true;
      }
      return response(res, 413, 'Request too large', ''), true;
    }
    const get = (name, limit = 2000) => String(body.get(name) || '').trim().slice(0, limit);
    let propertyForm;
    const fail = (message, status = 422) => response(res, status, message, propertyForm && [422, 503].includes(status)
      ? '<p>Review the form below and try again. If you selected photos, choose them again before retrying.</p>' + propertyForm()
      : page === 'property'
      ? `<p>Go back to correct the form, or <a href="/${role}/properties">return to Properties</a>.</p>`
      : `<a href="/${role}/dashboard">Return to workspace</a>`);
    function profileData() {
      return {
        name: get('name', 120), phone: get('phone', 30), company: get('company', 160), location: get('location', 160),
        profile: get('profile'), registration: get('registration', 120), specialisations: get('specialisations', 240),
        ...(role === 'broker' ? { experience: get('experience', 3) } : {}),
      };
    }
    function validProfile(profile) {
      return profile.name && (role !== 'broker' || page === 'register' || (profile.company && profile.location)) && /^\+?[\d ()-]{7,30}$/.test(profile.phone) &&
        profile.phone.replace(/\D/g, '').length >= 7 &&
        (!profile.experience || (/^\d{1,2}$/.test(profile.experience) && Number(profile.experience) <= 80));
    }
    if (page === 'login') {
      if (!isPost) {
        if (role === 'broker' || role === 'vendor') return redirect(res, '/partner/login'), true;
        if (role === 'partner' && partnerAccess(user)) return redirect(res, safeNext(search.get('next')) || '/partner/dashboard'), true;
        return loginPage(res, role, '', safeNext(search.get('next'))), true;
      }
      const email = get('email', 254).toLowerCase();
      const password = body.get('password') || '';
      let account = email ? await records.one('account', email) : null;
      if (!account && role === 'admin' && email && email === adminEmail && process.env.RIVANO_ADMIN_PASSWORD?.length >= 10 &&
          await checkPassword(password.slice(0, 256), await hashPassword(process.env.RIVANO_ADMIN_PASSWORD))) {
        await records.add('account', { name: 'Administrator', roles: ['admin'], status: 'Active', password: await hashPassword(password) }, email);
        account = await records.one('account', email);
      }
      const pending = role !== 'admin' && roleStatus(account, role) === 'Pending';
      if (password.length <= 256 && await checkPassword(password, account?.data.password) &&
          (role === 'partner' ? partnerAccess(account) : canAccess(account, role) || pending)) {
        const next = role === 'partner' && !pending ? safeNext(get('next', 200)) : '';
        redirect(res, next || '/' + role + (pending ? '/profile' : '/dashboard'), { 'Set-Cookie': auth.cookie(email, account.data.credentialVersion) });
      } else loginPage(res, role, 'Sign-in failed. Check your credentials or account status.', safeNext(get('next', 200)));
      return true;
    }

    if (page === 'register' && role !== 'admin') {
      if (!isPost) return redirect(res, '/partner/register'), true;
      const email = get('email', 254).toLowerCase();
      const password = body.get('password') || '';
      const details = profileData();
      if (!validProfile(details) || !/^[^\s@,()]+@[^\s@,()]+\.[^\s@,()]+$/.test(email) || password.length < partnerPasswordMinimum || password.length > 256 ||
          !body.has('consent') || email === adminEmail) {
        return fail('Check your application details'), true;
      }
      // Every partner gets the same workspace: property tools open immediately,
      // lead tools (customer contact data) open after Rivano approves the account.
      const vendor = true;
      const registered = await records.add('account', {
        ...details, consentAt: new Date().toISOString(), password: await hashPassword(password),
        roles: ['broker', 'vendor'], status: 'Pending', vendorStatus: vendor ? 'Active' : 'Pending',
      }, email);
      if (registered) await notifyStaff({
        subject: 'New partner sign-up — ' + details.name,
        path: '/admin/accounts', replyTo: email,
        rows: [['Name', details.name], ['Email', email], ['Phone', details.phone], ['Business', details.company], ['Location', details.location]],
      });
      response(res, 202, 'Welcome to Rivano Partners',
        info('Sign in with your email and password. You can list properties straight away; lead tools open once Rivano approves your account.') +
        '<p><a class="button" href="/partner/login?next=/vendor/properties">Sign in and add your property</a></p>');
      return true;
    }

    if (page === 'verification') {
      if (!driveEnabled()) return fail('Google Drive is unavailable', 503), true;
      if (!isPost) {
        const account = role === 'admin' ? await records.one('account', search.get('email') || '') : user;
        const file = account?.data.documents?.find(item => item.id === search.get('file'));
        if (!file) return fail('File not found', 404), true;
        const resource = await readDriveFile(file.id);
        res.writeHead(200, { 'Content-Type': file.type, 'Content-Disposition': 'attachment', 'Cache-Control': 'no-store' });
        res.end(Buffer.from(await resource.arrayBuffer()));
        return true;
      }
      if (role === 'admin' || get('csrf') !== session.csrf) return fail('Access denied', 403), true;
      const file = body.get('file');
      const documents = user.data.documents || [];
      if (!(file instanceof File) || !file.size || file.size > 3_000_000 || documents.length >= verifiedDocsLimit) {
        return fail('Choose a file up to 3 MB. Each account may upload five documents.'), true;
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = detectFile(bytes);
      if (!type) return fail('Choose a JPEG, PNG, WebP or PDF'), true;
      let uploaded;
      try {
        uploaded = await uploadToDrive(bytes, type);
      } catch {
        return fail('Drive could not save the file', 503), true;
      }
      const saved = await records.update(user, { ...user.data, documents: [...documents, { ...uploaded, name: file.name.slice(0, 150) }] });
      if (!saved) return fail('The account changed before the document could be attached.', 409), true;
      return redirect(res, '/' + role + '/profile'), true;
    }

    if (page === 'media' && role !== 'broker') {
      if (!mediaEnabled()) return fail('Media uploads are unavailable', 503), true;
      if (isPost && get('csrf') !== session.csrf) return fail('Session check failed', 403), true;
      const itemId = isPost ? get('id', 100) : search.get('id') || '';
      const item = slug(itemId) && await records.one('listing', itemId);
      if (!item || removedListing(item.data) || (role === 'vendor' && item.data.owner !== user.key)) return fail('Property not found', 404), true;
      if (!isPost) {
        const file = item.data.media?.find(entry => entry.id === search.get('file'));
        if (!canReadMedia(file)) return fail('File not found', 404), true;
        let bytes;
        try {
          bytes = Buffer.from(await (await readMedia(file)).arrayBuffer());
        } catch (error) {
          console.error('Property media read failed:', error.message);
          return fail('This file is temporarily unavailable. Try again shortly.', 503), true;
        }
        const inline = search.get('inline') === '1' && file.type.startsWith('image/');
        res.writeHead(200, { 'Content-Type': file.type, 'Content-Disposition': inline ? 'inline' : 'attachment', 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' });
        res.end(bytes);
        return true;
      }
      const file = body.get('file');
      if (!(file instanceof File) || file.size > listingPhotoBytes || !file.size || (item.data.media?.length || 0) >= 20) return fail('Choose a file that can be uploaded. A listing may contain up to 20 files.'), true;
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = detectFile(bytes);
      if (!type) return fail('Choose a JPEG, PNG, WebP or PDF'), true;
      if (type === 'application/pdf' && file.size > 3_000_000) return fail('Choose a PDF up to 3 MB'), true;
      if (type === 'application/pdf' && !driveEnabled()) return fail('PDF uploads require Google Drive', 503), true;
      let uploaded;
      try {
        uploaded = await uploadMedia(bytes, type);
      } catch {
        return fail('Media storage could not save the file', 503), true;
      }
      const review = 'Approved';
      const attached = await records.update(item, { ...item.data, media: [...(item.data.media || []), { ...uploaded, name: file.name.slice(0, 150), review, uploadedBy: user.key, uploadedAt: new Date().toISOString() }] });
      if (!attached) return fail('The file was uploaded, but the listing changed before it could be attached.', 409), true;
      await audit('Uploaded property file', itemId);
      return redirect(res, '/' + role + '/properties?media=' + itemId + '#listing-' + itemId), true;
    }
    if (role === 'admin' && page === 'asset' && isPost) {
      if (!mediaEnabled()) return fail('Media uploads are unavailable', 503), true;
      if (get('csrf') !== session.csrf) return fail('Session check failed', 403), true;
      const file = body.get('file');
      if (!(file instanceof File) || !file.size || file.size > 3_000_000) return fail('Choose an image up to 3 MB'), true;
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = detectFile(bytes);
      if (!type?.startsWith('image/')) return fail('Choose a JPEG, PNG or WebP image'), true;
      let uploaded;
      try { uploaded = await uploadMedia(bytes, type); } catch { return fail('Media storage could not save the file', 503), true; }
      const settings = await records.one('settings', 'website');
      const next = { ...(settings?.data || {}), assets: [...(settings?.data.assets || []), { ...uploaded, name: file.name.slice(0, 150) }] };
      const saved = settings ? await records.update(settings, next) : await records.add('settings', next, 'website');
      if (!saved) return fail('The settings changed. Reload and try again.', 409), true;
      await audit('Uploaded website image', uploaded.id);
      return redirect(res, '/admin/content'), true;
    }
    if (role === 'admin' && page === 'review-photo' && !isPost) {
      const review = slug(search.get('id') || '') && await records.one('review', search.get('id'));
      if (!canReadMedia(review?.data.photoFile)) return fail('Photograph not found', 404), true;
      const resource = await readMedia(review.data.photoFile);
      res.writeHead(200, { 'Content-Type': review.data.photoFile.type, 'Content-Disposition': 'attachment', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(Buffer.from(await resource.arrayBuffer()));
      return true;
    }
    if (!isPost && page === 'export' && role === 'admin') {
      const cell = value => '"' + String(value ?? '').replace(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/, match => "'" + match).replaceAll('"', '""') + '"';
      const columns = ['kind', 'source', 'campaign', 'name', 'email', 'phone', 'property_id', 'propertyName', 'locality', 'message', 'requestedVisit', 'visitType', 'status', 'assigned', 'followUp'];
      const rows = await records.all('lead');
      await audit('Exported leads CSV');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="rivano-leads.csv"', 'Cache-Control': 'no-store' });
      res.end([columns.join(','), ...rows.map(row => columns.map(column => cell(row.data[column])).join(','))].join('\r\n'));
      return true;
    }
    if (!isPost) {
      if (!partnerPages[role].includes(page)) return fail('Page not found', 404), true;
      await dashboard(res, role, user, session.csrf, page, search);
      return true;
    }
    if (get('csrf') !== session.csrf) return fail('Session check failed', 403), true;
    if (page === 'logout') return redirect(res, role === 'admin' ? '/admin/login' : '/partner/login', { 'Set-Cookie': auth.cookie() }), true;

    if (page === 'password' && role !== 'admin') {
      const current = body.get('currentPassword') || '';
      const replacement = body.get('newPassword') || '';
      if (current.length > 256 || replacement.length < partnerPasswordMinimum || replacement.length > 256 ||
          current === replacement || !await checkPassword(current, user.data.password)) {
        return fail('Check your current password and choose a different password of ' + partnerPasswordHint), true;
      }
      const credentialVersion = (user.data.credentialVersion ?? 0) + 1;
      if (get('version') !== String(user.version) ||
          !await records.update(user, { ...user.data, credentialVersion, password: await hashPassword(replacement) })) {
        return fail('This record changed. Reload and try again.', 409), true;
      }
      return redirect(res, '/' + role + '/profile', { 'Set-Cookie': auth.cookie(user.key, credentialVersion) }), true;
    }

    if (page === 'profile' && role !== 'admin') {
      const details = profileData();
      if (!validProfile(details)) return fail('Check your profile details'), true;
      if (get('version') !== String(user.version) || !await records.update(user, { ...user.data, ...details })) {
        return fail('This record changed. Reload and try again.', 409), true;
      }
      return redirect(res, '/' + role + '/profile'), true;
    }

    if (page === 'claim' && role === 'broker') {
      const key = get('id', 100);
      const lead = slug(key) && await records.one('lead', key);
      if (!lead || lead.data.assigned || lead.data.poolOpen !== 'yes' ||
          !poolSummary(lead.data) || get('version') !== String(lead.version)) {
        return fail('This opportunity is no longer available.', 409), true;
      }
      const updated = await records.update(lead, { ...lead.data, assigned: user.key, status: 'Assigned', poolOpen: 'no',
        activity: [...(lead.data.activity || []), { actor: user.key, at: new Date().toISOString(), status: 'Assigned', note: 'Claimed from lead pool' }] });
      if (!updated) return fail('This opportunity is no longer available.', 409), true;
      return redirect(res, '/broker/leads'), true;
    }

    if (role === 'admin' && ['listing-decision', 'partner-decision'].includes(page)) {
      const back = () => redirect(res, '/admin/dashboard#approvals');
      if (page === 'partner-decision') {
        const account = await records.one('account', get('email', 254));
        if (!account || account.data.roles.includes('admin')) return fail('Partner not found', 404), true;
        if (get('version') !== String(account.version)) return fail('This record changed. Reload and try again.', 409), true;
        const approve = get('decision') === 'approve';
        const nextAccount = { ...account.data, roles: approve ? ['broker', 'vendor'] : account.data.roles,
          status: approve ? 'Active' : 'Rejected', ...(approve ? { vendorStatus: 'Active' } : {}) };
        if (!await records.update(account, nextAccount)) return fail('This record changed. Reload and try again.', 409), true;
        await audit((approve ? 'Approved' : 'Rejected') + ' partner', account.key);
        const emailStatus = approve ? await approvalMail(account, nextAccount) : '';
        return redirect(res, '/admin/dashboard' + emailStatus + (emailStatus ? '' : '#partners')), true;
      }
      const listing = slug(get('id', 100)) && await records.one('listing', get('id', 100));
      if (!listing) return fail('Property not found', 404), true;
      if (get('version') !== String(listing.version)) return fail('This record changed. Reload and try again.', 409), true;
      if (removedListing(listing.data)) return fail('Property not found', 404), true;
      const decision = get('decision');
      const feedback = get('feedback', 1000);
      if (!['approve', 'corrections', 'reject'].includes(decision) || (decision === 'corrections' && !feedback)) return fail('Add a note for the requested corrections'), true;
      if (decision === 'approve' && (!listing.data.name || !listing.data.price || !listing.data.description)) return fail('Add a name, price and description before publishing'), true;
      const next = { ...listing.data, status: { approve: 'Published', corrections: 'Corrections requested', reject: 'Rejected' }[decision],
        publishedAt: decision === 'approve' && listing.data.status !== 'Published' ? new Date().toISOString() : listing.data.publishedAt,
        feedback: decision === 'approve' ? listing.data.feedback : feedback };
      await audit({ approve: 'Published property', corrections: 'Requested property corrections', reject: 'Rejected property' }[decision], listing.key);
      if (!await records.update(listing, next)) return fail('This record changed. Reload and try again.', 409), true;
      return back(), true;
    }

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
        price: submission.price, description: submission.notes, status: 'Draft', order: 100,
        state: submission.state, district: submission.district, taluka: submission.taluka, village: submission.village,
        areaValue: submission.areaValue, areaUnit: submission.areaUnit,
        area: submission.areaValue ? submission.areaValue.toLocaleString('en-IN') + ' ' + submission.areaUnit : '',
        details: submission.details || {}, media: (submission.media || []).map(file => file.private ? file : { ...file, review: 'Pending' }) }, listing);
      await audit('Created property draft from seller lead', key);
      await records.update(lead, { ...lead.data, listing });
      return redirect(res, '/admin/properties'), true;
    }

    let row;
    let value;
    let bucket;
    let next;
    const id = get('id', 100);
    if (id && !slug(id)) return fail('Invalid record'), true;
    if (page === 'property-delete' && role !== 'broker') {
      const listing = id && await records.one('listing', id);
      if (!listing || (role === 'vendor' && listing.data.owner !== user.key)) return fail('Property not found', 404), true;
      const path = '/' + role + '/properties';
      if (listing.data.status === 'Deleted') return redirect(res, path + '?deleted=1'), true;
      if (get('confirm') !== 'on') return fail('Confirm that you want to delete this property and its files'), true;
      if (get('version') !== String(listing.version)) return fail('This property changed. Reload and try again.', 409), true;
      const { media = [], owner, name } = listing.data;
      const removing = { owner, name, media, status: 'Deleting' };
      if (!await records.update(listing, removing)) return fail('This property changed. Reload and try again.', 409), true;
      const pending = { ...listing, version: listing.version + 1 };
      const results = await Promise.allSettled(media.map(file => deleteMedia(file)));
      const remaining = media.filter((_, index) => results[index].status === 'rejected');
      for (const result of results) if (result.status === 'rejected') console.error('Property file deletion failed:', result.reason.message);
      const status = remaining.length ? 'Deleting' : 'Deleted';
      if (!await records.update(pending, { ...removing, media: remaining, status })) return redirect(res, path + '#listing-' + id), true;
      if (remaining.length) return redirect(res, path + '#listing-' + id), true;
      await audit('Deleted property and uploaded files', id);
      return redirect(res, path + '?deleted=1'), true;
    }
    if ((page === 'property-submit' && role !== 'broker') || (page === 'property-publish' && role === 'vendor')) {
      const publish = page === 'property-publish';
      const listing = id && await records.one('listing', id);
      const back = '/' + role + '/properties#listing-' + id;
      if (!listing || (role === 'vendor' && listing.data.owner !== user.key)) return fail('Property not found', 404), true;
      if (listing.data.status === (publish ? 'Published' : 'Pending')) return redirect(res, back), true;
      const allowed = publish ? ['Draft', 'Pending'] : ['Draft', 'Corrections requested'];
      if (!allowed.includes(listing.data.status) || (publish && listing.data.feedback) || get('version') !== String(listing.version)) {
        return fail('This property changed. Reload and try again.', 409), true;
      }
      const item = listing.data;
      if (!item.name || !item.location || !item.description || !categories.includes(item.category) ||
          !(Number.isSafeInteger(Number(item.price)) && Number(item.price) > 0) || (!item.area && !item.areaValue)) {
        return response(res, 422, 'Complete the property details before continuing', `<a href="${escape(back)}">Return to property</a>`), true;
      }
      if (publish) {
        const publishedAt = new Date().toISOString();
        if (!await records.update(listing, { ...item, status: 'Published', publishedAt })) {
          return fail('This property changed. Reload and try again.', 409), true;
        }
        await notifyStaff({ subject: 'Partner published a property — ' + item.name, path: '/admin/properties#listing-' + id,
          rows: [['Property', item.name], ['Published by', user.key]] });
        return redirect(res, '/vendor/properties?published=' + id + '#listing-' + id), true;
      }
      if (!await records.update(listing, { ...item, status: 'Pending' })) return fail('This property changed. Reload and try again.', 409), true;
      await audit('Submitted property for review', id);
      await notifyStaff({ subject: 'Property submitted for review — ' + item.name, path: '/admin/dashboard#approvals',
        rows: [['Property', item.name], ['Submitted by', user.key]] });
      return redirect(res, '/' + role + '/properties?submitted=' + id + '#listing-' + id), true;
    }
    if (page === 'property-availability' && role !== 'broker') {
      const listing = id && await records.one('listing', id);
      if (!listing || (role === 'vendor' && listing.data.owner !== user.key)) return fail('Property not found', 404), true;
      if (listing.data.status !== 'Published' || get('version') !== String(listing.version) ||
          !await records.update(listing, { ...listing.data, availabilityCheckedAt: new Date().toISOString() })) {
        return fail('This property changed. Reload and try again.', 409), true;
      }
      await audit('Confirmed property availability', id);
      return redirect(res, '/' + role + '/properties#listing-' + id), true;
    }
    let newListingKey;
    if (page === 'property' && role !== 'broker') {
      bucket = 'listing';
      next = 'properties';
      row = id ? await records.one(bucket, id) : null;
      if (id && (!row || removedListing(row.data) || (role === 'vendor' && row.data.owner !== user.key))) return fail('Property not found', 404), true;
      if (row && get('version') !== String(row.version)) return fail('This record changed. Reload and try again.', 409), true;
      const submission = get('submission', 64);
      if (!row && /^[a-f0-9-]{36}$/.test(submission)) {
        newListingKey = createHash('sha256').update(JSON.stringify([role, user.key, submission])).digest('hex');
        if (await records.one(bucket, newListingKey)) {
          return redirect(res, '/' + role + '/properties?saved=' + newListingKey + '#listing-' + newListingKey), true;
        }
      }
      propertyForm = () => {
        const names = ['name', 'location', 'category', 'price', 'area', 'areaValue', 'areaUnit', 'state', 'district', 'taluka', 'village',
          'specs', 'description', 'feedback', 'broker', 'rera', 'photo', 'status', 'owner', 'order'];
        const item = Object.fromEntries(names.map(name => [name, get(name)]));
        item.details = Object.fromEntries([
          ...detailFields.map(([key]) => [key, get('d_' + key)]),
          ...['mapUrl', 'videoUrl', 'droneUrl', 'highlights', 'connectivity', 'uses', 'investment'].map(key => [key, get(key)]),
        ]);
        item.featured = body.has('featured');
        item.verified = body.has('verified');
        return listingForm(role, session.csrf, row, item, submission || undefined);
      };
      const status = get('status') || (role === 'admin' && !row ? 'Published' : '');
      const price = Number(get('price'));
      const photo = get('photo');
      const areaValue = get('areaValue') === '' ? null : Number(get('areaValue'));
      const urls = ['mapUrl', 'videoUrl', 'droneUrl'].map(key => [key, get(key, 500)]);
      const feedback = role === 'admin' ? get('feedback') : row?.data.feedback;
      const broker = role === 'admin' ? get('broker', 254).toLowerCase() : row?.data.broker;
      if (role === 'admin' && broker && !canAccess(await records.one('account', broker), 'broker')) {
        return fail('Choose an active broker'), true;
      }
      if (status === 'Corrections requested' && !feedback) return fail('Enter the corrections the vendor needs to make'), true;
      if (!get('name') || !get('location') || !get('description')) return fail('Enter a property name, location and description'), true;
      if ((!get('area') && !areaValue) || (areaValue !== null && !(areaValue > 0 && areaValue < 1e9))) return fail('Enter a valid property area'), true;
      if (!Number.isSafeInteger(price) || price < 1) return fail('Enter a positive asking price in whole rupees'), true;
      if (!categories.includes(get('category')) || urls.some(([, url]) => url && !validHttps(url)) ||
          !listingStatuses.includes(status) || (role === 'vendor' && !['Draft', 'Pending', 'Sold'].includes(status)) ||
          (photo && !validHttps(photo))) return fail('Check the property details'), true;
      const district = regions.Maharashtra[get('district')] ? get('district') : '';
      const details = Object.fromEntries([
        ...detailFields.map(([key, , , list]) => [key, get('d_' + key, 160)]).filter(([key, v]) => v && (!detailFields.find(f => f[0] === key)[3] || detailFields.find(f => f[0] === key)[3].includes(v))),
        ...['highlights', 'connectivity', 'uses', 'investment'].map(key => [key, get(key)]).filter(([, v]) => v), ...urls.filter(([, v]) => v)]);
      const media = [...(row?.data.media || [])];
      const files = body.getAll('photos').filter(file => file instanceof File && file.size);
      if (files.length) {
        if (!mediaEnabled()) return fail('Photo uploads are unavailable', 503), true;
        if (files.length > listingPhotoLimit || files.length + media.length > 20) {
          return fail('Choose up to ' + listingPhotoLimit + ' photos per save. A listing may contain up to 20 files.'), true;
        }
        if (files.reduce((total, file) => total + file.size, 0) > listingPhotoBytes) return fail('Try uploading fewer photos at a time', 413), true;
        const images = await Promise.all(files.map(async file => {
          const bytes = Buffer.from(await file.arrayBuffer());
          return { bytes, type: detectFile(bytes), name: file.name.slice(0, 150) };
        }));
        if (images.some(image => !listingPhotoTypes.includes(image.type))) return fail('Choose JPEG, PNG or WebP photos'), true;
        const review = 'Approved';
        const uploadedAt = new Date().toISOString();
        try {
          for (const { bytes, type, name } of images) {
            media.push({ ...(await uploadMedia(bytes, type)), name, review, uploadedBy: user.key, uploadedAt });
          }
        } catch (error) {
          console.error('Property photo upload failed:', error.name, error.message);
          return fail('Photo upload failed. Save the property without photos and try the upload again from My Properties.', 503), true;
        }
      }
      value = { media, adminListed: row ? row.data.adminListed === true : role === 'admin', publishedAt: status === 'Published' && row?.data.status !== 'Published' ? new Date().toISOString() : row?.data.publishedAt,
        availabilityCheckedAt: row?.data.availabilityCheckedAt, name: get('name', 160), location: get('location', 160), category: get('category'), price,
        area: get('area', 80) || (areaValue ? areaValue.toLocaleString('en-IN') + ' ' + get('areaUnit') : ''),
        areaValue, areaUnit: areaUnits.includes(get('areaUnit')) ? get('areaUnit') : 'sq ft', state: 'Maharashtra', district,
        taluka: district && regions.Maharashtra[district].includes(get('taluka')) ? get('taluka') : '', village: get('village', 160), details,
        specs: get('specs', 160), description: get('description'), feedback, broker, rera: get('rera', 120), photo, status, owner: role === 'vendor' ? user.key : get('owner', 254).toLowerCase(),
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
        if (!leadStatuses.includes(status) || [visit, followUp].some(date => date && !dateTime(date))) return fail('Check the lead status and dates'), true;
        let commission = row.data.commission;
        let pool = row.data.pool;
        if (role === 'admin') {
          const location = get('poolLocation', 80);
          const category = get('poolCategory');
          const budget = Number(get('poolBudget')) || null;
          if (location || category || budget) {
            if (!location || !/^[\p{L} .,'()\-]+$/u.test(location) || !categories.includes(category) ||
              (budget !== null && (!Number.isSafeInteger(budget) || budget < 1))) return fail('Enter a public location and category for the lead pool'), true;
            pool = { location, category, budget };
          } else pool = null;
        }
        if (role === 'admin') {
          const payment = get('payment') || 'Unrecorded';
          const amounts = Object.fromEntries(['dealValue', 'brokerCommission', 'rivanoCommission'].map(key =>
            [key, get(key) === '' ? null : Number(get(key))]));
          if (!['Unrecorded', 'Pending', 'Part paid', 'Paid'].includes(payment) ||
              Object.values(amounts).some(amount => amount !== null && (!Number.isSafeInteger(amount) || amount < 0 || amount > 999999999999))) return fail('Check the commission details'), true;
          commission = { ...amounts, payment };
        }
        value = { ...row.data, assigned, status, visit, followUp, commission, pool,
          poolOpen: pool && !assigned && ['New', 'Assigned'].includes(status) ? 'yes' : 'no',
          activity: [...(row.data.activity || []), { actor: user.key, at: new Date().toISOString(), status, assigned, note: get('note') }] };
      }
    } else if (role === 'admin' && page === 'vendor-access') {
      const email = get('email', 254).toLowerCase();
      row = email && await records.one('account', email);
      if (!roleStatus(row, 'vendor') || row.data.roles.includes('admin')) return fail('Vendor not found', 404), true;
      if (get('version') !== String(row.version)) return fail('This record changed. Reload and try again.', 409), true;
      const status = get('status');
      if (!(vendorActions[roleStatus(row, 'vendor')] || []).some(([target]) => target === status)) {
        return fail('That vendor access change is unavailable'), true;
      }
      const statusField = row.data.roles.includes('broker') ? 'vendorStatus' : 'status';
      value = { ...row.data, [statusField]: status };
      if (statusField === 'status') delete value.vendorStatus;
      if (!await records.update(row, value)) return fail('This record changed. Reload and try again.', 409), true;
      await audit('Changed vendor access to ' + status, row.key);
      return redirect(res, '/admin/vendors' + await approvalMail(row, value)), true;
    } else if (role === 'admin' && page === 'account') {
      bucket = 'account';
      next = 'accounts';
      const email = get('email', 254);
      row = email && await records.one(bucket, email);
      const status = get('status');
      const permissions = ['broker', 'vendor'].filter(item => body.has(item));
      if (!row || row.data.roles.includes('admin') || !['Pending', 'Active', 'Suspended', 'Rejected'].includes(status) || !permissions.length) return fail('Check the account details'), true;
      value = { ...row.data, status, roles: permissions };
      // Single-role accounts are governed by one status field.
      if (!permissions.includes('broker')) delete value.vendorStatus;
      if (!permissions.includes('vendor') || status !== row.data.status) delete value.vendorStatus;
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
      value = { ...review, status, order: Math.max(0, Number(get('order')) || 0), featured: body.has('feature'),
        verified: body.has('verified'), showDate: !body.has('hideDate') };
    } else if (role === 'admin' && page === 'content') {
      bucket = 'settings';
      next = 'content';
      row = await records.one(bucket, 'website');
      value = Object.fromEntries(['headline', 'intro', 'about', 'faq', 'contact', 'whatsapp', 'hero', 'footer', 'social', 'banner',
        'heroEyebrow', 'heroAlt', 'heroCaption', 'regionLabels', 'logo', 'locations', 'phone', 'address', 'instagram', 'youtube', 'facebook',
        'videos', 'extraLinks', 'advantages', 'disclosures', 'privacy', 'terms'].map(item => [item, get(item)]));
      value.assets = row?.data.assets || [];
      value.freeConsult = body.has('freeConsult');
      value.emails = Object.fromEntries(emailDefinitions.filter(([key]) => key !== 'contact').map(([key]) => [key, get('email-' + key, 254)]));
      if (Object.values(value.emails).some(email => email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return fail('Check the email addresses'), true;
      value.categories = Object.fromEntries(categories.map(category => {
        const key = categorySlug(category);
        return [key, get('category-' + key)];
      }));
      value.sections = Object.fromEntries(homeSections.map(([key]) => [key, { on: body.has('sec-on-' + key), order: Math.min(999, Math.max(0, Number(get('sec-order-' + key)) || 0)) }]));
      value.stats = Object.fromEntries(statDefinitions.map(([key, , auto]) => {
        const mode = get('stat-mode-' + key);
        return [key, { mode: ['hidden', 'manual', ...(auto ? ['auto'] : [])].includes(mode) ? mode : 'hidden', value: get('stat-value-' + key, 20) }];
      }));
      value.services = Object.fromEntries(services.map(item => [item.key, { on: body.has('svc-on-' + item.key), text: get('svc-text-' + item.key, 300) }]));
      const image = url => !url || validHttps(url) || /^\/(?:asset\/[A-Za-z0-9_-]+|images\/[a-z0-9-]+\.(?:jpg|png|webp))$/.test(url);
      if (['social', 'instagram', 'youtube', 'facebook'].some(key => value[key] && !validHttps(value[key])) || (value.whatsapp && !/^\d{8,15}$/.test(value.whatsapp)) ||
          !image(value.hero) || !image(value.logo) || (value.phone && !/^\+?[\d\s()-]{7,22}$/.test(value.phone)) ||
          (value.contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contact))) return fail('Check the contact details, social links and image addresses'), true;
    } else return fail('Page not found', 404), true;
    if (row && get('version') !== String(row.version)) return fail('This record changed. Reload and try again.', 409), true;
    let result;
    try {
      result = row ? await records.update(row, value) : await records.add(bucket, value, bucket === 'settings' ? 'website' : newListingKey);
      if (!result && newListingKey) result = await records.one(bucket, newListingKey);
    } catch (error) {
      if (page !== 'property') throw error;
      console.error('Property save failed:', error.message);
      return fail('The property could not be saved. Please try again.', 503), true;
    }
    if (!result) fail('This record changed. Reload and try again.', 409);
    else {
      await audit('Saved ' + bucket, bucket === 'settings' ? 'website' : row?.key || result.key || '');
      const saved = page === 'property' ? '?saved=' + encodeURIComponent(row?.key || result.key) + '#listing-' + encodeURIComponent(row?.key || result.key) : '';
      const emailStatus = page === 'account' ? await approvalMail(row, value) : '';
      redirect(res, '/' + role + '/' + next + saved + emailStatus);
    }
    return true;
  };
  handle.partnerFor = partnerFor;
  return handle;
}

export function validHttps(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
