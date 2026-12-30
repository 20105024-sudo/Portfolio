// The blog: a list with hashtag filters, and single posts. Posts come from the database, so new ones appear without rebuilding the site.
(() => {
  const $ = (s) => document.querySelector(s), { dbUrl, dbKey, root } = document.body.dataset, live = !!(dbUrl && dbKey);
  const list = $('#posts'), tagsBar = $('#tags'), page = $('#post'), index = $('#blog-index'), samples = $('#samples');
  const el = (t, text, cls) => { const n = document.createElement(t); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const call = async (fn, args) => { const r = await fetch(`${dbUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: dbKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }); if (!r.ok) throw new Error(fn); return r.json(); };
  const demo = samples ? JSON.parse(samples.textContent) : [];
  const getAll = async () => (live ? call('list_posts', {}) : demo.map((p) => ({ ...p, minutes: Math.max(1, Math.round(p.body.split(/\s+/).length / 200)) })));
  const getOne = async (s) => (live ? (await call('get_post', { p_slug: s }))[0] : demo.find((p) => p.slug === s));
  const at = () => { const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)); return { post: q.get('post') || h.get('post'), tag: h.get('tag') || q.get('tag') }; };
  const to = (k, v) => (live && k === 'post' ? `?post=${encodeURIComponent(v)}` : `${live ? './index.html' : ''}#${k}=${encodeURIComponent(v)}`);
  const chips = (tags) => { const u = el('ul', '', 'hash'); tags.forEach((t) => { const l = el('li'), a = el('a', `#${t}`); a.href = to('tag', t); l.append(a); u.append(l); }); return u; };
  const title = document.title;
  let all = null;

  const showList = async (tag) => {
    page.hidden = true; index.hidden = false; document.title = title;
    try { all = all || await getAll(); } catch { list.replaceChildren(el('li', 'The posts could not be loaded right now. Please try again in a minute.')); return; }
    const used = [...new Set(all.flatMap((p) => p.tags))].sort();
    tagsBar.hidden = !used.length;
    tagsBar.replaceChildren(...[['', 'All'], ...used.map((t) => [t, `#${t}`])].map(([t, name]) => { const a = el('a', name, 'chip'); a.href = t ? to('tag', t) : '#all'; if ((tag || '') === t) a.setAttribute('aria-current', 'true'); return a; }));
    const some = tag ? all.filter((p) => p.tags.includes(tag)) : all;
    list.replaceChildren(...(some.length ? some.map((p) => {
      const li = el('li'), h = el('h2'), a = el('a', p.title); a.href = to('post', p.slug); h.append(a);
      li.append(el('p', `${day(p.published_at)}. ${p.minutes} min read`, 'soft'), h); if (p.summary) li.append(el('p', p.summary)); if (p.tags.length) li.append(chips(p.tags)); return li;
    }) : [el('li', tag ? `Nothing about #${tag} yet.` : 'The first post is on its way.')]));
  };
  const showPost = async (slug) => {
    let p; try { p = await getOne(slug); } catch { p = null; }
    index.hidden = true; page.hidden = false;
    $('#post-title').textContent = p ? p.title : 'This post was not found'; $('#post-sum').textContent = p ? p.summary : 'It may have been moved or taken down.';
    $('#post-when').textContent = p ? `${day(p.published_at)}. ${$('#post').dataset.author}` : '';
    $('#post-tags').replaceChildren(...(p ? [chips(p.tags)] : []));
    $('#post-body').replaceChildren(p ? window.renderPost(p.body, { root, files: `${dbUrl}/storage/v1/object/public/blog/` }) : '');
    document.title = p ? `${p.title} | Rubyat Hasan` : title;
  };
  const go = (e) => { const { post, tag } = at(); if (post) { showPost(post); if (e) scrollTo(0, 0); } else showList(tag); };
  $('#post-back').addEventListener('click', (e) => { if (live) return; e.preventDefault(); location.hash = 'all'; });
  addEventListener('hashchange', go); go();
})();
