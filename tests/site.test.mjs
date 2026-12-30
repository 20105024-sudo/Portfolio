import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4401', WIRED = process.env.WIRED, OUT = process.env.OUT;
const b = await chromium.launch({ executablePath: process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync) });
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
const pages = ['/index.html', '/play/index.html', '/card/index.html', '/privacy/index.html', '/404.html', '/projects/amphibious-house/index.html', '/projects/retrofitting-rc-building/index.html', '/projects/seismic-response-soil-structure-interaction/index.html', '/projects/multi-storey-rc-building-bnbc-2020/index.html', '/projects/commercial-building-revit/index.html', '/projects/apartment-building-revit/index.html', '/projects/residential-building-render/index.html', '/projects/brick-building/index.html'];
const sizes = { phone: [360, 740], iphone: [390, 844], tablet: [768, 1024], ipadwide: [1024, 768], laptop: [1366, 768], tv: [1920, 1080], tv4k: [3840, 2160] };
await Promise.all(Object.entries(sizes).map(async ([n, [width, height]]) => {
  const p = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce', colorScheme: n === 'iphone' ? 'dark' : 'light' }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
  for (const u of pages) {
    await p.goto(BASE + u, { waitUntil: 'load' });
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const cut = await p.evaluate(() => [...document.querySelectorAll('h1,h2,h3,p,a,button,strong')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.skip'); }).map((e) => e.textContent.trim().slice(0, 30)));
    if (wide > 0 || cut.length || errs.length) ok(`${n} ${u}`, false, JSON.stringify({ wide, cut, errs: errs.splice(0) }));
    if (OUT && (u === pages[0] || u === pages[1] || u === pages[6])) await p.screenshot({ path: `${OUT}/${n}${pages.indexOf(u)}.png`, fullPage: true });
  }
  ok(`${n} all pages fit, no errors`, true); await p.close();
}));
{ // links
  const p = await b.newPage(); const seen = new Set();
  for (const u of pages.filter((x) => x !== '/404.html')) { await p.goto(BASE + u); for (const h of await p.$$eval('a[href]', (a) => a.map((x) => x.href))) if (h.startsWith(BASE)) seen.add(h); }
  for (const h of seen) { const [u, id] = h.split('#'); const r = await p.request.get(u); if (u !== p.url() && /\/$|html$/.test(u)) await p.goto(u); if (r.status() >= 400 || (id && !(await p.$(`[id="${id}"]`)))) ok(`link ${h}`, false); }
  ok('internal links', true, String(seen.size)); await p.close();
}
{ // chat
  const p = await b.newPage({ viewport: { width: 390, height: 800 } }); await p.goto(BASE); await p.click('#chat-open');
  const ask = async (q) => { await p.fill('#chat-text', q); await p.press('#chat-text', 'Enter'); return p.$eval('#chat-log li:last-child', (e) => e.textContent); };
  for (const [q, want] of [['what is your gpa?', 'Grades'], ['Can I download your CV', 'short form'], ['which software does Rubyat know', 'ETABS'], ['Where did Rubyat work?', 'Yaqeen'], ['tell me about TU Darmstadt', 'M.Sc.'], ['weather tomorrow', 'do not have an answer'], ['<img src=x onerror=alert(1)>', 'do not have'], ['is this data safe', 'browser'], ['who is Rubyat', 'civil engineer'], ['any published papers?', 'ICCEI'], ['did he win a prize', 'First place']]) { const a = await ask(q); ok(`chat: ${q}`, a.includes(want), a.includes(want) ? '' : a); }
  ok('chat keeps markup as text', !(await p.$('#chat-log img'))); 
  await ask('cv please'); await p.click('#chat-log [data-cv]'); ok('chat opens CV form', await p.$eval('#cv', (d) => d.open));
  if (OUT) await p.screenshot({ path: `${OUT}/dialog.png` }); await p.click('[data-close]'); if (OUT) await p.screenshot({ path: `${OUT}/chat.png` }); await p.close();
}
{ // game
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true, reducedMotion: 'reduce' }); await p.goto(`${BASE}/play/index.html`);
  const tell = () => p.textContent('#tell'), tap = (x, y) => p.tap(`[data-at="${x},${y}"] circle`);
  await p.tap('#test'); ok('deck alone folds', (await tell()).includes('folds'));
  for (const s of [[0, 0, 1, 1], [1, 1, 2, 1], [2, 1, 3, 0], [1, 0, 1, 1], [2, 0, 2, 1]]) { await tap(s[0], s[1]); await tap(s[2], s[3]); }
  await p.tap('#test'); ok('unbraced panel folds', (await tell()).includes('triangles'), await tell());
  await tap(1, 1); await tap(2, 0); await p.tap('#test'); await p.waitForFunction(() => /holds|broke/.test(document.querySelector('#tell').textContent)); ok('hand-drawn truss holds', (await tell()).includes('It holds'), await tell());
  for (const i of [2, 3]) { await p.tap(`#levels button:nth-child(${i})`); await p.tap('#example'); await p.tap('#test'); await p.waitForFunction(() => /holds|broke/.test(document.querySelector('#tell').textContent)); ok(`example level ${i}`, (await tell()).includes('It holds')); }
  if (OUT) await p.screenshot({ path: `${OUT}/game.png` }); await p.close();
}
{ // interactions
  const p = await b.newPage({ viewport: { width: 1366, height: 800 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(BASE);
  const lean = (s) => p.$eval(s, (n) => getComputedStyle(n).transform);
  for (const s of ['.lead .draw', '.who .lens', '.event .lens', '#contact .lens']) { await p.$eval(s, (n) => n.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(700); const q = await (await p.$(s)).boundingBox(), was = await lean(s); await p.mouse.move(q.x + q.width * .2, q.y + q.height * .3); await p.mouse.move(q.x + q.width * .8, q.y + q.height * .7, { steps: 4 }); await p.waitForTimeout(400); ok(`picture follows mouse ${s}`, (await lean(s)) !== was); }
  await p.fill('#push', '75'); ok('pushover slider', (await p.textContent('#push-say')).includes('lost strength'), await p.textContent('#push-say'));
  await p.click('[data-h="6"]'); await p.click('[data-g=spring]'); ok('paper quiz', (await p.textContent('#quiz-say')).startsWith('Right'));
  await p.click('.tags button'); ok('interest explains', (await p.textContent('#interest')).length > 40); for (const h of await p.$$eval('.tags [data-to]', (n) => n.map((x) => new URL(x.dataset.to, location.href).href))) ok(`interest link ${h}`, (await p.request.get(h)).ok());
  for (const c of await p.$$('#focus button')) { await c.click(); ok(`highlight ${await c.textContent()}`, (await p.$$('.what li.hit')).length > 0); }
  await p.click('.event img'); ok('photo enlarges', await p.$eval('.zoom', (d) => d.open)); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); ok('photo closes', !(await p.$eval('.zoom', (d) => d.open)));
  await p.click('#starters button'); ok('comment starter', (await p.inputValue('#c-body')).startsWith('I read')); ok('interactions without errors', !errs.length, errs.join()); await p.close();
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), m = await c.newPage(); await m.goto(BASE); await m.$eval('.who .lens', (n) => n.scrollIntoView({ block: 'end', behavior: 'instant' })); await m.waitForTimeout(700); ok('picture leans on touch scroll', !!(await m.$eval('.who .lens', (n) => n.style.getPropertyValue('--rx')))); await c.close();
}
{ // preview honesty
  const p = await b.newPage(); await p.goto(BASE); await p.fill('#c-name', 'Test'); await p.fill('#c-email', 't@example.com'); await p.fill('#c-body', 'Hello'); await p.click('#comment-form [type=submit]');
  if (!WIRED || BASE !== WIRED) ok('unconnected form says so', (await p.textContent('#comment-form .status')).includes('nothing was sent')); await p.close();
}
if (WIRED) {
  const p = await b.newPage({ acceptDownloads: true }); let alerts = 0; p.on('dialog', (d) => { alerts++; d.dismiss(); }); const csp = []; p.on('console', (m) => /Content Security/.test(m.text()) && csp.push(m.text()));
  await p.goto(WIRED); await p.waitForSelector('#said strong'); ok('hostile comment shown as text', !(await p.$('#said img, #said script, #said b')) && alerts === 0, await p.textContent('#said p'));
  await p.click('.hero [data-cv]'); await p.click('#cv-form [type=submit]'); ok('empty CV form blocked', !(await p.textContent('#cv-form .status')));
  await p.fill('#cv-name', 'Test Visitor'); await p.fill('#cv-email', 't@example.com'); await p.selectOption('#cv-purpose', 'Other'); await p.check('#cv-ok');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cv-form [type=submit]')]); const f = readFileSync(await d.path()); ok('CV downloads', f.subarray(0, 5).toString() === '%PDF-' && f.length > 50000, `${d.suggestedFilename()} ${f.length}`);
  await p.click('[data-close]'); await p.fill('#r-name', 'Test'); await p.fill('#r-email', 't@example.com'); await p.selectOption('#r-topic', 'Paper or document'); await p.fill('#r-message', 'Please send the paper'); await p.check('#r-ok'); await p.click('#request-form [type=submit]');
  await p.waitForFunction(() => document.querySelector('#request-form .status').textContent); ok('request saved', (await p.textContent('#request-form .status')).includes('has been sent'));
  const blocked = await p.evaluate(async () => { let r = []; try { await fetch('https://example.com'); r.push('fetch'); } catch {} const s = document.createElement('script'); s.textContent = 'window.pwned=1'; document.body.append(s); if (window.pwned) r.push('inline script'); return r; }); ok('injected script and outside requests blocked', blocked.length === 0, blocked.join());
  await p.close();
}
await b.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
