// The private writing page. Every action is checked again in the database, which accepts only the owner's account.
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], { dbUrl, dbKey, root } = document.body.dataset, live = !!(dbUrl && dbKey);
  const el = (t, text, cls) => { const n = document.createElement(t); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  const button = (text, f, cls = 'btn line small') => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', f); return b; };
  if (live && window.top !== window.self) { document.body.replaceChildren(el('p', 'Open this page directly to sign in.')); return; } // no sign-in inside someone else's page
  const KEY = 'rubyat-write', files = `${dbUrl}/storage/v1/object/public/blog/`;
  let session = null; try { session = JSON.parse(sessionStorage.getItem(KEY)); } catch {} // kept for this tab only
  const keep = (s) => { session = s && { access: s.access_token, refresh: s.refresh_token, until: Date.now() + (s.expires_in - 60) * 1000 }; if (session) sessionStorage.setItem(KEY, JSON.stringify(session)); else sessionStorage.removeItem(KEY); };
  const auth = async (path, body, token) => {
    const r = await fetch(`${dbUrl}/auth/v1/${path}`, { method: 'POST', headers: { apikey: dbKey, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body || {}) });
    if (!r.ok) throw Object.assign(new Error('auth'), { status: r.status }); return r.status === 204 ? null : r.json();
  };
  let renewing = null;
  const token = async () => {
    if (!session) throw new Error('signed out');
    if (Date.now() > session.until) { renewing = renewing || auth('token?grant_type=refresh_token', { refresh_token: session.refresh }).then(keep).finally(() => { renewing = null; }); try { await renewing; } catch (e) { if (e.status) { keep(null); gate('Please sign in again.'); } throw e; } }
    return session.access;
  };
  const call = async (fn, args = {}) => {
    const r = await fetch(`${dbUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: dbKey, Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const data = await r.json().catch(() => null);
    if (r.status === 401) { keep(null); gate('Please sign in again.'); }
    if (!r.ok) throw Object.assign(new Error(data && data.code === 'P0001' ? data.message : 'This did not work. Please check your connection and try again.'), { known: true });
    return data;
  };

  // Without a database (the preview) the page works on sample posts and saves nothing.
  const sample = $('#samples'), demo = sample ? JSON.parse(sample.textContent).map((p, i) => ({ id: i + 1, published: true, updated_at: p.published_at, ...p })) : [];
  const api = live ? call : async (fn, a = {}) => {
    if (fn === 'admin_posts') return [...demo];
    if (fn === 'admin_save_post') { let p = demo.find((x) => x.id === a.p_id); if (!p) { p = { id: Date.now() }; demo.unshift(p); } return Object.assign(p, { slug: a.p_slug, title: a.p_title, summary: a.p_summary, body: a.p_body, tags: a.p_tags, published: a.p_published, updated_at: new Date().toISOString() }); }
    if (fn === 'admin_delete_post') { demo.splice(demo.findIndex((x) => x.id === a.p_id), 1); return true; }
    return [];
  };

  const say = (text, ok = true) => { const s = $('#w-status'); s.textContent = text; s.className = `status ${ok ? 'ok' : 'err'}`; };
  const attempt = (f) => async (...a) => { try { await f(...a); } catch (e) { say(e.known ? e.message : 'This did not work. Please check your connection and try again.', false); } };
  function gate(text = '') { $('#login').hidden = false; $('#desk').hidden = true; $('#l-status').textContent = text; }
  const view = (name) => { $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === name)); $$('.view').forEach((v) => { v.hidden = v.id !== `v-${name}`; }); say(''); };
  const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  // Deleting takes two presses.
  const remove = (f) => { const b = button('Delete', () => { if (b.dataset.sure) return f(); b.dataset.sure = 1; b.textContent = 'Press again to delete'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Delete'; }, 4000); }); return b; };

  // Posts
  let now = null, dirty = false, posts = [], tags = [];
  const f = { title: $('#p-title'), slug: $('#p-slug'), summary: $('#p-summary'), body: $('#p-body'), tag: $('#p-tag') };
  const slugOf = (t) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  const drawTags = () => {
    $('#p-tags').replaceChildren(...tags.map((t) => { const b = button(`#${t} ×`, () => { tags = tags.filter((x) => x !== t); changed(); drawTags(); }, 'chip'); b.setAttribute('aria-label', `Remove tag ${t}`); return b; }));
    const known = [...new Set([...JSON.parse($('#starter-tags').textContent), ...posts.flatMap((p) => p.tags || [])])].filter((t) => !tags.includes(t));
    $('#p-more').replaceChildren(...known.map((t) => button(`+ ${t}`, () => { addTag(t); }, 'chip quiet')));
  };
  const addTag = (t) => { t = slugOf(t.replace(/^#/, '')).slice(0, 40); if (!t || tags.includes(t)) return; if (tags.length >= 8) return say('A post can have up to 8 tags.', false); tags.push(t); changed(); drawTags(); };
  const preview = () => { $('#p-preview').replaceChildren(el('h1', f.title.value || 'Untitled'), window.renderPost(f.body.value, { root, files })); };
  let timer = 0; const changed = () => { dirty = true; clearTimeout(timer); timer = setTimeout(preview, 200); };
  const edit = (p) => {
    now = p || null; tags = [...((p && p.tags) || [])];
    f.title.value = p ? p.title : ''; f.slug.value = p ? p.slug : ''; f.summary.value = p ? p.summary : ''; f.body.value = p ? p.body : '';
    f.slug.dataset.own = p ? 1 : ''; dirty = false; drawTags(); preview(); state(); view('edit'); f.title.focus();
  };
  const state = () => {
    const on = !!(now && now.published); $('#p-state').textContent = !now ? 'New post, not saved yet' : on ? 'Published' : 'Draft, only you can see it';
    $('#p-publish').textContent = on ? 'Save changes' : 'Publish'; $('#p-draft').textContent = on ? 'Take offline' : 'Save draft';
  };
  const save = attempt(async (published) => {
    if (f.title.value.trim().length < 3) return say('Give the post a title first.', false);
    if (published && !f.body.value.trim()) return say('Write something before you publish.', false);
    if (!f.slug.value.trim()) f.slug.value = slugOf(f.title.value) || `post-${Date.now()}`;
    f.slug.value = slugOf(f.slug.value);
    $('#p-publish').disabled = $('#p-draft').disabled = true;
    try { const r = await api('admin_save_post', { p_id: now ? now.id : null, p_slug: f.slug.value, p_title: f.title.value, p_summary: f.summary.value, p_body: f.body.value, p_tags: tags, p_published: published }); now = Array.isArray(r) ? r[0] : r; dirty = false; state(); say(`${published ? 'Published.' : 'Saved as a draft.'}${live ? '' : ' This is a preview, so nothing was really saved.'}`); }
    finally { $('#p-publish').disabled = $('#p-draft').disabled = false; }
  });
  const showPosts = attempt(async () => {
    view('posts'); posts = await api('admin_posts');
    $('#list').replaceChildren(...(posts.length ? posts.map((p) => {
      const li = el('li'), t = el('div'); t.append(el('strong', p.title), el('p', `${p.published ? 'Published' : 'Draft'}, changed ${day(p.updated_at)}${(p.tags || []).length ? `. ${p.tags.map((x) => `#${x}`).join(' ')}` : ''}`, 'soft'));
      const r = el('div', '', 'row'); r.append(button('Edit', () => edit(p)), remove(attempt(async () => { await api('admin_delete_post', { p_id: p.id }); showPosts(); }))); li.append(t, r); return li;
    }) : [el('li', 'No posts yet.')]));
  });
  f.title.addEventListener('input', () => { if (!f.slug.dataset.own) f.slug.value = slugOf(f.title.value); changed(); });
  f.slug.addEventListener('input', () => { f.slug.dataset.own = 1; changed(); }); f.summary.addEventListener('input', changed); f.body.addEventListener('input', changed);
  f.tag.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(f.tag.value); f.tag.value = ''; } });
  $('#p-addtag').addEventListener('click', () => { addTag(f.tag.value); f.tag.value = ''; f.tag.focus(); });
  $('#p-publish').addEventListener('click', () => save(true)); $('#p-draft').addEventListener('click', () => save(false)); $('#p-new').addEventListener('click', () => edit(null));
  const put = (a, b, fill) => { const t = f.body, s = t.selectionStart, e = t.selectionEnd, mid = t.value.slice(s, e) || fill; t.setRangeText(a + mid + b, s, e, 'end'); t.focus(); t.setSelectionRange(s + a.length, s + a.length + mid.length); changed(); };
  const own = (x) => { const t = f.body, s = t.selectionStart, lead = !s || t.value.slice(0, s).endsWith('\n\n') ? '' : t.value.slice(0, s).endsWith('\n') ? '\n' : '\n\n'; return lead + x; };
  const tools = { bold: () => put('**', '**', 'bold text'), italic: () => put('*', '*', 'slanted text'), heading: () => put(own('## '), '\n\n', 'Heading'), list: () => put(own('- '), '\n- second point\n\n', 'first point'), quote: () => put(own('> '), '\n\n', 'Quote'), link: () => put('[', '](https://)', 'link text'), picture: () => $('#p-file').click() };
  $$('[data-tool]').forEach((b) => b.addEventListener('click', () => tools[b.dataset.tool]()));
  // Pictures are redrawn before upload, which shrinks them and drops hidden data such as the place a photo was taken.
  $('#p-file').addEventListener('change', attempt(async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    if (!live) return say('This is a preview, so pictures cannot be uploaded yet.', false);
    say('Uploading the picture.');
    let bmp; try { bmp = await createImageBitmap(file); } catch { return say('This file could not be read as a picture. Use a JPG, PNG or WebP file.', false); }
    const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'), png = file.type === 'image/png'; if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(bmp, 0, 0, c.width, c.height);
    let blob = await new Promise((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.86));
    if (blob.size > 3e6) { const w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const x = w.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); x.drawImage(c, 0, 0); blob = await new Promise((r) => w.toBlob(r, 'image/jpeg', 0.86)); }
    const name = `${new Date().getFullYear()}/${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
    const r = await fetch(`${dbUrl}/storage/v1/object/blog/${name}`, { method: 'POST', headers: { apikey: dbKey, Authorization: `Bearer ${await token()}`, 'Content-Type': blob.type, 'cache-control': 'max-age=31536000' }, body: blob });
    if (!r.ok) return say('The picture could not be uploaded.', false);
    put(own('!['), `](${files}${name})\n\n`, 'Describe the picture'); say('Picture added. Replace the selected words with a short description.');
  }));

  // Comments and messages
  const showComments = attempt(async () => {
    view('comments'); const all = await api('admin_comments');
    $('#comments-list').replaceChildren(...(all.length ? all.map((c) => {
      const li = el('li'), t = el('div'), act = (a) => attempt(async () => { await api('admin_comment', { p_id: c.id, p_action: a }); showComments(); });
      t.append(el('strong', c.name), el('p', `${c.approved ? 'Shown on the site' : 'Waiting for you'}, ${day(c.created_at)}. ${c.email}${c.role ? `. ${c.role}` : ''}`, 'soft'), el('p', c.body, 'pre'));
      const r = el('div', '', 'row'); r.append(button(c.approved ? 'Hide' : 'Approve', act(c.approved ? 'hide' : 'approve')), remove(act('delete'))); li.append(t, r); return li;
    }) : [el('li', 'No comments yet.')]));
  });
  const showInbox = attempt(async () => {
    view('inbox'); const all = await api('admin_inbox');
    $('#inbox-list').replaceChildren(...(all.length ? all.map((m) => {
      const li = el('li'), t = el('div'); t.append(el('strong', `${m.name}: ${m.kind === 'cv' ? 'CV download' : m.topic}`), el('p', [day(m.created_at), m.email, m.phone, m.organisation, m.kind === 'cv' ? m.topic : ''].filter(Boolean).join('. '), 'soft')); if (m.message) t.append(el('p', m.message, 'pre'));
      const r = el('div', '', 'row'); if (m.kind === 'request') r.append(button(m.done ? 'Mark as open' : 'Mark as done', attempt(async () => { await api('admin_done', { p_id: m.id, p_done: !m.done }); showInbox(); }))); li.append(t, r); return li;
    }) : [el('li', 'No messages yet.')]));
  });
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { if (dirty && !$('#v-edit').hidden) { if (!b.dataset.sure) { b.dataset.sure = 1; setTimeout(() => delete b.dataset.sure, 5000); return say('This post has changes that are not saved. Press again to leave them.', false); } dirty = false; } ({ posts: showPosts, comments: showComments, inbox: showInbox })[b.dataset.view](); }));
  addEventListener('beforeunload', (e) => { if (dirty && live) e.preventDefault(); });

  // Sign in and out
  const enter = async () => { if (!(await call('is_owner'))) { auth('logout', {}, session.access).catch(() => {}); keep(null); return gate('This account cannot write here.'); } $('#login').hidden = true; $('#desk').hidden = false; showPosts(); };
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const b = $('#login-form button'); b.disabled = true; $('#l-status').textContent = '';
    try { keep(await auth('token?grant_type=password', { email: $('#l-email').value.trim(), password: $('#l-pass').value })); $('#l-pass').value = ''; await enter(); }
    catch (err) { $('#l-status').textContent = err.status === 400 ? 'The email or password is not right.' : err.status === 429 ? 'Too many tries. Please wait a few minutes.' : 'Sign-in did not work. Please try again.'; }
    finally { b.disabled = false; }
  });
  $('#out').addEventListener('click', async () => { if (live && session) auth('logout', {}, session.access).catch(() => {}); keep(null); dirty = false; if (live) { $('#p-preview').replaceChildren(); ['#list', '#comments-list', '#inbox-list'].forEach((s) => $(s).replaceChildren()); gate('You are signed out.'); } });
  if (!live) { $('#login').hidden = true; $('#desk').hidden = false; $('#demo').hidden = false; showPosts(); } else if (session) enter().catch(() => gate()); else gate();
})();
