import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const standaloneDir = resolve(appDir, '.next/standalone/frontend-next');
const standaloneServer = resolve(standaloneDir, 'server.js');

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((done) => server.close(done));
  return port;
}

const backendPort = await freePort();
const nextPort = await freePort();
let refreshUsed = false;
const savedSettings = { public: null, private: null };
const adminUsers = [];
const adminRoles = [{ id: 'r-staff', name: 'Urednik', description: 'Uređuje sadržaj', permissions: [{ permission: { key: 'news.manage' } }], _count: { users: 1 } }];
const adminPermissions = [{ id: 'p-news', key: 'news.manage', description: 'Upravljanje vijestima' }];
const mediaFolders = [{ id: 'folder-1', name: 'Grbovi', parentId: null, _count: { assets: 0 } }];
const mediaAssets = [];
const newsItems = [];
const newsCategories = [{ id: 'category-1', name: 'Klub', slug: 'klub' }];
const galleryItems = [];
const sponsorItems = [];
const trophyItems = [];
const timelineItems = [];
const contactMessages = [{ id: 'contact-1', name: 'Test Navijač', email: 'fan@example.test', subject: 'Utakmica', message: 'Pitanje za klub.', isRead: false, createdAt: '2026-11-27T12:00:00.000Z' }];
const newsletterSubscribers = [{ id: 'subscriber-1', email: 'fan@example.test', isActive: true, createdAt: '2026-11-27T12:00:00.000Z' }];
const newsletterCampaigns = [];
const cmsPages = [{ id: 'cms-home', slug: 'home', title: 'Početna', status: 'PUBLISHED', isSystem: true, seoTitle: 'FK', seoDesc: 'Dom', sections: [{ id: 'sec-home', pageId: 'cms-home', widgetType: 'hero', sortOrder: 0, config: { title: 'FK Gračanica' }, enabled: true }, { id: 'sec-deprecated-next', pageId: 'cms-home', widgetType: 'next-match', sortOrder: 1, config: { title: 'Deprecated next widget marker' }, enabled: true }, { id: 'sec-deprecated-last', pageId: 'cms-home', widgetType: 'last-result', sortOrder: 2, config: { title: 'Deprecated last widget marker' }, enabled: true }, { id: 'sec-sponsors', pageId: 'cms-home', widgetType: 'sponsors', sortOrder: 3, config: { limit: 2 }, enabled: true }, { id: 'sec-trophies', pageId: 'cms-home', widgetType: 'trophies', sortOrder: 4, config: { limit: 2 }, enabled: true }] }];
const cmsWidgets = [{ type: 'hero', label: 'Hero', category: 'layout' }, { type: 'news-grid', label: 'Vijesti', category: 'module' }];
const cmsMenu = { id: 'menu-main', key: 'main', items: [{ id: 'menu-home', label: 'Početna', sortOrder: 0, pageId: 'cms-home', path: '/', externalUrl: null, isSystem: true, enabled: true, children: [], page: { slug: 'home' } }] };
const appReleases = [{ id: 'release-1', version: '1.0.0', versionCode: 1, minSupportedVersionCode: 1, forceUpdate: false, status: 'PUBLISHED', publishedAt: '2026-11-20T12:00:00.000Z', apkSizeBytes: 1024 }];
const membershipItems = [{ id: 'membership-1', status: 'PENDING', startDate: null, endDate: null, user: { id: 'member-1', email: 'member@example.test', firstName: 'Član', lastName: 'Test' }, card: null }];
const ticketingOrders = [{ id: 'order-1', status: 'pending', total: '25', user: { email: 'fan@example.test' }, payment: { status: 'PENDING_BOX_OFFICE', method: 'box_office' }, tickets: [{ id: 'ticket-1', category: 'Tribina', price: '25', qrCode: 'ticket-qr-1', status: 'RESERVED', match: { homeClub: { name: 'FK Gračanica' }, awayClub: { name: 'NK Test' } } }] }];
const seasonPasses = [{ id: 'pass-1', status: 'ACTIVE', label: 'Sezonska karta', price: '80', createdAt: '2026-08-01T10:00:00.000Z', user: { email: 'fan@example.test', firstName: 'Navijač', lastName: 'Test' }, season: { name: '2026/27' } }];
const ticketingConfig = { settings: { 'ticketing.stadiumCapacity': '5000', 'ticketing.memberDiscountPercent': '10', 'ticketing.maxBoxOfficeTicketsPerUser': '4', 'ticketing.categories': JSON.stringify([{ id: 'cat-1', label: 'Tribina', price: 25, isActive: true }]), 'ticketing.seasonPassPrice': '80', 'ticketing.seasonPassLabel': 'Sezonska karta', 'ticketing.boxOfficeEnabled': 'true', 'ticketing.onlineEnabled': 'false', 'membership.onlineEnabled': 'false', 'membership.annualPrice': '50', 'payments.defaultProvider': 'stripe' }, categories: [{ id: 'cat-1', label: 'Tribina', price: 25, isActive: true }], onlineReady: false, providerStatus: { stripe: { keysOk: false, checkoutReady: false }, paypal: { keysOk: false, checkoutReady: false }, monri: { keysOk: false, checkoutReady: false }, defaultProvider: 'stripe' } };
const competitionItems = [{ id: 'competition-1', name: 'Premijer liga', slug: 'premijer-liga', isLeague: true }];
const seasonItems = [{ id: 'season-1', name: '2026/27', yearStart: 2026, yearEnd: 2027, isActive: true, competitions: [] }];
const editionItems = [];
const roundItems = [];
const matchItems = [];
const backend = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString();
  const send = (status, value) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(value));
  };
  const auth = request.headers.authorization;
  if (request.url === '/api/v1/auth/login' && request.method === 'POST') {
    return send(200, { user: { id: 'u1', email: 'test@example.com', permissions: ['dashboard.read', 'settings.read', 'settings.update', 'competitions.manage', 'matches.manage', 'live.manage', 'live.approve', 'membership.manage', 'ticketing.manage', 'contact.read', 'newsletter.read', 'newsletter.manage', 'cms.manage', 'app-releases.manage', 'trophies.manage', 'media.read'] }, accessToken: 'access-1', refreshToken: 'refresh-1' });
  }
  if (request.url === '/api/v1/auth/refresh' && request.method === 'POST') {
    const token = JSON.parse(body).refreshToken;
    if (token !== 'refresh-1' || refreshUsed) return send(401, { message: 'invalid refresh' });
    refreshUsed = true;
    return send(200, { accessToken: 'access-2', refreshToken: 'refresh-2' });
  }
  if (request.url === '/api/v1/auth/me') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2'
      ? send(200, { id: 'u1', email: 'test@example.com', permissions: ['dashboard.read', 'settings.read', 'settings.update', 'competitions.manage', 'matches.manage', 'live.manage', 'live.approve', 'membership.manage', 'ticketing.manage', 'contact.read', 'newsletter.read', 'newsletter.manage', 'cms.manage', 'app-releases.manage', 'trophies.manage', 'media.read'] })
      : send(401, { message: 'unauthorized' });
  }
  if (request.url === '/api/v1/dashboard/kpis') {
    return auth === 'Bearer access-2' ? send(200, { total: 1 }) : send(401, { message: 'expired' });
  }
  if (request.url === '/api/v1/news' || request.url?.startsWith('/api/v1/news?')) {
    if (request.method === 'GET') {
      const requestedStatus = new URL(request.url, 'http://localhost').searchParams.get('status');
      const visible = auth === 'Bearer access-1' || auth === 'Bearer access-2' ? newsItems : newsItems.filter((item) => item.status === 'PUBLISHED');
      return send(200, requestedStatus ? visible.filter((item) => item.status === requestedStatus) : visible);
    }
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
  }
  if (request.url?.startsWith('/api/v1/news/') && auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/news-categories' && request.method === 'GET') return send(200, newsCategories);
  if (request.url === '/api/v1/news' && request.method === 'POST') {
    const item = { id: 'news-1', status: 'DRAFT', ...JSON.parse(body) };
    newsItems.push(item);
    return send(201, item);
  }
  if (request.url === '/api/v1/news/news-1' && request.method === 'PATCH') {
    Object.assign(newsItems[0], JSON.parse(body));
    return send(200, newsItems[0]);
  }
  if (request.url === '/api/v1/news/news-1/submit' && request.method === 'PATCH') {
    newsItems[0].status = 'PENDING';
    return send(200, newsItems[0]);
  }
  if (request.url === '/api/v1/news/news-1/status' && request.method === 'PATCH') {
    newsItems[0].status = JSON.parse(body).status;
    return send(200, newsItems[0]);
  }
  if (request.url === '/api/v1/news-categories' && request.method === 'POST') {
    const category = { id: 'category-new', slug: 'omladinci', ...JSON.parse(body) };
    newsCategories.push(category);
    return send(201, category);
  }
  if (request.url === '/api/v1/gallery' || request.url?.startsWith('/api/v1/gallery?')) {
    if (request.method === 'GET') {
      const requestedStatus = new URL(request.url, 'http://localhost').searchParams.get('status');
      const visible = auth === 'Bearer access-1' || auth === 'Bearer access-2' ? galleryItems : galleryItems.filter((item) => item.status === 'PUBLISHED');
      return send(200, requestedStatus ? visible.filter((item) => item.status === requestedStatus) : visible);
    }
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    if (request.method === 'POST') {
      const item = { id: 'gallery-1', slug: 'kup-utakmica', status: 'DRAFT', photos: [], ...JSON.parse(body) };
      galleryItems.push(item);
      return send(201, item);
    }
  }
  if (request.url?.startsWith('/api/v1/gallery/') && auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/gallery/gallery-1' && request.method === 'GET') return send(200, galleryItems[0]);
  if (request.url === '/api/v1/gallery/gallery-1' && request.method === 'PATCH') {
    Object.assign(galleryItems[0], JSON.parse(body));
    return send(200, galleryItems[0]);
  }
  if (request.url === '/api/v1/gallery/gallery-1/status' && request.method === 'PATCH') {
    galleryItems[0].status = JSON.parse(body).status;
    return send(200, galleryItems[0]);
  }
  if (request.url === '/api/v1/gallery/gallery-1/photos' && request.method === 'POST') {
    const photo = { id: `photo-${galleryItems[0].photos.length + 1}`, ...JSON.parse(body) };
    galleryItems[0].photos.push(photo);
    return send(201, photo);
  }
  if (request.url === '/api/v1/gallery/gallery-1/photos/reorder' && request.method === 'POST') {
    const { photoIds } = JSON.parse(body);
    galleryItems[0].photos = photoIds.map((id) => galleryItems[0].photos.find((photo) => photo.id === id));
    return send(201, galleryItems[0].photos);
  }
  if (request.url?.startsWith('/api/v1/gallery/gallery-1/photos/photo-') && request.method === 'DELETE') {
    galleryItems[0].photos = galleryItems[0].photos.filter((photo) => `/api/v1/gallery/gallery-1/photos/${photo.id}` !== request.url);
    return send(200, { id: 'photo-1' });
  }
  if (request.url === '/api/v1/gallery/gallery-1' && request.method === 'DELETE') {
    galleryItems.splice(0, 1);
    return send(200, { id: 'gallery-1' });
  }
  if (request.url === '/api/v1/notifications?page=1&limit=20' && request.method === 'GET') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2'
      ? send(200, { data: [{ id: 'n1', title: 'Gol!', body: 'FK Gračanica je postigao pogodak.', type: 'success', isRead: false, createdAt: '2026-11-27T12:00:00.000Z' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } })
      : send(401, { message: 'unauthorized' });
  }
  if (request.url === '/api/v1/notifications/n1/read' && request.method === 'PATCH') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { ok: true }) : send(401, { message: 'unauthorized' });
  }
  if (request.url === '/api/v1/notifications/read-all' && request.method === 'PATCH') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { ok: true }) : send(401, { message: 'unauthorized' });
  }
  if (request.url?.startsWith('/api/v1/contact') && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'contact.read required' });
    const url = new URL(request.url, 'http://localhost');
    const search = url.searchParams.get('search')?.toLowerCase();
    const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
    const found = contactMessages.filter(item => (!search || `${item.name} ${item.email} ${item.subject} ${item.message}`.toLowerCase().includes(search)) && (!unreadOnly || !item.isRead));
    return send(200, { data: found, meta: { total: found.length, page: Number(url.searchParams.get('page') || 1), limit: Number(url.searchParams.get('limit') || 20), totalPages: 1 } });
  }
  if (request.url === '/api/v1/contact/read-all' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'contact.read required' });
    contactMessages.forEach(item => { item.isRead = true; });
    return send(200, { count: contactMessages.length });
  }
  if (request.url === '/api/v1/contact/contact-1/read' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'contact.read required' });
    contactMessages[0].isRead = true;
    return send(200, contactMessages[0]);
  }
  if (request.url === '/api/v1/contact/contact-1' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'contact.read required' });
    contactMessages.splice(0, 1);
    return send(200, { id: 'contact-1' });
  }
  if (request.url?.startsWith('/api/v1/newsletter?') && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'newsletter.read required' });
    const url = new URL(request.url, 'http://localhost');
    const search = url.searchParams.get('search')?.toLowerCase();
    const found = newsletterSubscribers.filter(item => !search || item.email.toLowerCase().includes(search));
    return send(200, { data: found, meta: { total: found.length, page: Number(url.searchParams.get('page') || 1), limit: Number(url.searchParams.get('limit') || 20), totalPages: 1 } });
  }
  if (request.url === '/api/v1/newsletter/export/csv' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'newsletter.read required' });
    response.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="newsletter.csv"' });
    response.end('email,createdAt\nfan@example.test,2026-11-27T12:00:00.000Z\n');
    return;
  }
  if (request.url === '/api/v1/newsletter/unsubscribe' && request.method === 'POST') {
    const { email } = JSON.parse(body);
    const row = newsletterSubscribers.find(item => item.email === email);
    if (!row) return send(404, { message: 'Pretplatnik nije pronađen' });
    row.isActive = false;
    return send(200, { ok: true });
  }
  if (request.url === '/api/v1/newsletter/campaigns' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'newsletter.read required' });
    return send(200, newsletterCampaigns);
  }
  if (request.url === '/api/v1/newsletter/campaigns' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'newsletter.manage required' });
    const campaign = { id: 'campaign-1', ...JSON.parse(body), htmlBody: '<p>Test</p>', status: 'DRAFT', sentAt: null, sentCount: 0, failCount: 0, targetCount: 1, createdAt: '2026-11-27T12:00:00.000Z' };
    newsletterCampaigns.push(campaign);
    return send(201, campaign);
  }
  if (request.url === '/api/v1/newsletter/campaigns/preview' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'newsletter.manage required' });
    return send(200, { html: '<html><body><p>Pregled</p></body></html>' });
  }
  if (request.url === '/api/v1/newsletter/campaigns/campaign-1/send' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'newsletter.manage required' });
    newsletterCampaigns[0].status = 'SENT';
    newsletterCampaigns[0].sentCount = 1;
    return send(200, newsletterCampaigns[0]);
  }
  if (request.url === '/api/v1/app-releases' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'app-releases.manage required' });
    return send(200, appReleases);
  }
  if (request.url === '/api/v1/app-releases/upload' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'app-releases.manage required' });
    if (!request.headers['content-type']?.startsWith('multipart/form-data; boundary=')) return send(400, { message: 'multipart/form-data required' });
    return send(201, { apkPath: 'app-releases/2026/11/app-test.apk', apkSha256: 'a'.repeat(64), apkSizeBytes: Buffer.byteLength(body) });
  }
  if (request.url === '/api/v1/app-releases' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'app-releases.manage required' });
    const release = { id: 'release-new', status: 'DRAFT', publishedAt: null, ...JSON.parse(body) };
    appReleases.unshift(release);
    return send(201, release);
  }
  if (request.url === '/api/v1/app-releases/release-new' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'app-releases.manage required' });
    Object.assign(appReleases[0], JSON.parse(body));
    if (appReleases[0].status === 'PUBLISHED') appReleases[0].publishedAt = '2026-11-27T12:00:00.000Z';
    return send(200, appReleases[0]);
  }
  if (request.url === '/api/v1/cms/widgets' && request.method === 'GET') return send(200, cmsWidgets);
  if (request.url === '/api/v1/cms/pages?admin=1' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    return send(200, cmsPages);
  }
  if (request.url?.startsWith('/api/v1/cms/pages/') && request.method === 'GET') {
    if (request.url.includes('admin=1') && auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    const slug = request.url.split('/')[5]?.split('?')[0];
    const page = cmsPages.find(item => item.slug === slug);
    return page && (request.url.includes('admin=1') || page.status === 'PUBLISHED') ? send(200, page) : send(404, { message: 'Stranica nije pronađena' });
  }
  if (request.url === '/api/v1/cms/pages' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    const page = { id: 'cms-page-1', status: 'DRAFT', isSystem: false, sections: [], ...JSON.parse(body) };
    cmsPages.push(page);
    return send(201, page);
  }
  if (request.url === '/api/v1/cms/pages/cms-page-1' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    Object.assign(cmsPages.find(item => item.id === 'cms-page-1'), JSON.parse(body));
    return send(200, cmsPages.find(item => item.id === 'cms-page-1'));
  }
  if (request.url === '/api/v1/cms/pages/cms-page-1' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    cmsPages.splice(cmsPages.findIndex(item => item.id === 'cms-page-1'), 1);
    return send(200, { id: 'cms-page-1' });
  }
  if (request.url === '/api/v1/cms/pages/cms-page-1/sections' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    const section = { id: 'section-new', pageId: 'cms-page-1', sortOrder: 0, enabled: true, ...JSON.parse(body) };
    cmsPages.find(item => item.id === 'cms-page-1').sections.push(section);
    return send(201, section);
  }
  if (request.url === '/api/v1/cms/pages/cms-page-1/sections/reorder' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    const ids = JSON.parse(body).ids;
    const page = cmsPages.find(item => item.id === 'cms-page-1');
    page.sections.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
    return send(200, page.sections);
  }
  if (request.url === '/api/v1/cms/pages/cms-page-1/sections/section-new' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    const section = cmsPages.find(item => item.id === 'cms-page-1').sections[0];
    Object.assign(section, JSON.parse(body));
    return send(200, section);
  }
  if (request.url === '/api/v1/cms/pages/cms-page-1/sections/section-new' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    cmsPages.find(item => item.id === 'cms-page-1').sections = [];
    return send(200, { id: 'section-new' });
  }
  if (request.url === '/api/v1/cms/menus/main' && request.method === 'GET') return send(200, cmsMenu);
  if (request.url === '/api/v1/cms/menus/main' && request.method === 'PUT') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'cms.manage required' });
    const rows = JSON.parse(body).items;
    cmsMenu.items = rows.filter(item => !item.parentId).map(item => ({ ...item, isSystem: item.id === 'menu-home', children: rows.filter(child => child.parentId === item.id) }));
    return send(200, cmsMenu);
  }
  if (request.url === '/api/v1/newsletter/unsubscribe?token=valid-token' && request.method === 'GET') {
    return send(200, { ok: true });
  }
  if (request.url.startsWith('/api/v1/newsletter/unsubscribe?token=') && request.method === 'GET') {
    return send(404, { message: 'invalid token' });
  }
  if (request.url.startsWith('/api/v1/payments/monri/form?') && request.method === 'GET') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2'
      ? send(200, { action: 'https://ipgtest.monri.com/v2/form', fields: { order_number: 't-1', digest: 'signed-test-value', amount: '500' } })
      : send(401, { message: 'unauthorized' });
  }
  if (request.url === '/api/v1/public/showcase' && request.method === 'GET') {
    return send(200, {
      modeOn: true, overallPercent: 71,
      club: { name: 'FK Showcase', tagline: 'Zajedno jači', crestUrl: '', email: 'klub@example.test', phone: '+387 30 000 000', address: 'Gračanica', launchNote: 'Uskoro.' },
      modules: [{ id: 'news', title: 'Vijesti', percent: 80, badge: 'ready', surfaces: ['web'], summary: 'Objave i sadržaj.' }],
      sections: [{ id: 'surfaces', title: 'Tri površine', body: 'Jedan sistem.' }, { id: 'fan', title: 'Put navijača', body: 'Od sadržaja do ulaza.', moduleIds: ['news'] }],
      roles: [{ id: 'editor', title: 'Urednik', who: 'Sadržaj', tasks: ['Piše vijesti'], home: ['Redakcijska lista'] }],
    });
  }
  if (request.url === '/api/v1/contact' && request.method === 'POST') return send(201, { id: 'contact-1', success: true });
  if (request.url === '/api/v1/newsletter/subscribe' && request.method === 'POST') return send(201, { success: true });
  if (request.url === '/api/v1/matches/live-test' && request.method === 'GET') {
    return send(200, {
      id: 'live-test', status: 'SCHEDULED', scheduledAt: '2026-11-27T18:00:00.000Z', homeScore: 0, awayScore: 0,
      homeClubId: 'club-home', awayClubId: 'club-away', venue: 'Gradski stadion', lineupConfigured: true,
      homeClub: { id: 'club-home', name: 'FK Gračanica', isOwnClub: true, crestPath: null },
      awayClub: { id: 'club-away', name: 'NK Test', crestPath: null },
      lineup: [
        { id: 'lh1', clubId: 'club-home', playerId: 'p1', isStarter: true, player: { firstName: 'Amir', lastName: 'Domaći', number: 1 } },
        { id: 'la1', clubId: 'club-away', playerId: 'p2', isStarter: true, player: { firstName: 'Ena', lastName: 'Gostujuća', number: 9 } },
      ], events: [],
    });
  }
  if (request.url === '/api/v1/competitions' && request.method === 'GET') return send(200, competitionItems);
  if (request.url === '/api/v1/competitions' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const item = { id: 'competition-new', slug: 'kup-test', ...JSON.parse(body) };
    competitionItems.push(item);
    return send(201, item);
  }
  if (request.url === '/api/v1/competitions/competition-new' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    Object.assign(competitionItems.at(-1), JSON.parse(body));
    return send(200, competitionItems.at(-1));
  }
  if (request.url === '/api/v1/seasons' && request.method === 'GET') return send(200, seasonItems);
  if (request.url === '/api/v1/seasons/season-1' && request.method === 'GET') return send(200, seasonItems[0]);
  if (request.url === '/api/v1/seasons/season-1/competitions' && request.method === 'GET') return send(200, editionItems);
  if (request.url === '/api/v1/seasons' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const item = { id: 'season-new', ...JSON.parse(body) };
    seasonItems.push(item);
    return send(201, item);
  }
  if (request.url === '/api/v1/seasons/season-1/competitions' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const item = { id: 'edition-1', seasonId: 'season-1', participants: [], ...JSON.parse(body) };
    editionItems.push(item);
    return send(201, item);
  }
  if (request.url === '/api/v1/seasons/season-1/competitions/edition-1' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    Object.assign(editionItems[0], JSON.parse(body));
    return send(200, editionItems[0]);
  }
  if (request.url?.startsWith('/api/v1/rounds?') && request.method === 'GET') {
    const seasonId = new URL(request.url, 'http://localhost').searchParams.get('seasonId');
    return send(200, roundItems.filter((item) => item.seasonId === seasonId));
  }
  if (request.url === '/api/v1/rounds' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const item = { id: 'round-1', _count: { matches: 0 }, ...JSON.parse(body) };
    roundItems.push(item);
    return send(201, item);
  }
  if (request.url === '/api/v1/matches' || request.url?.startsWith('/api/v1/matches?')) {
    if (request.method === 'GET') {
      const params = new URL(request.url, 'http://localhost').searchParams;
      return send(200, matchItems.filter((item) => item.seasonId === params.get('seasonId') && item.roundId === params.get('roundId')));
    }
    if (request.method === 'POST') {
      if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
      const item = { id: 'match-1', status: 'SCHEDULED', homeScore: 0, awayScore: 0, ...JSON.parse(body) };
      matchItems.push(item);
      roundItems[0]._count.matches += 1;
      return send(201, item);
    }
  }
  if (request.url === '/api/v1/matches/match-1' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    Object.assign(matchItems[0], JSON.parse(body));
    return send(200, matchItems[0]);
  }
  if (request.url === '/api/v1/matches/match-1' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    matchItems.splice(0, 1);
    roundItems[0]._count.matches = 0;
    return send(200, { id: 'match-1' });
  }
  if (request.url === '/api/v1/hall-of-fame' && request.method === 'GET') return send(200, [{ id: 'legend-1', name: 'Legenda kluba', years: '1984–1990' }]);
  if (request.url === '/api/v1/sponsors' && request.method === 'GET') return send(200, sponsorItems);
  if (request.url === '/api/v1/sponsors' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const sponsor = { id: 'sponsor-1', sortOrder: sponsorItems.length, ...JSON.parse(body) };
    sponsorItems.push(sponsor);
    return send(201, sponsor);
  }
  if (request.url === '/api/v1/sponsors/reorder' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const { ids } = JSON.parse(body);
    sponsorItems.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return send(200, sponsorItems);
  }
  if (request.url === '/api/v1/sponsors/sponsor-1' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    Object.assign(sponsorItems[0], JSON.parse(body));
    return send(200, sponsorItems[0]);
  }
  if (request.url === '/api/v1/sponsors/sponsor-1' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    sponsorItems.splice(0, 1);
    return send(200, { id: 'sponsor-1' });
  }
  if (request.url === '/api/v1/trophies' && request.method === 'GET') return send(200, trophyItems);
  if (request.url === '/api/v1/trophies' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const trophy = { id: 'trophy-1', ...JSON.parse(body) };
    if (trophy.featured) trophyItems.forEach((item) => { item.featured = false; });
    trophyItems.push(trophy);
    return send(201, trophy);
  }
  if (request.url === '/api/v1/trophies/trophy-1' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const payload = JSON.parse(body);
    if (payload.featured) trophyItems.forEach((item) => { item.featured = false; });
    Object.assign(trophyItems[0], payload);
    return send(200, trophyItems[0]);
  }
  if (request.url === '/api/v1/trophies/trophy-1' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    trophyItems.splice(0, 1);
    return send(200, { id: 'trophy-1' });
  }
  if (request.url === '/api/v1/club-timeline' && request.method === 'GET') return send(200, timelineItems);
  if (request.url === '/api/v1/club-timeline' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const event = { id: `timeline-${timelineItems.length + 1}`, sortOrder: timelineItems.length, ...JSON.parse(body) };
    timelineItems.push(event);
    return send(201, event);
  }
  if (request.url === '/api/v1/club-timeline/reorder' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    const { ids } = JSON.parse(body);
    timelineItems.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return send(200, timelineItems);
  }
  if (request.url === '/api/v1/club-timeline/timeline-1' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    Object.assign(timelineItems[0], JSON.parse(body));
    return send(200, timelineItems[0]);
  }
  if (request.url === '/api/v1/club-timeline/timeline-1' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    timelineItems.splice(0, 1);
    return send(200, { id: 'timeline-1' });
  }
  if (request.url === '/api/v1/ticketing/admin/config' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    return send(200, ticketingConfig);
  }
  if (request.url === '/api/v1/ticketing/admin/config' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    const updates = JSON.parse(body);
    ticketingConfig.settings = { ...ticketingConfig.settings, ...updates };
    if (updates['ticketing.categories']) ticketingConfig.categories = JSON.parse(updates['ticketing.categories']);
    return send(200, ticketingConfig);
  }
  if (request.url === '/api/v1/ticketing/admin/orders' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    return send(200, ticketingOrders);
  }
  if (request.url === '/api/v1/ticketing/orders/order-1' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    return send(200, ticketingOrders[0]);
  }
  if (request.url === '/api/v1/ticketing/orders/order-1/confirm-payment' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    ticketingOrders[0].status = 'paid';
    ticketingOrders[0].payment.status = 'PAID';
    return send(200, ticketingOrders[0]);
  }
  if (request.url === '/api/v1/ticketing/orders/order-1/confirm-refund' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    ticketingOrders[0].status = 'refunded';
    return send(200, ticketingOrders[0]);
  }
  if (request.url === '/api/v1/ticketing/admin/orders/order-1/cancel' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    ticketingOrders[0].status = 'cancelled';
    return send(200, ticketingOrders[0]);
  }
  if (request.url === '/api/v1/ticketing/season-pass/admin' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    return send(200, seasonPasses);
  }
  if (request.url === '/api/v1/ticketing/season-pass/admin/issue' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'ticketing.manage required' });
    seasonPasses.push({ ...seasonPasses[0], id: 'pass-new', user: { ...seasonPasses[0].user, email: JSON.parse(body).email } });
    return send(201, seasonPasses.at(-1));
  }
  if (request.url === '/api/v1/ticketing/validate' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'admissions.scan required' });
    return send(200, { id: 'ticket-1', status: 'PAID_AT_BOX_OFFICE', category: 'Tribina' });
  }
  if (request.url === '/api/v1/membership' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'membership.manage required' });
    return send(200, membershipItems);
  }
  if (request.url === '/api/v1/membership/admin' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'membership.manage required' });
    const payload = JSON.parse(body);
    const item = { id: 'membership-new', status: payload.activate ? 'ACTIVE' : 'PENDING', user: { id: 'member-new', email: payload.email, firstName: 'Novi', lastName: 'Član' }, card: payload.activate ? { cardNumber: 'FK-NEWMEMBER', qrCode: 'member-membership-new_qr' } : null };
    membershipItems.push(item);
    return send(201, item);
  }
  if (request.url === '/api/v1/membership/membership-1' && request.method === 'GET') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'membership.manage required' });
    return send(200, membershipItems[0]);
  }
  if (request.url?.match(/^\/api\/v1\/membership\/membership-1\/(activate|renew|suspend|cancel)$/) && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'membership.manage required' });
    const action = request.url.split('/').at(-1);
    membershipItems[0].status = ({ activate: 'ACTIVE', renew: 'ACTIVE', suspend: 'SUSPENDED', cancel: 'CANCELLED' })[action];
    if (action === 'activate' && !membershipItems[0].card) membershipItems[0].card = { cardNumber: 'FK-MEMBER1', qrCode: 'member-membership-1_qr' };
    return send(200, membershipItems[0]);
  }
  if (request.url === '/api/v1/settings/public' && request.method === 'GET') return send(200, savedSettings.public ?? { 'club.name': 'FK Gračanica', 'modules.ticketing': 'true' });
  if (request.url === '/api/v1/settings/private' && request.method === 'GET') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2'
      ? send(200, savedSettings.private ?? { 'smtp.host': 'mail.example.test', 'feature.live': 'true', 'newsletter.blastEnabled': 'true' })
      : send(401, { message: 'settings.read required' });
  }
  if (request.url === '/api/v1/settings/module-flags' && request.method === 'GET') return send(200, { 'modules.ticketing': 'true', 'modules.competitions': 'true', 'feature.live': 'true' });
  if (request.url === '/api/v1/settings/public' && request.method === 'PUT') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'settings.update required' });
    savedSettings.public = { ...(savedSettings.public ?? {}), ...JSON.parse(body) };
    return send(200, savedSettings.public);
  }
  if (request.url === '/api/v1/settings/private' && request.method === 'PUT') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'settings.update required' });
    savedSettings.private = { ...(savedSettings.private ?? {}), ...JSON.parse(body) };
    return send(200, savedSettings.private);
  }
  if (request.url.startsWith('/api/v1/users?') && request.method === 'GET') {
    return auth === 'Bearer access-1' || auth === 'Bearer access-2'
      ? send(200, { data: adminUsers, meta: { total: adminUsers.length, page: 1, limit: 20, totalPages: 1 } })
      : send(401, { message: 'users.read required' });
  }
  if (request.url === '/api/v1/users/role-options' && request.method === 'GET') return send(200, [{ id: 'r-staff', name: 'Urednik' }]);
  if (request.url === '/api/v1/users' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'users.create required' });
    const user = { id: 'u-new', ...JSON.parse(body), isActive: true, roles: [] };
    adminUsers.push(user);
    return send(201, user);
  }
  if (request.url === '/api/v1/users/u-new' && request.method === 'PATCH') {
    const updated = { ...adminUsers[0], ...JSON.parse(body) };
    adminUsers[0] = updated;
    return send(200, updated);
  }
  if (request.url === '/api/v1/users/u-new' && request.method === 'DELETE') {
    adminUsers.splice(0, 1);
    return send(200, { id: 'u-new', isActive: false });
  }
  if (request.url === '/api/v1/rbac/roles' && request.method === 'GET') return send(200, adminRoles);
  if (request.url === '/api/v1/rbac/permissions' && request.method === 'GET') return send(200, adminPermissions);
  if (request.url === '/api/v1/rbac/roles' && request.method === 'POST') {
    const role = { id: 'r-new', ...JSON.parse(body), permissions: [], _count: { users: 0 } };
    adminRoles.push(role);
    return send(201, role);
  }
  if (request.url === '/api/v1/rbac/roles/r-new/permissions' && request.method === 'PATCH') {
    adminRoles[1].permissions = JSON.parse(body).permissionKeys.map((key) => ({ permission: { key } }));
    return send(200, adminRoles[1]);
  }
  if (request.url === '/api/v1/rbac/roles/r-new' && request.method === 'DELETE') {
    adminRoles.splice(1, 1);
    return send(200, { ok: true });
  }
  if (request.url === '/api/v1/media/folders' && request.method === 'GET') return send(200, mediaFolders);
  if (request.url === '/api/v1/media/folders' && request.method === 'POST') {
    const folder = { id: 'folder-new', ...JSON.parse(body), _count: { assets: 0 } };
    mediaFolders.push(folder);
    return send(201, folder);
  }
  if (request.url === '/api/v1/media/folders/folder-new' && request.method === 'PATCH') {
    const folder = mediaFolders.find((item) => item.id === 'folder-new');
    Object.assign(folder, JSON.parse(body));
    return send(200, folder);
  }
  if (request.url === '/api/v1/media/folders/folder-new' && request.method === 'DELETE') {
    mediaFolders.splice(mediaFolders.findIndex((item) => item.id === 'folder-new'), 1);
    return send(200, { success: true });
  }
  if (request.url.startsWith('/api/v1/media/assets?') && request.method === 'GET') {
    return send(200, { data: mediaAssets, meta: { total: mediaAssets.length, page: 1, limit: 24, totalPages: 1 } });
  }
  if (request.url === '/api/v1/upload' && request.method === 'POST') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    assert.match(request.headers['content-type'] ?? '', /^multipart\/form-data; boundary=/);
    return send(201, { path: 'originals/avatar.png' });
  }
  if (request.url === '/api/v1/auth/profile' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    return send(200, { avatarPath: JSON.parse(body).avatarPath });
  }
  if (request.url === '/api/v1/auth/preferences' && request.method === 'PATCH') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    return send(200, { notifyLiveMatch: JSON.parse(body).notifyLiveMatch });
  }
  if (request.url === '/api/v1/auth/profile/avatar' && request.method === 'DELETE') {
    if (auth !== 'Bearer access-1' && auth !== 'Bearer access-2') return send(401, { message: 'unauthorized' });
    return send(200, { avatarPath: null });
  }
  if (request.url === '/api/v1/media/upload' && request.method === 'POST') {
    const asset = { id: 'media-1', filename: 'crest.png', originalPath: 'originals/crest.png', thumbPath: null, mediumPath: null, mimeType: 'image/png', size: 128, folderId: 'folder-1', tags: null };
    mediaAssets.push(asset);
    return send(201, asset);
  }
  if (request.url === '/api/v1/media/assets/media-1' && request.method === 'PATCH') {
    Object.assign(mediaAssets[0], JSON.parse(body));
    return send(200, mediaAssets[0]);
  }
  if (request.url === '/api/v1/media/assets/media-1/replace' && request.method === 'POST') {
    Object.assign(mediaAssets[0], { filename: 'crest-v2.png', size: 256 });
    return send(200, mediaAssets[0]);
  }
  if (request.url === '/api/v1/media/assets/media-1' && request.method === 'DELETE') {
    mediaAssets.splice(0, 1);
    return send(200, { id: 'media-1' });
  }
  if (request.url === '/api/v1/ticketing/config' && request.method === 'GET') return send(200, { modulesTicketing: true, salesModes: { boxOffice: true, online: false } });
  if (request.url === '/api/v1/matches/live-test/lineup' && request.method === 'PUT') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, JSON.parse(body).slots) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/pending' && request.method === 'GET') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, [{ id: 'live-test', status: 'FINISHED', reportStatus: 'PENDING_APPROVAL', homeClub: { name: 'FK Gračanica' }, awayClub: { name: 'NK Test' }, homeScore: 1, awayScore: 0 }]) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/approve' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { id: 'live-test', reportStatus: 'APPROVED' }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/start' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { id: 'live-test', status: 'LIVE' }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/events' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(201, { id: 'live-event-1', ...JSON.parse(body) }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/comments' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(201, { id: 'live-comment-1', ...JSON.parse(body) }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/stream' && request.method === 'PATCH') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { id: 'live-test', liveStreamUrl: JSON.parse(body).url }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/stoppage' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { id: 'live-test', ...JSON.parse(body) }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/report/events' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(201, { id: 'report-event-1', ...JSON.parse(body) }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/report/events/report-event-1' && request.method === 'DELETE') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { ok: true }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/report/comments' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(201, { id: 'report-comment-1', ...JSON.parse(body) }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/live/matches/live-test/report/submit' && request.method === 'POST') return auth === 'Bearer access-1' || auth === 'Bearer access-2' ? send(200, { id: 'live-test', reportStatus: 'PENDING_APPROVAL' }) : send(401, { message: 'unauthorized' });
  if (request.url === '/api/v1/statistics/matches/live-test/overview' && request.method === 'GET') return send(200, { team: { home: {}, away: {} } });
  if (request.url.startsWith('/api/v1/clubs/') && request.url.endsWith('/squad') && request.method === 'GET') return send(200, { formation: { def: 4, mid: 3, fwd: 3 }, slots: [] });
  if (request.url === '/api/v1/auth/logout' && request.method === 'POST') {
    return auth === 'Bearer access-2' && JSON.parse(body).refreshToken === 'refresh-2'
      ? send(200, { success: true })
      : send(401, { message: 'unauthorized' });
  }
  return send(404, { message: `unexpected ${request.method} ${request.url}` });
});
backend.listen(backendPort, '127.0.0.1');
await once(backend, 'listening');

const next = spawn(process.execPath, [standaloneServer], {
  cwd: standaloneDir,
  env: {
    ...process.env,
    PORT: String(nextPort),
    HOSTNAME: '127.0.0.1',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
    NODE_ENV: 'production',
  },
  stdio: process.env.AUTH_PROXY_DEBUG ? 'inherit' : 'ignore',
});
const base = `http://127.0.0.1:${nextPort}`;

async function waitForNext() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (next.exitCode !== null) throw new Error(`Next exited with code ${next.exitCode}`);
    try {
      const response = await fetch(`${base}/prijava`);
      if (response.ok) return;
    } catch {
      await new Promise((done) => setTimeout(done, 500));
      continue;
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error('Next did not start within 30 seconds');
}

function cookieHeader(setCookies) {
  return setCookies.map((value) => value.split(';', 1)[0]).join('; ');
}

try {
  await waitForNext();
  // Server render of the real shell and a public page (ignore serialized RSC scripts).
  const shellPage = await fetch(`${base}/kontakt`);
  assert.equal(shellPage.status, 200);
  const shellHtml = (await shellPage.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.equal((shellHtml.match(/<main(?:\s|>)/gi) ?? []).length, 1, 'PublicShell + /kontakt renders exactly one main');
  assert.match(shellHtml, /<main\b[^>]*id="sadrzaj"/);
  assert.match(shellHtml, /href="#sadrzaj"/);
  assert.match(shellHtml, /Podrška/);
  assert.match(shellHtml, /Pošaljite nam poruku — odgovaramo u najkraćem roku/);
  assert.match(shellHtml, /Pišite nam/);
  assert.match(shellHtml, /Naslov/);
  assert.match(shellHtml, /opcionalno/);
  assert.match(shellHtml, /Poruka/);
  assert.match(shellHtml, /Pošalji poruku/);
  const hallPage = await fetch(`${base}/o-klubu/kuca-slavnih`);
  assert.equal(hallPage.status, 200);
  const hallHtml = await hallPage.text();
  assert.match(hallHtml, /Lica koja su zauvijek ucrtana u historiju/);
  assert.match(hallHtml, /Legendi/);
  assert.match(hallHtml, /Legenda kluba/);
  assert.match(hallHtml, /Ekskluzivno poglavlje/);
  assert.match(hallHtml, /Nazad na O klubu/);
  assert.match(hallHtml, /Završna nota/);
  assert.match(hallHtml, /1984/);
  sponsorItems.push({ id: 'fixture-main', name: 'Generalni partner', tier: 'GENERAL', logoPath: 'originals/partner.png', url: 'https://example.test' }, { id: 'fixture-other', name: 'Zlatni partner', tier: 'GOLD', url: 'javascript:alert(1)' }, { id: 'fixture-extra', name: 'Treći partner', tier: 'SILVER' });
  trophyItems.push({ id: 'fixture-t1', name: 'Prvi kup', year: 1999, featured: false }, { id: 'fixture-t2', name: 'Istaknuti pehar', year: 2021, featured: true, description: '<p>Veliki uspjeh</p><script>evilTrophy()</script>', imagePath: 'originals/pehar.png' }, { id: 'fixture-t3', name: 'Treći kup', year: 2022 });
  const heroPage = await fetch(`${base}/`);
  assert.equal(heroPage.status, 200);
  const heroHtml = (await heroPage.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.match(heroHtml, /min-h-\[100dvh\]/, 'Vite hero fills the viewport');
  assert.match(heroHtml, /text-gradient-club/, 'Vite hero title styling');
  assert.match(heroHtml, /FK Gračanica/, 'CMS hero title is rendered');
  assert.doesNotMatch(heroHtml, /Deprecated (next|last) widget marker/, 'deprecated Vite match widgets render no content');
  assert.doesNotMatch(heroHtml, /Nema najavljene utakmice|Nema posljednjih rezultata/, 'deprecated widgets render no empty state');
  assert.match(heroHtml, /Glavni sponzor/);
  assert.match(heroHtml, /Generalni partner/);
  assert.match(heroHtml, /medium\/partner.webp/);
  assert.match(heroHtml, /Zlatni partner/);
  assert.doesNotMatch(heroHtml, /Treći partner|javascript:alert/);
  assert.match(heroHtml, /Najveći uspjeh/);
  assert.match(heroHtml, /Istaknuti pehar/);
  assert.match(heroHtml, /Veliki uspjeh/);
  assert.match(heroHtml, /Prvi kup/);
  assert.doesNotMatch(heroHtml, /Treći kup|evilTrophy/);
  trophyItems.splice(0);
  sponsorItems.splice(0);

  const routeAliases = [
    ['/admin/analytics', '/admin/analitika'],
    ['/admin/newsletter', '/admin/komunikacije?tab=newsletter'],
    ['/admin/hall-of-fame', '/admin/naslijede?tab=hall-of-fame'],
    ['/admin/seasons/season-1/competitions/edition-1', '/admin/sezone/season-1/takmicenja/edition-1'],
    ['/hall-of-fame', '/o-klubu'],
  ];
  for (const [legacyPath, nextPath] of routeAliases) {
    const response = await fetch(`${base}${legacyPath}`, { redirect: 'manual' });
    assert.equal(response.status, 301, `${legacyPath} should return permanent 301 redirect`);
    const location = new URL(response.headers.get('location'), base);
    assert.equal(location.pathname + location.search, nextPath);
  }

  const showcasePage = await fetch(`${base}/platforma`);
  assert.equal(showcasePage.status, 200, 'showcase page should load from the public showcase API');
  const showcaseHtml = await showcasePage.text();
  assert.match(showcaseHtml, /FK Showcase/);
  assert.match(showcaseHtml, /Tri površine/);
  assert.match(showcaseHtml, /Put navijača/);
  const showcaseContact = await fetch(`${base}/api/backend/contact`, {
    method: 'POST', headers: { origin: base, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Test User', email: 'user@example.test', subject: 'Platforma', message: 'Ovo je testna poruka.' }),
  });
  assert.equal(showcaseContact.status, 201, 'showcase contact form should use the same-origin BFF');
  const showcaseNewsletter = await fetch(`${base}/api/backend/newsletter/subscribe`, {
    method: 'POST', headers: { origin: base, 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'user@example.test' }),
  });
  assert.equal(showcaseNewsletter.status, 201, 'showcase newsletter form should use the same-origin BFF');

  const livePage = await fetch(`${base}/live/live-test`);
  assert.equal(livePage.status, 200, 'Next live match route should server-render from public match API');
  const liveHtml = await livePage.text();
  assert.match(liveHtml, /FK Gračanica/);
  assert.match(liveHtml, /NK Test/);
  assert.match(liveHtml, /Amir Domaći/);
  const publicLiveRequests = await Promise.all([
    fetch(`${base}/api/backend/clubs/club-home/squad`),
    fetch(`${base}/api/backend/sponsors`),
    fetch(`${base}/api/backend/settings/public`),
    fetch(`${base}/api/backend/ticketing/config`),
    fetch(`${base}/api/backend/statistics/matches/live-test/overview`),
  ]);
  assert.ok(publicLiveRequests.every((response) => response.status === 200), 'live prematch, ticketing, sponsor, settings and halftime stats APIs must pass through public BFF');

  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { origin: base, 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'test@example.com', password: 'safe-test-password' }),
  });
  if (login.status !== 200) assert.fail(`login failed: ${login.status} ${await login.text()}`);
  const loginBody = await login.json();
  assert.equal(loginBody.user.email, 'test@example.com');
  assert.equal('accessToken' in loginBody, false, 'access token must not be exposed to JavaScript');
  const loginCookies = login.headers.getSetCookie();
  assert.equal(loginCookies.length, 2);
  assert.ok(loginCookies.every((cookie) => /httponly/i.test(cookie)));

  const session = await fetch(`${base}/api/backend/auth/me`, { headers: { cookie: cookieHeader(loginCookies) } });
  if (session.status !== 200) assert.fail(`BFF session failed: ${session.status} ${await session.text()}`);

  const membershipDenied = await fetch(`${base}/api/backend/membership`);
  assert.equal(membershipDenied.status, 401, 'membership administration must remain protected without a session');
  const memberships = await fetch(`${base}/api/backend/membership`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(memberships.status, 200, 'membership list should pass through the authenticated BFF');
  assert.equal((await memberships.json())[0].status, 'PENDING');
  const membershipDetail = await fetch(`${base}/api/backend/membership/membership-1`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(membershipDetail.status, 200, 'membership details should pass through the authenticated BFF');
  const createMembership = await fetch(`${base}/api/backend/membership/admin`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'member-new@example.test', activate: true }),
  });
  assert.equal(createMembership.status, 201, 'admin membership creation should pass through the authenticated BFF');
  assert.equal((await createMembership.json()).card.cardNumber, 'FK-NEWMEMBER');
  const suspendMembership = await fetch(`${base}/api/backend/membership/membership-1/suspend`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies) },
  });
  assert.equal(suspendMembership.status, 200, 'membership lifecycle updates should pass through the authenticated BFF');
  assert.equal((await suspendMembership.json()).status, 'SUSPENDED');

  const ticketingConfigResponse = await fetch(`${base}/api/backend/ticketing/admin/config`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(ticketingConfigResponse.status, 200, 'ticketing admin configuration should pass through the authenticated BFF');
  const savedTicketingConfig = await fetch(`${base}/api/backend/ticketing/admin/config`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ 'ticketing.boxOfficeEnabled': 'false', 'ticketing.categories': JSON.stringify([{ id: 'cat-2', label: 'VIP', price: 50, isActive: true }]) }),
  });
  assert.equal(savedTicketingConfig.status, 200, 'ticketing configuration changes should pass through the authenticated BFF');
  assert.equal((await savedTicketingConfig.json()).categories[0].label, 'VIP');
  const ticketOrders = await fetch(`${base}/api/backend/ticketing/admin/orders`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(ticketOrders.status, 200, 'ticketing orders should pass through the authenticated BFF');
  const ticketOrder = await fetch(`${base}/api/backend/ticketing/orders/order-1`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(ticketOrder.status, 200, 'ticket order detail should pass through the authenticated BFF');
  const confirmedTicketPayment = await fetch(`${base}/api/backend/ticketing/orders/order-1/confirm-payment`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(confirmedTicketPayment.status, 200, 'ticket payment confirmation should pass through the authenticated BFF');
  assert.equal((await confirmedTicketPayment.json()).status, 'paid');
  const passes = await fetch(`${base}/api/backend/ticketing/season-pass/admin`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(passes.status, 200, 'season passes should pass through the authenticated BFF');
  const issuePass = await fetch(`${base}/api/backend/ticketing/season-pass/admin/issue`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'fan-new@example.test' }),
  });
  assert.equal(issuePass.status, 201, 'box-office season pass issue should pass through the authenticated BFF');
  const validateTicket = await fetch(`${base}/api/backend/ticketing/validate`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ qrCode: 'ticket-qr-1' }),
  });
  assert.equal(validateTicket.status, 200, 'ticket scanning/validation should pass through the authenticated BFF');

  const contactMessagesResponse = await fetch(`${base}/api/backend/contact?page=1&limit=20&unreadOnly=true`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(contactMessagesResponse.status, 200, 'contact messages should pass through the authenticated BFF');
  assert.equal((await contactMessagesResponse.json()).data[0].isRead, false);
  const markContactRead = await fetch(`${base}/api/backend/contact/contact-1/read`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(markContactRead.status, 200, 'contact read state should pass through the authenticated BFF');
  const markAllContacts = await fetch(`${base}/api/backend/contact/read-all`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(markAllContacts.status, 200, 'mark-all-read should pass through the authenticated BFF');
  const newsletterSubscribersResponse = await fetch(`${base}/api/backend/newsletter?page=1&limit=20&search=fan`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(newsletterSubscribersResponse.status, 200, 'newsletter subscribers should pass through the authenticated BFF');
  const csvExport = await fetch(`${base}/api/backend/newsletter/export/csv`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(csvExport.status, 200, 'subscriber CSV should pass through the authenticated BFF');
  assert.match(await csvExport.text(), /fan@example.test/);
  const unsubscribeSubscriber = await fetch(`${base}/api/backend/newsletter/unsubscribe`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'fan@example.test' }),
  });
  assert.equal(unsubscribeSubscriber.status, 200, 'newsletter unsubscribe action should pass through the BFF');
  const releasesResponse = await fetch(`${base}/api/backend/app-releases`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(releasesResponse.status, 200, 'app releases should pass through the authenticated BFF');
  const apkForm = new FormData();
  apkForm.append('file', new Blob(['APK fixture'], { type: 'application/vnd.android.package-archive' }), 'test.apk');
  const apkUpload = await fetch(`${base}/api/backend/app-releases/upload`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) }, body: apkForm });
  assert.equal(apkUpload.status, 201, 'multipart APK upload should preserve the browser-generated boundary through the BFF');
  const uploadedApk = await apkUpload.json();
  const createdRelease = await fetch(`${base}/api/backend/app-releases`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ version: '1.1.0', versionCode: 2, minSupportedVersionCode: 1, forceUpdate: true, ...uploadedApk, releaseNotes: 'Test izdanje' }),
  });
  assert.equal(createdRelease.status, 201, 'release creation should pass through the authenticated BFF');
  const publishedRelease = await fetch(`${base}/api/backend/app-releases/release-new`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'PUBLISHED' }),
  });
  assert.equal(publishedRelease.status, 200, 'release publishing should pass through the authenticated BFF');

  const cmsPagesResponse = await fetch(`${base}/api/backend/cms/pages?admin=1`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(cmsPagesResponse.status, 200, 'CMS page list should pass through the authenticated BFF');
  const cmsWidgetsResponse = await fetch(`${base}/api/backend/cms/widgets`);
  assert.equal(cmsWidgetsResponse.status, 200, 'CMS widget catalog should remain publicly readable');
  const createCmsPage = await fetch(`${base}/api/backend/cms/pages`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'O klubu', slug: 'o-klubu', status: 'DRAFT' }),
  });
  assert.equal(createCmsPage.status, 201, 'CMS page creation should pass through the authenticated BFF');
  const cmsPageDetail = await fetch(`${base}/api/backend/cms/pages/o-klubu?admin=1`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(cmsPageDetail.status, 200, 'CMS page detail should pass through the authenticated BFF');
  const updateCmsPage = await fetch(`${base}/api/backend/cms/pages/cms-page-1`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'O našem klubu', seoTitle: 'O klubu' }),
  });
  assert.equal(updateCmsPage.status, 200, 'CMS page metadata should pass through the authenticated BFF');
  const addCmsSection = await fetch(`${base}/api/backend/cms/pages/cms-page-1/sections`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ widgetType: 'hero', config: { title: 'Dobro došli' } }),
  });
  assert.equal(addCmsSection.status, 201, 'CMS widget section creation should pass through the authenticated BFF');
  const updateCmsSection = await fetch(`${base}/api/backend/cms/pages/cms-page-1/sections/section-new`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ enabled: false, config: { title: 'Izmijenjeno' } }),
  });
  assert.equal(updateCmsSection.status, 200, 'CMS widget configuration should pass through the authenticated BFF');
  const reorderCmsSections = await fetch(`${base}/api/backend/cms/pages/cms-page-1/sections/reorder`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ ids: ['section-new'] }),
  });
  assert.equal(reorderCmsSections.status, 200, 'CMS section reordering should pass through the authenticated BFF');
  const saveCmsMenu = await fetch(`${base}/api/backend/cms/menus/main`, {
    method: 'PUT', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ items: [{ id: 'menu-home', label: 'Početna', sortOrder: 0, path: '/', enabled: true }, { label: 'O klubu', sortOrder: 1, path: '/p/o-klubu', enabled: true }] }),
  });
  assert.equal(saveCmsMenu.status, 200, 'CMS menu replacement should pass through the authenticated BFF');

  const campaignPreview = await fetch(`${base}/api/backend/newsletter/campaigns/preview`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ subject: 'Nova kampanja', textBody: 'Pozdrav navijačima.' }),
  });
  assert.equal(campaignPreview.status, 200, 'newsletter campaign preview should pass through the authenticated BFF');
  const createCampaign = await fetch(`${base}/api/backend/newsletter/campaigns`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ subject: 'Nova kampanja', textBody: 'Pozdrav navijačima.' }),
  });
  assert.equal(createCampaign.status, 201, 'newsletter campaign draft should pass through the authenticated BFF');
  const sendCampaign = await fetch(`${base}/api/backend/newsletter/campaigns/campaign-1/send`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(sendCampaign.status, 200, 'newsletter campaign send action should pass through the authenticated BFF');

  const publicSettings = await fetch(`${base}/api/backend/settings/public`);
  assert.equal(publicSettings.status, 200, 'public settings remain readable without a session');
  assert.equal((await publicSettings.json())['club.name'], 'FK Gračanica');
  const moduleFlags = await fetch(`${base}/api/backend/settings/module-flags`);
  assert.equal(moduleFlags.status, 200, 'module flags remain publicly readable');
  const privateSettingsDenied = await fetch(`${base}/api/backend/settings/private`);
  assert.equal(privateSettingsDenied.status, 401, 'private settings must remain backend-protected');
  const privateSettings = await fetch(`${base}/api/backend/settings/private`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(privateSettings.status, 200, 'authenticated settings reader can load private settings');
  assert.equal((await privateSettings.json())['smtp.host'], 'mail.example.test');
  const savedPublicSettings = await fetch(`${base}/api/backend/settings/public`, {
    method: 'PUT', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ 'club.name': 'FK Gračanica Next' }),
  });
  assert.equal(savedPublicSettings.status, 200, 'public settings updates must pass through the same-origin BFF');
  assert.equal((await savedPublicSettings.json())['club.name'], 'FK Gračanica Next');
  const savedPrivateSettings = await fetch(`${base}/api/backend/settings/private`, {
    method: 'PUT', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ 'smtp.host': 'smtp.next.example.test' }),
  });
  assert.equal(savedPrivateSettings.status, 200, 'private settings updates must pass through the authenticated BFF');
  assert.equal((await savedPrivateSettings.json())['smtp.host'], 'smtp.next.example.test');

  const usersList = await fetch(`${base}/api/backend/users?page=1&limit=20`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(usersList.status, 200, 'user list should be permission-protected behind the authenticated BFF');
  assert.deepEqual((await usersList.json()).data, []);
  const userRoleOptions = await fetch(`${base}/api/backend/users/role-options`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(userRoleOptions.status, 200, 'user editor role options should pass through the BFF');
  const createUser = await fetch(`${base}/api/backend/users`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'new-user@example.test', password: 'safe-test-password', firstName: 'Novi', roleIds: ['r-staff'] }),
  });
  assert.equal(createUser.status, 201, 'user create should pass through the authenticated BFF');
  const editUser = await fetch(`${base}/api/backend/users/u-new`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(editUser.status, 200, 'user edit should pass through the authenticated BFF');
  const rolesList = await fetch(`${base}/api/backend/rbac/roles`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(rolesList.status, 200, 'roles should pass through the authenticated BFF');
  const permissionsList = await fetch(`${base}/api/backend/rbac/permissions`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(permissionsList.status, 200, 'permission catalog should pass through the authenticated BFF');
  const createRole = await fetch(`${base}/api/backend/rbac/roles`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Privremeni urednik', description: 'Test uloga' }),
  });
  assert.equal(createRole.status, 201, 'role creation should pass through the authenticated BFF');
  const updateRolePermissions = await fetch(`${base}/api/backend/rbac/roles/r-new/permissions`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ permissionKeys: ['news.manage'] }),
  });
  assert.equal(updateRolePermissions.status, 200, 'role permission updates should pass through the authenticated BFF');
  const removeRole = await fetch(`${base}/api/backend/rbac/roles/r-new`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(removeRole.status, 200, 'role deletion should pass through the authenticated BFF');
  const removeUser = await fetch(`${base}/api/backend/users/u-new`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(removeUser.status, 200, 'user deletion should pass through the authenticated BFF');

  const newsCategoriesResponse = await fetch(`${base}/api/backend/news-categories`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(newsCategoriesResponse.status, 200, 'news categories should pass through authenticated BFF');
  const createNews = await fetch(`${base}/api/backend/news`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Nova vijest', slug: 'nova-vijest', content: '<p>Tekst članka.</p>', tags: ['liga'], relatedMatchIds: [], relatedPlayerIds: [] }),
  });
  assert.equal(createNews.status, 201, 'news creation should pass through authenticated BFF');
  const newsList = await fetch(`${base}/api/backend/news?status=DRAFT`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(newsList.status, 200, 'filtered news list should pass through authenticated BFF');
  assert.equal((await newsList.json())[0].status, 'DRAFT');
  const submitNews = await fetch(`${base}/api/backend/news/news-1/submit`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(submitNews.status, 200, 'news submission workflow should pass through authenticated BFF');
  const publishNews = await fetch(`${base}/api/backend/news/news-1/status`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ status: 'PUBLISHED' }),
  });
  assert.equal(publishNews.status, 200, 'news approval workflow should pass through authenticated BFF');
  const createNewsCategory = await fetch(`${base}/api/backend/news-categories`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Omladinci' }),
  });
  assert.equal(createNewsCategory.status, 201, 'news category management should pass through authenticated BFF');
  const publicNews = await fetch(`${base}/api/backend/news`);
  assert.equal(publicNews.status, 200, 'news list is public but remains published-only without a session');
  assert.equal((await publicNews.json())[0].status, 'PUBLISHED');
  const unauthenticatedNewsCreate = await fetch(`${base}/api/backend/news`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Unauthenticated' }) });
  assert.equal(unauthenticatedNewsCreate.status, 401, 'news mutations must require a session at the BFF/backend');

  const galleryList = await fetch(`${base}/api/backend/gallery?status=DRAFT`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(galleryList.status, 200, 'filtered gallery list should pass through authenticated BFF');
  const createGallery = await fetch(`${base}/api/backend/gallery`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Kup utakmica', description: 'Finalna utakmica kupa' }),
  });
  assert.equal(createGallery.status, 201, 'gallery create should pass through authenticated BFF');
  const galleryDetail = await fetch(`${base}/api/backend/gallery/gallery-1`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(galleryDetail.status, 200, 'gallery editor detail should pass through authenticated BFF');
  const updateGallery = await fetch(`${base}/api/backend/gallery/gallery-1`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Kup utakmica 2026', description: 'Album ažuriran' }),
  });
  assert.equal(updateGallery.status, 200, 'gallery metadata update should pass through authenticated BFF');
  const addGalleryPhoto1 = await fetch(`${base}/api/backend/gallery/gallery-1/photos`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ path: 'originals/a.jpg' }) });
  const addGalleryPhoto2 = await fetch(`${base}/api/backend/gallery/gallery-1/photos`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ path: 'originals/b.jpg' }) });
  assert.equal(addGalleryPhoto1.status, 201);
  assert.equal(addGalleryPhoto2.status, 201);
  const reorderGalleryPhotos = await fetch(`${base}/api/backend/gallery/gallery-1/photos/reorder`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ photoIds: ['photo-2', 'photo-1'] }) });
  assert.equal(reorderGalleryPhotos.status, 201, 'photo reorder should pass through authenticated BFF');
  const removeGalleryPhoto = await fetch(`${base}/api/backend/gallery/gallery-1/photos/photo-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(removeGalleryPhoto.status, 200, 'gallery photo removal should pass through authenticated BFF');
  const publishGallery = await fetch(`${base}/api/backend/gallery/gallery-1/status`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ status: 'PUBLISHED' }) });
  assert.equal(publishGallery.status, 200, 'gallery approval should pass through authenticated BFF');
  const unauthenticatedGalleryCreate = await fetch(`${base}/api/backend/gallery`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Unauthenticated' }) });
  assert.equal(unauthenticatedGalleryCreate.status, 401, 'gallery mutations must require a session at the BFF/backend');

  const createSponsor = await fetch(`${base}/api/backend/sponsors`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Glavni partner', tier: 'GOLD', url: 'https://sponsor.example.test', logoPath: 'originals/logo.png' }) });
  assert.equal(createSponsor.status, 201, 'sponsor create should pass through authenticated BFF');
  const sponsorsList = await fetch(`${base}/api/backend/sponsors`);
  assert.equal(sponsorsList.status, 200, 'public sponsor list should pass through BFF');
  assert.equal((await sponsorsList.json())[0].tier, 'GOLD');
  const updateSponsor = await fetch(`${base}/api/backend/sponsors/sponsor-1`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Partner 2026', tier: 'PARTNER' }) });
  assert.equal(updateSponsor.status, 200, 'sponsor update should pass through authenticated BFF');
  const reorderSponsors = await fetch(`${base}/api/backend/sponsors/reorder`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ ids: ['sponsor-1'] }) });
  assert.equal(reorderSponsors.status, 200, 'sponsor ordering should pass through authenticated BFF');
  const deleteSponsor = await fetch(`${base}/api/backend/sponsors/sponsor-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deleteSponsor.status, 200, 'sponsor delete should pass through authenticated BFF');
  const unauthenticatedSponsorCreate = await fetch(`${base}/api/backend/sponsors`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Unauthenticated' }) });
  assert.equal(unauthenticatedSponsorCreate.status, 401, 'sponsor mutations must require a session');

  const createTrophy = await fetch(`${base}/api/backend/trophies`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Kup BiH', year: 2026, competition: 'Kup', description: 'Pobjednik kupa', imagePath: 'originals/trophy.png', featured: true }) });
  assert.equal(createTrophy.status, 201, 'trophy create should pass through authenticated BFF');
  const trophiesList = await fetch(`${base}/api/backend/trophies`);
  assert.equal(trophiesList.status, 200, 'public trophy list should pass through BFF');
  assert.equal((await trophiesList.json())[0].featured, true);
  const updateTrophy = await fetch(`${base}/api/backend/trophies/trophy-1`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ year: 2025, featured: false }) });
  assert.equal(updateTrophy.status, 200, 'trophy update should pass through authenticated BFF');
  const deleteTrophy = await fetch(`${base}/api/backend/trophies/trophy-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deleteTrophy.status, 200, 'trophy delete should pass through authenticated BFF');
  const unauthenticatedTrophyCreate = await fetch(`${base}/api/backend/trophies`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Unauthenticated' }) });
  assert.equal(unauthenticatedTrophyCreate.status, 401, 'trophy mutations must require a session');

  const createTimelineEvent = await fetch(`${base}/api/backend/club-timeline`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ year: 1952, title: 'Osnovan klub', description: 'Početak historije', imagePath: 'originals/founding.jpg' }) });
  assert.equal(createTimelineEvent.status, 201, 'timeline event create should pass through authenticated BFF');
  const timelineList = await fetch(`${base}/api/backend/club-timeline`);
  assert.equal(timelineList.status, 200, 'public timeline list should pass through BFF');
  assert.equal((await timelineList.json())[0].year, 1952);
  const updateTimelineEvent = await fetch(`${base}/api/backend/club-timeline/timeline-1`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ title: 'FK Gračanica osnovan' }) });
  assert.equal(updateTimelineEvent.status, 200, 'timeline event update should pass through authenticated BFF');
  const reorderTimeline = await fetch(`${base}/api/backend/club-timeline/reorder`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ ids: ['timeline-1'] }) });
  assert.equal(reorderTimeline.status, 200, 'timeline ordering should pass through authenticated BFF');
  const deleteTimelineEvent = await fetch(`${base}/api/backend/club-timeline/timeline-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deleteTimelineEvent.status, 200, 'timeline event delete should pass through authenticated BFF');
  const unauthenticatedTimelineCreate = await fetch(`${base}/api/backend/club-timeline`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Unauthenticated' }) });
  assert.equal(unauthenticatedTimelineCreate.status, 401, 'timeline mutations must require a session');

  const competitionsResponse = await fetch(`${base}/api/backend/competitions`);
  assert.equal(competitionsResponse.status, 200, 'competition catalog reads should pass through the public BFF');
  assert.equal((await competitionsResponse.json())[0].id, 'competition-1');
  const createCompetition = await fetch(`${base}/api/backend/competitions`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Kup test', isLeague: false }) });
  assert.equal(createCompetition.status, 201, 'competition create should pass through authenticated BFF');
  const updateCompetition = await fetch(`${base}/api/backend/competitions/competition-new`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Kup ažuriran' }) });
  assert.equal(updateCompetition.status, 200, 'competition update should pass through authenticated BFF');
  const unauthorizedCompetition = await fetch(`${base}/api/backend/competitions`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Bez sesije' }) });
  assert.equal(unauthorizedCompetition.status, 401, 'competition mutations must require a session');
  const seasonsResponse = await fetch(`${base}/api/backend/seasons`);
  assert.equal(seasonsResponse.status, 200, 'calendar seasons should pass through the public BFF');
  const createSeason = await fetch(`${base}/api/backend/seasons`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Nova sezona', yearStart: 2027, yearEnd: 2028, isActive: true }) });
  assert.equal(createSeason.status, 201, 'season create should pass through authenticated BFF');
  const createEdition = await fetch(`${base}/api/backend/seasons/season-1/competitions`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ competitionId: 'competition-1', clubIds: ['club-1'] }) });
  assert.equal(createEdition.status, 201, 'season competition and participant workflow should pass through authenticated BFF');
  const createRound = await fetch(`${base}/api/backend/rounds`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ seasonId: 'edition-1', number: 1, name: '1. kolo' }) });
  assert.equal(createRound.status, 201, 'round create should pass through authenticated BFF');
  const roundsResponse = await fetch(`${base}/api/backend/rounds?seasonId=edition-1`);
  assert.equal(roundsResponse.status, 200, 'round list should pass through the public BFF');
  const createMatch = await fetch(`${base}/api/backend/matches`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ seasonId: 'edition-1', roundId: 'round-1', homeClubId: 'club-1', awayClubId: 'club-2', scheduledAt: '2026-12-01T18:00:00.000Z', status: 'SCHEDULED' }) });
  assert.equal(createMatch.status, 201, 'match create should pass through authenticated BFF');
  const matchesResponse = await fetch(`${base}/api/backend/matches?seasonId=edition-1&roundId=round-1`);
  assert.equal(matchesResponse.status, 200, 'round fixtures should pass through the public BFF');
  const updateMatch = await fetch(`${base}/api/backend/matches/match-1`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ status: 'FINISHED', homeScore: 1, awayScore: 0 }) });
  assert.equal(updateMatch.status, 200, 'match result update should pass through authenticated BFF');
  const deleteMatch = await fetch(`${base}/api/backend/matches/match-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deleteMatch.status, 200, 'match delete should pass through authenticated BFF');

  const livePending = await fetch(`${base}/api/backend/live/pending`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(livePending.status, 200, 'live approval queue should pass through authenticated BFF');
  const unauthorizedLivePending = await fetch(`${base}/api/backend/live/pending`);
  assert.equal(unauthorizedLivePending.status, 401, 'live approval queue must require an authenticated approver');
  const saveMatchLineup = await fetch(`${base}/api/backend/matches/live-test/lineup`, { method: 'PUT', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ slots: [{ playerId: 'p1', clubId: 'club-home', isStarter: true }] }) });
  assert.equal(saveMatchLineup.status, 200, 'match lineup save should pass through authenticated BFF');
  const startLiveMatch = await fetch(`${base}/api/backend/live/matches/live-test/start`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(startLiveMatch.status, 200, 'live clock start should pass through authenticated BFF');
  const addLiveEvent = await fetch(`${base}/api/backend/live/matches/live-test/events`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ type: 'GOAL', teamSide: 'home', playerId: 'p1' }) });
  assert.equal(addLiveEvent.status, 201, 'commentator event should pass through authenticated BFF');
  const addLiveComment = await fetch(`${base}/api/backend/live/matches/live-test/comments`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ message: 'Dobar napad' }) });
  assert.equal(addLiveComment.status, 201, 'live comment should pass through authenticated BFF');
  const saveLiveStream = await fetch(`${base}/api/backend/live/matches/live-test/stream`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://youtube.com/watch?v=test1234567' }) });
  assert.equal(saveLiveStream.status, 200, 'stream URL update should pass through authenticated BFF');
  const approveLiveReport = await fetch(`${base}/api/backend/live/matches/live-test/approve`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(approveLiveReport.status, 200, 'report approval should pass through authenticated BFF');
  const reportEvent = await fetch(`${base}/api/backend/live/matches/live-test/report/events`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ type: 'GOAL', teamSide: 'home', playerId: 'p1', minute: 90 }) });
  assert.equal(reportEvent.status, 201, 'retrospective report events should pass through authenticated BFF');
  const deleteReportEvent = await fetch(`${base}/api/backend/live/matches/live-test/report/events/report-event-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deleteReportEvent.status, 200, 'report event deletion should pass through authenticated BFF');
  const reportComment = await fetch(`${base}/api/backend/live/matches/live-test/report/comments`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ message: 'Završni komentar', minute: 90 }) });
  assert.equal(reportComment.status, 201, 'retrospective comments should pass through authenticated BFF');
  const submitReport = await fetch(`${base}/api/backend/live/matches/live-test/report/submit`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(submitReport.status, 200, 'report submission should pass through authenticated BFF');
  const unauthenticatedLiveEvent = await fetch(`${base}/api/backend/live/matches/live-test/events`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'GOAL' }) });
  assert.equal(unauthenticatedLiveEvent.status, 401, 'live event mutations must require a session');

  const avatarForm = new FormData();
  avatarForm.append('file', new Blob(['mock-image'], { type: 'image/png' }), 'avatar.png');
  const avatarUpload = await fetch(`${base}/api/backend/upload`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) }, body: avatarForm });
  assert.equal(avatarUpload.status, 201, 'profile image upload must use the authenticated BFF');
  const avatar = await avatarUpload.json();
  const profileUpdate = await fetch(`${base}/api/backend/auth/profile`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ avatarPath: avatar.path }) });
  assert.equal(profileUpdate.status, 200);
  assert.equal((await profileUpdate.json()).avatarPath, 'originals/avatar.png');
  const profilePreferences = await fetch(`${base}/api/backend/auth/preferences`, { method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ notifyLiveMatch: false }) });
  assert.equal(profilePreferences.status, 200);
  assert.equal((await profilePreferences.json()).notifyLiveMatch, false);
  const profileDelete = await fetch(`${base}/api/backend/auth/profile/avatar`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(profileDelete.status, 200);
  assert.equal((await profileDelete.json()).avatarPath, null);

  const mediaFoldersResponse = await fetch(`${base}/api/backend/media/folders`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(mediaFoldersResponse.status, 200, 'media folder tree should pass through authenticated BFF');
  assert.equal((await mediaFoldersResponse.json())[0].id, 'folder-1');
  const mediaAssetsResponse = await fetch(`${base}/api/backend/media/assets?page=1&limit=24&folderId=folder-1`, { headers: { cookie: cookieHeader(loginCookies) } });
  assert.equal(mediaAssetsResponse.status, 200, 'filtered media asset pages should pass through authenticated BFF');
  const createMediaFolder = await fetch(`${base}/api/backend/media/folders`, {
    method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Test podmapa', parentId: 'folder-1' }),
  });
  assert.equal(createMediaFolder.status, 201, 'media folder creation should pass through authenticated BFF');
  const renameMediaFolder = await fetch(`${base}/api/backend/media/folders/folder-new`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Preimenovana mapa' }),
  });
  assert.equal(renameMediaFolder.status, 200, 'media folder rename should pass through authenticated BFF');
  const deleteMediaFolder = await fetch(`${base}/api/backend/media/folders/folder-new`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deleteMediaFolder.status, 200, 'media folder removal should pass through authenticated BFF');
  const mediaForm = new FormData();
  mediaForm.append('file', new Blob(['image-bytes'], { type: 'image/png' }), 'crest.png');
  mediaForm.append('folderId', 'folder-1');
  const uploadedMedia = await fetch(`${base}/api/backend/media/upload`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) }, body: mediaForm });
  assert.equal(uploadedMedia.status, 201, 'multipart media upload should pass through authenticated BFF');
  const updatedMedia = await fetch(`${base}/api/backend/media/assets/media-1`, {
    method: 'PATCH', headers: { origin: base, cookie: cookieHeader(loginCookies), 'content-type': 'application/json' }, body: JSON.stringify({ filename: 'crest-renamed.png', tags: 'grb' }),
  });
  assert.equal(updatedMedia.status, 200, 'media metadata updates should pass through authenticated BFF');
  const replaceForm = new FormData();
  replaceForm.append('file', new Blob(['replacement'], { type: 'image/png' }), 'crest-v2.png');
  const replacedMedia = await fetch(`${base}/api/backend/media/assets/media-1/replace`, { method: 'POST', headers: { origin: base, cookie: cookieHeader(loginCookies) }, body: replaceForm });
  assert.equal(replacedMedia.status, 200, 'multipart asset replacement should pass through authenticated BFF');
  const deletedMedia = await fetch(`${base}/api/backend/media/assets/media-1`, { method: 'DELETE', headers: { origin: base, cookie: cookieHeader(loginCookies) } });
  assert.equal(deletedMedia.status, 200, 'media deletion should pass through authenticated BFF');

  const notifications = await fetch(`${base}/api/backend/notifications?page=1&limit=20`, {
    headers: { cookie: cookieHeader(loginCookies) },
  });
  assert.equal(notifications.status, 200, 'notification list must pass through the authenticated BFF');
  assert.equal((await notifications.json()).data[0].id, 'n1');
  const markRead = await fetch(`${base}/api/backend/notifications/n1/read`, {
    method: 'PATCH',
    headers: { origin: base, cookie: cookieHeader(loginCookies) },
  });
  assert.equal(markRead.status, 200, 'notification mutations must be authenticated');
  const markAll = await fetch(`${base}/api/backend/notifications/read-all`, {
    method: 'PATCH',
    headers: { origin: base, cookie: cookieHeader(loginCookies) },
  });
  assert.equal(markAll.status, 200, 'mark-all mutation must be authenticated');

  const newsletterSuccess = await fetch(`${base}/newsletter/unsubscribe?token=valid-token`);
  assert.equal(newsletterSuccess.status, 200);
  assert.match(await newsletterSuccess.text(), /Uspješno ste odjavljeni/);
  const newsletterInvalid = await fetch(`${base}/newsletter/unsubscribe?token=invalid-token`);
  assert.equal(newsletterInvalid.status, 200);
  assert.match(await newsletterInvalid.text(), /Odjavu nije moguće potvrditi/);

  const monriQuery = new URLSearchParams({ sessionId: 't-1', origin: base });
  const monriForm = await fetch(`${base}/api/backend/payments/monri/form?${monriQuery}`, {
    headers: { cookie: cookieHeader(loginCookies) },
  });
  assert.equal(monriForm.status, 200, 'Monri form must be available to the authenticated owner');
  assert.equal((await monriForm.json()).action, 'https://ipgtest.monri.com/v2/form');
  const monriUnauthenticated = await fetch(`${base}/api/backend/payments/monri/form?${monriQuery}`);
  assert.equal(monriUnauthenticated.status, 401, 'Monri session must not be exposed without login');

  const expiredCookies = 'fk_access_token=expired; fk_refresh_token=refresh-1';
  const refreshed = await fetch(`${base}/api/backend/dashboard/kpis`, { headers: { cookie: expiredCookies } });
  assert.equal(refreshed.status, 200, 'BFF must rotate refresh token and retry once');
  assert.deepEqual(await refreshed.json(), { total: 1 });
  assert.ok(refreshed.headers.getSetCookie().some((cookie) => cookie.startsWith('fk_refresh_token=refresh-2')));

  const rejected = await fetch(`${base}/api/backend/auth/logout`, {
    method: 'POST',
    headers: { origin: 'https://attacker.invalid', cookie: cookieHeader(loginCookies), 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(rejected.status, 403, 'cross-origin mutations must be rejected');

  const logout = await fetch(`${base}/api/auth/logout`, {
    method: 'POST',
    headers: { origin: base, cookie: 'fk_access_token=access-2; fk_refresh_token=refresh-2' },
  });
  assert.equal(logout.status, 200);
  assert.ok(logout.headers.getSetCookie().every((cookie) => /max-age=0/i.test(cookie)));
  console.log('Next web integration: legacy route redirects, SSR showcase/live routes, public showcase/contact/newsletter/live APIs, settings public/private reads and writes, user/RBAC CRUD, membership creation/detail/lifecycle, ticketing config/orders/refunds/season passes/validation, contact read/mark actions and newsletter subscriber/export/campaign workflows, app release list/multipart APK upload/create/publish, CMS page/widget/menu CRUD, news/gallery/sponsor/trophy/timeline workflows, competition/season/edition/round/match workflows, live clock/event/comment/stream/approval, match lineup, and report event/comment/submit workflows, media folder/upload/manage flows over the authenticated BFF, login/session, notifications, authenticated Monri bridge, refresh, CSRF rejection, logout — OK');
} finally {
  next.kill('SIGTERM');
  backend.close();
}
