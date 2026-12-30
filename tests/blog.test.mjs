// End-to-end test of the blog and the writing page against a local copy of the database.
// API=<database url> BASE=<site url> OWNER=email:password INTRUDER=email:password node tests/blog.test.mjs
import { chromium } from 'playwright-core';
const { API, BASE, OUT } = process.env, [oe, op] = process.env.OWNER.split(':'), [ie, ip] = process.env.INTRUDER.split(':');
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
const post = (p, b, t) => fetch(API + p, { method: 'POST', headers: { apikey: 'x', 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify(b) });
const login = async (email, password) => (await (await post('/auth/v1/token?grant_type=password', { email, password })).json()).access_token;
const admin = { admin_posts: {}, admin_save_post: { p_id: null, p_slug: 'hacked', p_title: 'Hacked', p_summary: '', p_body: 'x', p_tags: [], p_published: true }, admin_delete_post: { p_id: 1 }, admin_comments: {}, admin_comment: { p_id: 1, p_action: 'approve' }, admin_inbox: {}, admin_done: { p_id: 1, p_done: true } };
const intruder = await login(ie, ip), forged = intruder.split('.').slice(0, 2).join('.') + '.' + 'A'.repeat(43);
for (const [who, t] of [['visitor', null], ['other account', intruder], ['forged token', forged]]) {
  for (const [fn, a] of Object.entries(admin)) { const r = await post(`/rest/v1/rpc/${fn}`, a, t); ok(`${who} refused: ${fn}`, r.status >= 400, r.status); }
  for (const tb of ['posts', 'comments', 'requests', 'cv_requests']) { const r = await fetch(`${API}/rest/v1/${tb}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); ok(`${who} cannot read ${tb}`, r.status >= 400, r.status); const w = await post(`/rest/v1/${tb}`, { name: 'x' }, t); ok(`${who} cannot write ${tb}`, w.status >= 400, w.status); }
  const up = await post('/storage/v1/object/blog/x.jpg', {}, t); ok(`${who} cannot upload`, up.status >= 400);
}
ok('draft hidden from visitors', (await (await post('/rest/v1/rpc/get_post', { p_slug: 'what-pushover-analysis-tells-you' })).json()).length === 0 && !(await (await post('/rest/v1/rpc/list_posts', {})).json()).some((p) => p.slug.startsWith('what-pushover')));
await post('/rest/v1/rpc/add_comment', { p_name: 'Eve <b>x</b>', p_email: 'eve@example.com', p_role: null, p_body: '<img src=x onerror=alert(1)> hello', p_website: '' });
await post('/rest/v1/rpc/send_request', { p_name: 'Mia', p_email: 'mia@example.com', p_topic: 'Paper or document', p_message: 'Please send <script>alert(2)</script>', p_website: '' });

const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const c = await b.newContext({ viewport: { width: 1366, height: 900 } }), p = await c.newPage(); let alerts = 0; const errs = [];
p.on('dialog', (d) => { alerts++; d.dismiss(); }); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => /Content Security/.test(m.text()) && errs.push(m.text()));
const sign = async (e, w) => { await p.fill('#l-email', e); await p.fill('#l-pass', w); await p.click('#login-form button'); };
await p.goto(`${BASE}/write/`); ok('asks to sign in', await p.isVisible('#login') && !(await p.isVisible('#desk')));
await sign(oe, 'wrong'); await p.waitForFunction(() => document.querySelector('#l-status').textContent); ok('wrong password refused', (await p.textContent('#l-status')).includes('not right'));
await sign(ie, ip); await p.waitForFunction(() => /cannot write/.test(document.querySelector('#l-status').textContent)); ok('other account refused', !(await p.isVisible('#desk')) && !(await p.evaluate(() => sessionStorage.length)));
await sign(oe, op); await p.waitForSelector('#list li strong'); ok('owner sees drafts', (await p.textContent('#list')).includes('pushover'));
await p.click('#p-new'); await p.fill('#p-title', 'A trip to Sylhet, and <b>rain</b>'); ok('address from title', (await p.inputValue('#p-slug')) === 'a-trip-to-sylhet-and-b-rain-b', await p.inputValue('#p-slug'));
await p.fill('#p-body', `Hello **bold** and [a link](https://example.com) and [bad](javascript:alert(3)).\n\n<script>alert(4)</script><img src=x onerror=alert(5)>\n\n![x](https://evil.example/track.gif)\n\n`);
await p.click('#p-more button:has-text("travel")'); await p.fill('#p-tag', '#Tea Gardens!'); await p.keyboard.press('Enter'); ok('own hashtag', (await p.textContent('#p-tags')).includes('#tea-gardens'));
await p.focus('#p-body'); await p.keyboard.press('Control+End'); await p.setInputFiles('#p-file', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from(await p.evaluate(() => { const k = document.createElement('canvas'); k.width = 2400; k.height = 1200; k.getContext('2d').fillRect(0, 0, 900, 900); return k.toDataURL('image/png').split(',')[1]; }), 'base64') });
await p.waitForFunction(() => /Picture added/.test(document.querySelector('#w-status').textContent)); await p.keyboard.type('Tea garden'); await p.waitForTimeout(400); ok('picture shows', await p.$eval('#p-preview img', async (i) => { i.loading = 'eager'; await i.decode(); return i.naturalWidth; }) === 1800);
ok('hostile text stays text', !(await p.$('#p-preview script')) && !(await p.$('#p-preview a[href^=javascript]')) && (await p.$$('#p-preview img')).length === 1);
if (OUT) await p.screenshot({ path: `${OUT}/write.png`, fullPage: true });
await p.click('#p-draft'); await p.waitForFunction(() => /draft/.test(document.querySelector('#w-status').textContent)); const v = await c.newPage(); await v.goto(`${BASE}/blog/index.html`); await v.waitForTimeout(400); ok('draft not on the blog', !(await v.textContent('#posts')).includes('Sylhet'));
await p.click('#p-publish'); await p.waitForFunction(() => /Published/.test(document.querySelector('#w-status').textContent)); await v.reload(); await v.waitForSelector('#posts h2'); ok('published without a rebuild', (await v.textContent('#posts')).includes('Sylhet')); ok('only used tags shown', (await v.$$eval('#tags a', (n) => n.map((x) => x.textContent))).join() === 'All,#tea-gardens,#travel');
await v.click('#tags a:has-text("travel")'); await v.waitForTimeout(200); ok('tag filter', (await v.$$('#posts > li')).length === 1); await v.click('#posts h2 a'); await v.waitForSelector('#post-body p'); ok('post opens', (await v.title()).startsWith('A trip')); ok('post is safe', !(await v.$('#post-body script, #post-body a[href^=javascript]')) && alerts === 0);
await p.click('[data-view=posts]'); await p.waitForSelector('#list li strong'); await p.click('#list li:has-text("pushover") button:has-text("Edit")'); await p.click('#p-publish'); await p.waitForFunction(() => /Published/.test(document.querySelector('#w-status').textContent)); await v.goto(`${BASE}/blog/index.html?post=what-pushover-analysis-tells-you`); await v.waitForSelector('#post-body table'); ok('first post publishes', (await v.$$('#post-body h2')).length === 7, (await v.$$('#post-body h2')).length);
await p.click('[data-view=comments]'); await p.waitForSelector('#comments-list strong'); await p.click('#comments-list button:has-text("Approve")'); await p.waitForSelector('#comments-list button:has-text("Hide")'); await v.goto(`${BASE}/index.html`); await v.waitForSelector('#said strong'); ok('approved comment shows as text', (await v.textContent('#said')).includes('onerror') && !(await v.$('#said img')));
await p.click('[data-view=inbox]'); await p.waitForSelector('#inbox-list strong'); ok('messages listed', (await p.textContent('#inbox-list')).includes('mia@example.com')); await p.click('#inbox-list button'); await p.waitForSelector('#inbox-list button:has-text("open")');
await p.click('[data-view=posts]'); await p.waitForSelector('#list li strong'); const d = p.locator('#list li:has-text("Sylhet") button').last(); await d.click(); ok('delete needs two presses', (await p.textContent('#list')).includes('Sylhet')); await d.click(); await p.waitForFunction(() => !document.querySelector('#list').textContent.includes('Sylhet')); ok('post deleted', true);
await p.reload(); await p.waitForSelector('#list li strong'); ok('stays signed in on reload', true); await p.click('#out'); ok('signs out', await p.isVisible('#login') && !(await p.evaluate(() => sessionStorage.length)) && !(await p.textContent('#list')));
ok('nothing ran', alerts === 0); ok('no errors', !errs.length, errs.join(' | ').slice(0, 400));
await b.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
