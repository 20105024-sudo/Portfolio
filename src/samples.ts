// The first posts, as Markdown files in src/samples. They are shown only in a build without a database;
// scripts/build-blog-seed.mjs turns them into drafts for the database.
const files = import.meta.glob('./samples/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const samples = Object.entries(files).map(([path, text]) => {
  const [, head, body] = /^---\n([\s\S]+?)\n---\n([\s\S]*)$/.exec(text)!, get = (k: string) => new RegExp(`^${k}: (.*)$`, 'm').exec(head)![1];
  return { slug: path.split('/').pop()!.slice(0, -3), title: get('title'), summary: get('summary'), tags: get('tags').slice(1, -1).split(',').map((t) => t.trim()), published_at: new Date(get('date')).toISOString(), body: body.trim() };
});
