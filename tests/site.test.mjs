import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4401', WIRED = process.env.WIRED, OUT = process.env.OUT;
const b = await chromium.launch({ executablePath: process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync) });
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
const pages = ['/index.html', '/play/index.html', '/blog/index.html', '/write/index.html', '/card/index.html', '/privacy/index.html', '/404.html', '/projects/amphibious-house/index.html', '/projects/retrofitting-rc-building/index.html', '/projects/seismic-response-soil-structure-interaction/index.html', '/projects/multi-storey-rc-building-bnbc-2020/index.html', '/projects/commercial-building-revit/index.html', '/projects/apartment-building-revit/index.html', '/projects/residential-building-render/index.html', '/projects/brick-building/index.html'];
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
  for (const h of seen) { const [u, id] = h.split('#'); const r = await p.request.get(u); if (u !== p.url() && /\/$|html$/.test(u)) await p.goto(u); if (r.status() >= 400 || (id && !id.includes("=") && id !== "all" && !(await p.$(`[id="${id}"]`)))) ok(`link ${h}`, false); }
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
{ // hover, zoom, dot cursor
  const p = await b.newPage({ viewport: { width: 1366, height: 800 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(BASE);
  const size = (s) => p.$eval(s, (n) => n.getBoundingClientRect().width);
  for (const s of ['.who .frame', '.lead .draw', '.event .frame', '#contact .frame', '.tags li', '.papers li', '.wins li', '.cols li']) { await p.mouse.move(2, 400); await p.$eval(s, (n) => n.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(500); const w = await size(s); await p.hover(s, { force: true }); await p.waitForTimeout(550); const g = await size(s) / w; ok(`grows a little ${s}`, g > 1.01 && g < 1.08, g.toFixed(3)); }
  ok('glow follows mouse', await p.$eval('.glow', (n) => n.classList.contains('on') && !!n.style.transform)); ok('dot cursor', (await p.$eval('.btn', (n) => getComputedStyle(n).cursor)).includes('dot')); ok('typing cursor kept', (await p.$eval('#c-name', (n) => getComputedStyle(n).cursor)) !== (await p.$eval('html', (n) => getComputedStyle(n).cursor)));
  for (const f of ['dot.png', 'dot@2x.png']) ok(f, (await p.request.get(`${BASE}/images/${f}`)).ok());
  await p.click('.event img'); ok('photo enlarges', await p.$eval('.zoom', (d) => d.open)); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); ok('photo closes', !(await p.$eval('.zoom', (d) => d.open)));
  await p.fill('#fit', '100'); ok('retrofit slider', (await p.textContent('#fit-say')).startsWith('After: about 108') && +(await p.getAttribute('#jk', 'width')) > 200);
  await p.click('[data-show=models]'); for (const [i, w] of [[1, 'six storeys'], [2, 'three storeys'], [3, 'held rigidly']]) { await p.fill('#model', String(i)); await p.waitForTimeout(400); ok(`model slider ${i}`, (await p.textContent('#model-say')).includes(w) && (await p.$$eval('.charts .now', (n) => n.filter((x) => getComputedStyle(x).opacity === '1').length)) === 3); }
  await p.click('.four button'); ok('model names clickable', (await p.inputValue('#model')) === '0'); ok('trucks drive slowly', await p.$$eval('.truck,.lorry', (n) => n.length === 2 && n.every((x) => parseFloat(getComputedStyle(x).animationDuration) >= 40)));
  await p.click('.more summary'); ok('more training opens', await p.$eval('.more', (d) => d.open)); await p.click('#shake'); await p.waitForTimeout(3500); ok('buildings shake', !!(await p.$('.frames .col.hot'))); ok('no errors', !errs.length, errs.join()); await p.close();
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), m = await c.newPage(); await m.goto(BASE); await m.$eval('.who .frame', (n) => n.scrollIntoView({ block: 'center', behavior: 'instant' })); await m.waitForTimeout(400); ok('picture grows on touch scroll', !!(await m.$('.who .frame.near'))); ok('no glow on touch', !(await m.$('.glow'))); await c.close();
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
