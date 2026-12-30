// Turns a post's text into page elements. It only ever creates the elements listed here and sets text as text,
// so nothing written in a post can run as code.
window.renderPost = (text, { root = './', files = '' } = {}) => {
  const out = document.createDocumentFragment(), el = (t, kids) => { const n = document.createElement(t); if (typeof kids === 'string') n.textContent = kids; else if (kids) n.append(...kids); return n; };
  const link = (u) => /^(https?:\/\/|mailto:)[^\s]+$/i.test(u) ? u : /^#?[a-z0-9][\w\-./#]*$/i.test(u) && !u.includes('..') ? (u[0] === '#' ? u : root + u) : '';
  const picture = (u) => /^images\/[\w\-./]+$/.test(u) && !u.includes('..') ? root + u : files && u.startsWith(files) && /^[\w\-./]+$/.test(u.slice(files.length)) && !u.includes('..') ? u : '';
  const inline = (s) => {
    const kids = []; let rest = s;
    const re = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^()\s]+)\)/;
    for (let m; (m = re.exec(rest));) {
      if (m.index) kids.push(rest.slice(0, m.index));
      if (m[1]) kids.push(el('code', m[1])); else if (m[2]) kids.push(el('strong', inline(m[2]))); else if (m[3]) kids.push(el('em', inline(m[3])));
      else { const href = link(m[5]); if (href) { const a = el('a', m[4]); a.href = href; if (/^http/i.test(href)) a.rel = 'noopener nofollow'; kids.push(a); } else kids.push(m[4]); }
      rest = rest.slice(m.index + m[0].length);
    }
    if (rest) kids.push(rest);
    return kids;
  };
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  for (const block of String(text).replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').filter((l) => l.trim()); if (!lines.length) continue;
    let m;
    if ((m = /^(#{2,4})\s+(.+)$/.exec(lines[0]))) { out.append(el(m[1].length === 2 ? 'h2' : 'h3', inline(m[2]))); lines.shift(); if (!lines.length) continue; }
    if (lines.length === 1 && (m = /^!\[([^\]]*)\]\(([^()\s]+)\)$/.exec(lines[0].trim()))) {
      const src = picture(m[2]), f = el('figure'); if (!src) { out.append(el('p', 'This picture could not be shown.')); continue; }
      const i = el('img'); i.src = src; i.alt = m[1]; i.loading = 'lazy'; f.append(i); if (m[1]) f.append(el('figcaption', m[1])); out.append(f);
    } else if (lines.every((l) => /^\s*[-*]\s+/.test(l))) out.append(el('ul', lines.map((l) => el('li', inline(l.replace(/^\s*[-*]\s+/, ''))))));
    else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) out.append(el('ol', lines.map((l) => el('li', inline(l.replace(/^\s*\d+[.)]\s+/, ''))))));
    else if (lines.every((l) => /^>/.test(l))) out.append(el('blockquote', [el('p', inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' ')))]));
    else if (lines.length > 2 && lines[0].includes('|') && /^[\s|:-]+$/.test(lines[1])) {
      const row = (l, t) => el('tr', cells(l).map((c) => el(t, inline(c)))), wrap = el('div', [el('table', [el('thead', [row(lines[0], 'th')]), el('tbody', lines.slice(2).map((l) => row(l, 'td')))])]);
      wrap.className = 'table'; wrap.tabIndex = 0; out.append(wrap);
    } else if (lines.length === 1 && /^(-{3,}|\*{3,})$/.test(lines[0].trim())) out.append(el('hr'));
    else out.append(el('p', lines.flatMap((l, i) => (i ? [' ', ...inline(l)] : inline(l)))));
  }
  return out;
};
