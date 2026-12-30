// Turns src/samples/*.md into private/blog-drafts.sql, which adds them as drafts (never published, never overwriting).
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
const q = (s) => `'${s.replace(/'/g, "''")}'`, dir = 'src/samples/';
const rows = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
  const [, head, body] = /^---\n([\s\S]+?)\n---\n([\s\S]*)$/.exec(readFileSync(dir + f, 'utf8')), get = (k) => new RegExp(`^${k}: (.*)$`, 'm').exec(head)[1];
  return `(${q(f.slice(0, -3))}, ${q(get('title'))}, ${q(get('summary'))}, ${q(body.trim())}, array[${get('tags').slice(1, -1).split(',').map((t) => q(t.trim())).join(', ')}])`;
});
mkdirSync('private', { recursive: true });
writeFileSync('private/blog-drafts.sql', `-- First posts, added as drafts. Publish them from the writing page.\ninsert into public.posts (slug, title, summary, body, tags) values\n${rows.join(',\n')}\non conflict (slug) do nothing;\n`);
